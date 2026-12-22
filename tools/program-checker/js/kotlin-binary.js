

"use strict";

function gengoKtSkipTemplate(line, i) {
  var depth = 1;
  while (i < line.length) {
    var c = line[i];
    if (c === '{') { depth++; i++; continue; }
    if (c === '}') { depth--; i++; if (depth === 0) return i; continue; }
    if (c === '"') {
      if (line.substr(i, 3) === '"""') {
        var e = line.indexOf('"""', i + 3);
        i = (e < 0) ? line.length : e + 3;
        continue;
      }
      i++;
      while (i < line.length) {
        if (line[i] === '\\') { i += 2; continue; }
        if (line[i] === '"') { i++; break; }
        if (line[i] === '$' && line[i + 1] === '{') { i = gengoKtSkipTemplate(line, i + 2); continue; }
        i++;
      }
      continue;
    }
    if (c === "'") {
      i++;
      while (i < line.length) {
        if (line[i] === '\\') { i += 2; continue; }
        if (line[i] === "'") { i++; break; }
        i++;
      }
      continue;
    }
    if (c === '/' && line[i + 1] === '/') return line.length;
    if (c === '/' && line[i + 1] === '*') {
      var e2 = line.indexOf('*/', i + 2);
      i = (e2 < 0) ? line.length : e2 + 2;
      continue;
    }
    i++;
  }
  return i;
}

function gengoKtScan(code) {
  if (code.charCodeAt(0) === 0xFEFF) code = code.slice(1); 
  var rawLines = code.split('\n');
  var skelLines = [], blockStart = [];
  var lexErrors = [];
  var state = 'code'; 
  var blockDepth = 0, blockStartLine = 0, rawStartLine = 0;
  for (var li = 0; li < rawLines.length; li++) {
    var line = rawLines[li];
    blockStart.push(state !== 'code'); 
    var skel = '', i = 0;
    while (i < line.length) {
      if (state === 'block') {
        if (line.substr(i, 2) === '/*') { blockDepth++; i += 2; }
        else if (line.substr(i, 2) === '*/') { blockDepth--; i += 2; if (blockDepth === 0) state = 'code'; }
        else i++;
        continue;
      }
      if (state === 'raw') {
        if (line.substr(i, 3) === '"""') { state = 'code'; skel += '""'; i += 3; }
        else i++;
        continue;
      }
      
      var c = line[i], n = (i + 1 < line.length) ? line[i + 1] : '';
      if (c === '/' && n === '/') { i = line.length; break; }
      if (c === '/' && n === '*') { state = 'block'; blockDepth = 1; blockStartLine = li + 1; skel += ' '; i += 2; continue; }
      if (c === '"' && line.substr(i, 3) === '"""') { state = 'raw'; rawStartLine = li + 1; skel += '""'; i += 3; continue; }
      if (c === '"') {
        
        skel += '""'; i++;
        var closed = false;
        while (i < line.length) {
          var sc = line[i];
          if (sc === '\\') { i += 2; continue; }
          if (sc === '"') { closed = true; i++; break; }
          if (sc === '$' && line[i + 1] === '{') { i = gengoKtSkipTemplate(line, i + 2); continue; }
          i++;
        }
        if (!closed) {
          lexErrors.push({
            line: li + 1, level: 'err', kind: 'kt-lex',
            title: '文字列が閉じていません',
            hint: '行の終わりまでに " がもう1つ必要です。文字列は1行の中で閉じてください（複数行にわたる文字列は """ で囲む生文字列が使えます）。'
          });
        }
        continue;
      }
      if (c === "'") {
        
        skel += "''"; i++;
        var cclosed = false;
        while (i < line.length) {
          var cc = line[i];
          if (cc === '\\') { i += 2; continue; }
          if (cc === "'") { cclosed = true; i++; break; }
          i++;
        }
        if (!cclosed) {
          lexErrors.push({
            line: li + 1, level: 'err', kind: 'kt-lex',
            title: '文字リテラルが閉じていません',
            hint: "行の終わりまでに ' がもう1つ必要です。1文字は 'a' のように書きます。"
          });
        }
        continue;
      }
      skel += c; i++;
    }
    skelLines.push(skel);
  }
  if (state === 'block') {
    lexErrors.push({
      line: blockStartLine, level: 'err', kind: 'kt-lex',
      title: 'コメント（/* 〜 */）が閉じていません',
      hint: '/* で始めたコメントは */ で閉じます。Kotlin のブロックコメントは入れ子にできますが、開いた分だけ */ が必要です。'
    });
  }
  if (state === 'raw') {
    lexErrors.push({
      line: rawStartLine, level: 'err', kind: 'kt-lex',
      title: '生文字列（"""）が閉じていません',
      hint: '""" で始めた生文字列は、もう一度 """ を書いて閉じます。'
    });
  }
  return { skelLines: skelLines, blockStart: blockStart, lexErrors: lexErrors };
}

function gengoKtLineStarts(lines) {
  var starts = [0];
  for (var i = 0; i < lines.length; i++) starts.push(starts[i] + lines[i].length + 1);
  return starts;
}
function gengoKtLineOf(starts, idx) {
  var lo = 0, hi = starts.length - 1;
  while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (starts[mid] <= idx) lo = mid; else hi = mid - 1; }
  return lo + 1;
}


// ===== Kotlin意味チェック（未定義の名前・val再代入・型の不一致） =====
// 文字列・コメントを伏せた骨格（skelText）に対して行う。完全なコンパイラではないため、
// 未定義の名前は「別のファイル・親クラスにある場合は問題なし」と添えて注意として出す。
var GENGO_KT_KNOWN = {};
('println print readLine readln readlnOrNull listOf mutableListOf arrayListOf setOf mutableSetOf ' +
 'mapOf mutableMapOf hashMapOf hashSetOf arrayOf intArrayOf longArrayOf doubleArrayOf floatArrayOf ' +
 'booleanArrayOf charArrayOf byteArrayOf emptyList emptySet emptyMap listOfNotNull setOfNotNull ' +
 'TODO check checkNotNull require requireNotNull assert error repeat runBlocking launch async delay ' +
 'withContext coroutineScope supervisorScope flow flowOf emit collect let run apply also with lazy ' +
 'synchronized toString hashCode equals compareTo copy component1 component2 component3 component4 component5 ' +
 'true false null this super it field backing value name length size indices first last ' +
 'setContentView findViewById startActivity finish getString getDrawable intent resources ' +
 'applicationContext baseContext contentResolver layoutInflater supportFragmentManager lifecycleScope viewModelScope ' +
 'remember mutableStateOf derivedStateOf rememberCoroutineScope collectAsState collectAsStateWithLifecycle ' +
 'assertEquals assertTrue assertFalse assertNull assertNotNull assertThrows fail ' +
 'minOf maxOf abs sqrt pow sin cos tan floor ceil round random shuffled sorted reversed ' +
 'joinToString split trim uppercase lowercase replace contains startsWith endsWith substring indexOf ' +
 'toInt toLong toDouble toFloat toStringOrNull toIntOrNull toDoubleOrNull isEmpty isNotEmpty isBlank isNotBlank ' +
 'forEach map filter reduce fold sum average count any all none find firstOrNull lastOrNull getOrNull ' +
 'unitOf Pair Triple downTo step until to shl shr ushr and or xor inv rangeTo rangeUntil')
 .split(/\s+/).forEach(function (w) { GENGO_KT_KNOWN[w] = true; });
var GENGO_KT_KEYWORDS = {};
('as break class continue do else false for fun if in interface is null object package return super ' +
 'this throw true try typealias typeof val var when while by catch constructor delegate dynamic field ' +
 'finally get import init param property receiver set setparam where actual abstract annotation companion ' +
 'const crossinline data enum expect external final infix inline inner internal lateinit noinline open ' +
 'operator out override private protected public reified sealed suspend tailrec vararg it')
 .split(/\s+/).forEach(function (w) { GENGO_KT_KEYWORDS[w] = true; });

function gengoKtCollectDecls(skelText) {
  var declared = {}, valDecls = {}, varNames = {}, typedDecls = {}, inferredDecls = {};
  var wildcardImport = false;
  var m;
  var importRe = /^[ \t]*import[ \t]+([\w.]+)(\.\*)?(?:[ \t]+as[ \t]+([A-Za-z_]\w*))?/gm;
  while ((m = importRe.exec(skelText))) {
    if (m[2]) wildcardImport = true;
    var last = m[1].split('.').pop();
    if (last) declared[last] = true;
    if (m[3]) declared[m[3]] = true;
  }
  var declRe = /\b(?:class|interface|object|typealias|enum\s+class|data\s+class|sealed\s+class|sealed\s+interface|annotation\s+class|value\s+class)\s+([A-Za-z_]\w*)/g;
  while ((m = declRe.exec(skelText))) declared[m[1]] = true;
  var funRe = /\bfun\s+(?:<[^>]*>\s*)?(?:[A-Za-z_][\w.<>?]*\.)?([A-Za-z_]\w*)\s*\(/g;
  while ((m = funRe.exec(skelText))) declared[m[1]] = true;
  var typeParamRe = /\b(?:fun|class|interface)\s*<([^>]*)>/g;
  while ((m = typeParamRe.exec(skelText))) {
    m[1].split(',').forEach(function (part) {
      var nm = part.trim().match(/^(?:in|out|reified)?\s*([A-Za-z_]\w*)/);
      if (nm) declared[nm[1]] = true;
    });
  }
  // val / var（型付き・型推論・分解宣言）
  var varRe = /\b(val|var)\s+(?:\(\s*([^)]*)\)|([A-Za-z_]\w*)\s*(?::\s*([A-Za-z_][\w.]*\??))?\s*(?:=|by\b)?)/g;
  while ((m = varRe.exec(skelText))) {
    if (m[2]) {
      m[2].split(',').forEach(function (part) {
        var nm = part.trim().match(/^([A-Za-z_]\w*)/);
        if (nm) declared[nm[1]] = true;
      });
      continue;
    }
    if (!m[3]) continue;
    declared[m[3]] = true;
    if (m[1] === 'val' && !(m[3] in valDecls)) valDecls[m[3]] = m.index;
    if (m[1] === 'var') varNames[m[3]] = true;
    if (m[4] && !(m[3] in typedDecls)) typedDecls[m[3]] = m[4];
  }
  // 引数（関数・コンストラクタ・catch）の名前： (名前: 型, ...) の形
  var parenRe = /\(([^()]*)\)/g;
  while ((m = parenRe.exec(skelText))) {
    if (m[1].indexOf(':') < 0) continue;
    m[1].split(',').forEach(function (part) {
      var nm = part.trim().match(/^(?:val\s+|var\s+|vararg\s+)?([A-Za-z_]\w*)\s*:/);
      if (nm) declared[nm[1]] = true;
    });
  }
  var forRe = /\bfor\s*\(\s*(?:\(\s*([^)]*)\)|([A-Za-z_]\w*))\s+in\b/g;
  while ((m = forRe.exec(skelText))) {
    if (m[2]) declared[m[2]] = true;
    if (m[1]) m[1].split(',').forEach(function (part) {
      var nm = part.trim().match(/^([A-Za-z_]\w*)/);
      if (nm) declared[nm[1]] = true;
    });
  }
  var lambdaRe = /\{\s*([A-Za-z_][\w\s,:<>?.]*?)\s*->/g;
  while ((m = lambdaRe.exec(skelText))) {
    m[1].split(',').forEach(function (part) {
      var nm = part.trim().match(/^([A-Za-z_]\w*)/);
      if (nm) declared[nm[1]] = true;
    });
  }
  return {
    declared: declared, valDecls: valDecls, varNames: varNames,
    typedDecls: typedDecls, wildcardImport: wildcardImport
  };
}

function gengoKtLiteralKind(rhs) {
  var t = String(rhs || '').trim().replace(/;$/, '').trim();
  if (t === '""') return 'String';
  if (t === "''") return 'Char';
  if (t === 'true' || t === 'false') return 'Boolean';
  if (t === 'null') return 'null';
  if (/^-?\d[\d_]*[lL]$/.test(t)) return 'Long';
  if (/^-?\d[\d_]*$/.test(t)) return 'Int';
  if (/^-?(?:\d[\d_]*)?\.\d[\d_]*(?:[eE][+-]?\d+)?[fF]$/.test(t) || /^-?\d[\d_]*[eE][+-]?\d+[fF]$/.test(t)) return 'Float';
  if (/^-?(?:\d[\d_]*)?\.\d[\d_]*(?:[eE][+-]?\d+)?$/.test(t) || /^-?\d[\d_]*[eE][+-]?\d+$/.test(t)) return 'Double';
  return null;
}
// 宣言型にそのリテラルを入れられるか。判定できない型は true（指摘しない）。
function gengoKtLiteralFits(typeName, kind) {
  if (!kind) return true;
  var nullable = /\?$/.test(typeName);
  var base = typeName.replace(/\?$/, '').split('.').pop();
  if (kind === 'null') return nullable;
  switch (base) {
    case 'Int': case 'Short': case 'Byte': return kind === 'Int';
    case 'Long': return kind === 'Int' || kind === 'Long';
    case 'Double': return kind === 'Double';
    case 'Float': return kind === 'Float';
    case 'String': return kind === 'String';
    case 'Char': return kind === 'Char';
    case 'Boolean': return kind === 'Boolean';
    default: return true;
  }
}
function gengoKtKindLabel(kind) {
  return { Int: '整数', Long: 'Longの整数（末尾L）', Double: '小数（Double）', Float: 'Floatの小数（末尾f）',
    String: '文字列', Char: '1文字（Char）', Boolean: '真偽値（true/false）', null: 'null' }[kind] || kind;
}

function gengoKtSemanticIssues(skelLines, skelText, starts, otherSkelText) {
  var issues = [];
  var info = gengoKtCollectDecls(skelText);
  var declared = info.declared;
  if (otherSkelText) {
    var other = gengoKtCollectDecls(otherSkelText);
    Object.keys(other.declared).forEach(function (k) { declared[k] = true; });
    if (other.wildcardImport) info.wildcardImport = true;
  }
  var m;
  // カッコの深さ（名前付き引数の判定用）
  var depthAt = new Array(skelText.length + 1);
  var depth = 0;
  for (var di = 0; di < skelText.length; di++) {
    depthAt[di] = depth;
    if (skelText[di] === '(') depth++;
    else if (skelText[di] === ')') depth = Math.max(0, depth - 1);
  }
  depthAt[skelText.length] = depth;
  function prevNonSpace(idx) {
    var j = idx - 1;
    while (j >= 0 && /\s/.test(skelText[j])) j--;
    return j >= 0 ? skelText[j] : '';
  }
  function nextNonSpace(idx) {
    var j = idx;
    while (j < skelText.length && /\s/.test(skelText[j])) j++;
    return j < skelText.length ? skelText[j] : '';
  }

  // ---- val への再代入 ----
  Object.keys(info.valDecls).forEach(function (name) {
    if (info.varNames[name]) return; // 同名の var がある場合はシャドーイングの可能性があり指摘しない
    var re = new RegExp('\\b' + name + '\\s*(\\+\\+|--|\\+=|-=|\\*=|\\/=|%=|=(?![=>]))', 'g');
    var mm;
    while ((mm = re.exec(skelText))) {
      var before = skelText.slice(Math.max(0, mm.index - 60), mm.index);
      if (/\b(?:val|var)\s+$/.test(before)) continue; // 宣言そのもの（val x = ...）
      if (prevNonSpace(mm.index) === '.') continue; // プロパティ
      if (mm[1] === '=' && depthAt[mm.index] > 0 && (prevNonSpace(mm.index) === '(' || prevNonSpace(mm.index) === ',')) continue; // 名前付き引数
      issues.push({
        line: gengoKtLineOf(starts, mm.index), level: 'err', kind: 'kt-val-reassign',
        title: 'val「' + name + '」に再代入しています',
        hint: 'val は読み取り専用で、あとから値を変えられません。値を変えたいなら宣言を var に変えてください。変えない値は val のままが安全です。'
      });
      break;
    }
    var preRe = new RegExp('(\\+\\+|--)\\s*' + name + '\\b', 'g');
    if (preRe.test(skelText) && !issues.some(function (x) { return x.kind === 'kt-val-reassign' && x.title.indexOf(name) >= 0; })) {
      issues.push({
        line: gengoKtLineOf(starts, preRe.lastIndex), level: 'err', kind: 'kt-val-reassign',
        title: 'val「' + name + '」に再代入しています',
        hint: 'val は読み取り専用で、++ / -- でも値を変えられません。値を変えたいなら宣言を var に変えてください。'
      });
    }
  });

  // ---- 型の不一致（宣言時・再代入時・return時） ----
  var declInitRe = /\b(val|var)\s+([A-Za-z_]\w*)\s*:\s*([A-Za-z_][\w.]*\??)\s*=\s*([^\n;]+)/g;
  while ((m = declInitRe.exec(skelText))) {
    var kind = gengoKtLiteralKind(m[4]);
    if (kind && !gengoKtLiteralFits(m[3], kind)) {
      issues.push({
        line: gengoKtLineOf(starts, m.index), level: 'err', kind: 'kt-type-mismatch',
        title: '型が合いません（' + m[2] + ' は ' + m[3] + ' 型なのに、' + gengoKtKindLabel(kind) + 'を入れています）',
        hint: 'Kotlin では宣言した型と違う型の値は入れられません。型を値に合わせるか、値を ' + m[3].replace(/\?$/, '') +
          ' 型に変換してください（例：数値なら toInt() / toDouble()、文字列なら toString()）。null を入れたい場合は型に ? を付けます。'
      });
    }
  }
  // 型推論された var への、違う型のリテラルの再代入
  var inferRe = /\bvar\s+([A-Za-z_]\w*)\s*=\s*([^\n;]+)/g;
  var inferred = {};
  while ((m = inferRe.exec(skelText))) {
    var k0 = gengoKtLiteralKind(m[2]);
    if (k0 && !(m[1] in inferred)) inferred[m[1]] = k0;
  }
  Object.keys(inferred).forEach(function (name) {
    var re2 = new RegExp('^\\s*' + name + '\\s*=\\s*([^\\n;]+)', 'gm');
    var mm2;
    while ((mm2 = re2.exec(skelText))) {
      var k1 = gengoKtLiteralKind(mm2[1]);
      if (!k1) continue;
      var fits = (inferred[name] === 'Long' && (k1 === 'Int' || k1 === 'Long'))
        ? false // Int を Long 変数へは暗黙変換されない
        : k1 === inferred[name];
      if (inferred[name] === 'Long' && k1 === 'Long') fits = true;
      if (!fits) {
        issues.push({
          line: gengoKtLineOf(starts, mm2.index), level: 'err', kind: 'kt-type-mismatch',
          title: '型が合いません（' + name + ' は ' + inferred[name] + ' 型なのに、' + gengoKtKindLabel(k1) + 'を入れています）',
          hint: '最初に入れた値で型が決まっています（型推論）。あとから違う型の値は入れられません。変換するか、別の変数を使ってください。'
        });
        break;
      }
    }
  });
  // 型付き var への再代入
  Object.keys(info.typedDecls).forEach(function (name) {
    if (!(name in info.varNames)) return;
    var re3 = new RegExp('^\\s*' + name + '\\s*=\\s*([^\\n;]+)', 'gm');
    var mm3;
    while ((mm3 = re3.exec(skelText))) {
      var k2 = gengoKtLiteralKind(mm3[1]);
      if (k2 && !gengoKtLiteralFits(info.typedDecls[name], k2)) {
        issues.push({
          line: gengoKtLineOf(starts, mm3.index), level: 'err', kind: 'kt-type-mismatch',
          title: '型が合いません（' + name + ' は ' + info.typedDecls[name] + ' 型なのに、' + gengoKtKindLabel(k2) + 'を入れています）',
          hint: '宣言した型と違う型の値は入れられません。値を変換するか、宣言の型を見直してください。'
        });
        break;
      }
    }
  });
  // return の型
  var funRetRe = /\bfun\s+(?:[A-Za-z_][\w.<>?]*\.)?([A-Za-z_]\w*)\s*\([^)]*\)\s*:\s*([A-Za-z_][\w.]*\??)/g;
  while ((m = funRetRe.exec(skelText))) {
    var rest = skelText.slice(m.index, m.index + 2000);
    var nextFun = rest.slice(10).search(/\bfun\s/);
    if (nextFun >= 0) rest = rest.slice(0, nextFun + 10);
    var rm = /\breturn\s+([^\n;}]+)/.exec(rest);
    if (rm) {
      var rk = gengoKtLiteralKind(rm[1]);
      if (rk && !gengoKtLiteralFits(m[2], rk)) {
        issues.push({
          line: gengoKtLineOf(starts, m.index + rm.index), level: 'err', kind: 'kt-return-type',
          title: '関数「' + m[1] + '」の戻り値の型（' + m[2] + '）と return の値が合いません',
          hint: '宣言した戻り値の型と、実際に return する値の型をそろえてください。'
        });
      }
    }
  }

  // ---- 未定義の名前 ----
  if (!info.wildcardImport) {
    var reported = {};
    var tokenRe = /[A-Za-z_]\w*/g;
    var tm;
    while ((tm = tokenRe.exec(skelText))) {
      var name2 = tm[0];
      if (reported[name2] || declared[name2] || GENGO_KT_KNOWN[name2] || GENGO_KT_KEYWORDS[name2]) continue;
      if (/^[A-Z]/.test(name2)) continue; // 型・クラス名は対象外（import先の型が多い）
      var prev = prevNonSpace(tm.index);
      if (prev === '.' || prev === '@') continue; // メンバー・アノテーション
      if (skelText.slice(Math.max(0, tm.index - 2), tm.index) === '::') continue;
      var afterIdx = tm.index + name2.length;
      var nxt = nextNonSpace(afterIdx);
      if (nxt === '@') continue; // ラベル
      // 名前付き引数 name = value
      if (nxt === '=' && skelText[afterIdx + (skelText.slice(afterIdx).match(/^\s*/) || [''])[0].length + 1] !== '=' &&
          depthAt[tm.index] > 0 && (prev === '(' || prev === ',')) continue;
      // import / package 行
      var lineStart = skelText.lastIndexOf('\n', tm.index) + 1;
      if (/^\s*(import|package)\b/.test(skelText.slice(lineStart, tm.index))) continue;
      // 宣言位置（val/var/fun/class の直後）は宣言収集済みのはずだが念のため
      var beforeText = skelText.slice(Math.max(0, tm.index - 30), tm.index);
      if (/\b(val|var|fun|class|object|interface|typealias)\s+$/.test(beforeText)) continue;
      if (/\b(is|as)\s+$/.test(beforeText)) continue;
      reported[name2] = true;
      // 似た名前の候補
      var cand = null;
      Object.keys(declared).forEach(function (d) {
        if (d.toLowerCase() === name2.toLowerCase() && d !== name2) cand = d;
      });
      issues.push({
        line: gengoKtLineOf(starts, tm.index), level: 'warn', kind: 'kt-undefined',
        title: '「' + name2 + '」という名前の定義が見当たりません',
        hint: (cand ? 'もしかして「' + cand + '」ですか？大文字・小文字も区別されます。' : '綴り違いか、定義する前に使っている可能性があります。') +
          'このファイルと他のタブの中では定義が見つかりませんでした（別のファイルや親クラス、ライブラリにある場合は問題ありません）。'
      });
      if (Object.keys(reported).length >= 10) break;
    }
  }
  return issues;
}

