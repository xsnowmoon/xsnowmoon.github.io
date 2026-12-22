

"use strict";

function gengoCScan(code) {
  if (code.charCodeAt(0) === 0xFEFF) code = code.slice(1); 
  var rawLines = code.split('\n');
  var skelLines = [], ncLines = [], blockStart = [];
  var lexErrors = [];
  var state = 'code'; 
  var blockStartLine = 0;
  var skel = '', nc = '';
  for (var li = 0; li < rawLines.length; li++) {
    var line = rawLines[li];
    blockStart.push(state === 'block');
    var i = 0, contStr = false;
    while (i < line.length) {
      var c = line[i], n = (i + 1 < line.length) ? line[i + 1] : '';
      if (state === 'line') { i = line.length; break; }
      if (state === 'block') {
        if (c === '*' && n === '/') { state = 'code'; i += 2; } else { i++; }
        continue;
      }
      if (state === 'str' || state === 'chr') {
        var q = (state === 'str') ? '"' : "'";
        if (c === '\\') {
          if (i + 1 >= line.length) { contStr = true; i = line.length; }
          else { nc += c + line[i + 1]; i += 2; }
          continue;
        }
        if (c === q) { skel += q; nc += c; state = 'code'; i++; continue; }
        nc += c; i++; continue;
      }
      
      if (c === '/' && n === '/') { state = 'line'; nc += ' '; i = line.length; break; }
      if (c === '/' && n === '*') { state = 'block'; blockStartLine = li + 1; nc += ' '; i += 2; continue; }
      if (c === '"') { skel += '"'; nc += c; state = 'str'; i++; continue; }
      if (c === "'") { skel += "'"; nc += c; state = 'chr'; i++; continue; }
      skel += c; nc += c; i++;
    }
    if ((state === 'str' || state === 'chr') && !contStr) {
      lexErrors.push({
        line: li + 1, level: 'err', kind: 'c-lex',
        title: (state === 'str') ? '文字列が閉じていません' : '文字リテラルが閉じていません',
        hint: (state === 'str')
          ? '行の終わりまでに " がもう1つ必要です。文字列は1行の中で閉じてください。'
          : "行の終わりまでに ' がもう1つ必要です。1文字は 'a' のように書きます。"
      });
      state = 'code';
    }
    if (state === 'line') state = 'code';
    skelLines.push(skel); ncLines.push(nc);
    skel = ''; nc = '';
  }
  if (state === 'block') {
    lexErrors.push({
      line: blockStartLine, level: 'err', kind: 'c-lex',
      title: 'コメント（/* 〜 */）が閉じていません',
      hint: '/* で始めたコメントは */ で閉じます。閉じ忘れると、後ろのプログラムが全部コメントになってしまいます。'
    });
  }
  return { skelLines: skelLines, ncLines: ncLines, blockStart: blockStart, lexErrors: lexErrors };
}

function gengoCDepths(skelLines) {
  var startP = [], startB = [], startBr = [];
  var p = 0, b = 0, br = 0;
  for (var i = 0; i < skelLines.length; i++) {
    startP.push(p); startB.push(b); startBr.push(br);
    var s = skelLines[i];
    for (var j = 0; j < s.length; j++) {
      var c = s[j];
      if (c === '(') p++; else if (c === ')') p--;
      else if (c === '[') b++; else if (c === ']') b--;
      else if (c === '{') br++; else if (c === '}') br--;
    }
    if (p < 0) p = 0; if (b < 0) b = 0; if (br < 0) br = 0;
  }
  return { paren: startP, brack: startB, brace: startBr };
}

function gengoCLineStarts(lines) {
  var starts = [0];
  for (var i = 0; i < lines.length; i++) starts.push(starts[i] + lines[i].length + 1);
  return starts;
}
function gengoCLineOf(starts, idx) {
  var lo = 0, hi = starts.length - 1;
  while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (starts[mid] <= idx) lo = mid; else hi = mid - 1; }
  return lo + 1;
}

function gengoCMatchDelim(text, openIdx, open, close) {
  var depth = 0;
  for (var i = openIdx; i < text.length; i++) {
    if (text[i] === open) depth++;
    else if (text[i] === close) { depth--; if (depth === 0) return i; }
  }
  return -1;
}

function gengoCSplitTop(text) {
  var out = [], depth = 0, cur = '';
  var state = 'code';
  for (var i = 0; i < text.length; i++) {
    var c = text[i];
    if (state === 'str' || state === 'chr') {
      cur += c;
      if (c === '\\') { if (i + 1 < text.length) { cur += text[i + 1]; i++; } continue; }
      if ((state === 'str' && c === '"') || (state === 'chr' && c === "'")) state = 'code';
      continue;
    }
    if (c === '"') { state = 'str'; cur += c; continue; }
    if (c === "'") { state = 'chr'; cur += c; continue; }
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') depth--;
    if (c === ',' && depth === 0) { out.push(cur); cur = ''; continue; }
    cur += c;
  }
  out.push(cur);
  return out;
}

function gengoCParseArgs(text, openIdx) {
  var depth = 0, state = 'code', start = openIdx + 1;
  for (var i = openIdx; i < text.length; i++) {
    var c = text[i];
    if (state === 'str' || state === 'chr') {
      if (c === '\\') { i++; continue; }
      if ((state === 'str' && c === '"') || (state === 'chr' && c === "'")) state = 'code';
      continue;
    }
    if (c === '"') { state = 'str'; continue; }
    if (c === "'") { state = 'chr'; continue; }
    if (c === '(') depth++;
    else if (c === ')') {
      depth--;
      if (depth === 0) {
        var inner = text.slice(start, i);
        return { args: inner.trim() === '' ? [] : gengoCSplitTop(inner), end: i };
      }
    }
  }
  return null;
}

function gengoCLiteralText(arg) {
  var lits = [], rest = arg.replace(/"((?:\\.|[^"\\])*)"/g, function (_, c) { lits.push(c); return ''; });
  if (!lits.length || rest.trim() !== '') return null;
  return lits.join('');
}

function gengoCPrintfNeed(fmt) {
  var need = 0, i = 0;
  while (i < fmt.length) {
    if (fmt[i] !== '%') { i++; continue; }
    if (fmt[i + 1] === '%') { i += 2; continue; }
    var j = i + 1, stars = 0;
    while (j < fmt.length && '-+ #0\''.indexOf(fmt[j]) >= 0) j++;
    if (fmt[j] === '*') { stars++; j++; }
    else while (j < fmt.length && /\d/.test(fmt[j])) j++;
    if (fmt[j] === '.') {
      j++;
      if (fmt[j] === '*') { stars++; j++; }
      else while (j < fmt.length && /\d/.test(fmt[j])) j++;
    }
    if (fmt.substr(j, 2) === 'hh' || fmt.substr(j, 2) === 'll') j += 2;
    else if ('hlLjzt'.indexOf(fmt[j] || '') >= 0) j++;
    var conv = fmt[j];
    if (!conv || 'diuoxXfFeEgGaAcspn'.indexOf(conv) < 0) return -1;
    need += 1 + stars; i = j + 1;
  }
  return need;
}

function gengoCScanfSpecs(fmt) {
  var specs = [], i = 0;
  while (i < fmt.length) {
    if (fmt[i] !== '%') { i++; continue; }
    if (fmt[i + 1] === '%') { i += 2; continue; }
    var j = i + 1, suppressed = false;
    if (fmt[j] === '*') { suppressed = true; j++; }
    while (j < fmt.length && /\d/.test(fmt[j])) j++;
    if (fmt.substr(j, 2) === 'hh' || fmt.substr(j, 2) === 'll') j += 2;
    else if ('hlL'.indexOf(fmt[j] || '') >= 0) j++;
    var conv = fmt[j];
    if (conv === '[') {
      j++;
      if (fmt[j] === '^') j++;
      if (fmt[j] === ']') j++;
      while (j < fmt.length && fmt[j] !== ']') j++;
      if (j >= fmt.length) return null;
      j++;
      conv = 's'; 
    } else if (!conv || 'diuoxXfFeEgGaAcsp'.indexOf(conv) < 0) return null;
    else j++;
    specs.push({ suppressed: suppressed, conv: conv });
    i = j;
  }
  return specs;
}

