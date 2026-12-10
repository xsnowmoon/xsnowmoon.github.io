/* ================================================================
   C-3. 自動訂正（安全なものだけ）
   ・コード部分（文字列・コメント以外）の全角記号→半角
   ・scanf 等を使っていて #define _CRT_SECURE_NO_WARNINGS が
     無ければ、先頭に追加（Visual Studio の作法）
   ================================================================ */
function gengoCFix(code) {
  var log = [];
  var out = '', state = 'code', fwCount = 0;
  var src = code;
  for (var i = 0; i < src.length; i++) {
    var c = src[i], n = (i + 1 < src.length) ? src[i + 1] : '';
    if (state === 'line') { out += c; if (c === '\n') state = 'code'; continue; }
    if (state === 'block') {
      out += c;
      if (c === '*' && n === '/') { out += n; i++; state = 'code'; }
      continue;
    }
    if (state === 'str' || state === 'chr') {
      out += c;
      if (c === '\\') { if (i + 1 < src.length) { out += src[i + 1]; i++; } continue; }
      if ((state === 'str' && c === '"') || (state === 'chr' && c === "'")) state = 'code';
      continue;
    }
    if (c === '/' && n === '/') { state = 'line'; out += c; continue; }
    if (c === '/' && n === '*') { state = 'block'; out += c; continue; }
    if (c === '"') { state = 'str'; out += c; continue; }
    if (c === "'") { state = 'chr'; out += c; continue; }
    var code0 = c.charCodeAt(0);
    if (code0 >= 0xFF01 && code0 <= 0xFF5E) { out += String.fromCharCode(code0 - 0xFEE0); fwCount++; continue; }
    if (code0 === 0x3000) { out += ' '; fwCount++; continue; }
    out += c;
  }
  if (fwCount) log.push('全角の記号を半角に直しました（' + fwCount + 'か所）');
  if (typeof gengoPunctFix === 'function') {
    var pr = gengoPunctFix(out, 'c');
    if (pr.code !== out) { out = pr.code; log = log.concat(pr.log); }
  }
  var scan = gengoCScan(out);
  if (/\b(scanf|fscanf|sscanf|gets|strcpy|strcat|sprintf)\s*\(/.test(scan.skelLines.join('\n')) &&
      out.indexOf('_CRT_SECURE_NO_WARNINGS') < 0) {
    out = '#define _CRT_SECURE_NO_WARNINGS\n' + out;
    log.push('先頭に #define _CRT_SECURE_NO_WARNINGS を追加しました（Visual Studio で scanf などを使うときの作法です）');
  }
  return { code: out, log: log };
}

/* ================================================================
   C-4. 📖 解説（各行の直前に // 📖 の説明コメントを差し込む）
   ================================================================ */
function gengoCTrunc(s, n) { s = String(s).trim(); return s.length > n ? s.slice(0, n) + '…' : s; }

function gengoCExplainLine(t, raw, nextStartsBrace) {
  var m;
  if (!t) return null;
  /* プリプロセッサ */
  if (t.charAt(0) === '#') {
    if (m = raw.match(/^#\s*include\s*[<"]([^>"]+)[>"]/)) return 'ライブラリ「' + m[1] + '」を読み込んでいます';
    if (m = raw.match(/^#\s*define\s+([A-Za-z_]\w*)/)) return 'マクロ ' + m[1] + ' を定義しています（この名前は右側の内容に置き換わります）';
    if (/^#\s*undef\b/.test(t)) return 'マクロの定義を取り消しています';
    if (/^#\s*(ifdef|ifndef|if)\b/.test(t)) return '条件によって、コンパイルする部分を分けています';
    if (/^#\s*else\b/.test(t)) return '条件に合わなかった場合の部分です';
    if (/^#\s*endif\b/.test(t)) return '条件分けの終わりです';
    return null;
  }
  if (t === '{' || t === '}' || t === '};') return null;
  /* 構造体の定義 */
  if (m = t.match(/^struct\s+([A-Za-z_]\w*)\s*\{?$/)) return '構造体 ' + m[1] + ' の形を定義しています';
  if (/^typedef\b/.test(t)) return '型に別名（短い名前）を付けています';
  /* 関数定義（次の行が { か、この行で { が開く） */
  if ((nextStartsBrace || /\{\s*$/.test(t)) && !/;\s*$/.test(t)) {
    m = t.match(/^[A-Za-z_][\w\s\*]*?\b([A-Za-z_]\w*)\s*\([^;]*\)\s*\{?\s*$/);
    if (m && !/^(if|for|while|switch|return|sizeof|else|do)$/.test(m[1])) {
      return (m[1] === 'main')
        ? '関数 main を定義しています（プログラムはここから始まります）'
        : '関数 ' + m[1] + ' を定義しています';
    }
  }
  /* 制御文 */
  if (m = raw.match(/^else\s+if\s*\((.*)\)\s*\{?\s*$/)) return 'そうでなく、条件「' + gengoCTrunc(m[1], 30) + '」が成り立つかどうかを判定しています';
  if (m = raw.match(/^if\s*\((.*)\)\s*\{?\s*$/)) return '条件「' + gengoCTrunc(m[1], 30) + '」が成り立つかどうかを判定しています';
  if (/^else\b/.test(t)) return 'そうでない場合の処理です';
  if (m = t.match(/^for\s*\((.*)\)\s*\{?\s*$/)) {
    var parts = m[1].split(';');
    if (parts.length === 3) {
      return '繰り返しです（最初に「' + gengoCTrunc(parts[0], 18) + '」、条件「' + gengoCTrunc(parts[1], 22) + '」が成り立つ間くり返し、毎回「' + gengoCTrunc(parts[2], 18) + '」をします）';
    }
    return '繰り返しの始まりです';
  }
  if (m = raw.match(/^while\s*\((.*)\)\s*\{?\s*$/)) return '条件「' + gengoCTrunc(m[1], 30) + '」が成り立つ間、繰り返しています';
  if (/^do\b/.test(t)) return 'まず1回実行してから、条件を見て繰り返す処理の始まりです';
  if (m = raw.match(/^switch\s*\((.*)\)\s*\{?\s*$/)) return '「' + gengoCTrunc(m[1], 25) + '」の値によって、処理を分けています';
  if (m = raw.match(/^case\s+(.+?)\s*:\s*$/)) return '値が ' + gengoCTrunc(m[1], 20) + ' の場合の処理です';
  if (/^default\s*:/.test(t)) return 'どれにも当てはまらない場合の処理です';
  if (/^break\s*;\s*$/.test(t)) return '繰り返し（または switch）を途中で抜けます';
  if (/^continue\s*;\s*$/.test(t)) return '次の繰り返しへ進みます';
  if (/^return\s*;\s*$/.test(t)) return '関数の処理を終えて戻ります';
  if (m = raw.match(/^return\s+(.+?)\s*;\s*$/)) return '結果として「' + gengoCTrunc(m[1], 30) + '」を返しています';
  /* 変数・配列・ポインタの宣言 */
  m = t.match(/^(?:const\s+|static\s+|extern\s+|register\s+|volatile\s+|unsigned\s+|signed\s+)*(int|double|float|char|long|short|void|size_t|FILE|struct\s+[A-Za-z_]\w*|enum\s+[A-Za-z_]\w*)\s+(.+?)\s*;\s*$/);
  if (m && m[2].indexOf('(') < 0) {
    var d0 = m[2].split(',')[0].trim();
    var nm = d0.match(/^[*\s]*([A-Za-z_]\w*)/);
    if (nm) {
      var hasInit = d0.indexOf('=') >= 0;
      if (/\[[^\]]*\]/.test(d0)) return '配列 ' + nm[1] + ' を用意しています' + (hasInit ? '（最初から値が入っています）' : '');
      if (/^\s*\*/.test(d0)) return 'ポインタ変数 ' + nm[1] + ' を宣言しています' + (hasInit ? '（指す先も決めています）' : '');
      return '変数 ' + nm[1] + ' を宣言しています' + (hasInit ? '（最初に値を入れています）' : '');
    }
  }
  /* 増減（x++; など） */
  if (m = t.match(/^([A-Za-z_][\w.\[\]\->]*)\s*(\+\+|--)\s*;\s*$/)) return m[1] + ' を1' + (m[2] === '++' ? '増やして' : '減らして') + 'います';
  if (m = t.match(/^(\+\+|--)\s*([A-Za-z_][\w.\[\]\->]*)\s*;\s*$/)) return m[2] + ' を1' + (m[1] === '++' ? '増やして' : '減らして') + 'います';
  /* 複合代入（+= など） */
  if (m = t.match(/^([A-Za-z_][\w.\[\]\->]*)\s*(\+=|-=|\*=|\/=|%=)/)) {
    var ops = { '+=': 'に値を足して', '-=': 'から値を引いて', '*=': 'に値を掛けて', '/=': 'を値で割って', '%=': 'の余りを取って' };
    return m[1] + (ops[m[2]] || 'の値を') + '更新しています';
  }
  /* 代入（=） */
  var eqIdx = -1, dd2 = 0;
  for (var ci = 0; ci < t.length; ci++) {
    var ch2 = t[ci];
    if (ch2 === '(' || ch2 === '[') dd2++;
    else if (ch2 === ')' || ch2 === ']') dd2--;
    else if (ch2 === '=' && dd2 === 0) {
      var prev = t[ci - 1] || '', next = t[ci + 1] || '';
      if (prev !== '=' && prev !== '!' && prev !== '<' && prev !== '>' && next !== '=') { eqIdx = ci; break; }
    }
  }
  if (eqIdx > 0) {
    var lhs = t.slice(0, eqIdx).trim(), rhs = t.slice(eqIdx + 1).replace(/\s*;\s*$/, '').trim();
    var lhsDisp = lhs, mm2;
    if (mm2 = lhs.match(/^([A-Za-z_]\w*)\s*\[/)) lhsDisp = '配列 ' + mm2[1] + ' の要素';
    else if (lhs.charAt(0) === '*') lhsDisp = 'ポインタ ' + lhs.slice(1).trim() + ' の指す先';
    else if (mm2 = lhs.match(/^([A-Za-z_]\w*)\s*(?:\.|->)\s*(\w+)$/)) lhsDisp = mm2[1] + ' の ' + mm2[2];
    if (/^(getchar)\s*\(/.test(rhs)) return lhsDisp + ' に、入力された1文字を入れています';
    if (rhs.charAt(0) === '"') return lhsDisp + ' に文字列を入れています';
    if (/^-?\d/.test(rhs)) return lhsDisp + ' に ' + gengoCTrunc(rhs, 20) + ' を入れています';
    if (mm2 = rhs.match(/^fopen\s*\(/)) return lhsDisp + ' に、開いたファイルの手がかりを入れています';
    if (mm2 = rhs.match(/^(malloc|calloc|realloc)\s*\(/)) return lhsDisp + ' に、確保したメモリの場所を入れています';
    if (mm2 = rhs.match(/^([A-Za-z_]\w*)\s*\(/)) return lhsDisp + ' に ' + mm2[1] + '（…）の結果を入れています';
    if (/^[A-Za-z_]\w*$/.test(rhs)) return lhsDisp + ' に ' + rhs + ' の中身を入れています';
    if (/[+\-*\/%]/.test(rhs)) return lhsDisp + ' に計算した結果を入れています';
    return lhsDisp + ' に値を入れています';
  }
  /* 入出力・関数呼び出し（文として） */
  if (/^printf\s*\(/.test(t)) return '文字や値を画面に表示しています';
  if (/^fprintf\s*\(/.test(t)) return 'ファイルへ文字や値を書き込んでいます';
  if (/^sprintf\s*\(/.test(t)) return '文字や値を文字列の中に書き込んでいます';
  if (/^(fscanf|scanf|sscanf)\s*\(/.test(t)) {
    var names = [];
    var am;
    var ampRe = /&\s*([A-Za-z_]\w*)/g;
    while ((am = ampRe.exec(raw))) names.push(am[1]);
    return '入力から読み取って' + (names.length ? '、変数 ' + names.join('、') + ' に入れています' : 'います');
  }
  if (/^fclose\s*\(/.test(t)) return 'ファイルを閉じています';
  if (/^free\s*\(/.test(t)) return '確保したメモリを解放しています';
  if (/^puts\s*\(/.test(t)) return '文字列を画面に表示しています';
  if (/^putchar\s*\(/.test(t)) return '1文字を画面に表示しています';
  if (m = t.match(/^([A-Za-z_]\w*)\s*\(/)) return m[1] + ' を呼び出しています';
  return null;
}

/* プログラム全体へ解説行を差し込みます（既存の解説行は先に除く） */
function gengoCBuildExplained(code) {
  var lines = code.split('\n').filter(function (l) { return !/^\s*\/\/ 📖/.test(l); });
  var scan = gengoCScan(lines.join('\n'));
  var skel = scan.skelLines;
  var depths = gengoCDepths(skel);
  var out = [];
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i], trimmed = line.trim();
    var sk = (skel[i] || '').trim();
    if (!trimmed || !sk) { out.push(line); continue; }
    /* ブロックコメントの中・カッコの途中（続きの行）・マクロ継続行には付けない */
    var prevBackslash = i > 0 && /\\\s*$/.test(lines[i - 1]);
    if (scan.blockStart[i] || prevBackslash || depths.paren[i] > 0) { out.push(line); continue; }
    var nxt = null;
    for (var ni = i + 1; ni < skel.length; ni++) { if (skel[ni].trim() !== '') { nxt = skel[ni].trim(); break; } }
    var text = null;
    try { text = gengoCExplainLine(sk, trimmed, nxt !== null && nxt.charAt(0) === '{'); } catch (e) { text = null; }
    if (text) out.push((line.match(/^\s*/) || [''])[0] + '// 📖 ' + text);
    out.push(line);
  }
  return out.join('\n');
}
