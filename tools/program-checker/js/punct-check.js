

'use strict';

function gengoPunctScan(code, lang) {
  // 文字列・コメント・正規表現リテラル・テンプレート文字列の中身を空白に置き換えた
  // 「マスク済み」コードを返す。記号チェックと自動訂正はこのマスクだけを見て判定するので、
  // 文字列やコメント、正規表現の中の記号を誤って直すことはない。
  // lang: 'python' | 'c' | 'web'(JavaScript) | 'kotlin' | 'css'
  var src = String(code || '');
  var chars = src.split('');
  var unclosed = {};
  var i = 0, line = 1;
  // state: null | 'line' | 'block' | 'triple' | 'template' | 'regex' | 'regexClass' | 引用符1文字
  var state = null;
  var quoteStartLine = 0;
  var tripleQuote = '"""';
  var tplStack = []; // テンプレート文字列の ${ } の入れ子（波カッコの深さ）
  // 直前の有意トークン（正規表現リテラルと割り算の見分け用）
  var prevSig = '', lastWord = '', curWord = '';
  function blank(j) { if (j < chars.length && chars[j] !== '\n') chars[j] = ' '; }
  function isRegexStart() {
    if (lang !== 'web') return false;
    if (!prevSig) return true;
    if ('(,=:[!&|?{};+-*%~^<>'.indexOf(prevSig) >= 0) return true;
    return /^(return|typeof|case|delete|void|in|of|instanceof|new|yield|await|else|do|throw)$/.test(lastWord);
  }
  var closeMap = { "'": "'", '"': '"', '＇': '＇', '＂': '＂', '“': '”', '‘': '’' };
  while (i < src.length) {
    var c = src[i], n = src[i + 1] || '';
    if (c === '\n') {
      if (state === 'line' || state === 'regex' || state === 'regexClass') state = null;
      else if (state && closeMap[state]) {
        // 行末まで閉じなかった引用符（次の行へは持ち越さない）
        unclosed[quoteStartLine] = state;
        state = null;
      }
      if (curWord) { lastWord = curWord; curWord = ''; }
      line++; i++; continue;
    }
    if (state === 'line') { blank(i); i++; continue; }
    if (state === 'block') {
      blank(i);
      if (c === '*' && n === '/') { blank(i + 1); i += 2; state = null; } else i++;
      continue;
    }
    if (state === 'triple') {
      blank(i);
      if (c === '\\' && lang === 'python') { blank(i + 1); i += 2; continue; }
      if (src.substr(i, 3) === tripleQuote) { blank(i + 1); blank(i + 2); i += 3; state = null; prevSig = '"'; continue; }
      i++; continue;
    }
    if (state === 'template') {
      if (c === '\\') { blank(i); blank(i + 1); i += 2; continue; }
      if (c === '`') { i++; state = null; prevSig = '"'; lastWord = ''; continue; }
      if (c === '$' && n === '{') {
        // ${ ... } の中は本物のコードなのでマスクしない（入れ子は tplStack で数える）
        blank(i); blank(i + 1); i += 2;
        tplStack.push(1); state = null; prevSig = '{'; lastWord = ''; curWord = '';
        continue;
      }
      blank(i); i++; continue;
    }
    if (state === 'regex' || state === 'regexClass') {
      blank(i);
      if (c === '\\') { blank(i + 1); i += 2; continue; }
      if (state === 'regex' && c === '[') { state = 'regexClass'; i++; continue; }
      if (state === 'regexClass' && c === ']') { state = 'regex'; i++; continue; }
      if (state === 'regex' && c === '/') {
        i++;
        while (i < src.length && /[a-z]/i.test(src[i])) { blank(i); i++; }
        state = null; prevSig = '"'; lastWord = ''; curWord = '';
        continue;
      }
      i++; continue;
    }
    if (state) { // 通常の引用符の中
      if (c === '\\') { blank(i); blank(i + 1); i += 2; continue; }
      if (c === closeMap[state]) { i++; state = null; prevSig = '"'; lastWord = ''; curWord = ''; continue; }
      blank(i); i++; continue;
    }

    // ---- ここから通常コード ----
    if (tplStack.length && (c === '{' || c === '}')) {
      if (c === '{') tplStack[tplStack.length - 1]++;
      else {
        tplStack[tplStack.length - 1]--;
        if (tplStack[tplStack.length - 1] === 0) {
          tplStack.pop(); blank(i); i++; state = 'template'; continue;
        }
      }
      prevSig = c; if (curWord) { lastWord = curWord; curWord = ''; }
      i++; continue;
    }
    if (lang === 'python' && c === '#') { state = 'line'; blank(i); i++; continue; }
    if (lang !== 'python' && lang !== 'css' && c === '/' && n === '/') { state = 'line'; blank(i); blank(i + 1); i += 2; continue; }
    if (lang !== 'python' && c === '/' && n === '*') { state = 'block'; blank(i); blank(i + 1); i += 2; continue; }
    if (lang === 'python' && (src.substr(i, 3) === '"""' || src.substr(i, 3) === "''" + "'")) {
      state = 'triple'; tripleQuote = src.substr(i, 3); i += 3; continue;
    }
    if (lang === 'kotlin' && src.substr(i, 3) === '"""') {
      state = 'triple'; tripleQuote = '"""'; i += 3; continue;
    }
    if (lang === 'web' && c === '`') { state = 'template'; i++; continue; }
    if (lang === 'web' && c === '/' && isRegexStart()) { state = 'regex'; blank(i); i++; continue; }
    if (c === "'" || c === '"' || c === '＇' || c === '＂' || c === '“' || c === '‘') {
      // Kotlin の文字リテラルや C の 'a' も同じ扱い。CSS の文字列もここ。
      state = c; quoteStartLine = line; i++; continue;
    }
    if (/[A-Za-z0-9_$]/.test(c)) { curWord += c; prevSig = c; }
    else if (/\s/.test(c)) { if (curWord) { lastWord = curWord; curWord = ''; } }
    else {
      if (curWord) { lastWord = curWord; curWord = ''; }
      // ++ / -- の後ろの / は割り算（正規表現ではない）
      if ((c === '+' || c === '-') && n === c) { prevSig = c + c; i += 2; continue; }
      prevSig = c;
    }
    i++;
  }
  if (state && closeMap[state]) unclosed[quoteStartLine] = state;
  return { lines: chars.join('').split('\n'), unclosed: unclosed };
}

