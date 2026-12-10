/* ================================================================
   Cステップ実行＆Cモードの実行結果表示（Ver.20261201-09 で追加）
   ---------------------------------------------------------------------
   役割は3つです。
   (1) Cモードでも「🖥 実行結果」の見出しとコンソール（#console）を
       表示する。モード切替の処理（gengoApplyModeUI）は、Python 以外
       のモードでは実行結果まわりを一律に隠す作りで、そのせいで
       C の実行結果が画面に出なかった。ここで包み直し、Cモードの
       ときだけ見出しとコンソールを元に戻す（Python 用の注釈文と
       Python のステップ実行パネルは隠れたまま）。
   (2) C のステップ実行。ソースの文の先頭へ記録用の呼び出しを
       差し込む「計装（instrumentation）」方式で、内蔵 PicoC で
       一度実行して「行番号・変数の値・そこまでの出力」を記録し、
       Python のステップ実行と同じ場所・操作で再生する。
       実行には C実行用<script> と同じ Worker の仕組みを使うが、
       問題集の判定（window.gengoCOnRunDone）には触れない。
   (3) 計装と記録の読み出し（gengoCInstrument／gengoCParseTrace）。
       テスト・保守用に window へも公開する。
   ================================================================ */
(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }
  function escHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* ---------- (1) Cモードでの実行結果コンソールの表示 ---------- */
  function applyCModeVis() {
    var isC = window.__gengoMode === 'c';
    if (isC) {
      document.querySelectorAll('h2.sec').forEach(function (h) {
        if (h.textContent.indexOf('実行結果') >= 0) h.style.display = '';
      });
      var box = $('console');
      if (box) box.style.display = '';
    } else {
      hideCDebug();
    }
  }
  if (typeof gengoApplyModeUI === 'function') {
    var prevApplyModeUI = gengoApplyModeUI;
    gengoApplyModeUI = function () { prevApplyModeUI(); applyCModeVis(); };
  }

  /* ---------- (2) ステップ実行の再生 ---------- */
  var cDbgSteps = [], cDbgIdx = -1, cDbgOutText = '', cDbgRunning = false;

  function showCDbgStep(i) {
    if (!cDbgSteps.length) return;
    cDbgIdx = Math.max(0, Math.min(i, cDbgSteps.length - 1));
    var st = cDbgSteps[cDbgIdx];
    window.__debugLine = st.line;
    var editorEl = $('editor');
    if (editorEl) editorEl.scrollTop = Math.max(0, (st.line - 3) * 22.4);
    if (typeof renderEditor === 'function') renderEditor();
    $('cDbgInfo').textContent =
      (cDbgIdx + 1) + ' / ' + cDbgSteps.length + ' ステップ・' + st.line + ' 行目';
    var vars = st.vars || {};
    var keys = Object.keys(vars);
    $('cDbgVars').innerHTML = keys.length
      ? '<tr><th>名前</th><th>値</th></tr>' + keys.map(function (k) {
          return '<tr><td>' + escHtml(k) + '</td><td>' + escHtml(vars[k]) + '</td></tr>';
        }).join('')
      : '<tr><td>（変数はまだありません）</td></tr>';
    $('cDbgOut').textContent = cDbgOutText.slice(0, st.outLen);
  }

  function hideCDebug() {
    var panel = $('cDebugPanel');
    if (panel && panel.style.display !== 'none') {
      panel.style.display = 'none';
      if (window.__debugLine) {
        window.__debugLine = 0;
        if (typeof renderEditor === 'function') renderEditor();
      }
    }
  }

  /* 計装したプログラムを Worker で実行し、生の出力を返す。
     通常実行（gengoCRunExec）とは別経路で、判定には触れない。
     ファイル入出力は空の仮ファイルから始める（通常実行と共有しない） */
  function gengoCStepRun(code, stdin, cb) {
    var worker = null, url = null, finished = false, raw = '';
    var decoder = new TextDecoder('utf-8');
    var timer = setTimeout(function () { finish({ status: 'timeout', raw: raw }); }, 5000);
    function finish(res) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      if (worker) { try { worker.terminate(); } catch (e) {} }
      if (url) { try { URL.revokeObjectURL(url); } catch (e) {} }
      cb(res);
    }
    try {
      var b64 = $('gengoPicocWasmB64').textContent.replace(/\s+/g, '');
      var src = $('gengoCWorkerSrc').textContent.replace('__PICOC_WASM_B64_HERE__', b64);
      url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
      worker = new Worker(url);
    } catch (e) {
      finish({ status: 'error', raw: '' });
      return;
    }
    worker.onmessage = function (ev) {
      var m = ev.data || {};
      if (m.type === 'out') {
        raw += decoder.decode(new Uint8Array(m.chunk), { stream: true });
      } else if (m.type === 'done') {
        raw += decoder.decode();
        finish({ status: m.ok ? (m.exitCode === 0 ? 'ok' : 'exit') : 'error', raw: raw, error: m.error || '' });
      }
    };
    worker.onerror = function () { finish({ status: 'error', raw: raw }); };
    worker.postMessage({ cmd: 'run', code: code, stdin: stdin, files: {} });
  }

  /* PicoC のエラーメッセージ（main.c:行:列）の行番号は、計装で
     先頭に1行足したぶんずれるので、表示時に差し引く */
  function adjustErrLines(text) {
    return String(text).replace(/main\.c:(\d+):/g, function (w, n) {
      var v = parseInt(n, 10) - 1;
      return 'main.c:' + (v >= 1 ? v : 1) + ':';
    });
  }

  var btnCDebug = $('btnCDebug');
  if (btnCDebug) btnCDebug.addEventListener('click', function () {
    if (cDbgRunning) return;
    var editorEl = $('editor');
    if (!editorEl) return;
    var code = editorEl.value;
    var panel = $('cDebugPanel');
    panel.style.display = 'block';
    $('cDbgInfo').textContent = '実行中…（ステップを記録しています）';
    $('cDbgNote').textContent = '';
    $('cDbgVars').innerHTML = '';
    $('cDbgOut').textContent = '';
    if (panel.scrollIntoView) { try { panel.scrollIntoView({ block: 'nearest' }); } catch (e) {} }
    if (!code || !code.replace(/\s+/g, '')) {
      $('cDbgInfo').textContent = '0 ステップ';
      $('cDbgNote').textContent = 'プログラムが空です。まず C のプログラムを書いてから押してください。';
      return;
    }
    var inst = null;
    try { inst = gengoCInstrument(code); } catch (e) { inst = null; }
    if (!inst || !inst.ok) {
      $('cDbgInfo').textContent = '0 ステップ';
      $('cDbgNote').textContent = (inst && inst.reason) || 'ステップ実行ができませんでした。';
      return;
    }
    cDbgRunning = true;
    btnCDebug.disabled = true;
    gengoCStepRun(inst.code, ($('cStdin') ? $('cStdin').value : ''), function (res) {
      cDbgRunning = false;
      btnCDebug.disabled = false;
      var parsed = gengoCParseTrace(res.raw || '');
      cDbgSteps = parsed.steps;
      cDbgOutText = parsed.out;
      var note = '';
      if (res.status === 'timeout') {
        note = '5秒を超えたので、途中で止めました（無限ループの可能性があります）。途中までの記録を再生できます。';
      } else if (res.status === 'error' || res.status === 'exit') {
        var mErr = /main\.c:\d+:\d+ [^\n]*/.exec(parsed.out);
        var tail = parsed.out.replace(/\s+$/, '').split('\n').pop() || '';
        note = 'エラーで終了しました：' + adjustErrLines(mErr ? mErr[0] : tail);
      } else if (cDbgSteps.length >= 3000) {
        note = 'ステップ数が上限（3000）に達したため、途中までの記録です。';
      }
      $('cDbgNote').textContent = note;
      if (cDbgSteps.length) {
        showCDbgStep(0);
      } else {
        window.__debugLine = 0;
        if (typeof renderEditor === 'function') renderEditor();
        $('cDbgInfo').textContent = '0 ステップ';
        if (!note) $('cDbgNote').textContent = 'ステップが記録されませんでした。';
      }
    });
  });

  function on(id, fn) { var el = $(id); if (el) el.addEventListener('click', fn); }
  on('cDbgFirst', function () { showCDbgStep(0); });
  on('cDbgPrev', function () { showCDbgStep(cDbgIdx - 1); });
  on('cDbgNext', function () { showCDbgStep(cDbgIdx + 1); });
  on('cDbgLast', function () { showCDbgStep(cDbgSteps.length - 1); });
  on('cDbgNextBp', function () {
    if (!cDbgSteps.length) return;
    var bps = (typeof dbgBreakpoints !== 'undefined') ? dbgBreakpoints : null;
    if (bps) {
      for (var i = cDbgIdx + 1; i < cDbgSteps.length; i++) {
        if (bps.has(cDbgSteps[i].line)) { showCDbgStep(i); return; }
      }
    }
    showCDbgStep(cDbgSteps.length - 1);
  });
  on('cDbgClose', function () { hideCDebug(); });

  /* テスト・保守用に公開する入口 */
  window.gengoCInstrument = gengoCInstrument;
  window.gengoCParseTrace = gengoCParseTrace;

  applyCModeVis();
})();

