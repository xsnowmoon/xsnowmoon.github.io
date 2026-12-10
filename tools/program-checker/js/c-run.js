/* =====================================================================
   C実行（Ver.20261128-09 で追加）本体ページ側の処理
   ---------------------------------------------------------------------
   Cモードの「▶ 実行する」ボタンの処理です。仕組みは次の通りです。

   ・実行エンジンは PicoC（Zik Saleeba 氏作の小さな C インタプリタ、
     New BSD License）。C言語のプログラムを解釈して動かします。
     本家 PicoC に、学習用に必要な拡張（const／volatile、(void)キャスト、
     構造体の波カッコ初期化など）を加え、WebAssembly(WASI) 化して
     このファイルに base64 で埋め込んであります
     （<script type="text/plain" id="gengoPicocWasmB64">）。
   ・実行は Web Worker（裏側の作業員）の中で行います。Worker の中身は
     <script type="text/plain" id="gengoCWorkerSrc"> の文字列で、
     起動時に base64 を差し込んで Blob 化します。Worker の中には
     WASI の最小実装とメモリ内ファイルシステムが入っています。
   ・標準入力は「⌨ 標準入力」欄の内容をまとめて渡します（対話式では
     ありません）。scanf はそこから順に読み取ります。
   ・無限ループ対策として、5秒を超えたら Worker ごと終了させます。
     画面（本体 UI）は固まりません。途中までの出力は随時表示されます。
   ・ファイル入出力（fopen 等）は Worker のメモリ内ファイルに対して
     行われ、結果のファイル一覧はここ（gengoCFiles）に保持して
     次の実行へ引き継ぎます。ページを閉じると消えます。
   ===================================================================== */
(function () {
  'use strict';

  /* 実行の制限時間（ミリ秒）。ライントレースのサンプルのような
     無限ループでも、この時間で必ず止まります */
  var GENGO_C_TIMEOUT_MS = 5000;

  /* 仮のファイル置き場（名前 → Uint8Array）。実行をまたいで保持する */
  var gengoCFiles = {};

  /* プログラム本体の出力（標準出力＋標準エラー）を貯める場所。
     問題集の判定など、実行結果を受け取る側のために用意している */
  var gengoCOutBuffer = '';

  /* 実行の完了を外部へ知らせる。問題集側が window.gengoCOnRunDone に
     関数を入れておくと、{ status, exitCode, output } が渡る。
     status は 'ok'（正常終了）／'exit'（終了コードが0でない）／
     'error'（実行エラー）／'timeout'（5秒超過）のいずれか */
  function gengoCNotify(result) {
    if (typeof window.gengoCOnRunDone === 'function') {
      try { window.gengoCOnRunDone(result); } catch (e) {}
    }
  }

  /* 初回の実行かどうか（エンジン読み込み中の表示を出すため） */
  var gengoCEngineLoaded = false;

  function $(id) { return document.getElementById(id); }

  /* コンソール（#console）へ文字を足す。本体の outAppend と同じ作り */
  function gengoCOut(text, cls) {
    var box = $('console');
    if (!box) return;
    var span = document.createElement('span');
    if (cls) span.className = cls;
    span.textContent = text;
    box.appendChild(span);
    box.scrollTop = box.scrollHeight;
  }

  /* Worker のソース文字列を作る（プレースホルダへ base64 を差し込む） */
  function gengoCWorkerSource() {
    var b64 = $('gengoPicocWasmB64').textContent.replace(/\s+/g, '');
    return $('gengoCWorkerSrc').textContent.replace('__PICOC_WASM_B64_HERE__', b64);
  }

  /* 「▶ 実行する」本体 */
  function gengoCRunExec() {
    var btn = $('btnCRun');
    var status = $('cRunStatus');
    var editor = $('editor');
    if (!btn || !editor) return;
    if (btn.disabled) return; /* 実行中の二度押し防止 */
    var code = editor.value;
    var box = $('console');
    if (box) box.innerHTML = '';
    /* 実行結果の欄（#console）はエディタの下にあるため、実行したら
       その場所まで画面を動かして、結果がすぐ目に入るようにする。
       ただし問題集の判定のときは、判定結果が上のパネルに出るので動かさない */
    var probDetail = $('cProbDetail');
    if (box && box.scrollIntoView && !(probDetail && probDetail.style.display !== 'none')) {
      try { box.scrollIntoView({ block: 'nearest' }); } catch (e) {}
    }
    gengoCOutBuffer = '';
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

    /* 後片付け（正常終了・エラー・タイムアウト共通） */
    function finish() {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      if (worker) { try { worker.terminate(); } catch (e) {} }
      if (url) { try { URL.revokeObjectURL(url); } catch (e) {} }
      btn.disabled = false;
      if (status) status.textContent = '';
    }

    /* タイムアウト：Worker ごと止める（途中までの出力は表示済み） */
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
        /* 出力の断片（バイト列）を随時つないで表示する */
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
          /* 仮のファイル置き場を更新（次の実行へ引き継ぐ） */
          if (m.files) {
            gengoCFiles = {};
            Object.keys(m.files).forEach(function (name) {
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

    worker.postMessage({
      cmd: 'run',
      code: code,
      stdin: ($('cStdin') ? $('cStdin').value : ''),
      files: gengoCFiles
    });
  }

  var btnCRun = $('btnCRun');
  if (btnCRun) btnCRun.addEventListener('click', gengoCRunExec);
})();

