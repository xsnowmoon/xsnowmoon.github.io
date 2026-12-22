'use strict';
/* ===== 標準関数・組み込み名の上書き指摘（Ver.20261218-22） =====
 * def input(): のように標準と同じ名前で自作の関数・変数・クラスを作ると、
 * 名前重複エラーにはならず、後から作った方が有効になって標準の機能が隠れる。
 * その結果、標準のつもりで書いた呼び出しが自作側へ行き、引数の数が合わない
 * などのエラーになる。ここでは各言語でその形を見つけ、平易に説明する。
 * 文字列・コメントの中は gengoPunctScan のマスクで除外するので誤指摘しない。
 * 自動訂正は、自作側の名前を my_○○ などへ変え、自作側を指す呼び出しだけを
 * 合わせる。標準のつもりの呼び出し（引数の数が自作と合わないもの）は残す。
 * 判断が付かない形（値として渡している等）は自動では書き換えない。 */

var GENGO_BUILTIN_LABEL = {
  python: 'Python', c: 'C言語', web: 'Web（JavaScript）', kotlin: 'Kotlin',
  java: 'Java', javascript: 'JavaScript', sql: 'SQL', css: 'CSS'
};

function gengoBuiltinMap(pairs) {
  var m = {};
  pairs.forEach(function (p) { m[p[0]] = p[1]; });
  return m;
}

