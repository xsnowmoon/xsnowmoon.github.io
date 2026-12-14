

(function () {
  'use strict';

  
  var SETTINGS_KEY = 'pychecker_settings';
  

  var GENGO_TK_CATS = [
    { key: 'kw',   label: '予約語',                 def: '#205a9e' },
    { key: 'str',  label: '文字列',                 def: '#a31515' },
    { key: 'com',  label: 'コメント',               def: '#6a9955' },
    { key: 'num',  label: '数値',                   def: '#e65100' },
    { key: 'fn',   label: '関数名',                 def: '#00695c' },
    { key: 'type', label: '型名',                   def: '#4527a0' },
    { key: 'pre',  label: 'プリプロセッサ',         def: '#795548' },
    { key: 'tag',  label: 'HTMLタグ名',             def: '#205a9e' },
    { key: 'attr', label: '属性名・CSSプロパティ名', def: '#00838f' }
  ];
  var GENGO_TK_KEYS = {};
  GENGO_TK_CATS.forEach(function (c) { GENGO_TK_KEYS[c.key] = true; });
  function gengoTkValidColor(v) { return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v); }
  

  

  

  

  var settings = { prog: 'FIT', txt: 'FIT', bin: 32, font: null, hl: true, tk: null, editorBg: null, autoMig: true };   
  try {
    var raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      var p = JSON.parse(raw);
      if (p) {
        if (p.prog !== undefined) settings.prog = String(p.prog);
        if (p.txt !== undefined) settings.txt = p.txt;
        if (p.bin !== undefined) settings.bin = p.bin;
        if (p.font !== undefined && p.font !== null) {
          var pf = parseInt(p.font, 10);
          if (!isNaN(pf)) settings.font = pf;
        }
        if (p.autoMig !== true) { settings.prog = 'FIT'; settings.txt = 'FIT'; }   
        if (p.hl !== undefined) settings.hl = !!p.hl;
        if (p.tk && typeof p.tk === 'object') {
          var tkOk = {};
          Object.keys(p.tk).forEach(function (k) {
            var v = p.tk[k];
            if (GENGO_TK_KEYS[k] && typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v)) tkOk[k] = v.toLowerCase();
          });
          if (Object.keys(tkOk).length) settings.tk = tkOk;
        }
        if (p.editorBg !== undefined && p.editorBg !== null && gengoTkValidColor(p.editorBg)) {
          settings.editorBg = String(p.editorBg).toLowerCase();
        }
      }
    }
  } catch (e) {  }
  function saveSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) {}
  }

  

  function parseRowsNum(rawVal, min, max) {
    var v = String(rawVal).trim();
    if (!/^[+-]?\d+$/.test(v)) return { ok: false, num: 0, clamped: false };
    var n = parseInt(v, 10);
    var c = Math.min(max, Math.max(min, n));
    return { ok: true, num: c, clamped: c !== n };
  }

  

  function applyProgRows(rawVal, noteEl) {
    var v = String(rawVal).trim();
    var val, note = '';
    if (/^all$/i.test(v)) {
      val = 'ALL';
    } else if (/^(fit|auto|自動)$/i.test(v)) {
      val = 'FIT';
    } else {
      var r = parseRowsNum(v, 5, 200);
      if (!r.ok) {
        val = settings.prog;
        note = '「' + v + '」は数値として読めなかったため、前の値（' + val + '）に戻しました。';
      } else {
        val = String(r.num);
        if (r.clamped) note = '範囲（5〜200）を超えていたため、' + val + ' に直しました。';
      }
    }
    settings.prog = val;
    document.getElementById('editorRows').value = (val === 'FIT' ? '自動' : val);
    editorRowsMode = val;
    renderEditor();
    if (noteEl) noteEl.textContent = note;
  }

  

 
  function applyTxtRows(rawVal, noteEl) {
    if (/^(fit|auto|自動)$/i.test(String(rawVal).trim())) {
      settings.txt = 'FIT';
      document.getElementById('txtRowsInput').value = '自動';
      var fw = document.querySelector('.txt-editor-wrap');
      if (fw && fw.offsetParent !== null) {
        fw.style.height = Math.max(160, Math.floor((window.visualViewport ? window.visualViewport.height : window.innerHeight) - (fw.getBoundingClientRect().top + window.scrollY) - 16)) + 'px';
      }
      if (noteEl) noteEl.textContent = '';
      return;
    }
    var r = parseRowsNum(rawVal, 5, 200);
    var note = '', n;
    if (!r.ok) {
      n = settings.txt;
      note = '「' + String(rawVal).trim() + '」は数値として読めなかったため、前の値（' + n + '）に戻しました。';
    } else {
      n = r.num;
      if (r.clamped) note = '範囲（5〜200）を超えていたため、' + n + ' に直しました。';
    }
    settings.txt = n;
    document.getElementById('txtRowsInput').value = String(n);
    var te = document.getElementById('txtEditor');
    var lh = parseFloat(getComputedStyle(te).lineHeight) || 22.4;
    var h = Math.ceil(n * lh) + 24;
    var wrap = document.querySelector('.txt-editor-wrap');
    if (wrap) wrap.style.height = h + 'px';
    if (noteEl) noteEl.textContent = note;
  }

  

  function applyBinRows(rawVal, noteEl) {
    var r = parseRowsNum(rawVal, 8, 128);
    var note = '', n;
    if (!r.ok) {
      n = settings.bin;
      note = '「' + String(rawVal).trim() + '」は数値として読めなかったため、前の値（' + n + '）に戻しました。';
    } else {
      n = r.num;
      if (r.clamped) note = '範囲（8〜128）を超えていたため、' + n + ' に直しました。';
    }
    settings.bin = n;
    document.getElementById('binRowsInput').value = String(n);
    var newSize = n * 16;
    if (newSize !== GENGO_BIN_PAGE_SIZE) {
      var anchor = (gengoBinSel >= 0) ? gengoBinSel : gengoBinPage * GENGO_BIN_PAGE_SIZE;
      GENGO_BIN_PAGE_SIZE = newSize;
      if (gengoBinData) {
        gengoBinPage = Math.floor(anchor / newSize);
        gengoBinRenderDump();
      }
    }
    if (noteEl) noteEl.textContent = note;
  }

  

  var FONT_MIN = 10, FONT_MAX = 28, FONT_DEF = 14;   
  function applyFontSize(rawVal, noteEl) {
    var n = parseInt(rawVal, 10);
    var note = '';
    if (isNaN(n)) {
      n = (settings.font === null) ? FONT_DEF : settings.font;
      note = '数値として読めなかったため、前の値（' + n + 'px）に戻しました。';
    }
    var c = Math.min(FONT_MAX, Math.max(FONT_MIN, n));
    if (c !== n) {
      note = '範囲（' + FONT_MIN + '〜' + FONT_MAX + 'px）を超えていたため、' + c + 'px に直しました。';
      n = c;
    }
    settings.font = n;
    document.documentElement.style.setProperty('--gengo-work-font', n + 'px');
    var slider = document.getElementById('fontSizeRange');
    if (slider) slider.value = String(n);
    var valEl = document.getElementById('fontSizeVal');
    if (valEl) valEl.textContent = n + 'px';
    renderEditor();                    
    applyTxtRows(settings.txt, null);  
    if (noteEl) noteEl.textContent = note;
  }

  

  var fontRange = document.getElementById('fontSizeRange');
  var fontNote = document.getElementById('setFontNote');
  fontRange.addEventListener('input', function () { applyFontSize(fontRange.value, fontNote); });
  fontRange.addEventListener('change', function () { applyFontSize(fontRange.value, fontNote); saveSettings(); });

  
  var zoomBadge = document.createElement('div'); zoomBadge.id = 'gengoZoomBadge'; document.body.appendChild(zoomBadge);
  var zoomT1 = null, zoomT2 = null, zoomT3 = null;
  document.addEventListener('wheel', function (e) {
    if (!e.ctrlKey || !e.target.closest || !e.target.closest('.editor-wrap, .txt-editor-wrap, #binDump')) return;
    e.preventDefault();
    var cur = (settings.font === null) ? FONT_DEF : settings.font;
    applyFontSize(cur + (e.deltaY < 0 ? 1 : -1), fontNote);
    zoomBadge.textContent = '🔤 ' + settings.font + 'px'; zoomBadge.classList.add('show');
    clearTimeout(zoomT1); zoomT1 = setTimeout(function () { zoomBadge.classList.remove('show'); }, 900);
    clearTimeout(zoomT2); zoomT2 = setTimeout(saveSettings, 300);
  }, { passive: false });

  
  var pinch = null;
  function tdist(e) { var a = e.touches[0], b = e.touches[1]; return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); }
  document.addEventListener('touchstart', function (e) {
    if (e.touches.length === 2 && e.target.closest && e.target.closest('.editor-wrap, .txt-editor-wrap, #binDump')) {
      pinch = { d: tdist(e), f: (settings.font === null) ? FONT_DEF : settings.font };
    } else pinch = null;
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (!pinch || e.touches.length !== 2) return;
    e.preventDefault();
    var n = Math.round(pinch.f * tdist(e) / pinch.d);
    if (n !== settings.font) {
      applyFontSize(n, fontNote);
      zoomBadge.textContent = '🔤 ' + settings.font + 'px'; zoomBadge.classList.add('show');
    }
  }, { passive: false });
  document.addEventListener('touchend', function () {
    if (!pinch) return; pinch = null; saveSettings();
    clearTimeout(zoomT1); zoomT1 = setTimeout(function () { zoomBadge.classList.remove('show'); }, 900);
  });

  
  function gengoRefit() {
    if (settings.prog === 'FIT') renderEditor();
    if (settings.txt === 'FIT') applyTxtRows('FIT', null);
  }
  window.gengoRefit = gengoRefit;

  

  var hlToggle = document.getElementById('hlToggle');
  function applyHl(on) {
    settings.hl = !!on;
    window.__gengoHl = settings.hl;
    if (hlToggle) hlToggle.checked = settings.hl;
    renderEditor();
  }
  if (hlToggle) {
    hlToggle.addEventListener('change', function () { applyHl(hlToggle.checked); saveSettings(); });
  }

  

  var tkNote = document.getElementById('setTkNote');
  function tkPicker(key) { return document.getElementById('tkColor-' + key); }
  function tkDefaultColor(cat) {
    try {
      var v = getComputedStyle(document.documentElement).getPropertyValue('--tk-' + cat.key).trim();
      if (gengoTkValidColor(v)) return v.toLowerCase();
    } catch (e) {}
    return cat.def;
  }
  function applyTkColors() {
    var root = document.documentElement;
    GENGO_TK_CATS.forEach(function (cat) {
      var custom = (settings.tk && gengoTkValidColor(settings.tk[cat.key])) ? settings.tk[cat.key] : null;
      if (custom) root.style.setProperty('--tk-' + cat.key, custom);
      else root.style.removeProperty('--tk-' + cat.key);
      var pk = tkPicker(cat.key);
      if (pk) pk.value = custom || tkDefaultColor(cat);
    });
  }
  function applyTkOne(key, value) {
    if (!gengoTkValidColor(value)) return;   
    if (!settings.tk) settings.tk = {};
    settings.tk[key] = value.toLowerCase();
    document.documentElement.style.setProperty('--tk-' + key, settings.tk[key]);
    if (tkNote) tkNote.textContent = '';
  }
  GENGO_TK_CATS.forEach(function (cat) {
    var pk = tkPicker(cat.key);
    if (!pk) return;
    

    pk.addEventListener('input', function () { applyTkOne(cat.key, pk.value); });
    pk.addEventListener('change', function () { applyTkOne(cat.key, pk.value); saveSettings(); });
  });
  var btnTkReset = document.getElementById('btnTkReset');
  if (btnTkReset) {
    btnTkReset.addEventListener('click', function () {
      settings.tk = null;
      applyTkColors();
      saveSettings();
      if (tkNote) tkNote.textContent = '色分けの文字色を標準に戻しました。';
    });
  }

  

  var editorBgNote = document.getElementById('setEditorBgNote');
  var editorBgPicker = document.getElementById('editorBgColor');
  function editorBgDefaultColor() {
    try {
      var v = getComputedStyle(document.documentElement).getPropertyValue('--editor-bg').trim();
      if (gengoTkValidColor(v)) return v.toLowerCase();
    } catch (e) {}
    return '#ffffff';
  }
  function applyEditorBg() {
    var root = document.documentElement;
    var custom = gengoTkValidColor(settings.editorBg) ? settings.editorBg : null;
    if (custom) root.style.setProperty('--editor-bg', custom);
    else root.style.removeProperty('--editor-bg');
    if (editorBgPicker) editorBgPicker.value = custom || editorBgDefaultColor();
  }
  function applyEditorBgOne(value) {
    if (!gengoTkValidColor(value)) return;   
    settings.editorBg = value.toLowerCase();
    document.documentElement.style.setProperty('--editor-bg', settings.editorBg);
    if (editorBgNote) editorBgNote.textContent = '';
  }
  if (editorBgPicker) {
    

    editorBgPicker.addEventListener('input', function () { applyEditorBgOne(editorBgPicker.value); });
    editorBgPicker.addEventListener('change', function () { applyEditorBgOne(editorBgPicker.value); saveSettings(); });
  }
  var btnEditorBgReset = document.getElementById('btnEditorBgReset');
  if (btnEditorBgReset) {
    btnEditorBgReset.addEventListener('click', function () {
      settings.editorBg = null;
      applyEditorBg();
      saveSettings();
      if (editorBgNote) editorBgNote.textContent = 'エディターの背景色を標準に戻しました。';
    });
  }

  

  function wireRowsInput(id, noteId, applyFn) {
    var el = document.getElementById(id);
    var noteEl = document.getElementById(noteId);
    el.addEventListener('change', function () { applyFn(el.value, noteEl); saveSettings(); });
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter') el.blur(); });
  }
  wireRowsInput('editorRows', 'setProgNote', applyProgRows);
  wireRowsInput('txtRowsInput', 'setTxtNote', applyTxtRows);
  wireRowsInput('binRowsInput', 'setBinNote', applyBinRows);

  
  var settingsModal = document.getElementById('settingsModal');
  document.getElementById('btnSettings').addEventListener('click', function () {
    settingsModal.style.display = 'flex';
  });
  document.getElementById('btnSettingsClose').addEventListener('click', function () {
    settingsModal.style.display = 'none';
  });
  settingsModal.addEventListener('click', function (e) {
    if (e.target === settingsModal) settingsModal.style.display = 'none';
  });

  
  

  function jumpToLine(textarea, inputEl, infoEl) {
    var v = inputEl.value.trim();
    var lines = textarea.value.split('\n');
    var total = lines.length;
    if (!/^\d+$/.test(v) || parseInt(v, 10) < 1) {
      infoEl.textContent = '行番号（1〜' + total + '）を入れてください。';
      return;
    }
    var n = parseInt(v, 10);
    var clamped = false;
    if (n > total) { n = total; clamped = true; }
    var start = 0;
    for (var i = 0; i < n - 1; i++) start += lines[i].length + 1;
    var end = start + lines[n - 1].length;
    textarea.focus();
    textarea.setSelectionRange(start, end);
    var lh = parseFloat(getComputedStyle(textarea).lineHeight) || 22.4;
    textarea.scrollTop = Math.max(0, (n - 3) * lh);
    infoEl.textContent = n + ' 行目へ移動しました' + (clamped ? '（入力が範囲外だったため、最後の行です）' : '') + '。';
  }
  var jumpLineInput = document.getElementById('jumpLineInput');
  var jumpLineInfo = document.getElementById('jumpLineInfo');
  document.getElementById('btnJumpLine').addEventListener('click', function () {
    jumpToLine(editor, jumpLineInput, jumpLineInfo);
  });
  jumpLineInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') jumpToLine(editor, jumpLineInput, jumpLineInfo);
  });
  var txtJumpInput = document.getElementById('txtJumpInput');
  var txtJumpInfo = document.getElementById('txtJumpInfo');
  var txtEditorEl = document.getElementById('txtEditor');
  document.getElementById('btnTxtJump').addEventListener('click', function () {
    jumpToLine(txtEditorEl, txtJumpInput, txtJumpInfo);
  });
  txtJumpInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') jumpToLine(txtEditorEl, txtJumpInput, txtJumpInfo);
  });

  
  

  function applyJumpRowVisibility() {
    var row = document.getElementById('jumpRowCode');
    if (row) row.style.display = (gengoMode === 'text' || gengoMode === 'binary') ? 'none' : '';
  }
  var prevApplyModeUI = gengoApplyModeUI;
  gengoApplyModeUI = function () {
    prevApplyModeUI();
    applyJumpRowVisibility();
  };
  applyJumpRowVisibility();

  
  applyProgRows(settings.prog, null);
  applyTxtRows(settings.txt, null);
  applyBinRows(settings.bin, null);
  

  if (settings.font !== null) applyFontSize(settings.font, null);
  

  applyHl(settings.hl);
  

  applyTkColors();
  

  applyEditorBg();
  saveSettings();   
})();