function gengoCDeclMap(skelText) {
  var map = {};
  function regDeclarators(listText) {
    gengoCSplitTop(listText).forEach(function (piece) {
      var eq = piece.indexOf('=');
      var head = (eq >= 0 ? piece.slice(0, eq) : piece).trim();
      if (!head || head.indexOf('(') >= 0) return; 
      var m = head.match(/^[*\s]*([A-Za-z_]\w*)/);
      if (!m) return;
      var name = m[1];
      if (map[name]) return;
      if (/\[[^\]]*\]/.test(head)) map[name] = 'array';
      else if (/^\s*\*/.test(head)) map[name] = 'pointer';
      else map[name] = 'scalar';
    });
  }
  var type = '(?:(?:unsigned|signed)\\s+)?(?:int|long|short|char|double|float|void|size_t|_Bool|bool)|FILE|struct\\s+[A-Za-z_]\\w*|enum\\s+[A-Za-z_]\\w*';
  var declRe = new RegExp('(^|[;{}()])\\s*(?:const\\s+|static\\s+|extern\\s+|register\\s+|volatile\\s+)*(?:' + type + ')\\s+([^;{}]*);', 'g');
  var m;
  while ((m = declRe.exec(skelText))) regDeclarators(m[2]);
  
  var fnRe = /(?:^|[;{}])\s*[A-Za-z_][\w\s\*]*?\b([A-Za-z_]\w*)\s*\(([^()]*)\)\s*\{/g;
  while ((m = fnRe.exec(skelText))) {
    if (/^(if|for|while|switch|return|sizeof)$/.test(m[1])) continue;
    m[2].split(',').forEach(function (p) {
      p = p.trim();
      if (!p || p === 'void' || p === '...') return;
      var nm = p.match(/([A-Za-z_]\w*)\s*(?:\[[^\]]*\])?\s*$/);
      if (!nm || map[nm[1]]) return;
      if (/\[[^\]]*\]\s*$/.test(p)) map[nm[1]] = 'array';
      else if (p.indexOf('*') >= 0) map[nm[1]] = 'pointer';
      else map[nm[1]] = 'scalar';
    });
  }
  return map;
}


/* Makefile / シェルスクリプトの判定。C ではないタブを C として
   チェック・訂正・実行して壊さないための共通判定。
   戻り値: 'makefile' | 'shell' | null */
