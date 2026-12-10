/* ================================================================
   C-6. サンプル集（このツール用に新しく書いた短いオリジナルコード）
   テーマごとに選んで、新しいタブへ入れられます。
   scanf などを使うサンプルは、Visual Studio の作法に合わせて
   先頭に #define _CRT_SECURE_NO_WARNINGS を入れてあります。

   【例題の追加方法】今後も例題を増やしていく前提の場所です。
   ・既存のテーマに足すとき： 下の GENGO_C_SAMPLES の、テーマの
     配列の末尾に { name: 'ボタンに出る名前', code: 'コード' } を
     1件足すだけです。並びは今の順番のまま変えません。
   ・新しいテーマを作るとき： ここに新しいキー（例：theme14）を
     足し、画面側の select（#cChapSelect）に同じ value の
     <option> を同じ位置関係で足します。表示名はテーマ名だけにし、
     特定の書籍の章番号などは付けません。
   ・code は1行の文字列で書き、改行は \n、" はそのまま、' と \ は
     エスケープ（\' と \\）します（既存の書き方に合わせてください）。
   ・例題は必ずオリジナルで揃えます： 数字・変数名・コメントや
     出力の言い回しは自前のものにし、特定の書籍の例題を写したり、
     数字だけを変えた借り物にしたりしません。
   ・追加したら必ず、このツールのチェックで赤・黄・情報の指摘が
     ゼロになることを確認します（サンプルは「正しい例」として
     置くものなので、指摘が出る例題は置けません）。
   ================================================================ */
