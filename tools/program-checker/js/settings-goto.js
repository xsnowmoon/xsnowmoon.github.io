/* ================================================================
   設定＆指定位置へ移動：Ver.20261128-05 で追加
   役割は3つです。
   S-1. 「⚙ 設定」モーダル：表示行数（プログラム／テキスト／バイナリ）を
        ここに集約します。入力欄はコンボボックス形式（候補から選ぶ／
        直接打つ両対応）で、値は localStorage（pychecker_settings）に
        保存され、次回起動時に復元されます。
        Ver.20261128-07 で「作業枠の文字サイズ」（全モード共通・スライダー
        10〜28px を1px刻み）も同じモーダル・同じ保存先に追加しました。
        実体は CSS 変数 --gengo-work-font で、詳しくは applyFontSize の
        コメントと、CSS 側の「作業枠の文字サイズ」のコメントを見てください。
        Ver.20261128-08 で「コードの色分け（シンタックスハイライト）の
        ON／OFF」も同じモーダル・同じ保存先に追加しました。色付けそのものは
        末尾のハイライト用スクリプトが行い、ここでは設定値（hl）の保存と
        受け渡し（window.__gengoHl）だけを担当します（applyHl を参照）。
        Ver.20261201-04 で「色分けの文字色」（9分類ごとのカラーピッカー）
        も同じモーダル・同じ保存先に追加しました。実体は CSS 変数
        --tk-○○ で、ここでは設定値（tk）の保存と、文書ルートへの
        変数の立て外しだけを担当します（applyTkColors を参照）。
        Ver.20261201-07 で「エディターの背景色」（カラーピッカー1つ）
        も同じモーダル・同じ保存先に追加しました。実体は CSS 変数
        --editor-bg で、ここでは設定値（editorBg）の保存と、文書ルート
        への変数の立て外しだけを担当します（applyEditorBg を参照）。
   S-2. 「🧭 行へ移動」：プログラム系（共有エディタ）とテキストに、
        行番号を指定して飛ぶ欄を付けます（バイナリのアドレス移動は
        バイナリ側の gengoBinJumpAddress が担当）。
   S-3. 行移動欄の表示切替：テキスト／バイナリモードでは、プログラム用の
        行移動欄を隠します（gengoApplyModeUI を包んで付け足します）。
   ================================================================ */