var GENGO_PUNCT_LABEL = { python: 'Python', c: 'C言語', web: 'Web', kotlin: 'Kotlin', css: 'CSS' };

// マスク済み行から if (...) / while (...) の条件部分だけを取り出す。
// 条件の後ろの本文（{ i = i + 1; } など）の代入を「条件の中の代入」と
// 誤判定しないための要。返り値: [{ start: 条件の開始位置, text: 条件文字列 }]
function gengoPunctConditions(masked) {
  var out = [], re = /\b(if|while)\s*\(/g, m;
  while ((m = re.exec(masked))) {
    var open = m.index + m[0].length - 1, depth = 0, end = -1;
    for (var j = open; j < masked.length; j++) {
      if (masked[j] === '(') depth++;
      else if (masked[j] === ')') { depth--; if (depth === 0) { end = j; break; } }
    }
    if (end < 0) end = masked.length;
    out.push({ start: open + 1, text: masked.slice(open + 1, end) });
    re.lastIndex = Math.max(re.lastIndex, end);
  }
  return out;
}

// 条件文字列の中の「単独の =」（代入）位置を返す。== === != <= >= => += などは除く。
// ネストしたカッコの中（((x = read())) のような意図的な代入や引数の既定値）は対象外。
function gengoPunctAssignInCondition(cond) {
  var depth = 0, hits = [];
  for (var j = 0; j < cond.length; j++) {
    var c = cond[j];
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') depth--;
    else if (c === '=' && depth === 0) {
      var prev = cond.slice(0, j).replace(/\s+$/, '').slice(-1);
      var next = cond[j + 1] || '';
      if (next === '=' || next === '>') continue;               // == === =>
      if ('=!<>+-*/%&|^'.indexOf(prev) >= 0) continue;          // != <= >= += など
      hits.push(j);
    }
  }
  return hits;
}

function gengoPunctAnalyzeLine(raw, masked, no, lang, actions, definedNames) {
  var t = masked.trim();
  if (!t) return;
  if (/^#\s*(include|define|pragma)\b/.test(t)) return;
  function push(level, kind, title, hint, apply, log, pos) {
    actions.push({ line: no, level: level, kind: kind, title: title, hint: hint, apply: apply || null, log: log || '', pos: (typeof pos === 'number' ? pos : -1) });
  }
  // raw の中で見つけた箇所が、文字列・コメント・正規表現の中（マスクで空白）でないか
  function visibleAt(idx) {
    return idx >= 0 && idx < masked.length && masked[idx] !== ' ' && masked[idx] === raw[idx];
  }
  var isPy = lang === 'python', isC = lang === 'c', isKt = lang === 'kotlin',
      isJs = lang === 'web', isCss = lang === 'css';

  
  var fwMap = { '；': ';', '：': ':', '，': ',', '．': '.', '＇': "'", '＂': '"', '“': '"', '”': '"', '‘': "'", '’': "'", '￥': '\\' };
  var fwFound = [];
  for (var fi = 0; fi < masked.length; fi++) {
    if (fwMap[masked[fi]] && fwFound.indexOf(masked[fi]) < 0) fwFound.push(masked[fi]);
  }
  if (fwFound.length) {
    push('err', 'punct-fullwidth',
      '全角の記号「' + fwFound.join(' ') + '」が入っています',
      'プログラムの記号は半角で書きます。「' + fwFound.map(function (ch) { return ch + ' → ' + fwMap[ch]; }).join('、') + '」のように直しましょう。「自動訂正」で直せます（文字列・コメントの中は直しません）。',
      function (line, mline) {
        var out = line.split('');
        for (var j = 0; j < mline.length; j++) if (fwMap[mline[j]]) out[j] = fwMap[mline[j]];
        return out.join('');
      }, no + '行目：全角の記号を半角に直しました');
  }
  
  if (/[、。]/.test(masked)) {
    push('err', 'punct-japanese',
      '日本語の句読点「、」「。」がコードに入っています',
      '「、」はカンマ「,」、「。」はピリオド「.」の間違いかもしれません。文の終わりに付けた「。」は取り除きます。「自動訂正」で直せます。',
      function (line, mline) {
        var out = line.split('');
        for (var j = 0; j < mline.length; j++) {
          if (mline[j] === '、') out[j] = ',';
          else if (mline[j] === '。') {
            var rest = mline.slice(j + 1).trim();
            var prev = mline.slice(0, j).trimEnd();
            if (rest && /[\w)\]]$/.test(prev)) out[j] = '.';       
            else out[j] = (isC || isJs) ? ';' : ' ';              
          }
        }
        return out.join('').replace(/\s+$/, '');
      }, no + '行目：日本語の句読点を半角の記号に直しました');
  }

  
  var pyHeader = /^\s*(if|elif|else|for|while|def|class|try|except|finally|with|match|case)\b/.test(masked);
  if (isPy && pyHeader && /;\s*$/.test(masked) && masked.indexOf(':') < 0) {
    push('err', 'punct-colon-semicolon',
      '行末がセミコロン「;」になっています（コロン「:」の間違い）',
      'Pythonの if・for・def などの行は、最後にコロン「:」を付けます。セミコロン「;」と見間違えやすいので注意しましょう。「自動訂正」で直せます。',
      function (line) { return line.replace(/;(\s*(#.*)?)$/, ':$1'); },
      no + '行目：行末の「;」を「:」に直しました');
  } else if (isPy && /;\s*$/.test(masked)) {
    push('warn', 'punct-semicolon',
      '行末のセミコロン「;」は不要です',
      'Pythonでは文の終わりにセミコロン「;」は付けません（付けてもエラーにはなりませんが、C言語やKotlinなどの書き方です）。「自動訂正」で取り除けます。',
      function (line) { return line.replace(/;+(\s*(#.*)?)$/, '$1'); },
      no + '行目：行末のセミコロンを取り除きました');
  }
  if (isPy && /:\s*$/.test(masked) && !pyHeader &&
      !/^\s*(case\b|default\b)/.test(masked) && !/[[({][^\])}]*:\s*$/.test(masked) &&
      !/^\s*["']/.test(masked) && masked.indexOf('lambda') < 0) {
    push('warn', 'punct-colon-extra',
      '行末のコロン「:」が余分かもしれません',
      'コロン「:」は if・for・def などの行末に付けます。普通の文の終わりには付けません（セミコロン「;」とも見間違えやすい記号です）。「自動訂正」で取り除けます。',
      function (line) { return line.replace(/:(\s*(#.*)?)$/, '$1'); },
      no + '行目：余分な行末のコロンを取り除きました');
  }
  if ((isC || isJs) && /:\s*$/.test(masked) &&
      !/^\s*(case\b|default\b|[A-Za-z_]\w*\s*:|public\s*:|private\s*:|protected\s*:)/.test(masked) &&
      !/[{,]\s*[\w"']+\s*:\s*$/.test(masked) &&
      masked.indexOf('?') < 0 && !/\{\s*$/.test(masked)) {
    push('err', 'punct-semicolon-colon',
      '文の終わりがコロン「:」になっています（セミコロン「;」の間違い）',
      (isC ? 'C言語' : 'JavaScript') + 'では文の終わりにセミコロン「;」を書きます。コロン「:」と見間違えやすいので注意しましょう。「自動訂正」で直せます。',
      function (line) { return line.replace(/:(\s*(\/\/.*)?)$/, ';$1'); },
      no + '行目：行末の「:」を「;」に直しました');
  }
  if (isKt && /:\s*$/.test(masked) && !/^\s*(val|var)\s+\w+\s*:\s*$/.test(masked) &&
      !/\b(class|interface|object|fun)\b[^=]*:\s*$/.test(masked) && !/[(,]\s*\w+\s*:\s*$/.test(masked)) {
    push('err', 'punct-colon-extra',
      '行末のコロン「:」が余分かもしれません',
      'Kotlinでは文の終わりにコロン「:」は付けません（Pythonの書き方です）。型を書くときの「名前: 型」のコロンとは別です。「自動訂正」で取り除けます。',
      function (line) { return line.replace(/:(\s*(\/\/.*)?)$/, '$1'); },
      no + '行目：余分な行末のコロンを取り除きました');
  }
  if (isKt && /^\s*(val|var)\s+\w+\s*;\s*[A-Z]/.test(masked)) {
    push('err', 'punct-colon-semicolon',
      '型の前の記号がセミコロン「;」になっています（コロン「:」の間違い）',
      'Kotlinで型を書くときは「val 名前: 型」のようにコロン「:」を使います。「自動訂正」で直せます。',
      function (line) { return line.replace(/^(\s*(?:val|var)\s+\w+)\s*;/, '$1:'); },
      no + '行目：型の前の「;」を「:」に直しました');
  }
  
  if ((isC || isJs) && /\bfor\s*\([^)]*:[^)]*:[^)]*\)/.test(masked) && masked.indexOf(';') < 0) {
    push('err', 'punct-colon-semicolon',
      'for の区切りがコロン「:」になっています（セミコロン「;」の間違い）',
      'for (初期化; 条件; 更新) の区切りはセミコロン「;」です。「自動訂正」で直せます。',
      function (line, mline) {
        var fm = /\bfor\s*\(/.exec(mline);
        if (!fm) return line;
        var open = fm.index + fm[0].length - 1, depth = 0, out = line.split('');
        for (var j = open; j < mline.length; j++) {
          if (mline[j] === '(') depth++;
          else if (mline[j] === ')') { depth--; if (depth === 0) break; }
          else if (mline[j] === ':' && depth === 1) out[j] = ';';
        }
        return out.join('');
      }, no + '行目：for の区切りを「;」に直しました');
  }
  
  if (isCss && /(?:^|[{;])\s*[a-z-]+\s*;\s*\S/.test(masked)) {
    push('err', 'punct-colon-semicolon',
      'プロパティ名の後がセミコロン「;」になっています（コロン「:」の間違い）',
      'CSSの宣言は「プロパティ名: 値;」の形です。名前と値の間はコロン「:」、宣言の終わりはセミコロン「;」です。「自動訂正」で直せます。',
      function (line) { return line.replace(/((?:^|[{;])\s*[a-z-]+)\s*;/, '$1:'); },
      no + '行目：プロパティ名の後の「;」を「:」に直しました');
  }
  if (isCss && /[a-z-]+\s*:[^;{}]*:(\s*}|\s*$)/.test(masked)) {
    push('err', 'punct-semicolon-colon',
      '宣言の終わりがコロン「:」になっています（セミコロン「;」の間違い）',
      'CSSの宣言の終わりはセミコロン「;」です。「自動訂正」で直せます。',
      function (line) { return line.replace(/:(\s*}|\s*)$/, ';$1'); },
      no + '行目：宣言の終わりの「:」を「;」に直しました');
  }
  
  // { 名前; 値 } 形式。ただし { return; } のようなブロック文は対象外。
  // オブジェクトらしい文脈（= ( , : [ return の直後）で、名前が文のキーワードでないときだけ指摘する。
  var objM = /([=(:,\[]|\breturn)\s*\{\s*([A-Za-z_$][\w$]*|"[^"]*"|'[^']*')\s*;\s*[^}\s][^}]*\}/.exec(masked);
  if (isJs && objM && masked.indexOf(':') < 0 &&
      !/^(return|if|else|for|while|do|switch|var|let|const|function|throw|break|continue|try|catch|finally|new|delete|typeof|void|yield|await)$/.test(objM[2])) {
    (function (semiPos) {
      push('warn', 'punct-colon-semicolon',
        'オブジェクトの名前と値の間がセミコロン「;」かもしれません',
        'JavaScriptのオブジェクトは { 名前: 値 } のようにコロン「:」で区切ります。「自動訂正」で直せます。',
        function (line, mline) {
          var m2 = /([=(:,\[]|\breturn)\s*\{\s*([A-Za-z_$][\w$]*|"[^"]*"|'[^']*')\s*;/.exec(mline);
          if (!m2) return line;
          var at = m2.index + m2[0].length - 1;
          return line.slice(0, at) + ':' + line.slice(at + 1);
        },
        no + '行目：オブジェクトの区切りを「:」に直しました', semiPos);
    })(objM.index + objM[0].indexOf(';'));
  }

  
  var mm;
  if ((mm = raw.match(/"([^"\n]*)'(\s*[)\],;]?\s*)$/)) && (masked.match(/"/g) || []).length % 2 === 1 &&
      visibleAt(mm.index)) {
    push('err', 'punct-quote-mismatch',
      '文字列の囲みが「"」で始まって「\'」で終わっています',
      '文字列は同じ引用符で囲みます。始まりが「"」なら終わりも「"」、始まりが「\'」なら終わりも「\'」です。「自動訂正」で直せます。',
      function (line) { return line.replace(/'(\s*[)\],;]?\s*)$/, '"$1'); },
      no + '行目：文字列の終わりの引用符を「"」にそろえました');
  } else if ((mm = raw.match(/'([^'\n]*)"(\s*[)\],;]?\s*)$/)) && (masked.match(/'/g) || []).length % 2 === 1 &&
      visibleAt(mm.index)) {
    push('err', 'punct-quote-mismatch',
      '文字列の囲みが「\'」で始まって「"」で終わっています',
      '文字列は同じ引用符で囲みます。始まりが「\'」なら終わりも「\'」、始まりが「"」なら終わりも「"」です。「自動訂正」で直せます。',
      function (line) { return line.replace(/"(\s*[)\],;]?\s*)$/, "'$1"); },
      no + '行目：文字列の終わりの引用符を「\'」にそろえました');
  }
  
  var apoM = isPy ? /'[A-Za-z]+'[a-z]+(?: [^']*)?'/.exec(raw) : null;
  if (apoM && visibleAt(apoM.index)) {
    push('err', 'punct-quote-apostrophe',
      '文字列の中の「\'」で文字列が途中で終わっています',
      'it\'s のような「\'」を含む文字列は、全体を「"」で囲むと書けます。「自動訂正」で直せます。',
      function (line) {
        return line.replace(/'([A-Za-z]+'[a-z]+(?: [^']*)?)'/g, '"$1"');
      }, no + '行目：文字列の囲みを「"」に変えました');
  }
  
  var charM = ((isC || isKt) && /\bchar\b[^=]*=\s*"[^"\n]"\s*;?\s*$/.exec(raw)) ||
      (isKt && /:\s*Char\s*=\s*"[^"\n]"/.exec(raw));
  if (charM && visibleAt(charM.index)) {
    push('err', 'punct-quote-char',
      '1文字を「"」で囲んでいます（「\'」の間違い）',
      '1文字（char / Char）は「\'a\'」のようにシングルクォートで囲みます。「"a"」は文字列です。「自動訂正」で直せます。',
      function (line) { return line.replace(/"([^"\n])"/, "'$1'"); },
      no + '行目：1文字の囲みを「\'」に直しました');
  }
  var strM = (isC && /\b(printf|scanf|puts|fprintf|sprintf)\s*\(\s*'[^'\n]{2,}'/.exec(raw)) ||
      (isKt && /\bprintln\s*\(\s*'[^'\n]{2,}'/.exec(raw));
  if (strM && visibleAt(strM.index)) {
    push('err', 'punct-quote-string',
      '文字列を「\'」で囲んでいます（「"」の間違い）',
      '文字列は「"..."」のようにダブルクォートで囲みます。「\'...\'」は1文字用です。「自動訂正」で直せます。',
      function (line) { return line.replace(/'([^'\n]{2,})'/, '"$1"'); },
      no + '行目：文字列の囲みを「"」に直しました');
  }

  
  
  if ((isC && /^\s*(double|float)\s+\w+\s*=\s*\d+,\d+\s*;/.test(masked)) ||
      (isKt && /^\s*(val|var)\s+\w+\s*(?::\s*(Double|Float)\s*)?=\s*\d+,\d+\s*$/.test(masked)) ||
      (isJs && /^\s*(const|let|var)\s+\w+\s*=\s*\d+,\d+\s*;?\s*$/.test(masked))) {
    push('err', 'punct-decimal-comma',
      '小数点がカンマ「,」になっています（ピリオド「.」の間違い）',
      '小数は 3.14 のようにピリオド「.」で書きます。3,14 と書くと別の意味になります。「自動訂正」で直せます。',
      function (line) { return line.replace(/(\d+),(\d+)/, '$1.$2'); },
      no + '行目：小数点のカンマをピリオドに直しました');
  }
  
  if (/[\[(]\s*\d+\.\s+\d+(\.\s+\d+)*\s*[\])]/.test(masked) ||
      /\b\w+\s*\(\s*\d+\.\s+\d+\s*\)/.test(masked)) {
    push('warn', 'punct-comma-period',
      '並びの区切りがピリオド「.」かもしれません（カンマ「,」の間違い）',
      '値の並びや引数の区切りはカンマ「,」です。ピリオド「.」は小数点や「〜の」という意味で使います。「自動訂正」で直せます。',
      function (line, mline) {
        var out = line.split('');
        for (var j = 1; j < mline.length - 1; j++) {
          if (mline[j] === '.' && /\d/.test(mline[j - 1]) && /^\s+\d/.test(mline.slice(j + 1))) out[j] = ',';
        }
        return out.join('');
      }, no + '行目：並びの区切りをカンマに直しました');
  }
  

  
  if (/\bOx[0-9A-Fa-f]+\b/.test(masked)) {
    push('err', 'punct-lookalike',
      '16進数の先頭が「Ox」（大文字オー）になっています',
      '16進数は 0x1F のように数字の「0」で始めます。大文字の「O」と数字の「0」は見間違えやすいので注意しましょう。「自動訂正」で直せます。',
      function (line) { return line.replace(/\bOx(?=[0-9A-Fa-f])/, '0x'); },
      no + '行目：「Ox」を「0x」に直しました');
  }
  if (/\b\d+[Oo]\b/.test(masked) && !/\b\d+[Oo]\s*\(/.test(masked)) {
    push('warn', 'punct-lookalike',
      '数字の後ろに「O」（大文字オー）があります（「0」の間違いかもしれません）',
      '数字の「0」と大文字の「O」は見間違えやすい文字です。数値のつもりなら「0」に直しましょう。「自動訂正」で直せます。',
      function (line, mline) {
        var out = line.split(''), re = /\d([Oo])\b/g, m2;
        while ((m2 = re.exec(mline))) out[m2.index + 1] = '0';
        return out.join('');
      }, no + '行目：数字の後ろの「O」を「0」に直しました');
  }
  if (/\|\s+\|/.test(masked) && !/\|\|/.test(masked.replace(/\|\s+\|/g, ''))) {
    push('warn', 'punct-lookalike',
      '「|」と「|」の間に空白があります（「||」の間違いかもしれません）',
      '「または」は縦棒2本の「||」と書きます。空白を空けると別の意味になります。「自動訂正」で直せます。',
      function (line) { return line.replace(/\|\s+\|/g, '||'); },
      no + '行目：「| |」を「||」に直しました');
  }
  if (/\|\|\|/.test(masked)) {
    push('err', 'punct-lookalike',
      '縦棒が3本「|||」になっています',
      '「または」は縦棒2本の「||」です。「自動訂正」で直せます。',
      function (line) { return line.replace(/\|\|\|+/g, '||'); },
      no + '行目：「|||」を「||」に直しました');
  }
  
  if ((isC || isKt || isJs) && gengoPunctConditions(masked).some(function (cd) {
        return /[^|]\|[^|]/.test(cd.text) && cd.text.indexOf('||') < 0;
      })) {
    push('warn', 'punct-lookalike',
      '条件の中の「|」は「||」（または）の間違いかもしれません',
      '「または」は縦棒2本の「||」です。1本の「|」はビット演算という別の意味になります。',
      null, '');
  }
  
  var nameM = masked.match(/^\s*(?:val|var|const|let|int|char|float|double|long|short|unsigned)?\s*([lIO])\s*(?::[^=]+)?=[^=]/);
  if (nameM && (isPy || isKt || isJs || /^\s*(val|var|const|let|int|char|float|double|long|short|unsigned)\b/.test(masked))) {
    var nm = nameM[1];
    var desc = nm === 'l' ? '小文字の「l」（エル）は数字の「1」や縦棒「|」と'
      : nm === 'I' ? '大文字の「I」（アイ）は数字の「1」や小文字の「l」と'
      : '大文字の「O」（オー）は数字の「0」と';
    push('warn', 'punct-lookalike-name',
      '変数名「' + nm + '」は見間違えやすい名前です',
      desc + '見間違えやすいので、意味の分かる名前に変えるのがおすすめです（自動では直しません）。',
      null, '');
  }
  
  var lNumM = /(?<![\w.])l(\d+)\b/.exec(masked);
  if (lNumM && !(definedNames && definedNames['l' + lNumM[1]]) && /[=+\-*/(<,]/.test(masked)) {
    push('warn', 'punct-lookalike',
      '「l' + lNumM[1] + '」は数字の「1' + lNumM[1] + '」の間違いかもしれません',
      '小文字の「l」（エル）と数字の「1」は見間違えやすい文字です。数値のつもりなら「1」に直しましょう。変数名ならこのままで大丈夫です。',
      null, '');
  }

  
  if (/[\w)\]]\s+\\\s+[\w(]/.test(masked) || /=\s*\w+\s*\\\s*\w+/.test(masked)) {
    push('err', 'punct-backslash',
      '割り算の記号がバックスラッシュ「\\」になっています',
      '割り算はスラッシュ「/」です。バックスラッシュ「\\」は文字列の中の特別な記号（\\n など）や、Windowsのフォルダ区切りで使います。「自動訂正」で直せます。',
      function (line, mline) {
        var out = line.split('');
        for (var j = 0; j < mline.length; j++) if (mline[j] === '\\') out[j] = '/';
        return out.join('');
      }, no + '行目：割り算の「\\」を「/」に直しました');
  }

  
  var hyph = null;
  if (isPy) hyph = masked.match(/^\s*([A-Za-z_]\w*-[A-Za-z_]\w*)\s*=[^=]/);
  else if (isKt || isJs) hyph = masked.match(/^\s*(?:val|var|const|let)\s+([A-Za-z_]\w*-[A-Za-z_]\w*)\s*(?::[^=]+)?=/);
  else if (isC) hyph = masked.match(/^\s*(?:int|char|float|double|long|short|unsigned)\s+([A-Za-z_]\w*-[A-Za-z_]\w*)\s*[=;]/);
  if (hyph) {
    push('err', 'punct-hyphen',
      '変数名「' + hyph[1] + '」にハイフン「-」が入っています',
      '変数名にハイフン「-」は使えません（引き算と読まれます）。単語をつなぐときはアンダースコア「_」を使います。「自動訂正」で直せます。',
      function (line, mline) {
        var at = mline.indexOf(hyph[1]);
        if (at < 0) return line;
        return line.slice(0, at) + hyph[1].replace(/-/g, '_') + line.slice(at + hyph[1].length);
      }, no + '行目：変数名の「-」を「_」に直しました', hyph.index);
  }

  
  // 条件の中の単独の「=」。条件のカッコの中だけを見るので、
  // while (i < 3) { i = i + 1; } の本文の代入は対象にならない。
  // 自動訂正は「変数 = 値」だけの単純な形のときだけ（関数呼び出しの結果を
  // 入れる while (line = read()) のような意図的な書き方を壊さない）。
  if (isC || isJs) {
    gengoPunctConditions(masked).forEach(function (cd) {
      var hits = gengoPunctAssignInCondition(cd.text);
      hits.forEach(function (rel) {
        var at = cd.start + rel;
        var rawCond = raw.slice(cd.start, cd.start + cd.text.length);
        var simple = /^\s*[A-Za-z_$][\w$]*(?:\s*\.\s*[A-Za-z_$][\w$]*|\s*\[[^\]]*\])*\s*=\s*(?:-?\d[\w.]*|true|false|null|undefined|[A-Za-z_$][\w$]*(?:\s*\.\s*[A-Za-z_$][\w$]*)*|'[^']*'|"[^"]*")\s*$/.test(rawCond);
        push('warn', 'punct-assign-cond',
          '条件の中で「=」を使っています（「==」の間違いかもしれません）',
          '「=」は値を入れる記号、「==」が「等しいかどうか調べる」記号です。比べたいときは「==」にしましょう。' +
            (simple ? '「自動訂正」で直せます。' : 'わざと代入している場合はそのままで構いません（自動では直しません）。'),
          simple ? function (line, mline) {
            var found = -1;
            gengoPunctConditions(mline).forEach(function (cd2) {
              if (found >= 0) return;
              var h2 = gengoPunctAssignInCondition(cd2.text);
              if (h2.length) found = cd2.start + h2[0];
            });
            if (found < 0 || line[found] !== '=') return line;
            return line.slice(0, found) + '==' + line.slice(found + 1);
          } : null,
          simple ? no + '行目：条件の「=」を「==」に直しました' : '', at);
      });
    });
  }
  // 比較記号の書き間違い。いずれも「正しいコードには現れない並び」だけを対象にする。
  // 特に「=!」は btn.disabled = !same; のような正しい代入（否定を入れる）なので対象外。
  var cmpFixes = [
    { re: /[\w)\]]\s*(=<)\s*[\w(]/, to: '<=', msg: '「=<」は「<=」（以下）の間違いです。小さい側を先に書きます。' },
    { re: /[\w)\]]\s*(<>)\s*[\w(]/, to: '!=', msg: '「<>」は「!=」（等しくない）の間違いかもしれません。' },
    { re: /[\w)\]]\s*(><)(?![=>])\s*[\w(]/, to: '!=', msg: '「><」は「!=」（等しくない）の間違いかもしれません。' },
    { re: /[\w)\]]\s*(==>)\s*[\w(]/, to: '>=', msg: '「==>」は「>=」（以上）の間違いかもしれません。' }
  ];
  if (!isJs && !isCss) {
    // JS の => はアロー関数なので対象外。それ以外の言語では現れない並び。
    cmpFixes.push({ re: /[\w)\]]\s*(=>)\s*[\w(]/, to: '>=', msg: '「=>」は「>=」（以上）の間違いかもしれません。大きい側を先に書きます。' });
  }
  var cmpUsedPos = [];
  cmpFixes.forEach(function (cf) {
    var m3 = cf.re.exec(masked);
    if (!m3) return;
    var at = m3.index + m3[0].indexOf(m3[1]);
    // ==> の中の => のように、同じ場所を二重に指摘しない
    if (cmpUsedPos.some(function (u) { return at < u.end && at + m3[1].length > u.start; })) return;
    cmpUsedPos.push({ start: at, end: at + m3[1].length });
    (function (cf2, at2, len2) {
      push('err', 'punct-compare',
        '比較の記号の書き方が間違っています',
        cf2.msg + '「自動訂正」で直せます。',
        function (line, mline) {
          var mm4 = cf2.re.exec(mline);
          if (!mm4) return line;
          var a2 = mm4.index + mm4[0].indexOf(mm4[1]);
          return line.slice(0, a2) + cf2.to + line.slice(a2 + mm4[1].length);
        },
        no + '行目：比較の記号を「' + cf2.to + '」に直しました', at2);
    })(cf, at, m3[1].length);
  });

  if (isPy && /\d\s*\^\s*\d/.test(masked)) {
    push('warn', 'punct-caret',
      '「^」はべき乗ではありません',
      'Pythonでべき乗は「**」と書きます（例：2 ** 3）。「^」は排他的論理和という別の計算です。',
      null, '');
  }

  
  var stack = [], pair = { ')': '(', ']': '[', '}': '{' }, closeFor = { '(': ')', '[': ']', '{': '}' };
  var mismatch = null;
  for (var bi = 0; bi < masked.length; bi++) {
    var bc = masked[bi];
    if ('([{'.indexOf(bc) >= 0) stack.push(bc);
    else if (')]}'.indexOf(bc) >= 0) {
      if (stack.length && stack[stack.length - 1] !== pair[bc]) {
        mismatch = { at: bi, got: bc, want: closeFor[stack[stack.length - 1]] };
        break;
      }
      stack.pop();
    }
  }
  if (mismatch) {
    (function (mm2) {
      push('err', 'punct-bracket',
        'カッコの種類が合っていません（「' + mm2.got + '」ではなく「' + mm2.want + '」）',
        'カッコは ( )、[ ]、{ } の同じ種類どうしで閉じます。「自動訂正」で直せます。',
        function (line) {
          var out = line.split('');
          if (out[mm2.at] === mm2.got) out[mm2.at] = mm2.want;
          return out.join('');
        }, no + '行目：カッコの種類をそろえました');
    })(mismatch);
  }
}

function gengoPunctSegLang(tag, attrs) {
  var tp = /type\s*=\s*"([^"]*)"|type\s*=\s*'([^']*)'/i.exec(attrs || '');
  var tv = tp ? (tp[1] || tp[2] || '') : '';
  if (tag === 'style') return (!tv || /^text\/css$/i.test(tv)) ? 'css' : null;
  if (/\bsrc\s*=\s*["'][^"']+["']/i.test(attrs || '')) return null; // 外部ファイル読み込みは中身なし
  return (!tv || /^(module|text\/javascript|application\/javascript|text\/ecmascript|application\/ecmascript|text\/jscript)$/i.test(tv)) ? 'web' : null;
}

function gengoPunctWebSegments(code) {
  var src = String(code || '');
  var trimmed = src.replace(/^\s+/, '');
  var looksHtml = /^</.test(trimmed) || /<(!doctype|html|head|body|script|style)[\s>]/i.test(src);
  if (!looksHtml) {
    var isCss = /^[.#]?[\w-]+\s*\{[^}]*[a-z-]+\s*:/ms.test(src) && !/\b(console|function|const|let|var)\b/.test(src);
    return [{ text: src, startLine: 1, lang: isCss ? 'css' : 'web' }];
  }
  var segs = [], re = /<(script|style)\b([^>]*)>([\s\S]*?)<\/\1\s*>/gi, m;
  while ((m = re.exec(src))) {
    var segLang = gengoPunctSegLang(m[1].toLowerCase(), m[2]);
    if (!segLang) continue;
    var before = src.slice(0, m.index + m[0].indexOf(m[3]));
    segs.push({
      text: m[3],
      startLine: before.split('\n').length,
      lang: segLang
    });
  }
  return segs;
}

// セグメント内で定義されている名前（l1 のような変数を数字の間違いと誤判定しないため）
function gengoPunctDefinedNames(maskedText) {
  var names = {}, m;
  var re1 = /\b(?:var|let|const|function|class|val|int|char|float|double|long|short|unsigned)\s+([A-Za-z_$][\w$]*)/g;
  while ((m = re1.exec(maskedText))) names[m[1]] = 1;
  var re2 = /(?:^|[;{(\n])\s*([A-Za-z_$][\w$]*)\s*=(?![=>])/gm;
  while ((m = re2.exec(maskedText))) names[m[1]] = 1;
  var re3 = /\bfunction\s*[A-Za-z_$]*\s*\(([^)]*)\)/g;
  while ((m = re3.exec(maskedText))) {
    m[1].split(',').forEach(function (part) {
      var pm = /([A-Za-z_$][\w$]*)/.exec(part);
      if (pm) names[pm[1]] = 1;
    });
  }
  return names;
}

function gengoPunctAnalyze(code, lang) {
  var actions = [];
  var segments = lang === 'web'
    ? gengoPunctWebSegments(code)
    : [{ text: String(code || ''), startLine: 1, lang: lang }];
  segments.forEach(function (seg) {
    var scan = gengoPunctScan(seg.text, seg.lang);
    var definedNames = gengoPunctDefinedNames(scan.lines.join('\n'));
    var rawLines = seg.text.split('\n');
    rawLines.forEach(function (raw, idx) {
      gengoPunctAnalyzeLine(raw, scan.lines[idx] || '', seg.startLine + idx, seg.lang, actions, definedNames);
    });
    
    Object.keys(scan.unclosed).forEach(function (lnStr) {
      var ln = Number(lnStr);
      var q = scan.unclosed[lnStr];
      var closeQ = { "'": "'", '"': '"', '＇': "'", '＂': '"', '“': '"', '‘': "'" }[q] || q;
      // 同じ行の引用符まわりの指摘（取り違え・全角引用符など）と二重に出さない
      if (actions.some(function (a) {
        return a.line === seg.startLine + ln - 1 &&
          (a.kind.indexOf('punct-quote-') === 0 || a.kind === 'punct-fullwidth');
      })) return;
      actions.push({
        line: seg.startLine + ln - 1, level: 'err', kind: 'punct-quote-unclosed',
        title: '文字列の引用符「' + q + '」の閉じ忘れです',
        hint: '文字列は同じ引用符で囲みます。行の終わりに閉じの引用符「' + closeQ + '」を付けましょう。「自動訂正」で付けられます。',
        apply: function (line) {
          var t = line.trimEnd();
          if (/[)\],;]$/.test(t)) return t.slice(0, -1) + closeQ + t.slice(-1);
          return t + closeQ;
        },
        log: (seg.startLine + ln - 1) + '行目：文字列の閉じの引用符を付けました',
        segStart: seg.startLine
      });
    });
  });
  // 同一原因の重複（同じ行・同じ種類・同じ位置／同じ題名）を1件にまとめる
  var seen = {}, deduped = [];
  actions.forEach(function (a) {
    var key = a.line + '|' + a.kind + '|' + (a.pos >= 0 ? a.pos : a.title);
    if (seen[key]) return;
    seen[key] = 1;
    deduped.push(a);
  });
  deduped.sort(function (a, b) { return a.line - b.line || a.pos - b.pos; });
  return deduped;
}

function gengoPunctIssues(code, lang) {
  return gengoPunctAnalyze(code, lang).map(function (a) {
    return { line: a.line, level: a.level, kind: a.kind, title: a.title, hint: a.hint };
  });
}

function gengoPunctJsParses(code) {
  var ac = (typeof acorn !== 'undefined' && acorn) ||
    (typeof window !== 'undefined' && window.acorn) || null;
  if (!ac) return null; // 判定できない環境では null（安全装置なし）
  try { ac.parse(code, { ecmaVersion: 'latest', sourceType: 'script' }); return true; } catch (e) {}
  try { ac.parse(code, { ecmaVersion: 'latest', sourceType: 'module' }); return true; } catch (e) {}
  return false;
}

function gengoPunctFix(code, lang) {
  // HTML文書のときは script / style の中だけを直す（本文や属性値は書き換えない）。
  // type="application/json" のような JS でない script の中身も書き換えない。
  if (lang === 'web' && /<(script|style)\b/i.test(code)) {
    var allLog = [];
    var outHtml = String(code).replace(/<(script|style)\b([^>]*)>([\s\S]*?)<\/\1\s*>/gi,
      function (all, tag, attrs, content, offset, whole) {
        var segLang = gengoPunctSegLang(tag.toLowerCase(), attrs);
        if (!segLang) return all;
        var r = gengoPunctFix(content, segLang);
        var startLine = whole.slice(0, offset).split('\n').length;
        r.log.forEach(function (l) {
          allLog.push(l.replace(/^(\d+)行目/, function (m0, n) { return (startLine + Number(n) - 1) + '行目'; }));
        });
        return '<' + tag + attrs + '>' + r.code + '</' + tag + '>';
      });
    return { code: outHtml, log: allLog };
  }
  var actions = gengoPunctAnalyze(code, lang).filter(function (a) { return a.apply; });
  if (!actions.length) return { code: code, log: [] };
  var lines = String(code).split('\n');
  var log = [], doneKey = {};
  // 元が文法的に正しいJSなら、訂正の結果が文法エラーになるものは1件ずつ取り消す。
  // （文字列・コメント・正規表現の中身はマスク済み判定なので触らないが、二重の安全装置）
  var guardJs = (lang === 'web') && gengoPunctJsParses(String(code)) === true;

  actions.forEach(function (a) {
    var key = a.kind + '@' + a.line + '@' + (a.pos >= 0 ? a.pos : a.title);
    if (doneKey[key]) return;
    doneKey[key] = 1;
    var idx = a.line - 1;
    if (idx < 0 || idx >= lines.length) return;
    var maskedLine = gengoPunctScan(lines[idx], lang).lines[0] || '';
    var after = a.apply(lines[idx], maskedLine);
    if (after === lines[idx]) return;
    if (guardJs) {
      var trial = lines.slice();
      trial[idx] = after;
      if (gengoPunctJsParses(trial.join('\n')) === false) return; // 壊れる訂正はしない
    }
    lines[idx] = after;
    if (a.log && log.indexOf(a.log) < 0) log.push(a.log);
  });
  return { code: lines.join('\n'), log: log };
}
