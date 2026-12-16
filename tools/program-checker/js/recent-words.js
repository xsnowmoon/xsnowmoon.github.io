// 最近使った単語の入力補完（全モード共通）
// コード内（開いている全タブ）で使われている単語を、直近で使われた順に
// 候補として返す。各モードの入力補助（input-assist.js 等）が
// window.gengoRecentWordItems(prefix) を呼んで、通常候補の前に差し込む。
// 1文字目から候補が出る（例：s と打つと scores がリストに出る）。
(function () {
  "use strict";
  var LS_KEY = 'gengo_recent_words';
  var settings = { enabled: true, count: 8 };
  try {
    var raw = localStorage.getItem(LS_KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        settings.enabled = parsed.enabled !== false;
        var n = parseInt(parsed.count, 10);
        if (n >= 1 && n <= 20) settings.count = n;
      }
    }
  } catch (e) {}

  function save() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(settings)); } catch (e) {}
  }

  // 文字列・コメントの中の単語は拾わないよう、空白に置き換える
  function blankStringsAndComments(src, mode) {
    var out = src.split('');
    var i = 0, len = src.length;
    function blank(a, b) { for (var k = a; k < b && k < len; k++) if (out[k] !== '\n') out[k] = ' '; }
    while (i < len) {
      var c = src[i], two = src.substr(i, 2), three = src.substr(i, 3);
      if (mode === 'python' && c === '#') {
        var e1 = src.indexOf('\n', i); if (e1 < 0) e1 = len;
        blank(i, e1); i = e1; continue;
      }
      if (mode !== 'python' && two === '//') {
        var e2 = src.indexOf('\n', i); if (e2 < 0) e2 = len;
        blank(i, e2); i = e2; continue;
      }
      if (mode !== 'python' && two === '/*') {
        var e3 = src.indexOf('*/', i + 2); e3 = e3 < 0 ? len : e3 + 2;
        blank(i, e3); i = e3; continue;
      }
      if (mode === 'web' && src.substr(i, 4) === '<!--') {
        var e4 = src.indexOf('-->', i + 4); e4 = e4 < 0 ? len : e4 + 3;
        blank(i, e4); i = e4; continue;
      }
      if (mode === 'python' && (three === "'''" || three === '"""')) {
        var e5 = src.indexOf(three, i + 3); e5 = e5 < 0 ? len : e5 + 3;
        blank(i, e5); i = e5; continue;
      }
      if (c === '"' || c === "'" || c === '`') {
        var j = i + 1;
        while (j < len) {
          if (src[j] === '\\') { j += 2; continue; }
          if (src[j] === c) { j++; break; }
          if (src[j] === '\n' && c !== '`') break;
          j++;
        }
        blank(i, j); i = j; continue;
      }
      i++;
    }
    return out.join('');
  }

  // prefix で始まる単語を、直近で使われた順（最後に現れた位置が新しい順）に返す
  // 戻り値: [[単語, '最近', 説明], ...]
  window.gengoRecentWordItems = function (prefix) {
    if (!settings.enabled || !prefix) return [];
    var editor = document.getElementById('editor');
    if (!editor) return [];
    var mode = window.__gengoMode || 'python';
    var p = prefix.toLowerCase();
    var cursor = editor.selectionStart == null ? -1 : editor.selectionStart;
    // 現在入力中の単語の開始位置（この出現自体は候補の根拠にしない）
    var wordStart = cursor;
    if (cursor >= 0) {
      var v0 = editor.value;
      while (wordStart > 0 && /[A-Za-z0-9_-]/.test(v0.charAt(wordStart - 1))) wordStart--;
    }
    // 走査対象：現在のエディタ（最優先）＋他のタブ
    var sources = [{ text: editor.value, base: 100000000, isEditor: true }];
    try {
      if (typeof fileTabs !== 'undefined' && Array.isArray(fileTabs)) {
        fileTabs.forEach(function (tab, idx) {
          if (typeof activeTab !== 'undefined' && idx === activeTab) return;
          if (tab && typeof tab.code === 'string' && tab.code) {
            sources.push({ text: tab.code, base: idx * 1000000, isEditor: false });
          }
        });
      }
    } catch (e) {}

    var lastSeen = {}; // word -> score（大きいほど直近）
    var re = /[A-Za-z_][A-Za-z0-9_-]*/g;
    sources.forEach(function (src) {
      var cleaned = blankStringsAndComments(src.text, mode);
      var m;
      re.lastIndex = 0;
      while ((m = re.exec(cleaned)) !== null) {
        var w = m[0];
        if (w.length <= prefix.length) continue;
        if (w.toLowerCase().indexOf(p) !== 0) continue;
        if (w.toLowerCase() === p) continue;
        // 入力中の単語そのものは数えない
        if (src.isEditor && m.index === wordStart) continue;
        var score = src.base + m.index;
        if (lastSeen[w] == null || score > lastSeen[w]) lastSeen[w] = score;
      }
    });

    var words = Object.keys(lastSeen);
    words.sort(function (a, b) {
      // 大文字小文字まで一致するものを優先し、その中では直近順
      var ea = a.indexOf(prefix) === 0 ? 0 : 1;
      var eb = b.indexOf(prefix) === 0 ? 0 : 1;
      if (ea !== eb) return ea - eb;
      return lastSeen[b] - lastSeen[a];
    });
    return words.slice(0, settings.count).map(function (w) {
      return [w, '最近', 'このコードで使われている単語（直近で使われた順）'];
    });
  };

  window.gengoRecentWordsSettings = settings;

  // ⚙設定モーダルに ON/OFF と表示件数を追加
  function bindSettings() {
    var toggle = document.getElementById('recentWordsToggle');
    var countSel = document.getElementById('recentWordsCount');
    if (toggle) {
      toggle.checked = settings.enabled;
      toggle.addEventListener('change', function () {
        settings.enabled = toggle.checked;
        save();
      });
    }
    if (countSel) {
      countSel.value = String(settings.count);
      countSel.addEventListener('change', function () {
        var n = parseInt(countSel.value, 10);
        if (n >= 1 && n <= 20) { settings.count = n; save(); }
      });
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindSettings);
  } else {
    bindSettings();
  }
})();
