

'use strict';

function gengoPunctScan(code, lang) {
  // 文字列・コメント・正規表現リテラル・テンプレート文字列の中身を空白に置き換えた
  // 「マスク済み」コードを返す。記号チェックと自動訂正はこのマスクだけを見て判定するので、
  // 文字列やコメント、正規表現の中の記号を誤って直すことはない。
  // lang: 'python' | 'c' | 'java' | 'web'(JavaScript) | 'kotlin' | 'sql' | 'css'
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
    if (curWord) {
      return /^(return|typeof|case|delete|void|in|of|instanceof|new|yield|await|else|do|throw)$/.test(curWord);
    }
    if (/[\w$)\]]/.test(prevSig)) return false;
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
      if (lang === 'sql' && c === "'" && n === "'") { blank(i); blank(i + 1); i += 2; continue; }
      if (c === '\\' && lang !== 'sql') { blank(i); blank(i + 1); i += 2; continue; }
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
    if (lang === 'sql' && c === '-' && n === '-') { state = 'line'; blank(i); blank(i + 1); i += 2; continue; }
    if (lang !== 'python' && lang !== 'css' && lang !== 'sql' && c === '/' && n === '/') { state = 'line'; blank(i); blank(i + 1); i += 2; continue; }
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

var GENGO_PUNCT_LABEL = { python: 'Python', c: 'C言語', java: 'Java', web: 'Web', kotlin: 'Kotlin', sql: 'SQL', css: 'CSS' };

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
  var isPy = lang === 'python', isC = lang === 'c' || lang === 'java', isJava = lang === 'java',
      isKt = lang === 'kotlin', isJs = lang === 'web', isCss = lang === 'css', isSql = lang === 'sql';

  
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
            else out[j] = (isC || isJs || isSql) ? ';' : ' ';              
          }
        }
        return out.join('').replace(/\s+$/, '');
      }, no + '行目：日本語の句読点を半角の記号に直しました');
  }

  
  var pyHeader = /^\s*(async\s+def|async\s+for|async\s+with|if|elif|else|for|while|def|class|try|except|finally|with|match|case)\b/.test(masked);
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
  var pyBracketBalance = (masked.match(/[[({]/g) || []).length - (masked.match(/[\])}]/g) || []).length;
  if (isPy && /:\s*$/.test(masked) && !pyHeader && pyBracketBalance >= 0 &&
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
      (isJava ? 'Java' : isC ? 'C言語' : 'JavaScript') + 'では文の終わりにセミコロン「;」を書きます。コロン「:」と見間違えやすいので注意しましょう。「自動訂正」で直せます。',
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
  var cmpFixes = isSql ? [
    { re: /[\w)\]]\s*(=<)\s*[\w(]/, to: '<=', msg: '「=<」は「<=」（以下）の間違いです。小さい側を先に書きます。' },
    { re: /[\w)\]]\s*(==>)\s*[\w(]/, to: '>=', msg: '「==>」は「>=」（以上）の間違いかもしれません。' }
  ] : [
    { re: /[\w)\]]\s*(=<)\s*[\w(]/, to: '<=', msg: '「=<」は「<=」（以下）の間違いです。小さい側を先に書きます。' },
    { re: /[\w)\]]\s*(<>)\s*[\w(]/, to: '!=', msg: '「<>」は「!=」（等しくない）の間違いかもしれません。' },
    { re: /[\w)\]]\s*(><)(?![=>])\s*[\w(]/, to: '!=', msg: '「><」は「!=」（等しくない）の間違いかもしれません。' },
    { re: /[\w)\]]\s*(==>)\s*[\w(]/, to: '>=', msg: '「==>」は「>=」（以上）の間違いかもしれません。' }
  ];
  if (!isJs && !isCss && !isSql) {
    // JS の => はアロー関数なので対象外。それ以外の言語では現れない並び。
    cmpFixes.push({ re: /[\w)\]]\s*(=>)\s*[\w(]/, to: '>=', msg: '「=>」は「>=」（以上）の間違いかもしれません。大きい側を先に書きます。' });
  }
  var cmpUsedPos = [];
  cmpFixes.forEach(function (cf) {
    var m3 = cf.re.exec(masked);
    if (!m3) return;
    var at = m3.index + m3[0].indexOf(m3[1]);
    /* Java のダイヤモンド演算子 new ArrayList<>() は正しい書き方 */
    if (m3[1] === '<>' && /\bnew\s+[\w.]+\s*$/.test(masked.slice(0, at))) return;
    if (m3[1] === '<>' && /[A-Z][\w.]*\s*$/.test(masked.slice(0, at)) &&
        /^<>\s*\(\s*\)/.test(masked.slice(at))) return;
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

  /* 誤字・脱字（=抜け・カンマ抜け・一文字違い・他言語の書き方など） */
  try { gengoTypoLine(raw, masked, no, lang, push, definedNames); } catch (e) {}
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
  var reDef = /\b(?:def|fun|class|interface|object|struct|enum)\s+([A-Za-z_$][\w$]*)/g;
  while ((m = reDef.exec(maskedText))) names[m[1]] = 1;
  var reImp = /^\s*(?:import|from)\s+([A-Za-z_$][\w$]*)/gm;
  while ((m = reImp.exec(maskedText))) names[m[1]] = 1;
  var reFromImp = /^\s*from\s+[\w.]+\s+import\s+\(?([^)\n]*)/gm;
  while ((m = reFromImp.exec(maskedText))) {
    m[1].split(',').forEach(function (part) {
      var pm = /([A-Za-z_$][\w$]*)/.exec(part);
      if (pm) names[pm[1]] = 1;
      var am = /\bas\s+([A-Za-z_$][\w$]*)/.exec(part);
      if (am) names[am[1]] = 1;
    });
  }
  var reDeclList = /\b(?:let|var|const|val)\s+([^;\n]*)/g;
  while ((m = reDeclList.exec(maskedText))) {
    m[1].split(',').forEach(function (part) {
      var pm = /^\s*([A-Za-z_$][\w$]*)/.exec(part);
      if (pm) names[pm[1]] = 1;
    });
  }
  var reMethodDef = /^\s*(?:public|private|protected|static|final|abstract|override|open|suspend|async|function|fun|def)?\s*(?:[A-Za-z_$][\w$<>\[\]]*\s+)?([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*(?:\{|=>|:)/gm;
  while ((m = reMethodDef.exec(maskedText))) names[m[1]] = 1;
  var reFor = /\bfor\s*\(?\s*([A-Za-z_$][\w$]*)\s+(?:in|of)\b/g;
  while ((m = reFor.exec(maskedText))) names[m[1]] = 1;
  var reAs = /\bas\s+([A-Za-z_$][\w$]*)/g;
  while ((m = reAs.exec(maskedText))) names[m[1]] = 1;
  var reParam = /\b(?:def|fun|function)\s*[A-Za-z_$]*\s*\(([^)]*)\)/g;
  while ((m = reParam.exec(maskedText))) {
    m[1].split(',').forEach(function (part) {
      var pm = /([A-Za-z_$][\w$]*)/.exec(part.replace(/^\s*(?:val|var|final)\s+/, ''));
      if (pm && !/^(self|cls)$/.test(pm[1])) names[pm[1]] = 1;
      var pm2 = /([A-Za-z_$][\w$]*)\s*(?::|=|$)/.exec(part.trim());
      if (pm2) names[pm2[1]] = 1;
    });
  }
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
    
    try { gengoTypoSegment(seg, scan, rawLines, actions, definedNames); } catch (e) {}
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
          var tail = t.match(/([)\],;]+)(\s*(?:\/\/.*|#.*)?)$/);
          if (tail) return t.slice(0, t.length - tail[0].length) + closeQ + tail[0];
          return t + closeQ;
        },
        log: (seg.startLine + ln - 1) + '行目：文字列の閉じの引用符を付けました',
        segStart: seg.startLine
      });
    });
  });
  if (lang === 'web' && /<(!doctype|html|head|body|div|span|p|a|ul|table|form|section|header|footer|main|nav|button|input|img|h[1-6])[\s>]/i.test(code)) {
    try { gengoTypoHtml(code, actions); } catch (e) {}
  }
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
    // HTMLのタグ名・属性名の誤字は script/style の外だけ直す
    try {
      var htmlActions = [];
      gengoTypoHtml(outHtml, htmlActions);
      if (htmlActions.length) {
        var hLines = outHtml.split('\n');
        htmlActions.forEach(function (a) {
          var idx = a.line - 1;
          if (idx < 0 || idx >= hLines.length || !a.apply) return;
          var after = a.apply(hLines[idx]);
          if (after !== hLines[idx]) {
            hLines[idx] = after;
            if (a.log && allLog.indexOf(a.log) < 0) allLog.push(a.log);
          }
        });
        outHtml = hLines.join('\n');
      }
    } catch (e) {}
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

/* ============================================================
   誤字・脱字の検出と自動訂正（Ver.20261218-26）
   「= の抜け」「カンマの抜け」「: と ; の取り違え」「0 と O、1 と l の
   見間違え」「キーワードや関数名の一文字違い（抜け・入れ替わり）」
   「他言語の書き方（true / && / x++ など）」を全言語で扱う。
   文字列・コメントの中はマスクで除外する。直し方が1つに決まるもの
   だけ自動訂正し、決まらないものは理由を説明して書き換えない。
   ============================================================ */

function gengoTypoEdit1(a, b) {
  // 一文字違い（置換・挿入・削除・隣同士の入れ替わり）かどうか
  if (a === b) return false;
  var la = a.length, lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  if (la === lb) {
    var diff = [];
    for (var i = 0; i < la; i++) if (a[i] !== b[i]) diff.push(i);
    if (diff.length === 1) return true;
    if (diff.length === 2 && diff[1] === diff[0] + 1 &&
        a[diff[0]] === b[diff[1]] && a[diff[1]] === b[diff[0]]) return true;
    return false;
  }
  var s = la < lb ? a : b, l = la < lb ? b : a, j = 0, k = 0, skipped = false;
  while (j < s.length && k < l.length) {
    if (s[j] === l[k]) { j++; k++; }
    else if (!skipped) { skipped = true; k++; }
    else return false;
  }
  return true;
}

function gengoTypoCandidate(word, list) {
  var hits = [];
  for (var i = 0; i < list.length; i++) {
    if (list[i] !== word && gengoTypoEdit1(word, list[i])) hits.push(list[i]);
  }
  return hits.length === 1 ? hits[0] : null;
}

var GENGO_TYPO_KEYWORDS = {
  python: 'False None True and as assert match case async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield print input len range str int float list dict set tuple sum max min abs type open sorted enumerate zip bool round repr id hash iter next reversed bytes bytearray memoryview complex object super property staticmethod classmethod isinstance issubclass callable getattr setattr hasattr delattr vars dir format chr ord hex oct bin pow divmod all any filter map aiter anext ascii breakpoint compile eval exec frozenset globals help locals slice __import__ NotImplemented Ellipsis __debug__ quit exit copyright credits license BaseException BaseExceptionGroup GeneratorExit KeyboardInterrupt SystemExit ArithmeticError FloatingPointError OverflowError AssertionError BufferError EOFError ExceptionGroup LookupError MemoryError UnboundLocalError BlockingIOError ChildProcessError ConnectionError BrokenPipeError ConnectionAbortedError ConnectionRefusedError ConnectionResetError FileExistsError InterruptedError IsADirectoryError NotADirectoryError ProcessLookupError ReferenceError NotImplementedError PythonFinalizationError StopAsyncIteration TabError SystemError UnicodeDecodeError UnicodeEncodeError UnicodeTranslateError Warning BytesWarning DeprecationWarning EncodingWarning FutureWarning ImportWarning PendingDeprecationWarning ResourceWarning RuntimeWarning SyntaxWarning UnicodeWarning UserWarning EnvironmentError IOError WindowsError Exception ZeroDivisionError AttributeError ImportError ModuleNotFoundError IndexError KeyError NameError OSError FileNotFoundError PermissionError TimeoutError RuntimeError RecursionError StopIteration SyntaxError IndentationError TypeError ValueError UnicodeError'.split(' '),
  c: 'auto break case char const continue default do double else enum extern float for goto if inline int long register restrict return short signed sizeof static struct switch typedef union unsigned void volatile while printf scanf puts putchar malloc free strlen strcpy strcmp strcat memcpy memset fopen fclose fprintf sprintf snprintf NULL true false bool fputs fgets fread fwrite fseek ftell remove rename exit atoi atof abs labs srand rand time clock difftime strncpy strncat strncmp memmove memcmp isdigit isalpha isspace toupper tolower getchar sscanf fscanf perror system qsort bsearch'.split(' '),
  java: 'abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while String System Math Integer Double Boolean Character Object List ArrayList Map HashMap Arrays Objects null true false var record sealed permits yield'.split(' '),
  web: 'break case catch class const continue debugger default delete do else export extends false finally for function if import in instanceof new null return super switch this throw true try typeof var void while with yield let static await async of get set console document window Math JSON Object Array String Number Boolean Promise alert prompt parseInt parseFloat isNaN undefined NaN Infinity'.split(' '),
  kotlin: 'as break class continue do else false for fun if in interface is null object package return super this throw true try typealias typeof val var when while data sealed open abstract override private public internal protected companion init constructor by out vararg reified inline noinline crossinline suspend operator infix external final enum annotation lateinit const tailrec println print readLine listOf mapOf setOf mutableListOf arrayOf String Int Double Boolean Float Long Char Byte Short Any Unit Nothing List Map Set Array Pair Triple'.split(' '),
  sql: 'SELECT FROM WHERE GROUP ORDER BY HAVING LIMIT OFFSET INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE DROP ALTER ADD COLUMN PRIMARY KEY FOREIGN REFERENCES UNIQUE NOT NULL DEFAULT CHECK CONSTRAINT INDEX VIEW AS DISTINCT ALL UNION INTERSECT EXCEPT JOIN LEFT RIGHT INNER OUTER FULL CROSS ON USING AND OR IN IS BETWEEN LIKE EXISTS CASE WHEN THEN ELSE END COUNT SUM AVG MAX MIN CAST COALESCE IFNULL ABS ROUND LENGTH UPPER LOWER TRIM SUBSTR REPLACE DATE TIME DATETIME CURRENT_DATE CURRENT_TIMESTAMP BEGIN COMMIT ROLLBACK TRANSACTION PRAGMA VACUUM ANALYZE EXPLAIN WITH RECURSIVE ASC DESC NULLS FIRST LAST RETURNING CONFLICT DO NOTHING'.split(' '),
  css: []
};

