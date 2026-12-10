/* ============================================================
   解説ボタン：Ver.20261127-03 で追加
   役割：「📖 解説」ボタンを押すと、エディタ内のプログラムの各行に
   ついて、その行が何をしているかの日本語の説明を、コメント行
   （# 📖 〜）として「その行の直前」に差し込みます。コメントなので
   プログラムの動作は変わらず、そのまま実行できます。
   説明はルールベースで生成し、当てはまらない行には付けません。
   既存の解説行（# 📖）は先に取り除いてから付け直すので、二重には
   入りません。反映は履歴（戻る／進む）に乗せ、自動チェックも
   通常どおり走らせます。
   ============================================================ */
(function () {
  "use strict";
  var editor = document.getElementById('editor');
  var btn = document.getElementById('btnExplain');
  if (!editor || !btn) return;

  /* 文字列リテラルの中身とコメントを伏せた「骨格」を作ります
     （分類とカッコの深さ数え用）。三重クォートが開いたままなら返す */
  function skeleton(line) {
    var out = '', i = 0, q = null;
    while (i < line.length) {
      var c = line[i];
      if (q) {
        if (q.length === 3) {
          if (line.substr(i, 3) === q) { q = null; i += 3; } else i++;
        } else {
          if (c === '\\') i += 2;
          else { if (c === q) q = null; i++; }
        }
        continue;
      }
      if (c === '#') break;
      if (c === '"' || c === "'") {
        if (line.substr(i, 3) === c + c + c) { q = c + c + c; out += '""""""'; i += 3; }
        else { q = c; out += '""'; i++; }
        continue;
      }
      out += c; i++;
    }
    return { text: out, openTriple: (q && q.length === 3) ? q : null };
  }

  function trunc(s, n) { s = String(s).trim(); return s.length > n ? s.slice(0, n) + '…' : s; }

  /* 1行分の説明を作ります（骨格 skel・元の行 raw の trim 済み文字列を受け取る）。
     当てはまらなければ null（説明なし） */
  function explainLine(skel, raw) {
    var t = skel, m;
    if (!t || t.charAt(0) === '#') return null;
    if (t.charAt(0) === '@') return 'デコレータ（関数などに性質を付け加える指定）です';
    if (m = t.match(/^import\s+(.+)$/)) return 'モジュール ' + trunc(m[1].split(' as ')[0], 30) + ' を読み込んでいます';
    if (m = t.match(/^from\s+(\S+)\s+import\s+(.+)$/)) return 'モジュール ' + m[1] + ' から ' + trunc(m[2], 30) + ' を読み込んでいます';
    if (m = t.match(/^async\s+def\s+([A-Za-z_]\w*)/)) return '非同期関数 ' + m[1] + ' を定義しています';
    if (m = t.match(/^def\s+([A-Za-z_]\w*)/)) return '関数 ' + m[1] + ' を定義しています';
    if (m = t.match(/^class\s+([A-Za-z_]\w*)/)) return 'クラス ' + m[1] + ' を定義しています';
    if (m = raw.match(/^if\s+(.+?)\s*:?\s*$/)) return '条件「' + trunc(m[1], 30) + '」が成り立つかどうかを判定しています';
    if (m = raw.match(/^elif\s+(.+?)\s*:?\s*$/)) return 'そうでなく、条件「' + trunc(m[1], 30) + '」が成り立つかどうかを判定しています';
    if (/^else\s*:$/.test(t)) return 'そうでない場合の処理です';
    if (m = t.match(/^for\s+(.+?)\s+in\s+(.+?)\s*:?\s*$/)) return trunc(m[2], 25) + ' の要素を1つずつ ' + trunc(m[1], 15) + ' に取り出して繰り返しています';
    if (m = raw.match(/^while\s+(.+?)\s*:?\s*$/)) return '条件「' + trunc(m[1], 30) + '」が成り立つ間、繰り返しています';
    if (/^try\s*:$/.test(t)) return 'エラーが起きるかもしれない処理を試しています';
    if (m = t.match(/^except(?:\s+([A-Za-z_][\w.]*))?\s*(?:as\s+\w+)?\s*:?\s*$/)) return m[1] ? '「' + m[1] + '」のエラーが起きたときの処理です' : 'エラーが起きたときの処理です';
    if (/^finally\s*:$/.test(t)) return '最後に必ず実行する処理です';
    if (m = t.match(/^with\s+(.+?)(?:\s+as\s+([A-Za-z_]\w*))?\s*:?\s*$/)) return '「' + trunc(m[1], 25) + '」を、使い終わったら自動で後片付けする形で使います' + (m[2] ? '（' + m[2] + ' で受け取ります）' : '');
    if (/^return$/.test(t)) return '関数の処理を終えて戻ります';
    if (m = raw.match(/^return\s+(.+)$/)) return '結果として「' + trunc(m[1], 30) + '」を返しています';
    if (m = t.match(/^raise\s+([A-Za-z_][\w.]*)/)) return 'エラー（' + m[1] + '）を発生させています';
    if (/^raise$/.test(t)) return '起きたエラーをもう一度発生させています';
    if (/^break$/.test(t)) return '繰り返しを途中で抜けます';
    if (/^continue$/.test(t)) return '次の繰り返しへ進みます';
    if (/^pass$/.test(t)) return '何もしません（仮置きの行です）';
    if (m = t.match(/^del\s+(.+)$/)) return trunc(m[1], 20) + ' を削除しています';
    if (m = t.match(/^global\s+(.+)$/)) return trunc(m[1], 20) + ' をグローバル変数として使う宣言です';
    if (m = t.match(/^nonlocal\s+(.+)$/)) return trunc(m[1], 20) + ' を外側のスコープの変数として使う宣言です';
    if (m = raw.match(/^assert\s+(.+)$/)) return '条件「' + trunc(m[1], 30) + '」が成り立つことを確かめています';
    if (/^await\s/.test(t)) return '処理の結果が届くのを待っています';
    if (/^yield\s/.test(t) || /^yield$/.test(t)) return '値を1つ返して、いったん止まります';
    /* 代入（+= など） */
    if (m = t.match(/^([A-Za-z_][\w.]*)\s*(\+=|-=|\*=|\/=|%=)/)) {
      var ops = { '+=': 'に値を足して', '-=': 'から値を引いて', '*=': 'に値を掛けて', '/=': 'を値で割って', '%=': 'の余りを取って' };
      return '変数 ' + m[1] + (ops[m[2]] || 'の値を') + '更新しています';
    }
    /* 代入（=） */
    m = t.match(/^(.+?)\s*=(?![=<>])\s*(.+)$/);
    if (m && m[1].indexOf('=') < 0) {
      var lhs = m[1].trim(), rhs = m[2].trim(), call;
      if (/^[A-Za-z_]\w*$/.test(lhs)) {
        if (/^await\s/.test(rhs)) return '変数 ' + lhs + ' に、結果が届くのを待ってから入れています';
        if (/input\s*\(/.test(rhs)) return '変数 ' + lhs + ' に、入力された文字を入れています';
        if (rhs.charAt(0) === '[') return '変数 ' + lhs + ' にリストを作って入れています';
        if (rhs.charAt(0) === '{') return '変数 ' + lhs + ' に辞書（または集合）を作って入れています';
        if (rhs.indexOf('""') === 0) return '変数 ' + lhs + ' に文字列を入れています';
        if (/^-?\d/.test(rhs)) return '変数 ' + lhs + ' に ' + trunc(rhs, 20) + ' を入れています';
        if (/^(True|False|None)$/.test(rhs)) return '変数 ' + lhs + ' に ' + rhs + ' を入れています';
        if (call = rhs.match(/^([A-Za-z_][\w.]*)\s*\(/)) return '変数 ' + lhs + ' に ' + call[1] + '(…) の結果を入れています';
        if (/\sif\s/.test(rhs) && /\selse\s/.test(rhs)) return '変数 ' + lhs + ' に、条件で選んだ値を入れています';
        if (/^[A-Za-z_][\w.]*$/.test(rhs)) return '変数 ' + lhs + ' に ' + rhs + ' の中身を入れています';
        if (/[+\-*/%]/.test(rhs)) return '変数 ' + lhs + ' に計算した結果を入れています';
        return '変数 ' + lhs + ' に値を入れています';
      }
      if (lhs.indexOf(',') >= 0) return '複数の変数にまとめて値を入れています';
      if (m = lhs.match(/^([A-Za-z_]\w*)\s*\[/)) return m[1] + ' の要素を書き換えています';
      if (m = lhs.match(/^([A-Za-z_]\w*)\.(\w+)$/)) return m[1] + ' の ' + m[2] + ' を設定しています';
      return '値を代入しています';
    }
    /* print */
    if (m = raw.match(/^print\s*\((.*)\)\s*$/)) {
      var inner = m[1].trim();
      if (/^[A-Za-z_]\w*$/.test(inner)) return inner + ' の中身を画面に表示しています';
      if (/^f?["']/.test(inner)) return '文字を画面に表示しています';
      return '内容を画面に表示しています';
    }
    /* ツール専用の保存関数 */
    if (m = t.match(/^(save_\w+)\s*\(/)) return m[1] + ' でファイルを保存しています';
    /* メソッド呼び出し */
    if (m = t.match(/^([A-Za-z_]\w*)\.(\w+)\s*\(/)) {
      var specials = {
        append: m[1] + ' に要素を追加しています', add: m[1] + ' に要素を追加しています',
        extend: m[1] + ' に要素をまとめて追加しています', insert: m[1] + ' に要素を差し込んでいます',
        remove: m[1] + ' から要素を削除しています', pop: m[1] + ' から要素を取り出しています',
        sort: m[1] + ' を並べ替えています', reverse: m[1] + ' を逆順にしています',
        clear: m[1] + ' の中身を空にしています'
      };
      return specials[m[2]] || (m[1] + ' の ' + m[2] + ' を呼び出しています');
    }
    /* 関数呼び出し */
    if (m = t.match(/^([A-Za-z_][\w.]*)\s*\(/)) return m[1] + ' を呼び出しています';
    return null;
  }

  /* プログラム全体へ解説行を差し込みます */
  function buildExplained(code) {
    var lines = code.split('\n').filter(function (l) { return !/^\s*# 📖/.test(l); });
    var out = [], depth = 0, triple = null, cont = false;
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i], trimmed = line.trim();
      if (triple) {
        if (trimmed.indexOf(triple) >= 0) triple = null;
        out.push(line);
        continue;
      }
      if (!trimmed) { out.push(line); continue; }
      var sk = skeleton(line);
      var isCont = cont || depth > 0;
      var delta = 0, j;
      for (j = 0; j < sk.text.length; j++) {
        var ch = sk.text.charAt(j);
        if (ch === '(' || ch === '[' || ch === '{') delta++;
        else if (ch === ')' || ch === ']' || ch === '}') delta--;
      }
      if (!isCont) {
        var text = null;
        try { text = explainLine(sk.text.trim(), trimmed); } catch (e) { text = null; }
        if (text) out.push((line.match(/^\s*/) || [''])[0] + '# 📖 ' + text);
      }
      out.push(line);
      depth += delta;
      if (depth < 0) depth = 0;
      cont = /\\$/.test(sk.text.replace(/\s+$/, ''));
      if (sk.openTriple) triple = sk.openTriple;
    }
    return out.join('\n');
  }

  btn.addEventListener('click', function () {
    var before = editor.value;
    if (!before.trim()) return;
    var after = buildExplained(before);
    if (after === before) return;
    /* 自動訂正（btnFix）と同じ流儀：履歴に乗せてから差し替え、チェックを走らせる */
    if (typeof pushHistory === 'function') { pushHistory(before); }
    editor.value = after;
    if (typeof pushHistory === 'function') { pushHistory(after); }
    editor.dispatchEvent(new Event('input', { bubbles: true }));
    if (typeof runFullCheck === 'function') { runFullCheck(); }
    editor.focus();
  });
})();
