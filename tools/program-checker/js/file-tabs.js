/* 言語職人 テキスト／バイナリのシートタブ（Ver.20261217-07）
   コード系と同じように、テキストとバイナリでも複数のファイルを
   タブで切り替えて編集できるようにする。
   - シートタブ＋「＋ 新規」＋「🗑 全部消す」を上部バーの2段目に出す
     （表示の出し分けは topbar.js 側）
   - タブごとに、内容・名前・文字コード・改行・BOM・未保存状態・
     戻る／進むの履歴（テキスト）、データ・元の内容・選択位置・
     ページ（バイナリ）を保持し、ブラウザに保存して次回も復元する
   - ファイルを開くとき、現在のタブに未保存の編集があれば、そのタブを
     残したまま新しいタブで開く（編集が消えない）
   保存容量の都合で、大きなバイナリ（保存データ合計が約3.5MBを超える分）は
   再読込時に保持されない。その場合もタブ名は残る。 */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  var tabBar = $('tabBar');
  if (!tabBar) return;

  var TXT_KEY = 'pychecker_texttabs';
  var BIN_KEY = 'pychecker_bintabs';
  var PERSIST_LIMIT = 3500000; /* localStorageへ保存する文字列の上限目安 */

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function bytesToB64(bytes) {
    if (!bytes) return null;
    var bin = '';
    for (var i = 0; i < bytes.length; i += 32768) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
    }
    return btoa(bin);
  }
  function b64ToBytes(raw) {
    if (!raw) return null;
    try {
      var bin = atob(raw);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return bytes;
    } catch (e) { return null; }
  }
  function mode() { return window.__gengoMode || 'python'; }

  /* ---------- タブ行の要素 ---------- */
  var fileTabsEl = document.createElement('div');
  fileTabsEl.id = 'fileTabs';
  fileTabsEl.style.display = 'none';
  var btnAdd = document.createElement('button');
  btnAdd.id = 'btnFileTabAdd';
  btnAdd.type = 'button';
  btnAdd.textContent = '＋ 新規';
  btnAdd.title = '新しいタブを追加します';
  btnAdd.style.display = 'none';
  var btnReset = document.createElement('button');
  btnReset.id = 'btnFileReset';
  btnReset.type = 'button';
  btnReset.textContent = '🗑 全部消す';
  btnReset.title = '開いているタブを全部消して、空のタブ1つだけの最初の状態に戻します（設定や記録は消えません）';
  btnReset.style.display = 'none';
  var fileNote = document.createElement('span');
  fileNote.className = 'note file-tab-note';
  fileNote.textContent = 'タブで複数のファイルを切り替えて編集できます（自動でブラウザに保存されます）。';
  fileNote.style.display = 'none';
  tabBar.appendChild(fileTabsEl);
  tabBar.appendChild(btnAdd);
  tabBar.appendChild(btnReset);
  tabBar.appendChild(fileNote);

  /* ================= テキスト ================= */
  var txtTabs = null;   /* [{name,saveName,text,baseline,decoded,enc,newline,bom,hasFile,bytesB64,hist,selStart,selEnd,scrollTop}] */
  var txtActive = 0;

  function txtEditor() { return $('txtEditor'); }
  function captureText() {
    if (typeof gengoTxtHistFlush === 'function') gengoTxtHistFlush();
    var ta = txtEditor();
    var sn = $('txtSaveName');
    var hist = { stack: [ta.value], idx: 0 };
    if (typeof gengoTxtHist !== 'undefined' && gengoTxtHist.stack) {
      hist = {
        stack: gengoTxtHist.stack.slice(-30),
        idx: Math.min(gengoTxtHist.idx, 29)
      };
      if (hist.idx >= hist.stack.length) hist.idx = hist.stack.length - 1;
      if (hist.idx < 0) hist.idx = 0;
    }
    return {
      name: (typeof gengoTxtName !== 'undefined') ? gengoTxtName : '',
      saveName: sn ? sn.value : '',
      text: ta.value,
      baseline: (typeof gengoTxtBaseline !== 'undefined') ? gengoTxtBaseline : '',
      decoded: (typeof gengoTxtDecoded !== 'undefined') ? gengoTxtDecoded : '',
      enc: (typeof gengoTxtEnc !== 'undefined') ? gengoTxtEnc : 'utf8',
      newline: (typeof gengoTxtNewline !== 'undefined') ? gengoTxtNewline : '\n',
      bom: (typeof gengoTxtBom !== 'undefined') ? !!gengoTxtBom : false,
      hasFile: (typeof gengoTxtHasFile !== 'undefined') ? !!gengoTxtHasFile : false,
      bytesB64: (typeof gengoTxtBytes !== 'undefined' && gengoTxtBytes &&
        gengoTxtBytes.length <= 1500000) ? bytesToB64(gengoTxtBytes) : null,
      hist: hist,
      selStart: ta.selectionStart || 0,
      selEnd: ta.selectionEnd || 0,
      scrollTop: ta.scrollTop || 0
    };
  }
  function emptyText() {
    return {
      name: '', saveName: '', text: '', baseline: '', decoded: '',
      enc: 'utf8', newline: '\n', bom: false, hasFile: false,
      bytesB64: null, hist: { stack: [''], idx: 0 },
      selStart: 0, selEnd: 0, scrollTop: 0
    };
  }
  function applyText(tab) {
    var ta = txtEditor();
    gengoTxtName = tab.name || '';
    gengoTxtBaseline = tab.baseline || '';
    gengoTxtDecoded = tab.decoded || '';
    gengoTxtNewline = (tab.newline === '\r\n' || tab.newline === '\r') ? tab.newline : '\n';
    gengoTxtBom = !!tab.bom;
    gengoTxtHasFile = !!tab.hasFile;
    gengoTxtBytes = b64ToBytes(tab.bytesB64);
    gengoTxtEnc = tab.enc || 'utf8';
    var sel = $('txtEnc');
    if (sel) {
      sel.value = gengoTxtEnc;
      if (sel.value !== gengoTxtEnc) { gengoTxtEnc = 'utf8'; sel.value = 'utf8'; }
    }
    ta.value = tab.text || '';
    var ta2 = $('txtEditor2');
    if (ta2) ta2.value = ta.value;
    if (typeof gengoTxtSyncFormatUi === 'function') gengoTxtSyncFormatUi();
    var sn = $('txtSaveName');
    if (sn) sn.value = tab.saveName || tab.name || '';
    if (typeof gengoTxtHist !== 'undefined') {
      var stack = (tab.hist && Array.isArray(tab.hist.stack) && tab.hist.stack.length)
        ? tab.hist.stack.slice() : [ta.value];
      gengoTxtHist.stack = stack;
      gengoTxtHist.idx = Math.min(Math.max(0, (tab.hist && tab.hist.idx) | 0), stack.length - 1);
      if (typeof gengoTxtHistUpdateBtns === 'function') gengoTxtHistUpdateBtns();
    }
    if (typeof gengoTxtUpdateStats === 'function') gengoTxtUpdateStats();
    if (typeof gengoTxtSaveState === 'function') gengoTxtSaveState();
    if (typeof gengoTxtPersistBytes === 'function') gengoTxtPersistBytes();
    try { ta.setSelectionRange(tab.selStart || 0, tab.selEnd || 0); } catch (e) {}
    ta.scrollTop = tab.scrollTop || 0;
    if (typeof gengoTxtGutterSync === 'function') gengoTxtGutterSync();
  }
  function txtTabDirty(tab, isActive) {
    if (isActive) {
      var ta = txtEditor();
      return !!ta && ta.value !== ((typeof gengoTxtBaseline !== 'undefined') ? gengoTxtBaseline : '');
    }
    return (tab.text || '') !== (tab.baseline || '');
  }
  function txtTabLabel(tab, isActive) {
    var name = '';
    if (isActive) {
      var sn = $('txtSaveName');
      name = ((sn && sn.value.trim()) ||
        ((typeof gengoTxtName !== 'undefined') ? gengoTxtName : '') || '');
    } else {
      name = (tab.saveName && tab.saveName.trim()) || tab.name || '';
    }
    return name || '（無題）';
  }
  function persistText() {
    if (!txtTabs) return;
    try {
      var data = { tabs: txtTabs, active: txtActive };
      var raw = JSON.stringify(data);
      if (raw.length > PERSIST_LIMIT) {
        /* 大きい場合は元のバイト列を落として保存する（本文は残る） */
        var slim = {
          tabs: txtTabs.map(function (t) {
            var c = {};
            Object.keys(t).forEach(function (k) { c[k] = t[k]; });
            c.bytesB64 = null;
            c.hist = { stack: [t.text || ''], idx: 0 };
            return c;
          }),
          active: txtActive
        };
        raw = JSON.stringify(slim);
      }
      if (raw.length <= PERSIST_LIMIT) localStorage.setItem(TXT_KEY, raw);
    } catch (e) {}
  }
  function loadTextTabs() {
    try {
      var raw = localStorage.getItem(TXT_KEY);
      if (raw) {
        var data = JSON.parse(raw);
        if (data && Array.isArray(data.tabs) && data.tabs.length) {
          txtTabs = data.tabs.map(function (t) {
            var e = emptyText();
            Object.keys(e).forEach(function (k) { if (t && t[k] !== undefined) e[k] = t[k]; });
            return e;
          });
          txtActive = Math.min(Math.max(0, data.active | 0), txtTabs.length - 1);
          return;
        }
      }
    } catch (e) {}
    /* 旧形式（単一文書）の保存があれば、それを最初のタブにする */
    txtTabs = [captureText()];
    txtActive = 0;
    persistText();
  }
  function syncTextFromLive() {
    if (!txtTabs) loadTextTabs();
    txtTabs[txtActive] = captureText();
  }

  /* ================= バイナリ ================= */
  var binTabs = null;   /* [{name,data,orig,sel,page,hits,hitPos,previewEnc}] data/origはUint8Arrayかnull */
  var binActive = 0;

  function captureBin() {
    var pe = $('binPreviewEnc');
    return {
      name: (typeof gengoBinName !== 'undefined') ? gengoBinName : '',
      data: (typeof gengoBinData !== 'undefined' && gengoBinData) ? new Uint8Array(gengoBinData) : null,
      orig: (typeof gengoBinOrig !== 'undefined' && gengoBinOrig) ? new Uint8Array(gengoBinOrig) : null,
      sel: (typeof gengoBinSel !== 'undefined') ? gengoBinSel : -1,
      page: (typeof gengoBinPage !== 'undefined') ? gengoBinPage : 0,
      hits: (typeof gengoBinHits !== 'undefined' && gengoBinHits) ? gengoBinHits.slice() : [],
      hitPos: (typeof gengoBinHitPos !== 'undefined') ? gengoBinHitPos : -1,
      previewEnc: pe ? pe.value : 'utf8'
    };
  }
  function emptyBin() {
    return { name: '', data: null, orig: null, sel: -1, page: 0, hits: [], hitPos: -1, previewEnc: 'utf8' };
  }
  function applyBin(tab) {
    gengoBinName = tab.name || '';
    gengoBinData = tab.data ? new Uint8Array(tab.data) : null;
    gengoBinOrig = tab.orig ? new Uint8Array(tab.orig) : null;
    gengoBinSel = (typeof tab.sel === 'number') ? tab.sel : -1;
    gengoBinPage = tab.page || 0;
    gengoBinHits = (tab.hits || []).slice();
    gengoBinHitPos = (typeof tab.hitPos === 'number') ? tab.hitPos : -1;
    var pe = $('binPreviewEnc');
    if (pe && tab.previewEnc) pe.value = tab.previewEnc;
    var info = $('binSearchInfo');
    if (info) info.textContent = '';
    if (typeof gengoBinRenderAll === 'function') gengoBinRenderAll();
  }
  function binChangedOf(tab) {
    if (!tab.data || !tab.orig) return 0;
    var n = Math.abs(tab.data.length - tab.orig.length);
    var min = Math.min(tab.data.length, tab.orig.length);
    for (var i = 0; i < min; i++) if (tab.data[i] !== tab.orig[i]) n++;
    return n;
  }
  function binTabDirty(tab, isActive) {
    if (isActive && typeof gengoBinChangedCount === 'function') return gengoBinChangedCount() > 0;
    return binChangedOf(tab) > 0;
  }
  function persistBin() {
    if (!binTabs) return;
    try {
      var budget = PERSIST_LIMIT;
      var tabs = binTabs.map(function (t) {
        var dataB64 = null, origB64 = null;
        var size = (t.data ? t.data.length : 0) + (t.orig ? t.orig.length : 0);
        if (size > 0 && size * 1.4 <= budget) {
          dataB64 = bytesToB64(t.data);
          origB64 = bytesToB64(t.orig);
          budget -= Math.ceil(size * 1.4);
        }
        return {
          name: t.name, dataB64: dataB64, origB64: origB64,
          sel: t.sel, page: t.page, previewEnc: t.previewEnc,
          dropped: !!(t.data && !dataB64)
        };
      });
      localStorage.setItem(BIN_KEY, JSON.stringify({ tabs: tabs, active: binActive }));
    } catch (e) {}
  }
  function loadBinTabs() {
    try {
      var raw = localStorage.getItem(BIN_KEY);
      if (raw) {
        var data = JSON.parse(raw);
        if (data && Array.isArray(data.tabs) && data.tabs.length) {
          binTabs = data.tabs.map(function (t) {
            return {
              name: (t && t.name) || '',
              data: b64ToBytes(t && t.dataB64),
              orig: b64ToBytes(t && t.origB64),
              sel: (t && typeof t.sel === 'number') ? t.sel : -1,
              page: (t && t.page) || 0,
              hits: [], hitPos: -1,
              previewEnc: (t && t.previewEnc) || 'utf8'
            };
          });
          binActive = Math.min(Math.max(0, data.active | 0), binTabs.length - 1);
          return;
        }
      }
    } catch (e) {}
    binTabs = [captureBin()];
    binActive = 0;
    persistBin();
  }
  function syncBinFromLive() {
    if (!binTabs) loadBinTabs();
    binTabs[binActive] = captureBin();
  }

  /* ================= タブ表示・操作 ================= */
  var lastTabsHtml = null;
  function renderFileTabs() {
    var m = mode();
    if (m !== 'text' && m !== 'binary') return;
    var isTxt = (m === 'text');
    if (isTxt && !txtTabs) loadTextTabs();
    if (!isTxt && !binTabs) loadBinTabs();
    var tabs = isTxt ? txtTabs : binTabs;
    var active = isTxt ? txtActive : binActive;
    var tabsHtml = tabs.map(function (t, i) {
      var isActive = (i === active);
      var label = isTxt ? txtTabLabel(t, isActive) : (t.name || '（ファイル未選択）');
      var dirty = isTxt ? txtTabDirty(t, isActive) : binTabDirty(t, isActive);
      return '<span class="ftab' + (isActive ? ' active' : '') + '" data-i="' + i +
        '" role="tab" aria-selected="' + (isActive ? 'true' : 'false') +
        '" title="' + esc(label) + (dirty ? '（未保存の編集あり）' : '') + '">' +
        '<span class="ftab-name">' + (isTxt ? '📄 ' : '🔢 ') + esc(label) +
        (dirty ? ' ●' : '') + '</span>' +
        '<button class="ftab-rename" data-i="' + i + '" title="名前を変更">✎</button>' +
        '<button class="ftab-close" data-i="' + i + '" title="このタブを閉じる">×</button></span>';
    }).join('');
    /* 中身が変わっていないときは作り直さない。定期的な再描画で
       タブ要素が差し替わると、押している最中のクリックが消えて
       「タブを押しても切り替わらない」ことがあったため */
    if (tabsHtml !== lastTabsHtml) {
      fileTabsEl.innerHTML = tabsHtml;
      lastTabsHtml = tabsHtml;
    }
    btnAdd.title = isTxt ? '新しいテキストのタブを追加します' : '新しいバイナリのタブを追加します';
    btnReset.title = isTxt
      ? '開いているテキストのタブを全部消して、空のタブ1つだけの最初の状態に戻します（設定や記録は消えません）'
      : '開いているバイナリのタブを全部消して、空のタブ1つだけの最初の状態に戻します（設定や記録は消えません）';
  }

  function switchFileTab(i) {
    var m = mode();
    if (m === 'text') {
      if (!txtTabs || i < 0 || i >= txtTabs.length) return;
      syncTextFromLive();
      if (i === txtActive) { renderFileTabs(); return; }
      txtActive = i;
      applyText(txtTabs[txtActive]);
      persistText();
      renderFileTabs();
      txtEditor().focus();
    } else if (m === 'binary') {
      if (!binTabs || i < 0 || i >= binTabs.length) return;
      syncBinFromLive();
      if (i === binActive) { renderFileTabs(); return; }
      binActive = i;
      applyBin(binTabs[binActive]);
      persistBin();
      renderFileTabs();
      var dump = $('binDump');
      if (dump) dump.focus();
    }
  }
  function addFileTab() {
    var m = mode();
    if (m === 'text') {
      if (!txtTabs) loadTextTabs();
      syncTextFromLive();
      txtTabs.push(emptyText());
      txtActive = txtTabs.length - 1;
      applyText(txtTabs[txtActive]);
      persistText();
      renderFileTabs();
      txtEditor().focus();
    } else if (m === 'binary') {
      if (!binTabs) loadBinTabs();
      syncBinFromLive();
      binTabs.push(emptyBin());
      binActive = binTabs.length - 1;
      applyBin(binTabs[binActive]);
      persistBin();
      renderFileTabs();
      var dump = $('binDump');
      if (dump) dump.focus();
    }
  }
  function closeFileTab(i) {
    var m = mode();
    if (m === 'text') {
      if (!txtTabs || i < 0 || i >= txtTabs.length) return;
      syncTextFromLive();
      var label = txtTabLabel(txtTabs[i], i === txtActive);
      if (txtTabDirty(txtTabs[i], i === txtActive) &&
          !window.confirm('「' + label + '」に未保存の編集があります。タブを閉じると編集は消えます。よろしいですか？')) return;
      txtTabs.splice(i, 1);
      if (!txtTabs.length) txtTabs.push(emptyText());
      if (txtActive > i) txtActive--;
      if (txtActive >= txtTabs.length) txtActive = txtTabs.length - 1;
      applyText(txtTabs[txtActive]);
      persistText();
      renderFileTabs();
    } else if (m === 'binary') {
      if (!binTabs || i < 0 || i >= binTabs.length) return;
      syncBinFromLive();
      var blabel = binTabs[i].name || '（ファイル未選択）';
      var chg = binChangedOf(binTabs[i]);
      if (chg > 0 &&
          !window.confirm('「' + blabel + '」に未保存の変更が ' + chg + ' バイトあります。タブを閉じると変更は消えます。よろしいですか？')) return;
      binTabs.splice(i, 1);
      if (!binTabs.length) binTabs.push(emptyBin());
      if (binActive > i) binActive--;
      if (binActive >= binTabs.length) binActive = binTabs.length - 1;
      applyBin(binTabs[binActive]);
      persistBin();
      renderFileTabs();
    }
  }
  function renameFileTab(i) {
    var m = mode();
    if (m === 'text') {
      if (!txtTabs || i < 0 || i >= txtTabs.length) return;
      syncTextFromLive();
      var cur = txtTabLabel(txtTabs[i], i === txtActive);
      var name = window.prompt('タブ（保存名）を入力してください', cur === '（無題）' ? '' : cur);
      if (name === null) return;
      var v = String(name).trim();
      if (!v) return;
      txtTabs[i].name = v;
      txtTabs[i].saveName = v;
      if (i === txtActive) {
        gengoTxtName = v;
        var sn = $('txtSaveName');
        if (sn) sn.value = v;
        if (typeof gengoTxtUpdateStats === 'function') gengoTxtUpdateStats();
        if (typeof gengoTxtSaveState === 'function') gengoTxtSaveState();
      }
      persistText();
      renderFileTabs();
    } else if (m === 'binary') {
      if (!binTabs || i < 0 || i >= binTabs.length) return;
      syncBinFromLive();
      var bcur = binTabs[i].name || '';
      var bname = window.prompt('タブ（保存名）を入力してください', bcur);
      if (bname === null) return;
      var bv = String(bname).trim();
      if (!bv) return;
      binTabs[i].name = bv;
      if (i === binActive) {
        gengoBinName = bv;
        if (typeof gengoBinRenderStatus === 'function') gengoBinRenderStatus();
      }
      persistBin();
      renderFileTabs();
    }
  }
  function resetFileTabs() {
    var m = mode();
    if (m === 'text') {
      if (!txtTabs) loadTextTabs();
      syncTextFromLive();
      var dirtyCount = txtTabs.filter(function (t, i) { return txtTabDirty(t, i === txtActive); }).length;
      var msg = 'テキストのタブを全部消して、空のタブ1つだけの最初の状態に戻します。' +
        (dirtyCount ? '\n未保存の編集があるタブが ' + dirtyCount + ' 件あります。編集は消えます。' : '') +
        '\nよろしいですか？';
      if (!window.confirm(msg)) return;
      txtTabs = [emptyText()];
      txtActive = 0;
      applyText(txtTabs[0]);
      persistText();
      renderFileTabs();
      txtEditor().focus();
    } else if (m === 'binary') {
      if (!binTabs) loadBinTabs();
      syncBinFromLive();
      var bDirty = binTabs.filter(function (t) { return binChangedOf(t) > 0; }).length;
      var bmsg = 'バイナリのタブを全部消して、空のタブ1つだけの最初の状態に戻します。' +
        (bDirty ? '\n未保存の変更があるタブが ' + bDirty + ' 件あります。変更は消えます。' : '') +
        '\nよろしいですか？';
      if (!window.confirm(bmsg)) return;
      binTabs = [emptyBin()];
      binActive = 0;
      applyBin(binTabs[0]);
      persistBin();
      renderFileTabs();
    }
  }

  fileTabsEl.addEventListener('click', function (e) {
    var closeBtn = e.target.closest('.ftab-close');
    if (closeBtn) { closeFileTab(+closeBtn.dataset.i); return; }
    var renBtn = e.target.closest('.ftab-rename');
    if (renBtn) { renameFileTab(+renBtn.dataset.i); return; }
    var tab = e.target.closest('.ftab');
    if (tab) switchFileTab(+tab.dataset.i);
  });
  fileTabsEl.addEventListener('dblclick', function (e) {
    var tab = e.target.closest('.ftab');
    if (tab && !e.target.closest('button')) renameFileTab(+tab.dataset.i);
  });
  btnAdd.addEventListener('click', addFileTab);
  btnReset.addEventListener('click', resetFileTabs);

  /* ファイルメニューの「📄 新規」（テキスト）は、新規タブ追加として働かせる */
  var btnTxtNew = $('btnTxtNew');
  if (btnTxtNew) {
    btnTxtNew.addEventListener('click', function (e) {
      e.stopImmediatePropagation();
      addFileTab();
    }, true);
  }

  /* ファイルを開くとき：現在のタブに未保存の編集があれば、そのタブを
     残して新しいタブで開く。空・未編集のタブならそのタブで開く */
  if (typeof gengoTxtLoadBytes === 'function') {
    var origTxtLoad = gengoTxtLoadBytes;
    gengoTxtLoadBytes = function (name, bytes, enc) {
      if (!txtTabs) loadTextTabs();
      syncTextFromLive();
      var cur = txtTabs[txtActive];
      var curDirty = txtTabDirty(cur, true);
      var curEmpty = !(cur.text || '') && !cur.hasFile;
      if (curDirty || (!curEmpty && (cur.text || '') !== '')) {
        txtTabs.push(emptyText());
        txtActive = txtTabs.length - 1;
        applyText(txtTabs[txtActive]);
      }
      /* 既にタブへ退避済みなので、破棄確認は出さない */
      gengoTxtBaseline = txtEditor().value;
      var ok = origTxtLoad(name, bytes, enc);
      if (ok) {
        syncTextFromLive();
        persistText();
      } else if (txtTabs.length > 1 && !(txtTabs[txtActive].text || '') &&
                 !txtTabs[txtActive].hasFile) {
        /* 開けなかった場合は、増やした空タブを片付ける */
        txtTabs.splice(txtActive, 1);
        txtActive = txtTabs.length - 1;
        applyText(txtTabs[txtActive]);
      }
      renderFileTabs();
      return ok;
    };
  }
  if (typeof gengoBinLoadBytes === 'function') {
    var origBinLoad = gengoBinLoadBytes;
    gengoBinLoadBytes = function (name, bytes) {
      if (!binTabs) loadBinTabs();
      syncBinFromLive();
      var cur = binTabs[binActive];
      if (cur.data && (binChangedOf(cur) > 0 || cur.data.length > 0)) {
        binTabs.push(emptyBin());
        binActive = binTabs.length - 1;
        applyBin(binTabs[binActive]);
      }
      var ok = origBinLoad(name, bytes);
      if (ok) {
        syncBinFromLive();
        persistBin();
      } else if (binTabs.length > 1 && !binTabs[binActive].data) {
        binTabs.splice(binActive, 1);
        binActive = binTabs.length - 1;
        applyBin(binTabs[binActive]);
      }
      renderFileTabs();
      return ok;
    };
  }

  /* 編集・保存・名前変更のたびに、タブ表示と保存を追従させる */
  var syncTimer = null;
  function scheduleSync() {
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(function () {
      syncTimer = null;
      var m = mode();
      if (m === 'text' && txtTabs) { syncTextFromLive(); persistText(); }
      if (m === 'binary' && binTabs) { syncBinFromLive(); persistBin(); }
      renderFileTabs();
    }, 350);
  }
  document.addEventListener('input', function (e) {
    if (e.target === txtEditor() || e.target === $('txtEditor2') ||
        e.target === $('txtSaveName')) scheduleSync();
  });
  document.addEventListener('click', function () {
    var m = mode();
    if (m === 'text' || m === 'binary') setTimeout(renderFileTabs, 90);
  });
  document.addEventListener('keydown', function () {
    if (mode() === 'binary') scheduleSync();
  });
  window.addEventListener('beforeunload', function () {
    if (txtTabs) { syncTextFromLive(); persistText(); }
    if (binTabs) { syncBinFromLive(); persistBin(); }
  });

  /* 起動時：保存済みタブがあれば復元する。単一文書の旧保存は
     loadTextTabs 側で最初のタブとして取り込む */
  loadTextTabs();
  if (txtTabs.length > 1 || txtActive !== 0) applyText(txtTabs[txtActive]);
  loadBinTabs();
  if (binTabs.length > 1 || binActive !== 0 ||
      (binTabs[0] && binTabs[0].data)) applyBin(binTabs[binActive]);
  renderFileTabs();

  /* コード系の「コードを全部消す」からも、タブを初期状態に戻す */
  window.gengoClearFileTabs = function () {
    txtTabs = [emptyText()];
    txtActive = 0;
    binTabs = [emptyBin()];
    binActive = 0;
    applyText(txtTabs[0]);
    applyBin(binTabs[0]);
    persistText();
    persistBin();
    renderFileTabs();
  };
  window.gengoRenderFileTabs = renderFileTabs;
  window.gengoAddFileTab = addFileTab;
  window.gengoResetFileTabs = resetFileTabs;
})();
