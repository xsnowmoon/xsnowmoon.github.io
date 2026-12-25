/* 上部ツールバー／メニューバー（Ver.20261217-07）
   旧・左サイドバーにあった言語モード切替と全メニューを、画面上部の
   バーへまとめる。既存のボタン要素そのものを移すので、イベントや
   モード別の表示切替は従来どおり働き、機能は欠けない。
   テキスト／バイナリ画面の操作部分（ファイルを開く・保存、文字コード、
   検索・置換、編集・変換、ブックマーク、行／アドレスへ移動、
   バイトの書き換え・検索、テキストとして読む等）は、入力欄・
   プルダウン・チェックボックスも含めて実要素のまま上部メニューの中へ
   入れ込む。画面にはエディタ本体（テキスト入力欄／バイナリダンプと
   テキストとしてのプレビュー）だけを残し、作業スペースの位置・
   大きさを他の言語モードと同じにして、すっきりさせる。
   メニュー構成：ファイル／編集／表示／移動／機能／フローチャート／ヘルプ
   （フローチャートは flowchart.js がヘルプの前へ入れる）
   シートタブ行も上部バーの2段目へ入れ込む。コード系は従来の
   タブ＋新規＋コードを全部消す、テキスト／バイナリも複数ファイルの
   シートタブ＋新規＋全部消すを表示する（タブ管理は file-tabs.js）。 */