var GENGO_BUILTINS = {
  python: gengoBuiltinMap([
    ['print', '画面に表示する'], ['input', 'キーボードから文字列を受け取る'],
    ['len', '長さ・個数を数える'], ['list', 'リストを作る'], ['str', '文字列に変換する'],
    ['sum', '合計を求める'], ['int', '整数に変換する'], ['float', '小数に変換する'],
    ['bool', '真偽値に変換する'], ['dict', '辞書を作る'], ['set', '集合を作る'],
    ['tuple', 'タプルを作る'], ['range', '数の並びを作る'], ['type', '型を調べる'],
    ['id', 'オブジェクトの識別番号を返す'], ['open', 'ファイルを開く'],
    ['abs', '絶対値を求める'], ['min', '最小値を求める'], ['max', '最大値を求める'],
    ['sorted', '並べ替えたリストを返す'], ['reversed', '逆順にする'],
    ['enumerate', '番号付きで繰り返す'], ['zip', '複数の並びを組にする'],
    ['map', '各要素に関数を適用する'], ['filter', '条件に合う要素だけ残す'],
    ['round', '四捨五入（偶数丸め）する'], ['pow', 'べき乗を求める'],
    ['divmod', '商とあまりを求める'], ['chr', '文字コードから文字を作る'],
    ['ord', '文字の文字コードを返す'], ['hex', '16進数の文字列にする'],
    ['bin', '2進数の文字列にする'], ['oct', '8進数の文字列にする'],
    ['format', '書式を整える'], ['repr', '表現文字列を返す'],
    ['isinstance', '型が合うか調べる'], ['issubclass', 'サブクラスか調べる'],
    ['callable', '呼び出せるか調べる'], ['getattr', '属性を取り出す'],
    ['setattr', '属性を設定する'], ['hasattr', '属性があるか調べる'],
    ['delattr', '属性を消す'], ['iter', 'イテレータを作る'], ['next', '次の要素を取り出す'],
    ['all', '全部が真か調べる'], ['any', 'どれかが真か調べる'],
    ['eval', '文字列を式として実行する'], ['exec', '文字列をプログラムとして実行する'],
    ['compile', 'ソースをコンパイルする'], ['globals', '全体の名前一覧を返す'],
    ['locals', 'その場所の名前一覧を返す'], ['vars', '属性の辞書を返す'],
    ['dir', '属性の一覧を返す'], ['help', '説明を表示する'],
    ['hash', 'ハッシュ値を求める'], ['object', 'すべてのクラスの元'],
    ['super', '親クラスを指す'], ['property', 'プロパティを作る'],
    ['classmethod', 'クラスメソッドにする'], ['staticmethod', '静的メソッドにする'],
    ['slice', '切り取りの範囲を作る'], ['bytes', 'バイト列を作る'],
    ['bytearray', '変更できるバイト列を作る'], ['complex', '複素数を作る'],
    ['frozenset', '変更できない集合を作る'], ['memoryview', 'メモリの見え方を作る'],
    ['ascii', 'ASCII表現の文字列を返す'], ['breakpoint', 'デバッガに入る'],
    ['Exception', '例外の元になるクラス'], ['ValueError', '値がおかしいときの例外'],
    ['TypeError', '型が合わないときの例外'], ['KeyError', '辞書にキーがないときの例外'],
    ['IndexError', '添字が範囲外のときの例外'], ['NameError', '名前がないときの例外'],
    ['AttributeError', '属性がないときの例外'], ['RuntimeError', '実行時の例外'],
    ['OSError', 'OSまわりの例外'], ['IOError', '入出力の例外'],
    ['FileNotFoundError', 'ファイルがないときの例外'],
    ['ZeroDivisionError', '0で割ったときの例外'], ['StopIteration', '繰り返しの終わりの例外'],
    ['ImportError', '読み込みに失敗したときの例外'], ['SyntaxError', '文法の例外'],
    ['IndentationError', '字下げの例外'], ['KeyboardInterrupt', '中断の例外'],
    ['SystemExit', '終了の例外'], ['Warning', '警告の元になるクラス'],
    ['ModuleNotFoundError', 'モジュールが見つからないときの例外'], ['PermissionError', '権限が無くて開けないときの例外'],
    ['TimeoutError', '時間切れの例外'], ['RecursionError', '再帰が深すぎるときの例外'],
    ['UnicodeError', '文字コード変換の例外の元'],
    ['aiter', '非同期イテレータを作る'],
    ['anext', '非同期の次の要素を待つ'],
    ['__import__', 'importの裏側の関数'],
    ['NotImplemented', '演算を実装していないことを返す特別な値（真偽判定しない）'],
    ['Ellipsis', '省略を示す値（... と同じ）'],
    ['__debug__', '最適化なしで実行中ならTrue（assertと連動）'],
    ['quit', '対話画面を終了する（プログラムでは使わない）'],
    ['exit', '対話画面を終了する（プログラムでは使わない）'],
    ['copyright', '著作権の案内を表示する（対話画面用）'],
    ['credits', 'クレジットの案内を表示する（対話画面用）'],
    ['license', 'ライセンスの案内を表示する（対話画面用）'],
    ['BaseException', 'すべての例外のもと（ふつうは直接使わない）'],
    ['BaseExceptionGroup', '複数の例外をまとめたもの（BaseException含む）'],
    ['GeneratorExit', 'ジェネレータが閉じられたとき'],
    ['ArithmeticError', '算術エラーのもと'],
    ['FloatingPointError', '浮動小数点のエラー（現在はほぼ使われない）'],
    ['OverflowError', '数が大きすぎて表せないとき'],
    ['AssertionError', 'assertの条件が成り立たないとき'],
    ['BufferError', 'バッファ操作ができないとき'],
    ['EOFError', '入力が終わりに達したとき'],
    ['ExceptionGroup', '複数の例外をまとめたもの'],
    ['LookupError', 'キーや添字が見つからないエラーのもと'],
    ['MemoryError', 'メモリが足りないとき'],
    ['UnboundLocalError', '代入前のローカル変数を使ったとき'],
    ['BlockingIOError', '待たないと進めない入出力のとき'],
    ['ChildProcessError', '子プロセスの操作に失敗したとき'],
    ['ConnectionError', '接続関係のエラーのもと'],
    ['BrokenPipeError', '閉じられたパイプへ書いたとき'],
    ['ConnectionAbortedError', '接続が相手に中断されたとき'],
    ['ConnectionRefusedError', '接続を相手に拒否されたとき'],
    ['ConnectionResetError', '接続が相手にリセットされたとき'],
    ['FileExistsError', 'すでに有るファイルを作ろうとしたとき'],
    ['InterruptedError', 'システムコールが信号で中断されたとき'],
    ['IsADirectoryError', 'フォルダにファイル操作をしたとき'],
    ['NotADirectoryError', 'フォルダでない物にフォルダ操作をしたとき'],
    ['ProcessLookupError', '相手のプロセスが無いとき'],
    ['ReferenceError', '消えたオブジェクトへの弱参照を使ったとき'],
    ['NotImplementedError', 'まだ実装していないことを示す'],
    ['PythonFinalizationError', 'Python終了処理中に操作が止められたとき（3.13〜）'],
    ['StopAsyncIteration', '非同期の繰り返しが終わった合図'],
    ['TabError', 'タブと空白の字下げが混ざったとき'],
    ['SystemError', 'インタープリタ内部のエラー'],
    ['UnicodeDecodeError', '文字コードの読み取りに失敗したとき'],
    ['UnicodeEncodeError', '文字コードへの変換に失敗したとき'],
    ['UnicodeTranslateError', '文字の変換に失敗したとき'],
    ['BytesWarning', 'bytes／bytearray関係の警告'],
    ['DeprecationWarning', '将来なくなる機能への警告'],
    ['EncodingWarning', '文字コード指定なしへの警告'],
    ['FutureWarning', '将来の変更を知らせる警告'],
    ['ImportWarning', '読み込み関係の警告'],
    ['PendingDeprecationWarning', '将来非推奨になる見込みの警告'],
    ['ResourceWarning', '閉じ忘れなどの資源の警告'],
    ['RuntimeWarning', '実行時の疑わしい動作への警告'],
    ['SyntaxWarning', '疑わしい文法への警告'],
    ['UnicodeWarning', 'Unicode関係の警告'],
    ['UserWarning', '利用者コードからの警告'],
    ['EnvironmentError', 'OSErrorの別名（互換用）'],
    ['WindowsError', 'OSErrorの別名（Windowsのみ・互換用）']
  ]),
  c: gengoBuiltinMap([
    ['printf', '書式付きで画面に表示する'], ['scanf', 'キーボードから読み込む'],
    ['fprintf', 'ファイルなどへ書式付きで書く'], ['sprintf', '文字列へ書式付きで書く'],
    ['snprintf', '長さを限って文字列へ書く'], ['puts', '文字列を表示して改行する'],
    ['putchar', '1文字を表示する'], ['getchar', '1文字を読み込む'],
    ['fgets', '1行を読み込む'], ['fputs', '文字列をファイルへ書く'],
    ['fopen', 'ファイルを開く'], ['fclose', 'ファイルを閉じる'],
    ['fread', 'ファイルから読み込む'], ['fwrite', 'ファイルへ書き込む'],
    ['malloc', 'メモリを確保する'], ['calloc', '0で初期化してメモリを確保する'],
    ['realloc', '確保したメモリの大きさを変える'], ['free', '確保したメモリを返す'],
    ['exit', 'プログラムを終了する'], ['abort', '異常終了する'],
    ['atoi', '文字列を整数に変換する'], ['atof', '文字列を小数に変換する'],
    ['abs', '絶対値を求める'], ['labs', 'longの絶対値を求める'],
    ['sqrt', '平方根を求める'], ['pow', 'べき乗を求める'],
    ['sin', 'サインを求める'], ['cos', 'コサインを求める'], ['tan', 'タンジェントを求める'],
    ['log', '自然対数を求める'], ['exp', '指数関数を求める'],
    ['floor', '切り捨てる'], ['ceil', '切り上げる'], ['round', '四捨五入する'],
    ['strlen', '文字列の長さを数える'], ['strcpy', '文字列をコピーする'],
    ['strncpy', '長さを限って文字列をコピーする'], ['strcat', '文字列をつなぐ'],
    ['strcmp', '文字列を比べる'], ['strncmp', '長さを限って文字列を比べる'],
    ['strchr', '文字を探す'], ['strstr', '部分文字列を探す'],
    ['memcpy', 'メモリをコピーする'], ['memset', 'メモリを同じ値で埋める'],
    ['memcmp', 'メモリを比べる'], ['time', '現在の時刻を返す'],
    ['clock', '処理時間を返す'], ['rand', '乱数を返す'], ['srand', '乱数の種を設定する'],
    ['qsort', '並べ替える'], ['bsearch', '二分探索する'],
    ['system', 'コマンドを実行する'], ['remove', 'ファイルを消す'],
    ['rename', 'ファイル名を変える'], ['isalpha', '英字か調べる'],
    ['isdigit', '数字か調べる'], ['tolower', '小文字にする'], ['toupper', '大文字にする'],
    ['perror', 'エラーの説明を表示する'], ['gets', '1行を読み込む（危険なため非推奨）']
  ]),
  javascript: gengoBuiltinMap([
    ['alert', '小さな窓で知らせる'], ['confirm', '確認の窓を出す'],
    ['prompt', '入力の窓を出す'], ['parseInt', '文字列を整数に変換する'],
    ['parseFloat', '文字列を小数に変換する'], ['isNaN', '数値でないか調べる'],
    ['isFinite', '有限の数か調べる'], ['encodeURIComponent', 'URL用に文字を変換する'],
    ['decodeURIComponent', 'URL用の文字を戻す'], ['setTimeout', '時間をおいて実行する'],
    ['setInterval', '間隔をあけて繰り返す'], ['clearTimeout', '予約した実行を取り消す'],
    ['clearInterval', '繰り返しを止める'], ['fetch', 'ネットからデータを取る'],
    ['console', 'コンソール（表示・記録の道具）'], ['document', 'ページ全体を扱う'],
    ['window', 'ブラウザの窓を扱う'], ['navigator', 'ブラウザの情報'],
    ['localStorage', 'ブラウザに保存する場所'], ['sessionStorage', 'タブの間だけ保存する場所'],
    ['Math', '数学の道具'], ['JSON', 'JSON形式との変換'],
    ['Promise', '非同期の結果の約束'], ['Map', '対応表（キーと値）'],
    ['Set', '重ならない集まり'], ['WeakMap', '弱い参照の対応表'],
    ['WeakSet', '弱い参照の集まり'], ['Symbol', '一意な印を作る'],
    ['BigInt', '大きな整数'], ['Array', '配列'], ['Object', 'オブジェクト'],
    ['String', '文字列への変換・文字列の型'], ['Number', '数値への変換・数値の型'],
    ['Boolean', '真偽値への変換・真偽値の型'], ['Date', '日付と時刻'],
    ['RegExp', '正規表現'], ['Error', 'エラーの元になる型'],
    ['TypeError', '型が合わないときのエラー'], ['RangeError', '範囲外のときのエラー'],
    ['SyntaxError', '文法のエラー'], ['ReferenceError', '名前がないときのエラー'],
    ['eval', '文字列をプログラムとして実行する'], ['Function', '関数を作る型'],
    ['globalThis', '全体を指す名前'], ['undefined', '値が無いことを表す'],
    ['NaN', '数値でないことを表す'], ['Infinity', '無限大を表す']
  ]),
  kotlin: gengoBuiltinMap([
    ['println', '画面に表示して改行する'], ['print', '画面に表示する'],
    ['readLine', '1行を読み込む'], ['readln', '1行を読み込む'],
    ['readlnOrNull', '1行を読み込む（終わりならnull）'],
    ['listOf', 'リストを作る'], ['mutableListOf', '変更できるリストを作る'],
    ['setOf', '集合を作る'], ['mutableSetOf', '変更できる集合を作る'],
    ['mapOf', '対応表を作る'], ['mutableMapOf', '変更できる対応表を作る'],
    ['arrayOf', '配列を作る'], ['intArrayOf', '整数の配列を作る'],
    ['emptyList', '空のリストを返す'], ['emptyMap', '空の対応表を返す'],
    ['emptySet', '空の集合を返す'], ['maxOf', '最大値を求める'],
    ['minOf', '最小値を求める'], ['require', '条件が違えば例外にする'],
    ['check', '状態が違えば例外にする'], ['error', '例外を投げる'],
    ['TODO', '未実装であることを示す'], ['repeat', '回数を決めて繰り返す'],
    ['runCatching', '例外を結果として受け取る'], ['lazy', '必要になってから作る'],
    ['String', '文字列の型'], ['Int', '整数の型'], ['Long', '大きな整数の型'],
    ['Double', '小数の型'], ['Float', '小数の型'], ['Boolean', '真偽値の型'],
    ['Char', '文字の型'], ['List', 'リストの型'], ['Map', '対応表の型'],
    ['Set', '集合の型'], ['Pair', '2つの組の型'], ['Triple', '3つの組の型'],
    ['Unit', '戻り値が無いことを表す型'], ['Any', 'すべての型の元'],
    ['Nothing', '値が返らないことを表す型'], ['Array', '配列の型']
  ]),
  java: gengoBuiltinMap([
    ['String', '文字列のクラス'], ['Math', '数学の道具のクラス'],
    ['System', '入出力や環境を扱うクラス'], ['Object', 'すべてのクラスの元'],
    ['Integer', '整数を包むクラス'], ['Long', '大きな整数を包むクラス'],
    ['Double', '小数を包むクラス'], ['Float', '小数を包むクラス'],
    ['Boolean', '真偽値を包むクラス'], ['Character', '文字を包むクラス'],
    ['Byte', '小さな整数を包むクラス'], ['Short', '小さな整数を包むクラス'],
    ['Number', '数値クラスの元'], ['StringBuilder', '文字列を組み立てるクラス'],
    ['StringBuffer', '文字列を組み立てるクラス'], ['Thread', 'スレッドのクラス'],
    ['Runnable', '実行できる処理の約束'], ['Exception', '例外の元になるクラス'],
    ['RuntimeException', '実行時例外の元になるクラス'], ['Error', '重大なエラーの元'],
    ['Class', 'クラスそのものを表す型'], ['Enum', '列挙型の元'],
    ['Scanner', '入力を読み取るクラス'], ['Arrays', '配列の道具のクラス'],
    ['Collections', '集まりの道具のクラス'], ['List', 'リストの約束'],
    ['Map', '対応表の約束'], ['Set', '集合の約束'],
    ['Optional', '値があるか分からない入れ物'], ['Objects', 'オブジェクトの道具のクラス'],
    ['Comparable', '比べられることの約束'], ['Iterable', '繰り返せることの約束']
  ]),
  sql: gengoBuiltinMap([
    ['count', '件数を数える'], ['sum', '合計を求める'], ['avg', '平均を求める'],
    ['max', '最大値を求める'], ['min', '最小値を求める'],
    ['coalesce', 'NULLでない最初の値を返す'], ['nullif', '同じならNULLを返す'],
    ['cast', '型を変換する'], ['substr', '部分文字列を取り出す'],
    ['substring', '部分文字列を取り出す'], ['length', '長さを数える'],
    ['upper', '大文字にする'], ['lower', '小文字にする'],
    ['trim', '前後の空白を取る'], ['abs', '絶対値を求める'],
    ['round', '四捨五入する'], ['now', '現在の日時を返す'],
    ['user', '予約された名前'], ['order', '予約された言葉'],
    ['group', '予約された言葉'], ['select', '予約された言葉'],
    ['table', '予約された言葉'], ['index', '予約された言葉']
  ]),
  css: gengoBuiltinMap([
    ['none', '「無い」ことを表すキーワード'], ['initial', '初期値を表すキーワード'],
    ['inherit', '親から引き継ぐことを表すキーワード'],
    ['unset', '設定を無かったことにするキーワード'],
    ['revert', '元に戻すことを表すキーワード'], ['default', '既定を表すキーワード'],
    ['auto', '自動を表すキーワード'], ['normal', '通常を表すキーワード']
  ])
};
GENGO_BUILTINS.web = GENGO_BUILTINS.javascript;