function gengoCDetectNonC(code, tabName) {
  var name = String(tabName || '').trim();
  if (/^(makefile|gnumakefile)(\..*)?$/i.test(name) || /\.mk$/i.test(name)) return 'makefile';
  if (/\.(sh|bash|zsh)$/i.test(name)) return 'shell';
  var text = String(code || '');
  if (/^#!\s*\/[^\n]*\b(sh|bash|zsh)\b/.test(text)) return 'shell';
  if (/#\s*include\s*[<"]/.test(text) || /\bint\s+main\s*\(/.test(text)) return null;
  var makeScore = 0, shellScore = 0;
  text.split('\n').forEach(function (l) {
    if (/^\t\S/.test(l)) makeScore += 2;
    if (/^\.PHONY\s*:/.test(l)) makeScore += 3;
    if (/^[A-Za-z0-9_.$()\/-]+\s*:(?!=)/.test(l)) makeScore += 1;
    if (/^[A-Z][A-Z0-9_]*\s*[:?+]?=\s*\S/.test(l)) makeScore += 1;
    if (/^\s*(gcc|cc|clang|g\+\+|rm\s+-|mkdir\s|cp\s|mv\s|echo\s|pwd\s*$|date\s*$|ls(\s|$)|set\s+-[a-z]|cd\s|export\s|chmod\s|\.\/)/.test(l)) shellScore++;
  });
  if (makeScore >= 3) return 'makefile';
  if (shellScore >= 1 && !/[;{}]/.test(text)) return 'shell';
  if (shellScore >= 2 && !/\b(if|for|while|return)\s*\(/.test(text)) return 'shell';
  return null;
}

/* 全タブを Worker の仮想ファイルシステムへ渡すための収集。
   - ファイル名らしいタブ（helper.h / lcd.c / Makefile など）はその名前で渡す。
     拡張子の無いタブ（旧仕様で lcd.h → lcd になったもの）は .h / .c の
     別名でも渡し、#include "lcd.h" が読めるようにする。
   - 実行中のコードが #include "x.h" し、対応する x.c タブがある場合や、
     呼び出している関数の定義が別タブの .c にある場合は、その .c を
     末尾で #include して「リンク」の代わりにする（PicoC は1ファイルしか
     実行できないため）。main を持つ .c タブは取り込まない。 */
function gengoCCollectTabFiles(code) {
  var files = {}, linked = [];
  var tabs = (typeof fileTabs !== 'undefined' && Array.isArray(fileTabs)) ? fileTabs : [];
  var active = (typeof activeTab !== 'undefined') ? activeTab : -1;
  var enc = (typeof TextEncoder !== 'undefined') ? new TextEncoder() : null;
  function put(name, text) {
    if (!name || files[name]) return;
    if (enc) { files[name] = enc.encode(text); return; }
    var bin = unescape(encodeURIComponent(text));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    files[name] = bytes;
  }
  tabs.forEach(function (t, i) {
    if (i === active) return;
    var name = String((t && t.name) || '').trim();
    if (!name || !/^[\w.\-\/]+$/.test(name)) return;
    var text = String((t && t.code) || '');
    put(name, text);
    var base = name.split('/').pop();
    put(base, text);
    if (!/\.[A-Za-z0-9]+$/.test(base)) { put(base + '.h', text); put(base + '.c', text); }
  });
  var src = String(code || '');
  var included = {}, headerBases = {};
  var im, incRe = /#\s*include\s*"([^"]+)"/g;
  while ((im = incRe.exec(src))) {
    included[im[1]] = true;
    included[im[1].split('/').pop()] = true;
    var hm = im[1].match(/([^\/]+)\.h$/i);
    if (hm) headerBases[hm[1]] = true;
  }
  var definedHere = {};
  var dm, defRe = /(?:^|[;{}])\s*[A-Za-z_][\w\s\*]*?\b([A-Za-z_]\w*)\s*\([^;{}]*\)\s*\{/g;
  while ((dm = defRe.exec(src))) definedHere[dm[1]] = true;
  var called = {};
  var cm, callRe = /\b([A-Za-z_]\w*)\s*\(/g;
  while ((cm = callRe.exec(src))) {
    if (!definedHere[cm[1]] && !/^(if|for|while|switch|return|sizeof|printf|scanf|fprintf|sprintf|snprintf|fscanf|sscanf|puts|putchar|getchar|fgets|fputs|fopen|fclose|malloc|calloc|realloc|free|strlen|strcpy|strcat|strcmp|memcpy|memset|exit|rand|srand|time|abs|sqrt|pow|sin|cos)$/.test(cm[1])) called[cm[1]] = true;
  }
  var externNames = {};
  var em, extRe = /\bextern\s+[^;{}]*?\b([A-Za-z_]\w*)\s*(?:\[[^\]]*\])?\s*;/g;
  while ((em = extRe.exec(src))) externNames[em[1]] = true;
  tabs.forEach(function (t, i) {
    if (i === active) return;
    var name = String((t && t.name) || '').trim();
    if (!/\.c$/i.test(name) || included[name]) return;
    var text = String((t && t.code) || '');
    if (/\bint\s+main\s*\(/.test(text)) return;
    var base = name.replace(/\.c$/i, '').split('/').pop();
    var want = !!headerBases[base];
    if (!want) {
      Object.keys(called).forEach(function (fn) {
        if (new RegExp('(^|[;{}])\\s*[A-Za-z_][\\w\\s\\*]*?\\b' + fn + '\\s*\\([^;{}]*\\)\\s*\\{').test(text)) want = true;
      });
    }
    if (!want) {
      Object.keys(externNames).forEach(function (vn) {
        if (new RegExp('(^|[;{}])\\s*(?:[A-Za-z_]\\w*\\s+)+' + vn + '\\s*(=[^;]*)?;').test(text)) want = true;
      });
    }
    if (want) linked.push(name);
  });
  var outCode = src;
  if (linked.length) {
    /* PicoC は extern 宣言と定義が同じファイルにあると再定義エラーになるため、
       リンクする .c で定義される変数の extern 宣言だけを取り除く */
    linked.forEach(function (n) {
      var text = '';
      tabs.forEach(function (t) { if (String(t.name || '').trim() === n) text = String(t.code || ''); });
      var vm, varRe = /^\s*(?:const\s+|static\s+)?(?:unsigned\s+|signed\s+)?(?:int|long|short|char|double|float|size_t|bool)\s+\*?\s*([A-Za-z_]\w*)\s*(?:\[[^\]]*\])?\s*(?:=[^;]*)?;/gm;
      while ((vm = varRe.exec(text))) {
        outCode = outCode.replace(new RegExp('^[^\n]*\\bextern\\b[^;\\n]*\\b' + vm[1] + '\\b[^;\\n]*;[^\n]*\n?', 'm'), '');
      }
    });
    if (outCode && outCode.charAt(outCode.length - 1) !== '\n') outCode += '\n';
    linked.forEach(function (n) {
      outCode += '#include "' + n + '" /* 別タブの実装をリンクする代わり */\n';
    });
  }
  return { code: outCode, files: files, linked: linked };
}

/* 意味まわりの検査（未定義の名前・再定義・const への代入・未初期化の使用・
   void* の直接参照・構造体への ++・文字列の == 比較・引用符の書き忘れ・
   { } の無い else の字下げ・平均の割る数・実行エンジン非対応の書き方）。
   誤検出を避けるため、確信の持てないものは指摘しない方針。 */
function gengoCSemanticIssues(src, skel, isPre, rawLines, tabName, knownNames, push, infos) {
  var KEYWORDS = {};
  'auto break case char const continue default do double else enum extern float for goto if inline int long register restrict return short signed sizeof static struct switch typedef union unsigned void volatile while _Bool _Complex _Imaginary bool true false'.split(' ').forEach(function (w) { KEYWORDS[w] = true; });
  var TYPES = {};
  'size_t ssize_t ptrdiff_t time_t clock_t FILE va_list int8_t int16_t int32_t int64_t uint8_t uint16_t uint32_t uint64_t intptr_t uintptr_t wchar_t div_t ldiv_t sig_atomic_t jmp_buf fpos_t'.split(' ').forEach(function (w) { TYPES[w] = true; });
  var STDLIB = {};
  ('printf scanf fprintf sprintf snprintf fscanf sscanf puts putchar getchar fgets fputs fgetc fputc fread fwrite fopen fclose fseek ftell rewind feof ferror fflush remove rename perror tmpfile ' +
   'malloc calloc realloc free exit abort atexit system getenv atoi atof atol strtol strtoul strtod rand srand abs labs div ldiv qsort bsearch ' +
   'strlen strcpy strncpy strcat strncat strcmp strncmp strchr strrchr strstr strtok memcpy memmove memset memcmp ' +
   'toupper tolower isalpha isdigit isalnum isspace isupper islower ispunct isprint iscntrl isxdigit ' +
   'sin cos tan asin acos atan atan2 sinh cosh tanh sqrt pow fabs floor ceil log log10 exp fmod ' +
   'time localtime gmtime mktime strftime difftime clock assert va_start va_arg va_end setjmp longjmp signal raise ' +
   'NULL EOF stdin stdout stderr SEEK_SET SEEK_CUR SEEK_END RAND_MAX INT_MAX INT_MIN UINT_MAX LONG_MAX LONG_MIN CHAR_BIT CHAR_MAX CHAR_MIN ' +
   'EXIT_SUCCESS EXIT_FAILURE CLOCKS_PER_SEC BUFSIZ FILENAME_MAX TMP_MAX M_PI HUGE_VAL NAN INFINITY').split(' ').forEach(function (w) { STDLIB[w] = true; });
  (knownNames || []).forEach(function (w) { if (w) STDLIB[w] = true; });

  var includes = [];
  rawLines.forEach(function (l) {
    var m = l.match(/^\s*#\s*include\s*([<"])([^>"]+)[>"]/);
    if (m) includes.push({ angle: m[1] === '<', name: m[2] });
  });
  var STD_HEADERS = {};
  'stdio.h stdlib.h string.h math.h ctype.h time.h stdbool.h limits.h float.h stddef.h stdint.h inttypes.h errno.h locale.h setjmp.h signal.h stdarg.h wchar.h wctype.h complex.h fenv.h tgmath.h iso646.h'.split(' ').forEach(function (h) { STD_HEADERS[h] = true; });
  var hasQuotedInclude = includes.some(function (x) { return !x.angle; });
  var hasUnknownAngle = includes.some(function (x) { return x.angle && !STD_HEADERS[x.name] && x.name !== 'assert.h'; });
  /* 自作ヘッダや外部ライブラリのヘッダがあると、宣言がそちらにある名前を
     未定義と決めつけられないので、未定義チェックは緩める */
  var lenientUndefined = hasQuotedInclude || hasUnknownAngle;

  /* プリプロセッサ行を空にしてトークン化（行数は保つ） */
  var codeLines = skel.map(function (l, i) { return isPre[i] ? '' : l; });
  var codeText = codeLines.join('\n');
  var starts = gengoCLineStarts(codeLines);
  var macros = {};
  rawLines.forEach(function (l) {
    var m = l.match(/^\s*#\s*define\s+([A-Za-z_]\w*)/);
    if (m) macros[m[1]] = true;
  });

  var toks = [];
  var tokRe = /[A-Za-z_]\w*|\d[\w.]*|""|''|==|!=|<=|>=|&&|\|\||\+\+|--|\+=|-=|\*=|\/=|%=|->|<<|>>|\.\.\.|[^\s]/g;
  var tm;
  while ((tm = tokRe.exec(codeText))) {
    toks.push({ v: tm[0], line: gengoCLineOf(starts, tm.index), idx: toks.length });
  }
  function tok(i) { return toks[i] || { v: '', line: 0, idx: i }; }
  function isId(t) { return /^[A-Za-z_]\w*$/.test(t.v); }

  /* カッコ対応 */
  var match = {};
  (function () {
    var stack = [], pairs = { ')': '(', ']': '[', '}': '{' };
    toks.forEach(function (t, i) {
      if (t.v === '(' || t.v === '[' || t.v === '{') stack.push(i);
      else if (pairs[t.v]) {
        for (var k = stack.length - 1; k >= 0; k--) {
          if (toks[stack[k]].v === pairs[t.v]) { match[stack[k]] = i; match[i] = stack[k]; stack.splice(k, 1); break; }
        }
      }
    });
  })();
  /* ブレース範囲（ブロック） */
  var blocks = [];
  toks.forEach(function (t, i) {
    if (t.v === '{' && match[i] != null) blocks.push({ open: i, close: match[i] });
  });
  function enclosingBlock(i) {
    var best = null;
    blocks.forEach(function (b) {
      if (b.open < i && i < b.close && (!best || b.open > best.open)) best = b;
    });
    return best;
  }

  /* struct / union / enum の定義範囲・タグ・列挙定数・typedef 名 */
  var typedefNames = {}, structTags = {}, enumConsts = {}, defRanges = [];
  var structTypeNames = {};
  for (var i = 0; i < toks.length; i++) {
    var t = toks[i];
    if ((t.v === 'struct' || t.v === 'union' || t.v === 'enum')) {
      var j = i + 1, tag = null;
      if (isId(tok(j))) { tag = tok(j).v; j++; }
      if (tok(j).v === '{' && match[j] != null) {
        defRanges.push({ open: j, close: match[j], kind: t.v });
        if (tag) { structTags[tag] = true; if (t.v !== 'enum') structTypeNames[tag] = true; }
        if (t.v === 'enum') {
          for (var k = j + 1; k < match[j]; k++) {
            if (isId(toks[k]) && (tok(k - 1).v === '{' || tok(k - 1).v === ',')) enumConsts[toks[k].v] = true;
          }
        }
        /* ローカル enum 定義は PicoC 非対応 */
        if (t.v === 'enum') {
          var enc = enclosingBlock(i);
          if (enc) {
            push(t.line, 'warn', 'c-picoc',
              '関数の中で enum を定義する書き方は、このツールの実行エンジンでは動きません',
              'C としては正しい書き方ですが、内蔵の実行エンジン（PicoC）は enum の定義を関数の外（ファイルの上の方）に置く形だけに対応しています。実行したい場合は、enum の定義を main の外へ移してください。',
              rawLines[t.line - 1]);
          }
        }
      }
    }
    if (t.v === 'typedef') {
      /* typedef ... 名前; の名前を型名として記録（関数ポインタ typedef は (*名前) ） */
      var depth = 0, lastId = null, fpName = null;
      for (var q = i + 1; q < toks.length; q++) {
        var qv = toks[q].v;
        if (qv === '{' || qv === '(' || qv === '[') depth++;
        else if (qv === '}' || qv === ')' || qv === ']') depth--;
        else if (qv === ';' && depth === 0) break;
        if (qv === '(' && tok(q + 1).v === '*' && isId(tok(q + 2))) fpName = tok(q + 2).v;
        if (depth === 0 && isId(toks[q]) && !KEYWORDS[qv] && !TYPES[qv]) lastId = qv;
      }
      var alias = fpName || lastId;
      if (alias) {
        typedefNames[alias] = true;
        /* typedef struct { ... } 名前; なら構造体型として記録 */
        for (var r = i + 1; r < q; r++) if (toks[r].v === 'struct' || toks[r].v === 'union') structTypeNames[alias] = true;
      }
    }
  }
  function inDefRange(i) {
    return defRanges.some(function (r) { return r.open < i && i < r.close; });
  }

  /* 関数定義・プロトタイプ */
  var functions = {}, funcDefs = [], sigNameIdx = {};
  for (i = 0; i < toks.length; i++) {
    if (!isId(toks[i]) || KEYWORDS[toks[i].v] || inDefRange(i)) continue;
    if (tok(i + 1).v !== '(' || match[i + 1] == null) continue;
    var prev = tok(i - 1).v;
    if (prev === '.' || prev === '->' || prev === '=') continue;
    var after = tok(match[i + 1] + 1).v;
    if (after !== '{' && after !== ';') continue;
    /* 宣言らしい位置か（直前が型・*・}・;・先頭） */
    if (!(i === 0 || prev === ';' || prev === '}' || prev === '{' || prev === '*' ||
          KEYWORDS[prev] || TYPES[prev] || typedefNames[prev] || structTags[prev] || isId(tok(i - 1)))) continue;
    /* 呼び出し文 `foo(x);` は直前が ; や { でも起きる。型らしい直前トークンが
       ある場合だけプロトタイプとみなす（定義は { が続くので区別できる） */
    var typeBefore = KEYWORDS[prev] || TYPES[prev] || typedefNames[prev] || structTags[prev] || prev === '*';
    if (after === ';' && !typeBefore) continue;
    if (after === '{' && !typeBefore && !(prev === ';' || prev === '}' || i === 0)) continue;
    functions[toks[i].v] = true;
    var params = [];
    var pStart = i + 2, pEnd = match[i + 1];
    var seg = [];
    function flushSeg() {
      var ids = seg.filter(function (x) { return isId(x) && !KEYWORDS[x.v] && !TYPES[x.v] && !typedefNames[x.v] && !structTags[x.v]; });
      if (ids.length) { params.push(ids[ids.length - 1].v); sigNameIdx[ids[ids.length - 1].idx] = true; }
      seg = [];
    }
    var pd = 0;
    for (var p = pStart; p < pEnd; p++) {
      if (toks[p].v === '(' || toks[p].v === '[') pd++;
      else if (toks[p].v === ')' || toks[p].v === ']') pd--;
      if (toks[p].v === ',' && pd === 0) flushSeg();
      else seg.push(toks[p]);
    }
    flushSeg();
    if (after === '{') {
      var bodyOpen = match[i + 1] + 1;
      funcDefs.push({ name: toks[i].v, nameIdx: i, params: params, bodyOpen: bodyOpen, bodyClose: match[bodyOpen], line: toks[i].line });
    }
  }
  function funcOf(i) {
    var found = null;
    funcDefs.forEach(function (f) { if (f.bodyOpen < i && i < f.bodyClose) found = f; });
    return found;
  }

  /* 宣言の収集 */
  var decls = [];
  var declNameIdx = {};
  var BASIC = { 'int': 1, 'char': 1, 'double': 1, 'float': 1, 'void': 1, 'bool': 1, '_Bool': 1 };
  function isTypeStart(i) {
    var v = tok(i).v;
    if (BASIC[v] || TYPES[v]) return true;
    if (v === 'unsigned' || v === 'signed' || v === 'long' || v === 'short') return true;
    if ((v === 'struct' || v === 'union' || v === 'enum') && isId(tok(i + 1)) && tok(i + 2).v !== '{') return true;
    if (typedefNames[v] && (isId(tok(i + 1)) || tok(i + 1).v === '*')) return true;
    return false;
  }
  function stmtStart(i) {
    if (i === 0) return true;
    var prev = tok(i - 1).v;
    return prev === ';' || prev === '{' || prev === '}' || prev === '(' || prev === ',' || prev === ':';
  }
  for (i = 0; i < toks.length; i++) {
    if (inDefRange(i)) continue;
    var start = i, isConst = false, isStatic = false, isExtern = false;
    var q2 = i;
    while (['const', 'static', 'extern', 'register', 'volatile', 'inline'].indexOf(tok(q2).v) >= 0) {
      if (tok(q2).v === 'const') isConst = true;
      if (tok(q2).v === 'static') isStatic = true;
      if (tok(q2).v === 'extern') isExtern = true;
      q2++;
    }
    /* 外部ライブラリの型（GtkWidget *window; など）も宣言として拾う */
    var unknownType = false;
    if (!isTypeStart(q2)) {
      if (isId(tok(q2)) && !KEYWORDS[tok(q2).v] && stmtStart(start) &&
          ((tok(q2 + 1).v === '*' && isId(tok(q2 + 2)) && ['=', ';', ',', '['].indexOf(tok(q2 + 3).v) >= 0) ||
           (isId(tok(q2 + 1)) && !KEYWORDS[tok(q2 + 1).v] && ['=', ';', ',', '['].indexOf(tok(q2 + 2).v) >= 0))) {
        unknownType = true;
      } else continue;
    }
    if (!stmtStart(start) && tok(start - 1).v !== ')') continue;
    /* 型部分を読み飛ばす */
    var typeName = tok(q2).v, isStructType = false;
    if (unknownType) {
      q2++;
    } else if (typeName === 'struct' || typeName === 'union' || typeName === 'enum') {
      isStructType = typeName !== 'enum';
      q2 += 2;
    } else {
      while (['unsigned', 'signed', 'long', 'short', 'int', 'char', 'double', 'float', 'void', 'bool', '_Bool'].indexOf(tok(q2).v) >= 0 || TYPES[tok(q2).v] || typedefNames[tok(q2).v]) {
        if (typedefNames[tok(q2).v] && structTypeNames[tok(q2).v]) isStructType = true;
        if (tok(q2).v === 'const') isConst = true;
        q2++;
        if (tok(q2).v === 'const') { isConst = true; q2++; }
      }
    }
    if (tok(q2).v === 'const') { isConst = true; q2++; }
    /* 宣言子リスト */
    var guard = 0;
    while (q2 < toks.length && guard++ < 50) {
      var ptr = 0, constAfterPtr = false;
      while (tok(q2).v === '*' || tok(q2).v === 'const') {
        if (tok(q2).v === '*') ptr++;
        else if (ptr > 0) constAfterPtr = true;
        q2++;
      }
      var nameIdx = -1, isFuncPtr = false;
      if (tok(q2).v === '(' && tok(q2 + 1).v === '*' && isId(tok(q2 + 2))) {
        nameIdx = q2 + 2; isFuncPtr = true; ptr = Math.max(ptr, 1);
        q2 = (match[q2] != null ? match[q2] + 1 : q2 + 4);
        if (tok(q2).v === '(' && match[q2] != null) q2 = match[q2] + 1;
      } else if (isId(tok(q2)) && !KEYWORDS[tok(q2).v]) {
        nameIdx = q2; q2++;
      } else break;
      var isArray = false;
      while (tok(q2).v === '[' && match[q2] != null) { isArray = true; q2 = match[q2] + 1; }
      if (tok(q2).v === '(' && match[q2] != null && !isFuncPtr) {
        /* プロトタイプ／関数定義：変数ではない */
        functions[tok(nameIdx).v] = true;
        q2 = match[q2] + 1;
        /* 関数定義の本体 { ... } は飛ばさない（中の宣言も集めるため） */
        break;
      }
      var hasInit = false;
      if (tok(q2).v === '=') {
        hasInit = true; q2++;
        var d2 = 0;
        while (q2 < toks.length) {
          var vv = tok(q2).v;
          if (vv === '(' || vv === '[' || vv === '{') d2++;
          else if (vv === ')' || vv === ']' || vv === '}') { if (d2 === 0) break; d2--; }
          else if ((vv === ',' || vv === ';') && d2 === 0) break;
          q2++;
        }
      }
      var encB = enclosingBlock(nameIdx);
      var fn = funcOf(nameIdx);
      decls.push({
        name: tok(nameIdx).v, nameIdx: nameIdx, line: tok(nameIdx).line,
        typeName: typeName, ptr: ptr, isArray: isArray, isFuncPtr: isFuncPtr,
        isStruct: isStructType && ptr === 0 && !isArray,
        isVoidPtr: typeName === 'void' && ptr >= 1,
        isCharArray: typeName === 'char' && isArray,
        isCharPtr: typeName === 'char' && ptr >= 1,
        hasInit: hasInit, isExtern: isExtern, isStatic: isStatic,
        isConstVar: constAfterPtr || (isConst && ptr === 0),
        blockOpen: encB ? encB.open : -1, blockClose: encB ? encB.close : toks.length,
        func: fn ? fn.name : null, funcBodyOpen: fn ? fn.bodyOpen : -1,
        inFor: tok(start - 1).v === '(' && tok(start - 2).v === 'for'
      });
      declNameIdx[nameIdx] = true;
      if (isFuncPtr) {
        push(tok(nameIdx).line, 'warn', 'c-picoc',
          '関数ポインタの宣言は、このツールの実行エンジンでは動きません',
          'C としては正しい書き方ですが、内蔵の実行エンジン（PicoC）は関数ポインタの宣言に対応していません。普通のコンパイラ（gcc など）ではそのまま動きます。',
          rawLines[tok(nameIdx).line - 1]);
      }
      if (tok(q2).v === ',') { q2++; continue; }
      break;
    }
    i = Math.max(i, q2 - 1);
  }

  /* パラメータも宣言として扱う（再定義・未定義判定用） */
  funcDefs.forEach(function (f) {
    f.params.forEach(function (pn) {
      decls.push({
        name: pn, nameIdx: f.nameIdx, line: f.line, typeName: '', ptr: 0,
        isArray: false, isFuncPtr: false, isStruct: false, isVoidPtr: false,
        isCharArray: false, isCharPtr: false, hasInit: true, isExtern: false,
        isStatic: false, isConstVar: false, isParam: true,
        blockOpen: f.bodyOpen, blockClose: f.bodyClose, func: f.name, funcBodyOpen: f.bodyOpen
      });
    });
  });

  function visibleDecl(name, useIdx) {
    var best = null;
    decls.forEach(function (d) {
      if (d.name !== name) return;
      if (d.isParam) {
        if (d.blockOpen < useIdx && useIdx < d.blockClose) best = d;
        return;
      }
      if (d.nameIdx < useIdx && d.blockOpen < useIdx && useIdx < d.blockClose) {
        if (!best || d.blockOpen >= best.blockOpen) best = d;
      }
    });
    return best;
  }
  function anyDecl(name) {
    return decls.some(function (d) { return d.name === name; });
  }

  /* 再定義（同じブロック内） */
  var seenDecl = {};
  decls.forEach(function (d) {
    if (!d.func || d.isExtern || d.inFor) return;
    var key = d.funcBodyOpen + ':' + d.blockOpen + ':' + d.name;
    if (seenDecl[key] && !d.isParam) {
      push(d.line, 'err', 'c-redefine',
        '変数「' + d.name + '」が同じ場所で2回宣言されています',
        '同じブロックの中で同じ名前の変数は1回しか宣言できません。' + seenDecl[key] + '行目にも「' + d.name + '」の宣言があります。値を変えたいだけなら、型を書かずに「' + d.name + ' = 値;」と代入してください。',
        rawLines[d.line - 1]);
    } else if (!seenDecl[key]) {
      seenDecl[key] = d.line;
    }
  });

  /* 識別子の出現を走査 */
  var reportedUndef = {}, reportedUninit = {};
  var assignOps = { '=': 1, '+=': 1, '-=': 1, '*=': 1, '/=': 1, '%=': 1 };
  function firstAssignIdx(d) {
    /* 宣言より後で、その変数へ値が入る最初の位置（無ければ Infinity） */
    for (var k = d.nameIdx + 1; k < d.blockClose && k < toks.length; k++) {
      if (toks[k].v !== d.name || declNameIdx[k]) continue;
      var nx = tok(k + 1).v, pv = tok(k - 1).v;
      if (pv === '.' || pv === '->') continue;
      if (nx === '=') return k;
      if (pv === '&' && tok(k + 2).v !== '=') return k; /* scanf(&x) などで入る */
    }
    return Infinity;
  }
  for (i = 0; i < toks.length; i++) {
    var tk = toks[i];
    if (!isId(tk) || KEYWORDS[tk.v] || TYPES[tk.v] || typedefNames[tk.v] || structTags[tk.v]) continue;
    if (inDefRange(i) || declNameIdx[i] || sigNameIdx[i]) continue;
    var prevV = tok(i - 1).v, nextV = tok(i + 1).v;
    if (prevV === '.' || prevV === '->' || prevV === 'goto') continue;
    if (nextV === ':' && (prevV === ';' || prevV === '{' || prevV === '}')) continue; /* ラベル */
    if (prevV === 'struct' || prevV === 'union' || prevV === 'enum') continue;
    var decl = visibleDecl(tk.v, i);

    if (decl) {
      /* const への代入 */
      if (decl.isConstVar && prevV !== '*' &&
          (assignOps[nextV] || nextV === '++' || nextV === '--' || prevV === '++' || prevV === '--')) {
        push(tk.line, 'err', 'c-const',
          'const の「' + tk.v + '」に値を入れ直そうとしています',
          'const を付けた変数は、宣言のときに決めた値から変えられません（' + decl.line + '行目で const 宣言されています）。値を変えたい場合は const を外してください。',
          rawLines[tk.line - 1]);
      }
      /* void* の直接参照 */
      if (decl.isVoidPtr && prevV === '*' && tok(i - 2).v !== '=') {
        push(tk.line, 'err', 'c-voidptr',
          'void ポインタ「' + tk.v + '」の中身を直接読もうとしています',
          'void* は「場所だけ」で、指す先の型が分からないため *' + tk.v + ' とは読めません。*(int *)' + tk.v + ' のように、元の型のポインタへキャストしてから読んでください。',
          rawLines[tk.line - 1]);
      }
      if (decl.isVoidPtr && nextV === '[') {
        push(tk.line, 'err', 'c-voidptr',
          'void ポインタ「' + tk.v + '」を配列のように使っています',
          'void* のままでは要素の大きさが分からないため ' + tk.v + '[...] とは書けません。元の型のポインタへキャストしてください。',
          rawLines[tk.line - 1]);
      }
      /* 構造体への ++ / -- / 比較 */
      if (decl.isStruct && (nextV === '++' || nextV === '--' || prevV === '++' || prevV === '--')) {
        push(tk.line, 'err', 'c-structop',
          '構造体「' + tk.v + '」そのものを増やしたり減らしたりはできません',
          '構造体は複数の値をまとめたものなので、' + tk.v + '++ のような計算はできません。中のメンバー（' + tk.v + '.メンバー名）を1つずつ増やしてください。',
          rawLines[tk.line - 1]);
      }
      if (decl.isStruct && (nextV === '==' || nextV === '!=')) {
        push(tk.line, 'err', 'c-structop',
          '構造体「' + tk.v + '」同士を == で比べることはできません',
          '構造体の比較は、メンバーを1つずつ比べる必要があります。',
          rawLines[tk.line - 1]);
      }
      /* 文字列の == 比較 */
      if ((decl.isCharArray || decl.isCharPtr) && (nextV === '==' || nextV === '!=') && tok(i + 2).v === '""') {
        push(tk.line, 'warn', 'c-streq',
          '文字列を ' + nextV + ' で比べています',
          '文字列の変数を == で比べると、中身ではなく「場所」が比べられてしまいます。中身を比べるときは strcmp(' + tk.v + ', "文字列") == 0 のように strcmp を使います（#include <string.h> が必要です）。',
          rawLines[tk.line - 1]);
      }
      if ((decl.isCharArray || decl.isCharPtr) && (prevV === '==' || prevV === '!=') && tok(i - 2).v === '""') {
        push(tk.line, 'warn', 'c-streq',
          '文字列を ' + prevV + ' で比べています',
          '文字列の変数を == で比べると、中身ではなく「場所」が比べられてしまいます。中身を比べるときは strcmp を使います（#include <string.h> が必要です）。',
          rawLines[tk.line - 1]);
      }
      /* 未初期化の使用 */
      if (decl.func && !decl.hasInit && !decl.isStatic && !decl.isArray && !decl.isStruct && !decl.isParam &&
          nextV !== '=' && prevV !== '&' && !reportedUninit[decl.name + '@' + decl.nameIdx]) {
        if (i < firstAssignIdx(decl)) {
          reportedUninit[decl.name + '@' + decl.nameIdx] = true;
          push(tk.line, 'warn', 'c-uninit',
            '変数「' + tk.v + '」は値が入っていないまま使われています',
            decl.line + '行目で宣言されていますが、使う前に値が入っていません。入っていない変数の中身は不定（何が入っているか分からない）です。宣言のときに初期値を入れるか、使う前に代入してください。',
            rawLines[tk.line - 1]);
        }
      }
      continue;
    }

    /* 未定義の名前 */
    if (functions[tk.v] || STDLIB[tk.v] || macros[tk.v] || enumConsts[tk.v]) continue;
    if (nextV === '(' && prevV !== '.' && funcDefs.some(function (f) { return f.nameIdx === i; })) continue;
    var fnHere = funcOf(i);
    if (!fnHere && !anyDecl(tk.v)) {
      /* 関数の外（初期化子など）は緩めに */
      if (lenientUndefined) continue;
    }
    if (reportedUndef[tk.v]) continue;
    var declaredElsewhere = decls.filter(function (d) { return d.name === tk.v && d.func && (!fnHere || d.func !== fnHere.name); });
    var declaredLater = decls.some(function (d) { return d.name === tk.v && d.nameIdx > i; });
    if (lenientUndefined && !declaredElsewhere.length) continue;
    reportedUndef[tk.v] = true;
    var hint;
    if (declaredElsewhere.length) {
      hint = '「' + tk.v + '」は別の関数（' + declaredElsewhere[0].func + '）の中で作られた変数なので、この関数からは見えません。関数の中で作った変数は、その関数の中だけで使えます。値を渡したい場合は、引数として渡すか、戻り値で受け取ってください。';
    } else if (declaredLater) {
      hint = '「' + tk.v + '」はこの行より後で宣言されています。C では、変数は使う前に宣言が必要です。宣言をこの行より前へ移してください。';
    } else {
      var similar = null;
      decls.forEach(function (d) {
        if (d.name.toLowerCase() === tk.v.toLowerCase() && d.name !== tk.v) similar = d.name;
      });
      hint = similar
        ? 'もしかして「' + similar + '」のことですか？ C では大文字と小文字が区別されるので、宣言したときとまったく同じ綴りで書いてください。'
        : 'この名前の変数や関数は、プログラムの中に作られていません。綴りの間違いがないか、先に宣言・定義してから使っているか確認してください。';
    }
    push(tk.line, 'err', 'c-undefined',
      '「' + tk.v + '」という名前は定義されていません', hint, rawLines[tk.line - 1]);
  }

  /* 文字列の直後に裸の文字（引用符の書き忘れ） */
  codeLines.forEach(function (l, li) {
    var m = l.match(/""\s*([^\s;),+\-*\/%<>=!&|?:.\[\]{}"']+)/);
    if (m && !/^\s*#/.test(rawLines[li])) {
      push(li + 1, 'err', 'c-quote',
        '文字列の外に「' + m[1] + '」がそのまま書かれています',
        '文字列の中に入れたい文字は " " の内側に書きます。途中で " を閉じてしまうと、その後ろの文字がプログラムとして読まれてしまいます。文字列の中で " そのものを表示したいときは \\" と書きます。',
        rawLines[li]);
    }
  });

  /* { } の無い if / else / for / while と字下げの食い違い */
  (function () {
    function indentOf(l) {
      var m = l.match(/^[ \t]*/)[0];
      return m.replace(/\t/g, '    ').length;
    }
    for (var li = 0; li < skel.length; li++) {
      if (isPre[li]) continue;
      var t = skel[li].trim();
      if (!/^(}\s*)?(else|if\s*\(|else\s+if\s*\(|for\s*\(|while\s*\()/.test(t)) continue;
      if (/\{\s*$/.test(t) || /;\s*$/.test(t)) continue;
      if (/^(if|else\s+if|for|while)\b/.test(t) && t.indexOf(')') < 0) continue;
      var body = -1, after = -1;
      for (var a = li + 1; a < skel.length; a++) { if (skel[a].trim() !== '') { body = a; break; } }
      if (body < 0) continue;
      var bodyT = skel[body].trim();
      if (bodyT.charAt(0) === '{' || /^(if|else|for|while|do|switch)\b/.test(bodyT)) continue;
      for (var b = body + 1; b < skel.length; b++) { if (skel[b].trim() !== '') { after = b; break; } }
      if (after < 0) continue;
      var afterT = skel[after].trim();
      if (/^(else|case|default)\b/.test(afterT) || afterT.charAt(0) === '}') continue;
      if (indentOf(rawLines[after]) >= indentOf(rawLines[body]) &&
          indentOf(rawLines[after]) > indentOf(rawLines[li])) {
        push(after + 1, 'warn', 'c-elseindent',
          'この行は字下げの見た目と違い、条件の外で実行されます',
          '{ } が無いとき、if / else / for / while の効き目は次の1文だけです。この行は字下げされていても条件と関係なく毎回実行されます。まとめて条件の中に入れたい場合は { } で囲んでください。',
          rawLines[after]);
      }
    }
  })();

  /* 平均らしい関数の割る数・関数名と演算の食い違い */
  funcDefs.forEach(function (f) {
    if (/^(add|plus|sum)/i.test(f.name) || /^(subtract|minus|diff)/i.test(f.name)) {
      var wantMinus = /^(subtract|minus|diff)/i.test(f.name);
      for (var k2 = f.bodyOpen; k2 < f.bodyClose; k2++) {
        if (toks[k2].v === 'return' && isId(tok(k2 + 1)) && isId(tok(k2 + 3)) &&
            tok(k2 + 2).v === (wantMinus ? '+' : '-')) {
          push(toks[k2].line, 'warn', 'c-nameop',
            '関数名と計算が合っていないかもしれません',
            '関数 ' + f.name + ' は名前から「' + (wantMinus ? '引き算' : '足し算') + '」のようですが、' +
            (wantMinus ? '足し算' : '引き算') + 'の結果を返しています。意図した計算か確認してください。',
            rawLines[toks[k2].line - 1]);
        }
      }
    }
    if (!/average|mean/i.test(f.name) || f.params.length < 2) return;
    for (var k = f.bodyOpen; k < f.bodyClose; k++) {
      if (toks[k].v === '/' && /^\d+(\.\d+)?$/.test(tok(k + 1).v)) {
        var divisor = parseFloat(tok(k + 1).v);
        var hasPlus = false;
        for (var q3 = f.bodyOpen; q3 < k; q3++) if (toks[q3].v === '+') hasPlus = true;
        if (hasPlus && divisor !== f.params.length) {
          push(toks[k].line, 'warn', 'c-average',
            '平均の割る数が合っていないかもしれません',
            '関数 ' + f.name + ' は ' + f.params.length + ' 個の値を受け取っていますが、合計を ' + tok(k + 1).v + ' で割っています。平均は「合計 ÷ 個数」なので、割る数は ' + f.params.length + ' のはずです。',
            rawLines[toks[k].line - 1]);
        }
      }
    }
  });

  /* 実行エンジン（PicoC）非対応・外部ライブラリの案内 */
  var picocNotes = [
    { re: /#\s*include\s*<assert\.h>/, title: 'assert.h は、このツールの実行エンジンには入っていません',
      hint: 'C としては正しい書き方ですが、内蔵の実行エンジン（PicoC）には assert.h が無いため、このツールでは実行できません。普通のコンパイラ（gcc など）ではそのまま動きます。' },
    { re: /#\s*include\s*<sqlite3\.h>/, title: 'SQLite は外部ライブラリのため、このツールでは実行できません',
      hint: 'sqlite3.h は C の標準には含まれません。自分のパソコンで動かすには SQLite の開発用ライブラリを入れて、gcc main.c -lsqlite3 のようにリンクする必要があります。このサンプルは読み方・書き方の参考として使ってください。' },
    { re: /#\s*include\s*<gtk\//, title: 'GTK は外部ライブラリのため、このツールでは実行できません',
      hint: 'gtk/gtk.h は C の標準には含まれません。自分のパソコンで動かすには GTK の開発用ライブラリを入れて、gcc main.c $(pkg-config --cflags --libs gtk+-3.0) のようにリンクする必要があります。このサンプルは参考として使ってください。' },
    { re: /#\s*include\s*<curl\//, title: 'libcurl は外部ライブラリのため、このツールでは実行できません',
      hint: 'curl/curl.h は C の標準には含まれません。自分のパソコンで動かすには libcurl の開発用ライブラリを入れて、gcc main.c -lcurl のようにリンクする必要があります。このサンプルは参考として使ってください。' },
    { re: /\bsize_t\b/, title: 'size_t は、このツールの実行エンジンでは使えません',
      hint: 'C としては正しい書き方ですが、内蔵の実行エンジン（PicoC）は size_t という型名を知りません。実行したい場合は int や unsigned int に置き換えてください（普通のコンパイラでは size_t のままで動きます）。' },
    { re: /\blong\s+long\b/, title: 'long long は、このツールの実行エンジンでは使えません',
      hint: 'C としては正しい書き方ですが、内蔵の実行エンジン（PicoC）は long long に対応していません。実行したい場合は long に置き換えてください。' },
    { re: /\binline\s+[A-Za-z_]/, title: 'inline 関数は、このツールの実行エンジンでは使えません',
      hint: 'C としては正しい書き方ですが、内蔵の実行エンジン（PicoC）は inline に対応していません。実行したい場合は inline を外してください（static だけでも動きます）。' },
    { re: /\(\s*void\s*\*\s*\)\s*[A-Za-z_]\w*\s*;/, title: '関数のアドレスを void* に入れる書き方は、このツールの実行エンジンでは動きません',
      hint: 'C としては環境依存の書き方で、内蔵の実行エンジン（PicoC）ではエラーになります。普通のコンパイラでは動く場合があります。' },
    { re: /^\s*#\s*(if|elif)\b[^\n]*(>=|<=|==|!=|>|<)/m, title: '#if で数値を比べる書き方は、このツールの実行エンジンでは動きません',
      hint: 'C としては正しい書き方ですが、内蔵の実行エンジン（PicoC）は #if の比較式に対応していません（#ifdef / #ifndef は使えます）。普通のコンパイラではそのまま動きます。' },
    { re: /\b(qsort|bsearch)\s*\(/, title: '実行エンジン未対応の関数です',
      hint: 'C としては正しい書き方ですが、内蔵の実行エンジン（PicoC）には qsort／bsearch が無いため、このツールでは実行できません。普通のコンパイラ（gcc など）ではそのまま動きます。' },
    { re: /\b(printf|fprintf|sprintf|snprintf|scanf|fscanf|sscanf)\s*\(\s*"[^"]*%\*/, title: '実行エンジン未対応の書式です',
      hint: '幅や精度を引数で渡す書式（%*d、%.*f など）は、内蔵の実行エンジン（PicoC）では正しく表示されません。幅を数字で書く（%8d、%.2f など）と実行できます。普通のコンパイラではそのまま動きます。' },
    { re: /\b(printf|fprintf|sprintf|snprintf)\s*\(\s*"[^"]*%\d+\$/, title: '実行エンジン未対応の書式です',
      hint: '位置指定の書式（%2$s など）は、内蔵の実行エンジン（PicoC）では正しく表示されません。引数の順番どおりに書くと実行できます。普通のコンパイラではそのまま動きます。' }
  ];
  picocNotes.forEach(function (note) {
    var lines2 = src.split('\n');
    for (var li = 0; li < lines2.length; li++) {
      if (note.re.test(lines2[li])) {
        push(li + 1, 'warn', 'c-picoc', note.title, note.hint, rawLines[li]);
        break;
      }
    }
  });

  /* ポインタをそのまま条件にする書き方（宣言がポインタの変数だけ） */
  (function () {
    var ptrNames = {};
    var declRe = /\b(?:char|int|double|float|long|short|void|FILE|unsigned)\s*\*\s*([A-Za-z_]\w*)/g;
    var dm;
    while ((dm = declRe.exec(src)) !== null) ptrNames[dm[1]] = true;
    src.split('\n').forEach(function (line, li) {
      var cm = line.match(/\b(?:if|while)\s*\(\s*([A-Za-z_]\w*)\s*\)/);
      if (cm && ptrNames[cm[1]]) {
        push(li + 1, 'warn', 'c-picoc', 'ポインタの真偽判定は実行エンジン未対応です',
          'if (' + cm[1] + ') のようにポインタをそのまま条件にする書き方は、内蔵の実行エンジン（PicoC）ではエラーになる場合があります。if (' + cm[1] + ' != NULL) と書くと実行できます。普通のコンパイラではそのまま動きます。',
          rawLines[li]);
      }
    });
  })();

  /* main が無い部品ファイルの案内 */
  if (!functions.main && funcDefs.length && !/\.h$/i.test(String(tabName || ''))) {
    infos.push({
      title: 'main 関数がありません',
      hint: 'このファイルだけでは実行できません（プログラムの入口 main が無いためです）。他のファイルから使われる部品ファイルなら正常です。実行したい場合は、main のあるタブを開いて実行してください。'
    });
  }
}

function gengoCCheck(code, tabName, knownNames) {
  var issues = [], infos = [];
  if (!code || !code.trim()) return { issues: issues, infos: infos };
  var nonC = gengoCDetectNonC(code, tabName);
  if (nonC) {
    infos.push({
      title: nonC === 'makefile' ? 'これは Makefile です（C のプログラムではありません）' : 'これはシェルスクリプトです（C のプログラムではありません）',
      hint: nonC === 'makefile'
        ? 'Makefile は、コンパイルの手順を make コマンドへ伝えるためのファイルです。C のチェック・自動訂正・実行の対象にはしません（レシピ行の先頭のタブが消えると壊れてしまうためです）。実行したい場合は、main のある .c タブを開いてください。'
        : 'シェルスクリプトは、ターミナルで実行するコマンドの並びです。C のチェック・自動訂正・実行の対象にはしません。実行したい場合は、main のある .c タブを開いてください。'
    });
    return { issues: issues, infos: infos, nonC: nonC };
  }
  var src = (code.charCodeAt(0) === 0xFEFF) ? code.slice(1) : code;
  var rawLines = src.split('\n');
  var scan = gengoCScan(src);
  var skel = scan.skelLines;
  var depths = gengoCDepths(skel);
  var skelText = skel.join('\n');
  var ncText = scan.ncLines.join('\n');
  var ncStarts = gengoCLineStarts(scan.ncLines);

  function push(line, level, kind, title, hint, srcline) {
    var o = { line: line, level: level, kind: kind, title: title, hint: hint };
    if (srcline != null) o.srcline = srcline;
    issues.push(o);
  }

  
  scan.lexErrors.forEach(function (e) { issues.push(e); });
  var lexErrLines = {};
  scan.lexErrors.forEach(function (e) { lexErrLines[e.line] = true; });

  
  var isPre = [], preCont = false;
  for (var i = 0; i < skel.length; i++) {
    var rawT = rawLines[i].trim();
    var isP = preCont || /^\s*#/.test(skel[i]);
    isPre.push(isP);
    preCont = isP && /\\\s*$/.test(rawLines[i]);
  }

  
  var fwRe = /[\uFF01-\uFF5E\u3000]/;
  for (i = 0; i < skel.length; i++) {
    var fm = skel[i].match(fwRe);
    if (fm) {
      var ch = fm[0];
      var half = (ch === '\u3000') ? '（半角スペース）' : '「' + String.fromCharCode(ch.charCodeAt(0) - 0xFEE0) + '」';
      push(i + 1, 'err', 'c-zenkaku',
        '全角の「' + ch + '」が混ざっています',
        'プログラムの記号は半角で書きます。全角の「' + ch + '」は ' + half + ' に直してください。「🪄 自動訂正」でも直せます。',
        rawLines[i]);
    }
  }

  
  for (i = 0; i < rawLines.length; i++) {
    var im = rawLines[i].trim().match(/^#\s*include\b(.*)$/);
    if (!im) continue;
    var rest = im[1].trim();
    if (rest === '') {
      push(i + 1, 'err', 'c-include', '#include にファイル名がありません',
        '#include <stdio.h> のように、読み込むファイル名を書きます。', rawLines[i]);
    } else if (rest[0] === '<') {
      if (rest.indexOf('>') < 0) push(i + 1, 'err', 'c-include', '#include の > がありません',
        '#include <stdio.h> のように、ファイル名は < と > で囲みます。', rawLines[i]);
    } else if (rest[0] === '"') {
      if (rest.indexOf('"', 1) < 0 && !lexErrLines[i + 1]) push(i + 1, 'err', 'c-include', '#include の " が閉じていません',
        '#include "ファイル名" のように、ファイル名は " と " で囲みます。', rawLines[i]);
    } else if (/^[A-Za-z_]/.test(rest)) {
      push(i + 1, 'err', 'c-include', '#include の < > がありません',
        '#include <stdio.h> のように、ファイル名は < と >（または " と "）で囲みます。', rawLines[i]);
    }
  }

  
  (function () {
    var stack = [];
    var pairs = { ')': '(', ']': '[', '}': '{' };
    var names = { '(': '（', ')': '）', '[': '［', ']': '］', '{': '｛', '}': '｝' };
    var stop = false;
    for (var li = 0; li < skel.length && !stop; li++) {
      var s = skel[li];
      for (var ci = 0; ci < s.length; ci++) {
        var c = s[ci];
        if (c === '(' || c === '[' || c === '{') stack.push({ c: c, line: li + 1 });
        else if (c === ')' || c === ']' || c === '}') {
          if (!stack.length || stack[stack.length - 1].c !== pairs[c]) {
            push(li + 1, 'err', 'c-bracket',
              '「' + (names[c] || c) + '」に対応する開きカッコがありません',
              'カッコは開いた数と閉じた数が同じで、順番も対応していないといけません。この行より前を見直してください。',
              rawLines[li]);
            stop = true; break;
          }
          stack.pop();
        }
      }
    }
    if (!stop && stack.length) {
      var first = stack[0];
      push(first.line, 'err', 'c-bracket',
        '「' + (names[first.c] || first.c) + '」が閉じていません',
        'この行で開いたカッコに対応する閉じカッコが、ファイルの終わりまでにありません。',
        rawLines[first.line - 1]);
    }
  })();

  
  function headerInfo(line) {
    var m = line.match(/^\s*(else\s+if|if|for|while)\b/);
    if (!m) return null;
    var openIdx = line.indexOf('(', m[0].length - 0);
    if (openIdx < 0) return null;
    var closeIdx = gengoCMatchDelim(line, openIdx, '(', ')');
    if (closeIdx < 0) return null;
    return { kw: m[1].replace(/\s+/g, ' '), cond: line.slice(openIdx + 1, closeIdx), rest: line.slice(closeIdx + 1) };
  }
  for (i = 0; i < skel.length; i++) {
    if (isPre[i]) continue;
    var hi = headerInfo(skel[i]);
    if (!hi) continue;
    var restT = hi.rest.trim();
    if (restT === ';' || restT.indexOf(';') === 0) {
      push(i + 1, 'warn', 'c-emptystmt',
        hi.kw + ' の直後に余計な「；」があります',
        '「；」だけの文（空文）があると、' + hi.kw + ' の効き目がそこで切れてしまいます。次のブロックは条件と関係なく実行されます。本当に必要でなければ消してください。',
        rawLines[i]);
    }
    

    
    if (hi.kw === 'if' || hi.kw === 'else if' || hi.kw === 'while') {
      var cond = hi.cond, d = 0, eqPos = -1, hasCmp = false;
      for (var ci2 = 0; ci2 < cond.length; ci2++) {
        var cc = cond[ci2];
        if (cc === '(' || cc === '[') d++;
        else if (cc === ')' || cc === ']') d--;
        else if (d === 0) {
          var two = cond.substr(ci2, 2);
          if (two === '==' || two === '!=' || two === '<=' || two === '>=' || two === '&&' || two === '||') { hasCmp = true; ci2++; }
          else if (cc === '<' || cc === '>') hasCmp = true;
          else if (cc === '=' && eqPos < 0) eqPos = ci2;
        }
      }
      if (eqPos >= 0 && !hasCmp) {
        var lhs = cond.slice(0, eqPos).trim(), rhs = cond.slice(eqPos + 1).trim();
        if (/^[A-Za-z_]\w*$/.test(lhs) && rhs.indexOf('(') < 0) {
          push(i + 1, 'warn', 'c-assigncond',
            '条件が「=」（代入）になっています',
            '条件の中で ' + lhs + ' に値を入れてしまっています。比べたいときは「==」を書きます（例：' + lhs + ' == ' + (rhs || '0') + '）。',
            rawLines[i]);
        }
      }
    }
  }

  
  (function () {
    var re = /\bswitch\s*\(/g, m;
    while ((m = re.exec(skelText))) {
      var openP = skelText.indexOf('(', m.index);
      var closeP = gengoCMatchDelim(skelText, openP, '(', ')');
      if (closeP < 0) continue;
      var bi = closeP + 1;
      while (bi < skelText.length && /\s/.test(skelText[bi])) bi++;
      if (skelText[bi] !== '{') continue;
      var closeB = gengoCMatchDelim(skelText, bi, '{', '}');
      if (closeB < 0) continue;
      var labels = [], depth = 1, j = bi + 1;
      while (j < closeB) {
        var c = skelText[j];
        if (c === '{') { depth++; j++; continue; }
        if (c === '}') { depth--; j++; continue; }
        if (depth === 1 && (j === 0 || !/[\w]/.test(skelText[j - 1]))) {
          var wm = skelText.slice(j, j + 8).match(/^(case|default)\b/);
          if (wm) {
            var colon = -1, pd = 0;
            for (var k = j + wm[1].length; k < closeB; k++) {
              var kc = skelText[k];
              if (kc === '(' || kc === '[') pd++;
              else if (kc === ')' || kc === ']') pd--;
              else if (kc === ':' && pd === 0) { colon = k; break; }
              else if (kc === '{' || kc === '}' || kc === ';') break;
            }
            if (colon >= 0) { labels.push({ start: j, colon: colon }); j = colon + 1; continue; }
          }
        }
        j++;
      }
      for (var li2 = 0; li2 < labels.length - 1; li2++) {
        var seg = skelText.slice(labels[li2].colon + 1, labels[li2 + 1].start);
        if (seg.trim() === '') continue; 
        

        var dd = 0, hasExit = false, stmts = 0;
        for (var si = 0; si < seg.length; si++) {
          var sc = seg[si];
          if (sc === '{') dd++;
          else if (sc === '}') dd--;
          else if (sc === ';' && dd <= 1) stmts++;
          else if (!hasExit && dd <= 1 && /[A-Za-z_]/.test(sc) && (si === 0 || !/[\w]/.test(seg[si - 1]))) {
            var w2 = seg.slice(si, si + 6).match(/^(break|return|goto)\b/);
            if (w2) hasExit = true;
          }
        }
        var segRaw = rawLines.slice(gengoCLineOf(gengoCLineStarts(skel), labels[li2].start) - 1,
          gengoCLineOf(gengoCLineStarts(skel), labels[li2 + 1].start) - 1).join('\n');
        if (!hasExit && stmts >= 1 && !/fallthrough|フォールスルー|意図的/.test(segRaw)) {
          var labLine = gengoCLineOf(gengoCLineStarts(skel), labels[li2].start);
          push(labLine, 'warn', 'c-switchbreak',
            'case の終わりに break がありません',
            'break が無いと、次の case の処理まで続けて実行されてしまいます（フォールスルー）。意図したものでなければ、最後に break; を書いてください。',
            rawLines[labLine - 1]);
        }
      }
    }
  })();

  
  for (i = 0; i < skel.length; i++) {
    if (isPre[i]) continue;
    var t = skel[i].trim();
    if (t === '' || t === '""' || t === "''") continue;
    if (t.charAt(0) === '}') continue;
    if (/^(if|else|for|while|switch|do|case|default|goto)\b/.test(t)) continue;
    if (t.charAt(t.length - 1) === ':') continue;
    var lastCh = t.charAt(t.length - 1);
    var endsOp = (';{},\\+-*/%=<>&|!?.(["' + "'").indexOf(lastCh) >= 0;
    if (/(\+\+|--)$/.test(t)) endsOp = false;
    if (endsOp) continue;
    if (depths.paren[i] > 0 || depths.brack[i] > 0) continue;
    
    var nxt = null;
    for (var ni = i + 1; ni < skel.length; ni++) { if (skel[ni].trim() !== '') { nxt = skel[ni].trim(); break; } }
    if (nxt !== null) {
      if (nxt.charAt(0) === '{' || nxt.charAt(0) === '}') continue;
      if ('.,)]+-*/%=<>&|?:'.indexOf(nxt.charAt(0)) >= 0) continue;
    }
    push(i + 1, 'err', 'c-semicolon',
      '文の終わりに「；」が無いかもしれません',
      'C では文の終わりに ； を書きます。この行の最後に ； を付け忘れていないか確認してください。',
      rawLines[i]);
  }

  
  var declMap = gengoCDeclMap(skelText);
  (function () {
    var callRe = /\b(printf|fprintf|sprintf|snprintf|scanf|fscanf|sscanf)\s*\(/g, m;
    var fmtIdx = { printf: 0, fprintf: 1, sprintf: 1, snprintf: 2, scanf: 0, fscanf: 1, sscanf: 1 };
    while ((m = callRe.exec(ncText))) {
      var name = m[1];
      var openIdx = ncText.indexOf('(', m.index);
      var parsed = gengoCParseArgs(ncText, openIdx);
      if (!parsed || parsed.args.length <= fmtIdx[name]) continue;
      var fmt = gengoCLiteralText(parsed.args[fmtIdx[name]]);
      if (fmt === null) continue;
      var line = gengoCLineOf(ncStarts, m.index);
      if (name === 'printf' || name === 'fprintf' || name === 'sprintf' || name === 'snprintf') {
        var need = gengoCPrintfNeed(fmt);
        if (need < 0) continue;
        var given = parsed.args.length - fmtIdx[name] - 1;
        
        if (need > given) {
          push(line, 'warn', 'c-printfargs',
            name + ' の書式に対して引数が足りません',
            '書式の中の % の数（' + need + '個）に対して、渡している値が ' + given + '個しかありません。%d や %s の数と、後ろの値の数をそろえてください。',
            rawLines[line - 1]);
        }
      } else {
        var specs = gengoCScanfSpecs(fmt);
        if (!specs) continue;
        var argPos = fmtIdx[name] + 1;
        for (var si2 = 0; si2 < specs.length; si2++) {
          if (specs[si2].suppressed) continue;
          var arg = parsed.args[argPos++];
          if (arg === undefined) {
            push(line, 'warn', 'c-scanfargs',
              name + ' の引数が足りません',
              '書式の % の数に対して、受け取る変数が足りません。%d などを書いたら、その数だけ変数を並べてください。',
              rawLines[line - 1]);
            break;
          }
          var a = arg.trim();
          if (a.charAt(0) === '&') continue;
          var idm = a.match(/^([A-Za-z_]\w*)$/);
          if (idm) {
            if (declMap[idm[1]] === 'scalar') {
              push(line, 'warn', 'c-scanfamp',
                name + ' の引数「' + idm[1] + '」に & がありません',
                'scanf で普通の変数に読み込むときは、変数の前に & を付けます（例：&' + idm[1] + '）。& は「その変数の場所」を渡す印です。',
                rawLines[line - 1]);
            }
            continue;
          }
          if (/^[A-Za-z_]\w*\s*\[/.test(a) && specs[si2].conv !== 's') {
            
            push(line, 'warn', 'c-scanfamp',
              name + ' の引数に & がありません',
              '配列の要素に読み込むときも、前に & を付けます（例：&' + a.replace(/\s+/g, '') + '）。',
              rawLines[line - 1]);
          }
        }
      }
    }
  })();

  
  if (/\b(scanf|fscanf|sscanf|gets|strcpy|strcat|sprintf)\s*\(/.test(skelText) &&
      src.indexOf('_CRT_SECURE_NO_WARNINGS') < 0) {
    infos.push({
      title: 'Visual Studio を使う場合の案内',
      hint: 'scanf などを使うときは、ファイルの先頭（#include より前）に #define _CRT_SECURE_NO_WARNINGS と書くと、Visual Studio の警告（C4996）が出なくなります。授業の作法に合わせるなら付けておきましょう。「🪄 自動訂正」でも追加できます。'
    });
  }

  try { gengoCSemanticIssues(src, skel, isPre, rawLines, tabName, knownNames, push, infos); } catch (e) {}

  
  if (typeof gengoPunctIssues === 'function') {
    gengoPunctIssues(src, 'c').forEach(function (pi) {
      if (pi.kind === 'punct-fullwidth' && issues.some(function (x) { return x.line === pi.line && /全角/.test(x.title); })) return;
      if (pi.kind === 'punct-quote-unclosed' && lexErrLines[pi.line]) return;
      if (!issues.some(function (x) { return x.line === pi.line && x.kind === pi.kind; })) issues.push(pi);
    });
  }
  if (typeof gengoNameMixupIssues === 'function') {
    try {
      gengoNameMixupIssues(src, 'c').forEach(function (mi) {
        var mName = (mi.title.match(/「([^」]+)」/) || [])[1];
        issues = issues.filter(function (x) {
          return !(x.kind === 'c-undefined' && x.line === mi.line && mName && x.title.indexOf('「' + mName + '」') >= 0);
        });
        if (!issues.some(function (x) { return x.line === mi.line && x.kind === mi.kind && x.title === mi.title; })) issues.push(mi);
      });
    } catch (e) {}
  }
  if (typeof gengoBuiltinShadowIssues === 'function') {
    gengoBuiltinShadowIssues(src, 'c').forEach(function (bi) {
      if (!issues.some(function (x) { return x.line === bi.line && x.kind === bi.kind && x.title === bi.title; })) issues.push(bi);
    });
  }
  if (typeof gengoFuncConstraintIssues === 'function') {
    gengoFuncConstraintIssues(src, 'c').forEach(function (fi) {
      if (!issues.some(function (x) { return x.line === fi.line && x.kind === fi.kind && x.title === fi.title; })) issues.push(fi);
    });
  }
  issues.sort(function (a, b) { return a.line - b.line; });
  return { issues: issues, infos: infos };
}
