/* 言語職人 Ver.20261218-25 関数の引数の制約チェック・自動訂正
   全言語共通：引数の初期値（デフォルト値）の置き場所、名前の重複、
   可変長引数の位置、呼び出し側の引数の数・名前付き引数の制約を調べる。
   文字列・コメントの中は対象にしない。直し方が決まるものだけ自動訂正する。 */
(function () {
  'use strict';

  var KEYWORDS = { if: 1, for: 1, while: 1, switch: 1, return: 1, sizeof: 1, catch: 1,
    def: 1, fun: 1, function: 1, class: 1, new: 1, typeof: 1, print: 0 };

  function maskCode(code, lang) {
    var out = code.split('');
    var i = 0, n = code.length;
    function blank(a, b) { for (var k = a; k < b && k < n; k++) if (out[k] !== '\n') out[k] = ' '; }
    while (i < n) {
      var c = code[i], c2 = code.substr(i, 2), c3 = code.substr(i, 3);
      if (lang === 'python' && c === '#') { var e1 = code.indexOf('\n', i); if (e1 < 0) e1 = n; blank(i, e1); i = e1; continue; }
      if (lang === 'sql' && c2 === '--') { var e2 = code.indexOf('\n', i); if (e2 < 0) e2 = n; blank(i, e2); i = e2; continue; }
      if (lang !== 'python' && c2 === '//') { var e3 = code.indexOf('\n', i); if (e3 < 0) e3 = n; blank(i, e3); i = e3; continue; }
      if (lang !== 'python' && c2 === '/*') { var e4 = code.indexOf('*/', i + 2); e4 = e4 < 0 ? n : e4 + 2; blank(i, e4); i = e4; continue; }
      if ((lang === 'kotlin' || lang === 'python') && (c3 === '"""' || c3 === "'''")) {
        var e5 = code.indexOf(c3, i + 3); e5 = e5 < 0 ? n : e5 + 3; blank(i + 3, Math.max(i + 3, e5 - 3)); i = e5; continue;
      }
      if (c === '"' || c === "'" || c === '`') {
        var j = i + 1;
        while (j < n) {
          if (code[j] === '\\' && lang !== 'sql') { j += 2; continue; }
          if (lang === 'sql' && c === "'" && code[j] === "'" && code[j + 1] === "'") { j += 2; continue; }
          if (code[j] === c) { j++; break; }
          if (code[j] === '\n' && c !== '`') break;
          j++;
        }
        blank(i + 1, Math.max(i + 1, j - 1)); i = j; continue;
      }
      i++;
    }
    var masked = out.join('');
    if (lang === 'c') { /* プリプロセッサ行は定義・呼び出しの対象外 */
      masked = masked.split('\n').map(function (ln) {
        return /^\s*#/.test(ln) ? ln.replace(/[^\n]/g, ' ') : ln;
      }).join('\n');
    }
    return masked;
  }

  function lineOf(code, idx) { return code.slice(0, idx).split('\n').length; }
  function matchParen(masked, openIdx) {
    var depth = 0;
    for (var i = openIdx; i < masked.length; i++) {
      var c = masked[i];
      if (c === '(' || c === '[' || c === '{') depth++;
      else if (c === ')' || c === ']' || c === '}') { depth--; if (depth === 0) return i; }
    }
    return -1;
  }
  function splitTop(masked, start, end) {
    var parts = [], depth = 0, cur = start;
    for (var i = start; i < end; i++) {
      var c = masked[i];
      if (c === '(' || c === '[' || c === '{' || c === '<') depth++;
      else if (c === ')' || c === ']' || c === '}' || c === '>') depth = Math.max(0, depth - 1);
      else if (c === ',' && depth === 0) { parts.push({ start: cur, end: i }); cur = i + 1; }
    }
    parts.push({ start: cur, end: end });
    return parts.filter(function (p) { return masked.slice(p.start, p.end).trim() !== ''; });
  }
  function topEq(masked, start, end) {
    var depth = 0;
    for (var i = start; i < end; i++) {
      var c = masked[i];
      if (c === '(' || c === '[' || c === '{') depth++;
      else if (c === ')' || c === ']' || c === '}') depth--;
      else if (c === '=' && depth === 0 && masked[i + 1] !== '=' && masked[i + 1] !== '>' &&
               '=<>!+-*/%&|'.indexOf(masked[i - 1] || '') < 0) return i;
    }
    return -1;
  }

  function parseParams(code, masked, start, end, lang) {
    return splitTop(masked, start, end).map(function (seg) {
      var mtext = masked.slice(seg.start, seg.end);
      var text = code.slice(seg.start, seg.end).trim();
      var p = { start: seg.start, end: seg.end, raw: text, name: '', def: '', eq: -1, kind: 'normal' };
      var t = mtext.trim();
      if (lang === 'python') {
        if (t === '/') { p.kind = 'posonly-marker'; return p; }
        if (t === '*') { p.kind = 'kwonly-marker'; return p; }
        if (/^\*\*/.test(t)) p.kind = 'kwargs';
        else if (/^\*/.test(t)) p.kind = 'args';
        var nm = t.replace(/^\*+/, '').match(/^([A-Za-z_]\w*)/);
        if (nm) p.name = nm[1];
      } else if (lang === 'kotlin') {
        if (/\bvararg\b/.test(t)) p.kind = 'vararg';
        var km = t.replace(/\b(vararg|val|var)\b/g, ' ').match(/([A-Za-z_]\w*)\s*(?::|$)/);
        if (km) p.name = km[1];
      } else if (lang === 'javascript' || lang === 'web') {
        if (/^\.\.\./.test(t)) p.kind = 'rest';
        var jm = t.replace(/^\.\.\./, '').match(/^([A-Za-z_$][\w$]*)/);
        if (jm) p.name = jm[1];
      } else if (lang === 'c' || lang === 'java') {
        if (t === '...') { p.kind = 'ellipsis'; return p; }
        if (t === 'void') { p.kind = 'void'; return p; }
        if (/\.\.\./.test(t)) p.kind = 'vararg';
        var head = t.split('=')[0].replace(/\[[^\]]*\]/g, ' ').replace(/\.\.\./g, ' ');
        var ids = head.match(/[A-Za-z_]\w*/g) || [];
        var typeWords = { const: 1, unsigned: 1, signed: 1, long: 1, short: 1, struct: 1, enum: 1, final: 1, volatile: 1, restrict: 1, static: 1, register: 1 };
        ids = ids.filter(function (x) { return !typeWords[x]; });
        if (ids.length >= 2) p.name = ids[ids.length - 1];
        else if (ids.length === 1 && /\*/.test(head)) p.name = ids[0];
      } else {
        var gm = t.match(/^([A-Za-z_][\w-]*)/);
        if (gm) p.name = gm[1];
      }
      var eq = topEq(masked, seg.start, seg.end);
      if (eq >= 0) {
        p.eq = eq;
        p.def = code.slice(eq + 1, seg.end).trim();
      }
      return p;
    });
  }

  function makeDef(code, masked, name, nameIdx, openIdx, lang, extra) {
    var closeIdx = matchParen(masked, openIdx);
    if (closeIdx < 0) return null;
    var d = {
      name: name, nameIdx: nameIdx, line: lineOf(code, nameIdx),
      paramsStart: openIdx, paramsEnd: closeIdx,
      params: parseParams(code, masked, openIdx + 1, closeIdx, lang),
      lambda: false, method: false
    };
    if (extra) for (var k in extra) d[k] = extra[k];
    if (d.params.length && (d.params[0].name === 'self' || d.params[0].name === 'cls')) d.method = true;
    return d;
  }

  function extractDefs(code, masked, lang) {
    var defs = [], m;
    if (lang === 'python') {
      var re = /\bdef\s+([A-Za-z_]\w*)\s*\(/g;
      while ((m = re.exec(masked))) {
        var d = makeDef(code, masked, m[1], m.index + m[0].indexOf(m[1]), m.index + m[0].length - 1, lang);
        if (d) defs.push(d);
      }
      var lre = /\blambda\b/g;
      while ((m = lre.exec(masked))) {
        var start = m.index + 6;
        var depth = 0, colon = -1;
        for (var i = start; i < masked.length; i++) {
          var c = masked[i];
          if (c === '(' || c === '[' || c === '{') depth++;
          else if (c === ')' || c === ']' || c === '}') { if (depth === 0) break; depth--; }
          else if (c === ':' && depth === 0) { colon = i; break; }
          else if (c === '\n' && depth === 0) break;
        }
        if (colon < 0) continue;
        var ld = {
          name: 'lambda', nameIdx: m.index, line: lineOf(code, m.index),
          paramsStart: start, paramsEnd: colon,
          params: parseParams(code, masked, start, colon, lang),
          lambda: true, method: false
        };
        defs.push(ld);
      }
    } else if (lang === 'kotlin') {
      var kre = /\bfun\s+(?:<[^>]*>\s*)?(?:[A-Za-z_][\w]*\s*\.\s*)?([A-Za-z_]\w*)\s*\(/g;
      while ((m = kre.exec(masked))) {
        var kd = makeDef(code, masked, m[1], m.index + m[0].lastIndexOf(m[1]), m.index + m[0].length - 1, lang);
        if (kd) defs.push(kd);
      }
    } else if (lang === 'javascript' || lang === 'web') {
      var jre = /\bfunction\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(/g;
      while ((m = jre.exec(masked))) {
        var jd = makeDef(code, masked, m[1], m.index + m[0].indexOf(m[1]), m.index + m[0].length - 1, lang);
        if (jd) defs.push(jd);
      }
      var are = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\(/g;
      while ((m = are.exec(masked))) {
        var openIdx = m.index + m[0].length - 1;
        var closeIdx = matchParen(masked, openIdx);
        if (closeIdx < 0) continue;
        if (!/^\s*=>/.test(masked.slice(closeIdx + 1, closeIdx + 8))) continue;
        var ad = makeDef(code, masked, m[1], m.index + m[0].indexOf(m[1]), openIdx, lang);
        if (ad) defs.push(ad);
      }
      var fre = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?function\s*\*?\s*\(/g;
      while ((m = fre.exec(masked))) {
        if (defs.some(function (x) { return x.nameIdx === m.index + m[0].indexOf(m[1]); })) continue;
        var fd = makeDef(code, masked, m[1], m.index + m[0].indexOf(m[1]), m.index + m[0].length - 1, lang);
        if (fd) defs.push(fd);
      }
    } else if (lang === 'c' || lang === 'java') {
      var badType = { return: 1, if: 1, while: 1, for: 1, switch: 1, sizeof: 1, catch: 1, new: 1, else: 1, do: 1, case: 1, throw: 1, throws: 1 };
      var cre = /([A-Za-z_]\w*(?:\s*<[^;{}()]*>)?(?:\s*\[\s*\])?\s*\*?\s+)([A-Za-z_]\w*)\s*\(/g;
      while ((m = cre.exec(masked))) {
        var typeWord = m[1].trim().split(/[\s<[]/)[0];
        if (badType[typeWord] || badType[m[2]]) continue;
        var before = masked.slice(Math.max(0, m.index - 30), m.index);
        if (/[=+\-*/%!&|?:,]\s*$/.test(before) && !/;\s*$|{\s*$|}\s*$/.test(before)) {
          /* 代入や式の中の呼び出し（型の後ろに見えるだけ） */
          if (!/(?:public|private|protected|static|final|abstract|synchronized|inline|extern)\s*$/.test(before)) continue;
        }
        var cOpen = m.index + m[0].length - 1;
        var cClose = matchParen(masked, cOpen);
        if (cClose < 0) continue;
        var after = masked.slice(cClose + 1, cClose + 80);
        if (!/^\s*(?:const\s*)?(?:throws\s+[\w\s,.]+)?[{;]/.test(after)) continue;
        var cd = makeDef(code, masked, m[2], m.index + m[0].lastIndexOf(m[2]), cOpen, lang);
        if (cd) defs.push(cd);
      }
      if (lang === 'java') {
        var clsM = /\bclass\s+([A-Za-z_]\w*)/.exec(masked);
        if (clsM) {
          var ctorRe = new RegExp('(?:^|[;{}]\\s*|\\n\\s*)(?:public|private|protected)\\s+(' + clsM[1] + ')\\s*\\(', 'g');
          while ((m = ctorRe.exec(masked))) {
            var kOpen = m.index + m[0].length - 1;
            var kClose = matchParen(masked, kOpen);
            if (kClose < 0) continue;
            if (!/^\s*(?:throws\s+[\w\s,.]+)?[{;]/.test(masked.slice(kClose + 1, kClose + 80))) continue;
            var kd2 = makeDef(code, masked, m[1], m.index + m[0].lastIndexOf(m[1]), kOpen, lang);
            if (kd2) defs.push(kd2);
          }
        }
      }
    } else if (lang === 'sql') {
      var sre = /\bCREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION\s+([A-Za-z_][\w.]*)\s*\(/gi;
      while ((m = sre.exec(masked))) {
        var sd = makeDef(code, masked, m[1], m.index + m[0].indexOf(m[1]), m.index + m[0].length - 1, lang);
        if (sd) defs.push(sd);
      }
    } else if (lang === 'css') {
      var xre = /@function\s+(--[A-Za-z_][\w-]*)\s*\(/g;
      while ((m = xre.exec(masked))) {
        var xd = makeDef(code, masked, m[1], m.index + m[0].indexOf(m[1]), m.index + m[0].length - 1, lang);
        if (xd) defs.push(xd);
      }
    }
    return defs;
  }

  function extractCalls(code, masked, defs, lang) {
    var counts = {};
    defs.forEach(function (d) { counts[d.name] = (counts[d.name] || 0) + 1; });
    var calls = [];
    defs.forEach(function (d) {
      if (counts[d.name] !== 1 || d.lambda || d.method || d.name === 'main') return;
      var esc = d.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      var re = new RegExp('\\b' + esc + '\\s*\\(', 'g');
      var m;
      while ((m = re.exec(masked))) {
        if (m.index === d.nameIdx) continue;
        var before = masked.slice(Math.max(0, m.index - 24), m.index);
        if (/\.\s*$/.test(before)) continue;
        if (/\b(?:def|fun|function|class|new)\s+$/.test(before)) continue;
        if (/[A-Za-z_]\w*\s+$/.test(before) && (lang === 'c' || lang === 'java')) continue;
        var openIdx = m.index + m[0].length - 1;
        var closeIdx = matchParen(masked, openIdx);
        if (closeIdx < 0) continue;
        var args = splitTop(masked, openIdx + 1, closeIdx).map(function (seg) {
          var raw = code.slice(seg.start, seg.end).trim();
          var mraw = masked.slice(seg.start, seg.end).trim();
          var a = { raw: raw, kind: 'pos', kw: '' };
          if (/^\*\*/.test(mraw)) a.kind = 'kwargs';
          else if (/^\*/.test(mraw) || /^\.\.\./.test(mraw)) a.kind = 'star';
          else {
            var kwm = mraw.match(/^([A-Za-z_]\w*)\s*=(?!=)/);
            if (kwm && (lang === 'python' || lang === 'kotlin')) { a.kind = 'kw'; a.kw = kwm[1]; }
          }
          return a;
        });
        calls.push({
          name: d.name, def: d, line: lineOf(code, m.index),
          args: args, argsStart: openIdx, argsEnd: closeIdx
        });
      }
    });
    return calls;
  }

  function issues(code, lang) {
    var out = [];
    if (!code || lang === 'text' || lang === 'binary') return out;
    function push(line, level, kind, title, hint) {
      out.push({ line: line, level: level, kind: kind, title: title, hint: hint });
    }
    var masked = maskCode(code, lang);
    var label = { python: 'Python', c: 'C言語', java: 'Java', kotlin: 'Kotlin', javascript: 'JavaScript', web: 'JavaScript', sql: 'SQL', css: 'CSS' }[lang] || lang;

    if (lang === 'sql') {
      var sm;
      var sre2 = /\bCREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION\b/gi;
      while ((sm = sre2.exec(masked))) {
        push(lineOf(code, sm.index), 'warn', 'func-sql-create',
          'CREATE FUNCTION の書き方はデータベースごとに違います',
          '引数の初期値（DEFAULT）の書き方もデータベースごとに違います。このツールで実行手順を示している SQLite では、SQL文だけでは関数を作れません（プログラム側で登録します）。使っているデータベースの書き方を確認してください。');
      }
    }
    if (lang === 'css') {
      var defined = {};
      var dm, dre = /(--[A-Za-z_][\w-]*)\s*:/g;
      while ((dm = dre.exec(masked))) defined[dm[1]] = 1;
      var vm, vre = /\bvar\(\s*(--[A-Za-z_][\w-]*)\s*([,)])/g;
      while ((vm = vre.exec(masked))) {
        if (vm[2] === ')' && !defined[vm[1]]) {
          push(lineOf(code, vm.index), 'warn', 'css-var-no-fallback',
            'var(' + vm[1] + ') の値が決まっていません',
            'CSSには普通の関数の定義がありません。var() の2番目の引数が「値がないときの初期値」に当たります。' + vm[1] + ' を :root などで決めるか、var(' + vm[1] + ', red) のように初期値を書いてください。');
        }
      }
    }

    var defs = extractDefs(code, masked, lang);
    var badOrderDefs = {};
    defs.forEach(function (d) {
      var seen = {};
      d.params.forEach(function (p) {
        if (!p.name) return;
        if (seen[p.name]) {
          push(d.line, 'err', 'func-dup-param',
            '引数の名前「' + p.name + '」が重なっています',
            '同じ名前の引数は1回だけにします。「🪄 自動訂正」では2つ目を「' + p.name + '_2」に変えます（関数の中で使う名前も確認してください）。');
        }
        seen[p.name] = 1;
      });

      if (lang === 'python') {
        var seenDef = false, afterStar = false, bad = false;
        d.params.forEach(function (p, idx) {
          if (p.kind === 'args' || p.kind === 'kwonly-marker') { afterStar = true; seenDef = false; }
          else if (p.kind === 'kwargs') {
            if (idx !== d.params.length - 1) {
              bad = true;
              push(d.line, 'err', 'func-kwargs-order',
                '「**' + p.name + '」は最後に置きます',
                '**名前 は余った名前付き引数をまとめて受け取るので、引数の一番最後に書く決まりです。「🪄 自動訂正」で最後へ移せます。');
            }
          } else if (p.kind === 'normal' && !afterStar && p.name) {
            if (p.def) seenDef = true;
            else if (seenDef) {
              bad = true;
              push(d.line, 'err', 'func-default-order',
                '初期値のある引数の後に、初期値のない「' + p.name + '」があります',
                'Pythonでは、省略できる引数（初期値のある引数）は、省略できない引数より後ろに置く決まりです。呼ぶときに前から順に値を渡すため、途中で省略されるとどれがどれか分からなくなるからです。「🪄 自動訂正」では初期値のある引数を後ろへ移します（呼び出しで渡す順番も確認してください）。後ろの引数にも初期値を付ける直し方もあります。');
            }
          }
          if (p.kind === 'normal' && /^\[\s*\]$|^\{\s*\}$|^set\(\s*\)$|^dict\(\s*\)$|^list\(\s*\)$/.test(p.def || '')) {
            push(d.line, 'warn', 'func-mutable-default',
              '引数「' + p.name + '」の初期値がリスト／辞書です',
              '初期値は関数を決めたときに1回だけ作られるので、呼ぶたびに中身が共有されて前回の値が残ります。初期値を None にして、関数の中で作り直しましょう。「🪄 自動訂正」でも直せます。');
          }
        });
        if (bad) badOrderDefs[d.name] = 1;
      }

      if (lang === 'c' || lang === 'java') {
        d.params.forEach(function (p, idx) {
          if (p.def) {
            push(d.line, 'err', 'func-no-default',
              label + 'の引数「' + p.name + '」に初期値は書けません',
              label + 'には引数の初期値（省略したときの値）がありません。呼ぶときに毎回値を渡します。「🪄 自動訂正」では定義から初期値を外し、省略していた呼び出しにその値を補います。');
          }
          if ((p.kind === 'vararg' || p.kind === 'ellipsis') && idx !== d.params.length - 1) {
            push(d.line, 'err', 'func-vararg-order',
              '可変長引数は最後に置きます',
              '個数の決まっていない引数は、どこまでがその分なのか分かるよう一番最後に書く決まりです。「🪄 自動訂正」で最後へ移せます（呼び出しで渡す順番も確認してください）。');
          }
        });
        if (lang === 'c' && d.params.length > 1 && d.params.some(function (p) { return p.kind === 'void'; })) {
          push(d.line, 'err', 'func-void-mixed',
            'void は他の引数と一緒に書けません',
            'C言語で void は「引数なし」という意味なので、他の引数と並べられません。「🪄 自動訂正」で void を外せます。');
        }
      }

      if (lang === 'kotlin') {
        var vc = d.params.filter(function (p) { return p.kind === 'vararg'; }).length;
        if (vc > 1) {
          push(d.line, 'err', 'func-vararg-multi',
            'vararg は1つだけにします',
            '個数の決まっていない引数が2つあると、渡された値をどちらに入れるか決められません。「🪄 自動訂正」では2つ目を普通の引数にします。なおKotlinでは、初期値のある引数は前でも後ろでも置け、名前付きで渡せます。');
        }
      }

      if (lang === 'javascript' || lang === 'web') {
        d.params.forEach(function (p, idx) {
          if (p.kind === 'rest' && idx !== d.params.length - 1) {
            push(d.line, 'err', 'func-rest-order',
              '残り全部を受け取る引数（...' + p.name + '）は最後に置きます',
              '...名前 は残り全部を受け取るので、後ろに引数を置けません。「🪄 自動訂正」で最後へ移せます（呼び出しで渡す順番も確認してください）。なおJavaScriptでは、初期値のある引数は前でも後ろでも置けます。');
          }
        });
      }
    });

    var calls = extractCalls(code, masked, defs, lang);
    calls.forEach(function (call) {
      var d = call.def;
      if (badOrderDefs[d.name]) return;
      var params = d.params.filter(function (p) { return p.name || p.kind === 'ellipsis'; });

      if (lang === 'python') {
        var posParams = [], kwonly = [], posonly = {}, afterStar = false, inPosonly = false;
        var hasArgs = false, hasKwargs = false;
        d.params.forEach(function (p) {
          if (p.kind === 'posonly-marker') { posParams.forEach(function (q) { posonly[q.name] = 1; }); inPosonly = true; }
          else if (p.kind === 'args') { hasArgs = true; afterStar = true; }
          else if (p.kind === 'kwonly-marker') afterStar = true;
          else if (p.kind === 'kwargs') hasKwargs = true;
          else if (p.kind === 'normal' && p.name) {
            if (afterStar) kwonly.push(p); else posParams.push(p);
          }
        });
        var seenKw = false, posAfterKw = false, kwSeen = {}, kwRepeat = '';
        call.args.forEach(function (a) {
          if (a.kind === 'kw') { seenKw = true; if (kwSeen[a.kw]) kwRepeat = a.kw; kwSeen[a.kw] = 1; }
          else if (a.kind === 'pos' && seenKw) posAfterKw = true;
        });
        if (posAfterKw) {
          push(call.line, 'err', 'func-call-pos-after-kw',
            '名前付き引数の後ろに、普通の引数があります',
            '呼ぶときは、普通の引数を先に、名前付き引数（名前=値）を後ろに書く決まりです。「🪄 自動訂正」では後ろの引数を名前付きの形に直します。');
          return;
        }
        if (kwRepeat) {
          push(call.line, 'err', 'func-call-kw-repeat',
            '名前付き引数「' + kwRepeat + '」が重なっています',
            '同じ引数に2回値を渡すことはできません。「🪄 自動訂正」では後ろの値を残して1つにします。');
          return;
        }
        if (call.args.some(function (a) { return a.kind === 'star' || a.kind === 'kwargs'; })) return;
        var bound = {}, posCount = 0;
        call.args.forEach(function (a) {
          if (a.kind === 'pos') {
            var p = posParams[posCount++];
            if (p) bound[p.name] = 1;
          }
        });
        if (!hasArgs && posCount > posParams.length) {
          push(call.line, 'err', 'func-call-toomany',
            '「' + call.name + '」に渡す引数が多すぎます（位置で受け取るのは ' + posParams.length + ' 個、渡しているのは ' + posCount + ' 個）',
            '余分な値を消すか、関数側に引数を増やしましょう。個数を決めずに受け取りたいときは *名前 を使います。');
        }
        call.args.forEach(function (a) {
          if (a.kind !== 'kw') return;
          if (posonly[a.kw]) {
            push(call.line, 'err', 'func-call-posonly-kw',
              '引数「' + a.kw + '」は名前付きでは渡せません',
              '定義で / より前に置かれた引数は、位置でだけ渡す決まりです。名前を付けずに順番で渡しましょう。');
          } else if (!posParams.concat(kwonly).some(function (p) { return p.name === a.kw; }) && !hasKwargs) {
            push(call.line, 'err', 'func-call-unexpected-kw',
              '「' + call.name + '」に「' + a.kw + '」という引数はありません',
              '名前付き引数の名前は、関数の引数の名前とそろえます。つづりを確認しましょう。余った名前付き引数を受け取りたいときは **名前 を使います。');
          } else if (bound[a.kw]) {
            push(call.line, 'err', 'func-call-multiple',
              '引数「' + a.kw + '」に値が2回渡されています',
              '位置でも名前でも同じ引数に渡すとエラーになります。どちらか1つにしましょう。');
          } else bound[a.kw] = 1;
        });
        var missing = posParams.concat(kwonly).filter(function (p) {
          return !p.def && !bound[p.name];
        });
        if (missing.length) {
          push(call.line, 'err', 'func-call-missing',
            '「' + call.name + '」の引数が足りません（「' + missing.map(function (p) { return p.name; }).join('」「') + '」が渡されていません）',
            '初期値のない引数は省略できません。初期値のある引数は省略できます。値を渡すか、関数側に初期値を付けましょう。* の後ろの引数は名前付き（名前=値）で渡します。');
        }
      } else if (lang === 'kotlin') {
        var boundK = {}, posIdx = 0;
        var varargP = params.filter(function (p) { return p.kind === 'vararg'; })[0];
        call.args.forEach(function (a) {
          if (a.kind === 'kw') {
            var p = params.filter(function (q) { return q.name === a.kw; })[0];
            if (!p) {
              push(call.line, 'err', 'func-call-unexpected-kw',
                '「' + call.name + '」に「' + a.kw + '」という引数はありません',
                '名前付き引数の名前は、関数の引数の名前とそろえます。つづりを確認しましょう。');
            } else if (boundK[a.kw]) {
              push(call.line, 'err', 'func-call-multiple',
                '引数「' + a.kw + '」に値が2回渡されています',
                '位置でも名前でも同じ引数に渡すとエラーになります。どちらか1つにしましょう。');
            } else boundK[a.kw] = 1;
          } else if (a.kind === 'pos') {
            var pp = params[posIdx];
            if (pp && pp.kind === 'vararg') boundK[pp.name] = 1;
            else if (pp) { boundK[pp.name] = 1; posIdx++; }
            else if (!varargP) {
              push(call.line, 'err', 'func-call-toomany',
                '「' + call.name + '」に渡す引数が多すぎます（受け取るのは ' + params.length + ' 個です）',
                '余分な値を消すか、関数側に引数を増やしましょう。');
            }
          }
        });
        var missingK = params.filter(function (p) {
          return p.name && p.kind !== 'vararg' && !p.def && !boundK[p.name];
        });
        if (missingK.length) {
          push(call.line, 'err', 'func-call-missing',
            '「' + call.name + '」の引数が足りません（「' + missingK.map(function (p) { return p.name; }).join('」「') + '」が渡されていません）',
            '初期値のない引数は省略できません。値を渡すか、関数側に初期値を付けましょう。Kotlinでは初期値のある引数は前でも後ろでも置け、名前付きで渡せます。');
        }
      } else if (lang === 'c' || lang === 'java') {
        if (lang === 'c' && d.params.length === 0) return;
        var vararg = params.some(function (p) { return p.kind === 'vararg' || p.kind === 'ellipsis'; });
        var min = vararg ? params.length - 1 : params.length;
        if (call.args.length < min && !params.some(function (p) { return p.def; })) {
          push(call.line, 'err', 'func-call-missing',
            '「' + call.name + '」の引数が足りません（' + min + ' 個必要で、' + call.args.length + ' 個しか渡されていません）',
            label + 'には引数の初期値がないので、省略できません。足りない値を渡しましょう。');
        } else if (!vararg && call.args.length > params.length) {
          push(call.line, 'err', 'func-call-toomany',
            '「' + call.name + '」に渡す引数が多すぎます（受け取るのは ' + params.length + ' 個、渡しているのは ' + call.args.length + ' 個）',
            '余分な値を消すか、関数側に引数を増やしましょう。');
        }
      } else if (lang === 'javascript' || lang === 'web') {
        /* JavaScriptでは引数不足（undefined）・余分（無視）は文法上許され、
           初期値なしの省略可能引数も普通の書き方なので、チェックでは指摘しない。
           ホバーヒントとマニュアルで説明する。 */
      }
    });

    var seenKey = {};
    return out.filter(function (x) {
      var k = x.line + '|' + x.kind + '|' + x.title;
      if (seenKey[k]) return false;
      seenKey[k] = 1; return true;
    }).sort(function (a, b) { return a.line - b.line; });
  }

  function fix(code, lang) {
    if (!code || lang === 'text' || lang === 'binary' || lang === 'sql' || lang === 'css')
      return { code: code, log: [] };
    var masked = maskCode(code, lang);
    var defs = extractDefs(code, masked, lang);
    var reps = [], log = [];
    function rep(start, end, text, msg) { reps.push({ start: start, end: end, text: text }); if (msg) log.push(msg); }
    function hasComment(start, end) {
      var orig = code.slice(start, end), m = masked.slice(start, end);
      return /#|\/\//.test(orig) && !/#|\/\//.test(m.replace(/"[^"]*"|'[^']*'/g, ''));
    }
    function reorderParams(d, ordered, msg) {
      if (hasComment(d.paramsStart, d.paramsEnd)) return;
      var text = ordered.map(function (p) { return p.raw; }).join(', ');
      var cur = code.slice(d.paramsStart + 1, d.paramsEnd).trim();
      if (cur.replace(/\s+/g, ' ') !== text.replace(/\s+/g, ' '))
        rep(d.paramsStart + 1, d.paramsEnd, text, msg);
    }
    function renameDup(d) {
      var seen = {};
      d.params.forEach(function (p) {
        if (!p.name) return;
        if (seen[p.name]) {
          var seg = masked.slice(p.start, p.end);
          var idx = seg.lastIndexOf(p.name);
          var nn = p.name + '_2', k = 2;
          while (seen[nn]) { k++; nn = p.name + '_' + k; }
          if (idx >= 0) rep(p.start + idx, p.start + idx + p.name.length, nn,
            d.line + '行目：重なっていた引数「' + p.name + '」の2つ目を「' + nn + '」に変えました（関数の中で使う名前も確認してください）');
          seen[nn] = 1;
        } else seen[p.name] = 1;
      });
    }

    defs.forEach(function (d) {
      renameDup(d);
      if (lang === 'python') {
        var hasPosonly = d.params.some(function (p) { return p.kind === 'posonly-marker'; });
        var seenDef = false, bad = false, afterStar = false;
        d.params.forEach(function (p) {
          if (p.kind === 'args' || p.kind === 'kwonly-marker') { afterStar = true; seenDef = false; }
          else if (p.kind === 'normal' && !afterStar) {
            if (p.def) seenDef = true; else if (seenDef) bad = true;
          }
          if (p.kind === 'kwargs' && d.params.indexOf(p) !== d.params.length - 1) bad = true;
        });
        if (bad && !hasPosonly) {
          var req = [], defd = [], star = [], kwonly = [], kwargs = [], inKw = false;
          d.params.forEach(function (p) {
            if (p.kind === 'args' || p.kind === 'kwonly-marker') { star.push(p); inKw = true; }
            else if (p.kind === 'kwargs') kwargs.push(p);
            else if (inKw) kwonly.push(p);
            else if (p.def) defd.push(p);
            else req.push(p);
          });
          reorderParams(d, req.concat(defd, star, kwonly, kwargs),
            defd.length
              ? d.line + '行目：初期値のある引数を後ろへ移しました（Pythonでは省略できる引数は後ろに置く決まりです）。呼び出しで渡す順番が変わるので、呼び出し側も確認してください'
              : d.line + '行目：引数の順番を決まりに合わせて並べ替えました（**名前 は最後に置きます）');
        }
        /* ミュータブルな初期値 */
        if (!d.lambda) {
          var mut = d.params.filter(function (p) {
            return p.kind === 'normal' && /^\[\s*\]$|^\{\s*\}$|^set\(\s*\)$|^dict\(\s*\)$|^list\(\s*\)$/.test(p.def || '');
          });
          if (mut.length) {
            var colonIdx = masked.indexOf(':', d.paramsEnd);
            var nlIdx = colonIdx >= 0 ? masked.indexOf('\n', colonIdx) : -1;
            var afterColon = colonIdx >= 0 && nlIdx >= 0 ? masked.slice(colonIdx + 1, nlIdx).trim() : 'x';
            if (colonIdx >= 0 && nlIdx >= 0 && !afterColon) {
              var lines = code.split('\n');
              var bodyIndent = null;
              for (var li = d.line; li < lines.length; li++) {
                if (lines[li].trim()) { bodyIndent = (lines[li].match(/^[ \t]*/) || [''])[0]; break; }
              }
              var defIndent = (lines[d.line - 1].match(/^[ \t]*/) || [''])[0];
              if (bodyIndent === null || bodyIndent.length <= defIndent.length) bodyIndent = defIndent + '    ';
              mut.forEach(function (p) {
                rep(p.eq, p.end, '=None', null);
              });
              var insert = mut.map(function (p) {
                return bodyIndent + 'if ' + p.name + ' is None: ' + p.name + ' = ' + p.def + '\n';
              }).join('');
              rep(nlIdx + 1, nlIdx + 1, insert,
                d.line + '行目：引数の初期値を None にして、関数の中で作り直すようにしました（リスト／辞書の初期値は前回の値が残るためです）');
            }
          }
        }
      }
      if (lang === 'c' || lang === 'java') {
        var withDef = d.params.filter(function (p) { return p.def; });
        withDef.forEach(function (p) {
          rep(p.eq, p.end, '', null);
        });
        if (withDef.length) {
          var calls0 = extractCalls(code, masked, [d], lang);
          var filled = 0;
          calls0.forEach(function (call) {
            var params = d.params;
            if (call.args.length >= params.length) return;
            var tail = params.slice(call.args.length);
            if (tail.length && tail.every(function (p) { return p.def; })) {
              var addText = (call.args.length ? ', ' : '') + tail.map(function (p) { return p.def; }).join(', ');
              rep(call.argsEnd, call.argsEnd, addText, null);
              filled++;
            }
          });
          log.push(d.line + '行目：' + (lang === 'c' ? 'C言語' : 'Java') +
            'の引数には初期値が書けないため、定義から初期値を外しました' +
            (filled ? '（省略していた呼び出し ' + filled + ' か所に、その値を補いました）' : ''));
        }
        var vaIdx = d.params.findIndex(function (p) { return p.kind === 'vararg' || p.kind === 'ellipsis'; });
        if (vaIdx >= 0 && vaIdx !== d.params.length - 1) {
          var ordered = d.params.filter(function (p, i) { return i !== vaIdx; });
          ordered.push(d.params[vaIdx]);
          reorderParams(d, ordered,
            d.line + '行目：可変長引数を最後へ移しました。呼び出しで渡す順番も確認してください');
        }
        if (lang === 'c' && d.params.length > 1 && d.params.some(function (p) { return p.kind === 'void'; })) {
          reorderParams(d, d.params.filter(function (p) { return p.kind !== 'void'; }),
            d.line + '行目：他の引数と一緒には書けない void を外しました');
        }
      }
      if (lang === 'kotlin') {
        var vc = 0;
        d.params.forEach(function (p) {
          if (p.kind === 'vararg') {
            vc++;
            if (vc > 1) {
              var seg = masked.slice(p.start, p.end);
              var idx = seg.indexOf('vararg');
              if (idx >= 0) rep(p.start + idx, p.start + idx + 6, '',
                d.line + '行目：vararg は1つだけなので、2つ目の引数「' + p.name + '」を普通の引数にしました');
            }
          }
        });
      }
      if (lang === 'javascript' || lang === 'web') {
        var rIdx = d.params.findIndex(function (p) { return p.kind === 'rest'; });
        if (rIdx >= 0 && rIdx !== d.params.length - 1) {
          var ordered2 = d.params.filter(function (p, i) { return i !== rIdx; });
          ordered2.push(d.params[rIdx]);
          reorderParams(d, ordered2,
            d.line + '行目：残り全部を受け取る引数（...）を最後へ移しました。呼び出しで渡す順番も確認してください');
        }
      }
    });

    /* 呼び出し側：名前付きの後に普通の引数／名前付きの重複 */
    if (lang === 'python' || lang === 'kotlin') {
      var calls = extractCalls(code, masked, defs, lang);
      calls.forEach(function (call) {
        var seenKw = false, posAfterKw = false, kwSeen = {}, hasRepeat = false;
        call.args.forEach(function (a) {
          if (a.kind === 'kw') { seenKw = true; if (kwSeen[a.kw]) hasRepeat = true; kwSeen[a.kw] = 1; }
          else if (a.kind === 'pos' && seenKw) posAfterKw = true;
        });
        if (!posAfterKw && !hasRepeat) return;
        if (hasComment(call.argsStart, call.argsEnd)) return;
        var args = call.args.slice();
        if (hasRepeat) {
          var lastIdx = {};
          args.forEach(function (a, i) { if (a.kind === 'kw') lastIdx[a.kw] = i; });
          args = args.filter(function (a, i) { return a.kind !== 'kw' || lastIdx[a.kw] === i; });
        }
        if (posAfterKw && lang === 'python') {
          var d = call.def;
          var posParams = [], afterStar = false;
          d.params.forEach(function (p) {
            if (p.kind === 'args' || p.kind === 'kwonly-marker') afterStar = true;
            else if (p.kind === 'normal' && !afterStar) posParams.push(p);
          });
          var posCount = 0, converted = true;
          args = args.map(function (a) {
            if (a.kind === 'pos') {
              var p = posParams[posCount++];
              if (a.raw && call.args.indexOf(a) > 0 && p && args.some(function (x) { return x.kind === 'kw'; })) {
                /* 名前付きより後ろにあった位置引数だけ名前付きへ */
              }
              return a;
            }
            return a;
          });
          /* 単純化：位置引数を前、名前付きを後ろへ並べ替える。
             ただし名前付きと位置で同じ引数になる場合は名前付きへ変換する */
          var posArgs = args.filter(function (a) { return a.kind === 'pos' || a.kind === 'star'; });
          var kwArgs = args.filter(function (a) { return a.kind === 'kw' || a.kind === 'kwargs'; });
          var kwNames = {};
          kwArgs.forEach(function (a) { if (a.kw) kwNames[a.kw] = 1; });
          var clash = true;
          if (clash) {
            var outArgs = [], seenKw2 = false, usedNames = {};
            args.forEach(function (a) { if (a.kind === 'kw') usedNames[a.kw] = 1; });
            args.forEach(function (a) {
              if (a.kind === 'kw') { seenKw2 = true; outArgs.push(a.raw); }
              else if (a.kind === 'pos') {
                if (seenKw2) {
                  var p = posParams.filter(function (q) { return !usedNames[q.name]; })[0];
                  if (p) { usedNames[p.name] = 1; outArgs.push(p.name + '=' + a.raw); }
                  else outArgs.push(a.raw);
                } else outArgs.push(a.raw);
              } else outArgs.push(a.raw);
            });
            rep(call.argsStart + 1, call.argsEnd, outArgs.join(', '),
              call.line + '行目：名前付き引数の後ろにあった引数を、名前付きの形に直しました');
          } else {
            rep(call.argsStart + 1, call.argsEnd,
              posArgs.concat(kwArgs).map(function (a) { return a.raw; }).join(', '),
              call.line + '行目：普通の引数を先に、名前付き引数を後ろに並べ替えました');
          }
          converted = converted && true;
        } else if (hasRepeat) {
          rep(call.argsStart + 1, call.argsEnd, args.map(function (a) { return a.raw; }).join(', '),
            call.line + '行目：重なっていた名前付き引数は、後ろの値を残して1つにしました');
        }
      });
    }

    reps.sort(function (a, b) { return b.start - a.start; });
    var out = code, lastStart = Infinity;
    reps.forEach(function (r) {
      if (r.end > lastStart) return; /* 重なる置換は後ろ側を優先し、手前は見送る */
      out = out.slice(0, r.start) + r.text + out.slice(r.end);
      lastStart = r.start;
    });
    return { code: out, log: log };
  }

  window.gengoFuncConstraintIssues = issues;
  window.gengoFuncConstraintFix = fix;
})();
