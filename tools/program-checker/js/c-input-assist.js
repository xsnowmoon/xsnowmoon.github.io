

var GENGO_C_COMPLETION_DATA = [
  
  ['auto', 'キーワード', '自動変数の指定（ふつうは省略する）'],
  ['break', 'キーワード', '繰り返しや switch を途中で抜ける'],
  ['case', 'キーワード', 'switch の値ごとの分岐ラベル'],
  ['char', 'キーワード', '文字の型（1バイト）'],
  ['const', 'キーワード', '変更できないことを表す'],
  ['continue', 'キーワード', '次の繰り返しへ進む'],
  ['default', 'キーワード', 'switch でどれにも当てはまらない場合'],
  ['do', 'キーワード', 'まず1回実行してから繰り返す（do〜while）'],
  ['double', 'キーワード', '小数の型（倍精度）'],
  ['else', 'キーワード', 'でなければ'],
  ['enum', 'キーワード', '列挙体：名前付きの整数定数をまとめる'],
  ['extern', 'キーワード', '他のファイルにある変数・関数を使う宣言'],
  ['float', 'キーワード', '小数の型（単精度）'],
  ['for', 'キーワード', '繰り返し（初期化・条件・更新を書く）'],
  ['goto', 'キーワード', 'ラベルへジャンプする（多用は禁物）'],
  ['if', 'キーワード', 'もし〜なら'],
  ['inline', 'キーワード', '関数のインライン展開の指定'],
  ['int', 'キーワード', '整数の型'],
  ['long', 'キーワード', '大きい整数の型'],
  ['register', 'キーワード', 'レジスタへの配置をお願いする指定'],
  ['restrict', 'キーワード', 'ポインタの重なりがないことの指定'],
  ['return', 'キーワード', '値を返して関数を終える'],
  ['short', 'キーワード', '小さい整数の型'],
  ['signed', 'キーワード', '符号付きの型'],
  ['sizeof', 'キーワード', '型や変数の大きさ（バイト数）を調べる'],
  ['static', 'キーワード', '静的な変数・関数にする'],
  ['struct', 'キーワード', '構造体：複数のデータをまとめる'],
  ['switch', 'キーワード', '値によって処理を分ける'],
  ['typedef', 'キーワード', '型に別名を付ける'],
  ['union', 'キーワード', '共用体：同じ場所を共有する'],
  ['unsigned', 'キーワード', '符号なし（0以上だけ）の型'],
  ['void', 'キーワード', '型がない・値がない'],
  ['volatile', 'キーワード', '最適化で省略しない指定（組み込みで使う）'],
  ['while', 'キーワード', '条件が成り立つ間繰り返す'],
  ['_Bool', 'キーワード', '真偽値の型（0か1）'],
  
  ['bool', '型', '真偽値の型（stdbool.h で使える）'],
  ['size_t', '型', '大きさや個数を表す符号なし整数の型'],
  ['FILE', '型', 'ファイル入出力で使う型'],
  ['time_t', '型', '時刻を表す型'],
  ['NULL', '定数', 'ポインタが何も指していないことを表す'],
  ['EOF', '定数', 'ファイルの終わりを表す値'],
  ['true', '定数', '真（stdbool.h）'],
  ['false', '定数', '偽（stdbool.h）'],
  ['stdin', '定数', '標準入力（キーボード）'],
  ['stdout', '定数', '標準出力（画面）'],
  ['stderr', '定数', '標準エラー出力'],
  
  ['printf', '関数', '書式付きで画面に表示する'],
  ['scanf', '関数', '書式付きで入力から読み取る'],
  ['fprintf', '関数', '書式付きでファイルへ書き込む'],
  ['sprintf', '関数', '書式付きで文字列へ書き込む'],
  ['snprintf', '関数', '大きさを指定して文字列へ書き込む'],
  ['fscanf', '関数', 'ファイルから書式付きで読み取る'],
  ['sscanf', '関数', '文字列から書式付きで読み取る'],
  ['getchar', '関数', '入力から1文字読み取る'],
  ['putchar', '関数', '1文字表示する'],
  ['puts', '関数', '文字列を表示して改行する'],
  ['fgets', '関数', '1行読み取る（文字列）'],
  ['fputs', '関数', '文字列を書き込む'],
  ['fopen', '関数', 'ファイルを開く'],
  ['fclose', '関数', 'ファイルを閉じる'],
  ['fread', '関数', 'ファイルからまとめて読み込む'],
  ['fwrite', '関数', 'ファイルへまとめて書き込む'],
  ['fgetc', '関数', 'ファイルから1文字読み取る'],
  ['fputc', '関数', 'ファイルへ1文字書き込む'],
  ['feof', '関数', 'ファイルの終わりに達したか調べる'],
  ['malloc', '関数', 'メモリを確保する'],
  ['calloc', '関数', '0で埋めたメモリを確保する'],
  ['realloc', '関数', '確保したメモリの大きさを変える'],
  ['free', '関数', '確保したメモリを解放する'],
  ['exit', '関数', 'プログラムを終了する'],
  ['atoi', '関数', '文字列を整数に変換する'],
  ['atof', '関数', '文字列を小数に変換する'],
  ['rand', '関数', '乱数を返す'],
  ['srand', '関数', '乱数の種を設定する'],
  ['abs', '関数', '整数の絶対値を返す'],
  ['fabs', '関数', '小数の絶対値を返す'],
  ['strlen', '関数', '文字列の長さを返す'],
  ['strcpy', '関数', '文字列をコピーする'],
  ['strncpy', '関数', '文字数を制限して文字列をコピーする'],
  ['strcat', '関数', '文字列を連結する'],
  ['strncat', '関数', '文字数を制限して文字列を連結する'],
  ['strcmp', '関数', '文字列を比べる（同じなら0）'],
  ['strncmp', '関数', '文字数を制限して文字列を比べる'],
  ['strchr', '関数', '文字列の中から文字を探す'],
  ['strstr', '関数', '文字列の中から文字列を探す'],
  ['memcpy', '関数', 'メモリをコピーする'],
  ['memset', '関数', 'メモリを指定値で埋める'],
  ['memcmp', '関数', 'メモリを比べる'],
  ['toupper', '関数', '大文字に変換する'],
  ['tolower', '関数', '小文字に変換する'],
  ['isalpha', '関数', '英字かどうか調べる'],
  ['isdigit', '関数', '数字かどうか調べる'],
  ['isspace', '関数', '空白類かどうか調べる'],
  ['sin', '関数', '正弦（サイン）'],
  ['cos', '関数', '余弦（コサイン）'],
  ['tan', '関数', '正接（タンジェント）'],
  ['sqrt', '関数', '平方根を返す'],
  ['pow', '関数', 'べき乗を計算する'],
  ['floor', '関数', '切り捨て'],
  ['ceil', '関数', '切り上げ'],
  ['log', '関数', '自然対数'],
  ['exp', '関数', '指数関数'],
  ['time', '関数', '現在の時刻を取得する'],
  
  ['#include', 'プリプロセッサ', 'ライブラリのヘッダを読み込む'],
  ['#define', 'プリプロセッサ', 'マクロ（置き換え）を定義する'],
  ['#undef', 'プリプロセッサ', 'マクロの定義を取り消す'],
  ['#ifdef', 'プリプロセッサ', 'マクロが定義されていたら'],
  ['#ifndef', 'プリプロセッサ', 'マクロが定義されていなかったら'],
  ['#endif', 'プリプロセッサ', '条件分けの終わり'],
  ['#pragma', 'プリプロセッサ', 'コンパイラへの指示'],
  
  ['stdio.h', 'ヘッダ', '標準入出力（printf・scanf など）'],
  ['stdlib.h', 'ヘッダ', 'メモリ確保・変換・乱数など'],
  ['string.h', 'ヘッダ', '文字列の操作'],
  ['math.h', 'ヘッダ', '数学関数（sin・sqrt など）'],
  ['ctype.h', 'ヘッダ', '文字の判定・変換'],
  ['time.h', 'ヘッダ', '日付と時刻'],
  ['stdbool.h', 'ヘッダ', 'bool・true・false を使う'],
  ['limits.h', 'ヘッダ', '整数型の最大値・最小値'],
  ['float.h', 'ヘッダ', '小数型の限界値'],
  ['assert.h', 'ヘッダ', 'assert（表明）を使う'],
  ['%d', '書式', 'printfで整数を表示'],
  ['%f', '書式', 'printfで小数（小数第6位まで）を表示'],
  ['%.2f', '書式', 'printfで小数第2位まで表示'],
  ['%5d', '書式', 'printfで幅5で右寄せ表示'],
  ['%-5d', '書式', 'printfで幅5で左寄せ表示'],
  ['%05d', '書式', 'printfで0埋め5桁表示'],
  ['%s', '書式', 'printfで文字列を表示'],
  ['%c', '書式', 'printfで1文字を表示'],
  ['%x', '書式', 'printfで16進数表示'],
  ['%o', '書式', 'printfで8進数表示'],
  ['%e', '書式', 'printfで指数表示'],
  ['%g', '書式', 'printfで短い形の小数表示'],
  ['%%', '書式', 'printfで%そのものを表示'],
  ['%lf', '書式', 'scanfでdoubleを読む'],
  ['%zu', '書式', 'size_tを表示'],
  ['strncpy', '関数', '文字数を指定してコピー'],
  ['strncat', '関数', '文字数を指定してつなげる'],
  ['strncmp', '関数', '文字数を指定して比べる'],
  ['memcpy', '関数', 'メモリをコピーする'],
  ['memset', '関数', 'メモリを指定値で埋める'],
  ['qsort', '関数', '配列を並び替える（比べ方を指定）'],
  ['bsearch', '関数', '並び替え済み配列を探す'],
  ['strtol', '関数', '文字列を整数に（基数指定可）'],
  ['strtod', '関数', '文字列を小数に'],
  ['pow', '関数', 'べき乗'],
  ['sqrt', '関数', '平方根'],
  ['fabs', '関数', '小数の絶対値'],
  ['floor', '関数', '切り下げ'],
  ['ceil', '関数', '切り上げ'],
  ['round', '関数', '四捨五入'],
  ['fmin', '関数', '小さい方'],
  ['fmax', '関数', '大きい方'],
  ['fflush', '関数', '表示をすぐ反映させる'],
  ['perror', '関数', 'エラーの理由を表示する']
];