function gengoBuiltinMask(code, lang) {
  var scanLang = lang === 'javascript' || lang === 'web' ? 'web'
    : lang === 'java' ? 'c' : lang;
  if (lang === 'sql') {
    var chars = String(code || '').split('');
    var i = 0, state = null;
    while (i < chars.length) {
      var c = chars[i], n = chars[i + 1] || '';
      if (state === 'line') {
        if (c === '\n') state = null; else chars[i] = ' ';
        i++; continue;
      }
      if (state === 'block') {
        if (c !== '\n') chars[i] = ' ';
        if (c === '*' && n === '/') { chars[i + 1] = ' '; i += 2; state = null; } else i++;
        continue;
      }
      if (state) {
        if (c !== '\n') chars[i] = ' ';
        if (c === state) {
          if (n === state) { chars[i + 1] = ' '; i += 2; continue; }
          state = null;
        }
        i++; continue;
      }
      if (c === '-' && n === '-') { state = 'line'; chars[i] = ' '; chars[i + 1] = ' '; i += 2; continue; }
      if (c === '/' && n === '*') { state = 'block'; chars[i] = ' '; chars[i + 1] = ' '; i += 2; continue; }
      if (c === "'" || c === '"' || c === '`') { state = c; chars[i] = ' '; i++; continue; }
      i++;
    }
    return chars.join('');
  }
  if (typeof gengoPunctScan === 'function') {
    return gengoPunctScan(code, scanLang).lines.join('\n');
  }
  return String(code || '');
}

