/* ============================================================
   C言語モード：Ver.20261128-01 で追加
   役割：タイトルバーの「Python／C言語」切替で、C言語用の
   チェック・自動訂正・📖解説・入力補助・サンプル集・ボード対応を
   提供します。Pythonモードの部品（エディタ・タブ・履歴・結果欄）を
   そのまま共用し、モードごとにタブの内容を別々に保持します。
   チェックの合格条件は、検証用に用意したCのサンプル
   244件すべてに赤・黄の指摘がゼロであることです。
   Visual Studio の作法として、scanf 等を使う場合は先頭に
   #define _CRT_SECURE_NO_WARNINGS を書くことを「情報」として
   案内します（赤・黄の指摘には数えません）。
   ============================================================ */
"use strict";

/* ================================================================
   C-1. 字句スキャナ
   コード全体を1文字ずつ読み、コメントと文字列・文字リテラルの
   中身を取り除いた「骨格（skel）」と、コメントだけを取り除いた
   文章（nc：printf/scanf の解析用）を、行ごとに作ります。
   あわせて、閉じていない文字列・文字・コメントも検出します。
   ================================================================ */
function gengoCScan(code) {
  if (code.charCodeAt(0) === 0xFEFF) code = code.slice(1); // BOMは読み飛ばす
  var rawLines = code.split('\n');
  var skelLines = [], ncLines = [], blockStart = [];
  var lexErrors = [];
  var state = 'code'; // code | line | block | str | chr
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
      /* 通常のコード */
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

/* 行ごとのカッコの深さ（行頭時点）を数えます */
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

/* 文字列の位置→行番号の変換表を作ります */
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

/* 対応する閉じカッコの位置を探します（骨格テキスト用） */
function gengoCMatchDelim(text, openIdx, open, close) {
  var depth = 0;
  for (var i = openIdx; i < text.length; i++) {
    if (text[i] === open) depth++;
    else if (text[i] === close) { depth--; if (depth === 0) return i; }
  }
  return -1;
}

/* カンマ区切りの分割（カッコ・波カッコの中のカンマは区切らない） */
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

/* 関数呼び出しの引数を取り出します（nc テキスト用）。
   openIdx は '(' の位置。戻り値は {args:[...], end:位置} か null */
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

/* 文字列リテラルの中身だけを取り出します（連結リテラル対応）。
   リテラル以外の物が混ざっていたら null（判定しない） */
function gengoCLiteralText(arg) {
  var lits = [], rest = arg.replace(/"((?:\\.|[^"\\])*)"/g, function (_, c) { lits.push(c); return ''; });
  if (!lits.length || rest.trim() !== '') return null;
  return lits.join('');
}

/* printf 書式が必要とする引数の数（数えられなければ -1） */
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

/* scanf 書式の変換指定の一覧（[{suppressed}]、数えられなければ null） */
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
      conv = 's'; // 読み込み先は文字列として扱う
    } else if (!conv || 'diuoxXfFeEgGaAcsp'.indexOf(conv) < 0) return null;
    else j++;
    specs.push({ suppressed: suppressed, conv: conv });
    i = j;
  }
  return specs;
}

/* 変数の宣言を集めて、名前→種類（scalar/array/pointer）の表を作ります。
   scanf の & 忘れ判定に使います（分からない名前は判定しません） */
