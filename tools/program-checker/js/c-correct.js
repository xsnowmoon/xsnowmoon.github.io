

function gengoCFix(code, tabName) {
  var nonC = (typeof gengoCDetectNonC === 'function') ? gengoCDetectNonC(code, tabName) : null;
  if (nonC) {
    return { code: code, log: [(nonC === 'makefile'
      ? 'これは Makefile なので、C の自動訂正は行いませんでした（レシピ行の先頭のタブや「gcc -o」などが壊れてしまうためです）。'
      : 'これはシェルスクリプトなので、C の自動訂正は行いませんでした（「gcc -o」などが壊れてしまうためです）。')] };
  }
  var log = [];
  var out = '', state = 'code', fwCount = 0;
  var src = code;
  for (var i = 0; i < src.length; i++) {
    var c = src[i], n = (i + 1 < src.length) ? src[i + 1] : '';
    if (state === 'line') { out += c; if (c === '\n') state = 'code'; continue; }
    if (state === 'block') {
      out += c;
      if (c === '*' && n === '/') { out += n; i++; state = 'code'; }
      continue;
    }
    if (state === 'str' || state === 'chr') {
      out += c;
      if (c === '\\') { if (i + 1 < src.length) { out += src[i + 1]; i++; } continue; }
      if ((state === 'str' && c === '"') || (state === 'chr' && c === "'")) state = 'code';
      continue;
    }
    if (c === '/' && n === '/') { state = 'line'; out += c; continue; }
    if (c === '/' && n === '*') { state = 'block'; out += c; continue; }
    if (c === '"') { state = 'str'; out += c; continue; }
    if (c === "'") { state = 'chr'; out += c; continue; }
    var code0 = c.charCodeAt(0);
    if (code0 >= 0xFF01 && code0 <= 0xFF5E) { out += String.fromCharCode(code0 - 0xFEE0); fwCount++; continue; }
    if (code0 === 0x3000) { out += ' '; fwCount++; continue; }
    out += c;
  }
  if (fwCount) log.push('全角の記号を半角に直しました（' + fwCount + 'か所）');
  if (typeof gengoPunctFix === 'function') {
    var pr = gengoPunctFix(out, 'c');
    if (pr.code !== out) { out = pr.code; log = log.concat(pr.log); }
  }
  if (typeof gengoBuiltinShadowFix === 'function') {
    var br = gengoBuiltinShadowFix(out, 'c');
    if (br.code !== out) { out = br.code; log = log.concat(br.log); }
  }
  if (typeof gengoFuncConstraintFix === 'function') {
    var fr = gengoFuncConstraintFix(out, 'c');
    if (fr.code !== out) { out = fr.code; log = log.concat(fr.log); }
  }
  if (typeof gengoNameMixupFix === 'function') {
    try {
      var mf = gengoNameMixupFix(out, 'c');
      if (mf.code !== out) { out = mf.code; log = log.concat(mf.log); }
    } catch (e) {}
  }
  var sem = gengoCSemanticFix(out);
  if (sem.code !== out) { out = sem.code; log = log.concat(sem.log); }
  var scan = gengoCScan(out);
  if (/\b(scanf|fscanf|sscanf|gets|strcpy|strcat|sprintf)\s*\(/.test(scan.skelLines.join('\n')) &&
      out.indexOf('_CRT_SECURE_NO_WARNINGS') < 0) {
    out = '#define _CRT_SECURE_NO_WARNINGS\n' + out;
    log.push('先頭に #define _CRT_SECURE_NO_WARNINGS を追加しました（Visual Studio で scanf などを使うときの作法です）');
  }
  return { code: out, log: log };
}


/* 意味まわりの自動訂正（意図的エラー練習問題で出る形を、確信の持てる
   条件のときだけ直す）。文字列・コメントの中は書き換えない
   （gengoCScan の骨組み行で判定し、元の行へ最小限の置換だけ行う）。 */
function gengoCSemanticFix(code) {
  var lines = code.split('\n');
  var log = [];
  var scan = gengoCScan(lines.join('\n'));
  var skel = scan.skelLines;
  function indentOf(l) { return (l.match(/^[ \t]*/) || [''])[0].replace(/\t/g, '    ').length; }
  function refresh() { scan = gengoCScan(lines.join('\n')); skel = scan.skelLines; }

  var TYPE_RE = '(?:unsigned\\s+|signed\\s+)?(?:int|long(?:\\s+long)?|short|char|double|float|bool|_Bool|size_t)';
  var declLineRe = new RegExp('^(\\s*)(const\\s+|static\\s+|extern\\s+)?(' + TYPE_RE + ')\\s+(\\*\\s*)?([A-Za-z_]\\w*)\\s*(\\[[^\\]]*\\])?\\s*(=\\s*([^;]*))?;\\s*$');

  /* ブロックID（行ごと） */
  function blockIds() {
    var ids = [], stack = [0], nextId = 1;
    for (var i = 0; i < lines.length; i++) {
      ids.push(stack[stack.length - 1]);
      var s = skel[i] || '';
      for (var j = 0; j < s.length; j++) {
        if (s[j] === '{') stack.push(nextId++);
        else if (s[j] === '}' && stack.length > 1) stack.pop();
      }
    }
    return ids;
  }

  /* 関数定義の範囲 */
  function functions() {
    var out = [];
    for (var i = 0; i < lines.length; i++) {
      var m = (skel[i] || '').match(/^\s*(?:static\s+|inline\s+)?[A-Za-z_][\w\s\*]*?\b([A-Za-z_]\w*)\s*\(([^()]*)\)\s*(\{)?\s*$/);
      if (!m || /^(if|for|while|switch|return|sizeof)$/.test(m[1])) continue;
      var open = -1;
      if (m[3]) open = i;
      else {
        for (var a = i + 1; a < lines.length && a <= i + 2; a++) {
          if ((skel[a] || '').trim() === '') continue;
          if ((skel[a] || '').trim() === '{') open = a;
          break;
        }
      }
      if (open < 0) continue;
      var depth = 0, close = -1;
      for (var b = open; b < lines.length; b++) {
        var s = skel[b] || '';
        for (var j = 0; j < s.length; j++) {
          if (s[j] === '{') depth++;
          else if (s[j] === '}') { depth--; if (depth === 0) { close = b; break; } }
        }
        if (close >= 0) break;
      }
      if (close < 0) continue;
      out.push({ name: m[1], sigLine: i, params: m[2].trim(), open: open, close: close });
      i = close;
    }
    return out;
  }
  function declsIn(fn) {
    var map = {};
    for (var i = fn.open; i <= fn.close; i++) {
      var m = (skel[i] || '').match(declLineRe);
      if (m) map[m[5]] = { type: m[3].replace(/\s+/g, ' '), ptr: !!m[4], array: !!m[6], line: i, init: m[8] != null ? m[8].trim() : null, isConst: /const/.test(m[2] || '') };
    }
    return map;
  }

  /* 1. 別の関数の変数を使っている → 引数で渡す形に直す */
  (function () {
    var fns = functions();
    var fnNames = {};
    fns.forEach(function (f) { fnNames[f.name] = true; });
    var KEY = {};
    'auto break case char const continue default do double else enum extern float for goto if inline int long register restrict return short signed sizeof static struct switch typedef union unsigned void volatile while bool true false NULL printf scanf fprintf sprintf snprintf fscanf sscanf puts putchar getchar fgets fputs fopen fclose malloc calloc realloc free exit rand srand time abs sqrt pow strlen strcpy strcat strcmp memcpy memset'.split(' ').forEach(function (w) { KEY[w] = true; });
    fns.forEach(function (fn) {
      if (fn.params !== '' && fn.params !== 'void') return;
      var declared = declsIn(fn);
      var undef = [], seen = {};
      for (var i = fn.open; i <= fn.close; i++) {
        var s = skel[i] || '';
        var re = /[A-Za-z_]\w*/g, m;
        while ((m = re.exec(s))) {
          var name = m[0];
          if (KEY[name] || fnNames[name] || declared[name] || seen[name]) continue;
          var before = s.slice(0, m.index).replace(/\s+$/, '');
          if (/\.$|->$/.test(before)) continue;
          if (/^(struct|union|enum)$/.test(before.split(/\s+/).pop() || '')) continue;
          seen[name] = true; undef.push(name);
        }
      }
      if (!undef.length || undef.length > 4) return;
      /* 呼び出し側すべてで、その名前が宣言されているか */
      var calls = [];
      var ok = true;
      fns.forEach(function (other) {
        if (other === fn) return;
        var od = declsIn(other);
        for (var i2 = other.open; i2 <= other.close; i2++) {
          var cm = (skel[i2] || '').match(new RegExp('^(\\s*)' + fn.name + '\\s*\\(\\s*\\)\\s*;\\s*$'));
          if (!cm) continue;
          var types = [];
          for (var u = 0; u < undef.length; u++) {
            var d = od[undef[u]];
            if (!d || d.ptr || d.array || d.line > i2) { ok = false; break; }
            types.push(d.type);
          }
          if (!ok) break;
          calls.push({ line: i2, indent: cm[1], types: types });
        }
      });
      if (!ok || !calls.length) return;
      var paramText = undef.map(function (n, idx) { return calls[0].types[idx] + ' ' + n; }).join(', ');
      lines[fn.sigLine] = lines[fn.sigLine].replace(/\(\s*(void\s*)?\)/, '(' + paramText + ')');
      calls.forEach(function (c) {
        lines[c.line] = c.indent + fn.name + '(' + undef.join(', ') + ');';
      });
      log.push((fn.sigLine + 1) + '行目：関数 ' + fn.name + ' が使っている ' + undef.join('・') +
        ' は別の関数の中の変数で見えないため、引数で渡す形に直しました');
      refresh();
    });
  })();

  /* 2. void* の直接参照 → 元の型へキャスト */
  (function () {
    var varTypes = {};
    lines.forEach(function (l, i) {
      var m = (skel[i] || '').match(declLineRe);
      if (m && !m[4] && !m[6]) varTypes[m[5]] = m[3].replace(/\s+/g, ' ');
    });
    var voidPtrs = {};
    lines.forEach(function (l, i) {
      var m = (skel[i] || '').match(/^\s*void\s*\*\s*([A-Za-z_]\w*)\s*(?:=\s*&\s*([A-Za-z_]\w*))?\s*;\s*$/);
      if (m) voidPtrs[m[1]] = m[2] && varTypes[m[2]] ? varTypes[m[2]] : null;
      var a = (skel[i] || '').match(/^\s*([A-Za-z_]\w*)\s*=\s*&\s*([A-Za-z_]\w*)\s*;\s*$/);
      if (a && a[1] in voidPtrs && varTypes[a[2]]) voidPtrs[a[1]] = varTypes[a[2]];
    });
    Object.keys(voidPtrs).forEach(function (name) {
      var type = voidPtrs[name];
      if (!type) return;
      var changed = false;
      lines.forEach(function (l, i) {
        if (/^\s*void\s*\*/.test(skel[i] || '')) return;
        var nl = l.replace(new RegExp('(^|[^\\w*])\\*\\s*' + name + '\\b', 'g'),
          function (whole, pre) { changed = true; return pre + '*(' + type + ' *)' + name; });
        nl = nl.replace(new RegExp('\\b' + name + '\\s*\\[', 'g'),
          function () { changed = true; return '((' + type + ' *)' + name + ')['; });
        lines[i] = nl;
      });
      if (changed) {
        log.push('void ポインタ ' + name + ' は中身の型が分からないため、元の型（' + type + ' *）へキャストしてから読む形に直しました');
        refresh();
      }
    });
  })();

  /* 3. 同じブロックでの再宣言 → 欠けている兄弟変数の名前／代入に直す */
  (function () {
    var ids = blockIds();
    var seen = {};
    for (var i = 0; i < lines.length; i++) {
      var m = (skel[i] || '').match(declLineRe);
      if (!m || /extern/.test(m[2] || '')) continue;
      var key = ids[i] + ':' + m[5];
      if (!seen[key]) { seen[key] = i; continue; }
      /* 兄弟パターン（tomatoName/Stock/Price のような接頭辞×接尾辞）で
         欠けている名前が1つだけ決まるか */
      var groups = {}, suffixes = {};
      for (var j = 0; j < i; j++) {
        if (ids[j] !== ids[i]) continue;
        var dm = (skel[j] || '').match(declLineRe);
        if (!dm) continue;
        var nm = dm[5].match(/^([a-z]+)([A-Z][A-Za-z]*)$/);
        if (!nm) continue;
        groups[nm[1]] = groups[nm[1]] || {};
        groups[nm[1]][nm[2]] = true;
        suffixes[nm[2]] = true;
      }
      var missing = [];
      Object.keys(groups).forEach(function (pre) {
        Object.keys(suffixes).forEach(function (suf) {
          if (!groups[pre][suf]) missing.push(pre + suf);
        });
      });
      var dupType = m[3].replace(/\s+/g, ' ');
      if (missing.length === 1 && !m[4] && !m[6]) {
        var newName = missing[0];
        lines[i] = lines[i].replace(new RegExp('\\b' + m[5] + '\\b'), newName);
        log.push((i + 1) + '行目：「' + m[5] + '」の2回目の宣言は、並びから見て欠けていた「' + newName + '」の宣言に直しました');
        /* その変数を表示していない printf があれば、表示にも加える */
        var pre = newName.match(/^([a-z]+)/)[1];
        for (var p = i + 1; p < lines.length; p++) {
          if (!new RegExp('\\bprintf\\s*\\(').test(skel[p] || '')) continue;
          if (!new RegExp('\\b' + pre + 'Name\\b').test(skel[p] || '')) continue;
          if (new RegExp('\\b' + newName + '\\b').test(skel[p] || '')) break;
          var spec = dupType === 'double' || dupType === 'float' ? '%.1f' : '%d';
          var nl = lines[p].replace(/\\n"/, ' ' + spec + '円\\n"');
          if (nl !== lines[p]) {
            lines[p] = nl.replace(/\)\s*;\s*$/, ', ' + newName + ');');
            log.push((p + 1) + '行目：表示にも ' + newName + ' を加えました');
          }
          break;
        }
      } else if (m[8] != null) {
        lines[i] = m[1] + m[5] + ' = ' + m[8].trim() + ';';
        log.push((i + 1) + '行目：「' + m[5] + '」は宣言済みのため、2回目の宣言を代入に直しました');
      } else {
        lines[i] = '';
        log.push((i + 1) + '行目：「' + m[5] + '」の重なった宣言を取り除きました');
      }
      refresh();
      ids = blockIds();
    }
  })();

  /* 4. 構造体そのものへの ++ / -- → 数値メンバーを1つずつ */
  (function () {
    var structMembers = {};
    var text = lines.join('\n');
    var re = /typedef\s+struct\s*(?:[A-Za-z_]\w*)?\s*\{([^}]*)\}\s*([A-Za-z_]\w*)\s*;/g, m;
    while ((m = re.exec(text))) {
      var members = [];
      m[1].split(';').forEach(function (piece) {
        var mm = piece.trim().match(new RegExp('^(' + TYPE_RE + ')\\s+([A-Za-z_]\\w*)$'));
        if (mm && mm[1] !== 'char') members.push(mm[2]);
      });
      if (members.length) structMembers[m[2]] = members;
    }
    var re2 = /struct\s+([A-Za-z_]\w*)\s*\{([^}]*)\}\s*;/g;
    while ((m = re2.exec(text))) {
      var members2 = [];
      m[2].split(';').forEach(function (piece) {
        var mm = piece.trim().match(new RegExp('^(' + TYPE_RE + ')\\s+([A-Za-z_]\\w*)$'));
        if (mm && mm[1] !== 'char') members2.push(mm[2]);
      });
      if (members2.length) structMembers['struct ' + m[1]] = members2;
    }
    var structVars = {};
    lines.forEach(function (l, i) {
      var dm = (skel[i] || '').match(/^\s*(struct\s+[A-Za-z_]\w*|[A-Za-z_]\w*)\s+([A-Za-z_]\w*)\s*(?:=|;|\[)/);
      if (dm && structMembers[dm[1]]) structVars[dm[2]] = structMembers[dm[1]];
    });
    Object.keys(structVars).forEach(function (name) {
      lines.forEach(function (l, i) {
        var mm = (skel[i] || '').match(new RegExp('^(\\s*)' + name + '\\s*(\\+\\+|--)\\s*;\\s*$'));
        if (!mm) return;
        lines[i] = structVars[name].map(function (mem) {
          return mm[1] + name + '.' + mem + mm[2] + ';';
        }).join('\n');
        log.push((i + 1) + '行目：構造体 ' + name + ' そのものは増減できないため、メンバー（' +
          structVars[name].join('・') + '）を1つずつ' + (mm[2] === '++' ? '増やす' : '減らす') + '形に直しました');
      });
    });
    refresh();
  })();

  /* 5. 未初期化のまま使う変数 → 0 で初期化 */
  (function () {
    var ids = blockIds();
    var inStructDef = [], structDepth = 0;
    lines.forEach(function (l, i) {
      var sk = skel[i] || '';
      if (structDepth > 0) inStructDef.push(true);
      else inStructDef.push(/\b(struct|union|enum)\b[^;]*\{/.test(sk));
      if (/\b(struct|union|enum)\b[^;]*\{/.test(sk)) structDepth++;
      else if (structDepth > 0 && /^\s*\}/.test(sk)) structDepth--;
    });
    for (var i = 0; i < lines.length; i++) {
      if (ids[i] === 0 || inStructDef[i]) continue;
      var m = (skel[i] || '').match(declLineRe);
      if (!m || m[8] != null || m[6] || /extern|static/.test(m[2] || '')) continue;
      var name = m[5];
      var usedUninit = false;
      for (var j = i + 1; j < lines.length; j++) {
        if (ids[j] !== ids[i] && indentOf(lines[j]) <= indentOf(lines[i]) && (skel[j] || '').trim() === '}') break;
        var s = skel[j] || '';
        if (!new RegExp('\\b' + name + '\\b').test(s)) continue;
        if (new RegExp('\\b' + name + '\\s*=(?!=)').test(s) &&
            s.search(new RegExp('\\b' + name + '\\b')) >= s.search(new RegExp('\\b' + name + '\\s*=(?!=)')) - 0) {
          var assignAt = s.search(new RegExp('\\b' + name + '\\s*=(?!=)'));
          var useAt = s.search(new RegExp('\\b' + name + '\\b'));
          if (useAt === assignAt) break;
        }
        if (new RegExp('&\\s*' + name + '\\b').test(s)) break;
        if ((s.match(declLineRe) || [])[5] === name) break;
        usedUninit = true; break;
      }
      if (!usedUninit) continue;
      var init = m[4] ? 'NULL' : (m[3] === 'bool' || m[3] === '_Bool' ? 'false' : (m[3] === 'char' ? "'\\0'" : '0'));
      lines[i] = lines[i].replace(/;\s*$/, ' = ' + init + ';');
      log.push((i + 1) + '行目：変数 ' + name + ' は値が入っていないまま使われていたため、' + init + ' で初期化しました（入れたい値が決まっている場合は書き換えてください）');
      refresh();
    }
  })();

  /* 6. const 変数への代入 → const を外す */
  (function () {
    for (var i = 0; i < lines.length; i++) {
      var m = (skel[i] || '').match(declLineRe);
      if (!m || !/const/.test(m[2] || '') || m[4]) continue;
      var name = m[5], assigned = false;
      for (var j = i + 1; j < lines.length; j++) {
        var s = skel[j] || '';
        if (new RegExp('^\\s*' + name + '\\s*(=[^=]|\\+=|-=|\\*=|\\/=|%=|\\+\\+|--)').test(s)) { assigned = true; break; }
      }
      if (!assigned) continue;
      lines[i] = lines[i].replace(/\bconst\s+/, '');
      log.push((i + 1) + '行目：後で値を入れ直しているため、' + name + ' の const を外しました（const のままにしたい場合は、代入の方を消してください）');
      refresh();
    }
  })();

  /* 7. 文字列の中の引用符をそのまま書いた → \" にする */
  (function () {
    lines.forEach(function (l, i) {
      if (!/\b(printf|fprintf|sprintf|snprintf|puts|fputs)\s*\(/.test(skel[i] || '')) return;
      if (!/""[^\x00-\x7F\s;),+\-*\/%<>=!&|?:.\[\]{}"']+""/.test(skel[i] || '')) return;
      var nl = l.replace(/"([^"\\]*)"([^\x00-\x7F\s;),+\-*\/%<>=!&|?:.\[\]{}"']+)"([^"]*)"/,
        function (whole, a, bare, b) { return '"' + a + '\\"' + bare + '\\"' + b + '"'; });
      if (nl !== l) {
        lines[i] = nl;
        log.push((i + 1) + '行目：文字列の中で " を表示するときは \\" と書くため、その形に直しました');
      }
    });
    refresh();
  })();

  /* 8. 文字列を == で比べる → strcmp */
  (function () {
    var charArrays = {};
    lines.forEach(function (l, i) {
      var m = (skel[i] || '').match(/^\s*char\s+([A-Za-z_]\w*)\s*\[[^\]]*\]\s*(?:=|;)/);
      if (m) charArrays[m[1]] = true;
    });
    var changed = false;
    Object.keys(charArrays).forEach(function (name) {
      lines.forEach(function (l, i) {
        var nl = l.replace(new RegExp('\\b' + name + '\\s*(==|!=)\\s*("(?:\\\\.|[^"\\\\])*")', 'g'),
          function (whole, op, lit) { changed = true; return 'strcmp(' + name + ', ' + lit + ') ' + op + ' 0'; });
        nl = nl.replace(new RegExp('("(?:\\\\.|[^"\\\\])*")\\s*(==|!=)\\s*' + name + '\\b', 'g'),
          function (whole, lit, op) { changed = true; return 'strcmp(' + name + ', ' + lit + ') ' + op + ' 0'; });
        lines[i] = nl;
      });
    });
    if (changed) {
      if (!/#\s*include\s*<string\.h>/.test(lines.join('\n'))) {
        var lastInc = -1;
        lines.forEach(function (l, i) { if (/^\s*#\s*include\s*</.test(l)) lastInc = i; });
        lines.splice(lastInc + 1, 0, '#include <string.h>');
      }
      log.push('文字列の比較は == では中身を比べられないため、strcmp(...) == 0 の形に直しました');
      refresh();
    }
  })();

  /* 9. { } の無い else と字下げの食い違い → { } で囲む */
  (function () {
    for (var i = 0; i < lines.length; i++) {
      var t = (skel[i] || '').trim();
      if (!/^(\}\s*)?else(\s+if\s*\(.*\))?\s*$/.test(t)) continue;
      var body = -1, after = -1;
      for (var a = i + 1; a < lines.length; a++) { if ((skel[a] || '').trim() !== '') { body = a; break; } }
      if (body < 0) continue;
      var bodyT = (skel[body] || '').trim();
      if (bodyT.charAt(0) === '{' || !/;\s*$/.test(bodyT)) continue;
      for (var b = body + 1; b < lines.length; b++) { if ((skel[b] || '').trim() !== '') { after = b; break; } }
      if (after < 0) continue;
      var afterT = (skel[after] || '').trim();
      if (/^(else|case|default)\b/.test(afterT) || afterT.charAt(0) === '}' || !/;\s*$/.test(afterT)) continue;
      if (!(indentOf(lines[after]) >= indentOf(lines[body]) && indentOf(lines[after]) > indentOf(lines[i]))) continue;
      var end = after;
      for (var e = after + 1; e < lines.length; e++) {
        if ((skel[e] || '').trim() === '') continue;
        if (indentOf(lines[e]) >= indentOf(lines[body]) && /;\s*$/.test((skel[e] || '').trim())) { end = e; continue; }
        break;
      }
      lines[i] = lines[i].replace(/\s*$/, ' {');
      lines.splice(end + 1, 0, (lines[i].match(/^\s*/) || [''])[0] + '}');
      log.push((i + 1) + '行目：{ } が無いと else の効き目は次の1文だけのため、字下げどおりまとめて { } で囲みました');
      refresh();
    }
  })();

  /* 10. switch の break 忘れ（他の case は break している場合だけ） */
  (function () {
    for (var i = 0; i < lines.length; i++) {
      if (!/\bswitch\s*\(/.test(skel[i] || '')) continue;
      var open = -1, depth = 0, close = -1;
      for (var a = i; a < lines.length; a++) {
        var s = skel[a] || '';
        for (var j = 0; j < s.length; j++) {
          if (s[j] === '{') { if (open < 0) open = a; depth++; }
          else if (s[j] === '}') { depth--; if (depth === 0 && open >= 0) { close = a; break; } }
        }
        if (close >= 0) break;
      }
      if (open < 0 || close < 0) continue;
      var labels = [];
      var d = 0;
      for (var b = open; b <= close; b++) {
        var sb = skel[b] || '';
        var before = d;
        for (var k = 0; k < sb.length; k++) {
          if (sb[k] === '{') d++;
          else if (sb[k] === '}') d--;
        }
        if (before === 1 && /^\s*(case\b[^:]*|default)\s*:/.test(sb)) labels.push(b);
      }
      if (labels.length < 2) continue;
      var segs = labels.map(function (lab, idx) {
        var endLine = idx + 1 < labels.length ? labels[idx + 1] - 1 : close - 1;
        var hasStmt = false, hasExit = false;
        for (var q = lab; q <= endLine; q++) {
          var sq = (skel[q] || '').replace(/^\s*(case\b[^:]*|default)\s*:/, '');
          if (/;/.test(sq)) hasStmt = true;
          if (/\b(break|return|goto|continue)\b/.test(sq)) hasExit = true;
        }
        return { lab: lab, endLine: endLine, hasStmt: hasStmt, hasExit: hasExit,
                 raw: lines.slice(lab, endLine + 1).join('\n') };
      });
      var withBreak = segs.filter(function (sg) { return sg.hasExit; }).length;
      if (withBreak < Math.ceil(segs.length / 2)) continue;
      var inserted = 0;
      segs.forEach(function (sg, idx) {
        if (idx === segs.length - 1) return;
        if (!sg.hasStmt || sg.hasExit) return;
        if (/fallthrough|フォールスルー|意図的/.test(sg.raw)) return;
        var at = labels[idx + 1] + inserted;
        lines.splice(at, 0, (lines[labels[idx + 1] + inserted].match(/^\s*/) || [''])[0] + '    break;');
        inserted++;
        log.push((sg.lab + 1) + '行目：case の終わりに break が無く、次の case まで実行されてしまうため、break; を加えました');
      });
      if (inserted) refresh();
    }
  })();

  /* 11. 平均の割る数・関数名と演算の食い違い */
  (function () {
    functions().forEach(function (fn) {
      var params = fn.params === '' || fn.params === 'void' ? [] : fn.params.split(',');
      if (/average|mean/i.test(fn.name) && params.length >= 2) {
        for (var i = fn.open; i <= fn.close; i++) {
          var m = (skel[i] || '').match(/\/\s*(\d+(?:\.\d+)?)\s*;/);
          if (!m || parseFloat(m[1]) === params.length) continue;
          if (!/\+/.test(skel.slice(fn.open, i + 1).join('\n'))) continue;
          var divisor = m[1].indexOf('.') >= 0 ? params.length + '.0' : String(params.length);
          lines[i] = lines[i].replace(new RegExp('/\\s*' + m[1].replace('.', '\\.') + '(\\s*;)'), '/ ' + divisor + '$1');
          log.push((i + 1) + '行目：平均は「合計 ÷ 個数」なので、割る数を ' + m[1] + ' から ' + divisor + ' に直しました');
          refresh();
        }
      }
      var wantMinus = /^(subtract|minus|diff)/i.test(fn.name);
      if (wantMinus || /^(add|plus|sum)/i.test(fn.name)) {
        for (var j = fn.open; j <= fn.close; j++) {
          var rm = (skel[j] || '').match(/^(\s*return\s+[A-Za-z_]\w*\s*)([+-])(\s*[A-Za-z_]\w*\s*;\s*)$/);
          if (!rm) continue;
          var want = wantMinus ? '-' : '+';
          if (rm[2] === want) continue;
          lines[j] = lines[j].replace(/([+-])(\s*[A-Za-z_]\w*\s*;\s*)$/, want + '$2');
          log.push((j + 1) + '行目：関数名 ' + fn.name + ' と計算が合っていなかったため、' +
            (wantMinus ? '引き算' : '足し算') + 'に直しました');
          refresh();
        }
      }
    });
  })();

  /* 12. 「2倍にしたつもり」で別の変数を書き換えている */
  (function () {
    for (var i = 0; i < lines.length; i++) {
      var m = (skel[i] || '').match(/^\s*([A-Za-z_]\w*)\s*=\s*(\d+(?:\.\d+)?)\s*;\s*$/);
      if (!m) continue;
      var assigned = m[1], value = parseFloat(m[2]);
      var decls = {};
      for (var j = 0; j < i; j++) {
        var dm = (skel[j] || '').match(declLineRe);
        if (dm && dm[8] != null && /^-?\d+(?:\.\d+)?$/.test(dm[8].trim())) {
          decls[dm[5]] = { type: dm[3], init: parseFloat(dm[8]), line: j };
        }
      }
      if (!decls[assigned]) continue;
      var other = null;
      Object.keys(decls).forEach(function (name) {
        if (name === assigned) return;
        if (Math.abs(decls[name].init * 2 - value) > 1e-9) return;
        var product = new RegExp('\\b(' + name + '\\s*\\*\\s*' + assigned + '|' + assigned + '\\s*\\*\\s*' + name + ')\\b');
        var usedProduct = lines.some(function (l, idx) { return idx !== i && product.test(skel[idx] || ''); });
        if (usedProduct) other = name;
      });
      if (!other) continue;
      var mentionsDouble = lines.slice(i, i + 3).some(function (l) { return /2倍|二倍/.test(l); });
      if (!mentionsDouble) continue;
      lines[i] = lines[i].replace(new RegExp('^\\s*' + assigned + '\\b'),
        (lines[i].match(/^\s*/) || [''])[0] + other);
      log.push((i + 1) + '行目：「2倍」にしたいのは ' + other + ' の方のはずなので、' + assigned + ' ではなく ' + other + ' への代入に直しました');
      refresh();
    }
  })();

  return { code: lines.join('\n'), log: log };
}

function gengoCTrunc(s, n) { s = String(s).trim(); return s.length > n ? s.slice(0, n) + '…' : s; }

function gengoCExplainLine(t, raw, nextStartsBrace) {
  var m;
  if (!t) return null;
  
  if (t.charAt(0) === '#') {
    if (m = raw.match(/^#\s*include\s*[<"]([^>"]+)[>"]/)) return 'ライブラリ「' + m[1] + '」を読み込んでいます';
    if (m = raw.match(/^#\s*define\s+([A-Za-z_]\w*)/)) return 'マクロ ' + m[1] + ' を定義しています（この名前は右側の内容に置き換わります）';
    if (/^#\s*undef\b/.test(t)) return 'マクロの定義を取り消しています';
    if (/^#\s*(ifdef|ifndef|if)\b/.test(t)) return '条件によって、コンパイルする部分を分けています';
    if (/^#\s*else\b/.test(t)) return '条件に合わなかった場合の部分です';
    if (/^#\s*endif\b/.test(t)) return '条件分けの終わりです';
    return null;
  }
  if (t === '{' || t === '}' || t === '};') return null;
  
  if (m = t.match(/^struct\s+([A-Za-z_]\w*)\s*\{?$/)) return '構造体 ' + m[1] + ' の形を定義しています';
  if (/^typedef\b/.test(t)) return '型に別名（短い名前）を付けています';
  
  if ((nextStartsBrace || /\{\s*$/.test(t)) && !/;\s*$/.test(t)) {
    m = t.match(/^[A-Za-z_][\w\s\*]*?\b([A-Za-z_]\w*)\s*\([^;]*\)\s*\{?\s*$/);
    if (m && !/^(if|for|while|switch|return|sizeof|else|do)$/.test(m[1])) {
      return (m[1] === 'main')
        ? '関数 main を定義しています（プログラムはここから始まります）'
        : '関数 ' + m[1] + ' を定義しています';
    }
  }
  
  if (m = raw.match(/^else\s+if\s*\((.*)\)\s*\{?\s*$/)) return 'そうでなく、条件「' + gengoCTrunc(m[1], 30) + '」が成り立つかどうかを判定しています';
  if (m = raw.match(/^if\s*\((.*)\)\s*\{?\s*$/)) return '条件「' + gengoCTrunc(m[1], 30) + '」が成り立つかどうかを判定しています';
  if (/^else\b/.test(t)) return 'そうでない場合の処理です';
  if (m = t.match(/^for\s*\((.*)\)\s*\{?\s*$/)) {
    var parts = m[1].split(';');
    if (parts.length === 3) {
      return '繰り返しです（最初に「' + gengoCTrunc(parts[0], 18) + '」、条件「' + gengoCTrunc(parts[1], 22) + '」が成り立つ間くり返し、毎回「' + gengoCTrunc(parts[2], 18) + '」をします）';
    }
    return '繰り返しの始まりです';
  }
  if (m = raw.match(/^while\s*\((.*)\)\s*\{?\s*$/)) return '条件「' + gengoCTrunc(m[1], 30) + '」が成り立つ間、繰り返しています';
  if (/^do\b/.test(t)) return 'まず1回実行してから、条件を見て繰り返す処理の始まりです';
  if (m = raw.match(/^switch\s*\((.*)\)\s*\{?\s*$/)) return '「' + gengoCTrunc(m[1], 25) + '」の値によって、処理を分けています';
  if (m = raw.match(/^case\s+(.+?)\s*:\s*$/)) return '値が ' + gengoCTrunc(m[1], 20) + ' の場合の処理です';
  if (/^default\s*:/.test(t)) return 'どれにも当てはまらない場合の処理です';
  if (/^break\s*;\s*$/.test(t)) return '繰り返し（または switch）を途中で抜けます';
  if (/^continue\s*;\s*$/.test(t)) return '次の繰り返しへ進みます';
  if (/^return\s*;\s*$/.test(t)) return '関数の処理を終えて戻ります';
  if (m = raw.match(/^return\s+(.+?)\s*;\s*$/)) return '結果として「' + gengoCTrunc(m[1], 30) + '」を返しています';
  
  m = t.match(/^(?:const\s+|static\s+|extern\s+|register\s+|volatile\s+|unsigned\s+|signed\s+)*(int|double|float|char|long|short|void|size_t|FILE|struct\s+[A-Za-z_]\w*|enum\s+[A-Za-z_]\w*)\s+(.+?)\s*;\s*$/);
  if (m && m[2].indexOf('(') < 0) {
    var d0 = m[2].split(',')[0].trim();
    var nm = d0.match(/^[*\s]*([A-Za-z_]\w*)/);
    if (nm) {
      var hasInit = d0.indexOf('=') >= 0;
      if (/\[[^\]]*\]/.test(d0)) return '配列 ' + nm[1] + ' を用意しています' + (hasInit ? '（最初から値が入っています）' : '');
      if (/^\s*\*/.test(d0)) return 'ポインタ変数 ' + nm[1] + ' を宣言しています' + (hasInit ? '（指す先も決めています）' : '');
      return '変数 ' + nm[1] + ' を宣言しています' + (hasInit ? '（最初に値を入れています）' : '');
    }
  }
  
  if (m = t.match(/^([A-Za-z_][\w.\[\]\->]*)\s*(\+\+|--)\s*;\s*$/)) return m[1] + ' を1' + (m[2] === '++' ? '増やして' : '減らして') + 'います';
  if (m = t.match(/^(\+\+|--)\s*([A-Za-z_][\w.\[\]\->]*)\s*;\s*$/)) return m[2] + ' を1' + (m[1] === '++' ? '増やして' : '減らして') + 'います';
  
  if (m = t.match(/^([A-Za-z_][\w.\[\]\->]*)\s*(\+=|-=|\*=|\/=|%=)/)) {
    var ops = { '+=': 'に値を足して', '-=': 'から値を引いて', '*=': 'に値を掛けて', '/=': 'を値で割って', '%=': 'の余りを取って' };
    return m[1] + (ops[m[2]] || 'の値を') + '更新しています';
  }
  
  var eqIdx = -1, dd2 = 0;
  for (var ci = 0; ci < t.length; ci++) {
    var ch2 = t[ci];
    if (ch2 === '(' || ch2 === '[') dd2++;
    else if (ch2 === ')' || ch2 === ']') dd2--;
    else if (ch2 === '=' && dd2 === 0) {
      var prev = t[ci - 1] || '', next = t[ci + 1] || '';
      if (prev !== '=' && prev !== '!' && prev !== '<' && prev !== '>' && next !== '=') { eqIdx = ci; break; }
    }
  }
  if (eqIdx > 0) {
    var lhs = t.slice(0, eqIdx).trim(), rhs = t.slice(eqIdx + 1).replace(/\s*;\s*$/, '').trim();
    var lhsDisp = lhs, mm2;
    if (mm2 = lhs.match(/^([A-Za-z_]\w*)\s*\[/)) lhsDisp = '配列 ' + mm2[1] + ' の要素';
    else if (lhs.charAt(0) === '*') lhsDisp = 'ポインタ ' + lhs.slice(1).trim() + ' の指す先';
    else if (mm2 = lhs.match(/^([A-Za-z_]\w*)\s*(?:\.|->)\s*(\w+)$/)) lhsDisp = mm2[1] + ' の ' + mm2[2];
    if (/^(getchar)\s*\(/.test(rhs)) return lhsDisp + ' に、入力された1文字を入れています';
    if (rhs.charAt(0) === '"') return lhsDisp + ' に文字列を入れています';
    if (/^-?\d/.test(rhs)) return lhsDisp + ' に ' + gengoCTrunc(rhs, 20) + ' を入れています';
    if (mm2 = rhs.match(/^fopen\s*\(/)) return lhsDisp + ' に、開いたファイルの手がかりを入れています';
    if (mm2 = rhs.match(/^(malloc|calloc|realloc)\s*\(/)) return lhsDisp + ' に、確保したメモリの場所を入れています';
    if (mm2 = rhs.match(/^([A-Za-z_]\w*)\s*\(/)) return lhsDisp + ' に ' + mm2[1] + '（…）の結果を入れています';
    if (/^[A-Za-z_]\w*$/.test(rhs)) return lhsDisp + ' に ' + rhs + ' の中身を入れています';
    if (/[+\-*\/%]/.test(rhs)) return lhsDisp + ' に計算した結果を入れています';
    return lhsDisp + ' に値を入れています';
  }
  
  if (/^printf\s*\(/.test(t)) return '文字や値を画面に表示しています';
  if (/^fprintf\s*\(/.test(t)) return 'ファイルへ文字や値を書き込んでいます';
  if (/^sprintf\s*\(/.test(t)) return '文字や値を文字列の中に書き込んでいます';
  if (/^(fscanf|scanf|sscanf)\s*\(/.test(t)) {
    var names = [];
    var am;
    var ampRe = /&\s*([A-Za-z_]\w*)/g;
    while ((am = ampRe.exec(raw))) names.push(am[1]);
    return '入力から読み取って' + (names.length ? '、変数 ' + names.join('、') + ' に入れています' : 'います');
  }
  if (/^fclose\s*\(/.test(t)) return 'ファイルを閉じています';
  if (/^free\s*\(/.test(t)) return '確保したメモリを解放しています';
  if (/^puts\s*\(/.test(t)) return '文字列を画面に表示しています';
  if (/^putchar\s*\(/.test(t)) return '1文字を画面に表示しています';
  if (m = t.match(/^([A-Za-z_]\w*)\s*\(/)) return m[1] + ' を呼び出しています';
  return null;
}

function gengoCBuildExplained(code, tabName) {
  if (typeof gengoCDetectNonC === 'function' && gengoCDetectNonC(code, tabName)) return code;
  var lines = code.split('\n').filter(function (l) { return !/^\s*\/\/ 📖/.test(l); });
  var scan = gengoCScan(lines.join('\n'));
  var skel = scan.skelLines;
  var depths = gengoCDepths(skel);
  var out = [];
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i], trimmed = line.trim();
    var sk = (skel[i] || '').trim();
    if (!trimmed || !sk) { out.push(line); continue; }
    
    var prevBackslash = i > 0 && /\\\s*$/.test(lines[i - 1]);
    if (scan.blockStart[i] || prevBackslash || depths.paren[i] > 0) { out.push(line); continue; }
    var nxt = null;
    for (var ni = i + 1; ni < skel.length; ni++) { if (skel[ni].trim() !== '') { nxt = skel[ni].trim(); break; } }
    var text = null;
    try { text = gengoCExplainLine(sk, trimmed, nxt !== null && nxt.charAt(0) === '{'); } catch (e) { text = null; }
    if (text) out.push((line.match(/^\s*/) || [''])[0] + '// 📖 ' + text);
    out.push(line);
  }
  return out.join('\n');
}
