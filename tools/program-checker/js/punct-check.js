/* ================================================================
   記号・見間違えやすい文字の共通チェック（Ver.20261210-12）
   ; : ' " , . 1 l | I 0 o O \ / () [] {} - _ = == < > など、
   よく間違える組み合わせを全言語（Python／C／Web／Kotlin）共通で
   検出し、診断と自動訂正を行います。
   文字列・コメントの中身は伏せ字にしてから判定するので、
   文字列やコメントの中の記号は誤検出しません。
   ================================================================ */
'use strict';

/* 文字列・コメントを空白に置き換えた行（長さは元のまま）と、
   行末で閉じていない引用符の情報を返します */
function gengoPunctScan(code, lang) {
  var src = String(code || '');
  var chars = src.split('');
  var unclosed = {}; /* 行番号(1始まり) -> 引用符 */
  var i = 0, line = 1, state = null; /* null|'line'|'block'|quote char|'triple'|'template' */
  var quoteStartLine = 0;
  function blank(j) { if (chars[j] !== '\n') chars[j] = ' '; }
  while (i < src.length) {
    var c = src[i], n = src[i + 1] || '';
    if (c === '\n') {
      if (state === 'line') state = null;
      else if (state === "'" || state === '"' || state === '＇' || state === '＂' || state === '“' || state === '‘') {
        unclosed[quoteStartLine] = state;
        state = null;
      }
      line++; i++; continue;
    }
    if (state === 'line') { blank(i); i++; continue; }
    if (state === 'block') {
      blank(i);
      if (c === '*' && n === '/') { blank(i + 1); i += 2; state = null; } else i++;
      continue;
    }
    if (state === 'triple' || state === 'template') {
      blank(i);
      if (c === '\\') { if (i + 1 < src.length) blank(i + 1); i += 2; continue; }
      if (state === 'triple' && src.substr(i, 3) === '"""') { blank(i + 1); blank(i + 2); i += 3; state = null; continue; }
      if (state === 'template' && c === '`') { chars[i] = '`'; i++; state = null; continue; }
      i++; continue;
    }
    if (state) { /* 文字列の中 */
      var closeMap = { "'": "'", '"': '"', '＇': '＇', '＂': '＂', '“': '”', '‘': '’' };
      if (c === '\\') { blank(i); if (i + 1 < src.length) blank(i + 1); i += 2; continue; }
      if (c === closeMap[state]) { i++; state = null; continue; }
      blank(i); i++; continue;
    }
    /* コード部分 */
    if (lang === 'python' && c === '#') { state = 'line'; blank(i); i++; continue; }
    if (lang !== 'python' && c === '/' && n === '/') { state = 'line'; blank(i); blank(i + 1); i += 2; continue; }
    if (lang !== 'python' && c === '/' && n === '*') { state = 'block'; blank(i); blank(i + 1); i += 2; continue; }
    if ((lang === 'python' || lang === 'kotlin') && src.substr(i, 3) === '"""') {
      state = 'triple'; i += 3; continue;
    }
    if (lang === 'web' && c === '`') { state = 'template'; i++; continue; }
    if (c === "'" || c === '"' || c === '＇' || c === '＂' || c === '“' || c === '‘') {
      state = c; quoteStartLine = line; i++; continue;
    }
    i++;
  }
  if (state && state !== 'line' && state !== 'block' && state !== 'triple' && state !== 'template') {
    unclosed[quoteStartLine] = state;
  }
  return { lines: chars.join('').split('\n'), unclosed: unclosed };
}

var GENGO_PUNCT_LABEL = { python: 'Python', c: 'C言語', web: 'Web', kotlin: 'Kotlin', css: 'CSS' };