var GENGO_TYPO_CSS_PROPS = ('color background background-color background-image background-size background-position background-repeat ' +
  'width height min-width min-height max-width max-height margin margin-top margin-right margin-bottom margin-left ' +
  'padding padding-top padding-right padding-bottom padding-left border border-top border-right border-bottom border-left ' +
  'border-width border-style border-color border-radius display position top right bottom left float clear ' +
  'font font-family font-size font-weight font-style line-height letter-spacing text-align text-decoration text-indent ' +
  'vertical-align white-space word-wrap overflow overflow-x overflow-y visibility opacity cursor content ' +
  'flex flex-direction flex-wrap flex-grow flex-shrink flex-basis justify-content align-items align-content align-self gap ' +
  'grid grid-template-columns grid-template-rows grid-column grid-row order ' +
  'list-style list-style-type table-layout border-collapse border-spacing caption-side empty-cells ' +
  'box-sizing box-shadow text-shadow outline outline-color outline-style outline-width z-index ' +
  'transition transition-property transition-duration transform transform-origin animation animation-name animation-duration ' +
  'pointer-events user-select object-fit object-position aspect-ratio resize direction unicode-bidi ' +
  'src font-display quotes counter-reset counter-increment page-break-before page-break-after break-inside ' +
  'background-attachment background-clip background-origin text-transform text-overflow word-break overflow-wrap ' +
  'min-inline-size max-inline-size inline-size block-size inset accent-color caret-color scroll-behavior').split(' ');

var GENGO_TYPO_HTML_TAGS = ('html head body title meta link style script div span p a img ul ol li dl dt dd table thead tbody tfoot tr td th ' +
  'form input button label select option textarea br hr header footer main nav section article aside figure figcaption ' +
  'canvas video audio source iframe h1 h2 h3 h4 h5 h6 strong em small sub sup code pre blockquote q cite abbr ' +
  'details summary dialog template slot picture map area object embed progress meter output fieldset legend datalist optgroup').split(' ');

var GENGO_TYPO_HTML_ATTRS = ('class id href src alt title width height style type name value placeholder action method for ' +
  'rel target charset content lang dir hidden disabled checked selected readonly required maxlength minlength pattern ' +
  'min max step rows cols colspan rowspan scope headers loading decoding autoplay controls loop muted poster preload ' +
  'onclick onchange oninput onsubmit onload tabindex role aria-label data-value accept multiple autofocus autocomplete values viewbox points transform fill stroke opacity offset stop-color gradientunits patternunits preserveaspectratio text-anchor font-family font-size font-weight dominant-baseline marker-end marker-start clip-path mask filter flood-color lighting-color result in2 stddeviation basefrequency numoctaves seed stitchtiles type2').split(' ');

function gengoTypoPrevToken(masked, idx) {
  var s = masked.slice(0, idx).replace(/\s+$/, '');
  if (!s) return '';
  var m = /([A-Za-z_$][\w$]*|\d+(?:\.\d+)?|.)$/.exec(s);
  return m ? m[1] : '';
}
function gengoTypoNextToken(masked, idx) {
  var s = masked.slice(idx).replace(/^\s+/, '');
  if (!s) return '';
  var m = /^([A-Za-z_$][\w$]*|\d+(?:\.\d+)?|.)/.exec(s);
  return m ? m[1] : '';
}
function gengoTypoParenDepthAt(masked, idx) {
  var d = 0;
  for (var i = 0; i < idx && i < masked.length; i++) {
    if (masked[i] === '(' || masked[i] === '[') d++;
    else if (masked[i] === ')' || masked[i] === ']') d--;
  }
  return d;
}
function gengoTypoDepthAt(masked, idx) {
  var d = 0;
  for (var i = 0; i < idx && i < masked.length; i++) {
    if ('([{'.indexOf(masked[i]) >= 0) d++;
    else if (')]}'.indexOf(masked[i]) >= 0) d--;
  }
  return d;
}

