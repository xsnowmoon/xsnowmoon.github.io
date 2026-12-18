

(function () {
  "use strict";
  

  var COMPLETION_DATA = [
    
    ['annotation', '用語', 'アノテーション：変数や引数・戻り値に付ける型などの注釈'],
    ['argument', '用語', '実引数：関数を呼び出すときに渡す値'],
    ['attribute', '用語', '属性：オブジェクトに属する値（obj.x の x）'],
    ['awaitable', '用語', '待機可能：await 式で使えるオブジェクト'],
    ['bytecode', '用語', 'バイトコード：インタープリタが実行する内部表現'],
    ['callback', '用語', 'コールバック：あとで実行してもらうために渡す関数'],
    ['concurrency', '用語', '並行性：複数の処理を同時進行させること'],
    ['context', '用語', 'コンテキスト：文脈・実行時の環境や状態'],
    ['coroutine', '用語', 'コルーチン：中断と再開ができる関数（async def）'],
    ['CPython', '用語', 'CPython：python.org で配布される標準のPython実装'],
    ['deadlock', '用語', 'デッドロック：互いに待ち合って処理が進まない状態'],
    ['decorator', '用語', 'デコレータ：関数やクラスを変換する @ 付きの仕掛け'],
    ['descriptor', '用語', 'デスクリプタ：属性へのアクセス方法を決める仕組み'],
    ['dictionary', '用語', '辞書：キーと値の対応表のこと（dict型）'],
    ['docstring', '用語', 'ドキュメンテーション文字列：モジュールや関数の先頭に書く説明文'],
    ['dunder', '用語', 'ダンダー：__init__ など二重アンダースコアの通称'],
    ['EAFP', '用語', 'まず実行して例外で対処する書き方（許可より許しを請う）'],
    ['expression', '用語', '式：評価すると値になる部分'],
    ['f-string', '用語', 'f文字列：f"..." と書いて値を埋め込む文字列'],
    ['finder', '用語', 'ファインダ：import 時にモジュールを探す仕組み'],
    ['function', '用語', '関数：呼び出し側に値を返す一連の文'],
    ['generator', '用語', 'ジェネレータ：値を1つずつ生み出す仕組み（yield を使う）'],
    ['GIL', '用語', 'グローバルインタープリタロック：同時実行を1スレッドに制限する仕組み'],
    ['hashable', '用語', 'ハッシュ可能：辞書のキーや集合の要素にできること'],
    ['immutable', '用語', '不変：作ったあと値を変更できない（数値・文字列・タプル）'],
    ['index', '用語', 'インデックス：シーケンス内の位置を表す数（0始まり）'],
    ['iterable', '用語', 'イテラブル：要素を1つずつ取り出せるオブジェクト'],
    ['iterator', '用語', 'イテレータ：次の要素を順に返すオブジェクト'],
    ['key', '用語', 'キー：辞書で値を識別するためのもの'],
    ['loader', '用語', 'ローダー：モジュールを読み込む仕組み'],
    ['lock', '用語', 'ロック：同時に1つだけが使えるようにする仕組み'],
    ['mapping', '用語', 'マッピング：キーで値を引けるコンテナ（辞書など）'],
    ['metaclass', '用語', 'メタクラス：クラスを作るためのクラス'],
    ['method', '用語', 'メソッド：クラスの中で定義された関数'],
    ['module', '用語', 'モジュール：Pythonコードの組織単位（ファイル1つ分）'],
    ['mutable', '用語', '可変：作ったあと値を変更できる（リスト・辞書）'],
    ['namespace', '用語', '名前空間：変数が格納される場所'],
    ['package', '用語', 'パッケージ：モジュールをまとめたもの'],
    ['parameter', '用語', '仮引数：関数定義で受ける引数の名前'],
    ['parallelism', '用語', '並列性：複数の処理を実際に同時に実行すること'],
    ['PEP', '用語', 'Python拡張提案：新機能などの設計文書'],
    ['Pythonic', '用語', 'Pythonらしい書き方・考え方'],
    ['REPL', '用語', '対話型インタープリタの別名（読んで・評価して・表示する繰り返し）'],
    ['sequence', '用語', 'シーケンス：順序のある並び（リスト・文字列・タプル）'],
    ['statement', '用語', '文：式やキーワードからなる命令の単位'],
    ['subscript', '用語', '添字：[ ] の中に書く要素の指定'],
    ['t-string', '用語', 't文字列：t"..." と書くテンプレート文字列（3.14〜）'],
    ['token', '用語', 'トークン：字句解析で生まれるソースコードの最小単位'],
    
    ['False', 'キーワード', '偽を表す真偽値'],
    ['None', 'キーワード', '値がないことを表す'],
    ['True', 'キーワード', '真を表す真偽値'],
    ['and', 'キーワード', 'かつ（両方とも真のとき真）'],
    ['as', 'キーワード', '別名を付ける（import・with で使う）'],
    ['assert', 'キーワード', '条件が真かどうかを確かめる'],
    ['async', 'キーワード', '非同期の関数などを定義する'],
    ['await', 'キーワード', '非同期処理の完了を待つ'],
    ['break', 'キーワード', 'ループを途中で抜ける'],
    ['class', 'キーワード', 'クラスを定義する'],
    ['continue', 'キーワード', '次の繰り返しへ進む'],
    ['def', 'キーワード', '関数を定義する'],
    ['del', 'キーワード', '名前や要素を削除する'],
    ['elif', 'キーワード', 'でなければ、もし〜（else if）'],
    ['else', 'キーワード', 'でなければ'],
    ['except', 'キーワード', '例外を受け止める'],
    ['finally', 'キーワード', '最後に必ず実行する'],
    ['for', 'キーワード', '繰り返し（要素を1つずつ）'],
    ['from', 'キーワード', 'モジュールの一部を取り込む'],
    ['global', 'キーワード', 'グローバル変数を使う宣言'],
    ['if', 'キーワード', 'もし〜なら'],
    ['import', 'キーワード', 'モジュールを取り込む'],
    ['in', 'キーワード', '含まれているか／繰り返しの対象'],
    ['is', 'キーワード', '同じオブジェクトかどうか'],
    ['lambda', 'キーワード', '名前のない小さな関数を作る'],
    ['nonlocal', 'キーワード', '外側のスコープの変数を使う宣言'],
    ['not', 'キーワード', '否定（真偽を逆にする）'],
    ['or', 'キーワード', 'または（どちらか真なら真）'],
    ['pass', 'キーワード', '何もしない（仮置き）'],
    ['raise', 'キーワード', '例外を起こす'],
    ['return', 'キーワード', '値を返して関数を終える'],
    ['try', 'キーワード', '例外が起きるかもしれない処理を囲む'],
    ['while', 'キーワード', '条件が真の間繰り返す'],
    ['with', 'キーワード', '後片付け付きで使う（ファイルなど）'],
    ['yield', 'キーワード', 'ジェネレータで値を1つ返す'],
    
    ['abs', '関数', '絶対値を返す'],
    ['aiter', '関数', '非同期イテレータを返す（3.10〜）'],
    ['anext', '関数', '非同期イテレータの次の要素を待つ（3.10〜）'],
    ['ascii', '関数', '非ASCII文字をエスケープした表現を返す'],
    ['breakpoint', '関数', 'デバッガを呼び出す（3.7〜）'],
    ['classmethod', '関数', 'クラスメソッドにするデコレータ'],
    ['compile', '関数', '文字列をコードオブジェクトに変換する'],
    ['delattr', '関数', 'オブジェクトの属性を削除する'],
    ['exec', '関数', '文字列のコードを実行する'],
    ['frozendict', '関数', '変更できない辞書を作る（3.15〜）'],
    ['memoryview', '関数', 'バイト列をコピーせずに見るビューを作る'],
    ['sentinel', '関数', '目印専用の特別な値を作る（3.15〜）'],
    ['staticmethod', '関数', '静的メソッドにするデコレータ'],
    ['__import__', '関数', 'import文の裏側でモジュールを取り込む関数'],
    ['all', '関数', 'すべて真なら True を返す'],
    ['any', '関数', 'どれか1つでも真なら True を返す'],
    ['bin', '関数', '2進数の文字列にする'],
    ['callable', '関数', '呼び出し可能かどうかを調べる'],
    ['chr', '関数', '文字コードから文字を返す'],
    ['dir', '関数', '属性の一覧を返す'],
    ['divmod', '関数', '商と余りを組で返す'],
    ['enumerate', '関数', '番号（インデックス）付きで要素を取り出す'],
    ['eval', '関数', '文字列の式を評価する'],
    ['filter', '関数', '条件に合う要素だけを取り出す'],
    ['format', '関数', '書式に合わせて文字列にする'],
    ['getattr', '関数', '属性の値を取得する（既定値も指定できる）'],
    ['globals', '関数', 'グローバル変数の辞書を返す'],
    ['hasattr', '関数', '属性があるかどうかを調べる'],
    ['hash', '関数', 'ハッシュ値を返す'],
    ['help', '関数', 'ヘルプを表示する'],
    ['hex', '関数', '16進数の文字列にする'],
    ['id', '関数', 'オブジェクトの識別番号を返す'],
    ['input', '関数', 'キーボードからの入力を受け取る'],
    ['isinstance', '関数', 'その型のオブジェクトかどうかを調べる'],
    ['issubclass', '関数', '継承関係を調べる'],
    ['iter', '関数', 'イテレータを取り出す'],
    ['len', '関数', '長さ（要素数）を返す'],
    ['locals', '関数', 'ローカル変数の辞書を返す'],
    ['map', '関数', '各要素に関数を適用する'],
    ['max', '関数', '最大値を返す'],
    ['min', '関数', '最小値を返す'],
    ['next', '関数', 'イテレータの次の要素を取り出す'],
    ['oct', '関数', '8進数の文字列にする'],
    ['open', '関数', 'ファイルを開く（mode／encoding 指定可）'],
    ['ord', '関数', '文字から文字コードを返す'],
    ['pow', '関数', 'べき乗を計算する'],
    ['print', '関数', '画面に表示する（sep=区切り／end=終わり／flush=即時反映）'],
    ['range', '関数', '連続した整数の並びを作る'],
    ['repr', '関数', '表示用の文字列を返す'],
    ['reversed', '関数', '逆順のイテレータを返す'],
    ['round', '関数', '四捨五入する'],
    ['setattr', '関数', '属性の値を設定する'],
    ['sorted', '関数', '並べ替えた新しいリストを返す（reverse=／key= 指定可）'],
    ['sum', '関数', '合計を返す'],
    ['super', '関数', '親クラスを参照する'],
    ['vars', '関数', '属性の辞書を返す'],
    ['zip', '関数', '複数の並びを組にして取り出す'],
    
    ['bool', '型', '真偽値の型（True／False）'],
    ['bytearray', '型', '変更できるバイト列の型'],
    ['bytes', '型', 'バイト列の型'],
    ['complex', '型', '複素数の型'],
    ['dict', '型', '辞書の型（キーと値の対応表）'],
    ['float', '型', '小数（浮動小数点数）の型'],
    ['frozenset', '型', '変更できない集合の型'],
    ['int', '型', '整数の型'],
    ['list', '型', 'リストの型（変更できる並び）'],
    ['object', '型', '全てのクラスの基底の型'],
    ['property', '型', '属性の読み書きを制御する型（デコレータにもなる）'],
    ['set', '型', '集合の型（重複のない集まり）'],
    ['slice', '型', 'スライス（範囲指定）の型'],
    ['str', '型', '文字列の型'],
    ['tuple', '型', 'タプルの型（変更できない並び）'],
    ['type', '型', '型そのものを表す型'],
    
    ['AttributeError', '例外', '属性がないときに起きる'],
    ['Exception', '例外', '全ての例外のもとになる型'],
    ['FileNotFoundError', '例外', 'ファイルが見つからないときに起きる'],
    ['ImportError', '例外', 'import に失敗したときに起きる'],
    ['IndexError', '例外', '範囲外のインデックスを指定したときに起きる'],
    ['IndentationError', '例外', 'インデントが間違っているときに起きる'],
    ['KeyError', '例外', '辞書にキーがないときに起きる'],
    ['ModuleNotFoundError', '例外', 'モジュールが見つからないときに起きる'],
    ['NameError', '例外', '定義されていない名前を使ったときに起きる'],
    ['OSError', '例外', 'OSまわりのエラー'],
    ['PermissionError', '例外', '権限がなくて操作できないときに起きる'],
    ['RecursionError', '例外', '再帰が深すぎるときに起きる'],
    ['RuntimeError', '例外', '実行時の一般的なエラー'],
    ['StopIteration', '例外', '要素がもう無いことを知らせる'],
    ['SyntaxError', '例外', '文法が間違っているときに起きる'],
    ['TimeoutError', '例外', '時間切れのときに起きる'],
    ['TypeError', '例外', '型が合わないときに起きる'],
    ['UnicodeError', '例外', '文字コードの変換に失敗したときに起きる'],
    ['ValueError', '例外', '値が不適切なときに起きる'],
    ['ZeroDivisionError', '例外', '0で割ったときに起きる'],
    
    ['asyncio', 'モジュール', '非同期処理のための標準ライブラリ'],
    ['collections', 'モジュール', '便利なコンテナ（Counter・defaultdict など）'],
    ['copy', 'モジュール', 'オブジェクトのコピーを作る'],
    ['csv', 'モジュール', 'CSVファイルの読み書き'],
    ['datetime', 'モジュール', '日付と時刻を扱う'],
    ['decimal', 'モジュール', '正確な10進数の計算'],
    ['functools', 'モジュール', '関数まわりの道具（lru_cache など）'],
    ['gc', 'モジュール', 'ガベージコレクションを操作する'],
    ['io', 'モジュール', '入出力（文字列・バイト列のファイル風オブジェクト）'],
    ['itertools', 'モジュール', '繰り返しの道具（組み合わせ・直積など）'],
    ['json', 'モジュール', 'JSON形式との変換'],
    ['math', 'モジュール', '数学関数（sin・sqrt・pi など）'],
    ['os', 'モジュール', 'OSの機能（ファイル・フォルダ・パス）'],
    ['pathlib', 'モジュール', 'ファイルパスを扱いやすくする'],
    ['pprint', 'モジュール', 'データを見やすく表示する'],
    ['random', 'モジュール', '乱数を作る'],
    ['re', 'モジュール', '正規表現で文字列を検索・置換する'],
    ['statistics', 'モジュール', '統計（平均・中央値など）'],
    ['sys', 'モジュール', 'インタープリタの情報や設定'],
    ['threading', 'モジュール', 'スレッドで並行処理する'],
    ['time', 'モジュール', '時刻の取得や待機（sleep）'],
    ['typing', 'モジュール', '型ヒントのための道具'],
    ['urllib', 'モジュール', 'ネットワーク通信（URLを開く）'],
    
    ['__add__', '特殊メソッド', '+ の計算を決める'],
    ['__bool__', '特殊メソッド', '真偽値への変換を決める'],
    ['__call__', '特殊メソッド', '() で呼び出したときの動作を決める'],
    ['__contains__', '特殊メソッド', 'in の判定を決める'],
    ['__enter__', '特殊メソッド', 'with 文の開始時の動作を決める'],
    ['__eq__', '特殊メソッド', '== の比較を決める'],
    ['__exit__', '特殊メソッド', 'with 文の終了時の動作を決める'],
    ['__getitem__', '特殊メソッド', '[ ] での取得を決める'],
    ['__hash__', '特殊メソッド', 'ハッシュ値（辞書のキーに必要）を決める'],
    ['__init__', '特殊メソッド', 'インスタンスの初期化をする'],
    ['__iter__', '特殊メソッド', '繰り返し可能にする'],
    ['__len__', '特殊メソッド', 'len() の結果を決める'],
    ['__lt__', '特殊メソッド', '< の比較を決める'],
    ['__mul__', '特殊メソッド', '* の計算を決める'],
    ['__name__', '特殊メソッド', 'モジュールや関数の名前（属性）'],
    ['__ne__', '特殊メソッド', '!= の比較を決める'],
    ['__next__', '特殊メソッド', 'イテレータの次の要素を返す'],
    ['__repr__', '特殊メソッド', '正式な文字列表現を決める'],
    ['__setitem__', '特殊メソッド', '[ ] への代入を決める'],
    ['__slots__', '特殊メソッド', '属性を固定してメモリを節約する'],
    ['__str__', '特殊メソッド', '表示用の文字列を決める'],
    ['__sub__', '特殊メソッド', '- の計算を決める'],
    ['__truediv__', '特殊メソッド', '/ の計算を決める'],
    
    ['api_get', '専用', 'APIからデータを取る（await を付けて使う・このツール専用）'],
    ['save_csv', '専用', 'CSVファイルを保存する（このツール専用）'],
    ['save_excel', '専用', 'Excelファイルを保存する（このツール専用）'],
    ['save_file', '専用', 'HTMLファイルを保存する（このツール専用）'],
    ['save_pdf', '専用', 'PDFファイルを保存する（このツール専用）'],
    ['save_pdf_html', '専用', 'グラフ入りPDF用のHTMLを保存する（このツール専用）'],
    ['save_text', '専用', 'テキストファイルを保存する（このツール専用）'],
    ['save_word', '専用', 'Wordファイルを保存する（このツール専用）'],

    ['sep', 'オプション', 'printの区切り文字（sep="-" のように指定）'],
    ['end', 'オプション', 'printの終わりに付ける文字（end="" で改行しない）'],
    ['flush', 'オプション', 'printで表示をすぐ反映するか（flush=True）'],
    ['file', 'オプション', 'printの出力先（file=sys.stderr でエラー出力へ）'],
    ['reverse', 'オプション', 'sorted／sortで大きい順にするか（reverse=True）'],
    ['key', 'オプション', 'sorted／max／minで比べる基準（key=len など）'],
    ['default', 'オプション', 'max／minで空のときの値、dict.getの既定値'],
    ['start', 'オプション', 'enumerateの番号の開始、sumの開始値'],
    ['encoding', 'オプション', 'openで文字コードを指定（encoding="utf-8"）'],
    ['mode', 'オプション', 'openの開き方（"r"読む／"w"書く／"a"追加）'],
    ['maxsplit', 'オプション', 'splitで分ける最大回数'],
    ['ndigits', 'オプション', 'roundで残す小数点以下の桁数'],
    ['base', 'オプション', 'intで基数を指定（int("ff", base=16)）'],
    ['strict', 'オプション', 'zipで長さが違うときにエラーにするか'],
    ['ensure_ascii', 'オプション', 'json.dumpsで日本語をそのまま出すか（Falseでそのまま）'],
    ['indent', 'オプション', 'json.dumpsで字下げして見やすくする'],
    ['rel_tol', 'オプション', 'math.iscloseの相対的な許容誤差'],
    ['append', 'メソッド', 'リストの最後に追加する'],
    ['extend', 'メソッド', 'リストに別のリストをまとめて追加する'],
    ['insert', 'メソッド', 'リストの指定位置に入れる'],
    ['remove', 'メソッド', 'リストから指定した値を消す'],
    ['pop', 'メソッド', 'リスト／辞書から取り出して消す（位置・キー指定可）'],
    ['sort', 'メソッド', 'リストを並び替える（reverse=／key= 指定可）'],
    ['reverse', 'メソッド', 'リストを逆順にする'],
    ['clear', 'メソッド', 'リスト／辞書を空にする'],
    ['index', 'メソッド', '値がある位置を調べる（開始位置指定可）'],
    ['count', 'メソッド', '値が何個あるか数える'],
    ['get', 'メソッド', '辞書から値を取る（無いときの既定値も指定可）'],
    ['setdefault', 'メソッド', '辞書に無ければ既定値を入れて取る'],
    ['update', 'メソッド', '辞書に別の辞書をまとめて入れる'],
    ['keys', 'メソッド', '辞書のキー一覧'],
    ['values', 'メソッド', '辞書の値一覧'],
    ['items', 'メソッド', '辞書のキーと値の組一覧'],
    ['split', 'メソッド', '文字列を区切ってリストにする（maxsplit指定可）'],
    ['rsplit', 'メソッド', '文字列を右から区切る'],
    ['join', 'メソッド', 'リストを文字列でつなげる'],
    ['strip', 'メソッド', '前後の空白（または指定文字）を取る'],
    ['replace', 'メソッド', '文字列を置き換える（回数指定可）'],
    ['format', 'メソッド', '文字列に値を埋め込む（書式指定可）'],
    ['startswith', 'メソッド', '指定した文字で始まるか'],
    ['endswith', 'メソッド', '指定した文字で終わるか'],
    ['find', 'メソッド', '文字列がある位置を調べる（無ければ-1）'],
    ['upper', 'メソッド', '大文字にする'],
    ['lower', 'メソッド', '小文字にする'],
    ['title', 'メソッド', '単語の先頭を大文字にする'],
    ['zfill', 'メソッド', '左を0で埋めて桁数をそろえる'],
    ['center', 'メソッド', '中央に寄せて埋める'],
    ['ljust', 'メソッド', '左に寄せて埋める'],
    ['rjust', 'メソッド', '右に寄せて埋める'],
    ['randint', 'メソッド', 'random.randint：範囲内の整数の乱数'],
    ['choice', 'メソッド', 'random.choice：リストから1つ選ぶ'],
    ['choices', 'メソッド', 'random.choices：重み付きで複数選ぶ（k=個数）'],
    ['sample', 'メソッド', 'random.sample：重複なしで複数選ぶ'],
    ['shuffle', 'メソッド', 'random.shuffle：リストを混ぜる'],
    ['uniform', 'メソッド', 'random.uniform：範囲内の小数の乱数'],
    ['seed', 'メソッド', 'random.seed：乱数の種を決める'],
    ['sqrt', 'メソッド', 'math.sqrt：平方根'],
    ['floor', 'メソッド', 'math.floor：切り下げ'],
    ['ceil', 'メソッド', 'math.ceil：切り上げ'],
    ['gcd', 'メソッド', 'math.gcd：最大公約数'],
    ['factorial', 'メソッド', 'math.factorial：階乗'],
    ['isclose', 'メソッド', 'math.isclose：小数が近いか比べる'],
    ['dumps', 'メソッド', 'json.dumps：JSON文字列にする（indent指定可）'],
    ['loads', 'メソッド', 'json.loads：JSON文字列を読み取る']
  ];

  var editor = document.getElementById('editor');
  var listEl = document.getElementById('completionList');
  var btn = document.getElementById('btnCompletion');
  if (!editor || !listEl || !btn) return;

  var LS_KEY = 'pychecker_completion';
  var enabled = true;
  try { enabled = localStorage.getItem(LS_KEY) !== 'off'; } catch (e) {  }
  var current = [];   
  var sel = 0;        
  var suppress = false; 

  function renderBtn() { btn.textContent = '補助表示：' + (enabled ? 'ON' : 'OFF'); }
  function hide() { current = []; listEl.style.display = 'none'; listEl.innerHTML = ''; }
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
    var p = prefix.toLowerCase();
    var out = [];
    for (var i = 0; i < COMPLETION_DATA.length; i++) {
      var w = COMPLETION_DATA[i][0];
      if (w.toLowerCase().indexOf(p) === 0 && w.toLowerCase() !== p) out.push(COMPLETION_DATA[i]);
    }
    out.sort(function (a, b) {
      var x = a[0].toLowerCase(), y = b[0].toLowerCase();
      return x < y ? -1 : (x > y ? 1 : 0);
    });
    // 最近使った単語を先頭に（1文字目から出る）
    var recent = (typeof window.gengoRecentWordItems === 'function') ? window.gengoRecentWordItems(prefix) : [];
    var seenW = {};
    recent.forEach(function (it) { seenW[it[0]] = 1; });
    out = recent.concat(out.filter(function (it) { return !seenW[it[0]]; }));
    return out.slice(0, 12);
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

  // Inside a string or comment, completion must not pop up (Enter/Tab
  // would rewrite the string/comment content instead of inserting text).
  function inStringOrComment(pos) {
    var v = editor.value, state = null;
    for (var i = 0; i < pos; i++) {
      var c = v[i], three = v.substr(i, 3);
      if (state === 'comment') { if (c === '\n') state = null; continue; }
      if (state === "'''" || state === '"""') {
        if (c === '\\') { i++; continue; }
        if (three === state) { state = null; i += 2; }
        continue;
      }
      if (state) {
        if (c === '\\') { i++; continue; }
        if (c === state || c === '\n') state = null;
        continue;
      }
      if (c === '#') state = 'comment';
      else if (three === "'''" || three === '"""') { state = three; i += 2; }
      else if (c === "'" || c === '"') state = c;
    }
    return state !== null;
  }

  function refresh() {
    if (window.__gengoMode !== 'python') { hide(); return; }
    if (editor.selectionStart != null && inStringOrComment(editor.selectionStart)) { hide(); return; }
    if (!enabled) { hide(); return; }
    if (suppress) { suppress = false; hide(); return; }
    var cw = currentWord();
    if (!cw) { hide(); return; }
    if (editor.value[cw.start - 1] === '.') { hide(); return; }
    current = matches(cw.word);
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
  editor.addEventListener('blur', function () { setTimeout(hide, 150); });
  editor.addEventListener('keydown', function (e) {
    if (window.__gengoMode !== 'python' || !enabled || !isShown()) return; 
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, current.length - 1); markSel(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); markSel(); }
    else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); confirm(current[sel]); }
    else if (e.key === 'Escape') { e.preventDefault(); hide(); }
  });

  btn.addEventListener('click', function () {
    enabled = !enabled;
    try { localStorage.setItem(LS_KEY, enabled ? 'on' : 'off'); } catch (e) {  }
    renderBtn();
    if (!enabled) hide(); else refresh();
  });

  renderBtn();
})();