/* =====================================================================
   言語職人 Cステップ実行：ソース計装（instrumentation）
   ---------------------------------------------------------------------
   ・元の C ソースをトークンに分け、文の先頭へ「記録用の呼び出し」
     { __gt_begin(行番号); __gt_v○("変数名", 変数); ... } を差し込む。
   ・差し込んだプログラムを PicoC で一度実行すると、標準出力の中に
     制御文字 \001 で始まる記録行（STEP／V）が混ざって出てくる。
     本体側はそれを取り出してステップ列にし、再生する。
   ・意味を変えないための工夫：
     - 差し込みは「ブロック内の文の先頭」と「波括弧の無い制御文の
       本体を { } で包んだ内側」だけに行う（if の直後など、文が
       切り離される場所には差し込まない）。
     - 文字列・文字リテラル・コメント・プリプロセッサ行の中は
       トークン化の段階で対象外。
     - 記録用関数の宣言（1行）だけを先頭に足し、本体は末尾に足す
       ので、行番号はずれにくい（エラー表示では 1 行ぶん差し引く）。
   ===================================================================== */

/* ---------- トークン化 ---------- */
function gengoCTokenize(src) {
  var toks = [];
  var i = 0, line = 1, n = src.length;
  function isIdStart(c) { return /[A-Za-z_$]/.test(c) || c.charCodeAt(0) >= 0x80; }
  function isIdChar(c) { return /[A-Za-z0-9_$]/.test(c) || c.charCodeAt(0) >= 0x80; }
  while (i < n) {
    var c = src[i];
    if (c === '\n') { line++; i++; continue; }
    if (c === ' ' || c === '\t' || c === '\r' || c === '\f' || c === '\v') { i++; continue; }
    if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') {
      i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') line++; i++; }
      i = Math.min(n, i + 2);
      continue;
    }
    var start = i, startLine = line;
    if (c === '#') {
      /* 行頭（空白だけが前にある）の # はプリプロセッサ行として丸ごと1トークン */
      var j = i - 1, onlyWs = true;
      while (j >= 0 && src[j] !== '\n') {
        if (src[j] !== ' ' && src[j] !== '\t' && src[j] !== '\r') { onlyWs = false; break; }
        j--;
      }
      if (onlyWs) {
        while (i < n && src[i] !== '\n') {
          if (src[i] === '\\' && src[i + 1] === '\n') { line++; i += 2; } else i++;
        }
        toks.push({ t: 'pre', v: src.slice(start, i), start: start, end: i, line: startLine });
        continue;
      }
      toks.push({ t: 'pun', v: '#', start: start, end: i + 1, line: startLine }); i++; continue;
    }
    if (c === '"') {
      i++;
      while (i < n && src[i] !== '"') { if (src[i] === '\\') i++; if (i < n && src[i] === '\n') line++; i++; }
      i = Math.min(n, i + 1);
      toks.push({ t: 'str', v: src.slice(start, i), start: start, end: i, line: startLine });
      continue;
    }
    if (c === "'") {
      i++;
      while (i < n && src[i] !== "'") { if (src[i] === '\\') i++; if (i < n && src[i] === '\n') line++; i++; }
      i = Math.min(n, i + 1);
      toks.push({ t: 'chr', v: src.slice(start, i), start: start, end: i, line: startLine });
      continue;
    }
    if (isIdStart(c)) {
      i++;
      while (i < n && isIdChar(src[i])) i++;
      toks.push({ t: 'id', v: src.slice(start, i), start: start, end: i, line: startLine });
      continue;
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      i++;
      while (i < n && /[0-9A-Za-z._]/.test(src[i])) {
        if ((src[i] === 'e' || src[i] === 'E' || src[i] === 'p' || src[i] === 'P') &&
            (src[i + 1] === '+' || src[i + 1] === '-')) i++;
        i++;
      }
      toks.push({ t: 'num', v: src.slice(start, i), start: start, end: i, line: startLine });
      continue;
    }
    var three = src.substr(i, 3), two = src.substr(i, 2);
    if (three === '<<=' || three === '>>=' || three === '...') {
      toks.push({ t: 'pun', v: three, start: start, end: i + 3, line: startLine }); i += 3; continue;
    }
    if (['++', '--', '->', '+=', '-=', '*=', '/=', '%=', '==', '!=', '<=', '>=',
         '&&', '||', '<<', '>>', '&=', '|=', '^='].indexOf(two) >= 0) {
      toks.push({ t: 'pun', v: two, start: start, end: i + 2, line: startLine }); i += 2; continue;
    }
    toks.push({ t: 'pun', v: c, start: start, end: i + 1, line: startLine });
    i++;
  }
  return toks;
}

