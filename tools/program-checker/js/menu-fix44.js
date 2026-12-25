/* 階層の深い項目の整理（Ver.20261218-44）
   優先8件：
   1. 「使い方」を機能→ヘルプへ（テキスト／バイナリ、現在のモード分だけ表示）
   2. APIカタログの二度押しをなくす（機能→APIカタログの2回で直接開く）
   3. 便利機能・学習ノート・マニュアル（検索付き）・設定に目次
   4. 辞典メニューの複数列化（css/menu-fix44.css）
   5. 絵文字→編集メニューの上部、設定→メニューバー右端（1クリック）
   6. 接続先（Remote-SSH）を編集→機能、品質・セキュリティ診断の
      折りたたみと英語名をやめる
   7. ブロック画面の上部バー2行化（block/index.html側）
   8. 表示と実行結果の重複整理（問題／出力／デバッグコンソール／
      実行結果は実行結果メニューに一本化。ショートカットは従来どおり）
   実物の要素を移すので、イベントやモード別表示は従来どおり働く。 */
(function () {
  'use strict';
  var menusWrap = document.querySelector('.mb-menus');
  if (!menusWrap || document.getElementById('g44Done')) return;
  var marker = document.createElement('span');
  marker.id = 'g44Done'; marker.style.display = 'none';
  document.body.appendChild(marker);

  function $(id) { return document.getElementById(id); }
  function findMenu(label) {
    var wraps = menusWrap.querySelectorAll('.mb-menu');
    for (var i = 0; i < wraps.length; i++) {
      var btn = wraps[i].querySelector('.mb-btn');
      if (!btn) continue;
      var t = btn.textContent.trim();
      if (t === label || (label === '機能' && t.indexOf('機能') === 0)) {
        return { wrap: wraps[i], btn: btn, drop: wraps[i].querySelector('.mb-drop') };
      }
    }
    return null;
  }
  function itemText(b) {
    var s = b.querySelector('span');
    return (s ? s.textContent : b.textContent).trim();
  }

  /* ---------- 1. 使い方をヘルプへ ---------- */
  var mHelp = findMenu('ヘルプ');
  if (mHelp) {
    [['[data-txtpanel-head="txthelp"]', '❓ テキストモードの使い方'],
     ['[data-binpanel-head="binhelp"]', '❓ バイナリモードの使い方']].forEach(function (pair) {
      var head = document.querySelector(pair[0]);
      if (!head) return;
      var span = head.querySelector('span');
      if (span) span.textContent = pair[1];
      else head.textContent = pair[1];
      head.title = pair[1] + 'の説明を開きます';
      /* マニュアルのすぐ下に置く。表示／非表示は従来のモード切替が
         そのまま行うので、現在のモードに合ったものだけ出る */
      var manual = $('btnManual');
      if (manual && manual.parentNode === mHelp.drop) {
        mHelp.drop.insertBefore(head, manual.nextSibling);
      } else {
        mHelp.drop.appendChild(head);
      }
    });
  }

  /* ---------- 2. APIカタログの二度押しをなくす ----------
     機能→APIカタログを押してパネルが開いたら、カタログ本体も
     その場で開く。もう一度押して閉じたときは本体も閉じる。
     パネル内のボタンは「閉じる」用に名前を変えて残す。 */
  var apiHead = document.querySelector('[data-panel-head="api"]');
  var btnCatalog = $('btnCatalog');
  if (apiHead && btnCatalog) {
    btnCatalog.textContent = '🌐 APIカタログを閉じる';
    btnCatalog.title = '画面の下に開いている外部APIの一覧・検索・接続テストを閉じます';
    var apiNote = btnCatalog.parentElement
      ? btnCatalog.parentElement.querySelector('.note') : null;
    if (apiNote) {
      apiNote.textContent = '外部APIの一覧・検索・接続テストは、画面の下のほうに開いています。';
    }
    apiHead.addEventListener('click', function () {
      setTimeout(function () {
        var body = $('panelBody-api');
        var panel = $('apiCatalogPanel');
        if (!body || !panel) return;
        var bodyOpen = body.style.display !== 'none';
        var panelOpen = panel.style.display !== 'none';
        if (bodyOpen && !panelOpen) btnCatalog.click();
        else if (!bodyOpen && panelOpen) btnCatalog.click();
      }, 30);
    });
  }

  /* ---------- 5. 絵文字→編集の上部、設定→メニューバー右端 ---------- */
  var mEdit = findMenu('編集');
  var btnEmoji = $('btnEmoji');
  if (mEdit && btnEmoji) {
    /* 元に戻す／やり直しの次（区切り線の前後）に置く。
       入力の道具なので編集メニューの上部が分かりやすい */
    var editItems = mEdit.drop.children;
    var anchor = editItems.length > 2 ? editItems[2] : null;
    if (anchor) mEdit.drop.insertBefore(btnEmoji, anchor);
    else mEdit.drop.appendChild(btnEmoji);
  }
  var btnSettings = $('btnSettings');
  if (btnSettings) menusWrap.appendChild(btnSettings);
  /* ヘルプ側の設定は同じ機能の重複なので外す（右端の⚙設定と
     Ctrl+, は従来どおり。表示→外観の色設定も粒度が違うので残す） */
  if (mHelp) {
    Array.prototype.forEach.call(mHelp.drop.querySelectorAll('button'), function (b) {
      if (itemText(b) === '設定') b.remove();
    });
  }

  /* ---------- 6. 接続先（Remote-SSH）を機能へ、品質診断の整理 ---------- */
  var mFunc = findMenu('機能');
  var btnSsh = $('btnSshToggle');
  if (mFunc && btnSsh) {
    btnSsh.textContent = '🔌 接続先（Remote-SSH）';
    btnSsh.classList.add('manual-btn');
    var head = document.createElement('div');
    head.className = 'g44-menu-head';
    head.textContent = '接続';
    /* 学習ノート・便利機能の後、品質診断の前に置く */
    var pqSec = $('proQualityPanel');
    var pqWrap = pqSec ? pqSec.parentElement : null;
    if (pqWrap && pqWrap.parentNode === mFunc.drop) {
      mFunc.drop.insertBefore(head, pqWrap);
      mFunc.drop.insertBefore(btnSsh, pqWrap);
    } else {
      mFunc.drop.appendChild(head);
      mFunc.drop.appendChild(btnSsh);
    }
  }
  var sshTitle = document.querySelector('#sshPanel h2');
  if (sshTitle) sshTitle.textContent = '🔌 接続先（Remote-SSH：Raspberry Piなどへの接続支援）';
  var pqPanel = $('proQualityPanel');
  var pqTitle = $('proQualityTitle');
  if (pqPanel && pqTitle) {
    pqTitle.textContent = '🛡 品質・セキュリティ診断';
    pqPanel.open = true;
    /* 折りたたみをやめる：見出しを押しても閉じない */
    pqTitle.addEventListener('click', function (e) { e.preventDefault(); });
    pqPanel.addEventListener('toggle', function () {
      if (!pqPanel.open) pqPanel.open = true;
    });
  }

  /* ---------- 8. 表示と実行結果の重複整理 ----------
     問題／出力／デバッグコンソール／実行結果は実行結果メニューに
     一本化する。表示は表示切替に絞る。キー（Ctrl+Shift+M／U／Y、
     Ctrl+@）は従来どおり使える。 */
  var mView = findMenu('表示');
  if (mView) {
    var removeLabels = ['問題', '出力', 'デバッグコンソール', '実行結果'];
    Array.prototype.forEach.call(mView.drop.querySelectorAll('button'), function (b) {
      if (removeLabels.indexOf(itemText(b)) >= 0) b.remove();
    });
    /* 項目を外した結果、区切り線が連続したら1本にまとめる */
    var prevSep = false;
    Array.prototype.forEach.call(mView.drop.children, function (el) {
      var isSep = el.classList && el.classList.contains('mb-sep');
      if (isSep && prevSep) { el.remove(); return; }
      if (el.style && el.style.display === 'none') return;
      prevSep = isSep;
    });
  }

  /* ---------- 3. 目次（便利機能／学習ノート／マニュアル／設定） ---------- */
  function scrollBoxOf(el) {
    var n = el;
    while (n && n !== document.body) {
      var st = getComputedStyle(n);
      if (/(auto|scroll)/.test(st.overflowY) && n.scrollHeight > n.clientHeight) return n;
      n = n.parentElement;
    }
    return null;
  }
  function jumpTo(target) {
    if (!target) return;
    target.scrollIntoView({ block: 'start' });
    /* 目次が上に張り付く分だけ少し戻す */
    var box = scrollBoxOf(target);
    if (box) box.scrollTop = Math.max(0, box.scrollTop - 64);
    else window.scrollBy(0, -64);
  }
  function buildToc(container, headings, opts) {
    opts = opts || {};
    if (!container || !headings.length) return null;
    var old = container.querySelector(':scope > .g44-toc');
    if (old) old.remove();
    var toc = document.createElement('div');
    toc.className = 'g44-toc';
    toc.setAttribute('aria-label', '目次');
    if (opts.search) {
      var row = document.createElement('div');
      row.className = 'g44-toc-search';
      var input = document.createElement('input');
      input.type = 'search';
      input.placeholder = 'マニュアルの中を検索（例：ライブラリ、折り返し）';
      input.setAttribute('aria-label', 'マニュアル内検索');
      var btn = document.createElement('button');
      btn.type = 'button'; btn.textContent = '検索';
      var msg = document.createElement('span');
      msg.className = 'g44-toc-msg';
      row.appendChild(input); row.appendChild(btn); row.appendChild(msg);
      toc.appendChild(row);
      var hits = [], hitIdx = -1, lastQ = '';
      function clearHits() {
        Array.prototype.forEach.call(container.querySelectorAll('mark.g44-hit'), function (mk) {
          mk.replaceWith(document.createTextNode(mk.textContent));
        });
        container.normalize();
        hits = []; hitIdx = -1;
      }
      function doSearch() {
        var q = input.value.trim();
        if (!q) { msg.textContent = '検索する言葉を入れてください'; return; }
        if (q !== lastQ) {
          clearHits(); lastQ = q;
          var walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
            acceptNode: function (node) {
              if (!node.nodeValue || node.nodeValue.indexOf(q) < 0) return NodeFilter.FILTER_REJECT;
              if (node.parentElement && node.parentElement.closest('.g44-toc')) return NodeFilter.FILTER_REJECT;
              return NodeFilter.FILTER_ACCEPT;
            }
          });
          var nodes = [];
          while (walker.nextNode()) nodes.push(walker.currentNode);
          nodes.forEach(function (node) {
            var text = node.nodeValue, frag = document.createDocumentFragment(), pos = 0, at;
            while ((at = text.indexOf(q, pos)) >= 0) {
              frag.appendChild(document.createTextNode(text.slice(pos, at)));
              var mk = document.createElement('mark');
              mk.className = 'g44-hit'; mk.textContent = q;
              frag.appendChild(mk); hits.push(mk);
              pos = at + q.length;
            }
            frag.appendChild(document.createTextNode(text.slice(pos)));
            node.replaceWith(frag);
          });
        }
        if (!hits.length) { msg.textContent = '「' + q + '」は見つかりませんでした'; return; }
        hitIdx = (hitIdx + 1) % hits.length;
        hits.forEach(function (mk, i) { mk.classList.toggle('g44-hit-cur', i === hitIdx); });
        msg.textContent = hits.length + '件中 ' + (hitIdx + 1) + '件目（もう一度押すと次へ）';
        jumpTo(hits[hitIdx]);
      }
      btn.addEventListener('click', doSearch);
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); doSearch(); }
      });
      input.addEventListener('input', function () {
        if (input.value.trim() !== lastQ) { clearHits(); lastQ = ''; msg.textContent = ''; }
      });
    }
    var title = document.createElement('div');
    title.className = 'g44-toc-title';
    title.textContent = '目次（押すとその場所へ移動します）';
    toc.appendChild(title);
    var list = document.createElement('div');
    list.className = 'g44-toc-list';
    headings.forEach(function (h) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = h.label;
      b.addEventListener('click', function () { jumpTo(h.el); });
      list.appendChild(b);
    });
    toc.appendChild(list);
    if (opts.after) opts.after.parentNode.insertBefore(toc, opts.after.nextSibling);
    else container.insertBefore(toc, container.firstChild);
    return toc;
  }
  function headingsOf(root, selector) {
    return Array.prototype.map.call(root.querySelectorAll(selector), function (h) {
      return { el: h, label: h.textContent.trim() };
    }).filter(function (h) { return h.label; });
  }

  /* 便利機能：10区分の目次 */
  var toolModal = $('toolModal');
  if (toolModal) {
    var toolBox = toolModal.querySelector('.box');
    if (toolBox) {
      buildToc(toolBox, headingsOf(toolBox, 'h3'), {
        after: toolBox.querySelector('h2')
      });
    }
  }
  /* 学習ノート：中身は開くたびに作り直されるので、変化を見て目次を付ける */
  var learnModal = $('learnModal');
  if (learnModal) {
    var learnBox = learnModal.querySelector('.box');
    var learnBody = $('learnBody');
    function refreshLearnToc() {
      if (!learnBox || !learnBody) return;
      var hs = headingsOf(learnBody, 'h3');
      if (!hs.length) return;
      var toc = learnBox.querySelector(':scope > .g44-toc');
      var sig = hs.map(function (h) { return h.label; }).join('|');
      if (toc && toc.dataset.sig === sig) return;
      var built = buildToc(learnBox, hs, { after: learnBox.querySelector('h2') });
      if (built) built.dataset.sig = sig;
    }
    refreshLearnToc();
    if (learnBody && window.MutationObserver) {
      new MutationObserver(function () { setTimeout(refreshLearnToc, 30); })
        .observe(learnBody, { childList: true });
    }
  }
  /* マニュアル：目次＋検索 */
  var manualBody = $('manualBody');
  if (manualBody) {
    buildToc(manualBody, headingsOf(manualBody, 'h3, h4'), { search: true });
  }
  /* 設定：項目の目次 */
  var settingsModal = $('settingsModal');
  if (settingsModal) {
    var settingsCard = settingsModal.querySelector('.manual-card');
    if (settingsCard) {
      var rows = Array.prototype.map.call(
        settingsCard.querySelectorAll('.settings-row'), function (row) {
          var label = row.querySelector('label');
          var text = label ? label.textContent.trim().replace(/：$/, '') : '';
          return { el: row, label: text };
        }).filter(function (h) { return h.label; });
      buildToc(settingsCard, rows, { after: settingsCard.querySelector('.manual-head') });
    }
  }
})();
