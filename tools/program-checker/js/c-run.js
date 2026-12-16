

(function () {
  'use strict';

  

  var GENGO_C_TIMEOUT_MS = 5000;

  
  var gengoCFiles = {};

  

  var gengoCOutBuffer = '';

  

  function gengoCNotify(result) {
    if (typeof window.gengoCOnRunDone === 'function') {
      try { window.gengoCOnRunDone(result); } catch (e) {}
    }
  }

  
  var gengoCEngineLoaded = false;

  function $(id) { return document.getElementById(id); }

  
  function gengoCOut(text, cls) {
    var box = $('console');
    if (!box) return;
    var span = document.createElement('span');
    if (cls) span.className = cls;
    span.textContent = text;
    box.appendChild(span);
    box.scrollTop = box.scrollHeight;
  }

  
  function gengoCWorkerSource() {
    var b64 = $('gengoPicocWasmB64').textContent.replace(/\s+/g, '');
    return $('gengoCWorkerSrc').textContent.replace('__PICOC_WASM_B64_HERE__', b64);
  }

  
  function gengoCRunExec() {
    var btn = $('btnCRun');
    var status = $('cRunStatus');
    var editor = $('editor');
    if (!btn || !editor) return;
    if (btn.disabled) return; 
    var code = editor.value;
    var box = $('console');
    if (box) box.innerHTML = '';
    

    var probDetail = $('cProbDetail');
    if (box && box.scrollIntoView && !(probDetail && probDetail.style.display !== 'none')) {
      try { box.scrollIntoView({ block: 'nearest' }); } catch (e) {}
    }
    gengoCOutBuffer = '';
    var tabName = '';
    try { tabName = (typeof fileTabs !== 'undefined' && fileTabs[activeTab]) ? fileTabs[activeTab].name : ''; } catch (e) {}
    var nonC = (typeof gengoCDetectNonC === 'function') ? gengoCDetectNonC(code, tabName) : null;
    if (nonC) {
      gengoCOut(nonC === 'makefile'
        ? 'これは Makefile なので、C のプログラムとしては実行できません。\nmain のある .c タブを開いて「▶ 実行する」を押してください（Makefile の手順は、このツールが代わりに行います）。\n'
        : 'これはシェルスクリプトなので、C のプログラムとしては実行できません。\nmain のある .c タブを開いて「▶ 実行する」を押してください。\n', 'cerr');
      gengoCNotify({ status: 'error', exitCode: null, output: gengoCOutBuffer });
      return;
    }
    if (!code || !code.replace(/\s+/g, '')) {
      gengoCOut('プログラムが空です。まず C のプログラムを書いてから実行してください。\n', 'cerr');
      return;
    }

    btn.disabled = true;
    var firstTime = !gengoCEngineLoaded;
    if (status) status.textContent = firstTime
      ? '⏳ C の実行エンジン（PicoC）を読み込み中…（初回だけ少し時間がかかります）'
      : '▶ 実行中…';
    gengoCOut('▶ C を実行中…\n', 'csys');
    if (firstTime) gengoCOut('（初回の実行のため、エンジンを読み込んでいます…）\n', 'csys');

    var worker = null;
    var url = null;
    var finished = false;
    var decoder = new TextDecoder('utf-8');
    var gotOutput = false;

    
    function finish() {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      if (worker) { try { worker.terminate(); } catch (e) {} }
      if (url) { try { URL.revokeObjectURL(url); } catch (e) {} }
      btn.disabled = false;
      if (status) status.textContent = '';
    }

    
    var timer = setTimeout(function () {
      gengoCOut('\n⏱ ' + (GENGO_C_TIMEOUT_MS / 1000) + '秒を超えたので、実行を止めました（無限ループの可能性があります）。\n', 'cerr');
      gengoCOut('💡 ライントレースのサンプルのように「止まらない作り」のプログラムは、これで正常です。普通のプログラムで止まる場合は、繰り返しの条件や ++／-- の書き忘れを確認してください。', 'csys');
      gengoCNotify({ status: 'timeout', exitCode: null, output: gengoCOutBuffer });
      finish();
    }, GENGO_C_TIMEOUT_MS);

    try {
      url = URL.createObjectURL(new Blob([gengoCWorkerSource()], { type: 'text/javascript' }));
      worker = new Worker(url);
    } catch (e) {
      gengoCOut('実行エンジンを起動できませんでした（お使いのブラウザが Web Worker に対応していない可能性があります）。\n', 'cerr');
      gengoCNotify({ status: 'error', exitCode: null, output: gengoCOutBuffer });
      finish();
      return;
    }

    worker.onmessage = function (ev) {
      var m = ev.data || {};
      if (m.type === 'out') {
        
        gotOutput = true;
        var chunkText = decoder.decode(new Uint8Array(m.chunk), { stream: true });
        gengoCOutBuffer += chunkText;
        gengoCOut(chunkText);
        return;
      }
      if (m.type === 'done') {
        gengoCEngineLoaded = true;
        var rest = decoder.decode();
        if (rest) { gengoCOutBuffer += rest; gengoCOut(rest); }
        if (m.ok) {
          
          if (m.files) {
            gengoCFiles = {};
            Object.keys(m.files).forEach(function (name) {
              if (/\.(c|h)$/i.test(name) || name === 'Makefile' || /\.sh$/i.test(name)) return;
              gengoCFiles[name] = new Uint8Array(m.files[name]);
            });
          }
          if (m.exitCode === 0) {
            if (!gotOutput) gengoCOut('（出力はありませんでした）\n', 'csys');
            gengoCOut('\n✅ 実行が終わりました', 'csys');
          } else {
            gengoCOut('\n⚠ プログラムは終了コード ' + m.exitCode + ' で終わりました（上のメッセージが直すヒントです）', 'cerr');
          }
        } else {
          gengoCOut('\n❌ 実行中にエラーが発生しました：' + (m.error || '不明なエラー'), 'cerr');
        }
        gengoCNotify({ status: m.ok ? (m.exitCode === 0 ? 'ok' : 'exit') : 'error', exitCode: m.ok ? m.exitCode : null, output: gengoCOutBuffer });
        finish();
      }
    };
    worker.onerror = function () {
      gengoCOut('\n❌ 実行エンジンでエラーが発生しました。', 'cerr');
      gengoCNotify({ status: 'error', exitCode: null, output: gengoCOutBuffer });
      finish();
    };

    /* 全タブを仮想ファイルシステムへ渡す（#include "helper.h" などを読めるように）。
       前回実行でプログラムが書いたファイル（note.txt など）も残し、タブの内容を優先する。 */
    var collected = (typeof gengoCCollectTabFiles === 'function')
      ? gengoCCollectTabFiles(code) : { code: code, files: {}, linked: [] };
    var sendFiles = {};
    Object.keys(gengoCFiles).forEach(function (name) { sendFiles[name] = gengoCFiles[name]; });
    Object.keys(collected.files).forEach(function (name) { sendFiles[name] = collected.files[name]; });
    if (collected.linked.length) {
      gengoCOut('（別タブの ' + collected.linked.join('、') + ' も一緒に実行します）\n', 'csys');
    }
    worker.postMessage({
      cmd: 'run',
      code: collected.code,
      stdin: ($('cStdin') ? $('cStdin').value : ''),
      files: sendFiles
    });
  }

  var btnCRun = $('btnCRun');
  if (btnCRun) btnCRun.addEventListener('click', gengoCRunExec);
})();

