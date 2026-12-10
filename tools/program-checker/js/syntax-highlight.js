/* ================================================================
   シンタックスハイライト：Ver.20261128-08 で追加
   役割：プログラム系4モード（Python／C／Web／Kotlin）の編集枠で、
   単語の「意味」ごとに色を付けて表示します（本人の希望：「単語の
   意味合いで色変えられる？ それが無いとごちゃごちゃになる」）。

   【仕組み】
   ・入力欄（#editor）の文字はそのまま打てます。色分けが ON のときは
     CSS（.code-area.hl-on）で入力欄の文字色を透明にし、背後に重なって
     いる背景表示（#backdrop）の同じ文字を、色付きで見せます。
     キャレット（入力位置の棒）は入力欄側に残るので、編集の操作感は
     今までと変わりません。
   ・色付けは、既存の renderEditor（行番号・エラー行の背景色を描く処理）
     を包んで、その直後に「.line の中身を色付き HTML に差し替える」
     ことで行います。チェック・実行・補完などの処理には触りません。
   ・色分けで変えるのは文字の「色だけ」です。太字や斜体を使うと
     背景と入力欄で文字幅がずれて二重に見えるため、使いません
     （CSS 側の .tk-○○ のコメントも参照）。

   【色の分類】（CSS の .tk-○○ と対応）
     kw＝予約語／str＝文字列／com＝コメント／num＝数値／fn＝関数名／
     type＝型名／pre＝プリプロセッサ（C の #include 行）／
     tag＝HTMLタグ名／attr＝HTML属性名・CSSプロパティ名
     ''（無印）＝通常の文字

   【正確さの考え方】
   ・色付けは「字句解析（トークンへの切り分け）」で行います。文字列や
     コメントを先にひとかたまりとして切り取るので、その中にある
     if や for が予約語として誤って塗られることはありません。
   ・ただし本格的な文法解析ではないため、珍しい書き方では色の付け方が
     実態とずれることがあります（あくまで見た目の補助です）。
   ・コードが極端に大きいとき（20万文字超）は、入力が重くならないよう
     色付けを止めて単色表示に落とします。

   【設定とのつながり】
   ・ON／OFF は「⚙ 設定」のチェックボックスで切り替えます。設定値は
     設定用スクリプトが pychecker_settings に保存し、window.__gengoHl
     で受け渡します（このスクリプトは読むだけです）。
   ================================================================ */