(function () {
  var listEl = document.getElementById('completionList');
  var btn = document.getElementById('btnCCompletion');
  if (!listEl || !btn) return;
  var enabled = true;
  try { enabled = localStorage.getItem('pychecker_completion') !== 'off'; } catch (e) {}
  var current = [], sel = 0, suppress = false;

  function renderBtn() { btn.textContent = '補助表示：' + (enabled ? 'ON' : 'OFF'); }
  function hide() { current = []; if (window.__gengoMode === 'c') { listEl.style.display = 'none'; listEl.innerHTML = ''; } }
  function isShown() { return listEl.style.display !== 'none' && current.length > 0; }
  function currentWord() {
    var pos = editor.selectionStart;
    if (pos == null) return null;
    var v = editor.value, s = pos;
    while (s > 0 && /[A-Za-z0-9_#]/.test(v.charAt(s - 1))) s--;
    var w = v.slice(s, pos);
    if (!w || !/[A-Za-z_#]/.test(w.charAt(0))) return null;
    return { word: w, start: s, end: pos };
  }
  function matches(prefix) {
    var p = prefix.toLowerCase(), out = [];
    for (var i = 0; i < GENGO_C_COMPLETION_DATA.length; i++) {
      var w = GENGO_C_COMPLETION_DATA[i][0];
      if (w.toLowerCase().indexOf(p) === 0 && w.toLowerCase() !== p) out.push(GENGO_C_COMPLETION_DATA[i]);
    }
    out.sort(function (a, b) { var x = a[0].toLowerCase(), y = b[0].toLowerCase(); return x < y ? -1 : (x > y ? 1 : 0); });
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

  // 文字列・コメントの中では候補を出さない（Enter/Tabで中身を書き換えないため）
  function inStringOrComment(pos) {
    var v = editor.value, state = null;
    for (var i = 0; i < pos; i++) {
      var c = v[i], n = v[i + 1] || '';
      if (state === 'line') { if (c === '\n') state = null; continue; }
      if (state === 'block') { if (c === '*' && n === '/') { state = null; i++; } continue; }

      if (state) {
        if (c === '\\') { i++; continue; }
        if (c === state || c === '\n') state = null;
        continue;
      }
      if (c === '/' && n === '/') { state = 'line'; i++; }
      else if (c === '/' && n === '*') { state = 'block'; i++; }
      else if (c === '"' || c === "'") state = c;
    }
    return state !== null;
  }
  function refresh() {
    if (window.__gengoMode !== 'c') return;
    if (editor.selectionStart != null && inStringOrComment(editor.selectionStart)) { hide(); return; }
    var tabName = '';
    try { tabName = (typeof fileTabs !== 'undefined' && fileTabs[activeTab]) ? fileTabs[activeTab].name : ''; } catch (e) {}
    if (typeof gengoCDetectNonC === 'function' && gengoCDetectNonC(editor.value, tabName)) { hide(); return; }
    if (!enabled) { hide(); return; }
    if (suppress) { suppress = false; hide(); return; }
    var cw = currentWord();
    if (!cw) { hide(); return; }
    // 構造体のメンバー名は分からないので、. や -> の後では候補を出さない
    var before = editor.value.slice(Math.max(0, cw.start - 2), cw.start);
    if (before.endsWith('.') || before.endsWith('->')) { hide(); return; }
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
  editor.addEventListener('blur', function () { setTimeout(function () { if (window.__gengoMode === 'c') hide(); }, 150); });
  editor.addEventListener('keydown', function (e) {
    if (window.__gengoMode !== 'c' || !enabled || !isShown()) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, current.length - 1); markSel(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); markSel(); }
    else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); confirm(current[sel]); }
    else if (e.key === 'Escape') { e.preventDefault(); hide(); }
  });
  btn.addEventListener('click', function () {
    enabled = !enabled;
    try { localStorage.setItem('pychecker_completion', enabled ? 'on' : 'off'); } catch (e) {}
    renderBtn();
    if (!enabled) hide(); else refresh();
  });
  renderBtn();
})();