/* ---------- 記録用関数の宣言（先頭に1行）と本体（末尾） ---------- */
var GENGO_GT_PROTO =
  'static void __gt_begin(int); static void __gt_vi(const char *, int);' +
  ' static void __gt_vc(const char *, int); static void __gt_vd(const char *, double);' +
  ' static void __gt_vs(const char *, const char *);' +
  ' static void __gt_vai(const char *, const int *, int);' +
  ' static void __gt_vad(const char *, const double *, int);';

var GENGO_GT_DEFS = [
  '',
  '/* ===== 言語職人・ステップ実行用（自動で付け足した部分） ===== */',
  '#include <stdio.h>',
  'static int __gt_on = 0;',
  'static int __gt_cnt = 0;',
  'static void __gt_begin(int line) {',
  '  if (__gt_cnt >= 3000) { __gt_on = 0; return; }',
  '  __gt_cnt++; __gt_on = 1;',
  '  printf("\\001STEP %d\\n", line);',
  '}',
  'static void __gt_vi(const char *n, int v) { if (__gt_on) printf("\\001V %s %d\\n", n, v); }',
  'static void __gt_vc(const char *n, int v) {',
  '  if (!__gt_on) return;',
  '  if (v >= 32 && v < 127) printf("\\001V %s %d (%c)\\n", n, v, v);',
  '  else printf("\\001V %s %d\\n", n, v);',
  '}',
  'static void __gt_vd(const char *n, double v) { if (__gt_on) printf("\\001V %s %g\\n", n, v); }',
  'static void __gt_vs(const char *n, const char *s) {',
  '  int i;',
  '  if (!__gt_on) return;',
  '  printf("\\001V %s \\"", n);',
  '  if (s != 0) {',
  '    for (i = 0; s[i] != 0 && i < 40; i++) {',
  '      int c = (unsigned char)s[i];',
  '      if (c == 10) printf("\\\\n");',
  '      else if (c == 9) printf("\\\\t");',
  '      else if (c == 13) printf("\\\\r");',
  '      else if (c == 92) printf("\\\\\\\\");',
  '      else if (c == 34) printf("\\\\\\"");',
  '      else if (c < 32 || c == 1) putchar(63);',
  '      else putchar(c);',
  '    }',
  '    if (s[i] != 0) printf("...");',
  '  }',
  '  printf("\\"\\n");',
  '}',
  'static void __gt_vai(const char *n, const int *a, int cnt) {',
  '  int i, m;',
  '  if (!__gt_on) return;',
  '  printf("\\001V %s [", n);',
  '  m = cnt < 8 ? cnt : 8;',
  '  for (i = 0; i < m; i++) printf(i ? ", %d" : "%d", a[i]);',
  '  if (cnt > m) printf(", ...");',
  '  printf("]\\n");',
  '}',
  'static void __gt_vad(const char *n, const double *a, int cnt) {',
  '  int i, m;',
  '  if (!__gt_on) return;',
  '  printf("\\001V %s [", n);',
  '  m = cnt < 8 ? cnt : 8;',
  '  for (i = 0; i < m; i++) printf(i ? ", %g" : "%g", a[i]);',
  '  if (cnt > m) printf(", ...");',
  '  printf("]\\n");',
  '}',
  ''
].join('\n');

