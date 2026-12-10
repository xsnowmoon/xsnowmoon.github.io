/* ================================================================
   言語違い検出（Ver.20261210-12）
   別の言語のコードを貼り付けたときに「自動訂正を押しても
   治らないまま無反応」にならないよう、全モード共通で
   言語らしさを判定し、案内と書き換え・モード切替を提示します。
   例：Pythonモードに Kotlin の fun main() { println(...) } を
   入れた場合は、Kotlinらしい書き方として検出します。
   ================================================================ */
(function () {
  'use strict';
  var LABELS = { python: 'Python', c: 'C言語', web: 'Web（HTML/CSS/JavaScript）', kotlin: 'Kotlin' };

  /* 文字列・コメントの中身を空白にして、コード部分だけで判定する */
  function stripStrings(code) {
    return String(code || '')
      .replace(/\/\*[\s\S]*?\*\//g, function (s) { return s.replace(/[^\n]/g, ' '); })
      .replace(/\/\/[^\n]*/g, '')
      .replace(/#[^\n]*/g, function (s) { return /^#\s*(include|define)\b/.test(s) ? s : ''; })
      .replace(/"(?:\\.|[^"\\\n])*"/g, '""')
      .replace(/'(?:\\.|[^'\\\n])*'/g, "''");
  }

  var SIGNATURES = {
    kotlin: [
      [/\bfun\s+\w+\s*\(/, 3, 'fun（関数の定義）'],
      [/\bprintln\s*\(/, 2, 'println'],
      [/^\s*(val|var)\s+\w+\s*[:=]/m, 2, 'val / var の宣言'],
      [/\bdata\s+class\b/, 3, 'data class'],
      [/\bcompanion\s+object\b/, 3, 'companion object'],
      [/^\s*import\s+kotlin\./m, 3, 'import kotlin.'],
      [/\bwhen\s*\(/, 2, 'when'],
      [/\bfor\s*\(\s*\w+\s+in\s+/, 2, 'for (x in ...)'],
      [/\bnull\b/, 1, 'null']
    ],
    c: [
      [/^\s*#\s*include\s*[<"]/m, 3, '#include'],
      [/\bint\s+main\s*\(/, 3, 'int main()'],
      [/\bprintf\s*\(/, 2, 'printf'],
      [/\bscanf\s*\(/, 2, 'scanf'],
      [/^\s*(int|char|float|double|void|long|short|unsigned)\s+\w+\s*[=;(\[]/m, 2, '型付きの宣言'],
      [/\breturn\s+\d+\s*;/, 1, 'return 数値;'],
      [/^\s*#\s*define\b/m, 2, '#define']
    ],
    python: [
      [/^\s*def\s+\w+\s*\([^)]*\)\s*:/m, 3, 'def 〜:'],
      [/\belif\b/, 2, 'elif'],
      [/^\s*(if|for|while|class|try|except|with)\b[^\n]*:\s*$/m, 2, '行末コロンのブロック'],
      [/\bprint\s*\(/, 1, 'print()'],
      [/__name__/, 2, '__name__'],
      [/\bself\b/, 1, 'self'],
      [/^\s*from\s+\w+\s+import\b/m, 2, 'from 〜 import']
    ],
    web: [
      [/<!DOCTYPE\s+html/i, 3, '<!DOCTYPE html>'],
      [/<html[\s>]/i, 3, '<html>'],
      [/<\/(div|p|span|body|head|section|main)>/i, 2, 'HTMLの終了タグ'],
      [/\bconsole\.log\s*\(/, 3, 'console.log'],
      [/\bdocument\.\w+/, 2, 'document.'],
      [/\bfunction\s+\w+\s*\(/, 2, 'function'],
      [/^\s*(const|let)\s+\w+\s*=/m, 2, 'const / let の宣言'],
      [/=>/, 1, '=>（アロー関数）'],
      [/^[.#]?[\w-]+\s*\{[^}]*[a-z-]+\s*:[^}]*;/ms, 2, 'CSSの宣言']
    ]
  };

  function scoreAll(code) {
    var src = stripStrings(code);
    var scores = {}, reasons = {};
    Object.keys(SIGNATURES).forEach(function (lang) {
      var s = 0, r = [];
      SIGNATURES[lang].forEach(function (sig) {
        if (sig[0].test(src)) { s += sig[1]; r.push(sig[2]); }
      });
      scores[lang] = s; reasons[lang] = r;
    });
    return { scores: scores, reasons: reasons };
  }

  /* 現在のモードと違う言語らしく見えたら、その情報を返す（違わなければ null） */
  function detectMismatch(code, mode) {
    if (!code || !code.trim()) return null;
    if (mode !== 'python' && mode !== 'c' && mode !== 'web' && mode !== 'kotlin') return null;
    var r = scoreAll(code);
    var best = null;
    Object.keys(r.scores).forEach(function (lang) {
      if (lang === mode) return;
      if (!best || r.scores[lang] > r.scores[best]) best = lang;
    });
    if (!best) return null;
    if (r.scores[best] >= 3 && r.scores[best] > (r.scores[mode] || 0)) {
      return { lang: best, label: LABELS[best], score: r.scores[best], reasons: r.reasons[best], mode: mode };
    }
    return null;
  }

  /* ---------- 簡単な書き換え（変換） ---------- */
  function balanceParensLine(line) {
    /* 文字列の外で開きカッコが余っていたら、行末に閉じカッコを補う */
    var stripped = stripStrings(line);
    var open = 0, close = 0;
    for (var i = 0; i < stripped.length; i++) {
      if (stripped[i] === '(') open++;
      else if (stripped[i] === ')') close++;
    }
    var lack = open - close;
    if (lack > 0 && lack <= 3 && !/[,+\-*/=(\\]\s*$/.test(line.trimEnd())) {
      return { line: line.trimEnd() + ')'.repeat(lack), added: lack };
    }
    return { line: line, added: 0 };
  }

  function dedentLines(lines) {
    var indents = lines.filter(function (l) { return l.trim(); })
      .map(function (l) { return (l.match(/^[ ]*/) || [''])[0].length; });
    var min = indents.length ? Math.min.apply(null, indents) : 0;
    if (!min) return lines;
    return lines.map(function (l) { return l.slice(min); });
  }

  /* Kotlin / C / JavaScript らしいコードを Python へ書き換える */
  function convertToPython(code, fromLang) {
    var log = [];
    var lines = String(code).split('\n');
    var out = [];
    var braceDepth = 0;      /* 読み飛ばしている { } ブロックの深さ */
    var skipDepth = -1;      /* main の { を読み飛ばし中の基準深さ */
    var parenFixed = 0;
    lines.forEach(function (raw) {
      var line = raw.replace(/\t/g, '    ');
      var trimmed = line.trim();
      if (!trimmed) { out.push(''); return; }
      if (/^\s*#\s*(include|define)\b/.test(line)) { log.push('「' + trimmed + '」はPythonには不要なので取り除きました'); return; }
      if (/^\s*import\s+kotlin\./.test(line)) { log.push('Kotlinの import は取り除きました'); return; }

      var m;
      /* fun main() { / int main(...) { / function main() { → 中身だけ残す */
      if ((m = line.match(/^\s*(?:fun|int|void|function)\s+main\s*\([^)]*\)\s*\{?\s*$/))) {
        skipDepth = braceDepth;
        if (/\{\s*$/.test(line)) braceDepth++;
        log.push('main の囲みを取り除き、中身をそのまま実行する形にしました');
        return;
      }
      /* fun 名前(引数) { → def 名前(引数): */
      if ((m = line.match(/^(\s*)fun\s+(\w+)\s*\(([^)]*)\)\s*(?::\s*[\w<>?,\s]+)?\{?\s*$/))) {
        var params = m[3].split(',').map(function (p) {
          return p.split(':')[0].trim().replace(/^(val|var)\s+/, '');
        }).filter(Boolean).join(', ');
        out.push(m[1] + 'def ' + m[2] + '(' + params + '):');
        if (/\{\s*$/.test(line)) braceDepth++;
        log.push('fun ' + m[2] + ' を def ' + m[2] + ' に書き換えました');
        return;
      }
      /* function 名前(引数) { → def 名前(引数): */
      if ((m = line.match(/^(\s*)function\s+(\w+)\s*\(([^)]*)\)\s*\{?\s*$/))) {
        out.push(m[1] + 'def ' + m[2] + '(' + m[3].trim() + '):');
        if (/\{\s*$/.test(line)) braceDepth++;
        log.push('function ' + m[2] + ' を def ' + m[2] + ' に書き換えました');
        return;
      }
      /* 閉じ波括弧だけの行 */
      if (/^\s*\}\s*$/.test(line)) {
        braceDepth = Math.max(0, braceDepth - 1);
        if (skipDepth >= 0 && braceDepth <= skipDepth) skipDepth = -1;
        return;
      }
      if (/\{\s*$/.test(stripStrings(line))) braceDepth++;
      if (/^\s*\}/.test(line)) braceDepth = Math.max(0, braceDepth - 1);

      var before = line;
      line = line
        .replace(/\bprintln\s*\(/g, 'print(')
        .replace(/\bconsole\.log\s*\(/g, 'print(')
        .replace(/^(\s*)(?:val|var|const|let)\s+(\w+)\s*(?::\s*[\w<>?,\[\]\s]+?)?\s*=/, '$1$2 =')
        .replace(/^(\s*)(?:int|char|float|double|long|short|unsigned|boolean|String)\s+(\w+)\s*=/, '$1$2 =')
        .replace(/^(\s*)(?:int|char|float|double|long|short|unsigned|boolean|String)\s+(\w+)\s*;/, '$1$2 = 0');
      /* printf("...\n", x) → print("...", x)（書式指定はそのまま残す） */
      if (/\bprintf\s*\(/.test(line)) {
        line = line.replace(/\bprintf\s*\(/, 'print(').replace(/\\n"/g, '"').replace(/\\n'/g, "'");
        log.push('printf を print に書き換えました（%d などの書式指定は手で直してください）');
      }
      if (/\bprintln\b|\bconsole\.log\b/.test(before)) log.push('println / console.log を print に書き換えました');
      /* return 0; など C の終了コードは取り除く */
      if (/^\s*return\s+0\s*;\s*$/.test(line)) { log.push('return 0; はPythonには不要なので取り除きました'); return; }
      line = line.replace(/;\s*$/, '');
      line = line.replace(/\btrue\b/g, 'True').replace(/\bfalse\b/g, 'False').replace(/\bnull\b/g, 'None');
      var bal = balanceParensLine(line);
      if (bal.added) { parenFixed += bal.added; line = bal.line; }
      out.push(line);
    });
    if (parenFixed) log.push('閉じカッコ「)」の不足を ' + parenFixed + '個 補いました');
    out = dedentLines(out);
    /* 先頭・末尾の空行を落とす */
    while (out.length && !out[0].trim()) out.shift();
    while (out.length && !out[out.length - 1].trim()) out.pop();
    /* 重複ログをまとめる */
    var seen = {}, uniq = [];
    log.forEach(function (l) { if (!seen[l]) { seen[l] = 1; uniq.push(l); } });
    return { code: out.join('\n') + '\n', log: uniq };
  }

  /* Python らしいコードを Kotlin へ書き換える（簡単なものだけ） */
  function convertToKotlin(code) {
    var log = [];
    var lines = String(code).split('\n');
    var body = [];
    var inMain = false;
    lines.forEach(function (raw) {
      var line = raw.replace(/\t/g, '    ');
      var m;
      if ((m = line.match(/^\s*def\s+(\w+)\s*\(([^)]*)\)\s*:\s*$/))) {
        if (m[1] === 'main') { inMain = true; log.push('def main(): を fun main() { ... } の形にしました'); return; }
        body.push('fun ' + m[1] + '(' + m[2].trim() + ') {');
        log.push('def ' + m[1] + ' を fun ' + m[1] + ' に書き換えました');
        return;
      }
      if (/^\s*if\s+__name__\s*==/.test(line)) return;
      if (/^\s*main\s*\(\s*\)\s*$/.test(line)) return;
      var before = line;
      line = line.replace(/\bprint\s*\(/g, 'println(')
        .replace(/\bTrue\b/g, 'true').replace(/\bFalse\b/g, 'false').replace(/\bNone\b/g, 'null');
      if (/\bprint\b/.test(before)) log.push('print を println に書き換えました');
      var bal = balanceParensLine(line);
      if (bal.added) { line = bal.line; log.push('閉じカッコ「)」の不足を補いました'); }
      body.push(line);
    });
    body = dedentLines(body);
    while (body.length && !body[0].trim()) body.shift();
    while (body.length && !body[body.length - 1].trim()) body.pop();
    var indented = body.map(function (l) { return l.trim() ? '    ' + l : ''; });
    var seen = {}, uniq = [];
    log.forEach(function (l) { if (!seen[l]) { seen[l] = 1; uniq.push(l); } });
    return { code: 'fun main() {\n' + indented.join('\n') + '\n}\n', log: uniq };
  }

  function converterFor(fromLang, toMode) {
    if (toMode === 'python' && (fromLang === 'kotlin' || fromLang === 'c' || fromLang === 'web')) {
      return function (code) { return convertToPython(code, fromLang); };
    }
    if (toMode === 'kotlin' && fromLang === 'python') return convertToKotlin;
    return null;
  }

  function currentMode() { return window.__gengoMode || 'python'; }
  function editorEl() { return document.getElementById('editor'); }

  function guidanceText(det) {
    return 'このコードは' + det.label + 'の書き方（' + det.reasons.join('、') + '）のようです。' +
      '今は' + LABELS[det.mode] + 'モードなので、このままではエラーになります。' +
      det.label + 'モードに切り替えるか、' + LABELS[det.mode] + 'の書き方に書き換えてください。';
  }

  /* ---------- チェック結果の先頭に案内バナーを出す ---------- */
  function showBanner(det) {
    var box = document.getElementById('issues');
    if (!box) return;
    var old = box.querySelector('.lang-mismatch');
    if (old) old.remove();
    if (!det) return;
    var canConvert = !!converterFor(det.lang, det.mode);
    var div = document.createElement('div');
    div.className = 'issue warn lang-mismatch';
    div.innerHTML =
      '<span class="where">🌐 言語が違うかもしれません</span><br>' +
      '<span class="hint">💡 ' + guidanceText(det) + '</span>' +
      '<div class="diag-actions" style="margin-top:6px;display:flex;gap:8px;flex-wrap:wrap">' +
      '<button type="button" class="diag-jump" data-lang-switch="' + det.lang + '">🔀 ' + det.label + 'モードに切り替える（コードも持っていく）</button>' +
      (canConvert
        ? '<button type="button" class="diag-jump" data-lang-convert="' + det.lang + '">🪄 ' + LABELS[det.mode] + 'に書き換える</button>'
        : '') +
      '</div>';
    box.insertBefore(div, box.firstChild);
  }

  if (typeof renderIssues === 'function') {
    var baseRender = renderIssues;
    renderIssues = function (issues) {
      var r = baseRender(issues);
      try {
        var ed = editorEl();
        showBanner(ed ? detectMismatch(ed.value, currentMode()) : null);
      } catch (e) {}
      return r;
    };
  }

  /* ---------- バナーのボタン ---------- */
  document.addEventListener('click', function (e) {
    var sw = e.target && e.target.closest ? e.target.closest('[data-lang-switch]') : null;
    var cv = e.target && e.target.closest ? e.target.closest('[data-lang-convert]') : null;
    var ed = editorEl();
    if (!ed) return;
    if (sw) {
      var target = sw.getAttribute('data-lang-switch');
      var code = ed.value;
      if (typeof gengoSetMode === 'function') gengoSetMode(target);
      /* 切り替え先にコードを持っていく（既存タブを上書きしないよう新しいタブで開く） */
      setTimeout(function () {
        try {
          if (editorEl().value.trim() && typeof addTab === 'function') {
            addTab('', code);
          } else {
            editorEl().value = code;
            editorEl().dispatchEvent(new Event('input', { bubbles: true }));
          }
          if (typeof runFullCheck === 'function') runFullCheck();
        } catch (err) {}
      }, 60);
    } else if (cv) {
      applyConvert(cv.getAttribute('data-lang-convert'), currentMode());
    }
  });

  function applyConvert(fromLang, toMode) {
    var ed = editorEl();
    var conv = converterFor(fromLang, toMode);
    if (!ed || !conv) return false;
    var before = ed.value;
    var r = conv(before);
    if (r.code === before) return false;
    if (typeof pushHistory === 'function') pushHistory(before);
    ed.value = r.code;
    if (typeof pushHistory === 'function') pushHistory(r.code);
    var fixLog = document.getElementById('fixLog');
    if (fixLog) {
      fixLog.style.display = 'block';
      fixLog.innerHTML = '<b>🪄 ' + LABELS[fromLang] + 'から' + LABELS[toMode] + 'へ書き換えました</b><br>' +
        r.log.map(function (l) { return String(l).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }).join('<br>') +
        '<br>書き換えは簡単なものだけです。残りのエラーはヒントを見て直してください。（⏪ 戻る で元に戻せます）';
    }
    ed.dispatchEvent(new Event('input', { bubbles: true }));
    if (typeof runFullCheck === 'function') runFullCheck();
    return true;
  }

  /* ---------- 自動訂正ボタン：言語違いのときは無反応にしない ---------- */
  var FIX_BUTTONS = { btnFix: 'python', btnCFix: 'c', btnWebFix: 'web', btnKtFix: 'kotlin' };
  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('button') : null;
    if (!btn || !FIX_BUTTONS[btn.id]) return;
    var mode = FIX_BUTTONS[btn.id];
    if (mode !== currentMode()) return;
    var ed = editorEl();
    if (!ed) return;
    var det = detectMismatch(ed.value, mode);
    if (!det) return;
    if (converterFor(det.lang, mode)) {
      /* 書き換えで対応できる場合は、通常の自動訂正の代わりに書き換える */
      e.preventDefault();
      e.stopPropagation();
      applyConvert(det.lang, mode);
    } else {
      /* 書き換えできない組み合わせ：通常の自動訂正は走らせ、案内を先頭に足す */
      setTimeout(function () {
        var fixLog = document.getElementById('fixLog');
        if (!fixLog) return;
        fixLog.style.display = 'block';
        var note = '<b>🌐 言語が違うかもしれません</b><br>' + guidanceText(det) +
          '<br>チェック結果の先頭にある「🔀 ' + det.label + 'モードに切り替える」ボタンを使うと、コードを持ったまま切り替えられます。<br>';
        if (fixLog.innerHTML.indexOf('言語が違うかもしれません') < 0) {
          fixLog.innerHTML = note + fixLog.innerHTML;
        }
      }, 80);
    }
  }, true);

  window.__langDetect = {
    detectMismatch: detectMismatch,
    convertToPython: convertToPython,
    convertToKotlin: convertToKotlin,
    scoreAll: scoreAll
  };
})();
