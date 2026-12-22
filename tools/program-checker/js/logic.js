"use strict";

function codeMask(code) {
  const mask = new Array(code.length).fill(true);
  let i = 0, state = null; 
  while (i < code.length) {
    const c = code[i], three = code.substr(i, 3);
    if (state === 'comment') {
      mask[i] = false;
      if (c === '\n') state = null;
      i++;
    } else if (state === "'''" || state === '"""') {
      mask[i] = false;
      if (c === '\\') { if (i + 1 < code.length) mask[i + 1] = false; i += 2; }
      else if (three === state) { mask[i + 1] = false; mask[i + 2] = false; i += 3; state = null; }
      else i++;
    } else if (state === "'" || state === '"') {
      mask[i] = false;
      if (c === '\\') { if (i + 1 < code.length) mask[i + 1] = false; i += 2; }
      else if (c === state) { i++; state = null; }
      else if (c === '\n') { state = null; i++; }
      else i++;
    } else {
      if (c === '#') { state = 'comment'; mask[i] = false; i++; }
      else if (three === "'''" || three === '"""') { state = three; mask[i] = mask[i + 1] = mask[i + 2] = false; i += 3; }
      else if (c === "'" || c === '"') { state = c; mask[i] = false; i++; }
      else i++;
    }
  }
  return mask;
}

function lineStartOffsets(code) {
  const offs = [0];
  for (let i = 0; i < code.length; i++) if (code[i] === '\n') offs.push(i + 1);
  return offs;
}

function codeOnlyLines(code) {
  const mask = codeMask(code);
  const chars = code.split('');
  for (let i = 0; i < chars.length; i++) if (!mask[i] && chars[i] !== '\n') chars[i] = ' ';
  return chars.join('').split('\n');
}

// Per-line facts from a real scan (strings/comments understood):
// commentCol = column where a real comment starts (-1 = none),
// startsInString / endsInString = line begins/ends inside a string.
// Auto-correct uses these so it never rewrites string/comment interiors.
function pythonLineInfo(code) {
  const lines = code.split('\n');
  const info = lines.map(() => ({ commentCol: -1, startsInString: false, endsInString: false }));
  let i = 0, line = 0, lineStart = 0, state = null;
  while (i < code.length) {
    const c = code[i], three = code.substr(i, 3);
    if (c === '\n') {
      if (state && state !== 'comment') info[line].endsInString = true;
      if (state === 'comment' || state === "'" || state === '"') state = null;
      line++; i++; lineStart = i;
      if (state && info[line]) info[line].startsInString = true;
      continue;
    }
    if (state === 'comment') { i++; continue; }
    if (state === "'''" || state === '"""') {
      if (c === '\\') { i += 2; continue; }
      if (three === state) { state = null; i += 3; continue; }
      i++; continue;
    }
    if (state === "'" || state === '"') {
      if (c === '\\') { i += 2; continue; }
      if (c === state) state = null;
      i++; continue;
    }
    if (c === '#') { info[line].commentCol = i - lineStart; state = 'comment'; i++; continue; }
    if (three === "'''" || three === '"""') { state = three; i += 3; continue; }
    if (c === "'" || c === '"') { state = c; i++; continue; }
    i++;
  }
  if (state && state !== 'comment' && info[line]) info[line].endsInString = true;
  return info;
}

// Names that differ only by letter case from a defined name (X vs x).
// Python treats them as different names, so this is a common beginner trap
// that edit-distance suggestions miss (x and X have similarity ratio 0).
const CASE_BUILTINS = ['print', 'input', 'len', 'range', 'int', 'float', 'str',
  'bool', 'list', 'dict', 'set', 'tuple', 'type', 'sum', 'min', 'max', 'abs',
  'round', 'sorted', 'enumerate', 'zip', 'open', 'True', 'False', 'None',
  'Exception', 'ValueError', 'TypeError', 'NameError', 'IndexError', 'KeyError',
  'AttributeError', 'RuntimeError', 'ZeroDivisionError', 'FileNotFoundError',
  'ImportError', 'StopIteration', 'IndentationError', 'SyntaxError'];
function caseNameFixes(code) {
  const clines = codeOnlyLines(code);
  const defined = new Map();
  const addDef = (name, ln) => { if (name && !defined.has(name)) defined.set(name, ln); };
  clines.forEach((cl, idx) => {
    const ln = idx + 1;
    let m;
    if ((m = cl.match(/^\s*(?:async\s+)?(?:def|class)\s+([A-Za-z_]\w*)/))) addDef(m[1], ln);
    if ((m = cl.match(/^\s*import\s+(.+)$/))) {
      m[1].split(',').forEach(part => {
        const mm = part.trim().match(/^([\w.]+)(?:\s+as\s+([A-Za-z_]\w*))?/);
        if (mm) addDef(mm[2] || mm[1].split('.')[0], ln);
      });
    }
    if ((m = cl.match(/^\s*from\s+[\w.]+\s+import\s+(.+)$/))) {
      m[1].replace(/[()]/g, '').split(',').forEach(part => {
        const mm = part.trim().match(/^([A-Za-z_]\w*)(?:\s+as\s+([A-Za-z_]\w*))?/);
        if (mm && mm[1] !== '*') addDef(mm[2] || mm[1], ln);
      });
    }
    if ((m = cl.match(/^\s*([A-Za-z_][\w\s,]*?)\s*(?::[^=]+)?=(?!=)/)) &&
        !/^\s*(if|elif|while|return)\b/.test(cl)) {
      m[1].split(',').forEach(n => addDef(n.trim(), ln));
    }
    // assignments after ';' or a one-line suite ':' also define names
    // (e.g. "a = 1; B = pow(...)" / "if ok: Total = 3")
    {
      const segRe = /(?:;|:)\s*([A-Za-z_]\w*)\s*(?::[^=;]+)?=(?!=)/g;
      let sm;
      while ((sm = segRe.exec(cl))) {
        const before = cl.slice(0, sm.index);
        if (/\b(lambda|def)\b[^;]*$/.test(before)) continue;
        addDef(sm[1], ln);
      }
    }
    const forM = cl.match(/\bfor\s+([A-Za-z_][\w\s,]*?)\s+in\b/);
    if (forM) forM[1].split(',').forEach(n => addDef(n.trim(), ln));
    let am;
    const asRe = /\bas\s+([A-Za-z_]\w*)/g;
    while ((am = asRe.exec(cl))) addDef(am[1], ln);
    const walRe = /([A-Za-z_]\w*)\s*:=/g;
    while ((am = walRe.exec(cl))) addDef(am[1], ln);
    const defM = cl.match(/^\s*(?:async\s+)?def\s+[A-Za-z_]\w*\s*\(([^)]*)\)/);
    if (defM) defM[1].split(',').forEach(param => {
      const pm = param.trim().match(/^\*{0,2}([A-Za-z_]\w*)/);
      if (pm) addDef(pm[1], ln);
    });
    const lamM = cl.match(/\blambda\s+([^:]*):/);
    if (lamM) lamM[1].split(',').forEach(param => {
      const pm = param.trim().match(/^\*{0,2}([A-Za-z_]\w*)/);
      if (pm) addDef(pm[1], ln);
    });
  });
  const byLower = new Map();
  defined.forEach((ln, name) => {
    const key = name.toLowerCase();
    if (!byLower.has(key)) byLower.set(key, []);
    byLower.get(key).push(name);
  });
  CASE_BUILTINS.forEach(name => {
    const key = name.toLowerCase();
    if (!byLower.has(key)) byLower.set(key, [name]);
  });
  const keywords = new Set(['if', 'elif', 'else', 'for', 'while', 'def', 'class',
    'return', 'import', 'from', 'as', 'with', 'try', 'except', 'finally', 'pass',
    'break', 'continue', 'raise', 'lambda', 'and', 'or', 'not', 'in', 'is',
    'global', 'nonlocal', 'assert', 'del', 'yield', 'await', 'async', 'match', 'case']);
  const fixes = [];
  const seen = new Set();
  clines.forEach((cl, idx) => {
    if (/^\s*(import|from)\b/.test(cl)) return;
    const re = /[A-Za-z_]\w*/g;
    let m;
    while ((m = re.exec(cl))) {
      const name = m[0];
      if (defined.has(name) || keywords.has(name) || seen.has(name)) continue;
      if (cl[m.index - 1] === '.') continue;
      const after = cl.slice(m.index + name.length);
      if (/^\s*=(?!=)/.test(after) && /[(,]/.test(cl.slice(0, m.index))) continue;
      const cands = (byLower.get(name.toLowerCase()) || []).filter(c => c !== name);
      if (cands.length === 1) {
        seen.add(name);
        fixes.push({ name, suggestion: cands[0], line: idx + 1 });
      }
    }
  });
  return fixes;
}


// ---- Undefined-name mix-up check + safe auto-correct ----
// A name that is defined nowhere (n in f'...{n["name"]}...' inside
// def welcome(u):) used to get no suggestion at all: spelling similarity
// between "n" and "u" is zero, and the f-string interior was masked as
// plain string text, so even a suggested rename could not be applied
// there. This analyser (1) scans f-string replacement fields as code,
// (2) collects defined names per scope, and (3) for a name defined
// nowhere, looks at how it is used (subscript key, attribute, method,
// call, plain) and how each in-scope candidate is used elsewhere
// (subscripted with string keys, dict literal / call-site dict keys,
// same attribute/method, assigned type, spelling, unused parameter).
// It only auto-corrects when one candidate wins clearly; ambiguous
// cases are explained without rewriting. Strings, comments and
// f-string literal text are never rewritten.
const PY_UNDEF_BUILTINS = new Set(('print input len range str int float bool list dict set tuple type sum min max abs round sorted enumerate zip open reversed any all map filter isinstance issubclass super object property staticmethod classmethod getattr setattr hasattr delattr vars dir format chr ord hex oct bin pow divmod iter next bytes bytearray memoryview complex frozenset repr id hash callable compile eval exec globals locals help slice ascii breakpoint aiter anext __import__ True False None NotImplemented Ellipsis __debug__ quit exit copyright credits license BaseException BaseExceptionGroup GeneratorExit KeyboardInterrupt SystemExit ArithmeticError FloatingPointError OverflowError AssertionError BufferError EOFError ExceptionGroup LookupError MemoryError UnboundLocalError BlockingIOError ChildProcessError ConnectionError BrokenPipeError ConnectionAbortedError ConnectionRefusedError ConnectionResetError FileExistsError InterruptedError IsADirectoryError NotADirectoryError ProcessLookupError ReferenceError NotImplementedError PythonFinalizationError StopAsyncIteration TabError SystemError UnicodeDecodeError UnicodeEncodeError UnicodeTranslateError Warning BytesWarning DeprecationWarning EncodingWarning FutureWarning ImportWarning PendingDeprecationWarning ResourceWarning RuntimeWarning SyntaxWarning UnicodeWarning UserWarning EnvironmentError IOError WindowsError Exception ZeroDivisionError AttributeError ImportError ModuleNotFoundError IndexError KeyError NameError OSError FileNotFoundError PermissionError TimeoutError RuntimeError RecursionError StopIteration SyntaxError IndentationError TypeError ValueError UnicodeError frozendict sentinel api_get save_file save_pdf save_pdf_html save_text save_csv save_excel save_word __name__ __file__ __doc__ __package__ __loader__ __spec__ __builtins__ __class__ __classcell__').split(' '));
const PY_UNDEF_KEYWORDS = new Set(['if', 'elif', 'else', 'for', 'while', 'def', 'class', 'return', 'import', 'from', 'as', 'with', 'try', 'except', 'finally', 'pass', 'break', 'continue', 'raise', 'lambda', 'and', 'or', 'not', 'in', 'is', 'global', 'nonlocal', 'assert', 'del', 'yield', 'await', 'async']);