/* ---------- 計装本体 ---------- */
function gengoCInstrument(src) {
  var toks = gengoCTokenize(src);
  var edits = [];
  var seq = 0;
  var tracePoints = 0;
  var guard = 0;
  var GUARD_MAX = toks.length * 6 + 1000;

  function addEdit(pos, text) { edits.push({ pos: pos, text: text, seq: seq++ }); }
  function tv(i) { return i >= 0 && i < toks.length ? toks[i].v : ''; }
  function tt(i) { return i >= 0 && i < toks.length ? toks[i].t : ''; }
  function bump() { if (++guard > GUARD_MAX) throw new Error('guard'); }

  /* ----- スコープ（変数の一覧） ----- */
  var scopes = [];
  function pushScope() { scopes.push([]); }
  function popScope() { scopes.pop(); }
  function addVar(v) { if (scopes.length) scopes[scopes.length - 1].push(v); }
  function snapshot() {
    var map = {}, order = [];
    for (var s = 0; s < scopes.length; s++) {
      for (var k = 0; k < scopes[s].length; k++) {
        var v = scopes[s][k];
        if (!(v.name in map)) order.push(v.name);
        map[v.name] = v;
      }
    }
    return order.map(function (nm) { return map[nm]; });
  }
  function traceText(line) {
    tracePoints++;
    var s = '{ __gt_begin(' + line + ');';
    snapshot().forEach(function (v) {
      if (v.kind === 'int') s += ' __gt_vi("' + v.name + '", ' + v.name + ');';
      else if (v.kind === 'chr') s += ' __gt_vc("' + v.name + '", ' + v.name + ');';
      else if (v.kind === 'dbl') s += ' __gt_vd("' + v.name + '", ' + v.name + ');';
      else if (v.kind === 'str') s += ' __gt_vs("' + v.name + '", ' + v.name + ');';
      else if (v.kind === 'arrint') s += ' __gt_vai("' + v.name + '", ' + v.name + ', ' + v.count + ');';
      else if (v.kind === 'arrdbl') s += ' __gt_vad("' + v.name + '", ' + v.name + ', ' + v.count + ');';
    });
    return s + ' }';
  }

  /* ----- トークン走査の道具 ----- */
  function matchFwd(i, open, close) {
    var d = 0;
    while (i < toks.length) {
      bump();
      if (toks[i].v === open) d++;
      else if (toks[i].v === close) { d--; if (d === 0) return i + 1; }
      i++;
    }
    return i;
  }
  function skipParens(i) { return tv(i) === '(' ? matchFwd(i, '(', ')') : i; }
  function skipToCommaOrEnd(i, b) {
    var dP = 0, dB = 0, dK = 0;
    while (i < b && i < toks.length) {
      bump();
      var v = toks[i].v;
      if (v === '(') dP++; else if (v === ')') dP--;
      else if (v === '[') dB++; else if (v === ']') dB--;
      else if (v === '{') dK++; else if (v === '}') dK--;
      else if (v === ',' && dP === 0 && dB === 0 && dK === 0) return i;
      i++;
    }
    return i;
  }
  function scanToSemi(i) {
    var dP = 0, dB = 0, dK = 0;
    while (i < toks.length) {
      bump();
      var v = toks[i].v;
      if (v === '(') dP++; else if (v === ')') dP--;
      else if (v === '[') dB++; else if (v === ']') dB--;
      else if (v === '{') dK++;
      else if (v === '}') {
        if (dK === 0 && dP === 0 && dB === 0) return i; /* 文の終わりが無い */
        dK--;
      }
      else if (v === ';' && dP === 0 && dB === 0 && dK === 0) return i + 1;
      i++;
    }
    return i;
  }

  /* ----- 宣言の解析 ----- */
  var QUALS = { 'const': 1, 'volatile': 1, 'static': 1, 'extern': 1, 'register': 1,
                'auto': 1, 'typedef': 1, 'inline': 1, 'restrict': 1 };
  var TYPEWORDS = { 'int': 1, 'char': 1, 'double': 1, 'float': 1, 'long': 1, 'short': 1,
                    'unsigned': 1, 'signed': 1, 'void': 1, '_Bool': 1, 'bool': 1,
                    'size_t': 1, 'ssize_t': 1 };

  function looksLikeDecl(i) {
    var t = toks[i];
    if (!t || t.t !== 'id') return false;
    if (QUALS[t.v] || TYPEWORDS[t.v] || t.v === 'struct' || t.v === 'union' || t.v === 'enum') return true;
    var nx = toks[i + 1];
    if (nx && (nx.t === 'id' || nx.v === '*')) return true; /* typedef 名で始まる宣言 */
    return false;
  }

  /* 宣言 toks[a..b) を解析し、記録できる変数の一覧を返す。
     関数宣言子があれば funcName／params も返す */
  function parseDecl(a, b) {
    var res = { vars: [], isDecl: false, funcName: null, params: null };
    var i = a;
    var isTypedef = false, isExtern = false;
    while (i < b && toks[i].t === 'id' && QUALS[toks[i].v]) {
      if (toks[i].v === 'typedef') isTypedef = true;
      if (toks[i].v === 'extern') isExtern = true;
      i++;
    }
    if (i >= b) return res;
    var base = null;
    var t0 = toks[i];
    if (t0.t === 'id' && (t0.v === 'struct' || t0.v === 'union' || t0.v === 'enum')) {
      base = (t0.v === 'enum') ? 'int' : 'struct';
      i++;
      if (i < b && toks[i].t === 'id') i++; /* 型名 */
      if (i < b && toks[i].v === '{') i = matchFwd(i, '{', '}'); /* 型の定義本体 */
    } else if (t0.t === 'id' && TYPEWORDS[t0.v]) {
      var hasDbl = false, hasChr = false, hasVoid = false;
      while (i < b && toks[i].t === 'id' && TYPEWORDS[toks[i].v]) {
        if (toks[i].v === 'double' || toks[i].v === 'float') hasDbl = true;
        if (toks[i].v === 'char') hasChr = true;
        if (toks[i].v === 'void') hasVoid = true;
        i++;
      }
      base = hasDbl ? 'dbl' : hasChr ? 'chr' : hasVoid ? 'void' : 'int';
    } else if (t0.t === 'id' && i + 1 < b && (toks[i + 1].t === 'id' || toks[i + 1].v === '*')) {
      base = 'unknown'; /* typedef 名 */
      i++;
    } else {
      return res;
    }
    res.isDecl = true;
    if (isTypedef || isExtern) return res; /* typedef は型、extern は実体が別なので記録しない */
    while (i < b) {
      bump();
      var ptr = 0;
      while (i < b && toks[i].v === '*') {
        ptr++; i++;
        while (i < b && toks[i].t === 'id' && QUALS[toks[i].v]) i++;
      }
      if (i < b && toks[i].v === '(') {
        /* 関数ポインタ等：この宣言子は飛ばす */
        i = matchFwd(i, '(', ')');
        i = skipToCommaOrEnd(i, b);
        if (tv(i) === ',') { i++; continue; }
        break;
      }
      if (i >= b || toks[i].t !== 'id') {
        i = skipToCommaOrEnd(i, b);
        if (tv(i) === ',') { i++; continue; }
        break;
      }
      var name = toks[i].v; i++;
      var isArr = false, arrCount = null, dims = 0;
      while (i < b && toks[i].v === '[') {
        dims++;
        if (i + 2 < b && toks[i + 1].t === 'num' && toks[i + 2].v === ']') arrCount = toks[i + 1].v;
        i = matchFwd(i, '[', ']');
        isArr = true;
      }
      if (i < b && toks[i].v === '(') {
        /* 関数宣言子（プロトタイプ／定義の頭） */
        res.funcName = name;
        res.params = parseParams(i);
        break;
      }
      if (!ptr && dims <= 1) {
        var cntExpr = arrCount || ('(int)(sizeof(' + name + ')/sizeof((' + name + ')[0]))');
        if (base === 'chr' && isArr) res.vars.push({ name: name, kind: 'str' });
        else if (base === 'chr') res.vars.push({ name: name, kind: 'chr' });
        else if (base === 'dbl') res.vars.push({ name: name, kind: isArr ? 'arrdbl' : 'dbl', count: cntExpr });
        else if (base === 'int') res.vars.push({ name: name, kind: isArr ? 'arrint' : 'int', count: cntExpr });
        /* struct／void／typedef 名の変数は記録しない */
      }
      i = skipToCommaOrEnd(i, b);
      if (tv(i) === ',') { i++; continue; }
      break;
    }
    return res;
  }

  /* 関数の引数リスト（'(' のトークン位置）から記録できる引数を返す。
     配列引数（ポインタに化ける）とポインタ引数は対象外 */
  function parseParams(parenIdx) {
    var end = matchFwd(parenIdx, '(', ')') - 1;
    var start = parenIdx + 1;
    var segs = [], depth = 0, segStart = start, i;
    for (i = start; i < end; i++) {
      var v = toks[i].v;
      if (v === '(' || v === '[' || v === '{') depth++;
      else if (v === ')' || v === ']' || v === '}') depth--;
      else if (v === ',' && depth === 0) { segs.push([segStart, i]); segStart = i + 1; }
    }
    segs.push([segStart, end]);
    var params = [];
    segs.forEach(function (sg) {
      var a = sg[0], b = sg[1], k;
      if (a >= b) return;
      if (b - a === 1 && toks[a].v === 'void') return;
      if (toks[a].v === '...') return;
      for (k = a; k < b; k++) if (toks[k].v === '[') return; /* 配列引数は対象外 */
      var d = parseDecl(a, b);
      d.vars.forEach(function (v) { params.push(v); });
    });
    return params;
  }

  /* ----- 文の走査 ----- */
  function declStatement(i) {
    var end = scanToSemi(i);
    var segEnd = (end > i && toks[end - 1].v === ';') ? end - 1 : end;
    var d = parseDecl(i, segEnd);
    d.vars.forEach(addVar);
    return end;
  }

  function walkBody(j) {
    /* 制御文の本体。波括弧があればそのまま、無ければ { 記録; 本体 } で包む */
    if (j >= toks.length) return j;
    if (toks[j].v === '{') return walkBlock(j);
    if (toks[j].v === '}') return j;
    var trace = traceText(toks[j].line);
    pushScope();
    var end = walkStatement(j);
    popScope();
    if (end <= j) end = j + 1;
    addEdit(toks[j].start, '{ ' + trace + ' ');
    addEdit(toks[end - 1].end, ' }');
    return end;
  }

  function walkStatement(i) {
    var t = toks[i];
    if (!t) return i;
    if (t.v === '{') return walkBlock(i);
    if (t.t === 'id') {
      var j;
      switch (t.v) {
        case 'if':
          j = skipParens(i + 1);
          j = walkBody(j);
          if (tv(j) === 'else') j = walkBody(j + 1);
          return j;
        case 'for': {
          pushScope(); /* for の初期化で宣言した変数は for 文の間だけ見える */
          var hp = i + 1, ret;
          if (tv(hp) === '(') {
            var hEnd = matchFwd(hp, '(', ')');
            var segEnd = hp + 1, d = 0;
            while (segEnd < hEnd - 1) {
              bump();
              var v = toks[segEnd].v;
              if (v === '(' || v === '[' || v === '{') d++;
              else if (v === ')' || v === ']' || v === '}') d--;
              else if (v === ';' && d === 0) break;
              segEnd++;
            }
            if (segEnd > hp + 1 && looksLikeDecl(hp + 1)) {
              parseDecl(hp + 1, segEnd).vars.forEach(addVar);
            }
            ret = walkBody(hEnd);
          } else {
            ret = scanToSemi(i);
          }
          popScope();
          return ret;
        }
        case 'while':
          j = skipParens(i + 1);
          return walkBody(j);
        case 'do':
          j = walkBody(i + 1);
          if (tv(j) === 'while') {
            j = skipParens(j + 1);
            if (tv(j) === ';') j++;
          }
          return j;
        case 'switch':
          j = skipParens(i + 1);
          if (tv(j) === '{') return walkBlock(j);
          return walkBody(j);
        case 'return': case 'break': case 'continue': case 'goto':
          return scanToSemi(i);
      }
      if (looksLikeDecl(i)) return declStatement(i);
    }
    return scanToSemi(i);
  }

  function walkBlock(braceIdx) {
    pushScope();
    var i = braceIdx + 1;
    while (i < toks.length && toks[i].v !== '}') {
      bump();
      var t = toks[i];
      if (t.t === 'pre') { i++; continue; }
      if (t.v === ';') { i++; continue; }
      /* ラベル（case／default／goto 用）は読み飛ばし、その先の文に記録を付ける */
      var skipped = true;
      while (skipped && i < toks.length) {
        skipped = false;
        if (toks[i].v === 'case') {
          i++;
          var d = 0;
          while (i < toks.length) {
            bump();
            var v = toks[i].v;
            if (v === '(' || v === '[') d++;
            else if (v === ')' || v === ']') d--;
            else if (v === ':' && d === 0) { i++; break; }
            else if ((v === ';' || v === '}') && d === 0) break;
            i++;
          }
          skipped = true;
        } else if (toks[i].v === 'default' && tv(i + 1) === ':') {
          i += 2; skipped = true;
        } else if (toks[i].t === 'id' && tv(i + 1) === ':') {
          i += 2; skipped = true;
        }
      }
      if (i >= toks.length || toks[i].v === '}') break;
      if (toks[i].v === ';') { i++; continue; }
      addEdit(toks[i].start, traceText(toks[i].line));
      var before = i;
      i = walkStatement(i);
      if (i <= before) i = before + 1; /* 念のための無限ループ防止 */
    }
    popScope();
    return i < toks.length ? i + 1 : i;
  }

  function walkFile() {
    pushScope(); /* 大域スコープ */
    var i = 0;
    while (i < toks.length) {
      bump();
      var t = toks[i];
      if (t.t === 'pre' || t.v === ';') { i++; continue; }
      var j = i, depth = 0, braceAt = -1, semiAt = -1;
      while (j < toks.length) {
        bump();
        var v = toks[j].v;
        if (v === '(' || v === '[') depth++;
        else if (v === ')' || v === ']') depth--;
        else if (v === '{' && depth === 0) { braceAt = j; break; }
        else if (v === ';' && depth === 0) { semiAt = j; break; }
        j++;
      }
      if (braceAt >= 0) {
        var segHasEq = false, segStruct = false, k;
        for (k = i; k < braceAt; k++) {
          if (toks[k].v === '=') segHasEq = true;
          if (toks[k].t === 'id' && (toks[k].v === 'struct' || toks[k].v === 'union' || toks[k].v === 'enum')) segStruct = true;
        }
        var isFunc = false, params = null;
        if (!segHasEq && !segStruct && tv(braceAt - 1) === ')') {
          var d2 = 0, pOpen = -1;
          for (var q = braceAt - 1; q >= i; q--) {
            if (toks[q].v === ')') d2++;
            else if (toks[q].v === '(') { d2--; if (d2 === 0) { pOpen = q; break; } }
          }
          if (pOpen > i && toks[pOpen - 1].t === 'id') { isFunc = true; params = parseParams(pOpen); }
        }
        if (isFunc) {
          pushScope();
          (params || []).forEach(addVar);
          var endB = walkBlock(braceAt);
          popScope();
          i = endB;
          continue;
        }
        /* 型の定義か、大域変数の初期化：宣言の頭だけ変数を拾い、残りは読み飛ばす */
        if (segHasEq) parseDecl(i, braceAt).vars.forEach(addVar);
        i = scanToSemi(i);
        continue;
      }
      if (semiAt >= 0) {
        parseDecl(i, semiAt).vars.forEach(addVar);
        i = semiAt + 1;
        continue;
      }
      break;
    }
    popScope();
  }

  try {
    walkFile();
  } catch (e) {
    return { ok: false, reason: 'プログラムの構造を読み取れませんでした。' };
  }
  if (!tracePoints) {
    return { ok: false, reason: 'ステップの記録地点が見つかりませんでした（関数の中に文があるプログラムでお試しください）。' };
  }
  addEdit(0, GENGO_GT_PROTO + '\n');
  addEdit(src.length, '\n' + GENGO_GT_DEFS);
  edits.sort(function (a, b) { return a.pos - b.pos || a.seq - b.seq; });
  var out = '', last = 0;
  edits.forEach(function (e) {
    out += src.slice(last, e.pos) + e.text;
    last = e.pos;
  });
  out += src.slice(last);
  return { ok: true, code: out, points: tracePoints };
}

/* ---------- 記録の読み出し ---------- */
/* PicoC の生の出力から、\001 の記録行を取り除いて
   ステップ列（行番号・変数・その時点までの出力の長さ）と、
   記録を除いた本来の出力を作る */
function gengoCParseTrace(raw) {
  var steps = [];
  var out = '';
  var cur = null;
  var i = 0, n = raw.length;
  while (i < n) {
    if (raw[i] === '\u0001') {
      var rest = raw.slice(i + 1, i + 24);
      var m = /^STEP (\d+)\n/.exec(rest);
      if (m) {
        cur = { line: parseInt(m[1], 10), vars: {}, outLen: out.length };
        steps.push(cur);
        i += 1 + m[0].length;
        continue;
      }
      m = /^V ([A-Za-z_$][A-Za-z0-9_$]*) /.exec(rest);
      if (m) {
        var nl = raw.indexOf('\n', i + 1);
        var valEnd = nl < 0 ? n : nl;
        if (cur) cur.vars[m[1]] = raw.slice(i + 1 + m[0].length, valEnd);
        i = valEnd + (nl < 0 ? 0 : 1);
        continue;
      }
      out += raw[i]; i++; continue;
    }
    out += raw[i]; i++;
  }
  return { steps: steps, out: out };
}
