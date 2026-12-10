/* ============================================================
   Kotlinモード＋バイナリエディタ：Ver.20261128-04 で追加
   役割：タイトルバーの「🟣 Kotlin」切替で、Kotlin の
   チェック・自動訂正・📖解説・入力補助・サンプル集を提供し、
   「🔢 バイナリ」切替で、バイナリエディタ（16進ダンプの
   表示・編集・検索・テキストプレビュー）を表示します。
   他モードと同じく、タブの内容はモードごとに別々に保持します
   （Kotlin: pychecker_ktfiles。バイナリはタブを使いません）。
   Kotlin の実行はブラウザ内ではできません（JVM が必要なため）。
   実行ボタンは置かず、パネルとマニュアルにその旨を明記します。
   ============================================================ */
"use strict";

/* ================================================================
   K-1. 字句スキャナ
   コード全体を読み、コメントと文字列・文字リテラルの中身を
   取り除いた「骨格（skel）」を行ごとに作ります。
   Kotlin の事情に合わせた点：
   ・ブロックコメントは入れ子（ネスト）に対応する
   ・文字列テンプレート ${ } の中は、対応する } まで読み飛ばす
   ・生文字列 """ 〜 """ は行をまたげるので状態を持ち越す
   あわせて、閉じていない文字列・文字・コメント・生文字列も
   検出します（lexErrors）。
   ================================================================ */
/* 文字列テンプレート ${ の中身を読み飛ばします。
   i は '${' の直後の位置。対応する '}' の直後の位置を返します
   （行内で閉じなければ行末の位置を返します）。テンプレートの中に
   文字列やコメントがあっても、入れ子として正しく読み飛ばします */
function gengoKtSkipTemplate(line, i) {
  var depth = 1;
  while (i < line.length) {
    var c = line[i];
    if (c === '{') { depth++; i++; continue; }
    if (c === '}') { depth--; i++; if (depth === 0) return i; continue; }
    if (c === '"') {
      if (line.substr(i, 3) === '"""') {
        var e = line.indexOf('"""', i + 3);
        i = (e < 0) ? line.length : e + 3;
        continue;
      }
      i++;
      while (i < line.length) {
        if (line[i] === '\\') { i += 2; continue; }
        if (line[i] === '"') { i++; break; }
        if (line[i] === '$' && line[i + 1] === '{') { i = gengoKtSkipTemplate(line, i + 2); continue; }
        i++;
      }
      continue;
    }
    if (c === "'") {
      i++;
      while (i < line.length) {
        if (line[i] === '\\') { i += 2; continue; }
        if (line[i] === "'") { i++; break; }
        i++;
      }
      continue;
    }
    if (c === '/' && line[i + 1] === '/') return line.length;
    if (c === '/' && line[i + 1] === '*') {
      var e2 = line.indexOf('*/', i + 2);
      i = (e2 < 0) ? line.length : e2 + 2;
      continue;
    }
    i++;
  }
  return i;
}

function gengoKtScan(code) {
  if (code.charCodeAt(0) === 0xFEFF) code = code.slice(1); // BOMは読み飛ばす
  var rawLines = code.split('\n');
  var skelLines = [], blockStart = [];
  var lexErrors = [];
  var state = 'code'; // code | block | raw（行をまたぐのはこの2つだけ）
  var blockDepth = 0, blockStartLine = 0, rawStartLine = 0;
  for (var li = 0; li < rawLines.length; li++) {
    var line = rawLines[li];
    blockStart.push(state !== 'code'); // 行頭がコメント・生文字列の中かどうか
    var skel = '', i = 0;
    while (i < line.length) {
      if (state === 'block') {
        if (line.substr(i, 2) === '/*') { blockDepth++; i += 2; }
        else if (line.substr(i, 2) === '*/') { blockDepth--; i += 2; if (blockDepth === 0) state = 'code'; }
        else i++;
        continue;
      }
      if (state === 'raw') {
        if (line.substr(i, 3) === '"""') { state = 'code'; skel += '""'; i += 3; }
        else i++;
        continue;
      }
      /* 通常のコード */
      var c = line[i], n = (i + 1 < line.length) ? line[i + 1] : '';
      if (c === '/' && n === '/') { i = line.length; break; }
      if (c === '/' && n === '*') { state = 'block'; blockDepth = 1; blockStartLine = li + 1; skel += ' '; i += 2; continue; }
      if (c === '"' && line.substr(i, 3) === '"""') { state = 'raw'; rawStartLine = li + 1; skel += '""'; i += 3; continue; }
      if (c === '"') {
        /* 通常の文字列：行の中で閉じる。${ } の中身は読み飛ばす */
        skel += '""'; i++;
        var closed = false;
        while (i < line.length) {
          var sc = line[i];
          if (sc === '\\') { i += 2; continue; }
          if (sc === '"') { closed = true; i++; break; }
          if (sc === '$' && line[i + 1] === '{') { i = gengoKtSkipTemplate(line, i + 2); continue; }
          i++;
        }
        if (!closed) {
          lexErrors.push({
            line: li + 1, level: 'err', kind: 'kt-lex',
            title: '文字列が閉じていません',
            hint: '行の終わりまでに " がもう1つ必要です。文字列は1行の中で閉じてください（複数行にわたる文字列は """ で囲む生文字列が使えます）。'
          });
        }
        continue;
      }
      if (c === "'") {
        /* 文字リテラル：行の中で閉じる */
        skel += "''"; i++;
        var cclosed = false;
        while (i < line.length) {
          var cc = line[i];
          if (cc === '\\') { i += 2; continue; }
          if (cc === "'") { cclosed = true; i++; break; }
          i++;
        }
        if (!cclosed) {
          lexErrors.push({
            line: li + 1, level: 'err', kind: 'kt-lex',
            title: '文字リテラルが閉じていません',
            hint: "行の終わりまでに ' がもう1つ必要です。1文字は 'a' のように書きます。"
          });
        }
        continue;
      }
      skel += c; i++;
    }
    skelLines.push(skel);
  }
  if (state === 'block') {
    lexErrors.push({
      line: blockStartLine, level: 'err', kind: 'kt-lex',
      title: 'コメント（/* 〜 */）が閉じていません',
      hint: '/* で始めたコメントは */ で閉じます。Kotlin のブロックコメントは入れ子にできますが、開いた分だけ */ が必要です。'
    });
  }
  if (state === 'raw') {
    lexErrors.push({
      line: rawStartLine, level: 'err', kind: 'kt-lex',
      title: '生文字列（"""）が閉じていません',
      hint: '""" で始めた生文字列は、もう一度 """ を書いて閉じます。'
    });
  }
  return { skelLines: skelLines, blockStart: blockStart, lexErrors: lexErrors };
}

/* 文字列の位置→行番号の変換表を作ります（Cモードと同じ作り） */
function gengoKtLineStarts(lines) {
  var starts = [0];
  for (var i = 0; i < lines.length; i++) starts.push(starts[i] + lines[i].length + 1);
  return starts;
}
function gengoKtLineOf(starts, idx) {
  var lo = 0, hi = starts.length - 1;
  while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (starts[mid] <= idx) lo = mid; else hi = mid - 1; }
  return lo + 1;
}

/* ================================================================
   K-2. チェック本体
   戻り値： {issues:[{line, level, kind, title, hint}], infos:[...]}
   issues は赤（err）・黄（warn）。infos は「直さなくても動く」
   案内で、赤・黄には数えません。
   誤検出ゼロを最優先にしているため、判定はすべて骨格（文字列・
   コメントを伏せ字にした文章）に対して行い、怪しい書き方は
   なるべく「情報」か「注意」に落としています。
   ================================================================ */