function gengoBuiltinLineOf(text, idx) {
  var line = 1;
  for (var i = 0; i < idx && i < text.length; i++) if (text[i] === '\n') line++;
  return line;
}
function gengoBuiltinDepthAt(masked, idx) {
  var depth = 0;
  for (var i = 0; i < idx; i++) {
    if (masked[i] === '{') depth++;
    else if (masked[i] === '}') depth = Math.max(0, depth - 1);
  }
  return depth;
}
function gengoBuiltinSplitTop(text) {
  var parts = [], depth = 0, start = 0;
  for (var i = 0; i < text.length; i++) {
    var c = text[i];
    if ('([{'.indexOf(c) >= 0) depth++;
    else if (')]}'.indexOf(c) >= 0) depth--;
    else if (c === ',' && depth === 0) { parts.push(text.slice(start, i)); start = i + 1; }
  }
  parts.push(text.slice(start));
  return parts;
}
function gengoBuiltinParenContent(masked, openIdx) {
  var depth = 0;
  for (var i = openIdx; i < masked.length; i++) {
    if (masked[i] === '(') depth++;
    else if (masked[i] === ')') {
      depth--;
      if (depth === 0) return { text: masked.slice(openIdx + 1, i), end: i };
    }
  }
  return { text: masked.slice(openIdx + 1), end: masked.length };
}
function gengoBuiltinParams(masked, nameEnd, lang) {
  var i = nameEnd;
  while (i < masked.length && /\s/.test(masked[i])) i++;
  if (masked[i] !== '(') return null;
  var content = gengoBuiltinParenContent(masked, i);
  var raw = content.text.trim();
  var info = { min: 0, max: 0, varargs: false, names: {}, open: i, end: content.end };
  if (!raw || (lang === 'c' && raw === 'void')) return info;
  var parts = gengoBuiltinSplitTop(content.text).filter(function (p) { return p.trim(); });
  parts.forEach(function (part) {
    var t = part.trim();
    if (t === '/' || t === '*') return;
    info.max++;
    var isVar = /^\*\*?/.test(t) || /\.\.\./.test(t) || /\bvararg\b/.test(t);
    if (isVar) info.varargs = true;
    var hasDefault = false;
    var depth = 0;
    for (var j = 0; j < t.length; j++) {
      if ('([{'.indexOf(t[j]) >= 0) depth++;
      else if (')]}'.indexOf(t[j]) >= 0) depth--;
      else if (t[j] === '=' && depth === 0 && t[j + 1] !== '=') hasDefault = true;
    }
    if (!hasDefault && !isVar) info.min++;
    var nm = t.replace(/^\*\*?/, '').match(/^([A-Za-z_$][\w$]*)/);
    if (nm) info.names[nm[1]] = true;
    if (lang === 'kotlin' || lang === 'java' || lang === 'c') {
      var ids = t.match(/[A-Za-z_$][\w$]*/g) || [];
      if (ids.length) info.names[ids[ids.length - 1]] = true;
    }
  });
  return info;
}
function gengoBuiltinCallArgs(masked, openIdx) {
  var content = gengoBuiltinParenContent(masked, openIdx);
  var raw = content.text.trim();
  if (!raw) return { count: 0, positional: 0, kwargs: [] };
  var parts = gengoBuiltinSplitTop(content.text).filter(function (p) { return p.trim(); });
  var kwargs = [], positional = 0;
  parts.forEach(function (part) {
    var m = part.trim().match(/^([A-Za-z_$][\w$]*)\s*=(?!=)/);
    if (m) kwargs.push(m[1]); else positional++;
  });
  return { count: parts.length, positional: positional, kwargs: kwargs };
}
function gengoBuiltinCallCompatible(def, call) {
  if (!def.params) return false;
  if (def.params.varargs) {
    return call.positional >= def.params.min;
  }
  if (call.positional < def.params.min || call.positional > def.params.max) return false;
  for (var i = 0; i < call.kwargs.length; i++) {
    if (!def.params.names[call.kwargs[i]]) return false;
  }
  return true;
}