var GENGO_C_SAMPLES = {
  chap01: [
    { name: 'Hello, World!（はじめの一歩）', code:
'#include <stdio.h>\n\nint main(void)\n{\n    printf("Hello, World!\\n");\n    printf("読むだけでは身につかない、書いて覚えよ\\n");\n    return 0;\n}\n' },
    { name: '二つの数の和', code:
'#include <stdio.h>\n\nint main(void)\n{\n    printf("%d\\n", 24 + 58);\n    printf("%dと%dの和は%dです。\\n", 24, 58, 24 + 58);\n\n    return 0;\n}\n' }
  ],
  chap02: [
    { name: '平均を求める', code:
'#define _CRT_SECURE_NO_WARNINGS\n#include <stdio.h>\n\nint main(void)\n{\n    int m, n;\n\n    printf("整数m：");   scanf("%d", &m);\n    printf("整数n：");   scanf("%d", &n);\n\n    printf("平均は%.1fです。\\n", (m + n) / 2.0);\n\n    return 0;\n}\n' },
    { name: '商と余り', code:
'#define _CRT_SECURE_NO_WARNINGS\n#include <stdio.h>\n\nint main(void)\n{\n    int p, q;\n\n    printf("整数p：");   scanf("%d", &p);\n    printf("整数q：");   scanf("%d", &q);\n\n    printf("商は%d、余りは%dです。\\n", p / q, p % q);\n\n    return 0;\n}\n' }
  ],
  chap03: [
    { name: '偶数と奇数', code:
'#define _CRT_SECURE_NO_WARNINGS\n#include <stdio.h>\n\nint main(void)\n{\n    int num;\n\n    printf("整数：");   scanf("%d", &num);\n\n    if (num % 2 == 0) {\n        printf("偶数です。\\n");\n    } else {\n        printf("奇数です。\\n");\n    }\n\n    return 0;\n}\n' },
    { name: '絶対値', code:
'#define _CRT_SECURE_NO_WARNINGS\n#include <stdio.h>\n\nint main(void)\n{\n    int num;\n\n    printf("整数：");   scanf("%d", &num);\n\n    if (num < 0) {\n        num = -num;\n    }\n    printf("絶対値は%dです。\\n", num);\n\n    return 0;\n}\n' }
  ],
  chap04: [
    { name: '1から50の合計', code:
'#include <stdio.h>\n\nint main(void)\n{\n    int sum = 0;\n    int i;\n\n    for (i = 1; i <= 50; i++) {\n        sum += i;\n    }\n    printf("1から50の合計は%dです。\\n", sum);\n\n    return 0;\n}\n' },
    { name: '九九の7の段', code:
'#include <stdio.h>\n\nint main(void)\n{\n    int i;\n\n    for (i = 1; i <= 9; i++) {\n        printf("7 × %d = %d\\n", i, 7 * i);\n    }\n\n    return 0;\n}\n' }
  ],
  chap05: [
    { name: '配列の平均', code:
'#include <stdio.h>\n\nint main(void)\n{\n    int score[5] = {72, 88, 64, 95, 81};\n    int sum = 0;\n    int i;\n\n    for (i = 0; i < 5; i++) {\n        sum += score[i];\n    }\n    printf("平均は%.1fです。\\n", sum / 5.0);\n\n    return 0;\n}\n' },
    { name: '最大値を探す', code:
'#define _CRT_SECURE_NO_WARNINGS\n#include <stdio.h>\n\nint main(void)\n{\n    int a[6];\n    int max;\n    int i;\n\n    for (i = 0; i < 6; i++) {\n        printf("%d番目の数：", i + 1);\n        scanf("%d", &a[i]);\n    }\n\n    max = a[0];\n    for (i = 1; i < 6; i++) {\n        if (a[i] > max) {\n            max = a[i];\n        }\n    }\n    printf("最大値は%dです。\\n", max);\n\n    return 0;\n}\n' }
  ],
  chap06: [
    { name: '大きい方を返す関数', code:
'#include <stdio.h>\n\n/* 2つの値を比べて、大きい方を返す関数 */\nint max2(int a, int b)\n{\n    if (a > b) {\n        return a;\n    } else {\n        return b;\n    }\n}\n\nint main(void)\n{\n    printf("大きい方は%dです。\\n", max2(48, 26));\n\n    return 0;\n}\n' },
    { name: '二乗する関数', code:
'#define _CRT_SECURE_NO_WARNINGS\n#include <stdio.h>\n\n/* 受け取った値を2乗する関数 */\nint square(int x)\n{\n    return x * x;\n}\n\nint main(void)\n{\n    int n;\n\n    printf("整数：");   scanf("%d", &n);\n    printf("%dの2乗は%dです。\\n", n, square(n));\n\n    return 0;\n}\n' }
  ],
  chap07: [
    { name: '文字と文字コード', code:
'#include <stdio.h>\n\nint main(void)\n{\n    char ch = \'K\';\n\n    printf("文字は%c、文字コードは%dです。\\n", ch, ch);\n    printf("次の文字は%cです。\\n", ch + 1);\n\n    return 0;\n}\n' },
    { name: 'sizeofを表示', code:
'#include <stdio.h>\n\nint main(void)\n{\n    printf("char型は %d バイト\\n", (int)sizeof(char));\n    printf("int型は %d バイト\\n", (int)sizeof(int));\n    printf("double型は %d バイト\\n", (int)sizeof(double));\n\n    return 0;\n}\n' }
  ],
  chap08: [
    { name: 'マクロを使う', code:
'#include <stdio.h>\n\n/* 消費税率のマクロ */\n#define TAX_RATE 1.08\n\nint main(void)\n{\n    int price = 2400;\n\n    printf("税込価格は%.0f円です。\\n", price * TAX_RATE);\n\n    return 0;\n}\n' },
    { name: 'enumで曜日', code:
'#include <stdio.h>\n\nenum Week { SUN, MON, TUE, WED, THU, FRI, SAT };\n\nint main(void)\n{\n    enum Week today = FRI;\n\n    if (today == FRI) {\n        printf("今日は金曜日です。\\n");\n    }\n    printf("番号は%dです。\\n", today);\n\n    return 0;\n}\n' }
  ],
  chap09: [
    { name: '文字列の長さ', code:
'#include <stdio.h>\n\nint main(void)\n{\n    char str[] = "Program";\n    int len = 0;\n\n    while (str[len] != \'\\0\') {\n        len++;\n    }\n    printf("文字列の長さは%dです。\\n", len);\n\n    return 0;\n}\n' },
    { name: '文字列をコピーする', code:
'#include <stdio.h>\n\nint main(void)\n{\n    char from[] = "Hoshi";\n    char to[30];\n    int i = 0;\n\n    while (from[i] != \'\\0\') {\n        to[i] = from[i];\n        i++;\n    }\n    to[i] = \'\\0\';\n\n    printf("コピー先：%s\\n", to);\n\n    return 0;\n}\n' }
  ],
  chap10: [
    { name: 'ポインタで書き換える', code:
'#include <stdio.h>\n\nint main(void)\n{\n    int n = 42;\n    int *p = &n;\n\n    printf("はじめは%dです。\\n", n);\n    *p = 7;\n    printf("ポインタで書き換えると%dです。\\n", n);\n\n    return 0;\n}\n' },
    { name: 'swap関数', code:
'#include <stdio.h>\n\n/* ポインタで2つの値を入れ替える関数 */\nvoid swap(int *a, int *b)\n{\n    int tmp = *a;\n    *a = *b;\n    *b = tmp;\n}\n\nint main(void)\n{\n    int x = 12, y = 4;\n\n    swap(&x, &y);\n    printf("x=%d, y=%d\\n", x, y);\n\n    return 0;\n}\n' }
  ],
  chap11: [
    { name: 'ポインタで文字列を表示', code:
'#include <stdio.h>\n\nint main(void)\n{\n    char str[] = "Star";\n    char *p = str;\n\n    while (*p != \'\\0\') {\n        putchar(*p);\n        p++;\n    }\n    putchar(\'\\n\');\n\n    return 0;\n}\n' },
    { name: '大文字に変える', code:
'#include <stdio.h>\n#include <ctype.h>\n\nint main(void)\n{\n    char str[] = "yuki hoshi";\n    int i;\n\n    for (i = 0; str[i] != \'\\0\'; i++) {\n        str[i] = toupper(str[i]);\n    }\n    printf("%s\\n", str);\n\n    return 0;\n}\n' }
  ],
  chap12: [
    { name: '構造体で生徒データ', code:
'#include <stdio.h>\n\nstruct Student {\n    char name[20];\n    int score;\n};\n\nint main(void)\n{\n    struct Student s = {"そら", 91};\n\n    printf("%sさんの点数は%dです。\\n", s.name, s.score);\n\n    return 0;\n}\n' },
    { name: '構造体の配列', code:
'#include <stdio.h>\n\nstruct Student {\n    char name[20];\n    int score;\n};\n\nint main(void)\n{\n    struct Student list[3] = {\n        {"はると", 73},\n        {"みお", 82},\n        {"ゆう", 67}\n    };\n    int i;\n\n    for (i = 0; i < 3; i++) {\n        printf("%s：%d点\\n", list[i].name, list[i].score);\n    }\n\n    return 0;\n}\n' }
  ],
  chap13: [
    { name: 'ファイルに書き出す', code:
'#include <stdio.h>\n\nint main(void)\n{\n    FILE *fp = fopen("note.txt", "w");\n\n    if (fp == NULL) {\n        printf("ファイルを開けませんでした。\\n");\n        return 1;\n    }\n    fprintf(fp, "買い物メモ\\n");\n    fprintf(fp, "りんご：%d個\\n", 6);\n    fclose(fp);\n\n    printf("ファイルに書きました。\\n");\n\n    return 0;\n}\n' },
    { name: 'ファイルから読み込む', code:
'#define _CRT_SECURE_NO_WARNINGS\n#include <stdio.h>\n\nint main(void)\n{\n    FILE *fp = fopen("note.txt", "r");\n    char word[128];\n\n    if (fp == NULL) {\n        printf("ファイルを開けませんでした。\\n");\n        return 1;\n    }\n    while (fscanf(fp, "%127s", word) == 1) {\n        printf("読み込んだ文字：%s\\n", word);\n    }\n    fclose(fp);\n\n    return 0;\n}\n' }
  ],
  linetrace: [
    { name: 'ライントレース入門（ON/OFF）', code:
'#include <stdio.h>\n\n/* ライントレース入門：センサーの白黒でモーターをON/OFFする\n   sensor(ch) は実機に合わせて書き換える（0=白、1=黒を返す想定）\n   motor(l, r) は左右モーターの速さ（-100〜100）を渡す想定 */\nstatic int sensor(int ch) { (void)ch; return 0; }\nstatic void motor(int l, int r) { (void)l; (void)r; }\n\nint main(void)\n{\n    while (1) {\n        int left = sensor(0);\n        int right = sensor(1);\n        if (left == 0 && right == 0) {\n            motor(45, 45);      /* まっすぐ */\n        } else if (left == 1 && right == 0) {\n            motor(0, 45);       /* 左に寄ったので左を止める */\n        } else if (left == 0 && right == 1) {\n            motor(45, 0);       /* 右に寄ったので右を止める */\n        } else {\n            motor(0, 0);        /* 両方黒＝交差点など */\n        }\n    }\n    return 0;\n}\n' },
    { name: 'ライントレース（P制御）', code:
'#include <stdio.h>\n\n/* ライントレース（P制御）：ズレの大きさに比例して曲がる\n   sensorPos() はラインのズレを返す想定（-100〜100、0が中央）\n   motor(l, r) は左右モーターの速さ（-100〜100）を渡す想定 */\nstatic int sensorPos(void) { return 0; }\nstatic void motor(int l, int r) { (void)l; (void)r; }\n\nint main(void)\n{\n    const double KP = 0.45;\n    const int BASE = 55;\n\n    while (1) {\n        int pos = sensorPos();\n        int turn = (int)(KP * pos);\n        motor(BASE + turn, BASE - turn);\n    }\n    return 0;\n}\n' },
    { name: 'ライントレース（PID制御）', code:
'#include <stdio.h>\n\n/* ライントレース（PID制御）：速く安定して走るための本命\n   P（今のズレ）＋I（ズレの蓄積）＋D（ズレの変化）で操作量を決める\n   sensorPos() と motor(l, r) は実機に合わせて書き換える */\nstatic int sensorPos(void) { return 0; }\nstatic void motor(int l, int r) { (void)l; (void)r; }\n\nint main(void)\n{\n    const double KP = 0.55, KI = 0.03, KD = 1.8;\n    const int BASE = 55;\n    int prev = 0;\n    long sum = 0;\n\n    while (1) {\n        int pos = sensorPos();\n        sum += pos;\n        int diff = pos - prev;\n        int turn = (int)(KP * pos + KI * sum + KD * diff);\n        motor(BASE + turn, BASE - turn);\n        prev = pos;\n    }\n    return 0;\n}\n' },
    { name: 'ライントレース（最速理論メモ）', code:
'#include <stdio.h>\n\n/* ライントレース最速理論メモ\n   ・直線は速く、カーブは落とす（速度プロファイル）\n   ・センサーのズレは、重み付け平均で連続値にする\n     例：5個のセンサーに -80,-40,0,40,80 の重みを付けて平均する\n   ・下の表は「区間ごとの目標速度」の持ち方の例 */\nstatic int sensorPos(void) { return 0; }\nstatic void motor(int l, int r) { (void)l; (void)r; }\n\nint main(void)\n{\n    /* 区間ごとの目標速度（0=直線, 1=ゆるいカーブ, 2=急カーブ） */\n    int speedTable[3] = {85, 55, 30};\n    int section = 0;   /* 今の区間（実機ではコース情報から決める） */\n\n    while (1) {\n        int pos = sensorPos();\n        int base = speedTable[section];\n        int turn = pos / 2;\n        motor(base + turn, base - turn);\n    }\n    return 0;\n}\n' }
  ],
  rover: [
    { name: '公道最速理論（ライントレース・最速重視）', code:
'#include "iodefine.h"\n\n/* ================================================================\n   公道最速理論 ― ビュートローバーH8 ライントレース（最速重視）\n   ================================================================\n   「公道最速」とは、コースを知り尽くし、無駄に速度を落とさず\n   走り切るための理論。その精神を、速さに全振りしたライン\n   トレースに写しました（名前と精神へのオマージュです。\n   コードも文章も、ここ用に新しく書いたものです）。\n\n   理論の要点：\n   1. 直線は全開。センサーが中央にある限り、一切ゆるめない。\n   2. 反応は最速。センサーを読んだら、その場でモーターへ返す。\n      平均化や待ちで反応を遅らせない（遅れは脱線に直結する）。\n   3. 曲がるときは内側を思い切り落とす。外側は全開のまま、\n      内外の差だけで一気に旋回する。\n   4. ラインを見失ったら、最後に見た方向へ探しに行く。\n\n   ※これはビュートローバーH8（VS-WRC003LV／H8/36064G）実機専用の\n     プログラムです。このツールの「▶ 実行する」（PC側の実行）では\n     動きません。レジスタへの書き込みは、実機でだけ意味があります。\n     開発の作法（HEW＋36064s.h＋H8Writer）は「🔌 ボード対応」の\n     ビュートローバーH8 の節を見てください。\n   ================================================================ */\n\n/* センサーのしきい値：これより大きければ「黒いラインの上」とみなす\n   （A/D の読みは 0〜1023。実機の明るさに合わせて調整すること） */\n#define LINE_THRESHOLD 500\n\n/* モーターの速さ（デューティ比 %） */\n#define SPEED_FULL 100   /* 全開 */\n#define SPEED_INNER 15   /* 旋回時に内側へ渡す速さ */\n\n/* ウォッチドッグタイマを止める（この2行は消さないこと） */\nstatic void wdt_stop(void)\n{\n    WDT.TCSRWD.BYTE = 0x92;\n    WDT.TCSRWD.BYTE = 0x92;\n}\n\n/* ポートの向きと、タイマZ の PWM（モーターの速さ制御）を用意する */\nstatic void motor_init(void)\n{\n    IO.PCR3 = 0x0F;   /* P30〜P33 を出力（モーター方向制御） */\n    IO.PCR6 = 0x11;   /* P60・P64 を出力（LED） */\n\n    TZ.TSTR.BIT.STR0 = 0;      /* タイマZ ch0 を止めてから設定する */\n    TZ0.TCR.BIT.TPSC = 0;      /* 分周なし（φ＝12MHz） */\n    TZ0.TCR.BIT.CCLR = 1;      /* GRA のコンペアマッチでクリア */\n    TZ.TPMR.BIT.PWMB0 = 1;     /* 右モーター（FTIOB0＝P61）を PWM に */\n    TZ.TPMR.BIT.PWMC0 = 1;     /* 左モーター（FTIOC0＝P62）を PWM に */\n    TZ.TOER.BIT.EB0 = 0;       /* FTIOB0 の出力許可 */\n    TZ.TOER.BIT.EC0 = 0;       /* FTIOC0 の出力許可 */\n    TZ0.TCNT = 0;\n    TZ0.GRA = 12000;           /* 周期：12MHz ÷ 12000 ＝ 1kHz */\n    TZ0.GRB = 0;\n    TZ0.GRC = 0;\n    TZ.TSTR.BIT.STR0 = 1;      /* カウント開始 */\n}\n\n/* 左右モーターへ速さ（0〜100%）を渡す。前進方向に固定した版 */\nstatic void motor_run(int right_pct, int left_pct)\n{\n    /* 方向は前進（右：P30=1,P31=0／左：P32=1,P33=0） */\n    IO.PDR3.BIT.B0 = 1;\n    IO.PDR3.BIT.B1 = 0;\n    IO.PDR3.BIT.B2 = 1;\n    IO.PDR3.BIT.B3 = 0;\n    /* 速さは、周期 GRA に対する割合で GRB（右）／GRC（左）へ */\n    TZ0.GRB = (unsigned short)(12000 * right_pct / 100);\n    TZ0.GRC = (unsigned short)(12000 * left_pct / 100);\n}\n\n/* ラインセンサーを読む（ch 0＝AN0、1＝AN1。戻り値 0〜1023）\n   左右の対応は配線次第なので、逆なら main の引数を入れ替える */\nstatic int sensor_read(int ch)\n{\n    AD.ADCSR.BYTE = 0x00;          /* 単一モード・割り込み禁止 */\n    AD.ADCSR.BIT.CH = ch;          /* チャネルを選ぶ */\n    AD.ADCSR.BIT.ADST = 1;         /* 変換開始 */\n    while (AD.ADCSR.BIT.ADF == 0) {\n        /* 変換が終わるまで待つ */\n    }\n    AD.ADCSR.BIT.ADF = 0;\n    if (ch == 0) {\n        return AD.ADDRA >> 6;      /* 結果はビット15〜6に入っている */\n    }\n    return AD.ADDRB >> 6;\n}\n\nint main(void)\n{\n    int last_dir = 0;   /* 最後にラインがあった側（-1＝左、0＝中央、1＝右） */\n\n    wdt_stop();\n    motor_init();\n\n    while (1) {\n        /* 理論2：読んだら即モーターへ返す。ここでは何も待たない */\n        int left = sensor_read(1);    /* AN1 側のセンサー */\n        int right = sensor_read(0);   /* AN0 側のセンサー */\n        int on_left = (left > LINE_THRESHOLD);\n        int on_right = (right > LINE_THRESHOLD);\n\n        if (on_left && on_right) {\n            /* 両方黒：交差点か太いライン。理論1で全開のまま抜ける */\n            motor_run(SPEED_FULL, SPEED_FULL);\n            last_dir = 0;\n        } else if (on_left && !on_right) {\n            /* ラインは左寄り。理論3：内側（左）を落として左旋回 */\n            motor_run(SPEED_FULL, SPEED_INNER);\n            last_dir = -1;\n        } else if (!on_left && on_right) {\n            /* ラインは右寄り。内側（右）を落として右旋回 */\n            motor_run(SPEED_INNER, SPEED_FULL);\n            last_dir = 1;\n        } else {\n            /* 両方白：ラインを見失った。理論4：最後に見た側へ探す */\n            if (last_dir < 0) {\n                motor_run(SPEED_FULL, SPEED_INNER);\n            } else if (last_dir > 0) {\n                motor_run(SPEED_INNER, SPEED_FULL);\n            } else {\n                motor_run(SPEED_FULL, SPEED_FULL);\n            }\n        }\n    }\n    return 0;\n}\n' },
    { name: 'ゼロ理論（ライントレース・滑らかさ重視）', code:
'#include "iodefine.h"\n\n/* ================================================================\n   ゼロ理論 ― ビュートローバーH8 ライントレース（滑らかさ重視）\n   ================================================================\n   「ゼロ理論」とは、無駄な動きをゼロに近づけることで、速さと\n   安定を両立させる考え方。その精神を、蛇行（ジグザグ走行）を\n   消すことに全振りしたライントレースに写しました（名前と\n   精神へのオマージュです。コードも文章も、ここ用に新しく\n   書いたものです）。\n\n   理論の要点：\n   1. オン／オフで切り替えない。センサーの値を連続量として読み、\n      ズレの大きさに比例した分だけ曲がる（比例制御）。\n   2. ノイズで振らない。センサー値は移動平均でならしてから使う。\n      1回だけの読み違いで進路がブレるのは「無駄な動き」そのもの。\n   3. 操作は少しずつ。モーターへの指示は前回から一気に変えず、\n      なだらかに近づける（急な変化は、そのまま車体の揺れになる）。\n   4. 結果として蛇行ゼロのまっすぐな走りになり、平均速度でも\n      安定感でも損をしない。\n\n   ※これはビュートローバーH8（VS-WRC003LV／H8/36064G）実機専用の\n     プログラムです。このツールの「▶ 実行する」（PC側の実行）では\n     動きません。レジスタへの書き込みは、実機でだけ意味があります。\n     開発の作法（HEW＋36064s.h＋H8Writer）は「🔌 ボード対応」の\n     ビュートローバーH8 の節を見てください。\n   ================================================================ */\n\n/* 基本速度（デューティ比 %）と、速さの上限・下限 */\n#define BASE_SPEED 60\n#define MAX_SPEED 95\n#define MIN_SPEED 5\n\n/* 比例制御の効き具合（100分率：45 → ズレ100あたり45だけ曲げる） */\n#define KP_NUM 45\n\n/* 1回の指示で変えてよい最大量（理論3の「少しずつ」の幅） */\n#define STEP_MAX 8\n\n/* ウォッチドッグタイマを止める（この2行は消さないこと） */\nstatic void wdt_stop(void)\n{\n    WDT.TCSRWD.BYTE = 0x92;\n    WDT.TCSRWD.BYTE = 0x92;\n}\n\n/* ポートの向きと、タイマZ の PWM（モーターの速さ制御）を用意する */\nstatic void motor_init(void)\n{\n    IO.PCR3 = 0x0F;   /* P30〜P33 を出力（モーター方向制御） */\n    IO.PCR6 = 0x11;   /* P60・P64 を出力（LED） */\n\n    TZ.TSTR.BIT.STR0 = 0;      /* タイマZ ch0 を止めてから設定する */\n    TZ0.TCR.BIT.TPSC = 0;      /* 分周なし（φ＝12MHz） */\n    TZ0.TCR.BIT.CCLR = 1;      /* GRA のコンペアマッチでクリア */\n    TZ.TPMR.BIT.PWMB0 = 1;     /* 右モーター（FTIOB0＝P61）を PWM に */\n    TZ.TPMR.BIT.PWMC0 = 1;     /* 左モーター（FTIOC0＝P62）を PWM に */\n    TZ.TOER.BIT.EB0 = 0;       /* FTIOB0 の出力許可 */\n    TZ.TOER.BIT.EC0 = 0;       /* FTIOC0 の出力許可 */\n    TZ0.TCNT = 0;\n    TZ0.GRA = 12000;           /* 周期：12MHz ÷ 12000 ＝ 1kHz */\n    TZ0.GRB = 0;\n    TZ0.GRC = 0;\n    TZ.TSTR.BIT.STR0 = 1;      /* カウント開始 */\n}\n\n/* 左右モーターへ速さ（%）を渡す。範囲外の値は丸めてから渡す */\nstatic void motor_run(int right_pct, int left_pct)\n{\n    if (right_pct > MAX_SPEED) right_pct = MAX_SPEED;\n    if (right_pct < MIN_SPEED) right_pct = MIN_SPEED;\n    if (left_pct > MAX_SPEED) left_pct = MAX_SPEED;\n    if (left_pct < MIN_SPEED) left_pct = MIN_SPEED;\n    /* 方向は前進（右：P30=1,P31=0／左：P32=1,P33=0） */\n    IO.PDR3.BIT.B0 = 1;\n    IO.PDR3.BIT.B1 = 0;\n    IO.PDR3.BIT.B2 = 1;\n    IO.PDR3.BIT.B3 = 0;\n    /* 速さは、周期 GRA に対する割合で GRB（右）／GRC（左）へ */\n    TZ0.GRB = (unsigned short)(12000 * right_pct / 100);\n    TZ0.GRC = (unsigned short)(12000 * left_pct / 100);\n}\n\n/* ラインセンサーを読む（ch 0＝AN0、1＝AN1。戻り値 0〜1023）\n   左右の対応は配線次第なので、逆なら main の引数を入れ替える */\nstatic int sensor_read(int ch)\n{\n    AD.ADCSR.BYTE = 0x00;          /* 単一モード・割り込み禁止 */\n    AD.ADCSR.BIT.CH = ch;          /* チャネルを選ぶ */\n    AD.ADCSR.BIT.ADST = 1;         /* 変換開始 */\n    while (AD.ADCSR.BIT.ADF == 0) {\n        /* 変換が終わるまで待つ */\n    }\n    AD.ADCSR.BIT.ADF = 0;\n    if (ch == 0) {\n        return AD.ADDRA >> 6;      /* 結果はビット15〜6に入っている */\n    }\n    return AD.ADDRB >> 6;\n}\n\n/* 目標値へ、最大で STEP_MAX ずつ近づける（理論3） */\nstatic int approach(int now, int target)\n{\n    if (target > now + STEP_MAX) return now + STEP_MAX;\n    if (target < now - STEP_MAX) return now - STEP_MAX;\n    return target;\n}\n\nint main(void)\n{\n    /* 移動平均用の履歴（理論2）と、前回の指示値（理論3） */\n    int hist_l[4] = {0, 0, 0, 0};\n    int hist_r[4] = {0, 0, 0, 0};\n    int idx = 0;\n    int out_r = BASE_SPEED;\n    int out_l = BASE_SPEED;\n\n    wdt_stop();\n    motor_init();\n\n    while (1) {\n        int raw_l = sensor_read(1);   /* AN1 側のセンサー */\n        int raw_r = sensor_read(0);   /* AN0 側のセンサー */\n        int sum_l = 0;\n        int sum_r = 0;\n        int err;\n        int turn;\n        int want_r;\n        int want_l;\n        int i;\n\n        /* 理論2：直近4回の平均で、センサー値をならす */\n        hist_l[idx] = raw_l;\n        hist_r[idx] = raw_r;\n        idx = (idx + 1) % 4;\n        for (i = 0; i < 4; i++) {\n            sum_l += hist_l[i];\n            sum_r += hist_r[i];\n        }\n\n        /* 理論1：左右の平均値の差を「ズレ」として連続量で扱う。\n           左センサーが濃い（ラインが左寄り）ほど err は大きくなる */\n        err = (sum_l - sum_r) / 4;\n        turn = err * KP_NUM / 100;\n\n        /* 左へ曲がるときは左モーターを落とし、右を上げる */\n        want_r = BASE_SPEED + turn;\n        want_l = BASE_SPEED - turn;\n\n        /* 理論3：指示値は少しずつだけ近づける */\n        out_r = approach(out_r, want_r);\n        out_l = approach(out_l, want_l);\n\n        motor_run(out_r, out_l);\n    }\n    return 0;\n}\n' }
  ]
};
