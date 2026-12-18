// 全角入力ガード（全コードモード共通）
// コメントや文字列を書いたあと、全角のままコードを書いてしまう事故への対策。
// コード部分に全角英数字・全角記号（ＡＢＣ、１２３、（）、＝、：、；、”’ など）や
// 全角スペースが入力されたら、メッセージで知らせる。設定で「自動で半角に直す」
// にもできる。文字列・コメントの中の全角（日本語コメントや表示文）は対象外で、
// 既存の全角チェック・自動訂正（punct-check.js のマスク）と同じ判定を使う。
(function () {
  "use strict";
  var LS_KEY = 'gengo_fullwidth_guard';
  // mode: 'warn'（知らせるだけ・既定） | 'auto'（自動で半角に直す） | 'off'
  var settings = { mode: 'warn' };
  try {
    var raw = localStorage.getItem(LS_KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && (parsed.mode === 'warn' || parsed.mode === 'auto' || parsed.mode === 'off')) {
        settings.mode = parsed.mode;
      }
    }
  } catch (e) {}

  function save() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(settings)); } catch (e) {}
  }
  window.gengoFullwidthGuardSettings = settings;

  // 全角 → 半角の対応（既存の自動訂正 convertZenkaku / fixSmartQuotes と同じ範囲）
  function toHalf(ch) {
    var cp = ch.charCodeAt(0);
    if (cp === 0x3000) return ' ';                    // 全角スペース
    if (cp >= 0xFF01 && cp <= 0xFF5E) return String.fromCharCode(cp - 0xFEE0);
    if (cp === 0x2018 || cp === 0x2019) return "'";  // ‘ ’
    if (cp === 0x201C || cp === 0x201D) return '"';  // “ ”
    if (ch === '、') return ',';
    if (ch === '。') return '.';
    return null;
  }
  var TARGET_RE = /[！-～　‘’“”、。]/;

  function editorEl() { return document.getElementById('editor'); }
  function currentMode() { return window.__gengoMode || 'python'; }
  function isCodeMode(m) {
    return m === 'python' || m === 'c' || m === 'web' || m === 'kotlin' ||
      m === 'java' || m === 'javascript' || m === 'sql' || m === 'css';
  }

  // Webモード：挿入位置が <script> / <style> の中か、HTMLのタグの中か、本文かを判定する。
  // 戻り値: 'web'（JS） | 'css' | 'tag'（タグの中・引用符の外） | null（本文・属性値・コメント＝対象外）
  function webRegion(src, pos) {
    var before = src.slice(0, pos).toLowerCase();
    var lastScriptOpen = before.lastIndexOf('<script');
    var lastScriptClose = before.lastIndexOf('</script');
    var lastStyleOpen = before.lastIndexOf('<style');
    var lastStyleClose = before.lastIndexOf('</style');
    if (lastScriptOpen > lastScriptClose && lastScriptOpen > lastStyleOpen) {
      // <script ...> の閉じ > より後ろならJSの中
      if (before.indexOf('>', lastScriptOpen) >= 0) return 'web';
    }
    if (lastStyleOpen > lastStyleClose && lastStyleOpen > lastScriptOpen) {
      if (before.indexOf('>', lastStyleOpen) >= 0) return 'css';
    }
    var lastCommentOpen = before.lastIndexOf('<!--');
    var lastCommentClose = before.lastIndexOf('-->');
    if (lastCommentOpen > lastCommentClose) return null; // HTMLコメントの中
    var lastLt = before.lastIndexOf('<');
    var lastGt = before.lastIndexOf('>');
    if (lastLt > lastGt) {
      // タグの中。引用符の中（属性の値）なら対象外
      var tag = src.slice(lastLt, pos);
      var quote = null;
      for (var i = 0; i < tag.length; i++) {
        var c = tag[i];
        if (quote) { if (c === quote) quote = null; }
        else if (c === '"' || c === "'") quote = c;
      }
      return quote ? null : 'tag';
    }
    return null; // 本文（日本語や全角が正常な場所）
  }

  // 挿入された範囲 [start, start+len) の中で「コード部分にある全角」の位置一覧を返す
  function findFullwidthInCode(src, start, len, mode) {
    var hits = [];
    var segment = src.slice(start, start + len);
    if (!TARGET_RE.test(segment)) return hits;

    var lang = null;
    if (mode === 'web') {
      lang = webRegion(src, start);
      if (!lang) return hits;
      if (lang === 'tag') {
        for (var t = 0; t < segment.length; t++) {
          if (toHalf(segment[t]) !== null) hits.push(start + t);
        }
        return hits;
      }
    } else {
      lang = mode;
    }

    // 文字列・コメントの中は空白にマスクされる（既存チェックと共通の判定）
    var masked = null;
    if (typeof gengoPunctScan === 'function') {
      try { masked = gengoPunctScan(src, lang).lines.join('\n'); } catch (e) { masked = null; }
    }
    for (var i = 0; i < segment.length; i++) {
      var ch = segment[i];
      if (toHalf(ch) === null) continue;
      var pos = start + i;
      // マスクで空白に置き換えられていたら文字列・コメントの中なので対象外。
      // 引用符そのもの（＂ など）はマスクでも残るので、コード部分として拾える。
      if (masked && masked[pos] !== src[pos]) continue;
      hits.push(pos);
    }
    return hits;
  }

  // ---- メッセージ表示（画面下のトースト） ----
  var toast = null, toastTimer = null, pendingFix = null;
  function ensureToast() {
    if (toast) return toast;
    toast = document.createElement('div');
    toast.id = 'fullwidthGuardToast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);' +
      'z-index:99999;display:none;align-items:center;gap:10px;max-width:min(92vw,640px);' +
      'padding:10px 14px;border-radius:10px;border:1.5px solid var(--border,#bbb);' +
      'background:var(--surface,#fff);color:var(--text,#222);font-size:13.5px;line-height:1.6;' +
      'box-shadow:0 6px 24px rgba(0,0,0,.25);';
    var msg = document.createElement('span');
    msg.id = 'fullwidthGuardMsg';
    var fixBtn = document.createElement('button');
    fixBtn.type = 'button';
    fixBtn.id = 'fullwidthGuardFix';
    fixBtn.textContent = '半角に直す';
    fixBtn.style.cssText = 'flex:none;padding:4px 12px;border-radius:7px;cursor:pointer;' +
      'border:1px solid var(--border,#bbb);background:var(--btn-bg,#f0f0f0);color:var(--text,#222);font-size:13px;';
    fixBtn.addEventListener('click', function () {
      if (pendingFix) applyFix(pendingFix);
      hideToast();
    });
    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = '✖';
    closeBtn.setAttribute('aria-label', 'メッセージを閉じる');
    closeBtn.style.cssText = 'flex:none;padding:4px 8px;border-radius:7px;cursor:pointer;' +
      'border:1px solid var(--border,#bbb);background:var(--btn-bg,#f0f0f0);color:var(--text,#222);font-size:13px;';
    closeBtn.addEventListener('click', hideToast);
    toast.appendChild(msg);
    toast.appendChild(fixBtn);
    toast.appendChild(closeBtn);
    document.body.appendChild(toast);
    return toast;
  }
  function showToast(text, canFix, ms) {
    var el = ensureToast();
    el.querySelector('#fullwidthGuardMsg').textContent = text;
    el.querySelector('#fullwidthGuardFix').style.display = canFix ? '' : 'none';
    el.style.display = 'flex';
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, ms || 5000);
  }
  function hideToast() {
    if (toast) toast.style.display = 'none';
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
    pendingFix = null;
  }

  // 指定位置の全角を半角に置き換える（位置がずれていたら触らない）
  var suppress = false;
  function applyFix(fix) {
    var editor = editorEl();
    if (!editor || !fix || !fix.positions.length) return 0;
    var value = editor.value;
    var chars = value.split('');
    var changed = 0;
    fix.positions.forEach(function (pos) {
      if (pos >= 0 && pos < chars.length && toHalf(chars[pos]) !== null) {
        chars[pos] = toHalf(chars[pos]);
        changed++;
      }
    });
    if (!changed) return 0;
    var selStart = editor.selectionStart, selEnd = editor.selectionEnd;
    suppress = true;
    try {
      editor.value = chars.join('');
      if (selStart != null) {
        try { editor.setSelectionRange(selStart, selEnd); } catch (e) {}
      }
      // チェック・色分けなど既存の input 処理を走らせる
      editor.dispatchEvent(new Event('input', { bubbles: true }));
    } finally {
      suppress = false;
    }
    return changed;
  }

  function describeHits(src, hits) {
    var seen = [], parts = [];
    hits.forEach(function (pos) {
      var ch = src[pos];
      if (seen.indexOf(ch) >= 0) return;
      seen.push(ch);
      var half = toHalf(ch);
      parts.push('「' + (ch === '　' ? '全角スペース' : ch) + '」→「' + (half === ' ' ? '半角スペース' : half) + '」');
    });
    return parts.slice(0, 4).join('、') + (parts.length > 4 ? ' など' : '');
  }

  function processInserted(start, len) {
    if (settings.mode === 'off' || suppress) return;
    var editor = editorEl();
    if (!editor || len <= 0 || start < 0) return;
    var mode = currentMode();
    if (!isCodeMode(mode)) return;
    var src = editor.value;
    if (start > src.length) return;
    len = Math.min(len, src.length - start);
    var hits = findFullwidthInCode(src, start, len, mode);
    if (!hits.length) return;
    var desc = describeHits(src, hits);
    if (settings.mode === 'auto') {
      var changed = applyFix({ positions: hits });
      if (changed) {
        showToast('⚠ 全角のまま入力されていたので、半角に直しました（' + desc + '）。' +
          'コメントや文字列のあとは、半角英数に戻っているか確認しましょう。', false, 4000);
      }
    } else {
      pendingFix = { positions: hits };
      showToast('⚠ 全角のままコードを書いています（' + desc + '）。' +
        '半角英数に戻して入力しましょう。「自動訂正」でも直せます。', true, 6000);
    }
  }

  // ---- 入力の検出 ----
  var pending = null;      // beforeinput で控えた挿入位置
  var composing = false;
  var lastProcessed = '';  // compositionend と input の二重処理を防ぐ

  function processOnce(start, len) {
    var editor = editorEl();
    if (!editor) return;
    var key = start + ':' + len + ':' + editor.value.slice(start, start + len);
    var now = Date.now();
    if (key === lastProcessed.key && now - lastProcessed.at < 300) return;
    lastProcessed = { key: key, at: now };
    processInserted(start, len);
  }

  function bind() {
    var editor = editorEl();
    if (!editor || editor.__fullwidthGuardBound) return;
    editor.__fullwidthGuardBound = true;

    editor.addEventListener('compositionstart', function () { composing = true; });
    editor.addEventListener('compositionend', function (e) {
      composing = false;
      var data = e.data || '';
      if (!data) return;
      var cursor = editor.selectionStart == null ? editor.value.length : editor.selectionStart;
      processOnce(cursor - data.length, data.length);
    });

    editor.addEventListener('beforeinput', function (e) {
      if (e.isComposing || composing || e.inputType === 'insertCompositionText') {
        pending = null;
        return;
      }
      if (e.inputType && e.inputType.indexOf('insert') === 0) {
        pending = {
          start: editor.selectionStart == null ? editor.value.length : editor.selectionStart,
          end: editor.selectionEnd == null ? editor.value.length : editor.selectionEnd,
          len: editor.value.length
        };
      } else {
        pending = null;
      }
    });

    editor.addEventListener('input', function (e) {
      if (suppress || e.isComposing || composing) return;
      if (e.inputType && e.inputType.indexOf('insert') !== 0) { pending = null; return; }
      var start, len;
      if (pending) {
        start = pending.start;
        len = editor.value.length - (pending.len - (pending.end - pending.start));
        pending = null;
      } else if (e.data) {
        len = e.data.length;
        start = (editor.selectionStart == null ? editor.value.length : editor.selectionStart) - len;
      } else {
        return;
      }
      if (len > 0) processOnce(start, len);
    });

    // ⚙設定モーダルの選択
    var sel = document.getElementById('fullwidthGuardMode');
    if (sel) {
      sel.value = settings.mode;
      sel.addEventListener('change', function () {
        if (sel.value === 'warn' || sel.value === 'auto' || sel.value === 'off') {
          settings.mode = sel.value;
          save();
          if (settings.mode === 'off') hideToast();
        }
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bind);
  } else {
    bind();
  }
})();