function gengoKtCheck(code) {
  var issues = [], infos = [];
  if (!code || !code.trim()) return { issues: issues, infos: infos };
  var scan = gengoKtScan(code);
  issues = issues.concat(scan.lexErrors);
  var skelLines = scan.skelLines;
  var skelText = skelLines.join('\n');
  var starts = gengoKtLineStarts(skelLines);
  var m;

  /* ---- 赤：全角文字（コード部分だけ。文字列・コメントの中は除く） ---- */
  for (var li = 0; li < skelLines.length; li++) {
    var s = skelLines[li];
    for (var ci = 0; ci < s.length; ci++) {
      var cd = s.charCodeAt(ci);
      if ((cd >= 0xFF01 && cd <= 0xFF5E) || cd === 0x3000 ||
          (cd >= 0x3041 && cd <= 0x30FF) || (cd >= 0x4E00 && cd <= 0x9FAF)) {
        issues.push({
          line: li + 1, level: 'err', kind: 'kt-fullwidth',
          title: '全角文字「' + s[ci] + '」が混ざっています',
          hint: 'プログラムの記号や英数字は半角で書きます。「🪄 自動訂正」で半角に直せます（文字列とコメントの中身は変わりません）。'
        });
        break; // 1行につき1件まで
      }
    }
  }

  /* ---- 赤：カッコの対応（ ( ) [ ] { } ） ---- */
  (function () {
    var stack = []; // {ch, line}
    var pairs = { ')': '(', ']': '[', '}': '{' };
    for (var idx = 0; idx < skelText.length; idx++) {
      var ch = skelText[idx];
      if (ch === '(' || ch === '[' || ch === '{') {
        stack.push({ ch: ch, line: gengoKtLineOf(starts, idx) });
      } else if (pairs[ch]) {
        if (!stack.length) {
          issues.push({
            line: gengoKtLineOf(starts, idx), level: 'err', kind: 'kt-bracket',
            title: '閉じカッコ「' + ch + '」に対応する開きカッコがありません',
            hint: 'カッコの数を数えてみてください。開きカッコの消し忘れか、閉じカッコの書き過ぎです。'
          });
          return;
        }
        var top = stack.pop();
        if (top.ch !== pairs[ch]) {
          issues.push({
            line: gengoKtLineOf(starts, idx), level: 'err', kind: 'kt-bracket',
            title: 'カッコの種類が合っていません（' + top.line + '行目の「' + top.ch + '」に「' + ch + '」で閉じています）',
            hint: '開いたカッコと同じ種類のカッコで閉じます。（ ）［ ］｛ ｝の組み合わせを確認してください。'
          });
          return;
        }
      }
    }
    if (stack.length) {
      issues.push({
        line: stack[0].line, level: 'err', kind: 'kt-bracket',
        title: 'カッコ「' + stack[0].ch + '」が閉じていません',
        hint: '開いたカッコの数と、閉じるカッコの数が合っていません。対応する閉じカッコを書き足してください。'
      });
    }
  })();

  /* ---- Java式の書き方の混入検出 ---- */
  /* 型を前に書く宣言（int x = 〜 など）。Kotlin では val x: Int = 〜 と書く。
     修飾子（public など）が前に付いた形も拾う。関数の仮引数（x: Int の形）は
     コロンを使うので、この形には当てはまらない */
  var javaType = '(?:int|long|short|byte|double|float|boolean|char|String)';
  var declRe = new RegExp('(^|[;{}(\\n])\\s*(?:(?:public|private|protected|static|final)\\s+)*' + javaType + '\\s+([A-Za-z_]\\w*)\\s*(=|;|,)', 'g');
  while ((m = declRe.exec(skelText))) {
    issues.push({
      line: gengoKtLineOf(starts, m.index + m[1].length), level: 'err', kind: 'kt-java',
      title: 'Java の型宣言の書き方です（' + m[0].trim().replace(/\s+/g, ' ').slice(0, 24) + '…）',
      hint: 'Kotlin では「val ' + m[2] + ': 型 = 値」のように、名前の後ろに型を書きます。型は値から推測できることが多く、その場合は「val ' + m[2] + ' = 値」だけで書けます。'
    });
  }
  /* 配列の Java 式（int[] a など）。Kotlin では IntArray／Array<Int> を使う */
  var arrRe = new RegExp('\\b' + javaType + '\\s*\\[\\s*\\]\\s*([A-Za-z_]\\w*)', 'g');
  while ((m = arrRe.exec(skelText))) {
    issues.push({
      line: gengoKtLineOf(starts, m.index), level: 'err', kind: 'kt-java',
      title: '配列の Java 式の書き方です',
      hint: 'Kotlin では IntArray（整数の配列）や Array<String> のように書きます。変数 ' + m[1] + ' なら「val ' + m[1] + ': IntArray = intArrayOf(...)」のような形になります。'
    });
  }
  /* new による生成。Kotlin に new はない */
  var newRe = /\bnew\s+([A-Za-z_][\w.]*)\s*\(/g;
  while ((m = newRe.exec(skelText))) {
    issues.push({
      line: gengoKtLineOf(starts, m.index), level: 'err', kind: 'kt-java',
      title: '「new」が使われています',
      hint: 'Kotlin に new はありません。' + m[1] + '(...) のように、クラス名だけを書いて作ります。'
    });
  }
  /* void。Kotlin では Unit（省略可） */
  var voidRe = /\bvoid\s+[A-Za-z_]\w*\s*\(|\)\s*:\s*void\b/g;
  while ((m = voidRe.exec(skelText))) {
    issues.push({
      line: gengoKtLineOf(starts, m.index), level: 'err', kind: 'kt-java',
      title: '「void」が使われています',
      hint: 'Kotlin に void はありません。戻り値のない関数は、型を書かないか「: Unit」と書きます。'
    });
  }
  /* instanceof。Kotlin では is を使う */
  var instRe = /\binstanceof\b/g;
  while ((m = instRe.exec(skelText))) {
    issues.push({
      line: gengoKtLineOf(starts, m.index), level: 'err', kind: 'kt-java',
      title: '「instanceof」が使われています',
      hint: 'Kotlin では「x is String」のように is で型を調べます。'
    });
  }
  /* System.out.println 系。Kotlin でも動くが、println が普通の書き方 */
  var sysRe = /\bSystem\s*\.\s*out\s*\.\s*print(ln)?\s*\(/g;
  while ((m = sysRe.exec(skelText))) {
    issues.push({
      line: gengoKtLineOf(starts, m.index), level: 'warn', kind: 'kt-java',
      title: 'Java の表示の書き方です（System.out.print' + (m[1] || '') + '）',
      hint: 'Kotlin では print' + (m[1] || '') + '(...) と短く書けます。'
    });
  }
  /* static 修飾子。Kotlin にはない */
  var staticRe = /\bstatic\b/g;
  while ((m = staticRe.exec(skelText))) {
    issues.push({
      line: gengoKtLineOf(starts, m.index), level: 'warn', kind: 'kt-java',
      title: '「static」が使われています',
      hint: 'Kotlin に static はありません。クラスに属する値は companion object の中に書きます。'
    });
  }
  /* extends／implements。Kotlin では : の後ろに書く */
  var extRe = /\b(extends|implements)\b/g;
  while ((m = extRe.exec(skelText))) {
    issues.push({
      line: gengoKtLineOf(starts, m.index), level: 'warn', kind: 'kt-java',
      title: '「' + m[1] + '」が使われています',
      hint: 'Kotlin では継承・実装は「class 子 : 親(...)」のように、: の後ろに書きます。'
    });
  }

  /* ---- 黄：if／while の条件の中の「=」（代入と比較の間違い） ----
     条件の丸カッコの直下（深さ0）にある裸の = だけを対象にする。
     関数呼び出しの名前付き引数（ f(x = 1) ）はカッコの内側（深さ1以上）
     にあるので、対象にならない */
  (function () {
    var condRe = /\b(if|while)\s*\(/g;
    var cm;
    while ((cm = condRe.exec(skelText))) {
      var openIdx = cm.index + cm[0].length - 1;
      var depth = 0, end = -1;
      for (var j = openIdx; j < skelText.length; j++) {
        if (skelText[j] === '(') depth++;
        else if (skelText[j] === ')') { depth--; if (depth === 0) { end = j; break; } }
      }
      if (end < 0) continue;
      var innerDepth = 0;
      for (var k = openIdx + 1; k < end; k++) {
        var ch2 = skelText[k];
        if (ch2 === '(' || ch2 === '[' || ch2 === '{') innerDepth++;
        else if (ch2 === ')' || ch2 === ']' || ch2 === '}') innerDepth--;
        else if (ch2 === '=' && innerDepth === 0) {
          var prev = skelText[k - 1] || '', next = skelText[k + 1] || '';
          if (prev !== '=' && prev !== '!' && prev !== '<' && prev !== '>' && next !== '=') {
            issues.push({
              line: gengoKtLineOf(starts, k), level: 'warn', kind: 'kt-cond-assign',
              title: cm[1] + ' の条件の中に「=」があります',
              hint: 'Kotlin では条件の中で値を代入できません。比べたいときは「==」と書きます。'
            });
            break;
          }
        }
      }
    }
  })();

  /* ---- 情報：行末のセミコロン（Kotlin では不要） ---- */
  var semiLines = [];
  for (var sl = 0; sl < skelLines.length; sl++) {
    if (/;\s*$/.test(skelLines[sl]) && skelLines[sl].trim().length > 1) semiLines.push(sl + 1);
  }
  semiLines.slice(0, 5).forEach(function (ln) {
    infos.push({
      line: ln,
      title: ln + '行目：行末のセミコロンは、Kotlin では不要です',
      hint: '付けても動きますが、Kotlin では行の終わりにセミコロンを書かないのが普通の書き方です。'
    });
  });
  if (semiLines.length > 5) {
    infos.push({
      title: 'ほか ' + (semiLines.length - 5) + ' 行にも行末のセミコロンがあります',
      hint: 'Kotlin では行の終わりにセミコロンを書かないのが普通の書き方です。'
    });
  }

  /* ---- 情報：文字列どうしの == 比較（Kotlin では中身の比較になる） ---- */
  var eqStr = /""\s*(==|!=)|(==|!=)\s*""/.exec(skelText);
  if (eqStr) {
    infos.push({
      line: gengoKtLineOf(starts, eqStr.index),
      title: '文字列どうしの比較に == が使われています',
      hint: 'Kotlin の == は「中身が同じか」の比較なので、文字列でも正しく比べられます（Java の equals と同じ働きです）。参照そのものが同じかを比べる場合は === を使います。'
    });
  }

  /* 記号・見間違えやすい文字の共通チェック（; : ' " , . 1 l | 0 O \ など） */
  if (typeof gengoPunctIssues === 'function') {
    gengoPunctIssues(code, 'kotlin').forEach(function (pi) {
      if (pi.kind === 'punct-fullwidth' && issues.some(function (x) { return x.line === pi.line && /全角/.test(x.title); })) return;
      if (!issues.some(function (x) { return x.line === pi.line && x.kind === pi.kind; })) issues.push(pi);
    });
  }
  issues.sort(function (a, b) { return a.line - b.line; });
  return { issues: issues, infos: infos };
}

/* チェックを実行して、結果欄と状態表示を更新します（Cモードと同じ流儀） */
async function gengoKtRunCheck() {
  var res = gengoKtCheck(editor.value);
  renderIssues(res.issues);
  if (res.infos.length) {
    var html = res.infos.map(function (inf) {
      return '<div class="issue info"><span class="where">ℹ ' + esc(inf.title) + '</span><br>' +
        '<span class="hint">💡 ' + esc(inf.hint) + '</span></div>';
    }).join('');
    issuesBox.insertAdjacentHTML('beforeend', html);
  }
  var now = new Date();
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var st = document.getElementById('ktCheckStatus');
  if (st) {
    st.textContent = '（最終チェック ' + pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds()) +
      '：' + (res.issues.length ? res.issues.length + '件の問題' : '問題なし') + '）';
  }
  return res.issues;
}

/* ================================================================
   K-3. 自動訂正（コード部分の全角記号→半角だけ。文字列・コメント
   の中身には触りません。Cモードの自動訂正と同じ考え方）
   ================================================================ */
function gengoKtFix(code) {
  var log = [];
  var out = '', fwCount = 0;
  var state = 'code'; // code | line | block | str | chr | raw
  var blockDepth = 0;
  for (var i = 0; i < code.length; i++) {
    var c = code[i], n = (i + 1 < code.length) ? code[i + 1] : '';
    if (state === 'line') { out += c; if (c === '\n') state = 'code'; continue; }
    if (state === 'block') {
      out += c;
      if (c === '/' && n === '*') { out += n; i++; blockDepth++; }
      else if (c === '*' && n === '/') { out += n; i++; blockDepth--; if (blockDepth === 0) state = 'code'; }
      continue;
    }
    if (state === 'raw') {
      out += c;
      if (c === '"' && code.substr(i, 3) === '"""') { out += '""'; i += 2; state = 'code'; }
      continue;
    }
    if (state === 'str' || state === 'chr') {
      out += c;
      if (c === '\\') { if (i + 1 < code.length) { out += code[i + 1]; i++; } continue; }
      if (state === 'str' && c === '$' && n === '{') {
        /* テンプレートの中はコードとして扱いたいが、訂正対象の全角が
           あることは稀で、壊す危険の方が大きいので丸ごと写す */
        var end = gengoKtSkipTemplate(code, i + 2);
        out += code.slice(i + 1, end); i = end - 1;
        continue;
      }
      if ((state === 'str' && c === '"') || (state === 'chr' && c === "'")) state = 'code';
      continue;
    }
    /* 通常のコード */
    if (c === '/' && n === '/') { state = 'line'; out += c; continue; }
    if (c === '/' && n === '*') { state = 'block'; blockDepth = 1; out += c; continue; }
    if (c === '"' && code.substr(i, 3) === '"""') { state = 'raw'; out += c; continue; }
    if (c === '"') { state = 'str'; out += c; continue; }
    if (c === "'") { state = 'chr'; out += c; continue; }
    var code0 = c.charCodeAt(0);
    if (code0 >= 0xFF01 && code0 <= 0xFF5E) { out += String.fromCharCode(code0 - 0xFEE0); fwCount++; continue; }
    if (code0 === 0x3000) { out += ' '; fwCount++; continue; }
    out += c;
  }
  if (fwCount) log.push('全角の記号を半角に直しました（' + fwCount + 'か所）');
  if (typeof gengoPunctFix === 'function') {
    var pr = gengoPunctFix(out, 'kotlin');
    if (pr.code !== out) { out = pr.code; log = log.concat(pr.log); }
  }
  return { code: out, log: log };
}

/* ================================================================
   K-4. 📖 解説（各行の直前に // 📖 の説明コメントを差し込む）
   ================================================================ */
function gengoKtTrunc(s, n) { s = String(s).trim(); return s.length > n ? s.slice(0, n) + '…' : s; }

function gengoKtExplainLine(t, raw) {
  var m;
  if (!t) return null;
  if (/^package\b/.test(t)) return 'このファイルが属するパッケージ（グループ）の宣言です';
  if (m = raw.match(/^import\s+([\w.]+)/)) return 'ライブラリ「' + m[1] + '」を使えるように読み込んでいます';
  if (t === '{' || t === '}' || t === '};') return null;
  /* クラス・オブジェクト */
  if (m = t.match(/^(?:data\s+|sealed\s+|open\s+|abstract\s+)*class\s+([A-Za-z_]\w*)/)) {
    return (t.indexOf('data class') === 0 || /^data\s/.test(t))
      ? 'データクラス ' + m[1] + ' を定義しています（値の保持が中心のクラスで、toString や equals が自動で用意されます）'
      : 'クラス ' + m[1] + ' を定義しています';
  }
  if (m = t.match(/^object\s+([A-Za-z_]\w*)/)) return 'オブジェクト ' + m[1] + ' を定義しています（インスタンスは1つだけ作られます）';
  if (m = t.match(/^interface\s+([A-Za-z_]\w*)/)) return 'インターフェース ' + m[1] + ' を定義しています（処理の約束ごとを決めます）';
  /* 関数定義 */
  if (m = t.match(/^(?:(?:public|private|protected|internal|open|final|abstract|override|suspend)\s+)*fun\s+(?:<[^>]*>\s*)?([A-Za-z_]\w*)\s*\(/)) {
    return (m[1] === 'main')
      ? '関数 main を定義しています（プログラムはここから始まります）'
      : '関数 ' + m[1] + ' を定義しています';
  }
  if (m = t.match(/^(?:(?:public|private|protected|internal|open|final|abstract|override)\s+)*fun\s+(?:<[^>]*>\s*)?[A-Za-z_][\w.<>?]*\.([A-Za-z_]\w*)\s*\(/)) {
    return '拡張関数 ' + m[1] + ' を定義しています（既存の型に後から関数を足します）';
  }
  /* 制御文 */
  if (m = raw.match(/^else\s+if\s*\((.*)\)\s*\{?\s*$/)) return 'そうでなく、条件「' + gengoKtTrunc(m[1], 30) + '」が成り立つかどうかを判定しています';
  if (m = raw.match(/^if\s*\((.*)\)/)) return '条件「' + gengoKtTrunc(m[1], 30) + '」が成り立つかどうかを判定しています（if は式としても使え、値を返せます）';
  if (/^else\b/.test(t)) return 'そうでない場合の処理です';
  if (m = raw.match(/^when\s*(?:\((.*)\))?\s*\{?\s*$/)) return m[1]
    ? '「' + gengoKtTrunc(m[1], 25) + '」の値によって、処理を分けています（when）'
    : '条件によって、処理を分けています（when）';
  if (/^when\b/.test(t)) return '値や条件によって、処理を分けています（when）';
  if (m = t.match(/^(.+?)\s*->/)) return 'この条件（' + gengoKtTrunc(m[1], 22) + '）に当てはまる場合の処理です';
  if (m = raw.match(/^for\s*\(\s*(.+?)\s+in\s+(.+?)\)\s*\{?\s*$/)) return '繰り返しです（' + gengoKtTrunc(m[2], 24) + ' の要素を、' + gengoKtTrunc(m[1], 14) + ' に1つずつ入れて繰り返します）';
  if (m = raw.match(/^while\s*\((.*)\)\s*\{?\s*$/)) return '条件「' + gengoKtTrunc(m[1], 30) + '」が成り立つ間、繰り返しています';
  if (/^do\s*\{?\s*$/.test(t)) return 'まず1回実行してから、条件を見て繰り返す処理の始まりです';
  if (/^try\s*\{?\s*$/.test(t)) return '例外（エラー）が起きるかもしれない処理を試しています';
  if (m = raw.match(/^catch\s*\(\s*([A-Za-z_]\w*)\s*:\s*([\w.]+)\s*\)/)) return '例外 ' + m[2] + ' が起きたときの処理です（例外の情報は ' + m[1] + ' に入ります）';
  if (/^finally\s*\{?\s*$/.test(t)) return '例外が起きても起きなくても、最後に必ず行う処理です';
  if (/^break\s*$/.test(t)) return '繰り返しを途中で抜けます';
  if (/^continue\s*$/.test(t)) return '次の繰り返しへ進みます';
  if (/^return\s*$/.test(t)) return '関数の処理を終えて戻ります';
  if (m = raw.match(/^return\s+(.+?)\s*$/)) return '結果として「' + gengoKtTrunc(m[1], 30) + '」を返しています';
  if (m = raw.match(/^throw\s+(.+?)\s*$/)) return '例外「' + gengoKtTrunc(m[1], 26) + '」を投げています';
  /* 変数の宣言（val は変更不可、var は変更可） */
  if (m = t.match(/^(val|var)\s+(?:\(|[A-Za-z_]\w*)/)) {
    var isVal = m[1] === 'val';
    var declRest = t.replace(/^(val|var)\s+/, '');
    var dName = declRest.match(/^\(?\s*([A-Za-z_]\w*)/);
    var nm = dName ? dName[1] : '値';
    if (declRest.indexOf(' by ') >= 0) return 'プロパティ ' + nm + ' を宣言しています（値の読み書きを別の仕組みに任せる委譲です）';
    return (isVal ? '変更できない変数（val）' : '変更できる変数（var）') + ' ' + nm + ' を用意しています' +
      (declRest.indexOf('=') >= 0 ? '（最初に値を入れています）' : '');
  }
  /* 増減・複合代入 */
  if (m = t.match(/^([A-Za-z_][\w.\[\]]*)\s*(\+\+|--)\s*$/)) return m[1] + ' を1' + (m[2] === '++' ? '増やして' : '減らして') + 'います';
  if (m = t.match(/^([A-Za-z_][\w.\[\]]*)\s*(\+=|-=|\*=|\/=|%=)/)) {
    var ops = { '+=': 'に値を足して', '-=': 'から値を引いて', '*=': 'に値を掛けて', '/=': 'を値で割って', '%=': 'の余りを取って' };
    return m[1] + (ops[m[2]] || 'の値を') + '更新しています';
  }
  /* 代入（=） */
  var eqIdx = -1, dd = 0;
  for (var ci = 0; ci < t.length; ci++) {
    var ch = t[ci];
    if (ch === '(' || ch === '[') dd++;
    else if (ch === ')' || ch === ']') dd--;
    else if (ch === '=' && dd === 0) {
      var pv = t[ci - 1] || '', nx = t[ci + 1] || '';
      if (pv !== '=' && pv !== '!' && pv !== '<' && pv !== '>' && nx !== '=' && pv !== '+' && pv !== '-' && pv !== '*' && pv !== '/' && pv !== '%') { eqIdx = ci; break; }
    }
  }
  if (eqIdx > 0) {
    var lhs = t.slice(0, eqIdx).trim(), rhs = t.slice(eqIdx + 1).trim();
    var lhsDisp = lhs, mm;
    if (mm = lhs.match(/^([A-Za-z_]\w*)\s*\[/)) lhsDisp = 'コレクション ' + mm[1] + ' の要素';
    else if (mm = lhs.match(/^([A-Za-z_]\w*)\s*\.\s*(\w+)$/)) lhsDisp = mm[1] + ' の ' + mm[2];
    if (rhs.charAt(0) === '"') return lhsDisp + ' に文字列を入れています';
    if (/^-?\d/.test(rhs)) return lhsDisp + ' に ' + gengoKtTrunc(rhs, 20) + ' を入れています';
    if (mm = rhs.match(/^([A-Za-z_]\w*)\s*\(/)) return lhsDisp + ' に ' + mm[1] + '(...) の結果を入れています';
    if (/^[A-Za-z_]\w*$/.test(rhs)) return lhsDisp + ' に ' + rhs + ' の中身を入れています';
    if (/[+\-*\/%]/.test(rhs)) return lhsDisp + ' に計算した結果を入れています';
    return lhsDisp + ' に値を入れています';
  }
  /* 表示・入力・呼び出し */
  if (/^println\s*\(/.test(t)) return '文字や値を画面に表示して、改行しています';
  if (/^print\s*\(/.test(t)) return '文字や値を画面に表示しています（改行しません）';
  if (m = t.match(/^([A-Za-z_][\w.]*)\s*\(/)) return m[1] + ' を呼び出しています';
  if (/\.\s*(forEach|map|filter)\s*\{/.test(t)) return 'コレクションの各要素に対して処理をしています';
  return null;
}

/* プログラム全体へ解説行を差し込みます（既存の解説行は先に除く。
   コメント・生文字列の中の行には付けません） */
function gengoKtBuildExplained(code) {
  var lines = code.split('\n').filter(function (l) { return !/^\s*\/\/ 📖/.test(l); });
  var scan = gengoKtScan(lines.join('\n'));
  var skel = scan.skelLines;
  var out = [];
  for (var i = 0; i < lines.length; i++) {
    var raw = lines[i];
    var trimmedSkel = (skel[i] || '').trim();
    if (!trimmedSkel || scan.blockStart[i]) { out.push(raw); continue; }
    var exp = gengoKtExplainLine(trimmedSkel, raw.trim());
    if (exp) {
      var indent = raw.match(/^\s*/)[0];
      out.push(indent + '// 📖 ' + exp);
    }
    out.push(raw);
  }
  return out.join('\n');
}

/* ================================================================
   K-5. 入力補助（Kotlin 用の候補データと表示処理。
   仕組みは Cモードと共通：打ち始めた単語の前方一致で候補を出し、
   分類＋短い意味を添えて表示します）
   ================================================================ */
var GENGO_KT_COMPLETION_DATA = [
  /* ---- キーワード ---- */
  ['val', 'キーワード', '変更できない変数の宣言（読み取り専用）'],
  ['var', 'キーワード', '変更できる変数の宣言'],
  ['fun', 'キーワード', '関数の定義'],
  ['class', 'キーワード', 'クラスの定義'],
  ['data', 'キーワード', 'データクラスにする（data class）'],
  ['object', 'キーワード', 'オブジェクトの定義（インスタンスは1つ）'],
  ['companion', 'キーワード', 'companion object（クラスに属する部品）'],
  ['interface', 'キーワード', 'インターフェースの定義'],
  ['if', 'キーワード', 'もし〜なら（式としても使える）'],
  ['else', 'キーワード', 'でなければ'],
  ['when', 'キーワード', '値や条件で処理を分ける'],
  ['for', 'キーワード', '繰り返し（要素や範囲を in で回す）'],
  ['while', 'キーワード', '条件が成り立つ間繰り返す'],
  ['do', 'キーワード', 'まず1回実行してから繰り返す（do〜while）'],
  ['return', 'キーワード', '値を返して関数を終える'],
  ['break', 'キーワード', '繰り返しを途中で抜ける'],
  ['continue', 'キーワード', '次の繰り返しへ進む'],
  ['try', 'キーワード', '例外が起きるかもしれない処理を試す'],
  ['catch', 'キーワード', '例外が起きたときの処理'],
  ['finally', 'キーワード', '最後に必ず行う処理'],
  ['throw', 'キーワード', '例外を投げる'],
  ['import', 'キーワード', 'ライブラリを読み込む'],
  ['package', 'キーワード', 'パッケージの宣言'],
  ['as', 'キーワード', '型変換（キャスト）に使う'],
  ['is', 'キーワード', '型を調べる（x is String）'],
  ['in', 'キーワード', '含まれているか／for の繰り返し範囲'],
  ['null', 'キーワード', '値がないことを表す'],
  ['true', 'キーワード', '真（Boolean の値）'],
  ['false', 'キーワード', '偽（Boolean の値）'],
  ['this', 'キーワード', 'このインスタンス自身'],
  ['super', 'キーワード', '親クラス'],
  ['by', 'キーワード', '委譲（値の読み書きを任せる）'],
  ['lazy', 'キーワード', '初めて使うときに初期化する（by lazy）'],
  ['lateinit', 'キーワード', '後から初期化する var につける'],
  ['vararg', 'キーワード', '個数が変わる引数'],
  ['override', 'キーワード', '親クラスの関数・プロパティの上書き'],
  ['open', 'キーワード', '継承・上書きを許可する'],
  ['final', 'キーワード', '上書きを禁止する'],
  ['abstract', 'キーワード', '抽象クラス・抽象関数'],
  ['private', 'キーワード', '外から見せない'],
  ['protected', 'キーワード', '子クラスまで見せる'],
  ['public', 'キーワード', 'どこからでも見せる（既定）'],
  ['internal', 'キーワード', '同じモジュール内だけ見せる'],
  ['sealed', 'キーワード', '継承先を制限したクラス'],
  ['suspend', 'キーワード', '中断できる関数（コルーチン）'],
  ['init', 'キーワード', '初期化ブロック'],
  ['constructor', 'キーワード', 'コンストラクタの宣言'],
  ['typealias', 'キーワード', '型に別名を付ける'],
  ['out', 'キーワード', '型パラメータの共変の指定'],
  ['reified', 'キーワード', '型引数を実行時に使えるようにする'],
  ['operator', 'キーワード', '演算子の上書き'],
  ['infix', 'キーワード', '中置関数の指定'],
  ['tailrec', 'キーワード', '末尾再帰の最適化'],
  ['const', 'キーワード', 'コンパイル時定数（const val）'],
  ['enum', 'キーワード', '列挙クラス（enum class）'],
  ['get', 'キーワード', 'プロパティの読み取り処理'],
  ['set', 'キーワード', 'プロパティの書き込み処理'],
  /* ---- 型 ---- */
  ['Int', '型', '整数の型'],
  ['Long', '型', '大きい整数の型'],
  ['Short', '型', '小さい整数の型'],
  ['Byte', '型', 'とても小さい整数の型（1バイト）'],
  ['Double', '型', '小数の型（倍精度）'],
  ['Float', '型', '小数の型（単精度）'],
  ['Boolean', '型', '真偽値の型（true／false）'],
  ['Char', '型', '文字の型（1文字）'],
  ['String', '型', '文字列の型'],
  ['Unit', '型', '戻り値がないことを表す型'],
  ['Any', '型', 'すべての型の親'],
  ['Nothing', '型', '値が決して返らないことを表す型'],
  ['Array', '型', '配列（要素の型を指定する）'],
  ['IntArray', '型', '整数の配列'],
  ['LongArray', '型', '大きい整数の配列'],
  ['DoubleArray', '型', '小数の配列'],
  ['BooleanArray', '型', '真偽値の配列'],
  ['List', '型', '変更できないリスト'],
  ['MutableList', '型', '変更できるリスト'],
  ['Set', '型', '変更できない集合（重複なし）'],
  ['MutableSet', '型', '変更できる集合（重複なし）'],
  ['Map', '型', '変更できないマップ（キーと値）'],
  ['MutableMap', '型', '変更できるマップ（キーと値）'],
  ['Pair', '型', '2つの値の組'],
  ['Triple', '型', '3つの値の組'],
  /* ---- よく使う関数・メンバー ---- */
  ['println', '関数', '表示して改行する'],
  ['print', '関数', '表示する（改行しない）'],
  ['readLine', '関数', '入力から1行読み取る（String? を返す）'],
  ['readln', '関数', '入力から1行読み取る（新しい書き方）'],
  ['listOf', '関数', '変更できないリストを作る'],
  ['mutableListOf', '関数', '変更できるリストを作る'],
  ['setOf', '関数', '変更できない集合を作る'],
  ['mutableSetOf', '関数', '変更できる集合を作る'],
  ['mapOf', '関数', '変更できないマップを作る'],
  ['mutableMapOf', '関数', '変更できるマップを作る'],
  ['arrayOf', '関数', '配列を作る'],
  ['intArrayOf', '関数', '整数の配列を作る'],
  ['require', '関数', '条件が成り立たなければ例外を投げる'],
  ['check', '関数', '状態の条件を確認する'],
  ['repeat', '関数', '指定した回数だけ処理を繰り返す'],
  ['length', 'メンバー', '文字列の長さ／配列の要素数'],
  ['size', 'メンバー', 'コレクションの要素数'],
  ['indices', 'メンバー', '添字の範囲（0 until size）'],
  ['uppercase', 'メンバー', '大文字に変換した文字列を返す'],
  ['lowercase', 'メンバー', '小文字に変換した文字列を返す'],
  ['contains', 'メンバー', '含んでいるか調べる'],
  ['split', 'メンバー', '区切り文字で分割する'],
  ['replace', 'メンバー', '置き換えた文字列を返す'],
  ['trim', 'メンバー', '前後の空白を取り除く'],
  ['toInt', 'メンバー', '整数に変換する'],
  ['toIntOrNull', 'メンバー', '整数に変換する（できなければ null）'],
  ['toDouble', 'メンバー', '小数に変換する'],
  ['toDoubleOrNull', 'メンバー', '小数に変換する（できなければ null）'],
  ['toString', 'メンバー', '文字列に変換する'],
  ['sum', 'メンバー', '合計を返す'],
  ['average', 'メンバー', '平均を返す'],
  ['count', 'メンバー', '要素数を返す'],
  ['maxOrNull', 'メンバー', '最大値を返す（空なら null）'],
  ['minOrNull', 'メンバー', '最小値を返す（空なら null）'],
  ['first', 'メンバー', '最初の要素を返す'],
  ['last', 'メンバー', '最後の要素を返す'],
  ['filter', 'メンバー', '条件に合う要素だけを残す'],
  ['map', 'メンバー', '各要素を変換したリストを作る'],
  ['forEach', 'メンバー', '各要素に処理をする'],
  ['sorted', 'メンバー', '並べ替えたリストを返す'],
  ['sortedDescending', 'メンバー', '大きい順に並べ替えたリストを返す'],
  ['reversed', 'メンバー', '逆順のリストを返す'],
  ['add', 'メンバー', '要素を追加する'],
  ['remove', 'メンバー', '要素を取り除く'],
  ['get', 'メンバー', '要素を取り出す'],
  ['keys', 'メンバー', 'マップのキーの集まり'],
  ['values', 'メンバー', 'マップの値の集まり'],
  ['entries', 'メンバー', 'マップのキーと値の組の集まり'],
  ['copy', 'メンバー', 'データクラスの複製を作る（一部変更もできる）'],
  ['until', '中置関数', '終わりを含まない範囲（0 until 10）'],
  ['downTo', '中置関数', '減っていく範囲（10 downTo 1）'],
  ['step', '中置関数', '範囲の間隔（1..10 step 2）']
];

(function () {
  var listEl = document.getElementById('completionList');
  var btn = document.getElementById('btnKtCompletion');
  if (!listEl || !btn) return;
  var current = [], sel = 0, suppress = false;
  /* 補助表示の設定は他モードと共通のキーで、押すたびに読み直す */
  function enabledNow() {
    try { return localStorage.getItem('pychecker_completion') !== 'off'; } catch (e) { return true; }
  }
  function renderBtn() { btn.textContent = '補助表示：' + (enabledNow() ? 'ON' : 'OFF'); }
  function hide() { current = []; if (window.__gengoMode === 'kotlin') { listEl.style.display = 'none'; listEl.innerHTML = ''; } }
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
    var p = prefix.toLowerCase(), out = [];
    for (var i = 0; i < GENGO_KT_COMPLETION_DATA.length; i++) {
      var w = GENGO_KT_COMPLETION_DATA[i][0];
      if (w.toLowerCase().indexOf(p) === 0 && w.toLowerCase() !== p) out.push(GENGO_KT_COMPLETION_DATA[i]);
    }
    out.sort(function (a, b) { var x = a[0].toLowerCase(), y = b[0].toLowerCase(); return x < y ? -1 : (x > y ? 1 : 0); });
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
  function refresh() {
    if (window.__gengoMode !== 'kotlin') return;
    if (!enabledNow()) { hide(); return; }
    if (suppress) { suppress = false; hide(); return; }
    var cw = currentWord();
    if (!cw) { hide(); return; }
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
  editor.addEventListener('blur', function () { setTimeout(function () { if (window.__gengoMode === 'kotlin') hide(); }, 150); });
  editor.addEventListener('keydown', function (e) {
    if (window.__gengoMode !== 'kotlin' || !enabledNow() || !isShown()) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, current.length - 1); markSel(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); markSel(); }
    else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); confirm(current[sel]); }
    else if (e.key === 'Escape') { e.preventDefault(); hide(); }
  });
  btn.addEventListener('click', function () {
    try { localStorage.setItem('pychecker_completion', enabledNow() ? 'off' : 'on'); } catch (e) {}
    renderBtn();
    if (!enabledNow()) hide(); else refresh();
  });
  renderBtn();
})();

/* ================================================================
   K-6. サンプル集（このツール用に新しく書いた短いオリジナルコード。
   基礎から段階的に進む並びにしてあります。全サンプルとも、
   自前チェックで指摘・情報がゼロになることを確認済みです）
   ================================================================ */
var GENGO_KT_SAMPLES = [
  { name: 'あいさつを表示', code:
'fun main() {\n    println("こんにちは、Kotlin！")\n    println("プログラムの勉強をはじめます。")\n}\n' },
  { name: 'val と var', code:
'fun main() {\n    val name = "さくら"   // val は変更できない\n    var score = 80        // var は変更できる\n\n    score = score + 15\n\n    println(name + "さんの点数は " + score + " 点です")\n}\n' },
  { name: '型と計算', code:
'fun main() {\n    val price: Int = 120        // 整数の型 Int\n    val rate: Double = 1.5      // 小数の型 Double\n    val count = 3               // 型は値から推測される\n\n    val total = price * count * rate\n    println("合計は " + total + " 円です")\n    println("整数にすると " + total.toInt() + " 円です")\n}\n' },
  { name: '文字列テンプレート', code:
'fun main() {\n    val name = "あかり"\n    val age = 16\n\n    // 文字列の中に $名前 や ${式} で値を埋め込める\n    println("$name さんは $age 歳です")\n    println("来年は ${age + 1} 歳です")\n}\n' },
  { name: 'if式', code:
'fun main() {\n    val score = 72\n\n    // if は「式」としても使え、結果を変数に入れられる\n    val result = if (score >= 60) {\n        "合格"\n    } else {\n        "不合格"\n    }\n\n    println("結果は " + result + " です")\n}\n' },
  { name: 'when式', code:
'fun main() {\n    val score = 85\n\n    val rank = when (score) {\n        in 90..100 -> "A"\n        in 80..89 -> "B"\n        in 60..79 -> "C"\n        else -> "D"\n    }\n\n    println("評価は " + rank + " です")\n}\n' },
  { name: 'for と範囲', code:
'fun main() {\n    for (i in 1..5) {\n        print("$i ")\n    }\n    println()\n\n    for (i in 10 downTo 1 step 3) {\n        print("$i ")\n    }\n    println()\n}\n' },
  { name: 'while ループ', code:
'fun main() {\n    var count = 3\n\n    while (count > 0) {\n        println("あと " + count + " 回")\n        count--\n    }\n    println("スタート！")\n}\n' },
  { name: '関数を作る', code:
'// 2つの整数を足して返す関数\nfun add(a: Int, b: Int): Int {\n    return a + b\n}\n\nfun main() {\n    val answer = add(15, 37)\n    println("答えは " + answer + " です")\n}\n' },
  { name: 'デフォルト引数と名前付き引数', code:
'// 引数には「省略したときの値（デフォルト値）」を付けられる\nfun greet(name: String = "ゲスト", message: String = "こんにちは") {\n    println(message + "、" + name + "さん")\n}\n\nfun main() {\n    greet()\n    greet("ゆき")\n    greet(name = "りん", message = "おはよう")  // 名前付き引数\n}\n' },
  { name: 'リスト', code:
'fun main() {\n    val fruits = mutableListOf("りんご", "みかん")\n    fruits.add("ぶどう")\n\n    println("果物は " + fruits.size + " 種類です")\n    for (fruit in fruits) {\n        println(fruit)\n    }\n}\n' },
  { name: 'マップ', code:
'fun main() {\n    val prices = mapOf("りんご" to 150, "みかん" to 80, "ぶどう" to 300)\n\n    for ((name, price) in prices) {\n        println(name + " は " + price + " 円")\n    }\n    println("りんごは " + prices["りんご"] + " 円です")\n}\n' },
  { name: '配列と合計・平均', code:
'fun main() {\n    val scores = intArrayOf(70, 85, 90, 65, 100)\n\n    println("人数は " + scores.size + " 人")\n    println("合計は " + scores.sum() + " 点")\n    println("平均は " + scores.average() + " 点")\n    println("最高は " + scores.maxOrNull() + " 点")\n}\n' },
  { name: 'クラス', code:
'// 人を表すクラス（名前と年齢を持つ）\nclass Person(val name: String, var age: Int) {\n    fun introduce() {\n        println("私は " + name + "、" + age + " 歳です")\n    }\n}\n\nfun main() {\n    val person = Person("さくら", 16)\n    person.introduce()\n    person.age = 17\n    person.introduce()\n}\n' },
  { name: 'data class', code:
'// データクラス：toString・equals・copy が自動で用意される\ndata class Point(val x: Int, val y: Int)\n\nfun main() {\n    val p1 = Point(3, 5)\n    val p2 = p1.copy(x = 10)   // x だけ変えた複製\n\n    println(p1)\n    println(p2)\n    println("同じ場所？ " + (p1 == p2))\n}\n' },
  { name: 'null安全', code:
'fun main() {\n    val text: String? = null   // 型の後ろの ? は「null かもしれない」\n\n    // ?. は「null でなければ」を安全にたどる書き方\n    println("長さは " + text?.length)\n\n    // ?: は「null なら代わりにこの値」という書き方（エルビス演算子）\n    val name: String? = null\n    val display = name ?: "名前なし"\n    println(display)\n}\n' },
  { name: '例外', code:
'fun main() {\n    val inputs = listOf("42", "abc", "7")\n\n    for (input in inputs) {\n        try {\n            val number = input.toInt()\n            println(input + " は数値で、2倍は " + (number * 2) + " です")\n        } catch (e: NumberFormatException) {\n            println(input + " は数値に変換できません")\n        }\n    }\n}\n' },
  { name: '文字列の操作', code:
'fun main() {\n    val text = "Hello, Kotlin World"\n\n    println("長さは " + text.length + " 文字")\n    println("大文字にすると " + text.uppercase())\n    println("Kotlin を含む？ " + text.contains("Kotlin"))\n\n    val words = text.split(" ")\n    println("単語は " + words.size + " 個です")\n}\n' },
  { name: 'ラムダと filter・map', code:
'fun main() {\n    val numbers = listOf(1, 2, 3, 4, 5, 6)\n\n    // { } の中の短い処理（ラムダ）を渡して、絞り込みや変換ができる\n    val evens = numbers.filter { it % 2 == 0 }\n    val doubled = numbers.map { it * 2 }\n\n    println("偶数は " + evens)\n    println("2倍は " + doubled)\n}\n' },
  { name: '成績判定（総合）', code:
'// 点数から評価の文字を返す関数\nfun rankOf(score: Int): String {\n    return when (score) {\n        in 90..100 -> "A"\n        in 80..89 -> "B"\n        in 60..79 -> "C"\n        else -> "D"\n    }\n}\n\nfun main() {\n    val scores = listOf(95, 72, 58, 84)\n\n    for (score in scores) {\n        println(score.toString() + " 点は " + rankOf(score) + " 評価です")\n    }\n}\n' }
];

/* ================================================================
   B-1. バイナリエディタ
   ファイルをバイト列として開き、16進ダンプで表示・編集します。
   ・表示はページ分け（1ページ＝「⚙ 設定」の表示行数×16バイト。大きなファイルでも固まらない）
   ・編集（書き換え・挿入・削除）は作業用コピーに対して行い、
     「保存」でダウンロードするまで元のファイルは変わりません
   ・変更したバイトは元の内容と比べて色を付けます
   ================================================================ */
var GENGO_BIN_MAX = 16 * 1024 * 1024;   // 開ける大きさの上限（16MB）
var GENGO_BIN_PAGE_SIZE = 512;          // 1ページに表示するバイト数（初期値。⚙ 設定の「バイナリの表示行数」×16 で変わります）
var gengoBinData = null;   // 作業中のバイト列（Uint8Array）
var gengoBinOrig = null;   // 開いたときのバイト列（変更箇所の判定用）
var gengoBinName = '';     // ファイル名（保存時の名前にも使う）
var gengoBinSel = -1;      // 選択中のバイト位置（-1は未選択）
var gengoBinPage = 0;      // 表示中のページ番号
var gengoBinHits = [];     // 検索のヒット位置の一覧
var gengoBinHitPos = -1;   // 検索ヒットの現在位置

function gengoBinHex(n, w) {
  var s = n.toString(16).toUpperCase();
  while (s.length < w) s = '0' + s;
  return s;
}

/* ファイルを読み込んだときの入口（ファイル選択・ドラッグ＆ドロップ・
   テストから共通で使います）。bytes は Uint8Array です */
function gengoBinLoadBytes(name, bytes) {
  if (bytes.length > GENGO_BIN_MAX) {
    document.getElementById('binStatus').textContent =
      '⚠ ' + name + ' は ' + bytes.length + ' バイトで、上限（16MB）を超えているため開けません。';
    return false;
  }
  gengoBinName = name || 'noname.bin';
  gengoBinOrig = new Uint8Array(bytes);
  gengoBinData = new Uint8Array(bytes);
  gengoBinSel = gengoBinData.length ? 0 : -1;
  gengoBinPage = 0;
  gengoBinHits = []; gengoBinHitPos = -1;
  document.getElementById('binSearchInfo').textContent = '';
  gengoBinRenderAll();
  return true;
}

/* 変更したバイトの数を数えます（元の長さとの差も含む） */
function gengoBinChangedCount() {
  if (!gengoBinData || !gengoBinOrig) return 0;
  var n = Math.abs(gengoBinData.length - gengoBinOrig.length);
  var min = Math.min(gengoBinData.length, gengoBinOrig.length);
  for (var i = 0; i < min; i++) if (gengoBinData[i] !== gengoBinOrig[i]) n++;
  return n;
}

/* 指定位置が「変更済み」かどうか */
function gengoBinIsChanged(i) {
  if (!gengoBinOrig || i >= gengoBinOrig.length) return true;
  return gengoBinData[i] !== gengoBinOrig[i];
}

/* ダンプの16進エリアの「1セル分」の HTML を作ります（Ver.20261128-06）。
   見出し行の「00」〜「0F」も、データ行のバイトも、行の後ろの空きセルも、
   すべてこの関数で <span class="bin-byte"> にして作ります。
   以前は見出しだけ素の <span>（パディングなし）で作っていたため、
   データ行のセル（左右1pxのパディング付き）と1列ごとに2pxずつずれが
   たまって、右へ行くほど見出しと列がずれていました。組み立てを1本化し、
   セルの幅がどこでも同じになることで、桁が必ずそろう構造にしています。
   text が null のときは空きセル（空白2文字、クラス bin-blank、
   data-off は付けないのでクリック対象になりません）。
   extraCls は ' chg' や ' sel'、dataOff はデータ行の位置（クリック用）です */
function gengoBinCellHtml(text, extraCls, dataOff) {
  if (text === null) return '<span class="bin-byte bin-blank">  </span> ';
  var h = '<span class="bin-byte' + (extraCls || '') + '"';
  if (dataOff !== null && dataOff !== undefined) h += ' data-off="' + dataOff + '"';
  return h + '>' + text + '</span> ';
}

/* ダンプの「1行分」の HTML を組み立てます（Ver.20261128-06）。
   見出し行もデータ行も、この関数でまったく同じ組み立てにします：
   オフセット欄（.bin-off、8桁）＋空白2つ＋16セル＋空白＋文字欄（.bin-ascii）。
   offLabel は、見出し行では 'ADDRESS '（ADDRESS は7文字なので、
   オフセット欄の幅＝8桁に合わせて末尾に空白を1つ入れて8文字にします）、
   データ行では8桁の16進数です。
   ascii は文字欄の中身で、エスケープ済みの文字列を渡します */
function gengoBinLineHtml(offLabel, cells, ascii) {
  var h = '<span class="bin-off">' + offLabel + '</span>  ';
  for (var i = 0; i < 16; i++) h += cells[i];
  return h + ' <span class="bin-ascii">' + ascii + '</span>';
}

/* ダンプの列見出し（固定ヘッダー）を作ります（Ver.20261128-05、組み立て統一は -06）。
   バイナリエディタの定番（Stirling風）の形で、左に「ADDRESS」、
   16進列に「00 01 … 0F」、文字欄に「0123456789ABCDEF」を置きます。
   .bin-head は position: sticky で、スクロールしても上に残ります */
function gengoBinHeaderHtml() {
  var cells = [];
  for (var i = 0; i < 16; i++) cells.push(gengoBinCellHtml(gengoBinHex(i, 2), '', null));
  return '<div class="bin-head">' + gengoBinLineHtml('ADDRESS ', cells, '0123456789ABCDEF') + '</div>\n';
}

/* ダンプ（16進＋ASCII）を表示中のページ分だけ描きます */
function gengoBinRenderDump() {
  var dump = document.getElementById('binDump');
  if (!gengoBinData) {
    dump.textContent = 'まだファイルを開いていません。「📂 ファイルを開く」か、この画面へのドラッグ＆ドロップで開けます。';
    return;
  }
  /* ダンプ枠の高さは「⚙ 設定」の表示行数に合わせます（行数が多いときは
     50行分で頭打ちにして、枠の中でスクロールさせます。そのときも
     固定ヘッダーが上部に残ります） */
  var rowsPerPage = GENGO_BIN_PAGE_SIZE / 16;
  var viewRows = Math.min(rowsPerPage, 50);
  dump.style.maxHeight = Math.ceil(viewRows * 23.7) + 76 + 'px';
  var start = gengoBinPage * GENGO_BIN_PAGE_SIZE;
  var end = Math.min(gengoBinData.length, start + GENGO_BIN_PAGE_SIZE);
  var html = gengoBinHeaderHtml();
  for (var row = start; row < end; row += 16) {
    /* セルと行の組み立ては見出し行と共通の関数（gengoBinCellHtml／
       gengoBinLineHtml）を使います。データの無い位置も、素の空白ではなく
       同じ幅の空きセル（bin-blank）にして、文字欄の開始位置をそろえます */
    var cells = [];
    var ascii = '';
    for (var i = row; i < row + 16; i++) {
      if (i < end) {
        var b = gengoBinData[i];
        cells.push(gengoBinCellHtml(gengoBinHex(b, 2),
          (gengoBinIsChanged(i) ? ' chg' : '') + (i === gengoBinSel ? ' sel' : ''), i));
        ascii += (b >= 0x20 && b <= 0x7E) ? String.fromCharCode(b) : '·';
      } else {
        cells.push(gengoBinCellHtml(null));
        ascii += ' ';
      }
    }
    html += gengoBinLineHtml(gengoBinHex(row, 8), cells, esc(ascii)) + '\n';
  }
  dump.innerHTML = html || '（0バイトのファイルです）';
  var pages = Math.max(1, Math.ceil(gengoBinData.length / GENGO_BIN_PAGE_SIZE));
  document.getElementById('binPageInfo').textContent =
    (gengoBinPage + 1) + ' / ' + pages + ' ページ（' + gengoBinHex(start, 4) + ' 〜 ' + gengoBinHex(Math.max(start, end - 1), 4) + '）';
}

/* ファイル情報・選択位置・変更数を表示します */
function gengoBinRenderStatus() {
  var st = document.getElementById('binStatus');
  if (!gengoBinData) {
    st.textContent = 'ファイルを開くと、名前・サイズ・変更状況がここに出ます。開ける大きさの目安は16MBまでです。';
  } else {
    var txt = '📄 ' + gengoBinName + '（' + gengoBinData.length + ' バイト）';
    var chg = gengoBinChangedCount();
    txt += chg ? '／変更 ' + chg + ' バイト（未保存）' : '／変更なし';
    if (gengoBinSel >= 0 && gengoBinSel < gengoBinData.length) {
      var b = gengoBinData[gengoBinSel];
      txt += '／選択中：位置 ' + gengoBinSel + '（0x' + gengoBinHex(gengoBinSel, 4) + '）＝ 0x' + gengoBinHex(b, 2) +
        '（10進数 ' + b + (b >= 0x20 && b <= 0x7E ? '、文字「' + String.fromCharCode(b) + '」' : '') + '）';
    }
    st.textContent = txt;
  }
  var info = document.getElementById('binSelInfo');
  if (info) {
    info.textContent = (gengoBinSel >= 0)
      ? '選択中：' + gengoBinSel + '（0x' + gengoBinHex(gengoBinSel, 4) + '）'
      : 'バイトをクリックすると選択できます';
  }
}

/* テキストとして読むプレビュー（先頭64KBまで。文字コード切替つき） */
function gengoBinRenderPreview() {
  var pre = document.getElementById('binPreview');
  if (!gengoBinData) { pre.textContent = 'ファイルを開くと、テキストとして読んだ結果がここに出ます。'; return; }
  var enc = document.getElementById('binPreviewEnc').value;
  var part = gengoBinData.subarray(0, Math.min(gengoBinData.length, 65536));
  var text;
  try {
    text = new TextDecoder(enc === 'sjis' ? 'shift_jis' : 'utf-8').decode(part);
  } catch (e) {
    text = '（このブラウザでは、その文字コードで読めませんでした）';
  }
  /* 制御文字（改行・タブ以外）は「·」にして見やすくする */
  text = text.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '·');
  if (gengoBinData.length > part.length) text += '\n…（先頭64KBだけを表示しています）';
  pre.textContent = text;
}

function gengoBinRenderAll() {
  gengoBinRenderDump();
  gengoBinRenderStatus();
  gengoBinRenderPreview();
}

/* 指定位置が見えるページへ移動して選択します */
function gengoBinGotoOffset(off) {
  if (!gengoBinData || off < 0 || off >= gengoBinData.length) return;
  gengoBinSel = off;
  gengoBinPage = Math.floor(off / GENGO_BIN_PAGE_SIZE);
  gengoBinRenderDump();
  gengoBinRenderStatus();
  var el = document.querySelector('#binDump .bin-byte.sel');
  if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
}

/* バイトの書き換え・挿入・削除（保存するまで実ファイルは変わりません） */
function gengoBinSetByte(off, val) {
  if (!gengoBinData || off < 0 || off >= gengoBinData.length) return false;
  gengoBinData[off] = val & 0xFF;
  gengoBinRenderDump(); gengoBinRenderStatus(); gengoBinRenderPreview();
  return true;
}
function gengoBinInsertByte(off) {
  if (!gengoBinData || off < 0 || off > gengoBinData.length) return false;
  var next = new Uint8Array(gengoBinData.length + 1);
  next.set(gengoBinData.subarray(0, off), 0);
  next[off] = 0;
  next.set(gengoBinData.subarray(off), off + 1);
  gengoBinData = next;
  gengoBinSel = off;
  gengoBinRenderAll();
  return true;
}
function gengoBinDeleteByte(off) {
  if (!gengoBinData || off < 0 || off >= gengoBinData.length) return false;
  var next = new Uint8Array(gengoBinData.length - 1);
  next.set(gengoBinData.subarray(0, off), 0);
  next.set(gengoBinData.subarray(off + 1), off);
  gengoBinData = next;
  if (gengoBinSel >= gengoBinData.length) gengoBinSel = gengoBinData.length - 1;
  gengoBinRenderAll();
  return true;
}

/* バイト列のパターン検索（ヒット位置の一覧を返します） */
function gengoBinFindBytes(pattern, cap) {
  var hits = [];
  if (!gengoBinData || !pattern.length || pattern.length > gengoBinData.length) return hits;
  var limit = cap || 2000;
  var first = pattern[0];
  for (var i = 0; i + pattern.length <= gengoBinData.length && hits.length < limit; i++) {
    if (gengoBinData[i] !== first) continue;
    var ok = true;
    for (var j = 1; j < pattern.length; j++) {
      if (gengoBinData[i + j] !== pattern[j]) { ok = false; break; }
    }
    if (ok) hits.push(i);
  }
  return hits;
}

/* テキスト検索：UTF-8 はバイト列化して検索。Shift_JIS は文字列として
   読んでから探し、文字位置→バイト位置の対応表で変換します */
function gengoBinFindText(text, enc) {
  if (!gengoBinData || !text) return [];
  if (enc !== 'sjis') {
    return gengoBinFindBytes(new TextEncoder().encode(text));
  }
  var decoded;
  try { decoded = new TextDecoder('shift_jis').decode(gengoBinData); }
  catch (e) { return []; }
  /* バイト位置→文字位置の対応を、Shift_JIS のバイト長で歩いて作る */
  var charToByte = [];
  var pos = 0;
  while (pos < gengoBinData.length && charToByte.length <= decoded.length) {
    charToByte.push(pos);
    var b = gengoBinData[pos];
    var len = 1;
    if ((b >= 0x81 && b <= 0x9F) || (b >= 0xE0 && b <= 0xFC)) len = 2;
    pos += len;
  }
  var hits = [], idx = 0;
  while (hits.length < 2000) {
    var found = decoded.indexOf(text, idx);
    if (found < 0) break;
    if (found < charToByte.length) hits.push(charToByte[found]);
    idx = found + 1;
  }
  return hits;
}

/* 編集結果をダウンロード保存します（元のファイル名のまま） */
function gengoBinSave() {
  if (!gengoBinData) return;
  var blob = new Blob([gengoBinData], { type: 'application/octet-stream' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url; a.download = gengoBinName || 'edited.bin';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 2000);
}

/* ファイルを開く処理（input の change とドロップから使います） */
function gengoBinOpenFile(file) {
  if (!file) return;
  file.arrayBuffer().then(function (buf) {
    gengoBinLoadBytes(file.name, new Uint8Array(buf));
  }).catch(function () {
    document.getElementById('binStatus').textContent = '⚠ ファイルを読めませんでした。';
  });
}

/* ================================================================
   T-1. テキストエディタ（バイナリエディタと対になる、ファイル
   編集の面）。メモ帳の上位互換くらいの素直な作りです。
   ・開く：UTF-8／Shift_JIS を切り替えてデコードできる
     （開いたときのバイト列を覚えておくので、文字コードを
     切り替えると読み直せます。編集した後は確認してから読み直し）
   ・保存：ダウンロードで保存します（文字コードは UTF-8 です。
     ブラウザ標準の機能では Shift_JIS への変換保存ができないため）
   ・文字数・行数の表示、検索、置換（すべて置換）
   ・内容は専用キー pychecker_texteditor に自動保存します
     （言語モードのタブとは混ざりません）
   ================================================================ */
var GENGO_TXT_KEY = 'pychecker_texteditor';
var gengoTxtBytes = null;    // 開いたときのバイト列（読み直し用）
var gengoTxtName = '';       // ファイル名（保存時の名前にも使う）
var gengoTxtDecoded = '';    // 最後にデコードした内容（編集有無の判定用）

function gengoTxtEditor() { return document.getElementById('txtEditor'); }

/* バイト列を、指定の文字コードで文字列に直します */
function gengoTxtDecode(bytes, enc) {
  try {
    return new TextDecoder(enc === 'sjis' ? 'shift_jis' : 'utf-8').decode(bytes);
  } catch (e) {
    return '';
  }
}

/* ファイルを読み込んだときの入口（ファイル選択・ドロップ・テスト共通）。
   bytes は Uint8Array、enc は 'utf8' か 'sjis' です */
function gengoTxtLoadBytes(name, bytes, enc) {
  gengoTxtName = name || 'memo.txt';
  gengoTxtBytes = new Uint8Array(bytes);
  var sel = document.getElementById('txtEnc');
  if (enc && sel) sel.value = enc;
  gengoTxtEnc = sel ? sel.value : (enc || 'utf8');
  gengoTxtDecoded = gengoTxtDecode(gengoTxtBytes, sel ? sel.value : 'utf8');
  gengoTxtEditor().value = gengoTxtDecoded;
  gengoTxtUpdateStats();
  gengoTxtSaveState();
  return true;
}

/* テキスト編集欄の行番号の帯（Ver.20261128-14で追加）。
   コード側の行番号欄（#gutter）と同じ流儀で、行数ぶんの番号を
   並べます。行数が変わったときだけ中身を作り直し（入力のたびに
   作り直すと重いため）、スクロール位置は本文に合わせて写します。
   巨大なログでも固まらないよう、上限は 20000 行にしています。
   【Ver.20261128-15 の注意】帯がスクロールできるのは、外側の枠
   （.txt-editor-wrap）に決まった高さ（⚙設定の表示行数ぶん）があり、
   帯が枠に収まっているときだけです。枠の高さを外すと帯が中身ぶんに
   伸びて scrollTop が動かなくなり、番号が本文に付いてこなくなります
   （-14 の不具合）。
   あわせて本文の折り返しを切ってある（wrap="off"）ので、長い行でも
   1論理行＝1行の高さでそろいます。 */
var GENGO_TXT_GUTTER_MAX = 20000;
function gengoTxtGutterRender() {
  var ta = gengoTxtEditor();
  var g = document.getElementById('txtGutter');
  if (!ta || !g) return;
  var n = ta.value === '' ? 1 : ta.value.split('\n').length;
  if (n > GENGO_TXT_GUTTER_MAX) n = GENGO_TXT_GUTTER_MAX;
  if (g._gengoLineCount !== n) {
    var parts = [];
    for (var i = 1; i <= n; i++) parts.push('<span>' + i + '</span>');
    g.innerHTML = parts.join('\n');
    g._gengoLineCount = n;
  }
  gengoTxtGutterSync();
}
/* 帯のスクロール位置を本文に合わせます（本文のスクロールで呼ばれます）。
   コード側の syncScroll と同じく、本文に横スクロールバーが出ている
   ときは、その高さぶん帯の下パディングを増やして、スクロールできる
   量（一番下の位置）を本文とそろえます（Ver.20261128-15） */
function gengoTxtGutterSync() {
  var ta = gengoTxtEditor();
  var g = document.getElementById('txtGutter');
  if (!ta || !g) return;
  var extra = Math.max(0, ta.offsetHeight - ta.clientHeight);
  g.style.paddingBottom = (10 + extra) + 'px';
  g.scrollTop = ta.scrollTop;
}

/* 文字数・行数・ファイル名を表示します */
function gengoTxtUpdateStats() {
  var v = gengoTxtEditor().value;
  var lines = v === '' ? 0 : v.split('\n').length;
  var st = document.getElementById('txtStatus');
  if (st) {
    st.textContent = '📄 ' + (gengoTxtName || '（無題）') +
      '／' + v.length + ' 文字／' + lines + ' 行' +
      '／UTF-8 で ' + new TextEncoder().encode(v).length + ' バイト';
  }
  /* 行番号の帯もここで追随させます（開く・復元・入力・置換・
     文字コード切替・全消しなど、値が変わる経路は全部ここを通ります） */
  if (typeof gengoTxtGutterRender === 'function') gengoTxtGutterRender();
  /* 戻る／進むの履歴にも記録します（Ver.20261128-16。値が変わる
     経路は全部ここを通るので、記録の入口をここに集約しています） */
  gengoTxtHistNote();
}

/* 内容を専用キーへ自動保存します（言語モードのタブとは別） */
function gengoTxtSaveState() {
  try {
    localStorage.setItem(GENGO_TXT_KEY, JSON.stringify({
      name: gengoTxtName, text: gengoTxtEditor().value
    }));
  } catch (e) {}
}

/* ================================================================
   T-1b. テキスト側の履歴（戻る／進む。Ver.20261128-16）
   コード側と同じ作法で、内容の控え（スナップショット）を積みます。
   ・記録の入口は gengoTxtHistNote() です。値が変わる経路は全部
     gengoTxtUpdateStats を通るので、そこから呼んでいます。入力の
     たびに即座に積むと1文字ごとの履歴になってしまうため、
     0.4秒の遅延でまとめ取りします。
   ・開く・置換・文字コード切替などのプログラム変更も、同じ入口を
     通るので履歴に残ります。
   ・「戻る／進む」を押したときは、遅延中の記録を先に確定させて
     から1つ前／次へ移ります。
   ================================================================ */
var gengoTxtHist = { stack: [''], idx: 0 };
var gengoTxtHistTimer = null;
/* ボタンの有効／無効を、履歴の位置に合わせます */
function gengoTxtHistUpdateBtns() {
  var u = document.getElementById('btnTxtUndo');
  var r = document.getElementById('btnTxtRedo');
  if (u) u.disabled = gengoTxtHist.idx <= 0;
  if (r) r.disabled = gengoTxtHist.idx >= gengoTxtHist.stack.length - 1;
}
/* 内容を履歴へ追加します（最新と同じなら何もしません） */
function gengoTxtHistPush(v) {
  if (gengoTxtHist.stack[gengoTxtHist.idx] === v) { gengoTxtHistUpdateBtns(); return; }
  gengoTxtHist.stack = gengoTxtHist.stack.slice(0, gengoTxtHist.idx + 1);
  gengoTxtHist.stack.push(v);
  if (gengoTxtHist.stack.length > 100) gengoTxtHist.stack.shift();
  gengoTxtHist.idx = gengoTxtHist.stack.length - 1;
  gengoTxtHistUpdateBtns();
}
/* 記録の入口：少し待ってから今の内容を積みます（入力のまとめ取り） */
function gengoTxtHistNote() {
  if (typeof gengoTxtHist === 'undefined') return;
  if (gengoTxtHistTimer) clearTimeout(gengoTxtHistTimer);
  gengoTxtHistTimer = setTimeout(function () {
    gengoTxtHistTimer = null;
    gengoTxtHistPush(gengoTxtEditor().value);
  }, 400);
}
/* 遅延中の記録があれば、今すぐ確定させます */
function gengoTxtHistFlush() {
  if (gengoTxtHistTimer) {
    clearTimeout(gengoTxtHistTimer);
    gengoTxtHistTimer = null;
    gengoTxtHistPush(gengoTxtEditor().value);
  }
}
/* 履歴の内容をエディタへ戻し、表示と自動保存を追随させます */
function gengoTxtHistApply() {
  var ta = gengoTxtEditor();
  ta.value = gengoTxtHist.stack[gengoTxtHist.idx];
  gengoTxtUpdateStats();
  gengoTxtSaveState();
  gengoTxtHistUpdateBtns();
  ta.focus();
}
function gengoTxtHistUndo() {
  gengoTxtHistFlush();
  if (gengoTxtHist.idx > 0) { gengoTxtHist.idx--; gengoTxtHistApply(); }
}
function gengoTxtHistRedo() {
  gengoTxtHistFlush();
  if (gengoTxtHist.idx < gengoTxtHist.stack.length - 1) { gengoTxtHist.idx++; gengoTxtHistApply(); }
}
/* 履歴を今の内容だけに初期化します（起動時と「コードを全部消す」用） */
function gengoTxtHistReset() {
  if (gengoTxtHistTimer) { clearTimeout(gengoTxtHistTimer); gengoTxtHistTimer = null; }
  gengoTxtHist.stack = [gengoTxtEditor().value];
  gengoTxtHist.idx = 0;
  gengoTxtHistUpdateBtns();
}

/* 前回の内容を復元します（起動時に1回だけ） */
function gengoTxtRestore() {
  try {
    var raw = localStorage.getItem(GENGO_TXT_KEY);
    if (!raw) return;
    var data = JSON.parse(raw);
    if (data && typeof data.text === 'string') {
      gengoTxtName = data.name || '';
      gengoTxtDecoded = data.text;
      gengoTxtEditor().value = data.text;
      gengoTxtUpdateStats();
    }
  } catch (e) {}
}

/* 次を検索：見つけたら選択状態にして見せます */
function gengoTxtFindNext() {
  var ta = gengoTxtEditor();
  var word = document.getElementById('txtFind').value;
  var info = document.getElementById('txtFindInfo');
  if (!word) { info.textContent = '検索する文字を入れてください。'; return false; }
  var start = (ta.selectionEnd || 0);
  var idx = ta.value.indexOf(word, start);
  if (idx < 0) idx = ta.value.indexOf(word, 0); // 末尾まで行ったら先頭から
  if (idx < 0) { info.textContent = '「' + word + '」は見つかりませんでした。'; return false; }
  ta.focus();
  ta.setSelectionRange(idx, idx + word.length);
  info.textContent = '「' + word + '」が ' + (idx + 1) + ' 文字目にあります。';
  return true;
}

/* すべて置換：置換した件数を返します */
function gengoTxtReplaceAll() {
  var ta = gengoTxtEditor();
  var word = document.getElementById('txtFind').value;
  var repl = document.getElementById('txtReplace').value;
  var info = document.getElementById('txtFindInfo');
  if (!word) { info.textContent = '検索する文字を入れてください。'; return 0; }
  var parts = ta.value.split(word);
  var count = parts.length - 1;
  if (count === 0) { info.textContent = '「' + word + '」は見つかりませんでした。'; return 0; }
  ta.value = parts.join(repl);
  info.textContent = count + ' 件を置換しました。';
  gengoTxtUpdateStats();
  gengoTxtSaveState();
  return count;
}

/* ダウンロード保存（UTF-8）します */
function gengoTxtSave() {
  var name = (gengoTxtName || 'memo.txt').replace(/[\\/:*?"<>|]/g, '_');
  var blob = new Blob([gengoTxtEditor().value], { type: 'text/plain;charset=utf-8' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 2000);
}

/* ファイルを開く処理（input の change とドロップから使います） */
function gengoTxtOpenFile(file) {
  if (!file) return;
  file.arrayBuffer().then(function (buf) {
    var sel = document.getElementById('txtEnc');
    gengoTxtLoadBytes(file.name, new Uint8Array(buf), sel ? sel.value : 'utf8');
  }).catch(function () {
    document.getElementById('txtStatus').textContent = '⚠ ファイルを読めませんでした。';
  });
}

/* ================================================================
   E-1. 絵文字・顔文字パレット
   タイトルバーの「😊 絵文字」ボタンから開きます（全モード共通）。
   クリックすると、今開いているエディタのカーソル位置に挿入します。
   バイナリモードだけは挿入先が無いので、クリップボードへコピー
   します。データは [文字, 名前] の組で、名前で検索もできます。
   パレットの DOM は開くときに作るので、普段は重くなりません。
   ================================================================ */
var GENGO_EMOJI_CATS = [
  { name: '顔', items: [
    ['😀','にっこり'],['😁','にやり'],['😂','泣き笑い'],['🤣','大笑い'],['😊','ほほえみ'],
    ['😍','ハートの目'],['😘','投げキス'],['😎','サングラス'],['🤔','考え中'],['😴','眠い'],
    ['🥱','あくび'],['😷','マスク'],['🤒','熱がある'],['🤕','けが'],['😭','号泣'],
    ['😱','恐怖'],['😳','赤面'],['🥺','おねだり'],['😏','得意げ'],['😌','安心'],
    ['🙂','微笑み'],['🙃','さかさま'],['😉','ウインク'],['😋','おいしい'],['😛','あっかんべー'],
    ['🤪','ふざけた顔'],['😇','天使'],['🥰','幸せ'],['😅','冷や汗の笑い'],['😆','爆笑'],
    ['😄','笑顔'],['😃','笑顔（口を開けて）'],['😬','しかめっ面'],['😑','無表情'],['😐','真顔'],
    ['😶','無言'],['😒','不満'],['🙄','あきれ'],['😔','しょんぼり'],['😟','心配'],
    ['😕','困惑'],['☹️','しかめ面'],['😣','我慢'],['😖','混乱'],['😫','疲れた'],
    ['😩','ぐったり'],['🥹','感動の涙'],['😢','泣き'],['😥','残念'],['😰','不安の汗'],
    ['😓','冷や汗'],['😨','恐れ'],['😧','驚き'],['😦','あんぐり'],['😲','びっくり'],
    ['🤯','頭が爆発'],['🤗','ハグ'],['🤫','秘密'],['🤭','口を押さえる'],['🫣','ちら見'],
    ['😈','小悪魔'],['👿','悪魔'],['💀','どくろ'],['👻','おばけ'],['👽','宇宙人'],
    ['🤖','ロボット'],['🎃','かぼちゃおばけ']
  ] },
  { name: '手と体', items: [
    ['👍','いいね'],['👎','よくない'],['👏','拍手'],['🙏','お願い・感謝'],['👋','手を振る'],
    ['✋','手（ストップ）'],['🖐️','手のひら'],['👌','OK'],['✌️','ピース'],['🤞','幸運を祈る'],
    ['🤟','愛してる（手）'],['🤙','電話の手'],['👈','左を指す'],['👉','右を指す'],['👆','上を指す'],
    ['👇','下を指す'],['☝️','一番・注目'],['✊','グー・拳'],['👊','パンチ'],['🤛','左向きの拳'],
    ['🤜','右向きの拳'],['💪','力こぶ'],['👀','目'],['👂','耳'],['👃','鼻'],
    ['🧠','脳'],['🫀','心臓'],['🦷','歯'],['👅','舌'],['👄','口'],
    ['🙌','万歳'],['👐','両手を開く'],['🤲','掌を上へ'],['🤝','握手'],['✍️','書く手']
  ] },
  { name: '自然と動物', items: [
    ['☀️','晴れ'],['🌧️','雨'],['⛈️','雷雨'],['❄️','雪'],['⛄','雪だるま'],
    ['🌈','虹'],['⭐','星'],['🌟','輝く星'],['🌙','月'],['🌕','満月'],
    ['🌸','桜'],['🌷','チューリップ'],['🌻','ひまわり'],['🌹','バラ'],['🍀','四つ葉のクローバー'],
    ['🌲','木'],['🌳','大木'],['🍁','紅葉'],['🍂','落ち葉'],['🔥','炎'],
    ['💧','水滴'],['🌊','波'],['🌍','地球'],['🐱','猫'],['🐶','犬'],
    ['🐰','うさぎ'],['🐻','くま'],['🐼','パンダ'],['🐸','かえる'],['🐵','さる'],
    ['🐷','ぶた'],['🐮','うし'],['🐴','うま'],['🦄','ユニコーン'],['🐝','はち'],
    ['🦋','ちょう'],['🐞','てんとう虫'],['🐢','かめ'],['🐙','たこ'],['🐠','熱帯魚'],
    ['🐳','くじら'],['🐬','いるか'],['🦉','ふくろう'],['🐥','ひよこ'],['🐧','ペンギン'],
    ['🦢','白鳥'],['🌵','サボテン'],['🪴','観葉植物']
  ] },
  { name: '食べ物', items: [
    ['🍎','りんご'],['🍊','みかん'],['🍇','ぶどう'],['🍓','いちご'],['🍑','もも'],
    ['🍉','すいか'],['🍌','バナナ'],['🍞','パン'],['🥐','クロワッサン'],['🍙','おにぎり'],
    ['🍚','ごはん'],['🍜','ラーメン'],['🍣','すし'],['🍤','えび天'],['🍰','ケーキ'],
    ['🎂','誕生日ケーキ'],['🍮','プリン'],['🍦','ソフトクリーム'],['🍩','ドーナツ'],['🍪','クッキー'],
    ['🍫','チョコレート'],['☕','コーヒー'],['🍵','お茶'],['🧃','ジュース'],['🍺','ビール'],
    ['🍶','日本酒'],['🥤','カップドリンク'],['🧋','タピオカ'],['🍟','ポテト'],['🍔','ハンバーガー'],
    ['🍕','ピザ'],['🌭','ホットドッグ']
  ] },
  { name: '物と道具', items: [
    ['💻','パソコン'],['🖥️','デスクトップ'],['⌨️','キーボード'],['🖱️','マウス'],['📱','スマホ'],
    ['📞','電話'],['🔋','電池'],['🔌','プラグ'],['💡','電球'],['🔦','懐中電灯'],
    ['🔧','レンチ'],['🔨','ハンマー'],['⚙️','歯車'],['🧰','工具箱'],['📌','ピン'],
    ['📎','クリップ'],['✂️','はさみ'],['📏','定規'],['📐','三角定規'],['✏️','鉛筆'],
    ['🖊️','ペン'],['📝','メモ'],['📚','本'],['📖','開いた本'],['📁','フォルダ'],
    ['📂','開いたフォルダ'],['🗂️','仕切り'],['📅','カレンダー'],['⏰','目覚まし時計'],['⌚','腕時計'],
    ['🔍','虫眼鏡'],['🔎','虫眼鏡（右向き）'],['📷','カメラ'],['🎥','ビデオカメラ'],['📺','テレビ'],
    ['🎧','ヘッドホン'],['🎤','マイク'],['🎸','ギター'],['🎹','ピアノ'],['🥁','ドラム'],
    ['🎮','ゲーム'],['🕹️','ジョイスティック'],['🎲','サイコロ'],['🧸','ぬいぐるみ'],['🚗','車'],
    ['🚕','タクシー'],['🚌','バス'],['🚃','電車'],['🚲','自転車'],['✈️','飛行機'],
    ['🚀','ロケット'],['🛸','UFO'],['🔑','鍵'],['🔒','錠'],['🔓','開いた錠'],
    ['💰','金袋'],['💴','円（紙幣）'],['💳','カード'],['🧾','レシート'],['✉️','手紙'],
    ['📧','メール'],['📦','荷物'],['🎁','プレゼント'],['🔔','ベル'],['🔕','ベル（消音）']
  ] },
  { name: '仕事と学校', items: [
    ['🏫','学校'],['🏢','ビル'],['🏭','工場'],['🏠','家'],['🏥','病院'],
    ['🏪','コンビニ'],['🧑‍💻','技術者'],['👨‍💻','技術者（男性）'],['👩‍💻','技術者（女性）'],['👨‍🏫','先生（男性）'],
    ['👩‍🏫','先生（女性）'],['👨‍🎓','学生（男性）'],['👩‍🎓','学生（女性）'],['💼','かばん'],['📊','棒グラフ'],
    ['📈','上昇グラフ'],['📉','下降グラフ'],['📋','クリップボード'],['🗓️','カレンダー'],['⏱️','ストップウォッチ'],
    ['⏳','砂時計'],['📡','アンテナ'],['🔬','顕微鏡'],['🔭','望遠鏡'],['🧪','試験管'],
    ['🌡️','温度計'],['⚖️','天秤'],['🩺','聴診器'],['💊','薬'],['💉','注射'],
    ['🦺','安全ベスト'],['⛑️','ヘルメット'],['🥽','ゴーグル'],['🧤','手袋'],['📣','メガホン'],
    ['📢','拡声器'],['🏆','トロフィー'],['🥇','金メダル'],['🎓','卒業帽子'],['📜','巻物'],
    ['🔖','しおり']
  ] },
  { name: '記号とマーク', items: [
    ['❤️','赤いハート'],['🧡','オレンジのハート'],['💛','黄色いハート'],['💚','緑のハート'],['💙','青いハート'],
    ['💜','紫のハート'],['🖤','黒いハート'],['🤍','白いハート'],['💔','失恋'],['💯','100点'],
    ['💢','怒りマーク'],['💥','衝突'],['💦','汗'],['💨','ダッシュ'],['💤','眠り'],
    ['✅','チェック（緑）'],['✔️','チェック'],['❌','バツ'],['❎','バツ（緑）'],['⚠️','警告'],
    ['🚫','禁止'],['⭕','丸'],['🔴','赤丸'],['🔵','青丸'],['🟢','緑丸'],
    ['🟡','黄丸'],['⬆️','上矢印'],['⬇️','下矢印'],['⬅️','左矢印'],['➡️','右矢印'],
    ['↩️','戻る矢印'],['🔄','更新・循環'],['♻️','リサイクル'],['🆗','OKマーク'],['🆕','NEW'],
    ['🆓','FREE'],['🆘','SOS'],['⏸️','一時停止'],['▶️','再生'],['⏹️','停止'],
    ['⏺️','録画'],['🔀','シャッフル'],['🔁','リピート'],['🔊','音量大'],['🔇','消音'],
    ['✨','きらきら'],['🎵','音符'],['🎶','音符（複数）'],['🎼','楽譜'],['❓','はてな'],
    ['❗','ビックリマーク']
  ] },
  { name: '顔文字・定番', kao: true, items: [
    ['(^^)','にっこり'],['(^^♪','音符つき笑顔'],['(＾▽＾)','笑顔'],['(≧▽≦)','大喜び'],['(´∀｀)','にこにこ'],
    ['(・∀・)','にやり'],['(*´▽｀*)','ほわほわ'],['(´▽｀)','ほっと笑顔'],['(⌒▽⌒)','満面の笑み'],['(´ε｀ )','口笛・とぼけ'],
    ['(*´﹃｀*)','よだれ・うっとり'],['( ˘ω˘ )','すやすや・満足'],['(´ω｀)','のんびり'],['(・ω・)','きょとん'],['(´・ω・｀)','しょぼん'],
    ['(｀・ω・´)','シャキーン'],['(´；ω；｀)','泣き'],['(；；)','泣き（簡易）'],['(ＴＴ)','号泣（簡易）'],['(´Д｀)','疲れた・あくび'],
    ['(；´Д｀)','汗だく・困った'],['(ﾟДﾟ)','驚き・怒り'],['Σ(ﾟДﾟ)','衝撃'],['((((；ﾟДﾟ))))','ガクブル'],['(ﾟ∀ﾟ)','興奮'],
    ['m(_ _)m','土下座・お願い'],['(｀･ω･´)ゞ','敬礼'],['(｀Д´)ノ','怒りの抗議'],['( ´ ▽ ` )ﾉ','やっほー'],['ヽ(´▽｀)/','万歳'],
    ['＼(^o^)／','万歳・歓喜'],['(ﾉ´∀｀*)ﾉ','おつかれさま'],['(≧ｍ≦)','ぷぷっ'],['(￣ー￣)ﾆﾔﾘ','にやり'],['(￣▽￣)','にんまり'],
    ['( ´_ゝ｀)','冷笑'],['( ﾟдﾟ)ﾎﾟｶｰﾝ','ぽかーん'],['(´･_･`)','しゅん'],['(´･ω･`)','しょぼん'],['(；ω；)','涙'],
    ['(´；Д；｀)','大泣き'],['(ﾉД`)ｼｸｼｸ','しくしく'],['(≧Д≦)','悔しい・痛い'],['(＞＜)','目をつぶる'],['(´д｀)','やれやれ'],
    ['(－_－)','眠い・無言'],['(=_=)','眠い'],['(￣ρ￣)','よだれ・眠い'],['(￣ー+￣)','キリッ'],['(・_・)','じーっと見る'],
    ['(・o・)','びっくり'],['(・Д・)','ぽかん'],['(゜o゜)','驚き'],['(´ﾟдﾟ｀)','えっ'],['Σ(´∀｀；)','汗つき驚き'],
    ['(；´∀｀)','苦笑い'],['(；´･ω･)','困り汗'],['(´Д｀;)','焦り'],['(((( ;°Д°))))','恐怖'],['(((;´･ω･`)))','震え'],
    ['(´∀｀*)ﾉｼ','手を振る'],['(｀･ω･´)b','グッ'],['(≧∇≦)b','グッド'],['(￣^￣)ゞ','敬礼'],['(｀・д・´)','キリッ'],
    ['( •̀ ω •́ )✧','キリッ（目）'],['( ✧Д✧) ｶｯ!!','目が光る'],['(´⊙ω⊙`)','驚きの目'],['(´･ω･`)?','はてな'],['(´；ω；`)ｳｯ…','涙目'],
    ['( ；∀；)','涙の笑い'],['(つД`)･ﾟ･｡･ﾟﾟ･*:.｡','泣き崩れ'],['ヽ(；▽；)ノ','泣き笑い'],['(´∀｀*)ｳﾌﾌ','うふふ'],['(*´∀｀*)ﾎﾟﾜﾜﾝ','ぽわわん'],
    ['(´Д｀)ﾊｧ…','ため息'],['( ´Д｀)=3','ため息'],['(ﾟДﾟ)ｺﾞﾙｧ!!','怒り'],['( #ﾟДﾟ) ﾂﾝﾂﾝ','怒り'],['(｀Д´)','怒鳴る'],
    ['(╬ﾟдﾟ)','激怒'],['(ﾟдﾟ)','ぽかん'],['(ﾟдﾟ)ｳﾏｰ','おいしい'],['Σ(ﾟдﾟlll)ｶﾞｰﾝ','がーん'],['( ﾟдﾟ)ﾊｯ!','はっ'],
    ['(；ﾟдﾟ)ｺﾞｸﾘ…','ごくり'],['(ﾟ∀ﾟ)ｷﾀｰ!!','キター'],['(ﾟ∀ﾟ)人(ﾟ∀ﾟ)','仲間'],['(´∀｀)∩ ﾜｰｲ','わーい'],['(´∀｀)つ ﾄﾞｿﾞ','どうぞ'],
    ['(´∀｀)ﾉﾞ ﾊﾞｲﾊﾞｲ','バイバイ'],['(ﾉ∀`)ｱﾁｬｰ','あちゃー'],['(つд⊂)ｺﾞｼｺﾞｼ','目をこする'],['(´∀｀)σ)∀`)','ツッコミ'],['(σ´∀｀)σ','それそれ']
  ] }
];
/* ===== 顔文字の大量生成（Ver.20261209-01） =====
   本人の希望「顔文字の種類少なすぎる。100倍くらい増やして」への対応。
   定番の顔文字（上の「顔文字」カテゴリ約95種）に加え、目・口・腕・
   飾りの部品を感情カテゴリごとに組み合わせて自動生成する。
   データを1万件書き並べるのではなく生成式で作るので、ファイルは
   ほとんど大きくならない。生成は決定的（毎回同じ並び）で、重複は除く。
   各カテゴリ最大1100種、9カテゴリで合計約1万種（定番の約100倍）。
   名前にはカテゴリ名と決め台詞を入れるので、検索窓で「喜び」
   「泣き」「わーい」などから探せる */
(function () {
  var ARMS = [['',''],['ヽ(',' )ノ'],['＼(',' )／'],['(',' )ﾉ'],['(ﾉ',')'],['ᕕ(',' )ᕗ'],['٩(',' )۶'],['(ง',')ง'],['〜(',' )〜'],['✿(',' )✿']];
  var CATS = [
    { name: '顔文字・喜び', kw: '喜び 笑顔 うれしい', cap: 1100,
      eyes: [['＾','＾'],['^','^'],['≧','≦'],['´','｀'],['⌒','⌒'],['◕','◕'],['✧','✧'],['>','<'],['˘','˘'],['ᵔ','ᵔ'],['•','•'],['☆','☆'],['◠','◠'],['╹','╹'],['＾▽','＾'],['´∀','｀'],['≧∇','≦'],['⌒▽','⌒'],['◕‿','◕'],['＾ω','＾']],
      mouths: ['▽','∀','ω','▿','◡','‿','∇','ヮ','ᗜ','o','O','▽▽','∀∀','ωω','◕'],
      arms: ARMS, deco: ['','♪','✧','ﾜｰｲ','やったー','うれしい','ｷﾀｰ','☆','♡','✿'] },
    { name: '顔文字・悲しみ', kw: '悲しみ 泣き 涙 しょぼん', cap: 1100,
      eyes: [['´；','；｀'],['；','；'],['T','T'],['´・','・｀'],['；ω','；'],['つ','⊂'],['>','<'],['´','｀'],['；Д','；'],['；∀','；'],['´･','･`'],['；▽','；'],['◕','◕'],['´；Д','；｀'],['ﾉ','`'],['；','ω；'],['´','ω｀'],['；','Д；'],['◞','◟'],['´','`']],
      mouths: ['ω','Д','_','﹏','︵','△','▽','o','ωω','ДД','﹏﹏','_ _','ω;','Д;','﹏;'],
      arms: [['',''],['(ﾉ',')'],['ヽ(',' )ノ'],['(',' )'],['｡ﾟ(',' )ﾟ｡'],['(つ',')'],['〜(',' )〜'],['(',' )ｼｸｼｸ']],
      deco: ['','ｳｯ…','しくしく','涙','しょぼん','ﾟ･｡','…','ｸﾞｽﾝ'] },
    { name: '顔文字・怒り', kw: '怒り 激怒 むかむか', cap: 1100,
      eyes: [['｀','´'],['ﾟД','ﾟ'],['╬','╬'],['#',''],['｀Д','´'],['◣','◢'],['>','<'],['ಠ','ಠ'],['¬','¬'],['｀・','・´'],['ﾟд','ﾟ'],['◕','◕'],['`','´'],['≧','≦'],['｀','｀'],['ﾟ','ﾟ'],['◣_','◢'],['ಠ_','ಠ'],['｀Д','｀'],['#ﾟ','ﾟ']],
      mouths: ['Д','皿','益','▽','∀','ω','口','ДД','皿皿','益益','Д;','皿;','﹏','︵','△'],
      arms: [['',''],['(',' )ノ'],['(╬',')'],['٩(',' )۶'],['(ง',')ง'],['ヽ(',' )ノ'],['(',' )ﾂﾝﾂﾝ'],['💢(',' )']],
      deco: ['','ｺﾞﾙｧ!!','怒','💢','ﾌﾟﾝﾌﾟﾝ','!!','むかー'] },
    { name: '顔文字・驚き', kw: '驚き びっくり 衝撃', cap: 1100,
      eyes: [['ﾟ','ﾟ'],['⊙','⊙'],['◕','◕'],['°','°'],['゜','゜'],['・','・'],['ﾟд','ﾟ'],['´ﾟ','ﾟ｀'],['Σ',''],['◯','◯'],['◎','◎'],['•','•'],['ﾟ∀','ﾟ'],['°Д','°'],['⊙ω','⊙'],['◕Д','◕'],['ﾟ','ﾟ;'],['°','°;'],['・o','・'],['ﾟД','ﾟ']],
      mouths: ['Д','o','O','∀','ω','□','ДД','oo','OO','Д;','o;','﹏','△','▽','ωω'],
      arms: [['',''],['Σ(',' )'],['(((( ',' ))))'],['ヽ(',' )ノ'],['(',' )'],['Σ(ﾟ',')'],['((( ',' )))'],['＼(',' )／']],
      deco: ['','!!','ｶﾞｰﾝ','えっ','ﾊｯ!','ｺﾞｸﾘ…','Σ'] },
    { name: '顔文字・愛情', kw: '愛情 照れ ハート かわいい', cap: 1100,
      eyes: [['♡','♡'],['´','｀'],['◕','◕'],['˘','˘'],['>','<'],['´∀','｀'],['*','*'],['✧','✧'],['◠','◠'],['ᵔ','ᵔ'],['•','•'],['＾','＾'],['´ω','｀'],['◕‿','◕'],['≧','≦'],['⌒','⌒'],['´','｀*'],['♡ω','♡'],['◕','◕✧'],['˘ω','˘']],
      mouths: ['ω','▽','∀','ε','3','◡','‿','▿','ωω','εε','33','◕','∇','ヮ','ᗜ'],
      arms: [['',''],['(*','*)'],['(´','`)'],['♡(',' )♡'],['ヽ(',' )ノ'],['(',' )ﾉ'],['✿(',' )✿'],['(ﾉ',')']],
      deco: ['','♡','ﾎﾟﾜﾜﾝ','うふふ','ﾄﾞｷﾄﾞｷ','✿','♡♡','ﾎﾟｯ'] },
    { name: '顔文字・挨拶', kw: '挨拶 お願い 感謝 敬礼', cap: 1100,
      eyes: [['´','｀'],['＾','＾'],['・','・'],['⌒','⌒'],['◕','◕'],['´∀','｀'],['≧','≦'],['•','•'],['˘','˘'],['ᵔ','ᵔ'],['｀･','･´'],['´ω','｀'],['◠','◠'],['＾▽','＾'],['´','｀*'],['◕‿','◕'],['⌒▽','⌒'],['´','`'],['＾ω','＾'],['•̀','•́']],
      mouths: ['▽','∀','ω','◡','‿','▿','∇','ヮ','o','▽▽','∀∀','ωω','◕','ᗜ','ε'],
      arms: [['',''],['(',' )ﾉｼ'],['(',' )ﾉ'],['ヽ(',' )ノ'],['m(',' )m'],['(',' )ゞ'],['(ﾉ',')'],['＼(',' )／']],
      deco: ['','やっほー','バイバイ','おつかれさま','ありがとう','お願い','敬礼','どうぞ'] },
    { name: '顔文字・動物', kw: '動物 猫 犬 うさぎ くま', cap: 1100,
      eyes: [['・','・'],['◕','◕'],['´','｀'],['•','•'],['＾','＾'],['◠','◠'],['ᵔ','ᵔ'],['˘','˘'],['✧','✧'],['>','<'],['◕‿','◕'],['´ω','｀'],['⌒','⌒'],['•̀','•́'],['◕','◕✧'],['´∀','｀'],['≧','≦'],['◞','◟'],['•','•;'],['◕','◕;']],
      mouths: ['ω','▽','∀','◡','‿','▿','∇','ヮ','ε','3','ωω','◕','ᗜ','o','▽▽'],
      arms: [['ฅ(',' )ฅ'],['(=',' =)'],['ʕ(',' )ʔ'],['ᕱ(',' )ᕱ'],['(=^',' ^=)'],['ʕ•','•ʔ'],['ฅ^','^ฅ'],['(U','U)']],
      deco: ['','にゃー','わん','ぴょん','がおー','ちゅん','ぱおん'] },
    { name: '顔文字・眠い', kw: '眠い 疲れ あくび ぐったり', cap: 1100,
      eyes: [['˘','˘'],['-','-'],['=_','_='],['´','｀'],['￣','￣'],['◞','◟'],['´Д','｀'],['-ω','-'],['˘ω','˘'],['´','`'],['￣ρ','￣'],['-','-;'],['˘','˘;'],['´','｀;'],['◕','◕'],['•','•'],['´ω','｀'],['-∀','-'],['˘∀','˘'],['￣▽','￣']],
      mouths: ['ω','Д','ρ','o','O','﹏','︵','△','ωω','ДД','ρρ','oo','﹏﹏','_','ω;'],
      arms: [['',''],['(',' )'],['(ﾉ',')'],['〜(',' )〜'],['(',' )ｽﾔｽﾔ'],['💤(',' )'],['(',' )ﾊｧ…'],['ヽ(',' )ノ']],
      deco: ['','💤','すやすや','あくび','ため息','ぐったり','…'] },
    { name: '顔文字・その他', kw: 'その他 記号 決め台詞 応援', cap: 1100,
      eyes: [['｀','´'],['✧','✧'],['◕','◕'],['•̀','•́'],['¬','¬'],['◣','◢'],['ಠ','ಠ'],['´','｀'],['＾','＾'],['≧','≦'],['⌒','⌒'],['ᵔ','ᵔ'],['˘','˘'],['◠','◠'],['•','•'],['´∀','｀'],['｀･','･´'],['✧Д','✧'],['◕‿','◕'],['´ω','｀']],
      mouths: ['▽','∀','ω','◡','‿','▿','∇','ヮ','o','▽▽','∀∀','ωω','◕','ᗜ','ε'],
      arms: ARMS, deco: ['','✧','ｶｯ!!','グッ','それそれ','がんばれ','OK','ﾄﾞｿﾞ','☆'] }
  ];
  CATS.forEach(function (cat) {
    var all = [], seen = {};
    cat.eyes.forEach(function (eye) {
      cat.mouths.forEach(function (mouth) {
        cat.arms.forEach(function (arm) {
          var face = arm[0] + eye[0] + mouth + eye[1] + arm[1];
          /* 腕の形によっては括弧が二重になるので、顔部分だけの形も混ぜる */
          [face, '(' + eye[0] + mouth + eye[1] + ')'].forEach(function (f) {
            if (!seen[f]) { seen[f] = 1; all.push(f); }
          });
        });
      });
    });
    /* 決定的な並び替え（毎回同じ順序で、似た顔が固まらないように） */
    var seed = 1234567;
    for (var i = all.length - 1; i > 0; i--) {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      var j = seed % (i + 1), t = all[i]; all[i] = all[j]; all[j] = t;
    }
    var items = all.slice(0, cat.cap).map(function (f, idx) {
      var d = cat.deco[idx % cat.deco.length];
      return [d ? f + d : f, cat.kw + (d ? ' ' + d : '')];
    });
    GENGO_EMOJI_CATS.push({ name: cat.name, kao: true, items: items });
  });
})();

var gengoEmojiCat = 0; // 表示中のカテゴリ番号

function gengoEmojiRenderCats() {
  var box = document.getElementById('emojiCats');
  box.innerHTML = '';
  GENGO_EMOJI_CATS.forEach(function (cat, idx) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = cat.name;
    b.className = 'emoji-cat' + (idx === gengoEmojiCat ? ' active' : '');
    b.addEventListener('click', function () {
      gengoEmojiCat = idx;
      document.getElementById('emojiSearch').value = '';
      gengoEmojiRenderCats();
      gengoEmojiRenderGrid();
    });
    box.appendChild(b);
  });
}

function gengoEmojiRenderGrid() {
  var grid = document.getElementById('emojiGrid');
  var q = document.getElementById('emojiSearch').value.trim();
  grid.innerHTML = '';
  var list = [];
  if (q) {
    /* 検索中は全カテゴリから名前で探す */
    GENGO_EMOJI_CATS.forEach(function (cat) {
      cat.items.forEach(function (item) {
        if (item[1].indexOf(q) >= 0 || item[0] === q) list.push({ item: item, kao: !!cat.kao });
      });
    });
  } else {
    var cat = GENGO_EMOJI_CATS[gengoEmojiCat];
    list = cat.items.map(function (item) { return { item: item, kao: !!cat.kao }; });
  }
  if (!list.length) {
    grid.innerHTML = '<span class="note">見つかりませんでした。別の言葉で探してみてください。</span>';
    return;
  }
  list.forEach(function (rec) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'emoji-item' + (rec.kao ? ' kao' : '');
    b.textContent = rec.item[0];
    b.title = rec.item[1];
    b.addEventListener('click', function () { gengoEmojiInsert(rec.item[0]); });
    grid.appendChild(b);
  });
}

/* 選んだ文字を、今開いているエディタのカーソル位置に入れます。
   バイナリモードは挿入先が無いので、クリップボードへコピーします */
function gengoEmojiInsert(str) {
  if (gengoMode === 'binary') { gengoEmojiCopy(str); return; }
  var ta = (gengoMode === 'text') ? gengoTxtEditor() : editor;
  if (!ta) { gengoEmojiCopy(str); return; }
  var s = ta.selectionStart || 0, e = ta.selectionEnd || 0;
  ta.value = ta.value.slice(0, s) + str + ta.value.slice(e);
  ta.selectionStart = ta.selectionEnd = s + str.length;
  ta.focus();
  ta.dispatchEvent(new Event('input', { bubbles: true }));
  /* Ver.20261209-02：2列目パネル表示になったので、挿入しても閉じずに
     続けて入れられる（閉じるのは✖／Esc／😊再押し） */
}

function gengoEmojiCopy(str) {
  var note = document.getElementById('emojiNote');
  var done = function () {
    note.textContent = '「' + str + '」をコピーしました。貼り付けたい場所で貼り付けてください。';
  };
  var fallback = function () {
    var t = document.createElement('textarea');
    t.value = str;
    document.body.appendChild(t);
    t.select();
    try { document.execCommand('copy'); done(); }
    catch (e) { note.textContent = 'コピーできませんでした。'; }
    t.remove();
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(str).then(done, fallback);
  } else {
    fallback();
  }
}

/* 絵文字パレットの表示（Ver.20261209-02）：「❓ 使い方」と同じく
   左メニューの隣の2列目パネル（#panelBody-emoji）に開くのが基本。
   他の機能パネルが開いていたらそちらを閉じて、2列目は1つだけにする。
   タイトルバーのドラッグで切り離すと浮動ウィンドウになり、その間は
   2列目を他のパネルに明け渡す。「↩ パネルに戻す」で2列目へ戻る。
   😊 絵文字ボタンは開閉トグル（開いているときにもう一度押すと閉じる） */
function gengoEmojiPanel() { return document.getElementById('panelBody-emoji'); }
function gengoEmojiCard() { return document.getElementById('emojiCard'); }
function gengoEmojiIsFloating() {
  var c = gengoEmojiCard();
  return !!(c && c.classList.contains('emoji-floating') && c.style.display !== 'none');
}
function gengoEmojiIsOpen() {
  var p = gengoEmojiPanel();
  return gengoEmojiIsFloating() || !!(p && p.style.display !== 'none');
}
function gengoEmojiSyncBtn() {
  var b = document.getElementById('btnEmoji');
  if (!b) return;
  var open = gengoEmojiIsOpen();
  b.classList.toggle('active', open);
  b.setAttribute('aria-expanded', open ? 'true' : 'false');
}
function gengoEmojiCloseOtherPanels() {
  /* 表示中のモードで開いている機能パネルを閉じる（2列目は1つだけ） */
  var act = Array.prototype.filter.call(document.querySelectorAll('.panel-head.active'),
    function (h) { return getComputedStyle(h).display !== 'none'; })[0];
  if (act) act.click();
}
function gengoEmojiDock() {
  var panel = gengoEmojiPanel(), card = gengoEmojiCard();
  if (!panel || !card) return;
  gengoEmojiCloseOtherPanels();
  if (card.parentNode !== panel) panel.appendChild(card);
  card.classList.remove('emoji-floating');
  card.style.cssText = '';
  var dock = document.getElementById('btnEmojiDock');
  if (dock) dock.style.display = 'none';
  gengoEmojiRenderCats();
  gengoEmojiRenderGrid();
  panel.style.display = '';
  var band = document.querySelector('.ribbon-band');
  if (band) band.scrollTop = 0;
  gengoEmojiSyncBtn();
}
function gengoEmojiOpen() {
  if (gengoEmojiIsOpen()) { gengoEmojiClose(); return; }
  gengoEmojiDock();
}
function gengoEmojiClose() {
  var panel = gengoEmojiPanel(), card = gengoEmojiCard();
  if (panel) panel.style.display = 'none';
  if (card && card.classList.contains('emoji-floating')) {
    /* 浮動ウィンドウを閉じたら、次回はパネル表示から始まるよう戻しておく */
    card.classList.remove('emoji-floating');
    card.style.cssText = '';
    if (panel && card.parentNode !== panel) panel.appendChild(card);
    var dock = document.getElementById('btnEmojiDock');
    if (dock) dock.style.display = 'none';
  }
  gengoEmojiSyncBtn();
}

/* ================================================================
   M-1. モード切替（Python／C／Web／Kotlin／テキスト／バイナリ）
   Webモードまでの gengoSetMode／gengoApplyModeUI／saveTabs／
   runFullCheck を、Kotlin とファイル系モード（テキスト／
   バイナリ）にも対応する形に差し替えます。
   ・Kotlin のタブ内容は専用キー pychecker_ktfiles で保持
   ・テキスト／バイナリはエディタのタブを使わない「ファイル系
     モード」。入るときは今のコードモードを覚えておき、コード
     モードへ戻るときは、そのモードを経由して切り替えます
   ================================================================ */
var GENGO_KTFILES_KEY = 'pychecker_ktfiles';
var GENGO_KTRIBBON_KEY = 'pychecker_ribbon_kt';
var GENGO_TXTRIBBON_KEY = 'pychecker_ribbon_txt';
var GENGO_BINRIBBON_KEY = 'pychecker_ribbon_bin';
var GENGO_KT_PANELS = ['ktsample', 'ktedit'];
var gengoKtOpen = '';
try { gengoKtOpen = localStorage.getItem(GENGO_KTRIBBON_KEY) || ''; } catch (e) {}
if (GENGO_KT_PANELS.indexOf(gengoKtOpen) < 0) gengoKtOpen = '';
var gengoTxtOpen = '';
try { gengoTxtOpen = localStorage.getItem(GENGO_TXTRIBBON_KEY) || ''; } catch (e) {}
if (gengoTxtOpen !== 'txthelp') gengoTxtOpen = '';
var gengoBinOpen = '';
try { gengoBinOpen = localStorage.getItem(GENGO_BINRIBBON_KEY) || ''; } catch (e) {}
if (gengoBinOpen !== 'binhelp') gengoBinOpen = '';
var gengoTxtEnc = 'utf8';       // テキストモードで最後に使った文字コード
var gengoFileBackMode = 'python'; // ファイル系モードから戻る先のコードモード

function gengoKtLoadState() {
  try {
    var raw = localStorage.getItem(GENGO_KTFILES_KEY);
    if (raw) {
      var data = JSON.parse(raw);
      if (data && Array.isArray(data.tabs) && data.tabs.length) {
        var list = data.tabs.filter(function (t) { return t && typeof t.name === 'string'; })
          .map(function (t) { return { name: t.name, code: String(t.code || ''), hid: (typeof t.hid === 'string' && t.hid) ? t.hid : undefined }; });
        if (list.length) return { tabs: list, active: Math.min(Math.max(0, data.active | 0), list.length - 1) };
      }
    }
  } catch (e) {}
  return { tabs: [{ name: 'kotlin_program', code: '' }], active: 0 };
}

function gengoKtApplyRibbon() {
  GENGO_KT_PANELS.forEach(function (name) {
    var body = document.getElementById('panelBody-' + name);
    var head = document.querySelector('[data-ktpanel-head="' + name + '"]');
    var open = (gengoMode === 'kotlin' && name === gengoKtOpen);
    if (body) body.style.display = open ? '' : 'none';
    if (head) { head.setAttribute('aria-expanded', open ? 'true' : 'false'); head.classList.toggle('active', open); }
  });
}
function gengoTxtApplyRibbon() {
  var body = document.getElementById('panelBody-txthelp');
  var head = document.querySelector('[data-txtpanel-head="txthelp"]');
  var open = (gengoMode === 'text' && gengoTxtOpen === 'txthelp');
  if (body) body.style.display = open ? '' : 'none';
  if (head) { head.setAttribute('aria-expanded', open ? 'true' : 'false'); head.classList.toggle('active', open); }
}
function gengoBinApplyRibbon() {
  var body = document.getElementById('panelBody-binhelp');
  var head = document.querySelector('[data-binpanel-head="binhelp"]');
  var open = (gengoMode === 'binary' && gengoBinOpen === 'binhelp');
  if (body) body.style.display = open ? '' : 'none';
  if (head) { head.setAttribute('aria-expanded', open ? 'true' : 'false'); head.classList.toggle('active', open); }
}

/* ファイル系モードで隠す、エディタまわりの要素の一覧
   （元の表示状態を覚えておいて、コードモードで元に戻します） */
var gengoFileHideEls = null;
function gengoFileAreaEls() {
  if (gengoFileHideEls) return gengoFileHideEls;
  var els = [];
  function push(el) {
    if (!el) return;
    if (el.__gengoDisp === undefined) el.__gengoDisp = el.style.display;
    els.push(el);
  }
  push(document.getElementById('tabBar'));
  push(document.querySelector('.editor-wrap'));
  var cl = document.getElementById('completionList');
  push(cl);
  if (cl) push(cl.nextElementSibling); // 入力補助の説明文
  document.querySelectorAll('h2.sec').forEach(function (h) {
    if (h.textContent.indexOf('チェック結果') >= 0) push(h);
  });
  push(document.getElementById('fixLog'));
  push(document.getElementById('issues'));
  gengoFileHideEls = els;
  return els;
}

var gengoKtPrevSaveTabs = saveTabs;
saveTabs = function () {
  if (gengoMode === 'kotlin') {
    try {
      fileTabs[activeTab].code = editor.value;
      localStorage.setItem(GENGO_KTFILES_KEY, JSON.stringify({ tabs: fileTabs, active: activeTab }));
    } catch (e) {}
  } else if (gengoMode === 'text' || gengoMode === 'binary') {
    /* ファイル系モードでは、言語モードのタブは保存しません */
  } else {
    gengoKtPrevSaveTabs();
  }
};
var gengoKtPrevRunFullCheck = runFullCheck;
runFullCheck = async function () {
  if (gengoMode === 'kotlin') return gengoKtRunCheck();
  if (gengoMode === 'text' || gengoMode === 'binary') return [];
  return gengoKtPrevRunFullCheck();
};

var gengoKtPrevApplyModeUI = gengoApplyModeUI;
gengoApplyModeUI = function () {
  gengoKtPrevApplyModeUI();
  var isKt = gengoMode === 'kotlin', isTxt = gengoMode === 'text', isBin = gengoMode === 'binary';
  var isFile = isTxt || isBin;
  document.getElementById('modeBtnKt').classList.toggle('active', isKt);
  document.getElementById('modeBtnTxt').classList.toggle('active', isTxt);
  document.getElementById('modeBtnBin').classList.toggle('active', isBin);
  document.querySelectorAll('[data-ktpanel-head]').forEach(function (h) { h.style.display = isKt ? '' : 'none'; });
  document.querySelectorAll('[data-txtpanel-head]').forEach(function (h) { h.style.display = isTxt ? '' : 'none'; });
  document.querySelectorAll('[data-binpanel-head]').forEach(function (h) { h.style.display = isBin ? '' : 'none'; });
  if (isKt) {
    gengoKtApplyRibbon();
    document.getElementById('btnKtWrap').textContent = document.getElementById('btnWrap').textContent;
    editor.placeholder = 'ここにKotlinのプログラムを貼り付けるか、書き込んでください';
    fileOpenEl.accept = '.txt,.kt,.kts,text/plain';
  } else {
    GENGO_KT_PANELS.forEach(function (name) {
      var b = document.getElementById('panelBody-' + name);
      if (b) b.style.display = 'none';
    });
  }
  if (isTxt) gengoTxtApplyRibbon();
  else { var bt = document.getElementById('panelBody-txthelp'); if (bt) bt.style.display = 'none'; }
  if (isBin) gengoBinApplyRibbon();
  else { var bb = document.getElementById('panelBody-binhelp'); if (bb) bb.style.display = 'none'; }
  document.getElementById('txtArea').style.display = isTxt ? '' : 'none';
  document.getElementById('binArea').style.display = isBin ? '' : 'none';
  gengoFileAreaEls().forEach(function (el) {
    el.style.display = isFile ? 'none' : (el.__gengoDisp || '');
  });
};

var gengoKtPrevSetMode = gengoSetMode;
gengoSetMode = function (m) {
  if (m === gengoMode) return;
  var modes = ['python', 'c', 'web', 'kotlin', 'text', 'binary'];
  if (modes.indexOf(m) < 0) return;
  var curIsFile = (gengoMode === 'text' || gengoMode === 'binary');
  var nextIsFile = (m === 'text' || m === 'binary');
  if (curIsFile) {
    if (nextIsFile) {
      /* ファイル系モードどうしの移動（テキスト⇔バイナリ） */
      gengoMode = m; window.__gengoMode = m;
      try { localStorage.setItem(GENGO_MODE_KEY, m); } catch (e) {}
      gengoApplyModeUI();
      return;
    }
    /* コードモードへ戻る：覚えておいたモードの状態に戻してから、
       必要なら目的のモードへ通常の切替を行う */
    var back = gengoFileBackMode || 'python';
    gengoMode = back; window.__gengoMode = back;
    if (m === back) { gengoApplyModeUI(); runFullCheck(); return; }
    gengoSetMode(m);
    return;
  }
  if (nextIsFile) {
    /* コードモード→ファイル系モード：今のタブを保存して移る
       （タブの中身自体は切り替えず、そのまま残しておく） */
    fileTabs[activeTab].code = editor.value;
    saveTabs();
    gengoFileBackMode = gengoMode;
    gengoMode = m; window.__gengoMode = m;
    try { localStorage.setItem(GENGO_MODE_KEY, m); } catch (e) {}
    gengoApplyModeUI();
    return;
  }
  if (m === 'kotlin' || gengoMode === 'kotlin') {
    /* Webモードの切替手順に Kotlin を足したもの */
    fileTabs[activeTab].code = editor.value;
    if (gengoMode === 'python') {
      gengoOrigSaveTabs();
      gengoPyTabs = fileTabs; gengoPyActive = activeTab;
      gengoPyRibbon = gengoCurrentPyRibbon();
    } else {
      saveTabs(); /* この時点ではまだ元のモードなので、そのモードの保存先に書かれる */
    }
    if (m === 'python') {
      fileTabs = gengoPyTabs || [{ name: 'python_program', code: '' }];
      activeTab = Math.min(gengoPyActive || 0, fileTabs.length - 1);
    } else if (m === 'c') {
      var cs = gengoCLoadState();
      fileTabs = cs.tabs; activeTab = cs.active;
    } else if (m === 'web') {
      var ws = gengoWebLoadState();
      fileTabs = ws.tabs; activeTab = ws.active;
    } else {
      var ks = gengoKtLoadState();
      fileTabs = ks.tabs; activeTab = ks.active;
    }
    gengoMode = m;
    window.__gengoMode = m;
    try { localStorage.setItem(GENGO_MODE_KEY, m); } catch (e) {}
    editor.value = fileTabs[activeTab].code;
    titleInput.value = fileTabs[activeTab].name;
    gengoHistLoad(fileTabs[activeTab]);
    renderTabs();
    renderEditor();
    gengoApplyModeUI();
    if (m === 'python') { saveTabs(); gengoOrigRunFullCheck(); }
    else if (m === 'c') { gengoCRunCheck(); }
    else if (m === 'web') { gengoWebRunCheck(); }
    else { gengoKtRunCheck(); }
    return;
  }
  gengoKtPrevSetMode(m);
};

/* ================================================================
   M-2. 画面の配線（ボタン類）と初期化
   ================================================================ */
/* --- モード切替ボタン --- */
document.getElementById('modeBtnKt').addEventListener('click', function () { gengoSetMode('kotlin'); });
document.getElementById('modeBtnTxt').addEventListener('click', function () { gengoSetMode('text'); });
document.getElementById('modeBtnBin').addEventListener('click', function () { gengoSetMode('binary'); });

/* --- Kotlin のリボン見出し --- */
document.querySelectorAll('[data-ktpanel-head]').forEach(function (head) {
  head.addEventListener('click', function () {
    var name = head.getAttribute('data-ktpanel-head');
    gengoKtOpen = (gengoKtOpen === name) ? '' : name;
    try { localStorage.setItem(GENGO_KTRIBBON_KEY, gengoKtOpen); } catch (e) {}
    gengoKtApplyRibbon();
  });
});
document.querySelectorAll('[data-txtpanel-head]').forEach(function (head) {
  head.addEventListener('click', function () {
    gengoTxtOpen = (gengoTxtOpen === 'txthelp') ? '' : 'txthelp';
    try { localStorage.setItem(GENGO_TXTRIBBON_KEY, gengoTxtOpen); } catch (e) {}
    gengoTxtApplyRibbon();
  });
});
document.querySelectorAll('[data-binpanel-head]').forEach(function (head) {
  head.addEventListener('click', function () {
    gengoBinOpen = (gengoBinOpen === 'binhelp') ? '' : 'binhelp';
    try { localStorage.setItem(GENGO_BINRIBBON_KEY, gengoBinOpen); } catch (e) {}
    gengoBinApplyRibbon();
  });
});

/* --- Kotlin のサンプル一覧 --- */
function gengoRenderKtSampleList() {
  var box = document.getElementById('ktSampleList');
  if (!box) return;
  box.innerHTML = '';
  GENGO_KT_SAMPLES.forEach(function (s) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = '📄 ' + s.name;
    b.style.background = 'var(--btn-bg)';
    b.addEventListener('click', function () {
      addTab(s.name, s.code);
      if (gengoMode === 'kotlin') gengoKtRunCheck();
      editor.focus();
    });
    box.appendChild(b);
  });
}
gengoRenderKtSampleList();

/* --- Kotlin の編集ボタン --- */
document.getElementById('btnKtCheck').addEventListener('click', function () { gengoKtRunCheck(); });
document.getElementById('btnKtFix').addEventListener('click', function () {
  var before = editor.value;
  var r = gengoWithFormat(gengoKtFix(before), 'kotlin');
  if (r.code !== before) {
    pushHistory(before);
    editor.value = r.code;
    pushHistory(r.code);
  }
  fixLogBox.style.display = 'block';
  fixLogBox.innerHTML = r.log.length
    ? '<b>🪄 訂正した内容</b><br>' + r.log.map(esc).join('<br>')
    : '自動で直せる所は見つかりませんでした。ヒントを見て手で直してみましょう。';
  editor.dispatchEvent(new Event('input', { bubbles: true }));
  gengoKtRunCheck();
});
document.getElementById('btnKtExplain').addEventListener('click', function () {
  var before = editor.value;
  if (!before.trim()) return;
  var after = gengoKtBuildExplained(before);
  if (after === before) return;
  pushHistory(before);
  editor.value = after;
  pushHistory(after);
  editor.dispatchEvent(new Event('input', { bubbles: true }));
  gengoKtRunCheck();
  editor.focus();
});
document.getElementById('btnKtSave').addEventListener('click', function () { document.getElementById('btnSave').click(); });
document.getElementById('btnKtOpen').addEventListener('click', function () { document.getElementById('btnOpen').click(); });
document.getElementById('btnKtWrap').addEventListener('click', function () {
  document.getElementById('btnWrap').click();
  document.getElementById('btnKtWrap').textContent = document.getElementById('btnWrap').textContent;
});
document.getElementById('btnKtUndo').addEventListener('click', function () { document.getElementById('btnUndo').click(); });
document.getElementById('btnKtRedo').addEventListener('click', function () { document.getElementById('btnRedo').click(); });
document.getElementById('btnKtReset').addEventListener('click', function () { document.getElementById('btnReset').click(); });

/* --- テキストモードの配線 --- */
document.getElementById('btnTxtOpen').addEventListener('click', function () {
  document.getElementById('txtFileInput').click();
});
document.getElementById('txtFileInput').addEventListener('change', function () {
  if (this.files && this.files[0]) gengoTxtOpenFile(this.files[0]);
  this.value = '';
});
document.getElementById('btnTxtSave').addEventListener('click', function () { gengoTxtSave(); });
document.getElementById('btnTxtUndo').addEventListener('click', function () { gengoTxtHistUndo(); });
document.getElementById('btnTxtRedo').addEventListener('click', function () { gengoTxtHistRedo(); });
document.getElementById('txtEnc').addEventListener('change', function () {
  if (!gengoTxtBytes) { gengoTxtEnc = this.value; return; }
  var ta = gengoTxtEditor();
  if (ta.value !== gengoTxtDecoded) {
    var ok = window.confirm('編集した内容があります。文字コードを切り替えると、開いたときの内容で読み直します（編集は消えます）。よろしいですか？');
    if (!ok) { this.value = gengoTxtEnc; return; }
  }
  gengoTxtEnc = this.value;
  gengoTxtDecoded = gengoTxtDecode(gengoTxtBytes, this.value);
  ta.value = gengoTxtDecoded;
  gengoTxtUpdateStats();
  gengoTxtSaveState();
});
gengoTxtEditor().addEventListener('input', function () {
  gengoTxtUpdateStats();
  gengoTxtSaveState();
});
/* 行番号の帯のスクロール同期と、最初の描画（Ver.20261128-14） */
gengoTxtEditor().addEventListener('scroll', function () { gengoTxtGutterSync(); });
gengoTxtGutterRender();
document.getElementById('btnTxtFind').addEventListener('click', function () { gengoTxtFindNext(); });
document.getElementById('btnTxtReplace').addEventListener('click', function () { gengoTxtReplaceAll(); });
document.getElementById('txtFind').addEventListener('keydown', function (e) {
  if (e.key === 'Enter') { e.preventDefault(); gengoTxtFindNext(); }
});
gengoTxtRestore();
gengoTxtUpdateStats();
gengoTxtHistReset();

/* --- バイナリモードの配線 --- */
document.getElementById('btnBinOpen').addEventListener('click', function () {
  document.getElementById('binFileInput').click();
});
document.getElementById('binFileInput').addEventListener('change', function () {
  if (this.files && this.files[0]) gengoBinOpenFile(this.files[0]);
  this.value = '';
});
document.getElementById('btnBinSave').addEventListener('click', function () { gengoBinSave(); });
document.getElementById('btnBinRevert').addEventListener('click', function () {
  if (!gengoBinOrig) return;
  gengoBinData = new Uint8Array(gengoBinOrig);
  gengoBinSel = gengoBinData.length ? 0 : -1;
  gengoBinPage = 0;
  gengoBinRenderAll();
});
document.getElementById('binDump').addEventListener('click', function (e) {
  var t = e.target;
  if (t && t.getAttribute && t.getAttribute('data-off') != null) {
    gengoBinGotoOffset(parseInt(t.getAttribute('data-off'), 10));
    document.getElementById('binDump').focus();
  }
});
/* ダンプの上で16進のキーを打つと、選択中のバイトにそのまま書けます */
var gengoBinNibble = '';
document.getElementById('binDump').addEventListener('keydown', function (e) {
  if (!gengoBinData || gengoBinSel < 0) return;
  if (/^[0-9a-fA-F]$/.test(e.key)) {
    e.preventDefault();
    if (gengoBinNibble === '') {
      gengoBinNibble = e.key.toUpperCase();
      document.getElementById('binStatus').textContent =
        '入力中：' + gengoBinNibble + '_ （もう1桁打つと書き換わります。Escでやめます）';
    } else {
      var val = parseInt(gengoBinNibble + e.key, 16);
      gengoBinNibble = '';
      gengoBinSetByte(gengoBinSel, val);
      if (gengoBinSel + 1 < gengoBinData.length) gengoBinGotoOffset(gengoBinSel + 1);
    }
  } else if (e.key === 'Escape') {
    gengoBinNibble = '';
    gengoBinRenderStatus();
  }
});
document.getElementById('btnBinApply').addEventListener('click', function () {
  var v = document.getElementById('binHexInput').value.trim();
  if (!/^[0-9a-fA-F]{1,2}$/.test(v)) {
    document.getElementById('binStatus').textContent = '⚠ 16進数2桁（例：4D）で入れてください。';
    return;
  }
  if (gengoBinSel < 0) {
    document.getElementById('binStatus').textContent = '⚠ 先に、書き換えたいバイトをクリックして選んでください。';
    return;
  }
  gengoBinSetByte(gengoBinSel, parseInt(v, 16));
});
document.getElementById('binHexInput').addEventListener('keydown', function (e) {
  if (e.key === 'Enter') { e.preventDefault(); document.getElementById('btnBinApply').click(); }
});
document.getElementById('btnBinInsert').addEventListener('click', function () {
  if (!gengoBinData) return;
  var off = (gengoBinSel >= 0) ? gengoBinSel : gengoBinData.length;
  gengoBinInsertByte(off);
});
document.getElementById('btnBinDelete').addEventListener('click', function () {
  if (!gengoBinData || gengoBinSel < 0) return;
  gengoBinDeleteByte(gengoBinSel);
});
document.getElementById('btnBinPrevPage').addEventListener('click', function () {
  if (!gengoBinData || gengoBinPage <= 0) return;
  gengoBinPage--;
  gengoBinRenderDump();
});
document.getElementById('btnBinNextPage').addEventListener('click', function () {
  if (!gengoBinData) return;
  var pages = Math.ceil(gengoBinData.length / GENGO_BIN_PAGE_SIZE);
  if (gengoBinPage + 1 >= pages) return;
  gengoBinPage++;
  gengoBinRenderDump();
});
/* 「🧭 アドレスへ移動」（Ver.20261128-05 で明確化）：
   入力の解釈は、0x 付きか A〜F を含むものは16進数、それ以外は10進数。
   範囲外はファイル末尾（最後のバイト）へ丸めて、その旨を表示します。
   飛んだ先のバイトは選択状態（青いハイライト）になります */
function gengoBinJumpAddress() {
  var v = document.getElementById('binGotoInput').value.trim();
  if (!gengoBinData || !gengoBinData.length) {
    document.getElementById('binStatus').textContent = '⚠ 先にファイルを開いてください。';
    return;
  }
  var off;
  if (/^0x/i.test(v)) off = parseInt(v, 16);
  else if (/^[0-9a-fA-F]+$/.test(v) && /[a-fA-F]/.test(v)) off = parseInt(v, 16);
  else off = parseInt(v, 10);
  if (isNaN(off) || off < 0) {
    document.getElementById('binStatus').textContent = '⚠ アドレスは 16進数（例：1F00、0x1F00）か 10進数（例：256）で入れてください。';
    return;
  }
  var clamped = false;
  if (off >= gengoBinData.length) { off = gengoBinData.length - 1; clamped = true; }
  gengoBinGotoOffset(off);
  if (clamped) {
    document.getElementById('binStatus').textContent +=
      '（⚠ 入力したアドレスが範囲外のため、末尾の位置 ' + off + '（0x' + gengoBinHex(off, 4) + '）へ移動しました）';
  }
}
document.getElementById('btnBinGoto').addEventListener('click', gengoBinJumpAddress);
document.getElementById('binGotoInput').addEventListener('keydown', function (e) {
  if (e.key === 'Enter') gengoBinJumpAddress();
});
function gengoBinShowHits(hits, label) {
  gengoBinHits = hits;
  var info = document.getElementById('binSearchInfo');
  if (!hits.length) {
    gengoBinHitPos = -1;
    info.textContent = label + ' は見つかりませんでした。';
    return;
  }
  gengoBinHitPos = 0;
  info.textContent = label + ' が ' + hits.length + ' 件見つかりました（1件目：位置 ' + hits[0] + '）。「次を検索」で移動します。';
  gengoBinGotoOffset(hits[0]);
}
document.getElementById('btnBinSearchHex').addEventListener('click', function () {
  var v = document.getElementById('binSearchHex').value.replace(/\s+/g, '');
  if (!v || v.length % 2 !== 0 || /[^0-9a-fA-F]/.test(v)) {
    document.getElementById('binSearchInfo').textContent = '16進数は、空白を入れても入れなくても構いません（例：4D 5A）。桁数は偶数にしてください。';
    return;
  }
  var pat = new Uint8Array(v.length / 2);
  for (var i = 0; i < pat.length; i++) pat[i] = parseInt(v.substr(i * 2, 2), 16);
  gengoBinShowHits(gengoBinFindBytes(pat), '「' + v.toUpperCase() + '」');
});
document.getElementById('btnBinSearchText').addEventListener('click', function () {
  var v = document.getElementById('binSearchText').value;
  if (!v) {
    document.getElementById('binSearchInfo').textContent = '検索する文字を入れてください。';
    return;
  }
  var enc = document.getElementById('binTextEnc').value;
  gengoBinShowHits(gengoBinFindText(v, enc), '「' + v + '」');
});
document.getElementById('btnBinSearchNext').addEventListener('click', function () {
  if (!gengoBinHits.length) return;
  gengoBinHitPos = (gengoBinHitPos + 1) % gengoBinHits.length;
  document.getElementById('binSearchInfo').textContent =
    (gengoBinHitPos + 1) + ' / ' + gengoBinHits.length + ' 件目（位置 ' + gengoBinHits[gengoBinHitPos] + '）';
  gengoBinGotoOffset(gengoBinHits[gengoBinHitPos]);
});
document.getElementById('binPreviewEnc').addEventListener('change', function () { gengoBinRenderPreview(); });
gengoBinRenderAll();

/* --- ドラッグ＆ドロップ：ファイル系モードでは、そのモードの
   読み込み方で開く（通常の drop は本文の読み込みになるため、
   キャプチャ段階で先に処理します） --- */
document.addEventListener('drop', function (e) {
  if (gengoMode !== 'text' && gengoMode !== 'binary') return;
  if (!e.dataTransfer || !e.dataTransfer.files || !e.dataTransfer.files[0]) return;
  e.preventDefault();
  e.stopPropagation();
  var file = e.dataTransfer.files[0];
  if (gengoMode === 'text') gengoTxtOpenFile(file);
  else gengoBinOpenFile(file);
}, true);

/* --- 絵文字パレットの配線（Ver.20261209-02：2列目パネル表示＋ドラッグ切り離し） --- */
document.getElementById('btnEmoji').addEventListener('click', gengoEmojiOpen);
document.getElementById('btnEmojiClose').addEventListener('click', gengoEmojiClose);
document.getElementById('btnEmojiDock').addEventListener('click', gengoEmojiDock);
document.getElementById('emojiSearch').addEventListener('input', function () { gengoEmojiRenderGrid(); });
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && gengoEmojiIsOpen()) gengoEmojiClose();
});
/* 他の機能パネルやモード切替で2列目を使うときは、パネル表示中の
   絵文字パレットを閉じて場所を譲る（切り離した浮動ウィンドウはそのまま） */
document.querySelectorAll('.panel-head, .mode-btn').forEach(function (h) {
  h.addEventListener('click', function () {
    var p = gengoEmojiPanel();
    if (p && p.style.display !== 'none') { p.style.display = 'none'; gengoEmojiSyncBtn(); }
  });
});

/* --- 絵文字パレットのドラッグ移動（Ver.20261209-01／-02） ---
   タイトルバー（#emojiDragHead）をつかんで少し動かすと、2列目パネルから
   切り離して浮動ウィンドウ（#emojiCard.emoji-floating）になり、好きな
   場所へ動かせる。後ろのエディタもそのまま触れる。「↩ パネルに戻す」で
   2列目へ戻り、✖／Esc／😊再押しで閉じると次回はパネル表示から始まる。
   画面外へ出過ぎないよう、タイトルバーが必ず見える範囲に制限する */
(function () {
  var card = document.getElementById('emojiCard');
  var head = document.getElementById('emojiDragHead');
  var panel = document.getElementById('panelBody-emoji');
  if (!card || !head || !panel) return;
  var dragging = false, detached = false;
  var startX = 0, startY = 0, origLeft = 0, origTop = 0, origRect = null;
  function clampPos(left, top) {
    var w = card.offsetWidth || 320;
    var minLeft = -(w - 120);              /* 右端120pxは必ず画面内に残す */
    var maxLeft = window.innerWidth - 120; /* 左端120pxは必ず画面内に残す */
    var maxTop = Math.max(0, window.innerHeight - 48);
    return {
      left: Math.min(Math.max(left, minLeft), Math.max(minLeft, maxLeft)),
      top: Math.min(Math.max(top, 0), maxTop)
    };
  }
  function applyPos(left, top) {
    var p = clampPos(left, top);
    card.style.left = p.left + 'px';
    card.style.top = p.top + 'px';
  }
  function detach() {
    if (card.classList.contains('emoji-floating')) { detached = true; return; }
    var r = origRect || card.getBoundingClientRect();
    document.body.appendChild(card);
    card.classList.add('emoji-floating');
    card.style.width = Math.min(480, window.innerWidth - 16) + 'px';
    card.style.display = '';
    applyPos(r.left, r.top);
    origLeft = parseFloat(card.style.left) || 0;
    origTop = parseFloat(card.style.top) || 0;
    panel.style.display = 'none';   /* 2列目は他のパネルに明け渡す */
    var dock = document.getElementById('btnEmojiDock');
    if (dock) dock.style.display = '';
    detached = true;
    gengoEmojiSyncBtn();
  }
  head.addEventListener('pointerdown', function (e) {
    if (e.button !== undefined && e.button !== 0) return;
    if (e.target.closest('#btnEmojiClose, #btnEmojiDock')) return;
    dragging = true; detached = card.classList.contains('emoji-floating');
    startX = e.clientX; startY = e.clientY;
    origRect = card.getBoundingClientRect();
    origLeft = origRect.left; origTop = origRect.top;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    e.preventDefault();
  });
  function onMove(e) {
    if (!dragging) return;
    var dx = e.clientX - startX, dy = e.clientY - startY;
    if (!detached) {
      if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;  /* クリックと区別 */
      detach();
    }
    applyPos(origLeft + dx, origTop + dy);
  }
  function onUp() {
    dragging = false;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
  }
  window.addEventListener('resize', function () {
    if (card.classList.contains('emoji-floating') && card.style.display !== 'none') {
      applyPos(parseFloat(card.style.left) || 0, parseFloat(card.style.top) || 0);
    }
  });
})();

/* --- マニュアル：今いるモードの編を先頭にする
   （既存の処理の後に続けて動きます） --- */
document.getElementById('btnManual').addEventListener('click', function () {
  var body = document.getElementById('manualBody');
  if (!body) return;
  var id = gengoMode === 'kotlin' ? 'manualKt'
    : gengoMode === 'text' ? 'manualTxt'
    : gengoMode === 'binary' ? 'manualBin' : '';
  if (!id) return;
  var cur = document.getElementById(id);
  var firstSec = body.querySelector('section');
  if (cur && firstSec && cur !== firstSec) body.insertBefore(cur, firstSec);
});

/* 起動時：前回のモードが Kotlin／テキスト／バイナリだった場合は復元する
   （C・Web 側の初期化は先に済んでいて、その時点では Python として
   扱われています。ファイル系モードから復元した場合は、戻り先を
   Python としておきます） */
(function () {
  var saved = 'python';
  try { saved = localStorage.getItem(GENGO_MODE_KEY) || 'python'; } catch (e) {}
  if (saved === 'kotlin' && gengoMode !== 'kotlin') {
    gengoSetMode('kotlin');
  } else if ((saved === 'text' || saved === 'binary') && gengoMode !== saved) {
    gengoFileBackMode = 'python';
    gengoSetMode(saved);
  } else if (gengoMode === 'kotlin' || gengoMode === 'text' || gengoMode === 'binary') {
    gengoApplyModeUI();
  }
})();