// Mask where true = real code. Unlike codeMask, f-string replacement
// fields ({ ... }) count as code; the literal text, quotes, comments
// and format specs stay masked. Also returns string literals found.
function pyScanCode(code) {
  const mask = new Array(code.length).fill(true);
  const strings = [];
  const stack = []; // {t:'comment'} | {t:'str',...} | {t:'field',depth,format,triple}
  let i = 0;
  const stringStartAt = (pos) => {
    const prev = pos > 0 ? code[pos - 1] : '';
    if (/[A-Za-z0-9_]/.test(prev)) return null;
    const m = /^([A-Za-z]{0,2})('''|"""|'|")/.exec(code.slice(pos, pos + 5));
    if (!m) return null;
    const prefix = m[1].toLowerCase();
    if (prefix && !/^(r|b|f|u|rb|br|rf|fr)$/.test(prefix)) return null;
    return { prefix, quote: m[2], prefixLen: m[1].length };
  };
  while (i < code.length) {
    const top = stack[stack.length - 1];
    const c = code[i];
    if (top && top.t === 'comment') {
      if (c === '\n') { stack.pop(); i++; }
      else { mask[i] = false; i++; }
      continue;
    }
    if (top && top.t === 'str') {
      mask[i] = false;
      if (!top.raw && c === '\\') {
        if (i + 1 < code.length) mask[i + 1] = false;
        i += 2; continue;
      }
      if (top.f && c === '{') {
        if (code[i + 1] === '{') { mask[i + 1] = false; i += 2; continue; }
        stack.push({ t: 'field', depth: 0, format: false, triple: top.quote.length === 3 });
        i++; continue;
      }
      if (top.f && c === '}' && code[i + 1] === '}') { mask[i + 1] = false; i += 2; continue; }
      if (code.startsWith(top.quote, i)) {
        for (let k = 0; k < top.quote.length; k++) mask[i + k] = false;
        strings.push({ start: top.start, end: i + top.quote.length, prefix: top.prefix, quote: top.quote, contentStart: top.contentStart, contentEnd: i, content: code.slice(top.contentStart, i) });
        stack.pop();
        i += top.quote.length; continue;
      }
      if (c === '\n' && top.quote.length === 1) {
        strings.push({ start: top.start, end: i, prefix: top.prefix, quote: top.quote, contentStart: top.contentStart, contentEnd: i, content: code.slice(top.contentStart, i) });
        stack.pop();
        continue; // reprocess newline as code
      }
      i++; continue;
    }
    if (top && top.t === 'field' && top.format) {
      mask[i] = false;
      if (c === '{') {
        stack.push({ t: 'field', depth: 0, format: false, triple: top.triple });
        i++; continue;
      }
      if (c === '}') { stack.pop(); i++; continue; }
      i++; continue;
    }
    // code, or f-string field expression
    if (c === '#') {
      if (top && top.t === 'field' && !top.triple) { i++; continue; }
      mask[i] = false;
      stack.push({ t: 'comment' });
      i++; continue;
    }
    const ss = stringStartAt(i);
    if (ss) {
      const qStart = i + ss.prefixLen;
      for (let k = i; k < qStart + ss.quote.length; k++) mask[k] = false;
      stack.push({ t: 'str', quote: ss.quote, raw: ss.prefix.includes('r'), f: ss.prefix.includes('f'), prefix: ss.prefix, start: i, contentStart: qStart + ss.quote.length });
      i = qStart + ss.quote.length;
      continue;
    }
    if (top && top.t === 'field') {
      if (c === '{' || c === '(' || c === '[') { top.depth++; i++; continue; }
      if (c === '}' && top.depth === 0) { mask[i] = false; stack.pop(); i++; continue; }
      if (c === '}' || c === ')' || c === ']') { if (top.depth > 0) top.depth--; i++; continue; }
      if (top.depth === 0 && c === ':' && code[i + 1] !== '=') {
        mask[i] = false; top.format = true; i++; continue;
      }
      if (top.depth === 0 && c === '!' && /[rsa]/.test(code[i + 1] || '') &&
          (code[i + 2] === ':' || code[i + 2] === '}')) {
        mask[i] = false; mask[i + 1] = false; i += 2; continue;
      }
      if (top.depth === 0 && c === '=' && (code[i + 1] === '}' || code[i + 1] === ':')) {
        mask[i] = false; i++; continue; // f'{x=}' debug marker
      }
      i++; continue;
    }
    i++;
  }
  // unterminated string at EOF
  for (const fr of stack) {
    if (fr.t === 'str') strings.push({ start: fr.start, end: code.length, prefix: fr.prefix, quote: fr.quote, contentStart: fr.contentStart, contentEnd: code.length, content: code.slice(fr.contentStart) });
  }
  const masked = code.split('').map((ch, idx) => (mask[idx] || ch === '\n') ? ch : ' ').join('');
  return { mask, masked, strings };
}

function pyEditDistance(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 99;
  const dp = [];
  for (let i = 0; i <= a.length; i++) dp.push([i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return dp[a.length][b.length];
}

function pyUndefinedAnalyze(code) {
  const issues = [], fixes = [];
  if (!code || !code.trim()) return { issues, fixes };
  const scan = pyScanCode(code);
  const masked = scan.masked;
  const lines = code.split('\n');
  const mlines = masked.split('\n');
  const offsets = lineStartOffsets(code);
  const lineOf = (pos) => {
    let lo = 0, hi = offsets.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (offsets[mid] <= pos) lo = mid; else hi = mid - 1; }
    return lo; // 0-based
  };
  const indentOf = (idx) => {
    const m = /^[ \t]*/.exec(mlines[idx] || '');
    return m ? m[0].replace(/\t/g, '    ').length : 0;
  };
  const isBlank = (idx) => !(mlines[idx] || '').trim();

  // Dynamic name creation makes "defined nowhere" unreliable: stay silent.
  if (/^\s*from\s+[\w.]+\s+import\s+\*/m.test(masked)) return { issues, fixes };
  if (/\b(exec|eval)\s*\(/.test(masked) || /\b(globals|locals|vars)\s*\(\s*\)\s*\[/.test(masked)) return { issues, fixes };
  if (/^\s*def\s+__getattr__\s*\(/m.test(masked)) return { issues, fixes };
  const futureAnnotations = /^\s*from\s+__future__\s+import\s+.*\bannotations\b/m.test(masked);

  // ---- scopes (def / class) ----
  const scopes = []; // {id,kind,name,indent,defLine,endLine,params:[{name,pos}],parent}
  const defTokenPos = new Set();
  const annotationSpans = [];
  const splitTopLevel = (text, basePos) => {
    const parts = [];
    let depth = 0, start = 0;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if ('([{'.includes(ch)) depth++;
      else if (')]}'.includes(ch)) depth--;
      else if (ch === ',' && depth === 0) { parts.push({ text: text.slice(start, i), pos: basePos + start }); start = i + 1; }
    }
    parts.push({ text: text.slice(start), pos: basePos + start });
    return parts;
  };
  const matchingClose = (openPos) => {
    const open = masked[openPos];
    const close = { '(': ')', '[': ']', '{': '}' }[open];
    let depth = 0;
    for (let i = openPos; i < masked.length; i++) {
      if (masked[i] === open) depth++;
      else if (masked[i] === close) { depth--; if (depth === 0) return i; }
    }
    return masked.length - 1;
  };
  mlines.forEach((ml, idx) => {
    const m = /^(\s*)(?:async\s+)?(def|class)\s+([A-Za-z_]\w*)/.exec(ml);
    if (!m) return;
    const namePos = offsets[idx] + m[0].length - m[3].length;
    defTokenPos.add(namePos);
    const sc = { id: scopes.length + 1, kind: m[2] === 'def' ? 'function' : 'class', name: m[3], indent: indentOf(idx), defLine: idx, endLine: lines.length - 1, params: [], parent: null };
    const parenIdx = ml.indexOf('(', m[0].length);
    if (parenIdx >= 0) {
      const openPos = offsets[idx] + parenIdx;
      const closePos = matchingClose(openPos);
      const inner = masked.slice(openPos + 1, closePos);
      if (sc.kind === 'function') {
        for (const part of splitTopLevel(inner, openPos + 1)) {
          const pm = /^(\s*)(\*{0,2})([A-Za-z_]\w*)/.exec(part.text);
          if (!pm) continue;
          const pPos = part.pos + pm[1].length + pm[2].length;
          defTokenPos.add(pPos);
          sc.params.push({ name: pm[3], pos: pPos, star: pm[2] });
          const colonAt = part.text.indexOf(':', pm[0].length);
          if (colonAt >= 0) {
            const eqAt = part.text.indexOf('=', colonAt);
            annotationSpans.push([part.pos + colonAt + 1, part.pos + (eqAt >= 0 ? eqAt : part.text.length)]);
          }
        }
        const after = masked.slice(closePos + 1, closePos + 200);
        const arrow = /^\s*->/.exec(after);
        if (arrow) {
          let end = closePos + 1 + arrow[0].length, depth = 0;
          while (end < masked.length) {
            const ch = masked[end];
            if ('([{'.includes(ch)) depth++;
            else if (')]}'.includes(ch)) depth--;
            else if (ch === ':' && depth === 0) break;
            else if (ch === '\n' && depth === 0) break;
            end++;
          }
          annotationSpans.push([closePos + 1 + arrow[0].length, end]);
        }
      }
    }
    for (let j = idx + 1; j < lines.length; j++) {
      if (isBlank(j)) continue;
      if (indentOf(j) <= sc.indent) { sc.endLine = j - 1; break; }
    }
    scopes.push(sc);
  });
  for (const sc of scopes) {
    let best = null;
    for (const other of scopes) {
      if (other === sc) continue;
      if (other.defLine < sc.defLine && sc.defLine <= other.endLine && other.indent < sc.indent) {
        if (!best || other.indent > best.indent) best = other;
      }
    }
    sc.parent = best;
  }
  const enclosingScopes = (lineIdx) => scopes
    .filter(sc => sc.defLine <= lineIdx && lineIdx <= sc.endLine && (lineIdx > sc.defLine || indentOf(lineIdx) >= sc.indent))
    .sort((a, b) => b.indent - a.indent || b.defLine - a.defLine);
  const innermostFunction = (lineIdx) => enclosingScopes(lineIdx).find(sc => sc.kind === 'function') || null;

  // global / nonlocal declarations per function
  const globalDecls = new Map(); // scopeId -> Set
  mlines.forEach((ml, idx) => {
    const m = /^\s*(global|nonlocal)\s+(.+)$/.exec(ml);
    if (!m) return;
    const fn = innermostFunction(idx);
    if (!fn) return;
    if (!globalDecls.has(fn.id)) globalDecls.set(fn.id, new Set());
    m[2].split(',').forEach(n => { const t = n.trim(); if (/^[A-Za-z_]\w*$/.test(t)) globalDecls.get(fn.id).add(t); });
  });

  // ---- defined names ----
  const definedAnywhere = new Set();
  const scopeDefined = new Map(); // scopeId(0=global) -> Map name->{kind,line,scope}
  const assignedInfo = new Map(); // scopeId|name -> {types:Set, dictKeys:Set}
  const lineLocalDefs = new Map(); // lineIdx -> Set (lambda params)
  const importLines = new Set();
  const caseLines = new Set();
  const matchLines = new Set();
  mlines.forEach((ml, idx) => { if (/^\s*match\b.*:\s*$/.test(ml)) matchLines.add(idx); });
  const addDefined = (scopeId, name, kind, lineIdx) => {
    if (!name || PY_UNDEF_KEYWORDS.has(name)) return;
    definedAnywhere.add(name);
    if (!scopeDefined.has(scopeId)) scopeDefined.set(scopeId, new Map());
    const map = scopeDefined.get(scopeId);
    if (!map.has(name)) map.set(name, { name, kind, line: lineIdx, scopeId });
    else if (kind === 'param') map.get(name).kind = 'param';
  };
  const scopeIdForDef = (lineIdx, name) => {
    const enc = enclosingScopes(lineIdx);
    const fn = enc.find(sc => sc.kind === 'function');
    if (fn) {
      if (name && globalDecls.has(fn.id) && globalDecls.get(fn.id).has(name)) return 0;
      return fn.id;
    }
    const cls = enc.find(sc => sc.kind === 'class');
    if (cls && lineIdx > cls.defLine) return cls.id;
    return 0;
  };
  const dictKeysInLiteral = (openPos) => {
    const keys = new Set();
    const closePos = matchingClose(openPos);
    for (const st of scan.strings) {
      if (st.start <= openPos || st.start >= closePos) continue;
      if (st.prefix.includes('f') || st.prefix.includes('b')) continue;
      // only top level of the literal
      let depth = 0;
      for (let i = openPos; i < st.start; i++) {
        if ('([{'.includes(masked[i])) depth++;
        else if (')]}'.includes(masked[i])) depth--;
      }
      if (depth !== 1) continue;
      let j = st.end;
      while (j < masked.length && /\s/.test(masked[j])) j++;
      if (masked[j] === ':') keys.add(st.content);
    }
    return keys;
  };
  const rhsInfo = (rhsPos) => {
    // type + dict keys from an assignment RHS starting at rhsPos (masked coords)
    let p = rhsPos;
    while (p < code.length && /[ \t]/.test(code[p])) p++;
    const info = { types: new Set(), dictKeys: new Set() };
    const restMasked = masked.slice(p, p + 60);
    const restRaw = code.slice(p, p + 60);
    if (masked[p] === '{') {
      const closePos = matchingClose(p);
      const inner = masked.slice(p + 1, closePos);
      const keys = dictKeysInLiteral(p);
      keys.forEach(k => info.dictKeys.add(k));
      if (keys.size || !inner.trim() || /^\s*\*\*/.test(inner)) info.types.add('dict');
      else info.types.add('set');
    } else if (masked[p] === '[') info.types.add('list');
    else if (masked[p] === '(') info.types.add('tuple');
    else if (/^([A-Za-z]{0,2})('''|"""|'|")/.test(restRaw) && !/^[A-Za-z_]\w*\s*\(/.test(restMasked)) info.types.add('str');
    else {
      const callM = /^([A-Za-z_]\w*)\s*\(/.exec(restMasked);
      if (callM) {
        const fn = callM[1];
        if (fn === 'input' || fn === 'str') info.types.add('str');
        else if (fn === 'int' || fn === 'float' || fn === 'len' || fn === 'sum' || fn === 'abs' || fn === 'round') info.types.add('num');
        else if (fn === 'dict') {
          info.types.add('dict');
          const openPos = p + restMasked.indexOf('(');
          const closePos = matchingClose(openPos);
          const inner = masked.slice(openPos + 1, closePos);
          for (const part of splitTopLevel(inner, openPos + 1)) {
            const km = /^\s*([A-Za-z_]\w*)\s*=(?!=)/.exec(part.text);
            if (km) info.dictKeys.add(km[1]);
          }
        }
        else if (fn === 'list') info.types.add('list');
        else if (fn === 'set' || fn === 'frozenset') info.types.add('set');
        else if (fn === 'tuple') info.types.add('tuple');
        else if (fn === 'bool') info.types.add('bool');
      } else if (/^-?\d/.test(restMasked)) info.types.add('num');
      else if (/^lambda\b/.test(restMasked)) info.types.add('callable');
      else if (/^(True|False)\b/.test(restMasked)) info.types.add('bool');
    }
    return info;
  };
  const recordAssigned = (scopeId, name, rhsPos) => {
    const key = scopeId + '|' + name;
    if (!assignedInfo.has(key)) assignedInfo.set(key, { types: new Set(), dictKeys: new Set() });
    const dst = assignedInfo.get(key);
    const src = rhsInfo(rhsPos);
    src.types.forEach(t => dst.types.add(t));
    src.dictKeys.forEach(k => dst.dictKeys.add(k));
  };
  const addTargetNames = (segment, segPos, lineIdx, kind) => {
    const re = /[A-Za-z_]\w*/g;
    let m;
    const added = [];
    while ((m = re.exec(segment))) {
      const name = m[0];
      if (PY_UNDEF_KEYWORDS.has(name)) continue;
      const after = segment.slice(m.index + name.length);
      if (/^\s*[[.]/.test(after)) continue; // subscript/attribute base is a use
      const pos = segPos + m.index;
      defTokenPos.add(pos);
      addDefined(scopeIdForDef(lineIdx, name), name, kind || 'local', lineIdx);
      added.push({ name, pos });
    }
    return added;
  };

  // scopes themselves + params
  for (const sc of scopes) {
    const parentId = sc.parent ? sc.parent.id : 0;
    // a def/class inside a class body belongs to the class; inside a
    // function to that function; the name token was already marked.
    addDefined(sc.defLine === 0 || !sc.parent ? 0 : parentId, sc.name, sc.kind, sc.defLine);
    if (sc.kind === 'function') {
      for (const p of sc.params) addDefined(sc.id, p.name, 'param', sc.defLine);
    }
  }

  mlines.forEach((ml, idx) => {
    const base = offsets[idx];
    let m;
    // import (incl. parenthesised continuation)
    if (/^\s*(import|from)\b/.test(ml)) {
      let end = idx;
      let depth = 0;
      for (let j = idx; j < lines.length; j++) {
        for (const ch of mlines[j]) { if (ch === '(') depth++; else if (ch === ')') depth--; }
        end = j;
        if (depth <= 0) break;
      }
      for (let j = idx; j <= end; j++) importLines.add(j);
      const text = mlines.slice(idx, end + 1).join('\n');
      if ((m = /^\s*import\s+(.+)$/s.exec(text))) {
        m[1].split(',').forEach(part => {
          const mm = part.trim().match(/^([\w.]+)(?:\s+as\s+([A-Za-z_]\w*))?/);
          if (mm) addDefined(scopeIdForDef(idx, mm[2] || mm[1].split('.')[0]), mm[2] || mm[1].split('.')[0], 'import', idx);
        });
      } else if ((m = /^\s*from\s+[\w.]+\s+import\s+(.+)$/s.exec(text))) {
        m[1].replace(/[()]/g, '').split(',').forEach(part => {
          const mm = part.trim().match(/^([A-Za-z_]\w*)(?:\s+as\s+([A-Za-z_]\w*))?/);
          if (mm && mm[1] !== '*') addDefined(scopeIdForDef(idx, mm[2] || mm[1]), mm[2] || mm[1], 'import', idx);
        });
      }
      return;
    }
    if (/^\s*case\b/.test(ml) && enclosingScopes(idx).length === 0 || /^\s*case\b.*:\s*$/.test(ml)) {
      // match/case capture patterns bind names; stay conservative and
      // treat every name on the line as defined somewhere.
      if (/^\s*case\b/.test(ml)) {
        caseLines.add(idx);
        const re = /[A-Za-z_]\w*/g;
        let nm;
        while ((nm = re.exec(ml))) if (!PY_UNDEF_KEYWORDS.has(nm[0]) && nm[0] !== 'case') definedAnywhere.add(nm[0]);
      }
    }
    // walrus
    {
      const re = /([A-Za-z_]\w*)\s*:=/g;
      while ((m = re.exec(ml))) {
        defTokenPos.add(base + m.index);
        addDefined(scopeIdForDef(idx, m[1]), m[1], 'local', idx);
      }
    }
    // for targets (statement + comprehension)
    {
      const re = /\b(?:async\s+)?for\s+(\(?\s*[A-Za-z_][\w\s,()\[\]*]*?)\s+in\b/g;
      while ((m = re.exec(ml))) {
        const segPos = base + m.index + m[0].indexOf(m[1]);
        addTargetNames(m[1], segPos, idx, 'local');
      }
    }
    // with / except ... as name
    {
      const re = /\bas\s+([A-Za-z_]\w*)/g;
      while ((m = re.exec(ml))) {
        defTokenPos.add(base + m.index + m[0].length - m[1].length);
        addDefined(scopeIdForDef(idx, m[1]), m[1], 'local', idx);
      }
    }
    // lambda params (line-local)
    {
      const re = /\blambda\b/g;
      while ((m = re.exec(ml))) {
        let p = m.index + m[0].length, depth = 0, colon = -1;
        while (p < ml.length) {
          const ch = ml[p];
          if ('([{'.includes(ch)) depth++;
          else if (')]}'.includes(ch)) { if (depth === 0) break; depth--; }
          else if (ch === ':' && depth === 0) { colon = p; break; }
          p++;
        }
        if (colon < 0) continue;
        const seg = ml.slice(m.index + m[0].length, colon);
        for (const part of splitTopLevel(seg, base + m.index + m[0].length)) {
          const pm = /^(\s*)(\*{0,2})([A-Za-z_]\w*)/.exec(part.text);
          if (!pm) continue;
          defTokenPos.add(part.pos + pm[1].length + pm[2].length);
          definedAnywhere.add(pm[3]);
          if (!lineLocalDefs.has(idx)) lineLocalDefs.set(idx, new Set());
          lineLocalDefs.get(idx).add(pm[3]);
        }
      }
    }
    // type alias
    if ((m = /^(\s*)type\s+([A-Za-z_]\w*)\s*(?:\[[^\]]*\])?\s*=(?!=)/.exec(ml))) {
      defTokenPos.add(base + m[0].indexOf(m[2]));
      addDefined(scopeIdForDef(idx, m[2]), m[2], 'local', idx);
    }
    // assignments: line start, after ';', or one-line suite after ':'
    const assignSegments = [];
    {
      const startM = /^(\s*)(\(?\s*[A-Za-z_][\w\s,()\[\]*]*?)\s*(?::[^=;]+?)?=(?!=)/.exec(ml);
      if (startM && !/^\s*(if|elif|while|return|for|with|assert|yield|raise|del|global|nonlocal)\b/.test(ml) &&
          !/^\s*(?:async\s+)?(?:def|class)\b/.test(ml)) {
        assignSegments.push({ seg: startM[2], segPos: base + startM[1].length, eqPos: base + startM[0].length - 1 });
      }
      const semiRe = /;\s*(\(?\s*[A-Za-z_][\w\s,()\[\]*]*?)\s*(?::[^=;]+?)?=(?!=)/g;
      while ((m = semiRe.exec(ml))) {
        assignSegments.push({ seg: m[1], segPos: base + m.index + m[0].indexOf(m[1]), eqPos: base + m.index + m[0].length - 1 });
      }
      if (/^\s*(if|elif|else|for|while|with|try|except|finally|match)\b/.test(ml)) {
        const suiteRe = /:\s+(\(?\s*[A-Za-z_][\w\s,()\[\]*]*?)\s*=(?!=)/g;
        while ((m = suiteRe.exec(ml))) {
          assignSegments.push({ seg: m[1], segPos: base + m.index + m[0].indexOf(m[1]), eqPos: base + m.index + m[0].length - 1 });
        }
      }
      // chained assignment a = b = 1
      const chainRe = /=(?!=)\s*([A-Za-z_]\w*)\s*(?==(?!=))/g;
      while ((m = chainRe.exec(ml))) {
        const pos = base + m.index + m[0].indexOf(m[1]);
        if (!defTokenPos.has(pos)) {
          defTokenPos.add(pos);
          addDefined(scopeIdForDef(idx, m[1]), m[1], 'local', idx);
          recordAssigned(scopeIdForDef(idx, m[1]), m[1], base + m.index + m[0].length + 1);
        }
      }
    }
    for (const asg of assignSegments) {
      const added = addTargetNames(asg.seg, asg.segPos, idx, 'local');
      if (added.length === 1) recordAssigned(scopeIdForDef(idx, added[0].name), added[0].name, asg.eqPos + 1);
    }
    // annotated assignment without value: x: int
    if ((m = /^(\s*)([A-Za-z_]\w*)\s*:(?!=)\s*\S/.exec(ml)) &&
        !PY_UNDEF_KEYWORDS.has(m[2]) && !/^\s*(?:async\s+)?(?:def|class)\b/.test(ml)) {
      const pos = base + m[1].length;
      if (!defTokenPos.has(pos)) {
        defTokenPos.add(pos);
        addDefined(scopeIdForDef(idx, m[2]), m[2], 'local', idx);
      }
      const eqAt = ml.indexOf('=', m[0].length);
      annotationSpans.push([base + m[1].length + m[2].length + 1, base + (eqAt >= 0 ? eqAt : ml.length)]);
    }
  });

  // ---- name uses ----
  const tokens = [];
  {
    const re = /[A-Za-z_]\w*/g;
    let m;
    while ((m = re.exec(masked))) {
      tokens.push({ name: m[0], start: m.index, end: m.index + m[0].length, line: lineOf(m.index) });
    }
  }
  const prevNonSpace = (pos) => { let p = pos - 1; while (p >= 0 && /[ \t]/.test(masked[p])) p--; return p >= 0 ? masked[p] : ''; };
  const nextNonSpacePos = (pos) => { let p = pos; while (p < masked.length && /[ \t]/.test(masked[p])) p++; return p; };
  const isUseToken = (tk) => {
    if (PY_UNDEF_KEYWORDS.has(tk.name)) return false;
    if (defTokenPos.has(tk.start)) return false;
    if (importLines.has(tk.line) || caseLines.has(tk.line)) return false;
    if (tk.name === 'match' && matchLines.has(tk.line) && /^\s*$/.test(mlines[tk.line].slice(0, tk.start - offsets[tk.line]))) return false;
    if (tk.name === 'type' && /^\s*type\s+[A-Za-z_]\w*\s*(?:\[[^\]]*\])?\s*=(?!=)/.test(mlines[tk.line]) && /^\s*$/.test(mlines[tk.line].slice(0, tk.start - offsets[tk.line]))) return false;
    if (/^\s*(global|nonlocal)\b/.test(mlines[tk.line])) return false;
    if (prevNonSpace(tk.start) === '.') return false; // attribute name
    if (/[0-9]/.test(masked[tk.start - 1] || '')) return false; // part of a number literal (0b101, 1e6, 3j)
    const np = nextNonSpacePos(tk.end);
    if (masked[np] === '=' && masked[np + 1] !== '=' && masked[np + 1] !== '>') {
      const prev = prevNonSpace(tk.start);
      if (prev === '(' || prev === ',') return false; // keyword argument name
    }
    if (futureAnnotations && annotationSpans.some(([a, b]) => tk.start >= a && tk.start < b)) return false;
    return true;
  };
  const useContext = (tk) => {
    const np = nextNonSpacePos(tk.end);
    const ch = masked[np] || '';
    if (ch === '[') {
      let p = np + 1;
      while (p < code.length && /[ \t]/.test(code[p])) p++;
      const st = scan.strings.find(s => s.start === p);
      if (st && !st.prefix.includes('f') && !st.prefix.includes('b')) return { type: 'subscript', key: st.content, keyKind: 'str' };
      const numM = /^-?\d+/.exec(masked.slice(p, p + 12));
      if (numM) return { type: 'subscript', key: numM[0], keyKind: 'int' };
      return { type: 'subscript', key: null, keyKind: 'other' };
    }
    if (ch === '.') {
      const am = /^\.\s*([A-Za-z_]\w*)/.exec(masked.slice(np, np + 40));
      if (am) {
        const afterAttr = nextNonSpacePos(np + am[0].length);
        return { type: masked[afterAttr] === '(' ? 'method' : 'attribute', attr: am[1] };
      }
      return { type: 'plain' };
    }
    if (ch === '(') return { type: 'call' };
    return { type: 'plain' };
  };

  // candidate evidence from its own uses
  const candidateEvidence = (cand) => {
    const ev = { subStrKeys: new Set(), subIntKeys: new Set(), subOther: 0, attrs: new Set(), methods: new Set(), useCount: 0, types: new Set(), dictKeys: new Set() };
    const info = assignedInfo.get(cand.scopeId + '|' + cand.name);
    if (info) { info.types.forEach(t => ev.types.add(t)); info.dictKeys.forEach(k => ev.dictKeys.add(k)); }
    for (const tk of tokens) {
      if (tk.name !== cand.name || !isUseToken(tk)) continue;
      // scope containment: param/local uses live inside their function;
      // global uses anywhere not shadowed by a same-name local.
      if (cand.scopeId !== 0) {
        const sc = scopes.find(s => s.id === cand.scopeId);
        if (!sc || tk.line < sc.defLine || tk.line > sc.endLine) continue;
      } else {
        const fn = innermostFunction(tk.line);
        if (fn) {
          const localMap = scopeDefined.get(fn.id);
          if (localMap && localMap.has(cand.name)) continue;
        }
      }
      ev.useCount++;
      const ctx = useContext(tk);
      if (ctx.type === 'subscript') {
        if (ctx.keyKind === 'str') ev.subStrKeys.add(ctx.key);
        else if (ctx.keyKind === 'int') ev.subIntKeys.add(ctx.key);
        else ev.subOther++;
      } else if (ctx.type === 'attribute') ev.attrs.add(ctx.attr);
      else if (ctx.type === 'method') { ev.methods.add(ctx.attr); ev.attrs.add(ctx.attr); }
    }
    // call-site argument types/keys for parameters
    if (cand.kind === 'param') {
      const fnScope = scopes.find(s => s.id === cand.scopeId);
      if (fnScope) {
        const paramIndex = fnScope.params.filter(p => !p.star).findIndex(p => p.name === cand.name);
        const callRe = new RegExp('\\b' + fnScope.name + '\\s*\\(', 'g');
        let cm;
        while ((cm = callRe.exec(masked))) {
          const callLine = lineOf(cm.index);
          if (callLine === fnScope.defLine) continue;
          if (prevNonSpace(cm.index) === '.') {
            // method call: self/cls is the object, other params shift by one
            if (paramIndex === 0) continue;
          }
          const openPos = cm.index + cm[0].length - 1;
          const closePos = matchingClose(openPos);
          const inner = masked.slice(openPos + 1, closePos);
          const parts = splitTopLevel(inner, openPos + 1).filter(p => p.text.trim());
          let argPart = null;
          const shift = prevNonSpace(cm.index) === '.' ? 1 : 0;
          const positional = parts.filter(p => !/^\s*[A-Za-z_]\w*\s*=(?!=)/.test(p.text));
          if (paramIndex >= shift && positional[paramIndex - shift]) argPart = positional[paramIndex - shift];
          if (!argPart) {
            argPart = parts.find(p => new RegExp('^\\s*' + cand.name + '\\s*=(?!=)').test(p.text)) || null;
            if (argPart) {
              const eqAt = argPart.text.indexOf('=');
              argPart = { text: argPart.text.slice(eqAt + 1), pos: argPart.pos + eqAt + 1 };
            }
          }
          if (!argPart) continue;
          const argInfo = rhsInfo(argPart.pos);
          argInfo.types.forEach(t => ev.types.add(t));
          argInfo.dictKeys.forEach(k => ev.dictKeys.add(k));
          const argNameM = /^\s*([A-Za-z_]\w*)\s*$/.exec(argPart.text);
          if (argNameM) {
            const argScopeId = scopeIdForDef(callLine, argNameM[1]);
            const ai = assignedInfo.get(argScopeId + '|' + argNameM[1]) || assignedInfo.get('0|' + argNameM[1]);
            if (ai) { ai.types.forEach(t => ev.types.add(t)); ai.dictKeys.forEach(k => ev.dictKeys.add(k)); }
            // keys the argument itself is subscripted with
            for (const tk of tokens) {
              if (tk.name !== argNameM[1] || !isUseToken(tk)) continue;
              const ctx = useContext(tk);
              if (ctx.type === 'subscript' && ctx.keyKind === 'str') ev.dictKeys.add(ctx.key);
            }
          }
        }
      }
    }
    return ev;
  };

  const STR_METHODS = new Set('upper lower strip lstrip rstrip split rsplit join replace startswith endswith title capitalize casefold swapcase center ljust rjust zfill format format_map encode isdigit isalpha isalnum isspace isupper islower partition rpartition removeprefix removesuffix expandtabs'.split(' '));
  const LIST_METHODS = new Set('append extend insert remove pop sort reverse index count copy clear'.split(' '));
  const DICT_METHODS = new Set('get keys values items update pop popitem setdefault copy clear fromkeys'.split(' '));
  const SET_METHODS = new Set('add discard remove pop clear copy union intersection difference issubset issuperset update'.split(' '));

  const spellingScore = (undef, candName) => {
    if (undef.toLowerCase() === candName.toLowerCase()) return 80;
    const d = pyEditDistance(undef, candName);
    if (d === 1 && undef.length >= 3 && candName.length >= 3) return 60;
    if (undef.length === candName.length && undef.length >= 4) {
      for (let i = 0; i + 1 < undef.length; i++) {
        if (undef.slice(0, i) + undef[i + 1] + undef[i] + undef.slice(i + 2) === candName) return 60;
      }
    }
    if (d === 2 && undef.length >= 6 && candName.length >= 6) return 40;
    if (undef.length >= 2 && candName.startsWith(undef)) return 35;
    if (candName.length >= 2 && undef.startsWith(candName)) return 30;
    const initials = candName.split('_').map(s => s[0] || '').join('');
    if (undef.length >= 2 && initials === undef) return 35;
    if (undef.length === 1 && candName[0] === undef && candName.length > 1) return 15;
    return 0;
  };

  // group undefined uses by name + innermost function
  const groups = new Map();
  for (const tk of tokens) {
    if (!isUseToken(tk)) continue;
    if (PY_UNDEF_BUILTINS.has(tk.name) || definedAnywhere.has(tk.name)) continue;
    const fn = innermostFunction(tk.line);
    const key = tk.name + '|' + (fn ? fn.id : 0);
    if (!groups.has(key)) groups.set(key, { name: tk.name, fn, uses: [] });
    groups.get(key).uses.push({ tk, ctx: useContext(tk) });
  }

  for (const group of groups.values()) {
    const firstLine = group.uses[0].tk.line;
    // visible candidates
    const candMap = new Map();
    const addCands = (scopeId, distance) => {
      const map = scopeDefined.get(scopeId);
      if (!map) return;
      map.forEach((cand) => {
        if (cand.name === group.name) return;
        const prev = candMap.get(cand.name);
        if (!prev || distance < prev.distance) candMap.set(cand.name, { ...cand, distance });
      });
    };
    const enc = enclosingScopes(firstLine);
    enc.forEach((sc, i) => {
      if (sc.kind === 'function') addCands(sc.id, i);
      else if (i === 0) addCands(sc.id, i); // class body direct
    });
    addCands(0, enc.length + 1);
    if (lineLocalDefs.has(firstLine)) {
      lineLocalDefs.get(firstLine).forEach(nm => {
        if (nm !== group.name && !candMap.has(nm)) candMap.set(nm, { name: nm, kind: 'param', line: firstLine, scopeId: group.fn ? group.fn.id : 0, distance: 0 });
      });
    }
    const inFunction = !!group.fn;
    const scored = [];
    for (const cand of candMap.values()) {
      const ev = candidateEvidence(cand);
      let base = 0;
      if (cand.distance === 0 && (cand.kind === 'param' || cand.kind === 'local')) base = cand.kind === 'param' ? 60 : 50;
      else if (cand.scopeId !== 0) base = 35;
      else base = inFunction ? 0 : 30;
      if (cand.kind === 'function' || cand.kind === 'class') base = Math.min(base, 10);
      if (cand.kind === 'import') base = Math.min(base, 10);
      let evidence = 0;
      const reasons = [];
      const seenCtx = new Set();
      for (const use of group.uses) {
        const ctx = use.ctx;
        const ctxKey = ctx.type + '|' + (ctx.key || ctx.attr || '');
        if (seenCtx.has(ctxKey)) continue;
        seenCtx.add(ctxKey);
        if (ctx.type === 'subscript' && ctx.keyKind === 'str') {
          if (ev.dictKeys.has(ctx.key)) { evidence += 50; reasons.push('辞書のキー「' + ctx.key + '」を持っています'); }
          if (ev.subStrKeys.has(ctx.key)) { evidence += 35; reasons.push(cand.name + '[\'' + ctx.key + '\'] の形で使われています'); }
          else if (ev.subStrKeys.size) { evidence += 25; reasons.push(cand.name + '[\'...\'] のように辞書として使われています'); }
          if (ev.types.has('dict')) { evidence += 20; reasons.push('辞書が入っています'); }
          if (ev.methods.size && [...ev.methods].some(mth => DICT_METHODS.has(mth))) evidence += 15;
          if (ev.types.has('str') || ev.types.has('num') || ev.types.has('list') || ev.types.has('tuple') || ev.types.has('bool')) evidence -= 45;
          if (cand.kind === 'function' || cand.kind === 'class' || cand.kind === 'import') evidence -= 45;
        } else if (ctx.type === 'subscript' && ctx.keyKind === 'int') {
          if (ev.subIntKeys.has(ctx.key)) evidence += 35;
          else if (ev.subIntKeys.size) evidence += 25;
          if (ev.types.has('list') || ev.types.has('tuple') || ev.types.has('str')) { evidence += 20; reasons.push('リストや文字列が入っています'); }
          if (ev.types.has('dict') && ev.dictKeys.size) evidence -= 30;
          if (ev.types.has('num') || ev.types.has('bool')) evidence -= 45;
          if (cand.kind === 'function' || cand.kind === 'class' || cand.kind === 'import') evidence -= 45;
        } else if (ctx.type === 'subscript') {
          if (ev.subStrKeys.size || ev.subIntKeys.size || ev.subOther) evidence += 25;
          if (ev.types.has('dict') || ev.types.has('list') || ev.types.has('tuple') || ev.types.has('str')) evidence += 15;
          if (ev.types.has('num') || ev.types.has('bool')) evidence -= 45;
        } else if (ctx.type === 'attribute') {
          if (ev.attrs.has(ctx.attr)) { evidence += 50; reasons.push(cand.name + '.' + ctx.attr + ' の形で使われています'); }
          else if (ev.attrs.size) { evidence += 25; reasons.push(cand.name + '.... のように属性で使われています'); }
          if (ev.types.has('dict') || ev.types.has('list') || ev.types.has('str') || ev.types.has('num') || ev.types.has('set') || ev.types.has('tuple')) evidence -= 45;
          if ((cand.kind === 'class' || cand.kind === 'function') && !/^__.*__$/.test(ctx.attr)) {
            const classScope = scopes.find(sc => sc.kind === 'class' && sc.name === cand.name);
            const classNames = classScope ? scopeDefined.get(classScope.id) : null;
            if (!classNames || !classNames.has(ctx.attr)) evidence -= 35;
          }
        } else if (ctx.type === 'method') {
          if (ev.methods.has(ctx.attr)) { evidence += 50; reasons.push(cand.name + '.' + ctx.attr + '() の形で使われています'); }
          else {
            if (STR_METHODS.has(ctx.attr) && ev.types.has('str')) evidence += 30;
            if (LIST_METHODS.has(ctx.attr) && ev.types.has('list')) evidence += 30;
            if (DICT_METHODS.has(ctx.attr) && ev.types.has('dict')) evidence += 30;
            if (SET_METHODS.has(ctx.attr) && ev.types.has('set')) evidence += 30;
            if (ev.methods.size) evidence += 15;
          }
          if (STR_METHODS.has(ctx.attr) && (ev.types.has('dict') || ev.types.has('list') || ev.types.has('num'))) evidence -= 45;
          if (LIST_METHODS.has(ctx.attr) && (ev.types.has('dict') || ev.types.has('str') || ev.types.has('num'))) evidence -= 45;
          if (DICT_METHODS.has(ctx.attr) && (ev.types.has('list') || ev.types.has('str') || ev.types.has('num'))) evidence -= 45;
        } else if (ctx.type === 'call') {
          if (cand.kind === 'function' || cand.kind === 'class') { evidence += 40; reasons.push('関数として作られています'); }
          if (ev.types.has('callable')) evidence += 30;
          if (ev.types.has('dict') || ev.types.has('list') || ev.types.has('str') || ev.types.has('num')) evidence -= 45;
        } else { // plain
          if (ev.useCount === 0 && cand.distance === 0 && (cand.kind === 'param' || cand.kind === 'local')) {
            evidence += 25; reasons.push('作ったのに使われていません');
          }
        }
      }
      const spell = spellingScore(group.name, cand.name);
      if (spell) { evidence += spell; reasons.push('名前のつづりが似ています'); }
      scored.push({ cand, ev, base, evidence, score: base + evidence, reasons });
    }
    scored.sort((a, b) => b.score - a.score);
    const top = scored[0];
    const second = scored[1];
    const ctxTypes = new Set(group.uses.map(u => u.ctx.type));
    const soleLocal = scored.filter(s => s.cand.distance === 0 && s.score > 0 && s.evidence > -20).length === 1;
    let canFix = false;
    if (top) {
      const margin = top.score - (second ? second.score : 0);
      if (spellingScore(group.name, top.cand.name) >= 60 && margin >= 15) canFix = true;
      else if ((ctxTypes.has('subscript') || ctxTypes.has('attribute') || ctxTypes.has('method')) &&
               top.score >= 70 && top.evidence >= 25 && margin >= 15) canFix = true;
      else if ((ctxTypes.has('subscript') || ctxTypes.has('attribute') || ctxTypes.has('method')) &&
               soleLocal && top.cand.distance === 0 && top.score >= 75 && margin >= 25) canFix = true;
      else if (ctxTypes.has('call') && top.score >= 70 && top.evidence >= 25 && margin >= 15) canFix = true;
      else if (ctxTypes.size === 1 && ctxTypes.has('plain') &&
               top.score >= 75 && top.evidence >= 35 && margin >= 20) canFix = true;
    }
    const lineNo = firstLine + 1;
    if (canFix) {
      const cand = top.cand;
      const kindLabel = cand.kind === 'param' ? '引数' : cand.kind === 'function' ? '関数' : '変数';
      const reasonText = top.reasons.length ? '（' + [...new Set(top.reasons)].join('、') + '）' : '';
      issues.push({
        line: lineNo, level: 'err', kind: 'name',
        title: '「' + group.name + '」という名前は定義されていません（「' + cand.name + '」の取り違え？）',
        hint: '「' + group.name + '」という名前は作られていません。' +
          (group.fn ? 'この関数（' + group.fn.name + '）で使える' + kindLabel + 'は「' + cand.name + '」です' : '使える' + kindLabel + 'は「' + cand.name + '」です') +
          reasonText + '。「' + cand.name + '」の取り違えとして「自動訂正」で直せます。別の名前のつもりなら、先に作ってから使いましょう。'
      });
      fixes.push({
        name: group.name, suggestion: cand.name, line: lineNo, kindLabel,
        positions: group.uses.map(u => ({ start: u.tk.start, end: u.tk.end }))
      });
    } else {
      const plausible = scored.filter(s => s.score >= 55 && s.evidence >= 15).slice(0, 3);
      issues.push({
        line: lineNo, level: 'err', kind: 'name',
        title: '「' + group.name + '」という名前は定義されていません',
        hint: plausible.length >= 2
          ? '候補は' + plausible.map(s => '「' + s.cand.name + '」').join('と') + 'ですが、どちらか決められないため「自動訂正」では書き換えません。つづりを確認するか、先に作る・引数で渡すなどしてから使いましょう。'
          : 'その名前の変数や関数は、プログラムの中に作られていません。つづりを確認するか、先に作ってから使いましょう。関数の中で作った変数は、その関数の中だけで使えます。'
      });
    }
  }
  issues.sort((a, b) => a.line - b.line);
  return { issues, fixes };
}

function pyUndefinedFix(code) {
  const r = pyUndefinedAnalyze(code);
  if (!r.fixes.length) return { code, log: [] };
  const edits = [];
  const log = [];
  for (const f of r.fixes) {
    let count = 0;
    for (const p of f.positions) {
      if (code.slice(p.start, p.end) !== f.name) continue;
      edits.push({ start: p.start, end: p.end, text: f.suggestion });
      count++;
    }
    if (count) log.push(f.line + '行目：「' + f.name + '」を' + f.kindLabel + '「' + f.suggestion + '」の取り違えとして直しました（' + count + 'か所）');
  }
  if (!edits.length) return { code, log: [] };
  edits.sort((a, b) => b.start - a.start);
  let cur = code;
  for (const e of edits) cur = cur.slice(0, e.start) + e.text + cur.slice(e.end);
  return { code: cur, log };
}

// ---- Python type-mismatch check + safe auto-correct ----
// input() always returns str, even when the user types digits. The old
// checker only warned about that (deep check) and auto-correct had no rule
// for type errors at all, so e.g.
//   share = total_text / people_text          (str / str)
//   print('1人あたり' + share + '円です')      (str + float)
// could never be fixed by 「自動訂正」. This analyser tracks simple types
// (input-derived str, string literal, int/float, list/dict/tuple, ...)
// line by line and, only when the types are certain, reports the mismatch
// and produces insertion edits: float(...) around a string used in
// arithmetic, str(...) around a number joined to text. Unknown types are
// never touched, and string/comment interiors are never rewritten (the
// edits only wrap whole operand spans found by the tokeniser).
function pyTypeTokenize(line, cut) {
  const end = cut >= 0 ? cut : line.length;
  const toks = [];
  let i = 0;
  while (i < end) {
    const c = line[i];
    if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
    const rest = line.slice(i, end);
    let m = rest.match(/^([rRbBfFuU]{0,2})('''|"""|'|")/);
    if (m && (m[1] || c === "'" || c === '"')) {
      const prefix = m[1], q = m[2], raw = /[rR]/.test(prefix);
      let j = i + prefix.length + q.length, closed = false;
      while (j < end) {
        if (!raw && line[j] === '\\') { j += 2; continue; }
        if (line.startsWith(q, j)) { j += q.length; closed = true; break; }
        if (q.length === 1 && line[j] === '\n') break;
        j++;
      }
      if (!closed) return null;
      toks.push({ k: 'str', s: line.slice(i, j), start: i, end: j, prefix: prefix.toLowerCase(), quote: q });
      i = j; continue;
    }
    m = rest.match(/^(0[xX][0-9a-fA-F_]+|0[oO][0-7_]+|0[bB][01_]+|(?:\d[\d_]*)?\.\d[\d_]*(?:[eE][+-]?\d+)?|\d[\d_]*(?:\.(?:\d[\d_]*)?)?(?:[eE][+-]?\d+)?)([jJ])?/);
    if (m && /\d/.test(c) || (m && c === '.' && /\d/.test(line[i + 1] || ''))) {
      toks.push({ k: 'num', s: m[0], start: i, end: i + m[0].length, isFloat: !!m[2] || /[.eE]/.test(m[0]) });
      i += m[0].length; continue;
    }
    m = rest.match(/^[^\W\d]\w*/u);
    if (m) { toks.push({ k: 'name', s: m[0], start: i, end: i + m[0].length }); i += m[0].length; continue; }
    m = rest.match(/^(\*\*=|\/\/=|<<=|>>=|:=|==|!=|<=|>=|\*\*|\/\/|<<|>>|\+=|-=|\*=|\/=|%=|&=|\|=|\^=|->|\.\.\.)/);
    if (m) { toks.push({ k: 'op', s: m[0], start: i, end: i + m[0].length }); i += m[0].length; continue; }
    if ('+-*/%@<>=&|^~()[]{},:.;'.includes(c)) {
      toks.push({ k: 'op', s: c, start: i, end: i + 1 }); i++; continue;
    }
    return null;
  }
  return toks;
}

function pyTypeAnalyze(code) {
  const lines = code.split('\n');
  const allCodeLines = codeOnlyLines(code);
  const info = pythonLineInfo(code);
  const issues = [], edits = [], logs = [];
  const env = new Map();          // name -> type code
  const dictKeys = new Map();     // name -> Set of string keys (dict literal)
  const listLen = new Map();      // name -> element count (list/tuple literal)
  const tupleVars = new Set();
  const scopes = [];              // {indent, env, dictKeys, listLen, tupleVars}
  const isStr = t => t === 'str-input' || t === 'str-lit' || t === 'str-numlit' || t === 'str';
  const isNum = t => t === 'int' || t === 'float' || t === 'num' || t === 'bool';
  const numResult = (a, b, op) => {
    if (op === '/') return 'float';
    if (a === 'float' || b === 'float') return 'float';
    if (a === 'int' && b === 'int') return 'int';
    return 'num';
  };
  function addIssue(line, kind, title, hint) {
    if (!issues.some(x => x.line === line && x.kind === kind && x.title === title))
      issues.push({ line, level: 'err', kind, title, hint });
  }
  function wrapEdit(line, node, fn) {
    edits.push({ line, start: node.start, end: node.start, text: fn + '(' });
    edits.push({ line, start: node.end, end: node.end, text: ')' });
  }

  // Recursive-descent parser for one line segment. Throws on anything it
  // does not understand; the caller then skips the line (safe: no fix).
  function makeParser(toks) {
    let p = 0;
    const peek = () => toks[p] || null;
    const next = () => toks[p++];
    const isOp = (t, s) => t && t.k === 'op' && t.s === s;
    const isName = (t, s) => t && t.k === 'name' && t.s === s;
    function expectOp(s) { const t = next(); if (!isOp(t, s)) throw new Error('parse'); return t; }
    function parseExpr() { return parseConditional(); }
    function parseConditional() {
      // walrus: name := expr
      if (peek() && peek().k === 'name' && isOp(toks[p + 1], ':=')) {
        const nameTok = next(); next();
        const val = parseConditional();
        return { kind: 'walrus', name: nameTok.s, val, start: nameTok.start, end: val.end };
      }
      let node = parseOr();
      if (isName(peek(), 'if')) {
        next();
        const cond = parseOr();
        if (!isName(next(), 'else')) throw new Error('parse');
        const els = parseConditional();
        node = { kind: 'cond', then: node, cond, els, start: node.start, end: els.end };
      }
      return node;
    }
    function binChain(parseOperand, ops, nameOps) {
      let left = parseOperand();
      for (;;) {
        const t = peek();
        let op = null;
        if (t && t.k === 'op' && ops.includes(t.s)) op = t.s;
        else if (t && t.k === 'name' && nameOps && nameOps.includes(t.s)) op = t.s;
        else if (nameOps && nameOps.includes('not in') && isName(t, 'not') && isName(toks[p + 1], 'in')) op = 'not in';
        else if (nameOps && nameOps.includes('is not') && isName(t, 'is') && isName(toks[p + 1], 'not')) op = 'is not';
        if (!op) return left;
        const opTok = next();
        if (op === 'not in' || op === 'is not') next();
        const right = parseOperand();
        left = { kind: 'bin', op, left, right, opTok, start: left.start, end: right.end };
      }
    }
    const parseOr = () => binChain(parseAnd, [], ['or']);
    const parseAnd = () => binChain(parseNot, [], ['and']);
    function parseNot() {
      if (isName(peek(), 'not')) {
        const t = next();
        const operand = parseNot();
        return { kind: 'unary', op: 'not', operand, start: t.start, end: operand.end };
      }
      return parseComparison();
    }
    const parseComparison = () => binChain(parseBitOr, ['==', '!=', '<', '>', '<=', '>='], ['in', 'not in', 'is', 'is not']);
    const parseBitOr = () => binChain(parseBitXor, ['|']);
    const parseBitXor = () => binChain(parseBitAnd, ['^']);
    const parseBitAnd = () => binChain(parseShift, ['&']);
    const parseShift = () => binChain(parseAdd, ['<<', '>>']);
    const parseAdd = () => binChain(parseMul, ['+', '-']);
    const parseMul = () => binChain(parseUnary, ['*', '/', '//', '%', '@']);
    function parseUnary() {
      const t = peek();
      if (t && t.k === 'op' && ['-', '+', '~'].includes(t.s)) {
        next();
        const operand = parseUnary();
        return { kind: 'unary', op: t.s, operand, start: t.start, end: operand.end };
      }
      return parsePower();
    }
    function parsePower() {
      const base = parsePostfix();
      if (isOp(peek(), '**')) {
        const opTok = next();
        const exp = parseUnary();
        return { kind: 'bin', op: '**', left: base, right: exp, opTok, start: base.start, end: exp.end };
      }
      return base;
    }
    function parsePostfix() {
      let node = parseAtom();
      for (;;) {
        const t = peek();
        if (isOp(t, '.')) {
          next();
          const attr = next();
          if (!attr || attr.k !== 'name') throw new Error('parse');
          node = { kind: 'attr', obj: node, attr: attr.s, attrTok: attr, start: node.start, end: attr.end };
        } else if (isOp(t, '[')) {
          next();
          let index = null, isSlice = false;
          if (!isOp(peek(), ':')) index = parseExpr();
          while (isOp(peek(), ':')) {
            isSlice = true; next();
            if (peek() && !isOp(peek(), ':') && !isOp(peek(), ']')) parseExpr();
          }
          const close = expectOp(']');
          node = { kind: 'index', obj: node, index, isSlice, start: node.start, end: close.end };
        } else if (isOp(t, '(')) {
          next();
          const args = [];
          if (!isOp(peek(), ')')) {
            for (;;) {
              if (isOp(peek(), '*') || isOp(peek(), '**')) next();
              else if (peek() && peek().k === 'name' && isOp(toks[p + 1], '=')) { next(); next(); }
              args.push(parseExpr());
              if (isName(peek(), 'for')) throw new Error('comprehension');
              if (isOp(peek(), ',')) { next(); if (isOp(peek(), ')')) break; continue; }
              break;
            }
          }
          const close = expectOp(')');
          node = { kind: 'call', func: node, args, start: node.start, end: close.end };
        } else return node;
      }
    }
    function parseAtom() {
      const t = next();
      if (!t) throw new Error('parse');
      if (t.k === 'num') return { kind: 'num', isFloat: t.isFloat, start: t.start, end: t.end };
      if (t.k === 'str') {
        let end = t.end, content = t.s;
        while (peek() && peek().k === 'str') { content += peek().s; end = next().end; }
        return { kind: 'str', content, prefix: t.prefix, start: t.start, end };
      }
      if (t.k === 'name') {
        if (t.s === 'lambda') throw new Error('lambda');
        return { kind: 'name', name: t.s, start: t.start, end: t.end };
      }
      if (isOp(t, '(')) {
        if (isOp(peek(), ')')) { const c = next(); return { kind: 'tuple', elems: [], start: t.start, end: c.end }; }
        const first = parseExpr();
        if (isName(peek(), 'for')) throw new Error('comprehension');
        if (isOp(peek(), ',')) {
          const elems = [first];
          while (isOp(peek(), ',')) {
            next();
            if (isOp(peek(), ')')) break;
            elems.push(parseExpr());
          }
          const c = expectOp(')');
          return { kind: 'tuple', elems, start: t.start, end: c.end };
        }
        const c = expectOp(')');
        return { kind: 'paren', inner: first, start: t.start, end: c.end };
      }
      if (isOp(t, '[')) {
        const elems = [];
        if (!isOp(peek(), ']')) {
          for (;;) {
            if (isOp(peek(), '*')) next();
            elems.push(parseExpr());
            if (isName(peek(), 'for')) throw new Error('comprehension');
            if (isOp(peek(), ',')) { next(); if (isOp(peek(), ']')) break; continue; }
            break;
          }
        }
        const c = expectOp(']');
        return { kind: 'list', elems, start: t.start, end: c.end };
      }
      if (isOp(t, '{')) {
        const elems = [], keys = [];
        let isDict = false;
        if (!isOp(peek(), '}')) {
          for (;;) {
            if (isOp(peek(), '**')) { next(); elems.push(parseExpr()); isDict = true; }
            else {
              const first = parseExpr();
              if (isOp(peek(), ':')) {
                isDict = true; next();
                const val = parseExpr();
                elems.push(val);
                if (first.kind === 'str') keys.push(first.content.slice(1, -1));
              } else elems.push(first);
            }
            if (isName(peek(), 'for')) throw new Error('comprehension');
            if (isOp(peek(), ',')) { next(); if (isOp(peek(), '}')) break; continue; }
            break;
          }
        }
        const c = expectOp('}');
        return { kind: isDict ? 'dict' : 'set', elems, keys, start: t.start, end: c.end };
      }
      throw new Error('parse');
    }
    return { parseExpr, peek, next, isOp, isName, pos: () => p, toks };
  }

  function strContent(node) {
    // content of a plain string literal node, or null for f-strings etc.
    if (node.kind !== 'str' || /[fb]/.test(node.prefix || '')) return null;
    const m = node.content.match(/^[rRuU]{0,2}('''|"""|'|")([\s\S]*)\1$/);
    return m ? m[2] : null;
  }
  function isNumericStr(node, type) {
    if (type === 'str-input') return true;
    const c = strContent(node);
    return c !== null && /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(c.trim());
  }

  // Infer the type of an expression node, recording type errors + fix edits.
  // aug: {targetNode, opTok} when the node is the implicit binop of an
  // augmented assignment (x /= y), so wrapping the target can be rewritten.
  function infer(node, lineNo, aug) {
    switch (node.kind) {
      case 'num': return node.isFloat ? 'float' : 'int';
      case 'str': return 'str-lit';
      case 'name': {
        if (node.name === 'True' || node.name === 'False') return 'bool';
        if (node.name === 'None') return 'none';
        return env.get(node.name) || 'unknown';
      }
      case 'paren': return infer(node.inner, lineNo);
      case 'tuple': node.elems.forEach(e => infer(e, lineNo)); return 'tuple';
      case 'list': node.elems.forEach(e => infer(e, lineNo)); return 'list';
      case 'set': node.elems.forEach(e => infer(e, lineNo)); return 'set';
      case 'dict': node.elems.forEach(e => infer(e, lineNo)); return 'dict';
      case 'walrus': {
        const t = infer(node.val, lineNo);
        env.set(node.name, t);
        return t;
      }
      case 'cond': {
        const a = infer(node.then, lineNo);
        infer(node.cond, lineNo);
        const b = infer(node.els, lineNo);
        return a === b ? a : 'unknown';
      }
      case 'attr': {
        const ot = infer(node.obj, lineNo);
        // dict literal variable accessed as dict.key -> dict["key"]
        if (node.obj.kind === 'name' && dictKeys.has(node.obj.name) &&
            dictKeys.get(node.obj.name).has(node.attr)) {
          addIssue(lineNo, 'type-dict-attr', '辞書の値を「.」で取り出そうとしています',
            '辞書の値は <code>' + node.obj.name + '["' + node.attr + '"]</code> のようにキーで取り出します。「自動訂正」で直せます。');
          edits.push({ line: lineNo, start: node.attrTok.start - 1, end: node.attrTok.end, text: '["' + node.attr + '"]' });
          logs.push(lineNo + '行目：辞書の取り出し方を「' + node.obj.name + '["' + node.attr + '"]」に直しました');
          return 'unknown';
        }
        if (node.attr === 'real' || node.attr === 'imag') return 'num';
        return 'unknown';
      }
      case 'index': {
        const ot = infer(node.obj, lineNo);
        if (node.index) {
          const it = infer(node.index, lineNo);
          // constant index out of range for a known-length list/tuple/str
          if (node.obj.kind === 'name' && listLen.has(node.obj.name) &&
              node.index.kind === 'num' && !node.index.isFloat) {
            const len = listLen.get(node.obj.name);
            const idx = parseInt(lines[lineNo - 1].slice(node.index.start, node.index.end), 10);
            if (!isNaN(idx) && idx >= len) {
              addIssue(lineNo, 'type-index', '添字が範囲の外です（要素は' + len + '個）',
                '使える添字は 0〜' + (len - 1) + ' です。末尾は -1 でも取り出せます。どれが意図かは自動では決められないので、「自動訂正」では書き換えません。答え合わせで確認できます。');
            }
          }
          if (node.index.kind === 'unary' && node.index.op === '-' &&
              node.index.operand.kind === 'num' && node.obj.kind === 'name' && listLen.has(node.obj.name)) {
            const len = listLen.get(node.obj.name);
            const idx = parseInt(lines[lineNo - 1].slice(node.index.operand.start, node.index.operand.end), 10);
            if (!isNaN(idx) && idx > len) {
              addIssue(lineNo, 'type-index', '添字が範囲の外です（要素は' + len + '個）',
                '使える添字は 0〜' + (len - 1) + '、負の添字は -1〜-' + len + ' です。自動では書き換えません。');
            }
          }
        }
        if (isStr(ot)) return 'str';
        return 'unknown';
      }
      case 'unary': {
        const t = infer(node.operand, lineNo);
        if (node.op === 'not') return 'bool';
        if (isStr(t)) {
          addIssue(lineNo, 'type-arith', '文字列に「' + node.op + '」を付けています',
            'input() の結果は数字を入れても文字列です。計算する前に <code>float(...)</code> で数値に変えましょう。「自動訂正」で直せます。');
          wrapEdit(lineNo, node.operand, 'float');
          logs.push(lineNo + '行目：文字列を float(...) で数値に変えてから計算するようにしました');
          return 'float';
        }
        return isNum(t) ? t : 'unknown';
      }
      case 'call': {
        const argTypes = node.args.map(a => infer(a, lineNo));
        const f = node.func;
        if (f.kind === 'name') {
          switch (f.name) {
            case 'input': return 'str-input';
            case 'int': return 'int';
            case 'float': return 'float';
            case 'str': case 'repr': case 'chr': case 'format': return 'str';
            case 'bool': return 'bool';
            case 'len': case 'ord': case 'hash': case 'id': return 'int';
            case 'abs': case 'round': return argTypes[0] === 'float' ? 'float' : (isNum(argTypes[0]) ? 'num' : 'unknown');
            case 'sum': return 'num';
            case 'min': case 'max': return argTypes.length && argTypes.every(x => x === argTypes[0]) ? argTypes[0] : 'unknown';
            case 'list': return 'list';
            case 'tuple': return 'tuple';
            case 'set': case 'frozenset': return 'set';
            case 'dict': return 'dict';
            case 'sorted': return 'list';
            case 'print': return 'none';
            default: return 'unknown';
          }
        }
        if (f.kind === 'attr') {
          const ot = infer(f.obj, lineNo);
          const m = f.attr;
          if (['upper', 'lower', 'title', 'capitalize', 'strip', 'lstrip', 'rstrip',
               'replace', 'join', 'format', 'format_map', 'zfill', 'center',
               'ljust', 'rjust', 'expandtabs', 'removeprefix', 'removesuffix',
               'casefold', 'swapcase'].includes(m)) return isStr(ot) || ot === 'unknown' ? 'str' : 'unknown';
          if (['split', 'rsplit', 'splitlines'].includes(m)) return 'list';
          if (['count', 'find', 'rfind'].includes(m)) return 'int';
          if (/^is[a-z]+$/.test(m) || m === 'startswith' || m === 'endswith') return 'bool';
          if (m === 'copy') return ot;
          return 'unknown';
        }
        infer(f, lineNo);
        return 'unknown';
      }
      case 'bin': {
        const lt = infer(node.left, lineNo);
        const rt = infer(node.right, lineNo);
        const op = node.op;
        if (op === 'and' || op === 'or') return lt === rt ? lt : 'unknown';
        if (['==', '!=', 'is', 'is not', 'in', 'not in'].includes(op)) return 'bool';
        if (['<', '>', '<=', '>='].includes(op)) {
          if ((isStr(lt) && isNum(rt)) || (isNum(lt) && isStr(rt))) {
            const strNode = isStr(lt) ? node.left : node.right;
            const strType = isStr(lt) ? lt : rt;
            addIssue(lineNo, 'type-compare', '文字列と数値を比べています',
              'input() の結果は文字列なので、そのままでは数値と比べられません。<code>float(...)</code> で数値に変えてから比べましょう。「自動訂正」で直せます。');
            if (isNumericStr(strNode, strType)) {
              wrapEdit(lineNo, strNode, 'float');
              logs.push(lineNo + '行目：比べる前に float(...) で数値に変えるようにしました');
            }
          }
          return 'bool';
        }
        if (op === '+') {
          if (isStr(lt) && isStr(rt)) return lt === 'str-input' && rt === 'str-input' ? 'str-input' : 'str';
          if (isNum(lt) && isNum(rt)) return numResult(lt, rt, op);
          if (lt === 'list' && rt === 'list') return 'list';
          if (lt === 'tuple' && rt === 'tuple') return 'tuple';
          if ((isStr(lt) && isNum(rt)) || (isNum(lt) && isStr(rt))) {
            const strNode = isStr(lt) ? node.left : node.right;
            const numNode = isStr(lt) ? node.right : node.left;
            const strType = isStr(lt) ? lt : rt;
            // A word-like string means "join text" -> str(number).
            // An input-derived / numeric string means "add numbers" -> float(str).
            const content = strContent(strNode);
            const wordLike = content !== null && !isNumericStr(strNode, strType);
            const augTargetIsStr = aug && aug.targetNode === node.left && isStr(lt);
            const augTargetIsNum = aug && aug.targetNode === node.left && isNum(lt);
            if (wordLike || (strType === 'str-lit' && !isNumericStr(strNode, strType)) ||
                (strType === 'str' && !augTargetIsNum)) {
              addIssue(lineNo, 'type-concat', '文字列と数値を「+」でつなごうとしています',
                '文字列と数値はそのまま「+」できません。数値を <code>str(...)</code> で文字列に変えるか、f文字列を使いましょう。「自動訂正」で直せます。');
              if (augTargetIsStr) {
                wrapEdit(lineNo, node.right, 'str');
              } else if (aug && aug.targetNode === numNode) {
                edits.push({ line: lineNo, start: numNode.start, end: node.opTok.end,
                  text: lines[lineNo - 1].slice(numNode.start, numNode.end) + ' = str(' +
                        lines[lineNo - 1].slice(numNode.start, numNode.end) + ') +' });
              } else {
                wrapEdit(lineNo, numNode, 'str');
              }
              logs.push(lineNo + '行目：数値を str(...) で文字列に変えてつなぐようにしました');
              return 'str';
            }
            addIssue(lineNo, 'type-arith', 'input()で受け取った文字列をそのまま足しています',
              'input() の結果は、数字を入れても文字列です。計算する前に <code>float(...)</code> で数値に変えましょう。「自動訂正」で直せます。');
            if (aug && aug.targetNode === strNode) {
              edits.push({ line: lineNo, start: strNode.start, end: node.opTok.end,
                text: lines[lineNo - 1].slice(strNode.start, strNode.end) + ' = float(' +
                      lines[lineNo - 1].slice(strNode.start, strNode.end) + ') +' });
            } else {
              wrapEdit(lineNo, strNode, 'float');
            }
            logs.push(lineNo + '行目：文字列を float(...) で数値に変えてから足すようにしました');
            return 'float';
          }
          return 'unknown';
        }
        // - * / // % ** and bitwise/shift
        if (op === '%' && isStr(lt)) return 'str'; // printf-style formatting
        if (op === '*' && ((isStr(lt) && rt === 'int') || (lt === 'int' && isStr(rt)) ||
                            (lt === 'list' && rt === 'int') || (lt === 'int' && rt === 'list') ||
                            (lt === 'tuple' && rt === 'int') || (lt === 'int' && rt === 'tuple'))) {
          return isStr(lt) || isStr(rt) ? 'str' : (lt === 'list' || rt === 'list' ? 'list' : 'tuple');
        }
        if (isNum(lt) && isNum(rt)) return numResult(lt, rt, op);
        if (lt === 'set' && rt === 'set' && ['-', '&', '|', '^'].includes(op)) return 'set';
        if ((isStr(lt) || isStr(rt)) && ['-', '*', '/', '//', '%', '**'].includes(op) &&
            (isNum(lt) || isStr(lt)) && (isNum(rt) || isStr(rt))) {
          const fromInput = lt === 'str-input' || rt === 'str-input';
          addIssue(lineNo, 'type-arith',
            fromInput ? 'input()で受け取った文字列をそのまま計算しています' : '文字列をそのまま計算しています',
            'input() の結果は、数字を入れても文字列です。計算する前に <code>float(...)</code> で数値に変えましょう。「自動訂正」で直せます。');
          for (const [side, sideType] of [[node.left, lt], [node.right, rt]]) {
            if (!isStr(sideType)) continue;
            if (aug && aug.targetNode === side) {
              edits.push({ line: lineNo, start: side.start, end: node.opTok.end,
                text: lines[lineNo - 1].slice(side.start, side.end) + ' = float(' +
                      lines[lineNo - 1].slice(side.start, side.end) + ') ' + op });
            } else {
              wrapEdit(lineNo, side, 'float');
            }
          }
          logs.push(lineNo + '行目：文字列を float(...) で数値に変えてから計算するようにしました');
          return op === '//' && lt !== 'float' && rt !== 'float' ? 'num' : 'float';
        }
        return 'unknown';
      }
      default: return 'unknown';
    }
  }

  function recordAssignment(names, rhsNode, rhsType) {
    for (const name of names) {
      if (rhsNode && rhsNode.kind === 'str' && isNumericStr(rhsNode, rhsType)) rhsType = 'str-numlit';
      env.set(name, rhsType);
      dictKeys.delete(name); listLen.delete(name); tupleVars.delete(name);
      if (rhsNode) {
        if (rhsNode.kind === 'dict') dictKeys.set(name, new Set(rhsNode.keys || []));
        if (rhsNode.kind === 'list' || rhsNode.kind === 'tuple') listLen.set(name, rhsNode.elems.length);
        if (rhsNode.kind === 'tuple') tupleVars.add(name);
        if (rhsNode.kind === 'str') listLen.set(name, (strContent(rhsNode) || '').length);
      }
    }
  }

  function processSegment(toks, lineNo, indent) {
    if (!toks.length) return;
    const first = toks[0];
    const kw = first.k === 'name' ? first.s : '';
    const parser = makeParser(toks);
    // compound statements with a same-line suite: if cond: stmt
    if (['if', 'elif', 'while'].includes(kw)) {
      parser.next();
      const cond = parser.parseExpr();
      infer(cond, lineNo);
      if (parser.isOp(parser.peek(), ':')) {
        parser.next();
        const rest = toks.slice(parser.pos());
        if (rest.length) processSegment(rest, lineNo, indent);
      }
      return;
    }
    if (kw === 'for') {
      // find top-level 'in' and ':'
      let depth = 0, inIdx = -1, colonIdx = -1;
      for (let i = 1; i < toks.length; i++) {
        const t = toks[i];
        if (t.k === 'op' && '([{'.includes(t.s)) depth++;
        else if (t.k === 'op' && ')]}'.includes(t.s)) depth--;
        else if (depth === 0 && t.k === 'name' && t.s === 'in' && inIdx < 0) inIdx = i;
        else if (depth === 0 && t.k === 'op' && t.s === ':' && inIdx >= 0) { colonIdx = i; break; }
      }
      if (inIdx < 0) throw new Error('parse');
      const targets = toks.slice(1, inIdx).filter(t => t.k === 'name').map(t => t.s);
      const iterToks = toks.slice(inIdx + 1, colonIdx >= 0 ? colonIdx : toks.length);
      const ip = makeParser(iterToks);
      const iterNode = ip.parseExpr();
      const iterType = infer(iterNode, lineNo);
      let elemType = 'unknown';
      if (iterNode.kind === 'call' && iterNode.func.kind === 'name' && iterNode.func.name === 'range') elemType = 'int';
      else if (isStr(iterType)) elemType = 'str';
      else if (iterNode.kind === 'list' && iterNode.elems.length === 1) elemType = infer(iterNode.elems[0], lineNo);
      for (const name of targets) recordAssignment([name], null, targets.length === 1 ? elemType : 'unknown');
      if (colonIdx >= 0 && colonIdx + 1 < toks.length) processSegment(toks.slice(colonIdx + 1), lineNo, indent);
      return;
    }
    if (['def', 'class'].includes(kw)) {
      const nameTok = toks[1];
      if (nameTok && nameTok.k === 'name') recordAssignment([nameTok.s], null, 'unknown');
      // parameters become unknown inside the body (scope snapshot is taken
      // by the caller); defaults are not analysed
      let depth = 0;
      for (let i = 2; i < toks.length; i++) {
        const t = toks[i];
        if (t.k === 'op' && t.s === '(') depth++;
        else if (t.k === 'op' && t.s === ')') depth--;
        else if (depth === 1 && t.k === 'name' &&
                 (toks[i - 1].s === '(' || toks[i - 1].s === ',' || toks[i - 1].s === '*' || toks[i - 1].s === '**')) {
          recordAssignment([t.s], null, 'unknown');
        }
      }
      return;
    }
    if (kw === 'import' || kw === 'from') {
      for (let i = 1; i < toks.length; i++) {
        if (toks[i].k === 'name' && toks[i].s === 'as' && toks[i + 1]) recordAssignment([toks[i + 1].s], null, 'unknown');
        else if (kw === 'import' && toks[i].k === 'name' && (toks[i - 1].s === 'import' || toks[i - 1].s === ','))
          recordAssignment([toks[i].s], null, 'unknown');
        else if (kw === 'from' && toks[i].k === 'name' && toks[i].s !== 'import' &&
                 toks.slice(1, i).some(t => t.k === 'name' && t.s === 'import') &&
                 (toks[i - 1].s === 'import' || toks[i - 1].s === ',' || toks[i - 1].s === '('))
          recordAssignment([toks[i].s], null, 'unknown');
      }
      return;
    }
    if (['pass', 'break', 'continue', 'global', 'nonlocal', 'try', 'finally', 'else'].includes(kw)) return;
    if (kw === 'with' || kw === 'except') {
      for (let i = 1; i < toks.length; i++) {
        if (toks[i].k === 'name' && toks[i].s === 'as' && toks[i + 1] && toks[i + 1].k === 'name')
          recordAssignment([toks[i + 1].s], null, 'unknown');
      }
      return;
    }
    if (kw === 'return' || kw === 'yield' || kw === 'assert' || kw === 'raise') {
      parser.next();
      if (parser.peek()) infer(parser.parseExpr(), lineNo);
      return;
    }
    if (kw === 'del') {
      for (const t of toks.slice(1)) if (t.k === 'name') recordAssignment([t.s], null, 'unknown');
      return;
    }
    // assignment / augmented assignment / expression statement
    const node = parser.parseExpr();
    const t = parser.peek();
    if (t && t.k === 'op' && t.s === '=') {
      const targets = [];
      let cur = node;
      for (;;) {
        if (cur.kind === 'name') targets.push([cur.name]);
        else if (cur.kind === 'tuple' || cur.kind === 'list')
          targets.push(cur.elems.map(e => e.kind === 'name' ? e.name : null));
        else if (cur.kind === 'index') {
          infer(cur.obj, lineNo);
          if (cur.index) infer(cur.index, lineNo);
          if (cur.obj.kind === 'name' && tupleVars.has(cur.obj.name)) {
            addIssue(lineNo, 'type-tuple', 'タプルの中身は書き換えられません',
              'タプルは作った後に中身を変えられません。書き換えたいならリスト <code>[...]</code> にするか、新しいタプルを作り直しましょう。どちらが意図かは自動では決められないので、「自動訂正」では書き換えません。答え合わせで確認できます。');
          }
          targets.push([]);
        } else targets.push([]);
        parser.next(); // '='
        const rhs = parser.parseExpr();
        if (parser.isOp(parser.peek(), '=')) { cur = rhs; continue; }
        const rhsType = infer(rhs, lineNo);
        for (const group of targets) {
          if (group.length === 1 && group[0]) recordAssignment(group, rhs, rhsType);
          else if (group.length > 1 && rhs.kind === 'tuple' && rhs.elems.length === group.length) {
            group.forEach((name, i) => { if (name) recordAssignment([name], rhs.elems[i], infer(rhs.elems[i], lineNo)); });
          } else {
            for (const name of group) if (name) recordAssignment([name], null, 'unknown');
          }
        }
        // ('受付') is just a string, not a 1-element tuple: warn only
        if (rhs.kind === 'paren' && rhs.inner.kind === 'str' && targets.length === 1 && targets[0].length === 1) {
          addIssue(lineNo, 'type-paren-str', 'カッコだけではタプルになりません',
            '<code>(\'受付\')</code> はただの文字列です。要素1つのタプルは <code>(\'受付\',)</code> とカンマを付けます。文字列のつもりなら今のままで正しいので、「自動訂正」では書き換えません。');
          issues[issues.length - 1].level = 'warn';
        }
        return;
      }
    }
    if (t && t.k === 'op' && ['+=', '-=', '*=', '/=', '//=', '%=', '**='].includes(t.s)) {
      const opTok = parser.next();
      const rhs = parser.parseExpr();
      if (node.kind === 'name') {
        const lt = env.get(node.name) || 'unknown';
        const rt = infer(rhs, lineNo);
        const fake = { kind: 'bin', op: t.s.slice(0, -1), left: node, right: rhs, opTok, start: node.start, end: rhs.end };
        // infer() would re-infer both sides; emulate with precomputed types
        const result = inferAugmented(fake, lt, rt, lineNo);
        recordAssignment([node.name], null, result);
      } else {
        infer(node, lineNo);
        infer(rhs, lineNo);
      }
      return;
    }
    if (t && t.k === 'op' && t.s === ':' && node.kind === 'name') {
      // annotated assignment: name: type [= value]
      let depth = 0, eqIdx = -1;
      for (let i = parser.pos(); i < toks.length; i++) {
        const tk = toks[i];
        if (tk.k === 'op' && '([{'.includes(tk.s)) depth++;
        else if (tk.k === 'op' && ')]}'.includes(tk.s)) depth--;
        else if (depth === 0 && tk.k === 'op' && tk.s === '=') { eqIdx = i; break; }
      }
      if (eqIdx >= 0) {
        const rp = makeParser(toks.slice(eqIdx + 1));
        const rhs = rp.parseExpr();
        recordAssignment([node.name], rhs, infer(rhs, lineNo));
      } else {
        recordAssignment([node.name], null, 'unknown');
      }
      return;
    }
    // plain expression statement
    const stmtType = infer(node, lineNo);
    if (node.kind === 'bin' && ['+', '-', '*', '/', '//', '%', '**'].includes(node.op) &&
        node.left.kind === 'name' && env.has(node.left.name) &&
        (isNum(env.get(node.left.name)) || isStr(env.get(node.left.name)))) {
      addIssue(lineNo, 'bare-expr', '計算しただけで、変数に入れていません',
        '<code>' + node.left.name + ' ' + node.op + ' ...</code> と書くだけでは ' + node.left.name +
        ' の値は変わりません。<code>' + node.left.name + ' ' + node.op + '= ...</code> と書くと結果が入ります。「自動訂正」で直せます。');
      issues[issues.length - 1].level = 'warn';
      edits.push({ line: lineNo, start: node.opTok.end, end: node.opTok.end, text: '=' });
      logs.push(lineNo + '行目：「' + node.left.name + ' ' + node.op + '= ...」にして、計算結果が変数に入るようにしました');
      recordAssignment([node.left.name], null, stmtType);
    }
  }
  // Augmented assignment with precomputed side types (avoids double infer).
  function inferAugmented(fake, lt, rt, lineNo) {
    const saved = new Map(env);
    env.set(fake.left.name, lt);
    // temporarily pretend the right side already has type rt by wrapping:
    // simplest is to run infer on a synthetic bin whose right is a literal
    // of the same category when rt is known; otherwise fall back to infer.
    let result;
    if (rt === 'unknown' || lt === 'unknown') {
      result = 'unknown';
    } else {
      const rightNode = fake.right;
      const origKind = rightNode.kind;
      // Use a shim: infer() on the real node would re-report inner errors,
      // but inner errors were already reported when rt was computed, and
      // re-inferring a plain name/literal is harmless. For compound right
      // sides, only the top-level type matters here.
      if (origKind === 'name' || origKind === 'num' || origKind === 'str' || origKind === 'paren') {
        result = infer(fake, lineNo, { targetNode: fake.left, opTok: fake.opTok });
      } else {
        // compound RHS: decide from types alone
        const op = fake.op;
        if (op === '+' && isStr(lt) && isStr(rt)) result = 'str';
        else if (op === '+' && lt === 'list' && rt === 'list') result = 'list';
        else if (op === '*' && isStr(lt) && rt === 'int') result = 'str';
        else if (isNum(lt) && isNum(rt)) result = numResult(lt, rt, op);
        else if (op === '+' && isStr(lt) && isNum(rt)) {
          addIssue(lineNo, 'type-concat', '文字列と数値を「+」でつなごうとしています',
            '数値を <code>str(...)</code> で文字列に変えてからつなぎましょう。「自動訂正」で直せます。');
          wrapEdit(lineNo, fake.right, 'str');
          logs.push(lineNo + '行目：数値を str(...) で文字列に変えてつなぐようにしました');
          result = 'str';
        } else if (isStr(lt) || isStr(rt)) {
          if (op === '%' && isStr(lt)) result = 'str';
          else if (op === '*' && isStr(lt) && rt === 'int') result = 'str';
          else {
            addIssue(lineNo, 'type-arith', '文字列をそのまま計算しています',
              '計算する前に <code>float(...)</code> で数値に変えましょう。「自動訂正」で直せます。');
            if (isStr(lt)) {
              edits.push({ line: lineNo, start: fake.left.start, end: fake.opTok.end,
                text: fake.left.name + ' = float(' + fake.left.name + ') ' + op });
            }
            if (isStr(rt)) wrapEdit(lineNo, fake.right, 'float');
            logs.push(lineNo + '行目：文字列を float(...) で数値に変えてから計算するようにしました');
            result = 'float';
          }
        } else {
          result = isNum(lt) && isNum(rt) ? numResult(lt, rt, op) : 'unknown';
        }
      }
    }
    env.clear();
    saved.forEach((v, k) => env.set(k, v));
    return result;
  }

  let bracketDepth = 0;
  for (let idx = 0; idx < lines.length; idx++) {
    const lineNo = idx + 1;
    const raw = lines[idx];
    const cl = allCodeLines[idx] || '';
    const depthBefore = bracketDepth;
    for (const ch of cl) {
      if ('([{'.includes(ch)) bracketDepth++;
      else if (')]}'.includes(ch)) bracketDepth--;
    }
    if (bracketDepth < 0) bracketDepth = 0;
    if (!raw.trim() || info[idx].startsInString) continue;
    const indent = (raw.match(/^[ \t]*/)[0]).replace(/\t/g, '    ').length;
    // restore scope when dedenting out of a def/class body
    while (scopes.length && indent <= scopes[scopes.length - 1].indent) {
      const sc = scopes.pop();
      env.clear(); sc.env.forEach((v, k) => env.set(k, v));
      dictKeys.clear(); sc.dictKeys.forEach((v, k) => dictKeys.set(k, v));
      listLen.clear(); sc.listLen.forEach((v, k) => listLen.set(k, v));
      tupleVars.clear(); sc.tupleVars.forEach(v => tupleVars.add(v));
    }
    if (depthBefore > 0) continue; // continuation line: types already handled at statement start
    const cut = info[idx].commentCol;
    const toks = pyTypeTokenize(raw, cut);
    if (!toks || !toks.length) continue;
    const isDefClass = toks[0].k === 'name' && (toks[0].s === 'def' || toks[0].s === 'class' ||
      (toks[0].s === 'async' && toks[1] && toks[1].s === 'def'));
    if (isDefClass) {
      scopes.push({ indent, env: new Map(env), dictKeys: new Map(dictKeys),
                    listLen: new Map(listLen), tupleVars: new Set(tupleVars) });
    }
    // split at top-level semicolons
    const segments = [[]];
    let depth = 0;
    for (const t of toks) {
      if (t.k === 'op' && '([{'.includes(t.s)) depth++;
      else if (t.k === 'op' && ')]}'.includes(t.s)) depth--;
      if (depth === 0 && t.k === 'op' && t.s === ';') segments.push([]);
      else segments[segments.length - 1].push(t);
    }
    for (const seg of segments) {
      try { processSegment(seg, lineNo, indent); } catch (e) { /* unparseable: skip safely */ }
    }
  }

  // ---- structural practice-problem patterns ----
  const indentOf = i => (lines[i].match(/^[ \t]*/)[0]).replace(/\t/g, '    ').length;
  const codeLine = i => (allCodeLines[i] || '').trim();
  // empty block: opener line ending with ':' and no indented body
  {
    let depth = 0;
    const depths = lines.map((raw, i) => {
      const before = depth;
      for (const ch of (allCodeLines[i] || '')) {
        if ('([{'.includes(ch)) depth++;
        else if (')]}'.includes(ch)) depth--;
      }
      if (depth < 0) depth = 0;
      return before;
    });
    for (let i = 0; i < lines.length; i++) {
      if (info[i].startsInString || depths[i] > 0) continue;
      const cl = codeLine(i);
      if (!/^(async\s+def|def|class|if|elif|else|for|while|try|except|finally|with|match|case)\b/.test(cl)) continue;
      if (!cl.endsWith(':')) continue;
      let j = i + 1;
      while (j < lines.length && (!lines[j].trim() || codeLine(j) === '')) j++;
      if (j >= lines.length || indentOf(j) <= indentOf(i)) {
        addIssue(i + 1, 'empty-block', 'ブロックの中身が空になっています',
          '「:」の次の行は字下げして処理を書きます。まだ何もしない場合は <code>pass</code> と書きます。「自動訂正」で pass を入れます（中身は自分で書いてください）。');
        edits.push({ line: i + 1, start: lines[i].length, end: lines[i].length,
                     text: '\n' + ' '.repeat(indentOf(i) + 4) + 'pass' });
        logs.push((i + 1) + '行目：空のブロックに pass を入れました（中身は未記入です）');
      }
    }
  }
  // while counter never updated (strict pattern only)
  for (let i = 0; i < lines.length; i++) {
    const m = codeLine(i).match(/^while\s+([A-Za-z_]\w*)\s*(<=|<|>=|>)\s*(-?\d+(?:\.\d+)?)\s*:$/);
    if (!m) continue;
    const varName = m[1], op = m[2], bound = parseFloat(m[3]);
    // initial value: last simple numeric assignment before the loop
    let init = null;
    for (let k = i - 1; k >= 0; k--) {
      const am = codeLine(k).match(new RegExp('^' + varName + '\\s*=\\s*(-?\\d+(?:\\.\\d+)?)$'));
      if (am) { init = parseFloat(am[1]); break; }
      if (new RegExp('^' + varName + '\\b').test(codeLine(k))) break;
    }
    if (init === null) continue;
    const enters = op === '<' ? init < bound : op === '<=' ? init <= bound :
                   op === '>' ? init > bound : init >= bound;
    if (!enters) continue;
    const body = [];
    for (let j = i + 1; j < lines.length; j++) {
      if (!lines[j].trim() || codeLine(j) === '') continue;
      if (indentOf(j) <= indentOf(i)) break;
      body.push(j);
    }
    if (!body.length) continue;
    const bodyText = body.map(j => codeLine(j)).join('\n');
    if (new RegExp('\\b' + varName + '\\s*(\\+\\+|--|[-+*/%]=|=(?!=)|:=)').test(bodyText)) continue;
    if (/\b(break|continue|return|raise)\b/.test(bodyText)) continue;
    if (/\binput\s*\(/.test(bodyText)) continue;
    const step = (op === '<' || op === '<=') ? '+= 1' : '-= 1';
    const lastBody = body[body.length - 1];
    addIssue(i + 1, 'loop-counter', 'カウンタ「' + varName + '」が増えていません（無限ループ）',
      'while の中では条件の変数を変えないと、繰り返しが終わりません。<code>' + varName + ' ' + step + '</code> を入れるのが決まりです。「自動訂正」で入れます。');
    edits.push({ line: lastBody + 1, start: lines[lastBody].length, end: lines[lastBody].length,
                 text: '\n' + ' '.repeat(indentOf(body[0])) + varName + ' ' + step });
    logs.push((i + 1) + '行目：無限ループにならないよう「' + varName + ' ' + step + '」を入れました');
  }
  // close() of the iterated object inside its own for loop
  for (let i = 0; i < lines.length; i++) {
    const m = codeLine(i).match(/^for\s+[A-Za-z_][\w\s,]*\s+in\s+([A-Za-z_]\w*)\s*:$/);
    if (!m) continue;
    const iterName = m[1];
    const body = [];
    for (let j = i + 1; j < lines.length; j++) {
      if (!lines[j].trim() || codeLine(j) === '') continue;
      if (indentOf(j) <= indentOf(i)) break;
      body.push(j);
    }
    if (!body.length) continue;
    const bodyIndent = indentOf(body[0]);
    for (const j of body) {
      if (indentOf(j) !== bodyIndent) continue;
      if (codeLine(j) === iterName + '.close()') {
        addIssue(j + 1, 'close-in-loop', '読み込みの途中で閉じてしまいます',
          '<code>' + iterName + '.close()</code> は繰り返しが終わってから実行します。ループの中にあると、2回目で閉じたファイルを読もうとしてエラーになります。「自動訂正」でループの後へ移します。');
        const lastBody = body[body.length - 1];
        if (j === lastBody) {
          edits.push({ line: j + 1, start: 0, end: indentOf(j), text: ' '.repeat(indentOf(i)) });
        } else {
          edits.push({ line: j + 1, start: 0, end: lines[j].length, text: '', removeLine: true });
          edits.push({ line: lastBody + 1, start: lines[lastBody].length, end: lines[lastBody].length,
                       text: '\n' + ' '.repeat(indentOf(i)) + iterName + '.close()' });
        }
        logs.push((j + 1) + '行目：「' + iterName + '.close()」を繰り返しの後へ移しました');
      }
    }
  }
  // division by a variable known to be 0: explain only, never rewrite
  {
    const zeroVars = new Set();
    lines.forEach((raw, i) => {
      const cl = codeLine(i);
      const am = cl.match(/^([A-Za-z_]\w*)\s*=\s*0(?:\.0+)?$/);
      if (am) zeroVars.add(am[1]);
      else {
        const rm = cl.match(/^([A-Za-z_]\w*)\s*[-+*/%]?=(?!=)/);
        if (rm) zeroVars.delete(rm[1]);
      }
      for (const zv of zeroVars) {
        if (new RegExp('[/%]\\s*' + zv + '\\b').test(cl) && !new RegExp('^' + zv + '\\s*=').test(cl)) {
          addIssue(i + 1, 'div-zero-var', '0の変数「' + zv + '」で割っています',
            '0で割ると ZeroDivisionError になります。割る前に <code>if ' + zv + ' == 0:</code> で確かめるか、try/except で受け止めましょう。直し方が1つに決まらないので、「自動訂正」では書き換えません。答え合わせで確認できます。');
        }
      }
    });
  }

  // ---- scope / dict-attribute / lookup-table patterns ----
  {
    const funcs = [];
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(/^(\s*)(?:async\s+)?def\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*:/);
      if (!m) continue;
      const defIndent = m[1].replace(/\t/g, '    ').length;
      const body = [];
      for (let j = i + 1; j < lines.length; j++) {
        if (!lines[j].trim() || codeLine(j) === '') { body.push(j); continue; }
        if (indentOf(j) <= defIndent) break;
        body.push(j);
      }
      while (body.length && !lines[body[body.length - 1]].trim()) body.pop();
      const params = m[3].split(',').map(s => s.trim().replace(/^\*{1,2}/, '').split(/[=:]/)[0].trim()).filter(Boolean);
      const locals = new Set(params);
      for (const j of body) {
        const am = codeLine(j).match(/^([A-Za-z_][\w\s,]*?)\s*(?::[^=]+)?=(?!=)/);
        if (am) am[1].split(',').forEach(n => locals.add(n.trim()));
        const fm = codeLine(j).match(/\bfor\s+([A-Za-z_][\w\s,]*?)\s+in\b/);
        if (fm) fm[1].split(',').forEach(n => locals.add(n.trim()));
      }
      funcs.push({ name: m[2], defLine: i, defIndent, body, params, locals });
    }
    const topDefined = new Set();
    const dictVarKeys = new Map();
    lines.forEach((raw, i) => {
      if (indentOf(i) !== 0) return;
      const cl = codeLine(i);
      let m = cl.match(/^([A-Za-z_]\w*)\s*(?::[^=]+)?=(?!=)/);
      if (m) {
        topDefined.add(m[1]);
        const dm = raw.match(/=\s*\{([^}]*)\}/);
        if (dm) {
          const keys = new Set();
          for (const km of dm[1].matchAll(/['"]([^'"]+)['"]\s*:/g)) keys.add(km[1]);
          if (keys.size) dictVarKeys.set(m[1], keys);
        }
      }
      m = cl.match(/^(?:async\s+)?(?:def|class)\s+([A-Za-z_]\w*)/);
      if (m) topDefined.add(m[1]);
      m = cl.match(/^import\s+([A-Za-z_]\w*)/);
      if (m) topDefined.add(m[1]);
      m = cl.match(/^from\s+[\w.]+\s+import\s+(.+)$/);
      if (m) m[1].replace(/[()]/g, '').split(',').forEach(part => {
        const mm = part.trim().match(/^([A-Za-z_]\w*)(?:\s+as\s+([A-Za-z_]\w*))?/);
        if (mm) topDefined.add(mm[2] || mm[1]);
      });
      m = cl.match(/^for\s+([A-Za-z_][\w\s,]*?)\s+in\b/);
      if (m) m[1].split(',').forEach(n => topDefined.add(n.trim()));
    });
    const BUILTINS = new Set(['print', 'input', 'len', 'range', 'int', 'float', 'str', 'bool',
      'list', 'dict', 'set', 'tuple', 'type', 'sum', 'min', 'max', 'abs', 'round', 'sorted',
      'enumerate', 'zip', 'open', 'True', 'False', 'None', 'isinstance', 'repr', 'id']);
    const callSites = fname => {
      const sites = [];
      lines.forEach((raw, i) => {
        const re = new RegExp('\\b' + fname + '\\s*\\(([^()]*)\\)');
        const m = codeLine(i).match(re);
        if (m && !/^\s*(async\s+)?def\b/.test(codeLine(i))) sites.push({ line: i, arg: m[1].trim(), raw });
      });
      return sites;
    };
    const argDictKeys = arg => {
      if (dictVarKeys.has(arg)) return dictVarKeys.get(arg);
      const dm = arg.match(/^\{([^}]*)\}$/);
      if (dm) {
        const keys = new Set();
        for (const km of dm[1].matchAll(/['"]([^'"]+)['"]\s*:/g)) keys.add(km[1]);
        return keys;
      }
      return null;
    };

    // (a) function-local variable used outside: return it and receive it
    for (const f of funcs) {
      if (!f.body.length) continue;
      const bodyIndent = indentOf(f.body.find(j => lines[j].trim()) ?? f.body[0]);
      for (const local of f.locals) {
        if (f.params.includes(local) || topDefined.has(local)) continue;
        if (funcs.filter(g => g.locals.has(local) && !g.params.includes(local)).length !== 1) continue;
        if (f.body.some(j => new RegExp('^return\\b.*\\b' + local + '\\b').test(codeLine(j)))) continue;
        // bare call before a top-level use
        let callLine = -1, useLine = -1;
        lines.forEach((raw, i) => {
          if (indentOf(i) !== 0) return;
          const cl = codeLine(i);
          if (new RegExp('^' + f.name + '\\s*\\(.*\\)$').test(cl) && callLine < 0) callLine = i;
          else if (callLine >= 0 && useLine < 0 &&
                   (new RegExp('^print\\s*\\(\\s*' + local + '\\s*\\)$').test(cl) || cl === local)) useLine = i;
        });
        if (callLine < 0 || useLine < 0) continue;
        addIssue(useLine + 1, 'scope-local', '関数の中の変数「' + local + '」を外で使っています',
          '関数の中で作った変数は、その関数の外では見えません。<code>return ' + local + '</code> で返して、呼び出し側で <code>' + local + ' = ' + f.name + '()</code> と受け取りましょう。「自動訂正」で直せます。');
        const lastBody = f.body[f.body.length - 1];
        edits.push({ line: lastBody + 1, start: lines[lastBody].length, end: lines[lastBody].length,
                     text: '\n' + ' '.repeat(bodyIndent) + 'return ' + local });
        const callIndent = lines[callLine].match(/^[ \t]*/)[0].length;
        edits.push({ line: callLine + 1, start: callIndent, end: callIndent, text: local + ' = ' });
        logs.push((useLine + 1) + '行目：関数内の「' + local + '」を return で返して受け取るようにしました');
      }
    }

    // (b) dict passed to a function, accessed as param.key inside
    const DICT_METHODS = new Set(['keys', 'values', 'items', 'get', 'update', 'pop', 'copy', 'clear', 'setdefault']);
    for (const f of funcs) {
      for (const param of f.params) {
        const sites = callSites(f.name);
        if (!sites.length) continue;
        const keySets = sites.map(s => argDictKeys(s.arg.split(',')[0].trim()));
        if (keySets.some(k => !k)) continue;
        for (const j of f.body) {
          const re = new RegExp('\\b' + param + '\\.([A-Za-z_]\\w*)', 'g');
          let m;
          const raw = lines[j];
          while ((m = re.exec(raw))) {
            const attr = m[1];
            if (DICT_METHODS.has(attr)) continue;
            if (!keySets.every(k => k.has(attr))) continue;
            addIssue(j + 1, 'type-dict-attr', '辞書の値を「.」で取り出そうとしています',
              '辞書の値は <code>' + param + '["' + attr + '"]</code> のようにキーで取り出します。「自動訂正」で直せます。');
            edits.push({ line: j + 1, start: m.index + param.length, end: m.index + param.length + 1 + attr.length,
                         text: '["' + attr + '"]' });
            logs.push((j + 1) + '行目：辞書の取り出し方を「' + param + '["' + attr + '"]」に直しました');
          }
        }
      }
    }

    // (c) undefined name in a function with a matching lookup table,
    //     e.g. mark / ELEMENT_MARKS + character["element"]
    for (const f of funcs) {
      if (!f.body.length || !f.params.length) continue;
      const param = f.params[0];
      const sites = callSites(f.name);
      if (!sites.length) continue;
      const keySets = sites.map(s => argDictKeys(s.arg.split(',')[0].trim()));
      if (keySets.some(k => !k || !k.has('element'))) continue;
      const used = new Set();
      for (const j of f.body) {
        for (const m of codeLine(j).matchAll(/[A-Za-z_]\w*/g)) used.add(m[0]);
        for (const m of lines[j].matchAll(/\{([A-Za-z_]\w*)/g)) used.add(m[1]);
      }
      const bodyFirst = f.body.find(j => lines[j].trim());
      if (bodyFirst === undefined) continue;
      const bodyIndent = indentOf(bodyFirst);
      let insertAt = bodyFirst;
      for (const name of used) {
        if (f.locals.has(name) || topDefined.has(name) || BUILTINS.has(name)) continue;
        const table = [...dictVarKeys.keys()].find(g =>
          g.toUpperCase().endsWith('_' + name.toUpperCase() + 'S') ||
          g.toUpperCase() === name.toUpperCase() + 'S');
        if (!table) continue;
        addIssue(f.defLine + 1, 'lookup-undefined', '「' + name + '」が作られていません',
          '対応表 <code>' + table + '</code> から <code>' + name + ' = ' + table + '[' + param + '["element"]]</code> と取り出してから使いましょう。「自動訂正」で入れます。');
        edits.push({ line: insertAt + 1, start: 0, end: 0,
                     text: ' '.repeat(bodyIndent) + name + ' = ' + table + '[' + param + '["element"]]\n' });
        logs.push((f.defLine + 1) + '行目：対応表 ' + table + ' から「' + name + '」を取り出す行を入れました');
      }
    }
  }

  return { issues, edits, logs };
}

function pyTypeFix(code) {
  const r = pyTypeAnalyze(code);
  if (!r.edits.length) return { code, log: [] };
  const lines = code.split('\n');
  const byLine = new Map();
  for (const e of r.edits) {
    if (!byLine.has(e.line)) byLine.set(e.line, []);
    byLine.get(e.line).push(e);
  }
  const remove = new Set();
  byLine.forEach((list, lineNo) => {
    list.sort((a, b) => b.start - a.start || b.end - a.end);
    let line = lines[lineNo - 1];
    for (const e of list) {
      if (e.removeLine) { remove.add(lineNo - 1); continue; }
      line = line.slice(0, e.start) + e.text + line.slice(e.end);
    }
    lines[lineNo - 1] = line;
  });
  const out = lines.filter((_, i) => !remove.has(i)).join('\n');
  return { code: out, log: r.logs };
}


function staticChecks(code) {
  const issues = [];
  const lines = code.split('\n');
  const clines = codeOnlyLines(code);
  const push = (line, level, kind, title, hint) => issues.push({ line, level, kind, title, hint });
  const lineInfo = pythonLineInfo(code);

  lines.forEach((raw, idx) => {
    const no = idx + 1, cl = clines[idx] || '';
    
    if (/[\u3000\uff01-\uff5e]/.test(cl.replace(/[；：，．＇＂]/g, ''))) {
      push(no, 'err', 'zenkaku', '全角文字が入っています',
        '全角の記号（：や（）など）や全角スペースはPythonでは使えません。半角に直しましょう。「自動訂正」でまとめて直せます。');
    }
    
    
    const lead = (raw.match(/^[ \t]*/) || [''])[0];
    if (lead.includes('\t') && !lineInfo[idx].startsInString) {
      push(no, 'warn', 'tab', 'インデント（字下げ）にタブが使われています',
        'タブとスペースが混ざると「インデントがそろっていない」エラーになります。スペース4つにそろえるのがおすすめです。「自動訂正」で直せます。');
    }
    
    const kw = cl.match(/^\s*(if|elif|else|for|while|def|class|try|except|finally|with)\b/);
    // bracket depth before/after this line: a multi-line condition or
    // call must not get a colon appended to its first line
    let depthBeforeLine = 0, depthAfterLine = 0;
    for (let li = 0; li < idx; li++) {
      for (const ch of (clines[li] || '')) {
        if ('([{'.includes(ch)) depthBeforeLine++;
        else if (')]}'.includes(ch)) depthBeforeLine--;
      }
    }
    depthAfterLine = depthBeforeLine;
    for (const ch of cl) {
      if ('([{'.includes(ch)) depthAfterLine++;
      else if (')]}'.includes(ch)) depthAfterLine--;
    }
    const prevContinuation = idx > 0 && /\\\s*$/.test((clines[idx - 1] || '').trimEnd());
    if (kw && !prevContinuation && depthBeforeLine <= 0 && depthAfterLine <= 0 && !cl.includes(':') && !/;\s*$/.test(cl) && !cl.trimEnd().endsWith('\\')) {
      push(no, 'warn', 'colon', '行末のコロン「:」が足りないかもしれません',
        kw[1] + ' の行は、最後にコロン「:」を付けます。例：<code>' + kw[1] + ' ○○:</code>。「自動訂正」で付けられます。');
    }
    
    if (/^\s*(if|elif|while)\b/.test(cl) && (function () {
      // Only a bare '=' at bracket depth 0 is the mistake. Keyword arguments
      // (sorted(xs, reverse=True)), lambda defaults and walrus := are fine
      // and must never be flagged or auto-corrected.
      var depth = 0;
      for (var ci = 0; ci < cl.length; ci++) {
        var ch = cl[ci];
        if ('([{'.includes(ch)) depth++;
        else if (')]}'.includes(ch)) depth--;
        else if (depth === 0 && (ch === ':' || ch === ';')) return false;
        else if (ch === '=' && depth === 0 && cl[ci + 1] !== '=' &&
                 !'<>!+-*/%&|:='.includes(cl[ci - 1] || '')) return true;
      }
      return false;
    })()) {
      push(no, 'warn', 'assign', '条件の中で「=」を使っているかもしれません',
        '「=」は値を入れる記号、「==」が「等しいかどうか調べる」記号です。条件の中では <code>==</code> を使いましょう。「自動訂正」で直せます。');
    }
    
    if (/^\s*print\s+[^(\s=]/.test(raw) && !lineInfo[idx].startsInString) {
      push(no, 'warn', 'print2', 'print にカッコ ( ) がありません',
        '今のPythonでは <code>print(表示したいもの)</code> のようにカッコが必要です。「自動訂正」で付けられます。');
    }
  });

  
  const mask = codeMask(code);
  const offs = lineStartOffsets(code);
  const stack = [];
  const pair = { ')': '(', ']': '[', '}': '{' };
  let badLine = 0;
  for (let i = 0; i < code.length; i++) {
    if (!mask[i]) continue;
    const c = code[i];
    if ('([{'.includes(c)) stack.push({ c, i });
    else if (')]}'.includes(c)) {
      if (!stack.length || stack[stack.length - 1].c !== pair[c]) {
        badLine = offs.filter(o => o <= i).length;
        break;
      }
      stack.pop();
    }
  }
  if (badLine) {
    push(badLine, 'err', 'bracket', 'カッコの対応が合っていません',
      '開きカッコ ( [ { と、閉じカッコ ) ] } の数が合っていません。この行の前後を確認しましょう。');
  } else if (stack.length) {
    const first = stack[0];
    const ln = offs.filter(o => o <= first.i).length;
    push(ln, 'err', 'bracket', 'カッコ「' + first.c + '」の閉じ忘れかもしれません',
      '開いたカッコは必ず閉じましょう。行の終わりに足りない分の閉じカッコを付けます。');
  }
  
  const caseFixList = caseNameFixes(code);
  let undefResult = { issues: [], fixes: [] };
  try { undefResult = pyUndefinedAnalyze(code); } catch (e) {}
  const undefFixNames = new Set(undefResult.fixes.map(f => f.name));
  for (const f of caseFixList) {
    if (undefFixNames.has(f.name)) continue; // context-based suggestion wins
    push(f.line, 'err', 'name',
      '「' + f.name + '」という名前は定義されていません（大文字・小文字違い？）',
      'もしかして「' + f.suggestion + '」ですか？ Pythonでは大文字と小文字は別の名前として扱われます。「' +
      f.suggestion + '」と「' + f.name + '」は違う名前です。「自動訂正」で「' + f.suggestion + '」に直せます。');
  }
  {
    const caseNames = new Set(caseFixList.map(f => f.name));
    for (const ui of undefResult.issues) {
      const nm = /「([^」]+)」/.exec(ui.title);
      if (nm && caseNames.has(nm[1]) && !undefFixNames.has(nm[1])) continue;
      if (!issues.some(i => i.line === ui.line && i.kind === ui.kind && i.title === ui.title)) issues.push(ui);
    }
  }
  try {
    for (const ti of pyTypeAnalyze(code).issues) {
      if (!issues.some(i => i.line === ti.line && i.kind === ti.kind && i.title === ti.title)) issues.push(ti);
    }
  } catch (e) {}
  if (typeof gengoBuiltinShadowIssues === 'function') {
    for (const bi of gengoBuiltinShadowIssues(code, 'python')) {
      if (!issues.some(i => i.line === bi.line && i.kind === bi.kind && i.title === bi.title)) issues.push(bi);
    }
  }
  if (typeof gengoPunctIssues === 'function') {
    for (const pi of gengoPunctIssues(code, 'python')) {
      if (!issues.some(i => i.line === pi.line && i.kind === pi.kind)) issues.push(pi);
    }
  }
  if (typeof gengoFuncConstraintIssues === 'function') {
    for (const fi of gengoFuncConstraintIssues(code, 'python')) {
      if (!issues.some(i => i.line === fi.line && i.kind === fi.kind && i.title === fi.title)) issues.push(fi);
    }
  }
  return issues;
}

function syntaxHint(msg) {
  const table = [
    [/forgot a comma/, 'カンマ「,」の入れ忘れかもしれません。値と値の間（リストや引数）にはカンマが必要です。'],
    [/'return' outside function/, 'return は関数（def の中）でしか使えません。関数の外に書いていないか確認しましょう。'],
    [/'break' outside loop|'continue' not properly in loop/, 'break・continue は for・while の繰り返しの中でしか使えません。'],
    [/unmatched/, 'カッコや記号の閉じすぎです。余分な「)」や「]」がないか確認しましょう。'],
    [/cannot assign to/, '「=」の左側に値を入れることができません。左側は変数の名前にしましょう。「==」との間違いも確認してください。'],
    [/expression cannot contain assignment|Maybe you meant '=='/, '条件の中では「等しい」は <code>==</code> と書きます。「=」は値を入れる記号です。'],
    [/expected ':'/, '行末のコロン「:」が足りません。if・for・def などの行の最後に「:」を付けます。'],
    [/expected an indented block/, '次の行はインデント（字下げ）して書く必要があります。先頭にスペース4つを入れましょう。'],
    [/unexpected indent/, 'インデント（字下げ）が多すぎます。前の行と字下げの数をそろえましょう。'],
    [/unindent does not match/, 'インデントの幅がそろっていません。スペースの数を同じにしましょう。'],
    [/unterminated string|EOL while scanning string/, '文字列の囲み（\' または "）の閉じ忘れです。'],
    [/was never closed/, 'カッコの閉じ忘れです。'],
    [/unexpected EOF|EOF in multi-line/, '書きかけで終わっています。カッコや文字列の閉じ忘れがないか、最後まで書けているか確認しましょう。'],
    [/invalid character/, '使えない文字が入っています。全角文字でないか確認しましょう。'],
    [/Missing parentheses in call to 'print'/, 'print は print( ... ) のようにカッコが必要です。'],
    [/leading zeros in decimal/, '数字の先頭に 0 は付けません（例：007 → 7 と書きます）。'],
    [/parameter without a default follows parameter with a default/, '初期値（デフォルト値）のある引数の後に、初期値のない引数は置けません。省略できる引数は後ろに置く決まりです。「🪄 自動訂正」で初期値のある引数を後ろへ移せます。'],
    [/keyword argument repeated/, '名前付き引数が2回書かれています。同じ名前は1回だけ渡します。「🪄 自動訂正」では後ろの値を残します。'],
    [/duplicate argument/, '関数の引数の名前が重なっています。同じ名前は1回だけにしましょう。'],
    [/positional argument follows keyword/, '引数の順番が間違っています。キーワード引数（名前=値）の後に、普通の引数は置けません。'],
    [/f-string/, 'f文字列の書き方に問題があります。{ } の中身と、囲みの " を確認しましょう。'],
    [/invalid syntax/, '文法の間違いがあります。その行の書き方（記号や単語の順番）を見直しましょう。'],
    [/invalid decimal literal/, '数字の書き方が間違っています。数字の直後に文字がくっついていないか確認しましょう。'],
  ];
  for (const [re, hint] of table) if (re.test(msg)) return hint;
  return 'エラーメッセージ：' + msg;
}

function runtimeHint(lastLine) {
  const table = [
    [/NameError/, '名前のエラーです。変数や関数の名前のつづり間違いか、まだ作っていない名前を使っています。'],
    [/ZeroDivisionError/, '0で割り算をしています。割る数が0になっていないか確認しましょう。'],
    [/IndexError/, 'リストなどの範囲の外を見ています。番号（インデックス）が大きすぎないか確認しましょう。'],
    [/missing \d+ required positional argument/, '引数が足りません。初期値のない引数は省略できません。渡し忘れた値を足しましょう。'],
    [/takes \d+ positional arguments? but \d+ (was|were) given/, '引数が多すぎます。関数が受け取る個数より多く渡しています。余分な値を消しましょう。'],
    [/got an unexpected keyword argument/, '関数にない名前の引数を渡しています。名前付き引数の名前は、関数の引数の名前とそろえます。'],
    [/got multiple values for argument/, '同じ引数に値が2回渡されています（位置と名前の両方など）。どちらか1つにしましょう。'],
    [/positional-only argument/, '「/」より前の引数は名前では渡せません。順番（位置）だけで渡しましょう。'],
    [/keyword-only argument/, '「*」より後ろの引数は名前付き（名前=値）で渡す決まりです。'],
    [/TypeError/, '型（種類）の違うものを混ぜて使っています。数字と文字列を足す、などがないか確認しましょう。'],
    [/ValueError/, '値が合っていません。int() で変換できない文字列、などが原因になります。'],
    [/IndentationError/, 'インデント（字下げ）のエラーです。'],
    [/SyntaxError/, '文法のエラーです。'],
    [/ModuleNotFoundError/, 'その名前のモジュール（道具箱）が見つかりません。名前のつづりを確認しましょう。'],
  ];
  for (const [re, hint] of table) if (re.test(lastLine)) return hint;
  return '';
}

function convertZenkaku(code) {
  const mask = codeMask(code);
  const chars = code.split('');
  let count = 0;
  for (let i = 0; i < chars.length; i++) {
    if (!mask[i]) continue;
    const c = chars[i], cp = c.codePointAt(0);
    if (c === '\u3000') { chars[i] = ' '; count++; }
    else if (cp >= 0xff01 && cp <= 0xff5e) { chars[i] = String.fromCharCode(cp - 0xfee0); count++; }
  }
  return { code: chars.join(''), count };
}

function fixSmartQuotes(code) {
  const mask = codeMask(code);
  const chars = code.split('');
  let count = 0;
  for (let i = 0; i < chars.length; i++) {
    if (!mask[i]) continue;
    if (chars[i] === '\u2018' || chars[i] === '\u2019') { chars[i] = "'"; count++; }
    if (chars[i] === '\u201c' || chars[i] === '\u201d') { chars[i] = '"'; count++; }
  }
  return { code: chars.join(''), count };
}

function autoFix(code) {
  const log = [];
  let cur = code;

  if (typeof gengoFuncConstraintFix === 'function') {
    const fr = gengoFuncConstraintFix(cur, 'python');
    if (fr.code !== cur) { cur = fr.code; for (const l of fr.log) log.push(l); }
  }

  if (typeof gengoBuiltinShadowFix === 'function') {
    const br = gengoBuiltinShadowFix(cur, 'python');
    if (br.code !== cur) { cur = br.code; for (const l of br.log) log.push(l); }
  }

  if (typeof gengoPunctFix === 'function') {
    const pr = gengoPunctFix(cur, 'python');
    if (pr.code !== cur) { cur = pr.code; for (const l of pr.log) log.push(l); }
  }

  let r = convertZenkaku(cur);
  if (r.count) { log.push('全角文字を半角に直しました（' + r.count + '文字）'); cur = r.code; }

  r = fixSmartQuotes(cur);
  if (r.count) { log.push('曲がった引用符を半角に直しました（' + r.count + '文字）'); cur = r.code; }

  // Undefined-name mix-ups (n["name"] where the parameter is u, ...),
  // including inside f-string replacement fields. This runs before the
  // case-only rename so context (dict key, attribute, ...) can win over
  // a same-spelling-different-case class/function name.
  try {
    const uf = pyUndefinedFix(cur);
    if (uf.code !== cur) { cur = uf.code; for (const l of uf.log) log.push(l); }
  } catch (e) {}

  // Case-only name mistakes (X defined, x used): rename the uses.
  {
    const fixes = caseNameFixes(cur);
    if (fixes.length) {
      const applied = applyNameFixes(cur, fixes);
      if (applied.code !== cur) { cur = applied.code; for (const l of applied.log) log.push(l); }
    }
  }

  // Type mismatches (input() string arithmetic, str + number, ...).
  try {
    const tf = pyTypeFix(cur);
    if (tf.code !== cur) { cur = tf.code; for (const l of tf.log) log.push(l); }
  } catch (e) {}

  // Leading tabs -> spaces. Lines starting inside a multi-line string are
  // string content and must not be touched.
  {
    const info = pythonLineInfo(cur);
    const lines = cur.split('\n');
    let n = 0;
    const fixed = lines.map((ln, idx) => {
      if (info[idx] && info[idx].startsInString) return ln;
      const m = ln.match(/^[ \t]*/);
      if (m && m[0].includes('\t')) { n++; return m[0].replace(/\t/g, '    ') + ln.slice(m[0].length); }
      return ln;
    });
    if (n) { log.push('インデントのタブをスペース4つに直しました（' + n + '行）'); cur = fixed.join('\n'); }
  }

  {
    const issues = staticChecks(cur);
    const lines = cur.split('\n');
    const clines = codeOnlyLines(cur);
    const info = pythonLineInfo(cur);
    const done = new Set();
    for (const iss of issues) {
      const key = iss.kind + '@' + iss.line;
      if (done.has(key)) continue;
      const i = iss.line - 1;
      if (i < 0 || i >= lines.length) continue;
      if (info[i].endsInString) continue; // never edit inside an open string
      const cut = info[i].commentCol; // real comment start, -1 = none
      if (iss.kind === 'colon') {
        const line = lines[i];
        if (cut >= 0) {
          const head = line.slice(0, cut);
          const trimmed = head.trimEnd();
          lines[i] = trimmed + ':' + head.slice(trimmed.length) + line.slice(cut);
        } else {
          lines[i] = line.trimEnd() + ':';
        }
        log.push(iss.line + '行目：コロン「:」を付けました');
        done.add(key);
      } else if (iss.kind === 'assign') {
        // Find the '=' on the masked line so one inside a string/comment
        // is never the one rewritten.
        const cl = clines[i] || '';
        // Same depth rule as the check: never rewrite a keyword argument.
        let pos = -1, depth = 0;
        for (let ci = 0; ci < cl.length; ci++) {
          const ch = cl[ci];
          if ('([{'.includes(ch)) depth++;
          else if (')]}'.includes(ch)) depth--;
          else if (depth === 0 && (ch === ':' || ch === ';')) break;
          else if (ch === '=' && depth === 0 && cl[ci + 1] !== '=' &&
                   !'<>!+-*/%&|:='.includes(cl[ci - 1] || '')) { pos = ci; break; }
        }
        if (pos >= 0) {
          if (lines[i][pos] === '=') {
            lines[i] = lines[i].slice(0, pos) + '==' + lines[i].slice(pos + 1);
            log.push(iss.line + '行目：条件の「=」を「==」に直しました');
            done.add(key);
          }
        }
      } else if (iss.kind === 'print2') {
        const line = lines[i];
        const head = cut >= 0 ? line.slice(0, cut) : line;
        const tail = cut >= 0 ? '  ' + line.slice(cut) : '';
        const m = head.match(/^(\s*)print\s+(.+?)\s*$/);
        if (m) {
          lines[i] = m[1] + 'print(' + m[2] + ')' + tail;
          log.push(iss.line + '行目：print にカッコを付けました');
          done.add(key);
        }
      }
    }
    cur = lines.join('\n');
  }

  // Missing closing brackets: append before any trailing comment, and
  // never on a line that ends inside a string.
  {
    const lines = cur.split('\n');
    const clines = codeOnlyLines(cur);
    const info = pythonLineInfo(cur);
    let changed = false;
    const depthTrail = [];
    {
      let d = 0;
      for (let i = 0; i < lines.length; i++) {
        const before = d;
        for (const ch of (clines[i] || '')) {
          if ('([{'.includes(ch)) d++;
          else if (')]}'.includes(ch)) d--;
        }
        if (d < 0) d = 0;
        depthTrail.push({ before, after: d });
      }
    }
    for (let i = 0; i < lines.length; i++) {
      if (info[i].endsInString || info[i].startsInString) continue;
      if (depthTrail[i].before > 0) continue; // continuation of a multi-line expression
      if (depthTrail[i].after > 0 &&
          depthTrail.slice(i + 1).some(x => x.after <= 0)) continue; // closes on a later line
      const cl = clines[i] || '';
      if (/[,+\-*/=([{:]\s*$/.test(cl.trimEnd())) continue;
      const count = ch => cl.split(ch).length - 1;
      const lackParen = count('(') - count(')');
      const lackBracket = count('[') - count(']');
      let add = '';
      if (lackBracket > 0 && lackBracket <= 3) add += ']'.repeat(lackBracket);
      if (lackParen > 0 && lackParen <= 3) add += ')'.repeat(lackParen);
      if (add) {
        const cut = info[i].commentCol;
        if (cut >= 0) {
          const head = lines[i].slice(0, cut).trimEnd();
          lines[i] = head + add + '  ' + lines[i].slice(cut);
        } else {
          lines[i] = lines[i].trimEnd() + add;
        }
        log.push((i + 1) + '行目：閉じカッコ「' + add + '」を付けました');
        changed = true;
      }
    }
    if (changed) cur = lines.join('\n');
  }

  // Inline-comment spacing (PEP 8 E261/E262): at least 2 spaces before a
  // real comment, 1 space after '#'. String interiors are never touched
  // because the comment position comes from the scanner.
  {
    const info = pythonLineInfo(cur);
    const lines = cur.split('\n');
    let n = 0;
    lines.forEach((line, idx) => {
      const cut = info[idx].commentCol;
      if (cut < 0) return;
      let out = line;
      const before = out.slice(0, cut);
      if (before.trim() !== '' && /[ \t]*$/.exec(before)[0].length < 2)
        out = before.replace(/[ \t]*$/, '  ') + out.slice(cut);
      const hashPos = out.indexOf('#', before.replace(/[ \t]*$/, '').length);
      const after = out.slice(hashPos + 1);
      if (after !== '' && after[0] !== ' ' && after[0] !== '\t' &&
          after[0] !== '#' && after[0] !== '!' && !/^-{2,}/.test(after))
        out = out.slice(0, hashPos + 1) + ' ' + after;
      if (out !== line) { lines[idx] = out; n++; }
    });
    if (n) { log.push('コメントの前後の空白をそろえました（' + n + '行）'); cur = lines.join('\n'); }
  }
  return { code: cur, log };
}

const GEN_CITIES = ['札幌', '仙台', '東京', '横浜', '千葉', 'さいたま', '名古屋', '京都', '大阪', '神戸', '広島', '福岡', '北九州', '那覇', '静岡', '岡山', '新潟', '金沢', '長野', '岐阜', '松山', '高松', '鹿児島', '熊本', '長崎', '大分', '宮崎', '秋田', '山形', '福島', '水戸', '宇都宮', '前橋', '富山', '福井', '甲府', '松本', '大津', '奈良', '和歌山', '鳥取', '松江', '山口', '徳島', '高知', '佐賀', '栃木', '小山', '足利', '佐野', '鹿沼', '日光', '真岡', '大田原', '那須塩原', '下野'];

function kanjiNum(s) {
  const k = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9 };
  if (s === '十') return 10;
  if (s.includes('十')) {
    const parts = s.split('十');
    if (parts.length !== 2) return NaN;
    const a = parts[0] === '' ? 1 : k[parts[0]];
    const b = parts[1] === '' ? 0 : k[parts[1]];
    if (a === undefined || b === undefined) return NaN;
    return a * 10 + b;
  }
  return k[s] === undefined ? NaN : k[s];
}

function parseDays(text) {
  const m = String(text).match(/([0-9０-９]+|[一二三四五六七八九十]+)\s*っ?\s*日間/);
  if (!m) return 3;
  const s = m[1].replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0));
  let n;
  if (/^\d+$/.test(s)) n = parseInt(s, 10);
  else { const kn = kanjiNum(s); n = isNaN(kn) ? 3 : kn; }
  return Math.min(16, Math.max(1, n));
}

function findCity(text) {
  for (const c of GEN_CITIES) if (text.includes(c)) return { city: c, found: true };
  const m = String(text).match(/^\s*([^\s、。の]+?)(?:の|、|。|\s|$)/);
  if (m && m[1] && m[1].length <= 6 && !/を|は|が/.test(m[1])) return { city: m[1].replace(/(市|県|町|村)$/, ''), found: true };
  return { city: '宇都宮', found: false };
}

function genWeatherPast(text) {
  const fc = findCity(text);
  const city = fc.city;
  const hasPeriod = /([0-9０-９]+|[一二三四五六七八九十]+)\s*(日間|日|週間|か月|ヶ月|年)/.test(text);
  const period = hasPeriod ? parsePeriodDays(text) : (/昨年|去年|一昨年/.test(text) ? { days: 365, label: '1年間' } : { days: 90, label: '3か月間' });
  const pdays = Math.min(3650, Math.max(7, period.days));
  const flags = outFlags(text);
  const chartOut = /グラフ|チャート/.test(text);
  const L = [];
  genHead(L, text, ['import requests', 'from datetime import date, timedelta']);
  L.push('city_name = "' + city + '"');
  L.push('period_days = ' + pdays);
  L.push('period_label = "' + period.label + '"');
  L.push('');
  L.push('# 1) 都市名から緯度・経度を調べる');
  L.push('geo = requests.get("https://geocoding-api.open-meteo.com/v1/search?name=" + city_name + "&count=1&language=ja&format=json").json()');
  L.push('place = geo["results"][0]');
  L.push('lat = place["latitude"]');
  L.push('lon = place["longitude"]');
  L.push('');
  L.push('# 2) 過去の天気データ（アーカイブ）を取得する');
  L.push('# ※アーカイブは数日遅れて公開されるため、5日前までのデータを取得します');
  L.push('end = date.today() - timedelta(days=5)');
  L.push('start = end - timedelta(days=period_days - 1)');
  L.push('url = "https://archive-api.open-meteo.com/v1/archive?latitude=" + str(lat) + "&longitude=" + str(lon) + "&start_date=" + start.isoformat() + "&end_date=" + end.isoformat() + "&daily=temperature_2m_mean,temperature_2m_max,temperature_2m_min&timezone=Asia%2FTokyo"');
  L.push('data = requests.get(url).json()');
  L.push('if "daily" not in data:');
  L.push('    raise RuntimeError("過去の天気データを取得できませんでした：" + str(data.get("reason", data)))');
  L.push('daily = data["daily"]');
  L.push('dates = daily["time"]');
  L.push('means = daily["temperature_2m_mean"]');
  L.push('maxs = daily["temperature_2m_max"]');
  L.push('mins = daily["temperature_2m_min"]');
  L.push('');
  L.push('title = city_name + "の過去" + period_label + "の気温（" + start.isoformat() + "〜" + end.isoformat() + "）"');
  L.push('');
  L.push('# 3) 月ごとに集計する');
  L.push('months = {}');
  L.push('for d, mean, mx, mn in zip(dates, means, maxs, mins):');
  L.push('    if mean is None:');
  L.push('        continue');
  L.push('    key = d[:7]');
  L.push('    if key not in months:');
  L.push('        months[key] = {"mean": [], "max": [], "min": []}');
  L.push('    months[key]["mean"].append(mean)');
  L.push('    if mx is not None:');
  L.push('        months[key]["max"].append(mx)');
  L.push('    if mn is not None:');
  L.push('        months[key]["min"].append(mn)');
  L.push('');
  L.push('rows = []');
  L.push('header = ["月", "平均気温", "平均最高気温", "平均最低気温"]');
  L.push('table = []');
  L.push('all_means = []');
  L.push('for key in sorted(months):');
  L.push('    v = months[key]');
  L.push('    avg = sum(v["mean"]) / len(v["mean"])');
  L.push('    avg_max = sum(v["max"]) / len(v["max"]) if v["max"] else None');
  L.push('    avg_min = sum(v["min"]) / len(v["min"]) if v["min"] else None');
  L.push('    all_means.extend(v["mean"])');
  L.push('    y, m = key.split("-")');
  L.push('    label = y + "年" + str(int(m)) + "月"');
  L.push('    d_max = format(avg_max, ".1f") + "℃" if avg_max is not None else "データなし"');
  L.push('    d_min = format(avg_min, ".1f") + "℃" if avg_min is not None else "データなし"');
  L.push('    rows.append(label + "：平均気温 " + format(avg, ".1f") + "℃（平均最高 " + d_max + "／平均最低 " + d_min + "）")');
  L.push('    table.append([label, format(avg, ".1f"), format(avg_max, ".1f") if avg_max is not None else "-", format(avg_min, ".1f") if avg_min is not None else "-"])');
  L.push('if all_means:');
  L.push('    rows.append("期間全体の平均気温：" + format(sum(all_means) / len(all_means), ".1f") + "℃")');
  L.push('');
  if (chartOut) {
    L.push('# 日ごとの平均気温のグラフ（SVG）を作る');
    L.push('def make_past_chart():');
    L.push('    pts = []');
    L.push('    for d, mean in zip(dates, means):');
    L.push('        if mean is not None:');
    L.push('            pts.append((d, mean))');
    L.push('    if not pts:');
    L.push('        return ""');
    L.push('    w, h = 720, 260');
    L.push('    pad_l, pad_r, pad_t, pad_b = 46, 10, 16, 28');
    L.push('    vals = [v for _, v in pts]');
    L.push('    lo = min(vals)');
    L.push('    hi = max(vals)');
    L.push('    if hi - lo < 1:');
    L.push('        hi = lo + 1');
    L.push('    def X(i):');
    L.push('        return pad_l + (w - pad_l - pad_r) * (i / max(1, len(pts) - 1))');
    L.push('    def Y(v):');
    L.push('        return pad_t + (h - pad_t - pad_b) * (1 - (v - lo) / (hi - lo))');
    L.push('    line = " ".join(format(X(i), ".1f") + "," + format(Y(v), ".1f") for i, (d, v) in enumerate(pts))');
    L.push('    s = \'<svg xmlns="http://www.w3.org/2000/svg" width="\' + str(w) + \'" height="\' + str(h) + \'" style="background:#ffffff;border:1px solid #ccc;">\'');
    L.push('    s += \'<polyline fill="none" stroke="#e53935" stroke-width="1.5" points="\' + line + \'"/>\'');
    L.push('    s += \'<text x="\' + str(pad_l) + \'" y="12" font-size="11" fill="#333">\' + format(hi, ".1f") + \'℃</text>\'');
    L.push('    s += \'<text x="\' + str(pad_l) + \'" y="\' + str(h - pad_b + 4) + \'" font-size="11" fill="#333">\' + format(lo, ".1f") + \'℃</text>\'');
    L.push('    s += \'<text x="\' + str(pad_l) + \'" y="\' + str(h - 6) + \'" font-size="11" fill="#333">\' + pts[0][0] + \'</text>\'');
    L.push('    s += \'<text x="\' + str(w - pad_r - 76) + \'" y="\' + str(h - 6) + \'" font-size="11" fill="#333">\' + pts[-1][0] + \'</text>\'');
    L.push('    s += \'<text x="\' + str(pad_l + 60) + \'" y="12" font-size="11" fill="#e53935">━ 日ごとの平均気温</text>\'');
    L.push('    s += "</svg>"');
    L.push('    return s');
    L.push('');
  }
  pushPrintBlock(L);
  if (flags.pdf) {
    L.push('# PDFファイルに出力する');
    if (chartOut) {
      L.push('page_html = "<h1>" + title + "</h1>" + make_past_chart()');
      L.push('for row in rows:');
      L.push('    page_html += "<p>" + row + "</p>"');
      L.push('save_pdf_html("weather_past.pdf", page_html)');
    } else {
      L.push('save_pdf("weather_past.pdf", title, rows)');
    }
    L.push('print("PDFファイル（weather_past.pdf）の保存を開始しました")');
    L.push('');
  }
  if (flags.html) {
    L.push('# HTMLファイルに出力する');
    if (chartOut) {
      L.push('page_html = "<h1>" + title + "</h1>" + make_past_chart()');
      L.push('for row in rows:');
      L.push('    page_html += "<p>" + row + "</p>"');
    } else {
      L.push('page_html = "<h1>" + title + "</h1>"');
      L.push('for row in rows:');
      L.push('    page_html += "<p>" + row + "</p>"');
    }
    L.push('save_file("weather_past.html", page_html)');
    L.push('print("HTMLファイル（weather_past.html）を保存しました")');
    L.push('');
  }
  if (flags.csv) {
    L.push('# CSVファイルに出力する');
    L.push('save_csv("weather_past.csv", header, table)');
    L.push('print("CSVファイル（weather_past.csv）を保存しました")');
    L.push('');
  }
  if (flags.excel) {
    L.push('# Excelファイルに出力する');
    L.push('save_excel("weather_past.xlsx", [header] + table)');
    L.push('print("Excelファイル（weather_past.xlsx）を保存しました")');
    L.push('');
  }
  if (flags.txt) {
    L.push('# テキストファイルに出力する');
    L.push('save_text("weather_past.txt", title + "\\n" + "\\n".join(rows))');
    L.push('print("テキストファイル（weather_past.txt）を保存しました")');
    L.push('');
  }
  if (flags.word) {
    L.push('# Wordファイルに出力する');
    L.push('save_word("weather_past.docx", title, rows)');
    L.push('print("Wordファイル（weather_past.docx）を保存しました")');
    L.push('');
  }
  if (chartOut && !flags.html && !flags.pdf) {
    L.push('# グラフをHTMLファイルに出力する');
    L.push('save_file("weather_past_chart.html", "<h1>" + title + "</h1>" + make_past_chart())');
    L.push('print("グラフのHTMLファイル（weather_past_chart.html）を保存しました")');
    L.push('');
  }
  const outs = [];
  if (flags.html) outs.push('HTML');
  if (flags.txt) outs.push('TXT');
  if (flags.pdf) outs.push('PDF');
  if (flags.word) outs.push('Word');
  if (flags.csv) outs.push('CSV');
  if (flags.excel) outs.push('Excel');
  const summary = '過去の天気：' + city + '／過去' + period.label + '／月ごと集計' + (chartOut ? '／グラフ付き' : '') + '／' + (outs.length ? outs.join('・') + 'ファイルに出力' : (chartOut ? 'グラフHTMLに出力' : '画面に表示')) + (fc.found ? '' : '（都市名が読み取れなかったので宇都宮にしました）');
  return { code: L.join('\n'), summary };
}

function genUnsupported(text) {
  const L = [];
  genHead(L, text, []);
  L.push('# この内容は、型紙方式の自動作成では対応していません');
  L.push('print("この内容は、型紙方式の自動作成では対応していません。")');
  L.push('print("概要の言い方を変えるか、下の対応種類の中から選んで試してください。")');
  L.push('print("対応しているのは次の26種類です：")');
  L.push('print("1.天気予報 2.過去の天気 3.郵便番号（日本） 4.郵便番号（米国） 5.緯度経度→住所")');
  L.push('print("6.為替 7.為替履歴 8.暗号資産 9.証券（株価） 10.株価テクニカル分析")');
  L.push('print("11.祝日（日本） 12.祝日（世界） 13.地震 14.本の検索 15.調べ物（Wikipedia）")');
  L.push('print("16.時刻 17.ISSの位置 18.猫の豆知識 19.犬の画像 20.ポケモン")');
  L.push('print("21.アニメ検索 22.レシピ 23.英単語 24.名前から年齢・性別推定 25.QRコード 26.仮の人物データ")');
  L.push('print("例：「宇都宮の3日間の天気予報」「100ドルを円に換算して」「郵便番号 320-0851 の住所」")');
  return { code: L.join('\n'), summary: '⚠ この内容は自動作成の対応26種類に当てはまらないため、天気予報など別のプログラムは作らず、対応種類の案内を表示するプログラムを作成しました' };
}

function genWeather(text) {
  text = String(text || '');
  if (/過去|昨年|去年|一昨年/.test(text) && !/天気|気温|予報|気候/.test(text)) return genUnsupported(text);
  if (/過去|昨年|去年|一昨年/.test(text)) return genWeatherPast(text);
  const fc = findCity(text);
  const city = fc.city;
  const days = parseDays(text);
  const aggregate = /集計|まとめ|平均|最高|最低|合計/.test(text);
  const wf = outFlags(text);
  const htmlOut = wf.html || (!genOutOverride && /ファイルに出力|ファイルへ/i.test(text));
  const pdfOut = wf.pdf;
  const csvOut = wf.csv;
  const excelOut = wf.excel;
  const txtOut = wf.txt;
  const wordOut = wf.word;
  const chartOut = /グラフ|チャート/.test(text);
  const L = [];
  L.push('# 自動作成されたプログラム');
  L.push('# 概要：' + (text || '（未入力）'));
  L.push('import requests');
  L.push('from datetime import datetime');
  L.push('');
  L.push('city_name = "' + city + '"');
  L.push('days = ' + days);
  L.push('');
  L.push('weather_dict = {0: "快晴", 1: "晴れ", 2: "晴れ時々曇り", 3: "曇り", 45: "霧", 48: "霧", 51: "霧雨", 53: "霧雨", 55: "強い霧雨", 61: "弱い雨", 63: "雨", 65: "大雨", 71: "弱い雪", 73: "雪", 75: "大雪", 80: "にわか雨", 81: "雨", 82: "強い雨", 95: "雷雨"}');
  L.push('');
  L.push('# 1) 都市名から緯度・経度を調べる');
  L.push('geo = requests.get("https://geocoding-api.open-meteo.com/v1/search?name=" + city_name + "&count=1&language=ja&format=json").json()');
  L.push('place = geo["results"][0]');
  L.push('lat = place["latitude"]');
  L.push('lon = place["longitude"]');
  L.push('print(place["name"] + "の天気予報を取得します")');
  L.push('');
  L.push('# 2) 天気予報を取る');
  L.push('url = "https://api.open-meteo.com/v1/forecast?latitude=" + str(lat) + "&longitude=" + str(lon) + "&hourly=temperature_2m,relative_humidity_2m,precipitation,weather_code&timezone=Asia%2FTokyo&forecast_days=" + str(days)');
  L.push('data = requests.get(url).json()');
  L.push('hourly = data["hourly"]');
  L.push('times = hourly["time"]');
  L.push('temps = hourly["temperature_2m"]');
  L.push('humidity = hourly["relative_humidity_2m"]');
  L.push('rain = hourly["precipitation"]');
  L.push('codes = hourly["weather_code"]');
  L.push('');
  if (aggregate) {
    L.push('# 3) 日ごとに集計する');
    L.push('daily = {}');
    L.push('for i in range(len(times)):');
    L.push('    date = times[i][:10]');
    L.push('    if date not in daily:');
    L.push('        daily[date] = {"temps": [], "humidity": [], "rain": 0.0, "codes": []}');
    L.push('    daily[date]["temps"].append(temps[i])');
    L.push('    daily[date]["humidity"].append(humidity[i])');
    L.push('    daily[date]["rain"] += rain[i]');
    L.push('    daily[date]["codes"].append(codes[i])');
    L.push('');
    L.push('title = city_name + " " + str(days) + "日間の天気予報（集計）"');
    L.push('rows = []');
    L.push('header = ["日付", "天気", "最高気温", "最低気温", "平均湿度", "降水量合計"]');
    L.push('table = []');
    L.push('for date, d in daily.items():');
    L.push('    main_code = max(set(d["codes"]), key=d["codes"].count)');
    L.push('    weather = weather_dict.get(main_code, "その他")');
    L.push('    avg_h = sum(d["humidity"]) / len(d["humidity"])');
    L.push('    rows.append(date + "  " + weather + "  最高 " + str(max(d["temps"])) + "℃  最低 " + str(min(d["temps"])) + "℃  平均湿度 " + str(round(avg_h)) + "%  降水量合計 " + str(round(d["rain"], 1)) + "mm")');
    L.push('    table.append([date, weather, max(d["temps"]), min(d["temps"]), round(avg_h), round(d["rain"], 1)])');
    L.push('print("=" * 60)');
    L.push('print(title)');
    L.push('print("=" * 60)');
    L.push('for row in rows:');
    L.push('    print(row)');
    L.push('');
  } else {
    L.push('# 3) 1時間ごとに表示する');
    L.push('title = city_name + " " + str(days) + "日間の天気予報"');
    L.push('rows = []');
    L.push('header = ["日時", "天気", "気温", "湿度", "降水量"]');
    L.push('table = []');
    L.push('for i in range(len(times)):');
    L.push('    dt = datetime.fromisoformat(times[i])');
    L.push('    weather = weather_dict.get(codes[i], "その他")');
    L.push('    rows.append(dt.strftime("%m月%d日 %H:%M") + "  " + weather + "  気温 " + str(temps[i]) + "℃  湿度 " + str(humidity[i]) + "%  降水量 " + str(rain[i]) + "mm")');
    L.push('    table.append([dt.strftime("%m月%d日 %H:%M"), weather, temps[i], humidity[i], rain[i]])');
    L.push('print("=" * 60)');
    L.push('print(title)');
    L.push('print("=" * 60)');
    L.push('for row in rows:');
    L.push('    print(row)');
    L.push('');
  }
  if (chartOut) {
    L.push('# グラフ（気温の線グラフ）を作る');
    L.push('def make_temp_chart():');
    L.push('    w = 720');
    L.push('    h = 260');
    L.push('    by_day = {}');
    L.push('    for i in range(len(times)):');
    L.push('        by_day.setdefault(times[i][:10], []).append(temps[i])');
    L.push('    dates = sorted(by_day.keys())');
    L.push('    multi = len(dates) >= 2');
    L.push('    if multi:');
    L.push('        series = [([max(by_day[d]) for d in dates], "#e53935", "最高気温"), ([min(by_day[d]) for d in dates], "#1565c0", "最低気温")]');
    L.push('        all_values = [v for d in dates for v in (max(by_day[d]), min(by_day[d]))]');
    L.push('    else:');
    L.push('        series = [(list(temps), "#e53935", "気温")]');
    L.push('        all_values = list(temps)');
    L.push('    lo = min(all_values)');
    L.push('    hi = max(all_values)');
    L.push('    if hi == lo:');
    L.push('        hi = lo + 1');
    L.push('    parts = []');
    L.push('    parts.append(\'<svg width="\' + str(w) + \'" height="\' + str(h) + \'" xmlns="http://www.w3.org/2000/svg" style="background:#fafafa;border:1px solid #ccc;">\')');
    L.push('    parts.append(\'<text x="2" y="16" font-size="11">\' + format(hi, ".1f") + \'℃</text>\')');
    L.push('    parts.append(\'<text x="2" y="\' + str(h - 26) + \'" font-size="11">\' + format(lo, ".1f") + \'℃</text>\')');
    L.push('    for values, color, label in series:');
    L.push('        pts = []');
    L.push('        n = len(values)');
    L.push('        for i, v in enumerate(values):');
    L.push('            x = 50 + i * (w - 70) / max(1, n - 1)');
    L.push('            y = 15 + (hi - v) * (h - 60) / (hi - lo)');
    L.push('            pts.append(str(round(x, 1)) + "," + str(round(y, 1)))');
    L.push('        parts.append(\'<polyline fill="none" stroke="\' + color + \'" stroke-width="2" points="\' + " ".join(pts) + \'"/>\')');
    L.push('    if multi:');
    L.push('        parts.append(\'<text x="50" y="\' + str(h - 6) + \'" font-size="11">\' + dates[0][5:] + " 〜 " + dates[-1][5:] + \'</text>\')');
    L.push('    parts.append("</svg>")');
    L.push('    legend = "／".join(\'<span style="color:\' + c + \'">■\' + lb + \'</span>\' for _, c, lb in series)');
    L.push('    return "<p>" + legend + "</p>" + "".join(parts)');
    L.push('');
  }
  if (htmlOut) {
    L.push('# 4) HTMLファイルに出力する');
    L.push('lines = []');
    L.push('lines.append("<!DOCTYPE html>")');
    L.push("lines.append('<html lang=\"ja\">')");
    L.push("lines.append('<head><meta charset=\"utf-8\"><title>' + city_name + 'の天気予報</title></head>')");
    L.push('lines.append("<body>")');
    L.push('lines.append("<h1>" + city_name + " " + str(days) + "日間の天気予報' + (aggregate ? '（集計）' : '') + '</h1>")');
    L.push("lines.append('<table border=\"1\" cellspacing=\"0\" cellpadding=\"6\">')");
    if (aggregate) {
      L.push('lines.append("<tr><th>日付</th><th>天気</th><th>最高気温</th><th>最低気温</th><th>平均湿度</th><th>降水量合計</th></tr>")');
      L.push('for date, d in daily.items():');
      L.push('    main_code = max(set(d["codes"]), key=d["codes"].count)');
      L.push('    weather = weather_dict.get(main_code, "その他")');
      L.push('    avg_h = sum(d["humidity"]) / len(d["humidity"])');
      L.push('    row = "<tr><td>" + date + "</td><td>" + weather + "</td><td>" + str(max(d["temps"])) + "℃</td><td>" + str(min(d["temps"])) + "℃</td><td>" + str(round(avg_h)) + "%</td><td>" + str(round(d["rain"], 1)) + "mm</td></tr>"');
      L.push('    lines.append(row)');
    } else {
      L.push('lines.append("<tr><th>日時</th><th>天気</th><th>気温</th><th>湿度</th><th>降水量</th></tr>")');
      L.push('for i in range(len(times)):');
      L.push('    dt = datetime.fromisoformat(times[i])');
      L.push('    weather = weather_dict.get(codes[i], "その他")');
      L.push('    row = "<tr><td>" + dt.strftime("%m月%d日 %H:%M") + "</td><td>" + weather + "</td><td>" + str(temps[i]) + "℃</td><td>" + str(humidity[i]) + "%</td><td>" + str(rain[i]) + "mm</td></tr>"');
      L.push('    lines.append(row)');
    }
    L.push('lines.append("</table>")');
    if (chartOut) L.push('lines.append(make_temp_chart())');
    L.push('lines.append("</body>")');
    L.push('lines.append("</html>")');
    L.push('html = "\\n".join(lines)');
    L.push('save_file("weather.html", html)');
    L.push('print("HTMLファイル（weather.html）を保存しました")');
    L.push('');
  }
  if (pdfOut) {
    L.push('# PDFファイルに出力する');
    if (chartOut) {
      L.push('pdf_html = "<h1>" + title + "</h1>" + make_temp_chart()');
      L.push('for row in rows:');
      L.push('    pdf_html += "<p>" + row + "</p>"');
      L.push('save_pdf_html("weather.pdf", pdf_html)');
    } else {
      L.push('save_pdf("weather.pdf", title, rows)');
    }
    L.push('print("PDFファイル（weather.pdf）の保存を開始しました")');
    L.push('');
  }
  if (csvOut) {
    L.push('# CSVファイルに出力する');
    L.push('save_csv("weather.csv", header, table)');
    L.push('print("CSVファイル（weather.csv）を保存しました")');
    L.push('');
  }
  if (excelOut) {
    L.push('# Excelファイルに出力する');
    L.push('save_excel("weather.xlsx", [header] + table)');
    L.push('print("Excelファイル（weather.xlsx）を保存しました")');
    L.push('');
  }
  if (txtOut) {
    L.push('# テキストファイルに出力する');
    L.push('save_text("weather.txt", title + "\\n" + "\\n".join(rows))');
    L.push('print("テキストファイル（weather.txt）を保存しました")');
    L.push('');
  }
  if (wordOut) {
    L.push('# Wordファイルに出力する');
    L.push('save_word("weather.docx", title, rows)');
    L.push('print("Wordファイル（weather.docx）を保存しました")');
    L.push('');
  }
  if (chartOut && !htmlOut && !pdfOut) {
    L.push('# グラフをHTMLファイルに出力する');
    L.push('save_file("weather_chart.html", "<h1>" + title + "</h1>" + make_temp_chart())');
    L.push('print("グラフのHTMLファイル（weather_chart.html）を保存しました")');
    L.push('');
  }
  const outs = [];
  if (htmlOut) outs.push('HTML');
  if (txtOut) outs.push('TXT');
  if (pdfOut) outs.push('PDF');
  if (wordOut) outs.push('Word');
  if (csvOut) outs.push('CSV');
  if (excelOut) outs.push('Excel');
  const summary = '天気予報：' + city + '／' + days + '日間／' + (aggregate ? '日ごとの集計あり' : '1時間ごと表示') + (chartOut ? '／グラフ付き' : '') + '／' + (outs.length ? outs.join('・') + 'ファイルに出力' : (chartOut ? 'グラフHTMLに出力' : '画面に表示')) + (fc.found ? '' : '（都市名が読み取れなかったので宇都宮にしました）');
  return { code: L.join('\n'), summary };
}

let genOutOverride = null;

function outFlags(text) {
  if (genOutOverride) return { ...genOutOverride };
  return { html: /html/i.test(text), pdf: /pdf/i.test(text), csv: /csv/i.test(text), excel: /excel|エクセル/i.test(text), txt: /txt|テキスト/i.test(text), word: /ワード|word|docx/i.test(text) };
}

function outsSummary(flags) {
  const o = [];
  if (flags.html) o.push('HTML');
  if (flags.txt) o.push('TXT');
  if (flags.pdf) o.push('PDF');
  if (flags.word) o.push('Word');
  if (flags.csv) o.push('CSV');
  if (flags.excel) o.push('Excel');
  return o.length ? o.join('・') + 'ファイルに出力' : '画面に表示';
}

function genHead(L, text, imports) {
  L.push('# 自動作成されたプログラム');
  L.push('# 概要：' + (text || '（未入力）'));
  for (const imp of imports) L.push(imp);
  L.push('');
}

function pushPrintBlock(L) {
  L.push('print("=" * 60)');
  L.push('print(title)');
  L.push('print("=" * 60)');
  L.push('for row in rows:');
  L.push('    print(row)');
  L.push('');
}

function pushOutputs(L, fname, flags) {
  if (flags.html) {
    L.push('# HTMLファイルに出力する');
    L.push('html_lines = []');
    L.push('html_lines.append("<!DOCTYPE html>")');
    L.push("html_lines.append('<html lang=\"ja\">')");
    L.push("html_lines.append('<head><meta charset=\"utf-8\"><title>' + title + '</title></head>')");
    L.push('html_lines.append("<body>")');
    L.push('html_lines.append("<h1>" + title + "</h1>")');
    L.push('for row in rows:');
    L.push('    html_lines.append("<p>" + row + "</p>")');
    L.push('html_lines.append("</body>")');
    L.push('html_lines.append("</html>")');
    L.push('save_file("' + fname + '.html", "\\n".join(html_lines))');
    L.push('print("HTMLファイル（' + fname + '.html）を保存しました")');
    L.push('');
  }
  if (flags.pdf) {
    L.push('# PDFファイルに出力する');
    L.push('save_pdf("' + fname + '.pdf", title, rows)');
    L.push('print("PDFファイル（' + fname + '.pdf）の保存を開始しました")');
    L.push('');
  }
  if (flags.csv) {
    L.push('# CSVファイルに出力する');
    L.push('save_csv("' + fname + '.csv", header, table)');
    L.push('print("CSVファイル（' + fname + '.csv）を保存しました")');
    L.push('');
  }
  if (flags.excel) {
    L.push('# Excelファイルに出力する');
    L.push('save_excel("' + fname + '.xlsx", [header] + table)');
    L.push('print("Excelファイル（' + fname + '.xlsx）を保存しました")');
    L.push('');
  }
  if (flags.txt) {
    L.push('# テキストファイルに出力する');
    L.push('save_text("' + fname + '.txt", title + "\\n" + "\\n".join(rows))');
    L.push('print("テキストファイル（' + fname + '.txt）を保存しました")');
    L.push('');
  }
  if (flags.word) {
    L.push('# Wordファイルに出力する');
    L.push('save_word("' + fname + '.docx", title, rows)');
    L.push('print("Wordファイル（' + fname + '.docx）を保存しました")');
    L.push('');
  }
}

function extractTopic(text) {
  const q = text.match(/「(.+?)」/);
  if (q) return q[1];
  const m = text.match(/([^\s、。の]+?)(?:とは|について|を調べ|の意味|の本|を検索|の書籍)/);
  if (m) return m[1];
  const t = text.match(/^\s*([^\s、。の]+)/);
  return t ? t[1].replace(/(市|県|町|村)$/, '') : '';
}
const CURR_WORDS = [['ドル', 'USD'], ['ユーロ', 'EUR'], ['ポンド', 'GBP'], ['ウォン', 'KRW'], ['元', 'CNY'], ['円', 'JPY']];

function findCurrencies(text) {
  const found = [];
  for (const [name, code] of CURR_WORDS) {
    const idx = text.indexOf(name);
    if (idx >= 0) found.push({ idx, name, code });
  }
  found.sort((a, b) => a.idx - b.idx);
  const uniq = [];
  for (const f of found) if (!uniq.some(u => u.code === f.code)) uniq.push(f);
  const from = uniq[0] || { name: 'ドル', code: 'USD' };
  const to = uniq.find(f => f.code !== from.code) || (from.code === 'JPY' ? { name: 'ドル', code: 'USD' } : { name: '円', code: 'JPY' });
  return { from, to };
}

function findAmount(text, currName) {
  const m = text.match(new RegExp('([0-9０-９][0-9０-９,，]*)\\s*' + currName));
  if (!m) return null;
  const s = m[1].replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/[,，]/g, '');
  const n = parseFloat(s);
  return isNaN(n) ? null : n;
}

function parsePeriodDays(text) {
  const m = text.match(/([0-9０-９]+|[一二三四五六七八九十]+)\s*(日間|日|週間|か月|ヶ月|年)/);
  if (!m) return { days: 30, label: '30日間' };
  const s = m[1].replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0));
  let n;
  if (/^\d+$/.test(s)) n = parseInt(s, 10);
  else { const kn = kanjiNum(s); n = isNaN(kn) ? 1 : kn; }
  const unit = m[2];
  const mult = unit === '週間' ? 7 : (unit === 'か月' || unit === 'ヶ月') ? 30 : unit === '年' ? 365 : 1;
  return { days: n * mult, label: n + unit };
}

function genZip(text) {
  if (/アメリカ|米国|海外/.test(text)) return genZipUs(text);
  const flags = outFlags(text);
  const zm = text.match(/(\d{3})-?(\d{4})/);
  const L = [];
  genHead(L, text, ['import requests']);
  if (zm) L.push('zipcode = "' + zm[1] + zm[2] + '"');
  else L.push('zipcode = input("郵便番号（7桁、ハイフンなし）を入力してください: ")');
  L.push('data = requests.get("https://zipcloud.ibsnet.co.jp/api/search?zipcode=" + zipcode).json()');
  L.push('title = "郵便番号 " + zipcode + " の住所"');
  L.push('rows = []');
  L.push('header = ["郵便番号", "住所"]');
  L.push('table = []');
  L.push('if data["results"]:');
  L.push('    for r in data["results"]:');
  L.push('        address = r["address1"] + r["address2"] + r["address3"]');
  L.push('        rows.append("住所：" + address)');
  L.push('        table.append([zipcode, address])');
  L.push('else:');
  L.push('    rows.append("見つかりませんでした")');
  L.push('');
  pushPrintBlock(L);
  pushOutputs(L, 'yuubin', flags);
  return { code: L.join('\n'), summary: '郵便番号検索：' + (zm ? zm[1] + zm[2] : '実行時に入力') + '／' + outsSummary(flags) };
}

function genFx(text) {
  const flags = outFlags(text);
  const { from, to } = findCurrencies(text);
  const amount = findAmount(text, from.name);
  const L = [];
  genHead(L, text, ['import requests']);
  L.push('from_name = "' + from.name + '"');
  L.push('to_name = "' + to.name + '"');
  if (amount !== null) L.push('amount = ' + amount);
  else L.push('amount = float(input("金額（" + from_name + "）を入力してください: "))');
  L.push('data = requests.get("https://api.frankfurter.dev/v1/latest?from=' + from.code + '&to=' + to.code + '").json()');
  L.push('rate = data["rates"]["' + to.code + '"]');
  L.push('result = round(amount * rate, 2)');
  L.push('title = "為替レート（" + from_name + " → " + to_name + "）"');
  L.push('rows = []');
  L.push('rows.append("1" + from_name + " = " + str(rate) + to_name + "（" + data["date"] + "時点）")');
  L.push('rows.append(str(amount) + from_name + " = " + str(result) + to_name)');
  L.push('header = ["通貨ペア", "レート", "金額", "換算結果"]');
  L.push('table = [["' + from.code + '→' + to.code + '", rate, amount, result]]');
  L.push('');
  pushPrintBlock(L);
  pushOutputs(L, 'kawase', flags);
  return { code: L.join('\n'), summary: '為替換算：' + from.name + '→' + to.name + '／' + outsSummary(flags) };
}

function genFxHist(text) {
  const flags = outFlags(text);
  if (!genOutOverride && !flags.csv && !flags.excel) flags.csv = true;
  const { from, to } = findCurrencies(text);
  const period = parsePeriodDays(text);
  const L = [];
  genHead(L, text, ['import requests', 'from datetime import datetime, timedelta']);
  L.push('from_name = "' + from.name + '"');
  L.push('to_name = "' + to.name + '"');
  L.push('end = datetime.now()');
  L.push('start = end - timedelta(days=' + period.days + ')');
  L.push('url = "https://api.frankfurter.dev/v1/" + start.strftime("%Y-%m-%d") + ".." + end.strftime("%Y-%m-%d") + "?from=' + from.code + '&to=' + to.code + '"');
  L.push('data = requests.get(url).json()');
  L.push('rates = data["rates"]');
  L.push('title = from_name + to_name + "の為替履歴（' + period.label + '）"');
  L.push('rows = []');
  L.push('header = ["日付", "レート"]');
  L.push('table = []');
  L.push('for date in sorted(rates):');
  L.push('    rate = rates[date]["' + to.code + '"]');
  L.push('    rows.append(date + "  1" + from_name + " = " + str(rate) + to_name)');
  L.push('    table.append([date, rate])');
  L.push('');
  pushPrintBlock(L);
  pushOutputs(L, 'kawase_rireki', flags);
  return { code: L.join('\n'), summary: '為替履歴：' + from.name + to.name + '／' + period.label + '／' + outsSummary(flags) };
}

function genCrypto(text) {
  const flags = outFlags(text);
  const ids = [];
  if (/ビットコイン|BTC/i.test(text)) ids.push('bitcoin');
  if (/イーサリアム|ETH/i.test(text)) ids.push('ethereum');
  if (!ids.length) ids.push('bitcoin');
  const L = [];
  genHead(L, text, ['import requests']);
  L.push('data = requests.get("https://api.coingecko.com/api/v3/simple/price?ids=' + ids.join(',') + '&vs_currencies=jpy,usd").json()');
  L.push('names = {"bitcoin": "ビットコイン", "ethereum": "イーサリアム"}');
  L.push('title = "暗号資産の価格"');
  L.push('rows = []');
  L.push('header = ["通貨", "価格（円）", "価格（ドル）"]');
  L.push('table = []');
  L.push('for coin, prices in data.items():');
  L.push('    rows.append(names.get(coin, coin) + "： " + str(prices["jpy"]) + "円 / " + str(prices["usd"]) + "ドル")');
  L.push('    table.append([names.get(coin, coin), prices["jpy"], prices["usd"]])');
  L.push('');
  pushPrintBlock(L);
  pushOutputs(L, 'crypto', flags);
  return { code: L.join('\n'), summary: '暗号資産：' + ids.join('・') + '／' + outsSummary(flags) };
}

function genHoliday(text) {
  if (findCountry(text)) return genHolidayWorld(text);
  const flags = outFlags(text);
  const ym = text.match(/(\d{4})年/);
  const L = [];
  genHead(L, text, ['import requests', 'from datetime import datetime']);
  if (ym) L.push('year = ' + ym[1]);
  else L.push('year = datetime.now().year');
  L.push('data = requests.get("https://holidays-jp.github.io/api/v1/date.json").json()');
  L.push('title = str(year) + "年の祝日"');
  L.push('rows = []');
  L.push('header = ["日付", "祝日名"]');
  L.push('table = []');
  L.push('for date, name in sorted(data.items()):');
  L.push('    if date.startswith(str(year)):');
  L.push('        rows.append(date + "  " + name)');
  L.push('        table.append([date, name])');
  L.push('rows.append("合計 " + str(len(table)) + "件")');
  L.push('');
  pushPrintBlock(L);
  pushOutputs(L, 'shukujitsu', flags);
  return { code: L.join('\n'), summary: '祝日：' + (ym ? ym[1] + '年' : '今年') + '／' + outsSummary(flags) };
}

function genQuake(text) {
  const flags = outFlags(text);
  const L = [];
  genHead(L, text, ['import requests']);
  L.push('scale_dict = {10: "1", 20: "2", 30: "3", 40: "4", 45: "5弱", 50: "5強", 55: "6弱", 60: "6強", 70: "7"}');
  L.push('data = requests.get("https://api.p2pquake.net/v2/history?codes=551&limit=5").json()');
  L.push('title = "最近の地震情報"');
  L.push('rows = []');
  L.push('header = ["日時", "震源", "最大震度", "マグニチュード"]');
  L.push('table = []');
  L.push('for q in data:');
  L.push('    eq = q["earthquake"]');
  L.push('    hypo = eq["hypocenter"]');
  L.push('    scale = scale_dict.get(eq["maxScale"], "不明")');
  L.push('    rows.append(eq["time"] + "  震源：" + hypo["name"] + "  最大震度：" + scale + "  M" + str(hypo["magnitude"]))');
  L.push('    table.append([eq["time"], hypo["name"], scale, hypo["magnitude"]])');
  L.push('');
  pushPrintBlock(L);
  pushOutputs(L, 'jishin', flags);
  return { code: L.join('\n'), summary: '地震情報：最新5件／' + outsSummary(flags) };
}

function genWiki(text) {
  const flags = outFlags(text);
  const topic = extractTopic(text);
  const L = [];
  genHead(L, text, ['import requests']);
  if (topic) L.push('word = "' + topic + '"');
  else L.push('word = input("調べたい言葉を入力してください: ")');
  L.push('data = requests.get("https://ja.wikipedia.org/api/rest_v1/page/summary/" + word).json()');
  L.push('title = "調べ物：" + data.get("title", word)');
  L.push('rows = [data.get("extract", "説明が見つかりませんでした")]');
  L.push('header = ["タイトル", "説明"]');
  L.push('table = [[data.get("title", word), data.get("extract", "")]]');
  L.push('');
  pushPrintBlock(L);
  pushOutputs(L, 'shirabemono', flags);
  return { code: L.join('\n'), summary: '調べ物：' + (topic || '実行時に入力') + '／' + outsSummary(flags) };
}

function genTime(text) {
  const flags = outFlags(text);
  const L = [];
  genHead(L, text, ['import requests']);
  L.push('data = requests.get("https://timeapi.io/api/Time/current/zone?timeZone=Asia/Tokyo").json()');
  L.push('title = "今の日時（東京）"');
  L.push('rows = []');
  L.push('rows.append(str(data["year"]) + "年" + str(data["month"]) + "月" + str(data["day"]) + "日（" + data["dayOfWeek"] + "）")');
  L.push('time_hms = str(data["hour"]).zfill(2) + ":" + str(data["minute"]).zfill(2) + ":" + str(data["seconds"]).zfill(2)');
  L.push('rows.append("時刻：" + time_hms)');
  L.push('header = ["日付", "時刻"]');
  L.push('table = [[str(data["year"]) + "-" + str(data["month"]) + "-" + str(data["day"]), time_hms]]');
  L.push('');
  pushPrintBlock(L);
  pushOutputs(L, 'jikoku', flags);
  return { code: L.join('\n'), summary: '現在時刻：東京／' + outsSummary(flags) };
}

function genIss(text) {
  const flags = outFlags(text);
  const L = [];
  genHead(L, text, ['import requests']);
  L.push('data = requests.get("https://api.wheretheiss.at/v1/satellites/25544").json()');
  L.push('title = "国際宇宙ステーション（ISS）の今の位置"');
  L.push('rows = []');
  L.push('rows.append("緯度：" + str(round(data["latitude"], 2)))');
  L.push('rows.append("経度：" + str(round(data["longitude"], 2)))');
  L.push('rows.append("高度：" + str(round(data["altitude"])) + " km")');
  L.push('rows.append("速度：" + str(round(data["velocity"])) + " km/h")');
  L.push('header = ["緯度", "経度", "高度(km)", "速度(km/h)"]');
  L.push('table = [[round(data["latitude"], 2), round(data["longitude"], 2), round(data["altitude"]), round(data["velocity"])]]');
  L.push('');
  pushPrintBlock(L);
  pushOutputs(L, 'iss', flags);
  return { code: L.join('\n'), summary: 'ISSの現在位置／' + outsSummary(flags) };
}

function genBook(text) {
  const flags = outFlags(text);
  const topic = extractTopic(text);
  const L = [];
  genHead(L, text, ['import requests']);
  if (topic) L.push('keyword = "' + topic + '"');
  else L.push('keyword = input("検索したい言葉（著者名など）を入力してください: ")');
  L.push('data = requests.get("https://openlibrary.org/search.json?q=" + keyword + "&limit=5").json()');
  L.push('title = "本の検索：「" + keyword + "」（" + str(data["numFound"]) + "件）"');
  L.push('rows = []');
  L.push('header = ["タイトル", "著者", "出版年"]');
  L.push('table = []');
  L.push('for book in data["docs"]:');
  L.push('    t = book.get("title", "（タイトル不明）")');
  L.push('    a = ", ".join(book.get("author_name", ["（著者不明）"]))');
  L.push('    y = book.get("first_publish_year", "不明")');
  L.push('    rows.append("・" + t + " / " + a + " / " + str(y) + "年")');
  L.push('    table.append([t, a, y])');
  L.push('');
  pushPrintBlock(L);
  pushOutputs(L, 'hon', flags);
  return { code: L.join('\n'), summary: '本の検索：' + (topic || '実行時に入力') + '／' + outsSummary(flags) };
}

function genCat(text) {
  const flags = outFlags(text);
  const L = [];
  genHead(L, text, ['import requests']);
  L.push('data = requests.get("https://catfact.ninja/fact").json()');
  L.push('title = "猫の豆知識（英語）"');
  L.push('rows = [data["fact"]]');
  L.push('header = ["豆知識"]');
  L.push('table = [[data["fact"]]]');
  L.push('');
  pushPrintBlock(L);
  pushOutputs(L, 'neko', flags);
  return { code: L.join('\n'), summary: '猫の豆知識／' + outsSummary(flags) };
}

function genDog(text) {
  const flags = outFlags(text);
  const L = [];
  genHead(L, text, ['import requests']);
  L.push('data = requests.get("https://dog.ceo/api/breeds/image/random").json()');
  L.push('title = "犬の画像"');
  L.push('rows = []');
  L.push('rows.append("画像のアドレス：" + data["message"])');
  L.push('rows.append("（アドレスをブラウザで開くと写真が見られます）")');
  L.push('header = ["画像アドレス"]');
  L.push('table = [[data["message"]]]');
  L.push('');
  pushPrintBlock(L);
  pushOutputs(L, 'inu', flags);
  return { code: L.join('\n'), summary: '犬の画像／' + outsSummary(flags) };
}

const STOCK_NAMES = [['エヌビディア', 'NVDA', 'エヌビディア'], ['NVIDIA', 'NVDA', 'エヌビディア'], ['アップル', 'AAPL', 'アップル'], ['マイクロソフト', 'MSFT', 'マイクロソフト'], ['テスラ', 'TSLA', 'テスラ'], ['アマゾン', 'AMZN', 'アマゾン'], ['グーグル', 'GOOGL', 'グーグル'], ['アルファベット', 'GOOGL', 'グーグル'], ['メタ', 'META', 'メタ'], ['トヨタ', '7203.T', 'トヨタ自動車'], ['任天堂', '7974.T', '任天堂'], ['ソニー', '6758.T', 'ソニーグループ'], ['ソフトバンク', '9984.T', 'ソフトバンクグループ'], ['日経平均', '^N225', '日経平均株価'], ['ダウ', '^DJI', 'ダウ平均'], ['ナスダック', '^IXIC', 'ナスダック総合'], ['S&P', '^GSPC', 'S&P500']];

function findStock(text) {
  for (const [word, symbol, name] of STOCK_NAMES) if (text.includes(word)) return { symbol, name };
  const t = text.match(/\b([A-Z]{2,5})\b/);
  if (t && !['PDF', 'CSV', 'HTML', 'ISS', 'BTC', 'ETH', 'USD', 'JPY'].includes(t[1])) return { symbol: t[1], name: t[1] };
  const j = text.match(/(\d{4})/);
  if (j) return { symbol: j[1] + '.T', name: '銘柄コード' + j[1] };
  return null;
}

function findRange(text) {
  const m = text.match(/([0-9０-９]+)\s*(か月|ヶ月|年)/);
  if (m) {
    const n = parseInt(m[1].replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)), 10);
    if (m[2] === '年') return { range: n >= 2 ? '2y' : '1y', label: n + '年' };
    return { range: n <= 1 ? '1mo' : n <= 3 ? '3mo' : n <= 6 ? '6mo' : '1y', label: n + 'か月' };
  }
  if (/1週間|5日/.test(text)) return { range: '5d', label: '5日' };
  return { range: '3mo', label: '3か月' };
}
const JP_CODE_NAMES = { '7203': 'トヨタ自動車', '6758': 'ソニーグループ', '7974': '任天堂', '9984': 'ソフトバンクグループ', '9433': 'KDDI', '8306': '三菱UFJフィナンシャル・グループ', '6501': '日立製作所', '6861': 'キーエンス', '4063': '信越化学工業', '8035': '東京エレクトロン' };

function findSymbols(text) {
  const found = [];
  const add = (symbol, name) => { if (!found.some(f => f.symbol === symbol)) found.push({ symbol, name }); };
  for (const [word, symbol, name] of STOCK_NAMES) if (text.includes(word)) add(symbol, name);
  const norm = text.replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0));
  const scrubbed = norm.replace(/[\d,]+\s*円/g, '').replace(/[\d,]+\s*株/g, '').replace(/\d{4}\s*年/g, '');
  const codes = scrubbed.match(/(?<!\d)\d{4}(?!\d)/g) || [];
  for (const c of codes) add(c + '.T', JP_CODE_NAMES[c] || '銘柄コード' + c);
  const t = text.match(/\b([A-Z]{2,5})\b/);
  if (t && !['PDF', 'CSV', 'HTML', 'ISS', 'BTC', 'ETH', 'USD', 'JPY', 'RSI', 'MACD'].includes(t[1])) add(t[1], t[1]);
  return found.slice(0, 3);
}

function findHolding(text) {
  const norm = text.replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/，/g, ',');
  const sh = norm.match(/([\d,]+)\s*株/);
  const co = norm.match(/(?:取得|買値|購入|平均取得)[^\d]{0,8}([\d,]+)\s*円/) || norm.match(/([\d,]+)\s*円で/);
  if (sh && co) return { shares: parseInt(sh[1].replace(/,/g, ''), 10), cost: parseInt(co[1].replace(/,/g, ''), 10) };
  return null;
}

function genStockTech(text) {
  const flags = outFlags(text);
  const symbols = findSymbols(text);
  const holding = findHolding(text);
  const fr = findRange(text);
  const hasPeriod = /(か月|ヶ月|年|週間|5日)/.test(text);
  const range = hasPeriod ? fr.range : '1y';
  const rangeLabel = hasPeriod ? fr.label : '1年';
  const L = [];
  genHead(L, text, []);
  L.push('title = "株価テクニカル分析"');
  if (symbols.length) {
    L.push('targets = [' + symbols.map(s => '("' + s.symbol + '", "' + s.name + '")').join(', ') + ']');
  } else {
    L.push('code = input("銘柄コード（日本株は4桁、例：7203）を入力してください：").strip()');
    L.push('symbol = code + ".T" if code.isdigit() else code.upper()');
    L.push('targets = [(symbol, symbol)]');
  }
  L.push('holding = ' + (holding && symbols.length ? '("' + symbols[0].symbol + '", ' + holding.shares + ', ' + holding.cost + ')' : 'None') + '  # 保有株（コード, 株数, 取得価格）');
  L.push('from datetime import date');
  L.push('today = date.today().isoformat()');
  L.push('');
  L.push('def sma(values, n):');
  L.push('    if len(values) < n:');
  L.push('        return None');
  L.push('    return sum(values[-n:]) / n');
  L.push('');
  L.push('def rsi_calc(values, n=14):');
  L.push('    gains = []');
  L.push('    losses = []');
  L.push('    for i in range(len(values) - n, len(values)):');
  L.push('        diff = values[i] - values[i - 1]');
  L.push('        gains.append(max(diff, 0))');
  L.push('        losses.append(max(-diff, 0))');
  L.push('    avg_gain = sum(gains) / n');
  L.push('    avg_loss = sum(losses) / n');
  L.push('    if avg_loss == 0:');
  L.push('        return 100.0');
  L.push('    return 100 - 100 / (1 + avg_gain / avg_loss)');
  L.push('');
  L.push('def ema_series(values, n):');
  L.push('    if len(values) < n:');
  L.push('        return []');
  L.push('    k = 2 / (n + 1)');
  L.push('    out = [sum(values[:n]) / n]');
  L.push('    for v in values[n:]:');
  L.push('        out.append(v * k + out[-1] * (1 - k))');
  L.push('    return out');
  L.push('');
  L.push('async def analyze(symbol, name):');
  L.push('    url = "https://proxy.cors.dev/https://query1.finance.yahoo.com/v8/finance/chart/" + symbol + "?range=' + range + '&interval=1d"');
  L.push('    try:');
  L.push('        data = await api_get(url)');
  L.push('    except Exception:');
  L.push('        print(name + "（" + symbol + "）：データを取得できませんでした")');
  L.push('        return None');
  L.push('    chart = data.get("chart") or {}');
  L.push('    result = chart.get("result")');
  L.push('    if chart.get("error") or not result:');
  L.push('        print(name + "（" + symbol + "）：銘柄が見つかりませんでした")');
  L.push('        return None');
  L.push('    quote = result[0]["indicators"]["quote"][0]');
  L.push('    closes = [c for c in quote["close"] if c is not None]');
  L.push('    volumes = [v for v in quote["volume"] if v is not None]');
  L.push('    if len(closes) < 30:');
  L.push('        print(name + "（" + symbol + "）：データが不足しています")');
  L.push('        return None');
  L.push('    price = closes[-1]');
  L.push('    ma5 = sma(closes, 5)');
  L.push('    ma25 = sma(closes, 25)');
  L.push('    ma75 = sma(closes, 75)');
  L.push('    rsi14 = rsi_calc(closes)');
  L.push('    change25 = (closes[-1] / closes[-26] - 1) * 100 if len(closes) >= 26 else 0');
  L.push('    vol_avg = sum(volumes[-25:]) / 25 if len(volumes) >= 25 else 0');
  L.push('    vol_ratio = volumes[-1] / vol_avg if vol_avg else 0');
  L.push('    cross = ""');
  L.push('    if len(closes) >= 26:');
  L.push('        prev5 = sum(closes[-6:-1]) / 5');
  L.push('        prev25 = sum(closes[-26:-1]) / 25');
  L.push('        if prev5 <= prev25 and ma5 > ma25:');
  L.push('            cross = "ゴールデンクロス発生！"');
  L.push('        elif prev5 >= prev25 and ma5 < ma25:');
  L.push('            cross = "デッドクロス発生"');
  L.push('    macd_now = None');
  L.push('    signal_now = None');
  L.push('    hist_now = None');
  L.push('    macd_cross = ""');
  L.push('    if len(closes) >= 35:');
  L.push('        ema12 = ema_series(closes, 12)');
  L.push('        ema26 = ema_series(closes, 26)');
  L.push('        macd_line = [ema12[j + 14] - ema26[j] for j in range(len(ema26))]');
  L.push('        signal_line = ema_series(macd_line, 9)');
  L.push('        macd_now = macd_line[-1]');
  L.push('        signal_now = signal_line[-1]');
  L.push('        hist_now = macd_now - signal_now');
  L.push('        if macd_line[-2] <= signal_line[-2] and macd_now > signal_now:');
  L.push('            macd_cross = "ゴールデンクロス"');
  L.push('        elif macd_line[-2] >= signal_line[-2] and macd_now < signal_now:');
  L.push('            macd_cross = "デッドクロス"');
  L.push('    bb_upper = None');
  L.push('    bb_lower = None');
  L.push('    bb_pos = ""');
  L.push('    if len(closes) >= 25 and ma25:');
  L.push('        window25 = closes[-25:]');
  L.push('        mean25 = sum(window25) / 25');
  L.push('        sd25 = (sum((v - mean25) ** 2 for v in window25) / 25) ** 0.5');
  L.push('        bb_upper = mean25 + 2 * sd25');
  L.push('        bb_lower = mean25 - 2 * sd25');
  L.push('        if price > bb_upper:');
  L.push('            bb_pos = "上限超え"');
  L.push('        elif price < bb_lower:');
  L.push('            bb_pos = "下限割れ"');
  L.push('        else:');
  L.push('            bb_pos = "バンド内"');
  L.push('    score = 0');
  L.push('    reasons = []');
  L.push('    if price > ma25:');
  L.push('        score += 1');
  L.push('        reasons.append("株価が25日線の上（上昇基調）")');
  L.push('    else:');
  L.push('        score -= 1');
  L.push('        reasons.append("株価が25日線の下（弱い基調）")');
  L.push('    if ma5 > ma25:');
  L.push('        score += 1');
  L.push('        reasons.append("5日線が25日線の上")');
  L.push('    if rsi14 >= 70:');
  L.push('        score -= 1');
  L.push('        reasons.append("RSI70以上で買われすぎ気味")');
  L.push('    elif rsi14 <= 30:');
  L.push('        score += 1');
  L.push('        reasons.append("RSI30以下で売られすぎ（反発に注意）")');
  L.push('    if change25 > 5:');
  L.push('        score += 1');
  L.push('        reasons.append("25日で5%以上上昇")');
  L.push('    elif change25 < -5:');
  L.push('        score -= 1');
  L.push('        reasons.append("25日で5%以上下落")');
  L.push('    if cross.startswith("ゴールデン"):');
  L.push('        score += 2');
  L.push('    if macd_cross == "ゴールデンクロス":');
  L.push('        score += 1');
  L.push('        reasons.append("MACDがシグナルを上抜け（買いサイン）")');
  L.push('    elif macd_cross == "デッドクロス":');
  L.push('        score -= 1');
  L.push('        reasons.append("MACDがシグナルを下抜け（売りサイン）")');
  L.push('    if bb_pos == "上限超え":');
  L.push('        score -= 1');
  L.push('        reasons.append("ボリンジャーバンド上限超えで過熱気味")');
  L.push('    elif bb_pos == "下限割れ":');
  L.push('        score += 1');
  L.push('        reasons.append("ボリンジャーバンド下限割れで売られすぎ")');
  L.push('    if score >= 3:');
  L.push('        judge = "強い上昇傾向"');
  L.push('    elif score >= 1:');
  L.push('        judge = "やや強気"');
  L.push('    elif score <= -3:');
  L.push('        judge = "強い下落傾向"');
  L.push('    elif score <= -1:');
  L.push('        judge = "やや弱気"');
  L.push('    else:');
  L.push('        judge = "方向感なし（様子見）"');
  L.push('    unit = "円" if symbol.endswith(".T") else "ドル"');
  L.push('    print("=" * 60)');
  L.push('    print(name + "（" + symbol + "）")');
  L.push('    print("現在値：" + format(price, ",.0f") + " " + unit + "（" + str(len(closes)) + "日分）")');
  L.push('    print("移動平均： 5日 " + format(ma5, ",.0f") + " ／ 25日 " + format(ma25, ",.0f") + " ／ 75日 " + (format(ma75, ",.0f") if ma75 else "データ不足"))');
  L.push('    print("RSI(14)：" + format(rsi14, ".1f"))');
  L.push('    print("25日騰落率：" + format(change25, "+.1f") + "%")');
  L.push('    print("出来高（直近／25日平均）：" + format(vol_ratio, ".2f") + " 倍")');
  L.push('    if macd_now is not None:');
  L.push('        print("MACD：" + format(macd_now, ",.1f") + "／シグナル " + format(signal_now, ",.1f") + "／ヒストグラム " + format(hist_now, "+,.1f") + ("（" + macd_cross + "）" if macd_cross else ""))');
  L.push('    if bb_upper is not None:');
  L.push('        print("ボリンジャーバンド（25日・±2σ）： 上限 " + format(bb_upper, ",.0f") + " ／ 下限 " + format(bb_lower, ",.0f") + "（現在値は" + bb_pos + "）")');
  L.push('    if cross:');
  L.push('        print(cross)');
  L.push('    for r in reasons:');
  L.push('        print("・" + r)');
  L.push('    print("総合判定：" + judge + "（スコア " + str(score) + "）")');
  L.push('    if holding and holding[0] == symbol:');
  L.push('        pnl = (price - holding[2]) * holding[1]');
  L.push('        rate = (price / holding[2] - 1) * 100');
  L.push('        print("保有：" + format(holding[1], ",") + "株／取得 " + format(holding[2], ",") + " " + unit + " → 評価損益 " + format(pnl, "+,.0f") + " " + unit + "（" + format(rate, "+.1f") + "%）")');
  L.push('    return {"name": name, "symbol": symbol, "price": price, "ma5": ma5, "ma25": ma25, "ma75": ma75, "rsi": rsi14, "change": change25, "vol": vol_ratio, "macd": macd_now, "bb": bb_pos, "score": score, "judge": judge}');
  L.push('');
  L.push('print(title + "（期間：' + rangeLabel + '）")');
  L.push('results = []');
  L.push('for symbol, name in targets:');
  L.push('    r = await analyze(symbol, name)');
  L.push('    if r:');
  L.push('        results.append(r)');
  L.push('');
  L.push('if len(results) >= 2:');
  L.push('    print("=" * 60)');
  L.push('    print("ランキング（スコア順）")');
  L.push('    ranked = sorted(results, key=lambda x: x["score"], reverse=True)');
  L.push('    for i, r in enumerate(ranked, 1):');
  L.push('        print(str(i) + "位 " + r["name"] + "：スコア " + str(r["score"]) + "／" + r["judge"] + "／RSI " + format(r["rsi"], ".1f") + "／25日 " + format(r["change"], "+.1f") + "%")');
  L.push('print("※この判定は学習用の簡易スコアです。投資判断は自己責任でお願いします")');
  L.push('');
  L.push('header = ["日付", "銘柄", "コード", "現在値", "MA5", "MA25", "MA75", "RSI", "25日騰落率%", "出来高倍率", "MACD", "BB位置", "スコア", "判定"]');
  L.push('table = []');
  L.push('rows = []');
  L.push('for r in results:');
  L.push('    table.append([today, r["name"], r["symbol"], round(r["price"]), round(r["ma5"]), round(r["ma25"]), round(r["ma75"]) if r["ma75"] else "", round(r["rsi"], 1), round(r["change"], 1), round(r["vol"], 2), round(r["macd"], 1) if r["macd"] is not None else "", r["bb"], r["score"], r["judge"]])');
  L.push('    rows.append(r["name"] + "（" + r["symbol"] + "）：現在値 " + format(r["price"], ",.0f") + "／RSI " + format(r["rsi"], ".1f") + "／25日 " + format(r["change"], "+.1f") + "%／スコア " + str(r["score"]) + "／" + r["judge"])');
  if (flags.csv) {
    L.push('');
    L.push('# 履歴用CSV（日付入りのファイル名で保存されます。保存先フォルダを指定しておくと、そこに貯められます）');
    L.push('save_csv("stock_tech_" + today.replace("-", "") + ".csv", header, table)');
    L.push('print("履歴CSV（stock_tech_" + today.replace("-", "") + ".csv）を保存しました")');
  }
  pushOutputs(L, 'stock_tech', { ...flags, csv: false });
  const names = symbols.length ? symbols.map(s => s.name).join('・') : '実行時にコード入力';
  return { code: L.join('\n'), summary: '株価テクニカル分析：' + names + '／' + rangeLabel + (holding ? '／保有株損益つき' : '') + '／' + outsSummary(flags) };
}

function genStock(text) {
  const flags = outFlags(text);
  const st = findStock(text);
  const rg = findRange(text);
  const L = [];
  genHead(L, text, ['from datetime import datetime']);
  if (st) {
    L.push('symbol = "' + st.symbol + '"');
    L.push('stock_name = "' + st.name + '"');
  } else {
    L.push('symbol = input("銘柄コードを入力してください（例：NVDA、7203.T）: ")');
    L.push('stock_name = symbol');
  }
  L.push('yahoo = "https://query1.finance.yahoo.com/v8/finance/chart/" + symbol + "?range=' + rg.range + '&interval=1d"');
  L.push('# Yahoo FinanceはCORS制限があるため、CORS対応中継サーバーを経由します');
  L.push('# 中継サーバー：proxy.cors.dev（公開サービスのため、停止・制限される場合があります）');
  L.push('url = "https://proxy.cors.dev/" + yahoo');
  L.push('try:');
  L.push('    data = await api_get(url)');
  L.push('except Exception as e:');
  L.push('    raise RuntimeError("Yahoo Financeの株価データを取得できませんでした。通信制限または中継サーバーの問題の可能性があります。詳細：" + str(e))');
  L.push('if not isinstance(data, dict) or "chart" not in data:');
  L.push('    raise RuntimeError("株価データの形式が正しくありません。中継サーバーの応答を確認してください。")');
  L.push('chart = data["chart"]');
  L.push('if chart.get("error") is not None:');
  L.push('    raise RuntimeError("Yahoo Financeからエラーが返されました：" + str(chart["error"]))');
  L.push('if not chart.get("result"):');
  L.push('    raise RuntimeError("株価データがありません。銘柄コードを確認してください。")');
  L.push('result = chart["result"][0]');
  L.push('meta = result["meta"]');
  L.push('quote = result["indicators"]["quote"][0]');
  L.push('stamps = result.get("timestamp", [])');
  L.push('');
  L.push('# 日付と価格の組を作る（休場日などの空データは除く）');
  L.push('days = []');
  L.push('for i in range(len(stamps)):');
  L.push('    if quote["close"][i] is not None:');
  L.push('        date = datetime.fromtimestamp(stamps[i]).strftime("%Y-%m-%d")');
  L.push('        days.append([date, quote["open"][i], quote["high"][i], quote["low"][i], quote["close"][i], quote["volume"][i]])');
  L.push('');
  L.push('if not days:');
  L.push('    raise RuntimeError("有効な株価データがありません。休場日または銘柄コードを確認してください。")');
  L.push('closes = [d[4] for d in days]');
  L.push('last = days[-1]');
  L.push('if len(days) >= 2:');
  L.push('    prev = days[-2]');
  L.push('    diff = round(last[4] - prev[4], 2)');
  L.push('else:');
  L.push('    diff = 0');
  L.push('title = stock_name + "（" + symbol + "）株価情報"');
  L.push('rows = []');
  L.push('rows.append("現在値：" + str(last[4]) + " " + meta["currency"] + "（" + last[0] + "）")');
  L.push('rows.append("前日比：" + str(diff) + "（比較データがない場合は0）")');
  L.push('rows.append("期間（' + rg.label + '）の最高値：" + str(max(closes)) + "／最安値：" + str(min(closes)))');
  L.push('rows.append("")');
  L.push('rows.append("最近10日間：")');
  L.push('for d in days[-10:]:');
  L.push('    rows.append(d[0] + "  終値 " + str(round(d[4], 2)) + "  高値 " + str(round(d[2], 2)) + "  安値 " + str(round(d[3], 2)) + "  出来高 " + str(d[5]))');
  L.push('header = ["日付", "始値", "高値", "安値", "終値", "出来高"]');
  L.push('table = days');
  L.push('');
  pushPrintBlock(L);
  if (flags.html || flags.pdf) {
    L.push('# チャート（線グラフ）を作る');
    L.push('def make_chart(days):');
    L.push('    w = 720');
    L.push('    h = 240');
    L.push('    values = [d[4] for d in days]');
    L.push('    lo = min(values)');
    L.push('    hi = max(values)');
    L.push('    if hi == lo:');
    L.push('        hi = lo + 1');
    L.push('    pts = []');
    L.push('    for i, v in enumerate(values):');
    L.push('        x = 50 + i * (w - 70) / max(1, len(values) - 1)');
    L.push('        y = 15 + (hi - v) * (h - 60) / (hi - lo)');
    L.push('        pts.append(str(round(x, 1)) + "," + str(round(y, 1)))');
    L.push('    line = \'<polyline fill="none" stroke="#1565c0" stroke-width="2" points="\' + " ".join(pts) + \'"/>\'');
    L.push('    label_hi = \'<text x="2" y="20" font-size="11">\' + str(round(hi, 2)) + \'</text>\'');
    L.push('    label_lo = \'<text x="2" y="\' + str(h - 32) + \'" font-size="11">\' + str(round(lo, 2)) + \'</text>\'');
    L.push('    return \'<svg width="\' + str(w) + \'" height="\' + str(h) + \'" xmlns="http://www.w3.org/2000/svg" style="background:#fafafa;border:1px solid #ccc;">\' + label_hi + label_lo + line + \'</svg>\'');
    L.push('');
    L.push('chart_html = "<h1>" + title + "</h1>" + make_chart(days)');
    L.push('for row in rows:');
    L.push('    if row:');
    L.push('        chart_html += "<p>" + row + "</p>"');
    if (flags.html) {
      L.push('save_file("stock.html", chart_html)');
      L.push('print("HTMLファイル（stock.html）を保存しました")');
    }
    if (flags.pdf) {
      L.push('save_pdf_html("stock.pdf", chart_html)');
      L.push('print("PDFファイル（stock.pdf）の保存を開始しました")');
    }
    L.push('');
  }
  if (flags.csv) {
    L.push('# CSVファイルに出力する');
    L.push('save_csv("stock.csv", header, table)');
    L.push('print("CSVファイル（stock.csv）を保存しました")');
    L.push('');
  }
  if (flags.excel) {
    L.push('# Excelファイルに出力する');
    L.push('save_excel("stock.xlsx", [header] + table)');
    L.push('print("Excelファイル（stock.xlsx）を保存しました")');
    L.push('');
  }
  if (flags.txt) {
    L.push('# テキストファイルに出力する');
    L.push('save_text("stock.txt", title + "\\n" + "\\n".join(rows))');
    L.push('print("テキストファイル（stock.txt）を保存しました")');
    L.push('');
  }
  if (flags.word) {
    L.push('# Wordファイルに出力する');
    L.push('save_word("stock.docx", title, rows)');
    L.push('print("Wordファイル（stock.docx）を保存しました")');
    L.push('');
  }
  return { code: L.join('\n'), summary: '証券情報：' + (st ? st.name + '（' + st.symbol + '）' : '実行時に銘柄入力') + '／' + rg.label + '／' + outsSummary(flags) };
}

const POKE_JP = [['ピカチュウ', 'pikachu'], ['イーブイ', 'eevee'], ['カビゴン', 'snorlax'], ['リザードン', 'charizard'], ['フシギダネ', 'bulbasaur'], ['ゼニガメ', 'squirtle'], ['ヒトカゲ', 'charmander'], ['ミュウツー', 'mewtwo'], ['ミュウ', 'mew'], ['ゲンガー', 'gengar'], ['カイリュー', 'dragonite'], ['ルカリオ', 'lucario'], ['ニンフィア', 'sylveon'], ['ガブリアス', 'garchomp'], ['メタモン', 'ditto'], ['コイキング', 'magikarp'], ['プリン', 'jigglypuff'], ['ニャース', 'meowth'], ['ロコン', 'vulpix'], ['ポニータ', 'ponyta']];

function genPokemon(text) {
  const flags = outFlags(text);
  let en = null, jp = null;
  for (const [j, e] of POKE_JP) if (text.includes(j)) { jp = j; en = e; break; }
  if (!en) { const m = text.match(/[a-zA-Z]{3,}/); if (m) en = m[0].toLowerCase(); }
  const L = [];
  genHead(L, text, ['import requests']);
  if (en) L.push('poke_name = "' + en + '"');
  else L.push('poke_name = input("ポケモンの名前（英語で、例：pikachu）を入力してください：").strip().lower()');
  L.push('url = "https://pokeapi.co/api/v2/pokemon/" + poke_name');
  L.push('res = requests.get(url)');
  L.push('if res.status_code != 200:');
  L.push('    raise RuntimeError("ポケモンが見つかりませんでした（英語名で指定してください）")');
  L.push('data = res.json()');
  L.push('title = "ポケモン：" + data["name"]');
  L.push('rows = []');
  L.push('rows.append("名前：" + data["name"])');
  L.push('rows.append("高さ：" + format(data["height"] / 10, ".1f") + " m")');
  L.push('rows.append("重さ：" + format(data["weight"] / 10, ".1f") + " kg")');
  L.push('rows.append("タイプ：" + "、".join(t["type"]["name"] for t in data["types"]))');
  L.push('rows.append("特性：" + "、".join(a["ability"]["name"] for a in data["abilities"]))');
  L.push('rows.append("基礎経験値：" + str(data["base_experience"]))');
  L.push('header = ["項目", "内容"]');
  L.push('table = [[r.split("：", 1)[0], r.split("：", 1)[1]] for r in rows]');
  L.push('');
  pushPrintBlock(L);
  pushOutputs(L, 'pokemon', flags);
  return { code: L.join('\n'), summary: 'ポケモン：' + (jp || en || '実行時に名前入力') + '／' + outsSummary(flags) };
}

function genAnime(text) {
  const flags = outFlags(text);
  const q = text.replace(/アニメ/g, '').replace(/を検索|検索|調べて|教えて/g, '').replace(/(してください|してほしい|して下さい|して)$/, '').replace(/[。\s]+$/, '').replace(/の$/, '').replace(/を$/, '').trim();
  const L = [];
  genHead(L, text, ['import requests', 'import urllib.parse']);
  if (q) L.push('query = ' + JSON.stringify(q));
  else L.push('query = input("アニメのタイトルを入力してください：")');
  L.push('url = "https://api.jikan.moe/v4/anime?limit=5&order_by=score&sort=desc&q=" + urllib.parse.quote(query)');
  L.push('data = requests.get(url).json()');
  L.push('items = data.get("data", [])');
  L.push('if not items:');
  L.push('    raise RuntimeError("アニメが見つかりませんでした")');
  L.push('title = "アニメ検索：" + query');
  L.push('rows = []');
  L.push('header = ["タイトル", "スコア", "話数", "年"]');
  L.push('table = []');
  L.push('for a in items:');
  L.push('    t = a.get("title_japanese") or a.get("title")');
  L.push('    rows.append(t + "（スコア：" + str(a.get("score")) + "／話数：" + str(a.get("episodes")) + "／" + str(a.get("year")) + "年）")');
  L.push('    table.append([t, str(a.get("score")), str(a.get("episodes")), str(a.get("year"))])');
  L.push('');
  pushPrintBlock(L);
  pushOutputs(L, 'anime', flags);
  return { code: L.join('\n'), summary: 'アニメ検索：' + (q || '実行時にタイトル入力') + '／' + outsSummary(flags) };
}
const MEAL_JP = [['チキン', 'chicken'], ['ビーフ', 'beef'], ['ポーク', 'pork'], ['カレー', 'curry'], ['パスタ', 'pasta'], ['ピザ', 'pizza'], ['ケーキ', 'cake'], ['スープ', 'soup'], ['サラダ', 'salad'], ['ハンバーガー', 'burger'], ['エビ', 'shrimp']];

function genRecipe(text) {
  const flags = outFlags(text);
  let en = null, jp = null;
  for (const [j, e] of MEAL_JP) if (text.includes(j)) { jp = j; en = e; break; }
  if (!en) { const m = text.match(/[a-zA-Z]{3,}/); if (m) en = m[0].toLowerCase(); }
  const L = [];
  genHead(L, text, ['import requests']);
  if (en) L.push('word = "' + en + '"');
  else L.push('word = input("レシピのキーワード（英語で、例：chicken）を入力してください：").strip()');
  L.push('url = "https://www.themealdb.com/api/json/v1/1/search.php?s=" + word');
  L.push('data = requests.get(url).json()');
  L.push('meals = data.get("meals")');
  L.push('if not meals:');
  L.push('    raise RuntimeError("レシピが見つかりませんでした（英語のキーワードで試してください）")');
  L.push('title = "レシピ検索：" + word');
  L.push('rows = []');
  L.push('header = ["料理名", "カテゴリ", "地域", "材料"]');
  L.push('table = []');
  L.push('for m in meals[:5]:');
  L.push('    ings = []');
  L.push('    for i in range(1, 21):');
  L.push('        ing = m.get("strIngredient" + str(i))');
  L.push('        if ing:');
  L.push('            ings.append(ing)');
  L.push('    rows.append(m["strMeal"] + "（" + m["strCategory"] + "／" + m["strArea"] + "）材料：" + "、".join(ings))');
  L.push('    table.append([m["strMeal"], m["strCategory"], m["strArea"], "、".join(ings)])');
  L.push('');
  pushPrintBlock(L);
  pushOutputs(L, 'recipe', flags);
  return { code: L.join('\n'), summary: 'レシピ検索：' + (jp || en || '実行時にキーワード入力') + '／' + outsSummary(flags) };
}

function genDict(text) {
  const flags = outFlags(text);
  const m = text.match(/[a-zA-Z]{2,}/);
  const word = m ? m[0].toLowerCase() : null;
  const L = [];
  genHead(L, text, ['import requests']);
  if (word) L.push('word = "' + word + '"');
  else L.push('word = input("英単語を入力してください：").strip().lower()');
  L.push('url = "https://api.dictionaryapi.dev/api/v2/entries/en/" + word');
  L.push('res = requests.get(url)');
  L.push('if res.status_code != 200:');
  L.push('    raise RuntimeError("単語が見つかりませんでした")');
  L.push('data = res.json()[0]');
  L.push('title = "英単語：" + data["word"]');
  L.push('rows = []');
  L.push('if data.get("phonetic"):');
  L.push('    rows.append("発音：" + data["phonetic"])');
  L.push('for meaning in data["meanings"]:');
  L.push('    for dfn in meaning["definitions"][:3]:');
  L.push('        rows.append(meaning["partOfSpeech"] + "：" + dfn["definition"])');
  L.push('header = ["項目", "内容"]');
  L.push('table = [[r.split("：", 1)[0], r.split("：", 1)[1]] if "：" in r else ["意味", r] for r in rows]');
  L.push('');
  pushPrintBlock(L);
  pushOutputs(L, 'dict', flags);
  return { code: L.join('\n'), summary: '英単語：' + (word || '実行時に入力') + '／' + outsSummary(flags) };
}

function genNameGuess(text) {
  const flags = outFlags(text);
  const m = text.match(/[a-zA-Z]{2,}/);
  const name = m ? m[0].toLowerCase() : null;
  const L = [];
  genHead(L, text, ['import requests']);
  if (name) L.push('name = "' + name + '"');
  else L.push('name = input("名前（ローマ字で、例：taro）を入力してください：").strip().lower()');
  L.push('age_data = requests.get("https://api.agify.io?name=" + name).json()');
  L.push('gen_data = requests.get("https://api.genderize.io?name=" + name).json()');
  L.push('title = "名前からの推定：" + name + "（統計による目安です）"');
  L.push('rows = []');
  L.push('rows.append("推定年齢：" + str(age_data.get("age")) + "歳（もとにしたデータ " + str(age_data.get("count")) + " 件）")');
  L.push('g = gen_data.get("gender")');
  L.push('p = gen_data.get("probability") or 0');
  L.push('rows.append("推定性別：" + ("男性" if g == "male" else "女性" if g == "female" else "不明") + "（確率 " + format(p * 100, ".0f") + "%）")');
  L.push('header = ["項目", "内容"]');
  L.push('table = [[r.split("：", 1)[0], r.split("：", 1)[1]] for r in rows]');
  L.push('');
  pushPrintBlock(L);
  pushOutputs(L, 'nameguess', flags);
  return { code: L.join('\n'), summary: '名前推定：' + (name || '実行時に入力') + '／' + outsSummary(flags) };
}
const COUNTRY_JP = [['アメリカ', 'US', 'アメリカ'], ['米国', 'US', 'アメリカ'], ['イギリス', 'GB', 'イギリス'], ['韓国', 'KR', '韓国'], ['中国', 'CN', '中国'], ['フランス', 'FR', 'フランス'], ['ドイツ', 'DE', 'ドイツ'], ['イタリア', 'IT', 'イタリア'], ['スペイン', 'ES', 'スペイン'], ['カナダ', 'CA', 'カナダ'], ['オーストラリア', 'AU', 'オーストラリア'], ['インド', 'IN', 'インド'], ['ブラジル', 'BR', 'ブラジル'], ['台湾', 'TW', '台湾'], ['タイ', 'TH', 'タイ'], ['ベトナム', 'VN', 'ベトナム'], ['インドネシア', 'ID', 'インドネシア'], ['フィリピン', 'PH', 'フィリピン'], ['シンガポール', 'SG', 'シンガポール'], ['ニュージーランド', 'NZ', 'ニュージーランド'], ['ロシア', 'RU', 'ロシア']];

function findCountry(text) { for (const [w, code, name] of COUNTRY_JP) if (text.includes(w)) return { code, name }; return null; }

function genHolidayWorld(text) {
  const c = findCountry(text);
  const flags = outFlags(text);
  const ym = text.match(/(\d{4})年/);
  const L = [];
  genHead(L, text, ['import requests', 'from datetime import datetime']);
  L.push('country = "' + c.name + '"');
  L.push('code = "' + c.code + '"');
  if (ym) L.push('year = ' + ym[1]);
  else L.push('year = datetime.now().year');
  L.push('url = "https://date.nager.at/api/v3/publicholidays/" + str(year) + "/" + code');
  L.push('data = requests.get(url).json()');
  L.push('title = country + "の祝日（" + str(year) + "年）"');
  L.push('rows = []');
  L.push('header = ["日付", "現地名", "英語名"]');
  L.push('table = []');
  L.push('for h in data:');
  L.push('    rows.append(h["date"] + "：" + h["localName"] + "（" + h["name"] + "）")');
  L.push('    table.append([h["date"], h["localName"], h["name"]])');
  L.push('');
  pushPrintBlock(L);
  pushOutputs(L, 'holidays_world', flags);
  return { code: L.join('\n'), summary: '世界の祝日：' + c.name + '／' + (ym ? ym[1] + '年' : '今年') + '／' + outsSummary(flags) };
}

function genZipUs(text) {
  const flags = outFlags(text);
  const zm = text.match(/\d{5}/);
  const L = [];
  genHead(L, text, ['import requests']);
  if (zm) L.push('zip_code = "' + zm[0] + '"');
  else L.push('zip_code = input("アメリカの郵便番号（5桁）を入力してください：").strip()');
  L.push('url = "https://api.zippopotam.us/us/" + zip_code');
  L.push('res = requests.get(url)');
  L.push('if res.status_code != 200:');
  L.push('    raise RuntimeError("郵便番号が見つかりませんでした")');
  L.push('data = res.json()');
  L.push('place = data["places"][0]');
  L.push('title = "アメリカの郵便番号：" + zip_code');
  L.push('rows = []');
  L.push('rows.append("国：" + data["country"])');
  L.push('rows.append("州：" + place["state"])');
  L.push('rows.append("都市：" + place["place name"])');
  L.push('rows.append("緯度：" + place["latitude"] + "／経度：" + place["longitude"])');
  L.push('header = ["項目", "内容"]');
  L.push('table = [[r.split("：", 1)[0], r.split("：", 1)[1]] for r in rows]');
  L.push('');
  pushPrintBlock(L);
  pushOutputs(L, 'zip_us', flags);
  return { code: L.join('\n'), summary: '郵便番号（米国）：' + (zm ? zm[0] : '実行時に入力') + '／' + outsSummary(flags) };
}

function genQr(text) {
  const flags = outFlags(text);
  const um = text.match(/https?:\/\/[^\s、。]+/);
  let data = um ? um[0] : '';
  if (!data) {
    const t = text.replace(/QRコード|QR|ＱＲ|作って|作成|生成|にして/g, '').trim();
    if (t && t.length <= 60) data = t;
  }
  const L = [];
  genHead(L, text, ['import urllib.parse']);
  if (data) L.push('data_text = ' + JSON.stringify(data));
  else L.push('data_text = input("QRコードにする文字列やURLを入力してください：")');
  L.push('img_url = "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=" + urllib.parse.quote(data_text)');
  L.push('title = "QRコード"');
  L.push('rows = ["内容：" + data_text, "画像URL：" + img_url]');
  L.push('header = ["項目", "内容"]');
  L.push('table = [[r.split("：", 1)[0], r.split("：", 1)[1]] for r in rows]');
  L.push('');
  pushPrintBlock(L);
  L.push('# QRコードの画像ページを保存する');
  L.push('save_file("qr.html", "<h1>QRコード</h1><p>" + data_text + "</p><img src=\'" + img_url + "\' alt=\'QRコード\'>")');
  L.push('print("QRコードのHTMLファイル（qr.html）を保存しました")');
  L.push('');
  pushOutputs(L, 'qr', flags);
  return { code: L.join('\n'), summary: 'QRコード：' + (data || '実行時に入力') + '／QR画像HTMLに保存' + (outsSummary(flags) === '画面に表示' ? '' : '＋' + outsSummary(flags)) };
}

function genRandomUser(text) {
  const flags = outFlags(text);
  const L = [];
  genHead(L, text, ['import requests']);
  L.push('url = "https://randomuser.me/api/?results=5"');
  L.push('data = requests.get(url).json()');
  L.push('title = "仮の人物データ（架空のサンプルです）"');
  L.push('rows = []');
  L.push('header = ["名前", "年齢", "国", "メール"]');
  L.push('table = []');
  L.push('for p in data["results"]:');
  L.push('    full = p["name"]["first"] + " " + p["name"]["last"]');
  L.push('    rows.append(full + "（" + str(p["dob"]["age"]) + "歳／" + p["location"]["country"] + "）メール：" + p["email"])');
  L.push('    table.append([full, str(p["dob"]["age"]), p["location"]["country"], p["email"]])');
  L.push('');
  pushPrintBlock(L);
  pushOutputs(L, 'random_user', flags);
  return { code: L.join('\n'), summary: '仮の人物データ：5人分／' + outsSummary(flags) };
}

function genReverseGeo(text) {
  const flags = outFlags(text);
  const nums = text.match(/-?\d+\.\d+/g);
  const L = [];
  genHead(L, text, ['import requests']);
  if (nums && nums.length >= 2) { L.push('lat = ' + nums[0]); L.push('lon = ' + nums[1]); }
  else { L.push('lat = float(input("緯度を入力してください："))'); L.push('lon = float(input("経度を入力してください："))'); }
  L.push('url = "https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=" + str(lat) + "&longitude=" + str(lon) + "&localityLanguage=ja"');
  L.push('data = requests.get(url).json()');
  L.push('title = "緯度経度からの住所"');
  L.push('rows = []');
  L.push('rows.append("国：" + str(data.get("countryName", "")))');
  L.push('rows.append("都道府県：" + str(data.get("principalSubdivision", "")))');
  L.push('rows.append("市区町村：" + str(data.get("city", "") or data.get("locality", "")))');
  L.push('rows.append("郵便番号：" + str(data.get("postcode", "")))');
  L.push('header = ["項目", "内容"]');
  L.push('table = [[r.split("：", 1)[0], r.split("：", 1)[1]] for r in rows]');
  L.push('');
  pushPrintBlock(L);
  pushOutputs(L, 'address', flags);
  return { code: L.join('\n'), summary: '緯度経度→住所：' + (nums && nums.length >= 2 ? nums[0] + ', ' + nums[1] : '実行時に緯度経度を入力') + '／' + outsSummary(flags) };
}

function generateProgram(text) {
  text = String(text || '');
  if (/QRコード|QR|ＱＲ/i.test(text)) return genQr(text);
  if (/緯度|経度|逆ジオ/.test(text)) return genReverseGeo(text);
  if (/郵便番号|住所|〒/.test(text) || /\d{3}-?\d{4}/.test(text)) return genZip(text);
  if (/ビットコイン|イーサリアム|暗号|仮想通貨|BTC|ETH/i.test(text)) return genCrypto(text);
  if (/テクニカル|移動平均|ゴールデンクロス/.test(text) || (/分析/.test(text) && (STOCK_NAMES.some(([w]) => text.includes(w)) || /株価|銘柄|\d{4}/.test(text))) || (/RSI/i.test(text) && /株|銘柄|\d{4}/.test(text))) return genStockTech(text);
  if (/証券|株価|株式|チャート|銘柄/.test(text) || STOCK_NAMES.some(([w]) => text.includes(w))) return genStock(text);
  if (/為替|ドル円|レート|換算|ドル|ユーロ|ポンド|ウォン/.test(text) && /履歴|推移|過去/.test(text)) return genFxHist(text);
  if (/為替|レート|換算|両替|ドル|ユーロ|ポンド|ウォン/.test(text)) return genFx(text);
  if (/祝日|休日|祭日/.test(text)) return genHoliday(text);
  if (/地震|震度/.test(text)) return genQuake(text);
  if (/ISS|宇宙ステーション|国際宇宙/.test(text)) return genIss(text);
  if (/猫|ねこ|ネコ/.test(text)) return genCat(text);
  if (/犬|いぬ|イヌ/.test(text)) return genDog(text);
  if (/ポケモン|ポケットモンスター/.test(text)) return genPokemon(text);
  if (/アニメ/.test(text)) return genAnime(text);
  if (/レシピ|料理/.test(text)) return genRecipe(text);
  if (/英単語|英語の意味|辞書/.test(text)) return genDict(text);
  if (/名前.*(年齢|性別)|(年齢|性別).*(推定|占い)/.test(text)) return genNameGuess(text);
  if (/ダミー|仮の人物|架空の人物|ランダムな人|サンプル人物/.test(text)) return genRandomUser(text);
  if (/書籍|小説|著者|の本|本を検索/.test(text)) return genBook(text);
  if (/時刻|何時|時計/.test(text)) return genTime(text);
  if (/天気|予報|気温|気候/.test(text)) return genWeather(text);
  if (/とは|調べ|ウィキ|wikipedia|意味/i.test(text)) return genWiki(text);
  return genUnsupported(text);
}

const PY_BUILTIN_NAMES = new Set(['print', 'input', 'len', 'range', 'int', 'float', 'str',
  'bool', 'list', 'dict', 'set', 'tuple', 'type', 'sum', 'min', 'max', 'abs', 'round',
  'sorted', 'enumerate', 'zip', 'open', 'True', 'False', 'None', 'frozenset', 'repr',
  'id', 'hash', 'ord', 'chr', 'bin', 'hex', 'oct', 'divmod', 'pow', 'reversed', 'any',
  'all', 'map', 'filter', 'isinstance', 'super', 'object', 'Exception', 'ValueError',
  'TypeError', 'NameError', 'IndexError', 'KeyError', 'AttributeError', 'RuntimeError',
  'ZeroDivisionError', 'FileNotFoundError', 'ImportError', 'StopIteration',
  'IndentationError', 'SyntaxError']);
// Names that are real in newer Python / via wildcard imports: never rename.
const PY_KEEP_NAMES = new Set(['frozendict', 'sentinel', 'sqrt', 'floor', 'ceil', 'pi',
  'sin', 'cos', 'tan', 'log', 'exp', 'fabs', 'gcd', 'factorial', 'hypot', 'degrees',
  'radians', 'inf', 'nan', 'tau', 'e']);
function applyNameFixes(code, fixes) {
  const log = [];
  let cur = code;
  const wildcardImport = /^\s*from\s+[\w.]+\s+import\s+\*/m.test(code);
  for (const f of fixes || []) {
    if (!f.suggestion || f.name === f.suggestion) continue;
    if (PY_KEEP_NAMES.has(f.name)) continue;
    if (wildcardImport && PY_KEEP_NAMES.has(f.name)) continue;
    const mask = pyScanCode(cur).mask;
    const re = new RegExp('\\b' + f.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'g');
    let count = 0, out = '', last = 0, m;
    while ((m = re.exec(cur)) !== null) {
      if (!mask[m.index]) continue;
      if (cur[m.index - 1] === '.') continue; // attribute name
      // never rewrite inside an import statement (module names are not uses)
      {
        const lineStart = cur.lastIndexOf('\n', m.index - 1) + 1;
        if (/^\s*(import|from)\b/.test(cur.slice(lineStart, m.index + f.name.length))) continue;
      }
      // Renaming an undefined name to a builtin is only safe in call
      // position (prnt(...) -> print(...)). In arithmetic etc. it turns
      // one error into another (rate -> range), so leave it alone.
      if (PY_BUILTIN_NAMES.has(f.suggestion) &&
          !['True', 'False', 'None'].includes(f.suggestion) &&
          !/^\s*\(/.test(cur.slice(m.index + f.name.length))) continue;
      const afterName = cur.slice(m.index + f.name.length);
      const beforeName = cur.slice(0, m.index);
      if (/^\s*=(?!=)/.test(afterName) && /[(,]/.test(beforeName) &&
          !/[\n;]/.test(beforeName.slice(Math.max(beforeName.lastIndexOf('('), beforeName.lastIndexOf(',')))))
        continue; // keyword argument name
      out += cur.slice(last, m.index) + f.suggestion;
      last = m.index + f.name.length;
      count++;
    }
    if (count) {
      cur = out + cur.slice(last);
      log.push('「' + f.name + '」を「' + f.suggestion + '」に直しました（' + count + 'か所）');
    }
  }
  return { code: cur, log };
}
