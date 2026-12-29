/* 改善（Ver.20261218-48）
   1. 起動の高速化：サンプル集・辞典データ（合計約4.7MB）を画面表示後に
      後回し読み込みする。Python実行用データ（lib/offline-data.js 約9MB）は
      app.js 側で初回実行時に読み込む。
   2. 上部メニューバーに「▶ 実行」ボタンを常時表示し、1回押しで直接実行
      （F5と同じ。実行パネルは従来どおり「機能」から開ける）。
   3. タブ行の説明文を短くして見切れを解消（全文は title で表示）。
   4. スマホ幅で言語モードを2段表示にして押しやすくする。
   5. 自動保存（localStorage）の容量警告。
   6. 自己診断（回帰テスト）：ヘルプメニューから実行できる。 */
(function () {
  'use strict';

  /* ---------- 3・4：見た目の調整 ---------- */
  var st = document.createElement('style');
  st.textContent =
    /* タブ行の説明文：短くした分を1行に収める */
    '.sheetbar #tabBar .note{font-size:12px}' +
    /* スマホ幅：言語モード10個を5個×2段にし、指で押しやすい高さにする。
       上部バーの高さ（--mbh）も2段分に合わせて増やす */
    '@media (max-width:899px){' +
    ':root{--mbh:200px}' +
    '.mode-switch{flex-wrap:wrap;overflow:visible}' +
    '.mode-btn{flex:1 1 18%;min-height:40px;padding:4px 2px;font-size:12.5px}' +
    '#btnFullscreen{position:absolute;top:4px;right:6px;margin-left:0}' +
    '}' +
    /* 自己診断モーダル */
    '#gengoDiagModal{display:none;position:fixed;inset:0;z-index:130;background:rgba(23,32,51,.55);align-items:center;justify-content:center;padding:16px}' +
    '#gengoDiagModal.show{display:flex}' +
    '.gengo-diag-card{background:var(--surface,#fff);color:var(--text,#172235);width:min(720px,100%);max-height:92vh;overflow:auto;border-radius:16px;padding:20px;box-shadow:0 18px 50px rgba(0,0,0,.3)}' +
    '.gengo-diag-card h2{margin:0 0 6px;font-size:20px}' +
    '.gengo-diag-card ul{margin:10px 0;padding-left:22px;line-height:1.9}' +
    '.gengo-diag-card button{min-height:38px;padding:6px 14px;border-radius:8px;border:1.5px solid var(--border-strong,#cbd5e1);background:var(--btn-bg,#fff);color:var(--text,#172235);font-weight:700;cursor:pointer;margin-right:8px}' +
    /* 容量警告バナー */
    '#gengoStorageWarn{display:none;position:fixed;left:50%;transform:translateX(-50%);bottom:18px;z-index:140;max-width:min(640px,94vw);background:#fff3cd;color:#664d03;border:1.5px solid #e6c87a;border-radius:12px;padding:12px 16px;box-shadow:0 10px 30px rgba(0,0,0,.25);font-size:14px;line-height:1.6}' +
    '#gengoStorageWarn.show{display:block}' +
    '#gengoStorageWarn button{margin-left:10px;min-height:32px;padding:4px 12px;border-radius:8px;border:1.5px solid #c9a94e;background:#fff8e1;color:#664d03;font-weight:700;cursor:pointer}';
  document.head.appendChild(st);

  /* タブ行の説明文を短く（全文は title 属性で読める） */
  var tabNote = document.querySelector('#tabBar .note:not(.file-tab-note)');
  if (tabNote) {
    tabNote.title = tabNote.textContent.replace(/\s+/g, ' ').trim();
    tabNote.textContent = 'タブで切り替え・自動保存（import タブ名 で他タブも読込）';
  }
  var fileNote = document.querySelector('#tabBar .file-tab-note');
  if (fileNote) {
    fileNote.title = fileNote.textContent;
    fileNote.textContent = 'タブで切り替え・自動保存';
  }

  /* ---------- 1：サンプル集・辞典データの後回し読み込み ---------- */
  var lazyStarted = false;
  var lazyResolve;
  window.__gengoLazyReady = new Promise(function (res) { lazyResolve = res; });
  function loadScript(src) {
    return new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = function () { resolve(true); };
      s.onerror = function () { resolve(false); };
      document.body.appendChild(s);
    });
  }
  function refreshSampleUis() {
    /* Webサンプル：後から届いた分を一覧へ合流させる */
    if (typeof GENGO_WEB_SAMPLES !== 'undefined' && window.GENGO_WEB_SAMPLES_EXTRA &&
        !window.__gengoWebExtraMerged) {
      window.__gengoWebExtraMerged = true;
      Array.prototype.push.apply(GENGO_WEB_SAMPLES, window.GENGO_WEB_SAMPLES_EXTRA);
      var catSel = document.getElementById('webSampleCat');
      if (catSel) catSel.innerHTML = '';
      if (typeof gengoRenderWebSampleList === 'function') {
        try { gengoRenderWebSampleList(); } catch (e) {}
      }
    }
    /* Python／Cサンプル：件数と一覧を実数に合わせ直す
       （検索中は邪魔しない） */
    [['pySampleSelect', 'pySampleSearch'], ['cChapSelect', 'cSampleSearch']].forEach(function (pair) {
      var sel = document.getElementById(pair[0]);
      var search = document.getElementById(pair[1]);
      if (sel && (!search || !search.value)) {
        try { sel.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) {}
      }
    });
  }
  function startLazy() {
    if (lazyStarted) return;
    lazyStarted = true;
    var seq = [
      'js/web-samples-extra.js',   /* Webサンプル追加（約3.3MB） */
      'js/python-samples.js',      /* Pythonサンプル（約0.8MB） */
      'js/c-samples-extra.js',     /* Cサンプル追加 */
      'js/samples-mass.js',        /* 大量サンプル（従来は2回読んでいたのを1回に） */
      'js/language-dicts.js',      /* 辞典データ */
      'js/language-dict.js'        /* 辞典画面 */
    ];
    /* 1ファイルごとに空き時間を挟み、画面操作を止めない */
    function idleWait() {
      return new Promise(function (res) {
        if (window.requestIdleCallback) requestIdleCallback(res, { timeout: 1500 });
        else setTimeout(res, 60);
      });
    }
    var chain = Promise.resolve();
    seq.forEach(function (src) {
      chain = chain.then(idleWait).then(function () { return loadScript(src); });
    });
    chain.then(function () {
      refreshSampleUis();
      lazyResolve(true);
    });
  }
  window.__gengoStartLazy = startLazy;
  /* サンプル／辞典を開こうとしたら、後回しにせずすぐ読み始める */
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('button') : null;
    if (b && /サンプル|辞典/.test(b.textContent || '')) startLazy();
  }, true);
  function scheduleLazy() {
    /* 読み込み中画面が消えて、画面が見えてから始める */
    var tries = 0;
    (function waitBoot() {
      if (!document.getElementById('bootScreen') || ++tries > 40) {
        setTimeout(startLazy, 400);
      } else {
        setTimeout(waitBoot, 250);
      }
    })();
  }
  if (document.readyState === 'complete') scheduleLazy();
  else window.addEventListener('load', scheduleLazy);

  /* ---------- 2：上部「▶ 実行」で直接実行（F5と同じ） ---------- */
  function runCurrentDirect() {
    var m = window.__gengoMode || 'python';
    var id = m === 'c' ? 'btnCRun' : m === 'web' ? 'btnWebRunJs' :
             m === 'kotlin' ? 'btnKtRun' : 'btnRun';
    var btn = document.getElementById(id) || document.getElementById('btnRun');
    if (btn) btn.click();
    var consoleBox = document.getElementById('console');
    if (consoleBox && (m === 'python' || m === 'c')) {
      setTimeout(function () {
        consoleBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 300);
    }
  }
  window.gengoRunCurrentDirect = runCurrentDirect;
  var menus = document.querySelector('.mb-menus');
  if (menus && !document.getElementById('btnRunTop')) {
    var runBtn = document.createElement('button');
    runBtn.type = 'button';
    runBtn.id = 'btnRunTop';
    runBtn.className = 'mb-btn';
    runBtn.textContent = '▶ 実行';
    runBtn.title = '今のプログラムをそのまま実行します（F5と同じ）。標準入力やステップ実行は「機能」→「▶ 実行」パネルから使えます';
    runBtn.addEventListener('click', runCurrentDirect);
    menus.appendChild(runBtn);
  }

  /* ---------- 5：自動保存の容量警告 ---------- */
  var WARN_CHARS = 4000000; /* localStorage上限（約500万文字）の8割 */
  var warned = false;
  var lastCheck = 0;
  function storageChars() {
    var total = 0;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        var v = localStorage.getItem(k);
        total += (k ? k.length : 0) + (v ? v.length : 0);
      }
    } catch (e) {}
    return total;
  }
  window.__gengoStorageChars = storageChars;
  function showStorageWarn(msg) {
    var bar = document.getElementById('gengoStorageWarn');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'gengoStorageWarn';
      bar.setAttribute('role', 'alert');
      document.body.appendChild(bar);
    }
    bar.innerHTML = '';
    var span = document.createElement('span');
    span.textContent = msg;
    var close = document.createElement('button');
    close.type = 'button';
    close.textContent = '閉じる';
    close.addEventListener('click', function () { bar.className = ''; });
    bar.appendChild(span);
    bar.appendChild(close);
    bar.className = 'show';
  }
  function checkStorage(force) {
    var now = Date.now();
    if (!force && now - lastCheck < 5000) return;
    lastCheck = now;
    var total = storageChars();
    if (total > WARN_CHARS && !warned) {
      warned = true;
      showStorageWarn('⚠ 自動保存の容量が上限に近づいています（約' +
        (total / 1000000).toFixed(1) + '百万文字／上限の目安 約5百万文字）。' +
        '古いタブを消すか、大事なプログラムはファイルに保存しておくと安心です。' +
        '上限を超えると自動保存できなくなります。');
    }
  }
  try {
    var origSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      try {
        return origSetItem.apply(this, arguments);
      } catch (e) {
        if (this === window.localStorage) {
          warned = true;
          showStorageWarn('⚠ 自動保存の容量が上限を超えたため、保存できませんでした。' +
            '古いタブを消すか、大事なプログラムをファイルに保存してください。');
        }
        throw e;
      } finally {
        if (this === window.localStorage) checkStorage(value && value.length > 100000);
      }
    };
  } catch (e) {}
  setTimeout(function () { checkStorage(true); }, 1500);

  /* ---------- 6：自己診断（回帰テスト） ---------- */
  function countSamples() {
    var out = {};
    if (window.GENGO_PY_SAMPLES) {
      out.python = Object.keys(window.GENGO_PY_SAMPLES).reduce(function (n, k) {
        return n + ((window.GENGO_PY_SAMPLES[k].items || []).length);
      }, 0);
    }
    if (typeof GENGO_WEB_SAMPLES !== 'undefined') out.web = GENGO_WEB_SAMPLES.length;
    if (typeof GENGO_C_SAMPLES !== 'undefined') {
      out.c = Object.keys(GENGO_C_SAMPLES).reduce(function (n, k) {
        return n + GENGO_C_SAMPLES[k].length;
      }, 0);
    }
    if (window.GENGO_DICTS) {
      out.dict = Object.keys(window.GENGO_DICTS).reduce(function (n, k) {
        return n + window.GENGO_DICTS[k].length;
      }, 0);
    }
    return out;
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  async function selfDiagnosis() {
    var results = [];
    function add(name, ok, detail) {
      results.push({ name: name, ok: !!ok, detail: detail || '' });
    }
    startLazy();
    await window.__gengoLazyReady;
    add('サンプル集・辞典データの読み込み', true, '後回し読み込み完了');
    var counts = countSamples();
    add('Pythonサンプル', counts.python > 0, counts.python + '件');
    add('Webサンプル', counts.web > 0, counts.web + '件');
    add('Cサンプル', counts.c > 0, counts.c + '件');
    add('辞典データ', counts.dict > 0, counts.dict + '件');
    add('エディタ', !!document.getElementById('editor'), '');
    add('全画面ボタン', !!document.getElementById('btnFullscreen'), '');
    add('上部「▶ 実行」ボタン', !!document.getElementById('btnRunTop'), '');
    /* 自動保存の読み書き */
    var lsOk = false;
    try {
      localStorage.setItem('__gengo_diag_test__', 'ok');
      lsOk = localStorage.getItem('__gengo_diag_test__') === 'ok';
      localStorage.removeItem('__gengo_diag_test__');
    } catch (e) {}
    add('自動保存（localStorage）の読み書き', lsOk,
      '使用量 約' + (storageChars() / 1000000).toFixed(2) + '百万文字');
    /* 全10モードの切替（元のモードへ戻す） */
    var modeIds = ['modeBtnPy', 'modeBtnC', 'modeBtnWeb', 'modeBtnKt', 'modeBtnJava',
                   'modeBtnJs', 'modeBtnSql', 'modeBtnCss', 'modeBtnTxt', 'modeBtnBin'];
    var original = modeIds.filter(function (id) {
      var b = document.getElementById(id);
      return b && b.classList.contains('active');
    })[0] || 'modeBtnPy';
    var modeOk = 0;
    for (var i = 0; i < modeIds.length; i++) {
      var btn = document.getElementById(modeIds[i]);
      if (!btn) continue;
      btn.click();
      await wait(220);
      if (btn.classList.contains('active')) modeOk++;
    }
    var back = document.getElementById(original);
    if (back) { back.click(); await wait(220); }
    add('全10モードの切替', modeOk === 10, modeOk + '／10モード');
    add('Python実行エンジンの部品',
      typeof window.__gengoPyodideJsSrc === 'string' && window.__gengoPyodideJsSrc.length > 1000,
      '初回実行時に読み込みます');
    return results;
  }
  window.gengoSelfDiagnosis = selfDiagnosis;

  function openDiagnosis() {
    var modal = document.getElementById('gengoDiagModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'gengoDiagModal';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-label', '自己診断');
      modal.innerHTML = '<div class="gengo-diag-card"><h2>🩺 自己診断</h2>' +
        '<p>全モードの切替・サンプル集・辞典・自動保存などをまとめて確認します。' +
        '確認の間、画面のモードが順に切り替わります（終わると元に戻ります）。</p>' +
        '<div id="gengoDiagResult">確認中です…</div>' +
        '<p><button type="button" id="gengoDiagCopy">結果をコピー</button>' +
        '<button type="button" id="gengoDiagClose">閉じる</button></p></div>';
      document.body.appendChild(modal);
      modal.querySelector('#gengoDiagClose').addEventListener('click', function () {
        modal.className = '';
      });
      modal.addEventListener('click', function (e) {
        if (e.target === modal) modal.className = '';
      });
    }
    modal.className = 'show';
    var box = modal.querySelector('#gengoDiagResult');
    box.textContent = '確認中です…';
    selfDiagnosis().then(function (results) {
      var ng = results.filter(function (r) { return !r.ok; }).length;
      var html = '<p><b>' + (ng === 0 ? '✅ 全部OKでした' : '⚠ ' + ng + '件の問題がありました') +
        '</b>（' + results.length + '項目）</p><ul>';
      results.forEach(function (r) {
        html += '<li>' + (r.ok ? '✅' : '❌') + ' ' + r.name +
          (r.detail ? '（' + r.detail + '）' : '') + '</li>';
      });
      html += '</ul>';
      box.innerHTML = html;
      var copyBtn = modal.querySelector('#gengoDiagCopy');
      copyBtn.onclick = function () {
        var text = results.map(function (r) {
          return (r.ok ? 'OK ' : 'NG ') + r.name + (r.detail ? '（' + r.detail + '）' : '');
        }).join('\n');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text);
          copyBtn.textContent = 'コピーしました';
          setTimeout(function () { copyBtn.textContent = '結果をコピー'; }, 2000);
        }
      };
    }).catch(function (e) {
      box.textContent = '自己診断でエラーが出ました：' + String((e && e.message) || e);
    });
  }
  /* ヘルプメニューへ「🩺 自己診断」を足す（見つからなければメニューバーへ） */
  var helpDrop = null;
  if (menus) {
    Array.prototype.forEach.call(menus.children, function (w) {
      var b = w.querySelector && w.querySelector('.mb-btn');
      if (b && b.textContent.trim() === 'ヘルプ') helpDrop = w.querySelector('.mb-drop');
    });
  }
  if (helpDrop && !document.getElementById('btnSelfDiag')) {
    var diagBtn = document.createElement('button');
    diagBtn.type = 'button';
    diagBtn.id = 'btnSelfDiag';
    diagBtn.className = 'mb-item';
    diagBtn.textContent = '🩺 自己診断（全モード・サンプル・保存の確認）';
    diagBtn.title = '全10モードの切替、サンプル集、辞典、自動保存などをまとめて確認します';
    diagBtn.addEventListener('click', openDiagnosis);
    helpDrop.appendChild(diagBtn);
  }
})();
