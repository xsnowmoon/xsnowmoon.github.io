/* ================================================================
   コメント一括削除（提出用コピー）（Ver.20261201-03 で追加）
   役割：開発中のプログラムからコメントを一括で消した「提出用
   コピー」を、新しいタブとして開きます。元のタブは一切変更
   しません（開発用と顧客提出用を分けるための機能です）。
   ・対象はコード系4モード（Python／C／Web／Kotlin）。
     テキスト／バイナリモードではボタンが無効になります。
   ・削除の仕様：
     - コメントだけの行は、行ごと削除します。
     - コードの後ろの行末コメントは、コメント部分だけを
       取り除き、コードは残します（行末の空白も除去）。
     - 文字列の中の # や // はコメントではないので消しません
       （整形と同じ gengoScanLine の切り分けを使います）。
     - Python の shebang（1行目の #!）と、エンコーディング
       宣言（# coding: ...）は、消すと動かなくなるので残します。
       ドキュメント文字列（"""..."""）は文字列であって
       コメントではないので残します。
     - 削除のあと空行が3行以上続く場合は、2行までに詰めます
       （文字列の中の空行は詰めません）。
   ・Webモードは内容の種類（HTML／CSS／JS）に合わせて、
     HTMLコメント、CSSコメント、JSコメント（行コメントと
     ブロックコメント）をそれぞれ処理します。
   ================================================================ */

/* ---------- 空行の詰め（共通） ----------
   entries は { text:行の中身, prot:文字列の中などで触らない行か }
   の並びです。prot でない空行が3行以上続いたら2行までにします。 */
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

/* ---------- Python／C／Kotlin：行ごとの切り分けを使う方式 ----------
   整形と同じ gengoScanLine で「コード／文字列／コメント」に
   切り分け、コメントの断片だけを捨てます。
   戻り値：{ text, comments:削除したコメントの件数, lines:行ごと消えた行数 } */
function gengoStripCommentsScan(code, lang) {
  var lines = String(code).split('\n');
  var st = { block: false, tri: null, tpl: false };
  var entries = [];
  var nComments = 0, removedLines = 0;
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i];
    /* Python：shebang とエンコーディング宣言は消すと壊れるので残します */
    if (lang === 'python' && i <= 1) {
      if ((i === 0 && /^\s*#!/.test(line)) || /^\s*#.*coding[:=]/.test(line)) {
        entries.push({ text: line.replace(/\s+$/, ''), prot: false });
        continue;
      }
    }
    var inBlockBefore = st.block;
    var sc = gengoScanLine(line, st, lang);
    if (sc.inert) { entries.push({ text: line, prot: true }); continue; } /* 文字列の続きの行はそのまま */
    var kept = '', hadCom = false, afterCom = false;
    for (var s = 0; s < sc.segs.length; s++) {
      var seg = sc.segs[s];
      if (seg.t === 'com') {
        hadCom = true; afterCom = true;
        /* ブロックコメントの続きの断片は、件数に数えません */
        if (!(s === 0 && inBlockBefore)) nComments++;
        continue;
      }
      var piece = seg.s;
      /* コメントを挟んで空白が二重になったら1つにします */
      if (afterCom && /[ \t]$/.test(kept) && /^[ \t]/.test(piece)) piece = piece.slice(1);
      if (piece) { kept += piece; afterCom = false; }
    }
    /* 行末が文字列の中（複数行文字列の開始行など）のときは、末尾を詰めません */
    var endsInStr = !!(st.tri || st.tpl);
    if (!endsInStr) kept = kept.replace(/\s+$/, '');
    if (kept === '') {
      if (hadCom) { removedLines++; continue; } /* コメントだけの行は行ごと削除 */
      entries.push({ text: '', prot: false });
      continue;
    }
    entries.push({ text: kept, prot: false });
  }
  return { text: gengoCollapseBlankLines(entries), comments: nComments, lines: removedLines };
}

