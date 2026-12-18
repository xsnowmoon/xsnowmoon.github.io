
(function () {
  var band = document.querySelector('.ribbon-band'); if (!band) return;
  var bar = document.createElement('div'); bar.className = 'drawer-bar';
  bar.innerHTML = '<span id="drawerTitle"></span><button type="button" id="drawerWide" title="パネルの幅を切り替えます（パネル右端の境界をドラッグしても自由に幅を変えられます）">↔ 広げる</button><button type="button" id="drawerClose">✖ 閉じる</button>';
  band.insertBefore(bar, band.firstChild);
  function isOpen() { return Array.prototype.some.call(band.querySelectorAll('.panel-body'), function (b) { return getComputedStyle(b).display !== 'none'; }); }
  var raf = 0;
  var lastPanelKey = null;
  function refit() { cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { if (window.gengoRefit) window.gengoRefit(); }); }
  function sync() {
    var open = isOpen(); document.body.classList.toggle('panel-open', open);
    
    var act = Array.prototype.filter.call(document.querySelectorAll('.panel-head.active'), function (h) { return getComputedStyle(h).display !== 'none'; })[0];
    
    var ep = document.getElementById('panelBody-emoji');
    var emojiOpen = !!(ep && getComputedStyle(ep).display !== 'none');
    document.getElementById('drawerTitle').textContent = emojiOpen ? '😊 絵文字' : (act ? act.textContent.trim() : '');
    

    var key = act ? (act.getAttribute('data-cpanel-head') || act.getAttribute('data-webpanel-head') || '') : '';
    if (key !== lastPanelKey) { lastPanelKey = key; document.body.classList.remove('drawer-no-auto'); }
    document.body.classList.toggle('drawer-auto-wide', open && (key === 'board' || key === 'cprob' || key === 'webpreview') && !document.body.classList.contains('drawer-no-auto'));
    placeHandle();
    refit();
  }
  new MutationObserver(sync).observe(band, { subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
  new MutationObserver(sync).observe(document.querySelector('.ribbon-tabs'), { subtree: true, attributes: true, attributeFilter: ['class'] });
  document.getElementById('drawerClose').addEventListener('click', function () { var ep = document.getElementById('panelBody-emoji'); if (ep && getComputedStyle(ep).display !== 'none' && window.gengoEmojiClose) { gengoEmojiClose(); return; } var a = Array.prototype.filter.call(document.querySelectorAll('.panel-head.active'), function (h) { return getComputedStyle(h).display !== 'none'; })[0]; if (a) a.click(); });
  document.getElementById('drawerWide').addEventListener('click', function () {
    var w = document.body.classList.toggle('drawer-wide'); this.textContent = w ? '↔ 狭く' : '↔ 広げる';
    /* 幅が変わったらドラッグ境界もパネル右端へ一緒に移動する
       （これがないと境界線が元の位置に残り、パネル中央に縦線が出る） */
    placeHandle();
    requestAnimationFrame(placeHandle);
    refit();
  });

  /* パネル幅のドラッグ調整（サンプル等の2列目パネル共通）
     右端の境界をドラッグして自由に幅を変えられる。幅は保存され次回も同じ幅で開く。
     境界のダブルクリックで既定の幅に戻る。「↔ 広げる」ボタンは従来どおり使える
     （広げたあと「↔ 狭く」を押すと、ドラッグで決めた幅に戻る）。 */
  var DRAWER_W_KEY = 'gengo_drawer_w';
  var handle = document.createElement('div');
  handle.id = 'drawerResize';
  handle.title = 'ドラッグでパネルの幅変更／ダブルクリックで既定の幅に戻す';
  handle.setAttribute('role', 'separator');
  handle.setAttribute('aria-orientation', 'vertical');
  handle.setAttribute('aria-label', 'パネルの幅');
  handle.tabIndex = 0;
  document.body.appendChild(handle);
  function clampDrawerW(w) {
    var mobile = window.innerWidth <= 899;
    var max = mobile ? Math.floor(window.innerWidth * 0.96)
                     : Math.max(320, window.innerWidth - 260);
    return Math.max(200, Math.min(Math.round(w), max));
  }
  function setDrawerW(w, save) {
    w = clampDrawerW(w);
    document.body.style.setProperty('--drw-custom', w + 'px');
    if (save) { try { localStorage.setItem(DRAWER_W_KEY, String(w)); } catch (e) {} }
    return w;
  }
  function placeHandle() {
    var open = document.body.classList.contains('panel-open');
    var r = band.getBoundingClientRect();
    if (!open || r.width === 0) {
      handle.style.display = 'none';
      document.body.classList.remove('drawer-is-wide');
      return;
    }
    handle.style.display = 'block';
    handle.style.left = r.right + 'px';
    handle.style.top = r.top + 'px';
    handle.style.height = r.height + 'px';
    /* パネルが広いときは中身が横に伸びすぎないよう2列表示などに切り替える */
    var isWide = r.width >= 560;
    if (document.body.classList.contains('drawer-is-wide') !== isWide) {
      document.body.classList.toggle('drawer-is-wide', isWide);
    }
  }
  /* パネルの大きさが変わるたびに境界を右端へ追従させる
     （「広げる／狭く」ボタン、自動で広がるパネル、画面サイズ変更など） */
  if (window.ResizeObserver) {
    new ResizeObserver(function () { placeHandle(); }).observe(band);
  }
  function exitWideForDrag() {
    if (document.body.classList.contains('drawer-wide')) {
      document.body.classList.remove('drawer-wide');
      document.getElementById('drawerWide').textContent = '↔ 広げる';
    }
    if (document.body.classList.contains('drawer-auto-wide')) {
      document.body.classList.add('drawer-no-auto');
      document.body.classList.remove('drawer-auto-wide');
    }
  }
  try {
    var savedW = parseInt(localStorage.getItem(DRAWER_W_KEY) || '', 10);
    if (savedW >= 200) setDrawerW(savedW, false);
  } catch (e) {}
  handle.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    try { handle.setPointerCapture(e.pointerId); } catch (err) {}
    exitWideForDrag();
    handle.classList.add('dragging');
    document.body.classList.add('drawer-dragging');
    var bandLeft = band.getBoundingClientRect().left;
    function move(ev) {
      setDrawerW(ev.clientX - bandLeft, false);
      placeHandle();
      refit();
    }
    function up() {
      handle.classList.remove('dragging');
      document.body.classList.remove('drawer-dragging');
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
      handle.removeEventListener('pointercancel', up);
      setDrawerW(band.getBoundingClientRect().width, true);
      placeHandle();
      refit();
    }
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', up);
  });
  handle.addEventListener('dblclick', function () {
    try { localStorage.removeItem(DRAWER_W_KEY); } catch (e) {}
    document.body.style.removeProperty('--drw-custom');
    document.body.classList.remove('drawer-wide', 'drawer-no-auto');
    document.getElementById('drawerWide').textContent = '↔ 広げる';
    sync();
  });
  handle.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    exitWideForDrag();
    var step = (e.shiftKey ? 50 : 10) * (e.key === 'ArrowRight' ? 1 : -1);
    setDrawerW(band.getBoundingClientRect().width + step, true);
    placeHandle();
    refit();
  });
  window.addEventListener('resize', placeHandle);
  window.addEventListener('resize', refit);
  document.querySelector('.mode-switch').addEventListener('click', function () { setTimeout(refit, 60); });
  if (window.ResizeObserver) { var ro = new ResizeObserver(refit); ['tabBar', 'clipRow'].forEach(function (id) { var el = document.getElementById(id); if (el) ro.observe(el); }); }
  var nb = document.createElement('button'); nb.type = 'button'; nb.id = 'gengoNavBtn'; nb.textContent = '☰ メニュー';
  var back = document.createElement('div'); back.id = 'gengoNavBack';
  document.body.appendChild(nb); document.body.appendChild(back);
  function navClose() { document.body.classList.remove('nav-open'); }
  nb.addEventListener('click', function () { document.body.classList.toggle('nav-open'); });
  back.addEventListener('click', navClose);
  document.querySelector('.titlebar').addEventListener('click', function (e) {
    if (e.target.closest('.mode-btn, .panel-head, #btnManual, #btnLearn, #btnTools, #btnEmoji, #btnSettings')) setTimeout(navClose, 0);
  });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', refit);
  window.addEventListener('orientationchange', function () { setTimeout(refit, 200); });
  sync();
})();

