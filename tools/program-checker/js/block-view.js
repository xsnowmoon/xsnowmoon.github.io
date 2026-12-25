/* エディタ／ブロック切替（Ver.20261218-07）
   連結職人のブロック画面（block/index.html）を言語職人に結合する。
   メニューバーに「エディタ」「ブロック」ボタンを置き、画面を切り替える。
   コード内容はお互い関連する言語に引き継ぐ：
   - エディタ→ブロック：今のモードとコードを送り、ブロックに変換して表示
   - ブロック→エディタ：ブロックから生成したコードを受け取り、
     ブロック側の言語に合わせてモードを切り替えてエディタへ入れる
   テキスト／バイナリはブロック対象外で、案内を表示する（無反応にしない）。
   ブロックを指定（選択）してエディタに切り替えると、そのブロックに
   対応するコードの行へ飛び、その部分が色付いて表示される。 */
(function () {
  'use strict';
  var bar = document.querySelector('.titlebar');
  var menus = document.querySelector('.mb-menus');
  var editor = document.getElementById('editor');
  if (!bar || !menus || !editor || document.getElementById('blockView')) return;

  var LANGS = ['python', 'c', 'web', 'kotlin', 'java', 'javascript', 'sql', 'css'];
  var BTN = { python: 'modeBtnPy', c: 'modeBtnC', web: 'modeBtnWeb', kotlin: 'modeBtnKt',
    java: 'modeBtnJava', javascript: 'modeBtnJs', sql: 'modeBtnSql', css: 'modeBtnCss' };
  var LABEL = { python: 'Python', c: 'C言語', web: 'Web', kotlin: 'Kotlin',
    java: 'Java', javascript: 'JavaScript', sql: 'SQL', css: 'CSS',
    text: 'テキスト', binary: 'バイナリ' };

  function mode() { return window.__gengoMode || 'python'; }

  /* 切替ボタン（「言語職人」の文字のすぐ隣） */
  var seg = document.createElement('div');
  seg.className = 'view-switch';
  seg.setAttribute('role', 'group');
  seg.setAttribute('aria-label', 'エディタとブロックの切り替え');
  var btnEditor = document.createElement('button');
  btnEditor.type = 'button'; btnEditor.id = 'viewBtnEditor';
  btnEditor.textContent = '⌨ エディタ';
  btnEditor.title = 'コードを書く画面（言語職人）に切り替えます。ブロックで作ったコードは、関連する言語のエディタに引き継がれます';
  btnEditor.className = 'active';
  var btnBlock = document.createElement('button');
  btnBlock.type = 'button'; btnBlock.id = 'viewBtnBlock';
  btnBlock.textContent = '🧩 ブロック';
  btnBlock.title = 'ブロックをつないで作る画面（連結職人）に切り替えます。今のコードがブロックに変換されて表示されます';
  seg.appendChild(btnEditor);
  seg.appendChild(btnBlock);
  var h1 = bar.querySelector('h1');
  if (h1 && h1.parentNode === bar) bar.insertBefore(seg, h1.nextSibling);
  else menus.insertBefore(seg, menus.firstChild);

  /* ブロック画面（上部バーの下に重ねる） */
  var view = document.createElement('div');
  view.id = 'blockView';
  view.setAttribute('aria-label', 'ブロック画面');
  var frame = document.createElement('iframe');
  frame.id = 'blockFrame';
  frame.title = 'ブロック画面（連結職人）';
  var notice = document.createElement('div');
  notice.id = 'blockNotice';
  notice.innerHTML = '<div class="box"><h3 style="margin-top:0">🧩 ブロック画面について</h3>' +
    '<p id="blockNoticeText"></p>' +
    '<button type="button" id="blockNoticeBack">⌨ エディタに戻る</button></div>';
  view.appendChild(frame);
  view.appendChild(notice);
  document.body.appendChild(view);

  var inBlock = false;       /* ブロック画面を表示中か */
  var blockLoaded = false;   /* iframe 読み込み済みか */
  var blockHasCode = false;  /* ブロック側に引き継いだコードがあるか */
  var lastSent = null;       /* 最後にブロックへ送った {lang, code} */
  var lastFromBlock = null;  /* 最後にブロックから受け取ったコード */
  var pendingLoad = null;    /* iframe 読み込み前に送りたい内容 */
  var getSeq = 0;
  var getWaiters = {};

  /* 指定したブロックの行をエディタで色付ける */
  var backdrop = document.getElementById('backdrop');
  var gutter = document.getElementById('gutter');
  var hlStart = 0, hlEnd = 0, hlAt = 0;
  function applyBlockHighlight() {
    if (backdrop) {
      Array.prototype.forEach.call(backdrop.querySelectorAll('.line'), function (el, i) {
        el.classList.toggle('block-hl', hlStart > 0 && i + 1 >= hlStart && i + 1 <= hlEnd);
      });
    }
    if (gutter) {
      Array.prototype.forEach.call(gutter.querySelectorAll('span'), function (el, i) {
        el.classList.toggle('block-hl', hlStart > 0 && i + 1 >= hlStart && i + 1 <= hlEnd);
      });
    }
  }
  if (backdrop && window.MutationObserver) {
    var applyingHl = false;
    new MutationObserver(function () {
      if (applyingHl || !hlStart) return;
      applyingHl = true;
      applyBlockHighlight();
      applyingHl = false;
    }).observe(backdrop, { childList: true });
  }
  function clearBlockHighlight() {
    if (!hlStart) return;
    hlStart = 0; hlEnd = 0;
    applyBlockHighlight();
  }
  /* 自分で書き換えたり別の場所をクリックしたら色付けは消す */
  editor.addEventListener('input', function (e) { if (e.isTrusted) clearBlockHighlight(); });
  editor.addEventListener('click', function () {
    if (Date.now() - hlAt > 400) clearBlockHighlight();
  });
  function jumpToSelectedBlock(data) {
    var start = parseInt(data && data.selStart, 10) || 0;
    var end = parseInt(data && data.selEnd, 10) || start;
    var lines = editor.value.split('\n');
    if (start < 1 || start > lines.length) { editor.focus(); return; }
    end = Math.max(start, Math.min(end, lines.length));
    hlStart = start; hlEnd = end; hlAt = Date.now();
    var startOff = 0, i;
    for (i = 0; i < start - 1; i++) startOff += lines[i].length + 1;
    var endOff = startOff;
    for (i = start - 1; i < end; i++) endOff += lines[i].length + 1;
    endOff = Math.max(startOff, endOff - 1);
    try { editor.focus({ preventScroll: true }); } catch (e) { editor.focus(); }
    try { editor.setSelectionRange(startOff, endOff); } catch (e) {}
    /* 見えている高さの中央付近に来るようスクロールする
       （エディタ要素自体は画面より高くなっている場合がある） */
    var rect = editor.getBoundingClientRect();
    var visH = Math.max(120, Math.min(editor.clientHeight, window.innerHeight - rect.top));
    var lineEl = backdrop ? backdrop.querySelectorAll('.line')[start - 1] : null;
    if (lineEl) {
      editor.scrollTop = Math.max(0, lineEl.offsetTop - visH / 2);
    } else {
      var lh = parseFloat(getComputedStyle(editor).lineHeight) || 22.4;
      editor.scrollTop = Math.max(0, (start - 1) * lh - visH / 2);
    }
    editor.scrollLeft = 0;
    applyBlockHighlight();
    /* 背景の描き直しが遅れても色が付くよう、少し後にもう一度付ける */
    setTimeout(applyBlockHighlight, 60);
    setTimeout(applyBlockHighlight, 250);
  }

  function post(msg) {
    if (frame.contentWindow) frame.contentWindow.postMessage(msg, '*');
  }
  function sendLoad() {
    var m = mode();
    var code = editor.value;
    /* エディタ側が前回と同じなら、ブロック側の編集・配置をそのまま残す */
    if (lastSent && lastSent.lang === m &&
        (lastSent.code === code || lastFromBlock === code)) return;
    lastSent = { lang: m, code: code };
    lastFromBlock = null;
    var msg = { type: 'gengo-load', lang: m, code: code };
    pendingLoad = msg;
    post(msg);
    blockHasCode = true;
  }
  function showNotice() {
    var m = mode();
    document.getElementById('blockNoticeText').textContent =
      LABEL[m] + 'モードはブロックの対象外です。' +
      'Python・C言語・Web・Kotlin・Java・JavaScript・SQL・CSS のどれかのモードに切り替えてから「🧩 ブロック」を押すと、その言語のコードがブロックに変換されて表示されます。';
    frame.style.display = 'none';
    notice.classList.add('show');
  }
  frame.addEventListener('load', function () {
    if (!frame.src) return;
    blockLoaded = true;
    if (pendingLoad) post(pendingLoad);
  });
  function showFrame() {
    notice.classList.remove('show');
    frame.style.display = '';
    if (!frame.src) frame.src = 'block/index.html';
  }
  var titleEl = bar.querySelector('h1');
  function setTopMenu() {
    /* 一番上のメニューを言語職人⇔連結職人で切り替え、作業スペースを確保する。
       ブロック時は言語職人のメニュー・言語切替・シートタブを隠し、
       バーを1段（42px）にしてブロック画面を広げる。 */
    document.body.classList.toggle('block-open', inBlock);
    if (titleEl) titleEl.textContent = inBlock ? '連結職人' : '言語職人';
    document.title = inBlock ? '連結職人（言語職人ブロック画面）' : '言語職人';
  }
  function setButtons() {
    btnEditor.classList.toggle('active', !inBlock);
    btnBlock.classList.toggle('active', inBlock);
  }
  function openBlock() {
    /* フローチャートパネルが開いたままだとブロック画面に重なるので閉じる */
    var fc = document.getElementById('fcClose');
    if (fc && fc.offsetParent !== null) fc.click();
    inBlock = true;
    view.classList.add('open');
    setButtons(); setTopMenu();
    if (LANGS.indexOf(mode()) < 0) { showNotice(); return; }
    showFrame();
    sendLoad();
  }
  function closeBlock(applyCode) {
    var done = function (data) {
      inBlock = false;
      view.classList.remove('open');
      setButtons(); setTopMenu();
      /* ブロックを指定していたら、その行へ飛んで色付ける */
      if (data && data.selStart) jumpToSelectedBlock(data);
      else editor.focus();
    };
    if (!applyCode || !blockHasCode || !blockLoaded) { done(); return; }
    var id = ++getSeq;
    var timer = setTimeout(function () { delete getWaiters[id]; done(); }, 1500);
    getWaiters[id] = function (data) {
      clearTimeout(timer);
      if (data && typeof data.code === 'string') {
        if (data.lang && LANGS.indexOf(data.lang) >= 0 && data.lang !== mode()) {
          var b = document.getElementById(BTN[data.lang]);
          if (b) b.click();
        }
        if (editor.value !== data.code) {
          editor.value = data.code;
          editor.dispatchEvent(new Event('input', { bubbles: true }));
        }
        lastFromBlock = data.code;
        lastSent = { lang: mode(), code: lastSent ? lastSent.code : null };
      }
      done(data);
    };
    post({ type: 'gengo-get', id: id });
  }

  btnBlock.addEventListener('click', function () { if (!inBlock) openBlock(); });
  btnEditor.addEventListener('click', function () { if (inBlock) closeBlock(true); });
  notice.querySelector('#blockNoticeBack').addEventListener('click', function () {
    closeBlock(false);
  });

  /* ブロック表示中に言語モードを切り替えたら、その言語のコードを引き継ぐ */
  document.querySelector('.mode-switch').addEventListener('click', function () {
    if (!inBlock) return;
    setTimeout(function () {
      if (!inBlock) return;
      if (LANGS.indexOf(mode()) < 0) { showNotice(); return; }
      showFrame();
      sendLoad();
    }, 0);
  });

  window.addEventListener('message', function (e) {
    var d = e.data || {};
    if (d.type === 'gengo-block-ready') {
      blockLoaded = true;
      if (pendingLoad) post(pendingLoad);
    } else if (d.type === 'gengo-loaded') {
      pendingLoad = null;
    } else if (d.type === 'gengo-show-editor') {
      if (inBlock) closeBlock(true);
    } else if (d.type === 'gengo-open-library') {
      /* ブロック画面の「ライブラリ」メニューから：エディタ画面へ
         戻り、上部メニューの「ライブラリ」を開いて入力欄へ */
      if (inBlock) closeBlock(true);
      setTimeout(function () {
        if (window.gengoOpenLibraryMenu) window.gengoOpenLibraryMenu();
      }, 350);
    } else if (d.type === 'gengo-code') {
      var w = getWaiters[d.id];
      if (w) { delete getWaiters[d.id]; w(d); }
    }
  });

  setInterval(function () {
    if (inBlock && pendingLoad) post(pendingLoad);
  }, 600);

  /* 検証用 */
  window.__gengoBlockView = {
    open: openBlock,
    close: function () { closeBlock(true); },
    state: function () {
      return { inBlock: inBlock, loaded: blockLoaded, hasCode: blockHasCode,
        notice: notice.classList.contains('show'), hlStart: hlStart, hlEnd: hlEnd };
    }
  };
})();