(function () {
  'use strict';
  var bar = document.querySelector('.titlebar');
  if (!bar || bar.querySelector('.mb-menus')) return;

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  var menusWrap = el('div', 'mb-menus');
  menusWrap.setAttribute('role', 'menubar');
  menusWrap.setAttribute('aria-label', 'メニューバー');
  var menus = [];

  function makeMenu(label) {
    var wrap = el('div', 'mb-menu');
    var btn = el('button', 'mb-btn', label);
    btn.type = 'button';
    btn.setAttribute('aria-haspopup', 'true');
    btn.setAttribute('aria-expanded', 'false');
    var drop = el('div', 'mb-drop');
    drop.setAttribute('role', 'menu');
    drop.setAttribute('aria-label', label);
    wrap.appendChild(btn);
    wrap.appendChild(drop);
    menusWrap.appendChild(wrap);
    var menu = { wrap: wrap, btn: btn, drop: drop, label: label };
    menus.push(menu);
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var wasOpen = wrap.classList.contains('open');
      closeAll();
      if (!wasOpen) openMenu(menu);
    });
    btn.addEventListener('mouseenter', function () {
      if (menus.some(function (m) { return m.wrap.classList.contains('open'); })) {
        closeAll();
        openMenu(menu);
      }
    });
    return menu;
  }
  function openMenu(menu) {
    menu.wrap.classList.add('open');
    menu.btn.setAttribute('aria-expanded', 'true');
    /* 画面の右端からはみ出す場合は左へ寄せる（狭い画面でも全部見える） */
    menu.drop.style.marginLeft = '';
    if (window.innerWidth > 899) {
      var r = menu.drop.getBoundingClientRect();
      var over = r.right - (window.innerWidth - 6);
      if (over > 0) menu.drop.style.marginLeft = (-over) + 'px';
    }
  }
  function closeAll() {
    menus.forEach(function (m) {
      m.wrap.classList.remove('open');
      m.btn.setAttribute('aria-expanded', 'false');
    });
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.mb-menu')) closeAll();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    closeAll();
    /* 設定・マニュアルのモーダルと、学習ノート／便利機能の
       パネルも Escape で閉じる（閉じるボタンが画面外へ
       スクロールしてしまう場合があるため） */
    [['settingsModal', 'btnSettingsClose'], ['manualModal', 'btnManualClose'],
     ['learnModal', 'learnClose'], ['toolModal', 'toolClose']].forEach(function (pair) {
      var m = document.getElementById(pair[0]);
      if (m && getComputedStyle(m).display !== 'none') {
        var closeBtn = document.getElementById(pair[1]);
        if (closeBtn) closeBtn.click();
        else m.style.display = 'none';
      }
    });
  });
  /* メニュー内のボタンを押したらメニューを閉じる
     （入力欄・プルダウンの操作では閉じない）。
     テキスト／バイナリの操作欄（data-mb-keep の区画）は、検索・置換や
     バイトの書き換えなどを続けて行えるよう、押しても開いたままにする。
     ただし移動系など mb-close-after のボタンは、押したら閉じて
     エディタ側が見えるようにする。 */
  menusWrap.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b || b.classList.contains('mb-btn')) return;
    if (b.closest('[data-mb-keep]') && !b.classList.contains('mb-close-after')) return;
    setTimeout(closeAll, 0);
  });
  /* メニューの中にある要素のメニューを開く（Ctrl+F 等で
     メニュー内の入力欄へフォーカスするときに使う） */
  function openMenuFor(node) {
    if (!node) return null;
    var wrap = node.closest ? node.closest('.mb-menu') : null;
    if (!wrap) return null;
    var menu = menus.filter(function (m) { return m.wrap === wrap; })[0];
    if (menu && !wrap.classList.contains('open')) { closeAll(); openMenu(menu); }
    return menu;
  }

  /* modes: 出すモード（'code'=Python/C/Web/Kotlin、'text'、'binary'）。省略時は全モード */
  function proxyItem(label, targetId, title, modes) {
    var b = el('button', 'mb-item', label);
    b.type = 'button';
    if (title) b.title = title;
    if (modes) b.setAttribute('data-mb-modes', modes);
    b.addEventListener('click', function () {
      var t = $(targetId);
      if (t) t.click();
    });
    return b;
  }
  /* 画面内の入力欄へ移動してフォーカスする項目（検索・行移動など） */
  function focusItem(label, targetId, title, modes) {
    var b = el('button', 'mb-item', label);
    b.type = 'button';
    if (title) b.title = title;
    if (modes) b.setAttribute('data-mb-modes', modes);
    b.addEventListener('click', function () {
      var t = $(targetId);
      if (!t) return;
      t.scrollIntoView({ block: 'center' });
      t.focus();
      if (t.select) t.select();
    });
    return b;
  }
  function moveInto(menu, node) {
    if (node) menu.drop.appendChild(node);
  }
  function addSep(menu, modes) {
    var s = el('div', 'mb-sep');
    if (modes) s.setAttribute('data-mb-modes', modes);
    menu.drop.appendChild(s);
  }
  /* メニュー内の区画（テキスト／バイナリの操作欄を実要素のまま入れる） */
  function menuSection(menu, modes) {
    var s = el('div', 'mb-section');
    if (modes) s.setAttribute('data-mb-modes', modes);
    s.setAttribute('data-mb-keep', '1');
    menu.drop.appendChild(s);
    return s;
  }
  function rowOf(id) {
    var e = $(id);
    return e && e.closest ? e.closest('.row') : null;
  }
  function moveNode(parent, node) {
    if (parent && node) parent.appendChild(node);
  }

  /* テキスト／バイナリの操作行を、移す前に捕まえておく */
  var txtArea = $('txtArea');
  var binArea = $('binArea');
  var txtHead = txtArea ? txtArea.querySelector('h2.sec') : null;
  var binHead = binArea ? binArea.querySelector('h2.sec') : null;
  var txtFileRow = rowOf('btnTxtOpen');
  var txtFileNote = txtFileRow ? txtFileRow.nextElementSibling : null;
  var txtSearchRow = rowOf('txtFind');
  var txtToolRow = $('txtToolRow');
  var txtJumpRow = rowOf('txtJumpInput');
  var binFileRow = rowOf('btnBinOpen');
  var binPageRow = rowOf('btnBinPrevPage');
  var binEditRow = rowOf('btnBinApply');
  var binSearchRow = rowOf('binSearchHex');
  var binPreviewRow = rowOf('binPreviewEnc');
  var binPreviewTitle = binArea ? binArea.querySelector('h3') : null;
  /* 行ごとメニューへ移すと、その中のボタンは構築中いったん文書から
     外れて getElementById で取れなくなるので、個別に移すボタンは
     先に参照を確保しておく */
  var btnTxtUndo = $('btnTxtUndo');
  var btnTxtRedo = $('btnTxtRedo');
  var btnTxtWrap = $('btnTxtWrap');
  var btnTxtSplit = $('btnTxtSplit');
  /* コード系の説明文（赤い行＝エラー…）はテキスト／バイナリでは出さない */
  var codeNote = null;
  Array.prototype.forEach.call(document.querySelectorAll('main > p.note'), function (p) {
    if (!codeNote && p.textContent.indexOf('赤い行＝エラー') === 0) codeNote = p;
  });
  /* 作業スペースを他の言語と同じ位置にする：
     テキスト／バイナリのエディタ領域をコードエディタの直前へ移し、
     操作部分をメニューへ入れたあとは、エディタ本体が画面の
     一番上（シートタブのすぐ下）に来るようにする */
  var editorWrap = document.querySelector('.editor-wrap');
  if (editorWrap && editorWrap.parentNode) {
    if (txtArea) editorWrap.parentNode.insertBefore(txtArea, editorWrap);
    if (binArea) editorWrap.parentNode.insertBefore(binArea, editorWrap);
  }
  /* 押したらメニューを閉じるボタン（移動系・ファイル系） */
  ['btnTxtOpen', 'btnTxtNew', 'btnTxtSave', 'btnTxtReopen', 'btnTxtJump',
   'btnBinOpen', 'btnBinSave', 'btnBinRevert', 'btnBinGoto',
   'btnBinPrevPage', 'btnBinNextPage'].forEach(function (id) {
    var b = $(id);
    if (b) b.classList.add('mb-close-after');
  });

  /* ファイル：コード系はタブ操作。テキスト／バイナリは、画面にあった
     ファイル操作の行（文字コード・改行コード・BOM・保存名なども含む）と
     説明文・状態表示を、実要素のままメニューの中へ入れる */
  var mFile = makeMenu('ファイル');
  mFile.drop.appendChild(proxyItem('＋ 新規タブ', 'btnTabAdd', '新しいファイル（タブ）を追加します', 'code'));
  mFile.drop.appendChild(proxyItem('🗑 コードを全部消す', 'btnResetCode', '開いているタブのコードを全部消して、空のタブ1つだけの最初の状態に戻します（設定や記録は消えません）', 'code'));
  mFile.drop.appendChild(proxyItem('＋ 新規タブ', 'btnFileTabAdd', '新しいタブを追加します', 'text binary'));
  mFile.drop.appendChild(proxyItem('🗑 全部消す', 'btnFileReset', '開いているタブを全部消して、空のタブ1つだけの最初の状態に戻します（設定や記録は消えません）', 'text binary'));
  var txtFileSec = menuSection(mFile, 'text');
  moveNode(txtFileSec, txtHead);
  moveNode(txtFileSec, txtFileRow);
  moveNode(txtFileSec, txtFileNote);
  moveNode(txtFileSec, $('txtStatus'));
  var binFileSec = menuSection(mFile, 'binary');
  moveNode(binFileSec, binHead);
  moveNode(binFileSec, binFileRow);
  moveNode(binFileSec, $('binStatus'));

  /* 編集：コード系はエディタ上の操作行をそのまま移す。
     テキストは戻る／進む＋検索・置換の行＋一致一覧＋編集・変換の行、
     バイナリはバイトの書き換えの行＋検索の行を、入力欄・
     チェックボックスも含めて実要素のまま入れる */
  var mEdit = makeMenu('編集');
  moveInto(mEdit, $('fmtCmpRow'));
  moveInto(mEdit, $('clipRow'));
  moveInto(mEdit, $('vscRow'));
  var txtEditSec = menuSection(mEdit, 'text');
  var txtUndoRow = el('div', 'row');
  moveNode(txtUndoRow, btnTxtUndo);
  moveNode(txtUndoRow, btnTxtRedo);
  txtEditSec.appendChild(txtUndoRow);
  moveNode(txtEditSec, txtSearchRow);
  moveNode(txtEditSec, $('txtFindList'));
  moveNode(txtEditSec, txtToolRow);
  var binEditSec = menuSection(mEdit, 'binary');
  moveNode(binEditSec, binEditRow);
  moveNode(binEditSec, binSearchRow);

  /* 表示：絵文字・設定。テキストの折り返し・上下分割の実ボタンと、
     バイナリの「テキストとして読む」の文字コード選択もここへ入れる */
  var mView = makeMenu('表示');
  moveInto(mView, $('btnEmoji'));
  moveInto(mView, $('btnSettings'));
  var txtViewSec = menuSection(mView, 'text');
  var txtViewRow = el('div', 'row');
  moveNode(txtViewRow, btnTxtWrap);
  moveNode(txtViewRow, btnTxtSplit);
  txtViewSec.appendChild(txtViewRow);
  var binViewSec = menuSection(mView, 'binary');
  moveNode(binViewSec, binPreviewTitle);
  moveNode(binViewSec, binPreviewRow);

  /* 移動：コードは行へ移動の行、テキストは行へ移動の行、
     バイナリはページ送り・アドレスへ移動の行を実要素のまま入れる */
  var mGo = makeMenu('移動');
  moveInto(mGo, $('jumpRowCode'));
  var txtGoSec = menuSection(mGo, 'text');
  moveNode(txtGoSec, txtJumpRow);
  mGo.drop.appendChild(proxyItem('🔖 次のブックマークへ（F2）', 'btnTxtBookmarkNext', null, 'text'));
  var binGoSec = menuSection(mGo, 'binary');
  moveNode(binGoSec, binPageRow);

  /* 機能：言語モード別の機能パネル＋学習ノート＋便利機能＋品質診断 */
  var mFunc = makeMenu('機能');
  moveInto(mFunc, bar.querySelector('.ribbon-tabs'));
  var sep = el('div', 'mb-sep');
  mFunc.drop.appendChild(sep);
  moveInto(mFunc, $('btnLearn'));
  moveInto(mFunc, $('btnTools'));
  /* Professional品質・セキュリティ診断は「機能」メニューの中へ入れる。
     折りたたみ（details）が既定で、テキスト／バイナリでは出さない。
     診断・レポート出力・自動再診断の操作を続けて行えるよう
     data-mb-keep の区画に入れる（指摘クリック時は診断側が
     メニューを閉じてから該当行へ飛ぶ） */
  var pqSec = menuSection(mFunc, 'code');
  moveNode(pqSec, $('proQualityPanel'));

  /* チェックと編集／実行：機能パネルを直接開くボタン（フローチャートとヘルプの間） */
  function panelBtn(label, matchTexts) {
    var b = el('button', 'mb-btn', label);
    b.type = 'button';
    b.addEventListener('click', function () {
      var heads = Array.prototype.filter.call(
        document.querySelectorAll('.panel-head'),
        function (h) {
          return getComputedStyle(h).display !== 'none' &&
            matchTexts.indexOf(h.textContent.trim()) >= 0;
        });
      if (heads[0]) heads[0].click();
    });
    b._matchTexts = matchTexts;
    return b;
  }
  var btnTopCheck = panelBtn('チェックと編集', ['✔ チェックと編集']);
  btnTopCheck.id = 'btnTopCheckEdit';
  var btnTopRun = panelBtn('実行', ['▶ 実行', '▶ プレビューと実行']);
  btnTopRun.id = 'btnTopRun';
  function syncTopPanelBtns() {
    [btnTopCheck, btnTopRun].forEach(function (b) {
      var has = Array.prototype.some.call(
        document.querySelectorAll('.panel-head'),
        function (h) {
          return getComputedStyle(h).display !== 'none' &&
            b._matchTexts.indexOf(h.textContent.trim()) >= 0;
        });
      b.style.display = has ? '' : 'none';
    });
  }

  /* ヘルプ：マニュアル */
  var mHelp = makeMenu('ヘルプ');
  moveInto(mHelp, $('btnManual'));
  menusWrap.insertBefore(btnTopCheck, mHelp.wrap);
  menusWrap.insertBefore(btnTopRun, mHelp.wrap);

  /* バーへ配置：題名・言語モード・メニューが並び、
     「Snow Moon　Ver.…」は右側の端（ブロック画面と位置を合わせる） */
  var version = $('appVersion');
  bar.appendChild(menusWrap);
  if (version) bar.insertBefore(version, bar.firstChild);

  /* シートタブ行を上部バーの2段目へ移す（既存要素そのものを移すので
     タブの切替・追加・削除・保存などのイベントは従来どおり働く） */
  var sheetBar = el('div', 'sheetbar');
  sheetBar.setAttribute('aria-label', 'シートタブ');
  var tabBar = $('tabBar');
  var fileSheetTab = el('div', 'ftab active file-sheet-tab');
  fileSheetTab.id = 'fileSheetTab';
  fileSheetTab.setAttribute('role', 'tab');
  fileSheetTab.setAttribute('aria-selected', 'true');
  fileSheetTab.style.display = 'none';
  var fileSheetLabel = el('span', 'file-sheet-label', '');
  fileSheetTab.appendChild(fileSheetLabel);
  fileSheetTab.addEventListener('click', function () {
    var m = window.__gengoMode || 'python';
    var t = (m === 'text') ? $('txtEditor') : (m === 'binary') ? $('binDump') : null;
    if (t) t.focus();
  });
  if (tabBar) {
    tabBar.insertBefore(fileSheetTab, tabBar.firstChild);
    sheetBar.appendChild(tabBar);
  }
  bar.appendChild(sheetBar);

  /* モードに合わせてシートタブ行を出し分ける。
     コード系：従来のタブ＋「＋ 新規」＋「コードを全部消す」＋説明文。
     テキスト／バイナリ：複数ファイルのシートタブ＋「＋ 新規」＋
     「🗑 全部消す」＋説明文（タブ管理は file-tabs.js）。 */
  function syncSheetTabs() {
    if (!tabBar) return;
    var m = window.__gengoMode || 'python';
    var isFile = (m === 'text' || m === 'binary');
    /* テキスト／バイナリでは旧処理がタブ行全体を隠すため、ここで戻す */
    tabBar.style.display = 'flex';
    tabBar.classList.toggle('file-mode', isFile);
    var codeTabs = $('tabs');
    if (codeTabs) codeTabs.style.display = isFile ? 'none' : '';
    ['btnTabAdd', 'btnResetCode'].forEach(function (id) {
      var b = $(id);
      if (b) b.style.display = isFile ? 'none' : '';
    });
    var note = tabBar.querySelector('.note:not(.file-tab-note)');
    if (note) note.style.display = isFile ? 'none' : '';
    fileSheetTab.style.display = 'none';
    ['fileTabs', 'btnFileTabAdd', 'btnFileReset'].forEach(function (id) {
      var e = $(id);
      if (e) e.style.display = isFile ? '' : 'none';
    });
    var fnote = tabBar.querySelector('.file-tab-note');
    if (fnote) fnote.style.display = isFile ? '' : 'none';
    if (isFile && typeof window.gengoRenderFileTabs === 'function') {
      window.gengoRenderFileTabs();
    }
  }

  /* 開いている機能パネル名を「機能」メニューに表示する */
  function syncFuncLabel() {
    var act = Array.prototype.filter.call(
      document.querySelectorAll('.panel-head.active'),
      function (h) {
        /* テキスト／バイナリの「使い方」はヘルプの項目（Ver.20261218-44） */
        return getComputedStyle(h).display !== 'none' &&
          !h.hasAttribute('data-txtpanel-head') &&
          !h.hasAttribute('data-binpanel-head');
      }
    )[0];
    var ep = $('panelBody-emoji');
    var emojiOpen = !!(ep && getComputedStyle(ep).display !== 'none');
    var name = emojiOpen ? '絵文字' : (act ? act.textContent.trim() : '');
    mFunc.btn.textContent = name ? '機能：' + name.replace(/^[^\p{L}\p{N}]+/u, '') : '機能';
  }
  var obs = new MutationObserver(function () { setTimeout(syncFuncLabel, 0); });
  var tabs = document.querySelector('.ribbon-tabs');
  if (tabs) obs.observe(tabs, { subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
  var emojiBody = $('panelBody-emoji');
  if (emojiBody) obs.observe(emojiBody, { attributes: true, attributeFilter: ['style'] });
  var modeSwitch = bar.querySelector('.mode-switch');
  if (modeSwitch) modeSwitch.addEventListener('click', function () {
    closeAll();
    setTimeout(syncFuncLabel, 60);
    setTimeout(syncTopPanelBtns, 60);
    setTimeout(syncModeItems, 60);
    setTimeout(syncSheetTabs, 60);
  });
  syncFuncLabel();
  syncTopPanelBtns();

  /* 作業スペース（エディタ本体）の大きさを他の言語モードとそろえる。
     表示行数が「自動（FIT）」のときは、コードエディタと同じ計算で
     画面の高さいっぱいに合わせる。バイナリダンプも同じ高さにして、
     ダンプ表示（見出し・アドレス列の固定表示）が崩れないようにする */
  function rowsSetting(key) {
    var v = 'FIT';
    try {
      var p = JSON.parse(localStorage.getItem('pychecker_settings') || 'null');
      if (p && p.autoMig === true && p[key] !== undefined) v = String(p[key]);
    } catch (e) {}
    return v;
  }
  function fitHeight(node) {
    var vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    var top = node.getBoundingClientRect().top + window.scrollY;
    return Math.max(160, Math.floor(vh - top - 16));
  }
  function syncWorkspace() {
    var m = window.__gengoMode || 'python';
    if (codeNote) codeNote.style.display = (m === 'text' || m === 'binary') ? 'none' : '';
    if (m === 'text') {
      var wrap = txtArea ? txtArea.querySelector('.txt-editor-wrap') : null;
      var split = $('txtSplitWrap');
      if (wrap) {
        /* 上下分割のときは上段・下段で作業スペースの高さを
           半分ずつ分け合う（上段が縮まないと下段が画面外へ出る） */
        var total;
        if (/^(FIT|自動)$/i.test(rowsSetting('txt'))) {
          total = fitHeight(wrap);
        } else {
          total = parseInt(wrap.dataset.fullH, 10) ||
            parseInt(wrap.style.height, 10) || 340;
        }
        wrap.dataset.fullH = String(total);
        if (split && split.style.display !== 'none') {
          var half = Math.max(120, Math.floor((total - 6) / 2));
          wrap.style.height = half + 'px';
          split.style.height = half + 'px';
        } else {
          wrap.style.height = total + 'px';
        }
      }
    } else if (m === 'binary') {
      var dump = $('binDump');
      if (dump) {
        var h;
        if (/^(FIT|自動)$/i.test(rowsSetting('prog'))) {
          h = fitHeight(dump);
        } else {
          h = parseInt(editorWrap && editorWrap.style.height, 10) || 340;
        }
        dump.style.height = h + 'px';
        dump.style.maxHeight = 'none';
      }
    }
  }

  /* モードに合わせてメニュー項目を出し分ける。
     テキスト／バイナリではコード系専用の「コメント削除」は出さない */
  function syncModeItems() {
    var m = window.__gengoMode || 'python';
    var kind = (m === 'text' || m === 'binary') ? m : 'code';
    Array.prototype.forEach.call(menusWrap.querySelectorAll('[data-mb-modes]'), function (e) {
      var modes = e.getAttribute('data-mb-modes').split(' ');
      e.style.display = (modes.indexOf(kind) >= 0) ? '' : 'none';
    });
    var strip = $('btnStripComments');
    if (strip) strip.style.display = (kind === 'code') ? '' : 'none';
    syncWorkspace();
  }
  syncModeItems();
  syncSheetTabs();
  window.__gengoSyncWorkspace = syncWorkspace;
  window.addEventListener('load', function () { syncModeItems(); syncSheetTabs(); });
  window.addEventListener('resize', function () { syncWorkspace(); });
  /* ファイルを開く・保存する・名前を変える・編集するたびに
     シートタブの名前と未保存マークを追従させる */
  document.addEventListener('click', function () { setTimeout(syncSheetTabs, 80); });
  document.addEventListener('input', function () { setTimeout(syncSheetTabs, 80); });
  /* モード切替の取りこぼしでメニュー項目の出し分けがずれないよう、
     シートタブと一緒に定期的にそろえる（診断パネル等） */
  setInterval(function () { syncSheetTabs(); syncModeItems(); }, 600);

  /* テキストモードのショートカットで、メニュー内の入力欄を開く。
     Ctrl+F＝検索（編集メニュー）、Ctrl+H＝置換（編集メニュー）、
     Ctrl+G＝行へ移動（移動メニュー）、Ctrl+S＝保存 */
  document.addEventListener('keydown', function (e) {
    if ((window.__gengoMode || 'python') !== 'text') return;
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    var k = String(e.key || '').toLowerCase();
    var targetId = (k === 'f') ? 'txtFind' : (k === 'h') ? 'txtReplace'
      : (k === 'g') ? 'txtJumpInput' : null;
    if (targetId) {
      var t = $(targetId);
      if (!t) return;
      e.preventDefault();
      e.stopPropagation();
      openMenuFor(t);
      /* メニューの表示遷移（visibility .12s）が終わる前に focus すると
         効かないので、少し待ってからフォーカスする */
      setTimeout(function () { t.focus(); if (t.select) t.select(); }, 180);
    } else if (k === 's') {
      var inMenu = e.target && e.target.closest && e.target.closest('.mb-menu');
      var inEditor = e.target === $('txtEditor') || e.target === $('txtEditor2');
      if (inMenu || inEditor) {
        e.preventDefault();
        e.stopPropagation();
        var save = $('btnTxtSave');
        if (save) save.click();
        closeAll();
      }
    }
  }, true);

  window.gengoCloseMenus = closeAll;
})();