/* ---------- JavaScript：コメントの範囲を探す ----------
   gengoWebMaskJs と同じ考え方で、正規表現リテラルや
   テンプレート文字列の中をコメントと誤認しないようにします。
   戻り値：{ comments:[[開始,終了),...], prot:[[開始,終了),...] }
   prot は文字列・テンプレート・正規表現の範囲（触らない場所）です。 */
function gengoFindJsComments(code) {
  var comments = [], prot = [];
  var n = code.length, i = 0;
  var lastWord = '', curWord = '', prevSig = '';
  function isRegexStart() {
    if (!prevSig) return true;
    if ('(,=:[!&|?{};+-*%~^<>'.indexOf(prevSig) >= 0) return true;
    return /^(return|typeof|case|delete|void|in|of|instanceof|new|yield|await|else|do)$/.test(lastWord);
  }
  var stack = []; /* テンプレート文字列の ${} の入れ子 */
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

/* ---------- CSS：コメントの範囲を探す（文字列の中は除く） ---------- */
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

/* ---------- HTML文書：場所ごとに担当を切り替える ----------
   通常の部分は HTMLコメント <!-- -->、<style> の中は CSS、
   <script> の中は JS の探し方で、それぞれ範囲を集めます。
   <pre> と <textarea> の中身は表示される文字そのものなので、
   コメント扱いせず保護します。タグの中（属性値など）も触りません。 */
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
        /* タグの終わり（>）までを、引用符の中を除いて探します */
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

/* ---------- 範囲方式の本体：コメント範囲を行ごとに取り除く ---------- */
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
        entries.push({ text: line, prot: true }); /* 文字列などに触る行はそのまま */
      } else {
        entries.push({ text: line.replace(/\s+$/, ''), prot: false });
      }
      continue;
    }
    /* コメントに当たる部分を除いて、残りを組み直します */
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
    if (rem.trim() === '') { removedLines++; continue; } /* コメントだけの行は行ごと削除 */
    /* 行の最初の文字がコメントの中だった行（ブロックコメントの終わり等）は頭の空白も取ります */
    var firstIdx = ls + (line.match(/^\s*/) || [''])[0].length;
    for (var q = 0; q < hit.length; q++) {
      if (firstIdx >= hit[q][0] && firstIdx < hit[q][1]) { rem = rem.replace(/^\s+/, ''); break; }
    }
    if (!endInProt(ls, le)) rem = rem.replace(/\s+$/, '');
    entries.push({ text: rem, prot: false });
  }
  return { text: gengoCollapseBlankLines(entries), comments: comments.length, lines: removedLines };
}

/* ---------- Webモード：内容の種類に合わせて選ぶ ---------- */
function gengoStripCommentsWeb(code) {
  var kind = 'js';
  try { kind = gengoWebSplit(code).kind; } catch (e) {}
  var found;
  if (kind === 'css') found = gengoFindCssComments(code);
  else if (kind === 'html') found = gengoFindHtmlComments(code);
  else found = gengoFindJsComments(code);
  return gengoApplyStripRanges(code, found);
}

/* ---------- 画面の配線 ---------- */
(function () {
  var btn = document.getElementById('btnStripComments');
  var clipInfo = document.getElementById('clipInfo');
  if (!btn) return;
  function mode() { return window.__gengoMode || 'python'; }
  function info(msg) { if (clipInfo) clipInfo.textContent = msg; }

  /* テキスト／バイナリモードでは押せなくします
     （整形＆比較の行と同じく、gengoApplyModeUI を包んで追随します） */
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
    /* 元のタブ名＋「_Clean」。同名があれば末尾に数字を付けます */
    var base = (fileTabs[activeTab] && fileTabs[activeTab].name) || 'program';
    var name = base + '_Clean';
    var k = 2;
    while (fileTabs.some(function (t) { return t.name === name; })) { name = base + '_Clean' + (k++); }
    addTab(name, res.text); /* addTab が元のタブを保存し、新しいタブへ切り替えます */
    if (typeof runFullCheck === 'function') runFullCheck();
    info('🗑 コメントを ' + res.comments + ' 件削除した「' + name + '」タブを開きました（元のタブはそのままです）。');
  });
  applyStripVis();
})();
