// 入力補完候補の表示位置（全モード共通）
// 「カーソルのすぐ下」では、候補リスト（#completionList）を別ウィンドウ風の
// ポップアップにして、エディタ内のカーソル直下に表示する。
// 「エディタの下」では従来どおりエディタの下に表示する。
// 最近使った単語＋関数候補の両方に効く（候補リストは全モード共通の1つ）。
(function () {
  "use strict";
  var LS_KEY = 'gengo_completion_pos';
  var mode = 'cursor'; // 'cursor' | 'below'
  try {
    var saved = localStorage.getItem(LS_KEY);
    if (saved === 'below' || saved === 'cursor') mode = saved;
  } catch (e) {}

  var editor = document.getElementById('editor');
  var listEl = document.getElementById('completionList');
  if (!editor || !listEl) return;

  function isShown() {
    return listEl.style.display !== 'none' && listEl.children.length > 0;
  }

  // テキストエリア内のカーソル位置（画面座標）を、同じ見た目の
  // ミラー要素で測る
  var mirror = null;
  var MIRROR_PROPS = [
    'fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing',
    'lineHeight', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
    'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth',
    'boxSizing', 'tabSize', 'whiteSpace', 'overflowWrap', 'wordBreak', 'textIndent'
  ];
  function caretCoords() {
    var pos = editor.selectionStart;
    // ポップアップの左端を、入力中の単語の先頭に合わせる
    if (pos != null) {
      var v = editor.value;
      while (pos > 0 && /[A-Za-z0-9_-]/.test(v.charAt(pos - 1))) pos--;
    }
    if (pos == null) return null;
    var cs = window.getComputedStyle(editor);
    if (!mirror) {
      mirror = document.createElement('div');
      mirror.setAttribute('aria-hidden', 'true');
      mirror.style.position = 'absolute';
      mirror.style.visibility = 'hidden';
      mirror.style.top = '0';
      mirror.style.left = '-9999px';
      mirror.style.overflow = 'hidden';
      document.body.appendChild(mirror);
    }
    MIRROR_PROPS.forEach(function (p) { mirror.style[p] = cs[p]; });
    mirror.style.width = editor.clientWidth + 'px';
    mirror.textContent = editor.value.slice(0, pos);
    var marker = document.createElement('span');
    marker.textContent = editor.value.slice(pos, pos + 1) || '​';
    mirror.appendChild(marker);
    var rect = editor.getBoundingClientRect();
    var lineHeight = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.6;
    var x = rect.left + marker.offsetLeft - editor.scrollLeft;
    var y = rect.top + marker.offsetTop - editor.scrollTop;
    return { x: x, y: y, lineHeight: lineHeight };
  }

  var observer = null;
  function observeList() {
    if (observer) {
      observer.observe(listEl, { attributes: true, attributeFilter: ['style'], childList: true });
    }
  }

  function clearPopup() {
    // 自分で書き換えた style を監視側が拾って位置合わせを繰り返さないようにする。
    if (observer) observer.disconnect();
    listEl.classList.remove('cmp-popup');
    listEl.style.position = '';
    listEl.style.left = '';
    listEl.style.top = '';
    listEl.style.width = '';
    listEl.style.maxHeight = '';
    observeList();
  }

  function position(revealSelected) {
    if (mode !== 'cursor' || !isShown()) { clearPopup(); return; }
    var c = caretCoords();
    if (!c) { clearPopup(); return; }

    // ホイールやスクロールバーのドラッグで進めた位置を、位置合わせの
    // たびに先頭（選択行）へ戻さない。選択行を見せるのは、候補が
    // 作り直されたときと ↑↓ キーで選択を動かしたときだけにする。
    var keepScrollTop = listEl.scrollTop;
    if (observer) observer.disconnect();
    listEl.classList.add('cmp-popup');
    var vw = window.innerWidth, vh = window.innerHeight;
    var width = Math.min(430, vw - 16);
    listEl.style.width = width + 'px';

    // max-height をいったん外して測るとブラウザが scrollTop を 0 に
    // 戻してしまうため、scrollHeight から中身の高さを求める。
    var listStyle = window.getComputedStyle(listEl);
    var borderH = (parseFloat(listStyle.borderTopWidth) || 0) +
      (parseFloat(listStyle.borderBottomWidth) || 0);
    var contentH = listEl.scrollHeight + borderH;
    var maxH = Math.min(330, Math.max(120, vh - 16));
    var h = Math.min(contentH, maxH);
    listEl.style.maxHeight = contentH > maxH ? maxH + 'px' : '';

    var left = Math.min(Math.max(8, c.x), Math.max(8, vw - width - 8));
    var top = c.y + c.lineHeight + 2; // カーソルのすぐ下
    if (top + h > vh - 8) {
      // 下に入らなければカーソルの上に出す
      var above = c.y - h - 2;
      top = above >= 8 ? above : Math.max(8, vh - h - 8);
    }
    listEl.style.left = left + 'px';
    listEl.style.top = top + 'px';

    if (revealSelected) {
      var sel = listEl.querySelector('.cmp-item.sel');
      if (sel) {
        // scrollIntoView はページ側まで動かすことがあるので、
        // 候補リストの中だけを必要最小限スクロールする。
        var selTop = sel.offsetTop;
        var selBottom = selTop + sel.offsetHeight;
        if (selTop < listEl.scrollTop) {
          listEl.scrollTop = selTop;
        } else if (selBottom > listEl.scrollTop + listEl.clientHeight) {
          listEl.scrollTop = selBottom - listEl.clientHeight;
        }
      }
    } else if (listEl.scrollTop !== keepScrollTop) {
      listEl.scrollTop = keepScrollTop;
    }
    observeList();
  }

  var scheduled = false;
  var pendingReveal = false;
  function schedule(revealSelected) {
    if (revealSelected) pendingReveal = true;
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(function () {
      scheduled = false;
      var reveal = pendingReveal;
      pendingReveal = false;
      position(reveal);
    });
  }

  // 候補リストの中身が作り直されたときだけ、選択行が見える位置へ合わせる。
  // style の変化（表示／非表示）ではスクロール位置を保ったまま位置だけ合わせる。
  observer = new MutationObserver(function (records) {
    var rebuilt = records.some(function (r) { return r.type === 'childList'; });
    schedule(rebuilt);
  });
  observeList();

  editor.addEventListener('input', function () { schedule(false); });
  editor.addEventListener('keyup', function () { schedule(false); });
  editor.addEventListener('click', function () { schedule(false); });
  editor.addEventListener('scroll', function () { schedule(false); });
  window.addEventListener('scroll', function (e) {
    // 候補リスト自身のスクロールで位置合わせを起こさない。
    // これが有ると、回すたびに選択行へ引き戻されて最後まで行けない。
    if (e.target === listEl || (e.target && listEl.contains(e.target))) return;
    schedule(false);
  }, true);
  window.addEventListener('resize', function () { schedule(false); });
  document.addEventListener('keydown', function (e) {
    var reveal = e.key === 'ArrowDown' || e.key === 'ArrowUp' ||
      e.key === 'PageDown' || e.key === 'PageUp' ||
      e.key === 'Home' || e.key === 'End';
    setTimeout(function () { schedule(reveal); }, 0);
  }, true);

  window.gengoCompletionPosMode = function () { return mode; };

  function bindSettings() {
    var sel = document.getElementById('completionPosMode');
    if (!sel) return;
    sel.value = mode;
    sel.addEventListener('change', function () {
      mode = sel.value === 'below' ? 'below' : 'cursor';
      try { localStorage.setItem(LS_KEY, mode); } catch (e) {}
      schedule(false);
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindSettings);
  } else {
    bindSettings();
  }
  schedule(true);
})();
