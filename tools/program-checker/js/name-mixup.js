/* 未定義名の取り違え判定（C言語／Java／Kotlin／SQL／CSS）
   Python／Web／JavaScript と同じ考え方で、名前のつづりだけでなく
   使い方（メンバー・添字・呼び出し・列・表・カスタムプロパティなど）と
   候補側の証拠（同じメンバーの使用、型、未使用の引数、表の列など）を
   突き合わせて判断する。候補が決められない場合は説明だけで書き換えない。
   文字列・コメントの中は書き換えない（Kotlin の文字列テンプレート
   ${...} と $名前 の中だけはコードとして調べる）。 */
'use strict';

function gengoMixupLineStarts(text) {
  var starts = [0];
  for (var i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1);
  return starts;
}
function gengoMixupLineOf(starts, idx) {
  var lo = 0, hi = starts.length - 1;
  while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (starts[mid] <= idx) lo = mid; else hi = mid - 1; }
  return lo + 1;
}
function gengoMixupEditDistance(a, b) {
  var m = a.length, n = b.length;
  if (Math.abs(m - n) > 3) return 99;
  var prev = [], cur = [], i, j;
  for (j = 0; j <= n; j++) prev[j] = j;
  for (i = 1; i <= m; i++) {
    cur[0] = i;
    for (j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    var t = prev; prev = cur; cur = t;
  }
  return prev[n];
}
function gengoMixupSpelling(undef, cand) {
  if (undef === cand) return 0;
  if (undef.toLowerCase() === cand.toLowerCase()) return 80;
  var d = gengoMixupEditDistance(undef, cand);
  if (d === 1 && undef.length >= 3 && cand.length >= 3) return 60;
  if (undef.length === cand.length && undef.length >= 4) {
    for (var i = 0; i + 1 < undef.length; i++) {
      if (undef.slice(0, i) + undef[i + 1] + undef[i] + undef.slice(i + 2) === cand) return 60;
    }
  }
  if (d === 2 && undef.length >= 6 && cand.length >= 6) return 40;
  if (undef.length >= 2 && cand.indexOf(undef) === 0) return 35;
  if (cand.length >= 2 && undef.indexOf(cand) === 0) return 30;
  var initials = cand.split('_').map(function (s) { return s[0] || ''; }).join('');
  if (undef.length >= 2 && initials === undef) return 35;
  if (undef.length === 1 && cand[0] === undef && cand.length > 1) return 15;
  return 0;
}
function gengoMixupApplyFixes(code, fixes) {
  var edits = [], log = [];
  fixes.forEach(function (f) {
    var count = 0;
    f.positions.forEach(function (p) {
      if (code.slice(p.start, p.end) !== f.name) return;
      edits.push({ start: p.start, end: p.end, text: f.suggestion });
      count++;
    });
    if (count) log.push(f.line + '行目：「' + f.name + '」を' + f.kindLabel + '「' + f.suggestion +
      '」の取り違えとして直しました（' + count + 'か所）');
  });
  edits.sort(function (a, b) { return b.start - a.start; });
  var out = code;
  edits.forEach(function (e) { out = out.slice(0, e.start) + e.text + out.slice(e.end); });
  return { code: out, log: log };
}

/* ================= C言語／Java／Kotlin ================= */

var GENGO_MIXUP_KEYWORDS = {
  c: 'auto break case char const continue default do double else enum extern float for goto if inline int long register restrict return short signed sizeof static struct switch typedef union unsigned void volatile while bool true false _Bool _Complex _Imaginary'.split(' '),
  java: 'abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while var record sealed permits yield true false null'.split(' '),
  kotlin: 'as break class continue do else false for fun if in interface is null object package return super this throw true try typealias typeof val var when while by catch constructor delegate dynamic field finally get import init param property receiver set setparam where actual abstract annotation companion const crossinline data enum expect external final infix inline inner internal lateinit noinline open operator out override private protected public reified sealed suspend tailrec vararg it'.split(' ')
};
var GENGO_MIXUP_KNOWN = {
  c: ('size_t ssize_t ptrdiff_t time_t clock_t FILE va_list int8_t int16_t int32_t int64_t uint8_t uint16_t uint32_t uint64_t intptr_t uintptr_t wchar_t div_t ldiv_t sig_atomic_t jmp_buf fpos_t ' +
    'printf scanf fprintf sprintf snprintf fscanf sscanf puts putchar getchar fgets fputs fgetc fputc fread fwrite fopen fclose fseek ftell rewind feof ferror fflush remove rename perror tmpfile ' +
    'malloc calloc realloc free exit abort atexit system getenv atoi atof atol strtol strtoul strtod rand srand abs labs div ldiv qsort bsearch ' +
    'strlen strcpy strncpy strcat strncat strcmp strncmp strchr strrchr strstr strtok memcpy memmove memset memcmp ' +
    'toupper tolower isalpha isdigit isalnum isspace isupper islower ispunct isprint iscntrl isxdigit ' +
    'sin cos tan asin acos atan atan2 sinh cosh tanh sqrt pow fabs floor ceil log log10 exp fmod ' +
    'time localtime gmtime mktime strftime difftime clock assert va_start va_arg va_end setjmp longjmp signal raise ' +
    'NULL EOF stdin stdout stderr SEEK_SET SEEK_CUR SEEK_END RAND_MAX INT_MAX INT_MIN UINT_MAX LONG_MAX LONG_MIN CHAR_BIT CHAR_MAX CHAR_MIN ' +
    'EXIT_SUCCESS EXIT_FAILURE CLOCKS_PER_SEC BUFSIZ FILENAME_MAX TMP_MAX M_PI HUGE_VAL NAN INFINITY').split(' '),
  java: ('String Integer Long Double Float Boolean Character Byte Short Number Object Class System Math Arrays Collections Objects List Map Set ArrayList HashMap HashSet LinkedList TreeMap TreeSet Optional ' +
    'Scanner Random StringBuilder StringBuffer Exception RuntimeException IllegalArgumentException IllegalStateException NullPointerException IndexOutOfBoundsException IOException File Files Paths Path ' +
    'BufferedReader BufferedWriter InputStream OutputStream PrintStream Thread Runnable Comparable Comparator Iterable Iterator Stream Collectors LocalDate LocalDateTime Instant Duration UUID ' +
    'Override Deprecated SuppressWarnings FunctionalInterface').split(' '),
  kotlin: ('println print readLine readln readlnOrNull listOf mutableListOf arrayListOf setOf mutableSetOf mapOf mutableMapOf hashMapOf hashSetOf arrayOf intArrayOf longArrayOf doubleArrayOf floatArrayOf ' +
    'booleanArrayOf charArrayOf byteArrayOf emptyList emptySet emptyMap listOfNotNull setOfNotNull TODO check checkNotNull require requireNotNull assert error repeat runBlocking launch async delay ' +
    'withContext coroutineScope supervisorScope flow flowOf emit collect let run apply also with lazy synchronized Pair Triple downTo step until rangeTo rangeUntil ' +
    'String Int Long Double Float Boolean Char Byte Short Any Unit Nothing List Map Set Array MutableList MutableMap MutableSet Iterable Collection Sequence ' +
    'minOf maxOf abs sqrt pow sin cos tan floor ceil round random shuffled sorted reversed joinToString split trim uppercase lowercase replace contains startsWith endsWith substring indexOf ' +
    'toInt toLong toDouble toFloat toIntOrNull toDoubleOrNull isEmpty isNotEmpty isBlank isNotBlank forEach map filter reduce fold sum average count any all none find firstOrNull lastOrNull getOrNull ' +
    'assertEquals assertTrue assertFalse assertNull assertNotNull assertThrows fail').split(' ')
};

/* 文字列・コメントを空白に伏せる（位置と改行は保つ）。
   Kotlin のテンプレート ${...} / $名前 はコードとして残す。 */
function gengoMixupMask(code, lang) {
  var out = code.split('').map(function (c) { return c === '\n' ? '\n' : ' '; });
  function copy(a, b) { for (var i = a; i < b && i < code.length; i++) out[i] = code[i]; }
  function scan(a, b) {
    var i = a;
    while (i < b) {
      var c = code[i], n = code[i + 1] || '';
      if (lang === 'c' && (i === 0 || code[i - 1] === '\n') && /^[ \t]*#/.test(code.slice(i, i + 8))) {
        while (i < b && code[i] !== '\n') i++;
        continue;
      }
      if (c === '/' && n === '/') { while (i < b && code[i] !== '\n') i++; continue; }
      if (c === '/' && n === '*') {
        var depth = 1; i += 2;
        while (i < b && depth > 0) {
          if (code[i] === '/' && code[i + 1] === '*') { depth++; i += 2; }
          else if (code[i] === '*' && code[i + 1] === '/') { depth--; i += 2; }
          else i++;
        }
        continue;
      }
      if (lang === 'java' && code.substr(i, 3) === '"""') {
        var e1 = code.indexOf('"""', i + 3);
        i = (e1 < 0 || e1 + 3 > b) ? b : e1 + 3;
        continue;
      }
      if (lang === 'kotlin' && code.substr(i, 3) === '"""') {
        i += 3;
        while (i < b) {
          if (code.substr(i, 3) === '"""') { i += 3; break; }
          if (code[i] === '$' && code[i + 1] === '{') { i = scanTemplate(i); continue; }
          if (code[i] === '$' && /[A-Za-z_]/.test(code[i + 1] || '')) { i = scanDollarName(i); continue; }
          i++;
        }
        continue;
      }
      if (c === '"' || c === "'") {
        var q = c; i++;
        while (i < b) {
          if (code[i] === '\\') { i += 2; continue; }
          if (lang === 'kotlin' && q === '"' && code[i] === '$' && code[i + 1] === '{') { i = scanTemplate(i); continue; }
          if (lang === 'kotlin' && q === '"' && code[i] === '$' && /[A-Za-z_]/.test(code[i + 1] || '')) { i = scanDollarName(i); continue; }
          if (code[i] === q) { i++; break; }
          if (code[i] === '\n') break;
          i++;
        }
        continue;
      }
      out[i] = c;
      i++;
    }
    return i;
  }
  function scanDollarName(i) {
    var j = i + 1;
    while (j < code.length && /[\w]/.test(code[j])) j++;
    copy(i + 1, j); /* $ は伏せ、名前だけ残す */
    return j;
  }
  function scanTemplate(i) {
    /* i は $ の位置。${ ... } の中をコードとして走査する */
    var depth = 1, j = i + 2, start = j;
    while (j < code.length) {
      var c = code[j];
      if (c === '{') depth++;
      else if (c === '}') { depth--; if (depth === 0) break; }
      else if (c === '"' || c === "'") {
        var q = c; j++;
        while (j < code.length && code[j] !== q && code[j] !== '\n') {
          if (code[j] === '\\') j++;
          j++;
        }
      } else if (c === '/' && code[j + 1] === '/') {
        while (j < code.length && code[j] !== '\n') j++;
        continue;
      } else if (c === '/' && code[j + 1] === '*') {
        var e = code.indexOf('*/', j + 2);
        j = e < 0 ? code.length : e + 2;
        continue;
      }
      j++;
    }
    scan(start, j);
    return Math.min(j + 1, code.length);
  }
  scan(0, code.length);
  return out.join('');
}

function gengoMixupSplitTop(text, base) {
  var parts = [], depth = 0, start = 0;
  for (var i = 0; i < text.length; i++) {
    var c = text[i];
    if ('([{<'.indexOf(c) >= 0) depth++;
    else if (')]}>'.indexOf(c) >= 0) depth = Math.max(0, depth - 1);
    else if (c === ',' && depth === 0) {
      parts.push({ text: text.slice(start, i), pos: base + start });
      start = i + 1;
    }
  }
  parts.push({ text: text.slice(start), pos: base + start });
  return parts;
}

function gengoMixupTypedAnalyze(code, lang) {
  var issues = [], fixes = [];
  if (!code || !code.trim()) return { issues: issues, fixes: fixes };
  var masked = gengoMixupMask(code, lang);
  var starts = gengoMixupLineStarts(code);
  var keywords = {}, known = {};
  GENGO_MIXUP_KEYWORDS[lang].forEach(function (w) { keywords[w] = true; });
  GENGO_MIXUP_KNOWN[lang].forEach(function (w) { known[w] = true; });

  /* マクロ・import・package */
  if (lang === 'c') {
    var mm;
    var macroRe = /^[ \t]*#[ \t]*define[ \t]+([A-Za-z_]\w*)/gm;
    while ((mm = macroRe.exec(code))) known[mm[1]] = true;
  } else {
    var impRe = /^[ \t]*(?:import|package)[ \t]+([\w.]+)(?:[ \t]+as[ \t]+([A-Za-z_]\w*))?/gm;
    while ((mm = impRe.exec(masked))) {
      mm[1].split('.').forEach(function (s) { if (s && s !== '*') known[s] = true; });
      if (mm[2]) known[mm[2]] = true;
    }
  }

  /* カッコ対応 */
  var match = {}, stack = [], pairs = { ')': '(', ']': '[', '}': '{' };
  for (var i = 0; i < masked.length; i++) {
    var ch = masked[i];
    if (ch === '(' || ch === '[' || ch === '{') stack.push(i);
    else if (pairs[ch]) {
      for (var k = stack.length - 1; k >= 0; k--) {
        if (masked[stack[k]] === pairs[ch]) { match[stack[k]] = i; match[i] = stack[k]; stack.splice(k, 1); break; }
      }
    }
  }
  function prevNonSpace(pos) {
    var p = pos - 1;
    while (p >= 0 && /[ \t\r\n]/.test(masked[p])) p--;
    return p;
  }
  function nextNonSpace(pos) {
    var p = pos;
    while (p < masked.length && /[ \t\r\n]/.test(masked[p])) p++;
    return p;
  }

  var declPositions = {}; /* 宣言位置のトークン開始位置 */
  var candidates = [];    /* {name,kind,type,declPos,func,cls,line} */
  var classDefs = {};     /* name -> {name,bodyOpen,bodyClose,members:{}} */
  var functions = [];     /* {name,namePos,params:[cand],bodyOpen,bodyClose,cls} */

  function addCandidate(name, kind, type, declPos, func, cls) {
    if (!name || keywords[name]) return null;
    var cand = { name: name, kind: kind, type: type || '', declPos: declPos, func: func || null,
      cls: cls || null, line: gengoMixupLineOf(starts, declPos) };
    candidates.push(cand);
    declPositions[declPos] = true;
    return cand;
  }
  function baseType(type) {
    if (!type) return '';
    var t = String(type).replace(/\?/g, '').replace(/\[\]/g, '').trim();
    t = t.replace(/<.*>$/, '').trim();
    var seg = t.split(/[\s.*]+/).filter(Boolean);
    return seg.length ? seg[seg.length - 1] : '';
  }

  /* クラス／構造体／インターフェース定義 */
  var classRe = /\b(class|interface|struct|union|enum|object|record)\s+([A-Za-z_]\w*)/g, cm;
  while ((cm = classRe.exec(masked))) {
    var cname = cm[2], namePos = cm.index + cm[0].length - cname.length;
    /* 型として使われているだけの形（struct User *u、class の変数宣言など）は定義ではない */
    var afterName = nextNonSpace(cm.index + cm[0].length);
    if ('*),;'.indexOf(masked[afterName] || '') >= 0 && masked[afterName] !== ';') continue;
    if (/[A-Za-z_]/.test(masked[afterName] || '') &&
        !/^(extends|implements|where)\b/.test(masked.slice(afterName, afterName + 12))) continue;
    if (masked[afterName] === ';' && classDefs[cname]) continue;
    /* 本体の { を探す（Kotlin data class の主コンストラクタ引数はフィールド） */
    var p = nextNonSpace(cm.index + cm[0].length);
    var ctorParams = null;
    if (masked[p] === '(' && match[p] != null) {
      ctorParams = { open: p, close: match[p] };
      p = nextNonSpace(match[p] + 1);
    }
    while (p < masked.length && masked[p] !== '{' && masked[p] !== ';' && masked[p] !== '\n') p++;
    var bodyOpen = masked[p] === '{' ? p : -1;
    var def = { name: cname, kind: cm[1], bodyOpen: bodyOpen,
      bodyClose: bodyOpen >= 0 && match[bodyOpen] != null ? match[bodyOpen] : masked.length,
      members: {}, extends: /[:]|extends|implements/.test(masked.slice(cm.index, bodyOpen >= 0 ? bodyOpen : cm.index + 80)) };
    classDefs[cname] = def;
    addCandidate(cname, 'class', cname, namePos, null, null);
    if (ctorParams && lang === 'kotlin') {
      parseParams(ctorParams.open, ctorParams.close).forEach(function (pr) {
        def.members[pr.name] = true;
        addCandidate(pr.name, 'field', pr.type, pr.pos, null, def);
      });
    }
    if (cm[1] === 'enum' && bodyOpen >= 0) {
      var enumText = masked.slice(bodyOpen + 1, def.bodyClose);
      var semi = enumText.indexOf(';');
      var constPart = semi >= 0 ? enumText.slice(0, semi) : enumText;
      var idRe = /[A-Za-z_]\w*/g, im;
      while ((im = idRe.exec(constPart))) {
        if (!keywords[im[0]]) { known[im[0]] = true; def.members[im[0]] = true; }
      }
    }
  }
  function enclosingClass(pos) {
    var best = null;
    Object.keys(classDefs).forEach(function (n) {
      var d = classDefs[n];
      if (d.bodyOpen >= 0 && d.bodyOpen < pos && pos < d.bodyClose) {
        if (!best || d.bodyOpen > best.bodyOpen) best = d;
      }
    });
    return best;
  }

  /* 引数リストの解析 */
  function parseParams(open, close) {
    var inner = masked.slice(open + 1, close);
    if (!inner.trim() || inner.trim() === 'void') return [];
    var out = [];
    gengoMixupSplitTop(inner, open + 1).forEach(function (part) {
      var text = part.text;
      if (!text.trim()) return;
      if (lang === 'kotlin') {
        var km = text.match(/(?:^|[\s(])(?:val\s+|var\s+|vararg\s+)?([A-Za-z_]\w*)\s*:\s*([^=]+)/);
        if (km) {
          out.push({ name: km[1], type: km[2].trim(), pos: part.pos + text.indexOf(km[1]) });
          return;
        }
        var km2 = text.match(/^\s*(?:val\s+|var\s+)?([A-Za-z_]\w*)\s*=/);
        if (km2) out.push({ name: km2[1], type: '', pos: part.pos + text.indexOf(km2[1]) });
        return;
      }
      var ids = [];
      var idRe = /[A-Za-z_]\w*/g, m2;
      while ((m2 = idRe.exec(text))) {
        if (!keywords[m2[0]] && m2[0] !== 'final') ids.push({ name: m2[0], pos: part.pos + m2.index });
      }
      if (!ids.length) return;
      if (ids.length === 1 && /^[A-Z]/.test(ids[0].name)) return; /* 型だけ */
      var last = ids[ids.length - 1];
      var typeText = text.slice(0, last.pos - part.pos).replace(/@\w+(\([^)]*\))?/g, '').trim();
      out.push({ name: last.name, type: typeText, pos: last.pos });
    });
    return out;
  }

  /* 関数／メソッド定義 */
  var funPatterns = [];
  if (lang === 'kotlin') {
    var kfRe = /\bfun\s+(?:<[^>]*>\s*)?(?:([A-Za-z_][\w.<>?]*)\.)?([A-Za-z_]\w*)\s*\(/g, fm;
    while ((fm = kfRe.exec(masked))) {
      var open = fm.index + fm[0].length - 1;
      if (match[open] == null) continue;
      var after = nextNonSpace(match[open] + 1);
      /* 戻り値型を読み飛ばす */
      if (masked[after] === ':') {
        after++;
        while (after < masked.length && /[\w.<>?,\s]/.test(masked[after]) && masked[after] !== '{' && masked[after] !== '=') after++;
      }
      var bodyOpen = -1, bodyClose = masked.length;
      if (masked[after] === '{' && match[after] != null) { bodyOpen = after; bodyClose = match[after]; }
      else if (masked[after] === '=') { bodyOpen = after; bodyClose = masked.length; }
      else continue;
      funPatterns.push({ name: fm[2], namePos: fm.index + fm[0].length - fm[2].length - 1, open: open, bodyOpen: bodyOpen, bodyClose: bodyClose });
    }
  } else {
    var cfRe = /([A-Za-z_]\w*)\s*\(/g;
    while ((fm = cfRe.exec(masked))) {
      var fname = fm[1];
      if (keywords[fname]) continue;
      var fOpen = fm.index + fm[0].length - 1;
      if (match[fOpen] == null) continue;
      var prevP = prevNonSpace(fm.index);
      var prevCh = prevP >= 0 ? masked[prevP] : '';
      if (prevCh === '.' || prevCh === '=') continue;
      if (masked.slice(Math.max(0, prevP - 1), prevP + 1) === '->') continue;
      var wordBefore = (masked.slice(Math.max(0, fm.index - 40), fm.index).match(/([A-Za-z_]\w*)\s*$/) || [])[1] || '';
      if (['return', 'if', 'while', 'for', 'switch', 'catch', 'new', 'sizeof', 'case'].indexOf(wordBefore) >= 0) continue;
      var afterP = nextNonSpace(match[fOpen] + 1);
      /* Java: throws ... { */
      var scanP = afterP;
      while (scanP < masked.length && masked[scanP] !== '{' && masked[scanP] !== ';' && masked[scanP] !== '=') {
        if (!/[\w\s,.]/.test(masked[scanP])) break;
        scanP++;
      }
      var isDef = masked[scanP] === '{';
      var isProto = masked[scanP] === ';' && (wordBefore && !keywords[wordBefore] || ['void','int','long','short','char','double','float','boolean','byte','static','public','private','protected'].indexOf(wordBefore) >= 0 || prevCh === '*');
      if (!isDef && !isProto) continue;
      if (isDef && !(wordBefore || prevCh === '*' || prevCh === '}' || prevCh === '{' || prevCh === ';' || prevP < 0)) continue;
      /* 呼び出し文 foo(x); をプロトタイプと誤認しない：直前に型らしい語が必要 */
      if (isProto && !wordBefore && prevCh !== '*') continue;
      funPatterns.push({ name: fname, namePos: fm.index, open: fOpen,
        bodyOpen: isDef ? scanP : -1, bodyClose: isDef && match[scanP] != null ? match[scanP] : -1, proto: isProto });
    }
  }
  var paramRanges = funPatterns.map(function (fp) { return [fp.open, match[fp.open]]; });
  funPatterns.forEach(function (fp) {
    var cls = enclosingClass(fp.namePos);
    var fn = { name: fp.name, namePos: fp.namePos, bodyOpen: fp.bodyOpen, bodyClose: fp.bodyClose, cls: cls, params: [] };
    functions.push(fn);
    addCandidate(fp.name, 'function', '', fp.namePos, null, cls);
    if (cls) cls.members[fp.name] = true;
    if (fp.bodyOpen >= 0) {
      parseParams(fp.open, match[fp.open]).forEach(function (pr) {
        var cand = addCandidate(pr.name, 'param', pr.type, pr.pos, fn, cls);
        if (cand) fn.params.push(cand);
      });
    } else {
      parseParams(fp.open, match[fp.open]).forEach(function (pr) { declPositions[pr.pos] = true; });
    }
  });
  function enclosingFunc(pos) {
    var best = null;
    functions.forEach(function (f) {
      if (f.bodyOpen >= 0 && f.bodyOpen < pos && pos < f.bodyClose) {
        if (!best || f.bodyOpen > best.bodyOpen) best = f;
      }
    });
    return best;
  }

  /* 変数宣言 */
  if (lang === 'kotlin') {
    var kvRe = /\b(val|var)\s+(?:\(\s*([^)]*)\)|([A-Za-z_]\w*)\s*(?::\s*([A-Za-z_][\w.<>?,\s]*?))?\s*(?:=|by\b|$))/gm, vm;
    while ((vm = kvRe.exec(masked))) {
      var fn2 = enclosingFunc(vm.index), cls2 = enclosingClass(vm.index);
      if (vm[2]) {
        vm[2].split(',').forEach(function (part) {
          var nm = part.trim().match(/^([A-Za-z_]\w*)/);
          if (nm) addCandidate(nm[1], fn2 ? 'local' : 'field', '', vm.index + vm[0].indexOf(nm[1]), fn2, cls2);
        });
        continue;
      }
      if (!vm[3]) continue;
      var kind2 = fn2 ? 'local' : (cls2 ? 'field' : 'global');
      var cand2 = addCandidate(vm[3], kind2, (vm[4] || '').trim(), vm.index + vm[0].lastIndexOf(vm[3]), fn2, cls2);
      if (cand2 && cls2 && !fn2) cls2.members[vm[3]] = true;
      if (cand2 && !cand2.type) {
        var rhs = masked.slice(vm.index + vm[0].length, vm.index + vm[0].length + 60);
        cand2.type = inferType(rhs, lang);
      }
    }
    var forRe = /\bfor\s*\(\s*(?:\(\s*([^)]*)\)|([A-Za-z_]\w*))\s+in\b/g;
    while ((vm = forRe.exec(masked))) {
      var fn3 = enclosingFunc(vm.index);
      if (vm[2]) addCandidate(vm[2], 'local', '', vm.index + vm[0].indexOf(vm[2]), fn3, enclosingClass(vm.index));
      if (vm[1]) vm[1].split(',').forEach(function (part) {
        var nm = part.trim().match(/^([A-Za-z_]\w*)/);
        if (nm) addCandidate(nm[1], 'local', '', vm.index + vm[0].indexOf(nm[1]), fn3, enclosingClass(vm.index));
      });
    }
    var catchRe = /\bcatch\s*\(\s*([A-Za-z_]\w*)\s*:/g;
    while ((vm = catchRe.exec(masked))) {
      addCandidate(vm[1], 'local', '', vm.index + vm[0].indexOf(vm[1]), enclosingFunc(vm.index), enclosingClass(vm.index));
    }
    var lambdaRe = /\{\s*([A-Za-z_][\w\s,:<>?.]*?)\s*->/g;
    while ((vm = lambdaRe.exec(masked))) {
      vm[1].split(',').forEach(function (part) {
        var nm = part.trim().match(/^([A-Za-z_]\w*)/);
        if (nm && !keywords[nm[1]]) addCandidate(nm[1], 'local', '', vm.index + vm[0].indexOf(nm[1]), enclosingFunc(vm.index), enclosingClass(vm.index));
      });
    }
  } else {
    /* C／Java: 型 名前 (= ...)? (, 名前 ...)* ; */
    var declRe = /(^|[;{}():,])\s*((?:(?:public|private|protected|static|final|const|volatile|transient|extern|register|unsigned|signed|long|short)\s+)*)(struct\s+[A-Za-z_]\w*|union\s+[A-Za-z_]\w*|enum\s+[A-Za-z_]\w*|[A-Za-z_]\w*(?:\s*<[^;{}()]*>)?(?:\s*\[\s*\])?)\s+(\*?\s*[A-Za-z_]\w*(?:\s*\[[^\]]*\])?\s*(?:=(?:\{[^}]*\}|[^;,{}])*)?(?:\s*,\s*\*?\s*[A-Za-z_]\w*(?:\s*\[[^\]]*\])?\s*(?:=(?:\{[^}]*\}|[^;,{}])*)?)*)\s*(?=[;:,)])/gm;
    var dm;
    while ((dm = declRe.exec(masked))) {
      var typeText = ((dm[2] || '') + dm[3]).trim();
      var typeBase = baseType(dm[3]);
      if (keywords[typeBase] && ['int','long','short','char','double','float','boolean','byte','void'].indexOf(typeBase) < 0) continue;
      if (['return','if','while','for','switch','case','new','else','do'].indexOf(typeBase) >= 0) continue;
      var declStart = dm.index + dm[0].indexOf(dm[4]);
      if (paramRanges.some(function (r) { return r[0] < declStart && declStart < r[1]; })) continue;
      var fn4 = enclosingFunc(declStart), cls4 = enclosingClass(declStart);
      /* メソッド宣言（型 名前(...)）は関数側で処理済み */
      gengoMixupSplitTop(dm[4], declStart).forEach(function (part) {
        var nm = part.text.match(/([A-Za-z_]\w*)/);
        if (!nm || keywords[nm[1]]) return;
        var afterName = part.text.slice(nm.index + nm[1].length).trim();
        if (afterName[0] === '(') return;
        var isArray = /\[/.test(part.text) || /\[\s*\]/.test(dm[3]);
        var kind4 = fn4 ? 'local' : (cls4 ? 'field' : 'global');
        var cand4 = addCandidate(nm[1], kind4, typeText + (isArray ? '[]' : ''), part.pos + nm.index, fn4, cls4);
        if (cand4 && cls4 && !fn4) cls4.members[nm[1]] = true;
        if (cand4) {
          var eq = part.text.indexOf('=');
          if (eq >= 0) {
            var inferred = inferType(part.text.slice(eq + 1), lang);
            if (inferred && (!typeText || /\bvar\b/.test(typeText))) cand4.type = inferred;
            cand4.initType = inferred;
          }
        }
      });
    }
    /* Java 拡張for / catch */
    if (lang === 'java') {
      var efRe = /\bfor\s*\(\s*(?:final\s+)?[A-Za-z_][\w.<>?\[\]]*\s+([A-Za-z_]\w*)\s*:/g;
      while ((dm = efRe.exec(masked))) {
        addCandidate(dm[1], 'local', '', dm.index + dm[0].lastIndexOf(dm[1]), enclosingFunc(dm.index), enclosingClass(dm.index));
      }
      var lambdaRe2 = /(?:^|[(,=])\s*([A-Za-z_]\w*)\s*->/gm;
      while ((dm = lambdaRe2.exec(masked))) {
        if (!keywords[dm[1]]) addCandidate(dm[1], 'local', '', dm.index + dm[0].indexOf(dm[1]), enclosingFunc(dm.index), enclosingClass(dm.index));
      }
      var lambdaParenRe = /\(\s*([A-Za-z_][\w\s,]*)\)\s*->/g;
      while ((dm = lambdaParenRe.exec(masked))) {
        dm[1].split(',').forEach(function (part) {
          var nm = part.trim().match(/^(?:[A-Za-z_][\w.<>?\[\]]*\s+)?([A-Za-z_]\w*)$/);
          if (nm && !keywords[nm[1]]) addCandidate(nm[1], 'local', '', dm.index + dm[0].indexOf(nm[1]), enclosingFunc(dm.index), enclosingClass(dm.index));
        });
      }
      var ctRe = /\bcatch\s*\(\s*(?:final\s+)?[A-Za-z_][\w.|]*\s+([A-Za-z_]\w*)\s*\)/g;
      while ((dm = ctRe.exec(masked))) {
        addCandidate(dm[1], 'local', '', dm.index + dm[0].lastIndexOf(dm[1]), enclosingFunc(dm.index), enclosingClass(dm.index));
      }
    }
  }
  function inferType(rhs, lg) {
    var t = String(rhs || '').trim();
    var m = t.match(/^new\s+([A-Za-z_][\w.]*)/);
    if (m) return m[1];
    if (/^(?:mutable)?[Mm]apOf\s*\(|^hashMapOf\s*\(|^Map\.of\s*\(/.test(t)) return 'Map';
    if (/^(?:mutable)?[Ll]istOf\s*\(|^arrayListOf\s*\(|^List\.of\s*\(|^Arrays\.asList\s*\(/.test(t)) return 'List';
    if (/^(?:mutable)?[Ss]etOf\s*\(|^hashSetOf\s*\(|^Set\.of\s*\(/.test(t)) return 'Set';
    if (/^arrayOf\s*\(|^intArrayOf\s*\(|^\{/.test(t)) return 'Array';
    if (/^"/.test(t)) return 'String';
    if (/^-?\d+$/.test(t)) return 'Int';
    if (/^-?\d+\.\d+$/.test(t)) return 'Double';
    if (/^(true|false)$/.test(t)) return 'Boolean';
    return '';
  }

  /* トークンと使用箇所 */
  var tokens = [];
  var tokRe = /[A-Za-z_$][\w$]*/g, tm2;
  while ((tm2 = tokRe.exec(masked))) {
    tokens.push({ name: tm2[0], start: tm2.index, end: tm2.index + tm2[0].length,
      line: gengoMixupLineOf(starts, tm2.index) });
  }
  function useContext(tk) {
    var np = nextNonSpace(tk.end);
    var two = masked.slice(np, np + 2);
    if (masked[np] === '.' || two === '?.' || two === '->') {
      var am = /^(?:\?\.|->|\.)\s*([A-Za-z_]\w*)/.exec(masked.slice(np, np + 40));
      if (am) {
        var afterAttr = nextNonSpace(np + am[0].length);
        return { type: masked[afterAttr] === '(' ? 'method' : 'member', attr: am[1] };
      }
      return { type: 'plain' };
    }
    if (masked[np] === '[') {
      var inner = code.slice(np + 1, np + 40);
      var sm = inner.match(/^\s*"([^"]*)"/) || inner.match(/^\s*'([^']*)'/);
      if (sm && lang !== 'c' && lang !== 'java') return { type: 'subscript', key: sm[1], keyKind: 'str' };
      var numM = inner.match(/^\s*(-?\d+)/);
      if (numM) return { type: 'subscript', key: numM[1], keyKind: 'int' };
      return { type: 'subscript', key: null, keyKind: 'other' };
    }
    if (masked[np] === '(') return { type: 'call' };
    return { type: 'plain' };
  }
  function isUseToken(tk) {
    if (keywords[tk.name] || declPositions[tk.start]) return false;
    if (/[0-9]/.test(masked[tk.start - 1] || '')) return false;
    var pp = prevNonSpace(tk.start);
    var prevCh = pp >= 0 ? masked[pp] : '';
    if (prevCh === '.' || prevCh === '@') return false;
    if (masked.slice(Math.max(0, pp - 1), pp + 1) === '->' || masked.slice(Math.max(0, pp - 1), pp + 1) === '::') return false;
    if (masked.slice(Math.max(0, pp - 1), pp + 1) === '?.') return false;
    var wordBefore = (masked.slice(Math.max(0, tk.start - 40), tk.start).match(/([A-Za-z_]\w*)\s*$/) || [])[1] || '';
    if (['struct','union','enum','class','interface','object','goto','package','import'].indexOf(wordBefore) >= 0) return false;
    var np = nextNonSpace(tk.end);
    /* Kotlin 名前付き引数 name = value */
    if (lang === 'kotlin' && masked[np] === '=' && masked[np + 1] !== '=' &&
        (prevCh === '(' || prevCh === ',')) return false;
    /* ラベル */
    if (masked[np] === ':' && (prevCh === ';' || prevCh === '{' || prevCh === '}' || pp < 0)) return false;
    /* 型の位置（型 名前 の型側）：次が識別子で、宣言らしい位置 */
    return true;
  }
  function visibleCandidates(pos) {
    var fn = enclosingFunc(pos), cls = enclosingClass(pos);
    return candidates.filter(function (cand) {
      if (cand.kind === 'param' || cand.kind === 'local') {
        return fn && cand.func === fn && cand.declPos < pos;
      }
      if (cand.kind === 'field') return cls && cand.cls === cls;
      if (cand.kind === 'global') return lang !== 'c' || cand.declPos < pos || !fn;
      return true; /* function / class */
    });
  }
  var globalDefined = {}, funcDefined = new Map(), classDefined = new Map();
  candidates.forEach(function (cand) {
    if (cand.kind === 'param' || cand.kind === 'local') {
      if (!funcDefined.has(cand.func)) funcDefined.set(cand.func, {});
      funcDefined.get(cand.func)[cand.name] = true;
    } else if (cand.kind === 'field') {
      if (!classDefined.has(cand.cls)) classDefined.set(cand.cls, {});
      classDefined.get(cand.cls)[cand.name] = true;
    } else {
      globalDefined[cand.name] = true;
    }
  });
  function isDefinedAt(tk) {
    if (known[tk.name] || globalDefined[tk.name]) return true;
    var fn = enclosingFunc(tk.start);
    if (fn && funcDefined.has(fn) && funcDefined.get(fn)[tk.name]) {
      /* 宣言より前の使用は未定義（引数は常に見える） */
      return candidates.some(function (c) {
        return c.name === tk.name && c.func === fn && (c.kind === 'param' || c.declPos < tk.start);
      });
    }
    var cls = enclosingClass(tk.start);
    if (cls && classDefined.has(cls) && classDefined.get(cls)[tk.name]) return true;
    return false;
  }

  var MAP_METHODS = 'get put containsKey containsValue remove keys values entries keySet entrySet size isEmpty clear getOrDefault putIfAbsent computeIfAbsent'.split(' ');
  var LIST_METHODS = 'get add remove size isEmpty contains indexOf first last subList sort clear iterator stream forEach'.split(' ');
  var STRING_METHODS = 'length substring indexOf lastIndexOf split replace trim startsWith endsWith contains equals toUpperCase toLowerCase charAt isEmpty isBlank format join uppercase lowercase'.split(' ');
  function typeCategory(cand) {
    var bt = baseType(cand.initType || cand.type);
    if (/^(Map|HashMap|MutableMap|TreeMap)$/.test(bt)) return 'map';
    if (/^(List|ArrayList|MutableList|LinkedList|Collection|Iterable|Set|HashSet|MutableSet)$/.test(bt)) return 'list';
    if (/^(String|CharSequence)$/.test(bt)) return 'string';
    if (/^(int|long|short|byte|double|float|Int|Long|Short|Byte|Double|Float|Integer|Number|size_t)$/.test(bt)) return 'number';
    if (/^(boolean|Boolean|bool)$/.test(bt)) return 'boolean';
    if (/\[\]/.test(cand.type || '') || bt === 'Array') return 'array';
    if (classDefs[bt]) return 'object';
    if (bt) return 'object';
    return '';
  }
  var evidenceCache = new Map();
  function candidateEvidence(cand) {
    if (evidenceCache.has(cand)) return evidenceCache.get(cand);
    var ev = { members: {}, methods: {}, subKeys: {}, subCount: 0, useCount: 0 };
    tokens.forEach(function (tk) {
      if (tk.name !== cand.name || !isUseToken(tk)) return;
      if ((cand.kind === 'param' || cand.kind === 'local') && cand.func) {
        if (!(cand.func.bodyOpen < tk.start && tk.start < cand.func.bodyClose)) return;
      }
      ev.useCount++;
      var ctx = useContext(tk);
      if (ctx.type === 'member') ev.members[ctx.attr] = true;
      else if (ctx.type === 'method') { ev.methods[ctx.attr] = true; ev.members[ctx.attr] = true; }
      else if (ctx.type === 'subscript') { ev.subCount++; if (ctx.key != null) ev.subKeys[ctx.key] = true; }
    });
    evidenceCache.set(cand, ev);
    return ev;
  }

  /* 未定義の使用をグループ化 */
  var groups = {};
  tokens.forEach(function (tk) {
    if (!isUseToken(tk) || isDefinedAt(tk)) return;
    var fn = enclosingFunc(tk.start);
    var key = tk.name + '|' + (fn ? fn.namePos : 0);
    if (!groups[key]) groups[key] = { name: tk.name, fn: fn, uses: [] };
    groups[key].uses.push({ tk: tk, ctx: useContext(tk) });
  });

  Object.keys(groups).forEach(function (gkey) {
    var group = groups[gkey];
    var first = group.uses[0].tk;
    var wordBefore = (masked.slice(Math.max(0, first.start - 40), first.start).match(/([A-Za-z_]\w*)\s*$/) || [])[1] || '';
    var isTypeUse = wordBefore === 'new' || wordBefore === 'extends' || wordBefore === 'implements' ||
      wordBefore === 'is' || wordBefore === 'as' || wordBefore === 'instanceof' ||
      /^[A-Z]/.test(group.name) && group.uses[0].ctx.type === 'member';
    var scored = visibleCandidates(first.start).filter(function (c) { return c.name !== group.name; })
      .map(function (cand) {
        var ev = candidateEvidence(cand);
        var base = cand.kind === 'param' ? 60 : cand.kind === 'local' ? 55 :
          cand.kind === 'field' ? 45 : cand.kind === 'global' ? 35 : 10;
        var evidence = 0, reasons = [];
        var cat = typeCategory(cand);
        var bt = baseType(cand.initType || cand.type);
        var seenCtx = {};
        group.uses.forEach(function (use) {
          var ctx = use.ctx;
          var ck = ctx.type + '|' + (ctx.attr || ctx.key || '');
          if (seenCtx[ck]) return;
          seenCtx[ck] = true;
          if (ctx.type === 'member' || ctx.type === 'method') {
            if (ev.members[ctx.attr]) { evidence += 55; reasons.push(cand.name + '.' + ctx.attr + ' の形で使われています'); }
            else if (classDefs[bt] && classDefs[bt].members[ctx.attr]) {
              evidence += 45; reasons.push(cand.name + ' の型（' + bt + '）に「' + ctx.attr + '」があります');
            } else if (cat === 'map' && MAP_METHODS.indexOf(ctx.attr) >= 0) { evidence += 40; reasons.push(cand.name + ' は対応表（Map）です'); }
            else if (cat === 'list' && LIST_METHODS.indexOf(ctx.attr) >= 0) { evidence += 40; reasons.push(cand.name + ' はリストです'); }
            else if (cat === 'string' && STRING_METHODS.indexOf(ctx.attr) >= 0) { evidence += 40; reasons.push(cand.name + ' は文字列です'); }
            else if (cat === 'array' && ctx.attr === 'length') { evidence += 40; reasons.push(cand.name + ' は配列です'); }
            else if (Object.keys(ev.members).length) { evidence += 20; reasons.push(cand.name + '.... のようにメンバーで使われています'); }
            if (cat === 'number' || cat === 'boolean') evidence -= 50;
            if (cand.kind === 'function') evidence -= 40;
            if (cand.kind === 'class' && !(classDefs[cand.name] && classDefs[cand.name].members[ctx.attr])) evidence -= 20;
          } else if (ctx.type === 'subscript') {
            if (ctx.key != null && ev.subKeys[ctx.key]) { evidence += 45; reasons.push(cand.name + ' の添字で同じキーが使われています'); }
            else if (ev.subCount) { evidence += 30; reasons.push(cand.name + '[...] の形で使われています'); }
            if (cat === 'map' && lang === 'kotlin') { evidence += 40; reasons.push(cand.name + ' は対応表（Map）です'); }
            else if (cat === 'array' || cat === 'list') { evidence += 35; reasons.push(cand.name + ' は配列／リストです'); }
            else if (cat === 'string' && lang === 'kotlin') evidence += 25;
            if (cat === 'number' || cat === 'boolean') evidence -= 50;
            if (cand.kind === 'function' || cand.kind === 'class') evidence -= 45;
          } else if (ctx.type === 'call') {
            if (isTypeUse && cand.kind === 'class') { evidence += 55; reasons.push('クラスとして作られています'); }
            else if (cand.kind === 'function') { evidence += 55; reasons.push('関数として作られています'); }
            else if (cand.kind === 'class') { evidence += 30; }
            else if (cat === 'number' || cat === 'string' || cat === 'map' || cat === 'list') evidence -= 45;
          } else { /* plain */
            if (isTypeUse && cand.kind === 'class') { evidence += 55; reasons.push('クラスとして作られています'); }
            else if (ev.useCount === 0 && (cand.kind === 'param' || cand.kind === 'local')) {
              evidence += 25; reasons.push('作ったのに使われていません');
            }
          }
        });
        var spell = gengoMixupSpelling(group.name, cand.name);
        if (spell) { evidence += spell; reasons.push('名前のつづりが似ています'); }
        if (ev.useCount === 0 && (cand.kind === 'param' || cand.kind === 'local') &&
            group.uses.some(function (u) { return u.ctx.type !== 'plain'; })) {
          evidence += 20; reasons.push('作ったのに使われていません');
        }
        return { cand: cand, ev: ev, base: base, evidence: evidence, score: base + evidence,
          reasons: reasons, spell: spell };
      }).sort(function (a, b) { return b.score - a.score; });

    var seenCandName = {};
    scored = scored.filter(function (s2) {
      if (seenCandName[s2.cand.name]) return false;
      seenCandName[s2.cand.name] = true;
      return true;
    });
    var top = scored[0], second = scored[1];
    if (!top) return;
    var margin = top.score - (second ? second.score : 0);
    var ctxTypes = {};
    group.uses.forEach(function (u) { ctxTypes[u.ctx.type] = true; });
    var soleLocal = scored.filter(function (s) {
      return (s.cand.kind === 'param' || s.cand.kind === 'local') && s.score > 0 && s.evidence > -20;
    }).length === 1;
    var canFix = false;
    if (top.spell >= 60 && top.score >= 85 && margin >= 15) canFix = true;
    else if ((ctxTypes.member || ctxTypes.method || ctxTypes.subscript) &&
             top.score >= 95 && top.evidence >= 35 && margin >= 20) canFix = true;
    else if ((ctxTypes.member || ctxTypes.method || ctxTypes.subscript) &&
             soleLocal && (top.cand.kind === 'param' || top.cand.kind === 'local') &&
             top.score >= 85 && margin >= 25) canFix = true;
    else if (ctxTypes.call && top.score >= 95 && top.evidence >= 40 && margin >= 20) canFix = true;
    else if (isTypeUse && top.cand.kind === 'class' && top.spell >= 35 && margin >= 15) canFix = true;
    else if (ctxTypes.plain && !ctxTypes.member && !ctxTypes.method && !ctxTypes.subscript && !ctxTypes.call &&
             top.spell >= 35 && top.score >= 100 && margin >= 20) canFix = true;

    var langLabel = lang === 'c' ? 'C言語' : lang === 'java' ? 'Java' : 'Kotlin';
    if (canFix) {
      var cand = top.cand;
      var kindLabel = cand.kind === 'param' ? '引数' : cand.kind === 'function' ? '関数' :
        cand.kind === 'class' ? 'クラス' : cand.kind === 'field' ? 'フィールド' : '変数';
      var reasonText = top.reasons.length ? '（' + Array.from(new Set(top.reasons)).join('、') + '）' : '';
      issues.push({
        line: first.line, level: 'err', kind: lang + '-name-mixup',
        title: '「' + group.name + '」という名前は定義されていません（「' + cand.name + '」の取り違え？）',
        hint: '「' + group.name + '」という名前は作られていません。' +
          (group.fn ? 'この関数（' + group.fn.name + '）で使える' + kindLabel + 'は「' + cand.name + '」です'
                    : '使える' + kindLabel + 'は「' + cand.name + '」です') +
          reasonText + '。「' + cand.name + '」の取り違えとして「自動訂正」で直せます。別の名前のつもりなら、先に宣言してから使いましょう。'
      });
      fixes.push({ name: group.name, suggestion: cand.name, line: first.line, kindLabel: kindLabel,
        positions: group.uses.map(function (u) { return { start: u.tk.start, end: u.tk.end }; }) });
    } else {
      var plausible = scored.filter(function (s) { return s.score >= 85 && s.evidence >= 30; }).slice(0, 3);
      if (plausible.length >= 2 && top.score - plausible[1].score < 20) {
        issues.push({
          line: first.line, level: 'err', kind: lang + '-name-mixup',
          title: '「' + group.name + '」という名前は定義されていません',
          hint: '候補は' + plausible.map(function (s) { return '「' + s.cand.name + '」'; }).join('と') +
            'ですが、どちらか決められないため「自動訂正」では書き換えません。つづりを確認するか、先に宣言してから使いましょう。'
        });
      } else if (lang === 'java' && group.fn && !isTypeUse && !/^[A-Z]/.test(group.name) &&
                 plausible.length === 1) {
        issues.push({
          line: first.line, level: 'err', kind: lang + '-name-mixup',
          title: '「' + group.name + '」という名前は定義されていません',
          hint: 'もしかして「' + plausible[0].cand.name + '」ですか？決め手が足りないため「自動訂正」では書き換えません。つづりを確認するか、先に宣言してから使いましょう（別のファイルや親クラスにある場合は問題ありません）。'
        });
      }
      /* C／Kotlin の候補なし未定義は既存チェックが指摘する */
    }
  });
  issues.sort(function (a, b) { return a.line - b.line; });
  return { issues: issues, fixes: fixes };
}

/* ================= SQL ================= */

function gengoMixupSqlAnalyze(code) {
  var issues = [], fixes = [];
  if (!code || !code.trim()) return { issues: issues, fixes: fixes };
  /* 文字列・コメントを伏せ、引用符で囲んだ名前は中身を残す */
  var out = code.split('').map(function (c) { return c === '\n' ? '\n' : ' '; });
  var i = 0;
  while (i < code.length) {
    var c = code[i], n = code[i + 1] || '';
    if (c === '-' && n === '-') { while (i < code.length && code[i] !== '\n') i++; continue; }
    if (c === '/' && n === '*') {
      var e = code.indexOf('*/', i + 2);
      i = e < 0 ? code.length : e + 2;
      continue;
    }
    if (c === "'") {
      i++;
      while (i < code.length) {
        if (code[i] === "'" && code[i + 1] === "'") { i += 2; continue; }
        if (code[i] === "'") { i++; break; }
        if (code[i] === '\n') break;
        i++;
      }
      continue;
    }
    if (c === '"' || c === '`') {
      var q = c; i++;
      while (i < code.length && code[i] !== q && code[i] !== '\n') { out[i] = code[i]; i++; }
      i++;
      continue;
    }
    if (c === '[') {
      i++;
      while (i < code.length && code[i] !== ']' && code[i] !== '\n') { out[i] = code[i]; i++; }
      i++;
      continue;
    }
    out[i] = c;
    i++;
  }
  var masked = out.join('');
  var starts = gengoMixupLineStarts(code);
  var KEYWORDS = {};
  ('SELECT FROM WHERE GROUP BY HAVING ORDER LIMIT OFFSET INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE ALTER DROP INDEX VIEW PRIMARY KEY FOREIGN REFERENCES NOT NULL DEFAULT UNIQUE JOIN LEFT RIGHT INNER OUTER FULL CROSS ON AS DISTINCT CASE WHEN THEN ELSE END AND OR NOT IN BETWEEN LIKE IS ASC DESC UNION ALL BEGIN TRANSACTION COMMIT ROLLBACK WITH PRAGMA REPLACE VACUUM ANALYZE EXPLAIN EXISTS ANY CAST INTEGER TEXT REAL BLOB NUMERIC VARCHAR CHAR DATE DATETIME BOOLEAN ADD COLUMN RENAME TO IF EXISTS TEMP TEMPORARY TRIGGER AFTER BEFORE EACH ROW RETURNING WINDOW OVER PARTITION FILTER WITHIN RECURSIVE MATERIALIZED CHECK CONSTRAINT COLLATE AUTOINCREMENT GENERATED ALWAYS STORED VIRTUAL').split(' ')
    .forEach(function (w) { KEYWORDS[w] = true; });
  var FUNCTIONS = {};
  ('COUNT SUM AVG MAX MIN COALESCE IFNULL NULLIF ROUND LENGTH SUBSTR REPLACE TRIM UPPER LOWER ABS DATE TIME DATETIME STRFTIME CURRENT_TIMESTAMP CURRENT_DATE CURRENT_TIME CAST TYPEOF INSTR PRINTF HEX RANDOM GLOB LIKE').split(' ')
    .forEach(function (w) { FUNCTIONS[w] = true; });

  var tokens = [];
  var tokRe = /[A-Za-z_][\w$]*/g, tm;
  while ((tm = tokRe.exec(masked))) {
    tokens.push({ name: tm[0], upper: tm[0].toUpperCase(), start: tm.index, end: tm.index + tm[0].length,
      line: gengoMixupLineOf(starts, tm.index) });
  }
  function nextNonSpace(pos) {
    var p = pos;
    while (p < masked.length && /\s/.test(masked[p])) p++;
    return p;
  }
  function prevNonSpace(pos) {
    var p = pos - 1;
    while (p >= 0 && /\s/.test(masked[p])) p--;
    return p;
  }

  /* 表の定義（CREATE TABLE / ALTER TABLE ADD COLUMN） */
  var schema = {}; /* lower table -> {name, columns:{lower:{name}}} */
  var declPositions = {};
  var ctRe = /\bCREATE\s+(?:TEMP\s+|TEMPORARY\s+)?TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([A-Za-z_]\w*)\s*\(/gi, m;
  while ((m = ctRe.exec(masked))) {
    var tname = m[1], open = m.index + m[0].length - 1;
    declPositions[m.index + m[0].lastIndexOf(tname)] = true;
    var depth = 1, j = open + 1;
    while (j < masked.length && depth > 0) {
      if (masked[j] === '(') depth++;
      else if (masked[j] === ')') depth--;
      j++;
    }
    var inner = masked.slice(open + 1, j - 1);
    var cols = {};
    gengoMixupSplitTop(inner, open + 1).forEach(function (part) {
      var cm2 = part.text.match(/^\s*([A-Za-z_]\w*)/);
      if (!cm2) return;
      if (['PRIMARY','FOREIGN','UNIQUE','CHECK','CONSTRAINT','KEY'].indexOf(cm2[1].toUpperCase()) >= 0) return;
      cols[cm2[1].toLowerCase()] = { name: cm2[1], pos: part.pos + part.text.indexOf(cm2[1]) };
      declPositions[part.pos + part.text.indexOf(cm2[1])] = true;
    });
    schema[tname.toLowerCase()] = { name: tname, columns: cols };
  }
  var alterRe = /\bALTER\s+TABLE\s+([A-Za-z_]\w*)\s+ADD\s+(?:COLUMN\s+)?([A-Za-z_]\w*)/gi;
  while ((m = alterRe.exec(masked))) {
    var at = schema[m[1].toLowerCase()];
    if (at) at.columns[m[2].toLowerCase()] = { name: m[2] };
  }
  var viewRe = /\bCREATE\s+(?:TEMP\s+|TEMPORARY\s+)?VIEW\s+(?:IF\s+NOT\s+EXISTS\s+)?([A-Za-z_]\w*)/gi;
  while ((m = viewRe.exec(masked))) {
    if (!schema[m[1].toLowerCase()]) schema[m[1].toLowerCase()] = { name: m[1], columns: {} };
    declPositions[m.index + m[0].lastIndexOf(m[1])] = true;
  }

  /* 文ごとに表・別名・列候補を集める */
  var statements = [];
  var stmtStart = 0;
  for (i = 0; i <= masked.length; i++) {
    if (i === masked.length || masked[i] === ';') {
      if (masked.slice(stmtStart, i).trim()) statements.push({ start: stmtStart, end: i });
      stmtStart = i + 1;
    }
  }
  statements.forEach(function (st) {
    st.tokens = tokens.filter(function (t) { return t.start >= st.start && t.start < st.end; });
    st.tables = {};   /* lower alias/table -> {name, table(lower), aliasPos} */
    st.aliases = [];
    st.selectAliases = {};
    var text = masked.slice(st.start, st.end);
    var tableRe = /\b(FROM|JOIN|INTO|UPDATE|TABLE)\s+([A-Za-z_]\w*)(?:\s+(?:AS\s+)?([A-Za-z_]\w*))?/gi, tmm;
    while ((tmm = tableRe.exec(text))) {
      var kw = tmm[1].toUpperCase();
      if (kw === 'TABLE' && !/\b(?:DROP|ALTER)\s+TABLE\s*$/i.test(text.slice(0, tmm.index + 5))) {
        /* CREATE TABLE は定義側 */
        if (/CREATE\s+(?:TEMP\s+)?TABLE\s*$/i.test(text.slice(Math.max(0, tmm.index - 20), tmm.index + 5))) continue;
      }
      var tPos = st.start + tmm.index + tmm[0].indexOf(tmm[2]);
      var entry = { name: tmm[2], table: tmm[2].toLowerCase(), pos: tPos, keyword: kw };
      st.tables[tmm[2].toLowerCase()] = entry;
      st.tablePositions = st.tablePositions || {};
      st.tablePositions[tPos] = entry;
      if (tmm[3] && KEYWORDS[tmm[3].toUpperCase()]) {
        /* JOIN／ON などのキーワードを別名として読み飛ばさない */
        tableRe.lastIndex = tmm.index + tmm[0].lastIndexOf(tmm[3]);
      }
      if (tmm[3] && !KEYWORDS[tmm[3].toUpperCase()]) {
        var aPos = st.start + tmm.index + tmm[0].lastIndexOf(tmm[3]);
        var aliasEntry = { name: tmm[3], table: tmm[2].toLowerCase(), pos: aPos, keyword: kw, isAlias: true };
        /* 別名を付けたら、元の表名は修飾子としては使えない */
        delete st.tables[tmm[2].toLowerCase()];
        st.tables[tmm[3].toLowerCase()] = aliasEntry;
        st.aliases.push(aliasEntry);
        declPositions[aPos] = true;
      }
    }
    /* CTE */
    var cteRe = /(?:\bWITH\b|,)\s*([A-Za-z_]\w*)\s*(?:\([^)]*\))?\s+AS\s*\(/gi;
    while ((tmm = cteRe.exec(text))) {
      st.tables[tmm[1].toLowerCase()] = { name: tmm[1], table: tmm[1].toLowerCase(), pos: st.start + tmm.index, isCte: true };
      if (!schema[tmm[1].toLowerCase()]) schema[tmm[1].toLowerCase()] = { name: tmm[1], columns: {} };
    }
    /* SELECT の別名（AS 名前） */
    var asRe = /\bAS\s+([A-Za-z_]\w*)/gi;
    while ((tmm = asRe.exec(text))) {
      st.selectAliases[tmm[1].toLowerCase()] = { name: tmm[1], pos: st.start + tmm.index + tmm[0].lastIndexOf(tmm[1]) };
      declPositions[st.start + tmm.index + tmm[0].lastIndexOf(tmm[1])] = true;
    }
    st.knownColumns = {};
    Object.keys(st.tables).forEach(function (key) {
      var sch = schema[st.tables[key].table];
      if (sch) Object.keys(sch.columns).forEach(function (ck) {
        st.knownColumns[ck] = sch.columns[ck];
      });
    });
    st.hasSchema = Object.keys(st.knownColumns).length > 0;
  });

  function tokenUseCount(name, st) {
    var n = 0;
    st.tokens.forEach(function (t) {
      if (t.name.toLowerCase() === name.toLowerCase() && !declPositions[t.start]) n++;
    });
    return n;
  }

  statements.forEach(function (st) {
    var handled = {};
    st.tokens.forEach(function (tk, ti) {
      if (declPositions[tk.start] || KEYWORDS[tk.upper] || FUNCTIONS[tk.upper]) return;
      var np = nextNonSpace(tk.end), pp = prevNonSpace(tk.start);
      var prevTok = st.tokens[ti - 1], nextTok = st.tokens[ti + 1];

      /* 表の位置 */
      if (prevTok && ['FROM','JOIN','INTO','UPDATE'].indexOf(prevTok.upper) >= 0 &&
          masked.slice(prevTok.end, tk.start).trim() === '') {
        if (schema[tk.name.toLowerCase()]) return;
        var selfEntry = st.tablePositions && st.tablePositions[tk.start];
        if (!selfEntry && st.tables[tk.name.toLowerCase()]) return;
        var tableCands = Object.keys(schema).map(function (key) {
          return { name: schema[key].name, spell: gengoMixupSpelling(tk.name, schema[key].name) };
        }).filter(function (c) { return c.spell >= 40; }).sort(function (a, b) { return b.spell - a.spell; });
        if (tableCands.length && (tableCands.length === 1 || tableCands[0].spell - tableCands[1].spell >= 20)) {
          issues.push({ line: tk.line, level: 'err', kind: 'sql-name-mixup',
            title: '表「' + tk.name + '」が見当たりません（「' + tableCands[0].name + '」の取り違え？）',
            hint: 'このSQLの中で作られている表は「' + tableCands[0].name + '」です。表名の取り違えとして「自動訂正」で直せます。別の表のつもりなら、先に CREATE TABLE で作るか、表名を確認しましょう。' });
          fixes.push({ name: tk.name, suggestion: tableCands[0].name, line: tk.line, kindLabel: '表',
            positions: [{ start: tk.start, end: tk.end }] });
        }
        return;
      }

      /* 別名.列 の別名側 */
      if (masked[np] === '.' && nextTok) {
        if (st.tables[tk.name.toLowerCase()]) return;
        var colName = nextTok.name;
        var aliasCands = Object.keys(st.tables).map(function (key) {
          var entry = st.tables[key];
          var sch = schema[entry.table];
          var hasCol = sch && sch.columns[colName.toLowerCase()];
          var spell = gengoMixupSpelling(tk.name, entry.name);
          var unused = tokenUseCount(entry.name, st) === 0;
          var score = (hasCol ? 60 : 0) + spell + (unused ? 20 : 0) + (entry.isAlias ? 15 : 0);
          return { entry: entry, hasCol: !!hasCol, spell: spell, unused: unused, score: score };
        }).sort(function (a, b) { return b.score - a.score; });
        var top = aliasCands[0], second = aliasCands[1];
        if (!top) return;
        var margin = top.score - (second ? second.score : 0);
        var soleAlias = aliasCands.length === 1;
        if ((top.hasCol && margin >= 20 && top.score >= 70) ||
            (soleAlias && top.score >= 35) ||
            (top.spell >= 60 && margin >= 15)) {
          var reasons = [];
          if (top.hasCol) reasons.push('表「' + (schema[top.entry.table] || {}).name + '」に列「' + colName + '」があります');
          if (top.unused) reasons.push('別名「' + top.entry.name + '」がまだ使われていません');
          if (top.spell) reasons.push('名前のつづりが似ています');
          issues.push({ line: tk.line, level: 'err', kind: 'sql-name-mixup',
            title: '「' + tk.name + '」という別名は定義されていません（「' + top.entry.name + '」の取り違え？）',
            hint: '「' + tk.name + '.' + colName + '」の「' + tk.name + '」は、この文の中で付けられた別名ではありません。使える別名は「' + top.entry.name + '」です' +
              (reasons.length ? '（' + reasons.join('、') + '）' : '') +
              '。「' + top.entry.name + '」の取り違えとして「自動訂正」で直せます。' });
          var positions = st.tokens.filter(function (t) {
            return t.name === tk.name && masked[nextNonSpace(t.end)] === '.';
          }).map(function (t) { return { start: t.start, end: t.end }; });
          if (!handled[tk.name]) {
            fixes.push({ name: tk.name, suggestion: top.entry.name, line: tk.line, kindLabel: '別名', positions: positions });
            handled[tk.name] = true;
          }
        } else if (aliasCands.length >= 2 && top.score >= 60 && margin < 20) {
          if (!handled[tk.name]) {
            issues.push({ line: tk.line, level: 'err', kind: 'sql-name-mixup',
              title: '「' + tk.name + '」という別名は定義されていません',
              hint: '候補は' + aliasCands.slice(0, 3).map(function (c) { return '「' + c.entry.name + '」'; }).join('と') +
                'ですが、どちらか決められないため「自動訂正」では書き換えません。別名のつづりを確認しましょう。' });
            handled[tk.name] = true;
          }
        }
        return;
      }
      /* 別名.列 の列側・表名・別名そのもの */
      if (pp >= 0 && masked[pp] === '.') return;
      if (st.tables[tk.name.toLowerCase()] || st.selectAliases[tk.name.toLowerCase()]) return;
      if (masked[np] === '(') return; /* 関数呼び出し */
      if (!st.hasSchema) return;
      if (st.knownColumns[tk.name.toLowerCase()]) return;
      /* 列らしい位置だけ（型名・制約などは除く） */
      var stmtText = masked.slice(st.start, tk.start);
      if (/\bCREATE\s+(?:TEMP\s+)?TABLE\b/i.test(stmtText) && !/\bSELECT\b/i.test(stmtText)) return;
      var colCands = Object.keys(st.knownColumns).map(function (key) {
        var col = st.knownColumns[key];
        return { name: col.name, spell: gengoMixupSpelling(tk.name, col.name) };
      }).filter(function (c) { return c.spell >= 35; }).sort(function (a, b) { return b.spell - a.spell; });
      if (colCands.length && colCands[0].spell >= 60 &&
          (colCands.length === 1 || colCands[0].spell - colCands[1].spell >= 20)) {
        if (handled['col:' + tk.name]) return;
        handled['col:' + tk.name] = true;
        var colPositions = st.tokens.filter(function (t) { return t.name === tk.name && !declPositions[t.start]; })
          .map(function (t) { return { start: t.start, end: t.end }; });
        issues.push({ line: tk.line, level: 'err', kind: 'sql-name-mixup',
          title: '列「' + tk.name + '」が見当たりません（「' + colCands[0].name + '」の取り違え？）',
          hint: 'この文で使っている表にある列は「' + colCands[0].name + '」です。列名の取り違えとして「自動訂正」で直せます。別の列のつもりなら、表の定義（CREATE TABLE）を確認しましょう。' });
        fixes.push({ name: tk.name, suggestion: colCands[0].name, line: tk.line, kindLabel: '列', positions: colPositions });
      }
    });
  });
  issues.sort(function (a, b) { return a.line - b.line; });
  return { issues: issues, fixes: fixes };
}

/* ================= CSS ================= */

function gengoMixupCssAnalyze(code) {
  var issues = [], fixes = [];
  if (!code || !code.trim()) return { issues: issues, fixes: fixes };
  var out = code.split('').map(function (c) { return c === '\n' ? '\n' : ' '; });
  var i = 0;
  while (i < code.length) {
    var c = code[i], n = code[i + 1] || '';
    if (c === '/' && n === '*') {
      var e = code.indexOf('*/', i + 2);
      i = e < 0 ? code.length : e + 2;
      continue;
    }
    if (c === '"' || c === "'") {
      var q = c; i++;
      while (i < code.length && code[i] !== q && code[i] !== '\n') {
        if (code[i] === '\\') i++;
        i++;
      }
      i++;
      continue;
    }
    out[i] = c;
    i++;
  }
  var masked = out.join('');
  var starts = gengoMixupLineStarts(code);

  /* カスタムプロパティ定義 */
  var customProps = {}; /* name -> {name,value,pos,uses} */
  var defRe = /(--[A-Za-z_][\w-]*)\s*:\s*([^;{}]+)/g, m;
  while ((m = defRe.exec(masked))) {
    customProps[m[1]] = { name: m[1], value: m[2].trim(), pos: m.index, uses: 0 };
  }
  /* @keyframes 定義 */
  var keyframes = {};
  var kfRe = /@(?:-[a-z]+-)?keyframes\s+([A-Za-z_][\w-]*)/g;
  while ((m = kfRe.exec(masked))) {
    keyframes[m[1]] = { name: m[1], pos: m.index + m[0].lastIndexOf(m[1]), uses: 0 };
  }
  function valueCategory(v) {
    var t = String(v || '').trim();
    if (/^#|^rgb|^hsl|^(red|blue|green|black|white|gray|grey|pink|orange|purple|yellow|brown|transparent|currentColor)$/i.test(t)) return 'color';
    if (/^-?[\d.]+(px|em|rem|%|vh|vw|vmin|vmax|pt|cm|mm|in|ch|ex)$/.test(t)) return 'length';
    if (/^-?[\d.]+$/.test(t)) return 'number';
    if (/^-?[\d.]+(s|ms)$/.test(t)) return 'time';
    return '';
  }
  function propertyCategory(prop) {
    if (/color|background|border|outline|shadow|fill|stroke/.test(prop)) return 'color';
    if (/width|height|margin|padding|top|left|right|bottom|font-size|gap|radius|indent|spacing/.test(prop)) return 'length';
    if (/opacity|z-index|flex|order|line-height|font-weight/.test(prop)) return 'number';
    if (/duration|delay|transition|animation/.test(prop)) return 'time';
    return '';
  }

  /* var(--名前) の使用 */
  var varUses = {};
  var varRe = /\bvar\(\s*(--[A-Za-z_][\w-]*)\s*(,|\))/g;
  while ((m = varRe.exec(masked))) {
    var name = m[1], pos = m.index + m[0].indexOf(name);
    if (customProps[name]) { customProps[name].uses++; continue; }
    if (!varUses[name]) varUses[name] = { name: name, positions: [], hasFallback: false, line: gengoMixupLineOf(starts, pos) };
    varUses[name].positions.push({ start: pos, end: pos + name.length });
    if (m[2] === ',') varUses[name].hasFallback = true;
    /* 使っているプロパティ名 */
    var before = masked.slice(Math.max(0, m.index - 80), m.index);
    var pm = before.match(/([a-z-]+)\s*:\s*[^;{}]*$/i);
    if (pm) varUses[name].property = pm[1].toLowerCase();
  }
  Object.keys(varUses).forEach(function (name) {
    var use = varUses[name];
    var cands = Object.keys(customProps).map(function (key) {
      var def = customProps[key];
      var spell = gengoMixupSpelling(name, key);
      var catMatch = use.property && valueCategory(def.value) &&
        valueCategory(def.value) === propertyCategory(use.property);
      var score = spell + (def.uses === 0 ? 25 : 0) + (catMatch ? 30 : 0);
      return { def: def, spell: spell, catMatch: !!catMatch, score: score };
    }).sort(function (a, b) { return b.score - a.score; });
    var top = cands[0], second = cands[1];
    if (!top) {
      issues.push({ line: use.line, level: 'warn', kind: 'css-name-mixup',
        title: 'カスタムプロパティ「' + name + '」が定義されていません',
        hint: 'var(' + name + ') で使っていますが、このCSSの中に ' + name + ': 値; の定義が見当たりません' +
          (use.hasFallback ? '（予備の値があるため、その値が使われます）。' : '。値が決まらないため、その指定は効きません。') +
          '別のファイルで定義している場合は問題ありません。' });
      return;
    }
    var margin = top.score - (second ? second.score : 0);
    var canFix = (top.spell >= 60 && margin >= 15) ||
      (cands.length === 1 && top.def.uses === 0 && (top.spell >= 30 || top.catMatch)) ||
      (top.score >= 80 && margin >= 25);
    if (use.hasFallback && top.spell < 60) canFix = false;
    if (canFix) {
      var reasons = [];
      if (top.spell) reasons.push('名前のつづりが似ています');
      if (top.def.uses === 0) reasons.push('「' + top.def.name + '」は定義したのに使われていません');
      if (top.catMatch) reasons.push('値の種類（' + top.def.value + '）が合っています');
      issues.push({ line: use.line, level: 'err', kind: 'css-name-mixup',
        title: '「' + name + '」が定義されていません（「' + top.def.name + '」の取り違え？）',
        hint: 'var(' + name + ') の「' + name + '」は定義されていません。定義されているのは「' + top.def.name + '」です' +
          (reasons.length ? '（' + reasons.join('、') + '）' : '') +
          '。「' + top.def.name + '」の取り違えとして「自動訂正」で直せます。' });
      fixes.push({ name: name, suggestion: top.def.name, line: use.line, kindLabel: 'カスタムプロパティ',
        positions: use.positions });
    } else if (cands.length >= 2 && top.score >= 55 && margin < 20) {
      issues.push({ line: use.line, level: 'warn', kind: 'css-name-mixup',
        title: 'カスタムプロパティ「' + name + '」が定義されていません',
        hint: '候補は' + cands.slice(0, 3).map(function (c2) { return '「' + c2.def.name + '」'; }).join('と') +
          'ですが、どちらか決められないため「自動訂正」では書き換えません。名前のつづりを確認しましょう。' });
    } else {
      issues.push({ line: use.line, level: 'warn', kind: 'css-name-mixup',
        title: 'カスタムプロパティ「' + name + '」が定義されていません',
        hint: 'var(' + name + ') で使っていますが、このCSSの中に定義が見当たりません' +
          (use.hasFallback ? '（予備の値があるため、その値が使われます）。' : '。値が決まらないため、その指定は効きません。') +
          '別のファイルで定義している場合は問題ありません。' });
    }
  });

  /* animation / animation-name の名前 */
  var ANIM_KEYWORDS = {};
  ('none infinite alternate alternate-reverse backwards both ease ease-in ease-out ease-in-out forwards infinite linear normal paused running reverse step-start step-end initial inherit unset revert').split(' ')
    .forEach(function (w) { ANIM_KEYWORDS[w] = true; });
  var animUses = {};
  var animRe = /\banimation(?:-name)?\s*:\s*([^;{}]+)/g;
  while ((m = animRe.exec(masked))) {
    var value = m[1], valuePos = m.index + m[0].indexOf(value);
    var idRe = /[A-Za-z_][\w-]*/g, im;
    while ((im = idRe.exec(value))) {
      var aname = im[0];
      if (ANIM_KEYWORDS[aname]) continue;
      if (/^(cubic-bezier|steps|var)$/.test(aname)) continue;
      var apos = valuePos + im.index;
      if (keyframes[aname]) { keyframes[aname].uses++; continue; }
      if (!animUses[aname]) animUses[aname] = { name: aname, positions: [], line: gengoMixupLineOf(starts, apos) };
      animUses[aname].positions.push({ start: apos, end: apos + aname.length });
    }
  }
  Object.keys(animUses).forEach(function (name) {
    var use = animUses[name];
    var cands = Object.keys(keyframes).map(function (key) {
      var def = keyframes[key];
      var spell = gengoMixupSpelling(name, key);
      return { def: def, spell: spell, score: spell + (def.uses === 0 ? 25 : 0) };
    }).sort(function (a, b) { return b.score - a.score; });
    var top = cands[0], second = cands[1];
    if (!top) return; /* 別のファイルの @keyframes の可能性があるため指摘しない */
    var margin = top.score - (second ? second.score : 0);
    var canFix = (top.spell >= 60 && margin >= 15) ||
      (cands.length === 1 && top.def.uses === 0 && top.spell >= 30);
    if (canFix) {
      issues.push({ line: use.line, level: 'err', kind: 'css-name-mixup',
        title: 'アニメーション「' + name + '」が定義されていません（「' + top.def.name + '」の取り違え？）',
        hint: 'animation で使っている「' + name + '」の @keyframes が見当たりません。定義されているのは「' + top.def.name + '」です' +
          (top.def.uses === 0 ? '（定義したのに使われていません）' : '') +
          '。「' + top.def.name + '」の取り違えとして「自動訂正」で直せます。' });
      fixes.push({ name: name, suggestion: top.def.name, line: use.line, kindLabel: 'アニメーション名',
        positions: use.positions });
    } else if (cands.length >= 2 && top.score >= 55 && margin < 20) {
      issues.push({ line: use.line, level: 'warn', kind: 'css-name-mixup',
        title: 'アニメーション「' + name + '」が定義されていません',
        hint: '候補は' + cands.slice(0, 3).map(function (c2) { return '「' + c2.def.name + '」'; }).join('と') +
          'ですが、どちらか決められないため「自動訂正」では書き換えません。名前のつづりを確認しましょう。' });
    }
  });
  issues.sort(function (a, b) { return a.line - b.line; });
  return { issues: issues, fixes: fixes };
}

/* ================= 共通入口 ================= */

function gengoNameMixupAnalyze(code, lang) {
  try {
    if (lang === 'sql') return gengoMixupSqlAnalyze(code);
    if (lang === 'css') return gengoMixupCssAnalyze(code);
    if (lang === 'c' || lang === 'java' || lang === 'kotlin') return gengoMixupTypedAnalyze(code, lang);
  } catch (e) { /* 判定で落ちてもチェック全体は止めない */ }
  return { issues: [], fixes: [] };
}
function gengoNameMixupIssues(code, lang) {
  return gengoNameMixupAnalyze(code, lang).issues;
}
function gengoNameMixupFix(code, lang) {
  var r = gengoNameMixupAnalyze(code, lang);
  if (!r.fixes.length) return { code: code, log: [] };
  return gengoMixupApplyFixes(code, r.fixes);
}
if (typeof window !== 'undefined') {
  window.gengoNameMixupIssues = gengoNameMixupIssues;
  window.gengoNameMixupFix = gengoNameMixupFix;
  window.gengoNameMixupAnalyze = gengoNameMixupAnalyze;
}