function gengoBuiltinDefs(code, lang) {
  var masked = gengoBuiltinMask(code, lang);
  var table = GENGO_BUILTINS[lang] || {};
  var defs = [];
  function add(name, index, kind, opts) {
    opts = opts || {};
    if (!table[name]) return;
    var key = name + '@' + index;
    if (defs.some(function (d) { return d.key === key; })) return;
    var params = opts.params !== undefined ? opts.params
      : (kind === 'func' ? gengoBuiltinParams(masked, index + name.length, lang) : null);
    defs.push({
      key: key, name: name, index: index, kind: kind, params: params,
      line: gengoBuiltinLineOf(masked, index),
      top: !!opts.top, noAuto: !!opts.noAuto, desc: table[name]
    });
  }
  var m;
  if (lang === 'python') {
    var lines = masked.split('\n');
    var offset = 0;
    var classStack = []; // {indent}
    lines.forEach(function (ln) {
      var indent = (ln.match(/^[ ]*/) || [''])[0].length +
        ((ln.match(/^\t*/) || [''])[0].length * 4);
      while (classStack.length && ln.trim() && indent <= classStack[classStack.length - 1]) {
        classStack.pop();
      }
      var inClass = classStack.length > 0;
      var dm = ln.match(/^([ \t]*)(?:async[ \t]+)?(def|class)[ \t]+([A-Za-z_]\w*)/);
      if (dm) {
        var nameIdx = offset + ln.indexOf(dm[3], dm[1].length);
        if (!(dm[2] === 'def' && inClass)) {
          add(dm[3], nameIdx, dm[2] === 'def' ? 'func' : 'class', { top: indent === 0 });
        }
        if (dm[2] === 'class') classStack.push(indent);
      }
      var am;
      if ((am = ln.match(/^([ \t]*)([A-Za-z_]\w*)[ \t]*(?::[^=]+)?=(?![=])/)) && !inClass) {
        var rhs = ln.slice(ln.indexOf('=', am[1].length + am[2].length) + 1).trim();
        var lambdaParams = null;
        var lm = rhs.match(/^lambda[ \t]*([^:]*):/);
        if (lm) {
          var lp = lm[1].trim();
          var lparts = lp ? gengoBuiltinSplitTop(lp).filter(function (x) { return x.trim(); }) : [];
          lambdaParams = { min: 0, max: 0, varargs: false, names: {}, open: -1, end: -1 };
          lparts.forEach(function (part) {
            var t = part.trim();
            lambdaParams.max++;
            if (/^\*\*?/.test(t)) lambdaParams.varargs = true;
            else if (t.indexOf('=') < 0) lambdaParams.min++;
            var nm = t.replace(/^\*\*?/, '').match(/^([A-Za-z_]\w*)/);
            if (nm) lambdaParams.names[nm[1]] = true;
          });
        }
        add(am[2], offset + am[1].length, lm ? 'func' : 'var',
          { top: indent === 0, params: lambdaParams });
      } else if ((am = ln.match(/^([ \t]*)([A-Za-z_]\w*)[ \t]*(?:\+=|-=|\*=|\/=|%=)/)) && !inClass) {
        add(am[2], offset + am[1].length, 'var', { top: indent === 0 });
      }
      var fm = ln.match(/^([ \t]*)for[ \t]+([A-Za-z_]\w*)[ \t]+in\b/);
      if (fm && !inClass) add(fm[2], offset + ln.indexOf(fm[2]), 'var', { top: indent === 0 });
      var wm = ln.match(/\bas[ \t]+([A-Za-z_]\w*)/);
      if (wm && /^\s*(with|except|import|from)\b/.test(ln)) {
        add(wm[1], offset + ln.indexOf(wm[1], wm.index), 'import',
          { top: indent === 0, noAuto: true });
      }
      var im = ln.match(/^([ \t]*)from[ \t]+[\w.]+[ \t]+import[ \t]+(.+)$/);
      if (im && !/\bas\b/.test(im[2])) {
        im[2].replace(/[()]/g, ' ').split(',').forEach(function (part) {
          var nm = part.trim().match(/^([A-Za-z_]\w*)$/);
          if (nm) add(nm[1], offset + ln.indexOf(nm[1], ln.indexOf('import')),
            'import', { top: indent === 0, noAuto: true });
        });
      }
      offset += ln.length + 1;
    });
  } else if (lang === 'javascript' || lang === 'web') {
    var reFn = /\bfunction[ \t]*\*?[ \t]*([A-Za-z_$][\w$]*)[ \t]*\(/g;
    while ((m = reFn.exec(masked))) {
      add(m[1], m.index + m[0].indexOf(m[1]), 'func',
        { top: gengoBuiltinDepthAt(masked, m.index) === 0 });
    }
    var reCls = /\bclass[ \t]+([A-Za-z_$][\w$]*)/g;
    while ((m = reCls.exec(masked))) {
      add(m[1], m.index + m[0].indexOf(m[1]), 'class',
        { top: gengoBuiltinDepthAt(masked, m.index) === 0 });
    }
    var reVar = /\b(?:const|let|var)[ \t]+([A-Za-z_$][\w$]*)[ \t]*(=|;|,|\bof\b|\bin\b)/g;
    while ((m = reVar.exec(masked))) {
      var rest = masked.slice(m.index + m[0].length, m.index + m[0].length + 30).trim();
      var isFn = m[2] === '=' && (/^(?:async[ \t]*)?function\b/.test(rest) ||
        /^(?:async[ \t]*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)[ \t]*=>/.test(rest));
      var params = null;
      if (isFn) {
        var paren = masked.indexOf('(', m.index + m[0].length);
        var arrowSingle = rest.match(/^([A-Za-z_$][\w$]*)[ \t]*=>/);
        if (arrowSingle) {
          params = { min: 1, max: 1, varargs: false, names: {}, open: -1, end: -1 };
          params.names[arrowSingle[1]] = true;
        } else if (paren >= 0 && paren < m.index + m[0].length + 40) {
          params = gengoBuiltinParams(masked, paren, lang);
        }
      }
      add(m[1], m.index + m[0].indexOf(m[1]), isFn ? 'func' : 'var',
        { top: gengoBuiltinDepthAt(masked, m.index) === 0, params: params });
    }
    var reAsg = /(?:^|[;{}\n])[ \t]*([A-Za-z_$][\w$]*)[ \t]*=(?![=>])/gm;
    while ((m = reAsg.exec(masked))) {
      add(m[1], m.index + m[0].indexOf(m[1]), 'var',
        { top: gengoBuiltinDepthAt(masked, m.index) === 0 });
    }
    var reImp = /\bimport[ \t]+(?:\{[^}]*\bas[ \t]+([A-Za-z_$][\w$]*)|([A-Za-z_$][\w$]*)[ \t]+from\b)/g;
    while ((m = reImp.exec(masked))) {
      var impName = m[1] || m[2];
      add(impName, m.index + m[0].lastIndexOf(impName), 'import', { top: true, noAuto: true });
    }
  } else if (lang === 'kotlin') {
    var reKFn = /\bfun[ \t]+(?:<[^>]*>[ \t]*)?([A-Za-z_]\w*)[ \t]*\(/g;
    while ((m = reKFn.exec(masked))) {
      var depth = gengoBuiltinDepthAt(masked, m.index);
      add(m[1], m.index + m[0].indexOf(m[1]), 'func', { top: depth === 0, noAuto: depth > 1 });
    }
    var reKCls = /\b(?:class|object|interface)[ \t]+([A-Za-z_]\w*)/g;
    while ((m = reKCls.exec(masked))) {
      add(m[1], m.index + m[0].indexOf(m[1]), 'class',
        { top: gengoBuiltinDepthAt(masked, m.index) === 0 });
    }
    var reKVar = /\b(?:val|var)[ \t]+([A-Za-z_]\w*)[ \t]*(?::|=|by\b)/g;
    while ((m = reKVar.exec(masked))) {
      add(m[1], m.index + m[0].indexOf(m[1]), 'var',
        { top: gengoBuiltinDepthAt(masked, m.index) === 0 });
    }
    var reKImp = /\bimport[ \t]+[\w.]+[ \t]+as[ \t]+([A-Za-z_]\w*)/g;
    while ((m = reKImp.exec(masked))) {
      add(m[1], m.index + m[0].lastIndexOf(m[1]), 'import', { top: true, noAuto: true });
    }
  } else if (lang === 'c') {
    var reMacro = /^[ \t]*#[ \t]*define[ \t]+([A-Za-z_]\w*)/gm;
    while ((m = reMacro.exec(masked))) {
      add(m[1], m.index + m[0].indexOf(m[1]), 'macro', { top: true, noAuto: true });
    }
    var reCFn = /(?:^|[;{}\n])[ \t]*(?:static[ \t]+|inline[ \t]+|extern[ \t]+)*[A-Za-z_][\w \t\*]*?\b([A-Za-z_]\w*)[ \t]*\([^;{}]*\)[ \t]*(\{|;)/g;
    while ((m = reCFn.exec(masked))) {
      if (/^(if|while|for|switch|return|sizeof)$/.test(m[1])) continue;
      var namePos = m.index + m[0].lastIndexOf(m[1]);
      add(m[1], namePos, 'func', { top: true });
    }
    var reCVar = /(?:^|[;{}\n])[ \t]*(?:static[ \t]+|const[ \t]+|extern[ \t]+)?(?:unsigned[ \t]+|signed[ \t]+)?(?:int|long|short|char|double|float|bool|size_t|FILE)[ \t]+\*?[ \t]*([A-Za-z_]\w*)[ \t]*(?:\[[^\]]*\])?[ \t]*(=|;|,)/g;
    while ((m = reCVar.exec(masked))) {
      add(m[1], m.index + m[0].lastIndexOf(m[1]), 'var',
        { top: gengoBuiltinDepthAt(masked, m.index) === 0 });
    }
  } else if (lang === 'java') {
    var reJCls = /\b(?:class|interface|enum|record)[ \t]+([A-Za-z_]\w*)/g;
    while ((m = reJCls.exec(masked))) {
      add(m[1], m.index + m[0].indexOf(m[1]), 'class',
        { top: gengoBuiltinDepthAt(masked, m.index) === 0 });
    }
    var reJVar = /\b(?:[A-Za-z_][\w.<>\[\]]*)[ \t]+([A-Za-z_]\w*)[ \t]*(=|;|,|\))/g;
    while ((m = reJVar.exec(masked))) {
      if (/^(return|new|throw|case)$/.test(m[0].trim().split(/\s+/)[0])) continue;
      add(m[1], m.index + m[0].lastIndexOf(m[1]), 'var',
        { top: gengoBuiltinDepthAt(masked, m.index) <= 1 });
    }
  } else if (lang === 'sql') {
    var reSql = /\bCREATE[ \t]+(?:OR[ \t]+REPLACE[ \t]+)?(FUNCTION|TABLE|VIEW|INDEX|TRIGGER)[ \t]+(?:IF[ \t]+NOT[ \t]+EXISTS[ \t]+)?"?([A-Za-z_]\w*)"?/gi;
    while ((m = reSql.exec(masked))) {
      var sqlName = m[2].toLowerCase();
      var sqlIndex = m.index + m[0].lastIndexOf(m[2]);
      var sqlParams = m[1].toUpperCase() === 'FUNCTION'
        ? gengoBuiltinParams(masked, sqlIndex + m[2].length, lang) : null;
      add(sqlName, sqlIndex, m[1].toUpperCase() === 'FUNCTION' ? 'func' : 'var',
        { top: true, params: sqlParams });
    }
  } else if (lang === 'css') {
    var reCss = /@(?:-[a-z]+-)?keyframes[ \t]+([A-Za-z_][\w-]*)/gi;
    while ((m = reCss.exec(masked))) {
      add(m[1].toLowerCase(), m.index + m[0].lastIndexOf(m[1]), 'var',
        { top: true, noAuto: true });
    }
    var reCssFn = /@function[ \t]+([A-Za-z_][\w-]*)/gi;
    while ((m = reCssFn.exec(masked))) {
      add(m[1].toLowerCase(), m.index + m[0].lastIndexOf(m[1]), 'func',
        { top: true, noAuto: true });
    }
  }
  defs.sort(function (a, b) { return a.index - b.index; });
  return { masked: masked, defs: defs };
}

function gengoBuiltinOccurrences(masked, def, lang) {
  var name = def.name;
  var re = new RegExp('\\b' + name.replace(/\$/g, '\\$') + '\\b', 'g');
  var occ = [], m;
  while ((m = re.exec(masked))) {
    var idx = m.index;
    var before = masked.slice(0, idx).replace(/\s+$/, '');
    var prevCh = before.slice(-1);
    var after = masked.slice(idx + name.length);
    var nextNonSpace = (after.match(/^\s*(\S)/) || [])[1] || '';
    if (prevCh === '.') continue; // 属性・メンバー名は標準を隠さない
    if (lang === 'c' && before.slice(-2) === '->') continue;
    var isCall = nextNonSpace === '(';
    var isKwarg = !isCall && nextNonSpace === '=' && after.replace(/^\s*/, '')[1] !== '=' &&
      (prevCh === '(' || prevCh === ',');
    var isMemberBase = nextNonSpace === '.' ;
    var call = null;
    if (isCall) {
      var open = idx + name.length + after.indexOf('(');
      call = gengoBuiltinCallArgs(masked, open);
      call.line = gengoBuiltinLineOf(masked, idx);
      call.open = open;
    }
    occ.push({
      index: idx, line: gengoBuiltinLineOf(masked, idx),
      isDef: idx === def.index, isCall: isCall, isKwarg: isKwarg,
      isMemberBase: isMemberBase, call: call,
      inDefParams: !!(def.params && def.params.open >= 0 &&
        idx > def.params.open && idx < def.params.end)
    });
  }
  return occ;
}

function gengoBuiltinSuggestion(code, lang, name) {
  var base;
  if (/^[A-Z]/.test(name)) base = 'My' + name;
  else if (lang === 'javascript' || lang === 'web' || lang === 'kotlin' || lang === 'java') {
    base = 'my' + name.charAt(0).toUpperCase() + name.slice(1);
  } else base = 'my_' + name;
  var cand = base, n = 2;
  while (new RegExp('\\b' + cand + '\\b').test(code)) cand = base + (n++);
  return cand;
}

function gengoBuiltinAnalyze(code, lang) {
  var found = gengoBuiltinDefs(code, lang);
  var masked = found.masked;
  var label = GENGO_BUILTIN_LABEL[lang] || lang;
  var seen = {};
  var items = [];
  found.defs.forEach(function (def) {
    if (seen[def.name + '@' + def.kind]) return;
    seen[def.name + '@' + def.kind] = true;
    var occ = gengoBuiltinOccurrences(masked, def, lang);
    var calls = occ.filter(function (o) { return o.isCall && !o.isDef; });
    var incompatible = [];
    if (def.kind === 'func' && def.params) {
      incompatible = calls.filter(function (o) {
        return !gengoBuiltinCallCompatible(def, o.call);
      });
    } else if (def.kind === 'var' || def.kind === 'macro') {
      incompatible = calls;
    }
    var suggestion = gengoBuiltinSuggestion(code, lang, def.name);
    var kindWord = def.kind === 'func' ? '関数' : def.kind === 'class' ? 'クラス'
      : def.kind === 'import' ? '読み込んだ名前' : def.kind === 'macro' ? 'マクロ' : '変数';
    var title = '「' + def.name + '」は' + label + 'の標準の名前です（上書きしています）';
    var hint;
    if (lang === 'css') {
      hint = '「' + def.name + '」はCSSで' + def.desc + 'として決まっている言葉です。' +
        'アニメーション名や自作関数の名前に使うと、標準の意味と取り違えられて思った通りに動きません。' +
        '名前を「' + suggestion + '」のように変えましょう。';
    } else if (lang === 'c' && def.kind === 'func') {
      hint = '「' + def.name + '」はC言語の標準ライブラリで「' + def.desc + '」関数です。' +
        '同じ名前で自作の関数を作ると標準と衝突し、リンクエラーや予期しない動作の原因になります。' +
        '自作の関数名を「' + suggestion + '」のように変え、その呼び出しも合わせましょう。';
    } else if (lang === 'java' && def.kind === 'class') {
      hint = '「' + def.name + '」はJava標準の「' + def.desc + '」と同じ名前です。' +
        '同じ名前のクラスを作ると、標準の' + def.name + 'のつもりで書いた所が自作クラスを指してしまい、' +
        '型が合わないなどのエラーになります。自作クラス名を「' + suggestion + '」のように変えましょう。';
    } else if (lang === 'sql') {
      hint = '「' + def.name + '」はSQL標準で「' + def.desc + '」名前です。' +
        '同じ名前で自作の関数・表などを作ると、データベースによっては作れなかったり、' +
        '標準の' + def.name + 'のつもりで書いた所が自作側を指してしまったりします。' +
        '自作側の名前を「' + suggestion + '」のように変えましょう。';
      if (incompatible.length && def.kind === 'func' && def.params) {
        hint += incompatible[0].line + '行目の ' + def.name + '(…) は引数' +
          incompatible[0].call.count + '個で、自作関数の' + def.params.max + '個と合いません。';
      }
    } else {
      hint = '「' + def.name + '」は' + label + '標準の名前で、「' + def.desc + '」ものです。' +
        'ここで同じ名前の' + kindWord + 'を作ると、名前が重複したというエラーにはならず、' +
        '後から作った方が有効になって標準の' + def.name + 'が隠れてしまいます。';
      if (incompatible.length && def.kind === 'func' && def.params) {
        var bad = incompatible[0];
        hint += 'そのため' + bad.line + '行目の ' + def.name + '(…) は標準ではなく' +
          def.line + '行目で作った' + kindWord + '（引数' +
          (def.params.min === def.params.max ? def.params.min + '個'
            : def.params.min + '〜' + def.params.max + '個') +
          '）を呼ぶので、引数' + bad.call.count + '個と合わずエラーになります。';
      } else if (incompatible.length && def.kind === 'var') {
        hint += 'そのため' + incompatible[0].line + '行目の ' + def.name +
          '(…) は、標準の関数ではなくこの変数を呼ぼうとしてエラーになります。';
      } else {
        hint += 'あとで標準の' + def.name + 'を使おうとすると、自作側が呼ばれて思わぬエラーになります。';
      }
      hint += '直し方は、自作側の名前を「' + suggestion + '」のように変え、自作側を指す呼び出しも合わせることです。' +
        '標準を使いたい呼び出しは ' + def.name + ' のままにします。';
    }
    var canAuto = !def.noAuto && def.top && lang !== 'css';
    var leaveIdx = {};
    if (lang === 'java' && def.kind === 'class') {
      // main(String[] args) や String s = "…" は標準のStringのつもりの書き方。
      // そこは残し、自作クラス名だけを変える。判断が付かない型の使用があれば自動訂正しない。
      occ.forEach(function (o) {
        if (o.isDef) return;
        var around = masked.slice(Math.max(0, o.index - 30), o.index + def.name.length + 40);
        if (o.isMemberBase || /main\s*\(\s*$/.test(masked.slice(Math.max(0, o.index - 20), o.index)) ||
            new RegExp('^' + def.name + '\\s+[A-Za-z_]\\w*\\s*=\\s*"').test(code.slice(o.index, o.index + def.name.length + 40))) {
          leaveIdx[o.index] = true;
        } else if (/\bnew\s+$/.test(masked.slice(Math.max(0, o.index - 10), o.index))) {
          // new String() は自作側として一緒に変える
        } else {
          canAuto = false;
        }
      });
    }
    if (canAuto && incompatible.length) {
      var ambiguous = occ.some(function (o) {
        return !o.isDef && !o.isCall && !o.isKwarg && !o.inDefParams && !o.isMemberBase &&
          def.kind === 'func';
      });
      if (ambiguous) canAuto = false;
    }
    if (canAuto) hint += '「🪄 自動訂正」で自作側だけを「' + suggestion + '」に変えられます。';
    items.push({
      def: def, occ: occ, incompatible: incompatible, suggestion: suggestion,
      canAuto: canAuto, leaveIdx: leaveIdx,
      issue: {
        line: def.line,
        level: incompatible.length ? 'err' : 'warn',
        kind: 'builtin-shadow',
        title: title, hint: hint
      }
    });
  });
  return items;
}

function gengoBuiltinShadowIssues(code, lang) {
  try {
    if (lang === 'web') {
      var issues = [];
      if (typeof gengoPunctWebSegments === 'function') {
        gengoPunctWebSegments(code).forEach(function (seg) {
          var segLang = seg.lang === 'css' ? 'css' : 'javascript';
          gengoBuiltinAnalyze(seg.text, segLang).forEach(function (item) {
            var iss = item.issue;
            issues.push({
              line: seg.startLine + iss.line - 1, level: iss.level,
              kind: iss.kind, title: iss.title, hint: iss.hint
            });
          });
        });
        return issues;
      }
      lang = 'javascript';
    }
    return gengoBuiltinAnalyze(code, lang).map(function (item) { return item.issue; });
  } catch (e) { return []; }
}

function gengoBuiltinShadowFixOne(code, lang) {
  var items = gengoBuiltinAnalyze(code, lang);
  for (var ii = 0; ii < items.length; ii++) {
    var item = items[ii];
    if (!item.canAuto) continue;
    var def = item.def;
    var renameIdx = [];
    item.occ.forEach(function (o) {
      if (o.isKwarg || o.inDefParams || (item.leaveIdx && item.leaveIdx[o.index])) return;
      if (o.isDef) { renameIdx.push(o.index); return; }
      if (o.isMemberBase && item.incompatible.length) return;
      if (o.isCall) {
        if (def.kind === 'func' && def.params) {
          if (gengoBuiltinCallCompatible(def, o.call)) renameIdx.push(o.index);
        } else if (def.kind === 'class' || def.kind === 'import') {
          renameIdx.push(o.index);
        }
        return;
      }
      renameIdx.push(o.index);
    });
    if (!renameIdx.length) continue;
    renameIdx.sort(function (a, b) { return b - a; });
    var out = code;
    renameIdx.forEach(function (idx) {
      out = out.slice(0, idx) + item.suggestion + out.slice(idx + def.name.length);
    });
    return {
      code: out,
      log: [def.line + '行目：標準の名前「' + def.name + '」と重なる自作側を「' +
        item.suggestion + '」に変えました（標準の' + def.name + 'を使いたい呼び出しはそのままです）']
    };
  }
  return { code: code, log: [] };
}

function gengoBuiltinShadowFix(code, lang) {
  try {
    if (lang === 'web' && /<(script|style)\b/i.test(code) &&
        typeof gengoPunctSegLang === 'function') {
      var allLog = [];
      var outHtml = String(code).replace(/<(script|style)\b([^>]*)>([\s\S]*?)<\/\1\s*>/gi,
        function (all, tag, attrs, content) {
          var segLang = gengoPunctSegLang(tag.toLowerCase(), attrs);
          if (!segLang) return all;
          var r = gengoBuiltinShadowFix(content, segLang === 'css' ? 'css' : 'javascript');
          allLog = allLog.concat(r.log);
          return all.slice(0, all.indexOf(content)) + r.code +
            all.slice(all.indexOf(content) + content.length);
        });
      return { code: outHtml, log: allLog };
    }
    var cur = code, log = [];
    for (var i = 0; i < 20; i++) {
      var r = gengoBuiltinShadowFixOne(cur, lang === 'web' ? 'javascript' : lang);
      if (r.code === cur) break;
      cur = r.code;
      log = log.concat(r.log);
    }
    return { code: cur, log: log };
  } catch (e) { return { code: code, log: [] }; }
}
