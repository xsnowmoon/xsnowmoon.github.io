/* =====================================================================
   C言語 問題集用（Ver.20261128-11 で追加）：問題データと判定の処理
   データ（GENGO_C_PROBLEMS）は c-problems-data-20261128.md から生成した物で、
   処理の本体はデータの後ろの即時関数に入っています。
   ===================================================================== */
var GENGO_C_PROBLEMS = [
 {
  "theme": "はじめに",
  "problems": [
   {
    "id": "1-1",
    "kind": "基本",
    "title": "はじめのあいさつ",
    "statement": "画面に次の1行をそのまま表示するプログラムを作りましょう。\n\nHello, World!",
    "input": null,
    "expected": "Hello, World!",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"Hello, World!\\n\");\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf のような画面表示の道具を使うための宣言を取り込む行。プログラムの先頭に書く。",
     "`int main(void)` — プログラムの入口。実行は必ずここの中身から始まる。",
     "`printf(\"Hello, World!\\n\");` — 「Hello, World!」を表示する。最後の \\n は「改行せよ」という合図。",
     "`return 0;` — 「正常に終わりました」とコンピュータに知らせる行。"
    ],
    "pitfall": "文の終わりの ; （セミコロン）を書き忘れるのが、いちばん多いミスです。"
   },
   {
    "id": "1-2",
    "kind": "基本",
    "title": "1つのprintfで3行",
    "statement": "printf を1回だけ使って、次の3行を表示しましょう。\n\n月\n星\n桜",
    "input": null,
    "expected": "月\n星\n桜",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"月\\n星\\n桜\\n\");\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — 画面表示の道具（printf）を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。実行はここから始まる。",
     "`printf(\"月\\n星\\n桜\\n\");` — 1回の printf の中に \\n を3つ入れて、3行分を表示する。\\n のある場所で改行される。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "最後の文字の後にも \\n を付けないと、次の表示が同じ行にくっついてしまいます。"
   },
   {
    "id": "1-3",
    "kind": "基本",
    "title": "星の枠",
    "statement": "次のように、星印の枠で囲んだあいさつを表示するプログラムを作りましょう。\n\n*******\n* Hi! *\n*******",
    "input": null,
    "expected": "*******\n* Hi! *\n*******",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"*******\\n\");\n    printf(\"* Hi! *\\n\");\n    printf(\"*******\\n\");\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`printf(\"*******\\n\");` — 上の辺。星を7つ並べて改行する。",
     "`printf(\"* Hi! *\\n\");` — 真ん中の行。両端の星と、中の文字の幅がそろうように数えてある。",
     "`printf(\"*******\\n\");` — 下の辺。上の辺と同じ並び。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "枠の幅がそろっているか、文字数を数えてから書くと失敗しません。"
   },
   {
    "id": "1-4",
    "kind": "応用",
    "title": "自己紹介カード",
    "statement": "次の4行の自己紹介カードを、そのまま表示するプログラムを作りましょう。\n\n名前: さくら\n趣味: 読書と散歩\n好きな季節: 春\n一言: よろしくお願いします",
    "input": null,
    "expected": "名前: さくら\n趣味: 読書と散歩\n好きな季節: 春\n一言: よろしくお願いします",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"名前: さくら\\n\");\n    printf(\"趣味: 読書と散歩\\n\");\n    printf(\"好きな季節: 春\\n\");\n    printf(\"一言: よろしくお願いします\\n\");\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`printf(\"名前: さくら\\n\");` — 1行目。「名前: 」の項目名と中身を並べて表示する。",
     "`printf(\"趣味: 読書と散歩\\n\");` — 2行目。書き方は1行目と同じ型。",
     "`printf(\"好きな季節: 春\\n\");` — 3行目。",
     "`printf(\"一言: よろしくお願いします\\n\");` — 4行目。行数が増えても、型はまったく同じ。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "行が多いと \\n の付け忘れが起きがちです。1行ごとに改行まで書く癖を付けましょう。"
   },
   {
    "id": "1-5",
    "kind": "応用",
    "title": "星を数える",
    "statement": "次の5行を表示するプログラムを作りましょう。今回は繰り返しの命令を使わず、printf を5回書いてください。「同じ型の繰り返しだな」と感じることが、この問題の狙いです。\n\n1つめの星\n2つめの星\n3つめの星\n4つめの星\n5つめの星",
    "input": null,
    "expected": "1つめの星\n2つめの星\n3つめの星\n4つめの星\n5つめの星",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"1つめの星\\n\");\n    printf(\"2つめの星\\n\");\n    printf(\"3つめの星\\n\");\n    printf(\"4つめの星\\n\");\n    printf(\"5つめの星\\n\");\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`printf(\"1つめの星\\n\");` — 1行目。数字だけが次の行と違う。",
     "`printf(\"2つめの星\\n\");` — 2行目。変わっているのは数字の部分だけ。",
     "`printf(\"3つめの星\\n\");` — 3行目。以下、同じ型の繰り返し。",
     "`printf(\"4つめの星\\n\");` — 4行目。",
     "`printf(\"5つめの星\\n\");` — 5行目。「数字だけ変えて繰り返す」仕組みがあれば、もっと楽に書けそうだと分かる。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "コピーして数字を直す書き方では、直し忘れが起きます。後のテーマ「繰り返し」で楽な書き方を学びます。"
   }
  ]
 },
 {
  "theme": "演算と型",
  "problems": [
   {
    "id": "2-1",
    "kind": "基本",
    "title": "四則演算と余り",
    "statement": "変数 a に 14、b に 4 を入れて、和・差・積・商・余りを次の形で表示しましょう。\n\n和: 18\n差: 10\n積: 56\n商: 3\n余り: 2",
    "input": null,
    "expected": "和: 18\n差: 10\n積: 56\n商: 3\n余り: 2",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    int a = 14;\n    int b = 4;\n    printf(\"和: %d\\n\", a + b);\n    printf(\"差: %d\\n\", a - b);\n    printf(\"積: %d\\n\", a * b);\n    printf(\"商: %d\\n\", a / b);\n    printf(\"余り: %d\\n\", a % b);\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`int a = 14;` — 整数を入れる箱 a を用意して、14 を入れる。",
     "`int b = 4;` — もう1つの箱 b に 4 を入れる。",
     "`printf(\"和: %d\\n\", a + b);` — %d の場所に a + b の結果が入って表示される。",
     "`printf(\"差: %d\\n\", a - b);` — 引き算は - を使う。",
     "`printf(\"積: %d\\n\", a * b);` — 掛け算は × ではなく * と書く。",
     "`printf(\"商: %d\\n\", a / b);` — 割り算は / を使う。整数同士の割り算なので、14 ÷ 4 の小数部分は切り捨てられて 3 になる。",
     "`printf(\"余り: %d\\n\", a % b);` — 余りは % で求める。14 ÷ 4 の余りは 2。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "整数同士の割り算は小数部分が切り捨てられます。「商: 3.5」とは表示されません。"
   },
   {
    "id": "2-2",
    "kind": "基本",
    "title": "割り勘と型変換",
    "statement": "1000円を3人で割り勘します。整数の割り算で一人あたりの金額（切り捨て）を、double を使って正確な金額（小数第2位まで）を、次の形で表示しましょう。\n\n一人あたり: 333円\n正確には: 333.33円",
    "input": null,
    "expected": "一人あたり: 333円\n正確には: 333.33円",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    int total = 1000;\n    int people = 3;\n    printf(\"一人あたり: %d円\\n\", total / people);\n    printf(\"正確には: %.2f円\\n\", (double)total / people);\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`int total = 1000;` — 合計金額の箱。",
     "`int people = 3;` — 人数の箱。",
     "`printf(\"一人あたり: %d円\\n\", total / people);` — 整数同士の割り算なので、1000 ÷ 3 の小数部分は切り捨てられて 333 になる。",
     "`(double)total` — total を一時的に double（小数を扱える型）に変える書き方。これで割り算が小数の計算になる。",
     "`%.2f` — 小数第2位まで表示せよ、という指定。333.333… が 333.33 と表示される。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "(double) を付け忘れると、先に整数の割り算で切り捨てられてから小数になるので、333.00 と表示されてしまいます。"
   },
   {
    "id": "2-3",
    "kind": "基本",
    "title": "合計と平均",
    "statement": "3つの点数 70、85、90 の合計と平均（小数第1位まで）を、次の形で表示しましょう。\n\n合計: 245点\n平均: 81.7点",
    "input": null,
    "expected": "合計: 245点\n平均: 81.7点",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    int s1 = 70;\n    int s2 = 85;\n    int s3 = 90;\n    int sum = s1 + s2 + s3;\n    printf(\"合計: %d点\\n\", sum);\n    printf(\"平均: %.1f点\\n\", sum / 3.0);\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`int s1 = 70;` — 1つ目の点数の箱。",
     "`int s2 = 85;` — 2つ目の点数の箱。",
     "`int s3 = 90;` — 3つ目の点数の箱。",
     "`int sum = s1 + s2 + s3;` — 3つを足して、合計の箱 sum に入れる。",
     "`printf(\"合計: %d点\\n\", sum);` — 合計を表示する。",
     "`sum / 3.0` — 割る数を 3 ではなく 3.0 と書くことで、小数の割り算になる。245 ÷ 3.0 = 81.666…。",
     "`%.1f` — 小数第1位まで表示する指定。81.666… は四捨五入されて 81.7 になる。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "sum / 3 と書くと整数の割り算になって 81 と表示されます。小数で割りたい時は 3.0 と書きます。"
   },
   {
    "id": "2-4",
    "kind": "応用",
    "title": "おつりの内訳",
    "statement": "380円の品物を2個と、150円の品物を1個買い、1000円を出しました。合計とおつり、そしておつりを50円玉と10円玉の枚数に分けて（50円玉をできるだけ多く使う）、次の形で表示しましょう。\n\n合計: 910円\nおつり: 90円\n50円玉: 1枚\n10円玉: 4枚",
    "input": null,
    "expected": "合計: 910円\nおつり: 90円\n50円玉: 1枚\n10円玉: 4枚",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    int total = 380 * 2 + 150;\n    int change = 1000 - total;\n    int coin50 = change / 50;\n    int coin10 = (change % 50) / 10;\n    printf(\"合計: %d円\\n\", total);\n    printf(\"おつり: %d円\\n\", change);\n    printf(\"50円玉: %d枚\\n\", coin50);\n    printf(\"10円玉: %d枚\\n\", coin10);\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`int total = 380 * 2 + 150;` — 合計を計算して箱に入れる。掛け算が足し算より先に計算されるので、380×2＋150 = 910 になる。",
     "`int change = 1000 - total;` — おつりは、出したお金から合計を引いたもの。",
     "`int coin50 = change / 50;` — 50円玉の枚数は、おつりを 50 で割った商。90 ÷ 50 = 1。",
     "`int coin10 = (change % 50) / 10;` — 50円玉で払った残り（おつりを 50 で割った余り）を 10 で割ると、10円玉の枚数になる。",
     "`printf(\"合計: %d円\\n\", total);` — 合計を表示。",
     "`printf(\"おつり: %d円\\n\", change);` — おつりを表示。",
     "`printf(\"50円玉: %d枚\\n\", coin50);` — 50円玉の枚数を表示。",
     "`printf(\"10円玉: %d枚\\n\", coin10);` — 10円玉の枚数を表示。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "割り算の「商」と「余り」を組み合わせると、硬貨への両替のような計算ができます。順番を逆にすると枚数が合いません。"
   },
   {
    "id": "2-5",
    "kind": "応用",
    "title": "秒を時分秒に直す",
    "statement": "3725秒を「何時間何分何秒」に直して、次の形で表示しましょう。\n\n3725秒は1時間2分5秒です",
    "input": null,
    "expected": "3725秒は1時間2分5秒です",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    int sec = 3725;\n    int h = sec / 3600;\n    int m = (sec % 3600) / 60;\n    int s = sec % 60;\n    printf(\"%d秒は%d時間%d分%d秒です\\n\", sec, h, m, s);\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`int sec = 3725;` — 元の秒数。",
     "`int h = sec / 3600;` — 1時間は3600秒。全体を3600で割った商が「時間」。3725 ÷ 3600 = 1。",
     "`int m = (sec % 3600) / 60;` — 3600で割った余り（＝時間に満たなかった分）を60で割った商が「分」。125 ÷ 60 = 2。",
     "`int s = sec % 60;` — 60で割った余りが、残りの「秒」。",
     "`printf(\"%d秒は%d時間%d分%d秒です\\n\", sec, h, m, s);` — %d が4つ並んでいるので、後ろにも値を4つ、同じ順番で渡す。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "「分」を sec / 60 で求めると 62分 のように大きくなってしまいます。先に時間分を取り除く（% 3600）のが要点です。"
   }
  ]
 },
 {
  "theme": "分岐",
  "problems": [
   {
    "id": "3-1",
    "kind": "基本",
    "title": "偶数か奇数か",
    "statement": "整数を1つ入力し、偶数なら「○は偶数です」、奇数なら「○は奇数です」と表示するプログラムを作りましょう。（検証用の入力は 8 です）",
    "input": "8",
    "expected": "整数を入力してください: 8は偶数です",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    int n;\n    printf(\"整数を入力してください: \");\n    scanf(\"%d\", &n);\n    if (n % 2 == 0) {\n        printf(\"%dは偶数です\\n\", n);\n    } else {\n        printf(\"%dは奇数です\\n\", n);\n    }\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf と scanf を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`int n;` — 入力された整数を入れる箱を用意する（まだ何も入っていない）。",
     "`printf(\"整数を入力してください: \");` — 入力を促す文字を表示する。改行しないので、入力待ちのまま止まる。",
     "`scanf(\"%d\", &n);` — キーボードから整数を読み取り、箱 n に入れる。&n は「n の置き場所」という意味。",
     "`if (n % 2 == 0) {` — 「n を 2 で割った余りが 0 か？」という条件。成り立てば偶数。",
     "`printf(\"%dは偶数です\\n\", n);` — 条件が成り立った時に実行される行。",
     "`} else {` — 条件が成り立たなかった場合は、こちら側が実行される。",
     "`printf(\"%dは奇数です\\n\", n);` — 奇数の時の表示。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "scanf では変数の前に & を付けます。付け忘れると正しく読み取れません。また、条件の == と、代入の = は別物です。"
   },
   {
    "id": "3-2",
    "kind": "基本",
    "title": "点数で評価",
    "statement": "点数を入力し、80以上なら A、60以上なら B、40以上なら C、それ未満なら D と、次の形で表示するプログラムを作りましょう。（検証用の入力は 85 です）\n\n評価はAです",
    "input": "85",
    "expected": "点数を入力してください: 評価はAです",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    int score;\n    printf(\"点数を入力してください: \");\n    scanf(\"%d\", &score);\n    if (score >= 80) {\n        printf(\"評価はAです\\n\");\n    } else if (score >= 60) {\n        printf(\"評価はBです\\n\");\n    } else if (score >= 40) {\n        printf(\"評価はCです\\n\");\n    } else {\n        printf(\"評価はDです\\n\");\n    }\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf と scanf を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`int score;` — 点数を入れる箱。",
     "`printf(\"点数を入力してください: \");` — 入力を促す表示。",
     "`scanf(\"%d\", &score);` — 点数を読み取って score に入れる。",
     "`if (score >= 80) {` — まず一番上の条件から調べる。85 はここで成り立つ。",
     "`printf(\"評価はAです\\n\");` — 80以上の時の表示。",
     "`} else if (score >= 60) {` — 上の条件に当てはまらなかった場合に、次の条件を調べる。",
     "`printf(\"評価はBです\\n\");` — 60以上の時の表示。",
     "`} else if (score >= 40) {` — さらに次の条件。",
     "`printf(\"評価はCです\\n\");` — 40以上の時の表示。",
     "`} else {` — どの条件にも当てはまらなかった場合。",
     "`printf(\"評価はDです\\n\");` — 40未満の時の表示。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "条件は上から順に調べられるので、書く順番が大切です。score >= 40 を先に書くと、85点でも C と判定されてしまいます。"
   },
   {
    "id": "3-3",
    "kind": "基本",
    "title": "大きい方はどっち",
    "statement": "a に 12、b に 20 を入れて、大きい方を次の形で表示するプログラムを作りましょう。同じ場合は「同じです」と表示する作りにしてください（今回はその場合は使いませんが、3つの場合をそろえる練習です）。\n\n大きい方は20です",
    "input": null,
    "expected": "大きい方は20です",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    int a = 12;\n    int b = 20;\n    if (a > b) {\n        printf(\"大きい方は%dです\\n\", a);\n    } else if (b > a) {\n        printf(\"大きい方は%dです\\n\", b);\n    } else {\n        printf(\"同じです\\n\");\n    }\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`int a = 12;` — 比べる数その1。",
     "`int b = 20;` — 比べる数その2。",
     "`if (a > b) {` — a の方が大きいか？ 12 > 20 は成り立たない。",
     "`printf(\"大きい方は%dです\\n\", a);` — a が大きい時の表示（今回は実行されない）。",
     "`} else if (b > a) {` — b の方が大きいか？ 20 > 12 は成り立つ。",
     "`printf(\"大きい方は%dです\\n\", b);` — b が大きい時の表示。今回はこちらが実行される。",
     "`} else {` — どちらでもない＝同じ場合。",
     "`printf(\"同じです\\n\");` — 同じ場合の表示。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "「a > b」と「b > a」の両方を調べた後の else は、自動的に「同じ」場合になります。場合分けを漏らさない考え方です。"
   },
   {
    "id": "3-4",
    "kind": "応用",
    "title": "うるう年判定",
    "statement": "西暦を入力し、うるう年かどうかを判定して表示するプログラムを作りましょう。ルールは次の通りです。\n・4で割り切れる年は、うるう年\n・ただし100で割り切れる年は、うるう年ではない\n・ただし400で割り切れる年は、うるう年\n（検証用の入力は 2024 です）",
    "input": "2024",
    "expected": "西暦を入力してください: 2024年はうるう年です",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    int year;\n    printf(\"西暦を入力してください: \");\n    scanf(\"%d\", &year);\n    if ((year % 4 == 0 && year % 100 != 0) || year % 400 == 0) {\n        printf(\"%d年はうるう年です\\n\", year);\n    } else {\n        printf(\"%d年はうるう年ではありません\\n\", year);\n    }\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf と scanf を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`int year;` — 西暦を入れる箱。",
     "`printf(\"西暦を入力してください: \");` — 入力を促す表示。",
     "`scanf(\"%d\", &year);` — 西暦を読み取って year に入れる。",
     "`year % 4 == 0 && year % 100 != 0` — 「4で割り切れる」かつ「100で割り切れない」という2つの条件。&& は「両方とも」という意味。",
     "`|| year % 400 == 0` — || は「または」。400で割り切れる年も、うるう年に含める。",
     "`printf(\"%d年はうるう年です\\n\", year);` — 条件が成り立った時の表示。2024 は 4 で割り切れて 100 で割り切れないので、うるう年。",
     "`printf(\"%d年はうるう年ではありません\\n\", year);` — 条件が成り立たなかった時の表示。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "&&（かつ）と ||（または）の組み合わせでは、( ) でグループをはっきり書くと読み違えません。"
   },
   {
    "id": "3-5",
    "kind": "応用",
    "title": "割引と送料",
    "statement": "定価4800円の品物を買います。会員は2割引になります。送料は、割引後の金額が3000円以上なら無料、未満なら500円です。会員の場合について、次の形で表示するプログラムを作りましょう。\n\n割引後: 3840円\n送料: 0円\n支払い: 3840円",
    "input": null,
    "expected": "割引後: 3840円\n送料: 0円\n支払い: 3840円",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    int price = 4800;\n    int member = 1;\n    int discounted = price;\n    if (member == 1) {\n        discounted = price * 8 / 10;\n    }\n    int shipping = 0;\n    if (discounted < 3000) {\n        shipping = 500;\n    }\n    printf(\"割引後: %d円\\n\", discounted);\n    printf(\"送料: %d円\\n\", shipping);\n    printf(\"支払い: %d円\\n\", discounted + shipping);\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`int price = 4800;` — 定価。",
     "`int member = 1;` — 会員かどうか。1 なら会員、0 なら会員でない、という約束にする。",
     "`int discounted = price;` — 割引後の金額。まずは定価と同じにしておく。",
     "`if (member == 1) {` — 会員の場合だけ、割引を適用する。",
     "`discounted = price * 8 / 10;` — 2割引は「8割の金額」ということ。4800 × 8 ÷ 10 = 3840。",
     "`int shipping = 0;` — 送料。まずは無料（0円）にしておく。",
     "`if (discounted < 3000) {` — 割引後が3000円未満なら、送料がかかる。今回は 3840 なので成り立たない。",
     "`shipping = 500;` — 送料がかかる場合にだけ実行される。",
     "`printf(\"割引後: %d円\\n\", discounted);` — 割引後の金額を表示。",
     "`printf(\"送料: %d円\\n\", shipping);` — 送料を表示。",
     "`printf(\"支払い: %d円\\n\", discounted + shipping);` — 支払いは、割引後と送料の合計。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "「まず標準の値を入れておき、条件に合う時だけ書き換える」という書き方は、場合分けのプログラムでよく使う型です。"
   }
  ]
 },
 {
  "theme": "繰り返し",
  "problems": [
   {
    "id": "4-1",
    "kind": "基本",
    "title": "1から10の合計",
    "statement": "for文を使って、1から10までの合計を求め、次の形で表示するプログラムを作りましょう。\n\n1から10の合計: 55",
    "input": null,
    "expected": "1から10の合計: 55",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    int sum = 0;\n    int i;\n    for (i = 1; i <= 10; i++) {\n        sum += i;\n    }\n    printf(\"1から10の合計: %d\\n\", sum);\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`int sum = 0;` — 合計をためる箱。最初は 0 にしておく。",
     "`int i;` — 数えるための箱。",
     "`for (i = 1; i <= 10; i++) {` — i を 1 から始め、10 以下の間繰り返し、1回ごとに i を 1 増やす、という繰り返しの指定。",
     "`sum += i;` — sum に i を足す。「sum = sum + i」と同じ意味の短い書き方。",
     "`printf(\"1から10の合計: %d\\n\", sum);` — 繰り返しが終わった後に、合計を表示する。この行は繰り返しの外にある。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "printf を { } の中に入れてしまうと、途中の合計が10回表示されてしまいます。インデント（字下げ）で内と外を見分けましょう。"
   },
   {
    "id": "4-2",
    "kind": "基本",
    "title": "カウントダウン",
    "statement": "while文を使って、5から1までを1行ずつ表示し、最後に「スタート!」と表示するプログラムを作りましょう。",
    "input": null,
    "expected": "5\n4\n3\n2\n1\nスタート!",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    int n = 5;\n    while (n >= 1) {\n        printf(\"%d\\n\", n);\n        n--;\n    }\n    printf(\"スタート!\\n\");\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`int n = 5;` — 数え始めの数。",
     "`while (n >= 1) {` — n が 1 以上である間、中身を繰り返す。",
     "`printf(\"%d\\n\", n);` — 今の n を表示する。",
     "`n--;` — n を 1 減らす。「n = n - 1」と同じ。これがないと永遠に終わらない。",
     "`printf(\"スタート!\\n\");` — 繰り返しが終わった後に表示する。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "while文では、条件を変える行（n--）を忘れると無限に繰り返します。止まる仕組みを必ず中に入れましょう。"
   },
   {
    "id": "4-3",
    "kind": "基本",
    "title": "7の段",
    "statement": "for文を使って、九九の7の段を次の形で表示するプログラムを作りましょう。\n\n7 x 1 = 7\n7 x 2 = 14\n（中略）\n7 x 9 = 63",
    "input": null,
    "expected": "7 x 1 = 7\n7 x 2 = 14\n7 x 3 = 21\n7 x 4 = 28\n7 x 5 = 35\n7 x 6 = 42\n7 x 7 = 49\n7 x 8 = 56\n7 x 9 = 63",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    int i;\n    for (i = 1; i <= 9; i++) {\n        printf(\"7 x %d = %d\\n\", i, 7 * i);\n    }\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`int i;` — 数えるための箱。",
     "`for (i = 1; i <= 9; i++) {` — i を 1 から 9 まで、1ずつ増やしながら繰り返す。",
     "`printf(\"7 x %d = %d\\n\", i, 7 * i);` — %d が2つあるので、値を2つ渡す。1つ目は i（何倍か）、2つ目は答え 7 * i。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "%d の数と、後ろに渡す値の数は必ず同じにします。順番も表示の順番と合わせます。"
   },
   {
    "id": "4-4",
    "kind": "応用",
    "title": "星の三角形",
    "statement": "繰り返しの中に繰り返しを入れて、次のような星の三角形を表示するプログラムを作りましょう。\n\n*\n**\n***\n****\n*****",
    "input": null,
    "expected": "*\n**\n***\n****\n*****",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    int i;\n    int j;\n    for (i = 1; i <= 5; i++) {\n        for (j = 1; j <= i; j++) {\n            printf(\"*\");\n        }\n        printf(\"\\n\");\n    }\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`int i;` — 行を数える箱（外側の繰り返し用）。",
     "`int j;` — 星を数える箱（内側の繰り返し用）。",
     "`for (i = 1; i <= 5; i++) {` — 外側の繰り返し。i は「今が何行目か」。5行分繰り返す。",
     "`for (j = 1; j <= i; j++) {` — 内側の繰り返し。その行では、星を i 個出すまで繰り返す。",
     "`printf(\"*\");` — 星を1つ表示する。改行しないので、横に並んでいく。",
     "`printf(\"\\n\");` — 1行分の星を出し終えたら改行する。この行は内側の繰り返しの外、外側の内にある。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "改行の printf を内側の繰り返しの中に入れると、星が縦に1列に並んでしまいます。どの繰り返しの内か外か、が要点です。"
   },
   {
    "id": "4-5",
    "kind": "応用",
    "title": "FizzBuzz",
    "statement": "1から20までを順に表示しますが、3の倍数の時は数字の代わりに Fizz、5の倍数の時は Buzz、両方の倍数（15の倍数）の時は FizzBuzz と表示するプログラムを作りましょう。",
    "input": null,
    "expected": "1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz\n16\n17\nFizz\n19\nBuzz",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    int i;\n    for (i = 1; i <= 20; i++) {\n        if (i % 15 == 0) {\n            printf(\"FizzBuzz\\n\");\n        } else if (i % 3 == 0) {\n            printf(\"Fizz\\n\");\n        } else if (i % 5 == 0) {\n            printf(\"Buzz\\n\");\n        } else {\n            printf(\"%d\\n\", i);\n        }\n    }\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`int i;` — 数えるための箱。",
     "`for (i = 1; i <= 20; i++) {` — 1 から 20 まで繰り返す。",
     "`if (i % 15 == 0) {` — まず「両方の倍数」から調べる。15で割り切れる時がそれに当たる。",
     "`printf(\"FizzBuzz\\n\");` — 両方の倍数の時の表示。",
     "`} else if (i % 3 == 0) {` — 次に3の倍数を調べる。",
     "`printf(\"Fizz\\n\");` — 3の倍数の時の表示。",
     "`} else if (i % 5 == 0) {` — 次に5の倍数を調べる。",
     "`printf(\"Buzz\\n\");` — 5の倍数の時の表示。",
     "`} else {` — どの倍数でもない場合。",
     "`printf(\"%d\\n\", i);` — 数字そのものを表示する。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "3の倍数の判定を先に書くと、15 が Fizz と表示されて FizzBuzz にたどり着けません。いちばん条件の厳しいものから先に調べます。"
   }
  ]
 },
 {
  "theme": "配列",
  "problems": [
   {
    "id": "5-1",
    "kind": "基本",
    "title": "出席番号と点数",
    "statement": "配列に5人の点数 {70, 85, 60, 95, 78} を入れて、「○番: ○点」の形で全員分を次のように表示するプログラムを作りましょう。\n\n1番: 70点\n2番: 85点\n3番: 60点\n4番: 95点\n5番: 78点",
    "input": null,
    "expected": "1番: 70点\n2番: 85点\n3番: 60点\n4番: 95点\n5番: 78点",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    int score[5] = {70, 85, 60, 95, 78};\n    int i;\n    for (i = 0; i < 5; i++) {\n        printf(\"%d番: %d点\\n\", i + 1, score[i]);\n    }\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`int score[5] = {70, 85, 60, 95, 78};` — 整数を5つ並べて入れる配列 score を用意し、最初から値を入れておく。",
     "`int i;` — 数えるための箱。",
     "`for (i = 0; i < 5; i++) {` — i を 0 から 4 まで繰り返す。配列の番号は 0 から始まるので、条件は i < 5 と書く。",
     "`score[i]` — 配列の i 番目の要素。i が 0 の時は先頭の 70。",
     "`i + 1` — 表示する番号は、配列の番号に 1 を足して「1番」から始める。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "配列の番号は 0 から始まります。i <= 5 と書くと、存在しない6つ目を読もうとしてしまいます。"
   },
   {
    "id": "5-2",
    "kind": "基本",
    "title": "合計と平均",
    "statement": "配列 {65, 80, 92, 77, 88} の合計と平均（小数第1位まで）を、次の形で表示するプログラムを作りましょう。\n\n合計: 402点\n平均: 80.4点",
    "input": null,
    "expected": "合計: 402点\n平均: 80.4点",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    int score[5] = {65, 80, 92, 77, 88};\n    int sum = 0;\n    int i;\n    for (i = 0; i < 5; i++) {\n        sum += score[i];\n    }\n    printf(\"合計: %d点\\n\", sum);\n    printf(\"平均: %.1f点\\n\", sum / 5.0);\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`int score[5] = {65, 80, 92, 77, 88};` — 点数の配列。",
     "`int sum = 0;` — 合計をためる箱。最初は 0。",
     "`int i;` — 数えるための箱。",
     "`for (i = 0; i < 5; i++) {` — 配列の要素を先頭から順にたどる。",
     "`sum += score[i];` — 要素を1つずつ合計に足していく。",
     "`printf(\"合計: %d点\\n\", sum);` — 合計を表示する。",
     "`sum / 5.0` — 平均は 5.0 で割って小数の計算にする。402 ÷ 5.0 = 80.4。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "sum / 5 と書くと整数の割り算になり、80 と表示されます。小数が欲しい時は 5.0 と書きます（テーマ2の復習です）。"
   },
   {
    "id": "5-3",
    "kind": "基本",
    "title": "最大値とその場所",
    "statement": "配列 {12, 45, 23, 67, 34} の最大値と、それが何番目の要素か（1から数える）を、次の形で表示するプログラムを作りましょう。\n\n最大値: 67 (4番目)",
    "input": null,
    "expected": "最大値: 67 (4番目)",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    int data[5] = {12, 45, 23, 67, 34};\n    int max = data[0];\n    int place = 0;\n    int i;\n    for (i = 1; i < 5; i++) {\n        if (data[i] > max) {\n            max = data[i];\n            place = i;\n        }\n    }\n    printf(\"最大値: %d (%d番目)\\n\", max, place + 1);\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`int data[5] = {12, 45, 23, 67, 34};` — 調べる配列。",
     "`int max = data[0];` — 「今のところの最大値」。まず先頭の要素を仮の最大値にしておく。",
     "`int place = 0;` — 最大値のある場所（配列の番号）を覚える箱。",
     "`int i;` — 数えるための箱。",
     "`for (i = 1; i < 5; i++) {` — 先頭は調べ済みなので、2つ目（番号1）から最後まで調べる。",
     "`if (data[i] > max) {` — 今の要素が、仮の最大値より大きいか？",
     "`max = data[i];` — 大きければ、最大値を更新する。",
     "`place = i;` — 場所も一緒に更新する。値と場所はセットで覚える。",
     "`printf(\"最大値: %d (%d番目)\\n\", max, place + 1);` — 場所は配列の番号に 1 を足して、人間向けの「何番目」で表示する。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "仮の最大値を 0 で始める書き方もありますが、要素が全部マイナスの配列では失敗します。先頭の要素で始めるのが安全です。"
   },
   {
    "id": "5-4",
    "kind": "応用",
    "title": "逆順に表示",
    "statement": "配列 {3, 1, 4, 1, 5} について、元の並びと、逆順の並びを、次の形で表示するプログラムを作りましょう。\n\n元: 3 1 4 1 5\n逆順: 5 1 4 1 3",
    "input": null,
    "expected": "元: 3 1 4 1 5\n逆順: 5 1 4 1 3",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    int data[5] = {3, 1, 4, 1, 5};\n    int i;\n    printf(\"元:\");\n    for (i = 0; i < 5; i++) {\n        printf(\" %d\", data[i]);\n    }\n    printf(\"\\n\");\n    printf(\"逆順:\");\n    for (i = 4; i >= 0; i--) {\n        printf(\" %d\", data[i]);\n    }\n    printf(\"\\n\");\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`int data[5] = {3, 1, 4, 1, 5};` — 並べる配列。",
     "`int i;` — 数えるための箱。",
     "`printf(\"元:\");` — 見出しだけ先に表示する。改行しない。",
     "`for (i = 0; i < 5; i++) {` — 先頭から順にたどる繰り返し。",
     "`printf(\" %d\", data[i]);` — 数字の前に空白を1つ入れて表示する。こうすると「 3 1 4 1 5」と区切られ、最後に空白が余らない。",
     "`printf(\"\\n\");` — 1行分が終わったら改行する。",
     "`printf(\"逆順:\");` — 2行目の見出し。",
     "`for (i = 4; i >= 0; i--) {` — 今度は最後の番号 4 から 0 まで、1ずつ減らしながら繰り返す。",
     "`printf(\" %d\", data[i]);` — 後ろから順に要素を表示する。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "逆向きの繰り返しは、始まりの値（4）・条件（i >= 0）・増減（i--）の3点セットを逆向きにそろえます。"
   },
   {
    "id": "5-5",
    "kind": "応用",
    "title": "点数の分布",
    "statement": "8人の点数 {85, 92, 74, 60, 45, 78, 88, 52} について、80点以上、60〜79点、60点未満の人数を数えて、次の形で表示するプログラムを作りましょう。\n\n80点以上: 3人\n60〜79点: 3人\n60点未満: 2人",
    "input": null,
    "expected": "80点以上: 3人\n60〜79点: 3人\n60点未満: 2人",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    int score[8] = {85, 92, 74, 60, 45, 78, 88, 52};\n    int high = 0;\n    int mid = 0;\n    int low = 0;\n    int i;\n    for (i = 0; i < 8; i++) {\n        if (score[i] >= 80) {\n            high++;\n        } else if (score[i] >= 60) {\n            mid++;\n        } else {\n            low++;\n        }\n    }\n    printf(\"80点以上: %d人\\n\", high);\n    printf(\"60〜79点: %d人\\n\", mid);\n    printf(\"60点未満: %d人\\n\", low);\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`int score[8] = {85, 92, 74, 60, 45, 78, 88, 52};` — 8人分の点数の配列。",
     "`int high = 0;` — 80点以上を数える箱。",
     "`int mid = 0;` — 60〜79点を数える箱。",
     "`int low = 0;` — 60点未満を数える箱。",
     "`int i;` — 数えるための箱。",
     "`for (i = 0; i < 8; i++) {` — 全員分を順に調べる。",
     "`if (score[i] >= 80) {` — まず80点以上かどうか。",
     "`high++;` — 当てはまれば、その箱を 1 増やす。",
     "`} else if (score[i] >= 60) {` — 80点未満で、60点以上かどうか。",
     "`mid++;` — 60〜79点の箱を 1 増やす。",
     "`} else {` — どちらでもない＝60点未満。",
     "`low++;` — 60点未満の箱を 1 増やす。",
     "`printf(\"80点以上: %d人\\n\", high);` — 数えた結果を表示する。",
     "`printf(\"60〜79点: %d人\\n\", mid);` — 真ん中の区分の結果。",
     "`printf(\"60点未満: %d人\\n\", low);` — 下の区分の結果。3つの合計が 8 になれば数え漏れなし。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "区分の境目は「以上」と「未満」でそろえます。60点は真ん中の区分に入る、という決め方を問題文と合わせましょう。"
   }
  ]
 },
 {
  "theme": "関数",
  "problems": [
   {
    "id": "6-1",
    "kind": "基本",
    "title": "足し算の関数",
    "statement": "2つの整数を受け取って、和を返す関数 add を作り、add(6, 9) の結果を次の形で表示するプログラムを作りましょう。\n\n6 + 9 = 15",
    "input": null,
    "expected": "6 + 9 = 15",
    "answer": "#include <stdio.h>\n\nint add(int a, int b)\n{\n    return a + b;\n}\n\nint main(void)\n{\n    int ans = add(6, 9);\n    printf(\"6 + 9 = %d\\n\", ans);\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`int add(int a, int b)` — 関数 add の定義。int は「整数を返す」、(int a, int b) は「整数を2つ受け取る」という意味。",
     "`return a + b;` — 受け取った2つを足して、呼び出し元へ返す。",
     "`int main(void)` — プログラムの入口。関数は main の外に書く。",
     "`int ans = add(6, 9);` — add を呼び出し、返ってきた 15 を ans に入れる。この瞬間、処理は add の中へ移る。",
     "`printf(\"6 + 9 = %d\\n\", ans);` — 結果を表示する。",
     "`return 0;` — main の正常終了を知らせる。add の return とは別物。"
    ],
    "pitfall": "関数の中の a や b と、main の中の変数は別物です。同じ名前でも混ざりません。"
   },
   {
    "id": "6-2",
    "kind": "基本",
    "title": "円の面積の関数",
    "statement": "半径を受け取って円の面積を返す関数 area を作り、半径5の円の面積を小数第1位まで、次の形で表示するプログラムを作りましょう。円周率は 3.14 とします。\n\n半径5の円の面積: 78.5",
    "input": null,
    "expected": "半径5の円の面積: 78.5",
    "answer": "#include <stdio.h>\n\ndouble area(double r)\n{\n    return r * r * 3.14;\n}\n\nint main(void)\n{\n    printf(\"半径5の円の面積: %.1f\\n\", area(5.0));\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`double area(double r)` — 関数 area の定義。小数を返し、小数を受け取るので、両方とも double と書く。",
     "`return r * r * 3.14;` — 面積の公式「半径 × 半径 × 円周率」を計算して返す。",
     "`int main(void)` — プログラムの入口。",
     "`area(5.0)` — area を半径 5.0 で呼び出す。返ってきた値が、そのまま printf の %.1f の場所に入る。",
     "`%.1f` — 小数第1位まで表示する指定。78.5 と表示される。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "関数の「返す型」と「受け取る型」は、扱う値に合わせて書きます。小数を扱うなら double です。"
   },
   {
    "id": "6-3",
    "kind": "基本",
    "title": "偶数判定の関数",
    "statement": "整数を受け取って、偶数なら 1、奇数なら 0 を返す関数 is_even を作り、7 と 10 について次の形で判定結果を表示するプログラムを作りましょう。\n\n7は奇数です\n10は偶数です",
    "input": null,
    "expected": "7は奇数です\n10は偶数です",
    "answer": "#include <stdio.h>\n\nint is_even(int n)\n{\n    return n % 2 == 0;\n}\n\nint main(void)\n{\n    if (is_even(7)) {\n        printf(\"7は偶数です\\n\");\n    } else {\n        printf(\"7は奇数です\\n\");\n    }\n    if (is_even(10)) {\n        printf(\"10は偶数です\\n\");\n    } else {\n        printf(\"10は奇数です\\n\");\n    }\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`int is_even(int n)` — 関数 is_even の定義。整数を受け取って、判定結果（1 か 0）を返す。",
     "`return n % 2 == 0;` — 「n % 2 == 0」という条件式は、成り立てば 1、成り立たなければ 0 という値になる。そのまま返せばよい。",
     "`int main(void)` — プログラムの入口。",
     "`if (is_even(7)) {` — is_even(7) の返り値で分岐する。0 が返るので、条件は成り立たない。",
     "`printf(\"7は偶数です\\n\");` — 偶数の時の表示（今回は実行されない）。",
     "`printf(\"7は奇数です\\n\");` — 奇数の時の表示。今回はこちら。",
     "`if (is_even(10)) {` — 10 で判定し直す。1 が返るので、条件が成り立つ。",
     "`printf(\"10は偶数です\\n\");` — 偶数の時の表示。今回はこちら。",
     "`printf(\"10は奇数です\\n\");` — 奇数の時の表示（今回は実行されない）。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "C言語では「0 は偽、0以外は真」という約束です。判定用の関数は、1 と 0 を返す形にすると、そのまま if の条件に使えます。"
   },
   {
    "id": "6-4",
    "kind": "応用",
    "title": "素数を探す",
    "statement": "整数を受け取って、素数なら 1、そうでなければ 0 を返す関数 is_prime を作り、30までの素数をすべて次の形で表示するプログラムを作りましょう。\n\n30までの素数:\n2\n3\n5\n（以下、29まで1行に1つずつ）",
    "input": null,
    "expected": "30までの素数:\n2\n3\n5\n7\n11\n13\n17\n19\n23\n29",
    "answer": "#include <stdio.h>\n\nint is_prime(int n)\n{\n    int i;\n    if (n < 2) {\n        return 0;\n    }\n    for (i = 2; i * i <= n; i++) {\n        if (n % i == 0) {\n            return 0;\n        }\n    }\n    return 1;\n}\n\nint main(void)\n{\n    int n;\n    printf(\"30までの素数:\\n\");\n    for (n = 2; n <= 30; n++) {\n        if (is_prime(n)) {\n            printf(\"%d\\n\", n);\n        }\n    }\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`int is_prime(int n)` — 素数判定の関数。整数を受け取り、1 か 0 を返す。",
     "`int i;` — 割り算を試すための箱。",
     "`if (n < 2) {` — 0 と 1 は素数ではないので、最初に除外する。",
     "`return 0;` — 素数ではない、と返して関数を終える。",
     "`for (i = 2; i * i <= n; i++) {` — 2 から順に割り切れるか試す。i * i <= n までで十分（それより大きい約数は、相方が先に見つかっているため）。",
     "`if (n % i == 0) {` — 割り切れる数が見つかったら。",
     "`return 0;` — 素数ではない、と返して即座に終える。",
     "`return 1;` — 最後まで割り切れなければ素数。",
     "`int main(void)` — プログラムの入口。",
     "`int n;` — 調べる数の箱。",
     "`printf(\"30までの素数:\\n\");` — 見出しを表示する。",
     "`for (n = 2; n <= 30; n++) {` — 2 から 30 までを順に調べる。",
     "`if (is_prime(n)) {` — 素数と判定された時だけ。",
     "`printf(\"%d\\n\", n);` — その数を表示する。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "関数の途中で return すると、その場で関数が終わります。「割り切れたら即終了」という書き方が、無駄な繰り返しを減らします。"
   },
   {
    "id": "6-5",
    "kind": "応用",
    "title": "棒グラフの関数",
    "statement": "整数 n を受け取って、星を n 個並べて表示して改行する関数 bar を作り、月〜金の来客数（7、5、9、4、6人）を次のような棒グラフにするプログラムを作りましょう。\n\n月: *******\n火: *****\n水: *********\n木: ****\n金: ******",
    "input": null,
    "expected": "月: *******\n火: *****\n水: *********\n木: ****\n金: ******",
    "answer": "#include <stdio.h>\n\nvoid bar(int n)\n{\n    int i;\n    for (i = 0; i < n; i++) {\n        printf(\"*\");\n    }\n    printf(\"\\n\");\n}\n\nint main(void)\n{\n    printf(\"月: \");\n    bar(7);\n    printf(\"火: \");\n    bar(5);\n    printf(\"水: \");\n    bar(9);\n    printf(\"木: \");\n    bar(4);\n    printf(\"金: \");\n    bar(6);\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`void bar(int n)` — 関数 bar の定義。void は「値を返さない」という意味。表示するだけの仕事なので、返す値は要らない。",
     "`int i;` — 星を数える箱。",
     "`for (i = 0; i < n; i++) {` — 受け取った n の数だけ繰り返す。",
     "`printf(\"*\");` — 星を1つ表示する（改行しない）。",
     "`printf(\"\\n\");` — 星を並べ終えたら改行する。",
     "`int main(void)` — プログラムの入口。",
     "`printf(\"月: \");` — 曜日の見出しを表示する。改行しないので、続けて星が並ぶ。",
     "`bar(7);` — bar を 7 で呼び出す。星が7つ並んで改行される。",
     "`bar(5);` — 火曜分。同じ関数を、違う数で呼び直している。",
     "`bar(9);` — 水曜分。",
     "`bar(4);` — 木曜分。",
     "`bar(6);` — 金曜分。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "「値を返す関数」と「表示などをするだけの関数（void）」の2種類があります。仕事の内容で使い分けます。"
   }
  ]
 },
 {
  "theme": "ポインタ",
  "problems": [
   {
    "id": "7-1",
    "kind": "基本",
    "title": "ポインタで値をのぞく",
    "statement": "変数 x に 25 を入れ、ポインタ p に x のアドレス（置き場所）を入れて、x の値と、ポインタ経由で見た値を、次の形で表示するプログラムを作りましょう。\n\nxの値: 25\nポインタ経由の値: 25",
    "input": null,
    "expected": "xの値: 25\nポインタ経由の値: 25",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    int x = 25;\n    int *p = &x;\n    printf(\"xの値: %d\\n\", x);\n    printf(\"ポインタ経由の値: %d\\n\", *p);\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`int x = 25;` — 普通の整数の箱 x に 25 を入れる。",
     "`int *p = &x;` — ポインタ p を用意して、x のアドレス（置き場所）を入れる。&x が「x のアドレス」、int * が「整数のアドレスを入れる箱」という意味。",
     "`printf(\"xの値: %d\\n\", x);` — x を直接見た値。",
     "`*p` — 「p の指す先の中身」という意味。p は x を指しているので、*p は x と同じ 25 になる。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "* には2つの役割があります。宣言の時の int *p は「ポインタの箱」という印、使う時の *p は「指す先の中身」という意味です。"
   },
   {
    "id": "7-2",
    "kind": "基本",
    "title": "値を入れ替えるswap",
    "statement": "2つの変数の中身を入れ替える関数 swap を、ポインタを使って作り、a = 10、b = 25 を交換して、交換前と交換後を次の形で表示するプログラムを作りましょう。\n\n交換前: a=10, b=25\n交換後: a=25, b=10",
    "input": null,
    "expected": "交換前: a=10, b=25\n交換後: a=25, b=10",
    "answer": "#include <stdio.h>\n\nvoid swap(int *a, int *b)\n{\n    int tmp = *a;\n    *a = *b;\n    *b = tmp;\n}\n\nint main(void)\n{\n    int a = 10;\n    int b = 25;\n    printf(\"交換前: a=%d, b=%d\\n\", a, b);\n    swap(&a, &b);\n    printf(\"交換後: a=%d, b=%d\\n\", a, b);\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`void swap(int *a, int *b)` — 関数 swap の定義。値そのものではなく、2つの変数のアドレスを受け取る。",
     "`int tmp = *a;` — 退避用の箱 tmp に、a の指す先（今の a の中身）を入れる。先に避難させないと、上書きで消えてしまう。",
     "`*a = *b;` — a の指す先に、b の指す先の中身を入れる。これで元の a の中身は消えるが、tmp に避難済み。",
     "`*b = tmp;` — b の指す先に、避難しておいた元の a の中身を入れる。交換完了。",
     "`int main(void)` — プログラムの入口。",
     "`int a = 10;` — 交換する数その1。",
     "`int b = 25;` — 交換する数その2。",
     "`printf(\"交換前: a=%d, b=%d\\n\", a, b);` — 交換前の状態を表示する。",
     "`swap(&a, &b);` — swap を呼び出す。渡すのは値ではなく、a と b のアドレス。だから関数の中で、本物の a と b を書き換えられる。",
     "`printf(\"交換後: a=%d, b=%d\\n\", a, b);` — 交換後の状態を表示する。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "関数に値だけを渡すと、関数の中のコピーが変わるだけで、元の変数は変わりません。元の変数を書き換えてほしい時は、アドレスを渡します。"
   },
   {
    "id": "7-3",
    "kind": "基本",
    "title": "ポインタで配列をたどる",
    "statement": "配列 {10, 20, 30, 40} の先頭をポインタで指し、ポインタを使って全要素の合計を求め、次の形で表示するプログラムを作りましょう。\n\nポインタで合計: 100",
    "input": null,
    "expected": "ポインタで合計: 100",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    int data[4] = {10, 20, 30, 40};\n    int *p = data;\n    int sum = 0;\n    int i;\n    for (i = 0; i < 4; i++) {\n        sum += *(p + i);\n    }\n    printf(\"ポインタで合計: %d\\n\", sum);\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`int data[4] = {10, 20, 30, 40};` — 調べる配列。",
     "`int *p = data;` — 配列名 data は、そのまま「先頭の要素のアドレス」という意味になる。p は先頭を指す。& は付けない。",
     "`int sum = 0;` — 合計をためる箱。",
     "`int i;` — 数えるための箱。",
     "`for (i = 0; i < 4; i++) {` — 4つの要素を順にたどる。",
     "`*(p + i)` — p + i は「先頭から i 個先のアドレス」、* を付けるとその中身。*(p + i) は data[i] とまったく同じもの。",
     "`printf(\"ポインタで合計: %d\\n\", sum);` — 合計を表示する。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "ポインタに 1 を足すと「次の要素」へ進みます（アドレスが要素1つ分だけ進む）。配列とポインタは、とても近い関係です。"
   },
   {
    "id": "7-4",
    "kind": "応用",
    "title": "最小と最大を同時に返す",
    "statement": "関数は値を1つしか返せません。そこで、配列と「結果を入れる場所のアドレス」を受け取って、最小値と最大値を呼び出し元に返す関数 analyze を作り、配列 {3, 9, 1, 7, 5} で次の形で表示するプログラムを作りましょう。\n\n最小値: 1\n最大値: 9",
    "input": null,
    "expected": "最小値: 1\n最大値: 9",
    "answer": "#include <stdio.h>\n\nvoid analyze(int *data, int n, int *min_out, int *max_out)\n{\n    int i;\n    *min_out = data[0];\n    *max_out = data[0];\n    for (i = 1; i < n; i++) {\n        if (data[i] < *min_out) {\n            *min_out = data[i];\n        }\n        if (data[i] > *max_out) {\n            *max_out = data[i];\n        }\n    }\n}\n\nint main(void)\n{\n    int data[5] = {3, 9, 1, 7, 5};\n    int mn;\n    int mx;\n    analyze(data, 5, &mn, &mx);\n    printf(\"最小値: %d\\n\", mn);\n    printf(\"最大値: %d\\n\", mx);\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`void analyze(int *data, int n, int *min_out, int *max_out)` — 関数 analyze の定義。配列（先頭のアドレス）と要素数、結果を書き込む先のアドレスを2つ受け取る。",
     "`int i;` — 数えるための箱。",
     "`*min_out = data[0];` — 最小値の置き先に、まず先頭の要素を仮の最小値として書く。",
     "`*max_out = data[0];` — 最大値も同じく、先頭の要素から始める。",
     "`for (i = 1; i < n; i++) {` — 2つ目から最後まで調べる。",
     "`if (data[i] < *min_out) {` — 今の要素が、現在の最小値より小さいか？",
     "`*min_out = data[i];` — 小さければ、置き先の中身を書き換える。これが呼び出し元の変数に伝わる。",
     "`if (data[i] > *max_out) {` — 最大値についても同じ調べ方。",
     "`*max_out = data[i];` — 大きければ書き換える。",
     "`int main(void)` — プログラムの入口。",
     "`int data[5] = {3, 9, 1, 7, 5};` — 調べる配列。",
     "`int mn;` — 最小値を受け取る箱。",
     "`int mx;` — 最大値を受け取る箱。",
     "`analyze(data, 5, &mn, &mx);` — analyze を呼び出す。mn と mx のアドレスを渡すので、関数が終わると両方に結果が入っている。",
     "`printf(\"最小値: %d\\n\", mn);` — 最小値を表示する。",
     "`printf(\"最大値: %d\\n\", mx);` — 最大値を表示する。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "「結果を入れる場所」を渡す書き方は、実習のプログラムでもよく出ます。渡す側は &変数、受け取る側は * で中身を書く、がセットです。"
   },
   {
    "id": "7-5",
    "kind": "応用",
    "title": "レジスタ書き込みの練習",
    "statement": "組込みの実習では「決められたアドレスに値を書く」ことで、LEDなどの機器を制御します。ただし本物のアドレスをパソコンで触ると危険なので、ここでは普通の変数をレジスタの代わりにして、そのアドレスを指すポインタ経由で 1 を書き込み、読み戻して次の形で表示するプログラムを作りましょう。\n\nレジスタに書いた値: 1",
    "input": null,
    "expected": "レジスタに書いた値: 1",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    volatile int reg = 0;\n    volatile int *port = &reg;\n    *port = 1;\n    printf(\"レジスタに書いた値: %d\\n\", *port);\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`volatile int reg = 0;` — レジスタの代わりをする変数。volatile は「この中身は外の都合で変わるかもしれないので、読み書きを省略しないで」という目印。",
     "`volatile int *port = &reg;` — reg のアドレスを指すポインタ。実習ボードでは、ここに機器ごとに決められた固定のアドレスが入る。",
     "`*port = 1;` — ポインタの指す先に 1 を書く。ボード上では、この1行が「LEDを点ける」などの動作に当たる。",
     "`printf(\"レジスタに書いた値: %d\\n\", *port);` — 書いた値を、同じポインタ経由で読み戻して表示する。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "本物のアドレスをパソコンのプログラムで書くと、異常終了や動作不良の原因になります。練習は必ず、変数で代用して行います。"
   }
  ]
 },
 {
  "theme": "文字列",
  "problems": [
   {
    "id": "8-1",
    "kind": "基本",
    "title": "文字列の長さ",
    "statement": "文字列 \"sakura\" の長さを strlen で調べて、次の形で表示するプログラムを作りましょう。\n\n\"sakura\" の長さ: 6",
    "input": null,
    "expected": "\"sakura\" の長さ: 6",
    "answer": "#include <stdio.h>\n#include <string.h>\n\nint main(void)\n{\n    char s[] = \"sakura\";\n    printf(\"\\\"%s\\\" の長さ: %d\\n\", s, (int)strlen(s));\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`#include <string.h>` — 文字列を扱う道具（strlen など）を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`char s[] = \"sakura\";` — 文字の配列 s に、文字列 sakura を入れる。終わりの目印（\\0）も自動で入る。",
     "`strlen(s)` — 文字列の長さ（文字数）を数える関数。終わりの目印は数に入らない。",
     "`(int)strlen(s)` — strlen の返す値は少し特殊な型なので、%d で表示できるよう int に変えて渡す。",
     "`\\\"%s\\\"` — 表示する文字列の中に \" を書くと、ダブルクォートそのものが表示される。%s は文字列を表示する指定。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "文字列の長さと、配列の大きさは別物です。\"sakura\" の長さは 6 ですが、配列には終わりの目印の分も入っています。"
   },
   {
    "id": "8-2",
    "kind": "基本",
    "title": "文字を数える",
    "statement": "文字列 \"banana\" の中に、文字 'a' が何個あるか数えて、次の形で表示するプログラムを作りましょう。\n\n'a' の数: 3",
    "input": null,
    "expected": "'a' の数: 3",
    "answer": "#include <stdio.h>\n\nint main(void)\n{\n    char s[] = \"banana\";\n    int count = 0;\n    int i;\n    for (i = 0; s[i] != '\\0'; i++) {\n        if (s[i] == 'a') {\n            count++;\n        }\n    }\n    printf(\"'a' の数: %d\\n\", count);\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`char s[] = \"banana\";` — 調べる文字列。",
     "`int count = 0;` — 数えた個数をためる箱。",
     "`int i;` — 数えるための箱。",
     "`for (i = 0; s[i] != '\\0'; i++) {` — 文字列の終わりの目印 '\\0' が来るまで繰り返す。長さを先に調べなくても、終わりが分かる書き方。",
     "`if (s[i] == 'a') {` — 今の文字が 'a' かどうか。文字1つは ' ' で囲んで書く。",
     "`count++;` — 当てはまれば個数を 1 増やす。",
     "`printf(\"'a' の数: %d\\n\", count);` — 結果を表示する。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "文字1つは 'a'（シングルクォート）、文字列は \"banana\"（ダブルクォート）と、囲み方が違います。"
   },
   {
    "id": "8-3",
    "kind": "基本",
    "title": "文字列を逆向きに",
    "statement": "文字列 \"star\" を後ろから1文字ずつ表示して、逆向きの文字列を次の形で表示するプログラムを作りましょう。\n\n逆さにすると: rats",
    "input": null,
    "expected": "逆さにすると: rats",
    "answer": "#include <stdio.h>\n#include <string.h>\n\nint main(void)\n{\n    char s[] = \"star\";\n    int len = (int)strlen(s);\n    int i;\n    printf(\"逆さにすると: \");\n    for (i = len - 1; i >= 0; i--) {\n        printf(\"%c\", s[i]);\n    }\n    printf(\"\\n\");\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`#include <string.h>` — strlen を使うための宣言を取り込む。",
     "`int main(void)` — プログラムの入口。",
     "`char s[] = \"star\";` — 逆向きにする文字列。",
     "`int len = (int)strlen(s);` — 長さを調べて len に入れる。star なので 4。",
     "`int i;` — 数えるための箱。",
     "`printf(\"逆さにすると: \");` — 見出しを表示する。改行しない。",
     "`for (i = len - 1; i >= 0; i--) {` — 最後の文字（番号は len - 1 = 3）から、0 まで逆向きにたどる。",
     "`printf(\"%c\", s[i]);` — %c は文字を1つ表示する指定。改行しないので、横に続いていく。",
     "`printf(\"\\n\");` — 全部出し終えたら改行する。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "最後の文字の番号は「長さ - 1」です。番号 len の場所は終わりの目印 '\\0' なので、そこから始めると何も表示されません。"
   },
   {
    "id": "8-4",
    "kind": "応用",
    "title": "回文の判定",
    "statement": "文字列が、前から読んでも後ろから読んでも同じ（回文）かどうかを判定する関数 is_palindrome を作り、\"racecar\" と \"hello\" について、次の形で結果を表示するプログラムを作りましょう。\n\n\"racecar\" は回文です\n\"hello\" は回文ではありません",
    "input": null,
    "expected": "\"racecar\" は回文です\n\"hello\" は回文ではありません",
    "answer": "#include <stdio.h>\n#include <string.h>\n\nint is_palindrome(const char *s)\n{\n    int len = (int)strlen(s);\n    int i;\n    for (i = 0; i < len / 2; i++) {\n        if (s[i] != s[len - 1 - i]) {\n            return 0;\n        }\n    }\n    return 1;\n}\n\nint main(void)\n{\n    if (is_palindrome(\"racecar\")) {\n        printf(\"\\\"racecar\\\" は回文です\\n\");\n    } else {\n        printf(\"\\\"racecar\\\" は回文ではありません\\n\");\n    }\n    if (is_palindrome(\"hello\")) {\n        printf(\"\\\"hello\\\" は回文です\\n\");\n    } else {\n        printf(\"\\\"hello\\\" は回文ではありません\\n\");\n    }\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`#include <string.h>` — strlen を使うための宣言を取り込む。",
     "`int is_palindrome(const char *s)` — 回文判定の関数。文字列（先頭のアドレス）を受け取る。const は「中身を書き換えません」という約束。",
     "`int len = (int)strlen(s);` — 文字列の長さ。",
     "`int i;` — 数えるための箱。",
     "`for (i = 0; i < len / 2; i++) {` — 半分まで調べれば十分。先頭側と末尾側を、組にして比べるため。",
     "`if (s[i] != s[len - 1 - i]) {` — i 番目の文字と、後ろから i 番目の文字が違うか？",
     "`return 0;` — 1組でも違えば回文ではない、と返して終える。",
     "`return 1;` — 全部の組が同じなら回文。",
     "`int main(void)` — プログラムの入口。",
     "`if (is_palindrome(\"racecar\")) {` — racecar で判定する。回文なので条件が成り立つ。",
     "`printf(\"\\\"racecar\\\" は回文です\\n\");` — 回文の時の表示。",
     "`printf(\"\\\"racecar\\\" は回文ではありません\\n\");` — 回文でない時の表示（今回は実行されない）。",
     "`if (is_palindrome(\"hello\")) {` — hello で判定し直す。回文ではないので条件は成り立たない。",
     "`printf(\"\\\"hello\\\" は回文です\\n\");` — 回文の時の表示（今回は実行されない）。",
     "`printf(\"\\\"hello\\\" は回文ではありません\\n\");` — 回文でない時の表示。今回はこちら。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "比べるのは「半分まで」で十分です。全部比べると、同じ組を2回調べてしまいます（間違いではありませんが無駄です）。"
   },
   {
    "id": "8-5",
    "kind": "応用",
    "title": "文字列コピーを自作する",
    "statement": "用意された strcpy を使わずに、1文字ずつ写す自作の関数 my_copy で、文字列 \"kurobane\" を別の配列にコピーして、コピー元とコピー先を次の形で表示するプログラムを作りましょう。\n\nコピー元: kurobane\nコピー先: kurobane",
    "input": null,
    "expected": "コピー元: kurobane\nコピー先: kurobane",
    "answer": "#include <stdio.h>\n\nvoid my_copy(char *dst, const char *src)\n{\n    int i = 0;\n    while (src[i] != '\\0') {\n        dst[i] = src[i];\n        i++;\n    }\n    dst[i] = '\\0';\n}\n\nint main(void)\n{\n    char from[] = \"kurobane\";\n    char to[20];\n    my_copy(to, from);\n    printf(\"コピー元: %s\\n\", from);\n    printf(\"コピー先: %s\\n\", to);\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`void my_copy(char *dst, const char *src)` — 文字列コピーの関数。写す先 dst と、写す元 src を受け取る。返す値はなし（void）。",
     "`int i = 0;` — 文字の位置。最初は先頭の 0。",
     "`while (src[i] != '\\0') {` — 元の文字列の終わりの目印が来るまで繰り返す。",
     "`dst[i] = src[i];` — 1文字を写す。",
     "`i++;` — 次の文字へ進む。",
     "`dst[i] = '\\0';` — 写し終えたら、写す先にも終わりの目印を付ける。これを忘れると、文字列として正しく扱えない。",
     "`int main(void)` — プログラムの入口。",
     "`char from[] = \"kurobane\";` — コピー元の文字列。",
     "`char to[20];` — コピー先の配列。元より十分大きく用意する。",
     "`my_copy(to, from);` — my_copy を呼び出す。配列名は先頭のアドレスとして渡されるので、中身を書き換えてもらえる。",
     "`printf(\"コピー元: %s\\n\", from);` — コピー元を表示する。",
     "`printf(\"コピー先: %s\\n\", to);` — コピー先を表示する。同じ文字列になっていれば成功。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "最後の '\\0' の写し忘れが、この手の関数の代表的な失敗です。本文だけでなく、終わりの目印までが文字列の一部だと考えます。"
   }
  ]
 },
 {
  "theme": "構造体",
  "problems": [
   {
    "id": "9-1",
    "kind": "基本",
    "title": "生徒の構造体",
    "statement": "名前（文字列）と点数（整数）を持つ構造体 Student を作り、さくら・88点のデータを入れて、次の形で表示するプログラムを作りましょう。\n\n名前: さくら\n点数: 88点",
    "input": null,
    "expected": "名前: さくら\n点数: 88点",
    "answer": "#include <stdio.h>\n\nstruct Student {\n    char name[20];\n    int score;\n};\n\nint main(void)\n{\n    struct Student st = {\"さくら\", 88};\n    printf(\"名前: %s\\n\", st.name);\n    printf(\"点数: %d点\\n\", st.score);\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`struct Student {` — 構造体 Student の設計図の始まり。関連するデータを1つにまとめる。",
     "`char name[20];` — 部品その1。名前を入れる文字の配列（最大19文字＋終わりの目印）。",
     "`int score;` — 部品その2。点数を入れる整数。",
     "`};` — 設計図の終わり。この ; は忘れやすいので注意。",
     "`int main(void)` — プログラムの入口。設計図は main の外に書く。",
     "`struct Student st = {\"さくら\", 88};` — 設計図から実物 st を作り、部品の順番通りに最初の値を入れる。",
     "`st.name` — 「st の name 部品」という指定。 . （ドット）で部品を取り出す。",
     "`st.score` — 「st の score 部品」。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "構造体の定義の終わりには ; が要ります。関数の終わりの } だけとは違うので、書き忘れに注意します。"
   },
   {
    "id": "9-2",
    "kind": "基本",
    "title": "構造体の配列",
    "statement": "構造体 Student の配列に3人分（さくら 88点、あかり 92点、ゆき 75点）を入れて、全員分を次の形で表示するプログラムを作りましょう。\n\nさくら: 88点\nあかり: 92点\nゆき: 75点",
    "input": null,
    "expected": "さくら: 88点\nあかり: 92点\nゆき: 75点",
    "answer": "#include <stdio.h>\n\nstruct Student {\n    char name[20];\n    int score;\n};\n\nint main(void)\n{\n    struct Student cls[3] = {\n        {\"さくら\", 88},\n        {\"あかり\", 92},\n        {\"ゆき\", 75}\n    };\n    int i;\n    for (i = 0; i < 3; i++) {\n        printf(\"%s: %d点\\n\", cls[i].name, cls[i].score);\n    }\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`struct Student {` — 構造体の設計図。名前と点数の組。",
     "`char name[20];` — 部品その1。名前。",
     "`int score;` — 部品その2。点数。",
     "`struct Student cls[3] = {` — Student を3つ並べた配列 cls を用意する。",
     "`{\"さくら\", 88},` — 1人分の初期値。人ごとに { } で囲む。",
     "`{\"あかり\", 92},` — 2人分。",
     "`{\"ゆき\", 75}` — 3人分。最後は , が要らない。",
     "`int i;` — 数えるための箱。",
     "`for (i = 0; i < 3; i++) {` — 3人分を順にたどる。",
     "`cls[i].name` — 「cls の i 番目の人の、name 部品」。配列の番号と、部品の指定を続けて書く。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "cls[i].name のように、[ ] と . の組み合わせの順番に慣れましょう。「何番目の人の、どの部品」と声に出して読むと迷いません。"
   },
   {
    "id": "9-3",
    "kind": "基本",
    "title": "最高点を探す",
    "statement": "問題9-2と同じ3人（さくら 88点、あかり 92点、ゆき 75点）の中から、最高点の人を探して、次の形で表示するプログラムを作りましょう。\n\n最高点: あかり (92点)",
    "input": null,
    "expected": "最高点: あかり (92点)",
    "answer": "#include <stdio.h>\n\nstruct Student {\n    char name[20];\n    int score;\n};\n\nint main(void)\n{\n    struct Student cls[3] = {\n        {\"さくら\", 88},\n        {\"あかり\", 92},\n        {\"ゆき\", 75}\n    };\n    int best = 0;\n    int i;\n    for (i = 1; i < 3; i++) {\n        if (cls[i].score > cls[best].score) {\n            best = i;\n        }\n    }\n    printf(\"最高点: %s (%d点)\\n\", cls[best].name, cls[best].score);\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`struct Student {` — 構造体の設計図。",
     "`char name[20];` — 部品その1。名前。",
     "`int score;` — 部品その2。点数。",
     "`struct Student cls[3] = {` — 3人分の配列。",
     "`{\"さくら\", 88},` — 1人分。",
     "`{\"あかり\", 92},` — 2人分。",
     "`{\"ゆき\", 75}` — 3人分。",
     "`int best = 0;` — 「今のところの最高点の人」の番号。まず先頭の人を仮の最高点にする。",
     "`int i;` — 数えるための箱。",
     "`for (i = 1; i < 3; i++) {` — 先頭は調べ済みなので、2人目から調べる。",
     "`if (cls[i].score > cls[best].score) {` — 今の人の点数が、仮の最高点の人の点数より高いか？ 点数同士を比べる。",
     "`best = i;` — 高ければ、最高点の人の番号を更新する。",
     "`printf(\"最高点: %s (%d点)\\n\", cls[best].name, cls[best].score);` — 最高点の人の、名前と点数を表示する。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "覚えておくのは「最高点の値」ではなく「最高点の人の番号」です。番号さえあれば、名前も点数も後から取り出せます。"
   },
   {
    "id": "9-4",
    "kind": "応用",
    "title": "在庫の合計金額",
    "statement": "商品名・単価・在庫数を持つ構造体 Item の配列に、りんご（150円・10個）、みかん（100円・20個）、バナナ（120円・15個）を入れて、在庫の合計金額を次の形で表示するプログラムを作りましょう。\n\n在庫の合計金額: 5300円",
    "input": null,
    "expected": "在庫の合計金額: 5300円",
    "answer": "#include <stdio.h>\n\nstruct Item {\n    char name[20];\n    int price;\n    int stock;\n};\n\nint main(void)\n{\n    struct Item items[3] = {\n        {\"りんご\", 150, 10},\n        {\"みかん\", 100, 20},\n        {\"バナナ\", 120, 15}\n    };\n    int total = 0;\n    int i;\n    for (i = 0; i < 3; i++) {\n        total += items[i].price * items[i].stock;\n    }\n    printf(\"在庫の合計金額: %d円\\n\", total);\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`struct Item {` — 構造体 Item の設計図。商品1件分のデータの組。",
     "`char name[20];` — 部品その1。商品名。",
     "`int price;` — 部品その2。単価。",
     "`int stock;` — 部品その3。在庫数。",
     "`struct Item items[3] = {` — Item を3つ並べた配列。",
     "`{\"りんご\", 150, 10},` — りんご。単価150円、在庫10個。",
     "`{\"みかん\", 100, 20},` — みかん。単価100円、在庫20個。",
     "`{\"バナナ\", 120, 15}` — バナナ。単価120円、在庫15個。",
     "`int total = 0;` — 合計金額をためる箱。",
     "`int i;` — 数えるための箱。",
     "`for (i = 0; i < 3; i++) {` — 全商品を順にたどる。",
     "`total += items[i].price * items[i].stock;` — その商品の在庫金額（単価 × 在庫数）を合計に足す。",
     "`printf(\"在庫の合計金額: %d円\\n\", total);` — 合計を表示する。1500＋2000＋1800 = 5300。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "部品が3つに増えても、取り出し方は items[i].price のように同じ型です。初期値の並びは、設計図の部品の順番とそろえます。"
   },
   {
    "id": "9-5",
    "kind": "応用",
    "title": "BMIを計算する",
    "statement": "名前・身長(cm)・体重(kg)を持つ構造体 Person を作り、構造体へのポインタを受け取って BMI を返す関数 bmi で、たろう（170cm、65kg）の BMI を小数第1位まで、次の形で表示するプログラムを作りましょう。BMI = 体重 ÷ (身長(m) × 身長(m)) です。\n\nたろう のBMI: 22.5",
    "input": null,
    "expected": "たろう のBMI: 22.5",
    "answer": "#include <stdio.h>\n\nstruct Person {\n    char name[20];\n    double height_cm;\n    double weight_kg;\n};\n\ndouble bmi(const struct Person *p)\n{\n    double h = p->height_cm / 100.0;\n    return p->weight_kg / (h * h);\n}\n\nint main(void)\n{\n    struct Person person = {\"たろう\", 170.0, 65.0};\n    printf(\"%s のBMI: %.1f\\n\", person.name, bmi(&person));\n    return 0;\n}",
    "explain": [
     "`#include <stdio.h>` — printf を使うための宣言を取り込む。",
     "`struct Person {` — 構造体 Person の設計図。",
     "`char name[20];` — 部品その1。名前。",
     "`double height_cm;` — 部品その2。身長。小数を扱うので double。",
     "`double weight_kg;` — 部品その3。体重。",
     "`double bmi(const struct Person *p)` — 関数 bmi の定義。構造体そのものではなく、そのアドレス（ポインタ）を受け取る。大きな構造体を丸ごとコピーせずに済む。",
     "`p->height_cm` — ポインタ経由で部品を取り出す時は、. の代わりに -> と書く。「p の指す先の height_cm 部品」。",
     "`double h = p->height_cm / 100.0;` — 身長を cm から m に直す。170cm → 1.7m。",
     "`return p->weight_kg / (h * h);` — BMI の公式で計算して返す。65 ÷ (1.7 × 1.7) ≒ 22.5。",
     "`int main(void)` — プログラムの入口。",
     "`struct Person person = {\"たろう\", 170.0, 65.0};` — 実物のデータを用意する。",
     "`bmi(&person)` — person のアドレスを渡して bmi を呼び出す。",
     "`return 0;` — 正常終了を知らせる。"
    ],
    "pitfall": "ポインタで受け取った構造体の部品は p->部品名、実物の構造体の部品は person.部品名 と、記号が違います。受け取り方で使い分けます。"
   }
  ]
 }
];

/* =====================================================================
C言語 問題集（Ver.20261128-11 で追加）
---------------------------------------------------------------------
Cモードに「📝 問題集」パネルを足す処理です。仕組みは次の通りです。

・問題データは GENGO_C_PROBLEMS（このスクリプトの前にあるデータ）。
9テーマ × 5問（基本3問＋応用2問）＝45問で、全問オリジナル。
模範解答は全問 gcc で検証済みの物です。
・問題を選ぶと、問題文と「期待する出力」を見せ、エディタには
「問題 ○-○」という名前のタブを（無ければ作って）開きます。
scanf を使う3問（3-1／3-2／3-4）は、検証用の入力を
「⌨ 標準入力」欄へ自動で入れます。
・判定は、C実行（-09）の完了通知（window.gengoCOnRunDone）を
受けて行います。実行結果の出力と「期待する出力」を、行末の
空白と末尾の改行をそろえてから比べ、一致すれば「正解」です。
問題のタブ以外で実行したときは判定しません。
・解いた問題は localStorage（pychecker_cprob_solved）に記録し、
一覧に ✓ を付けます。
・模範解答と一行ずつ解説は、ボタンを押したときだけ開きます。
===================================================================== */
(function () {
'use strict';

/* 解いた問題の記録（localStorage のキー。既存の流儀で pychecker_ 接頭辞） */
var GENGO_CPROB_SOLVED_KEY = 'pychecker_cprob_solved';

/* 状態：選んでいるテーマの番号と、出題中の問題 */
var probThemeIdx = 0;
var probCurrent = null; /* { id, tabName, prob} */

function $(id) { return document.getElementById(id);}

function escHtml(s) {
return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/* ---------- 解いた問題の記録 ---------- */
function loadSolved() {
try {
var raw = localStorage.getItem(GENGO_CPROB_SOLVED_KEY);
if (raw) {
var arr = JSON.parse(raw);
if (Array.isArray(arr)) return arr.filter(function (x) { return typeof x === 'string';});
}
} catch (e) {}
return [];
}
var probSolved = loadSolved();
function saveSolved() {
try { localStorage.setItem(GENGO_CPROB_SOLVED_KEY, JSON.stringify(probSolved));} catch (e) {}
}
function isSolved(id) { return probSolved.indexOf(id) >= 0;}

/* ---------- 問題データを引く ---------- */
function findProblem(id) {
for (var t = 0; t < GENGO_C_PROBLEMS.length; t++) {
var list = GENGO_C_PROBLEMS[t].problems;
for (var i = 0; i < list.length; i++) {
if (list[i].id === id) return { themeIdx: t, theme: GENGO_C_PROBLEMS[t].theme, prob: list[i]};
}
}
return null;
}
function totalProblems() {
var n = 0;
GENGO_C_PROBLEMS.forEach(function (t) { n += t.problems.length;});
return n;
}

/* ---------- 一覧の描き直し ---------- */
function renderProgress() {
var el = $('cProbProgress');
if (el) el.textContent = '✓ 解いた問題：' + probSolved.length + ' ／ ' + totalProblems() + ' 問';
}
function renderList() {
var box = $('cProbList');
if (!box) return;
box.innerHTML = '';
var theme = GENGO_C_PROBLEMS[probThemeIdx];
if (!theme) return;
theme.problems.forEach(function (p) {
var b = document.createElement('button');
b.type = 'button';
b.className = 'cprob-item' + (isSolved(p.id)? ' cprob-solved': '') +
(probCurrent && probCurrent.id === p.id? ' cprob-active': '');
b.textContent = (isSolved(p.id)? '✓ ': '') + '問題 ' + p.id + '' + p.title;
b.addEventListener('click', function () { openProblem(p.id);});
box.appendChild(b);
});
renderProgress();
}
function renderThemeOptions() {
var sel = $('cProbTheme');
if (!sel) return;
sel.innerHTML = '';
GENGO_C_PROBLEMS.forEach(function (t, i) {
var o = document.createElement('option');
o.value = String(i);
o.textContent = t.theme;
sel.appendChild(o);
});
sel.value = String(probThemeIdx);
}

/* ---------- 問題を開く ---------- */
/* エディタの雛形。scanf の問題は Visual Studio の作法の行も付ける */
function skeletonFor(p) {
var head = p.input!== null? '#define _CRT_SECURE_NO_WARNINGS\n': '';
return head + '#include <stdio.h>\n\nint main(void)\n{\n /* 問題 ' + p.id + '：ここにプログラムを書きましょう */\n\n return 0;\n}\n';
}
/* その名前のタブがあれば切り替え、無ければ作る */
function openOrAddTab(name, code) {
for (var i = 0; i < fileTabs.length; i++) {
if (fileTabs[i].name === name) { switchTab(i); return;}
}
addTab(name, code);
}

function openProblem(id) {
var found = findProblem(id);
if (!found) return;
var p = found.prob;
probThemeIdx = found.themeIdx;
var sel = $('cProbTheme');
if (sel) sel.value = String(probThemeIdx);
probCurrent = { id: p.id, tabName: '問題 ' + p.id, prob: p};

/* 問題文と期待する出力を出す */
$('cProbDetail').style.display = '';
$('cProbTitle').textContent = '問題 ' + p.id + '' + p.title + '（テーマ：' + found.theme + '）';
$('cProbStatement').textContent = p.statement;
$('cProbExpected').textContent = p.expected;
setJudge('', null);
$('cProbAnswerBox').style.display = 'none';
$('cProbExplainBox').style.display = 'none';
$('btnCProbAnswer').textContent = '💡 模範解答を見る';
$('btnCProbExplain').textContent = '📖 一行ずつ解説';

/* scanf の問題は、検証用の入力を標準入力欄へ自動で入れる */
if (p.input!== null) {
var stdinEl = $('cStdin');
if (stdinEl) stdinEl.value = p.input;
}

/* エディタに問題のタブを開く（既にあれば、そのまま切り替える） */
openOrAddTab(probCurrent.tabName, skeletonFor(p));
renderList();
if (typeof editor!== 'undefined' && editor) editor.focus();
}

function closeProblem() {
probCurrent = null;
$('cProbDetail').style.display = 'none';
renderList();
}

  /* ---------- 判定 ---------- */
  /* 出力の比べ方：改行コードをそろえ、行末の空白と末尾の改行は
     違いとして数えない（打ち間違いではなく作法の差のため） */
  function normalizeOut(s) {
    return String(s == null ? '' : s)
      .replace(/\r\n/g, '\n').replace(/\r/g, '\n')
      .split('\n')
      .map(function (l) { return l.replace(/[ \t]+$/, ''); })
      .join('\n')
      .replace(/\n+$/, '');
  }

  /* 判定エリアの表示を差し替える。kind: 'ok' | 'ng' | null */
  function setJudge(html, kind) {
    var box = $('cProbJudge');
    if (!box) return;
    box.className = kind === 'ok' ? 'cprob-judge cprob-judge-ok' : kind === 'ng' ? 'cprob-judge cprob-judge-ng' : 'cprob-judge';
    box.innerHTML = html;
    box.style.display = html ? '' : 'none';
  }

  /* 期待する出力と実際の出力を、行ごとに並べて見比べる表示を作る。
     違う行は色を付け、最初の違いの行番号も返す */
  function diffHtml(expected, actual) {
    var eLines = expected === '' ? [] : expected.split('\n');
    var aLines = actual === '' ? [] : actual.split('\n');
    var max = Math.max(eLines.length, aLines.length);
    var firstDiff = -1;
    for (var i = 0; i < max; i++) {
      if (eLines[i] !== aLines[i]) { firstDiff = i; break; }
    }
    function block(lines, other) {
      var h = '<pre class="cprob-pre cprob-lines">';
      for (var i = 0; i < max; i++) {
        var mine = i < lines.length ? lines[i] : null;
        var theirs = i < other.length ? other[i] : null;
        var cls = mine === theirs ? '' : ' class="cprob-diff"';
        h += '<span' + cls + '>' + (mine === null ? '（行なし）' : escHtml(mine) || ' ') + '</span>';
      }
      return h + '</pre>';
    }
    return {
      firstDiff: firstDiff,
      html: '<div style="display:flex;gap:10px;flex-wrap:wrap;">' +
        '<div style="flex:1 1 260px;min-width:240px;"><div style="font-weight:700;font-size:13px;">🎯 期待する出力</div>' + block(eLines, aLines) + '</div>' +
        '<div style="flex:1 1 260px;min-width:240px;"><div style="font-weight:700;font-size:13px;">🖥 あなたの出力</div>' + block(aLines, eLines) + '</div>' +
        '</div>'
    };
  }

  /* コンソールにも判定結果を1行残す（パネルを閉じていても分かるように） */
  function judgeToConsole(text, okFlag) {
    var box = $('console');
    if (!box) return;
    var span = document.createElement('span');
    span.className = okFlag ? 'csys' : 'cerr';
    span.textContent = '\n📝 ' + text + '\n';
    box.appendChild(span);
    box.scrollTop = box.scrollHeight;
  }

  /* C実行の完了通知を受けて判定する（-09 の実行処理から呼ばれる） */
  function judgeRun(result) {
    if (typeof gengoMode === 'undefined' || gengoMode !== 'c') return;
    if (!probCurrent) return;
    /* 出題中の問題のタブ（または、その模範解答のタブ）で実行したときだけ判定する */
    var activeName = '';
    try { activeName = fileTabs[activeTab].name || ''; } catch (e) {}
    if (activeName !== probCurrent.tabName && activeName !== probCurrent.tabName + '（模範解答）') return;

    var p = probCurrent.prob;
    var expected = normalizeOut(p.expected);
    var actual = normalizeOut(result.output || '');

    if (result.status === 'ok' && actual === expected) {
      var firstTime = !isSolved(p.id);
      if (firstTime) { probSolved.push(p.id); saveSolved(); }
      setJudge('🎉 <b>正解です！</b> 出力が「期待する出力」と一致しました。' +
        (firstTime ? ' 一覧に ✓ を付けました。' : ''), 'ok');
      judgeToConsole('問題 ' + p.id + ' の判定：🎉 正解です！', true);
      renderList();
      return;
    }

    var head;
    if (result.status === 'timeout') {
      head = '⏱ 5秒を超えたので実行が止まりました（無限ループの可能性があります）。途中までの出力では、まだ正解になりません。';
    } else if (result.status === 'error') {
      head = '❌ 実行中にエラーが出たため、正解にはなりませんでした。コンソールのメッセージを見て直してみましょう。';
    } else {
      head = '❌ まだ違います。出力を見比べてみましょう。';
    }
    var d = diffHtml(expected, actual);
    var where = d.firstDiff >= 0 ? ' 最初の違いは <b>' + (d.firstDiff + 1) + '行目</b> です。' : '';
    setJudge(head + where + d.html, 'ng');
    judgeToConsole('問題 ' + p.id + ' の判定：❌ まだ違います' + (d.firstDiff >= 0 ? '（最初の違いは ' + (d.firstDiff + 1) + '行目）' : ''), false);
  }
  window.gengoCOnRunDone = judgeRun;

  /* ---------- 模範解答と解説の開閉 ---------- */
  function toggleAnswer() {
    var box = $('cProbAnswerBox');
    if (!probCurrent || !box) return;
    var open = box.style.display === 'none';
    if (open) {
      $('cProbAnswerCode').textContent = probCurrent.prob.answer;
      $('cProbPitfall').textContent = '⚠ つまずきポイント：' + probCurrent.prob.pitfall;
    }
    box.style.display = open ? '' : 'none';
    $('btnCProbAnswer').textContent = open ? '💡 模範解答を閉じる' : '💡 模範解答を見る';
  }
  function toggleExplain() {
    var box = $('cProbExplainBox');
    if (!probCurrent || !box) return;
    var open = box.style.display === 'none';
    if (open) {
      var ul = $('cProbExplainList');
      ul.innerHTML = '';
      probCurrent.prob.explain.forEach(function (line) {
        var li = document.createElement('li');
        var m = /^`([^`]*)`\s*[―—-]{1,2}\s*(.*)$/.exec(line);
        if (m) {
          var code = document.createElement('code');
          code.textContent = m[1];
          li.appendChild(code);
          li.appendChild(document.createTextNode(' — ' + m[2]));
        } else {
          li.textContent = line;
        }
        ul.appendChild(li);
      });
    }
    box.style.display = open ? '' : 'none';
    $('btnCProbExplain').textContent = open ? '📖 解説を閉じる' : '📖 一行ずつ解説';
  }

  /* ---------- 配線と初期化 ---------- */
  function init() {
    renderThemeOptions();
    renderList();
    var sel = $('cProbTheme');
    if (sel) sel.addEventListener('change', function () {
      probThemeIdx = parseInt(sel.value, 10) || 0;
      renderList();
    });
    var runBtn = $('btnCProbRun');
    if (runBtn) runBtn.addEventListener('click', function () {
      var b = $('btnCRun');
      if (b) b.click();
    });
    var ansBtn = $('btnCProbAnswer');
    if (ansBtn) ansBtn.addEventListener('click', toggleAnswer);
    var expBtn = $('btnCProbExplain');
    if (expBtn) expBtn.addEventListener('click', toggleExplain);
    var closeBtn = $('btnCProbClose');
    if (closeBtn) closeBtn.addEventListener('click', closeProblem);
    var ansRunBtn = $('btnCProbAnswerRun');
    if (ansRunBtn) ansRunBtn.addEventListener('click', function () {
      if (!probCurrent) return;
      openOrAddTab(probCurrent.tabName + '（模範解答）', probCurrent.prob.answer);
      if (typeof editor !== 'undefined' && editor) editor.focus();
    });
  }
  init();

  /* テスト・保守用に公開する入口 */
  window.gengoCProbOpen = openProblem;
  window.gengoCProbSolved = function () { return probSolved.slice(); };
})();