(function () {
  'use strict';

  /* ---------- トークン（色の断片）を扱う小さな道具 ---------- */
  /* トークンは { t: 分類, s: 文字列 } の形。同じ分類が続くときは
     くっつけて、配列を短く保ちます */
  function pushTok(toks, type, text) {
    if (!text) return;
    var last = toks[toks.length - 1];
    if (last && last.t === type) last.s += text;
    else toks.push({ t: type, s: text });
  }
  /* 識別子（変数名・関数名など）の始まり・続きの文字かどうか。
     日本語などの文字（コード番号が大きい文字）も識別子側に倒します */
  function isIdStart(ch) {
    if (!ch) return false;
    return /[A-Za-z_$]/.test(ch) || ch.charCodeAt(0) > 127;
  }
  function isIdChar(ch) {
    if (!ch) return false;
    return /[A-Za-z0-9_$]/.test(ch) || ch.charCodeAt(0) > 127;
  }
  /* 数値の読み取り：0xFF、3.14、1e-3、100L、1_000 などをひとかたまりに
     します。戻り値は、読み終わった次の位置です */
  function scanNumber(code, i, toks) {
    var n = code.length, j = i;
    while (j < n) {
      var ch = code[j];
      if (/[0-9A-Za-z._]/.test(ch)) { j++; continue; }
      /* 指数表記（1e-3 など）の符号だけは数値の一部として取り込みます */
      if ((ch === '+' || ch === '-') && j > i && (code[j - 1] === 'e' || code[j - 1] === 'E')) { j++; continue; }
      break;
    }
    pushTok(toks, 'num', code.slice(i, j));
    return j;
  }
  /* 引用符で囲まれた部分の読み取り（文字列・文字リテラル・JS の
     テンプレート文字列で共用）。バックスラッシュのエスケープを
     読み飛ばし、閉じ引用符まで（multiLine でない場合は行末まで）を
     ひとかたまりにします */
  function scanQuoted(code, i, toks, quote, multiLine) {
    var n = code.length, j = i + 1;
    while (j < n) {
      var ch = code[j];
      if (ch === '\\') { j += 2; continue; }
      if (ch === quote) { j++; break; }
      if (ch === '\n' && !multiLine) break;
      j++;
    }
    pushTok(toks, 'str', code.slice(i, j));
    return j;
  }
  /* 単語の読み取りと分類（C 系の字句解析で共用）。
     予約語・型名・組み込みの表にあればその分類、無ければ「後ろに
     （空白を挟んで）( が来れば関数名」「頭が大文字なら型名」と
     みなします。読んだ単語は holder.word にも残します（JS の
     正規表現の判定で、直前の単語が必要なため） */
  function scanWord(code, i, toks, opt, holder) {
    var n = code.length, j = i;
    while (j < n && isIdChar(code[j])) j++;
    var word = code.slice(i, j);
    var type = '';
    if (opt.kw && opt.kw[word]) type = 'kw';
    else if (opt.type && opt.type[word]) type = 'type';
    else if (opt.builtin && opt.builtin[word]) type = 'fn';
    else {
      var k = j;
      while (k < n && (code[k] === ' ' || code[k] === '\t')) k++;
      if (code[k] === '(') type = 'fn';
      else if (/[A-Z]/.test(word.charAt(0))) type = 'type';
    }
    pushTok(toks, type, word);
    if (holder) { holder.word = word; holder.type = type; }
    return j;
  }

  /* ---------- C 系（C／Kotlin／JavaScript）の字句解析 ---------- */
  /* 言語ごとの違いは opt で渡します：
     kw／type／builtin … 単語の分類表
     preproc … 行頭の # から行末までをプリプロセッサとして塗る（C）
     nestBlock … ブロックコメントの入れ子を数える（Kotlin）
     rawStr … """...""" の生文字列に対応（Kotlin）
     tplStr … `...` のテンプレート文字列に対応（JavaScript）
     regex … 正規表現リテラルに対応（JavaScript） */
  function scanCStyle(code, opt) {
    var toks = [];
    var i = 0, n = code.length;
    var onlyWs = true;      // 行頭から空白しか出ていないか（# 行の判定用）
    var prevWord = '';      // 直前に読んだ単語（正規表現の判定用）
    var prevKind = 'start'; // 直前の断片の種類（start／word／val／op／nl）
    while (i < n) {
      var c = code[i];
      if (c === '\n') { pushTok(toks, '', '\n'); i++; onlyWs = true; prevKind = 'nl'; prevWord = ''; continue; }
      if (c === ' ' || c === '\t' || c === '\r') { pushTok(toks, '', c); i++; continue; }
      /* プリプロセッサ（C）：行頭（空白の後でも可）の # から行末まで */
      if (opt.preproc && c === '#' && onlyWs) {
        var e1 = code.indexOf('\n', i); if (e1 < 0) e1 = n;
        pushTok(toks, 'pre', code.slice(i, e1));
        i = e1; onlyWs = false; prevKind = 'val'; prevWord = '';
        continue;
      }
      onlyWs = false;
      /* 行コメント */
      if (c === '/' && code[i + 1] === '/') {
        var e2 = code.indexOf('\n', i); if (e2 < 0) e2 = n;
        pushTok(toks, 'com', code.slice(i, e2));
        i = e2;
        continue;   // コメントは「直前の単語」の判定に影響させません
      }
      /* ブロックコメント（Kotlin は入れ子を数えます） */
      if (c === '/' && code[i + 1] === '*') {
        var depth = 1, j = i + 2;
        while (j < n && depth > 0) {
          if (code[j] === '/' && code[j + 1] === '*') { if (opt.nestBlock) depth++; j += 2; }
          else if (code[j] === '*' && code[j + 1] === '/') { depth--; j += 2; }
          else j++;
        }
        pushTok(toks, 'com', code.slice(i, j));
        i = j;
        continue;
      }
      /* 生文字列（Kotlin の """..."""） */
      if (opt.rawStr && c === '"' && code[i + 1] === '"' && code[i + 2] === '"') {
        var e3 = code.indexOf('"""', i + 3); if (e3 < 0) e3 = n; else e3 += 3;
        pushTok(toks, 'str', code.slice(i, e3));
        i = e3; prevKind = 'val'; prevWord = '';
        continue;
      }
      /* 文字列・文字リテラル・テンプレート文字列 */
      if (c === '"') { i = scanQuoted(code, i, toks, '"', false); prevKind = 'val'; prevWord = ''; continue; }
      if (c === '\'' && opt.charLit) { i = scanQuoted(code, i, toks, '\'', false); prevKind = 'val'; prevWord = ''; continue; }
      if (c === '`' && opt.tplStr) { i = scanQuoted(code, i, toks, '`', true); prevKind = 'val'; prevWord = ''; continue; }
      /* 正規表現リテラル（JavaScript）：「/」が割り算ではなく正規表現の
         始まりになるのは、直前が演算子・開きカッコ・行頭・return などの
         ときだけです。その判定をしてから読み取ります */
      if (opt.regex && c === '/') {
        var canRe = prevKind === 'start' || prevKind === 'nl' || prevKind === 'op' ||
          (prevKind === 'word' && /^(return|typeof|case|in|of|new|delete|void)$/.test(prevWord));
        if (canRe) { i = scanRegex(code, i, toks); prevKind = 'val'; prevWord = ''; continue; }
      }
      /* 数値 */
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(code[i + 1] || ''))) {
        i = scanNumber(code, i, toks);
        prevKind = 'val'; prevWord = '';
        continue;
      }
      /* 単語 */
      if (isIdStart(c)) {
        var holder = {};
        i = scanWord(code, i, toks, opt, holder);
        prevKind = 'word'; prevWord = holder.word || '';
        continue;
      }
      /* それ以外の記号（1文字）。閉じカッコ類の後ろの「/」は割り算です */
      pushTok(toks, '', c);
      prevKind = (c === ')' || c === ']' || c === '}') ? 'val' : 'op';
      prevWord = '';
      i++;
    }
    return toks;
  }
  /* 正規表現リテラル本体の読み取り（JavaScript 用）。
     [ ] の中の「/」は終わりではないことと、エスケープに気をつけます */
  function scanRegex(code, i, toks) {
    var n = code.length, j = i + 1, inClass = false;
    while (j < n) {
      var ch = code[j];
      if (ch === '\\') { j += 2; continue; }
      if (ch === '\n') break;
      if (ch === '[') inClass = true;
      else if (ch === ']') inClass = false;
      else if (ch === '/' && !inClass) { j++; break; }
      j++;
    }
    while (j < n && /[a-z]/.test(code[j])) j++;   // 後ろのフラグ（g、i など）
    pushTok(toks, 'str', code.slice(i, j));
    return j;
  }

  /* ---------- 分類表 ---------- */
  function wordSet(list) {
    var o = {};
    list.split(' ').forEach(function (w) { if (w) o[w] = 1; });
    return o;
  }
  /* C：予約語と型名。H8 などの組込みでよく出る stdint 系の型も型名に
     入れてあります。printf などの関数名は「後ろに ( がある」ルールで
     関数名として塗られます */
  var C_KW = wordSet('auto break case const continue default do else enum extern for goto if inline register restrict return sizeof static struct switch typedef union volatile while signed unsigned _Bool _Complex _Imaginary');
  var C_TYPE = wordSet('void char short int long float double size_t ssize_t int8_t int16_t int32_t int64_t uint8_t uint16_t uint32_t uint64_t bool FILE time_t');
  /* Kotlin：予約語。Int や String などの型名は「頭が大文字」のルールで
     型名として塗られます */
  var KT_KW = wordSet('as break class continue do else false for fun if in interface is null object package return super this throw true try typealias typeof val var when while data sealed companion init constructor by lazy suspend inline crossinline noinline reified operator infix tailrec vararg const expect actual abstract final open override private protected public internal import get set out');
  /* Python：予約語と、よく使う組み込み関数（関数名の色にします） */
  var PY_KW = wordSet('False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case');
  var PY_BUILTIN = wordSet('print len range str int float bool list dict set tuple type input open enumerate zip map filter sum min max abs round sorted reversed repr format isinstance issubclass hasattr getattr setattr super object Exception ValueError TypeError IndexError KeyError');
  /* JavaScript（Web モードの <script> 内）：予約語 */
  var JS_KW = wordSet('break case catch class const continue debugger default delete do else export extends finally for function if import in instanceof new return super switch this throw try typeof var void while with yield let static await async of get set null undefined true false');

  var C_OPT = { kw: C_KW, type: C_TYPE, preproc: true, charLit: true };
  var KT_OPT = { kw: KT_KW, nestBlock: true, rawStr: true, charLit: true };
  var JS_OPT = { kw: JS_KW, charLit: true, tplStr: true, regex: true };

  /* ---------- Python の字句解析 ---------- */
  function scanPython(code) {
    var toks = [];
    var i = 0, n = code.length;
    while (i < n) {
      var c = code[i];
      if (c === '\n') { pushTok(toks, '', '\n'); i++; continue; }
      if (c === ' ' || c === '\t' || c === '\r') { pushTok(toks, '', c); i++; continue; }
      /* コメント（行末まで） */
      if (c === '#') {
        var e = code.indexOf('\n', i); if (e < 0) e = n;
        pushTok(toks, 'com', code.slice(i, e));
        i = e; continue;
      }
      /* 文字列（引用符から始まる場合） */
      if (c === '"' || c === '\'') { i = scanPyString(code, i, toks, ''); continue; }
      /* 数値 */
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(code[i + 1] || ''))) { i = scanNumber(code, i, toks); continue; }
      /* 単語（r"..." のような接頭辞つき文字列の判定もここで行います） */
      if (isIdStart(c)) {
        var j = i;
        while (j < n && isIdChar(code[j])) j++;
        var word = code.slice(i, j);
        if (/^(r|b|f|u|rb|br|rf|fr|bf|fb|ur|ru)$/i.test(word) && (code[j] === '"' || code[j] === '\'')) {
          i = scanPyString(code, j, toks, word);
          continue;
        }
        var type = '';
        if (PY_KW[word]) type = 'kw';
        else if (PY_BUILTIN[word]) type = 'fn';
        else {
          var k = j;
          while (k < n && (code[k] === ' ' || code[k] === '\t')) k++;
          if (code[k] === '(') type = 'fn';
          else if (/[A-Z]/.test(word.charAt(0))) type = 'type';
        }
        pushTok(toks, type, word);
        i = j; continue;
      }
      pushTok(toks, '', c); i++;
    }
    return toks;
  }
  /* Python の文字列の読み取り。三重引用符（""" や '''）にも対応し、
     複数行にまたがってもひとかたまりとして塗ります。prefix は
     r や f などの接頭辞で、色付け上は文字列の一部として含めます */
  function scanPyString(code, i, toks, prefix) {
    var n = code.length;
    var q = code[i];
    var triple = code[i + 1] === q && code[i + 2] === q;
    var j;
    if (triple) {
      j = i + 3;
      while (j < n) {
        if (code[j] === '\\') { j += 2; continue; }
        if (code[j] === q && code[j + 1] === q && code[j + 2] === q) { j += 3; break; }
        j++;
      }
    } else {
      j = i + 1;
      while (j < n) {
        var ch = code[j];
        if (ch === '\\') { j += 2; continue; }
        if (ch === q) { j++; break; }
        if (ch === '\n') break;
        j++;
      }
    }
    pushTok(toks, 'str', prefix + code.slice(i, j));
    return j;
  }

  /* ---------- CSS の字句解析（Web モードの <style> 内） ---------- */
  /* プロパティ名（color など）を属性の色、値の中の数値・色コードを
     数値の色にします。セレクタ部分は基本的に無印（通常の文字）です */
  function scanCSS(code) {
    var toks = [];
    var i = 0, n = code.length;
    var depth = 0;           // { } の深さ
    var expectProp = false;  // 宣言の先頭で、プロパティ名を待っている状態
    var inValue = false;     // プロパティの値を読んでいる状態
    while (i < n) {
      var c = code[i];
      if (c === '/' && code[i + 1] === '*') {
        var e = code.indexOf('*/', i + 2); if (e < 0) e = n; else e += 2;
        pushTok(toks, 'com', code.slice(i, e));
        i = e; continue;
      }
      if (c === '"' || c === '\'') { i = scanQuoted(code, i, toks, c, false); continue; }
      if (c === '{') { depth++; expectProp = depth > 0; inValue = false; pushTok(toks, '', c); i++; continue; }
      if (c === '}') { depth--; expectProp = false; inValue = false; pushTok(toks, '', c); i++; continue; }
      if (c === ';') { if (depth > 0) { expectProp = true; inValue = false; } pushTok(toks, '', c); i++; continue; }
      if (c === ':') { if (expectProp) { inValue = true; expectProp = false; } pushTok(toks, '', c); i++; continue; }
      /* @media などの @ ルール */
      if (c === '@' && isIdStart(code[i + 1])) {
        var j1 = i + 1;
        while (j1 < n && (isIdChar(code[j1]) || code[j1] === '-')) j1++;
        pushTok(toks, 'kw', code.slice(i, j1));
        i = j1; continue;
      }
      /* 値の中の色コード（#fff、#a31515 など） */
      if (c === '#' && inValue) {
        var j2 = i + 1;
        while (j2 < n && /[0-9A-Fa-f]/.test(code[j2])) j2++;
        if (j2 > i + 1) { pushTok(toks, 'num', code.slice(i, j2)); i = j2; continue; }
      }
      /* 数値（単位の px、%、em などまで含めます） */
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(code[i + 1] || ''))) {
        var j3 = i;
        while (j3 < n && /[0-9A-Za-z._%]/.test(code[j3])) j3++;
        pushTok(toks, 'num', code.slice(i, j3));
        i = j3; continue;
      }
      /* 単語（プロパティ名／値の中の関数名など） */
      if (isIdStart(c) || (c === '-' && isIdStart(code[i + 1]))) {
        var j4 = i;
        if (code[j4] === '-') j4++;
        while (j4 < n && (isIdChar(code[j4]) || code[j4] === '-')) j4++;
        var word = code.slice(i, j4);
        var type = '';
        if (expectProp) {
          /* プロパティ名かどうかは、後ろに（空白を挟んで）: があるかで判定 */
          var k = j4;
          while (k < n && (code[k] === ' ' || code[k] === '\t')) k++;
          if (code[k] === ':') type = 'attr';
        } else if (inValue && code[j4] === '(') type = 'fn';
        pushTok(toks, type, word);
        i = j4; continue;
      }
      pushTok(toks, '', c); i++;
    }
    return toks;
  }

  /* ---------- Web（HTML）の字句解析 ---------- */
  /* タグ名を tag、属性名を attr、属性値を str として塗ります。
     <style> の中身は CSS として、<script> の中身は JavaScript として、
     それぞれの字句解析に渡します */
  function scanWeb(code) {
    var toks = [];
    var lower = code.toLowerCase();
    var i = 0, n = code.length;
    var inner = null;   // 'css' | 'js' | null（タグの中身の言語）
    while (i < n) {
      if (inner) {
        /* 閉じタグの文字列は '</' + 名前 の形で組み立てます（タグの
           閉じ文字列をそのまま書くと、このスクリプト自体がそこで
           終わりと誤解されてしまうため。既存コードも同じ書き方です） */
        var closeTag = '</' + (inner === 'css' ? 'style' : 'script');
        var idx = lower.indexOf(closeTag, i);
        var end = idx < 0 ? n : idx;
        var chunk = code.slice(i, end);
        var sub = inner === 'css' ? scanCSS(chunk) : scanCStyle(chunk, JS_OPT);
        for (var s = 0; s < sub.length; s++) pushTok(toks, sub[s].t, sub[s].s);
        i = end;
        inner = null;
        continue;
      }
      var c = code[i];
      /* HTMLコメント（開始の記号は1文字ずつ比べて判定します。
         記号を文字列でそのまま書くと、HTML の解析で誤解されるため） */
      if (c === '<' && code[i + 1] === '!' && code[i + 2] === '-' && code[i + 3] === '-') {
        var e = code.indexOf('-->', i + 4); if (e < 0) e = n; else e += 3;
        pushTok(toks, 'com', code.slice(i, e));
        i = e; continue;
      }
      /* <!DOCTYPE ...> など */
      if (c === '<' && code[i + 1] === '!') {
        var e2 = code.indexOf('>', i); if (e2 < 0) e2 = n; else e2 += 1;
        pushTok(toks, 'pre', code.slice(i, e2));
        i = e2; continue;
      }
      /* タグ（<名前 ...> または </名前>） */
      var nx = code[i + 1] === '/' ? code[i + 2] : code[i + 1];
      if (c === '<' && nx && /[A-Za-z]/.test(nx)) {
        var res = scanTag(code, i, toks);
        i = res.next;
        if (res.opened === 'style') inner = 'css';
        else if (res.opened === 'script') inner = 'js';
        continue;
      }
      pushTok(toks, '', c); i++;
    }
    return toks;
  }
  /* 1つのタグ（< から > まで）の読み取り。タグ名・属性名・属性値を
     分類して塗ります。戻り値の opened は、閉じタグでなく自分で
     閉じてもいない開始タグのとき、そのタグ名（小文字）です */
  function scanTag(code, i, toks) {
    var n = code.length, j = i;
    pushTok(toks, '', '<'); j++;
    var closing = false;
    if (code[j] === '/') { pushTok(toks, '', '/'); j++; closing = true; }
    var nameStart = j;
    while (j < n && /[A-Za-z0-9-]/.test(code[j])) j++;
    var name = code.slice(nameStart, j);
    pushTok(toks, 'tag', name);
    var selfClose = false;
    var afterEq = false;   // 「=」の直後かどうか（属性値の判定用）
    while (j < n) {
      var c = code[j];
      if (c === '>') { pushTok(toks, '', '>'); j++; break; }
      if (c === '/' && code[j + 1] === '>') { pushTok(toks, '', '/>'); j += 2; selfClose = true; break; }
      if (c === ' ' || c === '\t' || c === '\n' || c === '\r') { pushTok(toks, '', c); j++; continue; }
      if (c === '=') { pushTok(toks, '', '='); j++; afterEq = true; continue; }
      if (c === '"' || c === '\'') { j = scanQuoted(code, j, toks, c, false); afterEq = false; continue; }
      var a0 = j;
      while (j < n && /[^\s=>\/]/.test(code[j])) j++;
      if (j === a0) { pushTok(toks, '', c); j++; continue; }   // 単独の / など
      pushTok(toks, afterEq ? 'str' : 'attr', code.slice(a0, j));
      afterEq = false;
    }
    return { next: j, opened: (!closing && !selfClose) ? name.toLowerCase() : null };
  }

  /* ---------- モード別の振り分け ---------- */
  function gengoHlTokenize(code, mode) {
    if (mode === 'c') return scanCStyle(code, C_OPT);
    if (mode === 'kotlin') return scanCStyle(code, KT_OPT);
    if (mode === 'python') return scanPython(code);
    if (mode === 'web') return scanWeb(code);
    return [{ t: '', s: code }];
  }
  /* トークン列を「行ごとの HTML」に組み立てます。複数行にまたがる
     文字列・コメントも、行ごとに分割して正しく塗り分けます。
     戻り値は、行の数だけの HTML 文字列の配列です */
  function gengoHlLinesHtml(code, mode) {
    var toks = gengoHlTokenize(code, mode);
    var lines = [''];
    for (var a = 0; a < toks.length; a++) {
      var parts = toks[a].s.split('\n');
      for (var b = 0; b < parts.length; b++) {
        if (b > 0) lines.push('');
        if (!parts[b]) continue;
        var html = esc(parts[b]);
        lines[lines.length - 1] += toks[a].t ? '<span class="tk-' + toks[a].t + '">' + html + '</span>' : html;
      }
    }
    return lines;
  }

  /* ---------- 背景表示への色付け ---------- */
  /* 色付けが要るかどうか（設定 ON かつプログラム系モード）を判定し、
     要るときは背景表示（#backdrop）の各行の中身を、色付き HTML に
     差し替えます。要らないときは hl-on を外して、従来の単色表示に
     戻します（行の中身は renderEditor が毎回作り直すので、差し替えは
     この関数が呼ばれた回だけで完結します） */
  var HL_MAX_CHARS = 200000;   // これより大きいコードでは色付けを止めます（入力を軽く保つため）
  function gengoHlPaint() {
    var area = document.querySelector('.code-area');
    var mode = window.__gengoMode;
    var on = window.__gengoHl !== false &&
      (mode === 'python' || mode === 'c' || mode === 'web' || mode === 'kotlin');
    var code = editor.value;
    if (on && code.length > HL_MAX_CHARS) on = false;
    if (!on) {
      if (area) area.classList.remove('hl-on');
      return;
    }
    var htmlLines;
    try {
      htmlLines = gengoHlLinesHtml(code, mode);
    } catch (e) {
      if (area) area.classList.remove('hl-on');
      return;
    }
    var lineEls = backdrop.querySelectorAll('.line');
    /* 行数が合わない場合は安全のため何もしません（通常は一致します） */
    if (lineEls.length !== htmlLines.length) {
      if (area) area.classList.remove('hl-on');
      return;
    }
    for (var i = 0; i < lineEls.length; i++) {
      lineEls[i].innerHTML = htmlLines[i] === '' ? ' ' : htmlLines[i];
    }
    if (area) area.classList.add('hl-on');
    /* 行の中身を差し替えた拍子に背景表示のスクロール位置が戻って
       しまうブラウザがあるため、最後に入力欄の位置へ合わせ直します
       （Ver.20261128-14。どのスクロール位置でも色分けの文字と入力欄の
       文字が重なるための仕上げ） */
    if (typeof syncScroll === 'function') syncScroll();
  }

  /* 既存の renderEditor を包み、描き直しのたびに色付けも行います。
     入力・チェック・モード切替のどれで描き直されても、色は今の
     モード・今の内容に合わせて付け直されます */
  var gengoHlOrigRender = renderEditor;
  renderEditor = function () {
    gengoHlOrigRender();
    gengoHlPaint();
  };

  /* 検証や将来の改修から使えるよう、表に出しておきます */
  window.gengoHlTokenize = gengoHlTokenize;
  window.gengoHlLinesHtml = gengoHlLinesHtml;
  window.gengoHlPaint = gengoHlPaint;

  /* 起動時：最初の1回を色付きで描き直します（設定側の復元で
     window.__gengoHl は設定済みです） */
  renderEditor();
})();