/* 1行分の解析。actions に {line,level,kind,title,hint,apply,log} を積む */
function gengoPunctAnalyzeLine(raw, masked, no, lang, actions) {
  var t = masked.trim();
  if (!t) return;
  if (/^#\s*(include|define|pragma)\b/.test(t)) return;
  function push(level, kind, title, hint, apply, log) {
    actions.push({ line: no, level: level, kind: kind, title: title, hint: hint, apply: apply || null, log: log || '' });
  }
  var isPy = lang === 'python', isC = lang === 'c', isKt = lang === 'kotlin',
      isJs = lang === 'web', isCss = lang === 'css';

  /* ---- 全角・スマートな記号（; : , . ' " \ と 、。￥） ---- */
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
  /* 、と 。（日本語の句読点）がコード部分にある */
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
            if (rest && /[\w)\]]$/.test(prev)) out[j] = '.';       /* obj。method() */
            else out[j] = (isC || isJs) ? ';' : ' ';              /* 文末の。 */
          }
        }
        return out.join('').replace(/\s+$/, '');
      }, no + '行目：日本語の句読点を半角の記号に直しました');
  }

  /* ---- ; と : の取り違え ---- */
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
      masked.indexOf('?') < 0 && !/\{\s*$/.test(masked)) {
    push('err', 'punct-semicolon-colon',
      '文の終わりがコロン「:」になっています（セミコロン「;」の間違い）',
      (isC ? 'C言語' : 'JavaScript') + 'では文の終わりにセミコロン「;」を書きます。コロン「:」と見間違えやすいので注意しましょう。「自動訂正」で直せます。',
      function (line) { return line.replace(/:(\s*(\/\/.*)?)$/, ';$1'); },
      no + '行目：行末の「:」を「;」に直しました');
  }
  if (isKt && /:\s*$/.test(masked) && !/^\s*(val|var)\s+\w+\s*:\s*$/.test(masked)) {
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
  /* for の区切りがコロンになっている（C / JS） */
  if ((isC || isJs) && /\bfor\s*\([^)]*:[^)]*:[^)]*\)/.test(masked) && masked.indexOf(';') < 0) {
    push('err', 'punct-colon-semicolon',
      'for の区切りがコロン「:」になっています（セミコロン「;」の間違い）',
      'for (初期化; 条件; 更新) の区切りはセミコロン「;」です。「自動訂正」で直せます。',
      function (line) {
        return line.replace(/\bfor\s*\(([^)]*)\)/, function (all, inner) {
          return 'for (' + inner.replace(/:/g, ';') + ')';
        });
      }, no + '行目：for の区切りを「;」に直しました');
  }
  /* CSS：宣言の区切り取り違え */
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
  /* オブジェクトの中身がセミコロン区切り（JS） */
  if (isJs && /\{\s*[\w"']+\s*;\s*[^}]+\}/.test(masked) && masked.indexOf(':') < 0) {
    push('warn', 'punct-colon-semicolon',
      'オブジェクトの名前と値の間がセミコロン「;」かもしれません',
      'JavaScriptのオブジェクトは { 名前: 値 } のようにコロン「:」で区切ります。「自動訂正」で直せます。',
      function (line) { return line.replace(/(\{\s*[\w"']+)\s*;/, '$1:'); },
      no + '行目：オブジェクトの区切りを「:」に直しました');
  }

  /* ---- クォート ' " の取り違え ---- */
  var mm;
  if ((mm = raw.match(/"([^"\n]*)'(\s*[)\],;]?\s*)$/)) && (masked.match(/"/g) || []).length % 2 === 1) {
    push('err', 'punct-quote-mismatch',
      '文字列の囲みが「"」で始まって「\'」で終わっています',
      '文字列は同じ引用符で囲みます。始まりが「"」なら終わりも「"」、始まりが「\'」なら終わりも「\'」です。「自動訂正」で直せます。',
      function (line) { return line.replace(/'(\s*[)\],;]?\s*)$/, '"$1'); },
      no + '行目：文字列の終わりの引用符を「"」にそろえました');
  } else if ((mm = raw.match(/'([^'\n]*)"(\s*[)\],;]?\s*)$/)) && (masked.match(/'/g) || []).length % 2 === 1) {
    push('err', 'punct-quote-mismatch',
      '文字列の囲みが「\'」で始まって「"」で終わっています',
      '文字列は同じ引用符で囲みます。始まりが「\'」なら終わりも「\'」、始まりが「"」なら終わりも「"」です。「自動訂正」で直せます。',
      function (line) { return line.replace(/"(\s*[)\],;]?\s*)$/, "'$1"); },
      no + '行目：文字列の終わりの引用符を「\'」にそろえました');
  }
  /* 'it's' のようなアポストロフィ */
  if (isPy && /'[A-Za-z]+'[a-z]+(?: [^']*)?'/.test(raw)) {
    push('err', 'punct-quote-apostrophe',
      '文字列の中の「\'」で文字列が途中で終わっています',
      'it\'s のような「\'」を含む文字列は、全体を「"」で囲むと書けます。「自動訂正」で直せます。',
      function (line) {
        return line.replace(/'([A-Za-z]+'[a-z]+(?: [^']*)?)'/g, '"$1"');
      }, no + '行目：文字列の囲みを「"」に変えました');
  }
  /* C / Kotlin：文字と文字列の引用符取り違え */
  if ((isC || isKt) && /\bchar\b[^=]*=\s*"[^"\n]"\s*;?\s*$/.test(raw) ||
      (isKt && /:\s*Char\s*=\s*"[^"\n]"/.test(raw))) {
    push('err', 'punct-quote-char',
      '1文字を「"」で囲んでいます（「\'」の間違い）',
      '1文字（char / Char）は「\'a\'」のようにシングルクォートで囲みます。「"a"」は文字列です。「自動訂正」で直せます。',
      function (line) { return line.replace(/"([^"\n])"/, "'$1'"); },
      no + '行目：1文字の囲みを「\'」に直しました');
  }
  if ((isC && /\b(printf|scanf|puts|fprintf|sprintf)\s*\(\s*'[^'\n]{2,}'/.test(raw)) ||
      (isKt && /\bprintln\s*\(\s*'[^'\n]{2,}'/.test(raw))) {
    push('err', 'punct-quote-string',
      '文字列を「\'」で囲んでいます（「"」の間違い）',
      '文字列は「"..."」のようにダブルクォートで囲みます。「\'...\'」は1文字用です。「自動訂正」で直せます。',
      function (line) { return line.replace(/'([^'\n]{2,})'/, '"$1"'); },
      no + '行目：文字列の囲みを「"」に直しました');
  }

  /* ---- , と . の取り違え ---- */
  /* 小数点のカンマ（型付き宣言・代入の右辺が 数字,数字 だけ） */
  if ((isC && /^\s*(double|float)\s+\w+\s*=\s*\d+,\d+\s*;/.test(masked)) ||
      (isKt && /^\s*(val|var)\s+\w+\s*(?::\s*(Double|Float)\s*)?=\s*\d+,\d+\s*$/.test(masked)) ||
      (isJs && /^\s*(const|let|var)\s+\w+\s*=\s*\d+,\d+\s*;?\s*$/.test(masked))) {
    push('err', 'punct-decimal-comma',
      '小数点がカンマ「,」になっています（ピリオド「.」の間違い）',
      '小数は 3.14 のようにピリオド「.」で書きます。3,14 と書くと別の意味になります。「自動訂正」で直せます。',
      function (line) { return line.replace(/(\d+),(\d+)/, '$1.$2'); },
      no + '行目：小数点のカンマをピリオドに直しました');
  }
  /* 並びの区切りがピリオド（1. 2. 3 のように . の後に空白） */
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
  /* メソッド呼び出しがカンマ（obj,method()）は曖昧なので対象外 */

  /* ---- 1 / l / | / I、0 / o / O の見間違え ---- */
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
  /* 条件の中の単独 | / &（|| / && の間違いかもしれません） */
  if ((isC || isKt || isJs) && /^\s*(if|while)\s*\(/.test(masked) &&
      /[^|]\|[^|]/.test(masked) && masked.indexOf('||') < 0) {
    push('warn', 'punct-lookalike',
      '条件の中の「|」は「||」（または）の間違いかもしれません',
      '「または」は縦棒2本の「||」です。1本の「|」はビット演算という別の意味になります。',
      null, '');
  }
  /* 変数名が l / I / O の1文字（見間違えやすい） */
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
  /* l0 のような「エル＋数字」（10 の間違いかもしれません） */
  if (/(?<![\w.])l\d+\b/.test(masked) && /[=+\-*/(<,]/.test(masked)) {
    push('warn', 'punct-lookalike',
      '「l' + (masked.match(/(?<![\w.])l(\d+)\b/) || [])[1] + '」は数字の「1' + (masked.match(/(?<![\w.])l(\d+)\b/) || [])[1] + '」の間違いかもしれません',
      '小文字の「l」（エル）と数字の「1」は見間違えやすい文字です。数値のつもりなら「1」に直しましょう。変数名ならこのままで大丈夫です。',
      null, '');
  }

  /* ---- \ と / の取り違え ---- */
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

  /* ---- - と _ の取り違え（変数名の中のハイフン） ---- */
  var hyph = null;
  if (isPy) hyph = masked.match(/^\s*([A-Za-z_]\w*-[A-Za-z_]\w*)\s*=[^=]/);
  else if (isKt || isJs) hyph = masked.match(/^\s*(?:val|var|const|let)\s+([A-Za-z_]\w*-[A-Za-z_]\w*)\s*(?::[^=]+)?=/);
  else if (isC) hyph = masked.match(/^\s*(?:int|char|float|double|long|short|unsigned)\s+([A-Za-z_]\w*-[A-Za-z_]\w*)\s*[=;]/);
  if (hyph) {
    push('err', 'punct-hyphen',
      '変数名「' + hyph[1] + '」にハイフン「-」が入っています',
      '変数名にハイフン「-」は使えません（引き算と読まれます）。単語をつなぐときはアンダースコア「_」を使います。「自動訂正」で直せます。',
      function (line) {
        return line.replace(hyph[1], hyph[1].replace(/-/g, '_'));
      }, no + '行目：変数名の「-」を「_」に直しました');
  }

  /* ---- = と ==、< > の向き ---- */
  if ((isC || isJs) && /^\s*(if|while)\s*\(/.test(masked) &&
      /(^|[^=!<>+\-*\/%&|:])=([^=]|$)/.test(masked.replace(/^\s*(if|while)\s*\(/, ''))) {
    push('warn', 'punct-assign-cond',
      '条件の中で「=」を使っています（「==」の間違いかもしれません）',
      '「=」は値を入れる記号、「==」が「等しいかどうか調べる」記号です。比べたいときは「==」にしましょう。「自動訂正」で直せます。',
      function (line) {
        return line.replace(/(^\s*(?:if|while)\s*\([^=]*?)(^|[^=!<>+\-*\/%&|:])=([^=]|$)/, '$1$2==$3');
      }, no + '行目：条件の「=」を「==」に直しました');
  }
  var cmpFixes = [
    [/=</, '<=', '「=<」は「<=」（以下）の間違いです。小さい側を先に書きます。'],
    [/<>|><(?![=>])/, '!=', '「<>」は「!=」（等しくない）の間違いかもしれません。'],
    [/=!(?!=)/, '!=', '「=!」は「!=」（等しくない）の間違いです。'],
    [/==>/, '>=', '「==>」は「>=」（以上）の間違いかもしれません。']
  ];
  if (!isJs) cmpFixes.push([/=>/, '>=', '「=>」は「>=」（以上）の間違いかもしれません。大きい側を先に書きます。']);
  cmpFixes.forEach(function (cf) {
    if (cf[0].test(masked)) {
      push('err', 'punct-compare',
        '比較の記号の書き方が間違っています',
        cf[2] + '「自動訂正」で直せます。',
        function (line) { return line.replace(cf[0], cf[1]); },
        no + '行目：比較の記号を「' + cf[1] + '」に直しました');
    }
  });
  /* Pythonの ^（べき乗のつもりかもしれません） */
  if (isPy && /\d\s*\^\s*\d/.test(masked)) {
    push('warn', 'punct-caret',
      '「^」はべき乗ではありません',
      'Pythonでべき乗は「**」と書きます（例：2 ** 3）。「^」は排他的論理和という別の計算です。',
      null, '');
  }

  /* ---- カッコの種類の取り違え (] [) {) など ---- */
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

/* Webモード用：<script> / <style> の中だけを対象にする */
function gengoPunctWebSegments(code) {
  var src = String(code || '');
  if (!/<(script|style|html|body|div|p)[\s>]/i.test(src)) {
    var isCss = /^[.#]?[\w-]+\s*\{[^}]*[a-z-]+\s*:/ms.test(src) && !/\b(console|function|const|let|var)\b/.test(src);
    return [{ text: src, startLine: 1, lang: isCss ? 'css' : 'web' }];
  }
  var segs = [], re = /<(script|style)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi, m;
  while ((m = re.exec(src))) {
    var before = src.slice(0, m.index + m[0].indexOf(m[2]));
    segs.push({
      text: m[2],
      startLine: before.split('\n').length,
      lang: m[1].toLowerCase() === 'style' ? 'css' : 'web'
    });
  }
  return segs;
}

function gengoPunctAnalyze(code, lang) {
  var actions = [];
  var segments = lang === 'web'
    ? gengoPunctWebSegments(code)
    : [{ text: String(code || ''), startLine: 1, lang: lang }];
  segments.forEach(function (seg) {
    var scan = gengoPunctScan(seg.text, seg.lang === 'css' ? 'web' : seg.lang);
    var rawLines = seg.text.split('\n');
    rawLines.forEach(function (raw, idx) {
      gengoPunctAnalyzeLine(raw, scan.lines[idx] || '', seg.startLine + idx, seg.lang, actions);
    });
    /* 引用符の閉じ忘れ */
    Object.keys(scan.unclosed).forEach(function (lnStr) {
      var ln = Number(lnStr);
      var q = scan.unclosed[lnStr];
      var closeQ = { "'": "'", '"': '"', '＇': "'", '＂': '"', '“': '"', '‘': "'" }[q] || q;
      if (actions.some(function (a) { return a.line === seg.startLine + ln - 1 && a.kind.indexOf('punct-quote-') === 0; })) return;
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
  actions.sort(function (a, b) { return a.line - b.line; });
  return actions;
}

function gengoPunctIssues(code, lang) {
  return gengoPunctAnalyze(code, lang).map(function (a) {
    return { line: a.line, level: a.level, kind: a.kind, title: a.title, hint: a.hint };
  });
}

/* 自動訂正：検出したうち直せるものを適用する */
function gengoPunctFix(code, lang) {
  /* HTML文書では script / style の中だけを直し、本文には触らない */
  if (lang === 'web' && /<(script|style)\b/i.test(code)) {
    var allLog = [];
    var outHtml = String(code).replace(/<(script|style)\b([^>]*)>([\s\S]*?)<\/\1\s*>/gi,
      function (all, tag, attrs, content, offset, whole) {
        var segLang = tag.toLowerCase() === 'style' ? 'css' : 'web';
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
  var log = [], doneKindLine = {};
  /* 同じ行に複数ある場合は、後ろの行から適用して位置ずれを避ける。
     同じ行の中では検出順に適用し、masked は毎回作り直す */
  actions.forEach(function (a) {
    var key = a.kind + '@' + a.line;
    if (doneKindLine[key]) return;
    doneKindLine[key] = 1;
    var idx = a.line - 1;
    if (idx < 0 || idx >= lines.length) return;
    var segLang = lang === 'web' ? 'web' : lang;
    var maskedLine = gengoPunctScan(lines[idx], segLang).lines[0] || '';
    var after = a.apply(lines[idx], maskedLine);
    if (after !== lines[idx]) {
      lines[idx] = after;
      if (a.log && log.indexOf(a.log) < 0) log.push(a.log);
    }
  });
  return { code: lines.join('\n'), log: log };
}