function gengoKtCheck(code, otherCode) {
  var issues = [], infos = [];
  if (!code || !code.trim()) return { issues: issues, infos: infos };
  var scan = gengoKtScan(code);
  issues = issues.concat(scan.lexErrors);
  var skelLines = scan.skelLines;
  var skelText = skelLines.join('\n');
  var starts = gengoKtLineStarts(skelLines);
  var m;

  
  for (var li = 0; li < skelLines.length; li++) {
    var s = skelLines[li];
    for (var ci = 0; ci < s.length; ci++) {
      var cd = s.charCodeAt(ci);
      if ((cd >= 0xFF01 && cd <= 0xFF5E) || cd === 0x3000 ||
          (cd >= 0x3041 && cd <= 0x30FF) || (cd >= 0x4E00 && cd <= 0x9FAF)) {
        issues.push({
          line: li + 1, level: 'err', kind: 'kt-fullwidth',
          title: '全角文字「' + s[ci] + '」が混ざっています',
          hint: 'プログラムの記号や英数字は半角で書きます。「🪄 自動訂正」で半角に直せます（文字列とコメントの中身は変わりません）。'
        });
        break; 
      }
    }
  }

  
  (function () {
    var stack = []; 
    var pairs = { ')': '(', ']': '[', '}': '{' };
    for (var idx = 0; idx < skelText.length; idx++) {
      var ch = skelText[idx];
      if (ch === '(' || ch === '[' || ch === '{') {
        stack.push({ ch: ch, line: gengoKtLineOf(starts, idx) });
      } else if (pairs[ch]) {
        if (!stack.length) {
          issues.push({
            line: gengoKtLineOf(starts, idx), level: 'err', kind: 'kt-bracket',
            title: '閉じカッコ「' + ch + '」に対応する開きカッコがありません',
            hint: 'カッコの数を数えてみてください。開きカッコの消し忘れか、閉じカッコの書き過ぎです。'
          });
          return;
        }
        var top = stack.pop();
        if (top.ch !== pairs[ch]) {
          issues.push({
            line: gengoKtLineOf(starts, idx), level: 'err', kind: 'kt-bracket',
            title: 'カッコの種類が合っていません（' + top.line + '行目の「' + top.ch + '」に「' + ch + '」で閉じています）',
            hint: '開いたカッコと同じ種類のカッコで閉じます。（ ）［ ］｛ ｝の組み合わせを確認してください。'
          });
          return;
        }
      }
    }
    if (stack.length) {
      issues.push({
        line: stack[0].line, level: 'err', kind: 'kt-bracket',
        title: 'カッコ「' + stack[0].ch + '」が閉じていません',
        hint: '開いたカッコの数と、閉じるカッコの数が合っていません。対応する閉じカッコを書き足してください。'
      });
    }
  })();

  
  

  var javaType = '(?:int|long|short|byte|double|float|boolean|char|String)';
  var declRe = new RegExp('(^|[;{}(\\n])\\s*(?:(?:public|private|protected|static|final)\\s+)*' + javaType + '\\s+([A-Za-z_]\\w*)\\s*(=|;|,)', 'g');
  while ((m = declRe.exec(skelText))) {
    issues.push({
      line: gengoKtLineOf(starts, m.index + m[1].length), level: 'err', kind: 'kt-java',
      title: 'Java の型宣言の書き方です（' + m[0].trim().replace(/\s+/g, ' ').slice(0, 24) + '…）',
      hint: 'Kotlin では「val ' + m[2] + ': 型 = 値」のように、名前の後ろに型を書きます。型は値から推測できることが多く、その場合は「val ' + m[2] + ' = 値」だけで書けます。'
    });
  }
  
  var arrRe = new RegExp('\\b' + javaType + '\\s*\\[\\s*\\]\\s*([A-Za-z_]\\w*)', 'g');
  while ((m = arrRe.exec(skelText))) {
    issues.push({
      line: gengoKtLineOf(starts, m.index), level: 'err', kind: 'kt-java',
      title: '配列の Java 式の書き方です',
      hint: 'Kotlin では IntArray（整数の配列）や Array<String> のように書きます。変数 ' + m[1] + ' なら「val ' + m[1] + ': IntArray = intArrayOf(...)」のような形になります。'
    });
  }
  
  var newRe = /\bnew\s+([A-Za-z_][\w.]*)\s*\(/g;
  while ((m = newRe.exec(skelText))) {
    issues.push({
      line: gengoKtLineOf(starts, m.index), level: 'err', kind: 'kt-java',
      title: '「new」が使われています',
      hint: 'Kotlin に new はありません。' + m[1] + '(...) のように、クラス名だけを書いて作ります。'
    });
  }
  
  var voidRe = /\bvoid\s+[A-Za-z_]\w*\s*\(|\)\s*:\s*void\b/g;
  while ((m = voidRe.exec(skelText))) {
    issues.push({
      line: gengoKtLineOf(starts, m.index), level: 'err', kind: 'kt-java',
      title: '「void」が使われています',
      hint: 'Kotlin に void はありません。戻り値のない関数は、型を書かないか「: Unit」と書きます。'
    });
  }
  
  var instRe = /\binstanceof\b/g;
  while ((m = instRe.exec(skelText))) {
    issues.push({
      line: gengoKtLineOf(starts, m.index), level: 'err', kind: 'kt-java',
      title: '「instanceof」が使われています',
      hint: 'Kotlin では「x is String」のように is で型を調べます。'
    });
  }
  
  var sysRe = /\bSystem\s*\.\s*out\s*\.\s*print(ln)?\s*\(/g;
  while ((m = sysRe.exec(skelText))) {
    issues.push({
      line: gengoKtLineOf(starts, m.index), level: 'warn', kind: 'kt-java',
      title: 'Java の表示の書き方です（System.out.print' + (m[1] || '') + '）',
      hint: 'Kotlin では print' + (m[1] || '') + '(...) と短く書けます。'
    });
  }
  
  var staticRe = /\bstatic\b/g;
  while ((m = staticRe.exec(skelText))) {
    issues.push({
      line: gengoKtLineOf(starts, m.index), level: 'warn', kind: 'kt-java',
      title: '「static」が使われています',
      hint: 'Kotlin に static はありません。クラスに属する値は companion object の中に書きます。'
    });
  }
  
  var extRe = /\b(extends|implements)\b/g;
  while ((m = extRe.exec(skelText))) {
    issues.push({
      line: gengoKtLineOf(starts, m.index), level: 'warn', kind: 'kt-java',
      title: '「' + m[1] + '」が使われています',
      hint: 'Kotlin では継承・実装は「class 子 : 親(...)」のように、: の後ろに書きます。'
    });
  }

  

  (function () {
    var condRe = /\b(if|while)\s*\(/g;
    var cm;
    while ((cm = condRe.exec(skelText))) {
      var openIdx = cm.index + cm[0].length - 1;
      var depth = 0, end = -1;
      for (var j = openIdx; j < skelText.length; j++) {
        if (skelText[j] === '(') depth++;
        else if (skelText[j] === ')') { depth--; if (depth === 0) { end = j; break; } }
      }
      if (end < 0) continue;
      var innerDepth = 0;
      for (var k = openIdx + 1; k < end; k++) {
        var ch2 = skelText[k];
        if (ch2 === '(' || ch2 === '[' || ch2 === '{') innerDepth++;
        else if (ch2 === ')' || ch2 === ']' || ch2 === '}') innerDepth--;
        else if (ch2 === '=' && innerDepth === 0) {
          var prev = skelText[k - 1] || '', next = skelText[k + 1] || '';
          if (prev !== '=' && prev !== '!' && prev !== '<' && prev !== '>' && next !== '=') {
            issues.push({
              line: gengoKtLineOf(starts, k), level: 'warn', kind: 'kt-cond-assign',
              title: cm[1] + ' の条件の中に「=」があります',
              hint: 'Kotlin では条件の中で値を代入できません。比べたいときは「==」と書きます。'
            });
            break;
          }
        }
      }
    }
  })();

  
  var semiLines = [];
  for (var sl = 0; sl < skelLines.length; sl++) {
    if (/;\s*$/.test(skelLines[sl]) && skelLines[sl].trim().length > 1) semiLines.push(sl + 1);
  }
  semiLines.slice(0, 5).forEach(function (ln) {
    infos.push({
      line: ln,
      title: ln + '行目：行末のセミコロンは、Kotlin では不要です',
      hint: '付けても動きますが、Kotlin では行の終わりにセミコロンを書かないのが普通の書き方です。'
    });
  });
  if (semiLines.length > 5) {
    infos.push({
      title: 'ほか ' + (semiLines.length - 5) + ' 行にも行末のセミコロンがあります',
      hint: 'Kotlin では行の終わりにセミコロンを書かないのが普通の書き方です。'
    });
  }

  
  var eqStr = /""\s*(==|!=)|(==|!=)\s*""/.exec(skelText);
  if (eqStr) {
    infos.push({
      line: gengoKtLineOf(starts, eqStr.index),
      title: '文字列どうしの比較に == が使われています',
      hint: 'Kotlin の == は「中身が同じか」の比較なので、文字列でも正しく比べられます（Java の equals と同じ働きです）。参照そのものが同じかを比べる場合は === を使います。'
    });
  }

  
  try {
    var otherSkel = otherCode ? gengoKtScan(otherCode).skelLines.join('\n') : '';
    gengoKtSemanticIssues(skelLines, skelText, starts, otherSkel).forEach(function (si) {
      if (!issues.some(function (x) { return x.line === si.line && x.kind === si.kind && x.title === si.title; })) issues.push(si);
    });
  } catch (e) {}

  if (typeof gengoNameMixupIssues === 'function') {
    try {
      gengoNameMixupIssues(code, 'kotlin').forEach(function (mi) {
        var mName = (mi.title.match(/「([^」]+)」/) || [])[1];
        issues = issues.filter(function (x) {
          return !(x.kind === 'kt-undefined' && mName && x.title.indexOf('「' + mName + '」') >= 0);
        });
        if (!issues.some(function (x) { return x.line === mi.line && x.kind === mi.kind && x.title === mi.title; })) issues.push(mi);
      });
    } catch (e) {}
  }
  if (typeof gengoBuiltinShadowIssues === 'function') {
    gengoBuiltinShadowIssues(code, 'kotlin').forEach(function (bi) {
      if (!issues.some(function (x) { return x.line === bi.line && x.kind === bi.kind && x.title === bi.title; })) issues.push(bi);
    });
  }
  if (typeof gengoFuncConstraintIssues === 'function') {
    gengoFuncConstraintIssues(code, 'kotlin').forEach(function (fi) {
      if (!issues.some(function (x) { return x.line === fi.line && x.kind === fi.kind && x.title === fi.title; })) issues.push(fi);
    });
  }
  if (typeof gengoPunctIssues === 'function') {
    gengoPunctIssues(code, 'kotlin').forEach(function (pi) {
      if (pi.kind === 'punct-fullwidth' && issues.some(function (x) { return x.line === pi.line && /全角/.test(x.title); })) return;
      if (!issues.some(function (x) { return x.line === pi.line && x.kind === pi.kind; })) issues.push(pi);
    });
  }
  issues.sort(function (a, b) { return a.line - b.line; });
  return { issues: issues, infos: infos };
}

async function gengoKtRunCheck() {
  var otherCode = '';
  try {
    if (typeof fileTabs !== 'undefined' && Array.isArray(fileTabs)) {
      otherCode = fileTabs.filter(function (t, i) { return i !== activeTab; })
        .map(function (t) { return t.code || ''; }).join('\n');
    }
  } catch (e) {}
  var res = gengoKtCheck(editor.value, otherCode);
  renderIssues(res.issues);
  if (res.infos.length) {
    var html = res.infos.map(function (inf) {
      return '<div class="issue info"><span class="where">ℹ ' + esc(inf.title) + '</span><br>' +
        '<span class="hint">💡 ' + esc(inf.hint) + '</span></div>';
    }).join('');
    issuesBox.insertAdjacentHTML('beforeend', html);
  }
  // 表示されている指摘の件数で数える（学習ノート側の追加指摘も含める）
  var shown = 0;
  try { shown = Math.max(issuesBox.querySelectorAll('.issue:not(.ok):not(.info)').length, res.issues.length); } catch (e) { shown = res.issues.length; }
  if (!shown && editor.value.trim()) {
    var okEl = issuesBox.querySelector('.issue.ok');
    if (okEl) {
      okEl.textContent = '✅ このチェックでは問題が見つかりませんでした。ただし完全なコンパイル確認ではないため、' +
        '見つけられない誤り（型の不一致や未定義の名前など）が残っている場合があります。';
    }
  }
  var now = new Date();
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var st = document.getElementById('ktCheckStatus');
  if (st) {
    st.textContent = '（最終チェック ' + pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds()) +
      '：' + (shown ? shown + '件の指摘' : '問題は見つかりませんでした（完全な確認ではありません）') + '）';
  }
  return res.issues;
}


// 入れ子ブロックコメントと生文字列を、整形・自動訂正で壊れないよう
// プレースホルダに退避する。restore() で元に戻す。
var gengoKtProtectSeq = 0;
function gengoKtProtect(code, protectPlainStrings) {
  code = String(code == null ? '' : code);
  // 呼び出しごとに一意な接頭辞にする（文字列テンプレート内の再帰保護と衝突させない）
  var prefix = '__GENGO_KT_PROTECTED_' + (++gengoKtProtectSeq) + '_';
  while (code.indexOf(prefix) >= 0) prefix = '__GENGO_KT_PROTECTED_' + (++gengoKtProtectSeq) + '_';
  var saved = [];
  var out = '';
  var i = 0;
  while (i < code.length) {
    var c = code[i], n = code[i + 1] || '';
    if (c === '/' && n === '/') {
      var eol = code.indexOf('\n', i);
      if (eol < 0) eol = code.length;
      out += code.slice(i, eol); i = eol; continue;
    }
    if (c === '/' && n === '*') {
      var depth = 0, maxDepth = 0, j = i;
      while (j < code.length) {
        if (code.substr(j, 2) === '/*') { depth++; if (depth > maxDepth) maxDepth = depth; j += 2; }
        else if (code.substr(j, 2) === '*/') { depth--; j += 2; if (depth === 0) break; }
        else j++;
      }
      var comment = code.slice(i, j);
      if (maxDepth > 1) {
        var ph1 = '/*' + prefix + saved.length + '*/';
        saved.push({ ph: ph1, orig: comment });
        out += ph1;
      } else {
        out += comment;
      }
      i = j; continue;
    }
    if (c === '"' && code.substr(i, 3) === '"""') {
      var endRaw = code.indexOf('"""', i + 3);
      var rawEnd = (endRaw < 0) ? code.length : endRaw + 3;
      var raw = code.slice(i, rawEnd);
      var ph2 = '"' + prefix + saved.length + '"';
      saved.push({ ph: ph2, orig: raw });
      out += ph2;
      i = rawEnd; continue;
    }
    if (c === '"') {
      // 通常の文字列はそのまま。ただし ${...} の中は再帰的に保護する。
      // 整形で文字列の中身が変わらないよう、指定時はテンプレートの無い
      // 文字列をプレースホルダに退避する（restore で元に戻る）。
      if (protectPlainStrings) {
        var scanK = i + 1, hasTemplate = false, closedStr = false;
        while (scanK < code.length) {
          if (code[scanK] === '\\') { scanK += 2; continue; }
          if (code[scanK] === '$' && code[scanK + 1] === '{') { hasTemplate = true; break; }
          if (code[scanK] === '"') { closedStr = true; scanK++; break; }
          if (code[scanK] === '\n') break;
          scanK++;
        }
        if (closedStr && !hasTemplate) {
          var ph3 = '"' + prefix + saved.length + '"';
          saved.push({ ph: ph3, orig: code.slice(i, scanK) });
          out += ph3;
          i = scanK; continue;
        }
      }
      var k = i + 1, seg = '"';
      while (k < code.length) {
        if (code[k] === '\\') { seg += code.substr(k, 2); k += 2; continue; }
        if (code[k] === '"') { seg += '"'; k++; break; }
        if (code[k] === '$' && code[k + 1] === '{') {
          var tplEnd = gengoKtSkipTemplate(code, k + 2);
          var inner = code.slice(k + 2, Math.max(k + 2, tplEnd - 1));
          var innerProt = gengoKtProtect(inner, true);
          seg += '${' + innerProt.code + '}';
          saved.push({ ph: null, restoreFn: innerProt.restore });
          k = tplEnd; continue;
        }
        seg += code[k]; k++;
      }
      out += seg; i = k; continue;
    }
    if (c === "'") {
      var k2 = i + 1;
      while (k2 < code.length) {
        if (code[k2] === '\\') { k2 += 2; continue; }
        if (code[k2] === "'") { k2++; break; }
        k2++;
      }
      out += code.slice(i, k2); i = k2; continue;
    }
    out += c; i++;
  }
  return {
    code: out,
    prefix: prefix,
    saved: saved,
    restore: function (text) {
      var result = String(text == null ? '' : text);
      for (var idx = saved.length - 1; idx >= 0; idx--) {
        var sv = saved[idx];
        if (sv.ph) result = result.split(sv.ph).join(sv.orig);
        else if (sv.restoreFn) result = sv.restoreFn(result);
      }
      return result;
    }
  };
}
if (typeof window !== 'undefined') window.__gengoKtProtect = gengoKtProtect;

function gengoKtFix(code) {
  var log = [];
  var out = '', fwCount = 0;
  var state = 'code'; 
  var blockDepth = 0;
  for (var i = 0; i < code.length; i++) {
    var c = code[i], n = (i + 1 < code.length) ? code[i + 1] : '';
    if (state === 'line') { out += c; if (c === '\n') state = 'code'; continue; }
    if (state === 'block') {
      out += c;
      if (c === '/' && n === '*') { out += n; i++; blockDepth++; }
      else if (c === '*' && n === '/') { out += n; i++; blockDepth--; if (blockDepth === 0) state = 'code'; }
      continue;
    }
    if (state === 'raw') {
      out += c;
      if (c === '"' && code.substr(i, 3) === '"""') { out += '""'; i += 2; state = 'code'; }
      continue;
    }
    if (state === 'str' || state === 'chr') {
      out += c;
      if (c === '\\') { if (i + 1 < code.length) { out += code[i + 1]; i++; } continue; }
      if (state === 'str' && c === '$' && n === '{') {
        

        var end = gengoKtSkipTemplate(code, i + 2);
        out += code.slice(i + 1, end); i = end - 1;
        continue;
      }
      if ((state === 'str' && c === '"') || (state === 'chr' && c === "'")) state = 'code';
      continue;
    }
    
    if (c === '/' && n === '/') { state = 'line'; out += c; continue; }
    if (c === '/' && n === '*') { state = 'block'; blockDepth = 1; out += c; continue; }
    if (c === '"' && code.substr(i, 3) === '"""') { state = 'raw'; out += c; continue; }
    if (c === '"') { state = 'str'; out += c; continue; }
    if (c === "'") { state = 'chr'; out += c; continue; }
    var code0 = c.charCodeAt(0);
    if (code0 >= 0xFF01 && code0 <= 0xFF5E) { out += String.fromCharCode(code0 - 0xFEE0); fwCount++; continue; }
    if (code0 === 0x3000) { out += ' '; fwCount++; continue; }
    out += c;
  }
  if (fwCount) log.push('全角の記号を半角に直しました（' + fwCount + 'か所）');
  if (typeof gengoPunctFix === 'function') {
    // 入れ子コメント・生文字列の中身を記号訂正で壊さないよう退避する
    var prot = gengoKtProtect(out);
    var pr = gengoPunctFix(prot.code, 'kotlin');
    var restored = prot.restore(pr.code);
    if (restored !== out) { out = restored; log = log.concat(pr.log); }
  }
  if (typeof gengoBuiltinShadowFix === 'function') {
    var br = gengoBuiltinShadowFix(out, 'kotlin');
    if (br.code !== out) { out = br.code; log = log.concat(br.log); }
  }
  if (typeof gengoFuncConstraintFix === 'function') {
    var fr = gengoFuncConstraintFix(out, 'kotlin');
    if (fr.code !== out) { out = fr.code; log = log.concat(fr.log); }
  }
  if (typeof gengoNameMixupFix === 'function') {
    try {
      var mf = gengoNameMixupFix(out, 'kotlin');
      if (mf.code !== out) { out = mf.code; log = log.concat(mf.log); }
    } catch (e) {}
  }
  return { code: out, log: log };
}

function gengoKtTrunc(s, n) { s = String(s).trim(); return s.length > n ? s.slice(0, n) + '…' : s; }

function gengoKtExplainLine(t, raw) {
  var m;
  if (!t) return null;
  if (/^package\b/.test(t)) return 'このファイルが属するパッケージ（グループ）の宣言です';
  if (m = raw.match(/^import\s+([\w.]+)/)) return 'ライブラリ「' + m[1] + '」を使えるように読み込んでいます';
  if (t === '{' || t === '}' || t === '};') return null;
  
  if (m = t.match(/^(?:data\s+|sealed\s+|open\s+|abstract\s+)*class\s+([A-Za-z_]\w*)/)) {
    return (t.indexOf('data class') === 0 || /^data\s/.test(t))
      ? 'データクラス ' + m[1] + ' を定義しています（値の保持が中心のクラスで、toString や equals が自動で用意されます）'
      : 'クラス ' + m[1] + ' を定義しています';
  }
  if (m = t.match(/^object\s+([A-Za-z_]\w*)/)) return 'オブジェクト ' + m[1] + ' を定義しています（インスタンスは1つだけ作られます）';
  if (m = t.match(/^interface\s+([A-Za-z_]\w*)/)) return 'インターフェース ' + m[1] + ' を定義しています（処理の約束ごとを決めます）';
  
  if (m = t.match(/^(?:(?:public|private|protected|internal|open|final|abstract|override|suspend)\s+)*fun\s+(?:<[^>]*>\s*)?([A-Za-z_]\w*)\s*\(/)) {
    return (m[1] === 'main')
      ? '関数 main を定義しています（プログラムはここから始まります）'
      : '関数 ' + m[1] + ' を定義しています';
  }
  if (m = t.match(/^(?:(?:public|private|protected|internal|open|final|abstract|override)\s+)*fun\s+(?:<[^>]*>\s*)?[A-Za-z_][\w.<>?]*\.([A-Za-z_]\w*)\s*\(/)) {
    return '拡張関数 ' + m[1] + ' を定義しています（既存の型に後から関数を足します）';
  }
  
  if (m = raw.match(/^else\s+if\s*\((.*)\)\s*\{?\s*$/)) return 'そうでなく、条件「' + gengoKtTrunc(m[1], 30) + '」が成り立つかどうかを判定しています';
  if (m = raw.match(/^if\s*\((.*)\)/)) return '条件「' + gengoKtTrunc(m[1], 30) + '」が成り立つかどうかを判定しています（if は式としても使え、値を返せます）';
  if (/^else\b/.test(t)) return 'そうでない場合の処理です';
  if (m = raw.match(/^when\s*(?:\((.*)\))?\s*\{?\s*$/)) return m[1]
    ? '「' + gengoKtTrunc(m[1], 25) + '」の値によって、処理を分けています（when）'
    : '条件によって、処理を分けています（when）';
  if (/^when\b/.test(t)) return '値や条件によって、処理を分けています（when）';
  if (m = t.match(/^(.+?)\s*->/)) return 'この条件（' + gengoKtTrunc(m[1], 22) + '）に当てはまる場合の処理です';
  if (m = raw.match(/^for\s*\(\s*(.+?)\s+in\s+(.+?)\)\s*\{?\s*$/)) return '繰り返しです（' + gengoKtTrunc(m[2], 24) + ' の要素を、' + gengoKtTrunc(m[1], 14) + ' に1つずつ入れて繰り返します）';
  if (m = raw.match(/^while\s*\((.*)\)\s*\{?\s*$/)) return '条件「' + gengoKtTrunc(m[1], 30) + '」が成り立つ間、繰り返しています';
  if (/^do\s*\{?\s*$/.test(t)) return 'まず1回実行してから、条件を見て繰り返す処理の始まりです';
  if (/^try\s*\{?\s*$/.test(t)) return '例外（エラー）が起きるかもしれない処理を試しています';
  if (m = raw.match(/^catch\s*\(\s*([A-Za-z_]\w*)\s*:\s*([\w.]+)\s*\)/)) return '例外 ' + m[2] + ' が起きたときの処理です（例外の情報は ' + m[1] + ' に入ります）';
  if (/^finally\s*\{?\s*$/.test(t)) return '例外が起きても起きなくても、最後に必ず行う処理です';
  if (/^break\s*$/.test(t)) return '繰り返しを途中で抜けます';
  if (/^continue\s*$/.test(t)) return '次の繰り返しへ進みます';
  if (/^return\s*$/.test(t)) return '関数の処理を終えて戻ります';
  if (m = raw.match(/^return\s+(.+?)\s*$/)) return '結果として「' + gengoKtTrunc(m[1], 30) + '」を返しています';
  if (m = raw.match(/^throw\s+(.+?)\s*$/)) return '例外「' + gengoKtTrunc(m[1], 26) + '」を投げています';
  
  if (m = t.match(/^(val|var)\s+(?:\(|[A-Za-z_]\w*)/)) {
    var isVal = m[1] === 'val';
    var declRest = t.replace(/^(val|var)\s+/, '');
    var dName = declRest.match(/^\(?\s*([A-Za-z_]\w*)/);
    var nm = dName ? dName[1] : '値';
    if (declRest.indexOf(' by ') >= 0) return 'プロパティ ' + nm + ' を宣言しています（値の読み書きを別の仕組みに任せる委譲です）';
    return (isVal ? '変更できない変数（val）' : '変更できる変数（var）') + ' ' + nm + ' を用意しています' +
      (declRest.indexOf('=') >= 0 ? '（最初に値を入れています）' : '');
  }
  
  if (m = t.match(/^([A-Za-z_][\w.\[\]]*)\s*(\+\+|--)\s*$/)) return m[1] + ' を1' + (m[2] === '++' ? '増やして' : '減らして') + 'います';
  if (m = t.match(/^([A-Za-z_][\w.\[\]]*)\s*(\+=|-=|\*=|\/=|%=)/)) {
    var ops = { '+=': 'に値を足して', '-=': 'から値を引いて', '*=': 'に値を掛けて', '/=': 'を値で割って', '%=': 'の余りを取って' };
    return m[1] + (ops[m[2]] || 'の値を') + '更新しています';
  }
  
  var eqIdx = -1, dd = 0;
  for (var ci = 0; ci < t.length; ci++) {
    var ch = t[ci];
    if (ch === '(' || ch === '[') dd++;
    else if (ch === ')' || ch === ']') dd--;
    else if (ch === '=' && dd === 0) {
      var pv = t[ci - 1] || '', nx = t[ci + 1] || '';
      if (pv !== '=' && pv !== '!' && pv !== '<' && pv !== '>' && nx !== '=' && pv !== '+' && pv !== '-' && pv !== '*' && pv !== '/' && pv !== '%') { eqIdx = ci; break; }
    }
  }
  if (eqIdx > 0) {
    var lhs = t.slice(0, eqIdx).trim(), rhs = t.slice(eqIdx + 1).trim();
    var lhsDisp = lhs, mm;
    if (mm = lhs.match(/^([A-Za-z_]\w*)\s*\[/)) lhsDisp = 'コレクション ' + mm[1] + ' の要素';
    else if (mm = lhs.match(/^([A-Za-z_]\w*)\s*\.\s*(\w+)$/)) lhsDisp = mm[1] + ' の ' + mm[2];
    if (rhs.charAt(0) === '"') return lhsDisp + ' に文字列を入れています';
    if (/^-?\d/.test(rhs)) return lhsDisp + ' に ' + gengoKtTrunc(rhs, 20) + ' を入れています';
    if (mm = rhs.match(/^([A-Za-z_]\w*)\s*\(/)) return lhsDisp + ' に ' + mm[1] + '(...) の結果を入れています';
    if (/^[A-Za-z_]\w*$/.test(rhs)) return lhsDisp + ' に ' + rhs + ' の中身を入れています';
    if (/[+\-*\/%]/.test(rhs)) return lhsDisp + ' に計算した結果を入れています';
    return lhsDisp + ' に値を入れています';
  }
  
  if (/^println\s*\(/.test(t)) return '文字や値を画面に表示して、改行しています';
  if (/^print\s*\(/.test(t)) return '文字や値を画面に表示しています（改行しません）';
  if (m = t.match(/^([A-Za-z_][\w.]*)\s*\(/)) return m[1] + ' を呼び出しています';
  if (/\.\s*(forEach|map|filter)\s*\{/.test(t)) return 'コレクションの各要素に対して処理をしています';
  return null;
}

function gengoKtBuildExplained(code) {
  var lines = code.split('\n').filter(function (l) { return !/^\s*\/\/ 📖/.test(l); });
  var scan = gengoKtScan(lines.join('\n'));
  var skel = scan.skelLines;
  var out = [];
  for (var i = 0; i < lines.length; i++) {
    var raw = lines[i];
    var trimmedSkel = (skel[i] || '').trim();
    if (!trimmedSkel || scan.blockStart[i]) { out.push(raw); continue; }
    var exp = gengoKtExplainLine(trimmedSkel, raw.trim());
    if (exp) {
      var indent = raw.match(/^\s*/)[0];
      out.push(indent + '// 📖 ' + exp);
    }
    out.push(raw);
  }
  return out.join('\n');
}

var GENGO_KT_COMPLETION_DATA = [
  
  ['val', 'キーワード', '変更できない変数の宣言（読み取り専用）'],
  ['var', 'キーワード', '変更できる変数の宣言'],
  ['fun', 'キーワード', '関数の定義'],
  ['class', 'キーワード', 'クラスの定義'],
  ['data', 'キーワード', 'データクラスにする（data class）'],
  ['object', 'キーワード', 'オブジェクトの定義（インスタンスは1つ）'],
  ['companion', 'キーワード', 'companion object（クラスに属する部品）'],
  ['interface', 'キーワード', 'インターフェースの定義'],
  ['if', 'キーワード', 'もし〜なら（式としても使える）'],
  ['else', 'キーワード', 'でなければ'],
  ['when', 'キーワード', '値や条件で処理を分ける'],
  ['for', 'キーワード', '繰り返し（要素や範囲を in で回す）'],
  ['while', 'キーワード', '条件が成り立つ間繰り返す'],
  ['do', 'キーワード', 'まず1回実行してから繰り返す（do〜while）'],
  ['return', 'キーワード', '値を返して関数を終える'],
  ['break', 'キーワード', '繰り返しを途中で抜ける'],
  ['continue', 'キーワード', '次の繰り返しへ進む'],
  ['try', 'キーワード', '例外が起きるかもしれない処理を試す'],
  ['catch', 'キーワード', '例外が起きたときの処理'],
  ['finally', 'キーワード', '最後に必ず行う処理'],
  ['throw', 'キーワード', '例外を投げる'],
  ['import', 'キーワード', 'ライブラリを読み込む'],
  ['package', 'キーワード', 'パッケージの宣言'],
  ['as', 'キーワード', '型変換（キャスト）に使う'],
  ['is', 'キーワード', '型を調べる（x is String）'],
  ['in', 'キーワード', '含まれているか／for の繰り返し範囲'],
  ['null', 'キーワード', '値がないことを表す'],
  ['true', 'キーワード', '真（Boolean の値）'],
  ['false', 'キーワード', '偽（Boolean の値）'],
  ['this', 'キーワード', 'このインスタンス自身'],
  ['super', 'キーワード', '親クラス'],
  ['by', 'キーワード', '委譲（値の読み書きを任せる）'],
  ['lazy', 'キーワード', '初めて使うときに初期化する（by lazy）'],
  ['lateinit', 'キーワード', '後から初期化する var につける'],
  ['vararg', 'キーワード', '個数が変わる引数'],
  ['override', 'キーワード', '親クラスの関数・プロパティの上書き'],
  ['open', 'キーワード', '継承・上書きを許可する'],
  ['final', 'キーワード', '上書きを禁止する'],
  ['abstract', 'キーワード', '抽象クラス・抽象関数'],
  ['private', 'キーワード', '外から見せない'],
  ['protected', 'キーワード', '子クラスまで見せる'],
  ['public', 'キーワード', 'どこからでも見せる（既定）'],
  ['internal', 'キーワード', '同じモジュール内だけ見せる'],
  ['sealed', 'キーワード', '継承先を制限したクラス'],
  ['suspend', 'キーワード', '中断できる関数（コルーチン）'],
  ['init', 'キーワード', '初期化ブロック'],
  ['constructor', 'キーワード', 'コンストラクタの宣言'],
  ['typealias', 'キーワード', '型に別名を付ける'],
  ['out', 'キーワード', '型パラメータの共変の指定'],
  ['reified', 'キーワード', '型引数を実行時に使えるようにする'],
  ['operator', 'キーワード', '演算子の上書き'],
  ['infix', 'キーワード', '中置関数の指定'],
  ['tailrec', 'キーワード', '末尾再帰の最適化'],
  ['const', 'キーワード', 'コンパイル時定数（const val）'],
  ['enum', 'キーワード', '列挙クラス（enum class）'],
  ['get', 'キーワード', 'プロパティの読み取り処理'],
  ['set', 'キーワード', 'プロパティの書き込み処理'],
  
  ['Int', '型', '整数の型'],
  ['Long', '型', '大きい整数の型'],
  ['Short', '型', '小さい整数の型'],
  ['Byte', '型', 'とても小さい整数の型（1バイト）'],
  ['Double', '型', '小数の型（倍精度）'],
  ['Float', '型', '小数の型（単精度）'],
  ['Boolean', '型', '真偽値の型（true／false）'],
  ['Char', '型', '文字の型（1文字）'],
  ['String', '型', '文字列の型'],
  ['Unit', '型', '戻り値がないことを表す型'],
  ['Any', '型', 'すべての型の親'],
  ['Nothing', '型', '値が決して返らないことを表す型'],
  ['Array', '型', '配列（要素の型を指定する）'],
  ['IntArray', '型', '整数の配列'],
  ['LongArray', '型', '大きい整数の配列'],
  ['DoubleArray', '型', '小数の配列'],
  ['BooleanArray', '型', '真偽値の配列'],
  ['List', '型', '変更できないリスト'],
  ['MutableList', '型', '変更できるリスト'],
  ['Set', '型', '変更できない集合（重複なし）'],
  ['MutableSet', '型', '変更できる集合（重複なし）'],
  ['Map', '型', '変更できないマップ（キーと値）'],
  ['MutableMap', '型', '変更できるマップ（キーと値）'],
  ['Pair', '型', '2つの値の組'],
  ['Triple', '型', '3つの値の組'],
  
  ['println', '関数', '表示して改行する'],
  ['print', '関数', '表示する（改行しない）'],
  ['readLine', '関数', '入力から1行読み取る（String? を返す）'],
  ['readln', '関数', '入力から1行読み取る（新しい書き方）'],
  ['listOf', '関数', '変更できないリストを作る'],
  ['mutableListOf', '関数', '変更できるリストを作る'],
  ['setOf', '関数', '変更できない集合を作る'],
  ['mutableSetOf', '関数', '変更できる集合を作る'],
  ['mapOf', '関数', '変更できないマップを作る'],
  ['mutableMapOf', '関数', '変更できるマップを作る'],
  ['arrayOf', '関数', '配列を作る'],
  ['intArrayOf', '関数', '整数の配列を作る'],
  ['require', '関数', '条件が成り立たなければ例外を投げる'],
  ['check', '関数', '状態の条件を確認する'],
  ['repeat', '関数', '指定した回数だけ処理を繰り返す'],
  ['length', 'メンバー', '文字列の長さ／配列の要素数'],
  ['size', 'メンバー', 'コレクションの要素数'],
  ['indices', 'メンバー', '添字の範囲（0 until size）'],
  ['uppercase', 'メンバー', '大文字に変換した文字列を返す'],
  ['lowercase', 'メンバー', '小文字に変換した文字列を返す'],
  ['contains', 'メンバー', '含んでいるか調べる'],
  ['split', 'メンバー', '区切り文字で分割する'],
  ['replace', 'メンバー', '置き換えた文字列を返す'],
  ['trim', 'メンバー', '前後の空白を取り除く'],
  ['toInt', 'メンバー', '整数に変換する'],
  ['toIntOrNull', 'メンバー', '整数に変換する（できなければ null）'],
  ['toDouble', 'メンバー', '小数に変換する'],
  ['toDoubleOrNull', 'メンバー', '小数に変換する（できなければ null）'],
  ['toString', 'メンバー', '文字列に変換する'],
  ['sum', 'メンバー', '合計を返す'],
  ['average', 'メンバー', '平均を返す'],
  ['count', 'メンバー', '要素数を返す'],
  ['maxOrNull', 'メンバー', '最大値を返す（空なら null）'],
  ['minOrNull', 'メンバー', '最小値を返す（空なら null）'],
  ['first', 'メンバー', '最初の要素を返す'],
  ['last', 'メンバー', '最後の要素を返す'],
  ['filter', 'メンバー', '条件に合う要素だけを残す'],
  ['map', 'メンバー', '各要素を変換したリストを作る'],
  ['forEach', 'メンバー', '各要素に処理をする'],
  ['sorted', 'メンバー', '並べ替えたリストを返す'],
  ['sortedDescending', 'メンバー', '大きい順に並べ替えたリストを返す'],
  ['reversed', 'メンバー', '逆順のリストを返す'],
  ['add', 'メンバー', '要素を追加する'],
  ['remove', 'メンバー', '要素を取り除く'],
  ['get', 'メンバー', '要素を取り出す'],
  ['keys', 'メンバー', 'マップのキーの集まり'],
  ['values', 'メンバー', 'マップの値の集まり'],
  ['entries', 'メンバー', 'マップのキーと値の組の集まり'],
  ['copy', 'メンバー', 'データクラスの複製を作る（一部変更もできる）'],
  ['until', '中置関数', '終わりを含まない範囲（0 until 10）'],
  ['downTo', '中置関数', '減っていく範囲（10 downTo 1）'],
  ['step', '中置関数', '範囲の間隔（1..10 step 2）'],
  ['print', '関数', '表示する（改行しない）'],
  ['println', '関数', '表示して改行する'],
  ['readln', '関数', '1行読む'],
  ['readLine', '関数', '1行読む（nullの可能性あり）'],
  ['until', 'キーワード', '範囲の終わりを含めない（0 until 10）'],
  ['downTo', 'キーワード', '大きい方から数える'],
  ['step', 'キーワード', '繰り返しの増やし方（step 2）'],
  ['joinToString', 'メソッド', '区切り・前後付きで文字列につなげる'],
  ['sorted', 'メソッド', '並び替えた新しいリスト'],
  ['sortedDescending', 'メソッド', '大きい順に並び替える'],
  ['sortedBy', 'メソッド', '基準を指定して並び替える'],
  ['reversed', 'メソッド', '逆順のリスト'],
  ['map', 'メソッド', '各要素を変換する'],
  ['filter', 'メソッド', '条件に合う要素を残す'],
  ['forEach', 'メソッド', '各要素に処理をする'],
  ['find', 'メソッド', '条件に合う要素を探す'],
  ['contains', 'メソッド', '含まれているか'],
  ['indexOf', 'メソッド', '値がある位置を調べる'],
  ['substring', 'メソッド', '部分文字列を取り出す'],
  ['split', 'メソッド', '区切ってリストにする（回数指定可）'],
  ['replace', 'メソッド', '文字列を置き換える'],
  ['trim', 'メソッド', '前後の空白を除く'],
  ['uppercase', 'メソッド', '大文字にする'],
  ['lowercase', 'メソッド', '小文字にする'],
  ['toInt', 'メソッド', '整数に変換する（基数指定可）'],
  ['toIntOrNull', 'メソッド', '整数に変換する（失敗したらnull）'],
  ['toDouble', 'メソッド', '小数に変換する'],
  ['toString', 'メソッド', '文字列に変換する'],
  ['separator', 'オプション', 'joinToStringの区切り文字'],
  ['prefix', 'オプション', 'joinToStringの前に付ける文字'],
  ['postfix', 'オプション', 'joinToStringの後に付ける文字'],
  ['limit', 'オプション', 'joinToStringで出す最大個数'],
  ['repeat', '関数', '指定回数繰り返す'],
  ['require', '関数', '条件を満たさなければエラー'],
  ['check', '関数', '状態を確かめる'],
  ['TODO', '関数', '未実装の目印'],
  ['listOf', '関数', '変更できないリストを作る'],
  ['mutableListOf', '関数', '変更できるリストを作る'],
  ['mapOf', '関数', '変更できない対応表を作る'],
  ['mutableMapOf', '関数', '変更できる対応表を作る'],
  ['setOf', '関数', '重複のない集合を作る']
];

(function () {
  var listEl = document.getElementById('completionList');
  var btn = document.getElementById('btnKtCompletion');
  if (!listEl || !btn) return;
  var current = [], sel = 0, suppress = false;
  
  function enabledNow() {
    try { return localStorage.getItem('pychecker_completion') !== 'off'; } catch (e) { return true; }
  }
  function renderBtn() { btn.textContent = '補助表示：' + (enabledNow() ? 'ON' : 'OFF'); }
  function hide() { current = []; if (window.__gengoMode === 'kotlin') { listEl.style.display = 'none'; listEl.innerHTML = ''; } }
  function isShown() { return listEl.style.display !== 'none' && current.length > 0; }
  function currentWord() {
    var pos = editor.selectionStart;
    if (pos == null) return null;
    var v = editor.value, s = pos;
    while (s > 0 && /[A-Za-z0-9_]/.test(v.charAt(s - 1))) s--;
    var w = v.slice(s, pos);
    if (!w || !/[A-Za-z_]/.test(w.charAt(0))) return null;
    return { word: w, start: s, end: pos };
  }
  function matches(prefix) {
    var p = prefix.toLowerCase(), out = [];
    for (var i = 0; i < GENGO_KT_COMPLETION_DATA.length; i++) {
      var w = GENGO_KT_COMPLETION_DATA[i][0];
      if (w.toLowerCase().indexOf(p) === 0 && w.toLowerCase() !== p) out.push(GENGO_KT_COMPLETION_DATA[i]);
    }
    out.sort(window.gengoCompletionSort);
    // 最近使った単語を先頭に（1文字目から出る）
    var recent = (typeof window.gengoRecentWordItems === 'function') ? window.gengoRecentWordItems(prefix) : [];
    var seenW = {};
    recent.forEach(function (it) { seenW[it[0]] = 1; });
    out = recent.concat(out.filter(function (it) { return !seenW[it[0]]; }));
    return out.slice(0, 30);
  }
  function markSel() {
    var rows = listEl.children;
    for (var i = 0; i < rows.length; i++) rows[i].classList.toggle('sel', i === sel);
  }
  function render() {
    listEl.innerHTML = '';
    current.forEach(function (item, idx) {
      var row = document.createElement('div');
      row.className = 'cmp-item' + (idx === sel ? ' sel' : '');
      row.setAttribute('role', 'option');
      var w = document.createElement('span'); w.className = 'cmp-word'; w.textContent = item[0];
      var c = document.createElement('span'); c.className = 'cmp-cat'; c.textContent = item[1];
      var d = document.createElement('span'); d.className = 'cmp-desc'; d.textContent = item[2];
      row.appendChild(w); row.appendChild(c); row.appendChild(d);
      row.addEventListener('mousedown', function (ev) { ev.preventDefault(); confirm(item); });
      row.addEventListener('mousemove', function () { if (sel !== idx) { sel = idx; markSel(); } });
      listEl.appendChild(row);
    });
    listEl.style.display = current.length ? 'block' : 'none';
  }

  // 文字列・コメントの中では候補を出さない（Enter/Tabで中身を書き換えないため）
  function inStringOrComment(pos) {
    var v = editor.value, state = null;
    for (var i = 0; i < pos; i++) {
      var c = v[i], n = v[i + 1] || '';
      if (state === 'line') { if (c === '\n') state = null; continue; }
      if (state === 'block') { if (c === '*' && n === '/') { state = null; i++; } continue; }
      if (state === 'raw') { if (v.substr(i, 3) === '"""') { state = null; i += 2; } continue; }

      if (state) {
        if (c === '\\') { i++; continue; }
        if (c === state || c === '\n') state = null;
        continue;
      }
      if (c === '/' && n === '/') { state = 'line'; i++; }
      else if (c === '/' && n === '*') { state = 'block'; i++; }
      else if (v.substr(i, 3) === '"""') { state = 'raw'; i += 2; }
      else if (c === '"' || c === "'") state = c;
    }
    return state !== null;
  }
  function refresh() {
    if (window.__gengoMode !== 'kotlin') return;
    if (editor.selectionStart != null && inStringOrComment(editor.selectionStart)) { hide(); return; }
    if (!enabledNow()) { hide(); return; }
    if (suppress) { suppress = false; hide(); return; }
    var cw = currentWord();
    if (!cw) { hide(); return; }
    current = matches(cw.word);
    // . の後はメンバーだけ（print 等の関係ない候補を出さない）
    if (editor.value[cw.start - 1] === '.') {
      current = current.filter(function (it) { return it[1] === 'メンバー'; });
    }
    if (!current.length) { hide(); return; }
    sel = 0;
    render();
  }
  function confirm(item) {
    var cw = currentWord();
    if (!cw) { hide(); return; }
    var v = editor.value;
    editor.value = v.slice(0, cw.start) + item[0] + v.slice(cw.end);
    var np = cw.start + item[0].length;
    editor.selectionStart = editor.selectionEnd = np;
    suppress = true;
    hide();
    editor.focus();
    editor.dispatchEvent(new Event('input', { bubbles: true }));
  }
  editor.addEventListener('input', refresh);
  editor.addEventListener('click', refresh);
  editor.addEventListener('blur', function () { setTimeout(function () { if (window.__gengoMode === 'kotlin') hide(); }, 150); });
  editor.addEventListener('keydown', function (e) {
    if (window.__gengoMode !== 'kotlin' || !enabledNow() || !isShown()) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, current.length - 1); markSel(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); markSel(); }
    else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); confirm(current[sel]); }
    else if (e.key === 'Escape') { e.preventDefault(); hide(); }
  });
  btn.addEventListener('click', function () {
    try { localStorage.setItem('pychecker_completion', enabledNow() ? 'off' : 'on'); } catch (e) {}
    renderBtn();
    if (!enabledNow()) hide(); else refresh();
  });
  renderBtn();
})();

var GENGO_KT_SAMPLES = [
  { name: 'あいさつを表示', code:
'fun main() {\n    println("こんにちは、Kotlin！")\n    println("プログラムの勉強をはじめます。")\n}\n' },
  { name: 'val と var', code:
'fun main() {\n    val name = "さくら"   // val は変更できない\n    var score = 80        // var は変更できる\n\n    score = score + 15\n\n    println(name + "さんの点数は " + score + " 点です")\n}\n' },
  { name: '型と計算', code:
'fun main() {\n    val price: Int = 120        // 整数の型 Int\n    val rate: Double = 1.5      // 小数の型 Double\n    val count = 3               // 型は値から推測される\n\n    val total = price * count * rate\n    println("合計は " + total + " 円です")\n    println("整数にすると " + total.toInt() + " 円です")\n}\n' },
  { name: '文字列テンプレート', code:
'fun main() {\n    val name = "あかり"\n    val age = 16\n\n    // 文字列の中に $名前 や ${式} で値を埋め込める\n    println("$name さんは $age 歳です")\n    println("来年は ${age + 1} 歳です")\n}\n' },
  { name: 'if式', code:
'fun main() {\n    val score = 72\n\n    // if は「式」としても使え、結果を変数に入れられる\n    val result = if (score >= 60) {\n        "合格"\n    } else {\n        "不合格"\n    }\n\n    println("結果は " + result + " です")\n}\n' },
  { name: 'when式', code:
'fun main() {\n    val score = 85\n\n    val rank = when (score) {\n        in 90..100 -> "A"\n        in 80..89 -> "B"\n        in 60..79 -> "C"\n        else -> "D"\n    }\n\n    println("評価は " + rank + " です")\n}\n' },
  { name: 'for と範囲', code:
'fun main() {\n    for (i in 1..5) {\n        print("$i ")\n    }\n    println()\n\n    for (i in 10 downTo 1 step 3) {\n        print("$i ")\n    }\n    println()\n}\n' },
  { name: 'while ループ', code:
'fun main() {\n    var count = 3\n\n    while (count > 0) {\n        println("あと " + count + " 回")\n        count--\n    }\n    println("スタート！")\n}\n' },
  { name: '関数を作る', code:
'// 2つの整数を足して返す関数\nfun add(a: Int, b: Int): Int {\n    return a + b\n}\n\nfun main() {\n    val answer = add(15, 37)\n    println("答えは " + answer + " です")\n}\n' },
  { name: 'デフォルト引数と名前付き引数', code:
'// 引数には「省略したときの値（デフォルト値）」を付けられる\nfun greet(name: String = "ゲスト", message: String = "こんにちは") {\n    println(message + "、" + name + "さん")\n}\n\nfun main() {\n    greet()\n    greet("ゆき")\n    greet(name = "りん", message = "おはよう")  // 名前付き引数\n}\n' },
  { name: 'リスト', code:
'fun main() {\n    val fruits = mutableListOf("りんご", "みかん")\n    fruits.add("ぶどう")\n\n    println("果物は " + fruits.size + " 種類です")\n    for (fruit in fruits) {\n        println(fruit)\n    }\n}\n' },
  { name: 'マップ', code:
'fun main() {\n    val prices = mapOf("りんご" to 150, "みかん" to 80, "ぶどう" to 300)\n\n    for ((name, price) in prices) {\n        println(name + " は " + price + " 円")\n    }\n    println("りんごは " + prices["りんご"] + " 円です")\n}\n' },
  { name: '配列と合計・平均', code:
'fun main() {\n    val scores = intArrayOf(70, 85, 90, 65, 100)\n\n    println("人数は " + scores.size + " 人")\n    println("合計は " + scores.sum() + " 点")\n    println("平均は " + scores.average() + " 点")\n    println("最高は " + scores.maxOrNull() + " 点")\n}\n' },
  { name: 'クラス', code:
'// 人を表すクラス（名前と年齢を持つ）\nclass Person(val name: String, var age: Int) {\n    fun introduce() {\n        println("私は " + name + "、" + age + " 歳です")\n    }\n}\n\nfun main() {\n    val person = Person("さくら", 16)\n    person.introduce()\n    person.age = 17\n    person.introduce()\n}\n' },
  { name: 'data class', code:
'// データクラス：toString・equals・copy が自動で用意される\ndata class Point(val x: Int, val y: Int)\n\nfun main() {\n    val p1 = Point(3, 5)\n    val p2 = p1.copy(x = 10)   // x だけ変えた複製\n\n    println(p1)\n    println(p2)\n    println("同じ場所？ " + (p1 == p2))\n}\n' },
  { name: 'null安全', code:
'fun main() {\n    val text: String? = null   // 型の後ろの ? は「null かもしれない」\n\n    // ?. は「null でなければ」を安全にたどる書き方\n    println("長さは " + text?.length)\n\n    // ?: は「null なら代わりにこの値」という書き方（エルビス演算子）\n    val name: String? = null\n    val display = name ?: "名前なし"\n    println(display)\n}\n' },
  { name: '例外', code:
'fun main() {\n    val inputs = listOf("42", "abc", "7")\n\n    for (input in inputs) {\n        try {\n            val number = input.toInt()\n            println(input + " は数値で、2倍は " + (number * 2) + " です")\n        } catch (e: NumberFormatException) {\n            println(input + " は数値に変換できません")\n        }\n    }\n}\n' },
  { name: '文字列の操作', code:
'fun main() {\n    val text = "Hello, Kotlin World"\n\n    println("長さは " + text.length + " 文字")\n    println("大文字にすると " + text.uppercase())\n    println("Kotlin を含む？ " + text.contains("Kotlin"))\n\n    val words = text.split(" ")\n    println("単語は " + words.size + " 個です")\n}\n' },
  { name: 'ラムダと filter・map', code:
'fun main() {\n    val numbers = listOf(1, 2, 3, 4, 5, 6)\n\n    // { } の中の短い処理（ラムダ）を渡して、絞り込みや変換ができる\n    val evens = numbers.filter { it % 2 == 0 }\n    val doubled = numbers.map { it * 2 }\n\n    println("偶数は " + evens)\n    println("2倍は " + doubled)\n}\n' },
  { name: '成績判定（総合）', code:
'// 点数から評価の文字を返す関数\nfun rankOf(score: Int): String {\n    return when (score) {\n        in 90..100 -> "A"\n        in 80..89 -> "B"\n        in 60..79 -> "C"\n        else -> "D"\n    }\n}\n\nfun main() {\n    val scores = listOf(95, 72, 58, 84)\n\n    for (score in scores) {\n        println(score.toString() + " 点は " + rankOf(score) + " 評価です")\n    }\n}\n' }
];

var GENGO_BIN_MAX = 16 * 1024 * 1024;   
var GENGO_BIN_PAGE_SIZE = 512;          
var gengoBinData = null;   
var gengoBinOrig = null;   
var gengoBinName = '';     
var gengoBinSel = -1;      
var gengoBinPage = 0;      
var gengoBinHits = [];     
var gengoBinHitPos = -1;   
var gengoBinSearchTruncated = false; // 検索が上限で打ち切られたか
var gengoBinRenderedPage = -1; // 直前に描いたページ（スクロール位置の保持判定用）
var gengoBinScrollBottom = false; // 次の描画でダンプを一番下までスクロールする

function gengoBinHex(n, w) {
  var s = n.toString(16).toUpperCase();
  while (s.length < w) s = '0' + s;
  return s;
}

function gengoBinLoadBytes(name, bytes) {
  if (gengoBinData && gengoBinChangedCount() > 0) {
    var okLoad = window.confirm('「' + gengoBinName + '」に未保存の変更が ' + gengoBinChangedCount() +
      ' バイトあります。保存せずに「' + (name || 'noname.bin') + '」を開くと、変更は消えます。よろしいですか？');
    if (!okLoad) return false;
  }
  if (bytes.length > GENGO_BIN_MAX) {
    document.getElementById('binStatus').textContent =
      '⚠ ' + name + ' は ' + bytes.length + ' バイトで、上限（16MB）を超えているため開けません。';
    return false;
  }
  gengoBinName = name || 'noname.bin';
  gengoBinOrig = new Uint8Array(bytes);
  gengoBinData = new Uint8Array(bytes);
  gengoBinSel = 0; // 空ファイルでも末尾（EOF）を選択した状態にする
  gengoBinPage = 0;
  gengoBinHits = []; gengoBinHitPos = -1;
  document.getElementById('binSearchInfo').textContent = '';
  gengoBinRenderAll();
  return true;
}

function gengoBinChangedCount() {
  if (!gengoBinData || !gengoBinOrig) return 0;
  var n = Math.abs(gengoBinData.length - gengoBinOrig.length);
  var min = Math.min(gengoBinData.length, gengoBinOrig.length);
  for (var i = 0; i < min; i++) if (gengoBinData[i] !== gengoBinOrig[i]) n++;
  return n;
}

function gengoBinIsChanged(i) {
  if (!gengoBinOrig || i >= gengoBinOrig.length) return true;
  return gengoBinData[i] !== gengoBinOrig[i];
}

function gengoBinCellHtml(text, extraCls, dataOff) {
  if (text === null) return '<span class="bin-byte bin-blank">  </span> ';
  var h = '<span class="bin-byte' + (extraCls || '') + '"';
  if (dataOff !== null && dataOff !== undefined) h += ' data-off="' + dataOff + '"';
  return h + '>' + text + '</span> ';
}

function gengoBinLineHtml(offLabel, cells, ascii) {
  var h = '<span class="bin-off">' + offLabel + '</span>  ';
  for (var i = 0; i < 16; i++) h += cells[i];
  return h + ' <span class="bin-ascii">' + ascii + '</span>';
}

function gengoBinHeaderHtml() {
  var cells = [];
  for (var i = 0; i < 16; i++) cells.push(gengoBinCellHtml(gengoBinHex(i, 2), '', null));
  return '<div class="bin-head">' + gengoBinLineHtml('ADDRESS ', cells, '0123456789ABCDEF') + '</div>\n';
}

function gengoBinRenderDump() {
  var dump = document.getElementById('binDump');
  if (!gengoBinData) {
    dump.textContent = 'まだファイルを開いていません。「📂 ファイルを開く」か、この画面へのドラッグ＆ドロップで開けます。';
    gengoBinRenderedPage = -1;
    return;
  }
  /* 同じページの描き直し（バイト選択・書き換えなど）では、
     スクロール位置を保つ。描き直しのたびに一番上へ戻ると、
     スクロールして見ていた場所を見失うため */
  var keepTop = dump.scrollTop, keepLeft = dump.scrollLeft;
  /* ダンプの高さは作業スペース（他の言語モードのエディタと同じ高さ）を
     上部バー側でそろえるので、ここでは max-height を上書きしない。
     1ページの行数はページ分けの単位としてだけ使う */
  // 末尾（EOF）も選択できるよう、ページ数は「長さ+1」位置分で数える
  var pages = Math.max(1, Math.ceil((gengoBinData.length + 1) / GENGO_BIN_PAGE_SIZE));
  if (gengoBinPage >= pages) gengoBinPage = pages - 1;
  if (gengoBinPage < 0) gengoBinPage = 0;
  var start = gengoBinPage * GENGO_BIN_PAGE_SIZE;
  var end = Math.min(gengoBinData.length, start + GENGO_BIN_PAGE_SIZE);
  var html = gengoBinHeaderHtml();
  var lastRow = Math.min(gengoBinData.length, start + GENGO_BIN_PAGE_SIZE - 1);
  for (var row = start; row <= lastRow; row += 16) {
    var cells = [];
    var ascii = '';
    for (var i = row; i < row + 16; i++) {
      if (i < gengoBinData.length && i < start + GENGO_BIN_PAGE_SIZE) {
        var b = gengoBinData[i];
        cells.push(gengoBinCellHtml(gengoBinHex(b, 2),
          (gengoBinIsChanged(i) ? ' chg' : '') + (i === gengoBinSel ? ' sel' : ''), i));
        ascii += (b >= 0x20 && b <= 0x7E) ? String.fromCharCode(b) : '·';
      } else if (i === gengoBinData.length && i < start + GENGO_BIN_PAGE_SIZE) {
        // 末尾（EOF）：クリックして選ぶと、ここにバイトを追加できる
        cells.push(gengoBinCellHtml('＋', ' bin-eof' + (i === gengoBinSel ? ' sel' : ''), i));
        ascii += ' ';
      } else {
        cells.push(gengoBinCellHtml(null));
        ascii += ' ';
      }
    }
    html += gengoBinLineHtml(gengoBinHex(row, 8), cells, esc(ascii)) + '\n';
  }
  dump.innerHTML = html;
  if (gengoBinRenderedPage === gengoBinPage) {
    dump.scrollTop = keepTop;
    dump.scrollLeft = keepLeft;
  } else if (gengoBinScrollBottom) {
    dump.scrollTop = dump.scrollHeight;
  } else {
    dump.scrollTop = 0;
  }
  gengoBinRenderedPage = gengoBinPage;
  gengoBinScrollBottom = false;
  document.getElementById('binPageInfo').textContent =
    (gengoBinPage + 1) + ' / ' + pages + ' ページ（' + gengoBinHex(start, 4) + ' 〜 ' +
    gengoBinHex(Math.max(start, Math.min(gengoBinData.length, end)), 4) +
    (end >= gengoBinData.length ? '・末尾（＋）を含む' : '') + '）';
}

function gengoBinRenderStatus() {
  var st = document.getElementById('binStatus');
  if (!gengoBinData) {
    st.textContent = 'ファイルを開くと、名前・サイズ・変更状況がここに出ます。開ける大きさの目安は16MBまでです。';
  } else {
    var txt = '📄 ' + gengoBinName + '（' + gengoBinData.length + ' バイト）';
    var chg = gengoBinChangedCount();
    txt += chg ? '／変更 ' + chg + ' バイト（未保存）' : '／変更なし';
    if (gengoBinSel >= 0 && gengoBinSel < gengoBinData.length) {
      var b = gengoBinData[gengoBinSel];
      txt += '／選択中：位置 ' + gengoBinSel + '（0x' + gengoBinHex(gengoBinSel, 4) + '）＝ 0x' + gengoBinHex(b, 2) +
        '（10進数 ' + b + (b >= 0x20 && b <= 0x7E ? '、文字「' + String.fromCharCode(b) + '」' : '') + '）';
    } else if (gengoBinSel === gengoBinData.length) {
      txt += '／選択中：末尾（EOF）位置 ' + gengoBinSel + '（16進数を打つか「書き換え」で、末尾にバイトを追加できます）';
    }
    st.textContent = txt;
  }
  var info = document.getElementById('binSelInfo');
  if (info) {
    info.textContent = (gengoBinData && gengoBinSel === gengoBinData.length)
      ? '選択中：末尾（EOF）' + gengoBinSel + '（0x' + gengoBinHex(gengoBinSel, 4) + '）'
      : (gengoBinSel >= 0)
        ? '選択中：' + gengoBinSel + '（0x' + gengoBinHex(gengoBinSel, 4) + '）'
        : 'バイトをクリックすると選択できます';
  }
}

function gengoBinRenderPreview() {
  var pre = document.getElementById('binPreview');
  if (!gengoBinData) { pre.textContent = 'ファイルを開くと、テキストとして読んだ結果がここに出ます。'; return; }
  var enc = document.getElementById('binPreviewEnc').value;
  var part = gengoBinData.subarray(0, Math.min(gengoBinData.length, 65536));
  var text;
  try {
    text = window.GengoTextCodec ? GengoTextCodec.decode(part, enc) : new TextDecoder(enc === 'sjis' ? 'shift_jis' : 'utf-8').decode(part);
  } catch (e) {
    text = '（このブラウザでは、その文字コードで読めませんでした）';
  }
  
  text = text.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '·');
  if (gengoBinData.length > part.length) text += '\n…（先頭64KBだけを表示しています）';
  pre.textContent = text;
}

function gengoBinRenderAll() {
  gengoBinRenderDump();
  gengoBinRenderStatus();
  gengoBinRenderPreview();
}

function gengoBinGotoOffset(off) {
  if (!gengoBinData || off < 0 || off > gengoBinData.length) return;
  gengoBinSel = off;
  gengoBinPage = Math.floor(off / GENGO_BIN_PAGE_SIZE);
  gengoBinRenderDump();
  gengoBinRenderStatus();
  var el = document.querySelector('#binDump .bin-byte.sel');
  if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
}

function gengoBinSetByte(off, val) {
  if (!gengoBinData || off < 0 || off > gengoBinData.length) return false;
  if (off === gengoBinData.length) {
    // 末尾（EOF）への書き込みは追加として扱う
    var next = new Uint8Array(gengoBinData.length + 1);
    next.set(gengoBinData, 0);
    next[off] = val & 0xFF;
    gengoBinData = next;
  } else {
    gengoBinData[off] = val & 0xFF;
  }
  gengoBinSel = off;
  gengoBinPage = Math.floor(off / GENGO_BIN_PAGE_SIZE);
  gengoBinRenderDump(); gengoBinRenderStatus(); gengoBinRenderPreview();
  return true;
}
// 選択中のバイトが今のページに見えているか。見えていなければ移動して知らせる（書き換えはしない）。
function gengoBinSelVisibleOrJump() {
  if (!gengoBinData || gengoBinSel < 0) return false;
  var page = Math.floor(gengoBinSel / GENGO_BIN_PAGE_SIZE);
  if (page === gengoBinPage) return true;
  gengoBinGotoOffset(gengoBinSel);
  document.getElementById('binStatus').textContent =
    '⚠ 選択中の位置 ' + gengoBinSel + ' は表示中のページの外だったため、そのページへ移動しました。書き換えはしていません。もう一度入力してください。';
  return false;
}
function gengoBinInsertByte(off) {
  if (!gengoBinData || off < 0 || off > gengoBinData.length) return false;
  var next = new Uint8Array(gengoBinData.length + 1);
  next.set(gengoBinData.subarray(0, off), 0);
  next[off] = 0;
  next.set(gengoBinData.subarray(off), off + 1);
  gengoBinData = next;
  gengoBinSel = off;
  gengoBinPage = Math.floor(off / GENGO_BIN_PAGE_SIZE);
  gengoBinRenderAll();
  return true;
}
function gengoBinDeleteByte(off) {
  if (!gengoBinData || off < 0 || off >= gengoBinData.length) return false;
  var next = new Uint8Array(gengoBinData.length - 1);
  next.set(gengoBinData.subarray(0, off), 0);
  next.set(gengoBinData.subarray(off + 1), off);
  gengoBinData = next;
  if (gengoBinSel > gengoBinData.length) gengoBinSel = gengoBinData.length;
  gengoBinPage = Math.floor(Math.max(0, gengoBinSel) / GENGO_BIN_PAGE_SIZE);
  gengoBinRenderAll();
  return true;
}

function gengoBinFindBytes(pattern, cap) {
  var hits = [];
  gengoBinSearchTruncated = false;
  if (!gengoBinData || !pattern.length || pattern.length > gengoBinData.length) return hits;
  var limit = cap || 2000;
  var first = pattern[0];
  // 上限+1件まで探して、打ち切ったかどうかを判定する
  for (var i = 0; i + pattern.length <= gengoBinData.length && hits.length <= limit; i++) {
    if (gengoBinData[i] !== first) continue;
    var ok = true;
    for (var j = 1; j < pattern.length; j++) {
      if (gengoBinData[i + j] !== pattern[j]) { ok = false; break; }
    }
    if (ok) hits.push(i);
  }
  if (hits.length > limit) {
    gengoBinSearchTruncated = true;
    hits = hits.slice(0, limit);
  }
  return hits;
}

function gengoBinFindText(text, enc) {
  if (!gengoBinData || !text) return [];
  var bytes = window.GengoTextCodec
    ? GengoTextCodec.encode(text, enc || 'utf8').bytes
    : new TextEncoder().encode(text);
  return gengoBinFindBytes(bytes);
}
function gengoBinSave() {
  if (!gengoBinData) return;
  var blob = new Blob([gengoBinData], { type: 'application/octet-stream' });
  gengoBinOrig = new Uint8Array(gengoBinData); // 保存した内容を新しい「元の内容」にする
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url; a.download = gengoBinName || 'edited.bin';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 2000);
  gengoBinRenderStatus();
}

function gengoBinOpenFile(file) {
  if (!file) return;
  file.arrayBuffer().then(function (buf) {
    gengoBinLoadBytes(file.name, new Uint8Array(buf));
  }).catch(function () {
    document.getElementById('binStatus').textContent = '⚠ ファイルを読めませんでした。';
  });
}

var GENGO_TXT_KEY = 'pychecker_texteditor';
var GENGO_TXT_BYTES_KEY = 'pychecker_texteditor_bytes';
var gengoTxtBytes = null;
var gengoTxtName = '';
var gengoTxtDecoded = '';    // 開いた直後の内容（改行はLFにそろえた形）
var gengoTxtBaseline = '';   // 未編集判定の基準（保存・読み直しのたびに更新）
var gengoTxtNewline = '\n';  // 元ファイルの改行（'\n' か '\r\n'）。保存時に戻す
var gengoTxtBom = false;     // 元ファイルにUTF-8 BOMがあったか。保存時に戻す
var gengoTxtHasFile = false; // ファイルを開いた／保存した状態か

function gengoTxtEditor() { return document.getElementById('txtEditor'); }


function gengoTxtNormalizeNewlines(t) {
  return String(t == null ? '' : t).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
}
function gengoTxtDetectFormat(bytes, decodedRaw) {
  var enc = (typeof gengoTxtEnc !== 'undefined') ? gengoTxtEnc : 'utf8';
  gengoTxtBom = !!(window.GengoTextCodec && bytes && GengoTextCodec.hasBom(bytes, enc));
  var raw = String(decodedRaw);
  var crlf = (raw.match(/\r\n/g) || []).length;
  var rest = raw.replace(/\r\n/g, '');
  var lfOnly = (rest.match(/\n/g) || []).length;
  var crOnly = (rest.match(/\r/g) || []).length;
  gengoTxtNewline = (crlf >= lfOnly && crlf >= crOnly && crlf > 0) ? '\r\n'
    : (crOnly > lfOnly && crOnly > 0) ? '\r' : '\n';
  gengoTxtSyncFormatUi();
}
function gengoTxtSyncFormatUi() {
  var nl = document.getElementById('txtNewline');
  if (nl) nl.value = gengoTxtNewline === '\r\n' ? 'crlf' : gengoTxtNewline === '\r' ? 'cr' : 'lf';
  var bom = document.getElementById('txtBom');
  if (bom) bom.checked = !!gengoTxtBom;
  var sn = document.getElementById('txtSaveName');
  if (sn && document.activeElement !== sn) sn.value = gengoTxtName || '';
}
function gengoTxtIsDirty() {
  var ta = gengoTxtEditor();
  return !!ta && ta.value !== gengoTxtBaseline;
}
function gengoTxtConfirmDiscard(nextName) {
  if (!gengoTxtIsDirty()) return true;
  return window.confirm('「' + (gengoTxtName || '（無題）') + '」に未保存の編集があります。' +
    '保存せずに「' + nextName + '」を開くと、編集は消えます。よろしいですか？');
}
function gengoTxtFormatLabel() {
  var enc = (typeof gengoTxtEnc !== 'undefined') ? gengoTxtEnc : 'utf8';
  var encLabel = window.GengoTextCodec ? GengoTextCodec.label(enc) : enc;
  return encLabel + '／改行' + (gengoTxtNewline === '\r\n' ? 'CRLF' : gengoTxtNewline === '\r' ? 'CR' : 'LF') +
    (gengoTxtBom ? '／BOMあり' : '／BOMなし');
}
// Shift_JISエンコーダ（TextEncoderはUTF-8専用のため、復号表を逆引きして作る）
var gengoSjisMap = null;
function gengoTxtSjisEncode(text) {
  if (!gengoSjisMap) {
    gengoSjisMap = {};
    var dec;
    try { dec = new TextDecoder('shift_jis'); } catch (e) { return null; }
    var lead, trail, ch;
    for (lead = 0x81; lead <= 0xFC; lead++) {
      if (lead > 0x9F && lead < 0xE0) continue;
      for (trail = 0x40; trail <= 0xFC; trail++) {
        if (trail === 0x7F) continue;
        ch = dec.decode(new Uint8Array([lead, trail]));
        if (ch.length === 1 && ch !== '\uFFFD' && !(ch in gengoSjisMap)) {
          gengoSjisMap[ch] = [lead, trail];
        }
      }
    }
    for (var b = 0x00; b <= 0xFF; b++) {
      ch = dec.decode(new Uint8Array([b]));
      if (ch.length === 1 && ch !== '\uFFFD' && !(ch in gengoSjisMap)) gengoSjisMap[ch] = [b];
    }
  }
  var out = [], unmappable = [];
  for (var i = 0; i < text.length; i++) {
    var c = text[i];
    var code = c.charCodeAt(0);
    if (code < 0x80) { out.push(code); continue; }
    var bytes = gengoSjisMap[c];
    if (bytes) { for (var j = 0; j < bytes.length; j++) out.push(bytes[j]); }
    else {
      if (unmappable.indexOf(c) < 0) unmappable.push(c);
      out.push(0x3F); // '?'
    }
  }
  return { bytes: new Uint8Array(out), unmappable: unmappable };
}
function gengoTxtEncodeForSave(text) {
  var normalized = gengoTxtNormalizeNewlines(text);
  var withNewline = gengoTxtNewline === '\r\n' ? normalized.replace(/\n/g, '\r\n')
    : gengoTxtNewline === '\r' ? normalized.replace(/\n/g, '\r')
    : normalized;
  var enc = (typeof gengoTxtEnc !== 'undefined') ? gengoTxtEnc : 'utf8';
  var r = window.GengoTextCodec
    ? GengoTextCodec.encode(withNewline, enc)
    : { bytes: new TextEncoder().encode(withNewline), unmappable: [] };
  var bom = (gengoTxtBom && window.GengoTextCodec) ? GengoTextCodec.bomBytes(enc) : null;
  if (bom) {
    var withBom = new Uint8Array(r.bytes.length + bom.length);
    withBom.set(bom, 0);
    withBom.set(r.bytes, bom.length);
    return { bytes: withBom, unmappable: r.unmappable || [] };
  }
  return r;
}
function gengoTxtPersistBytes() {
  try {
    if (!gengoTxtBytes || gengoTxtBytes.length > 1500000) {
      localStorage.removeItem(GENGO_TXT_BYTES_KEY);
      return;
    }
    var bin = '';
    for (var i = 0; i < gengoTxtBytes.length; i += 32768) {
      bin += String.fromCharCode.apply(null, gengoTxtBytes.subarray(i, i + 32768));
    }
    localStorage.setItem(GENGO_TXT_BYTES_KEY, btoa(bin));
  } catch (e) {
    try { localStorage.removeItem(GENGO_TXT_BYTES_KEY); } catch (e2) {}
  }
}
function gengoTxtRestoreBytes() {
  try {
    var raw = localStorage.getItem(GENGO_TXT_BYTES_KEY);
    if (!raw) return null;
    var bin = atob(raw);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  } catch (e) { return null; }
}

function gengoTxtDecode(bytes, enc) {
  if (window.GengoTextCodec) return GengoTextCodec.decode(bytes, enc || 'utf8');
  try {
    return new TextDecoder(enc === 'sjis' ? 'shift_jis' : 'utf-8').decode(bytes);
  } catch (e) {
    return '';
  }
}

function gengoTxtLoadBytes(name, bytes, enc) {
  if (!gengoTxtConfirmDiscard(name || 'memo.txt')) return false;
  gengoTxtName = name || 'memo.txt';
  gengoTxtBytes = new Uint8Array(bytes);
  var sel = document.getElementById('txtEnc');
  if (enc && sel) sel.value = enc;
  gengoTxtEnc = sel ? sel.value : (enc || 'utf8');
  var decodedRaw = gengoTxtDecode(gengoTxtBytes, gengoTxtEnc);
  gengoTxtDetectFormat(gengoTxtBytes, decodedRaw);
  // textareaは改行をLFにそろえるため、基準もLF形で持つ（CRLFファイルで未編集でも編集扱いにならない）
  gengoTxtDecoded = gengoTxtNormalizeNewlines(decodedRaw);
  gengoTxtBaseline = gengoTxtDecoded;
  gengoTxtHasFile = true;
  gengoTxtEditor().value = gengoTxtDecoded;
  gengoTxtUpdateStats();
  gengoTxtSaveState();
  gengoTxtPersistBytes();
  gengoTxtHistReset(); // 別の文書の履歴を持ち越さない（「戻る」で前の文書が復活しない）
  return true;
}

var GENGO_TXT_GUTTER_MAX = 20000;
function gengoTxtGutterRender() {
  var ta = gengoTxtEditor();
  var g = document.getElementById('txtGutter');
  if (!ta || !g) return;
  var n = ta.value === '' ? 1 : ta.value.split('\n').length;
  if (n > GENGO_TXT_GUTTER_MAX) n = GENGO_TXT_GUTTER_MAX;
  if (g._gengoLineCount !== n) {
    var parts = [];
    for (var i = 1; i <= n; i++) parts.push('<span>' + i + '</span>');
    g.innerHTML = parts.join('\n');
    g._gengoLineCount = n;
  }
  gengoTxtGutterSync();
}

function gengoTxtGutterSync() {
  var ta = gengoTxtEditor();
  var g = document.getElementById('txtGutter');
  if (!ta || !g) return;
  var extra = Math.max(0, ta.offsetHeight - ta.clientHeight);
  g.style.paddingBottom = (10 + extra) + 'px';
  g.scrollTop = ta.scrollTop;
}

function gengoTxtUpdateStats() {
  var v = gengoTxtEditor().value;
  var lines = v === '' ? 0 : v.split('\n').length;
  var st = document.getElementById('txtStatus');
  if (st) {
    st.textContent = '📄 ' + (gengoTxtName || '（無題）') +
      '／' + v.length + ' 文字／' + lines + ' 行' +
      '／' + gengoTxtFormatLabel() + ' で保存' +
      (gengoTxtIsDirty() ? '／未保存の編集あり' : '／変更なし');
  }
  

  if (typeof gengoTxtGutterRender === 'function') gengoTxtGutterRender();
  

  gengoTxtHistNote();
}

function gengoTxtSaveState() {
  try {
    localStorage.setItem(GENGO_TXT_KEY, JSON.stringify({
      name: gengoTxtName, text: gengoTxtEditor().value,
      enc: (typeof gengoTxtEnc !== 'undefined' ? gengoTxtEnc : 'utf8'),
      newline: gengoTxtNewline, bom: gengoTxtBom,
      baseline: gengoTxtBaseline, hasFile: gengoTxtHasFile
    }));
  } catch (e) {}
}

var gengoTxtHist = { stack: [''], idx: 0 };
var gengoTxtHistTimer = null;

function gengoTxtHistUpdateBtns() {
  var u = document.getElementById('btnTxtUndo');
  var r = document.getElementById('btnTxtRedo');
  if (u) u.disabled = gengoTxtHist.idx <= 0;
  if (r) r.disabled = gengoTxtHist.idx >= gengoTxtHist.stack.length - 1;
}

function gengoTxtHistPush(v) {
  if (gengoTxtHist.stack[gengoTxtHist.idx] === v) { gengoTxtHistUpdateBtns(); return; }
  gengoTxtHist.stack = gengoTxtHist.stack.slice(0, gengoTxtHist.idx + 1);
  gengoTxtHist.stack.push(v);
  if (gengoTxtHist.stack.length > 100) gengoTxtHist.stack.shift();
  gengoTxtHist.idx = gengoTxtHist.stack.length - 1;
  gengoTxtHistUpdateBtns();
}

function gengoTxtHistNote() {
  if (typeof gengoTxtHist === 'undefined') return;
  if (gengoTxtHistTimer) clearTimeout(gengoTxtHistTimer);
  gengoTxtHistTimer = setTimeout(function () {
    gengoTxtHistTimer = null;
    gengoTxtHistPush(gengoTxtEditor().value);
  }, 400);
}

function gengoTxtHistCommit(v) {
  if (gengoTxtHistTimer) { clearTimeout(gengoTxtHistTimer); gengoTxtHistTimer = null; }
  gengoTxtHistPush(v);
}
function gengoTxtHistFlush() {
  if (gengoTxtHistTimer) {
    clearTimeout(gengoTxtHistTimer);
    gengoTxtHistTimer = null;
    gengoTxtHistPush(gengoTxtEditor().value);
  }
}

function gengoTxtHistApply() {
  var ta = gengoTxtEditor();
  ta.value = gengoTxtHist.stack[gengoTxtHist.idx];
  gengoTxtUpdateStats();
  gengoTxtSaveState();
  gengoTxtHistUpdateBtns();
  ta.focus();
}
function gengoTxtHistUndo() {
  gengoTxtHistFlush();
  if (gengoTxtHist.idx > 0) { gengoTxtHist.idx--; gengoTxtHistApply(); }
}
function gengoTxtHistRedo() {
  gengoTxtHistFlush();
  if (gengoTxtHist.idx < gengoTxtHist.stack.length - 1) { gengoTxtHist.idx++; gengoTxtHistApply(); }
}

function gengoTxtHistReset() {
  if (gengoTxtHistTimer) { clearTimeout(gengoTxtHistTimer); gengoTxtHistTimer = null; }
  gengoTxtHist.stack = [gengoTxtEditor().value];
  gengoTxtHist.idx = 0;
  gengoTxtHistUpdateBtns();
}

function gengoTxtRestore() {
  try {
    var raw = localStorage.getItem(GENGO_TXT_KEY);
    if (!raw) return;
    var data = JSON.parse(raw);
    if (data && typeof data.text === 'string') {
      gengoTxtName = data.name || '';
      gengoTxtDecoded = data.text;
      gengoTxtBaseline = (typeof data.baseline === 'string') ? data.baseline : data.text;
      gengoTxtNewline = (data.newline === '\r\n' || data.newline === '\r') ? data.newline : '\n';
      gengoTxtBom = !!data.bom;
      gengoTxtHasFile = !!data.hasFile;
      if (typeof data.enc === 'string' && data.enc) {
        gengoTxtEnc = data.enc;
        var sel = document.getElementById('txtEnc');
        if (sel) { sel.value = data.enc; if (sel.value !== data.enc) { gengoTxtEnc = 'utf8'; sel.value = 'utf8'; } }
      }
      gengoTxtSyncFormatUi();
      // 元バイトも復元する（再読込後も文字コード切替で読み直せる）
      gengoTxtBytes = gengoTxtRestoreBytes();
      gengoTxtEditor().value = data.text;
      gengoTxtUpdateStats();
    }
  } catch (e) {}
}

function gengoTxtFindNext() {
  var ta = gengoTxtEditor();
  var word = document.getElementById('txtFind').value;
  var info = document.getElementById('txtFindInfo');
  if (!word) { info.textContent = '検索する文字を入れてください。'; return false; }
  var start = (ta.selectionEnd || 0);
  var idx = ta.value.indexOf(word, start);
  if (idx < 0) idx = ta.value.indexOf(word, 0); 
  if (idx < 0) { info.textContent = '「' + word + '」は見つかりませんでした。'; return false; }
  ta.focus();
  ta.setSelectionRange(idx, idx + word.length);
  info.textContent = '「' + word + '」が ' + (idx + 1) + ' 文字目にあります。';
  return true;
}

function gengoTxtReplaceAll() {
  var ta = gengoTxtEditor();
  var word = document.getElementById('txtFind').value;
  var repl = document.getElementById('txtReplace').value;
  var info = document.getElementById('txtFindInfo');
  if (!word) { info.textContent = '検索する文字を入れてください。'; return 0; }
  var parts = ta.value.split(word);
  var count = parts.length - 1;
  if (count === 0) { info.textContent = '「' + word + '」は見つかりませんでした。'; return 0; }
  gengoTxtHistCommit(ta.value); // 置換前の状態を履歴に確定させる
  ta.value = parts.join(repl);
  info.textContent = count + ' 件を置換しました。';
  gengoTxtUpdateStats();
  gengoTxtHistCommit(ta.value); // 置換後も即確定（直後の「戻る」で空にならない）
  gengoTxtSaveState();
  return count;
}

function gengoTxtSave() {
  var nameInput = document.getElementById('txtSaveName');
  var name = (((nameInput && nameInput.value.trim()) || gengoTxtName || 'memo.txt')).replace(/[\\/:*?"<>|]/g, '_');
  var text = gengoTxtEditor().value;
  // 元ファイルの文字コード・改行・BOMを保って保存する（無言でUTF-8/LFに変えない）
  var encResult = gengoTxtEncodeForSave(text);
  if (encResult.unmappable && encResult.unmappable.length) {
    var okSave = window.confirm(gengoTxtFormatLabel().split('／')[0] + 'で表せない文字が含まれています：' +
      encResult.unmappable.slice(0, 10).join(' ') +
      '\nそのまま保存すると、その文字は「?」になります。よろしいですか？' +
      '\n（キャンセルすると保存しません。文字コードをUTF-8などに切り替えるとそのまま保存できます）');
    if (!okSave) return;
  }
  var blob = new Blob([encResult.bytes], { type: 'text/plain' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 2000);
  gengoTxtBytes = new Uint8Array(encResult.bytes);
  gengoTxtBaseline = text;
  gengoTxtDecoded = text;
  gengoTxtHasFile = true;
  gengoTxtName = name;
  gengoTxtSyncFormatUi();
  gengoTxtUpdateStats();
  gengoTxtSaveState();
  gengoTxtPersistBytes();
  var st = document.getElementById('txtStatus');
  if (st) st.textContent += '／保存しました（' + gengoTxtFormatLabel() + '）';
}

function gengoTxtOpenFile(file) {
  if (!file) return;
  file.arrayBuffer().then(function (buf) {
    var bytes = new Uint8Array(buf);
    var enc = window.GengoTextCodec ? GengoTextCodec.detect(bytes) : 'utf8';
    if (gengoTxtLoadBytes(file.name, bytes, enc)) {
      var st = document.getElementById('txtStatus');
      if (st) st.textContent += '／文字コードを自動判別しました（' + gengoTxtFormatLabel() + '）';
    }
  }).catch(function () {
    document.getElementById('txtStatus').textContent = '⚠ ファイルを読めませんでした。';
  });
}

var GENGO_EMOJI_CATS = [
  { name: '顔', items: [
    ['😀','にっこり'],['😁','にやり'],['😂','泣き笑い'],['🤣','大笑い'],['😊','ほほえみ'],
    ['😍','ハートの目'],['😘','投げキス'],['😎','サングラス'],['🤔','考え中'],['😴','眠い'],
    ['🥱','あくび'],['😷','マスク'],['🤒','熱がある'],['🤕','けが'],['😭','号泣'],
    ['😱','恐怖'],['😳','赤面'],['🥺','おねだり'],['😏','得意げ'],['😌','安心'],
    ['🙂','微笑み'],['🙃','さかさま'],['😉','ウインク'],['😋','おいしい'],['😛','あっかんべー'],
    ['🤪','ふざけた顔'],['😇','天使'],['🥰','幸せ'],['😅','冷や汗の笑い'],['😆','爆笑'],
    ['😄','笑顔'],['😃','笑顔（口を開けて）'],['😬','しかめっ面'],['😑','無表情'],['😐','真顔'],
    ['😶','無言'],['😒','不満'],['🙄','あきれ'],['😔','しょんぼり'],['😟','心配'],
    ['😕','困惑'],['☹️','しかめ面'],['😣','我慢'],['😖','混乱'],['😫','疲れた'],
    ['😩','ぐったり'],['🥹','感動の涙'],['😢','泣き'],['😥','残念'],['😰','不安の汗'],
    ['😓','冷や汗'],['😨','恐れ'],['😧','驚き'],['😦','あんぐり'],['😲','びっくり'],
    ['🤯','頭が爆発'],['🤗','ハグ'],['🤫','秘密'],['🤭','口を押さえる'],['🫣','ちら見'],
    ['😈','小悪魔'],['👿','悪魔'],['💀','どくろ'],['👻','おばけ'],['👽','宇宙人'],
    ['🤖','ロボット'],['🎃','かぼちゃおばけ']
  ] },
  { name: '手と体', items: [
    ['👍','いいね'],['👎','よくない'],['👏','拍手'],['🙏','お願い・感謝'],['👋','手を振る'],
    ['✋','手（ストップ）'],['🖐️','手のひら'],['👌','OK'],['✌️','ピース'],['🤞','幸運を祈る'],
    ['🤟','愛してる（手）'],['🤙','電話の手'],['👈','左を指す'],['👉','右を指す'],['👆','上を指す'],
    ['👇','下を指す'],['☝️','一番・注目'],['✊','グー・拳'],['👊','パンチ'],['🤛','左向きの拳'],
    ['🤜','右向きの拳'],['💪','力こぶ'],['👀','目'],['👂','耳'],['👃','鼻'],
    ['🧠','脳'],['🫀','心臓'],['🦷','歯'],['👅','舌'],['👄','口'],
    ['🙌','万歳'],['👐','両手を開く'],['🤲','掌を上へ'],['🤝','握手'],['✍️','書く手']
  ] },
  { name: '自然と動物', items: [
    ['☀️','晴れ'],['🌧️','雨'],['⛈️','雷雨'],['❄️','雪'],['⛄','雪だるま'],
    ['🌈','虹'],['⭐','星'],['🌟','輝く星'],['🌙','月'],['🌕','満月'],
    ['🌸','桜'],['🌷','チューリップ'],['🌻','ひまわり'],['🌹','バラ'],['🍀','四つ葉のクローバー'],
    ['🌲','木'],['🌳','大木'],['🍁','紅葉'],['🍂','落ち葉'],['🔥','炎'],
    ['💧','水滴'],['🌊','波'],['🌍','地球'],['🐱','猫'],['🐶','犬'],
    ['🐰','うさぎ'],['🐻','くま'],['🐼','パンダ'],['🐸','かえる'],['🐵','さる'],
    ['🐷','ぶた'],['🐮','うし'],['🐴','うま'],['🦄','ユニコーン'],['🐝','はち'],
    ['🦋','ちょう'],['🐞','てんとう虫'],['🐢','かめ'],['🐙','たこ'],['🐠','熱帯魚'],
    ['🐳','くじら'],['🐬','いるか'],['🦉','ふくろう'],['🐥','ひよこ'],['🐧','ペンギン'],
    ['🦢','白鳥'],['🌵','サボテン'],['🪴','観葉植物']
  ] },
  { name: '食べ物', items: [
    ['🍎','りんご'],['🍊','みかん'],['🍇','ぶどう'],['🍓','いちご'],['🍑','もも'],
    ['🍉','すいか'],['🍌','バナナ'],['🍞','パン'],['🥐','クロワッサン'],['🍙','おにぎり'],
    ['🍚','ごはん'],['🍜','ラーメン'],['🍣','すし'],['🍤','えび天'],['🍰','ケーキ'],
    ['🎂','誕生日ケーキ'],['🍮','プリン'],['🍦','ソフトクリーム'],['🍩','ドーナツ'],['🍪','クッキー'],
    ['🍫','チョコレート'],['☕','コーヒー'],['🍵','お茶'],['🧃','ジュース'],['🍺','ビール'],
    ['🍶','日本酒'],['🥤','カップドリンク'],['🧋','タピオカ'],['🍟','ポテト'],['🍔','ハンバーガー'],
    ['🍕','ピザ'],['🌭','ホットドッグ']
  ] },
  { name: '物と道具', items: [
    ['💻','パソコン'],['🖥️','デスクトップ'],['⌨️','キーボード'],['🖱️','マウス'],['📱','スマホ'],
    ['📞','電話'],['🔋','電池'],['🔌','プラグ'],['💡','電球'],['🔦','懐中電灯'],
    ['🔧','レンチ'],['🔨','ハンマー'],['⚙️','歯車'],['🧰','工具箱'],['📌','ピン'],
    ['📎','クリップ'],['✂️','はさみ'],['📏','定規'],['📐','三角定規'],['✏️','鉛筆'],
    ['🖊️','ペン'],['📝','メモ'],['📚','本'],['📖','開いた本'],['📁','フォルダ'],
    ['📂','開いたフォルダ'],['🗂️','仕切り'],['📅','カレンダー'],['⏰','目覚まし時計'],['⌚','腕時計'],
    ['🔍','虫眼鏡'],['🔎','虫眼鏡（右向き）'],['📷','カメラ'],['🎥','ビデオカメラ'],['📺','テレビ'],
    ['🎧','ヘッドホン'],['🎤','マイク'],['🎸','ギター'],['🎹','ピアノ'],['🥁','ドラム'],
    ['🎮','ゲーム'],['🕹️','ジョイスティック'],['🎲','サイコロ'],['🧸','ぬいぐるみ'],['🚗','車'],
    ['🚕','タクシー'],['🚌','バス'],['🚃','電車'],['🚲','自転車'],['✈️','飛行機'],
    ['🚀','ロケット'],['🛸','UFO'],['🔑','鍵'],['🔒','錠'],['🔓','開いた錠'],
    ['💰','金袋'],['💴','円（紙幣）'],['💳','カード'],['🧾','レシート'],['✉️','手紙'],
    ['📧','メール'],['📦','荷物'],['🎁','プレゼント'],['🔔','ベル'],['🔕','ベル（消音）']
  ] },
  { name: '仕事と学校', items: [
    ['🏫','学校'],['🏢','ビル'],['🏭','工場'],['🏠','家'],['🏥','病院'],
    ['🏪','コンビニ'],['🧑‍💻','技術者'],['👨‍💻','技術者（男性）'],['👩‍💻','技術者（女性）'],['👨‍🏫','先生（男性）'],
    ['👩‍🏫','先生（女性）'],['👨‍🎓','学生（男性）'],['👩‍🎓','学生（女性）'],['💼','かばん'],['📊','棒グラフ'],
    ['📈','上昇グラフ'],['📉','下降グラフ'],['📋','クリップボード'],['🗓️','カレンダー'],['⏱️','ストップウォッチ'],
    ['⏳','砂時計'],['📡','アンテナ'],['🔬','顕微鏡'],['🔭','望遠鏡'],['🧪','試験管'],
    ['🌡️','温度計'],['⚖️','天秤'],['🩺','聴診器'],['💊','薬'],['💉','注射'],
    ['🦺','安全ベスト'],['⛑️','ヘルメット'],['🥽','ゴーグル'],['🧤','手袋'],['📣','メガホン'],
    ['📢','拡声器'],['🏆','トロフィー'],['🥇','金メダル'],['🎓','卒業帽子'],['📜','巻物'],
    ['🔖','しおり']
  ] },
  { name: '記号とマーク', items: [
    ['❤️','赤いハート'],['🧡','オレンジのハート'],['💛','黄色いハート'],['💚','緑のハート'],['💙','青いハート'],
    ['💜','紫のハート'],['🖤','黒いハート'],['🤍','白いハート'],['💔','失恋'],['💯','100点'],
    ['💢','怒りマーク'],['💥','衝突'],['💦','汗'],['💨','ダッシュ'],['💤','眠り'],
    ['✅','チェック（緑）'],['✔️','チェック'],['❌','バツ'],['❎','バツ（緑）'],['⚠️','警告'],
    ['🚫','禁止'],['⭕','丸'],['🔴','赤丸'],['🔵','青丸'],['🟢','緑丸'],
    ['🟡','黄丸'],['⬆️','上矢印'],['⬇️','下矢印'],['⬅️','左矢印'],['➡️','右矢印'],
    ['↩️','戻る矢印'],['🔄','更新・循環'],['♻️','リサイクル'],['🆗','OKマーク'],['🆕','NEW'],
    ['🆓','FREE'],['🆘','SOS'],['⏸️','一時停止'],['▶️','再生'],['⏹️','停止'],
    ['⏺️','録画'],['🔀','シャッフル'],['🔁','リピート'],['🔊','音量大'],['🔇','消音'],
    ['✨','きらきら'],['🎵','音符'],['🎶','音符（複数）'],['🎼','楽譜'],['❓','はてな'],
    ['❗','ビックリマーク']
  ] },
  { name: '顔文字・定番', kao: true, items: [
    ['(^^)','にっこり'],['(^^♪','音符つき笑顔'],['(＾▽＾)','笑顔'],['(≧▽≦)','大喜び'],['(´∀｀)','にこにこ'],
    ['(・∀・)','にやり'],['(*´▽｀*)','ほわほわ'],['(´▽｀)','ほっと笑顔'],['(⌒▽⌒)','満面の笑み'],['(´ε｀ )','口笛・とぼけ'],
    ['(*´﹃｀*)','よだれ・うっとり'],['( ˘ω˘ )','すやすや・満足'],['(´ω｀)','のんびり'],['(・ω・)','きょとん'],['(´・ω・｀)','しょぼん'],
    ['(｀・ω・´)','シャキーン'],['(´；ω；｀)','泣き'],['(；；)','泣き（簡易）'],['(ＴＴ)','号泣（簡易）'],['(´Д｀)','疲れた・あくび'],
    ['(；´Д｀)','汗だく・困った'],['(ﾟДﾟ)','驚き・怒り'],['Σ(ﾟДﾟ)','衝撃'],['((((；ﾟДﾟ))))','ガクブル'],['(ﾟ∀ﾟ)','興奮'],
    ['m(_ _)m','土下座・お願い'],['(｀･ω･´)ゞ','敬礼'],['(｀Д´)ノ','怒りの抗議'],['( ´ ▽ ` )ﾉ','やっほー'],['ヽ(´▽｀)/','万歳'],
    ['＼(^o^)／','万歳・歓喜'],['(ﾉ´∀｀*)ﾉ','おつかれさま'],['(≧ｍ≦)','ぷぷっ'],['(￣ー￣)ﾆﾔﾘ','にやり'],['(￣▽￣)','にんまり'],
    ['( ´_ゝ｀)','冷笑'],['( ﾟдﾟ)ﾎﾟｶｰﾝ','ぽかーん'],['(´･_･`)','しゅん'],['(´･ω･`)','しょぼん'],['(；ω；)','涙'],
    ['(´；Д；｀)','大泣き'],['(ﾉД`)ｼｸｼｸ','しくしく'],['(≧Д≦)','悔しい・痛い'],['(＞＜)','目をつぶる'],['(´д｀)','やれやれ'],
    ['(－_－)','眠い・無言'],['(=_=)','眠い'],['(￣ρ￣)','よだれ・眠い'],['(￣ー+￣)','キリッ'],['(・_・)','じーっと見る'],
    ['(・o・)','びっくり'],['(・Д・)','ぽかん'],['(゜o゜)','驚き'],['(´ﾟдﾟ｀)','えっ'],['Σ(´∀｀；)','汗つき驚き'],
    ['(；´∀｀)','苦笑い'],['(；´･ω･)','困り汗'],['(´Д｀;)','焦り'],['(((( ;°Д°))))','恐怖'],['(((;´･ω･`)))','震え'],
    ['(´∀｀*)ﾉｼ','手を振る'],['(｀･ω･´)b','グッ'],['(≧∇≦)b','グッド'],['(￣^￣)ゞ','敬礼'],['(｀・д・´)','キリッ'],
    ['( •̀ ω •́ )✧','キリッ（目）'],['( ✧Д✧) ｶｯ!!','目が光る'],['(´⊙ω⊙`)','驚きの目'],['(´･ω･`)?','はてな'],['(´；ω；`)ｳｯ…','涙目'],
    ['( ；∀；)','涙の笑い'],['(つД`)･ﾟ･｡･ﾟﾟ･*:.｡','泣き崩れ'],['ヽ(；▽；)ノ','泣き笑い'],['(´∀｀*)ｳﾌﾌ','うふふ'],['(*´∀｀*)ﾎﾟﾜﾜﾝ','ぽわわん'],
    ['(´Д｀)ﾊｧ…','ため息'],['( ´Д｀)=3','ため息'],['(ﾟДﾟ)ｺﾞﾙｧ!!','怒り'],['( #ﾟДﾟ) ﾂﾝﾂﾝ','怒り'],['(｀Д´)','怒鳴る'],
    ['(╬ﾟдﾟ)','激怒'],['(ﾟдﾟ)','ぽかん'],['(ﾟдﾟ)ｳﾏｰ','おいしい'],['Σ(ﾟдﾟlll)ｶﾞｰﾝ','がーん'],['( ﾟдﾟ)ﾊｯ!','はっ'],
    ['(；ﾟдﾟ)ｺﾞｸﾘ…','ごくり'],['(ﾟ∀ﾟ)ｷﾀｰ!!','キター'],['(ﾟ∀ﾟ)人(ﾟ∀ﾟ)','仲間'],['(´∀｀)∩ ﾜｰｲ','わーい'],['(´∀｀)つ ﾄﾞｿﾞ','どうぞ'],
    ['(´∀｀)ﾉﾞ ﾊﾞｲﾊﾞｲ','バイバイ'],['(ﾉ∀`)ｱﾁｬｰ','あちゃー'],['(つд⊂)ｺﾞｼｺﾞｼ','目をこする'],['(´∀｀)σ)∀`)','ツッコミ'],['(σ´∀｀)σ','それそれ']
  ] }
];

(function () {
  var ARMS = [['',''],['ヽ(',' )ノ'],['＼(',' )／'],['(',' )ﾉ'],['(ﾉ',')'],['ᕕ(',' )ᕗ'],['٩(',' )۶'],['(ง',')ง'],['〜(',' )〜'],['✿(',' )✿']];
  var CATS = [
    { name: '顔文字・喜び', kw: '喜び 笑顔 うれしい', cap: 1100,
      eyes: [['＾','＾'],['^','^'],['≧','≦'],['´','｀'],['⌒','⌒'],['◕','◕'],['✧','✧'],['>','<'],['˘','˘'],['ᵔ','ᵔ'],['•','•'],['☆','☆'],['◠','◠'],['╹','╹'],['＾▽','＾'],['´∀','｀'],['≧∇','≦'],['⌒▽','⌒'],['◕‿','◕'],['＾ω','＾']],
      mouths: ['▽','∀','ω','▿','◡','‿','∇','ヮ','ᗜ','o','O','▽▽','∀∀','ωω','◕'],
      arms: ARMS, deco: ['','♪','✧','ﾜｰｲ','やったー','うれしい','ｷﾀｰ','☆','♡','✿'] },
    { name: '顔文字・悲しみ', kw: '悲しみ 泣き 涙 しょぼん', cap: 1100,
      eyes: [['´；','；｀'],['；','；'],['T','T'],['´・','・｀'],['；ω','；'],['つ','⊂'],['>','<'],['´','｀'],['；Д','；'],['；∀','；'],['´･','･`'],['；▽','；'],['◕','◕'],['´；Д','；｀'],['ﾉ','`'],['；','ω；'],['´','ω｀'],['；','Д；'],['◞','◟'],['´','`']],
      mouths: ['ω','Д','_','﹏','︵','△','▽','o','ωω','ДД','﹏﹏','_ _','ω;','Д;','﹏;'],
      arms: [['',''],['(ﾉ',')'],['ヽ(',' )ノ'],['(',' )'],['｡ﾟ(',' )ﾟ｡'],['(つ',')'],['〜(',' )〜'],['(',' )ｼｸｼｸ']],
      deco: ['','ｳｯ…','しくしく','涙','しょぼん','ﾟ･｡','…','ｸﾞｽﾝ'] },
    { name: '顔文字・怒り', kw: '怒り 激怒 むかむか', cap: 1100,
      eyes: [['｀','´'],['ﾟД','ﾟ'],['╬','╬'],['#',''],['｀Д','´'],['◣','◢'],['>','<'],['ಠ','ಠ'],['¬','¬'],['｀・','・´'],['ﾟд','ﾟ'],['◕','◕'],['`','´'],['≧','≦'],['｀','｀'],['ﾟ','ﾟ'],['◣_','◢'],['ಠ_','ಠ'],['｀Д','｀'],['#ﾟ','ﾟ']],
      mouths: ['Д','皿','益','▽','∀','ω','口','ДД','皿皿','益益','Д;','皿;','﹏','︵','△'],
      arms: [['',''],['(',' )ノ'],['(╬',')'],['٩(',' )۶'],['(ง',')ง'],['ヽ(',' )ノ'],['(',' )ﾂﾝﾂﾝ'],['💢(',' )']],
      deco: ['','ｺﾞﾙｧ!!','怒','💢','ﾌﾟﾝﾌﾟﾝ','!!','むかー'] },
    { name: '顔文字・驚き', kw: '驚き びっくり 衝撃', cap: 1100,
      eyes: [['ﾟ','ﾟ'],['⊙','⊙'],['◕','◕'],['°','°'],['゜','゜'],['・','・'],['ﾟд','ﾟ'],['´ﾟ','ﾟ｀'],['Σ',''],['◯','◯'],['◎','◎'],['•','•'],['ﾟ∀','ﾟ'],['°Д','°'],['⊙ω','⊙'],['◕Д','◕'],['ﾟ','ﾟ;'],['°','°;'],['・o','・'],['ﾟД','ﾟ']],
      mouths: ['Д','o','O','∀','ω','□','ДД','oo','OO','Д;','o;','﹏','△','▽','ωω'],
      arms: [['',''],['Σ(',' )'],['(((( ',' ))))'],['ヽ(',' )ノ'],['(',' )'],['Σ(ﾟ',')'],['((( ',' )))'],['＼(',' )／']],
      deco: ['','!!','ｶﾞｰﾝ','えっ','ﾊｯ!','ｺﾞｸﾘ…','Σ'] },
    { name: '顔文字・愛情', kw: '愛情 照れ ハート かわいい', cap: 1100,
      eyes: [['♡','♡'],['´','｀'],['◕','◕'],['˘','˘'],['>','<'],['´∀','｀'],['*','*'],['✧','✧'],['◠','◠'],['ᵔ','ᵔ'],['•','•'],['＾','＾'],['´ω','｀'],['◕‿','◕'],['≧','≦'],['⌒','⌒'],['´','｀*'],['♡ω','♡'],['◕','◕✧'],['˘ω','˘']],
      mouths: ['ω','▽','∀','ε','3','◡','‿','▿','ωω','εε','33','◕','∇','ヮ','ᗜ'],
      arms: [['',''],['(*','*)'],['(´','`)'],['♡(',' )♡'],['ヽ(',' )ノ'],['(',' )ﾉ'],['✿(',' )✿'],['(ﾉ',')']],
      deco: ['','♡','ﾎﾟﾜﾜﾝ','うふふ','ﾄﾞｷﾄﾞｷ','✿','♡♡','ﾎﾟｯ'] },
    { name: '顔文字・挨拶', kw: '挨拶 お願い 感謝 敬礼', cap: 1100,
      eyes: [['´','｀'],['＾','＾'],['・','・'],['⌒','⌒'],['◕','◕'],['´∀','｀'],['≧','≦'],['•','•'],['˘','˘'],['ᵔ','ᵔ'],['｀･','･´'],['´ω','｀'],['◠','◠'],['＾▽','＾'],['´','｀*'],['◕‿','◕'],['⌒▽','⌒'],['´','`'],['＾ω','＾'],['•̀','•́']],
      mouths: ['▽','∀','ω','◡','‿','▿','∇','ヮ','o','▽▽','∀∀','ωω','◕','ᗜ','ε'],
      arms: [['',''],['(',' )ﾉｼ'],['(',' )ﾉ'],['ヽ(',' )ノ'],['m(',' )m'],['(',' )ゞ'],['(ﾉ',')'],['＼(',' )／']],
      deco: ['','やっほー','バイバイ','おつかれさま','ありがとう','お願い','敬礼','どうぞ'] },
    { name: '顔文字・動物', kw: '動物 猫 犬 うさぎ くま', cap: 1100,
      eyes: [['・','・'],['◕','◕'],['´','｀'],['•','•'],['＾','＾'],['◠','◠'],['ᵔ','ᵔ'],['˘','˘'],['✧','✧'],['>','<'],['◕‿','◕'],['´ω','｀'],['⌒','⌒'],['•̀','•́'],['◕','◕✧'],['´∀','｀'],['≧','≦'],['◞','◟'],['•','•;'],['◕','◕;']],
      mouths: ['ω','▽','∀','◡','‿','▿','∇','ヮ','ε','3','ωω','◕','ᗜ','o','▽▽'],
      arms: [['ฅ(',' )ฅ'],['(=',' =)'],['ʕ(',' )ʔ'],['ᕱ(',' )ᕱ'],['(=^',' ^=)'],['ʕ•','•ʔ'],['ฅ^','^ฅ'],['(U','U)']],
      deco: ['','にゃー','わん','ぴょん','がおー','ちゅん','ぱおん'] },
    { name: '顔文字・眠い', kw: '眠い 疲れ あくび ぐったり', cap: 1100,
      eyes: [['˘','˘'],['-','-'],['=_','_='],['´','｀'],['￣','￣'],['◞','◟'],['´Д','｀'],['-ω','-'],['˘ω','˘'],['´','`'],['￣ρ','￣'],['-','-;'],['˘','˘;'],['´','｀;'],['◕','◕'],['•','•'],['´ω','｀'],['-∀','-'],['˘∀','˘'],['￣▽','￣']],
      mouths: ['ω','Д','ρ','o','O','﹏','︵','△','ωω','ДД','ρρ','oo','﹏﹏','_','ω;'],
      arms: [['',''],['(',' )'],['(ﾉ',')'],['〜(',' )〜'],['(',' )ｽﾔｽﾔ'],['💤(',' )'],['(',' )ﾊｧ…'],['ヽ(',' )ノ']],
      deco: ['','💤','すやすや','あくび','ため息','ぐったり','…'] },
    { name: '顔文字・その他', kw: 'その他 記号 決め台詞 応援', cap: 1100,
      eyes: [['｀','´'],['✧','✧'],['◕','◕'],['•̀','•́'],['¬','¬'],['◣','◢'],['ಠ','ಠ'],['´','｀'],['＾','＾'],['≧','≦'],['⌒','⌒'],['ᵔ','ᵔ'],['˘','˘'],['◠','◠'],['•','•'],['´∀','｀'],['｀･','･´'],['✧Д','✧'],['◕‿','◕'],['´ω','｀']],
      mouths: ['▽','∀','ω','◡','‿','▿','∇','ヮ','o','▽▽','∀∀','ωω','◕','ᗜ','ε'],
      arms: ARMS, deco: ['','✧','ｶｯ!!','グッ','それそれ','がんばれ','OK','ﾄﾞｿﾞ','☆'] }
  ];
  CATS.forEach(function (cat) {
    var all = [], seen = {};
    cat.eyes.forEach(function (eye) {
      cat.mouths.forEach(function (mouth) {
        cat.arms.forEach(function (arm) {
          var face = arm[0] + eye[0] + mouth + eye[1] + arm[1];
          
          [face, '(' + eye[0] + mouth + eye[1] + ')'].forEach(function (f) {
            if (!seen[f]) { seen[f] = 1; all.push(f); }
          });
        });
      });
    });
    
    var seed = 1234567;
    for (var i = all.length - 1; i > 0; i--) {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      var j = seed % (i + 1), t = all[i]; all[i] = all[j]; all[j] = t;
    }
    var items = all.slice(0, cat.cap).map(function (f, idx) {
      var d = cat.deco[idx % cat.deco.length];
      return [d ? f + d : f, cat.kw + (d ? ' ' + d : '')];
    });
    GENGO_EMOJI_CATS.push({ name: cat.name, kao: true, items: items });
  });
})();

var gengoEmojiCat = 0; 

function gengoEmojiRenderCats() {
  var box = document.getElementById('emojiCats');
  box.innerHTML = '';
  GENGO_EMOJI_CATS.forEach(function (cat, idx) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = cat.name;
    b.className = 'emoji-cat' + (idx === gengoEmojiCat ? ' active' : '');
    b.addEventListener('click', function () {
      gengoEmojiCat = idx;
      document.getElementById('emojiSearch').value = '';
      gengoEmojiRenderCats();
      gengoEmojiRenderGrid();
    });
    box.appendChild(b);
  });
}

function gengoEmojiRenderGrid() {
  var grid = document.getElementById('emojiGrid');
  var q = document.getElementById('emojiSearch').value.trim();
  grid.innerHTML = '';
  var list = [];
  if (q) {
    
    GENGO_EMOJI_CATS.forEach(function (cat) {
      cat.items.forEach(function (item) {
        if (item[1].indexOf(q) >= 0 || item[0] === q) list.push({ item: item, kao: !!cat.kao });
      });
    });
  } else {
    var cat = GENGO_EMOJI_CATS[gengoEmojiCat];
    list = cat.items.map(function (item) { return { item: item, kao: !!cat.kao }; });
  }
  if (!list.length) {
    grid.innerHTML = '<span class="note">見つかりませんでした。別の言葉で探してみてください。</span>';
    return;
  }
  list.forEach(function (rec) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'emoji-item' + (rec.kao ? ' kao' : '');
    b.textContent = rec.item[0];
    b.title = rec.item[1];
    b.addEventListener('click', function () { gengoEmojiInsert(rec.item[0]); });
    grid.appendChild(b);
  });
}

function gengoEmojiInsert(str) {
  if (gengoMode === 'binary') { gengoEmojiCopy(str); return; }
  var ta = (gengoMode === 'text') ? gengoTxtEditor() : editor;
  if (!ta) { gengoEmojiCopy(str); return; }
  var s = ta.selectionStart || 0, e = ta.selectionEnd || 0;
  ta.value = ta.value.slice(0, s) + str + ta.value.slice(e);
  ta.selectionStart = ta.selectionEnd = s + str.length;
  ta.focus();
  ta.dispatchEvent(new Event('input', { bubbles: true }));
  

}

function gengoEmojiCopy(str) {
  var note = document.getElementById('emojiNote');
  var done = function () {
    note.textContent = '「' + str + '」をコピーしました。貼り付けたい場所で貼り付けてください。';
  };
  var fallback = function () {
    var t = document.createElement('textarea');
    t.value = str;
    document.body.appendChild(t);
    t.select();
    try { document.execCommand('copy'); done(); }
    catch (e) { note.textContent = 'コピーできませんでした。'; }
    t.remove();
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(str).then(done, fallback);
  } else {
    fallback();
  }
}

function gengoEmojiPanel() { return document.getElementById('panelBody-emoji'); }
function gengoEmojiCard() { return document.getElementById('emojiCard'); }
function gengoEmojiIsFloating() {
  var c = gengoEmojiCard();
  return !!(c && c.classList.contains('emoji-floating') && c.style.display !== 'none');
}
function gengoEmojiIsOpen() {
  var p = gengoEmojiPanel();
  return gengoEmojiIsFloating() || !!(p && p.style.display !== 'none');
}
function gengoEmojiSyncBtn() {
  var b = document.getElementById('btnEmoji');
  if (!b) return;
  var open = gengoEmojiIsOpen();
  b.classList.toggle('active', open);
  b.setAttribute('aria-expanded', open ? 'true' : 'false');
}
function gengoEmojiCloseOtherPanels() {
  
  var act = Array.prototype.filter.call(document.querySelectorAll('.panel-head.active'),
    function (h) { return getComputedStyle(h).display !== 'none'; })[0];
  if (act) act.click();
}
function gengoEmojiDock() {
  var panel = gengoEmojiPanel(), card = gengoEmojiCard();
  if (!panel || !card) return;
  gengoEmojiCloseOtherPanels();
  if (card.parentNode !== panel) panel.appendChild(card);
  card.classList.remove('emoji-floating');
  card.style.cssText = '';
  var dock = document.getElementById('btnEmojiDock');
  if (dock) dock.style.display = 'none';
  gengoEmojiRenderCats();
  gengoEmojiRenderGrid();
  panel.style.display = '';
  var band = document.querySelector('.ribbon-band');
  if (band) band.scrollTop = 0;
  gengoEmojiSyncBtn();
}
function gengoEmojiOpen() {
  if (gengoEmojiIsOpen()) { gengoEmojiClose(); return; }
  gengoEmojiDock();
}
function gengoEmojiClose() {
  var panel = gengoEmojiPanel(), card = gengoEmojiCard();
  if (panel) panel.style.display = 'none';
  if (card && card.classList.contains('emoji-floating')) {
    
    card.classList.remove('emoji-floating');
    card.style.cssText = '';
    if (panel && card.parentNode !== panel) panel.appendChild(card);
    var dock = document.getElementById('btnEmojiDock');
    if (dock) dock.style.display = 'none';
  }
  gengoEmojiSyncBtn();
}

var GENGO_KTFILES_KEY = 'pychecker_ktfiles';
var GENGO_KTRIBBON_KEY = 'pychecker_ribbon_kt';
var GENGO_TXTRIBBON_KEY = 'pychecker_ribbon_txt';
var GENGO_BINRIBBON_KEY = 'pychecker_ribbon_bin';
var GENGO_KT_PANELS = ['ktsample', 'ktedit'];
var gengoKtOpen = '';
try { gengoKtOpen = localStorage.getItem(GENGO_KTRIBBON_KEY) || ''; } catch (e) {}
if (GENGO_KT_PANELS.indexOf(gengoKtOpen) < 0) gengoKtOpen = '';
var gengoTxtOpen = '';
try { gengoTxtOpen = localStorage.getItem(GENGO_TXTRIBBON_KEY) || ''; } catch (e) {}
if (gengoTxtOpen !== 'txthelp') gengoTxtOpen = '';
var gengoBinOpen = '';
try { gengoBinOpen = localStorage.getItem(GENGO_BINRIBBON_KEY) || ''; } catch (e) {}
if (gengoBinOpen !== 'binhelp') gengoBinOpen = '';
var gengoTxtEnc = 'utf8';       
var gengoFileBackMode = 'python'; 

function gengoKtLoadState() {
  try {
    var raw = localStorage.getItem(GENGO_KTFILES_KEY);
    if (raw) {
      var data = JSON.parse(raw);
      if (data && Array.isArray(data.tabs) && data.tabs.length) {
        var list = data.tabs.filter(function (t) { return t && typeof t.name === 'string'; })
          .map(function (t) { return { name: t.name, code: String(t.code || ''), hid: (typeof t.hid === 'string' && t.hid) ? t.hid : undefined }; });
        if (list.length) return { tabs: list, active: Math.min(Math.max(0, data.active | 0), list.length - 1) };
      }
    }
  } catch (e) {}
  return { tabs: [{ name: 'kotlin_program', code: '' }], active: 0 };
}

function gengoKtApplyRibbon() {
  GENGO_KT_PANELS.forEach(function (name) {
    var body = document.getElementById('panelBody-' + name);
    var head = document.querySelector('[data-ktpanel-head="' + name + '"]');
    var open = (gengoMode === 'kotlin' && name === gengoKtOpen);
    if (body) body.style.display = open ? '' : 'none';
    if (head) { head.setAttribute('aria-expanded', open ? 'true' : 'false'); head.classList.toggle('active', open); }
  });
}
function gengoTxtApplyRibbon() {
  var body = document.getElementById('panelBody-txthelp');
  var head = document.querySelector('[data-txtpanel-head="txthelp"]');
  var open = (gengoMode === 'text' && gengoTxtOpen === 'txthelp');
  if (body) body.style.display = open ? '' : 'none';
  if (head) { head.setAttribute('aria-expanded', open ? 'true' : 'false'); head.classList.toggle('active', open); }
}
function gengoBinApplyRibbon() {
  var body = document.getElementById('panelBody-binhelp');
  var head = document.querySelector('[data-binpanel-head="binhelp"]');
  var open = (gengoMode === 'binary' && gengoBinOpen === 'binhelp');
  if (body) body.style.display = open ? '' : 'none';
  if (head) { head.setAttribute('aria-expanded', open ? 'true' : 'false'); head.classList.toggle('active', open); }
}

var gengoFileHideEls = null;
function gengoFileAreaEls() {
  if (gengoFileHideEls) return gengoFileHideEls;
  var els = [];
  function push(el) {
    if (!el) return;
    if (el.__gengoDisp === undefined) el.__gengoDisp = el.style.display;
    els.push(el);
  }
  push(document.getElementById('tabBar'));
  push(document.querySelector('.editor-wrap'));
  var cl = document.getElementById('completionList');
  push(cl);
  if (cl) push(cl.nextElementSibling); 
  document.querySelectorAll('h2.sec').forEach(function (h) {
    if (h.textContent.indexOf('チェック結果') >= 0) push(h);
  });
  push(document.getElementById('fixLog'));
  push(document.getElementById('issues'));
  gengoFileHideEls = els;
  return els;
}

var gengoKtPrevSaveTabs = saveTabs;
saveTabs = function () {
  if (gengoMode === 'kotlin') {
    try {
      fileTabs[activeTab].code = editor.value;
      localStorage.setItem(GENGO_KTFILES_KEY, JSON.stringify({ tabs: fileTabs, active: activeTab }));
    } catch (e) {}
  } else if (gengoMode === 'text' || gengoMode === 'binary') {
    
  } else {
    gengoKtPrevSaveTabs();
  }
};
var gengoKtPrevRunFullCheck = runFullCheck;
runFullCheck = async function () {
  if (gengoMode === 'kotlin') return gengoKtRunCheck();
  if (gengoMode === 'text' || gengoMode === 'binary') return [];
  return gengoKtPrevRunFullCheck();
};

var gengoKtPrevApplyModeUI = gengoApplyModeUI;
gengoApplyModeUI = function () {
  gengoKtPrevApplyModeUI();
  var isKt = gengoMode === 'kotlin', isTxt = gengoMode === 'text', isBin = gengoMode === 'binary';
  var isFile = isTxt || isBin;
  document.getElementById('modeBtnKt').classList.toggle('active', isKt);
  document.getElementById('modeBtnTxt').classList.toggle('active', isTxt);
  document.getElementById('modeBtnBin').classList.toggle('active', isBin);
  document.querySelectorAll('[data-ktpanel-head]').forEach(function (h) { h.style.display = isKt ? '' : 'none'; });
  document.querySelectorAll('[data-txtpanel-head]').forEach(function (h) { h.style.display = isTxt ? '' : 'none'; });
  document.querySelectorAll('[data-binpanel-head]').forEach(function (h) { h.style.display = isBin ? '' : 'none'; });
  if (isKt) {
    gengoKtApplyRibbon();
    document.getElementById('btnKtWrap').textContent = document.getElementById('btnWrap').textContent;
    editor.placeholder = 'ここにKotlinのプログラムを貼り付けるか、書き込んでください';
    fileOpenEl.accept = '.txt,.kt,.kts,text/plain';
  } else {
    GENGO_KT_PANELS.forEach(function (name) {
      var b = document.getElementById('panelBody-' + name);
      if (b) b.style.display = 'none';
    });
  }
  if (isTxt) gengoTxtApplyRibbon();
  else { var bt = document.getElementById('panelBody-txthelp'); if (bt) bt.style.display = 'none'; }
  if (isBin) gengoBinApplyRibbon();
  else { var bb = document.getElementById('panelBody-binhelp'); if (bb) bb.style.display = 'none'; }
  document.getElementById('txtArea').style.display = isTxt ? '' : 'none';
  document.getElementById('binArea').style.display = isBin ? '' : 'none';
  gengoFileAreaEls().forEach(function (el) {
    el.style.display = isFile ? 'none' : (el.__gengoDisp || '');
  });
};

var gengoKtPrevSetMode = gengoSetMode;
gengoSetMode = function (m) {
  if (m === gengoMode) return;
  var modes = ['python', 'c', 'web', 'kotlin', 'text', 'binary'];
  if (modes.indexOf(m) < 0) return;
  var curIsFile = (gengoMode === 'text' || gengoMode === 'binary');
  var nextIsFile = (m === 'text' || m === 'binary');
  if (curIsFile) {
    if (nextIsFile) {
      
      gengoMode = m; window.__gengoMode = m;
      try { localStorage.setItem(GENGO_MODE_KEY, m); } catch (e) {}
      gengoApplyModeUI();
      return;
    }
    

    var back = gengoFileBackMode || 'python';
    gengoMode = back; window.__gengoMode = back;
    if (m === back) { gengoApplyModeUI(); runFullCheck(); return; }
    gengoSetMode(m);
    return;
  }
  if (nextIsFile) {
    

    fileTabs[activeTab].code = editor.value;
    saveTabs();
    gengoFileBackMode = gengoMode;
    gengoMode = m; window.__gengoMode = m;
    try { localStorage.setItem(GENGO_MODE_KEY, m); } catch (e) {}
    gengoApplyModeUI();
    return;
  }
  if (m === 'kotlin' || gengoMode === 'kotlin') {
    
    fileTabs[activeTab].code = editor.value;
    if (gengoMode === 'python') {
      gengoOrigSaveTabs();
      gengoPyTabs = fileTabs; gengoPyActive = activeTab;
      gengoPyRibbon = gengoCurrentPyRibbon();
    } else {
      saveTabs(); 
    }
    if (m === 'python') {
      fileTabs = gengoPyTabs || [{ name: 'python_program', code: '' }];
      activeTab = Math.min(gengoPyActive || 0, fileTabs.length - 1);
    } else if (m === 'c') {
      var cs = gengoCLoadState();
      fileTabs = cs.tabs; activeTab = cs.active;
    } else if (m === 'web') {
      var ws = gengoWebLoadState();
      fileTabs = ws.tabs; activeTab = ws.active;
    } else {
      var ks = gengoKtLoadState();
      fileTabs = ks.tabs; activeTab = ks.active;
    }
    gengoMode = m;
    window.__gengoMode = m;
    try { localStorage.setItem(GENGO_MODE_KEY, m); } catch (e) {}
    editor.value = fileTabs[activeTab].code;
    titleInput.value = fileTabs[activeTab].name;
    gengoHistLoad(fileTabs[activeTab]);
    renderTabs();
    renderEditor();
    gengoApplyModeUI();
    if (m === 'python') { saveTabs(); gengoOrigRunFullCheck(); }
    else if (m === 'c') { gengoCRunCheck(); }
    else if (m === 'web') { gengoWebRunCheck(); }
    else { gengoKtRunCheck(); }
    return;
  }
  gengoKtPrevSetMode(m);
};

document.getElementById('modeBtnKt').addEventListener('click', function () { gengoSetMode('kotlin'); });
document.getElementById('modeBtnTxt').addEventListener('click', function () { gengoSetMode('text'); });
document.getElementById('modeBtnBin').addEventListener('click', function () { gengoSetMode('binary'); });

document.querySelectorAll('[data-ktpanel-head]').forEach(function (head) {
  head.addEventListener('click', function () {
    var name = head.getAttribute('data-ktpanel-head');
    gengoKtOpen = (gengoKtOpen === name) ? '' : name;
    try { localStorage.setItem(GENGO_KTRIBBON_KEY, gengoKtOpen); } catch (e) {}
    gengoKtApplyRibbon();
  });
});
document.querySelectorAll('[data-txtpanel-head]').forEach(function (head) {
  head.addEventListener('click', function () {
    gengoTxtOpen = (gengoTxtOpen === 'txthelp') ? '' : 'txthelp';
    try { localStorage.setItem(GENGO_TXTRIBBON_KEY, gengoTxtOpen); } catch (e) {}
    gengoTxtApplyRibbon();
  });
});
document.querySelectorAll('[data-binpanel-head]').forEach(function (head) {
  head.addEventListener('click', function () {
    gengoBinOpen = (gengoBinOpen === 'binhelp') ? '' : 'binhelp';
    try { localStorage.setItem(GENGO_BINRIBBON_KEY, gengoBinOpen); } catch (e) {}
    gengoBinApplyRibbon();
  });
});

var gengoKtSampleShown = 50;
function gengoRenderKtSampleList() {
  var box = document.getElementById('ktSampleList');
  if (!box) return;
  var search = document.getElementById('ktSampleSearch');
  var count = document.getElementById('ktSampleCount');
  var word = search ? search.value.trim() : '';
  box.innerHTML = '';
  if (word) {
    /* 名前だけでなく、コードの中の文字でも探す（関連度順） */
    var pool = GENGO_KT_SAMPLES.map(function (sm) {
      return { name: sm.name, category: 'Kotlin', code: sm.code, ref: sm };
    });
    var results = window.GengoSampleSearch.searchSamples(word, pool);
    if (count) {
      count.textContent = '「' + word + '」：' + results.length + '件（関連度順）' +
        (results.length > gengoKtSampleShown
          ? '／' + Math.min(gengoKtSampleShown, results.length) + '件を表示中' : '');
    }
    if (!results.length) {
      box.innerHTML = '<span class="note">「' + esc(word) + '」に合うサンプルはありませんでした。' +
        '別の言葉（例：println、when、リスト）で探すか、検索欄を空にすると全部出ます。</span>';
      return;
    }
    results.slice(0, gengoKtSampleShown).forEach(function (result) {
      box.appendChild(window.GengoSampleSearch.resultElement(result, function () {
        addTab(result.ref.name, result.ref.code);
        if (gengoMode === 'kotlin') gengoKtRunCheck();
        editor.focus();
      }));
    });
    var more = window.GengoSampleSearch.moreButton(
      Math.min(gengoKtSampleShown, results.length), results.length, function () {
        gengoKtSampleShown += window.GengoSampleSearch.PAGE_SIZE;
        gengoRenderKtSampleList();
      });
    if (more) box.appendChild(more);
    return;
  }
  if (count) count.textContent = GENGO_KT_SAMPLES.length + '件';
  GENGO_KT_SAMPLES.forEach(function (s) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = '📄 ' + s.name;
    b.style.background = 'var(--btn-bg)';
    b.addEventListener('click', function () {
      addTab(s.name, s.code);
      if (gengoMode === 'kotlin') gengoKtRunCheck();
      editor.focus();
    });
    box.appendChild(b);
  });
}
(function () {
  var search = document.getElementById('ktSampleSearch');
  if (search) search.addEventListener('input', function () {
    gengoKtSampleShown = window.GengoSampleSearch.PAGE_SIZE;
    gengoRenderKtSampleList();
  });
})();
gengoRenderKtSampleList();

document.getElementById('btnKtCheck').addEventListener('click', function () { gengoKtRunCheck(); });
document.getElementById('btnKtFix').addEventListener('click', function () {
  var before = editor.value;
  var fixed = gengoKtFix(before);
  var protFix = gengoKtProtect(fixed.code, true);
  var r = gengoWithFormat({ code: protFix.code, log: fixed.log }, 'kotlin');
  r = { code: protFix.restore(r.code), log: r.log };
  if (r.code !== before) {
    pushHistory(before);
    editor.value = r.code;
    pushHistory(r.code);
  }
  fixLogBox.style.display = 'block';
  fixLogBox.innerHTML = r.log.length
    ? '<b>🪄 訂正した内容</b><br>' + r.log.map(esc).join('<br>')
    : '自動で直せる所は見つかりませんでした。ヒントを見て手で直してみましょう。';
  editor.dispatchEvent(new Event('input', { bubbles: true }));
  gengoKtRunCheck();
});
document.getElementById('btnKtExplain').addEventListener('click', function () {
  var before = editor.value;
  if (!before.trim()) return;
  var after = gengoKtBuildExplained(before);
  if (after === before) return;
  pushHistory(before);
  editor.value = after;
  pushHistory(after);
  editor.dispatchEvent(new Event('input', { bubbles: true }));
  gengoKtRunCheck();
  editor.focus();
});
document.getElementById('btnKtSave').addEventListener('click', function () { document.getElementById('btnSave').click(); });
document.getElementById('btnKtOpen').addEventListener('click', function () { document.getElementById('btnOpen').click(); });
document.getElementById('btnKtWrap').addEventListener('click', function () {
  document.getElementById('btnWrap').click();
  document.getElementById('btnKtWrap').textContent = document.getElementById('btnWrap').textContent;
});
document.getElementById('btnKtUndo').addEventListener('click', function () { document.getElementById('btnUndo').click(); });
document.getElementById('btnKtRedo').addEventListener('click', function () { document.getElementById('btnRedo').click(); });
document.getElementById('btnKtReset').addEventListener('click', function () { document.getElementById('btnReset').click(); });

document.getElementById('btnTxtOpen').addEventListener('click', function () {
  document.getElementById('txtFileInput').click();
});
document.getElementById('txtFileInput').addEventListener('change', function () {
  if (this.files && this.files[0]) gengoTxtOpenFile(this.files[0]);
  this.value = '';
});
document.getElementById('btnTxtSave').addEventListener('click', function () { gengoTxtSave(); });
document.getElementById('btnTxtUndo').addEventListener('click', function () { gengoTxtHistUndo(); });
document.getElementById('btnTxtRedo').addEventListener('click', function () { gengoTxtHistRedo(); });
document.getElementById('txtEnc').addEventListener('change', function () {
  gengoTxtEnc = this.value;
  var bomBox = document.getElementById('txtBom');
  if (bomBox && window.GengoTextCodec && !GengoTextCodec.bomBytes(gengoTxtEnc)) {
    bomBox.checked = false;
    gengoTxtBom = false;
  }
  gengoTxtSaveState();
  gengoTxtUpdateStats();
  var st = document.getElementById('txtStatus');
  if (st) st.textContent += '／保存形式を' + gengoTxtFormatLabel() + 'にしました（保存するとこの形式に変換されます。読み直す場合は「↻ この文字コードで読み直す」）';
});
var gengoTxtNewlineSel = document.getElementById('txtNewline');
if (gengoTxtNewlineSel) gengoTxtNewlineSel.addEventListener('change', function () {
  gengoTxtNewline = this.value === 'crlf' ? '\r\n' : this.value === 'cr' ? '\r' : '\n';
  gengoTxtSaveState();
  gengoTxtUpdateStats();
});
var gengoTxtBomBox = document.getElementById('txtBom');
if (gengoTxtBomBox) gengoTxtBomBox.addEventListener('change', function () {
  if (this.checked && window.GengoTextCodec && !GengoTextCodec.bomBytes(gengoTxtEnc)) {
    this.checked = false;
    var st = document.getElementById('txtStatus');
    if (st) st.textContent += '／この文字コードにはBOMがありません';
    return;
  }
  gengoTxtBom = this.checked;
  gengoTxtSaveState();
  gengoTxtUpdateStats();
});
var gengoTxtReopenBtn = document.getElementById('btnTxtReopen');
if (gengoTxtReopenBtn) gengoTxtReopenBtn.addEventListener('click', function () {
  var st = document.getElementById('txtStatus');
  if (!gengoTxtBytes) {
    if (st) st.textContent += '／元のファイルのバイト列が残っていないため読み直せません';
    return;
  }
  if (gengoTxtIsDirty()) {
    var ok = window.confirm('編集した内容があります。読み直すと、開いたときの内容に戻ります（編集は消えます）。よろしいですか？');
    if (!ok) return;
  }
  var sel = document.getElementById('txtEnc');
  gengoTxtEnc = sel ? sel.value : gengoTxtEnc;
  var decodedRaw = gengoTxtDecode(gengoTxtBytes, gengoTxtEnc);
  gengoTxtDetectFormat(gengoTxtBytes, decodedRaw);
  gengoTxtDecoded = gengoTxtNormalizeNewlines(decodedRaw);
  gengoTxtBaseline = gengoTxtDecoded;
  gengoTxtEditor().value = gengoTxtDecoded;
  gengoTxtUpdateStats();
  gengoTxtSaveState();
  gengoTxtHistReset();
  if (st) st.textContent += '／' + gengoTxtFormatLabel() + 'で読み直しました';
});
var gengoTxtNewBtn = document.getElementById('btnTxtNew');
if (gengoTxtNewBtn) gengoTxtNewBtn.addEventListener('click', function () {
  if (!gengoTxtConfirmDiscard('新規文書')) return;
  gengoTxtName = '';
  gengoTxtBytes = null;
  gengoTxtDecoded = '';
  gengoTxtBaseline = '';
  gengoTxtHasFile = false;
  gengoTxtEditor().value = '';
  gengoTxtSyncFormatUi();
  gengoTxtUpdateStats();
  gengoTxtSaveState();
  gengoTxtHistReset();
  gengoTxtEditor().focus();
});
gengoTxtEditor().addEventListener('input', function () {
  gengoTxtUpdateStats();
  gengoTxtSaveState();
});

gengoTxtEditor().addEventListener('scroll', function () { gengoTxtGutterSync(); });
gengoTxtGutterRender();
document.getElementById('btnTxtFind').addEventListener('click', function () { gengoTxtFindNext(); });
document.getElementById('btnTxtReplace').addEventListener('click', function () { gengoTxtReplaceAll(); });
document.getElementById('txtFind').addEventListener('keydown', function (e) {
  if (e.key === 'Enter') { e.preventDefault(); gengoTxtFindNext(); }
});
gengoTxtRestore();
gengoTxtUpdateStats();
gengoTxtHistReset();

document.getElementById('btnBinOpen').addEventListener('click', function () {
  document.getElementById('binFileInput').click();
});
document.getElementById('binFileInput').addEventListener('change', function () {
  if (this.files && this.files[0]) gengoBinOpenFile(this.files[0]);
  this.value = '';
});
document.getElementById('btnBinSave').addEventListener('click', function () { gengoBinSave(); });
document.getElementById('btnBinRevert').addEventListener('click', function () {
  if (!gengoBinOrig) return;
  var chg = gengoBinChangedCount();
  if (chg > 0 && !window.confirm('未保存の変更が ' + chg + ' バイトあります。「元の内容に戻す」と変更は消えます。よろしいですか？')) return;
  gengoBinData = new Uint8Array(gengoBinOrig);
  gengoBinSel = 0; // 空ファイルでも末尾（EOF）を選択した状態にする
  gengoBinPage = 0;
  gengoBinRenderAll();
});
document.getElementById('binDump').addEventListener('click', function (e) {
  var t = e.target;
  if (t && t.getAttribute && t.getAttribute('data-off') != null) {
    gengoBinGotoOffset(parseInt(t.getAttribute('data-off'), 10));
    document.getElementById('binDump').focus();
  }
});

var gengoBinNibble = '';
document.getElementById('binDump').addEventListener('keydown', function (e) {
  if (!gengoBinData || gengoBinSel < 0) return;
  if (/^[0-9a-fA-F]$/.test(e.key)) {
    if (!gengoBinSelVisibleOrJump()) { gengoBinNibble = ''; return; }
    e.preventDefault();
    if (gengoBinNibble === '') {
      gengoBinNibble = e.key.toUpperCase();
      document.getElementById('binStatus').textContent =
        '入力中：' + gengoBinNibble + '_ （もう1桁打つと書き換わります。Escでやめます）';
    } else {
      var val = parseInt(gengoBinNibble + e.key, 16);
      gengoBinNibble = '';
      var wasEof = (gengoBinSel === gengoBinData.length);
      gengoBinSetByte(gengoBinSel, val);
      // 末尾に追加した場合は新しい末尾（EOF）へ進み、続けて追加できるようにする
      gengoBinGotoOffset(wasEof ? gengoBinData.length : Math.min(gengoBinSel + 1, gengoBinData.length));
    }
  } else if (e.key === 'Escape') {
    gengoBinNibble = '';
    gengoBinRenderStatus();
  }
});
document.getElementById('btnBinApply').addEventListener('click', function () {
  var v = document.getElementById('binHexInput').value.trim();
  if (!/^[0-9a-fA-F]{1,2}$/.test(v)) {
    document.getElementById('binStatus').textContent = '⚠ 16進数2桁（例：4D）で入れてください。';
    return;
  }
  if (gengoBinSel < 0 || !gengoBinData) {
    document.getElementById('binStatus').textContent = '⚠ 先に、書き換えたいバイト（または末尾の＋）をクリックして選んでください。';
    return;
  }
  if (!gengoBinSelVisibleOrJump()) return;
  var wasEofApply = (gengoBinSel === gengoBinData.length);
  gengoBinSetByte(gengoBinSel, parseInt(v, 16));
  if (wasEofApply) gengoBinGotoOffset(gengoBinData.length);
});
document.getElementById('binHexInput').addEventListener('keydown', function (e) {
  if (e.key === 'Enter') { e.preventDefault(); document.getElementById('btnBinApply').click(); }
});
document.getElementById('btnBinInsert').addEventListener('click', function () {
  if (!gengoBinData) return;
  var off = (gengoBinSel >= 0) ? gengoBinSel : gengoBinData.length;
  gengoBinInsertByte(off);
});
document.getElementById('btnBinDelete').addEventListener('click', function () {
  if (!gengoBinData || gengoBinSel < 0) return;
  if (gengoBinSel >= gengoBinData.length) {
    document.getElementById('binStatus').textContent = '⚠ 末尾（EOF）が選択されています。削除するバイトをクリックして選んでください。';
    return;
  }
  if (!gengoBinSelVisibleOrJump()) return;
  gengoBinDeleteByte(gengoBinSel);
});
/* ページ送り（ボタン・ホイール・PageUp／PageDown共通）。
   dir>0 で次のページ、dir<0 で前のページ。送れたら true。
   toBottom のときは、前のページの一番下から見えるようにする */
function gengoBinTurnPage(dir, toBottom) {
  if (!gengoBinData) return false;
  var pages = Math.max(1, Math.ceil((gengoBinData.length + 1) / GENGO_BIN_PAGE_SIZE));
  var next = gengoBinPage + (dir > 0 ? 1 : -1);
  if (next < 0 || next >= pages) return false;
  gengoBinPage = next;
  // 見えていないバイトを書き換えないよう、選択もそのページの先頭へ移す
  gengoBinSel = Math.min(gengoBinPage * GENGO_BIN_PAGE_SIZE, gengoBinData.length);
  gengoBinNibble = '';
  gengoBinScrollBottom = !!toBottom;
  gengoBinRenderDump();
  gengoBinRenderStatus();
  return true;
}
document.getElementById('btnBinPrevPage').addEventListener('click', function () {
  gengoBinTurnPage(-1, false);
});
document.getElementById('btnBinNextPage').addEventListener('click', function () {
  gengoBinTurnPage(1, false);
});

/* ダンプ上でのマウスホイールでスクロールできるようにする。
   1ページ分（既定32行）が作業スペースの高さに収まってしまうと
   スクロールバーが出ず、ホイールを回しても何も起きなかったため、
   一番上／一番下まで来たところでさらに回すとページが送られる。
   表示行数を増やしてダンプ内がスクロールできる場合は、
   まずダンプ内をスクロールし、端まで来たらページ送りになる */
var gengoBinWheelAcc = 0, gengoBinWheelAt = 0;
document.getElementById('binDump').addEventListener('wheel', function (e) {
  if (!gengoBinData || e.ctrlKey || e.shiftKey) return; // 拡大縮小・横スクロールはそのまま
  var dump = this;
  var dy = e.deltaY * (e.deltaMode === 1 ? 24 : (e.deltaMode === 2 ? dump.clientHeight : 1));
  if (!dy) return;
  var atTop = dump.scrollTop <= 0;
  var atBottom = dump.scrollTop + dump.clientHeight >= dump.scrollHeight - 1;
  var dir = (dy > 0 && atBottom) ? 1 : ((dy < 0 && atTop) ? -1 : 0);
  if (!dir) { gengoBinWheelAcc = 0; return; } // ダンプ内スクロールに任せる
  var now = Date.now();
  if (now - gengoBinWheelAt > 300) gengoBinWheelAcc = 0;
  gengoBinWheelAt = now;
  gengoBinWheelAcc += dy;
  if (Math.abs(gengoBinWheelAcc) < 40) return; // 小さな回転では送らない
  gengoBinWheelAcc = 0;
  if (gengoBinTurnPage(dir, dir < 0)) e.preventDefault();
}, { passive: false });

/* PageDown／PageUp でも同じように送れるようにする */
document.getElementById('binDump').addEventListener('keydown', function (e) {
  if (!gengoBinData) return;
  if (e.key !== 'PageDown' && e.key !== 'PageUp') return;
  var dump = this;
  var atTop = dump.scrollTop <= 0;
  var atBottom = dump.scrollTop + dump.clientHeight >= dump.scrollHeight - 1;
  if (e.key === 'PageDown' && atBottom) {
    if (gengoBinTurnPage(1, false)) e.preventDefault();
  } else if (e.key === 'PageUp' && atTop) {
    if (gengoBinTurnPage(-1, true)) e.preventDefault();
  }
});

function gengoBinJumpAddress() {
  var v = document.getElementById('binGotoInput').value.trim();
  if (!gengoBinData) {
    document.getElementById('binStatus').textContent = '⚠ 先にファイルを開いてください。';
    return;
  }
  var off;
  if (/^0x/i.test(v)) off = parseInt(v, 16);
  else if (/^[0-9a-fA-F]+$/.test(v) && /[a-fA-F]/.test(v)) off = parseInt(v, 16);
  else off = parseInt(v, 10);
  if (isNaN(off) || off < 0) {
    document.getElementById('binStatus').textContent = '⚠ アドレスは 16進数（例：1F00、0x1F00）か 10進数（例：256）で入れてください。';
    return;
  }
  var clamped = false;
  if (off > gengoBinData.length) { off = gengoBinData.length; clamped = true; }
  gengoBinGotoOffset(off);
  if (clamped) {
    document.getElementById('binStatus').textContent +=
      '（⚠ 入力したアドレスが範囲外のため、末尾（EOF）の位置 ' + off + '（0x' + gengoBinHex(off, 4) + '）へ移動しました）';
  }
}
document.getElementById('btnBinGoto').addEventListener('click', gengoBinJumpAddress);
document.getElementById('binGotoInput').addEventListener('keydown', function (e) {
  if (e.key === 'Enter') gengoBinJumpAddress();
});
function gengoBinShowHits(hits, label) {
  gengoBinHits = hits;
  var info = document.getElementById('binSearchInfo');
  if (!hits.length) {
    gengoBinHitPos = -1;
    info.textContent = label + ' は見つかりませんでした。';
    return;
  }
  gengoBinHitPos = 0;
  info.textContent = label + ' が ' + hits.length + ' 件見つかりました' +
    (gengoBinSearchTruncated ? '（上限2000件で打ち切りました。実際はもっとあります）' : '') +
    '（1件目：位置 ' + hits[0] + '）。「次を検索」で移動します。';
  gengoBinGotoOffset(hits[0]);
}
document.getElementById('btnBinSearchHex').addEventListener('click', function () {
  var v = document.getElementById('binSearchHex').value.replace(/\s+/g, '');
  if (!v || v.length % 2 !== 0 || /[^0-9a-fA-F]/.test(v)) {
    document.getElementById('binSearchInfo').textContent = '16進数は、空白を入れても入れなくても構いません（例：4D 5A）。桁数は偶数にしてください。';
    return;
  }
  var pat = new Uint8Array(v.length / 2);
  for (var i = 0; i < pat.length; i++) pat[i] = parseInt(v.substr(i * 2, 2), 16);
  gengoBinShowHits(gengoBinFindBytes(pat), '「' + v.toUpperCase() + '」');
});
document.getElementById('btnBinSearchText').addEventListener('click', function () {
  var v = document.getElementById('binSearchText').value;
  if (!v) {
    document.getElementById('binSearchInfo').textContent = '検索する文字を入れてください。';
    return;
  }
  var enc = document.getElementById('binTextEnc').value;
  gengoBinShowHits(gengoBinFindText(v, enc), '「' + v + '」');
});
document.getElementById('btnBinSearchNext').addEventListener('click', function () {
  if (!gengoBinHits.length) return;
  gengoBinHitPos = (gengoBinHitPos + 1) % gengoBinHits.length;
  document.getElementById('binSearchInfo').textContent =
    (gengoBinHitPos + 1) + ' / ' + gengoBinHits.length + ' 件目（位置 ' + gengoBinHits[gengoBinHitPos] + '）' +
    (gengoBinSearchTruncated ? '（上限2000件で打ち切り。実際はもっとあります）' : '');
  gengoBinGotoOffset(gengoBinHits[gengoBinHitPos]);
});
document.getElementById('binPreviewEnc').addEventListener('change', function () { gengoBinRenderPreview(); });
gengoBinRenderAll();

document.addEventListener('drop', function (e) {
  if (gengoMode !== 'text' && gengoMode !== 'binary') return;
  if (!e.dataTransfer || !e.dataTransfer.files || !e.dataTransfer.files[0]) return;
  e.preventDefault();
  e.stopPropagation();
  var file = e.dataTransfer.files[0];
  if (gengoMode === 'text') gengoTxtOpenFile(file);
  else gengoBinOpenFile(file);
}, true);

document.getElementById('btnEmoji').addEventListener('click', gengoEmojiOpen);
document.getElementById('btnEmojiClose').addEventListener('click', gengoEmojiClose);
document.getElementById('btnEmojiDock').addEventListener('click', gengoEmojiDock);
document.getElementById('emojiSearch').addEventListener('input', function () { gengoEmojiRenderGrid(); });
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && gengoEmojiIsOpen()) gengoEmojiClose();
});

document.querySelectorAll('.panel-head, .mode-btn').forEach(function (h) {
  h.addEventListener('click', function () {
    var p = gengoEmojiPanel();
    if (p && p.style.display !== 'none') { p.style.display = 'none'; gengoEmojiSyncBtn(); }
  });
});

(function () {
  var card = document.getElementById('emojiCard');
  var head = document.getElementById('emojiDragHead');
  var panel = document.getElementById('panelBody-emoji');
  if (!card || !head || !panel) return;
  var dragging = false, detached = false;
  var startX = 0, startY = 0, origLeft = 0, origTop = 0, origRect = null;
  function clampPos(left, top) {
    var w = card.offsetWidth || 320;
    var minLeft = -(w - 120);              
    var maxLeft = window.innerWidth - 120; 
    var maxTop = Math.max(0, window.innerHeight - 48);
    return {
      left: Math.min(Math.max(left, minLeft), Math.max(minLeft, maxLeft)),
      top: Math.min(Math.max(top, 0), maxTop)
    };
  }
  function applyPos(left, top) {
    var p = clampPos(left, top);
    card.style.left = p.left + 'px';
    card.style.top = p.top + 'px';
  }
  function detach() {
    if (card.classList.contains('emoji-floating')) { detached = true; return; }
    var r = origRect || card.getBoundingClientRect();
    document.body.appendChild(card);
    card.classList.add('emoji-floating');
    card.style.width = Math.min(480, window.innerWidth - 16) + 'px';
    card.style.display = '';
    applyPos(r.left, r.top);
    origLeft = parseFloat(card.style.left) || 0;
    origTop = parseFloat(card.style.top) || 0;
    panel.style.display = 'none';   
    var dock = document.getElementById('btnEmojiDock');
    if (dock) dock.style.display = '';
    detached = true;
    gengoEmojiSyncBtn();
  }
  head.addEventListener('pointerdown', function (e) {
    if (e.button !== undefined && e.button !== 0) return;
    if (e.target.closest('#btnEmojiClose, #btnEmojiDock')) return;
    dragging = true; detached = card.classList.contains('emoji-floating');
    startX = e.clientX; startY = e.clientY;
    origRect = card.getBoundingClientRect();
    origLeft = origRect.left; origTop = origRect.top;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    e.preventDefault();
  });
  function onMove(e) {
    if (!dragging) return;
    var dx = e.clientX - startX, dy = e.clientY - startY;
    if (!detached) {
      if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;  
      detach();
    }
    applyPos(origLeft + dx, origTop + dy);
  }
  function onUp() {
    dragging = false;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
  }
  window.addEventListener('resize', function () {
    if (card.classList.contains('emoji-floating') && card.style.display !== 'none') {
      applyPos(parseFloat(card.style.left) || 0, parseFloat(card.style.top) || 0);
    }
  });
})();

document.getElementById('btnManual').addEventListener('click', function () {
  var body = document.getElementById('manualBody');
  if (!body) return;
  var id = gengoMode === 'kotlin' ? 'manualKt'
    : gengoMode === 'text' ? 'manualTxt'
    : gengoMode === 'binary' ? 'manualBin' : '';
  if (!id) return;
  var cur = document.getElementById(id);
  var firstSec = body.querySelector('section');
  if (cur && firstSec && cur !== firstSec) body.insertBefore(cur, firstSec);
});

(function () {
  var saved = 'python';
  try { saved = localStorage.getItem(GENGO_MODE_KEY) || 'python'; } catch (e) {}
  if (saved === 'kotlin' && gengoMode !== 'kotlin') {
    gengoSetMode('kotlin');
  } else if ((saved === 'text' || saved === 'binary') && gengoMode !== saved) {
    gengoFileBackMode = 'python';
    gengoSetMode(saved);
  } else if (gengoMode === 'kotlin' || gengoMode === 'text' || gengoMode === 'binary') {
    gengoApplyModeUI();
  }
})();
