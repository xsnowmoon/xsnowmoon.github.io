/* ================================================================
   Ver.20261210-07 完全オフライン便利機能
   整形強化／実行結果グラフ／変数変化グラフ／テストケース判定／
   複雑さ表示／似たコード検索／ショートカット一覧・カスタム／
   印刷レイアウト／学習進捗記録／音声読み上げ。
   外部読み込みは追加せず、記録は端末内（localStorage）のみ。
   ================================================================ */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mode() { return window.__gengoMode || 'python'; }
  function editorEl() { return $('editor'); }
  function lsGet(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ---------- 1. コード整形の強化 ---------- */
  // 既存整形の後段：タブ→空白、行末空白、空行の詰め、カンマ後の空白、
  // コメント記号の後の空白、末尾改行、字下げ幅（2/4）の変換。
  // 文字列・コメントの中身は gengoScanLine の切り分けで守る。
  // 元の字下げ幅を判定する（2/3/4/8）。行頭空白の幅の差分で最も多いものを採用。
  // 判定できない場合は言語の慣習（Python/C/Kotlin=4、Web=2）を使う。
  function detectIndentUnit(code, lang) {
    var widths = {}, prev = 0, votes = {};
    String(code).split('\n').forEach(function (line) {
      if (!line.trim()) return;
      var m = line.match(/^[ ]+/);
      var w = m ? m[0].length : 0;
      if (w > 0) widths[w] = (widths[w] || 0) + 1;
      var d = Math.abs(w - prev);
      if (d >= 1 && d <= 8) votes[d] = (votes[d] || 0) + 1;
      prev = w;
    });
    var best = 0, bestN = 0;
    [2, 3, 4, 8].forEach(function (u) {
      var n = (votes[u] || 0) + (widths[u] || 0);
      if (n > bestN) { bestN = n; best = u; }
    });
    if (!best) best = (lang === 'web') ? 2 : 4;
    return best;
  }
  function extraFormat(code, lang, indentWidth) {
    var srcUnit = detectIndentUnit(code, lang);
    var lines = String(code).replace(/\r\n?/g, '\n').split('\n');
    var st = { block: false, tri: null, tpl: false };
    var scanLang = (lang === 'web') ? 'js' : lang;
    var out = lines.map(function (line) {
      var inert = false, segs = null;
      if (typeof gengoScanLine === 'function' && lang !== 'web') {
        try { var r = gengoScanLine(line, st, scanLang); segs = r.segs; inert = r.inert; } catch (e) { segs = null; }
      }
      if (inert) return line.replace(/\s+$/, '');
      var s;
      if (segs) {
        s = segs.map(function (g) {
          if (g.t !== 'code') {
            if (g.t === 'com') return g.s.replace(/^(#|\/\/)(?=\S)/, '$1 ');
            return g.s;
          }
          return g.s.replace(/,(\S)/g, ', $1').replace(/;(\S)/g, '; $1');
        }).join('');
      } else {
        s = line;
      }
      // 行頭タブ→判定した字下げ幅ぶんの空白、字下げ幅変換（元の単位→指定幅）
      var m = s.match(/^[\t ]*/)[0];
      var rest = s.slice(m.length);
      var cols = 0;
      for (var i = 0; i < m.length; i++) cols += (m[i] === '\t') ? srcUnit : 1;
      var units = Math.round(cols / srcUnit);
      var rem = cols - units * srcUnit;
      if (rem < 0) { units = Math.floor(cols / srcUnit); rem = cols - units * srcUnit; }
      var ind = '';
      for (var u = 0; u < units; u++) ind += (indentWidth === 2 ? '  ' : '    ');
      ind += ' '.repeat(Math.max(0, rem));
      return (ind + rest).replace(/\s+$/, '');
    });
    // 空行を最大2行（Python）／1行（その他）に詰める
    var maxBlank = (lang === 'python') ? 2 : 1;
    var res = [], blank = 0;
    out.forEach(function (l) {
      if (l.trim() === '') { blank++; if (blank <= maxBlank && res.length) res.push(''); }
      else { blank = 0; res.push(l); }
    });
    while (res.length && res[res.length - 1] === '') res.pop();
    return res.join('\n') + '\n';
  }
  function computeFormat() {
    var m = mode(), ed = editorEl();
    if (!ed || m === 'text' || m === 'binary') return { error: 'テキスト／バイナリモードでは整形しません。' };
    var before = ed.value;
    if (!before.trim()) return { error: '整形するプログラムがありません。' };
    var width = parseInt(($('toolIndentWidth') || {}).value || '4', 10) === 2 ? 2 : 4;
    var after;
    if (m === 'web' && typeof gengoWebCorrect === 'function') after = gengoWebCorrect(before);
    else if (typeof gengoFormatCode === 'function') after = gengoFormatCode(before, m);
    else after = before;
    after = extraFormat(after, m, width);
    return { before: before, after: after, width: width, srcUnit: detectIndentUnit(before, m) };
  }
  function applyFormat(after) {
    var ed = editorEl(); if (!ed) return;
    if (typeof pushHistory === 'function') pushHistory(ed.value);
    ed.value = after;
    if (typeof pushHistory === 'function') pushHistory(after);
    if (typeof renderEditor === 'function') renderEditor();
    if (typeof runFullCheck === 'function') runFullCheck();
    if (typeof saveTabs === 'function') saveTabs();
  }
  function strongFormat() {
    var r = computeFormat();
    if (r.error) return r.error;
    if (r.after === r.before) return '🧹 整形の必要はありませんでした（すでに整っています）。';
    applyFormat(r.after);
    return '🧹 本格整形しました（字下げ' + r.width + '・演算子とカンマの空白・空行・行末空白・末尾改行をそろえました）。';
  }
  // 変換前後の差分を表示してから適用する（意図しない変換を防ぐ）
  function previewFormat() {
    var box = $('toolFormatDiff'), msg = $('toolFormatMsg');
    var r = computeFormat();
    if (r.error) { if (msg) msg.textContent = r.error; if (box) box.innerHTML = ''; return; }
    if (r.after === r.before) {
      if (msg) msg.textContent = '🧹 整形の必要はありませんでした（すでに整っています）。';
      if (box) box.innerHTML = '';
      return;
    }
    var a = r.before.split('\n'), b = r.after.split('\n');
    var rows = [], changed = 0;
    var max = Math.max(a.length, b.length);
    for (var i = 0; i < max; i++) {
      if (a[i] === b[i]) continue;
      changed++;
      if (rows.length < 200) {
        if (a[i] !== undefined) rows.push('<div style="background:#fde8e8">− ' + esc(a[i]) + '</div>');
        if (b[i] !== undefined) rows.push('<div style="background:#e6f4ea">＋ ' + esc(b[i]) + '</div>');
      }
    }
    if (msg) msg.textContent = '元の字下げ幅は ' + r.srcUnit + ' と判定しました。変更 ' + changed + ' 行です。差分を確認して適用してください。';
    if (!box) { applyFormat(r.after); return; }
    box.innerHTML = '<pre style="max-height:260px;overflow:auto;border:1px solid var(--border,#ccc);padding:8px">' +
      rows.join('') + (changed > 100 ? '<div>…ほかは省略</div>' : '') + '</pre>' +
      '<button type="button" class="tool-btn" id="toolFormatApply">この差分で適用する</button> ' +
      '<button type="button" class="tool-btn" id="toolFormatCancel">やめる</button>';
    $('toolFormatApply').addEventListener('click', function () {
      applyFormat(r.after);
      box.innerHTML = '';
      if (msg) msg.textContent = '🧹 本格整形しました（字下げ' + r.width + '）。気に入らなければ「戻る」で元に戻せます。';
      renderComplexity();
    });
    $('toolFormatCancel').addEventListener('click', function () {
      box.innerHTML = '';
      if (msg) msg.textContent = '整形をやめました（プログラムは変更していません）。';
    });
  }
  // 既存🧹整形ボタンにも後段整形を相乗りさせる
  var btnFormat = $('btnFormat');
  if (btnFormat) btnFormat.addEventListener('click', function () {
    setTimeout(function () {
      var m = mode(), ed = editorEl();
      if (!ed || m === 'text' || m === 'binary' || !ed.value.trim()) return;
      var before = ed.value;
      var after = extraFormat(before, m, 4);
      if (after !== before) {
        ed.value = after;
        if (typeof pushHistory === 'function') pushHistory(after);
        if (typeof renderEditor === 'function') renderEditor();
        if (typeof saveTabs === 'function') saveTabs();
      }
    }, 0);
  });

  /* ---------- グラフ描画（SVG、外部ライブラリなし） ---------- */
  function drawChart(el, values, kind, label) {
    if (!el) return;
    if (!values || values.length < 2) { el.innerHTML = '<p class="tool-note">数値が2個以上あるとグラフを表示します。</p>'; return; }
    var W = 640, H = 220, P = 36;
    var min = Math.min.apply(null, values), max = Math.max.apply(null, values);
    if (min === max) { min -= 1; max += 1; }
    var x = function (i) { return P + (W - P - 10) * i / (values.length - 1); };
    var y = function (v) { return H - 26 - (H - 52) * (v - min) / (max - min); };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" style="max-width:' + W + 'px;background:var(--surface2,#fafafa);border:1px solid var(--border,#ccc);border-radius:8px" role="img" aria-label="' + esc(label || 'グラフ') + '">';
    s += '<line x1="' + P + '" y1="' + (H - 26) + '" x2="' + (W - 10) + '" y2="' + (H - 26) + '" stroke="#999"/>';
    s += '<text x="2" y="' + (y(max) + 4) + '" font-size="11" fill="currentColor">' + esc(max) + '</text>';
    s += '<text x="2" y="' + (y(min) + 4) + '" font-size="11" fill="currentColor">' + esc(min) + '</text>';
    if (kind === 'bar') {
      var bw = Math.max(2, (W - P - 14) / values.length - 2);
      var y0 = y(Math.max(min, Math.min(0, max)));
      values.forEach(function (v, i) {
        var top = Math.min(y(v), y0), h = Math.max(1, Math.abs(y0 - y(v)));
        s += '<rect x="' + (x(i) - bw / 2) + '" y="' + top + '" width="' + bw + '" height="' + h + '" fill="#3984d6"><title>' + (i + 1) + '番目: ' + v + '</title></rect>';
      });
    } else {
      var pts = values.map(function (v, i) { return x(i).toFixed(1) + ',' + y(v).toFixed(1); }).join(' ');
      s += '<polyline points="' + pts + '" fill="none" stroke="#3984d6" stroke-width="2.5"/>';
      values.forEach(function (v, i) {
        s += '<circle cx="' + x(i) + '" cy="' + y(v) + '" r="3" fill="#1565c0"><title>' + (i + 1) + '番目: ' + v + '</title></circle>';
      });
    }
    s += '</svg>';
    var sum = values.reduce(function (a, b) { return a + b; }, 0);
    s += '<p class="tool-note">' + esc(label || '') + '　個数 ' + values.length + '／最小 ' + min + '／最大 ' + max +
      '／平均 ' + Math.round(sum / values.length * 100) / 100 + '／合計 ' + Math.round(sum * 100) / 100 + '</p>';
    el.innerHTML = s;
  }
  function parseNumbers(text) {
    var m = String(text || '').match(/-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g);
    return m ? m.map(Number).filter(function (v) { return isFinite(v); }) : [];
  }

  /* ---------- 2. 実行結果のグラフ表示 ---------- */
  var outGraphKind = 'line';
  // プログラムの標準出力だけを取り出す（システム表示 .csys とエラー .cerr は除く）
  function stdoutOnlyText() {
    var con = $('console'); if (!con) return '';
    var parts = [];
    con.childNodes.forEach(function (n) {
      if (n.nodeType === 3) parts.push(n.textContent);
      else if (n.nodeType === 1 && !n.classList.contains('csys') && !n.classList.contains('cerr')) parts.push(n.textContent);
    });
    return parts.join('');
  }
  function refreshOutGraph() {
    var box = $('outGraphBox'); if (!box) return;
    var vals = parseNumbers(stdoutOnlyText());
    if (vals.length >= 3) {
      box.style.display = 'block';
      drawChart(box, vals.slice(0, 500), outGraphKind, '📈 実行結果の数値グラフ');
    } else box.style.display = 'none';
  }
  (function () {
    var con = $('console');
    if (!con || !con.parentNode) return;
    var box = document.createElement('div');
    box.id = 'outGraphBox'; box.style.display = 'none';
    con.parentNode.insertBefore(box, con.nextSibling);
    var t = null;
    new MutationObserver(function () { clearTimeout(t); t = setTimeout(refreshOutGraph, 400); })
      .observe(con, { childList: true, characterData: true, subtree: true });
  })();

  /* ---------- 3. 変数の変化グラフ ---------- */
  function dbgStepList() {
    try { if (typeof dbgSteps !== 'undefined' && dbgSteps && dbgSteps.length) return dbgSteps; } catch (e) {}
    return [];
  }
  function varSeries(name) {
    return dbgStepList().map(function (st) {
      var v = st && st.vars ? st.vars[name] : undefined;
      var n = parseFloat(String(v).replace(/[^0-9eE+\-.]/g, ''));
      return isFinite(n) ? n : null;
    });
  }
  function renderVarGraph() {
    var sel = $('toolVarSelect'), box = $('toolVarGraph');
    if (!sel || !box) return;
    var steps = dbgStepList();
    if (!steps.length) { box.innerHTML = '<p class="tool-note">ステップ実行（Pythonの「ステップ実行」）を先に行うと、変数の推移をグラフ化できます。</p>'; sel.innerHTML = ''; return; }
    var names = {};
    steps.forEach(function (st) { Object.keys((st && st.vars) || {}).forEach(function (k) { names[k] = true; }); });
    var numeric = Object.keys(names).filter(function (k) {
      return varSeries(k).filter(function (v) { return v !== null; }).length >= 2;
    });
    if (!numeric.length) { box.innerHTML = '<p class="tool-note">数値の変数が見つかりませんでした。</p>'; sel.innerHTML = ''; return; }
    var cur = sel.value;
    sel.innerHTML = numeric.map(function (k) { return '<option value="' + esc(k) + '">' + esc(k) + '</option>'; }).join('');
    if (numeric.indexOf(cur) >= 0) sel.value = cur;
    var series = varSeries(sel.value).map(function (v, i, a) {
      if (v !== null) return v;
      for (var j = i - 1; j >= 0; j--) if (a[j] !== null) return a[j];
      for (var j2 = i + 1; j2 < a.length; j2++) if (a[j2] !== null) return a[j2];
      return 0;
    });
    drawChart(box, series, 'line', '📈 変数「' + sel.value + '」の推移（横軸＝ステップ）');
  }

  /* ---------- 4. テストケース自動判定 ---------- */
  var TC_KEY = 'gengo_testcases_v1';
  function loadCases() { return lsGet(TC_KEY, []); }
  function saveCases(c) { lsSet(TC_KEY, c); }
  function normOut(s) { return String(s == null ? '' : s).replace(/\r\n?/g, '\n').replace(/[ \t]+$/gm, '').replace(/\n+$/, ''); }
  var cRunWaiter = null;
  (function () {
    var prev = window.gengoCOnRunDone;
    window.gengoCOnRunDone = function (result) {
      if (typeof prev === 'function') { try { prev(result); } catch (e) {} }
      if (cRunWaiter) { var w = cRunWaiter; cRunWaiter = null; w(result); }
    };
  })();
  function runCaseC(tc) {
    return new Promise(function (resolve) {
      var stdin = $('cStdin'); if (stdin) stdin.value = tc.input || '';
      var done = false;
      cRunWaiter = function (r) {
        if (!done) { done = true; resolve({ output: r.output || '', status: r.status || 'error', exitCode: (r.exitCode == null ? null : r.exitCode) }); }
      };
      var btn = $('btnCRun');
      if (!btn) { resolve({ output: '', status: 'error', exitCode: null }); return; }
      btn.click();
      setTimeout(function () {
        if (!done) { done = true; cRunWaiter = null; resolve({ output: stdoutOnlyText(), status: 'timeout', exitCode: null }); }
      }, 9000);
    });
  }
  function runCasePy(tc) {
    return new Promise(function (resolve) {
      var ed = editorEl();
      try {
        if (typeof pyodide === 'undefined' || !pyodide || (typeof pyReady !== 'undefined' && !pyReady)) {
          resolve({ output: '（Python実行エンジンがまだ読み込まれていません）', status: 'error', exitCode: null }); return;
        }
      } catch (e) { resolve({ output: '（Python実行エンジンがまだ読み込まれていません）', status: 'error', exitCode: null }); return; }
      var harness = [
        'import sys, io, builtins',
        '_tc_lines = iter(_tc_input.splitlines())',
        '_tc_old_input = builtins.input',
        'builtins.input = lambda prompt="": next(_tc_lines, "")',
        '_tc_buf = io.StringIO(); _tc_old = sys.stdout; sys.stdout = _tc_buf',
        '_tc_err = ""',
        'try:',
        '    exec(compile(_tc_src, "<test>", "exec"), {"__name__": "__main__"})',
        'except BaseException as _e:',
        '    _tc_err = type(_e).__name__ + ": " + str(_e)',
        '    print(_tc_err)',
        'finally:',
        '    sys.stdout = _tc_old',
        '    builtins.input = _tc_old_input',
        '_tc_out = _tc_buf.getvalue()'
      ].join('\n');
      try {
        pyodide.globals.set('_tc_src', ed.value);
        pyodide.globals.set('_tc_input', tc.input || '');
        pyodide.runPythonAsync(harness).then(function () {
          var err = String(pyodide.globals.get('_tc_err') || '');
          resolve({ output: String(pyodide.globals.get('_tc_out') || ''),
                    status: err ? 'error' : 'ok', exitCode: err ? null : 0, error: err });
        }).catch(function (e) { resolve({ output: 'エラー: ' + String(e && e.message || e), status: 'error', exitCode: null }); });
      } catch (e) { resolve({ output: 'エラー: ' + String(e && e.message || e), status: 'error', exitCode: null }); }
    });
  }
  function runAllCases() {
    var cases = loadCases(), box = $('toolCaseResult');
    if (!box) return;
    if (!cases.length) { box.innerHTML = '<p class="tool-note">テストケースが登録されていません。</p>'; return; }
    var m = mode();
    if (m !== 'c' && m !== 'python') { box.innerHTML = '<p class="tool-note">テスト判定は Python／C モードで使えます（現在は ' + esc(m) + '）。</p>'; return; }
    box.innerHTML = '<p>判定中…（' + cases.length + '件）</p>';
    var results = [];
    var chain = Promise.resolve();
    cases.forEach(function (tc, i) {
      chain = chain.then(function () {
        return (m === 'c' ? runCaseC(tc) : runCasePy(tc)).then(function (r) {
          if (typeof r === 'string') r = { output: r, status: 'ok', exitCode: 0 };
          var statusLabel = r.status === 'ok' ? '正常終了'
            : r.status === 'exit' ? '終了コード ' + r.exitCode
            : r.status === 'timeout' ? 'タイムアウト' : '実行エラー';
          results.push({ tc: tc, out: r.output, status: r.status, statusLabel: statusLabel,
                         ok: r.status === 'ok' && normOut(r.output) === normOut(tc.expected) });
        });
      });
    });
    chain.then(function () {
      var okN = results.filter(function (r) { return r.ok; }).length;
      box.innerHTML = '<p><b>結果：' + okN + ' / ' + results.length + ' 件合格</b></p>' +
        '<table><tr><th>ケース</th><th>判定</th><th>終了状態</th><th>実際の出力</th><th>期待する出力</th></tr>' +
        results.map(function (r) {
          return '<tr><td>' + esc(r.tc.name) + '</td><td class="' + (r.ok ? 'tool-ok' : 'tool-ng') + '">' +
            (r.ok ? '○ 合格' : '× 不合格') + '</td><td>' + esc(r.statusLabel) + '</td><td><pre>' + esc(normOut(r.out)) + '</pre></td><td><pre>' +
            esc(normOut(r.tc.expected)) + '</pre></td></tr>';
        }).join('') + '</table>' +
        '<p class="tool-note">出力が一致しても、異常終了・実行エラー・タイムアウトの場合は合格にしません。</p>';
      recordStudyDay();
    });
  }

  /* ---------- 5. コードの複雑さ表示 ---------- */
  function complexity(code, lang) {
    var lines = String(code || '').split('\n');
    var codeLines = 0, commentLines = 0, blank = 0, branches = 0, loops = 0, funcs = 0, maxNest = 0, longLines = 0;
    var st = { block: false, tri: null, tpl: false };
    lines.forEach(function (line) {
      var t = line.trim();
      if (!t) { blank++; return; }
      var masked = line;
      if (typeof gengoScanLine === 'function' && lang !== 'web') {
        try { masked = gengoScanLine(line, st, lang).masked; } catch (e) {}
      }
      if (!masked.trim()) { commentLines++; return; }
      codeLines++;
      if (line.length > 100) longLines++;
      var b = masked.match(/\b(if|else\s+if|elif|case|when|catch|\?[^:]*:)/g);
      branches += b ? b.length : 0;
      branches += (masked.match(/&&|\|\||\band\b|\bor\b/g) || []).length;
      loops += (masked.match(/\b(for|while|do)\b/g) || []).length;
      funcs += (masked.match(/\b(def|function|fun)\b/g) || []).length;
      if (lang === 'python') {
        var ind = (line.match(/^ */)[0].length) / 4;
        if (ind > maxNest) maxNest = Math.floor(ind);
      }
    });
    if (lang !== 'python') {
      var depth = 0, st2 = { block: false, tri: null, tpl: false };
      lines.forEach(function (line) {
        var masked = line;
        if (typeof gengoScanLine === 'function') { try { masked = gengoScanLine(line, st2, lang === 'web' ? 'js' : lang).masked; } catch (e) {} }
        for (var i = 0; i < masked.length; i++) {
          if (masked[i] === '{') { depth++; if (depth > maxNest) maxNest = depth; }
          else if (masked[i] === '}') depth = Math.max(0, depth - 1);
        }
      });
    }
    var cyclomatic = 1 + branches + loops;
    var level = cyclomatic <= 10 ? 'やさしい' : cyclomatic <= 20 ? 'ふつう' : cyclomatic <= 40 ? 'やや複雑' : 'かなり複雑（分けることを検討）';
    return { total: lines.length, codeLines: codeLines, commentLines: commentLines, blank: blank,
      branches: branches, loops: loops, funcs: funcs, maxNest: maxNest, longLines: longLines,
      cyclomatic: cyclomatic, level: level };
  }
  function renderComplexity() {
    var box = $('toolComplexity'); if (!box) return;
    var ed = editorEl(); var c = complexity(ed ? ed.value : '', mode());
    box.innerHTML = '<table>' +
      '<tr><th>行数（全体／コード／コメント／空行）</th><td>' + c.total + ' ／ ' + c.codeLines + ' ／ ' + c.commentLines + ' ／ ' + c.blank + '</td></tr>' +
      '<tr><th>分岐の数（if・case・&& など）</th><td>' + c.branches + '</td></tr>' +
      '<tr><th>繰り返しの数（for・while）</th><td>' + c.loops + '</td></tr>' +
      '<tr><th>関数の数</th><td>' + c.funcs + '</td></tr>' +
      '<tr><th>ネスト（入れ子）の最大の深さ</th><td>' + c.maxNest + '</td></tr>' +
      '<tr><th>長い行（100文字超）</th><td>' + c.longLines + '</td></tr>' +
      '<tr><th>複雑さの目安（循環的複雑度）</th><td><b>' + c.cyclomatic + '</b>（' + esc(c.level) + '）</td></tr></table>' +
      '<p class="tool-note">目安です。10以下なら読みやすく、20を超えたら関数に分けることを考えましょう。</p>';
  }

  /* ---------- 6. 似たコード検索 ---------- */
  var PY_SAMPLES = [
    { name: '合計と平均', code: 'scores = [80, 90, 70]\ntotal = sum(scores)\nprint(total, total / len(scores))\n' },
    { name: 'forで繰り返し', code: 'for i in range(1, 6):\n    print(i * i)\n' },
    { name: 'ifで分岐', code: 'score = 72\nif score >= 60:\n    print("合格")\nelse:\n    print("不合格")\n' },
    { name: '関数を作る', code: 'def add(a, b):\n    return a + b\n\nprint(add(3, 5))\n' },
    { name: '辞書を使う', code: 'person = {"name": "さくら", "age": 16}\nprint(person["name"], person["age"])\n' },
    { name: 'ファイル読み書き', code: 'with open("memo.txt", "w", encoding="utf-8") as f:\n    f.write("こんにちは\\n")\n' }
  ];
  function collectSamples() {
    var out = [];
    PY_SAMPLES.forEach(function (s) { out.push({ mode: 'python', name: s.name, code: s.code }); });
    try {
      if (typeof GENGO_C_SAMPLES !== 'undefined') Object.keys(GENGO_C_SAMPLES).forEach(function (k) {
        (GENGO_C_SAMPLES[k] || []).forEach(function (s) { out.push({ mode: 'c', name: s.name, code: s.code }); });
      });
    } catch (e) {}
    try {
      if (typeof GENGO_WEB_SAMPLES !== 'undefined') GENGO_WEB_SAMPLES.forEach(function (s) { out.push({ mode: 'web', name: s.name, code: s.code }); });
    } catch (e) {}
    try {
      if (typeof GENGO_KT_SAMPLES !== 'undefined') GENGO_KT_SAMPLES.forEach(function (s) { out.push({ mode: 'kotlin', name: s.name, code: s.code }); });
    } catch (e) {}
    return out;
  }
  function tokenSet(code) {
    var set = {};
    (String(code || '').toLowerCase().match(/[a-z_][a-z0-9_]*|#[a-z]+|<[a-z]+/g) || []).forEach(function (t) { set[t] = true; });
    return set;
  }
  function searchSimilar() {
    var box = $('toolSimilar'); if (!box) return;
    var ed = editorEl(), q = ($('toolSimilarQ') || {}).value || '';
    var base = tokenSet((ed ? ed.value : '') + ' ' + q + ' ' + q + ' ' + q);
    var baseKeys = Object.keys(base);
    if (!baseKeys.length) { box.innerHTML = '<p class="tool-note">エディタにコードを書くか、キーワードを入れてください。</p>'; return; }
    var m = mode();
    var scored = collectSamples().map(function (s) {
      var ts = tokenSet(s.name + ' ' + s.code);
      var hit = baseKeys.filter(function (k) { return ts[k]; }).length;
      var score = hit / Math.max(1, Math.min(baseKeys.length, Object.keys(ts).length));
      if (s.mode === m) score *= 1.3;
      return { s: s, score: score, hit: hit };
    }).filter(function (r) { return r.hit > 0; })
      .sort(function (a, b) { return b.score - a.score; }).slice(0, 10);
    if (!scored.length) { box.innerHTML = '<p class="tool-note">似たサンプルが見つかりませんでした。</p>'; return; }
    box.innerHTML = '<table><tr><th>似ている度</th><th>モード</th><th>サンプル名</th><th></th></tr>' +
      scored.map(function (r, i) {
        return '<tr><td>' + Math.round(Math.min(1, r.score) * 100) + '%</td><td>' + esc(r.s.mode) + '</td><td>' + esc(r.s.name) +
          '</td><td><button type="button" class="tool-btn" data-similar="' + i + '">エディタへ入れる</button></td></tr>';
      }).join('') + '</table>';
    box.querySelectorAll('[data-similar]').forEach(function (b) {
      b.addEventListener('click', function () {
        var r = scored[parseInt(b.getAttribute('data-similar'), 10)];
        var ed2 = editorEl(); if (!ed2 || !r) return;
        if (typeof pushHistory === 'function') pushHistory(ed2.value);
        ed2.value = r.s.code;
        if (typeof pushHistory === 'function') pushHistory(ed2.value);
        if (typeof renderEditor === 'function') renderEditor();
        if (typeof runFullCheck === 'function') runFullCheck();
        closePanel();
      });
    });
  }

  /* ---------- 7. キーボードショートカット一覧とカスタム ---------- */
  var SC_KEY = 'gengo_shortcuts_v1';
  var SC_ACTIONS = [
    { id: 'check', label: 'チェックする', def: 'Ctrl+Shift+K', run: function () { var b = $('btnCheck'); if (b) b.click(); } },
    { id: 'run', label: '実行する（現在のモード）', def: 'Ctrl+Shift+R', run: function () {
        var m = mode();
        var b = m === 'c' ? $('btnCRun') : m === 'web' ? $('btnWebRunJs') : $('btnRun');
        if (b) b.click();
      } },
    { id: 'format', label: '本格整形', def: 'Ctrl+Shift+F', run: function () { strongFormat(); } },
    { id: 'panel', label: '便利機能パネルを開く／閉じる', def: 'Ctrl+Shift+T', run: function () { togglePanel(); } },
    { id: 'print', label: '印刷用レイアウトで印刷', def: 'Ctrl+Shift+P', run: function () { printLayout(); } },
    { id: 'speak', label: 'エラー解説を読み上げる／止める', def: 'Ctrl+Shift+S', run: function () { toggleSpeak(); } }
  ];
  function loadShortcuts() {
    var saved = lsGet(SC_KEY, {});
    var map = {};
    SC_ACTIONS.forEach(function (a) { map[a.id] = saved[a.id] || a.def; });
    return map;
  }
  function comboOf(e) {
    var parts = [];
    if (e.ctrlKey || e.metaKey) parts.push('Ctrl');
    if (e.altKey) parts.push('Alt');
    if (e.shiftKey) parts.push('Shift');
    var k = e.key;
    if (['Control', 'Alt', 'Shift', 'Meta'].indexOf(k) >= 0) return null;
    parts.push(k.length === 1 ? k.toUpperCase() : k);
    return parts.join('+');
  }
  document.addEventListener('keydown', function (e) {
    var combo = comboOf(e); if (!combo) return;
    var map = loadShortcuts();
    for (var i = 0; i < SC_ACTIONS.length; i++) {
      if (map[SC_ACTIONS[i].id] === combo) {
        e.preventDefault();
        try { SC_ACTIONS[i].run(); } catch (err) {}
        return;
      }
    }
  });
  function renderShortcuts() {
    var box = $('toolShortcuts'); if (!box) return;
    var map = loadShortcuts();
    box.innerHTML = '<table><tr><th>操作</th><th>キー</th><th></th></tr>' +
      SC_ACTIONS.map(function (a) {
        return '<tr><td>' + esc(a.label) + '</td><td><b>' + esc(map[a.id]) + '</b></td>' +
          '<td><button type="button" class="tool-btn" data-sc="' + a.id + '">変更（押してキーを入力）</button></td></tr>';
      }).join('') + '</table>' +
      '<button type="button" class="tool-btn" id="toolScReset">標準に戻す</button>' +
      '<p class="tool-note">変更はこの端末に保存されます。ブラウザ標準のキーと重なる場合はブラウザ側が優先されることがあります。</p>';
    box.querySelectorAll('[data-sc]').forEach(function (b) {
      b.addEventListener('click', function () {
        b.textContent = 'キーを押してください…（Escで中止）';
        function handler(e) {
          e.preventDefault(); e.stopPropagation();
          document.removeEventListener('keydown', handler, true);
          if (e.key === 'Escape') { renderShortcuts(); return; }
          var combo = comboOf(e);
          if (!combo) { renderShortcuts(); return; }
          var saved = lsGet(SC_KEY, {});
          saved[b.getAttribute('data-sc')] = combo;
          lsSet(SC_KEY, saved);
          renderShortcuts();
        }
        document.addEventListener('keydown', handler, true);
      });
    });
    var reset = $('toolScReset');
    if (reset) reset.addEventListener('click', function () { try { localStorage.removeItem(SC_KEY); } catch (e) {} renderShortcuts(); });
  }

  /* ---------- 8. 印刷用レイアウト ---------- */
  function printLayout() {
    var area = $('printArea');
    if (!area) { area = document.createElement('div'); area.id = 'printArea'; document.body.appendChild(area); }
    var ed = editorEl();
    var issues = $('issues');
    var now = new Date();
    area.innerHTML = '<h1>言語職人　プログラム印刷</h1>' +
      '<p>モード：' + esc(mode()) + '　印刷日：' + now.getFullYear() + '/' + (now.getMonth() + 1) + '/' + now.getDate() + '</p>' +
      '<h2>プログラム</h2><pre>' + esc(ed ? ed.value : '') + '</pre>' +
      '<h2>チェック結果・解説</h2><pre>' + esc(issues ? issues.textContent.trim() : '') + '</pre>' +
      '<p>Snow Moon</p>';
    window.print();
  }

  /* ---------- 9. 学習進捗の記録 ---------- */
  var PROG_KEY = 'gengo_progress_v1';
  function todayStr(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function recordStudyDay() {
    var p = lsGet(PROG_KEY, { days: [] });
    p.days = p.days || [];
    var t = todayStr();
    if (p.days.indexOf(t) < 0) { p.days.push(t); p.days.sort(); lsSet(PROG_KEY, p); }
  }
  function streakDays(days) {
    if (!days || !days.length) return 0;
    var set = {}; days.forEach(function (d) { set[d] = true; });
    var cur = new Date();
    if (!set[todayStr(cur)]) cur.setDate(cur.getDate() - 1);
    var n = 0;
    while (set[todayStr(cur)]) { n++; cur.setDate(cur.getDate() - 1); }
    return n;
  }
  function renderProgress() {
    var box = $('toolProgress'); if (!box) return;
    // 進捗の表示だけでは学習日に数えない（実際に学習したときに記録する）
    var p = lsGet(PROG_KEY, { days: [] });
    var solved = lsGet('pychecker_cprob_solved', []);
    var total = 45;
    try { if (typeof GENGO_C_PROBLEMS !== 'undefined') total = GENGO_C_PROBLEMS.reduce(function (a, t) { return a + t.problems.length; }, 0); } catch (e) {}
    var learn = lsGet('gengo_learn_v1', {});
    var quiz = learn.quiz || { ok: 0, ng: 0 };
    var quizTotal = quiz.ok + quiz.ng;
    box.innerHTML = '<table>' +
      '<tr><th>C問題集の正解</th><td>' + solved.length + ' / ' + total + ' 問（' + Math.round(solved.length / total * 100) + '%）</td></tr>' +
      '<tr><th>理解度チェックの正答率</th><td>' + (quizTotal ? Math.round(quiz.ok / quizTotal * 100) + '%（正解 ' + quiz.ok + '／' + quizTotal + '）' : 'まだ記録がありません') + '</td></tr>' +
      '<tr><th>連続学習日数</th><td><b>' + streakDays(p.days) + ' 日</b>（学習した日は合計 ' + (p.days || []).length + ' 日）</td></tr></table>' +
      '<button type="button" class="tool-btn" id="toolProgClear">🗑 学習進捗の記録を削除</button>' +
      '<p class="tool-note">記録はこの端末の中だけに保存されます。削除しても問題集の✓や学習ノートは消えません。</p>';
    var clr = $('toolProgClear');
    if (clr) clr.addEventListener('click', function () {
      try { localStorage.removeItem(PROG_KEY); } catch (e) {}
      renderProgress();
    });
  }
  ['btnCheck', 'btnRun', 'btnCRun', 'btnCProbRun', 'btnWebRunJs'].forEach(function (id) {
    var b = $(id);
    if (b) b.addEventListener('click', recordStudyDay);
  });

  /* ---------- 10. 音声読み上げ ---------- */
  var speaking = false;
  function speakText(text) {
    if (!('speechSynthesis' in window)) { alert('このブラウザは音声読み上げに対応していません。'); return; }
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(String(text || '').slice(0, 3000));
    u.lang = 'ja-JP';
    var rate = parseFloat(($('toolSpeakRate') || {}).value || '1');
    if (isFinite(rate)) u.rate = rate;
    var voices = speechSynthesis.getVoices().filter(function (v) { return /^ja/i.test(v.lang); });
    if (voices.length) u.voice = voices[0];
    u.onend = function () { speaking = false; updateSpeakBtn(); };
    u.onerror = function () { speaking = false; updateSpeakBtn(); };
    speaking = true; updateSpeakBtn();
    speechSynthesis.speak(u);
  }
  function updateSpeakBtn() {
    var b = $('toolSpeakBtn');
    if (b) b.textContent = speaking ? '⏹ 読み上げを止める' : '🔊 エラー解説を読み上げる';
  }
  function toggleSpeak() {
    if (speaking && 'speechSynthesis' in window) {
      speechSynthesis.cancel(); speaking = false; updateSpeakBtn(); return;
    }
    var issues = $('issues');
    var text = issues ? issues.textContent.trim() : '';
    if (!text) text = 'チェック結果がありません。先にチェックしてください。';
    speakText(text);
  }

  /* ---------- パネル ---------- */
  function closePanel() { var m = $('toolModal'); if (m) m.style.display = 'none'; }
  function togglePanel() {
    var m = $('toolModal'); if (!m) return;
    if (m.style.display === 'flex') closePanel();
    else { renderAll(); m.style.display = 'flex'; }
  }
  function renderCases() {
    var box = $('toolCaseList'); if (!box) return;
    var cases = loadCases();
    box.innerHTML = cases.length
      ? '<table><tr><th>名前</th><th>入力</th><th>期待する出力</th><th></th></tr>' + cases.map(function (tc, i) {
          return '<tr><td>' + esc(tc.name) + '</td><td><pre>' + esc(tc.input) + '</pre></td><td><pre>' + esc(tc.expected) +
            '</pre></td><td><button type="button" class="tool-btn" data-delcase="' + i + '">削除</button></td></tr>';
        }).join('') + '</table>'
      : '<p class="tool-note">まだ登録がありません。下の欄に入力と期待する出力を書いて「追加」してください。</p>';
    box.querySelectorAll('[data-delcase]').forEach(function (b) {
      b.addEventListener('click', function () {
        var c = loadCases();
        c.splice(parseInt(b.getAttribute('data-delcase'), 10), 1);
        saveCases(c); renderCases();
      });
    });
  }
  function renderAll() {
    renderComplexity(); renderVarGraph(); renderCases(); renderShortcuts(); renderProgress(); updateSpeakBtn();
    var ta = $('toolGraphText');
    if (ta && !ta.value) ta.value = stdoutOnlyText().trim();
  }
  function ensurePanel() {
    if ($('toolModal')) return;
    var btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'btnTools'; btn.className = 'manual-btn';
    btn.textContent = '🧰 便利機能';
    btn.title = '整形強化・グラフ・テスト判定・複雑さ・似たコード・ショートカット・印刷・学習進捗・読み上げ（完全オフライン）';
    var anchor = $('btnLearn') || $('btnManual');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(btn, anchor.nextSibling);
    else document.body.appendChild(btn);
    var modal = document.createElement('div');
    modal.id = 'toolModal';
    modal.innerHTML = '<div class="box">' +
      '<button type="button" class="tool-btn" id="toolClose" style="float:right">✕ 閉じる</button>' +
      '<h2>🧰 便利機能（完全オフライン）</h2>' +

      '<h3>1. コード整形の強化</h3>' +
      '<p class="tool-note">既存の🧹整形に加えて、タブ→空白・カンマ後の空白・空行の詰め・行末空白・末尾改行までそろえます。文字列とコメントの中身は変えません。</p>' +
      '<label>字下げ幅 <select id="toolIndentWidth"><option value="4">4</option><option value="2">2</option></select></label> ' +
      '<button type="button" class="tool-btn" id="toolFormatBtn">🧹 本格整形する（差分を確認）</button> <span id="toolFormatMsg"></span><div id="toolFormatDiff"></div>' +

      '<h3>2. 実行結果のグラフ表示</h3>' +
      '<p class="tool-note">実行結果に数値が3個以上あると、コンソールの下にも自動でグラフが出ます。ここでは貼り付けた数値もグラフ化できます。</p>' +
      '<textarea id="toolGraphText" placeholder="数値を貼り付け（改行・空白・カンマ区切り）"></textarea>' +
      '<button type="button" class="tool-btn" id="toolGraphFromConsole">実行結果から取り込む</button>' +
      '<button type="button" class="tool-btn" id="toolGraphLine">折れ線グラフ</button>' +
      '<button type="button" class="tool-btn" id="toolGraphBar">棒グラフ</button>' +
      '<div id="toolGraph"></div>' +

      '<h3>3. 変数の変化グラフ</h3>' +
      '<label>変数 <select id="toolVarSelect"></select></label> ' +
      '<button type="button" class="tool-btn" id="toolVarBtn">グラフを更新</button>' +
      '<div id="toolVarGraph"></div>' +

      '<h3>4. テストケース自動判定</h3>' +
      '<p class="tool-note">入力と期待する出力を登録しておくと、Python／C のプログラムをまとめて判定します。登録はこの端末に保存されます。</p>' +
      '<div id="toolCaseList"></div>' +
      '<input type="text" id="toolCaseName" placeholder="ケース名（例：ケース1）" style="width:40%">' +
      '<textarea id="toolCaseInput" placeholder="入力（標準入力へ渡す内容）"></textarea>' +
      '<textarea id="toolCaseExpected" placeholder="期待する出力"></textarea>' +
      '<button type="button" class="tool-btn" id="toolCaseAdd">＋ テストケースを追加</button>' +
      '<button type="button" class="tool-btn" id="toolCaseRun">▶ 全部判定する</button>' +
      '<div id="toolCaseResult"></div>' +

      '<h3>5. コードの複雑さ表示</h3><div id="toolComplexity"></div>' +
      '<button type="button" class="tool-btn" id="toolComplexityBtn">再計算</button>' +

      '<h3>6. 似たコード検索</h3>' +
      '<p class="tool-note">今のコード（とキーワード）に似た書き方のサンプルを、サンプル集から探します。</p>' +
      '<input type="search" id="toolSimilarQ" placeholder="キーワード（例：malloc、for、button）" style="width:55%"> ' +
      '<button type="button" class="tool-btn" id="toolSimilarBtn">🔍 似たコードを探す</button>' +
      '<div id="toolSimilar"></div>' +

      '<h3>7. キーボードショートカット一覧とカスタム</h3><div id="toolShortcuts"></div>' +

      '<h3>8. 印刷用レイアウト</h3>' +
      '<p class="tool-note">コード＋チェック結果・解説だけをきれいに印刷します（PDF保存も印刷画面から選べます）。</p>' +
      '<button type="button" class="tool-btn" id="toolPrintBtn">🖨 印刷する</button>' +

      '<h3>9. 学習進捗の記録</h3><div id="toolProgress"></div>' +

      '<h3>10. 音声読み上げ</h3>' +
      '<p class="tool-note">端末の音声合成でエラー解説を読み上げます（オフラインで使えます）。</p>' +
      '<label>速さ <select id="toolSpeakRate"><option value="0.8">ゆっくり</option><option value="1" selected>ふつう</option><option value="1.3">速い</option></select></label> ' +
      '<button type="button" class="tool-btn" id="toolSpeakBtn">🔊 エラー解説を読み上げる</button>' +
      '</div>';
    document.body.appendChild(modal);
    var printArea = document.createElement('div');
    printArea.id = 'printArea';
    document.body.appendChild(printArea);

    btn.addEventListener('click', togglePanel);
    modal.addEventListener('click', function (e) {
      if (e.target === modal || e.target.id === 'toolClose') closePanel();
    });
    $('toolFormatBtn').addEventListener('click', previewFormat);
    $('toolGraphFromConsole').addEventListener('click', function () {
      $('toolGraphText').value = stdoutOnlyText().trim();
      drawChart($('toolGraph'), parseNumbers($('toolGraphText').value), outGraphKind, '📈 数値グラフ');
    });
    $('toolGraphLine').addEventListener('click', function () {
      outGraphKind = 'line';
      drawChart($('toolGraph'), parseNumbers($('toolGraphText').value), 'line', '📈 数値グラフ');
      refreshOutGraph();
    });
    $('toolGraphBar').addEventListener('click', function () {
      outGraphKind = 'bar';
      drawChart($('toolGraph'), parseNumbers($('toolGraphText').value), 'bar', '📊 数値グラフ');
      refreshOutGraph();
    });
    $('toolVarBtn').addEventListener('click', renderVarGraph);
    $('toolVarSelect').addEventListener('change', renderVarGraph);
    $('toolCaseAdd').addEventListener('click', function () {
      var cases = loadCases();
      cases.push({
        name: $('toolCaseName').value.trim() || ('ケース' + (cases.length + 1)),
        input: $('toolCaseInput').value,
        expected: $('toolCaseExpected').value
      });
      saveCases(cases);
      $('toolCaseName').value = ''; $('toolCaseInput').value = ''; $('toolCaseExpected').value = '';
      renderCases();
    });
    $('toolCaseRun').addEventListener('click', runAllCases);
    $('toolComplexityBtn').addEventListener('click', renderComplexity);
    $('toolSimilarBtn').addEventListener('click', searchSimilar);
    $('toolPrintBtn').addEventListener('click', printLayout);
    $('toolSpeakBtn').addEventListener('click', toggleSpeak);
  }
  ensurePanel();
  // 起動しただけでは学習日に数えない
  window.__gengoRecordStudyDay = recordStudyDay;
  window.__toolExt = {
    extraFormat: extraFormat, strongFormat: strongFormat, complexity: complexity,
    parseNumbers: parseNumbers, drawChart: drawChart, searchSimilar: searchSimilar,
    renderVarGraph: renderVarGraph, runAllCases: runAllCases, printLayout: printLayout,
    toggleSpeak: toggleSpeak, togglePanel: togglePanel, streakDays: streakDays,
    detectIndentUnit: detectIndentUnit, previewFormat: previewFormat,
    stdoutOnlyText: stdoutOnlyText, recordStudyDay: recordStudyDay
  };
})();