(function () {
  'use strict';

  /* ---------- S-1. 設定の保存と読み込み ---------- */
  var SETTINGS_KEY = 'pychecker_settings';
  /* 色分けの文字色の分類表（Ver.20261201-04）：ハイライト側の
     分類（.tk-○○）と1対1で対応します。def はライト時の標準色で、
     ピッカーの初期値の予備（現在の色が取れない環境用）です */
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
  /* font は「作業枠の文字サイズ（px）」です（Ver.20261128-07）。
     null＝未設定で、その間は CSS 変数を立てないため、各作業枠は
     CSS 側の初期値（プログラム／テキスト＝14px、バイナリ＝13.5px）の
     まま＝今までどおりの見た目になります */
  /* hl は「コードの色分け（シンタックスハイライト）の ON／OFF」です
     （Ver.20261128-08）。true＝ON が既定値です */
  /* tk は「色分けの文字色」のカスタム値です（Ver.20261201-04）。
     { kw: '#rrggbb', ... } の形で、変えた種類だけが入ります。
     null＝未設定で、その間は CSS 変数 --tk-○○ の標準値（ライト／
     ダークで自動で切り替わる色）のまま＝今までどおりの見た目です。
     読み込み時は、正しい #rrggbb 形式の値だけを通します（壊れた
     値が保存されていても、標準の色に落ちます） */
  /* editorBg は「エディターの背景色」のカスタム値です
     （Ver.20261201-07）。'#rrggbb' の文字列か、未設定を表す null です。
     null の間は CSS 変数 --editor-bg を立てないため、標準値
     （var(--surface)＝今までどおりの色で、ライト／ダークで自動で
     切り替わる）のままになります。tk と同じく、読み込み時は
     正しい #rrggbb 形式の値だけを通します */
  var settings = { prog: 'FIT', txt: 'FIT', bin: 32, font: null, hl: true, tk: null, editorBg: null, autoMig: true };   // 初期値（プログラム10行／テキスト20行／バイナリ32行）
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
        if (p.autoMig !== true) { settings.prog = 'FIT'; settings.txt = 'FIT'; }   // 初回だけ「自動」へ移行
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
  } catch (e) { /* 保存が読めない環境では初期値で動きます */ }
  function saveSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) {}
  }

  /* 数値入力の解釈：純粋な整数だけを受け付け、範囲外は端の値に丸めます。
     戻り値 { ok, num, clamped }。ok=false は「数値として読めない」 */
  function parseRowsNum(rawVal, min, max) {
    var v = String(rawVal).trim();
    if (!/^[+-]?\d+$/.test(v)) return { ok: false, num: 0, clamped: false };
    var n = parseInt(v, 10);
    var c = Math.min(max, Math.max(min, n));
    return { ok: true, num: c, clamped: c !== n };
  }

  /* プログラム作成枠の表示行数を適用します。
     既存の仕組み（editorRowsMode と renderEditor）をそのまま使います。
     メイン側の change リスナーが先に素の値で処理するため、ここで
     正規化した値で上書きして描き直します */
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

  /* テキストの表示行数を適用します。
     Ver.20261128-15 からは、本文（#txtEditor）ではなく外側の枠
     （.txt-editor-wrap）に高さを付けます。行番号の帯と本文は
     height:100% で枠に収まる作りなので、枠の高さを変えれば
     両方が一緒に伸縮し、番号と本文の高さが常にそろいます */ 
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

  /* バイナリの表示行数を適用します（1ページ＝行数×16バイト）。
     ページの区切りが変わるので、選択中のバイトが見えるページへ
     換算し直してから描き直します */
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

  /* 作業枠の文字サイズを適用します（Ver.20261128-07）。
     やることは「CSS 変数 --gengo-work-font を文書ルート（<html>）に
     立てる」だけです。プログラム作成枠（#editor／#backdrop）と
     行番号欄（#gutter）、テキストの編集欄（#txtEditor）、バイナリの
     ダンプ（#binDump）の font-size がこの変数を参照しているので、
     全モード共通で一括に効きます。
     文字サイズが変わると1行の高さも変わるため、表示行数の効き先
     （エディタの高さ＝行数×行高、テキスト欄の高さ）を付け直します。
     バイナリは枠の高さが上限固定（max-height）なので付け直し不要で、
     見出しと行は同じ組み立て（Ver.20261128-06）のため、文字が
     伸縮しても桁は合い続けます */
  var FONT_MIN = 10, FONT_MAX = 28, FONT_DEF = 14;   // 10〜28px を1px刻み＝19段階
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
    renderEditor();                    // エディタの高さ（行数×行高）を新しい行高で付け直す
    applyTxtRows(settings.txt, null);  // テキスト欄の高さも同様に付け直す
    if (noteEl) noteEl.textContent = note;
  }

  /* 文字サイズのスライダーのイベント：動かしている途中（input）から
     その場で反映し、確定（change）で保存します。
     スライダーは標準の range なので、キーボードの ← → でも調整できます */
  var fontRange = document.getElementById('fontSizeRange');
  var fontNote = document.getElementById('setFontNote');
  fontRange.addEventListener('input', function () { applyFontSize(fontRange.value, fontNote); });
  fontRange.addEventListener('change', function () { applyFontSize(fontRange.value, fontNote); saveSettings(); });

  /* Ver.20261204：Ctrl＋マウスホイールで作業枠の文字サイズを1pxずつ変更（作業枠の上でだけ有効） */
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

  /* スマホ・タブレット：作業枠の上で2本指ピンチ → 文字サイズ変更 */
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

  /* 「自動」のとき、画面サイズ・モード切替・上の段の高さが変わるたびに枠の高さを付け直す */
  function gengoRefit() {
    if (settings.prog === 'FIT') renderEditor();
    if (settings.txt === 'FIT') applyTxtRows('FIT', null);
  }
  window.gengoRefit = gengoRefit;

  /* コードの色分け（シンタックスハイライト）の ON／OFF を適用します
     （Ver.20261128-08）。
     ここでの役割は「設定値の保持と受け渡し」だけです。チェックボックスの
     状態を settings.hl にしまい、末尾のハイライト用スクリプトが読めるよう
     window.__gengoHl にも同じ値を置いてから、描き直し（renderEditor）を
     呼びます。実際の色付けは、描き直しに相乗りしたハイライト側が行います。
     OFF のときは描き直しで色が付かないため、従来どおりの単色表示に戻ります */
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

  /* 色分けの文字色を適用します（Ver.20261201-04）。
     やり方は作業枠の文字サイズ（--gengo-work-font）と同じで、
     「CSS 変数 --tk-○○ を文書ルート（<html>）に立てる」だけです。
     .tk-○○ の規則は var(--tk-○○) を参照しているので、立てた色が
     そのまま効きます。カスタム値の無い種類は変数を立てず、CSS 側の
     標準色（ライト／ダークで自動で切り替わる値）のままにします。
     つまり、変えた色はライト／ダーク両方に同じ色が効き、変えて
     いない種類は今までどおり自動で切り替わります。
     ピッカーの初期値は「保存済みのカスタム値」があればそれ、
     無ければ「いま効いている標準色」（取れない環境ではライト時の
     標準色）です。ピッカーを動かした種類だけがカスタム値として
     保存されます */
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
    if (!gengoTkValidColor(value)) return;   /* 壊れた値は無視して標準色のままにします */
    if (!settings.tk) settings.tk = {};
    settings.tk[key] = value.toLowerCase();
    document.documentElement.style.setProperty('--tk-' + key, settings.tk[key]);
    if (tkNote) tkNote.textContent = '';
  }
  GENGO_TK_CATS.forEach(function (cat) {
    var pk = tkPicker(cat.key);
    if (!pk) return;
    /* 選んでいる途中（input）からその場で反映し、確定（change）で保存します
       （文字サイズのスライダーと同じ流儀です） */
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

  /* エディターの背景色を適用します（Ver.20261201-07）。
     文字色（--tk-○○）と同じやり方で、「CSS 変数 --editor-bg を
     文書ルート（<html>）に立てる」だけです。実体はプログラム作成枠
     （.editor-wrap）とテキスト編集枠（.txt-editor-wrap）の background
     で、入力欄と背景表示は透明なので、立てた色がそのまま編集エリアの
     背景になります。カスタム値が無い間は変数を立てず、CSS 側の
     標準値（var(--surface)＝今までどおりの色で、ライト／ダークで
     自動で切り替わる）のままにします。つまり、変えた色はライト／
     ダーク両方に同じ色が効きます。
     行の色帯（エラー／注意／デバッグ／比較）は、背景表示（#backdrop）
     の各行に帯側の変数（--line-err 等）で描かれるため、この背景を
     変えても帯は隠れず、そのまま見えます。
     リセットは文字色とは独立です（背景だけを標準に戻します）。
     ピッカーの初期値は「保存済みのカスタム値」があればそれ、
     無ければ「いま効いている標準色」（取れない環境ではライト時の
     標準色 #ffffff）です */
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
    if (!gengoTkValidColor(value)) return;   /* 壊れた値は無視して標準色のままにします */
    settings.editorBg = value.toLowerCase();
    document.documentElement.style.setProperty('--editor-bg', settings.editorBg);
    if (editorBgNote) editorBgNote.textContent = '';
  }
  if (editorBgPicker) {
    /* 選んでいる途中（input）からその場で反映し、確定（change）で
       保存します（文字色のピッカーと同じ流儀です） */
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

  /* 入力欄のイベント：確定（change）で適用＋保存。
     Enter キーでも確定できるよう、Enter でフォーカスを外します */
  function wireRowsInput(id, noteId, applyFn) {
    var el = document.getElementById(id);
    var noteEl = document.getElementById(noteId);
    el.addEventListener('change', function () { applyFn(el.value, noteEl); saveSettings(); });
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter') el.blur(); });
  }
  wireRowsInput('editorRows', 'setProgNote', applyProgRows);
  wireRowsInput('txtRowsInput', 'setTxtNote', applyTxtRows);
  wireRowsInput('binRowsInput', 'setBinNote', applyBinRows);

  /* 設定モーダルの開閉（マニュアル・絵文字と同じ作り） */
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

  /* ---------- S-2. 指定行へ移動 ---------- */
  /* textarea の指定行へ移動します。その行全体を選択（ハイライト）し、
     見える位置までスクロールします。範囲外は最後の行に丸めます */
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

  /* ---------- S-3. 行移動欄の表示切替 ---------- */
  /* テキスト／バイナリモードではエディタまわりが隠れる仕組みに、
     プログラム用の行移動欄も加えます */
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

  /* ---------- 起動時：保存済みの設定を適用します ---------- */
  applyProgRows(settings.prog, null);
  applyTxtRows(settings.txt, null);
  applyBinRows(settings.bin, null);
  /* 文字サイズは、保存済みのときだけ復元します。未設定（null）の間は
     CSS 変数を立てないので、見た目は今までどおりになります。
     スライダーの初期位置（14px）はプログラム／テキストの今までの
     大きさに合わせてあります */
  if (settings.font !== null) applyFontSize(settings.font, null);
  /* 色分けは、保存済みの ON／OFF を復元します（未保存なら既定の ON）。
     チェックボックスの見た目と window.__gengoHl を、ここでそろえます */
  applyHl(settings.hl);
  /* 色分けの文字色は、保存済みのカスタム値を復元します（未保存なら
     標準色のまま）。ピッカーの初期値もここでそろえます */
  applyTkColors();
  /* エディターの背景色も、保存済みのカスタム値を復元します
     （未保存なら標準色のまま）。ピッカーの初期値もここでそろえます */
  applyEditorBg();
  saveSettings();   // 正規化された値を保存し直します
})();
