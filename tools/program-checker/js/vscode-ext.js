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

  /* ===== Python naming conventions (PEP 8 / pep8-naming style) =====
   * Definitions are collected from the masked code (strings/comments
   * blanked), so names inside strings or comments are never flagged or
   * renamed. Covered: variables (tuple/chained/augmented/annotated
   * assignment, for/with/except targets, comprehension targets, lambda
   * parameters, walrus, import aliases, self/cls attributes), functions
   * (including multi-line parameter lists), classes, exception classes,
   * type variables / type aliases, module constants, confusable and
   * non-ASCII names, reserved words and built-in shadowing. */
  var PY_KEYWORDS = {};
  ('False None True and as assert async await break class continue def del ' +
   'elif else except finally for from global if import in is lambda nonlocal ' +
   'not or pass raise return try while with yield').split(' ')
    .forEach(function (w) { PY_KEYWORDS[w] = 1; });
  var PY_BUILTINS = {};
  ('abs all any ascii bin bool breakpoint bytearray bytes callable chr ' +
   'classmethod compile complex delattr dict dir divmod enumerate eval exec ' +
   'filter float format frozenset getattr globals hasattr hash help hex id ' +
   'input int isinstance issubclass iter len list locals map max memoryview ' +
   'min next object oct open ord pow print property range repr reversed ' +
   'round set setattr slice sorted staticmethod str sum super tuple type ' +
   'vars zip __import__ ArithmeticError AssertionError AttributeError ' +
   'BaseException BufferError BytesWarning DeprecationWarning EOFError ' +
   'Exception FileExistsError FileNotFoundError FloatingPointError ' +
   'FutureWarning GeneratorExit IOError ImportError ImportWarning ' +
   'IndentationError IndexError KeyError KeyboardInterrupt LookupError ' +
   'MemoryError NameError NotImplementedError OSError OverflowError ' +
   'PendingDeprecationWarning PermissionError RecursionError ReferenceError ' +
   'ResourceWarning RuntimeError RuntimeWarning StopAsyncIteration ' +
   'StopIteration SyntaxError SyntaxWarning SystemError SystemExit TabError ' +
   'TimeoutError TypeError UnicodeDecodeError UnicodeEncodeError ' +
   'UnicodeError UnicodeTranslateError UserWarning ValueError Warning ' +
   'ZeroDivisionError').split(' ')
    .forEach(function (w) { PY_BUILTINS[w] = 1; });
  var IDENT_SRC = '[A-Za-z_\\u0080-\\uFFFF][A-Za-z0-9_\\u0080-\\uFFFF]*';
  var IDENT_RE = new RegExp('^' + IDENT_SRC + '$');
  var KNOWN_ACRONYMS = {};
  ('HTTP HTTPS URL URI API SQL JSON XML HTML CSS ASCII UTF IO OS UI CPU GPU ' +
   'PDF CSV EOF ID IP TCP UDP DNS SSL TLS FTP SMTP').split(' ')
    .forEach(function (w) { KNOWN_ACRONYMS[w] = 1; });
  var UNITTEST_METHODS = {};
  ('setUp tearDown setUpClass tearDownClass setUpModule tearDownModule ' +
   'addCleanup doCleanups').split(' ')
    .forEach(function (w) { UNITTEST_METHODS[w] = 1; });

  function isSnakeName(name) {
    return name === '_' || /^_*[a-z][a-z0-9_]*$/.test(name) ||
      /^__[a-z][a-z0-9_]*__$/.test(name);
  }
  function isUpperName(name) {
    // _MAX (private constant) and MAX_SIZE / PI are fine; a single capital
    // also counts as UPPER_SNAKE shape.
    return /^_*[A-Z][A-Z0-9_]*$/.test(name);
  }
  function isPascalName(name) {
    if (!/^_?[A-Z][A-Za-z0-9]*$/.test(name)) return false;
    // MYCLASS is not PascalCase, but known acronyms (HTTP, URL, ...) are.
    if (/^_?[A-Z]{4,}$/.test(name) &&
        !KNOWN_ACRONYMS[name.replace(/^_/, '')]) return false;
    return true;
  }
  function toSnakeName(name) {
    var lead = /^_*/.exec(name)[0];
    var body = name.slice(lead.length).replace(/_+$/, '');
    var trail = /_+$/.exec(name.slice(lead.length));
    body = body
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
      .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
      .replace(/__+/g, '_')
      .toLowerCase();
    return lead + body + (trail ? '_' : '');
  }
  function toPascalName(name) {
    var lead = name[0] === '_' ? '_' : '';
    var body = name.replace(/^_+/, '').replace(/_+$/, '');
    if (/^[A-Z0-9]+$/.test(body) && !KNOWN_ACRONYMS[body])
      body = body.charAt(0) + body.slice(1).toLowerCase();
    return lead + body.split('_').filter(Boolean).map(function (part) {
      if (KNOWN_ACRONYMS[part.toUpperCase()] && /^[A-Za-z]+$/.test(part) &&
          part.length <= 5 && part === part.toUpperCase()) return part;
      return part.charAt(0).toUpperCase() + part.slice(1);
    }).join('');
  }
  function toUpperName(name) {
    var lead = /^_*/.exec(name)[0];
    return lead + toSnakeName(name.slice(lead.length)).toUpperCase();
  }

  function analyzeNaming(code, scan) {
    scan = scan || scanPython(code);
    var masked = scan.masked;
    var mlines = masked.split('\n');
    var lines = code.split('\n');
    // Offset of each line start in the original/masked text (same length).
    var lineOffsets = [], off = 0;
    lines.forEach(function (l) { lineOffsets.push(off); off += l.length + 1; });
    function lineCol(offset) {
      var lo = 0, hi = lineOffsets.length - 1;
      while (lo < hi) {
        var mid = (lo + hi + 1) >> 1;
        if (lineOffsets[mid] <= offset) lo = mid; else hi = mid - 1;
      }
      return { line: lo + 1, col: offset - lineOffsets[lo] + 1 };
    }
    function indentOf(text) {
      var m = /^[ \t]*/.exec(text)[0];
      return m.replace(/\t/g, '    ').length;
    }

    // Logical lines: join bracket continuations and backslash continuations.
    var logical = [];
    var depth = 0, cur = null;
    mlines.forEach(function (ml, idx) {
      if (!cur) cur = { start: idx, parts: [] };
      cur.parts.push(idx);
      var d = 0;
      for (var p = 0; p < ml.length; p++) {
        if ('([{'.indexOf(ml[p]) >= 0) d++;
        else if (')]}'.indexOf(ml[p]) >= 0) d--;
      }
      depth = Math.max(0, depth + d);
      if (depth === 0 && !/\\\s*$/.test(ml)) { logical.push(cur); cur = null; }
    });
    if (cur) logical.push(cur);
    logical.forEach(function (lg) {
      lg.end = lg.parts[lg.parts.length - 1];
      lg.text = lg.parts.map(function (i) { return mlines[i]; }).join('\n');
      lg.origText = lg.parts.map(function (i) { return lines[i]; }).join('\n');
      lg.indent = indentOf(mlines[lg.start]);
      lg.offset = lineOffsets[lg.start];
      // Map an index inside lg.text back to an absolute offset.
      lg.toOffset = function (index) {
        var rest = index;
        for (var k = 0; k < lg.parts.length; k++) {
          var len = mlines[lg.parts[k]].length;
          if (rest <= len) return lineOffsets[lg.parts[k]] + rest;
          rest -= len + 1;
        }
        return lineOffsets[lg.end] + mlines[lg.end].length;
      };
    });

    // Scope stack from indentation. A def/class line opens a scope for the
    // more-indented lines that follow it.
    var scopes = [{ id: 0, kind: 'module', name: '', indent: -1,
                    startLine: 0, endLine: lines.length - 1 }];
    var nextScopeId = 1;
    var scopeAtLine = [];   // enclosing scope id for each physical line
    var blockAtLine = [];   // innermost block keyword (if/try/for/...) or ''
    var stack = [scopes[0]];
    var blockStack = [];    // {indent, kw}
    logical.forEach(function (lg) {
      var text = lg.text;
      var trimmed = text.trim();
      if (trimmed === '') {
        for (var b = lg.start; b <= lg.end; b++) {
          scopeAtLine[b] = stack[stack.length - 1].id;
          blockAtLine[b] = blockStack.length ? blockStack[blockStack.length - 1].kw : '';
        }
        return;
      }
      if (trimmed[0] !== '@') {
        while (stack.length > 1 && lg.indent <= stack[stack.length - 1].indent) {
          stack[stack.length - 1].endLine = lg.start - 1;
          stack.pop();
        }
        while (blockStack.length &&
               lg.indent <= blockStack[blockStack.length - 1].indent)
          blockStack.pop();
      }
      lg.scopeId = stack[stack.length - 1].id;
      lg.blockKw = blockStack.length ? blockStack[blockStack.length - 1].kw : '';
      for (var i = lg.start; i <= lg.end; i++) {
        scopeAtLine[i] = lg.scopeId;
        blockAtLine[i] = lg.blockKw;
      }
      var dm = /^(?:async\s+)?(def|class)\s+/.exec(trimmed);
      if (dm && trimmed[0] !== '@') {
        var nm = new RegExp('^(?:async\\s+)?(?:def|class)\\s+(' + IDENT_SRC + ')')
          .exec(trimmed);
        var sc = { id: nextScopeId++, kind: dm[1], name: nm ? nm[1] : '',
                   indent: lg.indent, startLine: lg.start,
                   endLine: lines.length - 1, headerEnd: lg.end };
        scopes.push(sc);
        lg.ownScopeId = sc.id;
        // One-liner suite (def f(): return 1) opens no following block.
        var colon = topLevelColon(text);
        var suite = colon >= 0 ? text.slice(colon + 1).trim() : '';
        if (suite === '') stack.push(sc);
        else sc.endLine = lg.end;
      }
      var bm = /^(if|elif|else|for|while|try|except|finally|with)\b/.exec(trimmed);
      if (bm) {
        var c2 = topLevelColon(text);
        var suite2 = c2 >= 0 ? text.slice(c2 + 1).trim() : '';
        if (suite2 === '')
          blockStack.push({ indent: lg.indent, kw: bm[1] });
      }
      lg.inConditional = /^(if|elif|else|try|except|finally|for|while)$/
        .test(lg.blockKw);
    });
    function scopeById(id) {
      for (var i = 0; i < scopes.length; i++) if (scopes[i].id === id) return scopes[i];
      return scopes[0];
    }

    function topLevelColon(text) {
      var d = 0;
      for (var p = 0; p < text.length; p++) {
        var c = text[p];
        if ('([{'.indexOf(c) >= 0) d++;
        else if (')]}'.indexOf(c) >= 0) d = Math.max(0, d - 1);
        else if (c === ':' && d === 0 && text[p + 1] !== '=') {
          // A slice/dict colon sits inside brackets (d>0); a lambda colon
          // has 'lambda' before it on this statement.
          if (/\blambda\b[^:]*$/.test(text.slice(0, p))) continue;
          return p;
        }
      }
      return -1;
    }
    // Split text at top-level separators (depth 0). Returns [{text,start}].
    function splitTop(text, seps) {
      var parts = [], d = 0, start = 0;
      for (var p = 0; p < text.length; p++) {
        var c = text[p];
        if ('([{'.indexOf(c) >= 0) d++;
        else if (')]}'.indexOf(c) >= 0) d = Math.max(0, d - 1);
        else if (d === 0 && seps.indexOf(c) >= 0) {
          parts.push({ text: text.slice(start, p), start: start });
          start = p + 1;
        }
      }
      parts.push({ text: text.slice(start), start: start });
      return parts;
    }
    function matchingParen(text, openIdx) {
      var d = 0;
      for (var p = openIdx; p < text.length; p++) {
        if ('([{'.indexOf(text[p]) >= 0) d++;
        else if (')]}'.indexOf(text[p]) >= 0) { d--; if (d === 0) return p; }
      }
      return text.length - 1;
    }

    var defs = [];  // {name,kind,offset,line,col,scopeId,indent,lg,...}
    function addDef(name, kind, lg, indexInLogical, extra) {
      var offset = lg.toOffset(indexInLogical);
      var lc = lineCol(offset);
      var d = { name: name, kind: kind, offset: offset, line: lc.line,
                col: lc.col, scopeId: lg.scopeId, indent: lg.indent,
                lg: lg, inConditional: !!lg.inConditional };
      if (extra) for (var k in extra) d[k] = extra[k];
      defs.push(d);
      return d;
    }
    // Identifiers that are assignment targets inside a target list text
    // (tuple/list/starred). Attribute and subscript targets are handled
    // separately; names after '.' or before '(' / '[' are not targets.
    function targetNames(text, baseIndex, lg, kind, extra) {
      // Split a target list at top-level commas; each element is either a
      // plain name, a starred name, a nested tuple/list, an attribute or
      // a subscript. Names inside subscripts are references, not targets.
      splitTop(text, ',').forEach(function (part) {
        var t = part.text;
        var trimmedPart = t.trim();
        if (trimmedPart === '') return;
        var partBase = baseIndex + part.start;
        var star = /^\*+\s*/.exec(trimmedPart);
        var core = star ? trimmedPart.slice(star[0].length) : trimmedPart;
        var coreAt = partBase + t.indexOf(core);
        if (/^[(\[]/.test(core) && /[)\]]$/.test(core)) {
          targetNames(core.slice(1, -1), coreAt + 1, lg, kind, extra);
          return;
        }
        var attrM = new RegExp('^(self|cls)\\s*\\.\\s*(' + IDENT_SRC + ')$').exec(core);
        if (attrM) {
          addDef(attrM[2], 'attr', lg, coreAt + core.length - attrM[2].length, extra);
          return;
        }
        if (new RegExp('^' + IDENT_SRC + '$').test(core)) {
          addDef(core, kind, lg, coreAt, extra);
          return;
        }
        if (/^\d[\w\u0080-\uFFFF]*$/.test(core) && kind === 'var') {
          addDef(core, 'invalid', lg, coreAt, extra);
          return;
        }
        // Attribute/subscript target of another object: not a definition
        // we judge (self/cls handled above).
      });
    }

    logical.forEach(function (lg) {
      var text = lg.text;
      var trimmed = text.trim();
      if (trimmed === '' || trimmed[0] === '@') return;
      var leadLen = text.length - text.replace(/^\s+/, '').length;

      // --- def / class (parameter list may span lines) ---
      var dm = new RegExp('^(async\\s+)?def\\s+(' + IDENT_SRC + ')\\s*\\(')
        .exec(trimmed);
      if (dm) {
        var nameAt = leadLen + trimmed.indexOf(dm[2], dm[1] ? dm[1].length + 3 : 3);
        var fd = addDef(dm[2], 'func', lg, nameAt, {});
        fd.ownScopeId = lg.ownScopeId;
        var openIdx = leadLen + trimmed.indexOf('(', nameAt - leadLen);
        var closeIdx = matchingParen(text, openIdx);
        var paramsText = text.slice(openIdx + 1, closeIdx);
        splitTop(paramsText, ',').forEach(function (part) {
          var pm = new RegExp('^\\s*\\*{0,2}\\s*(' + IDENT_SRC + ')').exec(part.text);
          if (!pm) return;
          var pAt = openIdx + 1 + part.start + part.text.indexOf(pm[1]);
          var ad = addDef(pm[1], 'arg', lg, pAt, {});
          ad.scopeId = lg.ownScopeId != null ? lg.ownScopeId : lg.scopeId;
          ad.funcName = dm[2];
          var rest = part.text.slice(part.text.indexOf(pm[1]) + pm[1].length);
          var eq = rest.indexOf('=');
          if (eq >= 0 && /^\s*(\[\s*\]|\{\s*\}|set\s*\(\s*\)|list\s*\(\s*\)|dict\s*\(\s*\))/
              .test(rest.slice(eq + 1))) {
            var lc2 = lineCol(lg.toOffset(pAt));
            defs.push({ name: pm[1], kind: 'mutable-default', offset: lg.toOffset(pAt),
                        line: lc2.line, col: lc2.col, scopeId: ad.scopeId,
                        indent: lg.indent, lg: lg });
          }
        });
        return;
      }
      var cm = new RegExp('^class\\s+(' + IDENT_SRC + ')\\s*(\\(([^)]*)\\))?')
        .exec(trimmed);
      if (cm) {
        var cAt = leadLen + trimmed.indexOf(cm[1], 5);
        var bases = [];
        if (cm[3]) bases = splitTop(cm[3], ',').map(function (b) {
          var t = b.text.trim().split('=')[0].trim();
          var seg = t.split('.');
          return seg[seg.length - 1];
        }).filter(Boolean);
        var cd = addDef(cm[1], 'class', lg, cAt, { bases: bases });
        cd.ownScopeId = lg.ownScopeId;
        return;
      }

      // --- import aliases ---
      var im = /^(?:from\s+[\w.]+\s+)?import\s+(.+)$/.exec(trimmed);
      if (im && !/^from\s+__future__/.test(trimmed)) {
        var listText = im[1].replace(/[()]/g, ' ');
        var listBase = leadLen + trimmed.indexOf(im[1]);
        splitTop(listText, ',').forEach(function (part) {
          var am = new RegExp('^\\s*([\\w.]+)\\s+as\\s+(' + IDENT_SRC + ')')
            .exec(part.text);
          if (am) {
            var orig = am[1].split('.').pop();
            addDef(am[2], 'import', lg,
                   listBase + part.start + part.text.lastIndexOf(am[2]),
                   { origName: orig });
          } else {
            var nm2 = /^\s*([\w.]+)/.exec(part.text);
            if (nm2 && trimmed.indexOf('from ') === 0) {
              var plain = nm2[1].split('.').pop();
              if (plain !== '*')
                addDef(plain, 'import', lg,
                       listBase + part.start + part.text.indexOf(plain),
                       { origName: plain, plainImport: true });
            }
          }
        });
        return;
      }

      // Statements: split at top-level ';', then peel a suite header
      // (if/for/while/with/try/... :) and analyse the remainder too.
      var queue = [{ text: text, start: 0 }];
      var guard = 0;
      while (queue.length && guard++ < 40) {
        var stmt = queue.shift();
        if (!stmt.noSplit) {
          splitTop(stmt.text, ';').forEach(function (part) {
            if (part.text.trim() !== '')
              queue.push({ text: part.text, start: stmt.start + part.start,
                           noSplit: true });
          });
          continue;
        }
        var st = stmt.text, sTrim = st.trim();
        var sLead = st.length - st.replace(/^\s+/, '').length;
        var base = stmt.start + sLead;

        var header = /^(?:async\s+)?(if|elif|else|for|while|with|try|except|finally)\b/.exec(sTrim);
        if (header) {
          var colon = topLevelColon(sTrim);
          if (header[1] === 'for') {
            var fm = new RegExp('^(?:async\\s+)?for\\s+(.+?)\\s+in\\b').exec(sTrim);
            if (fm) targetNames(fm[1], base + sTrim.indexOf(fm[1]), lg, 'var',
                                { forTarget: true });
          }
          if (header[1] === 'with') {
            var wm = new RegExp('\\bas\\s+(' + IDENT_SRC + ')', 'g'), wmm;
            var headText = colon >= 0 ? sTrim.slice(0, colon) : sTrim;
            while ((wmm = wm.exec(headText)))
              addDef(wmm[1], 'var', lg,
                     base + wmm.index + wmm[0].length - wmm[1].length,
                     { withTarget: true });
            // with open(...) as (a, b):
            var wp = /\bas\s*\(([^)]*)\)/.exec(headText);
            if (wp) targetNames(wp[1], base + wp.index + wp[0].indexOf(wp[1]),
                                lg, 'var', { withTarget: true });
          }
          if (header[1] === 'except') {
            var em = new RegExp('\\bas\\s+(' + IDENT_SRC + ')').exec(sTrim);
            if (em) addDef(em[1], 'var', lg,
                           base + em.index + em[0].length - em[1].length,
                           { exceptTarget: true });
          }
          if (colon >= 0 && sTrim.slice(colon + 1).trim() !== '')
            queue.push({ text: sTrim.slice(colon + 1), start: base + colon + 1 });
          continue;
        }
        if (/^(return|yield|raise|assert|del|global|nonlocal|pass|break|continue)\b/
            .test(sTrim)) continue;

        // Assignment: top-level '=' (not ==, >=, <=, !=, :=) or augmented.
        var eqs = [], d2 = 0;
        for (var p = 0; p < sTrim.length; p++) {
          var ch = sTrim[p];
          if ('([{'.indexOf(ch) >= 0) d2++;
          else if (')]}'.indexOf(ch) >= 0) d2 = Math.max(0, d2 - 1);
          else if (ch === '=' && d2 === 0) {
            var prev = sTrim[p - 1] || '', next = sTrim[p + 1] || '';
            if (next === '=') { p++; continue; }
            if ('<>!:'.indexOf(prev) >= 0) continue;
            eqs.push(p);
          }
        }
        var aug = new RegExp('^(.+?)\\s*(\\+\\+|--|\\+=|-=|\\*=|/=|//=|%=|\\*\\*=|<<=|>>=|&=|\\|=|\\^=)')
          .exec(sTrim);
        if (aug && eqs.length === 1 && sTrim[eqs[0] - 1] !== undefined &&
            '+-*/%&|^<>'.indexOf(sTrim[eqs[0] - 1]) >= 0) {
          targetNames(aug[1], base, lg, 'var', { augmented: true });
          continue;
        }
        if (eqs.length) {
          // a = lambda x=1: x  -> only the first '=' is the assignment.
          var lambdaAt = sTrim.search(/\blambda\b/);
          var targetEqs = eqs.filter(function (e, idx) {
            return idx === 0 || lambdaAt < 0 || e < lambdaAt;
          });
          var rhsStart = targetEqs[targetEqs.length - 1] + 1;
          var rhs = sTrim.slice(rhsStart);
          var rhsOrig = lg.origText.slice(base + rhsStart,
                                          base + sTrim.length);
          var prevEnd = 0;
          targetEqs.forEach(function (e) {
            var targetText = sTrim.slice(prevEnd, e);
            // Annotated target: name: type / self.x: type
            var ann = new RegExp('^\\s*(' + IDENT_SRC + ')\\s*:([^=]*)$').exec(targetText);
            var annAttr = new RegExp('^\\s*(self|cls)\\s*\\.\\s*(' + IDENT_SRC + ')\\s*:[^=]*$')
              .exec(targetText);
            if (annAttr) {
              addDef(annAttr[2], 'attr', lg,
                     base + prevEnd + targetText.lastIndexOf(annAttr[2]),
                     { rhs: rhs, rhsOrig: rhsOrig });
            } else if (ann) {
              addDef(ann[1], 'var', lg,
                     base + prevEnd + targetText.indexOf(ann[1]),
                     { rhs: rhs, rhsOrig: rhsOrig, annotated: true,
                       annotation: ann[2] });
            } else {
              var before = defs.length;
              targetNames(targetText, base + prevEnd, lg, 'var',
                          { rhs: rhs, rhsOrig: rhsOrig });
              // A hyphenated target (my-value = 1) parses as subtraction;
              // flag it instead of the two halves.
              var hy = new RegExp('^\\s*(' + IDENT_SRC + ')\\s*-\\s*(' + IDENT_SRC + ')\\s*$')
                .exec(targetText);
              if (hy) {
                defs.length = before;
                addDef(hy[1] + '-' + hy[2], 'invalid', lg,
                       base + prevEnd + targetText.indexOf(hy[1]),
                       { hyphenated: true });
              }
            }
            prevEnd = e + 1;
          });
          continue;
        }
        // Annotated declaration without value: name: type / self.x: type
        var annOnly = new RegExp('^(' + IDENT_SRC + ')\\s*:\\s*(\\S.*)$').exec(sTrim);
        var annAttrOnly = new RegExp('^(self|cls)\\s*\\.\\s*(' + IDENT_SRC + ')\\s*:\\s*\\S')
          .exec(sTrim);
        if (annAttrOnly) {
          addDef(annAttrOnly[2], 'attr', lg,
                 base + sTrim.lastIndexOf(annAttrOnly[2]), { annotated: true });
        } else if (annOnly && !PY_KEYWORDS[annOnly[1]]) {
          addDef(annOnly[1], 'var', lg, base,
                 { annotated: true, noValue: true, annotation: annOnly[2] });
        }
      }

      // Comprehension targets, lambda parameters, walrus targets can hide
      // anywhere inside the logical line.
      var compRe = new RegExp('\\bfor\\s+([^\\n]+?)\\s+in\\b', 'g'), cmm;
      while ((cmm = compRe.exec(text))) {
        if (/^\s*(?:async\s+)?for\b/.test(text) &&
            cmm.index < leadLen + 12)
          continue; // statement-level for already handled
        targetNames(cmm[1], cmm.index + cmm[0].indexOf(cmm[1]), lg, 'var',
                    { comprehension: true });
      }
      var lamRe = /\blambda\b([^:\n]*):/g, lmm;
      while ((lmm = lamRe.exec(text))) {
        splitTop(lmm[1], ',').forEach(function (part) {
          var pm = new RegExp('^\\s*\\*{0,2}\\s*(' + IDENT_SRC + ')').exec(part.text);
          if (!pm) return;
          addDef(pm[1], 'arg', lg,
                 lmm.index + 6 + part.start + part.text.indexOf(pm[1]),
                 { lambda: true });
        });
      }
      var walRe = new RegExp('(' + IDENT_SRC + ')\\s*:=', 'g'), wlm;
      while ((wlm = walRe.exec(text))) {
        if (PY_KEYWORDS[wlm[1]]) continue;
        addDef(wlm[1], 'var', lg, wlm.index, { walrus: true });
      }
    });

    /* ---- classification helpers ---- */
    function isLiteralRhs(d) {
      if (!d.rhs) return false;
      var rhs = d.rhs.trim();
      var orig = (d.rhsOrig || '').trim();
      if (rhs === '') {
        // Masked away entirely: a plain string/bytes literal (not f-string).
        return /^([rRbB]{1,2})?['"]/.test(orig);
      }
      if (/^[+-]?(\d[\d_]*(\.\d*)?|\.\d+)([eE][+-]?\d+)?[jJ]?$/.test(rhs)) return true;
      if (/^(True|False|None)$/.test(rhs)) return true;
      if (/^[\d\s.,_+\-*/()eEjJ]+$/.test(rhs) && /\d/.test(rhs) &&
          !/[A-Za-z]{2,}/.test(rhs.replace(/[eEjJ]/g, ''))) return true;
      // Tuple/list/set/dict of literals (strings are masked to spaces).
      if (/^[[({]/.test(rhs) &&
          /^[\s\d.,_+\-*/()[\]{}:eEjJ]*$/.test(rhs.replace(/\b(True|False|None)\b/g, '')))
        return true;
      return false;
    }
    var assignCount = {};   // name -> number of binding definitions
    defs.forEach(function (d) {
      if (d.kind === 'var' || d.kind === 'import' || d.kind === 'func' ||
          d.kind === 'class')
        assignCount[d.name] = (assignCount[d.name] || 0) + 1;
    });
    var mutated = {};
    var mutRe = new RegExp('\\b(' + IDENT_SRC + ')\\s*(?:\\[[^\\]]*\\]\\s*[-+*/%&|^]?=|\\.(?:append|extend|insert|remove|pop|clear|update|add|discard|sort|reverse)\\s*\\()', 'g');
    var mmut;
    while ((mmut = mutRe.exec(masked))) mutated[mmut[1]] = 1;

    function isConstantCandidate(d) {
      // A plain module-level literal is usually just a script variable
      // (years = 12), not a constant, so only suggest UPPER_SNAKE when
      // there is positive evidence: a Final annotation, a constant-like
      // name (max_size, default_timeout, tax_rate, api_url, pi, ...), or
      // the value is read from inside a function/class like a global
      // constant. This keeps beginner samples free of false positives.
      if (d.kind !== 'var' || d.scopeId !== 0 || d.indent !== 0 ||
          d.inConditional || d.augmented || d.forTarget || d.withTarget ||
          d.exceptTarget || d.comprehension || d.walrus ||
          assignCount[d.name] !== 1 || mutated[d.name] ||
          /^__.*__$/.test(d.name) || PY_BUILTINS[d.name] ||
          d.name.replace(/^_+/, '').length < 2)
        return false;
      if (d.annotation && /\bFinal\b/.test(d.annotation)) return true;
      if (d.noValue || !isLiteralRhs(d)) return false;
      var bare = d.name.replace(/^_+/, '');
      if (/^(max|min|default|limit|timeout|threshold|base|fixed|initial)_/.test(bare) ||
          /_(rate|ratio|limit|max|min|timeout|threshold|url|path|dir|host|port|version)$/.test(bare) ||
          /^(pi|tau|version|api_url|base_url|file_path|tax_rate)$/.test(bare))
        return true;
      // Mutable containers are data, not constants, for this heuristic.
      if (/^\s*[[{]/.test(d.rhs || '')) return false;
      // Read from inside a def/class scope (and not shadowed there).
      var occ = identifierOccurrences(d.name);
      return occ.some(function (o) {
        if (o === d.offset) return false;
        if (/\.\s*$/.test(masked.slice(Math.max(0, o - 12), o))) return false;
        var lc = lineCol(o);
        var sc = scopeById(scopeAtLine[lc.line - 1]);
        return sc.kind === 'def' || sc.kind === 'class';
      });
    }
    function isTypeVarAssign(d) {
      return d.kind === 'var' && d.rhs &&
        /^\s*(?:[\w.]+\.)?(TypeVar|ParamSpec|TypeVarTuple)\s*\(/.test(d.rhs);
    }
    function isTypeAliasAssign(d) {
      return d.kind === 'var' && d.scopeId === 0 && d.rhs &&
        /^\s*(list|dict|set|frozenset|tuple|type|Optional|Union|Callable|Iterable|Sequence|Mapping)\s*\[/.test(d.rhs);
    }
    function isExceptionClass(d) {
      return d.kind === 'class' && (d.bases || []).some(function (b) {
        return /(Error|Exception)$/.test(b) || PY_BUILTINS[b] &&
          /(Error|Exception|Warning|Interrupt|Exit)$/.test(b);
      });
    }

    /* ---- issue generation ---- */
    var issues = [];
    var seenIssue = {};
    function addIssue(d, code, message, proposal) {
      var key = d.line + '|' + code + '|' + d.name + '|' + message;
      if (seenIssue[key]) return;
      seenIssue[key] = 1;
      var issue = { line: d.line, col: d.col, code: code, message: message };
      issues.push(issue);
      if (proposal && proposal !== d.name) {
        d.proposal = proposal;
        d.proposalCode = code;
      }
    }
    var KIND_LABEL = { var: '変数名', arg: '引数名', func: '関数名',
                       class: 'クラス名', attr: '属性名', import: '別名' };

    // UPPER_SNAKE reassignment (same scope, definite assignments only).
    var upperSeen = {};
    defs.forEach(function (d) {
      if (d.kind !== 'var' || !isUpperName(d.name) ||
          /^__.*__$/.test(d.name)) return;
      var key = d.scopeId + '|' + d.name;
      if (d.augmented) {
        addIssue(d, 'N816', '定数「' + d.name + '」を変更しています（定数は再代入しないのが慣習です）');
        upperSeen[key] = 1;
        return;
      }
      if (d.inConditional || d.forTarget || d.comprehension) {
        if (upperSeen[key] && (d.forTarget || d.comprehension))
          addIssue(d, 'N816', '定数「' + d.name + '」をループ変数で上書きしています');
        return;
      }
      if (upperSeen[key] && !d.noValue)
        addIssue(d, 'N816', '定数「' + d.name + '」を再代入しています（定数は一度だけ決めるのが慣習です）');
      if (!d.noValue) upperSeen[key] = 1;
    });

    defs.forEach(function (d) {
      var name = d.name;
      if (d.kind === 'mutable-default') {
        addIssue(d, 'B006', 'ミュータブルなデフォルト引数は避け、Noneにして関数内で作りましょう');
        return;
      }
      if (d.kind === 'invalid') {
        if (d.hyphenated)
          addIssue(d, 'N999', '「' + name + '」は識別子にハイフンを使えません（引き算と解釈されます）。「' +
                   name.replace('-', '_') + '」のようにしましょう');
        else
          addIssue(d, 'N999', '「' + name + '」は数字から始まるため識別子に使えません');
        return;
      }
      if (PY_KEYWORDS[name]) {
        addIssue(d, 'N999', '「' + name + '」はPythonの予約語なので名前には使えません');
        return;
      }
      var nonAscii = /[^\x00-\x7F]/.test(name);
      if (nonAscii) {
        var fullwidth = /[\uFF01-\uFF5E]/.test(name);
        addIssue(d, 'N819', (KIND_LABEL[d.kind] || '名前') + '「' + name + '」に' +
          (fullwidth ? '全角文字' : '日本語などの非ASCII文字') +
          'が含まれています（動きますが、半角英数字と _ が慣習です）');
        return;
      }
      if ((name === 'l' || name === 'I' || name === 'O') &&
          d.kind !== 'class') {
        addIssue(d, 'N741', (KIND_LABEL[d.kind] || '変数名') + '「' + name +
                 '」は数字と紛らわしいので避けましょう');
        return;
      }
      if (PY_BUILTINS[name] && d.kind !== 'attr' && !d.plainImport &&
          !(d.kind === 'class' && isExceptionClass(d) && name === 'Exception')) {
        addIssue(d, d.kind === 'arg' ? 'A002' : 'A001',
                 '「' + name + '」は組み込み名と同じで、元の機能を隠してしまいます');
        // fall through: the shape may also be wrong
      }
      if (d.kind === 'func') {
        if (!isSnakeName(name) && !UNITTEST_METHODS[name])
          addIssue(d, 'N802', '関数名「' + name + '」は snake_case にしましょう',
                   toSnakeName(name));
      } else if (d.kind === 'arg') {
        if (name !== 'self' && name !== 'cls' && !isSnakeName(name))
          addIssue(d, 'N803', '引数名「' + name + '」は snake_case にしましょう',
                   toSnakeName(name));
      } else if (d.kind === 'class') {
        if (!isPascalName(name))
          addIssue(d, 'N801', 'クラス名「' + name + '」は PascalCase にしましょう',
                   toPascalName(name));
        else if (isExceptionClass(d) && !/Error$/.test(name) &&
                 name !== 'Exception')
          addIssue(d, 'N818', '例外クラス名「' + name + '」は末尾に Error を付けるのが慣習です');
      } else if (d.kind === 'attr') {
        if (!isSnakeName(name) && !isUpperName(name))
          addIssue(d, 'N806', '属性名「' + name + '」は snake_case にしましょう',
                   toSnakeName(name));
      } else if (d.kind === 'import') {
        if (d.plainImport) {
          // from module import Name: the name is chosen by the library.
        } else if (isPascalName(d.origName || '')) {
          if (!isPascalName(name) && !isSnakeName(name))
            addIssue(d, 'N812', '別名「' + name + '」は元の名前の形（PascalCase）に合わせましょう',
                     toPascalName(name));
        } else if (!isSnakeName(name) && !isUpperName(name)) {
          addIssue(d, 'N812', '別名「' + name + '」は snake_case にしましょう',
                   toSnakeName(name));
        }
      } else if (d.kind === 'var') {
        if (isTypeVarAssign(d)) {
          var tvStr = /\(\s*['"]([^'"]+)['"]/.exec(d.rhsOrig || '');
          if (tvStr && tvStr[1] !== name && IDENT_RE.test(tvStr[1]))
            addIssue(d, 'N808', '型変数「' + name + '」は TypeVar("' + tvStr[1] +
                     '") の名前と合わせましょう', tvStr[1]);
          else if (!/^_?[A-Z][A-Za-z0-9]*(_co|_contra)?$/.test(name))
            addIssue(d, 'N808', '型変数名「' + name + '」は PascalCase（T や AnyStr など）にしましょう',
                     toPascalName(name));
        } else if (isTypeAliasAssign(d)) {
          if (!isPascalName(name))
            addIssue(d, 'N808', '型エイリアス名「' + name + '」は PascalCase にしましょう',
                     toPascalName(name));
        } else if (isUpperName(name)) {
          var sc = scopeById(d.scopeId);
          if (sc.kind === 'def' && name.length > 1)
            addIssue(d, 'N806', '関数内の変数名「' + name + '」は snake_case にしましょう（UPPER_SNAKE はモジュールの定数用です）',
                     toSnakeName(name));
          // module / class level UPPER_SNAKE is the constant convention: OK
        } else if (!isSnakeName(name)) {
          addIssue(d, 'N806', '変数名「' + name + '」は snake_case（定数は UPPER_SNAKE）にしましょう',
                   toSnakeName(name));
        } else if (isConstantCandidate(d)) {
          addIssue(d, 'N815', '「' + name + '」は定数のようなので UPPER_SNAKE「' +
                   toUpperName(name) + '」にするのが慣習です', toUpperName(name));
        }
      }
    });

    /* ---- safe rename plan for the auto-fix ---- */
    function identifierOccurrences(name) {
      var re = new RegExp(IDENT_SRC, 'g'), m, out = [];
      while ((m = re.exec(masked))) {
        if (m[0] === name) out.push(m.index);
      }
      return out;
    }
    function allIdentifiers() {
      var re = new RegExp(IDENT_SRC, 'g'), m, set = {};
      while ((m = re.exec(masked))) set[m[0]] = 1;
      return set;
    }
    var identSet = allIdentifiers();
    var renames = [];  // {from,to,offsets:[...]}
    var byName = {};
    defs.forEach(function (d) {
      if (!d.proposal) return;
      var key = d.kind === 'attr' ? 'attr|' + d.name : 'name|' + d.name;
      if (!byName[key]) byName[key] = { from: d.name, to: d.proposal,
                                        attr: d.kind === 'attr', defs: [] };
      if (byName[key].to !== d.proposal) byName[key].conflict = true;
      byName[key].defs.push(d);
    });
    Object.keys(byName).forEach(function (key) {
      var group = byName[key];
      var from = group.from, to = group.to;
      if (group.conflict || from === to) return;
      if (!IDENT_RE.test(to) || PY_KEYWORDS[to] || PY_BUILTINS[to]) return;
      if (/[^\x00-\x7F]/.test(from)) return;
      // The old name inside a string may be a getattr/dict key reference.
      // Exception: TypeVar("my_type") -- rename the string together with
      // the variable so the two stay in agreement.
      var extraOffsets = [];
      var inString = scan.strings.some(function (st) {
        if (!new RegExp('\\b' + from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b')
            .test(st.text)) return false;
        var isTypeVarString = group.defs.some(function (d) {
          return isTypeVarAssign(d);
        }) && new RegExp('^\\s*([rRbBfF]*)[\'"]' + from + '[\'"]\\s*$')
          .test(st.text) &&
          /(?:TypeVar|ParamSpec|TypeVarTuple)\s*\(\s*$/
            .test(masked.slice(Math.max(0, st.start - 40), st.start));
        if (isTypeVarString) {
          extraOffsets.push(st.start + st.text.indexOf(from));
          return false;
        }
        return true;
      });
      if (inString) return;
      var occ = identifierOccurrences(from);
      var offsets = [];
      if (group.attr) {
        // Only rename when every .from belongs to self/cls.
        var okAttr = true;
        occ.forEach(function (o) {
          var before = masked.slice(Math.max(0, o - 12), o);
          if (/\.\s*$/.test(before)) {
            if (/\b(self|cls)\s*\.\s*$/.test(before)) offsets.push(o);
            else okAttr = false;
          }
        });
        if (!okAttr || !offsets.length) return;
        renames.push({ from: from, to: to, offsets: offsets });
        return;
      }
      // Scope discipline: all definitions must share one scope (module
      // level counts as one), and no other definition of the same name may
      // shadow it in a nested/other scope.
      var scopeIds = {};
      group.defs.forEach(function (d) { scopeIds[d.scopeId] = 1; });
      var scopeList = Object.keys(scopeIds);
      if (scopeList.length > 1) return;
      var scopeId = +scopeList[0];
      // Collision: the new name must not already be bound in the same
      // scope, and renaming must not capture references in nested scopes.
      var scope0 = scopeById(scopeId);
      var rangeStart0 = scopeId === 0 ? 0 : lineOffsets[scope0.startLine];
      var rangeEnd0 = scopeId === 0 ? masked.length
        : (scope0.endLine + 1 < lineOffsets.length
             ? lineOffsets[scope0.endLine + 1] : masked.length);
      var collision = defs.some(function (d) {
        return d.name === to && d.kind !== 'attr' && d.scopeId === scopeId;
      });
      if (!collision && identSet[to]) {
        var toOcc = identifierOccurrences(to);
        if (scopeId !== 0) {
          // A bare use of the new name inside this function refers to an
          // outer name today; adding a local with that name would capture it.
          collision = toOcc.some(function (o) {
            return o >= rangeStart0 && o < rangeEnd0 &&
              !/\.\s*$/.test(masked.slice(Math.max(0, o - 12), o));
          });
        } else {
          // Module rename: only a problem if the new name is bound in a
          // nested scope where the old (module) name is referenced, or is
          // referenced bare at module level. Import originals
          // (from x import OrderedDict as orderedDict) are fine.
          collision = toOcc.some(function (o) {
            if (/\.\s*$/.test(masked.slice(Math.max(0, o - 12), o)))
              return false;
            var lineStart = masked.lastIndexOf('\n', o) + 1;
            var lineEnd = masked.indexOf('\n', o);
            var lineText = masked.slice(lineStart,
                                        lineEnd < 0 ? masked.length : lineEnd);
            if (/^\s*(from\s+[\w.]+\s+)?import\b/.test(lineText))
              return false;
            return true;
          });
        }
      }
      if (collision) return;
      // Class-scope variables are reached as ClassName.attr from outside;
      // those attribute references would not be renamed.
      if (scope0.kind === 'class' && occ.some(function (o) {
            return /\.\s*$/.test(masked.slice(Math.max(0, o - 12), o));
          })) return;
      // A function/class reached as module.name would keep the old name
      // at that attribute reference, so do not rename the definition.
      if (group.defs.some(function (d) {
            return d.kind === 'func' || d.kind === 'class';
          }) && occ.some(function (o) {
            return /\.\s*$/.test(masked.slice(Math.max(0, o - 12), o));
          })) return;
      var shadowed = defs.some(function (d) {
        return d.name === from && d.kind !== 'attr' &&
          !group.defs.some(function (g) { return g === d; }) &&
          (d.scopeId !== scopeId || d.kind === 'arg' && scopeId === 0);
      });
      if (shadowed) return;
      // Comprehension / lambda bindings are expression-local: renaming by
      // scope range could hit the outer name, so leave those to the user.
      if (group.defs.some(function (d) { return d.comprehension || d.lambda; }))
        return;
      var scope = scopeById(scopeId);
      var rangeStart = scopeId === 0 ? 0 : lineOffsets[scope.startLine];
      var rangeEnd = scopeId === 0 ? masked.length
        : (scope.endLine + 1 < lineOffsets.length
             ? lineOffsets[scope.endLine + 1] : masked.length);
      // A nested def/class inside the range that binds the same name, or a
      // global/nonlocal declaration, makes a plain rename unsafe.
      var nestedBind = defs.some(function (d) {
        return d.name === from && d.kind !== 'attr' &&
          !group.defs.some(function (g) { return g === d; });
      });
      if (nestedBind) return;
      if (new RegExp('\\b(global|nonlocal)\\s+[^\\n]*\\b' + from + '\\b')
          .test(masked)) return;
      var defOffsets = {};
      group.defs.forEach(function (d) { defOffsets[d.offset] = 1; });
      var unsafe = false;
      var argDef0 = group.defs.filter(function (d) {
        return d.kind === 'arg' && d.funcName;
      })[0];
      function isOwnKwarg(o) {
        if (!argDef0) return false;
        var afterKw = masked.slice(o + from.length, o + from.length + 24);
        if (!/^\s*=(?!=)/.test(afterKw)) return false;
        var callBefore = masked.slice(Math.max(0, o - 120), o);
        return new RegExp('\\b' + argDef0.funcName + '\\s*\\([^()]*$')
          .test(callBefore);
      }
      occ.forEach(function (o) {
        if (o < rangeStart || o >= rangeEnd) {
          // Outside the scope: only a keyword argument of the renamed
          // parameter's own function belongs to this rename.
          if (isOwnKwarg(o)) offsets.push(o);
          return;
        }
        var before = masked.slice(Math.max(0, o - 12), o);
        if (/\.\s*$/.test(before)) return;             // attribute of something
        var after = masked.slice(o + from.length, o + from.length + 24);
        // Keyword argument at a call site (f(name=1)) is not this variable;
        // renaming it would change the call. Parameter definitions are in
        // defOffsets and are fine.
        if (!defOffsets[o] && /^\s*=(?!=)/.test(after)) {
          var lineStart = masked.lastIndexOf('\n', o) + 1;
          var stmtBefore = masked.slice(lineStart, o);
          var depthAt = 0;
          for (var q = 0; q < stmtBefore.length; q++) {
            if ('([{'.indexOf(stmtBefore[q]) >= 0) depthAt++;
            else if (')]}'.indexOf(stmtBefore[q]) >= 0) depthAt--;
          }
          // Inside brackets on its line, or a continuation line: could be a
          // keyword argument. A plain assignment target sits at depth 0 on
          // a line that starts the statement.
          var lineIndent = indentOf(masked.slice(lineStart, o + from.length));
          var bracketDepthLine = depthAtLineStartFor(o);
          if (depthAt > 0 || bracketDepthLine > 0) {
            // A keyword-argument name is not this variable. Rename it
            // only when it calls the renamed parameter's own function;
            // otherwise leave it exactly as it is.
            if (isOwnKwarg(o)) offsets.push(o);
            return;
          }
          if (lineIndent > 0 && stmtBefore.trim() !== '' &&
              !/^\s*(for|with|except)\b/.test(stmtBefore) &&
              stmtBefore.indexOf('=') >= 0) { unsafe = true; return; }
        }
        offsets.push(o);
      });
      if (unsafe || !offsets.length) return;
      // Every definition must be among the renamed occurrences.
      if (!group.defs.every(function (d) { return offsets.indexOf(d.offset) >= 0; }))
        return;
      renames.push({ from: from, to: to,
                     offsets: offsets.concat(extraOffsets) });
    });
    function depthAtLineStartFor(offset) {
      var lineStart = masked.lastIndexOf('\n', offset) + 1;
      var d = 0;
      for (var p = 0; p < lineStart; p++) {
        if ('([{'.indexOf(masked[p]) >= 0) d++;
        else if (')]}'.indexOf(masked[p]) >= 0) d = Math.max(0, d - 1);
      }
      return d;
    }

    return { issues: issues, defs: defs, renames: renames };
  }

  function applyNamingFix(code) {
    var scan = scanPython(code);
    var analysis = analyzeNaming(code, scan);
    if (!analysis.renames.length) return { text: code, count: 0, renames: [] };
    var edits = [];
    analysis.renames.forEach(function (r) {
      r.offsets.forEach(function (o) {
        edits.push({ offset: o, from: r.from, to: r.to });
      });
    });
    edits.sort(function (a, b) { return b.offset - a.offset; });
    var text = code;
    edits.forEach(function (e) {
      if (text.substr(e.offset, e.from.length) === e.from)
        text = text.slice(0, e.offset) + e.to + text.slice(e.offset + e.from.length);
    });
    return { text: text, count: edits.length,
             renames: analysis.renames.map(function (r) {
               return r.from + ' → ' + r.to;
             }) };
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
    // Lines that start inside a multi-line string: their leading/trailing
    // whitespace is string content, not indentation (never flag/fix it).
    var inStringLine = {};
    scan.strings.forEach(function (st) {
      var endLine = st.line + (st.text.split('\n').length - 1);
      for (var L = st.line + 1; L <= endLine; L++) inStringLine[L] = true;
      if (endLine > st.line) inStringLine[st.line] = true; // opening line: trailing ws is content
    });
    // Bracket depth at the start of each line (masked, so strings/comments
    // do not count): continuation lines may use any alignment indent.
    var depthAtLineStart = [], runDepth = 0;
    mlines.forEach(function (ml) {
      depthAtLineStart.push(runDepth);
      for (var q = 0; q < ml.length; q++) {
        if ('([{'.indexOf(ml[q]) >= 0) runDepth++;
        else if (')]}'.indexOf(ml[q]) >= 0) runDepth = Math.max(0, runDepth - 1);
      }
    });

    // Naming conventions (constants, snake_case, PascalCase, ...).
    analyzeNaming(code, scan).issues.forEach(function (issue) {
      issues.push(issue);
    });

    for (i = 0; i < lines.length; i++) {
      line = lines[i]; mline = mlines[i];
      var ln = i + 1;
      if (line.replace(/\t/g, '    ').length > 79 && line.trim() !== '')
        add(ln, 80, 'E501', '行が長すぎます（' + line.replace(/\t/g, '    ').length + '文字 > 79文字）');
      if (/[ \t]+$/.test(line) && !inStringLine[ln]) {
        if (line.trim() === '') add(ln, 1, 'W293', '空行に空白が含まれています');
        else add(ln, line.replace(/[ \t]+$/, '').length + 1, 'W291', '行末に空白があります');
      }
      var lead = /^[ \t]*/.exec(line)[0];
      var isContinuation = depthAtLineStart[i] > 0 ||
        (i > 0 && /\\\s*$/.test(mlines[i - 1]));
      if (line.trim() !== '' && !inStringLine[ln] && !isContinuation) {
        if (lead.indexOf('\t') >= 0 && lead.indexOf(' ') >= 0)
          add(ln, 1, 'E101', 'インデントにタブとスペースが混在しています');
        else if (lead.indexOf(' ') >= 0 && lead.length % 4 !== 0)
          add(ln, 1, 'E111', 'インデントは4の倍数にしましょう（現在' + lead.length + 'スペース）');
      }
      var re, mm;
      re = /([(\[{]) /g;
      while ((mm = re.exec(mline))) {
        if (line[mm.index + 1] === ' ')
          add(ln, mm.index + 1, 'E201', '括弧「' + mm[1] + '」の内側に空白があります');
      }
      re = / ([)\]}])/g;
      while ((mm = re.exec(mline))) {
        if (line[mm.index] === ' ')
          add(ln, mm.index + 2, 'E202', '閉じ括弧「' + mm[1] + '」の内側に空白があります');
      }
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
          if (line[p - 1] === ' ' || line[p + 1] === ' ')
            add(ln, p + 1, 'E251', 'キーワード引数・デフォルト引数の「=」の前後に空白を入れません');
        }
      }
      checkOperators(mline, ln, add, line);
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
      // Naming is checked by analyzeNaming above (multi-line defs,
      // tuple targets, constants, attributes, ...). Only the mutable
      // default check stays here for single-line defs; duplicates with
      // the naming pass are removed before sorting.
      var defm = /^(\s*)(async\s+)?def\s+([A-Za-z_]\w*)\s*\(([^)]*)\)/.exec(mline);
      if (defm) {
        defm[4].split(',').forEach(function (param) {
          var pm2 = /^\s*\*{0,2}([A-Za-z_]\w*)\s*(?::[^=]*)?(=(.*))?$/.exec(param);
          if (!pm2) return;
          if (pm2[3] && /^\s*(\[\s*\]|\{\s*\}|set\s*\(\s*\)|list\s*\(\s*\)|dict\s*\(\s*\))/.test(pm2[3]))
            add(ln, 1, 'B006', 'ミュータブルなデフォルト引数は避け、Noneにして関数内で作りましょう');
        });
      }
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
      if (j >= 0 && blanksBefore < 2 && mlines[j].trim() !== '')
        add(i + 1, 1, 'E302', 'トップレベルの関数・クラス定義の前は空行を2行あけましょう');
      var end = i, next = -1;
      for (var k = i + 1; k < lines.length; k++) {
        if (mlines[k].trim() === '') continue; // blank / comment / string interior
        if (/^[ \t]/.test(lines[k])) { end = k; continue; }
        next = k; break;
      }
      if (next >= 0) {
        var blanksAfter = 0, b = next - 1;
        while (b > end && lines[b].trim() === '') { blanksAfter++; b--; }
        // A comment line between the definition and the next code is a
        // section break of its own; do not demand blank lines there.
        var hasCommentBetween = false;
        for (var c2 = end + 1; c2 < next; c2++)
          if (commentByLine[c2 + 1] && mlines[c2].trim() === '') hasCommentBetween = true;
        if (!hasCommentBetween && blanksAfter < 2)
          add(next + 1, 1, 'E305', '関数・クラス定義の後は空行を2行あけましょう');
      }
    }

    var deduped = [], seenIssueKey = {};
    issues.forEach(function (issue) {
      var k = issue.line + '|' + issue.code + '|' + issue.message;
      if (seenIssueKey[k]) return;
      seenIssueKey[k] = 1;
      deduped.push(issue);
    });
    deduped.sort(function (a, b) { return a.line - b.line || a.col - b.col; });
    return deduped;
  }

  function checkOperators(mline, ln, add, origLine) {
    var re = /(==|!=|<=|>=|\+=|-=|\*=|\/=|%=|\/\/=|\*\*=|<<=|>>=|&=|\|=|\^=|\/\/|\*\*|<<|>>|->|:=|[-+*\/%<>=&|^])/g;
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
      // Exponent sign is part of the number literal: 1e-3, 1E+3, .5e-3
      if ((op === '+' || op === '-') && /[0-9][eE]$/.test(mline.slice(0, pos))) continue;
      // Default value in a lambda parameter list: lambda a=-1: ...
      if (op === '=' && /\blambda\b[^:]*$/.test(mline.slice(0, pos))) continue;
      if (op === '*' && (mline[pos - 1] === '(' || mline[pos - 1] === ',')) continue;
      var prev = mline.slice(0, pos).replace(/\s+$/, '');
      var nextCh = mline[pos + op.length] || '';
      if (prev === '' || /[(\[{\,:\=<>+\-*\/%&|^~]$/.test(prev)) continue;
      if (/\b(return|yield|assert|not|and|or|in|is|if|elif|else|while|case|from|await)$/.test(prev)) continue;
      if (nextCh === '' || nextCh === '=') continue;
      // Judge spacing on the original text: masked spaces may be strings.
      var src = origLine || mline;
      var noBefore = pos > 0 && !/\s/.test(src[pos - 1]);
      var noAfter = pos + op.length < src.length && !/\s/.test(src[pos + op.length]);
      if (noBefore || noAfter) {
        if (op.length === 1 && '+-'.indexOf(op) >= 0 && depths[pos] > 0 && /[\[\(,]$/.test(prev)) continue;
        add(ln, pos + 1, 'E225', '演算子「' + op + '」の前後に空白を入れましょう');
      }
      last = pos;
    }
    return last;
  }

  // PEP 8 auto-fix. Hard rule: never rewrite the inside of a string or a
  // comment, so the program's meaning cannot change. Every edit position
  // comes from the masked scan (strings/comments blanked) or from the exact
  // comment position the scanner found -- never from searching the raw line
  // for '#' or ',' (those may sit inside a string).
  function fixPep8(code) {
    var count = 0;
    // Naming auto-fix: rename definitions and their references together.
    // applyNamingFix only renames when it is safe (no collision, no
    // shadowing, name not inside a string, not a keyword argument, ...),
    // and it works on masked positions so strings/comments are untouched.
    var namingFix = applyNamingFix(code);
    if (namingFix.text !== code) {
      code = namingFix.text;
      count += namingFix.count;
    }
    var scan = scanPython(code);
    var lines = code.split('\n');
    var mlines = scan.masked.split('\n');
    var commentByLine = {};
    scan.comments.forEach(function (c) { commentByLine[c.line] = c; });
    // Lines starting inside a multi-line string: whitespace there is data.
    var inStringLine = {};
    scan.strings.forEach(function (st) {
      var endLine = st.line + (st.text.split('\n').length - 1);
      for (var L = st.line + 1; L <= endLine; L++) inStringLine[L] = true;
    });
    // A line that opens a multi-line string may end with spaces that are
    // string content, so trailing-whitespace stripping is unsafe there too.
    var opensStringLine = {};
    scan.strings.forEach(function (st) {
      if (st.text.indexOf('\n') >= 0) opensStringLine[st.line] = true;
    });
    lines = lines.map(function (line, idx) {
      var orig = line;
      var mline = mlines[idx] || '';
      var delta = 0; // length change before the comment, for its position
      // 1) Space after commas (positions from the masked line = real code).
      var commaFix = [];
      var re = /,([^ \t)\]}])/g, mm;
      while ((mm = re.exec(mline))) commaFix.push(mm.index);
      var cmt0 = commentByLine[idx + 1];
      for (var k = commaFix.length - 1; k >= 0; k--) {
        if (line[commaFix[k]] === ',') {
          line = line.slice(0, commaFix[k] + 1) + ' ' + line.slice(commaFix[k] + 1);
          if (cmt0 && commaFix[k] < cmt0.col - 1) delta++;
        }
      }
      // 2) Leading tabs -> 4 spaces (not on string-interior lines).
      if (!inStringLine[idx + 1]) {
        var leadM = /^[ \t]+/.exec(line);
        if (leadM && leadM[0].indexOf('\t') >= 0) {
          var expanded = leadM[0].replace(/\t/g, '    ');
          delta += expanded.length - leadM[0].length;
          line = expanded + line.slice(leadM[0].length);
        }
      }
      // 3) Inline comment: at least 2 spaces before '#', 1 space after.
      //    Use the scanner's exact comment column (adjusted by delta).
      var cmt = commentByLine[idx + 1];
      if (cmt) {
        var hashPos = (cmt.col - 1) + delta;
        if (line[hashPos] === '#') {
          var before = line.slice(0, hashPos);
          if (before.trim() !== '' && /[ \t]*$/.exec(before)[0].length < 2) {
            line = before.replace(/[ \t]*$/, '  ') + line.slice(hashPos);
            hashPos = line.indexOf('#', before.replace(/[ \t]*$/, '').length);
          }
          var after = line.slice(hashPos + 1);
          if (after !== '' && after[0] !== ' ' && after[0] !== '\t' &&
              after[0] !== '#' && after[0] !== '!' && !/^-{2,}/.test(after))
            line = line.slice(0, hashPos + 1) + ' ' + after;
        }
      }
      // 4) Trailing whitespace (never inside / opening a multi-line string;
      //    after a comment it is safe, and blank lines become empty).
      if (!inStringLine[idx + 1] && !opensStringLine[idx + 1])
        line = line.replace(/[ \t]+$/, '');
      if (line !== orig) count++;
      return line;
    });
    var text = lines.join('\n');
    // 5) Collapse 3+ blank lines to 2, but only outside strings: split the
    //    text at string spans and collapse each code segment separately.
    var scan2 = scanPython(text);
    var parts = [], last = 0;
    scan2.strings.forEach(function (st) {
      parts.push(text.slice(last, st.start).replace(/\n{4,}/g, '\n\n\n'));
      parts.push(text.slice(st.start, st.end));
      last = st.end;
    });
    parts.push(text.slice(last).replace(/\n{4,}/g, '\n\n\n'));
    var collapsed = parts.join('');
    if (collapsed !== text) { count++; text = collapsed; }
    // 6) Exactly one trailing newline, unless the file ends inside an
    //    unterminated string (then the newlines are string content).
    var scan3 = scanPython(text);
    var endsInString = scan3.strings.some(function (st) {
      if (st.end < text.length) return false;
      var t = st.text.replace(/^[A-Za-z]*/, '');
      var q = t[0];
      if (t.substr(0, 3) === q + q + q)
        return !(t.length >= 6 && t.substr(t.length - 3) === q + q + q);
      return !(t.length >= 2 && t[t.length - 1] === q);
    });
    if (!endsInString) {
      var trimmed = text.replace(/\n*$/, '') + '\n';
      if (trimmed !== text) { count++; text = trimmed; }
    }
    return { text: text, count: count, renames: namingFix.renames };
  }

  var api = { checkPep8: checkPep8, fixPep8: fixPep8, scanPython: scanPython,
              analyzeNaming: analyzeNaming, applyNamingFix: applyNamingFix };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  window.GengoVsc = api;

  var editor = document.getElementById('editor');
  var backdrop = document.getElementById('backdrop');
  if (!editor || !backdrop) return;

  var settings = { rainbow: true, indent: true, pep8: true, alpha: 14 };
  // Inherit settings saved by the previous version (Ver.20261215-01):
  // rainbow ON/OFF + opacity and auto-indent ON/OFF used different keys.
  var OLD_KEYS = { rainbow: 'gengo_indent_rainbow', indent: 'gengo_auto_indent' };
  try {
    ['rainbow', 'indent', 'pep8'].forEach(function (k) {
      var v = localStorage.getItem('gengo_vsc_' + k);
      if (v === null && OLD_KEYS[k]) v = localStorage.getItem(OLD_KEYS[k]);
      if (v !== null) settings[k] = v === '1';
    });
    var av = localStorage.getItem('gengo_vsc_alpha');
    if (av === null) av = localStorage.getItem('gengo_indent_rainbow_alpha');
    if (av !== null && !isNaN(parseInt(av, 10)))
      settings.alpha = Math.max(4, Math.min(45, parseInt(av, 10)));
  } catch (e) {}
  function saveSetting(k) {
    try {
      if (k === 'alpha') {
        localStorage.setItem('gengo_vsc_alpha', String(settings.alpha));
        localStorage.setItem('gengo_indent_rainbow_alpha', String(settings.alpha));
      } else {
        localStorage.setItem('gengo_vsc_' + k, settings[k] ? '1' : '0');
        if (OLD_KEYS[k]) localStorage.setItem(OLD_KEYS[k], settings[k] ? '1' : '0');
      }
    } catch (e) {}
  }
  function applyAlpha() {
    var a = (settings.alpha / 100).toFixed(2);
    var st = document.getElementById('gengoIrAlphaStyle');
    if (!st) {
      st = document.createElement('style');
      st.id = 'gengoIrAlphaStyle';
      document.head.appendChild(st);
    }
    st.textContent =
      '.ir-c0{background:rgba(255,99,99,' + a + ')}' +
      '.ir-c1{background:rgba(255,200,80,' + a + ')}' +
      '.ir-c2{background:rgba(120,220,120,' + a + ')}' +
      '.ir-c3{background:rgba(100,170,255,' + a + ')}';
  }
  function mode() { return window.__gengoMode || 'python'; }
  function unit() {
    // Follow the code already in the editor: if its smallest indent step
    // is 2 (or 3/8) spaces, keep using that instead of forcing 4.
    var lines = editor.value.split('\n'), min = 99;
    for (var i = 0; i < lines.length; i++) {
      if (!lines[i].trim()) continue;
      var m = /^ +/.exec(lines[i]);
      if (m && m[0].length < min) min = m[0].length;
    }
    if (min === 2 || min === 3 || min === 8) return min;
    return mode() === 'web' ? 2 : 4;
  }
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

  // Is the cursor inside a string or comment? Auto-close / auto-indent
  // must not fire there (it would rewrite the string/comment content).
  function cursorContext(pos) {
    var m = mode();
    var text = editor.value;
    if (m === 'python') {
      var scan = scanPython(text);
      var i;
      for (i = 0; i < scan.strings.length; i++) {
        var st = scan.strings[i];
        if (pos > st.start && pos < st.end) return 'string';
        // Cursor at the very end of an unterminated string is still inside it.
        if (pos === st.end && pos > st.start) {
          var t = st.text.replace(/^[A-Za-z]*/, ''), q = t[0];
          var closed = t.substr(0, 3) === q + q + q
            ? (t.length >= 6 && t.substr(t.length - 3) === q + q + q)
            : (t.length >= 2 && t[t.length - 1] === q);
          if (!closed) return 'string';
        }
      }
      for (i = 0; i < scan.comments.length; i++) {
        var c = scan.comments[i];
        if (pos > c.start && pos <= c.start + c.text.length) return 'comment';
      }
      return 'code';
    }
    if (m === 'text' || m === 'binary') return 'code';
    var state = null; // null | "'" | '"' | '`' | 'line' | 'block' | 'html'
    for (var j = 0; j < pos; j++) {
      var ch = text[j], nx = text[j + 1] || '';
      if (state === 'line') { if (ch === '\n') state = null; continue; }
      if (state === 'block') { if (ch === '*' && nx === '/') { state = null; j++; } continue; }
      if (state === 'html') {
        if (text.substr(j, 3) === '-->') { state = null; j += 2; }
        continue;
      }
      if (state) {
        if (ch === '\\') { j++; continue; }
        if (ch === state) state = null;
        else if (ch === '\n' && state !== '`') state = null;
        continue;
      }
      if (ch === '/' && nx === '/') { state = 'line'; j++; }
      else if (ch === '/' && nx === '*') { state = 'block'; j++; }
      else if (m === 'web' && text.substr(j, 4) === '<!--') { state = 'html'; j += 3; }
      else if (ch === '"' || ch === "'" || ch === '`') state = ch;
    }
    if (state === 'line' || state === 'block' || state === 'html') return 'comment';
    return state ? 'string' : 'code';
  }

  function handleEnter() {
    var pos = editor.selectionStart;
    if (cursorContext(pos) === 'string') { insertText('\n'); return; }
    var line = currentLine(pos);
    var before = editor.value.slice(line.start, pos);
    var after = editor.value.slice(pos, line.end);
    var indent = /^[ \t]*/.exec(before)[0];
    var m = mode();
    var code = stripForIndent(before, m).replace(/\s+$/, '');
    var afterTrim = after.replace(/^\s+/, '');
    var extra = '';
    var lastCh = code.slice(-1);
    if (m === 'python') {
      if (lastCh === ':' || '([{'.indexOf(lastCh) >= 0) extra = unitStr();
      else if (afterTrim === '' &&
               /^\s*(return|pass|break|continue|raise)\b/.test(code)) {
        // Block ends here: next line goes one level shallower.
        indent = indent.slice(0, Math.max(0, indent.length - unit()));
      }
    } else {
      if (lastCh === '{' || lastCh === '(' || lastCh === '[') extra = unitStr();
      else if (m === 'web') {
        var tag = /<([A-Za-z][\w-]*)(?:\s[^>]*)?>$/.exec(code);
        if (tag && !VOID_TAGS[tag[1].toLowerCase()] && !/\/>$/.test(code)) extra = unitStr();
      }
    }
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
        var sp = new RegExp('^ {1,' + Math.max(1, unit() - 1) + '}').exec(l);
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
      // 候補リスト表示中は入力補助側の確定（Tab）に任せる
      if (completionOpen()) return;
      ev.preventDefault(); ev.stopPropagation();
      if (!settings.indent) {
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
    if (ev.key === 'Backspace' && pos === end && cursorContext(pos) === 'code') {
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
      if (cursorContext(pos) !== 'code') return;
      var isQuote = ev.key === '"' || ev.key === "'";
      var nextCh = editor.value[pos] || '';
      if (isQuote && nextCh === ev.key) {
        ev.preventDefault(); ev.stopPropagation();
        editor.setSelectionRange(pos + 1, pos + 1);
        updateStatus();
        return;
      }
      if (isQuote && ev.key === "'" && /[A-Za-z0-9]/.test(editor.value[pos - 1] || '')) return;
      if (isQuote && end === pos && /[A-Za-z0-9_]/.test(editor.value[pos] || '')) return;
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
    if (ev.key.length === 1 && CLOSERS[ev.key] && pos === end && editor.value[pos] === ev.key &&
        cursorContext(pos) === 'code') {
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
    var m = /^([ ]+)(elif|else|except|finally)[\s:]$/.exec(editor.value.slice(line.start, pos));
    if (!m) return;
    if (cursorContext(line.start + m[1].length) !== 'code') return;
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
  bindToggle('rainbowToggle', 'rainbow', function () {
    if (typeof renderEditor === 'function') renderEditor();
  });
  bindToggle('vscIndentToggle', 'indent', null);
  bindToggle('autoIndentToggle', 'indent', null);
  ['vscRainbowAlpha', 'rainbowAlpha'].forEach(function (id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.value = settings.alpha;
    var val = document.getElementById(id + 'Val') ||
              document.getElementById('rainbowAlphaVal');
    if (val) val.textContent = settings.alpha + '%';
    el.addEventListener('input', function () {
      settings.alpha = Math.max(4, Math.min(45, parseInt(el.value, 10) || 14));
      if (val) val.textContent = settings.alpha + '%';
      saveSetting('alpha');
      applyAlpha();
    });
  });
  applyAlpha();
  bindToggle('vscPep8Toggle', 'pep8', function () { if (settings.pep8) schedulePep8(); });
  var btnCheck = document.getElementById('btnPep8Check');
  if (btnCheck) btnCheck.addEventListener('click', function () { runPep8(true); });
  var btnFix = document.getElementById('btnPep8Fix');
  if (btnFix) btnFix.addEventListener('click', runFix);

  // The normal auto-correct formatter (format-compare.js) collapses the
  // two spaces before an inline comment to one (tripping PEP 8 E261 right
  // after), and it rewrites the inside of multi-line strings (trailing
  // spaces / blank lines), which changes the program's meaning. Protect
  // every string literal with a placeholder while it runs, restore the
  // originals afterwards, then restore the 2-space comment rule. If a
  // placeholder does not survive formatting, fall back to the unformatted
  // code rather than risk corrupting a string.
  if (typeof gengoWithFormat === 'function' && !gengoWithFormat.__gengoPep8) {
    var baseWithFormat = gengoWithFormat;
    gengoWithFormat = function (r, lang) {
      if (lang !== 'python' || !r || typeof r.code !== 'string')
        return baseWithFormat.apply(this, arguments);
      try {
        var scan = scanPython(r.code);
        var salt = '';
        while (r.code.indexOf('__GENGO_STR_' + salt) >= 0) salt += 'X';
        var holders = scan.strings.map(function (st, i) {
          return { token: '"__GENGO_STR_' + salt + i + '__"', text: st.text,
                   start: st.start, end: st.end };
        });
        var protectedCode = r.code;
        for (var i = holders.length - 1; i >= 0; i--)
          protectedCode = protectedCode.slice(0, holders[i].start) +
            holders[i].token + protectedCode.slice(holders[i].end);
        var out = baseWithFormat.call(this, { code: protectedCode, log: r.log }, lang);
        var restored = out && typeof out.code === 'string' ? out.code : '';
        var intact = holders.every(function (h) {
          return restored.split(h.token).length - 1 === 1;
        });
        if (!intact) {
          return { code: fixPep8(r.code).text, log: r.log || [] };
        }
        holders.forEach(function (h) { restored = restored.split(h.token).join(h.text); });
        var fixed = fixPep8(restored);
        if (fixed.text !== restored) {
          restored = fixed.text;
          out.log = (out.log || []).concat(['コメントの前後の空白をPEP 8に合わせてそろえました']);
        }
        out.code = restored;
        return out;
      } catch (e) {
        return { code: fixPep8(r.code).text, log: r.log || [] };
      }
    };
    gengoWithFormat.__gengoPep8 = true;
  }

  // Step execution: each recorded step shows output produced *before* that
  // line ran, so the final line's output never appears. When the last step
  // is shown, reveal the full recorded output.
  if (typeof showDbgStep === 'function' && !showDbgStep.__gengoFinalOut) {
    var baseShowDbgStep = showDbgStep;
    showDbgStep = function (i) {
      var r = baseShowDbgStep.apply(this, arguments);
      try {
        if (typeof dbgSteps !== 'undefined' && dbgSteps.length &&
            typeof dbgIdx !== 'undefined' && dbgIdx === dbgSteps.length - 1 &&
            typeof dbgOutText !== 'undefined') {
          var outEl = document.getElementById('dbgOut');
          if (outEl && outEl.textContent !== dbgOutText)
            outEl.textContent = dbgOutText;
        }
      } catch (e) {}
      return r;
    };
    showDbgStep.__gengoFinalOut = true;
  }

  if (typeof renderEditor === 'function') renderEditor();
  updateStatus();
  schedulePep8();
})();
