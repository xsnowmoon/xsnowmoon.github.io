/* Ver.20261204：左サイドバー＋ドロワーの制御（パネルの開閉に合わせた body クラス、閉じる／広げるボタン、自動高さの再計算） */
(function () {
  var band = document.querySelector('.ribbon-band'); if (!band) return;
  var bar = document.createElement('div'); bar.className = 'drawer-bar';
  bar.innerHTML = '<span id="drawerTitle"></span><button type="button" id="drawerWide" title="パネルの幅を切り替えます">↔ 広げる</button><button type="button" id="drawerClose">✖ 閉じる</button>';
  band.insertBefore(bar, band.firstChild);
  function isOpen() { return Array.prototype.some.call(band.querySelectorAll('.panel-body'), function (b) { return getComputedStyle(b).display !== 'none'; }); }
  var raf = 0;
  function refit() { cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { if (window.gengoRefit) window.gengoRefit(); }); }
  function sync() {
    var open = isOpen(); document.body.classList.toggle('panel-open', open);
    /* 表示中のモードの active を拾う（他モードの active が残っているため） */
    var act = Array.prototype.filter.call(document.querySelectorAll('.panel-head.active'), function (h) { return getComputedStyle(h).display !== 'none'; })[0];
    /* Ver.20261209-02：絵文字パレットも2列目パネルの1つとして見出しを出す */
    var ep = document.getElementById('panelBody-emoji');
    var emojiOpen = !!(ep && getComputedStyle(ep).display !== 'none');
    document.getElementById('drawerTitle').textContent = emojiOpen ? '😊 絵文字' : (act ? act.textContent.trim() : '');
    /* Ver.20261209-01：資料系パネル（ボード対応・問題集・Webプレビュー）は
       表や画面表示が主役なので、開いたら自動で広い幅にする。
       メニュー系パネルは縦長の細い幅のまま（手動の「↔ 広げる」も可） */
    var key = act ? (act.getAttribute('data-cpanel-head') || act.getAttribute('data-webpanel-head') || '') : '';
    document.body.classList.toggle('drawer-auto-wide', open && (key === 'board' || key === 'cprob' || key === 'webpreview'));
    refit();
  }
  new MutationObserver(sync).observe(band, { subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
  new MutationObserver(sync).observe(document.querySelector('.ribbon-tabs'), { subtree: true, attributes: true, attributeFilter: ['class'] });
  document.getElementById('drawerClose').addEventListener('click', function () { var ep = document.getElementById('panelBody-emoji'); if (ep && getComputedStyle(ep).display !== 'none' && window.gengoEmojiClose) { gengoEmojiClose(); return; } var a = Array.prototype.filter.call(document.querySelectorAll('.panel-head.active'), function (h) { return getComputedStyle(h).display !== 'none'; })[0]; if (a) a.click(); });
  document.getElementById('drawerWide').addEventListener('click', function () {
    var w = document.body.classList.toggle('drawer-wide'); this.textContent = w ? '↔ 狭く' : '↔ 広げる'; refit();
  });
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