/* ---------- 行単位の誤字・脱字 ---------- */
function gengoTypoLine(raw, masked, no, lang, push, definedNames) {
  var isPy = lang === 'python', isC = lang === 'c', isJava = lang === 'java',
      isKt = lang === 'kotlin', isJs = lang === 'web', isCss = lang === 'css', isSql = lang === 'sql';
  var keywords = GENGO_TYPO_KEYWORDS[lang] || [];
  var kwSet = {};
  keywords.forEach(function (w) { kwSet[w] = 1; });
  function defined(w) { return !!(definedNames && definedNames[w]); }
  // 正規表現で見つけた位置を、訂正時にもう一度探して置き換える apply を作る
  function replaceAt(re, make) {
    return function (line, mline) {
      var m = re.exec(mline);
      if (!m) return line;
      var r = make(m, line, mline);
      return r == null ? line : r;
    };
  }

  /* --- 1. 「=」の抜け：名前の直後に文字列・数値が続く形 ---
     def eat(breakfast, lunch 'らーめん', ...) / const s 'abc' / int x 5; など */
  if (!isCss) {
    var eqRe = /([A-Za-z_$][\w$]*)(\s+)(['"]|\d)/g, em;
    while ((em = eqRe.exec(masked))) {
      var name = em[1], at = em.index;
      if (kwSet[name]) continue;
      if (isKt && /^(to|until|downTo|step|in|is|as|by|and|or)$/.test(name)) continue;
      if (isSql && /^(AS|LIKE|IN|BETWEEN|WHEN|THEN|ELSE|AND|OR|NOT|ON|USING|VALUES|LIMIT|OFFSET|TOP)$/i.test(name)) continue;
      var prev = gengoTypoPrevToken(masked, at);
      var prev2 = gengoTypoPrevToken(masked, masked.slice(0, at).replace(/\s+$/, '').length - prev.length);
      var litAt = at + em[0].length - 1;
      var isStr = em[3] === "'" || em[3] === '"';
      // 文脈：カッコの中（引数・初期値）、宣言キーワードや型名の後ろ、行頭、WHERE/AND/OR の後ろ
      var inParen = gengoTypoDepthAt(masked, at) > 0;
      var declCtx = /^(const|let|var|val|final|static|public|private|protected|unsigned|signed|long|short|int|char|float|double|boolean|byte|void)$/.test(prev) ||
        !!gengoTypoCandidate(prev, ['const', 'let', 'var', 'val', 'final', 'static', 'int', 'char', 'float', 'double', 'boolean']) ||
        /^[A-Z]/.test(prev) || prev === '*';
      var sqlCtx = isSql && /^(WHERE|AND|OR|ON|HAVING)$/i.test(prev);
      var lineStart = prev === '';
      if (!inParen && !declCtx && !sqlCtx && !lineStart) continue;
      if (lineStart && !declCtx) {
        // 行頭の「名前 値」は代入の = 抜けか、呼び出しのカッコ抜けか決まらない
        if (isPy && name === 'print') continue; // print のカッコ抜けは別ルール
        if (gengoTypoCandidate(name, keywords.filter(function (w) { return /^[a-z]/.test(w); }))) continue; // キーワード誤字は別ルール
        if (defined(name)) {
          // 定義済みの変数なら代入のつもりとみなす（下で自動訂正）
        } else {
          (function (nm, pos) {
            push('warn', 'typo-missing-eq-or-paren',
              '「' + nm + '」の後ろに値が続いています（「=」かカッコの抜けかもしれません）',
              '代入なら「' + nm + ' = 値」、関数の呼び出しなら「' + nm + '(値)」と書きます。どちらか決まらないため自動では直しません。',
              null, '', pos);
          })(name, at);
          continue;
        }
      }
      if (isSql && !sqlCtx && !inParen) continue;
      (function (nm, pos, litPos, str) {
        push('err', 'typo-missing-eq',
          '「' + nm + '」と値の間に「=」が抜けています',
          '初期値や代入では「' + nm + ' = ' + (str ? "'…'" : '値') + '」のように「=」でつなぎます。「自動訂正」で「=」を入れられます。',
          function (line, mline) {
            var re = new RegExp('\\b' + nm.replace(/\$/g, '\\$') + '(\\s+)([\'"]|\\d)');
            var m2 = re.exec(mline);
            if (!m2) return line;
            var p = m2.index + nm.length;
            return line.slice(0, p) + ' =' + line.slice(p + m2[1].length - 1);
          },
          no + '行目：「' + nm + '」の後ろに「=」を入れました', pos);
      })(name, at, litAt, isStr);
      break; // 1行に1件（直したら再チェックで次が出る）
    }
  }

  /* --- 2. カンマの抜け：[1 2] / f(a b) など --- */
  if (!isCss && !isSql) {
    var numNum = /([[(,{]\s*(?:-?\d+(?:\.\d+)?\s*,\s*)*-?\d+(?:\.\d+)?)(\s+)(-?\d+(?:\.\d+)?)/.exec(masked);
    if (numNum && !/\b0\d/.test(numNum[3])) {
      (function (m) {
        var pos = m.index + m[1].length;
        push('err', 'typo-missing-comma',
          '数値と数値の間にカンマ「,」が抜けています',
          'リストや引数で値を並べるときはカンマ「,」で区切ります。「自動訂正」で入れられます。',
          function (line, mline) {
            var out = line, ml = mline, guard = 0;
            while (guard++ < 20) {
              var m2 = /([[(,{]\s*(?:-?\d+(?:\.\d+)?\s*,\s*)*-?\d+(?:\.\d+)?)(\s+)(-?\d+(?:\.\d+)?)/.exec(ml);
              if (!m2) break;
              var p = m2.index + m2[1].length;
              out = out.slice(0, p) + ',' + out.slice(p + m2[2].length - 1);
              ml = ml.slice(0, p) + ',' + ml.slice(p + m2[2].length - 1);
            }
            return out;
          },
          no + '行目：数値の間にカンマを入れました', pos);
      })(numNum);
    } else {
      // f(a b) / [a b]：前が ( [ , の直後、後ろが , ) ] のときだけ
      var idId = /([[(,]\s*)([A-Za-z_$][\w$]*)(\s+)([A-Za-z_$][\w$]*)(\s*[,)\]])/.exec(masked);
      var idPrefix = masked.slice(0, idId ? idId.index : 0);
      var cFuncDef = isC && /\b[A-Za-z_]\w*\s+\*?\s*[A-Za-z_]\w*\s*$/.test(idPrefix.replace(/\(\s*$/, ''));
      if (idId && !cFuncDef && !kwSet[idId[2]] && !kwSet[idId[4]] &&
          !((isC || isJava || isKt) && /^[A-Z]/.test(idId[2])) &&
          !(isKt && /^(to|until|downTo|step|in|is|as|by)$/.test(idId[4]))) {
        (function (m) {
          var pos = m.index + m[1].length + m[2].length;
          push('err', 'typo-missing-comma',
            '「' + m[2] + '」と「' + m[4] + '」の間にカンマ「,」が抜けています',
            '引数やリストの値はカンマ「,」で区切ります。「自動訂正」で入れられます。',
            replaceAt(/([[(,]\s*)([A-Za-z_$][\w$]*)(\s+)([A-Za-z_$][\w$]*)(\s*[,)\]])/,
              function (m2, line) {
                var p = m2.index + m2[1].length + m2[2].length;
                return line.slice(0, p) + ',' + line.slice(p + m2[3].length - 1);
              }),
            no + '行目：「' + m[2] + '」と「' + m[4] + '」の間にカンマを入れました', pos);
        })(idId);
      }
    }
    // 文字列どうしのカンマ抜け（Python/C の連結は正しいので対象外）
    if (isJs || isJava || isKt) {
      // マスクでは文字列の中身が空白になるため、マスク上で判定する
      var ssRe = /([[(,]\s*)(['"])\s*\2(\s+)(['"])/;
      var ssM = ssRe.exec(masked);
      if (ssM) {
        (function (m) {
          push('err', 'typo-missing-comma',
            '文字列と文字列の間にカンマ「,」が抜けています',
            '値を並べるときはカンマ「,」で区切ります。文字列をつなぎたいときは「+」を使います。「自動訂正」ではカンマを入れます。',
            function (line, mline) {
              var m2 = /([[(,]\s*)(['"])\s*\2(\s+)(['"])/.exec(mline);
              if (!m2) return line;
              var p = m2.index + m2[1].length + 2 + (m2[0].length - m2[1].length - 2 - m2[3].length - 1);
              // 閉じ引用符の直後にカンマを入れる
              var closeAt = mline.indexOf(m2[2], m2.index + m2[1].length + 1);
              if (closeAt < 0) return line;
              return line.slice(0, closeAt + 1) + ', ' + line.slice(closeAt + 1).replace(/^\s+/, '');
            },
            no + '行目：文字列の間にカンマを入れました', m.index);
        })(ssM);
      }
    }
  }

  /* --- 3. コロンの抜け・取り違え --- */
  if (isKt) {
    var ktType = /\b(val|var)\s+([A-Za-z_]\w*)\s+([A-Z][\w<>?]*)/.exec(masked) ||
      /([(]\s*|,\s*)([a-z_]\w*)\s+([A-Z][\w<>?]*)\s*[,)=]/.exec(masked);
    if (ktType && !kwSet[ktType[2]]) {
      (function (m) {
        var nm = m[2];
        push('err', 'typo-missing-colon',
          '「' + nm + '」と型の間にコロン「:」が抜けています',
          'Kotlinで型を書くときは「' + nm + ': 型」のようにコロン「:」を使います。「自動訂正」で入れられます。',
          function (line, mline) {
            var re = new RegExp('\\b' + nm + '(\\s+)([A-Z])');
            var m2 = re.exec(mline);
            if (!m2) return line;
            var p = m2.index + nm.length;
            return line.slice(0, p) + ':' + line.slice(p + m2[1].length - 1);
          },
          no + '行目：「' + nm + '」の後ろにコロンを入れました', m.index);
      })(ktType);
    }
  }
  if (isCss) {
    // color red; / color = red; （プロパティ名の後ろのコロン抜け・= との取り違え）
    var cssRe = new RegExp('(^|[{;])\\s*(' + GENGO_TYPO_CSS_PROPS.join('|') + ')(\\s+|\\s*=\\s*)([^;{}:]+)(;|})');
    var cssM = cssRe.exec(masked);
    if (cssM && cssM[3].indexOf('=') >= 0 || cssM && !/^\s*:/.test(masked.slice(cssM.index + cssM[0].indexOf(cssM[2]) + cssM[2].length))) {
      (function (m) {
        var prop = m[2];
        push('err', 'typo-missing-colon',
          'プロパティ「' + prop + '」の後ろにコロン「:」がありません',
          'CSSの宣言は「' + prop + ': 値;」の形です。名前と値の間はコロン「:」です。「自動訂正」で直せます。',
          function (line, mline) {
            var re = new RegExp('(^|[{;])(\\s*)' + prop + '(\\s*=\\s*|\\s+)');
            var m2 = re.exec(mline);
            if (!m2) return line;
            var p = m2.index + m2[1].length + m2[2].length + prop.length;
            return line.slice(0, p) + ': ' + line.slice(p + m2[3].length);
          },
          no + '行目：「' + prop + '」の後ろにコロンを入れました', m.index);
      })(cssM);
    }
    // 単位の誤字：100xp → 100px
    var unitM = /:\s*[^;{}]*?(\d+(?:\.\d+)?)(xp|en|mre|vhh|vww|sp|sm|dg|rf)\b/.exec(masked);
    if (unitM) {
      var unitFix = { xp: 'px', en: 'em', mre: 'rem', vhh: 'vh', vww: 'vw', sp: 's', sm: 'ms', dg: 'deg', rf: 'fr' }[unitM[2]];
      (function (m, fix) {
        push('err', 'typo-unit',
          '単位「' + m[2] + '」は「' + fix + '」の間違いかもしれません',
          'CSSの単位は px（ピクセル）、em、rem、%、vh、vw などです。「自動訂正」で直せます。',
          function (line) { return line.replace(new RegExp('(\\d+(?:\\.\\d+)?)' + m[2] + '\\b'), '$1' + fix); },
          no + '行目：単位を「' + fix + '」に直しました', m.index);
      })(unitM, unitFix);
    }
  }
  if (isJs) {
    // オブジェクトの { age 20, } コロン抜け
    var objM = /(^|[{,]\s*)([A-Za-z_$][\w$]*)(\s+)(\d+(?:\.\d+)?|['"]|[A-Za-z_$][\w$]*)(\s*[,}])/.exec(masked);
    if (objM && !kwSet[objM[2]] && !kwSet[objM[4]] &&
        (objM[1].indexOf('{') >= 0 || objM[1].indexOf(',') >= 0 || /^\s*$/.test(masked.slice(0, objM.index)))) {
      // 行頭の「名前 値」は代入の = 抜けの可能性もあるため、{ か , の直後だけ自動訂正
      if (objM[1].indexOf('{') >= 0 || objM[1].indexOf(',') >= 0) {
        (function (m) {
          push('err', 'typo-missing-colon',
            'オブジェクトの「' + m[2] + '」と値の間にコロン「:」が抜けています',
            'JavaScriptのオブジェクトは { 名前: 値 } のようにコロン「:」で区切ります。「自動訂正」で入れられます。',
            replaceAt(/(^|[{,]\s*)([A-Za-z_$][\w$]*)(\s+)(\d+(?:\.\d+)?|['"]|[A-Za-z_$][\w$]*)(\s*[,}])/,
              function (m2, line) {
                var p = m2.index + m2[1].length + m2[2].length;
                return line.slice(0, p) + ':' + line.slice(p + m2[3].length - 1);
              }),
            no + '行目：「' + m[2] + '」の後ろにコロンを入れました', m.index);
        })(objM);
      }
    }
  }
  if (isPy) {
    // スライスのセミコロン：a[1;2] → a[1:2]
    if (/\[[^\]]*;[^\]]*\]/.test(masked)) {
      push('err', 'typo-colon-semicolon',
        '角カッコの中の区切りがセミコロン「;」になっています（コロン「:」の間違い）',
        'スライスは a[1:2] のようにコロン「:」で書きます。「自動訂正」で直せます。',
        function (line, mline) {
          var out = line.split(''), depth = 0;
          for (var j = 0; j < mline.length; j++) {
            if (mline[j] === '[') depth++;
            else if (mline[j] === ']') depth--;
            else if (mline[j] === ';' && depth > 0) out[j] = ':';
          }
          return out.join('');
        }, no + '行目：スライスの区切りをコロンに直しました');
    }
    // 条件の中の代入 = → ==
    var condEq = /^(\s*(?:if|elif|while)\s+)([A-Za-z_][\w.\[\]]*)\s*=(?![=])\s*(\S.*?)(\s*:?\s*)$/.exec(masked);
    if (condEq) {
      push('err', 'typo-assign-cond',
        '条件の中で「=」を使っています（「==」の間違い）',
        '「=」は値を入れる記号、「==」が「等しいかどうか調べる」記号です。条件では「==」を使います。「自動訂正」で直せます。',
        function (line, mline) {
          var m2 = /^(\s*(?:if|elif|while)\s+)([A-Za-z_][\w.\[\]]*)\s*=(?![=])/.exec(mline);
          if (!m2) return line;
          var p = m2.index + m2[0].length - 1;
          return line.slice(0, p) + '==' + line.slice(p + 1);
        }, no + '行目：条件の「=」を「==」に直しました');
    }
  }
  if (isC || isJava || isJs || isKt) {
    // 三項演算子のセミコロン：a ? b ; c → a ? b : c
    var tern = /(?<![?])\?(?![?.])[^;:]*;/.exec(masked);
    if (tern && !/\bfor\s*\(/.test(masked) && masked.indexOf(':') < 0) {
      push('err', 'typo-colon-semicolon',
        '「?」の後ろの区切りがセミコロン「;」になっています（コロン「:」の間違い）',
        '条件で値を選ぶ書き方は「条件 ? 値1 : 値2」です。区切りはコロン「:」です。「自動訂正」で直せます。',
        function (line, mline) {
          var m2 = /(?<![?])\?(?![?.])[^;:]*;/.exec(mline);
          if (!m2) return line;
          var p = m2.index + m2[0].length - 1;
          return line.slice(0, p) + ':' + line.slice(p + 1);
        }, no + '行目：区切りをコロンに直しました');
    }
    // for の区切りカンマ：for (i = 0, i < 10, i++)
    var forComma = /\bfor\s*\(([^;{}]*,[^;{}]*,[^;{}]*)\)/.exec(masked);
    if (forComma && /[<>=!]/.test(forComma[1].split(',')[1] || '')) {
      push('err', 'typo-for-comma',
        'for の区切りがカンマ「,」になっています（セミコロン「;」の間違い）',
        'for (初期化; 条件; 更新) の区切りはセミコロン「;」です。「自動訂正」で直せます。',
        function (line, mline) {
          var m2 = /\bfor\s*\(/.exec(mline);
          if (!m2) return line;
          var open = m2.index + m2[0].length - 1, depth = 0, out = line.split('');
          for (var j = open; j < mline.length; j++) {
            if (mline[j] === '(') depth++;
            else if (mline[j] === ')') { depth--; if (depth === 0) break; }
            else if (mline[j] === ',' && depth === 1) out[j] = ';';
          }
          return out.join('');
        }, no + '行目：for の区切りをセミコロンに直しました');
    }
  }

  /* --- 4. 他言語の書き方（単語） --- */
  var crossWords = [];
  if (isPy) crossWords = [['true', 'True'], ['false', 'False'], ['null', 'None'], ['undefined', 'None']];
  else if (isJs || isKt || isJava) crossWords = [['True', 'true'], ['False', 'false'], ['None', 'null']];
  else if (isC) crossWords = [['True', 'true'], ['False', 'false'], ['None', 'NULL']];
  crossWords.forEach(function (pair) {
    var re = new RegExp('\\b' + pair[0] + '\\b');
    var m = re.exec(masked);
    if (m && !defined(pair[0])) {
      (function (from, to, pos) {
        push('err', 'typo-cross-word',
          '「' + from + '」はこの言語では「' + to + '」と書きます',
          '言語によって真・偽・「何もない」の書き方が違います。「自動訂正」で直せます。',
          function (line, mline) {
            var out = line, re2 = new RegExp('\\b' + from + '\\b', 'g'), mm, parts = [], last = 0;
            while ((mm = re2.exec(mline))) {
              parts.push(out.slice(last, mm.index)); parts.push(to);
              last = mm.index + from.length;
            }
            parts.push(out.slice(last));
            return parts.join('');
          },
          no + '行目：「' + from + '」を「' + to + '」に直しました', pos);
      })(pair[0], pair[1], m.index);
    }
  });
  if (isJs || isJava || isC || isKt) {
    // and / or / not（Pythonの書き方）。Cの and/or/not は代替表記として
    // 使える場合もあるが、&& / || / ! にそろえても意味は変わらない。
    [['and', '&&'], ['or', '||']].forEach(function (pair) {
      var re = new RegExp('([\\w)\\]]\\s*)\\b' + pair[0] + '\\b(\\s*[\\w(])');
      var m = re.exec(masked);
      if (m && !defined(pair[0])) {
        (function (from, to, pos) {
          push('err', 'typo-cross-word',
            '「' + from + '」はこの言語では「' + to + '」と書きます',
            '「かつ」は &&、「または」は || と書きます。「自動訂正」で直せます。',
            function (line, mline) {
              return line.replace(new RegExp('(\\s*)\\b' + from + '\\b(\\s*)'),
                function (whole, a, b, off) {
                  return mline[off + a.length] === from[0] ? ' ' + to + ' ' : whole;
                });
            },
            no + '行目：「' + from + '」を「' + to + '」に直しました', pos);
        })(pair[0], pair[1], m.index);
      }
    });
    var notM = /(^|[(,=!:&|]\s*)not\s+/.exec(masked);
    if (notM && !defined('not')) {
      push('err', 'typo-cross-word',
        '「not」はこの言語では「!」と書きます',
        '否定は値の前に「!」を付けます。「自動訂正」で直せます。',
        function (line, mline) {
          var m2 = /(^|[(,=!:&|]\s*)not\s+/.exec(mline);
          if (!m2) return line;
          var p = m2.index + m2[1].length;
          return line.slice(0, p) + '!' + line.slice(p + m2[0].length - m2[1].length);
        }, no + '行目：「not」を「!」に直しました', notM.index);
    }
    if (/^\s*elif\b/.test(masked)) {
      push('err', 'typo-cross-word',
        '「elif」はこの言語では「else if」と書きます',
        'Pythonの elif は、この言語では else if と2語で書きます。「自動訂正」で直せます。',
        function (line) { return line.replace(/^(\s*)elif\b/, '$1else if'); },
        no + '行目：「elif」を「else if」に直しました');
    }
  }
  if (isPy) {
    var declKw = /^(\s*)(var|let|const)\s+([A-Za-z_]\w*)\s*=/.exec(masked);
    if (declKw && !defined(declKw[2])) {
      (function (m) {
        push('err', 'typo-cross-word',
          'Pythonでは「' + m[2] + '」は付けません',
          'Pythonの代入は「名前 = 値」とだけ書きます。「自動訂正」で「' + m[2] + '」を取り除けます。',
          function (line) { return line.replace(/^(\s*)(var|let|const)\s+/, '$1'); },
          no + '行目：「' + m[2] + '」を取り除きました', m.index);
      })(declKw);
    }
    var funcKw = /^(\s*)function\s+([A-Za-z_]\w*)\s*\(/.exec(masked);
    if (funcKw) {
      push('err', 'typo-cross-word',
        'Pythonでは関数の定義は「def」と書きます',
        '「function」は他の言語の書き方です。Pythonでは def 名前(引数): と書きます。「自動訂正」で直せます。',
        function (line) {
          var out = line.replace(/^(\s*)function\s+/, '$1def ');
          if (/\([^)]*\)\s*$/.test(out)) out = out.replace(/\s*$/, ':');
          return out;
        },
        no + '行目：「function」を「def」に直しました');
    }
  }
  if (isKt && /^\s*def\s+[A-Za-z_]\w*\s*\(/.test(masked)) {
    push('err', 'typo-cross-word',
      'Kotlinでは関数の定義は「fun」と書きます',
      '「def」はPythonの書き方です。Kotlinでは fun 名前(引数) { … } と書きます。「自動訂正」で直せます。',
      function (line) { return line.replace(/^(\s*)def\s+/, '$1fun '); },
      no + '行目：「def」を「fun」に直しました');
  }
  if (isJs && /^\s*def\s+[A-Za-z_$][\w$]*\s*\(/.test(masked)) {
    push('err', 'typo-cross-word',
      'JavaScriptでは関数の定義は「function」と書きます',
      '「def」はPythonの書き方です。JavaScriptでは function 名前(引数) { … } と書きます。「自動訂正」で「def」を直します（行末のコロンと字下げは手で直してください）。',
      function (line) { return line.replace(/^(\s*)def\s+/, '$1function ').replace(/:\s*$/, ' {'); },
      no + '行目：「def」を「function」に直しました');
  }

  /* --- 5. 他言語の書き方（記号）・演算子の誤字 --- */
  if (isPy) {
    if (/&&/.test(masked)) {
      push('err', 'typo-cross-symbol', '「&&」はPythonでは「and」と書きます',
        '「かつ」は and と書きます。「自動訂正」で直せます。',
        function (line, mline) {
          var out = line.split('');
          for (var j = 0; j + 1 < mline.length; j++) {
            if (mline[j] === '&' && mline[j + 1] === '&') { out[j] = 'a'; out[j + 1] = 'n'; out.splice(j + 2, 0, 'd'); break; }
          }
          return out.join('').replace(/(\w)and(\w)/, '$1 and $2');
        }, no + '行目：「&&」を「and」に直しました');
    }
    if (/\|\|/.test(masked)) {
      push('err', 'typo-cross-symbol', '「||」はPythonでは「or」と書きます',
        '「または」は or と書きます。「自動訂正」で直せます。',
        function (line, mline) {
          var idx = mline.indexOf('||');
          if (idx < 0) return line;
          return (line.slice(0, idx) + ' or ' + line.slice(idx + 2)).replace(/\s+/g, function (s, off, whole) {
            return whole[off - 1] === '\n' ? s : ' ';
          }).replace(/^(\s*) /, '$1');
        }, no + '行目：「||」を「or」に直しました');
    }
    var bangM = /(^|[(,=:\s])!(?!=)\s*[A-Za-z_(]/.exec(masked);
    if (bangM) {
      push('err', 'typo-cross-symbol', '「!」はPythonでは「not」と書きます',
        '否定は not と書きます（!= は「等しくない」で正しい書き方です）。「自動訂正」で直せます。',
        function (line, mline) {
          var m2 = /(^|[(,=:\s])!(?!=)/.exec(mline);
          if (!m2) return line;
          var p = m2.index + m2[1].length;
          return line.slice(0, p) + 'not ' + line.slice(p + 1);
        }, no + '行目：「!」を「not」に直しました', bangM.index);
    }
    var incM = /^(\s*)([A-Za-z_][\w.\[\]]*)\s*(\+\+|--)\s*$/.exec(masked) ||
      /^(\s*)(\+\+|--)\s*([A-Za-z_][\w.\[\]]*)\s*$/.exec(masked);
    if (incM) {
      var incName = incM[2] === '++' || incM[2] === '--' ? incM[3] : incM[2];
      var incOp = (incM[2] === '++' || incM[3] === '++') ? '+=' : '-=';
      (function (nm, op) {
        push('err', 'typo-cross-symbol',
          'Pythonに「' + (op === '+=' ? '++' : '--') + '」はありません',
          '1増やすときは「' + nm + ' ' + op + ' 1」と書きます。「自動訂正」で直せます。',
          function (line) {
            var indent = (/^\s*/.exec(line) || [''])[0];
            return indent + nm + ' ' + op + ' 1';
          }, no + '行目：「' + nm + ' ' + op + ' 1」に直しました');
      })(incName, incOp);
    }
    if (/^\s*\/\//.test(masked)) {
      push('err', 'typo-cross-symbol', 'Pythonのコメントは「#」で書きます',
        '「//」は他の言語のコメントです。Pythonでは # から行末までがコメントです（// は割り算の記号です）。「自動訂正」で直せます。',
        function (line) { return line.replace(/^(\s*)\/\//, '$1#'); },
        no + '行目：コメントを「#」に直しました');
    }
    var blockComment = /^(\s*)\/\*(.*?)\*\/\s*$/.exec(raw);
    if (blockComment && masked.indexOf('/*') >= 0) {
      push('err', 'typo-cross-symbol', 'Pythonのコメントは「#」で書きます',
        '「/* … */」は他の言語のコメントです。Pythonでは # から行末までがコメントです。「自動訂正」で直せます。',
        function (line) { return line.replace(/^(\s*)\/\*(.*?)\*\/\s*$/, '$1#$2'); },
        no + '行目：コメントを「#」に直しました');
    }
    if (/===/.test(masked) || /!==/.test(masked)) {
      push('err', 'typo-cross-symbol', 'Pythonでは「===」「!==」は使いません',
        '比べるときは「==」（等しい）と「!=」（等しくない）です。「自動訂正」で直せます。',
        function (line, mline) {
          var out = line;
          if (mline.indexOf('===') >= 0) out = out.replace('===', '==');
          if (mline.indexOf('!==') >= 0) out = out.replace('!==', '!=');
          return out;
        }, no + '行目：「===／!==」を「==／!=」に直しました');
    }
    var dictArrow = /\{\s*['"][^'"]*['"]\s*=>/.exec(raw);
    if (dictArrow && masked.indexOf('=>') >= 0) {
      push('err', 'typo-cross-symbol', '辞書の区切りは「=>」ではなくコロン「:」です',
        'Pythonの辞書は {\'名前\': 値} のようにコロンで書きます。「自動訂正」で直せます。',
        function (line, mline) {
          var idx = mline.indexOf('=>');
          if (idx < 0) return line;
          return line.slice(0, idx) + ':' + line.slice(idx + 2);
        }, no + '行目：「=>」をコロンに直しました');
    }
    var annotArrow = /^\s*def\s+\w+\s*\([^)]*\)\s*=>/.exec(masked);
    if (annotArrow) {
      push('err', 'typo-cross-symbol', '戻り値の型は「->」で書きます',
        'def 名前(引数) -> 型: のように書きます。「自動訂正」で直せます。',
        function (line, mline) {
          var idx = mline.indexOf('=>');
          if (idx < 0) return line;
          return line.slice(0, idx) + '->' + line.slice(idx + 2);
        }, no + '行目：「=>」を「->」に直しました');
    }
  }
  if (isJs && /(\([^)]*\)|[A-Za-z_$][\w$]*)\s*->\s*(\{|[^=])/.test(masked) && !/--/.test(masked)) {
    push('err', 'typo-cross-symbol', 'JavaScriptの矢印関数は「=>」で書きます',
      '「->」は他の言語の書き方です。JavaScriptでは (引数) => { … } と書きます。「自動訂正」で直せます。',
      function (line, mline) {
        var idx = mline.indexOf('->');
        if (idx < 0) return line;
        return line.slice(0, idx) + '=>' + line.slice(idx + 2);
      }, no + '行目：「->」を「=>」に直しました');
  }
  if (isSql && /==/.test(masked)) {
    push('err', 'typo-cross-symbol', 'SQLでは「等しい」は「=」1つで書きます',
      'SQLの比較は = です（== は他の言語の書き方です）。「自動訂正」で直せます。',
      function (line, mline) {
        var out = line, idx;
        while ((idx = mline.indexOf('==')) >= 0) {
          out = out.slice(0, idx) + '=' + out.slice(idx + 2);
          mline = mline.slice(0, idx) + '=' + mline.slice(idx + 2);
        }
        return out;
      }, no + '行目：「==」を「=」に直しました');
  }
  // 空白の入った複合演算子：x + = 5 / x ! = y / x < = y
  var spacedOp = /([+\-*\/%!<>=&|])\s+(=|&|\|)/.exec(masked);
  if (spacedOp && !isCss && !isSql) {
    var soPair = spacedOp[1] + spacedOp[2];
    var soValid = { '+=': 1, '-=': 1, '*=': 1, '/=': 1, '%=': 1, '!=': 1, '<=': 1, '>=': 1, '==': 1, '&&': 1, '||': 1 };
    if (soValid[soPair] && !(isPy && (soPair === '&&' || soPair === '||'))) {
      (function (m, pair) {
        push('err', 'typo-spaced-op',
          '「' + m[1] + ' ' + m[2] + '」の間に空白が入っています（「' + pair + '」）',
          '2文字の記号は空白を空けずに書きます。「自動訂正」で直せます。',
          function (line, mline) {
            var m2 = /([+\-*\/%!<>=&|])\s+(=|&|\|)/.exec(mline);
            if (!m2) return line;
            return line.slice(0, m2.index) + pair + line.slice(m2.index + m2[0].length);
          }, no + '行目：「' + pair + '」に直しました', m.index);
      })(spacedOp, soPair);
    }
  }
  // =* =/ =% （複合代入の順番違い）。=+ と =- は単項演算子として正しいので対象外
  var revOp = /\b([A-Za-z_$][\w$.\[\]]*)\s*=([*\/%])\s*(\d|\()/.exec(masked);
  if (revOp && masked[revOp.index - 1] === '*') revOp = null; // *a = *b はポインタ参照
  if (revOp && !isCss && !isSql) {
    (function (m) {
      push('err', 'typo-reversed-op',
        '「=' + m[2] + '」は「' + m[2] + '=」の間違いです',
        '「' + m[1] + ' ' + m[2] + '= 値」は「' + m[1] + ' = ' + m[1] + ' ' + m[2] + ' 値」の略です。記号の順番に注意しましょう。「自動訂正」で直せます。',
        function (line, mline) {
          var m2 = /\b([A-Za-z_$][\w$.\[\]]*)\s*=([*\/%])\s*(?=\d|\()/.exec(mline);
          if (!m2) return line;
          return line.slice(0, m2.index) + m2[1] + ' ' + m2[2] + '= ' + line.slice(m2.index + m2[0].length);
        }, no + '行目：「' + m[2] + '=」に直しました', m.index);
    })(revOp);
  }
  // 同じキーワードの二重書き：return return / int int
  var dupKw = /\b(return|break|continue|int|char|float|double|short|const|static|final|public|private|val|var|let|if|else|for|while|def|class|fun|function|import|from|new|void|boolean)\s+\1\b/.exec(masked);
  if (dupKw) {
    (function (m) {
      push('err', 'typo-duplicate-word',
        '「' + m[1] + '」が2回続いています',
        '同じ言葉を2回書いてしまったようです。「自動訂正」で1つにできます。',
        function (line, mline) {
          var re = new RegExp('\\b' + m[1] + '\\s+' + m[1] + '\\b');
          var m2 = re.exec(mline);
          if (!m2) return line;
          return line.slice(0, m2.index) + m[1] + line.slice(m2.index + m2[0].length);
        }, no + '行目：重なった「' + m[1] + '」を1つにしました', m.index);
    })(dupKw);
  }

  /* --- 6. 数字と文字の見間違え（0/O、1/l） --- */
  if (!isCss) {
    var numO = /\b(\d+)[Oo](\d*)\b/.exec(masked);
    if (numO && numO[1] === '0' && /^[0-7]+$/.test(numO[2])) numO = null; // 0o755 は8進数
    if (numO && !/^\d+[Oo]\s*\(/.test(masked.slice(numO.index))) {
      (function (m) {
        push('err', 'typo-lookalike-num',
          '数字の中の「O」（オー）は「0」（ゼロ）の間違いかもしれません',
          '数字の0と大文字のOは見間違えやすい文字です。「自動訂正」で「0」に直せます。',
          function (line, mline) {
            var m2 = /\b(\d+)[Oo](\d*)\b/.exec(mline);
            if (!m2) return line;
            return line.slice(0, m2.index) + m2[1] + '0' + m2[2] + line.slice(m2.index + m2[0].length);
          }, no + '行目：「O」を「0」に直しました', m.index);
      })(numO);
    }
    var hexO = /\b0[xX][0-9A-Fa-f]*[Oo][0-9A-Fa-f]*\b/.exec(masked);
    if (hexO) {
      (function (m) {
        push('err', 'typo-lookalike-num',
          '16進数の中の「O」（オー）は「0」（ゼロ）の間違いかもしれません',
          '16進数で使えるのは 0〜9 と A〜F です。「自動訂正」で直せます。',
          function (line, mline) {
            var m2 = /\b0[xX][0-9A-Fa-f]*[Oo][0-9A-Fa-f]*\b/.exec(mline);
            if (!m2) return line;
            return line.slice(0, m2.index) + m2[0].replace(/[Oo]/g, '0') + line.slice(m2.index + m2[0].length);
          }, no + '行目：「O」を「0」に直しました', m.index);
      })(hexO);
    }
    var lNum = /(?<![\w.])l(\d+)\b/.exec(masked);
    if (lNum && !defined('l' + lNum[1])) {
      var lPrev = gengoTypoPrevToken(masked, lNum.index);
      var lNext = gengoTypoNextToken(masked, lNum.index + lNum[0].length);
      if (/^(=|\(|,|\[|\+|-|\*|\/|%|<|>|return)$/.test(lPrev) &&
          /^(,|\)|\]|;|\+|-|\*|\/|%|<|>|=|:|$)/.test(lNext)) {
        (function (m) {
          push('err', 'typo-lookalike-num',
            '「l' + m[1] + '」は数字の「1' + m[1] + '」の間違いかもしれません',
            '小文字のl（エル）と数字の1は見間違えやすい文字です。「自動訂正」で直せます。',
            function (line, mline) {
              var m2 = /(?<![\w.])l(\d+)\b/.exec(mline);
              if (!m2) return line;
              return line.slice(0, m2.index) + '1' + m2[1] + line.slice(m2.index + m2[0].length);
            }, no + '行目：「l' + m[1] + '」を「1' + m[1] + '」に直しました', m.index);
        })(lNum);
      }
    }
    if (isPy) {
      var leadZero = /(?<![\w.])0(\d+)\b/.exec(masked);
      if (leadZero && !/^0[xXbBoO]/.test(masked.slice(leadZero.index))) {
        (function (m) {
          push('err', 'typo-leading-zero',
            '数字の先頭に「0」が付いています',
            'Pythonでは 007 のような書き方はエラーです。先頭の0を取り除きます。「自動訂正」で直せます。',
            function (line, mline) {
              var m2 = /(?<![\w.])0(\d+)\b/.exec(mline);
              if (!m2) return line;
              return line.slice(0, m2.index) + m2[1].replace(/^0+(?=\d)/, '') + line.slice(m2.index + m2[0].length);
            }, no + '行目：先頭の0を取り除きました', m.index);
        })(leadZero);
      }
      if (/\b0[bB][01]*[2-9]/.test(masked) || /\b0[oO][0-7]*[89]/.test(masked)) {
        push('warn', 'typo-invalid-digit',
          '2進数・8進数に使えない数字が入っています',
          '2進数（0b…）は0と1だけ、8進数（0o…）は0〜7だけです。数字を確認しましょう（自動では直しません）。',
          null, '');
      }
    }
  }

  /* --- 7. 既知オブジェクトのドット抜け・カンマ取り違え --- */
  var knownObj = null;
  if (isJs) knownObj = { console: 'log error warn info debug table dir count time timeEnd group groupEnd assert clear trace'.split(' '),
    document: 'getElementById querySelector querySelectorAll createElement addEventListener write writeln'.split(' '),
    Math: 'max min abs floor ceil round sqrt pow random sin cos tan log exp PI E'.split(' '),
    JSON: 'parse stringify'.split(' '), Object: 'keys values entries assign freeze'.split(' '),
    Array: 'isArray from of'.split(' '), Number: 'parseInt parseFloat isNaN isInteger'.split(' ') };
  else if (isJava) knownObj = { System: ['out', 'err', 'in'], Math: 'max min abs floor ceil round sqrt pow random sin cos tan log exp PI E'.split(' '),
    Integer: 'parseInt valueOf toString MAX_VALUE MIN_VALUE'.split(' '),
    Double: 'parseDouble valueOf toString'.split(' '), String: 'valueOf format join'.split(' ') };
  else if (isPy) knownObj = { math: 'sqrt floor ceil fabs sin cos tan log exp pow pi e gcd factorial'.split(' '),
    random: 'randint random choice shuffle seed uniform sample'.split(' '),
    sys: 'argv exit path stdin stdout'.split(' '), os: 'path getcwd listdir mkdir remove environ'.split(' '),
    json: 'loads dumps load dump'.split(' '), time: 'time sleep strftime localtime'.split(' ') };
  if (knownObj) {
    Object.keys(knownObj).forEach(function (obj) {
      var re = new RegExp('\\b' + obj + '(\\s+|,\\s*)([A-Za-z_$][\\w$]*)\\s*\\(');
      var m = re.exec(masked);
      if (m && knownObj[obj].indexOf(m[2]) >= 0) {
        (function (o, meth, pos) {
          push('err', 'typo-missing-dot',
            '「' + o + '」と「' + meth + '」の間にドット「.」が抜けています',
            '「' + o + '.' + meth + '(…)」のようにドットでつなぎます。「自動訂正」で直せます。',
            function (line, mline) {
              var re2 = new RegExp('\\b' + o + '(\\s+|,\\s*)' + meth + '\\b');
              var m2 = re2.exec(mline);
              if (!m2) return line;
              return line.slice(0, m2.index) + o + '.' + meth + line.slice(m2.index + m2[0].length);
            }, no + '行目：「' + o + '.' + meth + '」に直しました', pos);
        })(obj, m[2], m.index);
      }
    });
    if (isJava) {
      var sysOut = /\bSystem(\s+|,\s*)out(\s+|,\s*)(println|print|printf)\s*\(/.exec(masked);
      if (sysOut) {
        push('err', 'typo-missing-dot',
          '「System.out.println」のドットが抜けています',
          'Javaの表示は System.out.println(…) と書きます。「自動訂正」で直せます。',
          function (line, mline) {
            var m2 = /\bSystem(\s+|,\s*)out(\s+|,\s*)(println|print|printf)\b/.exec(mline);
            if (!m2) return line;
            return line.slice(0, m2.index) + 'System.out.' + m2[3] + line.slice(m2.index + m2[0].length);
          }, no + '行目：「System.out.' + sysOut[3] + '」に直しました', sysOut.index);
      }
    }
  }

  /* --- 8. カッコ抜けの呼び出し（print 'x' など） --- */
  if (isPy) {
    var printM = /^(\s*)print\s+(?!\()(\S.*?)\s*$/.exec(masked);
    if (printM && !/^\s*print\s*=/.test(masked)) {
      push('err', 'typo-missing-paren',
        'print のカッコが抜けています',
        'Pythonでは print(値) のようにカッコで囲みます。「自動訂正」で付けられます。',
        function (line, mline) {
          var m2 = /^(\s*)print\s+(?!\()/.exec(mline);
          if (!m2) return line;
          var rest = line.slice(m2[0].length);
          var codeEnd = mline.replace(/\s+$/, '').length;
          var tail = line.slice(codeEnd);
          var body = line.slice(m2[0].length, codeEnd);
          return m2[1] + 'print(' + body + ')' + tail;
        }, no + '行目：print にカッコを付けました');
    }
  }
  if (isC || isJava || isKt) {
    var callM = /^(\s*)(printf|scanf|puts|putchar|println|print)\s+(?!\()(.+?);?\s*$/.exec(masked);
    if (callM && !(isJava && callM[2] !== 'println' && callM[2] !== 'print')) {
      (function (m) {
        var fn = m[2];
        var target = isJava ? 'System.out.' + fn : fn;
        push('err', 'typo-missing-paren',
          fn + ' のカッコが抜けています',
          target + '(値) のようにカッコで囲みます。「自動訂正」で付けられます。',
          function (line, mline) {
            var m2 = new RegExp('^(\\s*)' + fn + '\\s+(?!\\()').exec(mline);
            if (!m2) return line;
            var semi = /;\s*$/.test(line) ? ';' : '';
            var body = line.slice(m2[0].length).replace(/;\s*$/, '');
            return m2[1] + target + '(' + body + ')' + semi;
          }, no + '行目：' + fn + ' にカッコを付けました', m.index);
      })(callM);
    }
  }

  /* --- 9. キーワード・標準関数の一文字違い --- */
  if (!isCss) {
    var headM = /^(\s*)([A-Za-z_$][\w$]*)/.exec(masked);
    if (headM) {
      var word = headM[2], after = masked.slice(headM[0].length);
      var afterTok = gengoTypoNextToken(masked, headM[0].length);
      if (!kwSet[word] && !defined(word) && word.length >= 3 &&
          !/^\s*(=|\.|:|,)/.test(after) && !/^[A-Z]/.test(word)) {
        var cand = gengoTypoCandidate(word, keywords.filter(function (w) { return /^[a-z]/.test(w); }));
        if (cand) {
          // 文脈の確認：候補が宣言系なら次が名前、呼び出し系なら次が ( など
          var declCand = /^(const|let|var|val|int|char|float|double|long|short|unsigned|signed|boolean|byte|static|final|public|private|protected|class|def|fun|function|import|from|package|struct|enum|interface|typedef|extern|volatile|abstract|data|sealed|open|override|async)$/.test(cand);
          var callCand = /^(print|printf|scanf|puts|putchar|println|input|len|range|alert|prompt|readLine)$/.test(cand);
          var stmtCand = /^(return|break|continue|pass|raise|throw|yield|assert|del|global|nonlocal|goto|delete|typeof|new|case|default|else|elif|try|except|catch|finally|when|do|switch|for|while|if|with|lambda|in|is|as|and|or|not|extends|implements|instanceof|super|this|object|companion|init|constructor|by|out|vararg|suspend|operator|infix|inline|enum|annotation|lateinit|tailrec|export|get|set|of|await|debugger|void|bool|true|false|null)$/.test(cand);
          var okCtx = (declCand && /^[A-Za-z_$]/.test(afterTok)) ||
            (callCand && afterTok === '(') ||
            (stmtCand && (/^[A-Za-z_$(\d'"]/.test(afterTok) || afterTok === '' ||
              /^(break|continue|pass|else|try|finally|do)$/.test(cand) && /^[;}:\{]$/.test(afterTok)));
          if (okCtx) {
            (function (w, c, pos) {
              push('err', 'typo-keyword',
                '「' + w + '」は「' + c + '」のつづり間違いかもしれません',
                '一文字違い（抜け・入れ替わり）です。「自動訂正」で「' + c + '」に直せます。自分で付けた名前なら、この指摘は無視してください。',
                function (line, mline) {
                  var m2 = new RegExp('^(\\s*)' + w.replace(/\$/g, '\\$') + '\\b').exec(mline);
                  if (!m2) return line;
                  return m2[1] + c + line.slice(m2[0].length);
                }, no + '行目：「' + w + '」を「' + c + '」に直しました', pos);
            })(word, cand, headM[1].length);
          }
        }
      }
    }
    // Pythonの例外名・定数名（大文字始まり）の一文字違い：raise ValueErro / x = NotImplementd など
    // 自作クラス名と紛らわしいため、raise・except・代入などの文脈で、定義されていない名前だけ対象にする
    if (isPy) {
      var capWords = masked.match(/[A-Z][A-Za-z0-9_]*/g) || [];
      var seenCap = {};
      capWords.forEach(function (w) {
        if (seenCap[w] || kwSet[w] || defined(w) || w.length < 4) return;
        seenCap[w] = 1;
        var cand3 = gengoTypoCandidate(w, keywords.filter(function (x) { return /^[A-Z]/.test(x); }));
        if (!cand3) return;
        var re3 = new RegExp('\\b' + w + '\\b');
        var m3 = re3.exec(masked);
        if (!m3) return;
        var prev3 = gengoTypoPrevToken(masked, m3.index);
        if (!/^(raise|except|return|=|\(|,|:|as|is|not|and|or)$/.test(prev3)) return;
        (function (from, to, pos) {
          push('err', 'typo-keyword',
            '「' + from + '」は「' + to + '」のつづり間違いかもしれません',
            '例外名・定数名と一文字違いです。「自動訂正」で「' + to + '」に直せます。自分で付けた名前なら、この指摘は無視してください。',
            function (line, mline) {
              var re4 = new RegExp('\\b' + from + '\\b');
              var m4 = re4.exec(mline);
              if (!m4) return line;
              return line.slice(0, m4.index) + to + line.slice(m4.index + from.length);
            }, no + '行目：「' + from + '」を「' + to + '」に直しました', pos);
        })(w, cand3, m3.index);
      });
    }
    // SQLキーワードは行の途中でも（FORM → FROM など）
    if (isSql) {
      var sqlWords = masked.match(/[A-Za-z_]+/g) || [];
      var seenSql = {};
      sqlWords.forEach(function (w) {
        var up = w.toUpperCase();
        if (seenSql[up] || kwSet[up] || w.length < 3) return;
        seenSql[up] = 1;
        var cand2 = gengoTypoCandidate(up, keywords);
        if (!cand2) return;
        var re = new RegExp('\\b' + w + '\\b');
        var m = re.exec(masked);
        var prev = gengoTypoPrevToken(masked, m.index);
        var next = gengoTypoNextToken(masked, m.index + w.length);
        // 表名・列名の可能性を避けるため、キーワードらしい位置だけ
        var posOk = prev === '' || prev === '*' || prev === ',' || prev === '(' || prev === ';' ||
          kwSet[prev.toUpperCase()] || /^(ASC|DESC)$/i.test(next) || next === '' || next === ';' ||
          (w === up && w.length >= 4 && /^(FROM|WHERE|GROUP|ORDER|HAVING|LIMIT|JOIN|VALUES|INTO|SELECT|INSERT|UPDATE|DELETE|CREATE|TABLE)$/.test(cand2));
        if (!posOk) return;
        var replacement = w === up ? cand2 : w[0] === w[0].toUpperCase() ? cand2[0] + cand2.slice(1).toLowerCase() : cand2.toLowerCase();
        (function (from, to, pos) {
          push('err', 'typo-keyword',
            '「' + from + '」は「' + to + '」のつづり間違いかもしれません',
            'SQLのキーワードの一文字違いです。「自動訂正」で直せます。表や列の名前なら、この指摘は無視してください。',
            function (line, mline) {
              var re2 = new RegExp('\\b' + from + '\\b');
              var m2 = re2.exec(mline);
              if (!m2) return line;
              return line.slice(0, m2.index) + to + line.slice(m2.index + from.length);
            }, no + '行目：「' + from + '」を「' + to + '」に直しました', pos);
        })(w, replacement, m.index);
      });
      // WHERE の条件の間の AND 抜け：WHERE a = 1 b = 2
      var andM = /\bWHERE\b[^;]*?([\w.]+\s*=\s*(?:\d+|'[^']*'))\s+([A-Za-z_]\w*\s*=)/i.exec(raw);
      if (andM && masked.toUpperCase().indexOf('WHERE') >= 0) {
        push('err', 'typo-missing-and',
          '条件と条件の間に AND が抜けています',
          '条件を複数書くときは AND（かつ）や OR（または）でつなぎます。「自動訂正」では AND を入れます。',
          function (line) {
            return line.replace(/(\bWHERE\b[^;]*?[\w.]+\s*=\s*(?:\d+|'[^']*'))\s+([A-Za-z_]\w*\s*=)/i, '$1 AND $2');
          }, no + '行目：条件の間に AND を入れました', andM.index);
      }
    }
    // メソッド名の一文字違い：x.appned( / console.olg(
    var methodSets = null;
    if (isPy) methodSets = 'log2 log10 sqrt floor ceil fabs sin cos tan asin acos atan atan2 sinh cosh tanh degrees radians hypot isqrt comb perm dist erf gamma lgamma trunc copysign fmod remainder prod fsum log exp pow gcd factorial randint choice choices shuffle uniform sample seed loads dumps load dump feed close writer reader writerows readerows writerow writerow send throw insort wrap fill zfill center ljust rjust expandtabs partition rpartition removeprefix removesuffix casefold swapcase title capitalize isdigit isalpha isalnum isspace isupper islower istitle isidentifier isprintable isdecimal isnumeric format_map maketrans translate shorten dedent indent heappush heappop heapify nlargest nsmallest bisect_left bisect_right aiter anext groupby accumulate product permutations combinations chain repeat cycle compress dropwhile takewhile starmap tee zip_longest partial reduce lru_cache wraps namedtuple defaultdict Counter deque OrderedDict exists is_file is_dir read_text write_text glob rglob mkdir unlink rename stat resolve absolute encode decode hex fromhex bit_length to_bytes from_bytes is_integer conjugate copy deepcopy pprint connect cursor execute executemany fetchall fetchone commit rollback rowcount compile search match fullmatch findall finditer sub escape group groups span parse urlopen quote unquote urlencode parse_qs urlparse get post put delete head patch request headers status_code raise_for_status iter_content iter_lines writelines truncate readable writable seekable flush isatty perf_counter monotonic getcwd listdir makedirs remove rmdir basename dirname splitext expanduser strptime strftime timedelta today now append extend insert remove pop sort reverse index count upper lower strip lstrip rstrip split rsplit join replace format startswith endswith find rfind keys values items get update add discard read write readline readlines close seek tell as_integer_ratio bit_count c_contiguous cast contiguous denominator difference difference_update f_contiguous from_number fromkeys imag indices intersection intersection_update isascii isdisjoint issubset issuperset itemsize nbytes ndim numerator obj popitem readonly real release resize rindex shape splitlines step stop strides suboffsets symmetric_difference symmetric_difference_update tobytes tolist toreadonly union clear setdefault start'.split(' ');
    else if (isJs) methodSets = 'max min abs floor ceil round sqrt pow random sin cos tan asin acos atan atan2 log exp sign trunc hypot now getTime setTime setFullYear setMonth setDate setHours setMinutes setSeconds setMilliseconds getFullYear getMonth getDate getDay getHours getMinutes getSeconds getMilliseconds toFixed toPrecision toExponential toString valueOf hasOwnProperty bind call apply test exec match search padStart padEnd repeat at flat flatMap fill copyWithin all race resolve reject stringify parse text blob arrayBuffer formData clone close showModal show appendChild removeChild insertBefore replaceChild cloneNode contains setAttribute getAttribute removeAttribute hasAttribute toggle replace focus blur click submit reset select setSelectionRange scrollIntoView scrollTo scrollBy getBoundingClientRect addEventListener removeEventListener dispatchEvent preventDefault stopPropagation stopImmediatePropagation requestAnimationFrame cancelAnimationFrame setTimeout clearTimeout setInterval clearInterval fetch confirm prompt postMessage getItem setItem removeItem clear key back forward go pushState replaceState reload assign writeText readText getCurrentPosition watchPosition getContext fillRect strokeRect clearRect beginPath moveTo lineTo arc rect fill stroke closePath save restore translate rotate scale drawImage fillText strokeText measureText createLinearGradient createRadialGradient addColorStop setLineDash getImageData putImageData toDataURL toBlob play pause load observe disconnect unobserve send abort setRequestHeader getResponseHeader overrideMimeType log error warn info push pop shift unshift slice splice concat join indexOf includes map filter reduce forEach find findIndex some every sort reverse split replace trim toUpperCase toLowerCase charAt substring startsWith endsWith keys values entries parse stringify getElementById querySelector querySelectorAll createElement addEventListener preventDefault stopPropagation then catch finally'.split(' ');
    else if (isJava) methodSets = 'max min abs floor ceil round sqrt pow random sin cos tan log exp println print printf length charAt substring indexOf equals equalsIgnoreCase toUpperCase toLowerCase trim split replace startsWith endsWith add remove get set size isEmpty contains clear sort parseInt parseDouble valueOf toString append nextLine nextInt nextDouble hasNextLine'.split(' ');
    else if (isKt) methodSets = 'max min abs floor ceil round sqrt pow println print length uppercase lowercase trim split replace startsWith endsWith add remove get size isEmpty contains sort map filter forEach first last count sum average toInt toDouble toString toIntOrNull readLine'.split(' ');
    else if (isC) methodSets = null;
    if (methodSets) {
      var methRe = /\.([A-Za-z_$][\w$]*)\s*\(/g, mm2;
      while ((mm2 = methRe.exec(masked))) {
        var mw = mm2[1];
        if (methodSets.indexOf(mw) >= 0 || defined(mw) || mw.length < 3 || !/^[a-z_]/.test(mw)) continue;
        var mcand = gengoTypoCandidate(mw, methodSets);
        if (!mcand) continue;
        (function (w, c, pos) {
          push('err', 'typo-method',
            '「.' + w + '」は「.' + c + '」のつづり間違いかもしれません',
            'よく使うメソッド名と一文字違いです。「自動訂正」で直せます。自分で作ったメソッドなら、この指摘は無視してください。',
            function (line, mline) {
              var re = new RegExp('\\.' + w.replace(/\$/g, '\\$') + '(\\s*\\()');
              var m2 = re.exec(mline);
              if (!m2) return line;
              return line.slice(0, m2.index) + '.' + c + m2[1] + line.slice(m2.index + m2[0].length);
            }, no + '行目：「.' + w + '」を「.' + c + '」に直しました', pos);
        })(mw, mcand, mm2.index);
        break;
      }
    }
    // 自作関数名の一文字違いの呼び出し：定義済み関数と一文字違いで、未定義の名前
    if (definedNames) {
      var callRe = /(?<![\w$.])([A-Za-z_$][\w$]*)\s*\(/g, cm;
      while ((cm = callRe.exec(masked))) {
        var cw = cm[1];
        if (kwSet[cw] || defined(cw) || cw.length < 4 || !/^[a-z_]/.test(cw)) continue;
        var callPrev = gengoTypoPrevToken(masked, cm.index);
        if (/^(void|int|char|float|double|long|short|boolean|byte|static|public|private|protected|final|def|fun|function|class)$/.test(callPrev)) continue;
        var cands = Object.keys(definedNames).filter(function (n) {
          return n.length >= 4 && /^[a-z_]/.test(n) &&
            n.toLowerCase() !== cw.toLowerCase() && gengoTypoEdit1(cw, n);
        });
        if (cands.length !== 1) continue;
        (function (w, c, pos) {
          push('warn', 'typo-name',
            '「' + w + '」という名前は定義されていません（「' + c + '」のつづり間違い？）',
            '定義されている「' + c + '」と一文字違いです。「自動訂正」で「' + c + '」に直せます。別の関数のつもりなら、この指摘は無視してください。',
            function (line, mline) {
              var re = new RegExp('\\b' + w.replace(/\$/g, '\\$') + '(\\s*\\()');
              var m2 = re.exec(mline);
              if (!m2) return line;
              return line.slice(0, m2.index) + c + m2[1] + line.slice(m2.index + m2[0].length);
            }, no + '行目：「' + w + '」を「' + c + '」に直しました', pos);
        })(cw, cands[0], cm.index);
        break;
      }
    }
    // Pythonのモジュール名の一文字違い：import mathh
    if (isPy) {
      var impM = /^\s*(?:import|from)\s+([A-Za-z_]\w*)/.exec(masked);
      if (impM) {
        var modules = '__future__ __main__ _thread abc annotationlib antigravity argparse array ast asyncio atexit base64 bdb binascii bisect builtins bz2 cProfile calendar cmath cmd code codecs codeop collections colorsys compileall compression concurrent configparser contextlib contextvars copy copyreg csv ctypes curses dataclasses datetime dbm decimal difflib dis doctest email encodings ensurepip enum errno faulthandler fcntl filecmp fileinput fnmatch fractions ftplib functools gc genericpath getopt getpass gettext glob graphlib grp gzip hashlib heapq hmac html http idlelib imaplib importlib inspect io ipaddress itertools json keyword linecache locale logging lzma mailbox marshal math mimetypes mmap modulefinder msvcrt multiprocessing netrc nt ntpath nturl2path numbers opcode operator optparse os pathlib pdb pickle pickletools pkgutil platform plistlib poplib posix posixpath pprint profile profiling pstats pty pwd py_compile pyclbr pydoc pyexpat queue quopri random re readline reprlib resource rlcompleter runpy sched secrets select selectors shelve shlex shutil signal site smtplib socket socketserver sqlite3 ssl stat statistics string stringprep struct subprocess symtable sys sysconfig syslog tabnanny tarfile tempfile termios test textwrap this threading time timeit tkinter token tokenize tomllib trace traceback tracemalloc tty turtle turtledemo types typing unicodedata unittest urllib uuid venv warnings wave weakref webbrowser winreg winsound wsgiref xml xmlrpc zipapp zipfile zipimport zlib zoneinfo'.split(' ');
        if (modules.indexOf(impM[1]) < 0) {
          var icand = gengoTypoCandidate(impM[1], modules);
          if (icand) {
            (function (w, c, pos) {
              push('err', 'typo-module',
                'モジュール名「' + w + '」は「' + c + '」のつづり間違いかもしれません',
                '読み込むモジュールの名前が一文字違います。「自動訂正」で直せます。自分で作ったファイルなら、この指摘は無視してください。',
                function (line, mline) {
                  var re = new RegExp('^(\\s*(?:import|from)\\s+)' + w + '\\b');
                  var m2 = re.exec(mline);
                  if (!m2) return line;
                  return m2[1] + c + line.slice(m2[0].length);
                }, no + '行目：「' + w + '」を「' + c + '」に直しました', pos);
            })(impM[1], icand, impM.index);
          }
        }
      }
    }
  }
  if (isCss) {
    // プロパティ名の一文字違い：colr: red;
    var propM = /(^|[{;]\s*)([a-z][a-z-]*)\s*:/.exec(masked);
    if (propM && GENGO_TYPO_CSS_PROPS.indexOf(propM[2]) < 0 && propM[2].indexOf('--') !== 0) {
      var pcand = gengoTypoCandidate(propM[2], GENGO_TYPO_CSS_PROPS);
      if (pcand) {
        (function (w, c, pos) {
          push('err', 'typo-css-prop',
            'プロパティ名「' + w + '」は「' + c + '」のつづり間違いかもしれません',
            'CSSのプロパティ名と一文字違いです。間違えたプロパティは無視されて効きません。「自動訂正」で直せます。',
            function (line, mline) {
              var re = new RegExp('(^|[{;]\\s*)' + w + '(\\s*:)');
              var m2 = re.exec(mline);
              if (!m2) return line;
              return line.slice(0, m2.index) + m2[1] + c + m2[2] + line.slice(m2.index + m2[0].length);
            }, no + '行目：「' + w + '」を「' + c + '」に直しました', pos);
        })(propM[2], pcand, propM.index);
      }
    }
  }

  /* --- 10. 演算子の抜け：2x / 2(x+1) --- */
  if (!isCss && !isSql) {
    var numVar = /(?<![\w.])(\d+)([A-Za-z_$][\w$]*)\b/.exec(masked);
    if (numVar && defined(numVar[2]) &&
        !(numVar[1] === '0' && /^[xXbBoO]/.test(numVar[2])) &&
        !/^[eE]\d/.test(numVar[2]) &&
        !(/^[eE]$/.test(numVar[2]) && /^[+-]?\d/.test(masked.slice(numVar.index + numVar[0].length))) &&
        !(numVar[2].length === 1 && /^[LlFfUun]$/.test(numVar[2]))) {
      var nvPrev = gengoTypoPrevToken(masked, numVar.index);
      if (/^(=|\(|,|\[|\+|-|\*|\/|%|<|>|return|:)$/.test(nvPrev)) {
        (function (m) {
          push('err', 'typo-missing-op',
            '「' + m[1] + m[2] + '」の間に掛け算の「*」が抜けています',
            'プログラムでは掛け算の「*」を省略できません。「' + m[1] + ' * ' + m[2] + '」と書きます。「自動訂正」で入れられます。',
            function (line, mline) {
              var m2 = /(?<![\w.])(\d+)([A-Za-z_$][\w$]*)\b/.exec(mline);
              if (!m2) return line;
              return line.slice(0, m2.index) + m2[1] + ' * ' + m2[2] + line.slice(m2.index + m2[0].length);
            }, no + '行目：「' + m[1] + ' * ' + m[2] + '」に直しました', m.index);
        })(numVar);
      }
    }
    var numParen = /(?<![\w.])(\d+(?:\.\d+)?)(\()/.exec(masked);
    if (numParen) {
      var npPrev = gengoTypoPrevToken(masked, numParen.index);
      if (/^(=|\(|,|\[|\+|-|\*|\/|%|<|>|return|:)$/.test(npPrev)) {
        (function (m) {
          push('err', 'typo-missing-op',
            '数値とカッコの間に掛け算の「*」が抜けています',
            'プログラムでは掛け算の「*」を省略できません。「自動訂正」で入れられます。',
            function (line, mline) {
              var m2 = /(?<![\w.])(\d+(?:\.\d+)?)(\()/.exec(mline);
              if (!m2) return line;
              return line.slice(0, m2.index) + m2[1] + ' * (' + line.slice(m2.index + m2[0].length);
            }, no + '行目：掛け算の「*」を入れました', m.index);
        })(numParen);
      }
    }
  }

  /* --- 11. 文の区切り抜け：x = 5 y = 6 / let a = 1 let b = 2 --- */
  if (!isCss && !isSql) {
    var stmtJoin = /(?<![\w$.])(\d+(?:\.\d+)?|[A-Za-z_$][\w$]*|[)\]"'])\s+(let|const|var|val|int|char|float|double|long|short|unsigned|boolean|String)\s+[A-Za-z_$][\w$]*\s*=/.exec(masked);
    if (stmtJoin && !kwSet[stmtJoin[1]] && gengoTypoParenDepthAt(masked, stmtJoin.index) === 0) {
      (function (m) {
        var sep = isPy ? '; ' : '; ';
        push('err', 'typo-missing-semicolon',
          '文と文の間に区切りが抜けています',
          '1行に2つの文を書くときはセミコロン「;」で区切るか、行を分けます。「自動訂正」で「;」を入れます。',
          function (line, mline) {
            var m2 = /(\d+(?:\.\d+)?|[A-Za-z_$][\w$]*|[)\]"'])\s+(let|const|var|val|int|char|float|double|long|short|unsigned|boolean|String)\s+[A-Za-z_$][\w$]*\s*=/.exec(mline);
            if (!m2) return line;
            var p = m2.index + m2[1].length;
            return line.slice(0, p) + sep + line.slice(p).replace(/^\s+/, '');
          }, no + '行目：文の間にセミコロンを入れました', m.index);
      })(stmtJoin);
    }
  }

  if (!isCss && !isSql) {
    var stmtJoin2 = null, stmtJoin2Re = /(?<![\w$.])(\d+(?:\.\d+)?|[A-Za-z_$][\w$]*|[)\]"'])\s+([A-Za-z_$][\w$]*(?:\s*\.\s*[A-Za-z_$][\w$]*)*\s*(?:=[^=]|\())/g, stmtJoin2M;
    while ((stmtJoin2M = stmtJoin2Re.exec(masked))) {
      var head2 = /^([A-Za-z_$][\w$]*)/.exec(stmtJoin2M[2]);
      if (kwSet[stmtJoin2M[1]] || (head2 && kwSet[head2[1]] && !/^(System|console|document|window|Math|JSON|Object|Array|Number|String|Integer|Double)$/.test(head2[1]))) continue;
      if (gengoTypoParenDepthAt(masked, stmtJoin2M.index) !== 0) continue;
      var prefix2 = masked.slice(0, stmtJoin2M.index + stmtJoin2M[1].length);
      var tail2 = prefix2.slice(Math.max(prefix2.lastIndexOf(';'), prefix2.lastIndexOf('{')) + 1);
      if (tail2.indexOf('=') < 0 && !/^\s*[A-Za-z_$][\w$]*(?:\s*\.\s*[A-Za-z_$][\w$]*)*\s*\([^)]*\)\s*$/.test(prefix2)) continue;
      stmtJoin2 = stmtJoin2M;
      break;
    }
    var stmtJoin2Head = stmtJoin2 ? /^([A-Za-z_$][\w$]*)/.exec(stmtJoin2[2]) : null;
    if (stmtJoin2 && !kwSet[stmtJoin2[1]] && !(stmtJoin2Head && kwSet[stmtJoin2Head[1]] && !/^(System|console|document|window|Math|JSON|Object|Array|Number|String|Integer|Double)$/.test(stmtJoin2Head[1])) &&
        raw.indexOf('`') < 0 && gengoTypoParenDepthAt(masked, stmtJoin2.index) === 0 &&
        !/^\s*(if|while|for|else|do|switch|catch|return|case)\b/.test(masked) &&
        true) {
      (function (m) {
        push('err', 'typo-missing-semicolon',
          '文と文の間に区切りが抜けています',
          '1行に2つの文を書くときはセミコロン「;」で区切るか、行を分けます。「自動訂正」で「;」を入れます。',
          function (line, mline) {
            var re2 = /(?<![\w$.])(\d+(?:\.\d+)?|[A-Za-z_$][\w$]*|[)\]"'])\s+([A-Za-z_$][\w$]*(?:\s*\.\s*[A-Za-z_$][\w$]*)*\s*(?:=[^=]|\())/g, m2 = null, mm3;
            while ((mm3 = re2.exec(mline))) {
              var h3 = /^([A-Za-z_$][\w$]*)/.exec(mm3[2]);
              if (kwSet[mm3[1]] || (h3 && kwSet[h3[1]] && !/^(System|console|document|window|Math|JSON|Object|Array|Number|String|Integer|Double)$/.test(h3[1]))) continue;
              if (gengoTypoParenDepthAt(mline, mm3.index) !== 0) continue;
              m2 = mm3;
              break;
            }
            if (!m2) return line;
            var p = m2.index + m2[1].length;
            return line.slice(0, p) + '; ' + line.slice(p).replace(/^\s+/, '');
          }, no + '行目：文の間にセミコロンを入れました', m.index);
      })(stmtJoin2);
    }
  }

  /* --- 12. ヘッダーの閉じカッコ抜け：if (x > 0 { / def f(x: --- */
  var headParen = null;
  if (isPy) headParen = /^(\s*(?:def|if|elif|while|for|with|class)\b[^\n]*\([^)]*):\s*$/.exec(masked);
  else if (isC || isJava || isJs || isKt) {
    headParen = /^(\s*(?:if|while|for|switch|catch)\s*\([^)]*)\{\s*$/.exec(masked);
  }
  if (headParen && (masked.match(/\(/g) || []).length > (masked.match(/\)/g) || []).length) {
    push('err', 'typo-missing-close-paren',
      '閉じカッコ「)」が抜けています',
      '開いたカッコは同じ種類の閉じカッコで閉じます。「自動訂正」で付けられます。',
      function (line, mline) {
        var m2 = isPy ? /^(\s*(?:def|if|elif|while|for|with|class)\b[^\n]*\([^)]*):\s*$/.exec(mline)
          : /^(\s*(?:if|while|for|switch|catch)\s*\([^)]*)\{\s*$/.exec(mline);
        if (!m2) return line;
        var tail = isPy ? ':' : ' {';
        return m2[1].replace(/\s+$/, '') + ')' + tail;
      }, no + '行目：閉じカッコを付けました');
  }

  /* --- 13. バッククォートの取り違え --- */
  if ((isPy || isC || isJava || isKt || isSql) && /`[^`\n]*`/.test(raw) && masked.indexOf('`') >= 0) {
    var bq = isPy || isSql ? "'" : '"';
    (function (q) {
      push('err', 'typo-backtick',
        '文字列の囲みにバッククォート「`」を使っています',
        'この言語では文字列は ' + q + '…' + q + ' で囲みます。「自動訂正」で直せます。',
        function (line) { return line.replace(/`([^`\n]*)`/, q + '$1' + q); },
        no + '行目：文字列の囲みを ' + q + ' に直しました');
    })(bq);
  }
}

/* ---------- セグメント単位の誤字・脱字 ---------- */
function gengoTypoSegment(seg, scan, rawLines, actions, definedNames) {
  var lang = seg.lang;
  var maskedText = scan.lines.join('\n');
  function push(line, level, kind, title, hint, apply, log) {
    actions.push({ line: line, level: level, kind: kind, title: title, hint: hint,
      apply: apply || null, log: log || '', pos: -1, segStart: seg.startLine });
  }

  /* カッコの閉じ忘れ（全体）・余分な閉じカッコ */
  var stack = [], pair = { ')': '(', ']': '[', '}': '{' }, closeFor = { '(': ')', '[': ']', '{': '}' };
  var extra = null, mismatch = false;
  var lineOf = [];
  scan.lines.forEach(function (l, i) { for (var j = 0; j <= l.length; j++) lineOf.push(i); });
  for (var i = 0; i < maskedText.length; i++) {
    var c = maskedText[i];
    if ('([{'.indexOf(c) >= 0) stack.push({ c: c, idx: i });
    else if (')]}'.indexOf(c) >= 0) {
      if (stack.length && stack[stack.length - 1].c === pair[c]) stack.pop();
      else if (!stack.length && !extra) extra = { c: c, idx: i };
      else mismatch = true;
    }
  }
  if (!mismatch && !extra && stack.length && stack.length <= 6) {
    // 最後の空でない行の末尾に、足りない閉じカッコを付ける。
    // ただし { で終わるブロック開始だけの場合は、書きかけの可能性が高いので対象外。
    var lastIdx = rawLines.length - 1;
    while (lastIdx >= 0 && !rawLines[lastIdx].trim()) lastIdx--;
    var onlyBraces = stack.every(function (s) { return s.c === '{'; });
    if (lastIdx >= 0 && !(onlyBraces && lang !== 'css' && stack.length === 1 &&
        /^\s*(class|struct|enum|interface|namespace)\b/.test(scan.lines[lastIdx] || ''))) {
      var closers = stack.slice().reverse().map(function (s) { return closeFor[s.c]; }).join('');
      var indent = lang === 'python' ? '' : '';
      (function (li, cl) {
        push(seg.startLine + li, 'err', 'typo-bracket-unclosed',
          'カッコの閉じ忘れです（「' + cl + '」が足りません）',
          '開いたカッコは必ず閉じます。「自動訂正」で末尾に付けられます。付けた場所が違う場合は、手で正しい位置へ移してください。',
          function (line) {
            var t = line.replace(/\s+$/, '');
            if (t.slice(-cl.length) === cl) return line;
            return t + cl;
          },
          (seg.startLine + li) + '行目：閉じカッコ「' + cl + '」を付けました');
      })(lastIdx, closers);
    }
  } else if (!mismatch && extra && !stack.length) {
    var extraLine = lineOf[extra.idx] || 0;
    var lineStartIdx = maskedText.lastIndexOf('\n', extra.idx - 1) + 1;
    var extraCol = extra.idx - lineStartIdx;
    (function (li, col, ch) {
      push(seg.startLine + li, 'err', 'typo-bracket-extra',
        '閉じカッコ「' + ch + '」が1つ余分です',
        '対応する開きカッコがありません。「自動訂正」で取り除けます。',
        function (line) {
          if (line[col] === ch) return line.slice(0, col) + line.slice(col + 1);
          var t = line.replace(/\s+$/, '');
          if (t.slice(-1) === ch) return t.slice(0, -1);
          return line;
        },
        (seg.startLine + li) + '行目：余分な閉じカッコを取り除きました');
    })(extraLine, extraCol, extra.c);
  }

  /* C/Java の文末セミコロン抜け（次の行を見て判断） */
  if ((lang === 'c' || lang === 'java') &&
      !(lang === 'c' && /^\s*(CC|CFLAGS|LDFLAGS|all|\.PHONY)\b/m.test(maskedText))) {
    for (var li2 = 0; li2 < rawLines.length; li2++) {
      var ml = scan.lines[li2] || '';
      var t = ml.trim();
      if (!t || /[;{}:,+\-*\/%=<>&|!?.]$/.test(t)) continue;
      if (/^#/.test(t)) continue;
      if (/^(if|else|for|while|do|switch|case|default|class|struct|enum|interface|try|catch|finally|public|private|protected|static|abstract|synchronized)\b/.test(t) &&
          !/^(public|private|protected|static)\s+.*[=]/.test(t)) {
        // 宣言の修飾子で始まっても代入がある行は文として扱う（下で判定）
        if (!/^(public|private|protected|static|final)\s+[\w<>\[\]]+\s+\w+\s*=/.test(t)) continue;
      }
      var isStmt = /^(return\b.+|break|continue|throw\b.+)$/.test(t) ||
        /^[A-Za-z_][\w.\[\]]*\s*(\+\+|--)$/.test(t) ||
        /^(\+\+|--)\s*[A-Za-z_]/.test(t) ||
        /^[A-Za-z_][\w.]*\s*\([^;]*\)$/.test(t) ||
        /^[A-Za-z_][\w.\s]*\([^;]*\)$/.test(t) ||
        /^[A-Za-z_][\w.\[\]]*\s*[-+*\/%]?=[^=].+$/.test(t) ||
        /^(int|char|float|double|long|short|unsigned|signed|boolean|byte|String|var|final|const|static|public|private|protected)\b[^;]*[=]/.test(t) ||
        /^(int|char|float|double|long|short|unsigned|signed|boolean|byte|String)\s+\w+(\s*\[\s*\])?$/.test(t);
      if (!isStmt) continue;
      // enum { A = 1, B = 2 } の中はセミコロンを付けない
      var inEnum = false;
      for (var ej = li2; ej >= 0; ej--) {
        var el = scan.lines[ej] || '';
        if (/\benum\b/.test(el)) { inEnum = true; break; }
        if (/^\s*}/.test(el) && ej !== li2) break;
        if (/\b(class|struct|interface)\b/.test(el)) break;
      }
      if (inEnum && /^[A-Z][A-Z0-9_]*\s*(=\s*[^,]+)?,?$/.test(t)) continue;
      // 次の空でない行が { なら関数定義のヘッダーなので付けない
      var nextT = '';
      for (var nj = li2 + 1; nj < rawLines.length; nj++) {
        if ((scan.lines[nj] || '').trim()) { nextT = (scan.lines[nj] || '').trim(); break; }
      }
      if (nextT.charAt(0) === '{' || nextT.charAt(0) === '.') continue;
      // 行がカッコの途中（深さ>0）なら付けない
      var depth = 0;
      for (var dj = 0; dj <= li2; dj++) {
        var dl = scan.lines[dj] || '';
        for (var dk = 0; dk < dl.length; dk++) {
          if ('([{'.indexOf(dl[dk]) >= 0) depth++;
          else if (')]}'.indexOf(dl[dk]) >= 0) depth--;
        }
      }
      // { } の深さは文の中でも正なので、( [ の深さだけ数え直す
      var pdepth = 0;
      for (var pj = 0; pj <= li2; pj++) {
        var pl = scan.lines[pj] || '';
        for (var pk = 0; pk < pl.length; pk++) {
          if (pl[pk] === '(' || pl[pk] === '[') pdepth++;
          else if (pl[pk] === ')' || pl[pk] === ']') pdepth--;
        }
      }
      if (pdepth !== 0) continue;
      (function (idx) {
        push(seg.startLine + idx, 'err', 'typo-missing-semicolon',
          '文末のセミコロン「;」を忘れています',
          (lang === 'java' ? 'Java' : 'C言語') + 'では文の終わりにセミコロン「;」を書きます。「自動訂正」で付けられます。',
          function (line) {
            var tt = line.replace(/\s+$/, '');
            return /;$/.test(tt) ? line : tt + ';';
          },
          (seg.startLine + idx) + '行目：セミコロンを付けました');
      })(li2);
    }
  }

  /* CSS：宣言と宣言の間のセミコロン抜け（color: red width: 100px;） */
  if (lang === 'css') {
    var propAlt = GENGO_TYPO_CSS_PROPS.join('|');
    var cssSemiRe = new RegExp('([a-z-]+\\s*:\\s*[^;{}]+?)\\s+(' + propAlt + ')\\s*:', 'g');
    var cm3;
    while ((cm3 = cssSemiRe.exec(maskedText))) {
      // 値の中の単語（font-family の名前など）を誤判定しないよう、
      // 前の宣言の値にカンマが含まれる場合は対象外にする
      if (cm3[1].indexOf(',') >= 0) continue;
      var ln = maskedText.slice(0, cm3.index).split('\n').length - 1;
      (function (idx, prop) {
        push(seg.startLine + idx, 'err', 'typo-missing-semicolon',
          '宣言と宣言の間にセミコロン「;」が抜けています',
          'CSSの宣言は「プロパティ: 値;」で区切ります。「' + prop + '」の前に「;」が必要です。「自動訂正」で入れられます。',
          function (line, mline) {
            var re = new RegExp('(\\S)\\s+(' + prop + ')\\s*:');
            var m2 = re.exec(mline);
            if (!m2) return line;
            var p = m2.index + m2[1].length;
            return line.slice(0, p) + '; ' + line.slice(p).replace(/^\s+/, '');
          },
          (seg.startLine + idx) + '行目：「' + prop + '」の前にセミコロンを入れました');
      })(ln, cm3[2]);
      break;
    }
  }
}

/* ---------- HTMLのタグ・属性の誤字（Webモード） ---------- */
function gengoTypoHtml(code, actions) {
  var src = String(code || '');
  // script/style の中とコメントは対象外にするため、範囲を記録する
  var skip = [];
  var skipRe = /<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>|<!--[\s\S]*?-->/gi, sm;
  while ((sm = skipRe.exec(src))) skip.push([sm.index, sm.index + sm[0].length]);
  function inSkip(idx) {
    return skip.some(function (r) { return idx >= r[0] && idx < r[1]; });
  }
  function lineOfIdx(idx) { return src.slice(0, idx).split('\n').length; }
  var tagRe = /<\/?([A-Za-z][A-Za-z0-9-]*)((?:\s+[A-Za-z-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*\/?>/g, tm;
  var seen = {};
  while ((tm = tagRe.exec(src))) {
    if (inSkip(tm.index)) continue;
    var tag = tm[1].toLowerCase();
    var line = lineOfIdx(tm.index);
    if (GENGO_TYPO_HTML_TAGS.indexOf(tag) < 0 && tag.indexOf('-') < 0 && !seen['tag' + tag + line]) {
      var cand = gengoTypoCandidate(tag, GENGO_TYPO_HTML_TAGS);
      if (cand) {
        seen['tag' + tag + line] = 1;
        (function (from, to, ln) {
          actions.push({
            line: ln, level: 'err', kind: 'typo-html-tag',
            title: 'タグ名「' + from + '」は「' + to + '」のつづり間違いかもしれません',
            hint: 'HTMLのタグ名と一文字違いです。間違えたタグはブラウザに無視されます。「自動訂正」で直せます。',
            apply: function (line2) {
              return line2.replace(new RegExp('(<\\/?)' + from + '(?=[\\s/>])', 'gi'), '$1' + to);
            },
            log: ln + '行目：タグ名を「' + to + '」に直しました', pos: -1, htmlTypo: true
          });
        })(tag, cand, line);
      }
    }
    // 属性名の一文字違い
    var attrText = tm[2] || '';
    var attrRe = /\s+([A-Za-z-]+)(\s*=)/g, am;
    while ((am = attrRe.exec(attrText))) {
      var attr = am[1].toLowerCase();
      if (attr.length < 3 || GENGO_TYPO_HTML_ATTRS.indexOf(attr) >= 0 || attr.indexOf('data-') === 0 ||
          attr.indexOf('aria-') === 0 || seen['attr' + attr + line]) continue;
      var acand = gengoTypoCandidate(attr, GENGO_TYPO_HTML_ATTRS);
      if (!acand) continue;
      seen['attr' + attr + line] = 1;
      (function (from, to, ln) {
        actions.push({
          line: ln, level: 'err', kind: 'typo-html-attr',
          title: '属性名「' + from + '」は「' + to + '」のつづり間違いかもしれません',
          hint: 'HTMLの属性名と一文字違いです。間違えた属性は効きません。「自動訂正」で直せます。',
          apply: function (line2) {
            return line2.replace(new RegExp('(\\s)' + from + '(\\s*=)', 'i'), '$1' + to + '$2');
          },
          log: ln + '行目：属性名を「' + to + '」に直しました', pos: -1, htmlTypo: true
        });
      })(attr, acand, line);
    }
  }
}
