window.GENGO_C_EXTRA_SAMPLES = {
 "表示の第一歩": [
  {
   "name": "最初の一行を表示",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"工房の扉が開きました。\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"工房の扉が開きました。\\n\");\n    return 0;\n}\n"
  },
  {
   "name": "案内役の自己紹介",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"案内役のミオです。よろしくお願いします。\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"案内役のミオです。よろしくお願いします。\\n\");\n    return 0;\n}\n"
  },
  {
   "name": "閉じ忘れた引用符（エラーを探す）",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"今日の作業は順調です。\\n);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"今日の作業は順調です。\\n);\n    return 0;\n}\n"
  },
  {
   "name": "三行のプロフィール",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"名前はソラです。\\n\");\n    printf(\"木工を始めて4年になります。\\n\");\n    printf(\"好きな道具は小さな鉋です。\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"名前はソラです。\\n\");\n    printf(\"木工を始めて4年になります。\\n\");\n    printf(\"好きな道具は小さな鉋です。\\n\");\n    return 0;\n}\n"
  },
  {
   "name": "入場券の合計を計算",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"大人券と子ども券の合計を求めます。\\n\");\n    printf(\"%d円です。\\n\", 1400 + 650);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"大人券と子ども券の合計を求めます。\\n\");\n    printf(\"%d円です。\\n\", 1400 + 650);\n    return 0;\n}\n"
  },
  {
   "name": "変数を使った面積計算",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    int side;\n    side = 8;\n    printf(\"一辺%dcmの正方形の面積は%d平方cmです。\\n\", side, side * side);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    int side;\n    side = 8;\n    printf(\"一辺%dcmの正方形の面積は%d平方cmです。\\n\", side, side * side);\n    return 0;\n}\n"
  }
 ],
 "プログラムの形": [
  {
   "name": "アプリの起動画面",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"在庫メモ帳\\n\");\n    printf(\"試作版 0.4\\n\");\n    printf(\"棚卸しの準備ができました。\\n\");\n    printf(\"終了します。\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"在庫メモ帳\\n\");\n    printf(\"試作版 0.4\\n\");\n    printf(\"棚卸しの準備ができました。\\n\");\n    printf(\"終了します。\\n\");\n    return 0;\n}\n"
  },
  {
   "name": "コメントと変数",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    int shelfCount = 12; /* 棚の段数 */\n    printf(\"棚は全部で%d段あります。\\n\", shelfCount);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    int shelfCount = 12; /* 棚の段数 */\n    printf(\"棚は全部で%d段あります。\\n\", shelfCount);\n    return 0;\n}\n"
  },
  {
   "name": "読みやすく整えた表示",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"点検を始めます。\\n\");\n    printf(\"点検が終わりました。\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"点検を始めます。\\n\");\n    printf(\"点検が終わりました。\\n\");\n    return 0;\n}\n"
  }
 ],
 "変数と型": [
  {
   "name": "変数へ代入して表示",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    int stock;\n    stock = 37;\n    printf(\"残りの部品は%d個です。\\n\", stock);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    int stock;\n    stock = 37;\n    printf(\"残りの部品は%d個です。\\n\", stock);\n    return 0;\n}\n"
  },
  {
   "name": "1バイトの値が回る",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    unsigned char level = 210;\n    level = (unsigned char)(level + 90);\n    printf(\"表示値は%dになりました。\\n\", level);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    unsigned char level = 210;\n    level = (unsigned char)(level + 90);\n    printf(\"表示値は%dになりました。\\n\", level);\n    return 0;\n}\n"
  },
  {
   "name": "初期化していない変数（エラーを探す）",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    int waiting;\n    printf(\"待ち人数は%d人です。\\n\", waiting);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    int waiting;\n    printf(\"待ち人数は%d人です。\\n\", waiting);\n    return 0;\n}\n"
  },
  {
   "name": "変数の値を入れ替える",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    int roomTemp = 21;\n    printf(\"朝の室温は%d度でした。\\n\", roomTemp);\n    roomTemp = 24;\n    printf(\"昼には%d度になりました。\\n\", roomTemp);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    int roomTemp = 21;\n    printf(\"朝の室温は%d度でした。\\n\", roomTemp);\n    roomTemp = 24;\n    printf(\"昼には%d度になりました。\\n\", roomTemp);\n    return 0;\n}\n"
  },
  {
   "name": "変えたい変数を間違える（エラーを探す）",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    double scale = 1.5;\n    int tileSide = 12;\n    printf(\"拡大後の辺は%.1fcmです。\\n\", tileSide * scale);\n    scale = 24;\n    printf(\"辺を2倍にしたつもりが%.1fcmです。\\n\", tileSide * scale);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    double scale = 1.5;\n    int tileSide = 12;\n    printf(\"拡大後の辺は%.1fcmです。\\n\", tileSide * scale);\n    scale = 24;\n    printf(\"辺を2倍にしたつもりが%.1fcmです。\\n\", tileSide * scale);\n    return 0;\n}\n"
  },
  {
   "name": "定数を書き換える（エラーを探す）",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    const int MAX_SEATS = 48;\n    MAX_SEATS = 60;\n    printf(\"定員は%d人です。\\n\", MAX_SEATS);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    const int MAX_SEATS = 48;\n    MAX_SEATS = 60;\n    printf(\"定員は%d人です。\\n\", MAX_SEATS);\n    return 0;\n}\n"
  },
  {
   "name": "文字列型に名前を入れる",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\ntypedef char Text[64];\n\nint main(void)\n{\n    Text station = \"港前駅\";\n    printf(\"集合場所は%sです。\\n\", station);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\ntypedef char Text[64];\n\nint main(void)\n{\n    Text station = \"港前駅\";\n    printf(\"集合場所は%sです。\\n\", station);\n    return 0;\n}\n"
  },
  {
   "name": "二つの未初期化変数（エラーを探す）",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    int openedYear;\n    int visitors;\n    printf(\"%d年に開館し、来場者は%d人でした。\\n\", openedYear, visitors);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    int openedYear;\n    int visitors;\n    printf(\"%d年に開館し、来場者は%d人でした。\\n\", openedYear, visitors);\n    return 0;\n}\n"
  }
 ],
 "計算・変換・入力": [
  {
   "name": "足し算の結果を代入",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    int morning = 18;\n    int total = morning + 7;\n    printf(\"午前は%d件、合計は%d件です。\\n\", morning, total);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    int morning = 18;\n    int total = morning + 7;\n    printf(\"午前は%d件、合計は%d件です。\\n\", morning, total);\n    return 0;\n}\n"
  },
  {
   "name": "引用符をそのまま書く（エラーを探す）",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"合言葉は\"あさひ\"です。\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"合言葉は\"あさひ\"です。\\n\");\n    return 0;\n}\n"
  },
  {
   "name": "引用符をエスケープする",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"合言葉は\\\"あさひ\\\"です。\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"合言葉は\\\"あさひ\\\"です。\\n\");\n    return 0;\n}\n"
  },
  {
   "name": "円記号をエスケープする",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"保存先はC:\\\\work\\\\memo\\\\list.txtです。\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"保存先はC:\\\\work\\\\memo\\\\list.txtです。\\n\");\n    return 0;\n}\n"
  },
  {
   "name": "インクリメントで1増やす",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    int finished = 41;\n    finished++;\n    printf(\"完了した作業は%d件です。\\n\", finished);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    int finished = 41;\n    finished++;\n    printf(\"完了した作業は%d件です。\\n\", finished);\n    return 0;\n}\n"
  },
  {
   "name": "整数から小数型へ変換",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    float width = 6;\n    double preciseWidth = width;\n    printf(\"幅は%.1fcmです。\\n\", width);\n    printf(\"記録値は%.1fcmです。\\n\", preciseWidth);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    float width = 6;\n    double preciseWidth = width;\n    printf(\"幅は%.1fcmです。\\n\", width);\n    printf(\"記録値は%.1fcmです。\\n\", preciseWidth);\n    return 0;\n}\n"
  },
  {
   "name": "小数を整数へ入れると",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    int wholeMinutes = 12.8;\n    printf(\"整数部分だけでは%d分です。\\n\", wholeMinutes);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    int wholeMinutes = 12.8;\n    printf(\"整数部分だけでは%d分です。\\n\", wholeMinutes);\n    return 0;\n}\n"
  },
  {
   "name": "キャストで整数に変換",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    int wholeLiters = (int)9.7;\n    printf(\"満タンまであと%dリットル分です。\\n\", wholeLiters);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    int wholeLiters = (int)9.7;\n    printf(\"満タンまであと%dリットル分です。\\n\", wholeLiters);\n    return 0;\n}\n"
  },
  {
   "name": "型の違う数同士の計算",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    double average = 17.5 / 5;\n    long totalSteps = 4200 + 800L;\n    printf(\"平均は%.1fです。\\n\", average);\n    printf(\"歩数は%ld歩です。\\n\", totalSteps);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    double average = 17.5 / 5;\n    long totalSteps = 4200 + 800L;\n    printf(\"平均は%.1fです。\\n\", average);\n    printf(\"歩数は%ld歩です。\\n\", totalSteps);\n    return 0;\n}\n"
  },
  {
   "name": "途中で新しい変数を宣言",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    int boxes = 26;\n    printf(\"今日は%d箱あります。\", boxes);\n    int tomorrow = boxes + 9;\n    printf(\"明日は%d箱の予定です。\\n\", tomorrow);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    int boxes = 26;\n    printf(\"今日は%d箱あります。\", boxes);\n    int tomorrow = boxes + 9;\n    printf(\"明日は%d箱の予定です。\\n\", tomorrow);\n    return 0;\n}\n"
  },
  {
   "name": "数と文字列を一緒に表示",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\ntypedef char Text[64];\n\nint main(void)\n{\n    int members = 14;\n    Text team = \"青空班\";\n    printf(\"%sは%d人で活動しています。\\n\", team, members);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\ntypedef char Text[64];\n\nint main(void)\n{\n    int members = 14;\n    Text team = \"青空班\";\n    printf(\"%sは%d人で活動しています。\\n\", team, members);\n    return 0;\n}\n"
  },
  {
   "name": "文字列を整数に変換",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include <stdlib.h>\n\nint main(void)\n{\n    char pointText[] = \"275\";\n    int points = atoi(pointText);\n    printf(\"あと25点で%d点になります。\\n\", points + 25);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n#include <stdlib.h>\n\nint main(void)\n{\n    char pointText[] = \"275\";\n    int points = atoi(pointText);\n    printf(\"あと25点で%d点になります。\\n\", points + 25);\n    return 0;\n}\n"
  },
  {
   "name": "種を指定しない乱数",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include <stdlib.h>\n\nint main(void)\n{\n    int ticket = rand() % 60 + 1;\n    printf(\"抽選番号は%dです。\\n\", ticket);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n#include <stdlib.h>\n\nint main(void)\n{\n    int ticket = rand() % 60 + 1;\n    printf(\"抽選番号は%dです。\\n\", ticket);\n    return 0;\n}\n"
  },
  {
   "name": "時刻で乱数の種を変える",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include <stdlib.h>\n#include <time.h>\n\nint main(void)\n{\n    srand((unsigned)time(NULL));\n    int dice = rand() % 6 + 1;\n    printf(\"さいころの目は%dです。\\n\", dice);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n#include <stdlib.h>\n#include <time.h>\n\nint main(void)\n{\n    srand((unsigned)time(NULL));\n    int dice = rand() % 6 + 1;\n    printf(\"さいころの目は%dです。\\n\", dice);\n    return 0;\n}\n"
  },
  {
   "name": "名前と点数を入力",
   "files": [
    {
     "name": "main.c",
     "code": "#define _CRT_SECURE_NO_WARNINGS\n#include <stdio.h>\n#include <stdlib.h>\n\nint main(void)\n{\n    char nickname[32];\n    char pointText[16];\n    printf(\"呼び名を入力してください。\\n\");\n    scanf(\"%31s\", nickname);\n    printf(\"現在の点数を入力してください。\\n\");\n    scanf(\"%15s\", pointText);\n    printf(\"%sさんの点数は%d点です。\\n\", nickname, atoi(pointText));\n    return 0;\n}\n"
    }
   ],
   "code": "#define _CRT_SECURE_NO_WARNINGS\n#include <stdio.h>\n#include <stdlib.h>\n\nint main(void)\n{\n    char nickname[32];\n    char pointText[16];\n    printf(\"呼び名を入力してください。\\n\");\n    scanf(\"%31s\", nickname);\n    printf(\"現在の点数を入力してください。\\n\");\n    scanf(\"%15s\", pointText);\n    printf(\"%sさんの点数は%d点です。\\n\", nickname, atoi(pointText));\n    return 0;\n}\n"
  }
 ],
 "条件分岐": [
  {
   "name": "真偽で予定を分ける",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include <stdbool.h>\n\nint main(void)\n{\n    bool hallOpen = true;\n    if (hallOpen) {\n        printf(\"展示室を開けます。\\n\");\n        printf(\"受付を始めます。\\n\");\n    } else {\n        printf(\"本日は休館です。\\n\");\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n#include <stdbool.h>\n\nint main(void)\n{\n    bool hallOpen = true;\n    if (hallOpen) {\n        printf(\"展示室を開けます。\\n\");\n        printf(\"受付を始めます。\\n\");\n    } else {\n        printf(\"本日は休館です。\\n\");\n    }\n    return 0;\n}\n"
  },
  {
   "name": "条件が変わるwhile",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    int battery = 35;\n    while (battery < 80) {\n        battery += 15;\n        printf(\"充電中です。残量は%d%%です。\\n\", battery);\n    }\n    printf(\"充電を終えます。\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    int battery = 35;\n    while (battery < 80) {\n        battery += 15;\n        printf(\"充電中です。残量は%d%%です。\\n\", battery);\n    }\n    printf(\"充電を終えます。\\n\");\n    return 0;\n}\n"
  },
  {
   "name": "波かっこを省略できる場合",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include <stdbool.h>\n\nint main(void)\n{\n    bool rain = false;\n    if (rain) {\n        printf(\"屋内で練習します。\\n\");\n        printf(\"傘立てを用意します。\\n\");\n    } else\n        printf(\"校庭で練習します。\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n#include <stdbool.h>\n\nint main(void)\n{\n    bool rain = false;\n    if (rain) {\n        printf(\"屋内で練習します。\\n\");\n        printf(\"傘立てを用意します。\\n\");\n    } else\n        printf(\"校庭で練習します。\\n\");\n    return 0;\n}\n"
  },
  {
   "name": "文字列を==で比べる（エラーを探す）",
   "files": [
    {
     "name": "main.c",
     "code": "#define _CRT_SECURE_NO_WARNINGS\n#include <stdio.h>\n\nint main(void)\n{\n    char answer[32];\n    printf(\"日本の首都をローマ字で入力してください。\\n\");\n    scanf(\"%31s\", answer);\n    if (answer == \"tokyo\") {\n        printf(\"正解です。\\n\");\n    } else {\n        printf(\"もう一度考えてみましょう。\\n\");\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "#define _CRT_SECURE_NO_WARNINGS\n#include <stdio.h>\n\nint main(void)\n{\n    char answer[32];\n    printf(\"日本の首都をローマ字で入力してください。\\n\");\n    scanf(\"%31s\", answer);\n    if (answer == \"tokyo\") {\n        printf(\"正解です。\\n\");\n    } else {\n        printf(\"もう一度考えてみましょう。\\n\");\n    }\n    return 0;\n}\n"
  },
  {
   "name": "番号で答えを選ぶ",
   "files": [
    {
     "name": "main.c",
     "code": "#define _CRT_SECURE_NO_WARNINGS\n#include <stdio.h>\n#include <stdlib.h>\n\nint main(void)\n{\n    char choiceText[16];\n    printf(\"水の化学式はどれですか。\\n\");\n    printf(\"1: CO2  2: O2  3: H2O  4: NaCl\\n\");\n    scanf(\"%15s\", choiceText);\n    if (atoi(choiceText) == 3) {\n        printf(\"正解です。\\n\");\n    } else {\n        printf(\"残念、不正解です。\\n\");\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "#define _CRT_SECURE_NO_WARNINGS\n#include <stdio.h>\n#include <stdlib.h>\n\nint main(void)\n{\n    char choiceText[16];\n    printf(\"水の化学式はどれですか。\\n\");\n    printf(\"1: CO2  2: O2  3: H2O  4: NaCl\\n\");\n    scanf(\"%15s\", choiceText);\n    if (atoi(choiceText) == 3) {\n        printf(\"正解です。\\n\");\n    } else {\n        printf(\"残念、不正解です。\\n\");\n    }\n    return 0;\n}\n"
  },
  {
   "name": "elseの範囲を間違える（エラーを探す）",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include <stdbool.h>\n\nint main(void)\n{\n    bool windy = true;\n    if (windy) {\n        printf(\"凧揚げは中止します。\\n\");\n        printf(\"室内で工作をします。\\n\");\n    } else\n        printf(\"広場で凧を揚げます。\\n\");\n        printf(\"凧の写真を撮ります。\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n#include <stdbool.h>\n\nint main(void)\n{\n    bool windy = true;\n    if (windy) {\n        printf(\"凧揚げは中止します。\\n\");\n        printf(\"室内で工作をします。\\n\");\n    } else\n        printf(\"広場で凧を揚げます。\\n\");\n        printf(\"凧の写真を撮ります。\\n\");\n    return 0;\n}\n"
  }
 ],
 "分岐と繰り返し": [
  {
   "name": "else ifで景品を分ける",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include <stdlib.h>\n#include <time.h>\n\nint main(void)\n{\n    srand((unsigned)time(NULL));\n    int draw = rand() % 4 + 1;\n    if (draw == 1) {\n        printf(\"特賞の鉢植えが当たりました。\\n\");\n    } else if (draw == 2) {\n        printf(\"文房具セットが当たりました。\\n\");\n    } else if (draw == 3) {\n        printf(\"缶バッジが当たりました。\\n\");\n    } else {\n        printf(\"参加賞のしおりです。\\n\");\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n#include <stdlib.h>\n#include <time.h>\n\nint main(void)\n{\n    srand((unsigned)time(NULL));\n    int draw = rand() % 4 + 1;\n    if (draw == 1) {\n        printf(\"特賞の鉢植えが当たりました。\\n\");\n    } else if (draw == 2) {\n        printf(\"文房具セットが当たりました。\\n\");\n    } else if (draw == 3) {\n        printf(\"缶バッジが当たりました。\\n\");\n    } else {\n        printf(\"参加賞のしおりです。\\n\");\n    }\n    return 0;\n}\n"
  },
  {
   "name": "breakを忘れたswitch（エラーを探す）",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include <stdlib.h>\n#include <time.h>\n\nint main(void)\n{\n    srand((unsigned)time(NULL));\n    int draw = rand() % 4 + 1;\n    switch (draw) {\n    case 1:\n        printf(\"金色のカードです。\\n\");\n    case 2:\n        printf(\"銀色のカードです。\\n\");\n        break;\n    case 3:\n        printf(\"銅色のカードです。\\n\");\n        break;\n    default:\n        printf(\"白いカードです。\\n\");\n        break;\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n#include <stdlib.h>\n#include <time.h>\n\nint main(void)\n{\n    srand((unsigned)time(NULL));\n    int draw = rand() % 4 + 1;\n    switch (draw) {\n    case 1:\n        printf(\"金色のカードです。\\n\");\n    case 2:\n        printf(\"銀色のカードです。\\n\");\n        break;\n    case 3:\n        printf(\"銅色のカードです。\\n\");\n        break;\n    default:\n        printf(\"白いカードです。\\n\");\n        break;\n    }\n    return 0;\n}\n"
  },
  {
   "name": "caseをまとめる",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include <stdlib.h>\n#include <time.h>\n\nint main(void)\n{\n    srand((unsigned)time(NULL));\n    int level = rand() % 5 + 1;\n    switch (level) {\n    case 1:\n    case 2:\n        printf(\"静かな音量です。\\n\");\n        break;\n    case 3:\n        printf(\"標準の音量です。\\n\");\n        break;\n    case 4:\n    case 5:\n        printf(\"大きな音量です。\\n\");\n        break;\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n#include <stdlib.h>\n#include <time.h>\n\nint main(void)\n{\n    srand((unsigned)time(NULL));\n    int level = rand() % 5 + 1;\n    switch (level) {\n    case 1:\n    case 2:\n        printf(\"静かな音量です。\\n\");\n        break;\n    case 3:\n        printf(\"標準の音量です。\\n\");\n        break;\n    case 4:\n    case 5:\n        printf(\"大きな音量です。\\n\");\n        break;\n    }\n    return 0;\n}\n"
  },
  {
   "name": "列挙型でswitchを読みやすく",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include <stdlib.h>\n#include <time.h>\n\nenum Signal { SIGNAL_RED = 1, SIGNAL_YELLOW, SIGNAL_GREEN, SIGNAL_OFF };\n\nint main(void)\n{\n    srand((unsigned)time(NULL));\n    int signal = rand() % 4 + 1;\n    switch (signal) {\n    case SIGNAL_RED:\n        printf(\"止まってください。\\n\");\n        break;\n    case SIGNAL_YELLOW:\n        printf(\"注意してください。\\n\");\n        break;\n    case SIGNAL_GREEN:\n        printf(\"進んでください。\\n\");\n        break;\n    default:\n        printf(\"信号は消えています。\\n\");\n        break;\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n#include <stdlib.h>\n#include <time.h>\n\nenum Signal { SIGNAL_RED = 1, SIGNAL_YELLOW, SIGNAL_GREEN, SIGNAL_OFF };\n\nint main(void)\n{\n    srand((unsigned)time(NULL));\n    int signal = rand() % 4 + 1;\n    switch (signal) {\n    case SIGNAL_RED:\n        printf(\"止まってください。\\n\");\n        break;\n    case SIGNAL_YELLOW:\n        printf(\"注意してください。\\n\");\n        break;\n    case SIGNAL_GREEN:\n        printf(\"進んでください。\\n\");\n        break;\n    default:\n        printf(\"信号は消えています。\\n\");\n        break;\n    }\n    return 0;\n}\n"
  },
  {
   "name": "forで同じ文を繰り返す",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    for (int i = 0; i < 7; i++) {\n        printf(\"深呼吸をしましょう。\\n\");\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    for (int i = 0; i < 7; i++) {\n        printf(\"深呼吸をしましょう。\\n\");\n    }\n    return 0;\n}\n"
  },
  {
   "name": "回数を数えるfor",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    for (int lap = 1; lap <= 5; lap++) {\n        printf(\"%d周目を走っています。\\n\", lap);\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    for (int lap = 1; lap <= 5; lap++) {\n        printf(\"%d周目を走っています。\\n\", lap);\n    }\n    return 0;\n}\n"
  },
  {
   "name": "二重ループで足し算表",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    for (int row = 1; row <= 6; row++) {\n        for (int col = 1; col <= 6; col++) {\n            printf(\"%3d\", row + col);\n        }\n        printf(\"\\n\");\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    for (int row = 1; row <= 6; row++) {\n        for (int col = 1; col <= 6; col++) {\n            printf(\"%3d\", row + col);\n        }\n        printf(\"\\n\");\n    }\n    return 0;\n}\n"
  },
  {
   "name": "gotoで途中を飛ばす",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"点検項目Aを確認しました。\\n\");\n    goto FINISH;\n    printf(\"点検項目Bを確認しました。\\n\");\n    printf(\"点検項目Cを確認しました。\\n\");\nFINISH:\n    printf(\"点検を終了します。\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"点検項目Aを確認しました。\\n\");\n    goto FINISH;\n    printf(\"点検項目Bを確認しました。\\n\");\n    printf(\"点検項目Cを確認しました。\\n\");\nFINISH:\n    printf(\"点検を終了します。\\n\");\n    return 0;\n}\n"
  },
  {
   "name": "whileとdo whileとforの違い",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    {\n        int count = 0;\n        while (count < 6) {\n            count++;\n        }\n        printf(\"whileの結果は%dです。\\n\", count);\n    }\n    {\n        int count = 6;\n        do {\n            count++;\n        } while (count < 6);\n        printf(\"do whileの結果は%dです。\\n\", count);\n    }\n    for (int count = 5; count >= 0; count--) {\n        if (count != 0) {\n            printf(\"%d, \", count);\n        } else {\n            printf(\"出発します。\\n\");\n        }\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    {\n        int count = 0;\n        while (count < 6) {\n            count++;\n        }\n        printf(\"whileの結果は%dです。\\n\", count);\n    }\n    {\n        int count = 6;\n        do {\n            count++;\n        } while (count < 6);\n        printf(\"do whileの結果は%dです。\\n\", count);\n    }\n    for (int count = 5; count >= 0; count--) {\n        if (count != 0) {\n            printf(\"%d, \", count);\n        } else {\n            printf(\"出発します。\\n\");\n        }\n    }\n    return 0;\n}\n"
  }
 ],
 "構造体": [
  {
   "name": "別々の変数が増える問題（エラーを探す）",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    char tomatoName[32] = \"トマト\";\n    int tomatoStock = 24;\n    int tomatoPrice = 180;\n    char cucumberName[32] = \"きゅうり\";\n    int cucumberStock = 31;\n    int cucumberPrice = 120;\n    char pepperName[32] = \"ピーマン\";\n    int pepperStock = 18;\n    int tomatoStock = 12;\n    printf(\"%s %d個 %d円\\n\", tomatoName, tomatoStock, tomatoPrice);\n    printf(\"%s %d個 %d円\\n\", cucumberName, cucumberStock, cucumberPrice);\n    printf(\"%s %d個\\n\", pepperName, pepperStock);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    char tomatoName[32] = \"トマト\";\n    int tomatoStock = 24;\n    int tomatoPrice = 180;\n    char cucumberName[32] = \"きゅうり\";\n    int cucumberStock = 31;\n    int cucumberPrice = 120;\n    char pepperName[32] = \"ピーマン\";\n    int pepperStock = 18;\n    int tomatoStock = 12;\n    printf(\"%s %d個 %d円\\n\", tomatoName, tomatoStock, tomatoPrice);\n    printf(\"%s %d個 %d円\\n\", cucumberName, cucumberStock, cucumberPrice);\n    printf(\"%s %d個\\n\", pepperName, pepperStock);\n    return 0;\n}\n"
  },
  {
   "name": "構造体型を宣言する",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nstruct Stationery {\n    char label[32];\n    int quantity;\n    int unitPrice;\n};\n\nint main(void)\n{\n    struct Stationery pencil;\n    struct Stationery notebook;\n    struct Stationery eraser;\n    pencil.quantity = 40;\n    notebook.quantity = 16;\n    eraser.quantity = 25;\n    printf(\"在庫: %d, %d, %d\\n\", pencil.quantity, notebook.quantity, eraser.quantity);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nstruct Stationery {\n    char label[32];\n    int quantity;\n    int unitPrice;\n};\n\nint main(void)\n{\n    struct Stationery pencil;\n    struct Stationery notebook;\n    struct Stationery eraser;\n    pencil.quantity = 40;\n    notebook.quantity = 16;\n    eraser.quantity = 25;\n    printf(\"在庫: %d, %d, %d\\n\", pencil.quantity, notebook.quantity, eraser.quantity);\n    return 0;\n}\n"
  },
  {
   "name": "typedefと構造体の初期化",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\ntypedef struct {\n    char title[40];\n    int pages;\n    int shelf;\n} Book;\n\nint main(void)\n{\n    Book guide = {\"山歩き入門\", 212, 3};\n    Book atlas = {\"川と湖の図鑑\", 168, 5};\n    Book essays = {\"朝の随筆集\", 144, 2};\n    printf(\"%s: %dページ, 棚%d\\n\", guide.title, guide.pages, guide.shelf);\n    printf(\"%s: %dページ, 棚%d\\n\", atlas.title, atlas.pages, atlas.shelf);\n    printf(\"%s: %dページ, 棚%d\\n\", essays.title, essays.pages, essays.shelf);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\ntypedef struct {\n    char title[40];\n    int pages;\n    int shelf;\n} Book;\n\nint main(void)\n{\n    Book guide = {\"山歩き入門\", 212, 3};\n    Book atlas = {\"川と湖の図鑑\", 168, 5};\n    Book essays = {\"朝の随筆集\", 144, 2};\n    printf(\"%s: %dページ, 棚%d\\n\", guide.title, guide.pages, guide.shelf);\n    printf(\"%s: %dページ, 棚%d\\n\", atlas.title, atlas.pages, atlas.shelf);\n    printf(\"%s: %dページ, 棚%d\\n\", essays.title, essays.pages, essays.shelf);\n    return 0;\n}\n"
  },
  {
   "name": "構造体を直接増やせるか（エラーを探す）",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\ntypedef struct {\n    int east;\n    int north;\n} GridPoint;\n\nint main(void)\n{\n    GridPoint marker = {14, 29};\n    marker++;\n    printf(\"位置: (%d, %d)\\n\", marker.east, marker.north);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\ntypedef struct {\n    int east;\n    int north;\n} GridPoint;\n\nint main(void)\n{\n    GridPoint marker = {14, 29};\n    marker++;\n    printf(\"位置: (%d, %d)\\n\", marker.east, marker.north);\n    return 0;\n}\n"
  },
  {
   "name": "荷物の情報を構造体で表す",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include <stdbool.h>\n\ntypedef struct {\n    char destination[40];\n    char sender[40];\n    char sentAt[24];\n    int weightGrams;\n    bool fragile;\n    char note[64];\n} Parcel;\n\nint main(void)\n{\n    Parcel box = {\"松本市\", \"青空商店\", \"2026/03/08 09:40\", 860, true, \"上積み注意\"};\n    printf(\"宛先: %s\\n差出人: %s\\n発送: %s\\n\", box.destination, box.sender, box.sentAt);\n    printf(\"重さ: %dg, 壊れ物: %s\\n備考: %s\\n\", box.weightGrams, box.fragile ? \"はい\" : \"いいえ\", box.note);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n#include <stdbool.h>\n\ntypedef struct {\n    char destination[40];\n    char sender[40];\n    char sentAt[24];\n    int weightGrams;\n    bool fragile;\n    char note[64];\n} Parcel;\n\nint main(void)\n{\n    Parcel box = {\"松本市\", \"青空商店\", \"2026/03/08 09:40\", 860, true, \"上積み注意\"};\n    printf(\"宛先: %s\\n差出人: %s\\n発送: %s\\n\", box.destination, box.sender, box.sentAt);\n    printf(\"重さ: %dg, 壊れ物: %s\\n備考: %s\\n\", box.weightGrams, box.fragile ? \"はい\" : \"いいえ\", box.note);\n    return 0;\n}\n"
  }
 ],
 "配列": [
  {
   "name": "乱数とswitchで記号を出す",
   "files": [
    {
     "name": "main.c",
     "code": "/* ⚠ 注記：関数の中で enum を定義する書き方は、このツールの実行エンジン（PicoC）では動きません。\n   C としては正しい書き方です。実行したい場合は enum の定義を main の外へ移してください。 */\n#include <stdio.h>\n#include <stdlib.h>\n#include <time.h>\n\nint main(void)\n{\n    enum { SUNNY, CLOUDY, RAINY, SNOWY };\n    srand((unsigned)time(NULL));\n    for (int day = 0; day < 8; day++) {\n        int forecast = rand() % 4;\n        switch (forecast) {\n        case SUNNY: printf(\"O \"); break;\n        case CLOUDY: printf(\"- \"); break;\n        case RAINY: printf(\"/ \"); break;\n        default: printf(\"* \"); break;\n        }\n    }\n    printf(\"\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "/* ⚠ 注記：関数の中で enum を定義する書き方は、このツールの実行エンジン（PicoC）では動きません。\n   C としては正しい書き方です。実行したい場合は enum の定義を main の外へ移してください。 */\n#include <stdio.h>\n#include <stdlib.h>\n#include <time.h>\n\nint main(void)\n{\n    enum { SUNNY, CLOUDY, RAINY, SNOWY };\n    srand((unsigned)time(NULL));\n    for (int day = 0; day < 8; day++) {\n        int forecast = rand() % 4;\n        switch (forecast) {\n        case SUNNY: printf(\"O \"); break;\n        case CLOUDY: printf(\"- \"); break;\n        case RAINY: printf(\"/ \"); break;\n        default: printf(\"* \"); break;\n        }\n    }\n    printf(\"\\n\");\n    return 0;\n}\n"
  },
  {
   "name": "配列の要素へ代入する",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    int ticketCounts[6] = {0};\n    ticketCounts[2] = 17;\n    printf(\"3番窓口の受付数: %d\\n\", ticketCounts[2]);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    int ticketCounts[6] = {0};\n    ticketCounts[2] = 17;\n    printf(\"3番窓口の受付数: %d\\n\", ticketCounts[2]);\n    return 0;\n}\n"
  },
  {
   "name": "変数と配列を初期化する",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    int waiting = 0;\n    int seats[4] = {0};\n    printf(\"待ち人数: %d\\n\", waiting);\n    printf(\"最初の席の予約数: %d\\n\", seats[0]);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    int waiting = 0;\n    int seats[4] = {0};\n    printf(\"待ち人数: %d\\n\", waiting);\n    printf(\"最初の席の予約数: %d\\n\", seats[0]);\n    return 0;\n}\n"
  },
  {
   "name": "乱数を配列へ保存する",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include <stdlib.h>\n#include <time.h>\n\nint main(void)\n{\n    int diceResults[9];\n    srand((unsigned)time(NULL));\n    for (int i = 0; i < 9; i++) {\n        diceResults[i] = rand() % 6 + 1;\n    }\n    for (int i = 0; i < 9; i++) {\n        printf(\"%d \", diceResults[i]);\n    }\n    printf(\"\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n#include <stdlib.h>\n#include <time.h>\n\nint main(void)\n{\n    int diceResults[9];\n    srand((unsigned)time(NULL));\n    for (int i = 0; i < 9; i++) {\n        diceResults[i] = rand() % 6 + 1;\n    }\n    for (int i = 0; i < 9; i++) {\n        printf(\"%d \", diceResults[i]);\n    }\n    printf(\"\\n\");\n    return 0;\n}\n"
  },
  {
   "name": "配列の合計と平均",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    int rainfall[] = {12, 4, 27, 9, 18, 6};\n    int total = 0;\n    int count = 6;\n    for (int i = 0; i < count; i++) {\n        total += rainfall[i];\n    }\n    printf(\"6日間の降水量合計: %dmm\\n\", total);\n    printf(\"1日平均: %.1fmm\\n\", (double)total / count);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    int rainfall[] = {12, 4, 27, 9, 18, 6};\n    int total = 0;\n    int count = 6;\n    for (int i = 0; i < count; i++) {\n        total += rainfall[i];\n    }\n    printf(\"6日間の降水量合計: %dmm\\n\", total);\n    printf(\"1日平均: %.1fmm\\n\", (double)total / count);\n    return 0;\n}\n"
  },
  {
   "name": "保存した種類を表示する",
   "files": [
    {
     "name": "main.c",
     "code": "/* ⚠ 注記：関数の中で enum を定義する書き方は、このツールの実行エンジン（PicoC）では動きません。\n   C としては正しい書き方です。実行したい場合は enum の定義を main の外へ移してください。 */\n#include <stdio.h>\n#include <stdlib.h>\n#include <time.h>\n\nint main(void)\n{\n    enum { APPLE, PEAR, GRAPE, MELON };\n    int fruitKinds[9];\n    srand((unsigned)time(NULL));\n    for (int i = 0; i < 9; i++) {\n        fruitKinds[i] = rand() % 4;\n    }\n    for (int i = 0; i < 9; i++) {\n        switch (fruitKinds[i]) {\n        case APPLE: printf(\"A \"); break;\n        case PEAR: printf(\"P \"); break;\n        case GRAPE: printf(\"G \"); break;\n        default: printf(\"M \"); break;\n        }\n    }\n    printf(\"\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "/* ⚠ 注記：関数の中で enum を定義する書き方は、このツールの実行エンジン（PicoC）では動きません。\n   C としては正しい書き方です。実行したい場合は enum の定義を main の外へ移してください。 */\n#include <stdio.h>\n#include <stdlib.h>\n#include <time.h>\n\nint main(void)\n{\n    enum { APPLE, PEAR, GRAPE, MELON };\n    int fruitKinds[9];\n    srand((unsigned)time(NULL));\n    for (int i = 0; i < 9; i++) {\n        fruitKinds[i] = rand() % 4;\n    }\n    for (int i = 0; i < 9; i++) {\n        switch (fruitKinds[i]) {\n        case APPLE: printf(\"A \"); break;\n        case PEAR: printf(\"P \"); break;\n        case GRAPE: printf(\"G \"); break;\n        default: printf(\"M \"); break;\n        }\n    }\n    printf(\"\\n\");\n    return 0;\n}\n"
  },
  {
   "name": "文字の対応表を使う",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include <stdlib.h>\n#include <time.h>\n\nint main(void)\n{\n    const char markTable[] = {'S', 'A', 'B', 'C'};\n    int gradeLevels[9];\n    srand((unsigned)time(NULL));\n    for (int i = 0; i < 9; i++) {\n        gradeLevels[i] = rand() % 4;\n    }\n    for (int i = 0; i < 9; i++) {\n        printf(\"%c \", markTable[gradeLevels[i]]);\n    }\n    printf(\"\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n#include <stdlib.h>\n#include <time.h>\n\nint main(void)\n{\n    const char markTable[] = {'S', 'A', 'B', 'C'};\n    int gradeLevels[9];\n    srand((unsigned)time(NULL));\n    for (int i = 0; i < 9; i++) {\n        gradeLevels[i] = rand() % 4;\n    }\n    for (int i = 0; i < 9; i++) {\n        printf(\"%c \", markTable[gradeLevels[i]]);\n    }\n    printf(\"\\n\");\n    return 0;\n}\n"
  },
  {
   "name": "2次元配列で表を扱う",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    int roomTemps[3][2] = {{21, 23}, {19, 22}, {24, 25}};\n    for (int room = 0; room < 3; room++) {\n        printf(\"部屋%d: 朝%d度, 昼%d度\\n\", room + 1, roomTemps[room][0], roomTemps[room][1]);\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    int roomTemps[3][2] = {{21, 23}, {19, 22}, {24, 25}};\n    for (int room = 0; room < 3; room++) {\n        printf(\"部屋%d: 朝%d度, 昼%d度\\n\", room + 1, roomTemps[room][0], roomTemps[room][1]);\n    }\n    return 0;\n}\n"
  },
  {
   "name": "構造体の配列を順に表示する",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\ntypedef struct {\n    char name[32];\n    int stock;\n    int price;\n} Tool;\n\nint main(void)\n{\n    Tool tools[] = {\n        {\"木づち\", 9, 780},\n        {\"巻尺\", 14, 640},\n        {\"ドライバー\", 22, 520},\n        {\"やすり\", 11, 430}\n    };\n    for (int i = 0; i < 4; i++) {\n        printf(\"%s: 在庫%d, %d円\\n\", tools[i].name, tools[i].stock, tools[i].price);\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\ntypedef struct {\n    char name[32];\n    int stock;\n    int price;\n} Tool;\n\nint main(void)\n{\n    Tool tools[] = {\n        {\"木づち\", 9, 780},\n        {\"巻尺\", 14, 640},\n        {\"ドライバー\", 22, 520},\n        {\"やすり\", 11, 430}\n    };\n    for (int i = 0; i < 4; i++) {\n        printf(\"%s: 在庫%d, %d円\\n\", tools[i].name, tools[i].stock, tools[i].price);\n    }\n    return 0;\n}\n"
  },
  {
   "name": "配列を要素ごとにコピーする",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    int morningTemps[5] = {16, 18, 17, 20, 19};\n    int copiedTemps[5];\n    for (int i = 0; i < 5; i++) {\n        copiedTemps[i] = morningTemps[i];\n    }\n    for (int i = 0; i < 5; i++) {\n        printf(\"%d \", copiedTemps[i]);\n    }\n    printf(\"\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    int morningTemps[5] = {16, 18, 17, 20, 19};\n    int copiedTemps[5];\n    for (int i = 0; i < 5; i++) {\n        copiedTemps[i] = morningTemps[i];\n    }\n    for (int i = 0; i < 5; i++) {\n        printf(\"%d \", copiedTemps[i]);\n    }\n    printf(\"\\n\");\n    return 0;\n}\n"
  },
  {
   "name": "配列型に別名を付ける",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\ntypedef int LapTimes[6];\n\nint main(void)\n{\n    LapTimes laps = {0};\n    laps[3] = 48;\n    printf(\"4周目の記録: %d秒\\n\", laps[3]);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\ntypedef int LapTimes[6];\n\nint main(void)\n{\n    LapTimes laps = {0};\n    laps[3] = 48;\n    printf(\"4周目の記録: %d秒\\n\", laps[3]);\n    return 0;\n}\n"
  }
 ],
 "文字列": [
  {
   "name": "文字列を1文字ずつ見る",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    char word[] = \"PINE\";\n    for (int i = 0; word[i] != '\\0'; i++) {\n        printf(\"%d文字目: %c\\n\", i + 1, word[i]);\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    char word[] = \"PINE\";\n    for (int i = 0; word[i] != '\\0'; i++) {\n        printf(\"%d文字目: %c\\n\", i + 1, word[i]);\n    }\n    return 0;\n}\n"
  }
 ],
 "関数": [
  {
   "name": "関数を定義して呼び出す",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nvoid showOpening(void)\n{\n    printf(\"開店の準備ができました。\\n\");\n}\n\nint main(void)\n{\n    showOpening();\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nvoid showOpening(void)\n{\n    printf(\"開店の準備ができました。\\n\");\n}\n\nint main(void)\n{\n    showOpening();\n    return 0;\n}\n"
  },
  {
   "name": "呼び出しの前後を確認する",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nvoid ringBell(void)\n{\n    printf(\"ベルを鳴らします。\\n\");\n}\n\nint main(void)\n{\n    printf(\"受付を開始します。\\n\");\n    ringBell();\n    printf(\"受付を続けます。\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nvoid ringBell(void)\n{\n    printf(\"ベルを鳴らします。\\n\");\n}\n\nint main(void)\n{\n    printf(\"受付を開始します。\\n\");\n    ringBell();\n    printf(\"受付を続けます。\\n\");\n    return 0;\n}\n"
  },
  {
   "name": "関数から別の関数を呼ぶ",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nvoid pourWater(void)\n{\n    printf(\"水を注ぎます。\\n\");\n}\n\nvoid makeTea(void)\n{\n    printf(\"茶葉を用意します。\\n\");\n    pourWater();\n}\n\nint main(void)\n{\n    makeTea();\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nvoid pourWater(void)\n{\n    printf(\"水を注ぎます。\\n\");\n}\n\nvoid makeTea(void)\n{\n    printf(\"茶葉を用意します。\\n\");\n    pourWater();\n}\n\nint main(void)\n{\n    makeTea();\n    return 0;\n}\n"
  },
  {
   "name": "プロトタイプ宣言を使う",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nvoid startTour(void);\nvoid checkTickets(void);\n\nint main(void)\n{\n    startTour();\n    return 0;\n}\n\nvoid startTour(void)\n{\n    printf(\"見学を始めます。\\n\");\n    checkTickets();\n}\n\nvoid checkTickets(void)\n{\n    printf(\"入場券を確認します。\\n\");\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nvoid startTour(void);\nvoid checkTickets(void);\n\nint main(void)\n{\n    startTour();\n    return 0;\n}\n\nvoid startTour(void)\n{\n    printf(\"見学を始めます。\\n\");\n    checkTickets();\n}\n\nvoid checkTickets(void)\n{\n    printf(\"入場券を確認します。\\n\");\n}\n"
  },
  {
   "name": "引数で表示を切り替える",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nvoid greetGuest(int guestNumber)\n{\n    if (guestNumber == 1) {\n        printf(\"高橋さん、ようこそ。\\n\");\n    } else if (guestNumber == 2) {\n        printf(\"森さん、ようこそ。\\n\");\n    } else {\n        printf(\"次のお客様、ようこそ。\\n\");\n    }\n}\n\nint main(void)\n{\n    greetGuest(1);\n    greetGuest(2);\n    greetGuest(3);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nvoid greetGuest(int guestNumber)\n{\n    if (guestNumber == 1) {\n        printf(\"高橋さん、ようこそ。\\n\");\n    } else if (guestNumber == 2) {\n        printf(\"森さん、ようこそ。\\n\");\n    } else {\n        printf(\"次のお客様、ようこそ。\\n\");\n    }\n}\n\nint main(void)\n{\n    greetGuest(1);\n    greetGuest(2);\n    greetGuest(3);\n    return 0;\n}\n"
  },
  {
   "name": "2つの引数で計算する",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nvoid showTotalPrice(int unitPrice, int quantity)\n{\n    int total = unitPrice * quantity;\n    printf(\"%d円 x %d個 = %d円\\n\", unitPrice, quantity, total);\n}\n\nint main(void)\n{\n    int notebookPrice = 260;\n    showTotalPrice(notebookPrice, 3);\n    showTotalPrice(notebookPrice, 12);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nvoid showTotalPrice(int unitPrice, int quantity)\n{\n    int total = unitPrice * quantity;\n    printf(\"%d円 x %d個 = %d円\\n\", unitPrice, quantity, total);\n}\n\nint main(void)\n{\n    int notebookPrice = 260;\n    showTotalPrice(notebookPrice, 3);\n    showTotalPrice(notebookPrice, 12);\n    return 0;\n}\n"
  },
  {
   "name": "引数なしはvoidと書く",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nvoid showNotice(void)\n{\n    printf(\"本日は17時に閉館します。\\n\");\n}\n\nint main(void)\n{\n    showNotice();\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nvoid showNotice(void)\n{\n    printf(\"本日は17時に閉館します。\\n\");\n}\n\nint main(void)\n{\n    showNotice();\n    return 0;\n}\n"
  },
  {
   "name": "戻り値を受け取る",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint rectangleArea(int width, int height)\n{\n    return width * height;\n}\n\nint main(void)\n{\n    int area = rectangleArea(13, 7);\n    printf(\"長方形の面積: %d\\n\", area);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint rectangleArea(int width, int height)\n{\n    return width * height;\n}\n\nint main(void)\n{\n    int area = rectangleArea(13, 7);\n    printf(\"長方形の面積: %d\\n\", area);\n    return 0;\n}\n"
  },
  {
   "name": "returnで関数を終える",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint deliveryFee(int distanceKm)\n{\n    if (distanceKm <= 5) {\n        return 300;\n    }\n    printf(\"遠距離料金を適用します。\\n\");\n    return 650;\n}\n\nint main(void)\n{\n    printf(\"近距離: %d円\\n\", deliveryFee(3));\n    printf(\"遠距離: %d円\\n\", deliveryFee(11));\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint deliveryFee(int distanceKm)\n{\n    if (distanceKm <= 5) {\n        return 300;\n    }\n    printf(\"遠距離料金を適用します。\\n\");\n    return 650;\n}\n\nint main(void)\n{\n    printf(\"近距離: %d円\\n\", deliveryFee(3));\n    printf(\"遠距離: %d円\\n\", deliveryFee(11));\n    return 0;\n}\n"
  },
  {
   "name": "戻り値を変数へ保存する",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint addMinutes(int startMinute, int addedMinute)\n{\n    return startMinute + addedMinute;\n}\n\nint main(void)\n{\n    int departure = 35;\n    int firstStop = addMinutes(departure, 18);\n    int finalStop = addMinutes(firstStop, 42);\n    printf(\"出発: %d分\\n最初の停留所: %d分\\n終点: %d分\\n\", departure, firstStop, finalStop);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint addMinutes(int startMinute, int addedMinute)\n{\n    return startMinute + addedMinute;\n}\n\nint main(void)\n{\n    int departure = 35;\n    int firstStop = addMinutes(departure, 18);\n    int finalStop = addMinutes(firstStop, 42);\n    printf(\"出発: %d分\\n最初の停留所: %d分\\n終点: %d分\\n\", departure, firstStop, finalStop);\n    return 0;\n}\n"
  },
  {
   "name": "別の関数の変数は見えない（エラーを探す）",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nvoid showSum(void)\n{\n    int result = leftValue + rightValue;\n    printf(\"合計: %d\\n\", result);\n}\n\nint main(void)\n{\n    int leftValue = 28;\n    int rightValue = 17;\n    showSum();\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nvoid showSum(void)\n{\n    int result = leftValue + rightValue;\n    printf(\"合計: %d\\n\", result);\n}\n\nint main(void)\n{\n    int leftValue = 28;\n    int rightValue = 17;\n    showSum();\n    return 0;\n}\n"
  },
  {
   "name": "行動を関数に分ける",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nvoid lockDoor(void)\n{\n    printf(\"玄関の鍵をかけます。\\n\");\n}\n\nvoid rideTrain(void)\n{\n    printf(\"電車に乗ります。\\n\");\n}\n\nvoid visitMarket(void)\n{\n    printf(\"市場で買い物をします。\\n\");\n}\n\nint main(void)\n{\n    printf(\"外出します。\\n\");\n    lockDoor();\n    rideTrain();\n    visitMarket();\n    rideTrain();\n    printf(\"帰宅しました。\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nvoid lockDoor(void)\n{\n    printf(\"玄関の鍵をかけます。\\n\");\n}\n\nvoid rideTrain(void)\n{\n    printf(\"電車に乗ります。\\n\");\n}\n\nvoid visitMarket(void)\n{\n    printf(\"市場で買い物をします。\\n\");\n}\n\nint main(void)\n{\n    printf(\"外出します。\\n\");\n    lockDoor();\n    rideTrain();\n    visitMarket();\n    rideTrain();\n    printf(\"帰宅しました。\\n\");\n    return 0;\n}\n"
  },
  {
   "name": "割り勘を計算する",
   "files": [
    {
     "name": "main.c",
     "code": "#define _CRT_SECURE_NO_WARNINGS\n#include <stdio.h>\n\nint main(void)\n{\n    int totalAmount;\n    int memberCount;\n    printf(\"合計金額を入力してください: \");\n    if (scanf(\"%d\", &totalAmount) != 1) return 1;\n    printf(\"人数を入力してください: \");\n    if (scanf(\"%d\", &memberCount) != 1 || memberCount <= 0) return 1;\n\n    int share = totalAmount / memberCount;\n    if (totalAmount % memberCount != 0) {\n        share++;\n    }\n    int organizerShare = totalAmount - share * (memberCount - 1);\n    printf(\"通常の負担: %d円\\n幹事の負担: %d円\\n\", share, organizerShare);\n    return 0;\n}\n"
    }
   ],
   "code": "#define _CRT_SECURE_NO_WARNINGS\n#include <stdio.h>\n\nint main(void)\n{\n    int totalAmount;\n    int memberCount;\n    printf(\"合計金額を入力してください: \");\n    if (scanf(\"%d\", &totalAmount) != 1) return 1;\n    printf(\"人数を入力してください: \");\n    if (scanf(\"%d\", &memberCount) != 1 || memberCount <= 0) return 1;\n\n    int share = totalAmount / memberCount;\n    if (totalAmount % memberCount != 0) {\n        share++;\n    }\n    int organizerShare = totalAmount - share * (memberCount - 1);\n    printf(\"通常の負担: %d円\\n幹事の負担: %d円\\n\", share, organizerShare);\n    return 0;\n}\n"
  }
 ],
 "ポインタ": [
  {
   "name": "変数のアドレスを表示する",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    int visitorCount = 86;\n    printf(\"来場者数: %d人\\n\", visitorCount);\n    printf(\"保存場所: %p\\n\", (void *)&visitorCount);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    int visitorCount = 86;\n    printf(\"来場者数: %d人\\n\", visitorCount);\n    printf(\"保存場所: %p\\n\", (void *)&visitorCount);\n    return 0;\n}\n"
  },
  {
   "name": "voidポインタへアドレスを入れる",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    double waterLevel = 2.75;\n    void *location = &waterLevel;\n    printf(\"水位: %.2fm\\n\", waterLevel);\n    printf(\"保存場所: %p\\n\", location);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    double waterLevel = 2.75;\n    void *location = &waterLevel;\n    printf(\"水位: %.2fm\\n\", waterLevel);\n    printf(\"保存場所: %p\\n\", location);\n    return 0;\n}\n"
  },
  {
   "name": "voidポインタを直接読めるか（エラーを探す）",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    int battery = 73;\n    void *location = &battery;\n    printf(\"保存場所: %p\\n\", location);\n    printf(\"中身: %d\\n\", *location);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    int battery = 73;\n    void *location = &battery;\n    printf(\"保存場所: %p\\n\", location);\n    printf(\"中身: %d\\n\", *location);\n    return 0;\n}\n"
  },
  {
   "name": "intポインタから値を読む",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    int pageCount = 248;\n    int *pageLocation = &pageCount;\n    printf(\"保存場所: %p\\n\", (void *)pageLocation);\n    printf(\"ページ数: %d\\n\", *pageLocation);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    int pageCount = 248;\n    int *pageLocation = &pageCount;\n    printf(\"保存場所: %p\\n\", (void *)pageLocation);\n    printf(\"ページ数: %d\\n\", *pageLocation);\n    return 0;\n}\n"
  },
  {
   "name": "構造体を値で渡す",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\ntypedef struct {\n    char name[32];\n    int capacity;\n    int reserved;\n} Hall;\n\nvoid showHall(Hall hall)\n{\n    printf(\"%s: 定員%d人, 予約%d人\\n\", hall.name, hall.capacity, hall.reserved);\n}\n\nint main(void)\n{\n    Hall communityHall = {\"港町ホール\", 180, 96};\n    showHall(communityHall);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\ntypedef struct {\n    char name[32];\n    int capacity;\n    int reserved;\n} Hall;\n\nvoid showHall(Hall hall)\n{\n    printf(\"%s: 定員%d人, 予約%d人\\n\", hall.name, hall.capacity, hall.reserved);\n}\n\nint main(void)\n{\n    Hall communityHall = {\"港町ホール\", 180, 96};\n    showHall(communityHall);\n    return 0;\n}\n"
  },
  {
   "name": "構造体をポインタで渡す",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\ntypedef struct {\n    char name[32];\n    int capacity;\n    int reserved;\n} Hall;\n\nvoid showHall(const Hall *hall)\n{\n    printf(\"%s: 定員%d人, 予約%d人\\n\", hall->name, hall->capacity, hall->reserved);\n}\n\nint main(void)\n{\n    Hall libraryHall = {\"駅前ホール\", 140, 57};\n    showHall(&libraryHall);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\ntypedef struct {\n    char name[32];\n    int capacity;\n    int reserved;\n} Hall;\n\nvoid showHall(const Hall *hall)\n{\n    printf(\"%s: 定員%d人, 予約%d人\\n\", hall->name, hall->capacity, hall->reserved);\n}\n\nint main(void)\n{\n    Hall libraryHall = {\"駅前ホール\", 140, 57};\n    showHall(&libraryHall);\n    return 0;\n}\n"
  },
  {
   "name": "関数ごとの変数の場所を見る",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nvoid innerTask(void)\n{\n    int innerValue = 44;\n    printf(\"内側の変数: %d, 場所: %p\\n\", innerValue, (void *)&innerValue);\n}\n\nvoid outerTask(void)\n{\n    int outerValue = 19;\n    printf(\"外側の変数: %d, 場所: %p\\n\", outerValue, (void *)&outerValue);\n    innerTask();\n}\n\nint main(void)\n{\n    outerTask();\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nvoid innerTask(void)\n{\n    int innerValue = 44;\n    printf(\"内側の変数: %d, 場所: %p\\n\", innerValue, (void *)&innerValue);\n}\n\nvoid outerTask(void)\n{\n    int outerValue = 19;\n    printf(\"外側の変数: %d, 場所: %p\\n\", outerValue, (void *)&outerValue);\n    innerTask();\n}\n\nint main(void)\n{\n    outerTask();\n    return 0;\n}\n"
  }
 ],
 "メモリ操作": [
  {
   "name": "値渡しと配列渡しの違い",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nvoid changeNumber(int number)\n{\n    number = 99;\n    printf(\"関数の中では: %d\\n\", number);\n}\n\nvoid changeFirstScore(int scores[])\n{\n    scores[0] = 99;\n}\n\nint main(void)\n{\n    int singleScore = 64;\n    int teamScores[3] = {64, 71, 58};\n    changeNumber(singleScore);\n    changeFirstScore(teamScores);\n    printf(\"単独の点数: %d\\n\", singleScore);\n    printf(\"チームの先頭: %d\\n\", teamScores[0]);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nvoid changeNumber(int number)\n{\n    number = 99;\n    printf(\"関数の中では: %d\\n\", number);\n}\n\nvoid changeFirstScore(int scores[])\n{\n    scores[0] = 99;\n}\n\nint main(void)\n{\n    int singleScore = 64;\n    int teamScores[3] = {64, 71, 58};\n    changeNumber(singleScore);\n    changeFirstScore(teamScores);\n    printf(\"単独の点数: %d\\n\", singleScore);\n    printf(\"チームの先頭: %d\\n\", teamScores[0]);\n    return 0;\n}\n"
  },
  {
   "name": "memcpyで配列をコピーする",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include <string.h>\n\nint main(void)\n{\n    int sourceWeights[4] = {320, 475, 510, 285};\n    int copiedWeights[4];\n    memcpy(copiedWeights, sourceWeights, sizeof sourceWeights);\n    printf(\"元の2番目: %dg, 場所: %p\\n\", sourceWeights[1], (void *)&sourceWeights[1]);\n    printf(\"写しの2番目: %dg, 場所: %p\\n\", copiedWeights[1], (void *)&copiedWeights[1]);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n#include <string.h>\n\nint main(void)\n{\n    int sourceWeights[4] = {320, 475, 510, 285};\n    int copiedWeights[4];\n    memcpy(copiedWeights, sourceWeights, sizeof sourceWeights);\n    printf(\"元の2番目: %dg, 場所: %p\\n\", sourceWeights[1], (void *)&sourceWeights[1]);\n    printf(\"写しの2番目: %dg, 場所: %p\\n\", copiedWeights[1], (void *)&copiedWeights[1]);\n    return 0;\n}\n"
  },
  {
   "name": "memcmpで中身を比べる",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include <string.h>\n\nint main(void)\n{\n    int firstCode[4] = {7, 3, 9, 2};\n    int secondCode[4] = {7, 3, 9, 2};\n    if (memcmp(firstCode, secondCode, sizeof firstCode) == 0) {\n        printf(\"中身は同じです。\\n\");\n    }\n    if ((void *)firstCode == (void *)secondCode) {\n        printf(\"保存場所も同じです。\\n\");\n    } else {\n        printf(\"保存場所は別々です。\\n\");\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n#include <string.h>\n\nint main(void)\n{\n    int firstCode[4] = {7, 3, 9, 2};\n    int secondCode[4] = {7, 3, 9, 2};\n    if (memcmp(firstCode, secondCode, sizeof firstCode) == 0) {\n        printf(\"中身は同じです。\\n\");\n    }\n    if ((void *)firstCode == (void *)secondCode) {\n        printf(\"保存場所も同じです。\\n\");\n    } else {\n        printf(\"保存場所は別々です。\\n\");\n    }\n    return 0;\n}\n"
  },
  {
   "name": "ローカル配列の寿命",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nvoid showLocalReadings(void)\n{\n    int readings[4] = {21, 24, 22, 26};\n    for (int i = 0; i < 4; i++) {\n        printf(\"%d \", readings[i]);\n    }\n    printf(\"\\n\");\n}\n\nint main(void)\n{\n    showLocalReadings();\n    printf(\"関数を終えると、ローカル配列は使えなくなります。\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nvoid showLocalReadings(void)\n{\n    int readings[4] = {21, 24, 22, 26};\n    for (int i = 0; i < 4; i++) {\n        printf(\"%d \", readings[i]);\n    }\n    printf(\"\\n\");\n}\n\nint main(void)\n{\n    showLocalReadings();\n    printf(\"関数を終えると、ローカル配列は使えなくなります。\\n\");\n    return 0;\n}\n"
  },
  {
   "name": "mallocとfreeを使う",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include <stdlib.h>\n\nint *prepareDistances(int count)\n{\n    int *distances = malloc(sizeof(int) * count);\n    return distances;\n}\n\nint main(void)\n{\n    int *distances = prepareDistances(4);\n    if (distances == NULL) {\n        printf(\"メモリを確保できませんでした。\\n\");\n        return 1;\n    }\n    distances[0] = 12;\n    distances[1] = 19;\n    distances[2] = 27;\n    distances[3] = 34;\n    printf(\"確保した場所: %p\\n\", (void *)distances);\n    printf(\"最初の距離: %dkm\\n\", distances[0]);\n    free(distances);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n#include <stdlib.h>\n\nint *prepareDistances(int count)\n{\n    int *distances = malloc(sizeof(int) * count);\n    return distances;\n}\n\nint main(void)\n{\n    int *distances = prepareDistances(4);\n    if (distances == NULL) {\n        printf(\"メモリを確保できませんでした。\\n\");\n        return 1;\n    }\n    distances[0] = 12;\n    distances[1] = 19;\n    distances[2] = 27;\n    distances[3] = 34;\n    printf(\"確保した場所: %p\\n\", (void *)distances);\n    printf(\"最初の距離: %dkm\\n\", distances[0]);\n    free(distances);\n    return 0;\n}\n"
  },
  {
   "name": "文字配列をコピーして比べる",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include <string.h>\n\nvoid showLevels(const unsigned char levels[], int count)\n{\n    for (int i = 0; i < count; i++) {\n        printf(\"%d番目: %d\\n\", i + 1, levels[i]);\n    }\n}\n\nint main(void)\n{\n    unsigned char originalLevels[] = {4, 7, 5, 9};\n    unsigned char copiedLevels[4];\n    showLevels(originalLevels, 4);\n    memcpy(copiedLevels, originalLevels, sizeof originalLevels);\n    showLevels(copiedLevels, 4);\n    if (memcmp(originalLevels, copiedLevels, sizeof originalLevels) == 0) {\n        printf(\"コピーの中身が一致しました。\\n\");\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n#include <string.h>\n\nvoid showLevels(const unsigned char levels[], int count)\n{\n    for (int i = 0; i < count; i++) {\n        printf(\"%d番目: %d\\n\", i + 1, levels[i]);\n    }\n}\n\nint main(void)\n{\n    unsigned char originalLevels[] = {4, 7, 5, 9};\n    unsigned char copiedLevels[4];\n    showLevels(originalLevels, 4);\n    memcpy(copiedLevels, originalLevels, sizeof originalLevels);\n    showLevels(copiedLevels, 4);\n    if (memcmp(originalLevels, copiedLevels, sizeof originalLevels) == 0) {\n        printf(\"コピーの中身が一致しました。\\n\");\n    }\n    return 0;\n}\n"
  }
 ],
 "文字列とメモリ": [
  {
   "name": "文字配列に文字列を入れる",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\ntypedef char Label[64];\n\nint main(void)\n{\n    int seats[64] = {12, 18, 24, 30};\n    Label title = \"morning\";\n    printf(\"%s: %d seats\\n\", title, seats[2]);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\ntypedef char Label[64];\n\nint main(void)\n{\n    int seats[64] = {12, 18, 24, 30};\n    Label title = \"morning\";\n    printf(\"%s: %d seats\\n\", title, seats[2]);\n    return 0;\n}\n"
  },
  {
   "name": "文字列の終端を確認する",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    char word[16] = \"wave\";\n    for (int i = 0; i < 8; i++) {\n        printf(\"%d:%d \", i, word[i]);\n    }\n    printf(\"\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    char word[16] = \"wave\";\n    for (int i = 0; i < 8; i++) {\n        printf(\"%d:%d \", i, word[i]);\n    }\n    printf(\"\\n\");\n    return 0;\n}\n"
  },
  {
   "name": "文字列用の領域を3通りに用意する",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n\nint main(void)\n{\n    char fixed[16] = \"red\";\n    char *reserved = malloc(16);\n    const char *literal = \"green\";\n    if (reserved == NULL) {\n        return 1;\n    }\n    strcpy(reserved, \"blue\");\n    printf(\"%s %s %s\\n\", fixed, reserved, literal);\n    free(reserved);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n\nint main(void)\n{\n    char fixed[16] = \"red\";\n    char *reserved = malloc(16);\n    const char *literal = \"green\";\n    if (reserved == NULL) {\n        return 1;\n    }\n    strcpy(reserved, \"blue\");\n    printf(\"%s %s %s\\n\", fixed, reserved, literal);\n    free(reserved);\n    return 0;\n}\n"
  },
  {
   "name": "文字列の長さを測る",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include <string.h>\n\nint main(void)\n{\n    char place[48] = \"library\";\n    printf(\"length=%zu capacity=%zu\\n\", strlen(place), sizeof(place));\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n#include <string.h>\n\nint main(void)\n{\n    char place[48] = \"library\";\n    printf(\"length=%zu capacity=%zu\\n\", strlen(place), sizeof(place));\n    return 0;\n}\n"
  },
  {
   "name": "書式付き文字列を作る",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    char line[64];\n    snprintf(line, sizeof(line), \"%-8s stock=%03d\", \"pencil\", 27);\n    printf(\"%s\\n\", line);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    char line[64];\n    snprintf(line, sizeof(line), \"%-8s stock=%03d\", \"pencil\", 27);\n    printf(\"%s\\n\", line);\n    return 0;\n}\n"
  },
  {
   "name": "単語と個数を入力する",
   "files": [
    {
     "name": "main.c",
     "code": "#define _CRT_SECURE_NO_WARNINGS\n#include <stdio.h>\n\nint main(void)\n{\n    char item[32];\n    int count;\n    printf(\"品名と個数を空白で区切って入力してください: \");\n    if (scanf(\"%31s %d\", item, &count) != 2) {\n        printf(\"入力形式が違います\\n\");\n        return 1;\n    }\n    printf(\"%s が %d 個\\n\", item, count);\n    return 0;\n}\n"
    }
   ],
   "code": "#define _CRT_SECURE_NO_WARNINGS\n#include <stdio.h>\n\nint main(void)\n{\n    char item[32];\n    int count;\n    printf(\"品名と個数を空白で区切って入力してください: \");\n    if (scanf(\"%31s %d\", item, &count) != 2) {\n        printf(\"入力形式が違います\\n\");\n        return 1;\n    }\n    printf(\"%s が %d 個\\n\", item, count);\n    return 0;\n}\n"
  },
  {
   "name": "数値の並びと文字列を比べる",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include <string.h>\n\nint main(void)\n{\n    char codes[] = {75, 55, 0};\n    char text[] = \"K7\";\n    printf(\"%s / %s / equal=%d\\n\", codes, text, strcmp(codes, text) == 0);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n#include <string.h>\n\nint main(void)\n{\n    char codes[] = {75, 55, 0};\n    char text[] = \"K7\";\n    printf(\"%s / %s / equal=%d\\n\", codes, text, strcmp(codes, text) == 0);\n    return 0;\n}\n"
  },
  {
   "name": "確保した領域の途中から使う",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include <stdlib.h>\n\nint main(void)\n{\n    char *area = calloc(12, sizeof(char));\n    if (area == NULL) {\n        return 1;\n    }\n    char *tail = area + 3;\n    tail[0] = 'O';\n    tail[1] = 'K';\n    tail[2] = '\\0';\n    printf(\"offset text=%s first=%d\\n\", tail, area[0]);\n    free(area);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n#include <stdlib.h>\n\nint main(void)\n{\n    char *area = calloc(12, sizeof(char));\n    if (area == NULL) {\n        return 1;\n    }\n    char *tail = area + 3;\n    tail[0] = 'O';\n    tail[1] = 'K';\n    tail[2] = '\\0';\n    printf(\"offset text=%s first=%d\\n\", tail, area[0]);\n    free(area);\n    return 0;\n}\n"
  }
 ],
 "コマンドライン引数": [
  {
   "name": "引数の個数を表示する",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(int argc, char **argv)\n{\n    (void)argv;\n    printf(\"arguments=%d\\n\", argc);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(int argc, char **argv)\n{\n    (void)argv;\n    printf(\"arguments=%d\\n\", argc);\n    return 0;\n}\n"
  },
  {
   "name": "引数を順に表示する",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(int argc, char **argv)\n{\n    for (int i = 0; i < argc; i++) {\n        printf(\"[%d] %s\\n\", i, argv[i]);\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(int argc, char **argv)\n{\n    for (int i = 0; i < argc; i++) {\n        printf(\"[%d] %s\\n\", i, argv[i]);\n    }\n    return 0;\n}\n"
  }
 ],
 "プログラム設計": [
  {
   "name": "小さな集計プログラムの骨組み",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nenum RecordKind { KIND_BOOK, KIND_CD };\n\nstatic const int DAILY_LIMIT = 8;\n\ntypedef struct {\n    enum RecordKind kind;\n    int count;\n} Record;\n\nstatic int total_count(const Record *records, int size);\n\nint main(void)\n{\n    Record today[] = {{KIND_BOOK, 3}, {KIND_CD, 2}};\n    int total = total_count(today, 2);\n    printf(\"貸出合計 %d / 上限 %d\\n\", total, DAILY_LIMIT);\n    return 0;\n}\n\nstatic int total_count(const Record *records, int size)\n{\n    int sum = 0;\n    for (int i = 0; i < size; i++) {\n        sum += records[i].count;\n    }\n    return sum;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nenum RecordKind { KIND_BOOK, KIND_CD };\n\nstatic const int DAILY_LIMIT = 8;\n\ntypedef struct {\n    enum RecordKind kind;\n    int count;\n} Record;\n\nstatic int total_count(const Record *records, int size);\n\nint main(void)\n{\n    Record today[] = {{KIND_BOOK, 3}, {KIND_CD, 2}};\n    int total = total_count(today, 2);\n    printf(\"貸出合計 %d / 上限 %d\\n\", total, DAILY_LIMIT);\n    return 0;\n}\n\nstatic int total_count(const Record *records, int size)\n{\n    int sum = 0;\n    for (int i = 0; i < size; i++) {\n        sum += records[i].count;\n    }\n    return sum;\n}\n"
  }
 ],
 "プリプロセッサ": [
  {
   "name": "コメントと処理の順序",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    /* 表示はここから */\n    printf(\"ready\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    /* 表示はここから */\n    printf(\"ready\\n\");\n    return 0;\n}\n"
  },
  {
   "name": "定数マクロを使う",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\n#define TAX_RATE 0.08\n\nint main(void)\n{\n    int price = 1450;\n    printf(\"税込み %.0f 円\\n\", price * (1.0 + TAX_RATE));\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\n#define TAX_RATE 0.08\n\nint main(void)\n{\n    int price = 1450;\n    printf(\"税込み %.0f 円\\n\", price * (1.0 + TAX_RATE));\n    return 0;\n}\n"
  },
  {
   "name": "関数形式マクロを使う",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\n#define SQUARE(x) ((x) * (x))\n\nint main(void)\n{\n    printf(\"%d\\n\", SQUARE(4 + 3));\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\n#define SQUARE(x) ((x) * (x))\n\nint main(void)\n{\n    printf(\"%d\\n\", SQUARE(4 + 3));\n    return 0;\n}\n"
  },
  {
   "name": "条件付きコンパイル",
   "files": [
    {
     "name": "main.c",
     "code": "/* ⚠ 注記：#if で数値を比べる書き方は、このツールの実行エンジン（PicoC）では動きません。\n   C としては正しい書き方です（#ifdef / #ifndef はこのツールでも使えます）。 */\n#include <stdio.h>\n\n#define FEATURE_LEVEL 2\n\nint main(void)\n{\n#ifdef FEATURE_LEVEL\n    printf(\"機能レベルが設定されています\\n\");\n#endif\n#if FEATURE_LEVEL >= 3\n    printf(\"拡張表示\\n\");\n#elif FEATURE_LEVEL == 2\n    printf(\"標準表示\\n\");\n#else\n    printf(\"簡易表示\\n\");\n#endif\n    return 0;\n}\n"
    }
   ],
   "code": "/* ⚠ 注記：#if で数値を比べる書き方は、このツールの実行エンジン（PicoC）では動きません。\n   C としては正しい書き方です（#ifdef / #ifndef はこのツールでも使えます）。 */\n#include <stdio.h>\n\n#define FEATURE_LEVEL 2\n\nint main(void)\n{\n#ifdef FEATURE_LEVEL\n    printf(\"機能レベルが設定されています\\n\");\n#endif\n#if FEATURE_LEVEL >= 3\n    printf(\"拡張表示\\n\");\n#elif FEATURE_LEVEL == 2\n    printf(\"標準表示\\n\");\n#else\n    printf(\"簡易表示\\n\");\n#endif\n    return 0;\n}\n"
  }
 ],
 "複数ファイル": [
  {
   "name": "ソースファイルを取り込む",
   "files": [
    {
     "name": "part.c",
     "code": "#include <stdio.h>\n\nvoid show_notice(void)\n{\n    printf(\"受付を開始します\\n\");\n}\n"
    },
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include \"part.c\"\n\nint main(void)\n{\n    show_notice();\n    printf(\"番号札を取ってください\\n\");\n    return 0;\n}\n"
    }
   ]
  },
  {
   "name": "二重取り込みを防ぐ",
   "files": [
    {
     "name": "message.c",
     "code": "/* ⚠ 注記：これは main の無い部品ファイルの例です。このファイルだけでは実行できません。\n   #include \"message.c\" で取り込む側のプログラムから使います。 */\n#include <stdio.h>\n\n#ifndef MESSAGE_C_INCLUDED\n#define MESSAGE_C_INCLUDED\n\nvoid show_message(void)\n{\n    printf(\"点検が終わりました\\n\");\n}\n\n#endif\n"
    }
   ],
   "code": "/* ⚠ 注記：これは main の無い部品ファイルの例です。このファイルだけでは実行できません。\n   #include \"message.c\" で取り込む側のプログラムから使います。 */\n#include <stdio.h>\n\n#ifndef MESSAGE_C_INCLUDED\n#define MESSAGE_C_INCLUDED\n\nvoid show_message(void)\n{\n    printf(\"点検が終わりました\\n\");\n}\n\n#endif\n"
  },
  {
   "name": "ガード付きソースを取り込む",
   "files": [
    {
     "name": "message.c",
     "code": "/* ⚠ 注記：これは main の無い部品ファイルの例です。このファイルだけでは実行できません。\n   #include \"message.c\" で取り込む側のプログラムから使います。 */\n#include <stdio.h>\n\n#ifndef MESSAGE_C_INCLUDED\n#define MESSAGE_C_INCLUDED\n\nvoid show_message(void)\n{\n    printf(\"点検が終わりました\\n\");\n}\n\n#endif\n"
    },
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include \"message.c\"\n#include \"message.c\"\n\nint main(void)\n{\n    show_message();\n    printf(\"次へ進みます\\n\");\n    return 0;\n}\n"
    }
   ]
  },
  {
   "name": "ヘッダーと実装を分ける",
   "files": [
    {
     "name": "helper.h",
     "code": "#ifndef HELPER_H\n#define HELPER_H\n\nvoid print_heading(void);\n\n#endif\n"
    },
    {
     "name": "helper.c",
     "code": "#include <stdio.h>\n#include \"helper.h\"\n\nvoid print_heading(void)\n{\n    printf(\"=== 作業メモ ===\\n\");\n}\n"
    },
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include \"helper.h\"\n\nint main(void)\n{\n    print_heading();\n    printf(\"材料を確認する\\n\");\n    return 0;\n}\n"
    }
   ]
  },
  {
   "name": "別ファイルの関数を使う",
   "files": [
    {
     "name": "notice.h",
     "code": "/* ⚠ 注記：これはヘッダーファイル（宣言だけ）の例です。このファイルだけでは実行できません。 */\n#ifndef NOTICE_H\n#define NOTICE_H\n\nvoid show_notice(void);\n\n#endif\n"
    },
    {
     "name": "notice.c",
     "code": "/* ⚠ 注記：これは宣言（notice.h）と実装（notice.c）の組の例です。main が無いため、\n   この組だけでは実行できません。main のあるファイルから使います。 */\n#include <stdio.h>\n#include \"notice.h\"\n\nvoid show_notice(void)\n{\n    printf(\"掲示板を更新しました\\n\");\n}\n"
    },
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include \"notice.h\"\n\nint main(void)\n{\n    show_notice();\n    printf(\"新しいお知らせがあります\\n\");\n    return 0;\n}\n"
    }
   ]
  }
 ],
 "関数の分割": [
  {
   "name": "補助関数を呼び出す",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nstatic void print_footer(void)\n{\n    printf(\"--- 終わり ---\\n\");\n}\n\nint main(void)\n{\n    printf(\"集計結果を表示します\\n\");\n    print_footer();\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nstatic void print_footer(void)\n{\n    printf(\"--- 終わり ---\\n\");\n}\n\nint main(void)\n{\n    printf(\"集計結果を表示します\\n\");\n    print_footer();\n    return 0;\n}\n"
  }
 ],
 "乱数と分岐": [
  {
   "name": "番号で助言を選ぶ",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include <stdlib.h>\n#include <time.h>\n\nstatic int pick_number(int limit)\n{\n    return rand() % limit + 1;\n}\n\nstatic const char *advice_for(int number)\n{\n    switch (number) {\n    case 1:\n        return \"水筒を持っていきましょう\";\n    case 2:\n        return \"早めに出発しましょう\";\n    case 3:\n        return \"傘を玄関に置きましょう\";\n    default:\n        return \"予定をもう一度見ましょう\";\n    }\n}\n\nint main(void)\n{\n    srand((unsigned)time(NULL));\n    int number = pick_number(3);\n    printf(\"%d: %s\\n\", number, advice_for(number));\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n#include <stdlib.h>\n#include <time.h>\n\nstatic int pick_number(int limit)\n{\n    return rand() % limit + 1;\n}\n\nstatic const char *advice_for(int number)\n{\n    switch (number) {\n    case 1:\n        return \"水筒を持っていきましょう\";\n    case 2:\n        return \"早めに出発しましょう\";\n    case 3:\n        return \"傘を玄関に置きましょう\";\n    default:\n        return \"予定をもう一度見ましょう\";\n    }\n}\n\nint main(void)\n{\n    srand((unsigned)time(NULL));\n    int number = pick_number(3);\n    printf(\"%d: %s\\n\", number, advice_for(number));\n    return 0;\n}\n"
  }
 ],
 "ファイル入出力": [
  {
   "name": "ファイルを開いて確認する",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    FILE *out = fopen(\"garden-note.txt\", \"w\");\n    if (out == NULL) {\n        printf(\"作成できませんでした\\n\");\n        return 1;\n    }\n    fputs(\"水やり完了\\n\", out);\n    fclose(out);\n\n    FILE *in = fopen(\"garden-note.txt\", \"r\");\n    if (in == NULL) {\n        printf(\"開けませんでした\\n\");\n        return 1;\n    }\n    printf(\"ファイルを開けました\\n\");\n    fclose(in);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    FILE *out = fopen(\"garden-note.txt\", \"w\");\n    if (out == NULL) {\n        printf(\"作成できませんでした\\n\");\n        return 1;\n    }\n    fputs(\"水やり完了\\n\", out);\n    fclose(out);\n\n    FILE *in = fopen(\"garden-note.txt\", \"r\");\n    if (in == NULL) {\n        printf(\"開けませんでした\\n\");\n        return 1;\n    }\n    printf(\"ファイルを開けました\\n\");\n    fclose(in);\n    return 0;\n}\n"
  },
  {
   "name": "1文字ずつ書いて読む",
   "files": [
    {
     "name": "main.c",
     "code": "/* ⚠ 注記：size_t という型名は、このツールの実行エンジン（PicoC）では使えません。\n   C としては正しい書き方です。実行したい場合は size_t を int に置き換えてください。 */\n#include <stdio.h>\n#include <string.h>\n\nint main(void)\n{\n    const char *text = \"notebook\";\n    FILE *fp = fopen(\"word.txt\", \"w\");\n    if (fp == NULL) {\n        return 1;\n    }\n    for (size_t i = 0; i < strlen(text); i++) {\n        fputc(text[i], fp);\n    }\n    fclose(fp);\n\n    fp = fopen(\"word.txt\", \"r\");\n    if (fp == NULL) {\n        return 1;\n    }\n    int ch;\n    while ((ch = fgetc(fp)) != EOF) {\n        putchar(ch);\n    }\n    putchar('\\n');\n    fclose(fp);\n    return 0;\n}\n"
    }
   ],
   "code": "/* ⚠ 注記：size_t という型名は、このツールの実行エンジン（PicoC）では使えません。\n   C としては正しい書き方です。実行したい場合は size_t を int に置き換えてください。 */\n#include <stdio.h>\n#include <string.h>\n\nint main(void)\n{\n    const char *text = \"notebook\";\n    FILE *fp = fopen(\"word.txt\", \"w\");\n    if (fp == NULL) {\n        return 1;\n    }\n    for (size_t i = 0; i < strlen(text); i++) {\n        fputc(text[i], fp);\n    }\n    fclose(fp);\n\n    fp = fopen(\"word.txt\", \"r\");\n    if (fp == NULL) {\n        return 1;\n    }\n    int ch;\n    while ((ch = fgetc(fp)) != EOF) {\n        putchar(ch);\n    }\n    putchar('\\n');\n    fclose(fp);\n    return 0;\n}\n"
  },
  {
   "name": "行単位で書いて読む",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    FILE *fp = fopen(\"shopping.txt\", \"w\");\n    if (fp == NULL) {\n        return 1;\n    }\n    fputs(\"卵\\n牛乳\\nほうれん草\\n\", fp);\n    fclose(fp);\n\n    fp = fopen(\"shopping.txt\", \"r\");\n    if (fp == NULL) {\n        return 1;\n    }\n    char line[64];\n    while (fgets(line, sizeof(line), fp) != NULL) {\n        printf(\"- %s\", line);\n    }\n    fclose(fp);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nint main(void)\n{\n    FILE *fp = fopen(\"shopping.txt\", \"w\");\n    if (fp == NULL) {\n        return 1;\n    }\n    fputs(\"卵\\n牛乳\\nほうれん草\\n\", fp);\n    fclose(fp);\n\n    fp = fopen(\"shopping.txt\", \"r\");\n    if (fp == NULL) {\n        return 1;\n    }\n    char line[64];\n    while (fgets(line, sizeof(line), fp) != NULL) {\n        printf(\"- %s\", line);\n    }\n    fclose(fp);\n    return 0;\n}\n"
  },
  {
   "name": "構造体をCSVへ書く",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\ntypedef struct {\n    char name[20];\n    int height_cm;\n    double water_liters;\n} Plant;\n\nint main(void)\n{\n    Plant plants[] = {\n        {\"tomato\", 86, 1.2},\n        {\"basil\", 34, 0.4},\n        {\"pepper\", 57, 0.8}\n    };\n    FILE *fp = fopen(\"plants.csv\", \"w\");\n    if (fp == NULL) {\n        return 1;\n    }\n    for (int i = 0; i < 3; i++) {\n        int written = fprintf(fp, \"%s,%d,%.1f\\n\",\n                              plants[i].name, plants[i].height_cm,\n                              plants[i].water_liters);\n        if (written < 0) {\n            fclose(fp);\n            return 1;\n        }\n        printf(\"%s: %d bytes\\n\", plants[i].name, written);\n    }\n    fclose(fp);\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\ntypedef struct {\n    char name[20];\n    int height_cm;\n    double water_liters;\n} Plant;\n\nint main(void)\n{\n    Plant plants[] = {\n        {\"tomato\", 86, 1.2},\n        {\"basil\", 34, 0.4},\n        {\"pepper\", 57, 0.8}\n    };\n    FILE *fp = fopen(\"plants.csv\", \"w\");\n    if (fp == NULL) {\n        return 1;\n    }\n    for (int i = 0; i < 3; i++) {\n        int written = fprintf(fp, \"%s,%d,%.1f\\n\",\n                              plants[i].name, plants[i].height_cm,\n                              plants[i].water_liters);\n        if (written < 0) {\n            fclose(fp);\n            return 1;\n        }\n        printf(\"%s: %d bytes\\n\", plants[i].name, written);\n    }\n    fclose(fp);\n    return 0;\n}\n"
  },
  {
   "name": "バイト列を保存して読む",
   "files": [
    {
     "name": "main.c",
     "code": "/* ⚠ 注記：size_t という型名は、このツールの実行エンジン（PicoC）では使えません。\n   C としては正しい書き方です。実行したい場合は size_t を int に置き換えてください。 */\n#include <stdio.h>\n#include <string.h>\n\nint main(void)\n{\n    char saved[] = \"blue-42\";\n    char loaded[16] = {0};\n    FILE *fp = fopen(\"label.bin\", \"wb\");\n    if (fp == NULL) {\n        return 1;\n    }\n    fwrite(saved, 1, strlen(saved), fp);\n    fclose(fp);\n\n    fp = fopen(\"label.bin\", \"rb\");\n    if (fp == NULL) {\n        return 1;\n    }\n    size_t count = fread(loaded, 1, sizeof(loaded) - 1, fp);\n    fclose(fp);\n    printf(\"%zu bytes: %s\\n\", count, loaded);\n    return 0;\n}\n"
    }
   ],
   "code": "/* ⚠ 注記：size_t という型名は、このツールの実行エンジン（PicoC）では使えません。\n   C としては正しい書き方です。実行したい場合は size_t を int に置き換えてください。 */\n#include <stdio.h>\n#include <string.h>\n\nint main(void)\n{\n    char saved[] = \"blue-42\";\n    char loaded[16] = {0};\n    FILE *fp = fopen(\"label.bin\", \"wb\");\n    if (fp == NULL) {\n        return 1;\n    }\n    fwrite(saved, 1, strlen(saved), fp);\n    fclose(fp);\n\n    fp = fopen(\"label.bin\", \"rb\");\n    if (fp == NULL) {\n        return 1;\n    }\n    size_t count = fread(loaded, 1, sizeof(loaded) - 1, fp);\n    fclose(fp);\n    printf(\"%zu bytes: %s\\n\", count, loaded);\n    return 0;\n}\n"
  },
  {
   "name": "整数をバイナリで保存する",
   "files": [
    {
     "name": "main.c",
     "code": "/* ⚠ 注記：size_t という型名は、このツールの実行エンジン（PicoC）では使えません。\n   C としては正しい書き方です。実行したい場合は size_t を int に置き換えてください。 */\n#include <stdio.h>\n\nint main(void)\n{\n    int saved = 731;\n    int loaded = 0;\n    FILE *fp = fopen(\"score.bin\", \"wb\");\n    if (fp == NULL) {\n        return 1;\n    }\n    fwrite(&saved, sizeof(saved), 1, fp);\n    fclose(fp);\n\n    fp = fopen(\"score.bin\", \"rb\");\n    if (fp == NULL) {\n        return 1;\n    }\n    size_t count = fread(&loaded, sizeof(loaded), 1, fp);\n    fclose(fp);\n    printf(\"read=%zu value=%d\\n\", count, loaded);\n    return 0;\n}\n"
    }
   ],
   "code": "/* ⚠ 注記：size_t という型名は、このツールの実行エンジン（PicoC）では使えません。\n   C としては正しい書き方です。実行したい場合は size_t を int に置き換えてください。 */\n#include <stdio.h>\n\nint main(void)\n{\n    int saved = 731;\n    int loaded = 0;\n    FILE *fp = fopen(\"score.bin\", \"wb\");\n    if (fp == NULL) {\n        return 1;\n    }\n    fwrite(&saved, sizeof(saved), 1, fp);\n    fclose(fp);\n\n    fp = fopen(\"score.bin\", \"rb\");\n    if (fp == NULL) {\n        return 1;\n    }\n    size_t count = fread(&loaded, sizeof(loaded), 1, fp);\n    fclose(fp);\n    printf(\"read=%zu value=%d\\n\", count, loaded);\n    return 0;\n}\n"
  }
 ],
 "ヘッダーファイル": [
  {
   "name": "関数宣言だけを置く",
   "files": [
    {
     "name": "notice.h",
     "code": "/* ⚠ 注記：これはヘッダーファイル（宣言だけ）の例です。このファイルだけでは実行できません。 */\n#ifndef NOTICE_H\n#define NOTICE_H\n\nvoid show_notice(void);\n\n#endif\n"
    }
   ],
   "code": "/* ⚠ 注記：これはヘッダーファイル（宣言だけ）の例です。このファイルだけでは実行できません。 */\n#ifndef NOTICE_H\n#define NOTICE_H\n\nvoid show_notice(void);\n\n#endif\n"
  },
  {
   "name": "宣言と実装をそろえる",
   "files": [
    {
     "name": "notice.h",
     "code": "/* ⚠ 注記：これはヘッダーファイル（宣言だけ）の例です。このファイルだけでは実行できません。 */\n#ifndef NOTICE_H\n#define NOTICE_H\n\nvoid show_notice(void);\n\n#endif\n"
    },
    {
     "name": "notice.c",
     "code": "/* ⚠ 注記：これは宣言（notice.h）と実装（notice.c）の組の例です。main が無いため、\n   この組だけでは実行できません。main のあるファイルから使います。 */\n#include <stdio.h>\n#include \"notice.h\"\n\nvoid show_notice(void)\n{\n    printf(\"掲示板を更新しました\\n\");\n}\n"
    }
   ]
  }
 ],
 "シェルスクリプト": [
  {
   "name": "作業場所と日時を確認する",
   "files": [
    {
     "name": "check.sh",
     "code": "pwd\ndate\nls\n"
    },
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nint main(void)\n{\n    printf(\"確認用プログラムです\\n\");\n    return 0;\n}\n"
    }
   ]
  },
  {
   "name": "コンパイル手順をまとめる",
   "files": [
    {
     "name": "notice.h",
     "code": "/* ⚠ 注記：これはヘッダーファイル（宣言だけ）の例です。このファイルだけでは実行できません。 */\n#ifndef NOTICE_H\n#define NOTICE_H\n\nvoid show_notice(void);\n\n#endif\n"
    },
    {
     "name": "notice.c",
     "code": "/* ⚠ 注記：これは宣言（notice.h）と実装（notice.c）の組の例です。main が無いため、\n   この組だけでは実行できません。main のあるファイルから使います。 */\n#include <stdio.h>\n#include \"notice.h\"\n\nvoid show_notice(void)\n{\n    printf(\"掲示板を更新しました\\n\");\n}\n"
    },
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include \"notice.h\"\n\nint main(void)\n{\n    show_notice();\n    printf(\"新しいお知らせがあります\\n\");\n    return 0;\n}\n"
    },
    {
     "name": "build.sh",
     "code": "gcc -c -o notice.o notice.c\ngcc -c -o main.o main.c\ngcc -o notice_board notice.o main.o\n"
    }
   ]
  },
  {
   "name": "実行できるビルド用スクリプト",
   "files": [
    {
     "name": "notice.h",
     "code": "/* ⚠ 注記：これはヘッダーファイル（宣言だけ）の例です。このファイルだけでは実行できません。 */\n#ifndef NOTICE_H\n#define NOTICE_H\n\nvoid show_notice(void);\n\n#endif\n"
    },
    {
     "name": "notice.c",
     "code": "#include <stdio.h>\n#include \"notice.h\"\n\nvoid show_notice(void)\n{\n    printf(\"点検票を用意しました\\n\");\n}\n"
    },
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include \"notice.h\"\n\nint main(void)\n{\n    show_notice();\n    printf(\"記入を始めてください\\n\");\n    return 0;\n}\n"
    },
    {
     "name": "build.sh",
     "code": "#!/bin/sh\nset -e\ngcc -c -o notice.o notice.c\ngcc -c -o main.o main.c\ngcc -o notice_board notice.o main.o\n"
    }
   ]
  }
 ],
 "Makefile": [
  {
   "name": "依存関係を書く",
   "files": [
    {
     "name": "notice.h",
     "code": "/* ⚠ 注記：これはヘッダーファイル（宣言だけ）の例です。このファイルだけでは実行できません。 */\n#ifndef NOTICE_H\n#define NOTICE_H\n\nvoid show_notice(void);\n\n#endif\n"
    },
    {
     "name": "notice.c",
     "code": "/* ⚠ 注記：これは宣言（notice.h）と実装（notice.c）の組の例です。main が無いため、\n   この組だけでは実行できません。main のあるファイルから使います。 */\n#include <stdio.h>\n#include \"notice.h\"\n\nvoid show_notice(void)\n{\n    printf(\"掲示板を更新しました\\n\");\n}\n"
    },
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include \"notice.h\"\n\nint main(void)\n{\n    show_notice();\n    printf(\"新しいお知らせがあります\\n\");\n    return 0;\n}\n"
    },
    {
     "name": "Makefile",
     "code": "notice_board: notice.o main.o\n\tgcc -o notice_board notice.o main.o\n\nnotice.o: notice.c notice.h\n\tgcc -c -o notice.o notice.c\n\nmain.o: main.c notice.h\n\tgcc -c -o main.o main.c\n"
    }
   ]
  },
  {
   "name": "生成物を消すルール",
   "files": [
    {
     "name": "notice.h",
     "code": "/* ⚠ 注記：これはヘッダーファイル（宣言だけ）の例です。このファイルだけでは実行できません。 */\n#ifndef NOTICE_H\n#define NOTICE_H\n\nvoid show_notice(void);\n\n#endif\n"
    },
    {
     "name": "notice.c",
     "code": "/* ⚠ 注記：これは宣言（notice.h）と実装（notice.c）の組の例です。main が無いため、\n   この組だけでは実行できません。main のあるファイルから使います。 */\n#include <stdio.h>\n#include \"notice.h\"\n\nvoid show_notice(void)\n{\n    printf(\"掲示板を更新しました\\n\");\n}\n"
    },
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include \"notice.h\"\n\nint main(void)\n{\n    show_notice();\n    printf(\"新しいお知らせがあります\\n\");\n    return 0;\n}\n"
    },
    {
     "name": "Makefile",
     "code": "notice_board: notice.o main.o\n\tgcc -o notice_board notice.o main.o\n\nnotice.o: notice.c notice.h\n\tgcc -c -o notice.o notice.c\n\nmain.o: main.c notice.h\n\tgcc -c -o main.o main.c\n\n.PHONY: clean\nclean:\n\trm -f notice_board notice.o main.o\n"
    }
   ]
  },
  {
   "name": "変数で名前をまとめる",
   "files": [
    {
     "name": "notice.h",
     "code": "/* ⚠ 注記：これはヘッダーファイル（宣言だけ）の例です。このファイルだけでは実行できません。 */\n#ifndef NOTICE_H\n#define NOTICE_H\n\nvoid show_notice(void);\n\n#endif\n"
    },
    {
     "name": "notice.c",
     "code": "/* ⚠ 注記：これは宣言（notice.h）と実装（notice.c）の組の例です。main が無いため、\n   この組だけでは実行できません。main のあるファイルから使います。 */\n#include <stdio.h>\n#include \"notice.h\"\n\nvoid show_notice(void)\n{\n    printf(\"掲示板を更新しました\\n\");\n}\n"
    },
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include \"notice.h\"\n\nint main(void)\n{\n    show_notice();\n    printf(\"新しいお知らせがあります\\n\");\n    return 0;\n}\n"
    },
    {
     "name": "Makefile",
     "code": "CC = gcc\nPROGRAM = notice_board\nOBJECTS = notice.o main.o\n\n$(PROGRAM): $(OBJECTS)\n\t$(CC) -o $(PROGRAM) $(OBJECTS)\n\nnotice.o: notice.c notice.h\n\t$(CC) -c -o notice.o notice.c\n\nmain.o: main.c notice.h\n\t$(CC) -c -o main.o main.c\n\n.PHONY: clean\nclean:\n\trm -f $(PROGRAM) $(OBJECTS)\n"
    }
   ]
  },
  {
   "name": "自動変数を使う",
   "files": [
    {
     "name": "notice.h",
     "code": "/* ⚠ 注記：これはヘッダーファイル（宣言だけ）の例です。このファイルだけでは実行できません。 */\n#ifndef NOTICE_H\n#define NOTICE_H\n\nvoid show_notice(void);\n\n#endif\n"
    },
    {
     "name": "notice.c",
     "code": "/* ⚠ 注記：これは宣言（notice.h）と実装（notice.c）の組の例です。main が無いため、\n   この組だけでは実行できません。main のあるファイルから使います。 */\n#include <stdio.h>\n#include \"notice.h\"\n\nvoid show_notice(void)\n{\n    printf(\"掲示板を更新しました\\n\");\n}\n"
    },
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include \"notice.h\"\n\nint main(void)\n{\n    show_notice();\n    printf(\"新しいお知らせがあります\\n\");\n    return 0;\n}\n"
    },
    {
     "name": "Makefile",
     "code": "CC = gcc\nPROGRAM = notice_board\nOBJECTS = notice.o main.o\n\n$(PROGRAM): $(OBJECTS)\n\t$(CC) -o $@ $^\n\nnotice.o: notice.c notice.h\n\t$(CC) -c -o $@ $<\n\nmain.o: main.c notice.h\n\t$(CC) -c -o $@ $<\n\n.PHONY: clean\nclean:\n\trm -f $(PROGRAM) $(OBJECTS)\n"
    }
   ]
  },
  {
   "name": "サフィックスルールを使う",
   "files": [
    {
     "name": "notice.h",
     "code": "/* ⚠ 注記：これはヘッダーファイル（宣言だけ）の例です。このファイルだけでは実行できません。 */\n#ifndef NOTICE_H\n#define NOTICE_H\n\nvoid show_notice(void);\n\n#endif\n"
    },
    {
     "name": "notice.c",
     "code": "/* ⚠ 注記：これは宣言（notice.h）と実装（notice.c）の組の例です。main が無いため、\n   この組だけでは実行できません。main のあるファイルから使います。 */\n#include <stdio.h>\n#include \"notice.h\"\n\nvoid show_notice(void)\n{\n    printf(\"掲示板を更新しました\\n\");\n}\n"
    },
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include \"notice.h\"\n\nint main(void)\n{\n    show_notice();\n    printf(\"新しいお知らせがあります\\n\");\n    return 0;\n}\n"
    },
    {
     "name": "Makefile",
     "code": "CC = gcc\nPROGRAM = notice_board\nOBJECTS = notice.o main.o\n\n$(PROGRAM): $(OBJECTS)\n\t$(CC) -o $@ $^\n\n.c.o:\n\t$(CC) -c -o $@ $<\n\n.PHONY: clean\nclean:\n\trm -f $(PROGRAM) $(OBJECTS)\n"
    }
   ]
  },
  {
   "name": "テストと文書生成のターゲット",
   "files": [
    {
     "name": "calc.h",
     "code": "#ifndef CALC_H\n#define CALC_H\n\nint add_points(int current, int gained);\n\n#endif\n"
    },
    {
     "name": "calc.c",
     "code": "#include \"calc.h\"\n\nint add_points(int current, int gained)\n{\n    return current + gained;\n}\n"
    },
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n#include \"calc.h\"\n\nint main(void)\n{\n    printf(\"合計 %d 点\\n\", add_points(40, 15));\n    return 0;\n}\n"
    },
    {
     "name": "test_calc.c",
     "code": "#include <stdio.h>\n#include \"calc.h\"\n\nint main(void)\n{\n    if (add_points(40, 15) != 55) {\n        printf(\"失敗\\n\");\n        return 1;\n    }\n    printf(\"成功\\n\");\n    return 0;\n}\n"
    },
    {
     "name": "Makefile",
     "code": "CC = gcc\nPROGRAM = score_board\nOBJECTS = calc.o main.o\nTEST_OBJECTS = calc.o test_calc.o\n\n$(PROGRAM): $(OBJECTS)\n\t$(CC) -o $@ $^\n\ntest_score: $(TEST_OBJECTS)\n\t$(CC) -o $@ $^\n\n.c.o:\n\t$(CC) -c -o $@ $<\n\n.PHONY: test\ntest: test_score\n\t./test_score\n\n.PHONY: doc\ndoc:\n\tdoxygen\n\n.PHONY: clean\nclean:\n\trm -f $(PROGRAM) test_score $(OBJECTS) test_calc.o\n\n.PHONY: all\nall: clean $(PROGRAM) test\n"
    }
   ]
  }
 ],
 "ドキュメントコメント": [
  {
   "name": "関数の説明を書く",
   "files": [
    {
     "name": "area.c",
     "code": "#include <stdio.h>\n\n/**\n * @file area.c\n * @brief 長方形の面積を求める小さな例\n */\n\n/**\n * @brief 幅と高さから面積を計算する\n * @param width 幅\n * @param height 高さ\n * @return 面積\n */\nint rectangle_area(int width, int height)\n{\n    return width * height;\n}\n\nint main(void)\n{\n    printf(\"面積は %d です\\n\", rectangle_area(7, 5));\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\n/**\n * @file area.c\n * @brief 長方形の面積を求める小さな例\n */\n\n/**\n * @brief 幅と高さから面積を計算する\n * @param width 幅\n * @param height 高さ\n * @return 面積\n */\nint rectangle_area(int width, int height)\n{\n    return width * height;\n}\n\nint main(void)\n{\n    printf(\"面積は %d です\\n\", rectangle_area(7, 5));\n    return 0;\n}\n"
  }
 ],
 "デバッグ": [
  {
   "name": "平均の計算ミスを見つける（エラーを探す）",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nstatic double average3(int a, int b, int c)\n{\n    return (a + b + c) / 2.0;\n}\n\nint main(void)\n{\n    printf(\"平均は %.1f です\\n\", average3(10, 20, 30));\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nstatic double average3(int a, int b, int c)\n{\n    return (a + b + c) / 2.0;\n}\n\nint main(void)\n{\n    printf(\"平均は %.1f です\\n\", average3(10, 20, 30));\n    return 0;\n}\n"
  },
  {
   "name": "assertで前提を確認する",
   "files": [
    {
     "name": "main.c",
     "code": "/* ⚠ 注記：assert.h は、このツールの実行エンジン（PicoC）には入っていないため実行できません。\n   C としては正しい書き方で、普通のコンパイラ（gcc など）ではそのまま動きます。 */\n#include <assert.h>\n#include <stdio.h>\n\nint main(void)\n{\n    int quotient = 17 / 5;\n    int remainder = 17 % 5;\n    assert(quotient == 3);\n    assert(remainder == 2);\n    printf(\"商 %d、余り %d\\n\", quotient, remainder);\n    return 0;\n}\n"
    }
   ],
   "code": "/* ⚠ 注記：assert.h は、このツールの実行エンジン（PicoC）には入っていないため実行できません。\n   C としては正しい書き方で、普通のコンパイラ（gcc など）ではそのまま動きます。 */\n#include <assert.h>\n#include <stdio.h>\n\nint main(void)\n{\n    int quotient = 17 / 5;\n    int remainder = 17 % 5;\n    assert(quotient == 3);\n    assert(remainder == 2);\n    printf(\"商 %d、余り %d\\n\", quotient, remainder);\n    return 0;\n}\n"
  }
 ],
 "デバッグとテスト": [
  {
   "name": "テストで計算ミスを見つける（エラーを探す）",
   "files": [
    {
     "name": "score.c",
     "code": "int add_points(int current, int gained)\n{\n    return current - gained;\n}\n"
    },
    {
     "name": "test_score.c",
     "code": "#include <stdio.h>\n#include \"score.c\"\n\nint main(void)\n{\n    if (add_points(40, 15) != 55) {\n        printf(\"失敗: 40 + 15 は 55 ではありませんでした\\n\");\n        return 1;\n    }\n    printf(\"成功\\n\");\n    return 0;\n}\n"
    }
   ]
  }
 ],
 "外部ライブラリ": [
  {
   "name": "SQLiteへ1件登録する",
   "files": [
    {
     "name": "main.c",
     "code": "/* ⚠ 注記：SQLite は外部ライブラリのため、このツールでは実行できません。\n   自分のパソコンで動かすには SQLite の開発用ライブラリを入れて、\n   gcc main.c -lsqlite3 のようにリンクする必要があります。 */\n#include <sqlite3.h>\n#include <stdio.h>\n\nint main(void)\n{\n    sqlite3 *db = NULL;\n    char *error = NULL;\n    if (sqlite3_open(\"garden.db\", &db) != SQLITE_OK) {\n        printf(\"データベースを開けません\\n\");\n        sqlite3_close(db);\n        return 1;\n    }\n    const char *sql =\n        \"CREATE TABLE IF NOT EXISTS plants(code TEXT, name TEXT);\"\n        \"INSERT INTO plants VALUES('P-204', 'mint');\";\n    if (sqlite3_exec(db, sql, NULL, NULL, &error) != SQLITE_OK) {\n        printf(\"SQLエラー: %s\\n\", error);\n        sqlite3_free(error);\n        sqlite3_close(db);\n        return 1;\n    }\n    sqlite3_close(db);\n    printf(\"登録しました\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "/* ⚠ 注記：SQLite は外部ライブラリのため、このツールでは実行できません。\n   自分のパソコンで動かすには SQLite の開発用ライブラリを入れて、\n   gcc main.c -lsqlite3 のようにリンクする必要があります。 */\n#include <sqlite3.h>\n#include <stdio.h>\n\nint main(void)\n{\n    sqlite3 *db = NULL;\n    char *error = NULL;\n    if (sqlite3_open(\"garden.db\", &db) != SQLITE_OK) {\n        printf(\"データベースを開けません\\n\");\n        sqlite3_close(db);\n        return 1;\n    }\n    const char *sql =\n        \"CREATE TABLE IF NOT EXISTS plants(code TEXT, name TEXT);\"\n        \"INSERT INTO plants VALUES('P-204', 'mint');\";\n    if (sqlite3_exec(db, sql, NULL, NULL, &error) != SQLITE_OK) {\n        printf(\"SQLエラー: %s\\n\", error);\n        sqlite3_free(error);\n        sqlite3_close(db);\n        return 1;\n    }\n    sqlite3_close(db);\n    printf(\"登録しました\\n\");\n    return 0;\n}\n"
  },
  {
   "name": "GTKでボタンの回数を数える",
   "files": [
    {
     "name": "main.c",
     "code": "/* ⚠ 注記：GTK は外部ライブラリのため、このツールでは実行できません。\n   自分のパソコンで動かすには GTK の開発用ライブラリを入れて、\n   gcc main.c $(pkg-config --cflags --libs gtk+-3.0) のようにリンクする必要があります。 */\n#include <gtk/gtk.h>\n\nstatic int press_count = 0;\n\nstatic void on_button_clicked(GtkButton *button, gpointer label)\n{\n    press_count++;\n    char text[64];\n    g_snprintf(text, sizeof(text), \"%d 回押しました\", press_count);\n    gtk_label_set_text(GTK_LABEL(label), text);\n    (void)button;\n}\n\nint main(int argc, char **argv)\n{\n    gtk_init(&argc, &argv);\n    GtkWidget *window = gtk_window_new(GTK_WINDOW_TOPLEVEL);\n    GtkWidget *box = gtk_box_new(GTK_ORIENTATION_VERTICAL, 8);\n    GtkWidget *label = gtk_label_new(\"まだ押していません\");\n    GtkWidget *button = gtk_button_new_with_label(\"数える\");\n\n    gtk_window_set_title(GTK_WINDOW(window), \"回数カウンター\");\n    gtk_window_set_default_size(GTK_WINDOW(window), 260, 140);\n    g_signal_connect(window, \"destroy\", G_CALLBACK(gtk_main_quit), NULL);\n    g_signal_connect(button, \"clicked\", G_CALLBACK(on_button_clicked), label);\n    gtk_box_pack_start(GTK_BOX(box), label, TRUE, TRUE, 0);\n    gtk_box_pack_start(GTK_BOX(box), button, FALSE, FALSE, 0);\n    gtk_container_add(GTK_CONTAINER(window), box);\n    gtk_widget_show_all(window);\n    gtk_main();\n    return 0;\n}\n"
    }
   ],
   "code": "/* ⚠ 注記：GTK は外部ライブラリのため、このツールでは実行できません。\n   自分のパソコンで動かすには GTK の開発用ライブラリを入れて、\n   gcc main.c $(pkg-config --cflags --libs gtk+-3.0) のようにリンクする必要があります。 */\n#include <gtk/gtk.h>\n\nstatic int press_count = 0;\n\nstatic void on_button_clicked(GtkButton *button, gpointer label)\n{\n    press_count++;\n    char text[64];\n    g_snprintf(text, sizeof(text), \"%d 回押しました\", press_count);\n    gtk_label_set_text(GTK_LABEL(label), text);\n    (void)button;\n}\n\nint main(int argc, char **argv)\n{\n    gtk_init(&argc, &argv);\n    GtkWidget *window = gtk_window_new(GTK_WINDOW_TOPLEVEL);\n    GtkWidget *box = gtk_box_new(GTK_ORIENTATION_VERTICAL, 8);\n    GtkWidget *label = gtk_label_new(\"まだ押していません\");\n    GtkWidget *button = gtk_button_new_with_label(\"数える\");\n\n    gtk_window_set_title(GTK_WINDOW(window), \"回数カウンター\");\n    gtk_window_set_default_size(GTK_WINDOW(window), 260, 140);\n    g_signal_connect(window, \"destroy\", G_CALLBACK(gtk_main_quit), NULL);\n    g_signal_connect(button, \"clicked\", G_CALLBACK(on_button_clicked), label);\n    gtk_box_pack_start(GTK_BOX(box), label, TRUE, TRUE, 0);\n    gtk_box_pack_start(GTK_BOX(box), button, FALSE, FALSE, 0);\n    gtk_container_add(GTK_CONTAINER(window), box);\n    gtk_widget_show_all(window);\n    gtk_main();\n    return 0;\n}\n"
  },
  {
   "name": "libcurlでページを取得する",
   "files": [
    {
     "name": "main.c",
     "code": "/* ⚠ 注記：libcurl は外部ライブラリのため、このツールでは実行できません。\n   自分のパソコンで動かすには libcurl の開発用ライブラリを入れて、\n   gcc main.c -lcurl のようにリンクする必要があります。 */\n#include <curl/curl.h>\n#include <stdio.h>\n\nint main(void)\n{\n    CURL *curl = curl_easy_init();\n    if (curl == NULL) {\n        return 1;\n    }\n    curl_easy_setopt(curl, CURLOPT_URL, \"https://example.org/\");\n    curl_easy_setopt(curl, CURLOPT_FOLLOWLOCATION, 1L);\n    curl_easy_setopt(curl, CURLOPT_TIMEOUT, 15L);\n    CURLcode result = curl_easy_perform(curl);\n    if (result != CURLE_OK) {\n        fprintf(stderr, \"取得できません: %s\\n\", curl_easy_strerror(result));\n        curl_easy_cleanup(curl);\n        return 1;\n    }\n    curl_easy_cleanup(curl);\n    return 0;\n}\n"
    }
   ],
   "code": "/* ⚠ 注記：libcurl は外部ライブラリのため、このツールでは実行できません。\n   自分のパソコンで動かすには libcurl の開発用ライブラリを入れて、\n   gcc main.c -lcurl のようにリンクする必要があります。 */\n#include <curl/curl.h>\n#include <stdio.h>\n\nint main(void)\n{\n    CURL *curl = curl_easy_init();\n    if (curl == NULL) {\n        return 1;\n    }\n    curl_easy_setopt(curl, CURLOPT_URL, \"https://example.org/\");\n    curl_easy_setopt(curl, CURLOPT_FOLLOWLOCATION, 1L);\n    curl_easy_setopt(curl, CURLOPT_TIMEOUT, 15L);\n    CURLcode result = curl_easy_perform(curl);\n    if (result != CURLE_OK) {\n        fprintf(stderr, \"取得できません: %s\\n\", curl_easy_strerror(result));\n        curl_easy_cleanup(curl);\n        return 1;\n    }\n    curl_easy_cleanup(curl);\n    return 0;\n}\n"
  },
  {
   "name": "現在時刻をHTMLで出す",
   "files": [
    {
     "name": "main.c",
     "code": "/* ⚠ 注記：このツールの実行エンジン（PicoC）では localtime が日時を返さないため、\n   「時刻を取得できません」と表示されます。C としては正しい書き方です。 */\n#include <stdio.h>\n#include <time.h>\n\nint main(void)\n{\n    time_t now = time(NULL);\n    struct tm *local = localtime(&now);\n    char stamp[64] = \"時刻を取得できません\";\n    if (local != NULL) {\n        strftime(stamp, sizeof(stamp), \"%Y-%m-%d %H:%M:%S\", local);\n    }\n    printf(\"Content-Type: text/html; charset=UTF-8\\n\\n\");\n    printf(\"<!DOCTYPE html>\\n<html lang=\\\"ja\\\">\\n<body>\\n\");\n    printf(\"<p>現在の時刻: %s</p>\\n\", stamp);\n    printf(\"</body>\\n</html>\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "/* ⚠ 注記：このツールの実行エンジン（PicoC）では localtime が日時を返さないため、\n   「時刻を取得できません」と表示されます。C としては正しい書き方です。 */\n#include <stdio.h>\n#include <time.h>\n\nint main(void)\n{\n    time_t now = time(NULL);\n    struct tm *local = localtime(&now);\n    char stamp[64] = \"時刻を取得できません\";\n    if (local != NULL) {\n        strftime(stamp, sizeof(stamp), \"%Y-%m-%d %H:%M:%S\", local);\n    }\n    printf(\"Content-Type: text/html; charset=UTF-8\\n\\n\");\n    printf(\"<!DOCTYPE html>\\n<html lang=\\\"ja\\\">\\n<body>\\n\");\n    printf(\"<p>現在の時刻: %s</p>\\n\", stamp);\n    printf(\"</body>\\n</html>\\n\");\n    return 0;\n}\n"
  }
 ],
 "ビット演算": [
  {
   "name": "状態フラグを操作する",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nenum DeviceFlag {\n    FLAG_POWER = 1,\n    FLAG_CHARGING = 2,\n    FLAG_ALERT = 4,\n    FLAG_LOCKED = 8\n};\n\ntypedef struct {\n    int battery;\n    unsigned int flags;\n} Device;\n\nint main(void)\n{\n    Device lamp = {72, 0};\n    lamp.flags |= FLAG_POWER;\n    lamp.flags |= FLAG_CHARGING;\n    lamp.flags &= ~FLAG_ALERT;\n    if (lamp.flags & FLAG_CHARGING) {\n        lamp.battery += 5;\n    }\n    if (lamp.flags & (FLAG_ALERT | FLAG_LOCKED)) {\n        printf(\"確認が必要です\\n\");\n    } else {\n        printf(\"通常運転中、電池 %d%%\\n\", lamp.battery);\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nenum DeviceFlag {\n    FLAG_POWER = 1,\n    FLAG_CHARGING = 2,\n    FLAG_ALERT = 4,\n    FLAG_LOCKED = 8\n};\n\ntypedef struct {\n    int battery;\n    unsigned int flags;\n} Device;\n\nint main(void)\n{\n    Device lamp = {72, 0};\n    lamp.flags |= FLAG_POWER;\n    lamp.flags |= FLAG_CHARGING;\n    lamp.flags &= ~FLAG_ALERT;\n    if (lamp.flags & FLAG_CHARGING) {\n        lamp.battery += 5;\n    }\n    if (lamp.flags & (FLAG_ALERT | FLAG_LOCKED)) {\n        printf(\"確認が必要です\\n\");\n    } else {\n        printf(\"通常運転中、電池 %d%%\\n\", lamp.battery);\n    }\n    return 0;\n}\n"
  }
 ],
 "関数ポインタ": [
  {
   "name": "関数のアドレスを表示する",
   "files": [
    {
     "name": "main.c",
     "code": "/* ⚠ 注記：関数のアドレスを void* に入れる書き方は、このツールの実行エンジン（PicoC）では動きません。\n   環境依存の書き方で、普通のコンパイラでは動く場合があります。 */\n#include <stdio.h>\n\nint main(void)\n{\n    void *address = (void *)main;\n    printf(\"main のアドレス: %p\\n\", address);\n    return 0;\n}\n"
    }
   ],
   "code": "/* ⚠ 注記：関数のアドレスを void* に入れる書き方は、このツールの実行エンジン（PicoC）では動きません。\n   環境依存の書き方で、普通のコンパイラでは動く場合があります。 */\n#include <stdio.h>\n\nint main(void)\n{\n    void *address = (void *)main;\n    printf(\"main のアドレス: %p\\n\", address);\n    return 0;\n}\n"
  },
  {
   "name": "関数ポインタから呼び出す",
   "files": [
    {
     "name": "main.c",
     "code": "/* ⚠ 注記：関数ポインタの宣言は、このツールの実行エンジン（PicoC）では動きません。\n   C としては正しい書き方で、普通のコンパイラ（gcc など）ではそのまま動きます。 */\n#include <stdio.h>\n\nstatic double ratio(int part, int whole)\n{\n    return (double)part / whole;\n}\n\nint main(void)\n{\n    double (*calculate)(int, int) = ratio;\n    printf(\"割合は %.2f です\\n\", calculate(7, 8));\n    return 0;\n}\n"
    }
   ],
   "code": "/* ⚠ 注記：関数ポインタの宣言は、このツールの実行エンジン（PicoC）では動きません。\n   C としては正しい書き方で、普通のコンパイラ（gcc など）ではそのまま動きます。 */\n#include <stdio.h>\n\nstatic double ratio(int part, int whole)\n{\n    return (double)part / whole;\n}\n\nint main(void)\n{\n    double (*calculate)(int, int) = ratio;\n    printf(\"割合は %.2f です\\n\", calculate(7, 8));\n    return 0;\n}\n"
  }
 ],
 "時刻": [
  {
   "name": "timeの戻り値を表示する",
   "files": [
    {
     "name": "main.c",
     "code": "/* ⚠ 注記：long long は、このツールの実行エンジン（PicoC）では使えません。\n   C としては正しい書き方です。実行したい場合は long に置き換えてください。 */\n#include <stdio.h>\n#include <time.h>\n\nint main(void)\n{\n    time_t now = time(NULL);\n    printf(\"time の値: %lld\\n\", (long long)now);\n    return 0;\n}\n"
    }
   ],
   "code": "/* ⚠ 注記：long long は、このツールの実行エンジン（PicoC）では使えません。\n   C としては正しい書き方です。実行したい場合は long に置き換えてください。 */\n#include <stdio.h>\n#include <time.h>\n\nint main(void)\n{\n    time_t now = time(NULL);\n    printf(\"time の値: %lld\\n\", (long long)now);\n    return 0;\n}\n"
  },
  {
   "name": "日時を読みやすく表示する",
   "files": [
    {
     "name": "main.c",
     "code": "/* ⚠ 注記：このツールの実行エンジン（PicoC）では localtime が日時を返さないため、\n   このサンプルは表示されずに終了します。C としては正しい書き方です。 */\n#include <stdio.h>\n#include <time.h>\n\nint main(void)\n{\n    const char *weekdays[] = {\"日\", \"月\", \"火\", \"水\", \"木\", \"金\", \"土\"};\n    time_t now = time(NULL);\n    struct tm *local = localtime(&now);\n    if (local == NULL) {\n        return 1;\n    }\n    printf(\"%04d/%02d/%02d (%s) %02d:%02d:%02d\\n\",\n           local->tm_year + 1900, local->tm_mon + 1, local->tm_mday,\n           weekdays[local->tm_wday], local->tm_hour, local->tm_min,\n           local->tm_sec);\n    return 0;\n}\n"
    }
   ],
   "code": "/* ⚠ 注記：このツールの実行エンジン（PicoC）では localtime が日時を返さないため、\n   このサンプルは表示されずに終了します。C としては正しい書き方です。 */\n#include <stdio.h>\n#include <time.h>\n\nint main(void)\n{\n    const char *weekdays[] = {\"日\", \"月\", \"火\", \"水\", \"木\", \"金\", \"土\"};\n    time_t now = time(NULL);\n    struct tm *local = localtime(&now);\n    if (local == NULL) {\n        return 1;\n    }\n    printf(\"%04d/%02d/%02d (%s) %02d:%02d:%02d\\n\",\n           local->tm_year + 1900, local->tm_mon + 1, local->tm_mday,\n           weekdays[local->tm_wday], local->tm_hour, local->tm_min,\n           local->tm_sec);\n    return 0;\n}\n"
  }
 ],
 "static": [
  {
   "name": "静的ローカル変数の保持",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nstatic int temporary_count(void)\n{\n    int value = 10;\n    return ++value;\n}\n\nstatic int remembered_count(void)\n{\n    static int value = 10;\n    return ++value;\n}\n\nint main(void)\n{\n    for (int i = 0; i < 3; i++) {\n        printf(\"%d回目: 通常 %d / static %d\\n\", i + 1,\n               temporary_count(), remembered_count());\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nstatic int temporary_count(void)\n{\n    int value = 10;\n    return ++value;\n}\n\nstatic int remembered_count(void)\n{\n    static int value = 10;\n    return ++value;\n}\n\nint main(void)\n{\n    for (int i = 0; i < 3; i++) {\n        printf(\"%d回目: 通常 %d / static %d\\n\", i + 1,\n               temporary_count(), remembered_count());\n    }\n    return 0;\n}\n"
  }
 ],
 "staticとリンケージ": [
  {
   "name": "ファイル内だけの関数",
   "files": [
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nstatic int add_tax(int price)\n{\n    return price + price / 10;\n}\n\nint main(void)\n{\n    printf(\"税込み %d 円\\n\", add_tax(1280));\n    return 0;\n}\n"
    }
   ],
   "code": "#include <stdio.h>\n\nstatic int add_tax(int price)\n{\n    return price + price / 10;\n}\n\nint main(void)\n{\n    printf(\"税込み %d 円\\n\", add_tax(1280));\n    return 0;\n}\n"
  },
  {
   "name": "外部リンケージの変数を定義する",
   "files": [
    {
     "name": "shared.c",
     "code": "/* ⚠ 注記：これは main の無い部品ファイルの例です。このファイルだけでは実行できません。\n   「externで別ファイルの変数を使う」のサンプルと組で見てください。 */\nint shared_total;\n\nvoid store_total(int first, int second)\n{\n    shared_total = first + second;\n}\n"
    }
   ],
   "code": "/* ⚠ 注記：これは main の無い部品ファイルの例です。このファイルだけでは実行できません。\n   「externで別ファイルの変数を使う」のサンプルと組で見てください。 */\nint shared_total;\n\nvoid store_total(int first, int second)\n{\n    shared_total = first + second;\n}\n"
  },
  {
   "name": "externで別ファイルの変数を使う",
   "files": [
    {
     "name": "shared.c",
     "code": "/* ⚠ 注記：これは main の無い部品ファイルの例です。このファイルだけでは実行できません。\n   「externで別ファイルの変数を使う」のサンプルと組で見てください。 */\nint shared_total;\n\nvoid store_total(int first, int second)\n{\n    shared_total = first + second;\n}\n"
    },
    {
     "name": "main.c",
     "code": "#include <stdio.h>\n\nextern int shared_total;\nvoid store_total(int first, int second);\n\nint main(void)\n{\n    store_total(26, 17);\n    printf(\"合計は %d です\\n\", shared_total);\n    return 0;\n}\n"
    }
   ]
  },
  {
   "name": "static inline関数",
   "files": [
    {
     "name": "main.c",
     "code": "/* ⚠ 注記：inline 関数は、このツールの実行エンジン（PicoC）では使えません。\n   C としては正しい書き方です。実行したい場合は inline を外してください。 */\n#include <stdio.h>\n\nstatic inline int triple(int value)\n{\n    return value * 3;\n}\n\nint main(void)\n{\n    printf(\"%d\\n\", triple(14));\n    return 0;\n}\n"
    }
   ],
   "code": "/* ⚠ 注記：inline 関数は、このツールの実行エンジン（PicoC）では使えません。\n   C としては正しい書き方です。実行したい場合は inline を外してください。 */\n#include <stdio.h>\n\nstatic inline int triple(int value)\n{\n    return value * 3;\n}\n\nint main(void)\n{\n    printf(\"%d\\n\", triple(14));\n    return 0;\n}\n"
  }
 ],
 "演算子と型の応用": [
  {
   "name": "割り勘と端数の計算",
   "files": [
    {
     "name": "main.c",
     "code": "/* 食事代を割り勘し、1人分と端数を求める */\n#include <stdio.h>\nint main(void) {\n    int total = 7350;\n    int people = 4;\n    int each = total / people;\n    int rest = total % people;\n    printf(\"合計 %d 円を %d 人で分けます\\n\", total, people);\n    printf(\"1人分は %d 円、端数は %d 円です\\n\", each, rest);\n    printf(\"端数を最初の人が払うと %d 円です\\n\", each + rest);\n    printf(\"検算: %d x %d + %d = %d\\n\", each, people, rest,\n           each * people + rest);\n    return 0;\n}\n"
    }
   ],
   "code": "/* 食事代を割り勘し、1人分と端数を求める */\n#include <stdio.h>\nint main(void) {\n    int total = 7350;\n    int people = 4;\n    int each = total / people;\n    int rest = total % people;\n    printf(\"合計 %d 円を %d 人で分けます\\n\", total, people);\n    printf(\"1人分は %d 円、端数は %d 円です\\n\", each, rest);\n    printf(\"端数を最初の人が払うと %d 円です\\n\", each + rest);\n    printf(\"検算: %d x %d + %d = %d\\n\", each, people, rest,\n           each * people + rest);\n    return 0;\n}\n"
  },
  {
   "name": "摂氏と華氏の型変換",
   "files": [
    {
     "name": "main.c",
     "code": "/* 摂氏を華氏へ変換し、整数への切り捨ても見る */\n#include <stdio.h>\nint main(void) {\n    double celsius = 26.5;\n    double fahrenheit = celsius * 9.0 / 5.0 + 32.0;\n    int rounded = (int)(fahrenheit + 0.5);\n    int cut = (int)fahrenheit;\n    printf(\"摂氏 %.1f 度は華氏 %.2f 度です\\n\", celsius, fahrenheit);\n    printf(\"四捨五入すると %d 度、切り捨てると %d 度です\\n\", rounded, cut);\n    printf(\"整数同士の 9/5 は %d、小数の 9.0/5.0 は %.2f です\\n\",\n           9 / 5, 9.0 / 5.0);\n    return 0;\n}\n"
    }
   ],
   "code": "/* 摂氏を華氏へ変換し、整数への切り捨ても見る */\n#include <stdio.h>\nint main(void) {\n    double celsius = 26.5;\n    double fahrenheit = celsius * 9.0 / 5.0 + 32.0;\n    int rounded = (int)(fahrenheit + 0.5);\n    int cut = (int)fahrenheit;\n    printf(\"摂氏 %.1f 度は華氏 %.2f 度です\\n\", celsius, fahrenheit);\n    printf(\"四捨五入すると %d 度、切り捨てると %d 度です\\n\", rounded, cut);\n    printf(\"整数同士の 9/5 は %d、小数の 9.0/5.0 は %.2f です\\n\",\n           9 / 5, 9.0 / 5.0);\n    return 0;\n}\n"
  },
  {
   "name": "文字コードで大文字に変換",
   "files": [
    {
     "name": "main.c",
     "code": "/* 小文字の単語を文字コードの差を使って大文字にする */\n#include <stdio.h>\n#include <string.h>\nint main(void) {\n    char word[] = \"sakura\";\n    int i;\n    int len = (int)strlen(word);\n    printf(\"変換前: %s\\n\", word);\n    for (i = 0; i < len; i++) {\n        if (word[i] >= 'a' && word[i] <= 'z') {\n            word[i] = (char)(word[i] - 'a' + 'A');\n        }\n    }\n    printf(\"変換後: %s\\n\", word);\n    printf(\"'A' のコードは %d、'a' のコードは %d です\\n\", 'A', 'a');\n    return 0;\n}\n"
    }
   ],
   "code": "/* 小文字の単語を文字コードの差を使って大文字にする */\n#include <stdio.h>\n#include <string.h>\nint main(void) {\n    char word[] = \"sakura\";\n    int i;\n    int len = (int)strlen(word);\n    printf(\"変換前: %s\\n\", word);\n    for (i = 0; i < len; i++) {\n        if (word[i] >= 'a' && word[i] <= 'z') {\n            word[i] = (char)(word[i] - 'a' + 'A');\n        }\n    }\n    printf(\"変換後: %s\\n\", word);\n    printf(\"'A' のコードは %d、'a' のコードは %d です\\n\", 'A', 'a');\n    return 0;\n}\n"
  },
  {
   "name": "ビット演算で照明スイッチ管理",
   "files": [
    {
     "name": "main.c",
     "code": "/* 4つの照明のON/OFFをビットで管理する */\n#include <stdio.h>\nint main(void) {\n    unsigned int lights = 0;\n    int i;\n    lights = lights | (1u << 0);   /* 玄関をつける */\n    lights = lights | (1u << 2);   /* 台所をつける */\n    lights = lights ^ (1u << 0);   /* 玄関を反転して消す */\n    lights = lights | (1u << 3);   /* 庭をつける */\n    for (i = 0; i < 4; i++) {\n        int on = (int)((lights >> i) & 1u);\n        printf(\"照明%d: %s\\n\", i + 1, on ? \"ON\" : \"OFF\");\n    }\n    printf(\"ビット列の数値表現は %u です\\n\", lights);\n    return 0;\n}\n"
    }
   ],
   "code": "/* 4つの照明のON/OFFをビットで管理する */\n#include <stdio.h>\nint main(void) {\n    unsigned int lights = 0;\n    int i;\n    lights = lights | (1u << 0);   /* 玄関をつける */\n    lights = lights | (1u << 2);   /* 台所をつける */\n    lights = lights ^ (1u << 0);   /* 玄関を反転して消す */\n    lights = lights | (1u << 3);   /* 庭をつける */\n    for (i = 0; i < 4; i++) {\n        int on = (int)((lights >> i) & 1u);\n        printf(\"照明%d: %s\\n\", i + 1, on ? \"ON\" : \"OFF\");\n    }\n    printf(\"ビット列の数値表現は %u です\\n\", lights);\n    return 0;\n}\n"
  },
  {
   "name": "列挙体で曜日を表す",
   "files": [
    {
     "name": "main.c",
     "code": "/* 列挙体で曜日を表し、週末かどうか判定する */\n#include <stdio.h>\nenum Weekday { MON, TUE, WED, THU, FRI, SAT, SUN };\nint main(void) {\n    enum Weekday today = SAT;\n    const char *names[] = {\"月\", \"火\", \"水\", \"木\", \"金\", \"土\", \"日\"};\n    int i;\n    printf(\"今日は%s曜日です\\n\", names[today]);\n    if (today == SAT || today == SUN) {\n        printf(\"週末なので園芸の予定を入れます\\n\");\n    } else {\n        printf(\"平日なので仕事の予定を入れます\\n\");\n    }\n    for (i = MON; i <= SUN; i++) {\n        printf(\"%s \", names[i]);\n    }\n    printf(\"\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "/* 列挙体で曜日を表し、週末かどうか判定する */\n#include <stdio.h>\nenum Weekday { MON, TUE, WED, THU, FRI, SAT, SUN };\nint main(void) {\n    enum Weekday today = SAT;\n    const char *names[] = {\"月\", \"火\", \"水\", \"木\", \"金\", \"土\", \"日\"};\n    int i;\n    printf(\"今日は%s曜日です\\n\", names[today]);\n    if (today == SAT || today == SUN) {\n        printf(\"週末なので園芸の予定を入れます\\n\");\n    } else {\n        printf(\"平日なので仕事の予定を入れます\\n\");\n    }\n    for (i = MON; i <= SUN; i++) {\n        printf(\"%s \", names[i]);\n    }\n    printf(\"\\n\");\n    return 0;\n}\n"
  },
  {
   "name": "増減演算子で在庫を数える",
   "files": [
    {
     "name": "main.c",
     "code": "/* 前置・後置の増減と複合代入で在庫を管理する */\n#include <stdio.h>\nint main(void) {\n    int stock = 12;\n    int shipped;\n    stock += 8;            /* 入荷 */\n    printf(\"入荷後の在庫: %d 個\\n\", stock);\n    shipped = stock--;     /* 出荷してから減る */\n    printf(\"出荷時の在庫表示: %d 個、現在: %d 個\\n\", shipped, stock);\n    printf(\"先に増やすと %d 個です\\n\", ++stock);\n    stock -= 5;\n    stock *= 2;\n    printf(\"棚卸し調整後の在庫: %d 個\\n\", stock);\n    return 0;\n}\n"
    }
   ],
   "code": "/* 前置・後置の増減と複合代入で在庫を管理する */\n#include <stdio.h>\nint main(void) {\n    int stock = 12;\n    int shipped;\n    stock += 8;            /* 入荷 */\n    printf(\"入荷後の在庫: %d 個\\n\", stock);\n    shipped = stock--;     /* 出荷してから減る */\n    printf(\"出荷時の在庫表示: %d 個、現在: %d 個\\n\", shipped, stock);\n    printf(\"先に増やすと %d 個です\\n\", ++stock);\n    stock -= 5;\n    stock *= 2;\n    printf(\"棚卸し調整後の在庫: %d 個\\n\", stock);\n    return 0;\n}\n"
  },
  {
   "name": "論理演算で割引を判定する",
   "files": [
    {
     "name": "main.c",
     "code": "/* 会員かどうかと金額から割引率を決める */\n#include <stdio.h>\nint main(void) {\n    int price = 4200;\n    int isMember = 1;\n    int hasCoupon = 0;\n    int rate = 0;\n    if (isMember && price >= 3000) {\n        rate = 10;\n    }\n    if (hasCoupon || price >= 10000) {\n        rate += 5;\n    }\n    printf(\"定価 %d 円、割引率 %d%%\\n\", price, rate);\n    printf(\"支払額は %d 円です\\n\", price - price * rate / 100);\n    printf(\"割引対象ですか: %s\\n\", rate > 0 ? \"はい\" : \"いいえ\");\n    return 0;\n}\n"
    }
   ],
   "code": "/* 会員かどうかと金額から割引率を決める */\n#include <stdio.h>\nint main(void) {\n    int price = 4200;\n    int isMember = 1;\n    int hasCoupon = 0;\n    int rate = 0;\n    if (isMember && price >= 3000) {\n        rate = 10;\n    }\n    if (hasCoupon || price >= 10000) {\n        rate += 5;\n    }\n    printf(\"定価 %d 円、割引率 %d%%\\n\", price, rate);\n    printf(\"支払額は %d 円です\\n\", price - price * rate / 100);\n    printf(\"割引対象ですか: %s\\n\", rate > 0 ? \"はい\" : \"いいえ\");\n    return 0;\n}\n"
  },
  {
   "name": "型の大きさと定数",
   "files": [
    {
     "name": "main.c",
     "code": "/* 各型のバイト数と定数の使い方を確認する */\n#include <stdio.h>\nint main(void) {\n    const int DAYS_IN_WEEK = 7;\n    char letter = 'M';\n    int count = 300;\n    double height = 172.4;\n    unsigned int score = 95000u;\n    printf(\"char は %d バイト、int は %d バイトです\\n\",\n           (int)sizeof(letter), (int)sizeof(count));\n    printf(\"double は %d バイトです\\n\", (int)sizeof(height));\n    printf(\"1週間は %d 日、得点は %u 点です\\n\", DAYS_IN_WEEK, score);\n    printf(\"身長 %.1f cm の人の記録です\\n\", height);\n    return 0;\n}\n"
    }
   ],
   "code": "/* 各型のバイト数と定数の使い方を確認する */\n#include <stdio.h>\nint main(void) {\n    const int DAYS_IN_WEEK = 7;\n    char letter = 'M';\n    int count = 300;\n    double height = 172.4;\n    unsigned int score = 95000u;\n    printf(\"char は %d バイト、int は %d バイトです\\n\",\n           (int)sizeof(letter), (int)sizeof(count));\n    printf(\"double は %d バイトです\\n\", (int)sizeof(height));\n    printf(\"1週間は %d 日、得点は %u 点です\\n\", DAYS_IN_WEEK, score);\n    printf(\"身長 %.1f cm の人の記録です\\n\", height);\n    return 0;\n}\n"
  }
 ],
 "文字列と多次元配列": [
  {
   "name": "文字列を逆順に表示する",
   "files": [
    {
     "name": "main.c",
     "code": "/* 駅名の文字列を後ろから表示して逆順にする */\n#include <stdio.h>\n#include <string.h>\nint main(void) {\n    char station[] = \"kurobane\";\n    int len = (int)strlen(station);\n    int i;\n    printf(\"元の文字列: %s（%d 文字）\\n\", station, len);\n    printf(\"逆順: \");\n    for (i = len - 1; i >= 0; i--) {\n        printf(\"%c\", station[i]);\n    }\n    printf(\"\\n\");\n    printf(\"最初の文字は %c、最後の文字は %c です\\n\",\n           station[0], station[len - 1]);\n    return 0;\n}\n"
    }
   ],
   "code": "/* 駅名の文字列を後ろから表示して逆順にする */\n#include <stdio.h>\n#include <string.h>\nint main(void) {\n    char station[] = \"kurobane\";\n    int len = (int)strlen(station);\n    int i;\n    printf(\"元の文字列: %s（%d 文字）\\n\", station, len);\n    printf(\"逆順: \");\n    for (i = len - 1; i >= 0; i--) {\n        printf(\"%c\", station[i]);\n    }\n    printf(\"\\n\");\n    printf(\"最初の文字は %c、最後の文字は %c です\\n\",\n           station[0], station[len - 1]);\n    return 0;\n}\n"
  },
  {
   "name": "文字列のコピーと連結",
   "files": [
    {
     "name": "main.c",
     "code": "/* 店名と案内文をコピー・連結して1文にする */\n#include <stdio.h>\n#include <string.h>\nint main(void) {\n    char message[64];\n    char shop[] = \"パン工房\";\n    strcpy(message, shop);\n    strcat(message, \"は朝7時に開店します\");\n    printf(\"%s\\n\", message);\n    printf(\"文字数は %d バイトです\\n\", (int)strlen(message));\n    strcpy(message, \"本日は定休日です\");\n    printf(\"差し替え後: %s\\n\", message);\n    return 0;\n}\n"
    }
   ],
   "code": "/* 店名と案内文をコピー・連結して1文にする */\n#include <stdio.h>\n#include <string.h>\nint main(void) {\n    char message[64];\n    char shop[] = \"パン工房\";\n    strcpy(message, shop);\n    strcat(message, \"は朝7時に開店します\");\n    printf(\"%s\\n\", message);\n    printf(\"文字数は %d バイトです\\n\", (int)strlen(message));\n    strcpy(message, \"本日は定休日です\");\n    printf(\"差し替え後: %s\\n\", message);\n    return 0;\n}\n"
  },
  {
   "name": "合言葉の文字列比較",
   "files": [
    {
     "name": "main.c",
     "code": "/* 入力された想定の合言葉が正しいか比較する */\n#include <stdio.h>\n#include <string.h>\nint main(void) {\n    char answer1[] = \"himawari\";\n    char answer2[] = \"asagao\";\n    char secret[] = \"himawari\";\n    if (strcmp(answer1, secret) == 0) {\n        printf(\"1つ目の合言葉は正解です\\n\");\n    } else {\n        printf(\"1つ目の合言葉は違います\\n\");\n    }\n    if (strcmp(answer2, secret) == 0) {\n        printf(\"2つ目の合言葉は正解です\\n\");\n    } else {\n        printf(\"2つ目の合言葉は違います\\n\");\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "/* 入力された想定の合言葉が正しいか比較する */\n#include <stdio.h>\n#include <string.h>\nint main(void) {\n    char answer1[] = \"himawari\";\n    char answer2[] = \"asagao\";\n    char secret[] = \"himawari\";\n    if (strcmp(answer1, secret) == 0) {\n        printf(\"1つ目の合言葉は正解です\\n\");\n    } else {\n        printf(\"1つ目の合言葉は違います\\n\");\n    }\n    if (strcmp(answer2, secret) == 0) {\n        printf(\"2つ目の合言葉は正解です\\n\");\n    } else {\n        printf(\"2つ目の合言葉は違います\\n\");\n    }\n    return 0;\n}\n"
  },
  {
   "name": "文字の出現回数を数える",
   "files": [
    {
     "name": "main.c",
     "code": "/* 英文の中に母音が何個あるか数える */\n#include <stdio.h>\n#include <string.h>\nint main(void) {\n    char text[] = \"music festival in the park\";\n    int i;\n    int vowels = 0;\n    int spaces = 0;\n    for (i = 0; text[i] != '\\0'; i++) {\n        char c = text[i];\n        if (c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u') {\n            vowels++;\n        }\n        if (c == ' ') {\n            spaces++;\n        }\n    }\n    printf(\"文章: %s\\n\", text);\n    printf(\"母音は %d 個、空白は %d 個です\\n\", vowels, spaces);\n    printf(\"単語の数はおよそ %d 個です\\n\", spaces + 1);\n    return 0;\n}\n"
    }
   ],
   "code": "/* 英文の中に母音が何個あるか数える */\n#include <stdio.h>\n#include <string.h>\nint main(void) {\n    char text[] = \"music festival in the park\";\n    int i;\n    int vowels = 0;\n    int spaces = 0;\n    for (i = 0; text[i] != '\\0'; i++) {\n        char c = text[i];\n        if (c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u') {\n            vowels++;\n        }\n        if (c == ' ') {\n            spaces++;\n        }\n    }\n    printf(\"文章: %s\\n\", text);\n    printf(\"母音は %d 個、空白は %d 個です\\n\", vowels, spaces);\n    printf(\"単語の数はおよそ %d 個です\\n\", spaces + 1);\n    return 0;\n}\n"
  },
  {
   "name": "週間気温表の集計",
   "files": [
    {
     "name": "main.c",
     "code": "/* 3地点×4日の気温表から地点ごとの平均を求める */\n#include <stdio.h>\nint main(void) {\n    int temp[3][4] = {{21, 23, 22, 24}, {18, 19, 20, 19}, {25, 27, 26, 28}};\n    const char *place[] = {\"山の町\", \"湖の村\", \"海の市\"};\n    int i, j;\n    for (i = 0; i < 3; i++) {\n        int sum = 0;\n        for (j = 0; j < 4; j++) {\n            sum += temp[i][j];\n        }\n        printf(\"%s の平均気温は %.1f 度です\\n\", place[i], sum / 4.0);\n    }\n    printf(\"2日目の海の市は %d 度でした\\n\", temp[2][1]);\n    return 0;\n}\n"
    }
   ],
   "code": "/* 3地点×4日の気温表から地点ごとの平均を求める */\n#include <stdio.h>\nint main(void) {\n    int temp[3][4] = {{21, 23, 22, 24}, {18, 19, 20, 19}, {25, 27, 26, 28}};\n    const char *place[] = {\"山の町\", \"湖の村\", \"海の市\"};\n    int i, j;\n    for (i = 0; i < 3; i++) {\n        int sum = 0;\n        for (j = 0; j < 4; j++) {\n            sum += temp[i][j];\n        }\n        printf(\"%s の平均気温は %.1f 度です\\n\", place[i], sum / 4.0);\n    }\n    printf(\"2日目の海の市は %d 度でした\\n\", temp[2][1]);\n    return 0;\n}\n"
  },
  {
   "name": "映画館の座席表と空席数",
   "files": [
    {
     "name": "main.c",
     "code": "/* 座席表（1=予約済み）から空席の数を数える */\n#include <stdio.h>\nint main(void) {\n    int seats[3][5] = {{1, 0, 0, 1, 0}, {0, 0, 1, 1, 1}, {1, 1, 0, 0, 0}};\n    int i, j;\n    int empty = 0;\n    for (i = 0; i < 3; i++) {\n        for (j = 0; j < 5; j++) {\n            printf(\"%s \", seats[i][j] ? \"■\" : \"□\");\n            if (seats[i][j] == 0) {\n                empty++;\n            }\n        }\n        printf(\"\\n\");\n    }\n    printf(\"空席は %d 席、予約済みは %d 席です\\n\", empty, 15 - empty);\n    return 0;\n}\n"
    }
   ],
   "code": "/* 座席表（1=予約済み）から空席の数を数える */\n#include <stdio.h>\nint main(void) {\n    int seats[3][5] = {{1, 0, 0, 1, 0}, {0, 0, 1, 1, 1}, {1, 1, 0, 0, 0}};\n    int i, j;\n    int empty = 0;\n    for (i = 0; i < 3; i++) {\n        for (j = 0; j < 5; j++) {\n            printf(\"%s \", seats[i][j] ? \"■\" : \"□\");\n            if (seats[i][j] == 0) {\n                empty++;\n            }\n        }\n        printf(\"\\n\");\n    }\n    printf(\"空席は %d 席、予約済みは %d 席です\\n\", empty, 15 - empty);\n    return 0;\n}\n"
  },
  {
   "name": "店舗別・月別売上の集計",
   "files": [
    {
     "name": "main.c",
     "code": "/* 2店舗×3か月の売上から店舗別と月別の合計を求める */\n#include <stdio.h>\nint main(void) {\n    int sales[2][3] = {{120, 135, 128}, {98, 110, 104}};\n    int i, j;\n    for (i = 0; i < 2; i++) {\n        int sum = 0;\n        for (j = 0; j < 3; j++) {\n            sum += sales[i][j];\n        }\n        printf(\"店舗%d の3か月合計は %d 万円です\\n\", i + 1, sum);\n    }\n    for (j = 0; j < 3; j++) {\n        printf(\"%dか月目の全店合計は %d 万円です\\n\",\n               j + 1, sales[0][j] + sales[1][j]);\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "/* 2店舗×3か月の売上から店舗別と月別の合計を求める */\n#include <stdio.h>\nint main(void) {\n    int sales[2][3] = {{120, 135, 128}, {98, 110, 104}};\n    int i, j;\n    for (i = 0; i < 2; i++) {\n        int sum = 0;\n        for (j = 0; j < 3; j++) {\n            sum += sales[i][j];\n        }\n        printf(\"店舗%d の3か月合計は %d 万円です\\n\", i + 1, sum);\n    }\n    for (j = 0; j < 3; j++) {\n        printf(\"%dか月目の全店合計は %d 万円です\\n\",\n               j + 1, sales[0][j] + sales[1][j]);\n    }\n    return 0;\n}\n"
  },
  {
   "name": "果物名を辞書順に並べ替える",
   "files": [
    {
     "name": "main.c",
     "code": "/* 文字列の配列を比較して辞書順に並べ替える */\n#include <stdio.h>\n#include <string.h>\nint main(void) {\n    const char *fruits[] = {\"pear\", \"apple\", \"melon\", \"banana\", \"grape\"};\n    int n = 5;\n    int i, j;\n    for (i = 0; i < n - 1; i++) {\n        for (j = i + 1; j < n; j++) {\n            if (strcmp(fruits[i], fruits[j]) > 0) {\n                const char *tmp = fruits[i];\n                fruits[i] = fruits[j];\n                fruits[j] = tmp;\n            }\n        }\n    }\n    for (i = 0; i < n; i++) {\n        printf(\"%d. %s\\n\", i + 1, fruits[i]);\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "/* 文字列の配列を比較して辞書順に並べ替える */\n#include <stdio.h>\n#include <string.h>\nint main(void) {\n    const char *fruits[] = {\"pear\", \"apple\", \"melon\", \"banana\", \"grape\"};\n    int n = 5;\n    int i, j;\n    for (i = 0; i < n - 1; i++) {\n        for (j = i + 1; j < n; j++) {\n            if (strcmp(fruits[i], fruits[j]) > 0) {\n                const char *tmp = fruits[i];\n                fruits[i] = fruits[j];\n                fruits[j] = tmp;\n            }\n        }\n    }\n    for (i = 0; i < n; i++) {\n        printf(\"%d. %s\\n\", i + 1, fruits[i]);\n    }\n    return 0;\n}\n"
  }
 ],
 "ポインタの応用": [
  {
   "name": "アドレスと値を確認する",
   "files": [
    {
     "name": "main.c",
     "code": "/* 変数のアドレスとポインタ経由の値を表示する */\n#include <stdio.h>\nint main(void) {\n    int score = 86;\n    int *p = &score;\n    printf(\"score の値は %d です\\n\", score);\n    printf(\"ポインタ経由の値も %d です\\n\", *p);\n    *p = 92;\n    printf(\"ポインタで書き換えた後の score は %d です\\n\", score);\n    printf(\"アドレスが一致するか: %s\\n\", p == &score ? \"はい\" : \"いいえ\");\n    return 0;\n}\n"
    }
   ],
   "code": "/* 変数のアドレスとポインタ経由の値を表示する */\n#include <stdio.h>\nint main(void) {\n    int score = 86;\n    int *p = &score;\n    printf(\"score の値は %d です\\n\", score);\n    printf(\"ポインタ経由の値も %d です\\n\", *p);\n    *p = 92;\n    printf(\"ポインタで書き換えた後の score は %d です\\n\", score);\n    printf(\"アドレスが一致するか: %s\\n\", p == &score ? \"はい\" : \"いいえ\");\n    return 0;\n}\n"
  },
  {
   "name": "ポインタで2つの値を交換する",
   "files": [
    {
     "name": "main.c",
     "code": "/* 関数にアドレスを渡して2つの記録を交換する */\n#include <stdio.h>\nvoid swapValues(int *a, int *b) {\n    int tmp = *a;\n    *a = *b;\n    *b = tmp;\n}\nint main(void) {\n    int first = 45;\n    int second = 78;\n    printf(\"交換前: %d と %d\\n\", first, second);\n    swapValues(&first, &second);\n    printf(\"交換後: %d と %d\\n\", first, second);\n    return 0;\n}\n"
    }
   ],
   "code": "/* 関数にアドレスを渡して2つの記録を交換する */\n#include <stdio.h>\nvoid swapValues(int *a, int *b) {\n    int tmp = *a;\n    *a = *b;\n    *b = tmp;\n}\nint main(void) {\n    int first = 45;\n    int second = 78;\n    printf(\"交換前: %d と %d\\n\", first, second);\n    swapValues(&first, &second);\n    printf(\"交換後: %d と %d\\n\", first, second);\n    return 0;\n}\n"
  },
  {
   "name": "ポインタで配列を走査する",
   "files": [
    {
     "name": "main.c",
     "code": "/* ポインタを進めながら得点配列の合計を求める */\n#include <stdio.h>\nint main(void) {\n    int scores[] = {72, 85, 90, 64, 88};\n    int *p = scores;\n    int sum = 0;\n    int i;\n    for (i = 0; i < 5; i++) {\n        printf(\"%d人目: %d 点\\n\", i + 1, *p);\n        sum += *p;\n        p++;\n    }\n    printf(\"合計 %d 点、平均 %.1f 点です\\n\", sum, sum / 5.0);\n    return 0;\n}\n"
    }
   ],
   "code": "/* ポインタを進めながら得点配列の合計を求める */\n#include <stdio.h>\nint main(void) {\n    int scores[] = {72, 85, 90, 64, 88};\n    int *p = scores;\n    int sum = 0;\n    int i;\n    for (i = 0; i < 5; i++) {\n        printf(\"%d人目: %d 点\\n\", i + 1, *p);\n        sum += *p;\n        p++;\n    }\n    printf(\"合計 %d 点、平均 %.1f 点です\\n\", sum, sum / 5.0);\n    return 0;\n}\n"
  },
  {
   "name": "ポインタ演算で逆順に読む",
   "files": [
    {
     "name": "main.c",
     "code": "/* 配列の末尾からポインタを戻して逆順に表示する */\n#include <stdio.h>\nint main(void) {\n    int stops[] = {101, 205, 312, 418, 530};\n    int *p = stops + 4;\n    int i;\n    printf(\"バスの停留所番号を逆順に表示します\\n\");\n    for (i = 0; i < 5; i++) {\n        printf(\"%d \", *p);\n        p--;\n    }\n    printf(\"\\n先頭と末尾の差は %d です\\n\", stops[4] - stops[0]);\n    return 0;\n}\n"
    }
   ],
   "code": "/* 配列の末尾からポインタを戻して逆順に表示する */\n#include <stdio.h>\nint main(void) {\n    int stops[] = {101, 205, 312, 418, 530};\n    int *p = stops + 4;\n    int i;\n    printf(\"バスの停留所番号を逆順に表示します\\n\");\n    for (i = 0; i < 5; i++) {\n        printf(\"%d \", *p);\n        p--;\n    }\n    printf(\"\\n先頭と末尾の差は %d です\\n\", stops[4] - stops[0]);\n    return 0;\n}\n"
  },
  {
   "name": "文字列ポインタで母音を数える",
   "files": [
    {
     "name": "main.c",
     "code": "/* charポインタを進めて英文の母音を数える */\n#include <stdio.h>\nint main(void) {\n    const char *text = \"garden railway\";\n    const char *p = text;\n    int count = 0;\n    while (*p != '\\0') {\n        if (*p == 'a' || *p == 'e' || *p == 'i' ||\n            *p == 'o' || *p == 'u') {\n            count++;\n        }\n        p++;\n    }\n    printf(\"「%s」の母音は %d 個です\\n\", text, count);\n    printf(\"文字数は %d 文字です\\n\", (int)(p - text));\n    return 0;\n}\n"
    }
   ],
   "code": "/* charポインタを進めて英文の母音を数える */\n#include <stdio.h>\nint main(void) {\n    const char *text = \"garden railway\";\n    const char *p = text;\n    int count = 0;\n    while (*p != '\\0') {\n        if (*p == 'a' || *p == 'e' || *p == 'i' ||\n            *p == 'o' || *p == 'u') {\n            count++;\n        }\n        p++;\n    }\n    printf(\"「%s」の母音は %d 個です\\n\", text, count);\n    printf(\"文字数は %d 文字です\\n\", (int)(p - text));\n    return 0;\n}\n"
  },
  {
   "name": "構造体ポインタで本の情報を扱う",
   "files": [
    {
     "name": "main.c",
     "code": "/* 構造体へのポインタで図書の情報を更新する */\n#include <stdio.h>\n#include <string.h>\nstruct Book {\n    char title[32];\n    int pages;\n    int borrowed;\n};\nint main(void) {\n    struct Book book;\n    struct Book *p = &book;\n    strcpy(p->title, \"山歩き入門\");\n    p->pages = 214;\n    p->borrowed = 0;\n    p->borrowed = 1;\n    printf(\"『%s』は %d ページです\\n\", p->title, p->pages);\n    printf(\"貸出中ですか: %s\\n\", p->borrowed ? \"はい\" : \"いいえ\");\n    return 0;\n}\n"
    }
   ],
   "code": "/* 構造体へのポインタで図書の情報を更新する */\n#include <stdio.h>\n#include <string.h>\nstruct Book {\n    char title[32];\n    int pages;\n    int borrowed;\n};\nint main(void) {\n    struct Book book;\n    struct Book *p = &book;\n    strcpy(p->title, \"山歩き入門\");\n    p->pages = 214;\n    p->borrowed = 0;\n    p->borrowed = 1;\n    printf(\"『%s』は %d ページです\\n\", p->title, p->pages);\n    printf(\"貸出中ですか: %s\\n\", p->borrowed ? \"はい\" : \"いいえ\");\n    return 0;\n}\n"
  },
  {
   "name": "mallocで動的に配列を作る",
   "files": [
    {
     "name": "main.c",
     "code": "/* 実行時に人数分の領域を確保して平均身長を求める */\n#include <stdio.h>\n#include <stdlib.h>\nint main(void) {\n    int n = 4;\n    int i;\n    double sum = 0.0;\n    double *heights = (double *)malloc(sizeof(double) * n);\n    if (heights == NULL) {\n        printf(\"メモリを確保できませんでした\\n\");\n        return 1;\n    }\n    heights[0] = 158.2;\n    heights[1] = 167.5;\n    heights[2] = 172.0;\n    heights[3] = 161.8;\n    for (i = 0; i < n; i++) {\n        sum += heights[i];\n    }\n    printf(\"%d 人の平均身長は %.1f cm です\\n\", n, sum / n);\n    free(heights);\n    return 0;\n}\n"
    }
   ],
   "code": "/* 実行時に人数分の領域を確保して平均身長を求める */\n#include <stdio.h>\n#include <stdlib.h>\nint main(void) {\n    int n = 4;\n    int i;\n    double sum = 0.0;\n    double *heights = (double *)malloc(sizeof(double) * n);\n    if (heights == NULL) {\n        printf(\"メモリを確保できませんでした\\n\");\n        return 1;\n    }\n    heights[0] = 158.2;\n    heights[1] = 167.5;\n    heights[2] = 172.0;\n    heights[3] = 161.8;\n    for (i = 0; i < n; i++) {\n        sum += heights[i];\n    }\n    printf(\"%d 人の平均身長は %.1f cm です\\n\", n, sum / n);\n    free(heights);\n    return 0;\n}\n"
  },
  {
   "name": "ポインタのポインタで指し先を変える",
   "files": [
    {
     "name": "main.c",
     "code": "/* 二重ポインタで、どの変数を指すか切り替える */\n#include <stdio.h>\nint main(void) {\n    int morning = 18;\n    int noon = 27;\n    int *selected = &morning;\n    int **pp = &selected;\n    printf(\"朝の気温を選んでいます: %d 度\\n\", **pp);\n    *pp = &noon;\n    printf(\"昼の気温に切り替えました: %d 度\\n\", **pp);\n    **pp = 29;\n    printf(\"書き換え後の昼の気温は %d 度です\\n\", noon);\n    return 0;\n}\n"
    }
   ],
   "code": "/* 二重ポインタで、どの変数を指すか切り替える */\n#include <stdio.h>\nint main(void) {\n    int morning = 18;\n    int noon = 27;\n    int *selected = &morning;\n    int **pp = &selected;\n    printf(\"朝の気温を選んでいます: %d 度\\n\", **pp);\n    *pp = &noon;\n    printf(\"昼の気温に切り替えました: %d 度\\n\", **pp);\n    **pp = 29;\n    printf(\"書き換え後の昼の気温は %d 度です\\n\", noon);\n    return 0;\n}\n"
  },
  {
   "name": "関数に配列を渡して最大値を探す",
   "files": [
    {
     "name": "main.c",
     "code": "/* 配列の先頭ポインタと個数を渡して最高記録を探す */\n#include <stdio.h>\nint findMax(const int *data, int n) {\n    int max = data[0];\n    int i;\n    for (i = 1; i < n; i++) {\n        if (data[i] > max) {\n            max = data[i];\n        }\n    }\n    return max;\n}\nint main(void) {\n    int jumps[] = {412, 438, 425, 451, 430};\n    int best = findMax(jumps, 5);\n    printf(\"幅跳びの最高記録は %d cm です\\n\", best);\n    printf(\"最初の記録は %d cm でした\\n\", jumps[0]);\n    return 0;\n}\n"
    }
   ],
   "code": "/* 配列の先頭ポインタと個数を渡して最高記録を探す */\n#include <stdio.h>\nint findMax(const int *data, int n) {\n    int max = data[0];\n    int i;\n    for (i = 1; i < n; i++) {\n        if (data[i] > max) {\n            max = data[i];\n        }\n    }\n    return max;\n}\nint main(void) {\n    int jumps[] = {412, 438, 425, 451, 430};\n    int best = findMax(jumps, 5);\n    printf(\"幅跳びの最高記録は %d cm です\\n\", best);\n    printf(\"最初の記録は %d cm でした\\n\", jumps[0]);\n    return 0;\n}\n"
  },
  {
   "name": "ポインタ配列で献立を表示する",
   "files": [
    {
     "name": "main.c",
     "code": "/* 文字列へのポインタの配列で1週間の献立を表示する */\n#include <stdio.h>\nint main(void) {\n    const char *menu[] = {\"味噌汁と焼き魚\", \"カレー\", \"うどん\",\n                          \"野菜炒め\", \"オムライス\"};\n    const char **p = menu;\n    int i;\n    for (i = 0; i < 5; i++) {\n        printf(\"%d日目の夕食: %s\\n\", i + 1, *p);\n        p++;\n    }\n    printf(\"初日の献立は %s です\\n\", menu[0]);\n    return 0;\n}\n"
    }
   ],
   "code": "/* 文字列へのポインタの配列で1週間の献立を表示する */\n#include <stdio.h>\nint main(void) {\n    const char *menu[] = {\"味噌汁と焼き魚\", \"カレー\", \"うどん\",\n                          \"野菜炒め\", \"オムライス\"};\n    const char **p = menu;\n    int i;\n    for (i = 0; i < 5; i++) {\n        printf(\"%d日目の夕食: %s\\n\", i + 1, *p);\n        p++;\n    }\n    printf(\"初日の献立は %s です\\n\", menu[0]);\n    return 0;\n}\n"
  }
 ],
 "アルゴリズム入門": [
  {
   "name": "線形探索で商品を探す",
   "files": [
    {
     "name": "main.c",
     "code": "/* 先頭から順に探して商品コードの位置を見つける */\n#include <stdio.h>\nint main(void) {\n    int codes[] = {310, 425, 518, 642, 730, 855};\n    int target = 642;\n    int found = -1;\n    int i;\n    for (i = 0; i < 6; i++) {\n        if (codes[i] == target) {\n            found = i;\n            break;\n        }\n    }\n    if (found >= 0) {\n        printf(\"商品 %d は %d 番目にあります\\n\", target, found + 1);\n    } else {\n        printf(\"商品 %d は見つかりませんでした\\n\", target);\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "/* 先頭から順に探して商品コードの位置を見つける */\n#include <stdio.h>\nint main(void) {\n    int codes[] = {310, 425, 518, 642, 730, 855};\n    int target = 642;\n    int found = -1;\n    int i;\n    for (i = 0; i < 6; i++) {\n        if (codes[i] == target) {\n            found = i;\n            break;\n        }\n    }\n    if (found >= 0) {\n        printf(\"商品 %d は %d 番目にあります\\n\", target, found + 1);\n    } else {\n        printf(\"商品 %d は見つかりませんでした\\n\", target);\n    }\n    return 0;\n}\n"
  },
  {
   "name": "二分探索でページを探す",
   "files": [
    {
     "name": "main.c",
     "code": "/* 整列済みの数列を半分ずつ絞って探す */\n#include <stdio.h>\nint main(void) {\n    int pages[] = {12, 25, 38, 47, 59, 66, 74, 88, 95, 110};\n    int target = 74;\n    int low = 0;\n    int high = 9;\n    int found = -1;\n    int steps = 0;\n    while (low <= high) {\n        int mid = (low + high) / 2;\n        steps++;\n        if (pages[mid] == target) {\n            found = mid;\n            break;\n        } else if (pages[mid] < target) {\n            low = mid + 1;\n        } else {\n            high = mid - 1;\n        }\n    }\n    printf(\"%d ページは %d 番目、比較は %d 回でした\\n\",\n           target, found + 1, steps);\n    return 0;\n}\n"
    }
   ],
   "code": "/* 整列済みの数列を半分ずつ絞って探す */\n#include <stdio.h>\nint main(void) {\n    int pages[] = {12, 25, 38, 47, 59, 66, 74, 88, 95, 110};\n    int target = 74;\n    int low = 0;\n    int high = 9;\n    int found = -1;\n    int steps = 0;\n    while (low <= high) {\n        int mid = (low + high) / 2;\n        steps++;\n        if (pages[mid] == target) {\n            found = mid;\n            break;\n        } else if (pages[mid] < target) {\n            low = mid + 1;\n        } else {\n            high = mid - 1;\n        }\n    }\n    printf(\"%d ページは %d 番目、比較は %d 回でした\\n\",\n           target, found + 1, steps);\n    return 0;\n}\n"
  },
  {
   "name": "バブルソートで記録を並べる",
   "files": [
    {
     "name": "main.c",
     "code": "/* 隣同士を比べて交換するバブルソート */\n#include <stdio.h>\nint main(void) {\n    int times[] = {58, 47, 63, 52, 49};\n    int n = 5;\n    int i, j;\n    for (i = 0; i < n - 1; i++) {\n        for (j = 0; j < n - 1 - i; j++) {\n            if (times[j] > times[j + 1]) {\n                int tmp = times[j];\n                times[j] = times[j + 1];\n                times[j + 1] = tmp;\n            }\n        }\n    }\n    printf(\"短距離走の記録（秒）を速い順に並べました\\n\");\n    for (i = 0; i < n; i++) {\n        printf(\"%d \", times[i]);\n    }\n    printf(\"\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "/* 隣同士を比べて交換するバブルソート */\n#include <stdio.h>\nint main(void) {\n    int times[] = {58, 47, 63, 52, 49};\n    int n = 5;\n    int i, j;\n    for (i = 0; i < n - 1; i++) {\n        for (j = 0; j < n - 1 - i; j++) {\n            if (times[j] > times[j + 1]) {\n                int tmp = times[j];\n                times[j] = times[j + 1];\n                times[j + 1] = tmp;\n            }\n        }\n    }\n    printf(\"短距離走の記録（秒）を速い順に並べました\\n\");\n    for (i = 0; i < n; i++) {\n        printf(\"%d \", times[i]);\n    }\n    printf(\"\\n\");\n    return 0;\n}\n"
  },
  {
   "name": "選択ソートで価格を並べる",
   "files": [
    {
     "name": "main.c",
     "code": "/* 最小値を選んで先頭と交換する選択ソート */\n#include <stdio.h>\nint main(void) {\n    int prices[] = {980, 450, 1200, 760, 620};\n    int n = 5;\n    int i, j;\n    for (i = 0; i < n - 1; i++) {\n        int minIndex = i;\n        for (j = i + 1; j < n; j++) {\n            if (prices[j] < prices[minIndex]) {\n                minIndex = j;\n            }\n        }\n        if (minIndex != i) {\n            int tmp = prices[i];\n            prices[i] = prices[minIndex];\n            prices[minIndex] = tmp;\n        }\n    }\n    printf(\"価格を安い順に並べました: \");\n    for (i = 0; i < n; i++) {\n        printf(\"%d円 \", prices[i]);\n    }\n    printf(\"\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "/* 最小値を選んで先頭と交換する選択ソート */\n#include <stdio.h>\nint main(void) {\n    int prices[] = {980, 450, 1200, 760, 620};\n    int n = 5;\n    int i, j;\n    for (i = 0; i < n - 1; i++) {\n        int minIndex = i;\n        for (j = i + 1; j < n; j++) {\n            if (prices[j] < prices[minIndex]) {\n                minIndex = j;\n            }\n        }\n        if (minIndex != i) {\n            int tmp = prices[i];\n            prices[i] = prices[minIndex];\n            prices[minIndex] = tmp;\n        }\n    }\n    printf(\"価格を安い順に並べました: \");\n    for (i = 0; i < n; i++) {\n        printf(\"%d円 \", prices[i]);\n    }\n    printf(\"\\n\");\n    return 0;\n}\n"
  },
  {
   "name": "挿入ソートで身長を並べる",
   "files": [
    {
     "name": "main.c",
     "code": "/* 整列済み部分へ1つずつ差し込む挿入ソート */\n#include <stdio.h>\nint main(void) {\n    int heights[] = {162, 155, 170, 158, 166};\n    int n = 5;\n    int i, j;\n    for (i = 1; i < n; i++) {\n        int key = heights[i];\n        j = i - 1;\n        while (j >= 0 && heights[j] > key) {\n            heights[j + 1] = heights[j];\n            j--;\n        }\n        heights[j + 1] = key;\n    }\n    printf(\"身長を低い順に並べました: \");\n    for (i = 0; i < n; i++) {\n        printf(\"%dcm \", heights[i]);\n    }\n    printf(\"\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "/* 整列済み部分へ1つずつ差し込む挿入ソート */\n#include <stdio.h>\nint main(void) {\n    int heights[] = {162, 155, 170, 158, 166};\n    int n = 5;\n    int i, j;\n    for (i = 1; i < n; i++) {\n        int key = heights[i];\n        j = i - 1;\n        while (j >= 0 && heights[j] > key) {\n            heights[j + 1] = heights[j];\n            j--;\n        }\n        heights[j + 1] = key;\n    }\n    printf(\"身長を低い順に並べました: \");\n    for (i = 0; i < n; i++) {\n        printf(\"%dcm \", heights[i]);\n    }\n    printf(\"\\n\");\n    return 0;\n}\n"
  },
  {
   "name": "再帰で階乗を計算する",
   "files": [
    {
     "name": "main.c",
     "code": "/* 自分自身を呼ぶ再帰で階乗を求める */\n#include <stdio.h>\nint factorial(int n) {\n    if (n <= 1) {\n        return 1;\n    }\n    return n * factorial(n - 1);\n}\nint main(void) {\n    int i;\n    for (i = 1; i <= 6; i++) {\n        printf(\"%d! = %d\\n\", i, factorial(i));\n    }\n    printf(\"6冊の本の並べ方は %d 通りです\\n\", factorial(6));\n    return 0;\n}\n"
    }
   ],
   "code": "/* 自分自身を呼ぶ再帰で階乗を求める */\n#include <stdio.h>\nint factorial(int n) {\n    if (n <= 1) {\n        return 1;\n    }\n    return n * factorial(n - 1);\n}\nint main(void) {\n    int i;\n    for (i = 1; i <= 6; i++) {\n        printf(\"%d! = %d\\n\", i, factorial(i));\n    }\n    printf(\"6冊の本の並べ方は %d 通りです\\n\", factorial(6));\n    return 0;\n}\n"
  },
  {
   "name": "再帰でフィボナッチ数列",
   "files": [
    {
     "name": "main.c",
     "code": "/* 再帰でフィボナッチ数列の各項を求める */\n#include <stdio.h>\nint fib(int n) {\n    if (n < 2) {\n        return n;\n    }\n    return fib(n - 1) + fib(n - 2);\n}\nint main(void) {\n    int i;\n    printf(\"フィボナッチ数列の最初の10項:\\n\");\n    for (i = 0; i < 10; i++) {\n        printf(\"%d \", fib(i));\n    }\n    printf(\"\\n15番目の項は %d です\\n\", fib(15));\n    return 0;\n}\n"
    }
   ],
   "code": "/* 再帰でフィボナッチ数列の各項を求める */\n#include <stdio.h>\nint fib(int n) {\n    if (n < 2) {\n        return n;\n    }\n    return fib(n - 1) + fib(n - 2);\n}\nint main(void) {\n    int i;\n    printf(\"フィボナッチ数列の最初の10項:\\n\");\n    for (i = 0; i < 10; i++) {\n        printf(\"%d \", fib(i));\n    }\n    printf(\"\\n15番目の項は %d です\\n\", fib(15));\n    return 0;\n}\n"
  },
  {
   "name": "スタックで積み重ねを管理する",
   "files": [
    {
     "name": "main.c",
     "code": "/* 配列でスタックを作り、皿の積み下ろしを再現する */\n#include <stdio.h>\nint main(void) {\n    int stack[10];\n    int top = 0;\n    int i;\n    int plates[] = {101, 102, 103, 104};\n    for (i = 0; i < 4; i++) {\n        stack[top] = plates[i];\n        top++;\n        printf(\"皿 %d を積みました（高さ %d）\\n\", plates[i], top);\n    }\n    while (top > 0) {\n        top--;\n        printf(\"皿 %d を下ろしました（高さ %d）\\n\", stack[top], top);\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "/* 配列でスタックを作り、皿の積み下ろしを再現する */\n#include <stdio.h>\nint main(void) {\n    int stack[10];\n    int top = 0;\n    int i;\n    int plates[] = {101, 102, 103, 104};\n    for (i = 0; i < 4; i++) {\n        stack[top] = plates[i];\n        top++;\n        printf(\"皿 %d を積みました（高さ %d）\\n\", plates[i], top);\n    }\n    while (top > 0) {\n        top--;\n        printf(\"皿 %d を下ろしました（高さ %d）\\n\", stack[top], top);\n    }\n    return 0;\n}\n"
  },
  {
   "name": "キューで順番待ちを管理する",
   "files": [
    {
     "name": "main.c",
     "code": "/* 配列でキューを作り、窓口の順番待ちを再現する */\n#include <stdio.h>\nint main(void) {\n    int queue[10];\n    int head = 0;\n    int tail = 0;\n    int i;\n    int tickets[] = {21, 22, 23, 24, 25};\n    for (i = 0; i < 5; i++) {\n        queue[tail] = tickets[i];\n        tail++;\n    }\n    printf(\"待ち人数は %d 人です\\n\", tail - head);\n    while (head < tail) {\n        printf(\"整理券 %d 番の方を案内します\\n\", queue[head]);\n        head++;\n    }\n    printf(\"全員の案内が終わりました\\n\");\n    return 0;\n}\n"
    }
   ],
   "code": "/* 配列でキューを作り、窓口の順番待ちを再現する */\n#include <stdio.h>\nint main(void) {\n    int queue[10];\n    int head = 0;\n    int tail = 0;\n    int i;\n    int tickets[] = {21, 22, 23, 24, 25};\n    for (i = 0; i < 5; i++) {\n        queue[tail] = tickets[i];\n        tail++;\n    }\n    printf(\"待ち人数は %d 人です\\n\", tail - head);\n    while (head < tail) {\n        printf(\"整理券 %d 番の方を案内します\\n\", queue[head]);\n        head++;\n    }\n    printf(\"全員の案内が終わりました\\n\");\n    return 0;\n}\n"
  },
  {
   "name": "連結リストで駅をつなぐ",
   "files": [
    {
     "name": "main.c",
     "code": "/* 構造体とポインタで連結リストを作ってたどる */\n#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\nstruct Station {\n    char name[24];\n    struct Station *next;\n};\nint main(void) {\n    struct Station *head = NULL;\n    struct Station *tail = NULL;\n    const char *names[] = {\"西口\", \"中央\", \"東口\"};\n    int i;\n    for (i = 0; i < 3; i++) {\n        struct Station *node = (struct Station *)malloc(sizeof(struct Station));\n        strcpy(node->name, names[i]);\n        node->next = NULL;\n        if (head == NULL) {\n            head = node;\n        } else {\n            tail->next = node;\n        }\n        tail = node;\n    }\n    struct Station *p = head;\n    while (p != NULL) {\n        printf(\"%s駅%s\", p->name, p->next != NULL ? \" → \" : \"\");\n        p = p->next;\n    }\n    printf(\"\\n\");\n    while (head != NULL) {\n        struct Station *next = head->next;\n        free(head);\n        head = next;\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "/* 構造体とポインタで連結リストを作ってたどる */\n#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\nstruct Station {\n    char name[24];\n    struct Station *next;\n};\nint main(void) {\n    struct Station *head = NULL;\n    struct Station *tail = NULL;\n    const char *names[] = {\"西口\", \"中央\", \"東口\"};\n    int i;\n    for (i = 0; i < 3; i++) {\n        struct Station *node = (struct Station *)malloc(sizeof(struct Station));\n        strcpy(node->name, names[i]);\n        node->next = NULL;\n        if (head == NULL) {\n            head = node;\n        } else {\n            tail->next = node;\n        }\n        tail = node;\n    }\n    struct Station *p = head;\n    while (p != NULL) {\n        printf(\"%s駅%s\", p->name, p->next != NULL ? \" → \" : \"\");\n        p = p->next;\n    }\n    printf(\"\\n\");\n    while (head != NULL) {\n        struct Station *next = head->next;\n        free(head);\n        head = next;\n    }\n    return 0;\n}\n"
  },
  {
   "name": "度数分布で得点を集計する",
   "files": [
    {
     "name": "main.c",
     "code": "/* 得点を10点刻みの階級に分けて人数を数える */\n#include <stdio.h>\nint main(void) {\n    int scores[] = {55, 72, 88, 64, 91, 77, 83, 69, 95, 74};\n    int bins[5] = {0, 0, 0, 0, 0};\n    int i, j;\n    for (i = 0; i < 10; i++) {\n        int index = (scores[i] - 50) / 10;\n        if (index >= 0 && index < 5) {\n            bins[index]++;\n        }\n    }\n    for (i = 0; i < 5; i++) {\n        printf(\"%d点台: \", 50 + i * 10);\n        for (j = 0; j < bins[i]; j++) {\n            printf(\"*\");\n        }\n        printf(\" %d人\\n\", bins[i]);\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "/* 得点を10点刻みの階級に分けて人数を数える */\n#include <stdio.h>\nint main(void) {\n    int scores[] = {55, 72, 88, 64, 91, 77, 83, 69, 95, 74};\n    int bins[5] = {0, 0, 0, 0, 0};\n    int i, j;\n    for (i = 0; i < 10; i++) {\n        int index = (scores[i] - 50) / 10;\n        if (index >= 0 && index < 5) {\n            bins[index]++;\n        }\n    }\n    for (i = 0; i < 5; i++) {\n        printf(\"%d点台: \", 50 + i * 10);\n        for (j = 0; j < bins[i]; j++) {\n            printf(\"*\");\n        }\n        printf(\" %d人\\n\", bins[i]);\n    }\n    return 0;\n}\n"
  },
  {
   "name": "エラトステネスのふるいで素数",
   "files": [
    {
     "name": "main.c",
     "code": "/* ふるい分けで50以下の素数をすべて求める */\n#include <stdio.h>\nint main(void) {\n    int limit = 50;\n    int isPrime[51];\n    int i, j;\n    int count = 0;\n    for (i = 0; i <= limit; i++) {\n        isPrime[i] = 1;\n    }\n    isPrime[0] = 0;\n    isPrime[1] = 0;\n    for (i = 2; i * i <= limit; i++) {\n        if (isPrime[i]) {\n            for (j = i * i; j <= limit; j += i) {\n                isPrime[j] = 0;\n            }\n        }\n    }\n    for (i = 2; i <= limit; i++) {\n        if (isPrime[i]) {\n            printf(\"%d \", i);\n            count++;\n        }\n    }\n    printf(\"\\n素数は全部で %d 個です\\n\", count);\n    return 0;\n}\n"
    }
   ],
   "code": "/* ふるい分けで50以下の素数をすべて求める */\n#include <stdio.h>\nint main(void) {\n    int limit = 50;\n    int isPrime[51];\n    int i, j;\n    int count = 0;\n    for (i = 0; i <= limit; i++) {\n        isPrime[i] = 1;\n    }\n    isPrime[0] = 0;\n    isPrime[1] = 0;\n    for (i = 2; i * i <= limit; i++) {\n        if (isPrime[i]) {\n            for (j = i * i; j <= limit; j += i) {\n                isPrime[j] = 0;\n            }\n        }\n    }\n    for (i = 2; i <= limit; i++) {\n        if (isPrime[i]) {\n            printf(\"%d \", i);\n            count++;\n        }\n    }\n    printf(\"\\n素数は全部で %d 個です\\n\", count);\n    return 0;\n}\n"
  }
 ],
 "実用処理": [
  {
   "name": "ファイルに書いて読み戻す",
   "files": [
    {
     "name": "main.c",
     "code": "/* 買い物メモをファイルに書き、読み戻して表示する */\n#include <stdio.h>\nint main(void) {\n    FILE *fp = fopen(\"shopping_memo.txt\", \"w\");\n    char line[128];\n    if (fp == NULL) {\n        printf(\"ファイルを開けませんでした\\n\");\n        return 1;\n    }\n    fprintf(fp, \"牛乳 2本\\n\");\n    fprintf(fp, \"卵 1パック\\n\");\n    fprintf(fp, \"トマト 3個\\n\");\n    fclose(fp);\n    fp = fopen(\"shopping_memo.txt\", \"r\");\n    if (fp == NULL) {\n        printf(\"読み戻しに失敗しました\\n\");\n        return 1;\n    }\n    printf(\"買い物メモの内容:\\n\");\n    while (fgets(line, 128, fp) != NULL) {\n        printf(\"・%s\", line);\n    }\n    fclose(fp);\n    return 0;\n}\n"
    }
   ],
   "code": "/* 買い物メモをファイルに書き、読み戻して表示する */\n#include <stdio.h>\nint main(void) {\n    FILE *fp = fopen(\"shopping_memo.txt\", \"w\");\n    char line[128];\n    if (fp == NULL) {\n        printf(\"ファイルを開けませんでした\\n\");\n        return 1;\n    }\n    fprintf(fp, \"牛乳 2本\\n\");\n    fprintf(fp, \"卵 1パック\\n\");\n    fprintf(fp, \"トマト 3個\\n\");\n    fclose(fp);\n    fp = fopen(\"shopping_memo.txt\", \"r\");\n    if (fp == NULL) {\n        printf(\"読み戻しに失敗しました\\n\");\n        return 1;\n    }\n    printf(\"買い物メモの内容:\\n\");\n    while (fgets(line, 128, fp) != NULL) {\n        printf(\"・%s\", line);\n    }\n    fclose(fp);\n    return 0;\n}\n"
  },
  {
   "name": "数値をファイルに保存して集計",
   "files": [
    {
     "name": "main.c",
     "code": "/* 歩数をファイルに保存し、読み戻して合計を求める */\n#include <stdio.h>\n#include <stdlib.h>\nint main(void) {\n    int steps[] = {8200, 10450, 6300, 12100, 9800};\n    int i;\n    int sum = 0;\n    int count = 0;\n    char line[64];\n    FILE *fp = fopen(\"steps.txt\", \"w\");\n    if (fp == NULL) {\n        return 1;\n    }\n    for (i = 0; i < 5; i++) {\n        fprintf(fp, \"%d\\n\", steps[i]);\n    }\n    fclose(fp);\n    fp = fopen(\"steps.txt\", \"r\");\n    if (fp == NULL) {\n        return 1;\n    }\n    while (fgets(line, 64, fp) != NULL) {\n        sum += atoi(line);\n        count++;\n    }\n    fclose(fp);\n    printf(\"%d 日間の合計は %d 歩、平均は %d 歩です\\n\",\n           count, sum, sum / count);\n    return 0;\n}\n"
    }
   ],
   "code": "/* 歩数をファイルに保存し、読み戻して合計を求める */\n#include <stdio.h>\n#include <stdlib.h>\nint main(void) {\n    int steps[] = {8200, 10450, 6300, 12100, 9800};\n    int i;\n    int sum = 0;\n    int count = 0;\n    char line[64];\n    FILE *fp = fopen(\"steps.txt\", \"w\");\n    if (fp == NULL) {\n        return 1;\n    }\n    for (i = 0; i < 5; i++) {\n        fprintf(fp, \"%d\\n\", steps[i]);\n    }\n    fclose(fp);\n    fp = fopen(\"steps.txt\", \"r\");\n    if (fp == NULL) {\n        return 1;\n    }\n    while (fgets(line, 64, fp) != NULL) {\n        sum += atoi(line);\n        count++;\n    }\n    fclose(fp);\n    printf(\"%d 日間の合計は %d 歩、平均は %d 歩です\\n\",\n           count, sum, sum / count);\n    return 0;\n}\n"
  },
  {
   "name": "コマンドライン引数を表示する",
   "files": [
    {
     "name": "main.c",
     "code": "/* 実行時に渡された引数の個数と内容を表示する */\n#include <stdio.h>\nint main(int argc, char *argv[]) {\n    int i;\n    printf(\"引数の個数は %d 個です\\n\", argc);\n    for (i = 0; i < argc; i++) {\n        printf(\"%d番目: %s\\n\", i, argv[i]);\n    }\n    if (argc < 2) {\n        printf(\"引数なしでも正常に終了します\\n\");\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "/* 実行時に渡された引数の個数と内容を表示する */\n#include <stdio.h>\nint main(int argc, char *argv[]) {\n    int i;\n    printf(\"引数の個数は %d 個です\\n\", argc);\n    for (i = 0; i < argc; i++) {\n        printf(\"%d番目: %s\\n\", i, argv[i]);\n    }\n    if (argc < 2) {\n        printf(\"引数なしでも正常に終了します\\n\");\n    }\n    return 0;\n}\n"
  },
  {
   "name": "マクロで単位換算する",
   "files": [
    {
     "name": "main.c",
     "code": "/* マクロ定数と関数形式マクロで単位換算する */\n#include <stdio.h>\n#define KM_PER_MILE 1.60934\n#define SQUARE(x) ((x) * (x))\n#define MAX_VALUE(a, b) ((a) > (b) ? (a) : (b))\nint main(void) {\n    double miles = 26.2;\n    printf(\"マラソンの %.1f マイルは約 %.2f km です\\n\",\n           miles, miles * KM_PER_MILE);\n    printf(\"一辺 7 m の花壇の面積は %d 平方メートルです\\n\", SQUARE(7));\n    printf(\"2つの記録の大きい方は %d です\\n\", MAX_VALUE(84, 91));\n    return 0;\n}\n"
    }
   ],
   "code": "/* マクロ定数と関数形式マクロで単位換算する */\n#include <stdio.h>\n#define KM_PER_MILE 1.60934\n#define SQUARE(x) ((x) * (x))\n#define MAX_VALUE(a, b) ((a) > (b) ? (a) : (b))\nint main(void) {\n    double miles = 26.2;\n    printf(\"マラソンの %.1f マイルは約 %.2f km です\\n\",\n           miles, miles * KM_PER_MILE);\n    printf(\"一辺 7 m の花壇の面積は %d 平方メートルです\\n\", SQUARE(7));\n    printf(\"2つの記録の大きい方は %d です\\n\", MAX_VALUE(84, 91));\n    return 0;\n}\n"
  },
  {
   "name": "分割コンパイルで旅行費用を計算",
   "files": [
    {
     "name": "main.c",
     "code": "/* 分割コンパイル: 別ファイルの関数を使って旅行費用を計算する */\n#include <stdio.h>\n#include \"travel.h\"\n#include \"travel.c\"\nint main(void) {\n    int fare = roundTripFare(1480);\n    int hotel = stayCost(6800, 2);\n    printf(\"往復運賃は %d 円です\\n\", fare);\n    printf(\"宿泊費は %d 円です\\n\", hotel);\n    printf(\"合計は %d 円です\\n\", fare + hotel);\n    return 0;\n}\n"
    },
    {
     "name": "travel.h",
     "code": "/* 旅行費用の計算関数の宣言（ヘッダーファイル） */\n#ifndef TRAVEL_H\n#define TRAVEL_H\nint roundTripFare(int oneWay);\nint stayCost(int perNight, int nights);\n#endif\n"
    },
    {
     "name": "travel.c",
     "code": "/* 旅行費用の計算関数の実装 */\n#include \"travel.h\"\nint roundTripFare(int oneWay) {\n    return oneWay * 2;\n}\nint stayCost(int perNight, int nights) {\n    return perNight * nights;\n}\n"
    }
   ],
   "code": "/* 分割コンパイル: 別ファイルの関数を使って旅行費用を計算する */\n#include <stdio.h>\n#include \"travel.h\"\n#include \"travel.c\"\nint main(void) {\n    int fare = roundTripFare(1480);\n    int hotel = stayCost(6800, 2);\n    printf(\"往復運賃は %d 円です\\n\", fare);\n    printf(\"宿泊費は %d 円です\\n\", hotel);\n    printf(\"合計は %d 円です\\n\", fare + hotel);\n    return 0;\n}\n"
  },
  {
   "name": "構造体の配列で蔵書を管理する",
   "files": [
    {
     "name": "main.c",
     "code": "/* 構造体の配列で図書の一覧と総ページ数を求める */\n#include <stdio.h>\nstruct BookInfo {\n    const char *title;\n    int pages;\n    int year;\n};\nint main(void) {\n    struct BookInfo books[] = {\n        {\"星空の観察\", 182, 2019},\n        {\"川辺の野鳥\", 240, 2021},\n        {\"手作りパンの本\", 128, 2023}\n    };\n    int i;\n    int total = 0;\n    for (i = 0; i < 3; i++) {\n        printf(\"『%s』%dページ（%d年）\\n\",\n               books[i].title, books[i].pages, books[i].year);\n        total += books[i].pages;\n    }\n    printf(\"総ページ数は %d ページです\\n\", total);\n    return 0;\n}\n"
    }
   ],
   "code": "/* 構造体の配列で図書の一覧と総ページ数を求める */\n#include <stdio.h>\nstruct BookInfo {\n    const char *title;\n    int pages;\n    int year;\n};\nint main(void) {\n    struct BookInfo books[] = {\n        {\"星空の観察\", 182, 2019},\n        {\"川辺の野鳥\", 240, 2021},\n        {\"手作りパンの本\", 128, 2023}\n    };\n    int i;\n    int total = 0;\n    for (i = 0; i < 3; i++) {\n        printf(\"『%s』%dページ（%d年）\\n\",\n               books[i].title, books[i].pages, books[i].year);\n        total += books[i].pages;\n    }\n    printf(\"総ページ数は %d ページです\\n\", total);\n    return 0;\n}\n"
  },
  {
   "name": "乱数でサイコロを振る",
   "files": [
    {
     "name": "main.c",
     "code": "/* 乱数でサイコロを10回振り、出目の合計を求める */\n#include <stdio.h>\n#include <stdlib.h>\nint main(void) {\n    int i;\n    int sum = 0;\n    srand(20261216);\n    printf(\"サイコロの出目: \");\n    for (i = 0; i < 10; i++) {\n        int dice = rand() % 6 + 1;\n        printf(\"%d \", dice);\n        sum += dice;\n    }\n    printf(\"\\n合計は %d、平均は %.1f です\\n\", sum, sum / 10.0);\n    return 0;\n}\n"
    }
   ],
   "code": "/* 乱数でサイコロを10回振り、出目の合計を求める */\n#include <stdio.h>\n#include <stdlib.h>\nint main(void) {\n    int i;\n    int sum = 0;\n    srand(20261216);\n    printf(\"サイコロの出目: \");\n    for (i = 0; i < 10; i++) {\n        int dice = rand() % 6 + 1;\n        printf(\"%d \", dice);\n        sum += dice;\n    }\n    printf(\"\\n合計は %d、平均は %.1f です\\n\", sum, sum / 10.0);\n    return 0;\n}\n"
  },
  {
   "name": "現在時刻を取得して表示する",
   "files": [
    {
     "name": "main.c",
     "code": "/* 現在時刻を秒数で取得し、乱数の種にも使えることを示す */\n#include <stdio.h>\n#include <stdlib.h>\n#include <time.h>\nint main(void) {\n    long now = (long)time(NULL);\n    int seed = (int)(now % 100000);\n    printf(\"1970年からの経過秒数は %ld 秒です\\n\", now);\n    printf(\"下5桁を乱数の種にすると %d です\\n\", seed);\n    srand((unsigned int)seed);\n    printf(\"今日のおすすめ番号は %d です\\n\", rand() % 100);\n    return 0;\n}\n"
    }
   ],
   "code": "/* 現在時刻を秒数で取得し、乱数の種にも使えることを示す */\n#include <stdio.h>\n#include <stdlib.h>\n#include <time.h>\nint main(void) {\n    long now = (long)time(NULL);\n    int seed = (int)(now % 100000);\n    printf(\"1970年からの経過秒数は %ld 秒です\\n\", now);\n    printf(\"下5桁を乱数の種にすると %d です\\n\", seed);\n    srand((unsigned int)seed);\n    printf(\"今日のおすすめ番号は %d です\\n\", rand() % 100);\n    return 0;\n}\n"
  },
  {
   "name": "カンマ区切りデータを分解する",
   "files": [
    {
     "name": "main.c",
     "code": "/* カンマ区切りの売上データを数値に分解して合計する */\n#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\nint main(void) {\n    char data[] = \"1200,850,2400,640\";\n    char work[64];\n    char *p = work;\n    int sum = 0;\n    int count = 0;\n    strcpy(work, data);\n    while (1) {\n        char *comma = strchr(p, ',');\n        if (comma != NULL) {\n            *comma = '\\0';\n        }\n        sum += atoi(p);\n        count++;\n        printf(\"%d件目: %s 円\\n\", count, p);\n        if (comma == NULL) {\n            break;\n        }\n        p = comma + 1;\n    }\n    printf(\"合計は %d 円です\\n\", sum);\n    return 0;\n}\n"
    }
   ],
   "code": "/* カンマ区切りの売上データを数値に分解して合計する */\n#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\nint main(void) {\n    char data[] = \"1200,850,2400,640\";\n    char work[64];\n    char *p = work;\n    int sum = 0;\n    int count = 0;\n    strcpy(work, data);\n    while (1) {\n        char *comma = strchr(p, ',');\n        if (comma != NULL) {\n            *comma = '\\0';\n        }\n        sum += atoi(p);\n        count++;\n        printf(\"%d件目: %s 円\\n\", count, p);\n        if (comma == NULL) {\n            break;\n        }\n        p = comma + 1;\n    }\n    printf(\"合計は %d 円です\\n\", sum);\n    return 0;\n}\n"
  },
  {
   "name": "うるう年を判定する",
   "files": [
    {
     "name": "main.c",
     "code": "/* 西暦年がうるう年かどうかを関数で判定する */\n#include <stdio.h>\nint isLeapYear(int year) {\n    if (year % 400 == 0) {\n        return 1;\n    }\n    if (year % 100 == 0) {\n        return 0;\n    }\n    return year % 4 == 0;\n}\nint main(void) {\n    int years[] = {2024, 2025, 2000, 1900, 2028};\n    int i;\n    for (i = 0; i < 5; i++) {\n        printf(\"%d年は%sです\\n\", years[i],\n               isLeapYear(years[i]) ? \"うるう年\" : \"平年\");\n    }\n    return 0;\n}\n"
    }
   ],
   "code": "/* 西暦年がうるう年かどうかを関数で判定する */\n#include <stdio.h>\nint isLeapYear(int year) {\n    if (year % 400 == 0) {\n        return 1;\n    }\n    if (year % 100 == 0) {\n        return 0;\n    }\n    return year % 4 == 0;\n}\nint main(void) {\n    int years[] = {2024, 2025, 2000, 1900, 2028};\n    int i;\n    for (i = 0; i < 5; i++) {\n        printf(\"%d年は%sです\\n\", years[i],\n               isLeapYear(years[i]) ? \"うるう年\" : \"平年\");\n    }\n    return 0;\n}\n"
  },
  {
   "name": "sprintfでレシートを整形する",
   "files": [
    {
     "name": "main.c",
     "code": "/* sprintfで文字列に整形してからレシートを表示する */\n#include <stdio.h>\nint main(void) {\n    char receipt[256];\n    const char *item = \"りんご\";\n    int price = 180;\n    int count = 4;\n    int total = price * count;\n    sprintf(receipt, \"%s %d円 x %d個 = %d円\", item, price, count, total);\n    printf(\"--- レシート ---\\n\");\n    printf(\"%s\\n\", receipt);\n    sprintf(receipt, \"お預かり %d円、おつり %d円\", 1000, 1000 - total);\n    printf(\"%s\\n\", receipt);\n    return 0;\n}\n"
    }
   ],
   "code": "/* sprintfで文字列に整形してからレシートを表示する */\n#include <stdio.h>\nint main(void) {\n    char receipt[256];\n    const char *item = \"りんご\";\n    int price = 180;\n    int count = 4;\n    int total = price * count;\n    sprintf(receipt, \"%s %d円 x %d個 = %d円\", item, price, count, total);\n    printf(\"--- レシート ---\\n\");\n    printf(\"%s\\n\", receipt);\n    sprintf(receipt, \"お預かり %d円、おつり %d円\", 1000, 1000 - total);\n    printf(\"%s\\n\", receipt);\n    return 0;\n}\n"
  },
  {
   "name": "関数で税込み価格を計算する",
   "files": [
    {
     "name": "main.c",
     "code": "/* 消費税率を引数で受け取る関数で税込み価格を求める */\n#include <stdio.h>\nint taxIncluded(int price, int ratePercent) {\n    return price + price * ratePercent / 100;\n}\nint main(void) {\n    int foods[] = {298, 450, 1200};\n    int i;\n    int sum = 0;\n    for (i = 0; i < 3; i++) {\n        int withTax = taxIncluded(foods[i], 8);\n        printf(\"食品%d: 税抜き %d 円 → 税込み %d 円\\n\",\n               i + 1, foods[i], withTax);\n        sum += withTax;\n    }\n    printf(\"税込み合計は %d 円です\\n\", sum);\n    return 0;\n}\n"
    }
   ],
   "code": "/* 消費税率を引数で受け取る関数で税込み価格を求める */\n#include <stdio.h>\nint taxIncluded(int price, int ratePercent) {\n    return price + price * ratePercent / 100;\n}\nint main(void) {\n    int foods[] = {298, 450, 1200};\n    int i;\n    int sum = 0;\n    for (i = 0; i < 3; i++) {\n        int withTax = taxIncluded(foods[i], 8);\n        printf(\"食品%d: 税抜き %d 円 → 税込み %d 円\\n\",\n               i + 1, foods[i], withTax);\n        sum += withTax;\n    }\n    printf(\"税込み合計は %d 円です\\n\", sum);\n    return 0;\n}\n"
  }
 ]
};
(function () {
  if (typeof GENGO_C_SAMPLES === 'undefined') return;
  var existing = {
    '配列': 'chap05',
    '関数': 'chap06',
    'ポインタ': 'chap10',
    '構造体': 'chap12',
    'ファイル入出力': 'chap13'
  };
  var select = document.getElementById('cChapSelect');
  var marker = select ? select.querySelector('option[value="linetrace"]') : null;
  Object.keys(window.GENGO_C_EXTRA_SAMPLES).forEach(function (label, index) {
    var key = existing[label] || ('extra' + (index + 1));
    if (!GENGO_C_SAMPLES[key]) GENGO_C_SAMPLES[key] = [];
    window.GENGO_C_EXTRA_SAMPLES[label].forEach(function (item) {
      GENGO_C_SAMPLES[key].push(item);
    });
    if (select && !existing[label]) {
      var option = document.createElement('option');
      option.value = key;
      option.textContent = label + '（' + window.GENGO_C_EXTRA_SAMPLES[label].length + '）';
      if (marker) select.insertBefore(option, marker);
      else select.appendChild(option);
    }
  });
})();
