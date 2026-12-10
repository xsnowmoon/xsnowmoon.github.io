/* ================================================================
   全指定・複写・貼付（Ver.20261201-02 で追加）
   役割：コードをコピーしやすくする、全モード共通の3ボタンです。
   ・🔲 全指定：表示中のエディタの内容をすべて選択します。
   ・📋 複写：選択している部分があればその部分を、無ければ全体を
     クリップボードへコピーします。
   ・📥 貼付：クリップボードのテキストをカーソル位置へ挿入します
     （選択している部分があれば置き換えます）。貼った後は input
     イベントを起こして、通常の入力時処理（自動チェック・タブや
     テキストの保存・履歴）も働くようにします。
   対象のエディタはモードで切り替えます：
     コード系4モード（Python／C／Web／Kotlin）＝ #editor
     テキストモード ＝ #txtEditor
     バイナリモード ＝ #binDump と内部のバイト列（gengoBinData）。
       複写は「表示中のページのダンプ文」、貼付は「16進テキスト
       （例：4D 5A 90）をバイト列として選択位置へ挿入」です。
   クリップボードは navigator.clipboard を優先し、書けない環境では
   document.execCommand('copy') に切り替えます。読み取りできない
   環境では、Ctrl+V で貼るよう案内を出します。
   ================================================================ */