/* ===== モードまたぎの表示・対象の修正（Ver.20261216-01） =====
   PEP 8／Remote-SSH／ステータス行の表示残り、便利機能（印刷・複雑さ・読み上げ）と
   ショートカットの対象モード、絵文字検索の件数、同名タブ、マニュアル章順、
   テキスト／バイナリ／SSH設定のフォルダ保存をここでそろえる。 */
(function () {
  'use strict';
  var LABELS = { python: 'Python', c: 'C言語', web: 'Web', kotlin: 'Kotlin', java: 'Java', javascript: 'JavaScript', sql: 'SQL', css: 'CSS', text: 'テキスト', binary: 'バイナリ' };
  function mode() { return window.__gengoMode || 'python'; }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function notice(msg) { if (window.__saveNotice) window.__saveNotice(msg); }

  function updateStatusLine() {
    var el = $('vscStatus');
    if (!el) return;
    var m = mode();
    var ed = $('editor');
    if (!ed) return;
    var pos = ed.selectionStart || 0;
    var before = ed.value.slice(0, pos);
    var lineNo = before.split('\n').length;
    var colNo = pos - before.lastIndexOf('\n');
    var unit = (m === 'web') ? 2 : 4;
    var indentLabel = 'スペース' + unit;
    var sample = ed.value.split('\n').filter(function (l) { return /^[ \t]+\S/.test(l); })[0];
    if (sample && sample[0] === '\t') indentLabel = 'タブ';
    el.textContent = (LABELS[m] || m) + ' | ' + lineNo + '行 ' + colNo + '列 | インデント: ' + indentLabel;
  }

  function syncSaveButtons() {
    var hasFolder = !!window.__saveDirHandle;
    var txt = $('btnTxtSave'), bin = $('btnBinSave'), ssh = $('btnSshDownloadConfig');
    if (txt) txt.textContent = hasFolder ? '💾 フォルダへ保存' : '💾 保存（ダウンロード）';
    if (bin) bin.textContent = hasFolder ? '💾 フォルダへ保存' : '💾 保存（ダウンロード）';
    if (ssh) ssh.textContent = hasFolder ? '⬇ SSH設定をフォルダへ保存' : '⬇ SSH設定を保存';
  }
  window.__gengoSyncSaveButtons = syncSaveButtons;

  function syncModeExtras() {
    var m = mode();
    var isFile = (m === 'text' || m === 'binary');
    var row = $('vscRow');
    if (row) row.style.display = isFile ? 'none' : '';
    ['btnPep8Check', 'btnPep8Fix', 'pep8Summary'].forEach(function (id) {
      var el = $(id);
      if (el) el.style.display = (m === 'python') ? '' : 'none';
    });
    if (m !== 'python') { var pp = $('pep8Panel'); if (pp) pp.style.display = 'none'; }
    var sshBtn = $('btnSshToggle');
    if (sshBtn) sshBtn.style.display = isFile ? 'none' : '';
    if (isFile) { var sp = $('sshPanel'); if (sp) sp.style.display = 'none'; }
    if (!isFile) updateStatusLine();
    syncSaveButtons();
  }
  if (typeof gengoApplyModeUI === 'function') {
    var prevApplyModeUI = gengoApplyModeUI;
    gengoApplyModeUI = function () { prevApplyModeUI(); syncModeExtras(); };
  }
  syncModeExtras();
  window.addEventListener('load', syncModeExtras);
  document.addEventListener('DOMContentLoaded', syncModeExtras);

  /* 同名タブの重複防止：同じ名前・同じ内容なら既存タブへ移動、内容が違えば連番を付ける */
  if (typeof addTab === 'function') {
    var origAddTab = addTab;
    addTab = function (name, code) {
      code = code || '';
      if (name && typeof fileTabs !== 'undefined' && Array.isArray(fileTabs)) {
        var ed = $('editor');
        if (ed && fileTabs[activeTab]) fileTabs[activeTab].code = ed.value;
        var idx = -1;
        for (var i = 0; i < fileTabs.length; i++) {
          if (fileTabs[i].name === name && fileTabs[i].code === code) { idx = i; break; }
        }
        if (idx >= 0) {
          if (idx !== activeTab && typeof switchTab === 'function') switchTab(idx);
          else if (typeof renderTabs === 'function') renderTabs();
          return;
        }
        if (fileTabs.some(function (t) { return t.name === name; })) {
          var k = 2, renamed = name + ' (' + k + ')';
          while (fileTabs.some(function (t) { return t.name === renamed; })) { k++; renamed = name + ' (' + k + ')'; }
          name = renamed;
        }
      }
      origAddTab(name, code);
    };
  }

  /* 絵文字検索：生成顔文字の共通キーワードで数千件出ないよう、一致の強さ順＋上限表示 */
  if (typeof gengoEmojiRenderGrid === 'function' && typeof GENGO_EMOJI_CATS !== 'undefined') {
    gengoEmojiRenderGrid = function () {
      var grid = $('emojiGrid');
      if (!grid) return;
      var q = $('emojiSearch').value.trim();
      grid.innerHTML = '';
      var list = [];
      var total = 0;
      if (q) {
        var seen = {};
        GENGO_EMOJI_CATS.forEach(function (cat) {
          var generated = cat.items.length > 300;
          var hits = [];
          cat.items.forEach(function (item) {
            var name = item[1] || '';
            var score = -1;
            if (item[0] === q || name === q) score = 0;
            else if (name.indexOf(q) === 0) score = 1;
            else if (name.split(/\s+/).indexOf(q) >= 0) score = 2;
            else if (name.indexOf(q) >= 0) score = 3;
            if (score >= 0) hits.push({ item: item, kao: !!cat.kao, score: score });
          });
          hits.sort(function (a, b) { return a.score - b.score; });
          total += hits.length;
          /* 生成カテゴリ（共通キーワード付き）は代表分だけ出す */
          if (generated) hits = hits.slice(0, 24);
          hits.forEach(function (h) {
            if (seen[h.item[0]]) return;
            seen[h.item[0]] = 1;
            list.push(h);
          });
        });
        list.sort(function (a, b) { return a.score - b.score; });
      } else {
        var cat = GENGO_EMOJI_CATS[gengoEmojiCat];
        list = cat.items.map(function (item) { return { item: item, kao: !!cat.kao }; });
        total = list.length;
      }
      if (!list.length) {
        grid.innerHTML = '<span class="note">見つかりませんでした。別の言葉で探してみてください。</span>';
        return;
      }
      var LIMIT = 240;
      var shown = q ? list.slice(0, LIMIT) : list;
      if (q && (total > shown.length)) {
        var note = document.createElement('span');
        note.className = 'note';
        note.style.gridColumn = '1 / -1';
        note.textContent = '「' + q + '」の検索結果は全' + total + '件です。名前が一致するものを先に、' + shown.length + '件まで表示しています（生成顔文字はカテゴリごとに代表分のみ）。言葉を絞ると探しやすくなります。';
        grid.appendChild(note);
      }
      shown.forEach(function (rec) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'emoji-item' + (rec.kao ? ' kao' : '');
        b.textContent = rec.item[0];
        b.title = rec.item[1];
        b.addEventListener('click', function () { gengoEmojiInsert(rec.item[0]); });
        grid.appendChild(b);
      });
    };
  }

  /* マニュアル章順：開くたびに「現在のモードの章→残りは元の順」で並べ直す */
  var manualBody = $('manualBody');
  var manualBtn = $('btnManual');
  if (manualBody && manualBtn) {
    var origOrder = Array.prototype.map.call(
      manualBody.querySelectorAll(':scope > section'), function (s) { return s.id; });
    var MODE_SECTION = { python: 'manualPy', c: 'manualC', web: 'manualWeb', kotlin: 'manualKt', java: 'manualJava', javascript: 'manualJs', sql: 'manualSql', css: 'manualCss', text: 'manualTxt', binary: 'manualBin' };
    manualBtn.addEventListener('click', function () {
      setTimeout(function () {
        var cur = MODE_SECTION[mode()];
        var order = (cur ? [cur] : []).concat(origOrder.filter(function (id) { return id !== cur; }));
        order.forEach(function (id) {
          var sec = $(id);
          if (sec && sec.parentNode === manualBody) manualBody.appendChild(sec);
        });
        manualBody.scrollTop = 0;
      }, 0);
    });
  }

  /* テキスト／バイナリ／SSH設定も保存先フォルダへ（指定時のみ差し替え） */
  document.addEventListener('click', function (e) {
    if (!window.__saveDirHandle || typeof window.__saveBlob !== 'function') return;
    var btn = e.target && e.target.closest ? e.target.closest('button') : null;
    if (!btn) return;
    if (btn.id === 'btnTxtSave') {
      var ta = $('txtEditor');
      if (!ta) return;
      e.preventDefault(); e.stopPropagation();
      var nameInput = $('txtSaveName');
      var tname = (((nameInput && nameInput.value.trim()) || (typeof gengoTxtName !== 'undefined' && gengoTxtName) || 'memo.txt')).replace(/[\\/:*?"<>|]/g, '_');
      /* 表示中の文字コード・改行・BOMのまま保存する（無言でUTF-8にしない） */
      var encResult = (typeof gengoTxtEncodeForSave === 'function')
        ? gengoTxtEncodeForSave(ta.value)
        : { bytes: new TextEncoder().encode(ta.value), unmappable: [] };
      if (encResult.unmappable && encResult.unmappable.length) {
        var okSave = window.confirm('選んだ文字コードで表せない文字が含まれています：' +
          encResult.unmappable.slice(0, 10).join(' ') +
          '\nそのまま保存すると、その文字は「?」になります。よろしいですか？');
        if (!okSave) return;
      }
      window.__saveBlob(tname, new Blob([encResult.bytes], { type: 'application/octet-stream' })).then(function (ok) {
        if (ok) {
          if (typeof gengoTxtBytes !== 'undefined') gengoTxtBytes = new Uint8Array(encResult.bytes);
          if (typeof gengoTxtBaseline !== 'undefined') gengoTxtBaseline = ta.value;
          if (typeof gengoTxtDecoded !== 'undefined') gengoTxtDecoded = ta.value;
          if (typeof gengoTxtHasFile !== 'undefined') gengoTxtHasFile = true;
          if (typeof gengoTxtName !== 'undefined') gengoTxtName = tname;
          if (typeof gengoTxtUpdateStats === 'function') gengoTxtUpdateStats();
          if (typeof gengoTxtSaveState === 'function') gengoTxtSaveState();
          if (typeof gengoTxtPersistBytes === 'function') gengoTxtPersistBytes();
          notice('💾 「' + tname + '」を保存先フォルダ「' + window.__saveDirHandle.name + '」へ保存しました（' +
            (typeof gengoTxtFormatLabel === 'function' ? gengoTxtFormatLabel() : '') + '）。');
        }
      });
    } else if (btn.id === 'btnBinSave') {
      if (typeof gengoBinData === 'undefined' || !gengoBinData) return;
      e.preventDefault(); e.stopPropagation();
      var bname = (typeof gengoBinName !== 'undefined' && gengoBinName) || 'edited.bin';
      window.__saveBlob(bname, new Blob([gengoBinData], { type: 'application/octet-stream' })).then(function (ok) {
        if (ok) notice('💾 「' + bname + '」を保存先フォルダ「' + window.__saveDirHandle.name + '」へ保存しました。');
      });
    } else if (btn.id === 'btnSshDownloadConfig') {
      if (!window.GengoRemoteSsh) return;
      var profile = {
        name: ($('sshName') || {}).value || '', host: ($('sshHost') || {}).value || '',
        user: ($('sshUser') || {}).value || '', port: ($('sshPort') || {}).value || '',
        keyPath: ($('sshKeyPath') || {}).value || '', remoteDir: ($('sshRemoteDir') || {}).value || ''
      };
      var v = window.GengoRemoteSsh.validate(profile);
      if (!v.ok) return; /* 入力エラー表示は元の処理に任せる */
      e.preventDefault(); e.stopPropagation();
      var sname = 'ssh-config-' + (v.profile.name || v.profile.host).replace(/[^A-Za-z0-9._-]/g, '-') + '.txt';
      var text = window.GengoRemoteSsh.buildConfig(v.profile) + '\n';
      window.__saveBlob(sname, new Blob([text], { type: 'text/plain;charset=utf-8' })).then(function (ok) {
        var st = $('sshStatus');
        if (ok && st) st.textContent = '設定ファイルを保存先フォルダへ保存しました。~/.ssh/config に追記してください';
      });
    }
  }, true);

  /* 便利機能（印刷・読み上げ）をテキスト／バイナリの表示内容に向ける */
  function fileModeText() {
    if (mode() === 'text') {
      var ta = $('txtEditor');
      return ta ? ta.value : '';
    }
    var status = $('binStatus');
    var dump = $('binDump');
    return ((status ? status.textContent + '\n\n' : '') + (dump ? dump.textContent : '')).trim();
  }
  function printFileMode() {
    var area = $('printArea');
    if (!area) { area = document.createElement('div'); area.id = 'printArea'; document.body.appendChild(area); }
    var now = new Date();
    area.innerHTML = '<h1>言語職人　' + esc(LABELS[mode()]) + '印刷</h1>' +
      '<p>モード：' + esc(LABELS[mode()]) + '　印刷日：' + now.getFullYear() + '/' + (now.getMonth() + 1) + '/' + now.getDate() + '</p>' +
      '<pre>' + esc(fileModeText()) + '</pre><p>Snow Moon</p>';
    window.print();
  }
  var speakingFile = false;
  function speakFileMode() {
    if (!('speechSynthesis' in window)) { alert('このブラウザは音声読み上げに対応していません。'); return; }
    if (speakingFile) { speechSynthesis.cancel(); speakingFile = false; return; }
    var text = fileModeText();
    if (!text) { notice('読み上げる内容がありません。先にファイルを開くか、テキストを入力してください。'); return; }
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text.slice(0, 3000));
    u.lang = 'ja-JP';
    u.onend = function () { speakingFile = false; };
    u.onerror = function () { speakingFile = false; };
    speakingFile = true;
    speechSynthesis.speak(u);
  }
  document.addEventListener('click', function (e) {
    var m = mode();
    if (m !== 'text' && m !== 'binary') return;
    var btn = e.target && e.target.closest ? e.target.closest('#toolPrintBtn, #toolSpeakBtn') : null;
    if (!btn) return;
    e.preventDefault(); e.stopPropagation();
    if (btn.id === 'toolPrintBtn') printFileMode();
    else speakFileMode();
  }, true);

  /* 複雑さ表示をテキスト／バイナリ向けの集計に差し替える */
  function renderFileComplexity(box) {
    var m = mode();
    if (m === 'text') {
      var ta = $('txtEditor');
      var text = ta ? ta.value : '';
      var lines = text === '' ? 0 : text.split('\n').length;
      box.innerHTML = '<table>' +
        '<tr><th>モード</th><td>テキスト</td></tr>' +
        '<tr><th>行数</th><td>' + lines + '</td></tr>' +
        '<tr><th>文字数</th><td>' + text.length + '</td></tr></table>' +
        '<p class="tool-note">コードの複雑さ（循環的複雑度）はプログラム系モードで表示します。ここではテキストの量を表示しています。</p>';
    } else if (m === 'binary') {
      var size = (typeof gengoBinData !== 'undefined' && gengoBinData) ? gengoBinData.length : 0;
      box.innerHTML = '<table>' +
        '<tr><th>モード</th><td>バイナリ</td></tr>' +
        '<tr><th>サイズ</th><td>' + (size ? size.toLocaleString() + ' バイト' : 'ファイル未選択') + '</td></tr></table>' +
        '<p class="tool-note">コードの複雑さ（循環的複雑度）はプログラム系モードで表示します。ここではバイナリのサイズを表示しています。</p>';
    }
  }
  var complexityObserver = new MutationObserver(function () {
    var m = mode();
    if (m !== 'text' && m !== 'binary') return;
    var box = $('toolComplexity');
    if (!box || box.__gengoFileMode === m + ':' + fileModeText().length) return;
    box.__gengoFileMode = m + ':' + fileModeText().length;
    renderFileComplexity(box);
  });
  complexityObserver.observe(document.body, { childList: true, subtree: true });

  /* ショートカット：実行／チェック／印刷／読み上げを現在のモードに向ける */
  var SC_DEFAULTS = { check: 'Ctrl+Shift+K', run: 'Ctrl+Shift+R', print: 'Ctrl+Shift+P', speak: 'Ctrl+Shift+S' };
  function shortcutMap() {
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem('gengo_shortcuts_v1') || '{}') || {}; } catch (e) {}
    var map = {};
    Object.keys(SC_DEFAULTS).forEach(function (k) { map[k] = saved[k] || SC_DEFAULTS[k]; });
    return map;
  }
  function comboOf(e) {
    var parts = [];
    if (e.ctrlKey || e.metaKey) parts.push('Ctrl');
    if (e.altKey) parts.push('Alt');
    if (e.shiftKey) parts.push('Shift');
    if (['Control', 'Alt', 'Shift', 'Meta'].indexOf(e.key) >= 0) return null;
    parts.push(e.key.length === 1 ? e.key.toUpperCase() : e.key);
    return parts.join('+');
  }
  document.addEventListener('keydown', function (e) {
    var combo = comboOf(e);
    if (!combo) return;
    var map = shortcutMap();
    var m = mode();
    var action = null;
    Object.keys(map).forEach(function (k) { if (map[k] === combo) action = k; });
    if (!action) return;
    if (action === 'run' && (m === 'kotlin' || m === 'java' || m === 'sql' ||
        m === 'text' || m === 'binary')) {
      e.preventDefault(); e.stopPropagation();
      notice(m === 'kotlin'
        ? 'Kotlinの実行はブラウザの中ではできません（JVMが必要です）。公式の Kotlin Playground に貼り付けて実行してください。Pythonのプログラムは実行していません。'
        : m === 'java'
          ? 'Javaの実行はブラウザの中ではできません（JDK／JVMが必要です）。「機能」→「▶ 実行のしかた」で手順を確認してください。Pythonのプログラムは実行していません。'
          : m === 'sql'
            ? 'SQLの実行はブラウザの中ではできません（データベースが必要です）。「機能」→「▶ 実行のしかた」で手順を確認してください。Pythonのプログラムは実行していません。'
            : LABELS[m] + 'モードには実行機能がありません。Pythonのプログラムは実行していません。');
    } else if (action === 'check' && m !== 'python') {
      var btnId = { c: 'btnCCheck', web: 'btnWebCheck', kotlin: 'btnKtCheck', java: 'btnjavaCheck', javascript: 'btnjavascriptCheck', sql: 'btnsqlCheck', css: 'btncssCheck' }[m];
      e.preventDefault(); e.stopPropagation();
      if (btnId && $(btnId)) $(btnId).click();
      else notice(LABELS[m] + 'モードにはチェック機能がありません。');
    } else if ((action === 'print' || action === 'speak') && (m === 'text' || m === 'binary')) {
      e.preventDefault(); e.stopPropagation();
      if (action === 'print') printFileMode();
      else speakFileMode();
    }
  }, true);
})();
