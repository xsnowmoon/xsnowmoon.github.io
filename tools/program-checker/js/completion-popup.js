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

  function clearPopup() {
    listEl.classList.remove('cmp-popup');
    listEl.style.position = '';
    listEl.style.left = '';
    listEl.style.top = '';
    listEl.style.width = '';
    listEl.style.maxHeight = '';
  }

  function position() {
    if (mode !== 'cursor' || !isShown()) { clearPopup(); return; }
    var c = caretCoords();
    if (!c) { clearPopup(); return; }
    listEl.classList.add('cmp-popup');
    var vw = window.innerWidth, vh = window.innerHeight;
    var width = Math.min(560, vw - 16);
    listEl.style.width = width + 'px';
    // まず仮置きして高さを測る
    listEl.style.left = '0px';
    listEl.style.top = '0px';
    listEl.style.maxHeight = '';
    var h = listEl.offsetHeight;
    var maxH = Math.max(120, vh - 16);
    if (h > maxH) { h = maxH; listEl.style.maxHeight = maxH + 'px'; }
    var left = Math.min(Math.max(8, c.x), Math.max(8, vw - width - 8));
    var top = c.y + c.lineHeight + 2; // カーソルのすぐ下
    if (top + h > vh - 8) {
      // 下に入らなければカーソルの上に出す
      var above = c.y - h - 2;
      top = above >= 8 ? above : Math.max(8, vh - h - 8);
    }
    listEl.style.left = left + 'px';
    listEl.style.top = top + 'px';
    var sel = listEl.querySelector('.cmp-item.sel');
    if (sel && sel.scrollIntoView) sel.scrollIntoView({ block: 'nearest' });
  }

  var scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(function () { scheduled = false; position(); });
  }

  // 候補リストの表示・中身の変化を監視して位置を合わせる
  var observer = new MutationObserver(schedule);
  observer.observe(listEl, { attributes: true, attributeFilter: ['style'], childList: true });

  editor.addEventListener('input', schedule);
  editor.addEventListener('keyup', schedule);
  editor.addEventListener('click', schedule);
  editor.addEventListener('scroll', schedule);
  window.addEventListener('scroll', schedule, true);
  window.addEventListener('resize', schedule);
  document.addEventListener('keydown', function () { setTimeout(schedule, 0); }, true);

  window.gengoCompletionPosMode = function () { return mode; };

  function bindSettings() {
    var sel = document.getElementById('completionPosMode');
    if (!sel) return;
    sel.value = mode;
    sel.addEventListener('change', function () {
      mode = sel.value === 'below' ? 'below' : 'cursor';
      try { localStorage.setItem(LS_KEY, mode); } catch (e) {}
      schedule();
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindSettings);
  } else {
    bindSettings();
  }
  schedule();
})();