(function () {
  var btnSelAll = document.getElementById('btnSelAll');
  var btnCopy = document.getElementById('btnCopyCode');
  var btnPaste = document.getElementById('btnPasteCode');
  var clipInfo = document.getElementById('clipInfo');
  if (!btnSelAll || !btnCopy || !btnPaste) return;

  function mode() { return window.__gengoMode || 'python'; }
  function info(msg) { if (clipInfo) clipInfo.textContent = msg; }

  /* 現在のモードで編集中のテキストエリア（バイナリモードでは null） */
  function targetEditor() {
    var m = mode();
    if (m === 'text') return document.getElementById('txtEditor');
    if (m === 'binary') return null;
    return document.getElementById('editor');
  }

  /* プログラム側から値を変えたときも、通常の入力時処理（自動チェック・
     保存・履歴）が働くよう、input イベントを起こします */
  function fireInput(el) {
    var ev;
    try { ev = new Event('input', { bubbles: true }); }
    catch (e) {
      ev = document.createEvent('Event');
      ev.initEvent('input', true, false);
    }
    el.dispatchEvent(ev);
  }

  /* ---------- クリップボードへ書く（Clipboard API優先、失敗時は旧方式） ---------- */
  function copyTextToClipboard(text, done) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      done(ok);
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
    } else fallback();
  }

  /* ---------- バイナリ：表示中ページのダンプ文（画面と同じ並び）を作る ---------- */
  function binPageDumpText() {
    if (typeof gengoBinData === 'undefined' || !gengoBinData) return null;
    var start = gengoBinPage * GENGO_BIN_PAGE_SIZE;
    var end = Math.min(gengoBinData.length, start + GENGO_BIN_PAGE_SIZE);
    var lines = [];
    for (var row = start; row < end; row += 16) {
      var hex = '', asc = '';
      for (var i = row; i < row + 16; i++) {
        if (i < end) {
          var b = gengoBinData[i];
          hex += gengoBinHex(b, 2) + ' ';
          asc += (b >= 0x20 && b <= 0x7E) ? String.fromCharCode(b) : '·';
        } else hex += '   ';
      }
      lines.push(gengoBinHex(row, 8) + '  ' + hex + ' ' + asc);
    }
    return lines.join('\n');
  }

  /* ---------- バイナリ：16進テキストをバイト列として貼り付ける ---------- */
  function pasteBinary(text) {
    var hex = String(text).replace(/[\s,]+/g, '');
    if (!hex || hex.length % 2 !== 0 || /[^0-9a-fA-F]/.test(hex)) {
      info('バイナリモードへの貼り付けは、16進テキスト（例：4D 5A 90）のみ対応しています。');
      return;
    }
    var bytes = new Uint8Array(hex.length / 2);
    for (var i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
    if (typeof gengoBinData === 'undefined') { info('バイナリ編集の準備ができていません。'); return; }
    if (!gengoBinData) {
      /* ファイルが開かれていないときは、貼った内容を新規データにします */
      if (typeof gengoBinLoadBytes === 'function' && gengoBinLoadBytes('clipboard.bin', bytes)) {
        info('📥 貼り付けました（' + bytes.length + ' バイトの新規データ）。「💾 保存」でファイルにできます。');
      } else info('貼り付けできませんでした。');
      return;
    }
    if (gengoBinData.length + bytes.length > GENGO_BIN_MAX) {
      info('貼り付けると上限（16MB）を超えるため、貼り付けできません。');
      return;
    }
    var at = (typeof gengoBinSel === 'number' && gengoBinSel >= 0) ? gengoBinSel : gengoBinData.length;
    var next = new Uint8Array(gengoBinData.length + bytes.length);
    next.set(gengoBinData.subarray(0, at), 0);
    next.set(bytes, at);
    next.set(gengoBinData.subarray(at), at + bytes.length);
    gengoBinData = next;
    gengoBinSel = at;
    gengoBinPage = Math.floor(at / GENGO_BIN_PAGE_SIZE);
    if (typeof gengoBinRenderAll === 'function') gengoBinRenderAll();
    info('📥 ' + at + ' バイト目へ ' + bytes.length + ' バイトを貼り付けました。');
  }

  /* ---------- 🔲 全指定 ---------- */
  btnSelAll.addEventListener('click', function () {
    if (mode() === 'binary') {
      var dump = document.getElementById('binDump');
      if (!dump) return;
      dump.focus();
      try {
        var range = document.createRange();
        range.selectNodeContents(dump);
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
      } catch (e) {}
      info((typeof gengoBinData !== 'undefined' && gengoBinData)
        ? 'ダンプ表示（このページ）をすべて選択しました。「📋 複写」でコピーできます。'
        : 'まだファイルを開いていません。');
      return;
    }
    var el = targetEditor();
    if (!el) return;
    el.focus();
    el.setSelectionRange(0, el.value.length);
    info('すべて選択しました（' + el.value.length + ' 文字）。「📋 複写」でコピーできます。');
  });

  /* ---------- 📋 複写（選択部分があればその部分、無ければ全体） ---------- */
  btnCopy.addEventListener('click', function () {
    if (mode() === 'binary') {
      var dumpText = binPageDumpText();
      if (dumpText === null) { info('コピーするファイルが開かれていません。'); return; }
      copyTextToClipboard(dumpText, function (ok) {
        info(ok ? '📋 ダンプ（表示中のページ）を複写しました。'
                : '複写できませんでした。ダンプを範囲選択して Ctrl+C でコピーしてください。');
      });
      return;
    }
    var el = targetEditor();
    if (!el) return;
    var s = el.selectionStart, e = el.selectionEnd;
    var part = (typeof s === 'number' && typeof e === 'number' && e > s);
    var text = part ? el.value.substring(s, e) : el.value;
    if (!text) { info('コピーする内容がありません。'); return; }
    copyTextToClipboard(text, function (ok) {
      info(ok ? ('📋 複写しました（' + (part ? '選択部分 ' : '全体 ') + text.length + ' 文字）。')
              : '複写できませんでした。Ctrl+C でコピーしてください。');
      el.focus();
      if (part) el.setSelectionRange(s, e);
    });
  });

  /* ---------- 📥 貼付（カーソル位置へ挿入／選択部分は置換） ---------- */
  btnPaste.addEventListener('click', function () {
    var m = mode();
    function fail() {
      info('貼り付けできませんでした。' + (m === 'binary' ? 'ダンプの枠' : 'エディタ') + 'をクリックしてから Ctrl+V で貼り付けてください。');
      var el = (m === 'binary') ? document.getElementById('binDump') : targetEditor();
      if (el) el.focus();
    }
    if (!(navigator.clipboard && typeof navigator.clipboard.readText === 'function')) { fail(); return; }
    navigator.clipboard.readText().then(function (text) {
      if (text === null || text === undefined) { fail(); return; }
      text = String(text);
      if (m === 'binary') { pasteBinary(text); return; }
      var el = targetEditor();
      if (!el) return;
      var s = (typeof el.selectionStart === 'number') ? el.selectionStart : el.value.length;
      var e = (typeof el.selectionEnd === 'number') ? el.selectionEnd : s;
      el.value = el.value.substring(0, s) + text + el.value.substring(e);
      var pos = s + text.length;
      el.focus();
      el.setSelectionRange(pos, pos);
      fireInput(el);
      info('📥 貼り付けました（' + text.length + ' 文字）。');
    }, fail);
  });
})();