function gengoCDeclMap(skelText) {
  var map = {};
  function regDeclarators(listText) {
    gengoCSplitTop(listText).forEach(function (piece) {
      var eq = piece.indexOf('=');
      var head = (eq >= 0 ? piece.slice(0, eq) : piece).trim();
      if (!head || head.indexOf('(') >= 0) return; // 関数宣言などは除く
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
  /* 関数定義の引数も変数として登録する */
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

/* ================================================================
   C-2. チェック本体
   戻り値： {issues:[{line, level, kind, title, hint, srcline?}], infos:[...]}
   issues は赤（err）・黄（warn）。infos は Visual Studio 作法の
   案内で、赤・黄には数えません。
   ================================================================ */
function gengoCCheck(code) {
  var issues = [], infos = [];
  if (!code || !code.trim()) return { issues: issues, infos: infos };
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

  /* --- 字句エラー（閉じていない文字列・文字・コメント） --- */
  scan.lexErrors.forEach(function (e) { issues.push(e); });
  var lexErrLines = {};
  scan.lexErrors.forEach(function (e) { lexErrLines[e.line] = true; });

  /* --- プリプロセッサ行と、その継続行を印付け --- */
  var isPre = [], preCont = false;
  for (var i = 0; i < skel.length; i++) {
    var rawT = rawLines[i].trim();
    var isP = preCont || /^\s*#/.test(skel[i]);
    isPre.push(isP);
    preCont = isP && /\\\s*$/.test(rawLines[i]);
  }

  /* --- 赤：全角文字・全角記号の混入（コード部分だけ） --- */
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

  /* --- 赤：#include の < > 忘れ --- */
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

  /* --- 赤：カッコの対応（全体を通して数える） --- */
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

  /* --- 黄：if／for／while の直後の余計な「；」と、条件の中の「=」 --- */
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
    /* 注：本体が空の繰り返し（次の行に「；」だけを書く形）は、文字列コピーや
       番兵探索などでも使う正しい書き方なので、指摘しません */
    /* 条件の中の「=」（代入と比較の間違い）。for は対象外 */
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

  /* --- 黄：switch の break 忘れ --- */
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
        if (seg.trim() === '') continue; // ラベルを重ねただけなら落ちない
        /* 深さを数えながら break / return / goto と文の数を探す。
           文が1つだけの case は、グループ化のための意図的なフォールスルー
           （switch の動作確認リストなど）とみなして指摘しない */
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
        if (!hasExit && stmts >= 2) {
          var labLine = gengoCLineOf(gengoCLineStarts(skel), labels[li2].start);
          push(labLine, 'warn', 'c-switchbreak',
            'case の終わりに break がありません',
            'break が無いと、次の case の処理まで続けて実行されてしまいます（フォールスルー）。意図したものでなければ、最後に break; を書いてください。',
            rawLines[labLine - 1]);
        }
      }
    }
  })();

  /* --- 赤：セミコロン忘れ（無理のない範囲） --- */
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
    /* 次のコード行を探す */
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

  /* --- 黄：printf の書式と引数の数／scanf の & 忘れ --- */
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
        /* 値が余る分には動作するので、足りない場合だけ指摘する */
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
            /* %s で s[i] のような形（文字列の配列の要素）は、そのままポインタになるので対象外 */
            push(line, 'warn', 'c-scanfamp',
              name + ' の引数に & がありません',
              '配列の要素に読み込むときも、前に & を付けます（例：&' + a.replace(/\s+/g, '') + '）。',
              rawLines[line - 1]);
          }
        }
      }
    }
  })();

  /* --- 情報：Visual Studio の scanf 作法（赤・黄には数えない） --- */
  if (/\b(scanf|fscanf|sscanf|gets|strcpy|strcat|sprintf)\s*\(/.test(skelText) &&
      src.indexOf('_CRT_SECURE_NO_WARNINGS') < 0) {
    infos.push({
      title: 'Visual Studio を使う場合の案内',
      hint: 'scanf などを使うときは、ファイルの先頭（#include より前）に #define _CRT_SECURE_NO_WARNINGS と書くと、Visual Studio の警告（C4996）が出なくなります。授業の作法に合わせるなら付けておきましょう。「🪄 自動訂正」でも追加できます。'
    });
  }

  /* 記号・見間違えやすい文字の共通チェック（; : ' " , . 1 l | 0 O \ など） */
  if (typeof gengoPunctIssues === 'function') {
    gengoPunctIssues(src, 'c').forEach(function (pi) {
      if (pi.kind === 'punct-fullwidth' && issues.some(function (x) { return x.line === pi.line && /全角/.test(x.title); })) return;
      if (pi.kind === 'punct-quote-unclosed' && lexErrLines[pi.line]) return;
      if (!issues.some(function (x) { return x.line === pi.line && x.kind === pi.kind; })) issues.push(pi);
    });
  }
  issues.sort(function (a, b) { return a.line - b.line; });
  return { issues: issues, infos: infos };
}
