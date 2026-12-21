
/* 練習問題（わざとエラーがあるサンプル）の答え合わせ。
   Python 17件・C 15件の「（エラーを探す）」サンプルが対象。
   タブ名がサンプル名と合うとき、または今のコードが問題文とほぼ同じときに
   チェック結果の上に「📖 答え合わせ」バーを出し、解説・答えのコード・
   今のコードとの違い・正解判定・答えをエディタに入れるボタンを表示する。 */
(function () {
  var DATA = {
 "python": {
  "引用符の閉じ忘れ（エラーを探す）": {
   "original": "print('パン屋の看板が光っている)",
   "answer": "print('パン屋の看板が光っている')\n",
   "explain": "文字列は同じ引用符で閉じます。閉じ忘れると、その行の後ろ全部が文字列として読まれてしまいます。",
   "point": "文字列を開いたら、閉じる引用符も先に書いてから中身を書くと忘れにくくなります。",
   "autoFixable": true
  },
  "代入し忘れると値が増えない（エラーを探す）": {
   "original": "plant_height = 18\nprint('今週の苗の高さは')\nprint(plant_height)\nplant_height + 2\nprint('来週は')\nprint(plant_height)\nplant_height + 2\nprint('再来週は')\nprint(plant_height)",
   "answer": "plant_height = 18\nprint('今週の苗の高さは')\nprint(plant_height)\nplant_height += 2\nprint('来週は')\nprint(plant_height)\nplant_height += 2\nprint('再来週は')\nprint(plant_height)\n",
   "explain": "plant_height + 2 は計算するだけで、結果を変数に入れ直していないため値は増えません。+= で「足して入れ直す」形にします。",
   "point": "計算した結果を使いたいときは、= や += で変数に入れ直しているか確認しましょう。",
   "autoFixable": true
  },
  "文字列同士を割ろうとする（エラーを探す）": {
   "original": "total_text = input('合計金額を数字で入れてください：')\npeople_text = input('人数を数字で入れてください：')\nshare = total_text / people_text\nprint('1人あたり' + share + '円です')",
   "answer": "total_text = input('合計金額を数字で入れてください：')\npeople_text = input('人数を数字で入れてください：')\nshare = float(total_text) / float(people_text)\nprint('1人あたり' + str(share) + '円です')\n",
   "explain": "input() で受け取った値は、数字に見えても文字列です。文字列同士は割り算できないため、float() で数値に変換してから割ります。表示のときは数値を文字列にくっつけられないため、str() で文字列に変換します。",
   "point": "input() の結果は文字列。計算する前に int() / float()、文字列にくっつける前に str() で変換します。",
   "autoFixable": true
  },
  "数値と文字列をつなごうとする（エラーを探す）": {
   "original": "bill_text = input('会計の合計を入れてください：')\nbill = int(bill_text)\nguest_text = input('参加人数を入れてください：')\nguests = int(guest_text)\nshare = int(bill / guests)\nprint('1人あたり' + share + '円です')",
   "answer": "bill_text = input('会計の合計を入れてください：')\nbill = int(bill_text)\nguest_text = input('参加人数を入れてください：')\nguests = int(guest_text)\nshare = int(bill / guests)\nprint('1人あたり' + str(share) + '円です')\n",
   "explain": "share は数値なので、文字列と + でくっつけられません。str(share) で文字列に変換してからつなぎます。f文字列 f\"1人あたり{share}円です\" でも同じことができます。",
   "point": "文字列 + 数値 はエラー。数値を str() で文字列にするか、f文字列を使いましょう。",
   "autoFixable": true
  },
  "範囲外の添字（エラーを探す）": {
   "original": "volunteers = ['ミオ', 'リオ', 'ソラ']\nprint(volunteers[3])",
   "answer": "volunteers = ['ミオ', 'リオ', 'ソラ']\nprint(volunteers[2])\n",
   "explain": "要素が3つのリストの添字は 0、1、2 です。volunteers[3] は存在しないため IndexError になります。最後の要素は volunteers[2] または volunteers[-1] です。答えでは [2] に直しています。",
   "point": "添字は0から始まります。要素数3なら使える添字は0〜2、最後は -1 でも取れます。",
   "autoFixable": false
  },
  "タプルを書き換えようとする（エラーを探す）": {
   "original": "seat_numbers = (4, 7, 9)\nseat_numbers[0] = 5",
   "answer": "seat_numbers = [4, 7, 9]\nseat_numbers[0] = 5\nprint(seat_numbers)\n",
   "explain": "タプル (4, 7, 9) は作った後に中身を書き換えられません。書き換えたい場合はリスト [4, 7, 9] にします。答えではリストに変えています。",
   "point": "書き換える予定があるものはリスト [ ]、変えないものはタプル ( ) を使いましょう。",
   "autoFixable": false
  },
  "括弧だけではタプルにならない（エラーを探す）": {
   "original": "desk_label = ('受付')\nprint(type(desk_label))",
   "answer": "desk_label = ('受付',)\nprint(type(desk_label))\n",
   "explain": "('受付') はただの文字列を括弧で囲んだだけです。要素1つのタプルにはカンマが必要で、('受付',) と書きます。",
   "point": "要素1つのタプルは (値,) とカンマを付けます。カンマが無いとただの括弧です。",
   "autoFixable": false
  },
  "字下げの位置に注意（エラーを探す）": {
   "original": "exam_score = int(input('検定の得点を入れてください：'))\nif exam_score >= 70:\n    print('基準を満たしました')\n    print('修了証を受け取ってください')\nelse:\n    print('今回は基準に届きませんでした')\nprint('次回の案内を確認してください')",
   "answer": "exam_score = int(input('検定の得点を入れてください：'))\nif exam_score >= 70:\n    print('基準を満たしました')\n    print('修了証を受け取ってください')\nelse:\n    print('今回は基準に届きませんでした')\n    print('次回の案内を確認してください')\n",
   "explain": "最後の print は字下げされていないため、if / else の外にあり、結果に関係なく毎回実行されます。「基準に届かなかったときだけ案内する」つもりなら、else の中へ字下げして入れます。答えではその形にしています。",
   "point": "Pythonでは字下げが「どの処理の中か」を決めます。行の先頭の空白を確認しましょう。",
   "autoFixable": false
  },
  "カウンタの更新忘れ（エラーを探す）": {
   "original": "star_count = 0\nwhile star_count < 4:\n    print(f'流れ星を{star_count}個見つけました')\nprint('今夜の観察はここまでです')",
   "answer": "star_count = 0\nwhile star_count < 4:\n    print(f'流れ星を{star_count}個見つけました')\n    star_count += 1\nprint('今夜の観察はここまでです')\n",
   "explain": "while の中で star_count を増やしていないため、条件がずっと成り立って無限ループになります。繰り返しの最後に star_count += 1 を加えます。",
   "point": "while を書いたら、条件がいつか終わるように変数を更新しているか確認しましょう。",
   "autoFixable": true
  },
  "関数内の変数を外で使う（エラーを探す）": {
   "original": "def prepare_box():\n    items = [\"鉛筆\", \"消しゴム\", \"定規\"]\n    print(\"箱を用意しました\")\n\nprepare_box()\nprint(items)",
   "answer": "def prepare_box():\n    items = [\"鉛筆\", \"消しゴム\", \"定規\"]\n    print(\"箱を用意しました\")\n    return items\n\nitems = prepare_box()\nprint(items)\n",
   "explain": "items は関数 prepare_box の中で作られた変数なので、外からは見えません。return items で返し、呼び出し側で items = prepare_box() と受け取ります。",
   "point": "関数の中で作った変数はその関数の中だけ。外で使う値は return で返しましょう。",
   "autoFixable": true
  },
  "読み込み中に閉じてしまう（エラーを探す）": {
   "original": "import io\n\nsource = io.StringIO(\"一行目\\n二行目\\n三行目\\n\")\nfor line in source:\n    print(line.strip())\n    source.close()",
   "answer": "import io\n\nsource = io.StringIO(\"一行目\\n二行目\\n三行目\\n\")\nfor line in source:\n    print(line.strip())\nsource.close()\n",
   "explain": "for で読み込んでいる途中で source.close() すると、閉じたファイルを読もうとしてエラーになります。close() は繰り返しが終わった後に置きます。",
   "point": "ファイルは使い終わってから閉じます。with 文を使うと自動で閉じてくれます。",
   "autoFixable": true
  },
  "未定義の変数を使う（エラーを探す）": {
   "original": "def multiply_by_rate(value):\n    result = value * rate\n    print(result)\n\ndef prepare_total(left, right):\n    total = left + right\n    multiply_by_rate(total)\n\nprepare_total(14, 26)",
   "answer": "def multiply_by_rate(value, rate):\n    result = value * rate\n    print(result)\n\ndef prepare_total(left, right):\n    total = left + right\n    multiply_by_rate(total, 2)\n\nprepare_total(14, 26)\n",
   "explain": "rate という変数はどこにも作られていないため NameError になります。掛け率を引数で渡す形に直すのが答えです（multiply_by_rate(value, rate)）。自動訂正では rate の値を勝手に決められないため、この問題は答え合わせで確認してください。",
   "point": "使う変数は、先に作るか引数で渡します。名前の綴り違いでも同じエラーになります。",
   "autoFixable": false
  },
  "0で割ってしまう（エラーを探す）": {
   "original": "total_fee = 3600\nmember_count = 0\nprint(\"一人あたり\", total_fee / member_count, \"円です\")\nprint(\"終わります\")",
   "answer": "total_fee = 3600\nmember_count = 0\nif member_count == 0:\n    print(\"人数が0のため、一人あたりは計算できません\")\nelse:\n    print(\"一人あたり\", total_fee / member_count, \"円です\")\nprint(\"終わります\")\n",
   "explain": "member_count が 0 のまま割ると ZeroDivisionError になります。割る前に「0でないか」を確認し、0のときは割らずに案内を出す形が答えです。自動訂正では人数を勝手に変えられないため、この問題は答え合わせで確認してください。",
   "point": "割り算の前に、割る数が0でないか確認する習慣を付けましょう。",
   "autoFixable": false
  },
  "関数の中身が空になっている（エラーを探す）": {
   "original": "def explore_cave():\n\ndef enter_forest():\n    explore_cave()\n\ndef main():\n    enter_forest()\n\nmain()",
   "answer": "def explore_cave():\n    pass\n\ndef enter_forest():\n    explore_cave()\n\ndef main():\n    enter_forest()\n\nmain()\n",
   "explain": "def の次に処理が無いと文法エラーになります。中身を後で書くときは pass と書いて「何もしない」ことを明示します。",
   "point": "空のブロックには pass を書きます。",
   "autoFixable": true
  },
  "辞書に属性アクセスする（エラーを探す）": {
   "original": "def show_name(character):\n    print(character.name)\n\nsprite = {\"name\": \"しずく精霊\", \"element\": \"水\"}\nshow_name(sprite)",
   "answer": "def show_name(character):\n    print(character[\"name\"])\n\nsprite = {\"name\": \"しずく精霊\", \"element\": \"水\"}\nshow_name(sprite)\n",
   "explain": "character は辞書なので、character.name ではなく character[\"name\"] と書きます。ドットで取り出せるのはオブジェクトの属性です。",
   "point": "辞書の値は 辞書[\"キー\"] で取り出します。",
   "autoFixable": true
  },
  "未定義の記号を使う（エラーを探す）": {
   "original": "ELEMENT_MARKS = {\"火\": \"*\", \"水\": \"~\", \"風\": \"@\"}\n\ndef show_name(character):\n    print(f\"{mark}{character['name']}{mark}\")\n\nsprite = {\"name\": \"しずく精霊\", \"element\": \"水\"}\nshow_name(sprite)",
   "answer": "ELEMENT_MARKS = {\"火\": \"*\", \"水\": \"~\", \"風\": \"@\"}\n\ndef show_name(character):\n    mark = ELEMENT_MARKS[character[\"element\"]]\n    print(f\"{mark}{character['name']}{mark}\")\n\nsprite = {\"name\": \"しずく精霊\", \"element\": \"水\"}\nshow_name(sprite)\n",
   "explain": "mark という変数が作られていません。ELEMENT_MARKS の表から、character[\"element\"] に対応する記号を取り出して mark に入れる行が必要です。",
   "point": "表（辞書）から値を取り出して変数に入れてから使いましょう。",
   "autoFixable": true
  },
  "未定義の色と記号を使う（エラーを探す）": {
   "original": "ELEMENT_MARKS = {\"火\": \"*\", \"水\": \"~\", \"風\": \"@\"}\nELEMENT_COLORS = {\"火\": 31, \"水\": 34, \"風\": 32}\n\ndef show_name(character):\n    print(f\"\\033[{color}m{mark}{character['name']}{mark}\\033[0m\")\n\nsprite = {\"name\": \"しずく精霊\", \"element\": \"水\"}\nshow_name(sprite)",
   "answer": "ELEMENT_MARKS = {\"火\": \"*\", \"水\": \"~\", \"風\": \"@\"}\nELEMENT_COLORS = {\"火\": 31, \"水\": 34, \"風\": 32}\n\ndef show_name(character):\n    mark = ELEMENT_MARKS[character[\"element\"]]\n    color = ELEMENT_COLORS[character[\"element\"]]\n    print(f\"\\033[{color}m{mark}{character['name']}{mark}\\033[0m\")\n\nsprite = {\"name\": \"しずく精霊\", \"element\": \"水\"}\nshow_name(sprite)\n",
   "explain": "color と mark の両方が作られていません。ELEMENT_COLORS と ELEMENT_MARKS の表から、それぞれ取り出して入れる行が必要です。",
   "point": "使う変数は、表から取り出すなどして先に作っておきましょう。",
   "autoFixable": true
  }
 },
 "c": {
  "別の関数の変数は見えない（エラーを探す）": {
   "original": "#include <stdio.h>\n\nvoid showSum(void)\n{\n    int result = leftValue + rightValue;\n    printf(\"合計: %d\\n\", result);\n}\n\nint main(void)\n{\n    int leftValue = 28;\n    int rightValue = 17;\n    showSum();\n    return 0;\n}\n",
   "answer": "#include <stdio.h>\n\nvoid showSum(int leftValue, int rightValue)\n{\n    int result = leftValue + rightValue;\n    printf(\"合計: %d\\n\", result);\n}\n\nint main(void)\n{\n    int leftValue = 28;\n    int rightValue = 17;\n    showSum(leftValue, rightValue);\n    return 0;\n}\n",
   "explain": "leftValue と rightValue は main の中で作られた変数なので、showSum からは見えません。引数として渡す形に直します。",
   "point": "関数の中で作った変数はその関数の中だけ。値は引数で渡しましょう。",
   "autoFixable": true,
   "fileName": null
  },
  "voidポインタを直接読めるか（エラーを探す）": {
   "original": "#include <stdio.h>\n\nint main(void)\n{\n    int battery = 73;\n    void *location = &battery;\n    printf(\"保存場所: %p\\n\", location);\n    printf(\"中身: %d\\n\", *location);\n    return 0;\n}\n",
   "answer": "#include <stdio.h>\n\nint main(void)\n{\n    int battery = 73;\n    void *location = &battery;\n    printf(\"保存場所: %p\\n\", location);\n    printf(\"中身: %d\\n\", *(int *)location);\n    return 0;\n}\n",
   "explain": "void* は場所だけを表し、中身の型が分からないため *location とは読めません。元の型 int* へキャストして *(int *)location と読みます。",
   "point": "void* は元の型へキャストしてから中身を読みます。",
   "autoFixable": true,
   "fileName": null
  },
  "別々の変数が増える問題（エラーを探す）": {
   "original": "#include <stdio.h>\n\nint main(void)\n{\n    char tomatoName[32] = \"トマト\";\n    int tomatoStock = 24;\n    int tomatoPrice = 180;\n    char cucumberName[32] = \"きゅうり\";\n    int cucumberStock = 31;\n    int cucumberPrice = 120;\n    char pepperName[32] = \"ピーマン\";\n    int pepperStock = 18;\n    int tomatoStock = 12;\n    printf(\"%s %d個 %d円\\n\", tomatoName, tomatoStock, tomatoPrice);\n    printf(\"%s %d個 %d円\\n\", cucumberName, cucumberStock, cucumberPrice);\n    printf(\"%s %d個\\n\", pepperName, pepperStock);\n    return 0;\n}\n",
   "answer": "#include <stdio.h>\n\nint main(void)\n{\n    char tomatoName[32] = \"トマト\";\n    int tomatoStock = 24;\n    int tomatoPrice = 180;\n    char cucumberName[32] = \"きゅうり\";\n    int cucumberStock = 31;\n    int cucumberPrice = 120;\n    char pepperName[32] = \"ピーマン\";\n    int pepperStock = 18;\n    int pepperPrice = 12;\n    printf(\"%s %d個 %d円\\n\", tomatoName, tomatoStock, tomatoPrice);\n    printf(\"%s %d個 %d円\\n\", cucumberName, cucumberStock, cucumberPrice);\n    printf(\"%s %d個 %d円\\n\", pepperName, pepperStock, pepperPrice);\n    return 0;\n}\n",
   "explain": "tomatoStock が2回宣言されています。並びを見ると pepperPrice の宣言が欠けているため、2回目の宣言を pepperPrice に直し、表示にも加えます。",
   "point": "同じ名前の変数は同じ場所で1回だけ宣言できます。名前の並びも確認しましょう。",
   "autoFixable": true,
   "fileName": null
  },
  "構造体を直接増やせるか（エラーを探す）": {
   "original": "#include <stdio.h>\n\ntypedef struct {\n    int east;\n    int north;\n} GridPoint;\n\nint main(void)\n{\n    GridPoint marker = {14, 29};\n    marker++;\n    printf(\"位置: (%d, %d)\\n\", marker.east, marker.north);\n    return 0;\n}\n",
   "answer": "#include <stdio.h>\n\ntypedef struct {\n    int east;\n    int north;\n} GridPoint;\n\nint main(void)\n{\n    GridPoint marker = { 14, 29 };\n    marker.east++;\n    marker.north++;\n    printf(\"位置: (%d, %d)\\n\", marker.east, marker.north);\n    return 0;\n}\n",
   "explain": "構造体そのものは ++ できません。メンバー east と north を1つずつ増やします。",
   "point": "構造体の計算はメンバーごとに行います。",
   "autoFixable": true,
   "fileName": null
  },
  "閉じ忘れた引用符（エラーを探す）": {
   "original": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"今日の作業は順調です。\\n);\n    return 0;\n}\n",
   "answer": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"今日の作業は順調です。\\n\");\n    return 0;\n}\n",
   "explain": "文字列の閉じの引用符がありません。\\n の後ろに \" を付けます。",
   "point": "文字列は同じ引用符で閉じます。",
   "autoFixable": true,
   "fileName": null
  },
  "初期化していない変数（エラーを探す）": {
   "original": "#include <stdio.h>\n\nint main(void)\n{\n    int waiting;\n    printf(\"待ち人数は%d人です。\\n\", waiting);\n    return 0;\n}\n",
   "answer": "#include <stdio.h>\n\nint main(void)\n{\n    int waiting = 0;\n    printf(\"待ち人数は%d人です。\\n\", waiting);\n    return 0;\n}\n",
   "explain": "waiting に値が入っていないまま表示しています。中身は不定なので、宣言のときに 0 などの初期値を入れます（入れたい値に書き換えてください）。",
   "point": "変数は使う前に値を入れましょう。",
   "autoFixable": true,
   "fileName": null
  },
  "変えたい変数を間違える（エラーを探す）": {
   "original": "#include <stdio.h>\n\nint main(void)\n{\n    double scale = 1.5;\n    int tileSide = 12;\n    printf(\"拡大後の辺は%.1fcmです。\\n\", tileSide * scale);\n    scale = 24;\n    printf(\"辺を2倍にしたつもりが%.1fcmです。\\n\", tileSide * scale);\n    return 0;\n}\n",
   "answer": "#include <stdio.h>\n\nint main(void)\n{\n    double scale = 1.5;\n    int tileSide = 12;\n    printf(\"拡大後の辺は%.1fcmです。\\n\", tileSide * scale);\n    tileSide = 24;\n    printf(\"辺を2倍にしたつもりが%.1fcmです。\\n\", tileSide * scale);\n    return 0;\n}\n",
   "explain": "辺を2倍にしたいのに、拡大率 scale を 24 に書き換えてしまっています。tileSide = 24 と、辺の方を書き換えるのが答えです。",
   "point": "書き換える変数が合っているか、計算の意味から確認しましょう。",
   "autoFixable": true,
   "fileName": null
  },
  "定数を書き換える（エラーを探す）": {
   "original": "#include <stdio.h>\n\nint main(void)\n{\n    const int MAX_SEATS = 48;\n    MAX_SEATS = 60;\n    printf(\"定員は%d人です。\\n\", MAX_SEATS);\n    return 0;\n}\n",
   "answer": "#include <stdio.h>\n\nint main(void)\n{\n    int MAX_SEATS = 48;\n    MAX_SEATS = 60;\n    printf(\"定員は%d人です。\\n\", MAX_SEATS);\n    return 0;\n}\n",
   "explain": "const を付けた MAX_SEATS は後から書き換えられません。値を変えたい場合は const を外します（const のままにしたい場合は代入を消します）。",
   "point": "const は「変えない」という約束。変えるなら const を外します。",
   "autoFixable": true,
   "fileName": null
  },
  "二つの未初期化変数（エラーを探す）": {
   "original": "#include <stdio.h>\n\nint main(void)\n{\n    int openedYear;\n    int visitors;\n    printf(\"%d年に開館し、来場者は%d人でした。\\n\", openedYear, visitors);\n    return 0;\n}\n",
   "answer": "#include <stdio.h>\n\nint main(void)\n{\n    int openedYear = 0;\n    int visitors = 0;\n    printf(\"%d年に開館し、来場者は%d人でした。\\n\", openedYear, visitors);\n    return 0;\n}\n",
   "explain": "openedYear と visitors の両方に値が入っていません。宣言のときに初期値を入れます（入れたい値に書き換えてください）。",
   "point": "変数は使う前に値を入れましょう。",
   "autoFixable": true,
   "fileName": null
  },
  "引用符をそのまま書く（エラーを探す）": {
   "original": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"合言葉は\"あさひ\"です。\\n\");\n    return 0;\n}\n",
   "answer": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"合言葉は\\\"あさひ\\\"です。\\n\");\n    return 0;\n}\n",
   "explain": "文字列の中で \" を表示したいときは \\\" と書きます。そのまま書くと文字列が途中で終わってしまいます。",
   "point": "文字列の中で引用符を表示するときは \\\" と書きます。",
   "autoFixable": true,
   "fileName": null
  },
  "文字列を==で比べる（エラーを探す）": {
   "original": "#define _CRT_SECURE_NO_WARNINGS\n#include <stdio.h>\n\nint main(void)\n{\n    char answer[32];\n    printf(\"日本の首都をローマ字で入力してください。\\n\");\n    scanf(\"%31s\", answer);\n    if (answer == \"tokyo\") {\n        printf(\"正解です。\\n\");\n    } else {\n        printf(\"もう一度考えてみましょう。\\n\");\n    }\n    return 0;\n}\n",
   "answer": "#define _CRT_SECURE_NO_WARNINGS\n#include <stdio.h>\n#include <string.h>\n\nint main(void)\n{\n    char answer[32];\n    printf(\"日本の首都をローマ字で入力してください。\\n\");\n    scanf(\"%31s\", answer);\n    if (strcmp(answer, \"tokyo\") == 0) {\n        printf(\"正解です。\\n\");\n    } else {\n        printf(\"もう一度考えてみましょう。\\n\");\n    }\n    return 0;\n}\n",
   "explain": "文字列を == で比べると中身ではなく場所が比べられます。strcmp(answer, \"tokyo\") == 0 と書きます（#include <string.h> が必要です）。",
   "point": "文字列の中身の比較は strcmp を使います。",
   "autoFixable": true,
   "fileName": null
  },
  "elseの範囲を間違える（エラーを探す）": {
   "original": "#include <stdio.h>\n#include <stdbool.h>\n\nint main(void)\n{\n    bool windy = true;\n    if (windy) {\n        printf(\"凧揚げは中止します。\\n\");\n        printf(\"室内で工作をします。\\n\");\n    } else\n        printf(\"広場で凧を揚げます。\\n\");\n        printf(\"凧の写真を撮ります。\\n\");\n    return 0;\n}\n",
   "answer": "#include <stdio.h>\n#include <stdbool.h>\n\nint main(void)\n{\n    bool windy = true;\n    if (windy) {\n        printf(\"凧揚げは中止します。\\n\");\n        printf(\"室内で工作をします。\\n\");\n    } else {\n        printf(\"広場で凧を揚げます。\\n\");\n        printf(\"凧の写真を撮ります。\\n\");\n    }\n    return 0;\n}\n",
   "explain": "{ } が無いと else の効き目は次の1文だけです。2文目も else の中に入れたい場合は { } で囲みます。",
   "point": "複数文を条件の中に入れるときは { } で囲みましょう。",
   "autoFixable": true,
   "fileName": null
  },
  "breakを忘れたswitch（エラーを探す）": {
   "original": "#include <stdio.h>\n#include <stdlib.h>\n#include <time.h>\n\nint main(void)\n{\n    srand((unsigned)time(NULL));\n    int draw = rand() % 4 + 1;\n    switch (draw) {\n    case 1:\n        printf(\"金色のカードです。\\n\");\n    case 2:\n        printf(\"銀色のカードです。\\n\");\n        break;\n    case 3:\n        printf(\"銅色のカードです。\\n\");\n        break;\n    default:\n        printf(\"白いカードです。\\n\");\n        break;\n    }\n    return 0;\n}\n",
   "answer": "#include <stdio.h>\n#include <stdlib.h>\n#include <time.h>\n\nint main(void)\n{\n    srand((unsigned)time(NULL));\n    int draw = rand() % 4 + 1;\n    switch (draw) {\n        case 1:\n        printf(\"金色のカードです。\\n\");\n        break;\n        case 2:\n        printf(\"銀色のカードです。\\n\");\n        break;\n        case 3:\n        printf(\"銅色のカードです。\\n\");\n        break;\n        default:\n        printf(\"白いカードです。\\n\");\n        break;\n    }\n    return 0;\n}\n",
   "explain": "case 1 の終わりに break が無いため、case 2 の処理まで続けて実行されます。break; を加えます。",
   "point": "switch の case の終わりには break を書きましょう（意図的な場合はコメントを残します）。",
   "autoFixable": true,
   "fileName": null
  },
  "平均の計算ミスを見つける（エラーを探す）": {
   "original": "#include <stdio.h>\n\nstatic double average3(int a, int b, int c)\n{\n    return (a + b + c) / 2.0;\n}\n\nint main(void)\n{\n    printf(\"平均は %.1f です\\n\", average3(10, 20, 30));\n    return 0;\n}\n",
   "answer": "#include <stdio.h>\n\nstatic double average3(int a, int b, int c)\n{\n    return(a + b + c) / 3.0;\n}\n\nint main(void)\n{\n    printf(\"平均は %.1f です\\n\", average3(10, 20, 30));\n    return 0;\n}\n",
   "explain": "3つの値の平均なのに 2.0 で割っています。平均は「合計 ÷ 個数」なので 3.0 で割ります。",
   "point": "平均の割る数は値の個数です。",
   "autoFixable": true,
   "fileName": null
  },
  "テストで計算ミスを見つける（エラーを探す）": {
   "original": "int add_points(int current, int gained)\n{\n    return current - gained;\n}\n",
   "answer": "int add_points(int current, int gained)\n{\n    return current + gained;\n}\n",
   "explain": "add_points は足し算のはずが、引き算 current - gained を返しています。current + gained に直すとテストが成功します。直すのは score.c の方です。",
   "point": "関数名と計算が合っているか、テストの期待値から確認しましょう。",
   "autoFixable": true,
   "fileName": "score.c"
  }
 }
};
  window.GENGO_SAMPLE_ANSWERS = DATA;

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function normalize(code) {
    return String(code || '').replace(/\r\n/g, '\n').split('\n')
      .map(function (l) { return l.replace(/\s+$/, ''); })
      .join('\n').replace(/^\n+|\n+$/g, '');
  }
  function looseNormalize(code) {
    /* 空白の違いだけでは不正解にしないための緩い正規化 */
    return normalize(code).split('\n')
      .map(function (l) { return l.trim().replace(/\s+/g, ' '); })
      .filter(function (l) { return l !== ''; }).join('\n');
  }
  function currentMode() {
    return window.__gengoMode || (typeof gengoMode !== 'undefined' ? gengoMode : 'python');
  }
  function currentTabName() {
    try {
      if (typeof fileTabs !== 'undefined' && Array.isArray(fileTabs) &&
          typeof activeTab !== 'undefined' && fileTabs[activeTab]) {
        return String(fileTabs[activeTab].name || '');
      }
    } catch (e) {}
    var t = document.getElementById('titleInput');
    return t ? String(t.value || '') : '';
  }
  function findAnswer() {
    var mode = currentMode();
    var table = DATA[mode];
    if (!table) return null;
    var editor = document.getElementById('editor');
    var code = editor ? editor.value : '';
    var name = currentTabName().replace(/\s*\(\d+\)\s*$/, '').trim();
    if (table[name]) return { mode: mode, name: name, entry: table[name] };
    /* タブ名が変わっていても、コードが問題文そのものなら答え合わせできる */
    var norm = normalize(code);
    if (!norm) return null;
    var names = Object.keys(table);
    for (var i = 0; i < names.length; i++) {
      if (normalize(table[names[i]].original) === norm) {
        return { mode: mode, name: names[i], entry: table[names[i]] };
      }
    }
    return null;
  }
  function diffLines(before, after) {
    var a = normalize(before).split('\n');
    var b = normalize(after).split('\n');
    var n = a.length, m = b.length;
    var dp = [];
    for (var i = 0; i <= n; i++) { dp.push(new Array(m + 1).fill(0)); }
    for (i = n - 1; i >= 0; i--) {
      for (var j = m - 1; j >= 0; j--) {
        dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    var out = [], x = 0, y = 0;
    while (x < n && y < m) {
      if (a[x] === b[y]) { out.push({ type: 'same', text: a[x] }); x++; y++; }
      else if (dp[x + 1][y] >= dp[x][y + 1]) { out.push({ type: 'del', text: a[x] }); x++; }
      else { out.push({ type: 'add', text: b[y] }); y++; }
    }
    while (x < n) { out.push({ type: 'del', text: a[x] }); x++; }
    while (y < m) { out.push({ type: 'add', text: b[y] }); y++; }
    return out;
  }

  var openName = '';
  function render() {
    var box = document.getElementById('sampleAnswer');
    if (!box) return;
    var found = findAnswer();
    if (!found) { box.style.display = 'none'; box.innerHTML = ''; openName = ''; return; }
    var editor = document.getElementById('editor');
    var code = editor ? editor.value : '';
    var entry = found.entry;
    var isOriginal = normalize(code) === normalize(entry.original);
    var isCorrect = looseNormalize(code) === looseNormalize(entry.answer);
    var isOpen = openName === found.mode + ':' + found.name;
    var html = '<div class="sample-answer-bar">' +
      '<span>📖 練習問題「' + esc(found.name) + '」</span>' +
      (isCorrect
        ? '<span class="sample-answer-ok">✅ 答えと合っています</span>'
        : isOriginal
          ? '<span class="sample-answer-note">わざとエラーが入っています。まず自分で直してみましょう</span>'
          : '<span class="sample-answer-note">直し途中です。答えと見比べられます</span>') +
      '<button type="button" id="btnSampleAnswerToggle">' + (isOpen ? '答えを隠す' : '📖 答え合わせ') + '</button>' +
      '</div>';
    if (isOpen) {
      var diff = diffLines(code, entry.answer);
      var diffHtml = diff.map(function (d) {
        if (d.type === 'same') return '<div class="sa-diff-same">　' + esc(d.text || ' ') + '</div>';
        if (d.type === 'del') return '<div class="sa-diff-del">－' + esc(d.text || ' ') + '</div>';
        return '<div class="sa-diff-add">＋' + esc(d.text || ' ') + '</div>';
      }).join('');
      html += '<div class="sample-answer-body">' +
        '<h4>どこが間違い？</h4><p>' + esc(entry.explain) + '</p>' +
        (entry.point ? '<h4>覚えるポイント</h4><p>' + esc(entry.point) + '</p>' : '') +
        '<p class="note">' + (entry.autoFixable
          ? 'この問題は「🪄 自動訂正」でも直せます。'
          : 'この問題は、直し方が1つに決まらないため自動訂正では書き換えません。下の答えは直し方の一例です。') + '</p>' +
        '<h4>答えのコード' + (entry.fileName ? '（' + esc(entry.fileName) + '）' : '') + '</h4>' +
        '<pre class="sa-code">' + esc(entry.answer) + '</pre>' +
        '<h4>今のコードとの違い（－今のコード／＋答え）</h4>' +
        (isCorrect
          ? '<p>✅ 答えと合っています（空白の違いは除きます）。</p>'
          : '<div class="sa-diff">' + diffHtml + '</div>') +
        '<div class="row"><button type="button" id="btnSampleAnswerApply">答えをエディタに入れる</button>' +
        '<button type="button" id="btnSampleAnswerReset">問題文に戻す</button></div>' +
        '</div>';
    }
    box.innerHTML = html;
    box.style.display = 'block';
    var toggle = document.getElementById('btnSampleAnswerToggle');
    if (toggle) toggle.addEventListener('click', function () {
      openName = isOpen ? '' : found.mode + ':' + found.name;
      render();
    });
    var apply = document.getElementById('btnSampleAnswerApply');
    if (apply) apply.addEventListener('click', function () { setEditor(entry.answer); });
    var reset = document.getElementById('btnSampleAnswerReset');
    if (reset) reset.addEventListener('click', function () { setEditor(entry.original); });
  }
  function setEditor(code) {
    var editor = document.getElementById('editor');
    if (!editor) return;
    if (typeof pushHistory === 'function') pushHistory(editor.value);
    editor.value = code;
    if (typeof pushHistory === 'function') pushHistory(code);
    editor.dispatchEvent(new Event('input', { bubbles: true }));
    render();
    editor.focus();
  }

  function init() {
    var box = document.getElementById('sampleAnswer');
    if (!box) return;
    var editor = document.getElementById('editor');
    var timer = null;
    function schedule() {
      if (timer) clearTimeout(timer);
      timer = setTimeout(render, 250);
    }
    if (editor) editor.addEventListener('input', schedule);
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.closest && t.closest('.ftab, [id^="modeBtn"], .py-sample-empty')) schedule();
      else if (t && (t.id === 'btnFix' || t.id === 'btnCFix')) setTimeout(render, 400);
    });
    var title = document.getElementById('titleInput');
    if (title) title.addEventListener('input', schedule);
    render();
    /* タブ切替・モード切替はイベントが散らばっているため、軽い定期確認も併用 */
    setInterval(function () {
      var found = findAnswer();
      var key = found ? found.mode + ':' + found.name : '';
      var box2 = document.getElementById('sampleAnswer');
      var shown = box2 && box2.style.display !== 'none';
      if ((key && !shown) || (!key && shown)) render();
    }, 1200);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
