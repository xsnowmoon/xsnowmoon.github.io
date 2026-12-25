/* 言語職人 Ver.20261218-24 ホバーヒント
   エディタの関数名・変数名などにマウスカーソルを合わせると、
   引数・戻り値の型・定義した行などのヒントを表示する。
   Python / C言語 / Web / Kotlin / Java / JavaScript / SQL / CSS 対応。
   文字列・コメントの中では表示しない。設定でON/OFFできる。 */
(function () {
  'use strict';

  var KEY = 'gengoHoverHint';
  function enabled() {
    try { return localStorage.getItem(KEY) !== 'off'; } catch (e) { return true; }
  }
  function setEnabled(on) {
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) {}
    if (!on) hide();
  }
  window.gengoHoverHintEnabled = enabled;
  window.gengoSetHoverHint = setEnabled;

  var editor = null, tip = null, timer = null, lastWord = '', lastPos = null;
  var measureCtx = null;

  function mode() { return window.__gengoMode || 'python'; }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* ---------- 標準の関数・命令の説明（平易な日本語） ---------- */
  var BUILTIN = {
    python: {
      print: ['print(*values, sep=" ", end="\\n")', '画面に表示する。sepは区切り、endは最後に付ける文字（ふつうは改行）'],
      input: ['input(prompt="") -> str', 'キーボードから1行受け取る。数字を入れても文字列で返るので、計算には int() / float() が必要'],
      len: ['len(x) -> int', '長さ（文字数・要素の数）を返す'],
      range: ['range(stop) / range(start, stop, step)', '連続した整数を作る。range(9) は 0〜8'],
      str: ['str(x) -> str', '文字列に変換する'],
      int: ['int(x) -> int', '整数に変換する。int("12") は 12'],
      float: ['float(x) -> float', '小数（浮動小数点数）に変換する'],
      bool: ['bool(x) -> bool', 'True / False に変換する'],
      list: ['list(x) -> list', 'リストを作る'],
      dict: ['dict(...) -> dict', '辞書（キーと値の組）を作る'],
      set: ['set(x) -> set', '集合（重複なし）を作る'],
      tuple: ['tuple(x) -> tuple', 'タプル（書き換えできない並び）を作る'],
      sum: ['sum(iterable, start=0)', '合計を返す'],
      max: ['max(...)', '一番大きいものを返す'],
      min: ['min(...)', '一番小さいものを返す'],
      abs: ['abs(x)', '絶対値を返す'],
      round: ['round(x, ndigits=None)', '丸める。round(2.5) は 2（偶数丸め）'],
      sorted: ['sorted(iterable, key=None, reverse=False) -> list', '並び替えた新しいリストを返す'],
      reversed: ['reversed(seq)', '逆向きに取り出す'],
      enumerate: ['enumerate(iterable, start=0)', '番号付きで取り出す（番号, 中身）'],
      zip: ['zip(*iterables)', '複数の並びを組にして取り出す'],
      type: ['type(x)', '型を返す'],
      isinstance: ['isinstance(x, 型) -> bool', 'その型かどうかを調べる'],
      open: ['open(file, mode="r", encoding=None)', 'ファイルを開く'],
      format: ['format(value, 書式)', '書式に合わせて文字列にする'],
      chr: ['chr(番号) -> str', '文字コードから文字を作る'],
      ord: ['ord(文字) -> int', '文字の文字コードを返す'],
      hex: ['hex(x) -> str', '16進数の文字列にする'],
      bin: ['bin(x) -> str', '2進数の文字列にする'],
      divmod: ['divmod(a, b) -> (商, 余り)', '割り算の商と余りを組で返す'],
      pow: ['pow(a, b)', 'aのb乗を返す'],
      any: ['any(iterable) -> bool', 'どれか1つでもTrueならTrue'],
      all: ['all(iterable) -> bool', '全部TrueならTrue'],
      map: ['map(関数, iterable)', '各要素に関数を当てた結果を取り出す'],
      filter: ['filter(関数, iterable)', '条件に合う要素だけ取り出す'],
      repr: ['repr(x) -> str', 'プログラム表記の文字列にする'],
      id: ['id(x) -> int', 'オブジェクトの識別番号を返す'],
      Exception: ['Exception', '例外：すべての通常の例外の元'],
      ZeroDivisionError: ['ZeroDivisionError', '例外：0で割ったとき'],
      AttributeError: ['AttributeError', '例外：その属性が無いとき'],
      ImportError: ['ImportError', '例外：読み込みに失敗したとき'],
      ModuleNotFoundError: ['ModuleNotFoundError', '例外：モジュールが見つからないとき'],
      IndexError: ['IndexError', '例外：添字が範囲外のとき'],
      KeyError: ['KeyError', '例外：辞書にそのキーが無いとき'],
      NameError: ['NameError', '例外：名前が定義されていないとき'],
      OSError: ['OSError', '例外：ファイルやOSまわりの失敗の元'],
      FileNotFoundError: ['FileNotFoundError', '例外：ファイルが見つからないとき'],
      PermissionError: ['PermissionError', '例外：権限が無くて開けないとき'],
      TimeoutError: ['TimeoutError', '例外：時間切れのとき'],
      RuntimeError: ['RuntimeError', '例外：実行時の一般的な失敗'],
      RecursionError: ['RecursionError', '例外：再帰が深すぎるとき'],
      StopIteration: ['StopIteration', '例外：繰り返しの終わり'],
      SyntaxError: ['SyntaxError', '例外：文法の間違い'],
      IndentationError: ['IndentationError', '例外：字下げの間違い'],
      TypeError: ['TypeError', '例外：型が合わないとき'],
      ValueError: ['ValueError', '例外：値がおかしいとき'],
      UnicodeError: ['UnicodeError', '例外：文字コード変換の失敗の元'],
      append: ['append', 'メソッド／属性：リストの末尾に1つ足す'],
      center: ['center', 'メソッド／属性：指定の幅で中央に置く'],
      clear: ['clear', 'メソッド／属性：中身を全部消す'],
      copy: ['copy', 'メソッド／属性：複製を作る'],
      count: ['count', 'メソッド／属性：同じものが何個あるか数える'],
      endswith: ['endswith', 'メソッド／属性：その文字列で終わるかどうか'],
      extend: ['extend', 'メソッド／属性：まとめて末尾に足す'],
      find: ['find', 'メソッド／属性：探して位置を返す（無ければ-1）'],
      get: ['get', 'メソッド／属性：辞書から取り出す（無ければ既定値）'],
      index: ['index', 'メソッド／属性：探して位置を返す（無ければエラー）'],
      insert: ['insert', 'メソッド／属性：指定の位置に入れる'],
      islower: ['islower', 'メソッド／属性：英字がすべて小文字かどうか'],
      isupper: ['isupper', 'メソッド／属性：英字がすべて大文字かどうか'],
      items: ['items', 'メソッド／属性：辞書のキーと値の組を取り出す'],
      join: ['join', 'メソッド／属性：文字列の並びを区切りでつなぐ'],
      keys: ['keys', 'メソッド／属性：辞書のキーを取り出す'],
      ljust: ['ljust', 'メソッド／属性：指定の幅で左寄せにする'],
      lower: ['lower', 'メソッド／属性：小文字にする'],
      pop: ['pop', 'メソッド／属性：取り出して消す'],
      remove: ['remove', 'メソッド／属性：指定のものを1つ消す'],
      replace: ['replace', 'メソッド／属性：置き換える'],
      reverse: ['reverse', 'メソッド／属性：逆向きにする'],
      rjust: ['rjust', 'メソッド／属性：指定の幅で右寄せにする'],
      rsplit: ['rsplit', 'メソッド／属性：右側から分ける'],
      setdefault: ['setdefault', 'メソッド／属性：無ければ入れてから取り出す'],
      sort: ['sort', 'メソッド／属性：その場で並び替える'],
      split: ['split', 'メソッド／属性：区切りで分ける'],
      start: ['start', 'メソッド／属性：range／slice の開始値'],
      startswith: ['startswith', 'メソッド／属性：その文字列で始まるかどうか'],
      strip: ['strip', 'メソッド／属性：両端の空白などを取る'],
      title: ['title', 'メソッド／属性：単語の先頭を大文字にする'],
      update: ['update', 'メソッド／属性：まとめて更新する'],
      upper: ['upper', 'メソッド／属性：大文字にする'],
      values: ['values', 'メソッド／属性：辞書の値を取り出す'],
      zfill: ['zfill', 'メソッド／属性：0で左を埋めて指定の幅にする'],
      help: ['help(x)', '使い方を表示する'],
      aiter: ['aiter(async_iterable)', '非同期イテレータを取り出す'],
      anext: ['anext(async_iterator, default)', '非同期イテレータの次の要素を待つ'],
      ascii: ['ascii(x) -> str', '非ASCII文字をエスケープした表示にする'],
      breakpoint: ['breakpoint()', 'デバッガを呼び出す'],
      bytearray: ['bytearray(...) -> bytearray', '変更できるバイト列を作る'],
      bytes: ['bytes(...) -> bytes', 'バイト列を作る'],
      callable: ['callable(x) -> bool', '呼び出せるかどうかを調べる'],
      classmethod: ['@classmethod', 'クラスメソッドにする'],
      compile: ['compile(source, filename, mode)', 'コードを翻訳してコードオブジェクトにする'],
      complex: ['complex(real, imag) -> complex', '複素数を作る'],
      delattr: ['delattr(obj, name)', '属性を削除する'],
      dir: ['dir(obj) -> list', '使える名前の一覧を返す'],
      exec: ['exec(code)', '文字列のコードを実行する（外からの文字列には使わない）'],
      eval: ['eval(expression)', '文字列の式を評価する（外からの文字列には使わない）'],
      frozenset: ['frozenset(iterable) -> frozenset', '変更できない集合を作る'],
      getattr: ['getattr(obj, name, default)', '属性の値を取り出す'],
      globals: ['globals() -> dict', '全体の変数表を返す'],
      hasattr: ['hasattr(obj, name) -> bool', '属性が有るかどうかを調べる'],
      hash: ['hash(x) -> int', 'ハッシュ値を返す'],
      issubclass: ['issubclass(cls, base) -> bool', '子クラスかどうかを調べる'],
      iter: ['iter(x)', 'イテレータを取り出す'],
      locals: ['locals() -> dict', 'その場所の変数表を返す'],
      memoryview: ['memoryview(obj)', 'コピーせずにバイト列を見る窓を作る'],
      next: ['next(iterator, default)', '次の要素を取り出す'],
      object: ['object()', '一番素のオブジェクトを作る'],
      oct: ['oct(x) -> str', '8進数の文字列にする'],
      property: ['@property', '属性の読み書きを制御する'],
      setattr: ['setattr(obj, name, value)', '属性に値を設定する'],
      slice: ['slice(start, stop, step)', '範囲指定を値として作る'],
      staticmethod: ['@staticmethod', '静的メソッドにする'],
      super: ['super()', '親クラスを参照する'],
      vars: ['vars(obj) -> dict', 'オブジェクトの中身の辞書を返す'],
      __import__: ['__import__(name)', 'import文の裏側でモジュールを取り込む'],
      NotImplemented: ['NotImplemented', '演算を実装していないことを返す特別な値（真偽判定しない）'],
      Ellipsis: ['Ellipsis', '省略を示す値（... と同じ）'],
      __debug__: ['__debug__', '最適化なしで実行中ならTrue（assertと連動）'],
      quit: ['quit', '対話画面を終了する（プログラムでは使わない）'],
      exit: ['exit', '対話画面を終了する（プログラムでは使わない）'],
      copyright: ['copyright', '著作権の案内を表示する（対話画面用）'],
      credits: ['credits', 'クレジットの案内を表示する（対話画面用）'],
      license: ['license', 'ライセンスの案内を表示する（対話画面用）'],
      False: ['False', '組み込み定数'],
      True: ['True', '組み込み定数'],
      None: ['None', '組み込み定数'],
      BaseException: ['BaseException', 'すべての例外のもと（ふつうは直接使わない）'],
      BaseExceptionGroup: ['BaseExceptionGroup', '複数の例外をまとめたもの（BaseException含む）'],
      GeneratorExit: ['GeneratorExit', 'ジェネレータが閉じられたとき'],
      KeyboardInterrupt: ['KeyboardInterrupt', 'Ctrl+Cなどで中断されたとき'],
      SystemExit: ['SystemExit', 'プログラム終了の合図'],
      ArithmeticError: ['ArithmeticError', '算術エラーのもと'],
      FloatingPointError: ['FloatingPointError', '浮動小数点のエラー（現在はほぼ使われない）'],
      OverflowError: ['OverflowError', '数が大きすぎて表せないとき'],
      AssertionError: ['AssertionError', 'assertの条件が成り立たないとき'],
      BufferError: ['BufferError', 'バッファ操作ができないとき'],
      EOFError: ['EOFError', '入力が終わりに達したとき'],
      ExceptionGroup: ['ExceptionGroup', '複数の例外をまとめたもの'],
      LookupError: ['LookupError', 'キーや添字が見つからないエラーのもと'],
      MemoryError: ['MemoryError', 'メモリが足りないとき'],
      UnboundLocalError: ['UnboundLocalError', '代入前のローカル変数を使ったとき'],
      BlockingIOError: ['BlockingIOError', '待たないと進めない入出力のとき'],
      ChildProcessError: ['ChildProcessError', '子プロセスの操作に失敗したとき'],
      ConnectionError: ['ConnectionError', '接続関係のエラーのもと'],
      BrokenPipeError: ['BrokenPipeError', '閉じられたパイプへ書いたとき'],
      ConnectionAbortedError: ['ConnectionAbortedError', '接続が相手に中断されたとき'],
      ConnectionRefusedError: ['ConnectionRefusedError', '接続を相手に拒否されたとき'],
      ConnectionResetError: ['ConnectionResetError', '接続が相手にリセットされたとき'],
      FileExistsError: ['FileExistsError', 'すでに有るファイルを作ろうとしたとき'],
      InterruptedError: ['InterruptedError', 'システムコールが信号で中断されたとき'],
      IsADirectoryError: ['IsADirectoryError', 'フォルダにファイル操作をしたとき'],
      NotADirectoryError: ['NotADirectoryError', 'フォルダでない物にフォルダ操作をしたとき'],
      ProcessLookupError: ['ProcessLookupError', '相手のプロセスが無いとき'],
      ReferenceError: ['ReferenceError', '消えたオブジェクトへの弱参照を使ったとき'],
      NotImplementedError: ['NotImplementedError', 'まだ実装していないことを示す'],
      PythonFinalizationError: ['PythonFinalizationError', 'Python終了処理中に操作が止められたとき（3.13〜）'],
      StopAsyncIteration: ['StopAsyncIteration', '非同期の繰り返しが終わった合図'],
      TabError: ['TabError', 'タブと空白の字下げが混ざったとき'],
      SystemError: ['SystemError', 'インタープリタ内部のエラー'],
      UnicodeDecodeError: ['UnicodeDecodeError', '文字コードの読み取りに失敗したとき'],
      UnicodeEncodeError: ['UnicodeEncodeError', '文字コードへの変換に失敗したとき'],
      UnicodeTranslateError: ['UnicodeTranslateError', '文字の変換に失敗したとき'],
      Warning: ['Warning', '警告のもと'],
      BytesWarning: ['BytesWarning', 'bytes／bytearray関係の警告'],
      DeprecationWarning: ['DeprecationWarning', '将来なくなる機能への警告'],
      EncodingWarning: ['EncodingWarning', '文字コード指定なしへの警告'],
      FutureWarning: ['FutureWarning', '将来の変更を知らせる警告'],
      ImportWarning: ['ImportWarning', '読み込み関係の警告'],
      PendingDeprecationWarning: ['PendingDeprecationWarning', '将来非推奨になる見込みの警告'],
      ResourceWarning: ['ResourceWarning', '閉じ忘れなどの資源の警告'],
      RuntimeWarning: ['RuntimeWarning', '実行時の疑わしい動作への警告'],
      SyntaxWarning: ['SyntaxWarning', '疑わしい文法への警告'],
      UnicodeWarning: ['UnicodeWarning', 'Unicode関係の警告'],
      UserWarning: ['UserWarning', '利用者コードからの警告'],
      EnvironmentError: ['EnvironmentError', 'OSErrorの別名（互換用）'],
      IOError: ['IOError', 'OSErrorの別名（互換用）'],
      WindowsError: ['WindowsError', 'OSErrorの別名（Windowsのみ・互換用）'],
      add: ['.add', '集合に要素を追加する'],
      as_integer_ratio: ['.as_integer_ratio', '数と等しい分数（分子, 分母）を返す'],
      bit_count: ['.bit_count', '2進数で1になっている桁数を数える'],
      bit_length: ['.bit_length', '2進数で必要な桁数を返す'],
      c_contiguous: ['.c_contiguous', 'C形式の順序で連続しているか'],
      capitalize: ['.capitalize', '先頭だけ大文字にする'],
      casefold: ['.casefold', '大文字小文字を区別しない比較用にそろえる'],
      cast: ['.cast', 'memoryviewの見え方（型・形）を変える'],
      conjugate: ['.conjugate', '共役複素数を返す'],
      contiguous: ['.contiguous', 'メモリが連続しているか'],
      decode: ['.decode', 'バイト列を文字列に戻す'],
      denominator: ['.denominator', '分数の分母'],
      difference: ['.difference', '差集合を返す'],
      difference_update: ['.difference_update', '差集合で集合を更新する'],
      discard: ['.discard', '集合から要素を消す（無くてもエラーにしない）'],
      encode: ['.encode', '文字列をバイト列にする'],
      expandtabs: ['.expandtabs', 'タブを空白に広げる'],
      f_contiguous: ['.f_contiguous', 'Fortran形式の順序で連続しているか'],
      format_map: ['.format_map', '辞書の値で文字列に埋め込む'],
      from_bytes: ['.from_bytes', 'バイト列から整数を作る'],
      from_number: ['.from_number', '数からfloat／complexを作る（3.14〜）'],
      fromhex: ['.fromhex', '16進文字列から作る'],
      fromkeys: ['.fromkeys', 'キー一覧から辞書を作る'],
      imag: ['.imag', '虚部'],
      indices: ['.indices', 'スライスが実際に指す範囲を返す'],
      intersection: ['.intersection', '積集合を返す'],
      intersection_update: ['.intersection_update', '積集合で集合を更新する'],
      is_integer: ['.is_integer', '整数値かどうか'],
      isalnum: ['.isalnum', '英数字だけかどうか'],
      isalpha: ['.isalpha', '文字だけかどうか'],
      isascii: ['.isascii', 'ASCII文字だけかどうか'],
      isdecimal: ['.isdecimal', '10進数字だけかどうか'],
      isdigit: ['.isdigit', '数字だけかどうか'],
      isdisjoint: ['.isdisjoint', '共通要素が無いかどうか'],
      isidentifier: ['.isidentifier', '変数名として使える形かどうか'],
      isnumeric: ['.isnumeric', '数として読める文字だけかどうか'],
      isprintable: ['.isprintable', '表示できる文字だけかどうか'],
      isspace: ['.isspace', '空白だけかどうか'],
      issubset: ['.issubset', '部分集合かどうか'],
      issuperset: ['.issuperset', '上位集合かどうか'],
      istitle: ['.istitle', '単語の先頭が大文字の形かどうか'],
      itemsize: ['.itemsize', '1要素のバイト数'],
      lstrip: ['.lstrip', '左側の空白などを取る'],
      maketrans: ['.maketrans', 'translate用の変換表を作る'],
      nbytes: ['.nbytes', '全体のバイト数'],
      ndim: ['.ndim', '次元の数'],
      numerator: ['.numerator', '分数の分子'],
      obj: ['.obj', 'memoryviewが参照している元のオブジェクト'],
      partition: ['.partition', '区切りで3つに分ける'],
      popitem: ['.popitem', '最後に入れた項目を取り出す'],
      readonly: ['.readonly', '読み出し専用かどうか'],
      real: ['.real', '実部'],
      release: ['.release', 'memoryviewの参照を解放する'],
      removeprefix: ['.removeprefix', '先頭の指定文字列だけを取り除く'],
      removesuffix: ['.removesuffix', '末尾の指定文字列だけを取り除く'],
      resize: ['.resize', 'bytearrayの大きさを変える（3.14〜）'],
      rfind: ['.rfind', '右から探して位置を返す（無ければ-1）'],
      rindex: ['.rindex', '右から探して位置を返す（無ければエラー）'],
      rpartition: ['.rpartition', '右側の区切りで3つに分ける'],
      rstrip: ['.rstrip', '右側の空白などを取る'],
      shape: ['.shape', '各次元の要素数'],
      splitlines: ['.splitlines', '行ごとに分ける'],
      step: ['.step', '刻み幅'],
      stop: ['.stop', '終わりの値'],
      strides: ['.strides', '各次元で進むバイト数'],
      suboffsets: ['.suboffsets', '内部のずれ情報'],
      swapcase: ['.swapcase', '大文字と小文字を入れ替える'],
      symmetric_difference: ['.symmetric_difference', 'どちらか一方だけの要素の集合を返す'],
      symmetric_difference_update: ['.symmetric_difference_update', '対称差で集合を更新する'],
      to_bytes: ['.to_bytes', '整数をバイト列にする'],
      tobytes: ['.tobytes', 'バイト列として取り出す'],
      tolist: ['.tolist', 'リストとして取り出す'],
      toreadonly: ['.toreadonly', '読み出し専用のmemoryviewを返す'],
      translate: ['.translate', '変換表で文字を置き換える'],
      union: ['.union', '和集合を返す'],
      string: ['import string', '標準ライブラリ：文字列の道具。文字列操作の定数や補助クラス'],
      re: ['import re', '標準ライブラリ：正規表現。パターンで文字列を検索・置換する'],
      difflib: ['import difflib', '標準ライブラリ：差分の計算。文字列や行の違いを比べる'],
      textwrap: ['import textwrap', '標準ライブラリ：文章の折り返し。長い文章を指定幅で折り返す'],
      unicodedata: ['import unicodedata', '標準ライブラリ：Unicode情報。文字の名前や分類を調べる'],
      stringprep: ['import stringprep', '標準ライブラリ：文字列の調製。インターネット用の文字列調製'],
      readline: ['import readline', '標準ライブラリ：行入力の補助。対話入力の履歴や編集を助ける'],
      rlcompleter: ['import rlcompleter', '標準ライブラリ：入力補完。readline用の補完機能'],
      struct: ['import struct', '標準ライブラリ：バイト列の変換。数値とバイト列を相互に変換する'],
      codecs: ['import codecs', '標準ライブラリ：文字コード変換。エンコード・デコードの仕組み'],
      datetime: ['import datetime', '標準ライブラリ：日付と時刻。日付・時刻・期間を扱う'],
      zoneinfo: ['import zoneinfo', '標準ライブラリ：タイムゾーン。世界各地の時刻帯を扱う'],
      calendar: ['import calendar', '標準ライブラリ：暦。カレンダーの計算や表示'],
      collections: ['import collections', '標準ライブラリ：便利な入れ物。Counter・dequeなど便利なコンテナ'],
      heapq: ['import heapq', '標準ライブラリ：優先度キュー。小さい順に取り出すヒープ'],
      bisect: ['import bisect', '標準ライブラリ：二分探索。整列済みリストへ高速に挿入・検索'],
      array: ['import array', '標準ライブラリ：数値配列。同じ型の数値を省メモリで格納'],
      weakref: ['import weakref', '標準ライブラリ：弱参照。参照を弱く保ちメモリを妨げない'],
      types: ['import types', '標準ライブラリ：型の名前。組み込み型の名前や動的な型生成'],
      pprint: ['import pprint', '標準ライブラリ：整形表示。データを読みやすく表示する'],
      reprlib: ['import reprlib', '標準ライブラリ：省略表示。長いデータのreprを省略表示'],
      enum: ['import enum', '標準ライブラリ：列挙型。名前付き定数の集まりを作る'],
      graphlib: ['import graphlib', '標準ライブラリ：グラフ処理。依存関係の順序付けなど'],
      numbers: ['import numbers', '標準ライブラリ：数の抽象型。数値型の抽象基底クラス'],
      math: ['import math', '標準ライブラリ：数学関数。平方根・三角関数などの数学計算'],
      cmath: ['import cmath', '標準ライブラリ：複素数の数学。複素数用の数学関数'],
      decimal: ['import decimal', '標準ライブラリ：正確な小数。誤差の少ない10進数の計算'],
      fractions: ['import fractions', '標準ライブラリ：分数。分数を正確に計算する'],
      random: ['import random', '標準ライブラリ：乱数。疑似乱数を生成する'],
      statistics: ['import statistics', '標準ライブラリ：統計。平均・中央値などの統計計算'],
      itertools: ['import itertools', '標準ライブラリ：繰り返しの道具。組み合わせ・直積などの反復処理'],
      functools: ['import functools', '標準ライブラリ：関数の道具。キャッシュや部分適用など'],
      operator: ['import operator', '標準ライブラリ：演算子の関数化。演算子を関数の形で使う'],
      pathlib: ['import pathlib', '標準ライブラリ：パス操作。ファイルやフォルダのパスを扱う'],
      stat: ['import stat', '標準ライブラリ：ファイル情報。ファイルの状態情報を解釈する'],
      filecmp: ['import filecmp', '標準ライブラリ：ファイル比較。ファイルやフォルダを比べる'],
      tempfile: ['import tempfile', '標準ライブラリ：一時ファイル。一時ファイルやフォルダを作る'],
      glob: ['import glob', '標準ライブラリ：ファイル検索。パターンでファイルを探す'],
      fnmatch: ['import fnmatch', '標準ライブラリ：名前パターン照合。ファイル名のパターン照合'],
      linecache: ['import linecache', '標準ライブラリ：行の読み出し。テキストファイルの行を高速に読む'],
      shutil: ['import shutil', '標準ライブラリ：ファイル操作。コピー・移動・削除などの高水準操作'],
      pickle: ['import pickle', '標準ライブラリ：オブジェクト保存。Pythonオブジェクトを保存・復元する'],
      copyreg: ['import copyreg', '標準ライブラリ：保存の登録。pickle用の補助関数を登録する'],
      shelve: ['import shelve', '標準ライブラリ：辞書型保存。辞書のようにオブジェクトを永続化'],
      marshal: ['import marshal', '標準ライブラリ：内部保存形式。Python内部形式での直列化'],
      dbm: ['import dbm', '標準ライブラリ：簡易データベース。キーと値の簡易データベース'],
      sqlite3: ['import sqlite3', '標準ライブラリ：SQLiteデータベース。SQLiteデータベースを操作する'],
      compression: ['import compression', '標準ライブラリ：圧縮パッケージ。圧縮モジュールをまとめたパッケージ'],
      zlib: ['import zlib', '標準ライブラリ：zlib圧縮。gzip互換の圧縮・展開'],
      gzip: ['import gzip', '標準ライブラリ：gzip圧縮。gzipファイルの読み書き'],
      bz2: ['import bz2', '標準ライブラリ：bzip2圧縮。bzip2形式の圧縮・展開'],
      lzma: ['import lzma', '標準ライブラリ：LZMA圧縮。LZMA形式の圧縮・展開'],
      zipfile: ['import zipfile', '標準ライブラリ：ZIP書庫。ZIPファイルの作成・展開'],
      tarfile: ['import tarfile', '標準ライブラリ：tar書庫。tarファイルの読み書き'],
      csv: ['import csv', '標準ライブラリ：CSV読み書き。表形式のCSVファイルを読み書き'],
      configparser: ['import configparser', '標準ライブラリ：設定ファイル。INI形式の設定ファイルを読む'],
      tomllib: ['import tomllib', '標準ライブラリ：TOML読み取り。TOML形式の設定ファイルを読む'],
      netrc: ['import netrc', '標準ライブラリ：netrc処理。netrcファイル（ログイン情報）を処理'],
      plistlib: ['import plistlib', '標準ライブラリ：plist読み書き。Appleのplistファイルを扱う'],
      hashlib: ['import hashlib', '標準ライブラリ：ハッシュ計算。SHA-256などのハッシュ値を計算'],
      hmac: ['import hmac', '標準ライブラリ：鍵付きハッシュ。メッセージ認証コードを作る'],
      secrets: ['import secrets', '標準ライブラリ：安全な乱数。パスワード等に使う安全な乱数'],
      os: ['import os', '標準ライブラリ：OS操作。ファイルや環境変数などOSの機能'],
      io: ['import io', '標準ライブラリ：入出力。ファイルやストリームの入出力'],
      time: ['import time', '標準ライブラリ：時刻。時刻の取得や待ち時間'],
      logging: ['import logging', '標準ライブラリ：ログ記録。プログラムの記録（ログ）を残す'],
      platform: ['import platform', '標準ライブラリ：実行環境情報。OSや機種などの情報を調べる'],
      errno: ['import errno', '標準ライブラリ：エラー番号。OSのエラー番号の定数'],
      ctypes: ['import ctypes', '標準ライブラリ：外部ライブラリ呼出。C言語ライブラリの関数を呼ぶ'],
      argparse: ['import argparse', '標準ライブラリ：引数の解析。コマンドライン引数を解析する'],
      optparse: ['import optparse', '標準ライブラリ：オプション解析。コマンドラインオプションの解析（旧式）'],
      getpass: ['import getpass', '標準ライブラリ：パスワード入力。画面に出さずにパスワードを入力'],
      fileinput: ['import fileinput', '標準ライブラリ：複数ファイル入力。複数ファイルの行を続けて読む'],
      curses: ['import curses', '標準ライブラリ：端末画面。文字ベースの画面表示を制御'],
      cmd: ['import cmd', '標準ライブラリ：対話コマンド。行指向のコマンド解釈を作る'],
      getopt: ['import getopt', '標準ライブラリ：引数解析（旧式）。C形式のコマンドライン解析'],
      threading: ['import threading', '標準ライブラリ：スレッド並行。スレッドで並行処理する'],
      multiprocessing: ['import multiprocessing', '標準ライブラリ：プロセス並列。複数プロセスで並列処理する'],
      concurrent: ['import concurrent', '標準ライブラリ：並行パッケージ。並行実行モジュールのパッケージ'],
      subprocess: ['import subprocess', '標準ライブラリ：外部プログラム実行。他のプログラムを起動して連携'],
      sched: ['import sched', '標準ライブラリ：イベント予約。時刻を指定して処理を予約'],
      queue: ['import queue', '標準ライブラリ：待ち行列。スレッド間で安全にデータを渡す'],
      contextvars: ['import contextvars', '標準ライブラリ：文脈変数。実行文脈ごとに値を保持する'],
      _thread: ['import _thread', '標準ライブラリ：低水準スレッド。低水準なスレッドAPI'],
      asyncio: ['import asyncio', '標準ライブラリ：非同期処理。非同期I/Oとイベントループ'],
      socket: ['import socket', '標準ライブラリ：通信の口。ネットワーク通信の低水準API'],
      ssl: ['import ssl', '標準ライブラリ：暗号化通信。TLS/SSLで通信を暗号化'],
      select: ['import select', '標準ライブラリ：入出力待ち。複数入出力の完了を待つ'],
      selectors: ['import selectors', '標準ライブラリ：入出力多重化。高水準のI/O多重化'],
      signal: ['import signal', '標準ライブラリ：シグナル処理。OSからの合図を受け取る'],
      mmap: ['import mmap', '標準ライブラリ：メモリマップ。ファイルをメモリのように扱う'],
      email: ['import email', '標準ライブラリ：メール処理。電子メールとMIMEの処理'],
      json: ['import json', '標準ライブラリ：JSON読み書き。JSON形式のデータを読み書き'],
      mailbox: ['import mailbox', '標準ライブラリ：メール箱操作。メールボックス形式を操作'],
      mimetypes: ['import mimetypes', '標準ライブラリ：ファイル種別判定。拡張子からMIMEタイプを判定'],
      base64: ['import base64', '標準ライブラリ：Base64変換。データを文字列に符号化する'],
      binascii: ['import binascii', '標準ライブラリ：バイナリ変換。バイナリとASCIIの相互変換'],
      quopri: ['import quopri', '標準ライブラリ：引用印字可能変換。MIMEのquoted-printable変換'],
      html: ['import html', '標準ライブラリ：HTML補助。HTMLのエスケープなど'],
      webbrowser: ['import webbrowser', '標準ライブラリ：ブラウザ起動。既定のブラウザでページを開く'],
      wsgiref: ['import wsgiref', '標準ライブラリ：WSGI補助。Webアプリ用WSGIの道具'],
      urllib: ['import urllib', '標準ライブラリ：URL操作。URLを扱うモジュール群'],
      http: ['import http', '標準ライブラリ：HTTPモジュール群。HTTP関連モジュールのパッケージ'],
      ftplib: ['import ftplib', '標準ライブラリ：FTP通信。FTPサーバーとファイルをやり取り'],
      poplib: ['import poplib', '標準ライブラリ：POP3メール受信。POP3でメールを受け取る'],
      imaplib: ['import imaplib', '標準ライブラリ：IMAPメール操作。IMAPでメールを操作する'],
      smtplib: ['import smtplib', '標準ライブラリ：SMTPメール送信。SMTPでメールを送る'],
      uuid: ['import uuid', '標準ライブラリ：一意ID生成。重ならない識別子UUIDを作る'],
      socketserver: ['import socketserver', '標準ライブラリ：サーバー枠組み。ネットワークサーバーの土台'],
      xmlrpc: ['import xmlrpc', '標準ライブラリ：XML-RPC。XML-RPCのサーバーとクライアント'],
      ipaddress: ['import ipaddress', '標準ライブラリ：IPアドレス操作。IPv4・IPv6アドレスを扱う'],
      wave: ['import wave', '標準ライブラリ：WAV読み書き。WAV音声ファイルの読み書き'],
      colorsys: ['import colorsys', '標準ライブラリ：色変換。RGBとHLSなどの色体系変換'],
      gettext: ['import gettext', '標準ライブラリ：多言語化。表示文を言語ごとに切り替える'],
      locale: ['import locale', '標準ライブラリ：地域設定。国や地域の表記ルール'],
      tkinter: ['import tkinter', '標準ライブラリ：ウィンドウ画面。ウィンドウやボタンのGUI作成'],
      idlelib: ['import idlelib', '標準ライブラリ：IDLEの部品。Python付属エディタIDLEの部品'],
      turtle: ['import turtle', '標準ライブラリ：タートル描画。亀を動かして図形を描く'],
      turtledemo: ['import turtledemo', '標準ライブラリ：タートル見本。turtleのデモ集'],
      typing: ['import typing', '標準ライブラリ：型ヒント。型の注釈（型ヒント）を書く'],
      pydoc: ['import pydoc', '標準ライブラリ：説明書生成。ドキュメント生成とヘルプ表示'],
      doctest: ['import doctest', '標準ライブラリ：説明文テスト。説明文中の例でテストする'],
      unittest: ['import unittest', '標準ライブラリ：単体テスト。プログラムのテストを書く枠組み'],
      test: ['import test', '標準ライブラリ：回帰テスト集。Python自体の回帰テスト'],
      bdb: ['import bdb', '標準ライブラリ：デバッガー土台。デバッガーのフレームワーク'],
      faulthandler: ['import faulthandler', '標準ライブラリ：異常時記録。異常終了時にトレースを出す'],
      pdb: ['import pdb', '標準ライブラリ：デバッガー。対話型デバッガーで止めて調べる'],
      profiling: ['import profiling', '標準ライブラリ：プロファイラ。どこが遅いか測る性能測定の入り口'],
      cProfile: ['import cProfile', '標準ライブラリ：性能測定。どこが遅いか測るプロファイラ'],
      profile: ['import profile', '標準ライブラリ：性能測定（旧式）。Python製のプロファイラ'],
      pstats: ['import pstats', '標準ライブラリ：性能統計表示。プロファイル結果の集計表示'],
      timeit: ['import timeit', '標準ライブラリ：実行時間計測。小さなコードの速さを測る'],
      trace: ['import trace', '標準ライブラリ：実行追跡。文の実行を追跡する'],
      tracemalloc: ['import tracemalloc', '標準ライブラリ：メモリ追跡。メモリ割り当てを追跡する'],
      ensurepip: ['import ensurepip', '標準ライブラリ：pip導入。pipインストーラーの準備'],
      venv: ['import venv', '標準ライブラリ：仮想環境。プロジェクト専用の仮想環境'],
      zipapp: ['import zipapp', '標準ライブラリ：zip実行形式。実行可能なzipアーカイブ管理'],
      sys: ['import sys', '標準ライブラリ：システム情報。実行中のPythonの情報と機能'],
      sysconfig: ['import sysconfig', '標準ライブラリ：構成情報。Pythonの構成情報を取得'],
      builtins: ['import builtins', '標準ライブラリ：組み込み名前。組み込み関数や型の集まり'],
      __main__: ['import __main__', '標準ライブラリ：実行の入口。トップレベルで実行中の環境'],
      warnings: ['import warnings', '標準ライブラリ：警告の制御。警告の表示を制御する'],
      dataclasses: ['import dataclasses', '標準ライブラリ：データクラス。データ保持用クラスを簡単作成'],
      contextlib: ['import contextlib', '標準ライブラリ：文脈管理補助。with文用のユーティリティ'],
      abc: ['import abc', '標準ライブラリ：抽象基底クラス。継承の約束事を決める土台'],
      atexit: ['import atexit', '標準ライブラリ：終了時処理。プログラム終了時に処理を実行'],
      traceback: ['import traceback', '標準ライブラリ：エラー経路表示。エラーの発生経路を表示・取得'],
      __future__: ['import __future__', '標準ライブラリ：将来機能の有効化。新しい書き方を先取り有効化'],
      gc: ['import gc', '標準ライブラリ：メモリ回収。ガベージコレクションの操作'],
      inspect: ['import inspect', '標準ライブラリ：中身の調査。関数やクラスの情報を調べる'],
      annotationlib: ['import annotationlib', '標準ライブラリ：注釈の調査。型注釈を調べる機能'],
      site: ['import site', '標準ライブラリ：起動時設定。サイト固有の設定フック'],
      code: ['import code', '標準ライブラリ：対話実行の土台。インタープリターの基底クラス'],
      codeop: ['import codeop', '標準ライブラリ：コード変換補助。Pythonコードのコンパイル補助'],
      zipimport: ['import zipimport', '標準ライブラリ：zipから読込。zip書庫からモジュールを読み込む'],
      pkgutil: ['import pkgutil', '標準ライブラリ：パッケージ補助。パッケージ拡張のユーティリティ'],
      modulefinder: ['import modulefinder', '標準ライブラリ：使用モジュール検索。スクリプトが使うモジュールを探す'],
      runpy: ['import runpy', '標準ライブラリ：モジュール実行。モジュールを探して実行する'],
      importlib: ['import importlib', '標準ライブラリ：インポート実装。importの仕組みを操作する'],
      ast: ['import ast', '標準ライブラリ：構文木。コードを木構造として解析'],
      symtable: ['import symtable', '標準ライブラリ：記号表。コンパイラの記号表へのアクセス'],
      token: ['import token', '標準ライブラリ：字句の定数。解析で使うトークンの定数'],
      keyword: ['import keyword', '標準ライブラリ：予約語判定。予約語かどうかを判定する'],
      tokenize: ['import tokenize', '標準ライブラリ：字句分割。Pythonソースを字句に分ける'],
      tabnanny: ['import tabnanny', '標準ライブラリ：字下げ検査。曖昧なインデントを検出'],
      pyclbr: ['import pyclbr', '標準ライブラリ：モジュール閲覧補助。モジュールブラウザーの補助'],
      py_compile: ['import py_compile', '標準ライブラリ：バイトコード化。ソースをバイトコードに変換'],
      compileall: ['import compileall', '標準ライブラリ：一括変換。ライブラリを一括バイトコンパイル'],
      dis: ['import dis', '標準ライブラリ：バイトコード表示。バイトコードを読みやすく表示'],
      pickletools: ['import pickletools', '標準ライブラリ：pickle解析。pickleデータの解析ツール'],
      opcode: ['import opcode', '標準ライブラリ：命令コード情報。バイトコード命令の情報'],
      msvcrt: ['import msvcrt', '標準ライブラリ：Windows実行時機能。MS VC++ランタイムの機能'],
      winreg: ['import winreg', '標準ライブラリ：レジストリ操作。Windowsレジストリへのアクセス'],
      winsound: ['import winsound', '標準ライブラリ：音声再生。Windowsでの音の再生'],
      nt: ['import nt', '標準ライブラリ：Windows低水準OS。Windowsの低水準OS機能'],
      ntpath: ['import ntpath', '標準ライブラリ：Windowsパス操作。Windows形式のパス名操作'],
      nturl2path: ['import nturl2path', '標準ライブラリ：URLパス変換。URLとWindowsパスの変換'],
      shlex: ['import shlex', '標準ライブラリ：シェル字句解析。シェル風の文字列分割'],
      posix: ['import posix', '標準ライブラリ：POSIX機能。POSIXシステムコールの集まり'],
      pwd: ['import pwd', '標準ライブラリ：ユーザー情報。パスワードデータベース参照'],
      grp: ['import grp', '標準ライブラリ：グループ情報。グループデータベース参照'],
      termios: ['import termios', '標準ライブラリ：端末制御。POSIX端末の設定制御'],
      tty: ['import tty', '標準ライブラリ：端末補助。端末制御の補助関数'],
      pty: ['import pty', '標準ライブラリ：疑似端末。疑似端末のユーティリティ'],
      fcntl: ['import fcntl', '標準ライブラリ：ファイル制御。fcntl・ioctlシステムコール'],
      resource: ['import resource', '標準ライブラリ：資源使用情報。プロセスの資源使用量'],
      syslog: ['import syslog', '標準ライブラリ：システムログ。Unixのsyslogへ記録'],
      posixpath: ['import posixpath', '標準ライブラリ：Unixパス操作。Unix形式のパス名操作'],
      antigravity: ['import antigravity', '標準ライブラリ：空飛ぶ見本。ブラウザで漫画を開くお遊び'],
      this: ['import this', '標準ライブラリ：Pythonの禅。importで格言を表示する'],
      encodings: ['import encodings', '標準ライブラリ：文字コード集。各種文字コードの実装集'],
      genericpath: ['import genericpath', '標準ライブラリ：共通パス操作。OS共通のパス操作の土台'],
      pyexpat: ['import pyexpat', '標準ライブラリ：XML解析部品。Expat XMLパーサーの部品']
    },
    c: {
      printf: ['int printf(const char *書式, ...)', '書式に合わせて画面に表示する。%d=整数、%f=小数、%s=文字列、%c=文字'],
      scanf: ['int scanf(const char *書式, ...)', 'キーボードから読み取る。変数には & を付けて渡す'],
      puts: ['int puts(const char *文字列)', '文字列を表示して改行する'],
      putchar: ['int putchar(int 文字)', '1文字を表示する'],
      getchar: ['int getchar(void)', '1文字を読み取る'],
      fprintf: ['int fprintf(FILE *先, const char *書式, ...)', 'ファイルや stderr に書式付きで書く'],
      sprintf: ['int sprintf(char *先, const char *書式, ...)', '書式付き文字列を配列に作る'],
      snprintf: ['int snprintf(char *先, size_t 最大, const char *書式, ...)', '最大文字数を守って書式付き文字列を作る'],
      strlen: ['size_t strlen(const char *文字列)', '文字列の長さ（終端の \\0 を除く）を返す'],
      strcpy: ['char *strcpy(char *先, const char *元)', '文字列をコピーする'],
      strncpy: ['char *strncpy(char *先, const char *元, size_t 最大)', '最大文字数まで文字列をコピーする'],
      strcat: ['char *strcat(char *先, const char *元)', '文字列を後ろにつなげる'],
      strcmp: ['int strcmp(const char *a, const char *b)', '文字列を比べる。同じなら0（== では比べられない）'],
      atoi: ['int atoi(const char *文字列)', '文字列を整数に変換する'],
      atof: ['double atof(const char *文字列)', '文字列を小数に変換する'],
      malloc: ['void *malloc(size_t バイト数)', 'メモリを確保する。使い終わったら free する'],
      calloc: ['void *calloc(size_t 個数, size_t サイズ)', '0で埋めたメモリを確保する'],
      realloc: ['void *realloc(void *元, size_t バイト数)', '確保したメモリの大きさを変える'],
      free: ['void free(void *ポインタ)', 'malloc で確保したメモリを返す'],
      fopen: ['FILE *fopen(const char *名前, const char *モード)', 'ファイルを開く。失敗すると NULL'],
      fclose: ['int fclose(FILE *ファイル)', 'ファイルを閉じる'],
      fgets: ['char *fgets(char *先, int 最大, FILE *ファイル)', '1行読み取る'],
      abs: ['int abs(int x)', '整数の絶対値を返す'],
      fabs: ['double fabs(double x)', '小数の絶対値を返す'],
      sqrt: ['double sqrt(double x)', '平方根を返す'],
      pow: ['double pow(double a, double b)', 'aのb乗を返す'],
      sin: ['double sin(double ラジアン)', '正弦を返す'],
      cos: ['double cos(double ラジアン)', '余弦を返す'],
      rand: ['int rand(void)', '乱数を返す（srand で種をまく）'],
      srand: ['void srand(unsigned int 種)', '乱数の種を設定する'],
      exit: ['void exit(int 終了コード)', 'プログラムを終了する'],
      main: ['int main(void)', 'プログラムの入口。ここから実行が始まる']
    },
    java: {
      println: ['void println(...)', '表示して改行する（System.out.println）'],
      print: ['void print(...)', '改行せずに表示する（System.out.print）'],
      printf: ['PrintStream printf(String 書式, Object... 値)', '書式に合わせて表示する。%d=整数、%f=小数、%s=文字列、%n=改行'],
      length: ['int length() / length', '文字列は length()、配列は length で長さが分かる'],
      charAt: ['char charAt(int 位置)', 'その位置の文字を返す（0から数える）'],
      substring: ['String substring(int 開始, int 終了)', '部分文字列を取り出す'],
      equals: ['boolean equals(Object 相手)', '中身が同じか比べる（文字列は == ではなく equals）'],
      parseInt: ['static int parseInt(String 文字列)', '文字列を整数に変換する（Integer.parseInt）'],
      parseDouble: ['static double parseDouble(String 文字列)', '文字列を小数に変換する（Double.parseDouble）'],
      valueOf: ['static String valueOf(...)', '文字列に変換する'],
      nextLine: ['String nextLine()', '1行読み取る（Scanner）'],
      nextInt: ['int nextInt()', '整数を読み取る（Scanner）'],
      nextDouble: ['double nextDouble()', '小数を読み取る（Scanner）'],
      add: ['boolean add(要素)', 'リストの最後に追加する'],
      get: ['要素 get(int 位置)', 'リストのその位置の要素を返す'],
      size: ['int size()', 'リストや集合の要素数を返す'],
      remove: ['要素 remove(int 位置)', 'その位置の要素を取り除く'],
      contains: ['boolean contains(Object 要素)', '含まれているか調べる'],
      toString: ['String toString()', '文字列に変換する'],
      main: ['public static void main(String[] args)', 'プログラムの入口。ここから実行が始まる']
    },
    kotlin: {
      println: ['fun println(値)', '表示して改行する'],
      print: ['fun print(値)', '改行せずに表示する'],
      readLine: ['fun readLine(): String?', '1行読み取る。終わりでは null'],
      readln: ['fun readln(): String', '1行読み取る'],
      toInt: ['fun String.toInt(): Int', '文字列を整数に変換する'],
      toDouble: ['fun String.toDouble(): Double', '文字列を小数に変換する'],
      toString: ['fun toString(): String', '文字列に変換する'],
      length: ['val length: Int', '文字列の長さ'],
      size: ['val size: Int', 'リストなどの要素数（size() ではない）'],
      listOf: ['fun listOf(要素...): List', '書き換えできないリストを作る'],
      mutableListOf: ['fun mutableListOf(要素...): MutableList', '書き換えできるリストを作る'],
      mapOf: ['fun mapOf(キー to 値...): Map', '辞書（キーと値の組）を作る'],
      mutableMapOf: ['fun mutableMapOf(...): MutableMap', '書き換えできる辞書を作る'],
      joinToString: ['fun joinToString(separator, prefix, postfix): String', '要素をつないで1つの文字列にする'],
      sorted: ['fun sorted(): List', '並び替えた新しいリストを返す'],
      filter: ['fun filter(条件): List', '条件に合う要素だけ集める'],
      map: ['fun map(変換): List', '各要素を変換したリストを作る'],
      forEach: ['fun forEach(処理)', '各要素に処理を行う'],
      main: ['fun main()', 'プログラムの入口。ここから実行が始まる']
    },
    javascript: {
      log: ['console.log(...値)', 'コンソールに表示する'],
      error: ['console.error(...値)', 'エラーとしてコンソールに表示する'],
      warn: ['console.warn(...値)', '警告としてコンソールに表示する'],
      parseInt: ['parseInt(文字列, 基数) -> 数値', '文字列を整数に変換する'],
      parseFloat: ['parseFloat(文字列) -> 数値', '文字列を小数に変換する'],
      Number: ['Number(値) -> 数値', '数値に変換する'],
      String: ['String(値) -> 文字列', '文字列に変換する'],
      Boolean: ['Boolean(値) -> true/false', '真偽値に変換する'],
      Array: ['Array(...)', '配列を作る'],
      Object: ['Object', 'オブジェクトの元になる型'],
      prompt: ['prompt(質問) -> 文字列', '入力ダイアログを出して文字列を受け取る'],
      alert: ['alert(値)', 'ダイアログで表示する'],
      length: ['length', '文字列・配列の長さ'],
      push: ['push(要素) -> 新しい長さ', '配列の最後に追加する'],
      pop: ['pop() -> 要素', '配列の最後を取り出して消す'],
      map: ['map(変換) -> 配列', '各要素を変換した新しい配列を作る'],
      filter: ['filter(条件) -> 配列', '条件に合う要素だけ集める'],
      forEach: ['forEach(処理)', '各要素に処理を行う'],
      join: ['join(区切り) -> 文字列', '配列をつないで文字列にする'],
      split: ['split(区切り) -> 配列', '文字列を区切って配列にする'],
      trim: ['trim() -> 文字列', '前後の空白を取り除く'],
      toString: ['toString() -> 文字列', '文字列に変換する'],
      querySelector: ['document.querySelector(セレクタ)', '条件に合う最初の要素を取り出す'],
      getElementById: ['document.getElementById(id)', 'idで要素を取り出す'],
      addEventListener: ['addEventListener(種類, 処理)', 'クリックなどの出来事に処理を付ける'],
      setTimeout: ['setTimeout(処理, ミリ秒)', '少し待ってから処理する'],
      setInterval: ['setInterval(処理, ミリ秒)', '一定間隔で繰り返す']
    },
    sql: {
      SELECT: ['SELECT 列 FROM 表', '表からデータを取り出す'],
      FROM: ['FROM 表', 'どの表から取り出すか'],
      WHERE: ['WHERE 条件', '条件に合う行だけに絞る'],
      INSERT: ['INSERT INTO 表 (列) VALUES (値)', '行を追加する'],
      UPDATE: ['UPDATE 表 SET 列 = 値 WHERE 条件', '行を書き換える。WHEREを忘れると全部変わる'],
      DELETE: ['DELETE FROM 表 WHERE 条件', '行を消す。WHEREを忘れると全部消える'],
      CREATE: ['CREATE TABLE 表 (列 型, ...)', '表やものを作る'],
      DROP: ['DROP TABLE 表', '表そのものを消す（元に戻せない）'],
      ALTER: ['ALTER TABLE 表 ...', '表の形を変える'],
      JOIN: ['JOIN 表 ON 条件', '表同士をつなげる'],
      GROUP: ['GROUP BY 列', '同じ値ごとにまとめる'],
      ORDER: ['ORDER BY 列', '並び替える'],
      HAVING: ['HAVING 条件', 'まとめた後の集計に条件を付ける'],
      LIMIT: ['LIMIT 件数', '取り出す件数を制限する'],
      COUNT: ['COUNT(*) -> 件数', '行の数を数える'],
      SUM: ['SUM(列) -> 合計', '列の合計を返す'],
      AVG: ['AVG(列) -> 平均', '列の平均を返す'],
      MAX: ['MAX(列) -> 最大', '一番大きい値を返す'],
      MIN: ['MIN(列) -> 最小', '一番小さい値を返す'],
      DISTINCT: ['SELECT DISTINCT 列', '重複を取り除いて取り出す'],
      PRIMARY: ['PRIMARY KEY', '行を1つに決める主キー'],
      NULL: ['NULL', '値が入っていないこと'],
      TRANSACTION: ['BEGIN TRANSACTION ... COMMIT', 'まとめて成功か、まとめて取り消しかにする']
    },
    css: {
      color: ['color: 色;', '文字の色'],
      background: ['background: 色や画像;', '背景'],
      'background-color': ['background-color: 色;', '背景色'],
      'font-size': ['font-size: 大きさ;', '文字の大きさ'],
      'font-family': ['font-family: 書体名;', '書体'],
      'font-weight': ['font-weight: 太さ;', '文字の太さ（normal / bold / 数値）'],
      margin: ['margin: 余白;', '外側の余白'],
      padding: ['padding: 余白;', '内側の余白'],
      border: ['border: 太さ 種類 色;', '枠線'],
      width: ['width: 幅;', '幅'],
      height: ['height: 高さ;', '高さ'],
      display: ['display: block / inline / flex / grid / none;', '表示のしかた'],
      position: ['position: static / relative / absolute / fixed;', '配置の基準'],
      top: ['top: 位置;', '上からの位置（positionと一緒に使う）'],
      left: ['left: 位置;', '左からの位置（positionと一緒に使う）'],
      'text-align': ['text-align: left / center / right;', '文字のそろえ方'],
      'line-height': ['line-height: 高さ;', '行の高さ'],
      flex: ['display: flex;', '横並びなどの柔軟な配置'],
      grid: ['display: grid;', '格子状の配置'],
      gap: ['gap: 間隔;', 'flex / grid の要素同士の間隔'],
      'justify-content': ['justify-content: そろえ方;', '主方向のそろえ方（flex / grid）'],
      'align-items': ['align-items: そろえ方;', '交差方向のそろえ方（flex / grid）'],
      opacity: ['opacity: 0〜1;', '不透明度（0で透明）'],
      overflow: ['overflow: visible / hidden / auto;', 'はみ出しの扱い'],
      cursor: ['cursor: pointer など;', 'マウスカーソルの形'],
      transition: ['transition: 対象 時間;', '変化をなめらかにする'],
      animation: ['animation: 名前 時間;', 'アニメーションを付ける'],
      transform: ['transform: rotate() / scale() など;', '回転・拡大などの変形'],
      'border-radius': ['border-radius: 半径;', '角の丸み'],
      'box-shadow': ['box-shadow: 横 縦 ぼかし 色;', '影'],
      'z-index': ['z-index: 数値;', '重なりの順番（大きいほど手前）']
    },
    web: {
      div: ['<div>...</div>', 'まとまりを作る箱'],
      span: ['<span>...</span>', '文の一部をまとめる'],
      p: ['<p>...</p>', '段落'],
      a: ['<a href="行き先">文字</a>', 'リンク'],
      img: ['<img src="画像" alt="説明">', '画像'],
      ul: ['<ul><li>...</li></ul>', '箇条書き（・付き）'],
      ol: ['<ol><li>...</li></ol>', '番号付きリスト'],
      li: ['<li>項目</li>', 'リストの項目'],
      table: ['<table><tr><td>...</td></tr></table>', '表'],
      form: ['<form>...</form>', '入力フォーム'],
      input: ['<input type="text">', '入力欄'],
      button: ['<button>文字</button>', 'ボタン'],
      h1: ['<h1>見出し</h1>', '一番大きな見出し（h1〜h6）'],
      head: ['<head>...</head>', '題名や設定など、画面に出ない部分'],
      body: ['<body>...</body>', '画面に表示される部分'],
      title: ['<title>題名</title>', 'タブに出る題名'],
      script: ['<script>...</script>', 'JavaScriptを書く場所'],
      style: ['<style>...</style>', 'CSSを書く場所'],
      link: ['<link rel="stylesheet" href="...">', '外部ファイル（CSSなど）を読み込む'],
      meta: ['<meta charset="utf-8">', '文字コードなどの情報'],
      header: ['<header>...</header>', 'ページや区画の頭の部分'],
      footer: ['<footer>...</footer>', 'ページや区画の終わりの部分'],
      nav: ['<nav>...</nav>', '案内（メニュー）のまとまり'],
      main: ['<main>...</main>', '中心の内容'],
      section: ['<section>...</section>', '区画'],
      article: ['<article>...</article>', '独立した記事'],
      canvas: ['<canvas></canvas>', '絵を描く場所（JavaScriptで描く）'],
      br: ['<br>', '改行'],
      hr: ['<hr>', '横線']
    }
  };
  BUILTIN.web = Object.assign({}, BUILTIN.web, BUILTIN.javascript, BUILTIN.css);

  /* ---------- 定義の解析 ---------- */
  function splitParams(s) {
    var out = [], depth = 0, cur = '', i, ch;
    for (i = 0; i < s.length; i++) {
      ch = s[i];
      if ('([{<'.indexOf(ch) >= 0) depth++;
      if (')]}>'.indexOf(ch) >= 0) depth--;
      if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out.filter(Boolean);
  }

  function paramInfo(modeName, p) {
    var name = '', type = '', def = '';
    var eq = p.indexOf('=');
    if (eq >= 0 && (modeName === 'python' || modeName === 'kotlin' || modeName === 'javascript' || modeName === 'web')) {
      def = p.slice(eq + 1).trim(); p = p.slice(0, eq).trim();
    }
    if (modeName === 'python' || modeName === 'kotlin') {
      var c = p.indexOf(':');
      if (c >= 0) { name = p.slice(0, c).trim(); type = p.slice(c + 1).trim(); }
      else name = p.trim();
    } else if (modeName === 'c' || modeName === 'java') {
      var m = p.match(/^(.*?)([A-Za-z_$][\w$]*)(\s*\[\s*\])?$/);
      if (m && m[1].trim()) { type = (m[1].trim() + (m[3] ? '[]' : '')); name = m[2]; }
      else name = p.trim();
    } else {
      name = p.replace(/^\.\.\./, '').trim();
    }
    name = name.replace(/^(vararg|val|var|final)\s+/, '');
    return { name: name, type: type, def: def, raw: p };
  }

  function parseDefs(code, modeName) {
    var lines = code.split('\n'), defs = {}, vars = {}, i, line, m;
    function addFunc(name, sig, params, ret, lineNo, doc) {
      if (!name) return;
      defs[name] = { kind: 'function', name: name, sig: sig, params: params || [], ret: ret || '', line: lineNo, doc: doc || '' };
    }
    for (i = 0; i < lines.length; i++) {
      line = lines[i];
      var t = line.trim();
      if (modeName === 'python') {
        m = t.match(/^def\s+([A-Za-z_]\w*)\s*\((.*)\)\s*(?:->\s*([^:]+))?\s*:/);
        if (m) {
          var ps = splitParams(m[2]).map(function (p) { return paramInfo('python', p); });
          var doc = '';
          for (var j = i + 1; j < Math.min(i + 3, lines.length); j++) {
            var dm = lines[j].trim().match(/^(?:r|u)?("""|'''|"|')(.*)$/);
            if (dm) { doc = dm[2].replace(/("""|'''|"|')\s*$/, '').trim(); break; }
            if (lines[j].trim()) break;
          }
          addFunc(m[1], 'def ' + m[1] + '(' + m[2].trim() + ')' + (m[3] ? ' -> ' + m[3].trim() : ''), ps, m[3] ? m[3].trim() : '', i + 1, doc);
          continue;
        }
        m = t.match(/^class\s+([A-Za-z_]\w*)\s*(?:\(([^)]*)\))?\s*:/);
        if (m) { defs[m[1]] = { kind: 'class', name: m[1], sig: 'class ' + m[1] + (m[2] ? '(' + m[2] + ')' : ''), line: i + 1, doc: m[2] ? '親クラス：' + m[2] : '' }; continue; }
        m = line.match(/^([A-Za-z_]\w*)\s*(?::\s*([^=]+?))?\s*=(?!=)\s*(.+)$/);
        if (m && !vars[m[1]]) vars[m[1]] = { kind: 'variable', name: m[1], type: m[2] ? m[2].trim() : guessPyType(m[3]), line: i + 1, init: m[3].trim() };
      } else if (modeName === 'c') {
        m = t.match(/^(?:static\s+|inline\s+)?([A-Za-z_][\w\s\*]*?)\s+([A-Za-z_]\w*)\s*\(([^;{}]*)\)\s*(\{|;)/);
        if (m && !/^(if|while|for|switch|return)$/.test(m[2]) && !/^(if|while|for|switch)$/.test(m[1].trim())) {
          var ps2 = (m[3].trim() === 'void' || !m[3].trim()) ? [] : splitParams(m[3]).map(function (p) { return paramInfo('c', p); });
          addFunc(m[2], m[1].trim() + ' ' + m[2] + '(' + m[3].trim() + ')', ps2, m[1].trim(), i + 1, '');
          continue;
        }
        m = t.match(/^(?:struct|enum|union)\s+([A-Za-z_]\w*)\s*\{/);
        if (m) { defs[m[1]] = { kind: 'class', name: m[1], sig: t.replace(/\s*\{$/, ''), line: i + 1, doc: '' }; continue; }
        m = t.match(/^(int|double|float|char|long|short|unsigned[\w\s]*|size_t|bool)\s+([A-Za-z_]\w*)\s*(\[[^\]]*\])?\s*(?:=\s*([^;]+))?;/);
        if (m && !vars[m[2]]) vars[m[2]] = { kind: 'variable', name: m[2], type: m[1] + (m[3] || ''), line: i + 1, init: m[4] ? m[4].trim() : '' };
      } else if (modeName === 'java') {
        m = t.match(/^(?:public|private|protected|static|final|abstract|\s)*\s*([A-Za-z_][\w<>\[\],\s]*?)\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*(?:throws[^{]+)?\{/);
        if (m && !/^(if|while|for|switch|catch|return|new)$/.test(m[2])) {
          var ps3 = splitParams(m[3]).map(function (p) { return paramInfo('java', p); });
          addFunc(m[2], m[1].trim() + ' ' + m[2] + '(' + m[3].trim() + ')', ps3, m[1].trim(), i + 1, '');
          continue;
        }
        m = t.match(/^(?:public\s+|private\s+|protected\s+)?(?:final\s+|abstract\s+)?(class|interface|enum)\s+([A-Za-z_]\w*)/);
        if (m) { defs[m[2]] = { kind: 'class', name: m[2], sig: m[1] + ' ' + m[2], line: i + 1, doc: '' }; continue; }
        m = t.match(/^(?:final\s+)?(int|double|float|long|short|byte|char|boolean|String|var)\s+([A-Za-z_]\w*)\s*(?:=\s*([^;]+))?;/);
        if (m && !vars[m[2]]) vars[m[2]] = { kind: 'variable', name: m[2], type: m[1], line: i + 1, init: m[3] ? m[3].trim() : '' };
      } else if (modeName === 'kotlin') {
        m = t.match(/^(?:private\s+|public\s+|internal\s+|protected\s+)?fun\s+(?:<[^>]+>\s*)?(?:[\w.]+\.)?([A-Za-z_]\w*)\s*\(([^)]*)\)\s*(?::\s*([^{=]+))?/);
        if (m) {
          var ps4 = splitParams(m[2]).map(function (p) { return paramInfo('kotlin', p); });
          addFunc(m[1], 'fun ' + m[1] + '(' + m[2].trim() + ')' + (m[3] ? ': ' + m[3].trim() : ''), ps4, m[3] ? m[3].trim() : '', i + 1, '');
          continue;
        }
        m = t.match(/^(?:data\s+|sealed\s+|open\s+|abstract\s+)?(class|object|interface)\s+([A-Za-z_]\w*)/);
        if (m) { defs[m[2]] = { kind: 'class', name: m[2], sig: m[1] + ' ' + m[2], line: i + 1, doc: '' }; continue; }
        m = t.match(/^(val|var)\s+([A-Za-z_]\w*)\s*(?::\s*([^=]+?))?\s*(?:=\s*(.+))?$/);
        if (m && !vars[m[2]]) vars[m[2]] = { kind: 'variable', name: m[2], type: m[3] ? m[3].trim() : '', line: i + 1, init: (m[4] || '').trim(), note: m[1] === 'val' ? 'val（書き換えできない）' : 'var（書き換えできる）' };
      } else if (modeName === 'javascript' || modeName === 'web') {
        m = t.match(/^(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(([^)]*)\)/);
        if (m) {
          var ps5 = splitParams(m[2]).map(function (p) { return paramInfo('javascript', p); });
          addFunc(m[1], 'function ' + m[1] + '(' + m[2].trim() + ')', ps5, '', i + 1, '');
          continue;
        }
        m = t.match(/^(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\(([^)]*)\)\s*=>/);
        if (m) {
          var ps6 = splitParams(m[2]).map(function (p) { return paramInfo('javascript', p); });
          addFunc(m[1], m[1] + ' = (' + m[2].trim() + ') => …', ps6, '', i + 1, '');
          continue;
        }
        m = t.match(/^class\s+([A-Za-z_$][\w$]*)/);
        if (m) { defs[m[1]] = { kind: 'class', name: m[1], sig: 'class ' + m[1], line: i + 1, doc: '' }; continue; }
        m = t.match(/^(const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?:=\s*(.+?));?$/);
        if (m && !vars[m[2]]) vars[m[2]] = { kind: 'variable', name: m[2], type: guessJsType(m[3] || ''), line: i + 1, init: (m[3] || '').trim(), note: m[1] === 'const' ? 'const（書き換えできない）' : m[1] };
      } else if (modeName === 'sql') {
        m = t.match(/^CREATE\s+(?:TEMP\s+|TEMPORARY\s+)?TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?["'`]?([A-Za-z_]\w*)/i);
        if (m) { defs[m[1]] = { kind: 'table', name: m[1], sig: '表 ' + m[1], line: i + 1, doc: 'このコードで作っている表' }; continue; }
        m = t.match(/^CREATE\s+(?:OR\s+REPLACE\s+)?(?:FUNCTION|PROCEDURE|VIEW)\s+["'`]?([A-Za-z_]\w*)/i);
        if (m) { defs[m[1]] = { kind: 'function', name: m[1], sig: m[0], params: [], ret: '', line: i + 1, doc: 'このコードで作っているもの' }; }
      } else if (modeName === 'css') {
        m = t.match(/^([.#][A-Za-z_-][\w-]*)\s*[,{]/);
        if (m) {
          var nm = m[1].slice(1);
          if (!defs[nm]) defs[nm] = { kind: 'class', name: m[1], sig: m[1] + ' { … }', line: i + 1, doc: m[1][0] === '.' ? 'クラスセレクタ（class="' + nm + '" に当たる）' : 'idセレクタ（id="' + nm + '" に当たる）' };
        }
        m = t.match(/^@keyframes\s+([A-Za-z_-][\w-]*)/);
        if (m) defs[m[1]] = { kind: 'function', name: m[1], sig: '@keyframes ' + m[1], params: [], ret: '', line: i + 1, doc: 'アニメーションの名前' };
      }
    }
    return { defs: defs, vars: vars };
  }

  function guessPyType(v) {
    v = (v || '').trim();
    if (/^-?\d+$/.test(v)) return 'int（整数）';
    if (/^-?\d+\.\d+$/.test(v)) return 'float（小数）';
    if (/^(f|r|b)?["']/.test(v)) return 'str（文字列）';
    if (/^\[/.test(v)) return 'list（リスト）';
    if (/^\{/.test(v)) return 'dict / set';
    if (/^\(/.test(v)) return 'tuple（タプル）';
    if (/^(True|False)$/.test(v)) return 'bool（真偽）';
    if (/^input\s*\(/.test(v)) return 'str（inputの結果は文字列）';
    if (/^(int|float|str|bool|list|dict|set|len)\s*\(/.test(v)) return RegExp.$1;
    return '';
  }
  function guessJsType(v) {
    v = (v || '').trim();
    if (/^-?\d+(\.\d+)?$/.test(v)) return '数値';
    if (/^["'`]/.test(v)) return '文字列';
    if (/^\[/.test(v)) return '配列';
    if (/^\{/.test(v)) return 'オブジェクト';
    if (/^(true|false)$/.test(v)) return '真偽値';
    return '';
  }

  /* 呼び出しの引数と、定義の型・個数・名前が合っているか */
  function callWarning(modeName, def, lineText, wordEnd) {
    if (!def || !def.params || !def.params.length) return '';
    var rest = lineText.slice(wordEnd);
    var m = rest.match(/^\s*\((.*)\)/);
    if (!m) return '';
    var args = splitParams(m[1]);
    var warns = [];
    var params = def.params.filter(function (p) { return p.name !== '/' && p.name !== '*'; });
    var posParams = [], kwonly = [], afterStar = false, hasStar = false, hasKwargs = false;
    params.forEach(function (p) {
      if (/^\*\*/.test(p.name)) { hasKwargs = true; hasStar = true; }
      else if (/^\*/.test(p.name) || /^\.\.\./.test(p.name) || /\.\.\./.test(p.raw || '')) { hasStar = true; afterStar = true; }
      else if (afterStar && (modeName === 'python')) kwonly.push(p);
      else posParams.push(p);
    });
    var bound = {}, posCount = 0;
    args.forEach(function (a0) {
      var a = a0.trim();
      if (/^\*\*/.test(a) || /^\*/.test(a) || /^\.\.\./.test(a)) { hasStar = true; return; }
      var kwm = a.match(/^([A-Za-z_]\w*)\s*=(?!=)\s*(.+)$/);
      var p = null, val = a;
      if (kwm && (modeName === 'python' || modeName === 'kotlin')) {
        val = kwm[2].trim();
        p = posParams.concat(kwonly).filter(function (q) { return q.name === kwm[1]; })[0] || null;
        if (!p && !hasKwargs) warns.push('⚠ 「' + kwm[1] + '」という引数はありません');
        else if (p && bound[p.name]) warns.push('⚠ 引数「' + p.name + '」に値が2回渡されています');
        else if (p) bound[p.name] = 1;
      } else {
        p = posParams[posCount] || null;
        posCount++;
        if (p) bound[p.name] = 1;
      }
      if (p && p.type) {
        var isStr = /^["']/.test(val) || /^f["']/.test(val);
        var isNum = /^-?\d+(\.\d+)?$/.test(val);
        var type = p.type.toLowerCase();
        var numType = /^(int|float|double|long|short|byte|number|integer|real)/.test(type);
        var strType = /^(str|string|char\s*\*|char\[\])/.test(type);
        if (isStr && numType) warns.push('⚠ 引数「' + p.name + '」は ' + p.type + ' 型のはずですが、文字列 ' + val + ' を渡しています');
        else if (isNum && strType) warns.push('⚠ 引数「' + p.name + '」は ' + p.type + ' 型のはずですが、数値 ' + val + ' を渡しています');
      }
    });
    if (!hasStar) {
      if (posCount > posParams.length && modeName !== 'javascript' && modeName !== 'web')
        warns.push('⚠ 引数が多すぎます（位置で受け取るのは ' + posParams.length + ' 個、渡しているのは ' + posCount + ' 個）');
      var missing = posParams.concat(kwonly).filter(function (p) {
        return p.name && !p.def && !bound[p.name] && p.name !== 'self' && p.name !== 'cls';
      });
      if (missing.length && modeName !== 'javascript' && modeName !== 'web')
        warns.push('⚠ 引数が足りません（「' + missing.map(function (p) { return p.name; }).join('」「') + '」が渡されていません。初期値のある引数は省略できます）');
      if (missing.length && (modeName === 'javascript' || modeName === 'web'))
        warns.push('⚠ 引数が足りないかもしれません（「' + missing.map(function (p) { return p.name; }).join('」「') + '」は undefined になります）');
    }
    return warns.join('<br>');
  }

  function buildHint(word, lineText, wordStart, wordEnd) {
    var modeName = mode();
    if (modeName === 'text' || modeName === 'binary') return '';
    var code = editor.value;
    var parsed = parseDefs(code, modeName);
    var def = parsed.defs[word] || (modeName === 'sql' ? parsed.defs[word.toLowerCase()] : null);
    var html = '';
    if (def) {
      var kindLabel = def.kind === 'class' ? 'クラス' : def.kind === 'table' ? '表' : '関数';
      html += '<div class="hh-sig"><span class="hh-kind">(' + kindLabel + ')</span> ' + esc(def.sig) + '</div>';
      if (def.params && def.params.length) {
        html += '<div class="hh-sec">引数</div>';
        def.params.forEach(function (p) {
          html += '<div class="hh-row"><b>' + esc(p.name) + '</b>' +
            (p.type ? '：<span class="hh-type">' + esc(p.type) + '</span> 型' : '') +
            (p.def ? '（省略すると ' + esc(p.def) + '）' : '') + '</div>';
        });
      } else if (def.kind === 'function') {
        html += '<div class="hh-row">引数：なし</div>';
      }
      if (def.ret) html += '<div class="hh-row">戻り値：<span class="hh-type">' + esc(def.ret) + '</span> 型</div>';
      if (def.doc) html += '<div class="hh-doc">' + esc(def.doc) + '</div>';
      html += '<div class="hh-where">' + def.line + '行目で定義しています</div>';
      var warn = callWarning(modeName, def, lineText, wordEnd);
      if (warn) html += '<div class="hh-warn">' + warn + '</div>';
      return html;
    }
    var v = parsed.vars[word];
    if (v) {
      html += '<div class="hh-sig"><span class="hh-kind">(変数)</span> ' + esc(v.name) + (v.type ? '：<span class="hh-type">' + esc(v.type) + '</span>' : '') + '</div>';
      if (v.note) html += '<div class="hh-row">' + esc(v.note) + '</div>';
      if (v.init) html += '<div class="hh-row">最初の値：<code>' + esc(v.init.length > 60 ? v.init.slice(0, 60) + '…' : v.init) + '</code></div>';
      html += '<div class="hh-where">' + v.line + '行目で作っています</div>';
      return html;
    }
    /* 引数の名前そのものに合わせたとき */
    var names = Object.keys(parsed.defs);
    for (var i = 0; i < names.length; i++) {
      var d = parsed.defs[names[i]];
      if (!d.params) continue;
      for (var j = 0; j < d.params.length; j++) {
        if (d.params[j].name === word) {
          var p = d.params[j];
          html += '<div class="hh-sig"><span class="hh-kind">(引数)</span> ' + esc(p.name) + (p.type ? '：<span class="hh-type">' + esc(p.type) + '</span> 型' : '') + '</div>';
          html += '<div class="hh-row">関数 <b>' + esc(d.name) + '</b> の ' + (j + 1) + ' 番目の引数です</div>';
          if (p.def) html += '<div class="hh-row">省略すると ' + esc(p.def) + ' になります</div>';
          html += '<div class="hh-where">' + d.line + '行目で定義しています</div>';
          return html;
        }
      }
    }
    var table = BUILTIN[modeName] || {};
    var b = table[word] || table[word.toUpperCase()] || (modeName === 'web' ? (BUILTIN.javascript[word] || BUILTIN.css[word]) : null);
    if (b) {
      html += '<div class="hh-sig"><span class="hh-kind">(標準)</span> ' + esc(b[0]) + '</div>';
      html += '<div class="hh-doc">' + esc(b[1]) + '</div>';
      return html;
    }
    return '';
  }

  /* ---------- マウス位置 → 文字位置 ---------- */
  function posFromMouse(ev) {
    var rect = editor.getBoundingClientRect();
    var cs = getComputedStyle(editor);
    var padL = parseFloat(cs.paddingLeft) || 12;
    var padT = parseFloat(cs.paddingTop) || 12;
    var fontSize = parseFloat(cs.fontSize) || 14;
    var lineHeight = parseFloat(cs.lineHeight) || fontSize * 1.6;
    var wrap = editor.closest('.code-area') && editor.closest('.code-area').classList.contains('wrap-on');
    if (wrap) return null; /* 折り返し表示では位置がずれるため出さない */
    var y = ev.clientY - rect.top - padT + editor.scrollTop;
    var x = ev.clientX - rect.left - padL + editor.scrollLeft;
    if (y < 0 || x < 0) return null;
    var lineIdx = Math.floor(y / lineHeight);
    var lines = editor.value.split('\n');
    if (lineIdx >= lines.length) return null;
    var lineText = lines[lineIdx];
    if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d');
    measureCtx.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    /* タブを空白に広げて測り、元の位置へ戻す */
    var expanded = '', map = [], col = 0, i, ch;
    for (i = 0; i < lineText.length; i++) {
      ch = lineText[i];
      if (ch === '\t') {
        var n = 4 - (col % 4);
        for (var k = 0; k < n; k++) { expanded += ' '; map.push(i); col++; }
      } else { expanded += ch; map.push(i); col++; }
    }
    var lo = 0, hi = expanded.length;
    while (lo < hi) {
      var mid = Math.floor((lo + hi) / 2);
      if (measureCtx.measureText(expanded.slice(0, mid + 1)).width < x) lo = mid + 1;
      else hi = mid;
    }
    var charIdx = lo >= map.length ? lineText.length : map[lo];
    return { lineIdx: lineIdx, lineText: lineText, charIdx: charIdx };
  }

  function wordAt(lineText, idx) {
    var isWord = function (ch) { return ch && /[A-Za-z0-9_$-]/.test(ch) || (ch && ch.charCodeAt(0) > 127); };
    var s = idx, e = idx;
    if (!isWord(lineText[idx]) && isWord(lineText[idx - 1])) { s = idx - 1; e = idx - 1; }
    if (!isWord(lineText[s])) return null;
    while (s > 0 && isWord(lineText[s - 1])) s--;
    while (e < lineText.length && isWord(lineText[e])) e++;
    var word = lineText.slice(s, e).replace(/^-+|-+$/g, '');
    if (!word || /^\d+$/.test(word)) return null;
    var off = lineText.slice(s, e).indexOf(word);
    return { word: word, start: s + off, end: s + off + word.length };
  }

  /* 文字列・コメントの中かどうか（その行の範囲で判定） */
  function inStringOrComment(modeName, lineText, idx) {
    var i, ch, quote = null;
    for (i = 0; i < idx && i < lineText.length; i++) {
      ch = lineText[i];
      if (quote) {
        if (ch === '\\') { i++; continue; }
        if (ch === quote) quote = null;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
      if (modeName === 'python' && ch === '#') return true;
      if ((modeName === 'c' || modeName === 'java' || modeName === 'kotlin' || modeName === 'javascript' || modeName === 'web' || modeName === 'css') &&
          ch === '/' && lineText[i + 1] === '/') return true;
      if (modeName === 'sql' && ch === '-' && lineText[i + 1] === '-') return true;
      if (modeName === 'web' && lineText.slice(i, i + 4) === '<!--') return true;
    }
    return !!quote;
  }

  function hide() {
    if (timer) { clearTimeout(timer); timer = null; }
    if (tip) tip.style.display = 'none';
    lastWord = '';
  }

  function show(html, x, y) {
    tip.innerHTML = html;
    tip.style.display = 'block';
    var w = tip.offsetWidth, h = tip.offsetHeight;
    var left = x + 14, top = y + 18;
    if (left + w > window.innerWidth - 8) left = Math.max(8, x - w - 10);
    if (top + h > window.innerHeight - 8) top = Math.max(8, y - h - 12);
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  }

  function onMove(ev) {
    if (!enabled()) return;
    if (ev.buttons) { hide(); return; } /* ドラッグ中は出さない */
    var pos = posFromMouse(ev);
    if (!pos) { hide(); return; }
    var w = wordAt(pos.lineText, pos.charIdx);
    if (!w) { hide(); return; }
    if (inStringOrComment(mode(), pos.lineText, w.start)) { hide(); return; }
    var key = mode() + ':' + pos.lineIdx + ':' + w.start + ':' + w.word;
    if (key === lastWord && tip.style.display === 'block') return;
    if (timer) clearTimeout(timer);
    var cx = ev.clientX, cy = ev.clientY;
    timer = setTimeout(function () {
      var html = buildHint(w.word, pos.lineText, w.start, w.end);
      if (!html) { hide(); return; }
      lastWord = key;
      show(html, cx, cy);
    }, 350);
  }

  function init() {
    editor = document.getElementById('editor');
    if (!editor) return;
    tip = document.createElement('div');
    tip.id = 'hoverHint';
    tip.setAttribute('role', 'tooltip');
    tip.style.display = 'none';
    document.body.appendChild(tip);
    editor.addEventListener('mousemove', onMove);
    editor.addEventListener('mouseleave', hide);
    editor.addEventListener('scroll', hide);
    editor.addEventListener('keydown', hide);
    editor.addEventListener('mousedown', hide);
    editor.addEventListener('input', hide);
    window.addEventListener('resize', hide);
    /* 設定のチェックボックス */
    var chk = document.getElementById('hoverHintChk');
    if (chk) {
      chk.checked = enabled();
      chk.addEventListener('change', function () { setEnabled(chk.checked); });
    }
  }


  /* カーソル位置の名前のヒントを出す（Ctrl+K Ctrl+I / Ctrl+Shift+Space 用） */
  window.gengoHoverAtCaret = function () {
    if (!editor) init();
    if (!editor) return;
    var pos = editor.selectionStart;
    var before = editor.value.slice(0, pos);
    var lineIdx = before.split('\n').length - 1;
    var lineText = editor.value.split('\n')[lineIdx] || '';
    var col = pos - (before.lastIndexOf('\n') + 1);
    var w = wordAt(lineText, col);
    if (!w) return;
    var html = buildHint(w.word, lineText, w.start, w.end);
    if (!html) return;
    var rect = editor.getBoundingClientRect();
    var cs = getComputedStyle(editor);
    var lh = parseFloat(cs.lineHeight) || 22;
    show(html, rect.left + 60, rect.top + (parseFloat(cs.paddingTop) || 12) + lineIdx * lh - editor.scrollTop);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
