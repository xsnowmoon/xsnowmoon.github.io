

(function () {
  'use strict';
  var LS_KEY = 'gengo_learn_v1';
  function loadLearn() {
    try { return JSON.parse(localStorage.getItem(LS_KEY) || '{}'); } catch (e) { return {}; }
  }
  function saveLearn(d) { try { localStorage.setItem(LS_KEY, JSON.stringify(d)); } catch (e) {} }
  var learn = loadLearn();
  learn.history = learn.history || [];      
  learn.counts = learn.counts || {};        
  learn.note = learn.note || '';            
  learn.quiz = learn.quiz || { ok: 0, ng: 0 };
  function escL(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mode() { return window.__gengoMode || 'python'; }
  function editorEl() { return document.getElementById('editor'); }

  
  var TERMS = {
    'インデント': '行頭の字下げ。Pythonでは処理のまとまり（ブロック）を表します。',
    'ブロック': 'まとめて実行される処理の範囲。Pythonはインデント、C/Web/Kotlinは { } で囲みます。',
    'コロン': 'Pythonで if・for・def などのブロック開始を示す記号「:」。',
    'セミコロン': 'C・JavaScriptなどで文の終わりを示す記号「;」。',
    '変数': '値を入れておく名前付きの箱。代入で値が入り、参照で取り出します。',
    '代入': '変数に値を入れること。記号は「=」。比較の「==」と区別します。',
    '比較演算子': '等しいか・大きいかなどを調べる記号（==, !=, <, > など）。結果は真か偽です。',
    'スコープ': '変数や関数が使える範囲。関数の中で作った変数は外では使えません。',
    '未定義': 'まだ定義されていない名前を使うこと。綴り違いや定義前の使用が原因です。',
    '型': '値の種類（整数・小数・文字列・真偽など）。型が合わない計算はエラーになります。',
    '型推論': '代入する値から変数の型を自動で決める仕組み（Kotlinの val x = 1 など）。',
    'null': '「何もない」を表す値。Kotlinでは型に ? を付けた場合だけ入れられます。',
    'None': 'Pythonで「何もない」を表す値。比較は == ではなく is を使います。',
    'NULL': 'C言語でポインタが何も指していないことを表す値。参照すると異常終了します。',
    'ポインタ': 'メモリ上の住所を入れる変数（C言語）。初期化せず使うと危険です。',
    'malloc': 'C言語でメモリを確保する関数。使い終わったら free で解放します。',
    'メモリリーク': '確保したメモリを解放し忘れ、使えるメモリが減り続ける問題。',
    'バッファオーバーフロー': '配列の範囲を超えて書き込み、隣のメモリを壊す危険な不具合。',
    '配列': '同じ型の値を番号（添字）で並べたもの。添字は0から始まります。',
    '添字': '配列の何番目かを表す番号。範囲外を指定するとエラーになります。',
    '関数': '処理をまとめて名前を付けたもの。引数を受け取り、戻り値を返します。',
    '引数': '関数へ渡す値。個数や型が定義と合わないとエラーになります。',
    '戻り値': '関数が呼び出し元へ返す値。return で指定します。',
    '再帰': '関数が自分自身を呼ぶこと。終了条件がないと無限に呼び続けます。',
    '例外': '実行中に起きた異常。try / except（catch）で受け止められます。',
    'Traceback': 'Pythonのエラー発生経路の表示。下の行ほど直接の原因に近いです。',
    '無限ループ': '終了条件を満たせず繰り返しが終わらない状態。',
    'val': 'Kotlinの読み取り専用変数。再代入できません。',
    'var': 'Kotlinの再代入できる変数。変えない値は val が推奨です。',
    'data class': 'Kotlinでデータ保持専用のクラス。equals や toString が自動生成されます。',
    'when': 'Kotlinの条件分岐。すべての場合を尽くすか else が必要になることがあります。',
    'コルーチン': 'Kotlinの非同期処理の仕組み。launch や async で開始します。',
    'suspend': 'Kotlinで中断可能な関数に付ける印。suspend関数かコルーチン内からしか呼べません。',
    'スコープ関数': 'Kotlinの let・run・apply・also・with。対象を一時的に扱う書き方です。',
    'DOM': 'HTML文書をプログラムから操作するための仕組み（document など）。',
    'イベント': 'クリックや入力などの出来事。addEventListener で処理を登録します。',
    'Promise': 'JavaScriptの非同期処理の結果を表すオブジェクト。await や then/catch で扱います。',
    'await': 'Promiseの完了を待つ書き方。async関数の中でだけ使えます。',
    'セレクタ': 'CSSでスタイルを適用する対象の指定（#id、.class、要素名など）。',
    'プロパティ': 'CSSの項目名（color、margin など）。値とセットで宣言します。',
    '連鎖エラー': '最初の1つのミスが原因で後続のエラーが次々に出ること。まず最初を直します。'
  };

  
  function categorize(iss) {
    var t = (iss.title || '') + ' ' + (iss.hint || '') + ' ' + (iss.kind || '');
    var rules = [
      ['関数の制約', /^func-|^css-var|引数|初期値|デフォルト|可変長/],
      ['記号の取り違え', /punct-|取り違え|見間違え|句読点|小数点|引用符の閉じ|囲みが|ハイフン|比較の記号|バックスラッシュ/],
      ['コロン忘れ', /コロン/], ['セミコロン忘れ', /セミコロン/], ['カッコの対応', /カッコ|括弧/],
      ['インデント', /インデント|字下げ/], ['代入と比較の混同', /条件.*=|代入/],
      ['未定義の名前', /定義されていません|未定義|not defined/], ['型の不一致', /型|TypeError|文字列.*計算|数値.*文字列/],
      ['全角・引用符', /全角|引用符/], ['文字列・コメント未閉じ', /文字列が閉じ|コメント.*閉じ/],
      ['メモリ関連', /malloc|free|ポインタ|NULL|メモリ|バッファ/], ['配列の範囲', /配列|添字|範囲外|index/i],
      ['null安全', /null|None|!!/i], ['無限ループ', /無限|while/], ['戻り値', /戻り値|return/],
      ['CSS', /CSS|プロパティ|セレクタ/], ['HTML', /HTML|タグ|id/], ['非同期', /await|Promise|コルーチン|suspend|async/],
      ['文法エラー', /文法|SyntaxError/]
    ];
    for (var i = 0; i < rules.length; i++) if (rules[i][1].test(t)) return rules[i][0];
    return 'その他';
  }
  var RELATED = {
    '記号の取り違え': ['セミコロン', 'コロン', 'ブロック'],
    'コロン忘れ': ['コロン', 'ブロック', 'インデント'], 'セミコロン忘れ': ['セミコロン', 'ブロック'],
    'カッコの対応': ['関数', '引数'], 'インデント': ['インデント', 'ブロック', 'スコープ'],
    '代入と比較の混同': ['代入', '比較演算子', '変数'], '未定義の名前': ['未定義', 'スコープ', '変数'],
    '型の不一致': ['型', '型推論', '引数'], '全角・引用符': ['変数'], '文字列・コメント未閉じ': ['ブロック'],
    'メモリ関連': ['ポインタ', 'malloc', 'メモリリーク', 'バッファオーバーフロー', 'NULL'],
    '配列の範囲': ['配列', '添字'], 'null安全': ['null', 'None', 'NULL'], '無限ループ': ['無限ループ', '再帰'],
    '戻り値': ['戻り値', '関数'], 'CSS': ['セレクタ', 'プロパティ'], 'HTML': ['DOM', 'イベント'],
    '非同期': ['await', 'Promise', 'コルーチン', 'suspend'], '文法エラー': ['連鎖エラー', 'ブロック'], 'その他': ['スコープ', '型'],
    '関数の制約': ['関数', '引数', '初期値', '可変長引数', '名前付き引数']
  };

  
  var EN_JP = [
    [/undefined name '([^']+)'/g, '「$1」という名前は定義されていません'],
    [/'([^']+)' imported but unused/g, '「$1」を読み込んでいますが使っていません'],
    [/redefinition of unused '([^']+)'/g, '使われていない「$1」が再定義されています'],
    [/local variable '([^']+)' is assigned to but never used/g, '変数「$1」に代入していますが使っていません'],
    [/unable to detect undefined names/g, '未定義の名前を検出できませんでした'],
    [/invalid syntax/g, '文法が正しくありません'], [/unexpected indent/g, '予期しないインデントです'],
    [/unindent does not match/g, 'インデントの深さが合っていません'],
    [/expected an indented block/g, 'インデントされた処理が必要です'],
    [/EOL while scanning string literal/g, '文字列が閉じていません'],
    [/f-string: expecting '}'/g, 'f文字列の { } が閉じていません']
  ];
  function translateEn(s) {
    var out = String(s || '');
    EN_JP.forEach(function (p) { out = out.replace(p[0], p[1]); });
    return out;
  }

  
  function stripCode(code, modeName) {
    var s = code.replace(/"""[\s\S]*?"""/g, '""').replace(/'''[\s\S]*?'''/g, "''");
    s = s.replace(/"(\\.|[^"\\])*"/g, '""').replace(/'(\\.|[^'\\])*'/g, "''").replace(/`(\\.|[^`\\])*`/g, '``');
    if (modeName === 'python') s = s.replace(/#[^\n]*/g, '');
    else s = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    return s;
  }
  function mkIssue(lines, line, level, kind, title, hint, category) {
    var srcline = lines[line - 1] || '';
    return { line: line, level: level, kind: kind, title: title, hint: hint, srcline: srcline, offset: 0, category: category || categorize({ title: title, hint: hint, kind: kind }) };
  }
  function extraChecks(code, modeName) {
    var issues = [], lines = code.split('\n'), clean = stripCode(code, modeName), cl = clean.split('\n');
    function add(line, level, kind, title, hint, cat) { issues.push(mkIssue(lines, line, level, kind, title, hint, cat)); }
    var i, m;
    if (modeName === 'python') {
      
      for (i = 0; i < cl.length; i++) {
        if (/\bopen\s*\(/.test(cl[i]) && !/^\s*with\b/.test(cl[i]) && !/\.close\s*\(/.test(clean)) {
          add(i + 1, 'warn', 'py-file-close', 'ファイルの閉じ忘れの疑いがあります', 'open() で開いたファイルは close() で閉じるか、with open(...) as f: の形にすると自動で閉じます。', 'その他');
        }
        if (/==\s*None|!=\s*None/.test(cl[i])) add(i + 1, 'warn', 'py-none-cmp', 'Noneとの比較は is / is not を使いましょう', 'None は1つだけの特別な値なので、== ではなく is None / is not None と書くのが決まりです。', 'null安全');
        if (/\.append\s*\(|\.extend\s*\(/.test(cl[i]) && /def\s+\w+\s*\([^)]*=\s*(\[\]|\{\})/.test(clean)) {  }
      }
      
      for (i = 0; i < cl.length; i++) if (/def\s+\w+\s*\([^)]*=\s*(\[\]|\{\}|set\(\))/.test(cl[i]))
        add(i + 1, 'warn', 'py-mutable-default', 'デフォルト引数にリスト/辞書を使うと前回の値が残ります', 'def f(x=None): として、関数の中で if x is None: x = [] と作り直しましょう。', 'その他');
      
      var noneVars = {};
      for (i = 0; i < cl.length; i++) {
        m = /^\s*([A-Za-z_]\w*)\s*=\s*None\b/.exec(cl[i]); if (m) noneVars[m[1]] = i + 1;
        Object.keys(noneVars).forEach(function (v) {
          if (i + 1 > noneVars[v] && new RegExp('\\b' + v + '\\s*(\\.|\\[|\\+|\\-|\\*|/)').test(cl[i]) && !new RegExp('^\\s*' + v + '\\s*=').test(cl[i]))
            add(i + 1, 'err', 'py-none-use', 'Noneのまま「' + v + '」を使っている可能性があります', v + ' は ' + noneVars[v] + '行目で None が入っています。値が入る前に属性・添字・計算に使うと AttributeError / TypeError になります。if ' + v + ' is not None: で確認しましょう。', 'null安全');
        });
      }
      
      for (i = 0; i < cl.length; i++) {
        m = /^(\s*)def\s+([A-Za-z_]\w*)\s*\(/.exec(cl[i]);
        if (m) {
          var indent = m[1].length, body = [];
          for (var j = i + 1; j < cl.length; j++) {
            if (cl[j].trim() === '') continue;
            var ind = (/^\s*/.exec(cl[j])[0]).length;
            if (ind <= indent) break;
            body.push(cl[j]);
          }
          var bodyText = body.join('\n');
          if (new RegExp('\\b' + m[2] + '\\s*\\(').test(bodyText) && !/\bif\b/.test(bodyText))
            add(i + 1, 'warn', 'py-recursion', '再帰関数「' + m[2] + '」に終了条件が見当たりません', '自分自身を呼ぶ関数は、止まる条件（if で return する分岐）がないと無限に呼び続けて RecursionError になります。', '無限ループ');
          
          var ann = /->\s*(int|float|str|bool)/.exec(cl[i]);
          if (ann) body.forEach(function (b, bi) {
            var r = /return\s+(.+)/.exec(b);
            if (r) {
              var v = r[1].trim();
              var bad = (ann[1] === 'int' && /^["']/.test(lines[i + 1 + bi] || '')) || (ann[1] === 'str' && /^-?\d+$/.test(v)) || (ann[1] === 'bool' && /^-?\d+$/.test(v));
              if (bad) add(i + 2 + bi, 'warn', 'py-return-type', '戻り値の型が注釈（' + ann[1] + '）と合っていない可能性があります', 'def の -> ' + ann[1] + ' は「この型を返す」という約束です。return する値の型をそろえましょう。', '戻り値');
            }
          });
          
          var hasVal = body.some(function (b) { return /return\s+\S/.test(b); });
          var hasBare = body.some(function (b) { return /^\s*return\s*$/.test(b); });
          if (hasVal && hasBare) add(i + 1, 'warn', 'py-return-mix', '関数「' + m[2] + '」で値を返す場合と返さない場合が混ざっています', '片方では値、片方では None が返るため、受け取る側で型エラーになりやすいです。返さない場合の値も決めておきましょう。', '戻り値');
        }
      }
    }
    if (modeName === 'c') {
      var mallocVars = {}, freedVars = {}, ptrDecl = {}, arrays = {};
      for (i = 0; i < cl.length; i++) {
        var line = cl[i];
        m = /\b([A-Za-z_]\w*)\s*=\s*(?:\([^)]*\)\s*)?malloc\s*\(/.exec(line); if (m) mallocVars[m[1]] = i + 1;
        m = /\bfree\s*\(\s*([A-Za-z_]\w*)\s*\)/.exec(line); if (m) freedVars[m[1]] = i + 1;
        m = /^\s*(?:int|char|float|double|long|short|void|unsigned)\s*\*\s*([A-Za-z_]\w*)\s*;/.exec(line); if (m) ptrDecl[m[1]] = i + 1;
        m = /\b(?:int|char|float|double|long|short)\s+([A-Za-z_]\w*)\s*\[\s*(\d+)\s*\]/.exec(line); if (m) arrays[m[1]] = { size: +m[2], line: i + 1 };
        
        if (/[/%]\s*0(?![\d.])/.test(line) && !/^\s*#/.test(line)) add(i + 1, 'err', 'c-div-zero', '0で割っています（ゼロ除算）', '0での割り算は実行時エラー（異常終了）になります。割る前に if (b != 0) で確認しましょう。これは実行時エラーです。', 'その他');
        
        var pf = /printf\s*\(\s*"([^"]*)"/.exec(lines[i] || '');
        if (pf) {
          var specs = pf[1].match(/%[-+ 0#]*\d*(?:\.\d+)?[diufFeEgGxXosc%]/g) || [];
          var argsPart = (lines[i] || '').slice((lines[i] || '').indexOf(pf[0]) + pf[0].length);
          specs.forEach(function (sp) {
            if (sp === '%%') return;
            if (/[fFeEgG]$/.test(sp) && /,\s*-?\d+\s*[,)]/.test(argsPart)) add(i + 1, 'warn', 'c-printf-type', 'printfの書式 ' + sp + ' と引数の型が合っていない可能性があります', '%f には小数（double）、%d には整数を渡します。型が違うと文字化けや異常な値になります。', '型の不一致');
            if (/[di]$/.test(sp) && /,\s*-?\d+\.\d+/.test(argsPart)) add(i + 1, 'warn', 'c-printf-type', 'printfの書式 ' + sp + ' に小数を渡している可能性があります', '%d には整数、%f には小数を渡します。', '型の不一致');
          });
        }
        
        if (/\b(strcpy|strcat|sprintf|gets)\s*\(/.test(line)) add(i + 1, 'warn', 'c-buffer', 'バッファオーバーフローの危険がある関数を使っています', 'strcpy 等はコピー先の大きさを確認しません。strncpy / snprintf など上限を指定できる関数を使いましょう。', 'メモリ関連');
        
        m = /\bchar\s+([A-Za-z_]\w*)\s*=\s*(\d{3,})/.exec(line);
        if (m && +m[2] > 127) add(i + 1, 'warn', 'c-overflow', 'char型に大きな値（' + m[2] + '）を入れています', 'charはおおよそ -128〜127 までです。超えると値が回り込んで（オーバーフロー）意図と違う値になります。int を使いましょう。', '型の不一致');
        
        Object.keys(arrays).forEach(function (a) {
          var mm = new RegExp('\\b' + a + '\\s*\\[\\s*(\\d+)\\s*\\]').exec(line);
          if (mm && +mm[1] >= arrays[a].size && i + 1 !== arrays[a].line)
            add(i + 1, 'err', 'c-array-oob', '配列「' + a + '」の範囲外（添字' + mm[1] + '）を指定しています', a + ' は ' + arrays[a].size + '個（添字0〜' + (arrays[a].size - 1) + '）です。範囲外は隣のメモリを壊す実行時エラーです。', '配列の範囲');
        });
        
        if (/\bwhile\s*\(\s*1\s*\)/.test(line) && !/\bbreak\b/.test(clean.slice(clean.indexOf(line))))
          add(i + 1, 'warn', 'c-inf-loop', 'while(1) に break が見当たりません', '終了条件がないと無限ループになります。抜ける条件で break しましょう。', '無限ループ');
      }
      Object.keys(mallocVars).forEach(function (v) {
        if (!freedVars[v]) add(mallocVars[v], 'warn', 'c-leak', 'mallocした「' + v + '」を free していません（メモリリーク）', 'malloc で確保したメモリは free(' + v + ') で解放します。解放忘れが続くとメモリが不足します。', 'メモリ関連');
        if (!new RegExp('if\\s*\\(\\s*!?\\s*' + v + '\\b').test(clean) && !new RegExp(v + '\\s*==\\s*NULL|NULL\\s*==\\s*' + v).test(clean))
          add(mallocVars[v], 'warn', 'c-malloc-null', 'mallocの結果がNULLか確認していません', '確保に失敗すると NULL が返ります。if (' + v + ' == NULL) で確認してから使いましょう。', 'メモリ関連');
      });
      Object.keys(freedVars).forEach(function (v) {
        if (!mallocVars[v]) add(freedVars[v], 'warn', 'c-free-mismatch', 'freeしている「' + v + '」の malloc が見当たりません', 'malloc していないメモリを free すると異常終了します。確保と解放の対応を確認しましょう。', 'メモリ関連');
      });
      Object.keys(ptrDecl).forEach(function (v) {
        var after = cl.slice(ptrDecl[v]).join('\n');
        var used = new RegExp('\\*\\s*' + v + '\\b|\\b' + v + '\\s*->|\\b' + v + '\\s*\\[').test(after);
        var assigned = new RegExp('\\b' + v + '\\s*=').test(after);
        if (used && !assigned) add(ptrDecl[v], 'err', 'c-ptr-uninit', 'ポインタ「' + v + '」を初期化せずに使っています', '住所が入っていないポインタを使うと、でたらめな場所を読み書きして異常終了します。NULL か実在する変数の住所（&変数）・malloc の結果を入れてから使いましょう。', 'メモリ関連');
      });
      
      for (i = 0; i < cl.length; i++) {
        m = /\b([A-Za-z_]\w*)\s*=\s*NULL\b/.exec(cl[i]);
        if (m) {
          var rest = cl.slice(i + 1).join('\n');
          if (new RegExp('\\*\\s*' + m[1] + '\\b|\\b' + m[1] + '\\s*->').test(rest) && !new RegExp('\\b' + m[1] + '\\s*=[^=]').test(rest.split(new RegExp('\\*\\s*' + m[1] + '\\b|\\b' + m[1] + '\\s*->'))[0]))
            add(i + 1, 'err', 'c-null-deref', 'NULLの「' + m[1] + '」を参照している可能性があります', 'NULL（何も指していない）を * や -> で使うと異常終了します。if (' + m[1] + ' != NULL) で確認しましょう。', 'メモリ関連');
        }
      }
      
      var protos = {}, defs = {};
      for (i = 0; i < cl.length; i++) {
        m = /^\s*(?:int|void|char|float|double|long)\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*(;|\{)?/.exec(cl[i]);
        if (m && m[2] !== 'void') {
          var argc = m[2].trim() === '' ? 0 : m[2].split(',').length;
          if (m[3] === ';') protos[m[1]] = { argc: argc, line: i + 1 };
          else if (m[1] !== 'main') defs[m[1]] = { argc: argc, line: i + 1 };
        }
      }
      Object.keys(protos).forEach(function (f) {
        if (defs[f] && defs[f].argc !== protos[f].argc)
          add(defs[f].line, 'err', 'c-decl-mismatch', '関数「' + f + '」の宣言と定義で引数の個数が違います', '宣言（' + protos[f].line + '行目）は引数' + protos[f].argc + '個、定義は' + defs[f].argc + '個です。どちらかにそろえましょう。', '型の不一致');
      });
    }
    if (modeName === 'web') {
      var ids = {}, classes = {};
      var idRe = /id\s*=\s*"([^"]+)"/g, mm2;
      while ((mm2 = idRe.exec(code))) ids[mm2[1]] = true;
      var clRe = /class\s*=\s*"([^"]+)"/g;
      while ((mm2 = clRe.exec(code))) mm2[1].split(/\s+/).forEach(function (c) { if (c) classes[c] = true; });
      var listeners = {};
      for (i = 0; i < lines.length; i++) {
        var L = lines[i];
        var g = /getElementById\(\s*['"]([^'"]+)['"]\s*\)/.exec(L) || /querySelector\(\s*['"]#([A-Za-z][\w-]*)['"]\s*\)/.exec(L);
        if (g && !ids[g[1]]) add(i + 1, 'err', 'web-id-mismatch', 'id「' + g[1] + '」の要素がHTMLにありません', 'getElementById / querySelector で探す id と、HTML側の id="..." の綴りをそろえましょう。見つからないと null になり、次の操作でエラーになります（null要素アクセス）。', 'HTML');
        var qs = /querySelector\(\s*['"]\.([A-Za-z][\w-]*)['"]\s*\)/.exec(L);
        if (qs && !classes[qs[1]]) add(i + 1, 'warn', 'web-class-mismatch', 'class「' + qs[1] + '」の要素がHTMLにありません', 'CSSやJSで指定する class 名とHTML側の class="..." をそろえましょう。', 'HTML');
        var ae = /addEventListener\(\s*['"](\w+)['"]/.exec(L);
        if (ae) {
          var key = (g ? g[1] : (L.match(/(\w+)\.addEventListener/) || [])[1] || '?') + ':' + ae[1];
          if (listeners[key]) add(i + 1, 'warn', 'web-event-dup', '同じ要素・同じイベント（' + ae[1] + '）に処理を二重登録している可能性があります', listeners[key] + '行目でも登録しています。クリック1回で処理が2回動く原因になります。', 'HTML');
          else listeners[key] = i + 1;
        }
        if (/\bawait\b/.test(L) && !/async/.test(code.slice(0, code.indexOf(L))))
          add(i + 1, 'err', 'web-await', 'await を async 関数の中で使っていません', 'await は async function の中か、モジュールの最上位でだけ使えます。関数に async を付けましょう。', '非同期');
        if (/\bfetch\s*\(/.test(L) && !/await|\.then|\.catch/.test(L))
          add(i + 1, 'warn', 'web-promise', 'fetch の結果（Promise）を待たずに使っている可能性があります', 'fetch は Promise を返します。await fetch(...) か .then(...)、失敗時の .catch(...) を付けましょう。', '非同期');
        if (/\.then\s*\(/.test(L) && !/\.catch\s*\(/.test(code))
          add(i + 1, 'warn', 'web-promise-catch', 'Promiseに .catch（失敗時の処理）がありません', '通信失敗などでエラーが握りつぶされます。.catch(...) で失敗時の表示を決めましょう。', '非同期');
        
        var cssBad = /(color|background-color)\s*:\s*(\d+(?:px|em|rem|%))\s*;/.exec(L) || /(width|height|margin|padding|font-size)\s*:\s*(red|blue|green|black|white)\s*;/.exec(L) || /display\s*:\s*(\w+)\s*;/.exec(L);
        if (cssBad && cssBad[1] === 'display' && !/^(block|inline|inline-block|flex|grid|none|contents|table|list-item)$/.test(cssBad[2]))
          add(i + 1, 'warn', 'web-css-value', 'CSSの display の値「' + cssBad[2] + '」は無効です', 'display には block / inline / flex / grid / none などを指定します。無効な値はブラウザに無視されます。', 'CSS');
        else if (cssBad && cssBad[1] !== 'display')
          add(i + 1, 'warn', 'web-css-value', 'CSSプロパティ「' + cssBad[1] + '」の値「' + cssBad[2] + '」が合っていません', '色には色名・#rrggbb、大きさには数値+単位を指定します。無効な値は無視されます。', 'CSS');
        
        var sel = /^\s*#([A-Za-z][\w-]*)\s*\{/.exec(L);
        if (sel && !ids[sel[1]]) add(i + 1, 'warn', 'web-css-selector', 'CSSの #'+sel[1]+' に対応するidの要素がありません', '存在しない要素へのCSS指定は効きません。HTML側の id とそろえましょう。', 'CSS');
        var selc = /^\s*\.([A-Za-z][\w-]*)\s*\{/.exec(L);
        if (selc && !classes[selc[1]]) add(i + 1, 'warn', 'web-css-selector', 'CSSの .'+selc[1]+' に対応するclassの要素がありません', '存在しない要素へのCSS指定は効きません。HTML側の class とそろえましょう。', 'CSS');
        
        if (/\b(documnet|consloe|alret|getElementByID|querySelctor)\b/.test(L))
          add(i + 1, 'err', 'web-js-typo', 'JavaScriptの名前の綴り間違いの可能性があります', 'document / console / alert / getElementById / querySelector の綴りを確認しましょう。大文字小文字も区別されます。', '未定義の名前');
      }
      
      Object.keys(ids).forEach(function (id) {
        if (/btn|button/i.test(id) && code.indexOf(id) >= 0 && !new RegExp(id + "[^\\n]*addEventListener|getElementById\\(['\"]" + id + "['\"]\\)[^\\n]*addEventListener|onclick").test(code) && new RegExp('<button[^>]*id="' + id + '"').test(code) && !new RegExp('<button[^>]*id="' + id + '"[^>]*onclick').test(code)) {
          var ln = lines.findIndex(function (x) { return x.indexOf('id="' + id + '"') >= 0; }) + 1;
          add(ln || 1, 'warn', 'web-event-missing', 'ボタン「' + id + '」にクリック処理が登録されていません', '押しても何も起きません。addEventListener("click", ...) か onclick で処理を登録しましょう。', 'HTML');
        }
      });
    }
    if (modeName === 'kotlin') {
      var valVars = {}, varVars = {};
      for (i = 0; i < cl.length; i++) {
        var K = cl[i];
        m = /\bval\s+([A-Za-z_]\w*)/.exec(K); if (m) valVars[m[1]] = i + 1;
        m = /\bvar\s+([A-Za-z_]\w*)/.exec(K); if (m) varVars[m[1]] = i + 1;
        if (/!!/.test(K)) add(i + 1, 'warn', 'kt-bang', '!! はnullのときに例外で落ちます', '!! は「nullではないはず」と断言する記号です。外れると NullPointerException になります。?.（安全呼び出し）や ?:（エルビス演算子）、if での確認に置き換えましょう。', 'null安全');
        if (/\bArray<|\barrayOf\s*\(/.test(K) && /\.add\s*\(/.test(clean))
          add(i + 1, 'warn', 'kt-list-array', '配列（Array）に add はできません', '要素を増やしたいなら MutableList（mutableListOf）を使います。List は読み取り専用、MutableList は追加・削除できます。', '型の不一致');
        m = /fun\s+([A-Za-z_]\w*)\s*\([^)]*\)\s*:\s*(Int|String|Boolean|Double)/.exec(K);
        if (m) {
          var restK = cl.slice(i, i + 15).join('\n');
          var rm = /return\s+("[^"]*"|-?\d+(?:\.\d+)?|true|false)/.exec(lines.slice(i, i + 15).join('\n'));
          if (rm) {
            var rv = rm[1];
            var badK = (m[2] === 'Int' && /^"/.test(rv)) || (m[2] === 'String' && /^-?\d/.test(rv)) || (m[2] === 'Boolean' && !/^(true|false)$/.test(rv));
            if (badK) add(i + 1, 'err', 'kt-return-type', '関数「' + m[1] + '」の戻り値の型（' + m[2] + '）と return の値が合いません', '宣言した戻り値の型と、実際に return する値の型をそろえましょう。', '戻り値');
          }
        }
        if (/^\s*class\s+([A-Z]\w*)\s*\(\s*(val|var)\b/.test(K) && !/^\s*data\s+class/.test(K))
          add(i + 1, 'warn', 'kt-data-class', 'データを保持するだけのクラスは data class が便利です', 'data class にすると equals・hashCode・toString・copy が自動で用意されます。', 'その他');
        if (/\bwhen\s*\(/.test(K) && !/\belse\b/.test(cl.slice(i, i + 20).join('\n')))
          add(i + 1, 'warn', 'kt-when', 'when に else（その他の場合）がありません', '条件をすべて尽くしていないと、どれにも当てはまらない場合に困ります。else を追加するか、全パターンを書きましょう。', 'その他');
        if (/\blaunch\s*\{|\basync\s*\{/.test(K) && !/CoroutineScope|lifecycleScope|viewModelScope|runBlocking|coroutineScope/.test(clean))
          add(i + 1, 'warn', 'kt-coroutine', 'コルーチンを開始するスコープが見当たりません', 'launch / async は CoroutineScope の中で使います。runBlocking { } や coroutineScope { } で囲みましょう。', '非同期');
        if (/\.let\s*\{[^}]*\bit\./.test(K) || /\.apply\s*\{[^}]*\bthis\./.test(K))
          add(i + 1, 'warn', 'kt-scope-fn', 'スコープ関数の受け取り方を確認しましょう', 'let は it、apply/run は this で対象を受け取ります。混同すると名前が見つからずエラーになります。', 'その他');
        
        if (/\b(val|var)\s+\w+\s*:\s*(Int|String|Double|Boolean)\s*=\s*(\d+|""|true|false)/.test(K))
          add(i + 1, 'warn', 'kt-type-infer', '型は初期値から推論できるので省略できます', 'val x: Int = 1 は val x = 1 と書けます（型推論）。nullを入れたい場合など、推論できないときだけ型を書きます。', '型の不一致');
      }
      Object.keys(valVars).forEach(function (v) {
        for (var j = valVars[v]; j < cl.length; j++) {
          if (new RegExp('^\\s*' + v + '\\s*=[^=]').test(cl[j]))
            add(j + 1, 'err', 'kt-val-reassign', 'val「' + v + '」に再代入しています', 'val は読み取り専用です。値を変えたいなら var にしましょう。変えない値は val のままが安全です。', '型の不一致');
        }
      });
      Object.keys(varVars).forEach(function (v) {
        var reassigned = cl.slice(varVars[v]).some(function (x) { return new RegExp('^\\s*' + v + '\\s*(=[^=]|\\+=|-=|\\+\\+|--)').test(x); });
        if (!reassigned) add(varVars[v], 'warn', 'kt-var-val', 'var「' + v + '」は再代入されていないので val で十分です', '変えない値は val にすると、うっかり書き換えるミスを防げます。', '型の不一致');
      });
      
      var suspendFns = {};
      for (i = 0; i < cl.length; i++) { m = /suspend\s+fun\s+([A-Za-z_]\w*)/.exec(cl[i]); if (m) suspendFns[m[1]] = i + 1; }
      Object.keys(suspendFns).forEach(function (f) {
        for (var j = 0; j < cl.length; j++) {
          if (j + 1 !== suspendFns[f] && new RegExp('\\b' + f + '\\s*\\(').test(cl[j]) && !/suspend\s+fun|launch|async|runBlocking/.test(cl.slice(Math.max(0, j - 3), j + 1).join('\n')))
            add(j + 1, 'err', 'kt-suspend-call', 'suspend関数「' + f + '」を通常の場所から呼んでいます', 'suspend関数は、別のsuspend関数の中かコルーチン（launch / runBlocking など）の中でしか呼べません。', '非同期');
        }
      });
      
      var nullableVars = {};
      for (i = 0; i < cl.length; i++) { m = /\b(?:val|var)\s+([A-Za-z_]\w*)\s*:\s*\w+\?/.exec(cl[i]); if (m) nullableVars[m[1]] = i + 1; }
      Object.keys(nullableVars).forEach(function (v) {
        for (var j = nullableVars[v]; j < cl.length; j++) {
          if (new RegExp('\\b' + v + '\\.(?!\\?)').test(cl[j]) && !new RegExp('\\b' + v + '\\?\\.').test(cl[j]))
            add(j + 1, 'err', 'kt-null-safety', 'null許容型「' + v + '」をそのまま使っています', v + ' は null かもしれません。' + v + '?.プロパティ（安全呼び出し）や ' + v + ' ?: 初期値 で扱いましょう。', 'null安全');
        }
      });
    }
    
    if (modeName === 'c' || modeName === 'kotlin' || modeName === 'web') {
      var declRe = modeName === 'c' ? /^\s*(?:int|char|float|double|long|short)\s+([A-Za-z_]\w*)\s*(?:=[^;]*)?;/ : modeName === 'kotlin' ? /\b(?:val|var)\s+([A-Za-z_]\w*)/ : /\b(?:let|const|var)\s+([A-Za-z_$][\w$]*)/;
      for (i = 0; i < cl.length; i++) {
        m = declRe.exec(cl[i]);
        if (m && m[1] !== 'main') {
          var uses = (clean.match(new RegExp('\\b' + m[1] + '\\b', 'g')) || []).length;
          if (uses <= 1) add(i + 1, 'warn', 'unused-var', '変数「' + m[1] + '」が使われていません', '宣言したのに使っていない変数です。使う予定がないなら消すか、名前の綴り違いで別の変数を使っていないか確認しましょう。', 'その他');
        }
      }
    }
    return issues;
  }

  
  function causeCandidates(iss, diag) {
    var cat = iss.category || categorize(iss);
    var base = {
      'コロン忘れ': ['行末の「:」の付け忘れ', '条件式の途中で改行してしまっている', '全角の「：」を使っている'],
      'セミコロン忘れ': ['文末の「;」の付け忘れ', '次の行が同じ文の続きとして読まれている', '全角の「；」を使っている'],
      '未定義の名前': ['名前の綴り違い', '定義する前に使っている', '別の関数の中（スコープ外）で作った変数を使っている'],
      '型の不一致': ['文字列と数値をそのまま計算している', 'input() の結果（文字列）を変換していない', '関数の戻り値の型が想定と違う'],
      'null安全': ['値が入る前に使っている', '関数の戻り値が null / None だった', '初期化を忘れている'],
      'メモリ関連': ['確保と解放の対応漏れ', '初期化していないポインタの使用', '配列・バッファの範囲超過'],
      '文法エラー': ['直前の行の記号（括弧・引用符・コロン）の閉じ忘れ', 'インデントの崩れ', '全角記号の混入'],
      '関数の制約': ['省略できる引数（初期値のある引数）を前に置いている', '呼ぶときに必須の引数を渡し忘れている／余分に渡している', '名前付きで渡す名前が定義とそろっていない']
    };
    return base[cat] || ['指摘行そのものの書き間違い', '直前の行・同じブロック内の不整合', '名前・型・スコープの取り違え'];
  }
  function fixCandidates(iss) {
    var cat = iss.category || categorize(iss);
    var common = [
      { label: '候補1（推奨）：診断の修正方法どおりに直す', safety: '高', desc: '安全度が高い標準的な直し方です。' },
      { label: '候補2：該当行を書き直す', safety: '中', desc: '行全体を正しい形に書き直します。意図が変わらないか確認が必要です。' },
      { label: '候補3：処理を分けて書き直す', safety: '中', desc: '1行を複数行に分け、原因を切り分けてから直します。' }
    ];
    if (cat === 'コロン忘れ') common[0].apply = 'add-colon';
    if (cat === 'セミコロン忘れ') common[0].apply = 'add-semicolon';
    if (cat === '代入と比較の混同') common[0].apply = 'eq-to-eqeq';
    if (cat === '全角・引用符') common[0].apply = 'fullwidth';
    if (cat === 'null安全' && mode() === 'python') common[0].apply = 'none-is';
    return common;
  }
  function alternatives(iss) {
    var cat = iss.category || categorize(iss);
    var alt = {
      'コロン忘れ': '条件が単純なら三項演算子や1行の if 文に書き換える方法もありますが、読みやすさでは通常の if ブロックが推奨です。',
      '未定義の名前': '名前を直す以外に、先に変数を定義して初期値を入れる方法、関数の引数として渡す方法もあります。',
      '型の不一致': 'int() / float() / str() で変換する方法と、最初から数値として入力を受け取る方法があります。',
      'メモリ関連': '固定長配列に置き換える方法、確保と解放を同じ関数内にまとめる方法があります。',
      'null安全': '?.（安全呼び出し）、?:（初期値）、if での確認、の3通りがあります。',
      '無限ループ': 'for 文で回数を決める方法、終了条件を先に判定する方法があります。',
      '関数の制約': '順番を入れ替える方法のほかに、後ろの引数にも初期値を付ける方法、名前付きで渡す方法（Python・Kotlin）があります。C・Javaには初期値がないので、呼び出し側で毎回渡します。'
    };
    return alt[cat] || '同じ結果になる書き方は複数あります。まずは診断の修正方法で直し、動いたら読みやすい書き方に整えましょう。';
  }
  function applyLineFix(iss, applyKind) {
    var ed = editorEl(); if (!ed) return false;
    var lines = ed.value.split('\n'), idx = Math.max(0, (iss.line || 1) - 1);
    if (idx >= lines.length) return false;
    var before = ed.value, line = lines[idx], nl = line;
    if (applyKind === 'add-colon' && !/:\s*(#.*)?$/.test(line)) nl = line.replace(/(\s*#.*)?$/, ':$1');
    else if (applyKind === 'add-semicolon' && !/;\s*$/.test(line)) nl = line + ';';
    else if (applyKind === 'eq-to-eqeq') nl = line.replace(/([^=!<>])=([^=])/, '$1==$2');
    else if (applyKind === 'fullwidth') nl = line.replace(/[＝（）；：，]/g, function (c) { return { '＝': '=', '（': '(', '）': ')', '；': ';', '：': ':', '，': ',' }[c]; });
    else if (applyKind === 'none-is') nl = line.replace(/==\s*None/g, 'is None').replace(/!=\s*None/g, 'is not None');
    else return false;
    if (nl === line) return false;
    lines[idx] = nl;
    ed.value = lines.join('\n');
    ed.dispatchEvent(new Event('input', { bubbles: true }));
    return { before: before, after: ed.value, beforeLine: line, afterLine: nl };
  }
  function recheck() {
    var m = mode();
    try {
      if (m === 'python' && typeof runFullCheck === 'function') return runFullCheck();
      if (m === 'c' && typeof gengoCRunCheck === 'function') return gengoCRunCheck();
      if (m === 'web' && typeof gengoWebRunCheck === 'function') return gengoWebRunCheck();
      if (m === 'kotlin' && typeof gengoKtRunCheck === 'function') return gengoKtRunCheck();
    } catch (e) {}
    return null;
  }

  
  var SIMILAR = {
    'コロン忘れ': { q: '次のコードの間違いを直してください。\nfor i in range(3)\n    print(i)', a: 'for i in range(3): と行末にコロンを付けます。' },
    'セミコロン忘れ': { q: '次のCコードの間違いを直してください。\nint x = 5\nprintf("%d", x);', a: 'int x = 5; と文末にセミコロンを付けます。' },
    '未定義の名前': { q: 'total = 100 のあと print(totla) と書くとどうなりますか？', a: '綴り違いで未定義エラーになります。定義した名前と完全に同じ綴りで使います。' },
    '型の不一致': { q: 'input() で受け取った値に 1 を足すにはどうしますか？', a: 'input() は文字列を返すので int(input()) のように数値へ変換します。' },
    'null安全': { q: 'Kotlinで null かもしれない変数 name の長さを安全に得る書き方は？', a: 'name?.length ?: 0 のように安全呼び出しとエルビス演算子を使います。' },
    'メモリ関連': { q: 'malloc したら必ず何をしますか？', a: 'NULLチェックと、使い終わったあとの free での解放です。' },
    '無限ループ': { q: 'while True: のループを止めるには何が必要ですか？', a: '条件を満たしたら break する終了条件が必要です。' }
  };
  function similarFor(cat) { return SIMILAR[cat] || { q: '指摘された行と直前の行を見比べて、記号の対応・名前の綴り・型を確認してください。', a: '原因は指摘行か直前にあります。1つ直したら再チェックします。' }; }
  var QUIZ = [
    { q: 'Pythonで if 文の行末に必要な記号は？', c: [';', ':', '.'], a: 1, cat: 'コロン忘れ' },
    { q: 'C言語で文の終わりを示す記号は？', c: [':', ',', ';'], a: 2, cat: 'セミコロン忘れ' },
    { q: '「等しいか」を調べる比較演算子は？', c: ['=', '==', '=>'], a: 1, cat: '代入と比較の混同' },
    { q: 'malloc で確保したメモリはどうしますか？', c: ['そのまま', 'freeで解放', 'printfで表示'], a: 1, cat: 'メモリ関連' },
    { q: 'Kotlinで再代入できない変数は？', c: ['var', 'val', 'let'], a: 1, cat: '型の不一致' },
    { q: 'await が使えるのはどこですか？', c: ['どこでも', 'async関数の中', 'CSSの中'], a: 1, cat: '非同期' }
  ];

  
  function ensurePanel() {
    if (document.getElementById('learnModal')) return;
    var btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'btnLearn'; btn.className = 'manual-btn';
    btn.textContent = '📚 学習ノート';
    btn.title = '間違いの傾向・苦手分野・エラー履歴・用語辞典・学習ノート・類似問題・理解度チェック';
    var manual = document.getElementById('btnManual');
    if (manual && manual.parentNode) manual.parentNode.insertBefore(btn, manual.nextSibling);
    else document.body.appendChild(btn);
    var modal = document.createElement('div');
    modal.id = 'learnModal';
    modal.innerHTML = '<div class="box"><button type="button" class="diag-btn" id="learnClose" style="float:right">✕ 閉じる</button>' +
      '<h2>📚 学習ノート・傾向分析</h2><div id="learnBody"></div></div>';
    document.body.appendChild(modal);
    btn.addEventListener('click', function () { if (typeof window.__gengoSaveLearnNote === 'function') window.__gengoSaveLearnNote(); renderPanel(); modal.style.display = 'flex'; });
    modal.addEventListener('click', function (e) {
      if (e.target === modal || e.target.id === 'learnClose') {
        if (typeof window.__gengoSaveLearnNote === 'function') window.__gengoSaveLearnNote();
        modal.style.display = 'none';
      }
    });
    window.addEventListener('beforeunload', function () {
      if (typeof window.__gengoSaveLearnNote === 'function') window.__gengoSaveLearnNote();
    });
  }
  function renderPanel() {
    var body = document.getElementById('learnBody'); if (!body) return;
    var cats = Object.keys(learn.counts).sort(function (a, b) { return learn.counts[b] - learn.counts[a]; });
    var max = cats.length ? learn.counts[cats[0]] : 1;
    var html = '<h3>間違いの傾向・苦手分野</h3>';
    if (!cats.length) html += '<p>まだ記録がありません。チェックで問題が見つかると、ここに傾向がたまります。</p>';
    else {
      html += '<table><tr><th>分野</th><th>回数</th><th style="width:45%"></th></tr>' + cats.map(function (c) {
        return '<tr><td>' + escL(c) + '</td><td>' + learn.counts[c] + '</td><td><div class="learn-bar" style="width:' + Math.round(learn.counts[c] / max * 100) + '%"></div></td></tr>';
      }).join('') + '</table>';
      html += '<p>いちばん多いのは「<b>' + escL(cats[0]) + '</b>」です。類似問題で練習しましょう。</p>';
      var sim = similarFor(cats[0]);
      html += '<h3>類似問題（苦手分野から出題）</h3><pre>' + escL(sim.q) + '</pre>' +
        '<details><summary>答えを見る</summary><p>' + escL(sim.a) + '</p></details>';
    }
    html += '<h3>理解度チェック</h3><div id="quizBox"></div>' +
      '<p style="font-size:12px" id="quizScore">これまでの成績：正解 ' + learn.quiz.ok + ' / 不正解 ' + learn.quiz.ng + '</p>';
    html += '<h3>エラー履歴（直近20件）</h3>';
    if (!learn.history.length) html += '<p>履歴はまだありません。</p>';
    else html += '<table><tr><th>日時</th><th>モード</th><th>内容</th></tr>' + learn.history.slice(-20).reverse().map(function (h) {
      return '<tr><td>' + escL(h.time) + '</td><td>' + escL(h.mode) + '</td><td>' + escL(h.summary) + '</td></tr>';
    }).join('') + '</table>';
    html += '<h3>用語辞典</h3><input type="search" id="termSearch" placeholder="用語を検索（例：ポインタ、await、val）"><div id="termList"></div>';
    html += '<h3>エラー学習ノート</h3><textarea id="learnNote" placeholder="間違えた理由や覚えたことを書いておきましょう（この端末に保存されます）">' + escL(learn.note) + '</textarea>' +
      '<p><button type="button" class="diag-btn" id="noteSave">💾 ノートを保存</button> ' +
      '<button type="button" class="diag-btn" id="learnClear">🗑 学習記録をすべて削除</button></p>' +
      '<h3>実行結果から原因を探す</h3><p>現在のモードの実行結果（Python／C は実行結果欄、Web はJS実行結果）を解析します。</p>' +
      '<button type="button" class="diag-btn" id="analyzeOutput">🔍 実行結果を解析</button><div id="outputAnalysis"></div>';
    body.innerHTML = html;
    function renderTerms(q) {
      var list = Object.keys(TERMS).filter(function (t) { return !q || t.indexOf(q) >= 0 || TERMS[t].indexOf(q) >= 0; });
      document.getElementById('termList').innerHTML = list.length
        ? '<table>' + list.map(function (t) { return '<tr><td><b>' + escL(t) + '</b></td><td>' + escL(TERMS[t]) + '</td></tr>'; }).join('') + '</table>'
        : '<p>見つかりませんでした。</p>';
    }
    renderTerms('');
    document.getElementById('termSearch').addEventListener('input', function (e) { renderTerms(e.target.value.trim()); });
    // 理解度チェック：1問につき1回だけ数える（同じ問題を何度押しても加算しない）
    var quizIdx = -1;
    function renderQuiz() {
      var next;
      do { next = Math.floor(Math.random() * QUIZ.length); } while (QUIZ.length > 1 && next === quizIdx);
      quizIdx = next;
      var quiz = QUIZ[quizIdx];
      var answered = false;
      var box = document.getElementById('quizBox');
      box.innerHTML = '<p>' + escL(quiz.q) + '</p>' + quiz.c.map(function (c, i) {
        return '<button type="button" class="diag-btn quiz-choice" data-i="' + i + '">' + escL(c) + '</button> ';
      }).join('') + '<span id="quizResult"></span> ' +
        '<button type="button" class="diag-btn" id="quizNext" style="display:none">次の問題 ▶</button>';
      box.querySelectorAll('.quiz-choice').forEach(function (b) {
        b.addEventListener('click', function () {
          if (answered) return;
          answered = true;
          var ok = Number(b.getAttribute('data-i')) === quiz.a;
          if (ok) learn.quiz.ok++; else learn.quiz.ng++;
          saveLearn(learn);
          if (typeof window.__gengoRecordStudyDay === 'function') window.__gengoRecordStudyDay();
          box.querySelectorAll('.quiz-choice').forEach(function (x) { x.disabled = true; });
          document.getElementById('quizResult').textContent = ok ? ' ✅ 正解です！' : ' ❌ 残念。正解は「' + quiz.c[quiz.a] + '」です。';
          var score = document.getElementById('quizScore');
          if (score) score.textContent = 'これまでの成績：正解 ' + learn.quiz.ok + ' / 不正解 ' + learn.quiz.ng;
          document.getElementById('quizNext').style.display = '';
        });
      });
      document.getElementById('quizNext').addEventListener('click', renderQuiz);
    }
    renderQuiz();
    // ノートは入力のたびに自動保存する（保存せず閉じても消えない）
    var noteEl = document.getElementById('learnNote');
    var noteTimer = null;
    function saveNoteNow() {
      if (noteTimer) { clearTimeout(noteTimer); noteTimer = null; }
      if (noteEl && learn.note !== noteEl.value) { learn.note = noteEl.value; saveLearn(learn); }
    }
    if (noteEl) noteEl.addEventListener('input', function () {
      if (noteTimer) clearTimeout(noteTimer);
      noteTimer = setTimeout(saveNoteNow, 300);
    });
    window.__gengoSaveLearnNote = saveNoteNow;
    document.getElementById('noteSave').addEventListener('click', function () {
      saveNoteNow();
      alert('学習ノートを保存しました（入力中も自動で保存されています）。');
    });
    document.getElementById('learnClear').addEventListener('click', function () {
      if (!confirm('学習記録（履歴・傾向・ノート・成績）をすべて削除しますか？')) return;
      learn = { history: [], counts: {}, note: '', quiz: { ok: 0, ng: 0 }, prevCounts: {} };
      saveLearn(learn); renderPanel();
    });
    document.getElementById('analyzeOutput').addEventListener('click', function () {
      document.getElementById('outputAnalysis').innerHTML = analyzeConsole();
    });
  }
  function analyzeConsole() {
    var m = mode();
    // 実行結果の置き場所はモードで違う：Python/C は #console、Web は #webRunOutput。
    // Kotlin には実行エンジンがないので、その旨とチェック結果の見方を案内する。
    if (m === 'kotlin') {
      return '<p>Kotlinモードには実行エンジンがないため、実行結果の解析はできません。' +
        '「✔ チェックする」の指摘と、Kotlin Playground での実行結果（エラーメッセージ）を照らし合わせてください。' +
        'よくあるのは、未定義の名前（Unresolved reference）、val への再代入（Val cannot be reassigned）、' +
        '型の不一致（Type mismatch）です。</p>';
    }
    var box = document.getElementById(m === 'web' ? 'webRunOutput' : 'console');
    var text = box ? box.textContent : '';
    if (!text.trim() || /「実行する」を押すと|「JSだけ実行」を押すと/.test(text)) {
      return '<p>実行結果がまだありません。先にプログラムを実行してください（' +
        (m === 'web' ? 'Webモードは「JSだけ実行」の出力' : m === 'c' ? 'Cモードの実行結果' : 'Pythonの実行結果') + 'を解析します）。</p>';
    }
    var html = '<p style="font-size:12px">解析対象：' +
      (m === 'web' ? 'WebモードのJS実行結果' : m === 'c' ? 'Cモードの実行結果' : 'Pythonの実行結果') + '</p>';
    var frames = [];
    var re = /File "([^"]+)", line (\d+)(?:, in (\S+))?/g, mm;
    while ((mm = re.exec(text))) frames.push(mm);
    if (frames.length) {
      html += '<p><b>Tracebackの発生経路</b>（上から呼ばれた順、下が直接の発生場所）:</p><ol>' +
        frames.map(function (f) { return '<li>' + escL(f[1]) + ' の ' + f[2] + '行目' + (f[3] ? '（' + escL(f[3]) + ' の中）' : '') + '</li>'; }).join('') + '</ol>';
    }
    var exc = /(ZeroDivisionError|NameError|TypeError|ValueError|IndexError|KeyError|AttributeError|RecursionError|SyntaxError|IndentationError|FileNotFoundError|ModuleNotFoundError|ReferenceError|RangeError)[:\s]*([^\n]*)/.exec(text);
    var hints = {
      ZeroDivisionError: '0で割っています。割る前に値が0でないか確認しましょう。',
      NameError: '定義されていない名前を使っています。綴りと定義の順序を確認しましょう。',
      ReferenceError: '定義されていない名前を使っています（JavaScript）。綴りと、宣言（let/const）の位置を確認しましょう。',
      RangeError: '範囲を超えています。再帰の終了条件や配列の長さを確認しましょう。',
      TypeError: '型が合っていません。文字列と数値の計算、引数の個数、null/undefined の操作を確認しましょう。',
      ValueError: '値の内容が不適切です。int() への変換など、入力値を確認しましょう。',
      IndexError: '配列・リストの範囲外を指定しています。添字と要素数を確認しましょう。',
      KeyError: '辞書にないキーを指定しています。キーの綴りと存在確認をしましょう。',
      AttributeError: 'その型にない属性・メソッドを使っています。None になっていないかも確認しましょう。',
      RecursionError: '再帰が止まっていません。終了条件を確認しましょう。',
      SyntaxError: '文法エラーです。指摘行と直前の行の記号（カッコ・引用符・コロン／セミコロン）を確認しましょう。',
      IndentationError: 'インデントが崩れています。字下げの深さをそろえましょう。',
      FileNotFoundError: 'ファイルが見つかりません。名前と場所を確認しましょう。',
      ModuleNotFoundError: 'モジュールが見つかりません。import名の綴りを確認しましょう。'
    };
    if (exc) html += '<p><b>' + escL(exc[1]) + '</b>：' + escL(hints[exc[1]] || '') + '</p>';
    // JavaScript特有の言い回し
    if (/is not defined/.test(text) && !exc) html += '<p><b>未定義の名前</b>：使っている名前が宣言されていません。綴りと宣言位置を確認しましょう。</p>';
    if (/Cannot read propert(?:y|ies) of (?:null|undefined)/.test(text))
      html += '<p><b>null / undefined の操作</b>：要素が見つからない（idの綴り違い）か、値が入る前に使っています。getElementById の id とHTML側を照らし合わせましょう。</p>';
    if (/Unexpected token|Unexpected end of input/.test(text))
      html += '<p><b>文法エラー</b>：カッコ・引用符の閉じ忘れや、記号の取り違えが疑われます。指摘箇所の直前も確認しましょう。</p>';
    // C特有の言い回し
    if (/segmentation fault|segfault|bus error|core dumped/i.test(text))
      html += '<p><b>異常終了（メモリ参照の誤り）</b>：NULLや初期化していないポインタ、配列の範囲外アクセスが疑われます。ポインタの初期化と添字の範囲を確認しましょう。</p>';
    if (/division by zero|floating point exception/i.test(text))
      html += '<p><b>ゼロ除算</b>：0で割っています。割る前に値が0でないか確認しましょう。</p>';
    var exitM = /(?:終了コード|exit code|exit status)[:：\s]*(-?\d+)/i.exec(text);
    if (exitM && Number(exitM[1]) !== 0)
      html += '<p><b>終了コード ' + escL(exitM[1]) + '</b>：正常終了ではありません。直前の出力と、return の値・異常終了の有無を確認しましょう。</p>';
    var cLine = /([\w.]+\.[ch])[:：](\d+)[:：]/.exec(text);
    if (cLine) html += '<p>エラー箇所の目安：' + escL(cLine[1]) + ' の ' + cLine[2] + '行目付近です。その行と直前を確認しましょう。</p>';
    if (/\binf\b|\bnan\b/i.test(text)) html += '<p>⚠ 実行結果に inf / nan（無限大・非数）が含まれています。ゼロ除算や計算の発散が疑われます（実行結果の異常検査）。</p>';
    if (html.indexOf('<p><b>') < 0 && !frames.length) html += '<p>エラーらしい表示は見つかりませんでした。正常に実行できた可能性があります。</p>';
    return html;
  }

  function normalize(issues) {
    var ed = editorEl(), lines = ed ? ed.value.split('\n') : [];
    issues.forEach(function (iss) {
      iss.title = translateEn(iss.title); iss.hint = translateEn(iss.hint);
      iss.category = iss.category || categorize(iss);
      iss.column = iss.column || iss.offset || 0;
      if (!iss.column && iss.srcline) {
        var m = /\S/.exec(iss.srcline); iss.column = m ? m.index + 1 : 1;
      }
      iss.reason = iss.reason || '';
      iss.severity = iss.level === 'err' ? 100 : 50;
      if (/文法|Syntax/.test(iss.title)) iss.severity += 30;
      if (iss.category === 'メモリ関連') iss.severity += 20;
    });
    return issues;
  }
  // 傾向カウントは「前回のチェックから増えた分」だけを数える。
  // 自動チェックが何度走っても、同じ問題が残っている間は増えない。
  // 問題が消えてから再び出たときは、あらためて1回数える。
  learn.prevCounts = learn.prevCounts || {};
  function recordHistory(issues) {
    var m = mode();
    var cur = {};
    issues.forEach(function (i) { cur[i.category] = (cur[i.category] || 0) + 1; });
    var prev = learn.prevCounts[m] || {};
    var fresh = [];
    var seenInCat = {};
    issues.forEach(function (i) {
      seenInCat[i.category] = (seenInCat[i.category] || 0) + 1;
      if (seenInCat[i.category] > (prev[i.category] || 0)) fresh.push(i);
    });
    learn.prevCounts[m] = cur;
    if (!fresh.length) { saveLearn(learn); return; }
    var now = new Date(), pad = function (n) { return String(n).padStart(2, '0'); };
    learn.history.push({
      time: now.getFullYear() + '/' + pad(now.getMonth() + 1) + '/' + pad(now.getDate()) + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes()),
      mode: m,
      summary: fresh.slice(0, 3).map(function (i) { return i.line + '行目 ' + i.title; }).join(' / ') + (fresh.length > 3 ? ' ほか' + (fresh.length - 3) + '件' : '')
    });
    if (learn.history.length > 200) learn.history = learn.history.slice(-200);
    fresh.forEach(function (i) { learn.counts[i.category] = (learn.counts[i.category] || 0) + 1; });
    saveLearn(learn);
  }
  function enrichDom(issues) {
    var box = document.getElementById('issues'); if (!box) return;
    var els = box.querySelectorAll('.issue:not(.ok)');
    issues.forEach(function (iss, idx) {
      var el = els[idx]; if (!el || el.querySelector('.diag-extra')) return;
      var diag = (typeof explainIssue === 'function') ? explainIssue(iss) : { why: '', fix: '', example: '', prevent: '' };
      var cands = causeCandidates(iss, diag), fixes = fixCandidates(iss);
      var related = RELATED[iss.category] || [];
      var easy = (diag.why || '').split('。')[0] + '。';
      var extra = document.createElement('div');
      extra.className = 'diag-extra';
      var beforeLine = iss.srcline || '';
      var afterLine = (diag.example || '').split('\n').filter(function (x) { return /修正後|正：/.test(x); })[0] || '';
      afterLine = afterLine.replace(/^.*?(修正後：|正：)/, '');
      extra.innerHTML =
        '<div class="diag-tabs" role="tablist">' +
        '<button type="button" class="on" data-lv="easy">かんたん説明</button>' +
        '<button type="button" data-lv="detail">詳しい説明</button>' +
        '<button type="button" data-lv="tech">技術者向け説明</button></div>' +
        '<div class="diag-lv" data-lv="easy"><p>' + escL(easy) + '</p></div>' +
        '<div class="diag-lv" data-lv="detail" style="display:none"><p>' + escL(diag.why) + '</p><p>' + escL(diag.fix) + '</p></div>' +
        '<div class="diag-lv" data-lv="tech" style="display:none"><p>分類：' + escL(iss.category) + '／位置：' + iss.line + '行目' + (iss.column ? ' ' + iss.column + '列目付近' : '') + '／重要度スコア：' + iss.severity + '</p><p>' + escL(diag.why) + ' 解析器は矛盾に気付いた位置を報告するため、真の原因は直前にあることもあります。</p></div>' +
        '<h4>原因候補（可能性の高い順）</h4><ol>' + cands.map(function (c) { return '<li>' + escL(c) + '</li>'; }).join('') + '</ol>' +
        '<h4>修正候補（3種類）と安全度</h4>' + fixes.map(function (f, fi) {
          var cls = f.safety === '高' ? 'safe-hi' : f.safety === '中' ? 'safe-mid' : 'safe-lo';
          return '<div class="diag-cand"><b>' + escL(f.label) + '</b>　安全度：<span class="' + cls + '">' + f.safety + '</span><br>' + escL(f.desc) +
            (f.apply ? ' <button type="button" class="diag-btn" data-apply-fix="' + f.apply + '" data-iss="' + idx + '">この修正を適用</button>' : '') + '</div>';
        }).join('') +
        '<h4>ほかの直し方</h4><p>' + escL(alternatives(iss)) + '</p>' +
        '<h4>なぜこの修正なのか</h4><p>' + escL(diag.why) + '</p>' +
        (beforeLine ? '<h4>修正前と修正後</h4><div class="diag-diff"><div class="del">- ' + escL(beforeLine) + '</div>' + (afterLine ? '<div class="add">+ ' + escL(afterLine) + '</div>' : '<div class="add">+ （修正例）' + escL((diag.example || '').split('\n')[0]) + '</div>') + '</div>' : '') +
        '<h4>関連知識</h4><div>' + related.map(function (t) { return '<span class="diag-term" data-term="' + escL(t) + '">' + escL(t) + '</span>'; }).join('') + '</div><div class="term-desc"></div>' +
        '<div class="diag-tabs">' +
        '<button type="button" data-act="similar">📝 類似問題</button>' +
        '<button type="button" data-act="note">📚 ノートに追加</button>' +
        '<button type="button" data-act="chain">🔗 連鎖を確認</button></div>' +
        '<div class="diag-sub"></div>';
      el.appendChild(extra);
      extra.querySelectorAll('.diag-tabs button[data-lv]').forEach(function (b) {
        b.addEventListener('click', function () {
          extra.querySelectorAll('.diag-tabs button[data-lv]').forEach(function (x) { x.classList.remove('on'); });
          b.classList.add('on');
          extra.querySelectorAll('.diag-lv').forEach(function (d) { d.style.display = d.getAttribute('data-lv') === b.getAttribute('data-lv') ? '' : 'none'; });
        });
      });
      extra.querySelectorAll('[data-apply-fix]').forEach(function (b) {
        b.addEventListener('click', function () {
          var beforeCount = issues.length;
          var r = applyLineFix(iss, b.getAttribute('data-apply-fix'));
          if (!r) { alert('自動では直せませんでした。診断の説明を見て手で直してみましょう。'); return; }
          setTimeout(function () {
            var p = recheck();
            Promise.resolve(p).then(function () {
              var nowCount = (typeof currentIssues !== 'undefined' && currentIssues) ? currentIssues.length : null;
              alert('修正を適用しました。\n修正前：' + r.beforeLine + '\n修正後：' + r.afterLine +
                (nowCount !== null ? '\n再チェック結果：問題 ' + beforeCount + '件 → ' + nowCount + '件（副作用確認）' : ''));
            });
          }, 50);
        });
      });
      extra.querySelectorAll('.diag-term').forEach(function (s) {
        s.addEventListener('click', function () {
          var t = s.getAttribute('data-term');
          extra.querySelector('.term-desc').innerHTML = '<p><b>' + escL(t) + '</b>：' + escL(TERMS[t] || '') + '</p>';
        });
      });
      extra.querySelectorAll('[data-act]').forEach(function (b) {
        b.addEventListener('click', function () {
          var sub = extra.querySelector('.diag-sub'), act = b.getAttribute('data-act');
          if (act === 'similar') {
            var sim = similarFor(iss.category);
            sub.innerHTML = '<h4>類似問題</h4><pre>' + escL(sim.q) + '</pre><details><summary>答えを見る</summary><p>' + escL(sim.a) + '</p></details>';
          } else if (act === 'note') {
            learn.note += (learn.note ? '\n' : '') + '・' + iss.category + '：' + iss.title + '（' + iss.line + '行目）→ ' + (diag.prevent || '');
            saveLearn(learn);
            sub.innerHTML = '<p>📚 学習ノートに追加しました（上部の「📚 学習ノート」で確認できます）。</p>';
          } else if (act === 'chain') {
            var later = issues.filter(function (x, xi) { return xi > idx; });
            sub.innerHTML = '<h4>エラーの連鎖解析</h4><p>' + (later.length
              ? 'この問題の後ろに ' + later.length + '件の指摘があります。最初の問題が原因で後続が出ている可能性があります。まずこの問題を直して再チェックし、消える件数を確認しましょう。'
              : '後続の指摘はありません。この問題単独の可能性が高いです。') + '</p>';
          }
        });
      });
    });
  }
  if (typeof renderIssues === 'function') {
    var baseRender = renderIssues;
    renderIssues = function (issues) {
      var m = mode(), ed = editorEl();
      var all = (issues || []).slice();
      if (ed && (m === 'python' || m === 'c' || m === 'web' || m === 'kotlin')) {
        try {
          extraChecks(ed.value, m).forEach(function (x) {
            if (!all.some(function (y) { return y.line === x.line && (y.title === x.title || (x.kind && y.kind === x.kind)); })) all.push(x);
          });
        } catch (e) {}
      }
      normalize(all);
      
      all.sort(function (a, b) { return (b.severity - a.severity) || (a.line - b.line); });
      recordHistory(all);
      var r = baseRender(all);
      try { enrichDom(all); } catch (e) {}
      return r;
    };
  }
  ensurePanel();
  window.__learnExt = { extraChecks: extraChecks, terms: TERMS, analyzeConsole: analyzeConsole, recordHistory: recordHistory, getLearn: function () { return learn; } };
})();
