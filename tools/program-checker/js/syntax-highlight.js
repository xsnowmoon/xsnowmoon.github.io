

(function () {
  'use strict';

  
  

  function pushTok(toks, type, text) {
    if (!text) return;
    var last = toks[toks.length - 1];
    if (last && last.t === type) last.s += text;
    else toks.push({ t: type, s: text });
  }
  

  function isIdStart(ch) {
    if (!ch) return false;
    return /[A-Za-z_$]/.test(ch) || ch.charCodeAt(0) > 127;
  }
  function isIdChar(ch) {
    if (!ch) return false;
    return /[A-Za-z0-9_$]/.test(ch) || ch.charCodeAt(0) > 127;
  }
  

  function scanNumber(code, i, toks) {
    var n = code.length, j = i;
    while (j < n) {
      var ch = code[j];
      if (/[0-9A-Za-z._]/.test(ch)) { j++; continue; }
      
      if ((ch === '+' || ch === '-') && j > i && (code[j - 1] === 'e' || code[j - 1] === 'E')) { j++; continue; }
      break;
    }
    pushTok(toks, 'num', code.slice(i, j));
    return j;
  }
  

  function scanQuoted(code, i, toks, quote, multiLine) {
    var n = code.length, j = i + 1;
    while (j < n) {
      var ch = code[j];
      if (ch === '\\') { j += 2; continue; }
      if (ch === quote) { j++; break; }
      if (ch === '\n' && !multiLine) break;
      j++;
    }
    pushTok(toks, 'str', code.slice(i, j));
    return j;
  }
  

  function scanWord(code, i, toks, opt, holder) {
    var n = code.length, j = i;
    while (j < n && isIdChar(code[j])) j++;
    var word = code.slice(i, j);
    var type = '';
    if (opt.kw && opt.kw[word]) type = 'kw';
    else if (opt.type && opt.type[word]) type = 'type';
    else if (opt.builtin && opt.builtin[word]) type = 'fn';
    else {
      var k = j;
      while (k < n && (code[k] === ' ' || code[k] === '\t')) k++;
      if (code[k] === '(') type = 'fn';
      else if (/[A-Z]/.test(word.charAt(0))) type = 'type';
    }
    pushTok(toks, type, word);
    if (holder) { holder.word = word; holder.type = type; }
    return j;
  }

  
  

  function scanCStyle(code, opt) {
    var toks = [];
    var i = 0, n = code.length;
    var onlyWs = true;      
    var prevWord = '';      
    var prevKind = 'start'; 
    while (i < n) {
      var c = code[i];
      if (c === '\n') { pushTok(toks, '', '\n'); i++; onlyWs = true; prevKind = 'nl'; prevWord = ''; continue; }
      if (c === ' ' || c === '\t' || c === '\r') { pushTok(toks, '', c); i++; continue; }
      
      if (opt.preproc && c === '#' && onlyWs) {
        var e1 = code.indexOf('\n', i); if (e1 < 0) e1 = n;
        pushTok(toks, 'pre', code.slice(i, e1));
        i = e1; onlyWs = false; prevKind = 'val'; prevWord = '';
        continue;
      }
      onlyWs = false;
      
      if (c === '/' && code[i + 1] === '/') {
        var e2 = code.indexOf('\n', i); if (e2 < 0) e2 = n;
        pushTok(toks, 'com', code.slice(i, e2));
        i = e2;
        continue;   
      }
      
      if (c === '/' && code[i + 1] === '*') {
        var depth = 1, j = i + 2;
        while (j < n && depth > 0) {
          if (code[j] === '/' && code[j + 1] === '*') { if (opt.nestBlock) depth++; j += 2; }
          else if (code[j] === '*' && code[j + 1] === '/') { depth--; j += 2; }
          else j++;
        }
        pushTok(toks, 'com', code.slice(i, j));
        i = j;
        continue;
      }
      
      if (opt.rawStr && c === '"' && code[i + 1] === '"' && code[i + 2] === '"') {
        var e3 = code.indexOf('"""', i + 3); if (e3 < 0) e3 = n; else e3 += 3;
        pushTok(toks, 'str', code.slice(i, e3));
        i = e3; prevKind = 'val'; prevWord = '';
        continue;
      }
      
      if (c === '"') { i = scanQuoted(code, i, toks, '"', false); prevKind = 'val'; prevWord = ''; continue; }
      if (c === '\'' && opt.charLit) { i = scanQuoted(code, i, toks, '\'', false); prevKind = 'val'; prevWord = ''; continue; }
      if (c === '`' && opt.tplStr) { i = scanQuoted(code, i, toks, '`', true); prevKind = 'val'; prevWord = ''; continue; }
      

      if (opt.regex && c === '/') {
        var canRe = prevKind === 'start' || prevKind === 'nl' || prevKind === 'op' ||
          (prevKind === 'word' && /^(return|typeof|case|in|of|new|delete|void)$/.test(prevWord));
        if (canRe) { i = scanRegex(code, i, toks); prevKind = 'val'; prevWord = ''; continue; }
      }
      
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(code[i + 1] || ''))) {
        i = scanNumber(code, i, toks);
        prevKind = 'val'; prevWord = '';
        continue;
      }
      
      if (isIdStart(c)) {
        var holder = {};
        i = scanWord(code, i, toks, opt, holder);
        prevKind = 'word'; prevWord = holder.word || '';
        continue;
      }
      
      pushTok(toks, '', c);
      prevKind = (c === ')' || c === ']' || c === '}') ? 'val' : 'op';
      prevWord = '';
      i++;
    }
    return toks;
  }
  

  function scanRegex(code, i, toks) {
    var n = code.length, j = i + 1, inClass = false;
    while (j < n) {
      var ch = code[j];
      if (ch === '\\') { j += 2; continue; }
      if (ch === '\n') break;
      if (ch === '[') inClass = true;
      else if (ch === ']') inClass = false;
      else if (ch === '/' && !inClass) { j++; break; }
      j++;
    }
    while (j < n && /[a-z]/.test(code[j])) j++;   
    pushTok(toks, 'str', code.slice(i, j));
    return j;
  }

  
  function wordSet(list) {
    var o = {};
    list.split(' ').forEach(function (w) { if (w) o[w] = 1; });
    return o;
  }
  

  var C_KW = wordSet('auto break case const continue default do else enum extern for goto if inline register restrict return sizeof static struct switch typedef union volatile while signed unsigned _Bool _Complex _Imaginary');
  var C_TYPE = wordSet('void char short int long float double size_t ssize_t int8_t int16_t int32_t int64_t uint8_t uint16_t uint32_t uint64_t bool FILE time_t');
  

  var KT_KW = wordSet('as break class continue do else false for fun if in interface is null object package return super this throw true try typealias typeof val var when while data sealed companion init constructor by lazy suspend inline crossinline noinline reified operator infix tailrec vararg const expect actual abstract final open override private protected public internal import get set out');
  
  var PY_KW = wordSet('False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case');
  var PY_BUILTIN = wordSet('abs aiter all anext any ascii bin bool breakpoint bytearray bytes callable chr classmethod compile complex delattr dict dir divmod enumerate eval exec filter float format frozenset frozendict getattr globals hasattr hash help hex id input int isinstance issubclass iter len list locals map max memoryview min next object oct open ord pow print property range repr reversed round sentinel set setattr slice sorted staticmethod str sum super tuple type vars zip __import__ copyright credits exit license quit Exception ValueError TypeError IndexError KeyError NotImplemented Ellipsis __debug__ BaseException BaseExceptionGroup GeneratorExit KeyboardInterrupt SystemExit ArithmeticError FloatingPointError OverflowError AssertionError BufferError EOFError ExceptionGroup LookupError MemoryError UnboundLocalError BlockingIOError ChildProcessError ConnectionError BrokenPipeError ConnectionAbortedError ConnectionRefusedError ConnectionResetError FileExistsError InterruptedError IsADirectoryError NotADirectoryError ProcessLookupError ReferenceError NotImplementedError PythonFinalizationError StopAsyncIteration TabError SystemError UnicodeDecodeError UnicodeEncodeError UnicodeTranslateError Warning BytesWarning DeprecationWarning EncodingWarning FutureWarning ImportWarning PendingDeprecationWarning ResourceWarning RuntimeWarning SyntaxWarning UnicodeWarning UserWarning EnvironmentError IOError WindowsError ZeroDivisionError AttributeError ImportError ModuleNotFoundError NameError OSError FileNotFoundError PermissionError TimeoutError RuntimeError RecursionError StopIteration SyntaxError IndentationError UnicodeError');
  
  var JS_KW = wordSet('break case catch class const continue debugger default delete do else export extends finally for function if import in instanceof new return super switch this throw try typeof var void while with yield let static await async of get set null undefined true false');

  var JAVA_KW = wordSet('abstract assert break case catch class const continue default do else enum extends final finally for goto if implements import instanceof interface native new package private protected public return static strictfp super switch synchronized this throw throws transient try void volatile while var record sealed permits yield true false null');
  var JAVA_TYPE = wordSet('boolean byte char short int long float double String Object Integer Long Double Boolean Character');
  var SQL_KW = wordSet('SELECT FROM WHERE ORDER BY GROUP HAVING LIMIT OFFSET INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE ALTER DROP INDEX VIEW PRIMARY KEY FOREIGN REFERENCES NOT NULL DEFAULT UNIQUE JOIN LEFT INNER RIGHT FULL OUTER ON AS DISTINCT CASE WHEN THEN ELSE END AND OR NOT IN BETWEEN LIKE IS ASC DESC UNION ALL BEGIN TRANSACTION COMMIT ROLLBACK WITH');
  var C_OPT = { kw: C_KW, type: C_TYPE, preproc: true, charLit: true };
  var JAVA_OPT = { kw: JAVA_KW, type: JAVA_TYPE, charLit: true, rawStr: true };
  var KT_OPT = { kw: KT_KW, nestBlock: true, rawStr: true, charLit: true };
  var JS_OPT = { kw: JS_KW, charLit: true, tplStr: true, regex: true };

  
  function scanPython(code) {
    var toks = [];
    var i = 0, n = code.length;
    while (i < n) {
      var c = code[i];
      if (c === '\n') { pushTok(toks, '', '\n'); i++; continue; }
      if (c === ' ' || c === '\t' || c === '\r') { pushTok(toks, '', c); i++; continue; }
      
      if (c === '#') {
        var e = code.indexOf('\n', i); if (e < 0) e = n;
        pushTok(toks, 'com', code.slice(i, e));
        i = e; continue;
      }
      
      if (c === '"' || c === '\'') { i = scanPyString(code, i, toks, ''); continue; }
      
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(code[i + 1] || ''))) { i = scanNumber(code, i, toks); continue; }
      
      if (isIdStart(c)) {
        var j = i;
        while (j < n && isIdChar(code[j])) j++;
        var word = code.slice(i, j);
        if (/^(r|b|f|u|rb|br|rf|fr|bf|fb|ur|ru)$/i.test(word) && (code[j] === '"' || code[j] === '\'')) {
          i = scanPyString(code, j, toks, word);
          continue;
        }
        var type = '';
        if (PY_KW[word]) type = 'kw';
        else if (PY_BUILTIN[word]) type = 'fn';
        else {
          var k = j;
          while (k < n && (code[k] === ' ' || code[k] === '\t')) k++;
          if (code[k] === '(') type = 'fn';
          else if (/[A-Z]/.test(word.charAt(0))) type = 'type';
        }
        pushTok(toks, type, word);
        i = j; continue;
      }
      pushTok(toks, '', c); i++;
    }
    return toks;
  }
  

  function scanPyString(code, i, toks, prefix) {
    var n = code.length;
    var q = code[i];
    var triple = code[i + 1] === q && code[i + 2] === q;
    var j;
    if (triple) {
      j = i + 3;
      while (j < n) {
        if (code[j] === '\\') { j += 2; continue; }
        if (code[j] === q && code[j + 1] === q && code[j + 2] === q) { j += 3; break; }
        j++;
      }
    } else {
      j = i + 1;
      while (j < n) {
        var ch = code[j];
        if (ch === '\\') { j += 2; continue; }
        if (ch === q) { j++; break; }
        if (ch === '\n') break;
        j++;
      }
    }
    pushTok(toks, 'str', prefix + code.slice(i, j));
    return j;
  }

  
  

  function scanCSS(code) {
    var toks = [];
    var i = 0, n = code.length;
    var depth = 0;           
    var expectProp = false;  
    var inValue = false;     
    while (i < n) {
      var c = code[i];
      if (c === '/' && code[i + 1] === '*') {
        var e = code.indexOf('*/', i + 2); if (e < 0) e = n; else e += 2;
        pushTok(toks, 'com', code.slice(i, e));
        i = e; continue;
      }
      if (c === '"' || c === '\'') { i = scanQuoted(code, i, toks, c, false); continue; }
      if (c === '{') { depth++; expectProp = depth > 0; inValue = false; pushTok(toks, '', c); i++; continue; }
      if (c === '}') { depth--; expectProp = false; inValue = false; pushTok(toks, '', c); i++; continue; }
      if (c === ';') { if (depth > 0) { expectProp = true; inValue = false; } pushTok(toks, '', c); i++; continue; }
      if (c === ':') { if (expectProp) { inValue = true; expectProp = false; } pushTok(toks, '', c); i++; continue; }
      
      if (c === '@' && isIdStart(code[i + 1])) {
        var j1 = i + 1;
        while (j1 < n && (isIdChar(code[j1]) || code[j1] === '-')) j1++;
        pushTok(toks, 'kw', code.slice(i, j1));
        i = j1; continue;
      }
      
      if (c === '#' && inValue) {
        var j2 = i + 1;
        while (j2 < n && /[0-9A-Fa-f]/.test(code[j2])) j2++;
        if (j2 > i + 1) { pushTok(toks, 'num', code.slice(i, j2)); i = j2; continue; }
      }
      
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(code[i + 1] || ''))) {
        var j3 = i;
        while (j3 < n && /[0-9A-Za-z._%]/.test(code[j3])) j3++;
        pushTok(toks, 'num', code.slice(i, j3));
        i = j3; continue;
      }
      
      if (isIdStart(c) || (c === '-' && isIdStart(code[i + 1]))) {
        var j4 = i;
        if (code[j4] === '-') j4++;
        while (j4 < n && (isIdChar(code[j4]) || code[j4] === '-')) j4++;
        var word = code.slice(i, j4);
        var type = '';
        if (expectProp) {
          
          var k = j4;
          while (k < n && (code[k] === ' ' || code[k] === '\t')) k++;
          if (code[k] === ':') type = 'attr';
        } else if (inValue && code[j4] === '(') type = 'fn';
        pushTok(toks, type, word);
        i = j4; continue;
      }
      pushTok(toks, '', c); i++;
    }
    return toks;
  }

  
  


  function scanSQL(code) {
    var toks = [];
    var i = 0, n = code.length;
    while (i < n) {
      var c = code[i];
      if (c === '-' && code[i + 1] === '-') {
        var e1 = code.indexOf('\n', i); if (e1 < 0) e1 = n;
        pushTok(toks, 'com', code.slice(i, e1)); i = e1; continue;
      }
      if (c === '/' && code[i + 1] === '*') {
        var e2 = code.indexOf('*/', i + 2); e2 = e2 < 0 ? n : e2 + 2;
        pushTok(toks, 'com', code.slice(i, e2)); i = e2; continue;
      }
      if (c === "'" || c === '"') { i = scanQuoted(code, i, toks, c, false); continue; }
      if (/[0-9]/.test(c)) { i = scanNumber(code, i, toks); continue; }
      if (isIdStart(c)) {
        var j = i;
        while (j < n && isIdChar(code[j])) j++;
        var word = code.slice(i, j);
        var type = SQL_KW[word.toUpperCase()] ? 'kw' : '';
        if (!type) {
          var k = j;
          while (k < n && (code[k] === ' ' || code[k] === '\t')) k++;
          if (code[k] === '(') type = 'fn';
        }
        pushTok(toks, type, word);
        i = j; continue;
      }
      pushTok(toks, '', c); i++;
    }
    return toks;
  }

  function scanWeb(code) {
    var toks = [];
    var lower = code.toLowerCase();
    var i = 0, n = code.length;
    var inner = null;   
    while (i < n) {
      if (inner) {
        

        var closeTag = '</' + (inner === 'css' ? 'style' : 'script');
        var idx = lower.indexOf(closeTag, i);
        var end = idx < 0 ? n : idx;
        var chunk = code.slice(i, end);
        var sub = inner === 'css' ? scanCSS(chunk) : scanCStyle(chunk, JS_OPT);
        for (var s = 0; s < sub.length; s++) pushTok(toks, sub[s].t, sub[s].s);
        i = end;
        inner = null;
        continue;
      }
      var c = code[i];
      

      if (c === '<' && code[i + 1] === '!' && code[i + 2] === '-' && code[i + 3] === '-') {
        var e = code.indexOf('-->', i + 4); if (e < 0) e = n; else e += 3;
        pushTok(toks, 'com', code.slice(i, e));
        i = e; continue;
      }
      
      if (c === '<' && code[i + 1] === '!') {
        var e2 = code.indexOf('>', i); if (e2 < 0) e2 = n; else e2 += 1;
        pushTok(toks, 'pre', code.slice(i, e2));
        i = e2; continue;
      }
      
      var nx = code[i + 1] === '/' ? code[i + 2] : code[i + 1];
      if (c === '<' && nx && /[A-Za-z]/.test(nx)) {
        var res = scanTag(code, i, toks);
        i = res.next;
        if (res.opened === 'style') inner = 'css';
        else if (res.opened === 'script') inner = 'js';
        continue;
      }
      pushTok(toks, '', c); i++;
    }
    return toks;
  }
  

  function scanTag(code, i, toks) {
    var n = code.length, j = i;
    pushTok(toks, '', '<'); j++;
    var closing = false;
    if (code[j] === '/') { pushTok(toks, '', '/'); j++; closing = true; }
    var nameStart = j;
    while (j < n && /[A-Za-z0-9-]/.test(code[j])) j++;
    var name = code.slice(nameStart, j);
    pushTok(toks, 'tag', name);
    var selfClose = false;
    var afterEq = false;   
    while (j < n) {
      var c = code[j];
      if (c === '>') { pushTok(toks, '', '>'); j++; break; }
      if (c === '/' && code[j + 1] === '>') { pushTok(toks, '', '/>'); j += 2; selfClose = true; break; }
      if (c === ' ' || c === '\t' || c === '\n' || c === '\r') { pushTok(toks, '', c); j++; continue; }
      if (c === '=') { pushTok(toks, '', '='); j++; afterEq = true; continue; }
      if (c === '"' || c === '\'') { j = scanQuoted(code, j, toks, c, false); afterEq = false; continue; }
      var a0 = j;
      while (j < n && /[^\s=>\/]/.test(code[j])) j++;
      if (j === a0) { pushTok(toks, '', c); j++; continue; }   
      pushTok(toks, afterEq ? 'str' : 'attr', code.slice(a0, j));
      afterEq = false;
    }
    return { next: j, opened: (!closing && !selfClose) ? name.toLowerCase() : null };
  }

  
  function gengoHlTokenize(code, mode) {
    if (mode === 'c') return scanCStyle(code, C_OPT);
    if (mode === 'kotlin') return scanCStyle(code, KT_OPT);
    if (mode === 'java') return scanCStyle(code, JAVA_OPT);
    if (mode === 'javascript') return scanCStyle(code, JS_OPT);
    if (mode === 'css') return scanCSS(code);
    if (mode === 'sql') return scanSQL(code);
    if (mode === 'python') return scanPython(code);
    if (mode === 'web') return scanWeb(code);
    return [{ t: '', s: code }];
  }
  

  function gengoHlLinesHtml(code, mode) {
    var toks = gengoHlTokenize(code, mode);
    var lines = [''];
    for (var a = 0; a < toks.length; a++) {
      var parts = toks[a].s.split('\n');
      for (var b = 0; b < parts.length; b++) {
        if (b > 0) lines.push('');
        if (!parts[b]) continue;
        var html = esc(parts[b]);
        lines[lines.length - 1] += toks[a].t ? '<span class="tk-' + toks[a].t + '">' + html + '</span>' : html;
      }
    }
    return lines;
  }

  
  

  var HL_MAX_CHARS = 200000;   
  function gengoHlPaint() {
    var area = document.querySelector('.code-area');
    var mode = window.__gengoMode;
    var on = window.__gengoHl !== false &&
      (mode === 'python' || mode === 'c' || mode === 'web' || mode === 'kotlin' ||
      mode === 'java' || mode === 'javascript' || mode === 'sql' || mode === 'css');
    var code = editor.value;
    if (on && code.length > HL_MAX_CHARS) on = false;
    if (!on) {
      if (area) area.classList.remove('hl-on');
      return;
    }
    var htmlLines;
    try {
      htmlLines = gengoHlLinesHtml(code, mode);
    } catch (e) {
      if (area) area.classList.remove('hl-on');
      return;
    }
    var lineEls = backdrop.querySelectorAll('.line');
    
    if (lineEls.length !== htmlLines.length) {
      if (area) area.classList.remove('hl-on');
      return;
    }
    for (var i = 0; i < lineEls.length; i++) {
      lineEls[i].innerHTML = htmlLines[i] === '' ? ' ' : htmlLines[i];
    }
    if (area) area.classList.add('hl-on');
    

    if (typeof syncScroll === 'function') syncScroll();
  }

  

  var gengoHlOrigRender = renderEditor;
  renderEditor = function () {
    gengoHlOrigRender();
    gengoHlPaint();
  };

  
  window.gengoHlTokenize = gengoHlTokenize;
  window.gengoHlLinesHtml = gengoHlLinesHtml;
  window.gengoHlPaint = gengoHlPaint;

  

  renderEditor();
})();
