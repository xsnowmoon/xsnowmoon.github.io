(function () {
  'use strict';
  /* リボンの開閉状態を保存するキー（-04 の折りたたみパネル用 pychecker_panels とは別キーにします）。
     保存するのは「開いているタブの名前」だけで、全部閉じているときは空文字です。
     保存が無いときの初期状態は「全部閉じ」で、エディタ（作業スペース）を最優先します */
  var RIBBON_KEY = 'pychecker_ribbon';
  var NAMES = ['gen', 'edit', 'run', 'api'];
  // 役割：保存済みの「開いているタブ」を読みます（壊れていたら全部閉じにします）。
  function loadOpen() {
    try {
      var v = localStorage.getItem(RIBBON_KEY);
      return NAMES.indexOf(v) >= 0 ? v : '';
    } catch (e) { return ''; }
  }
  // 役割：開いているタブの名前をブラウザへ保存します（保存できない環境でも開閉自体は有効です）。
  function saveOpen(name) {
    try { localStorage.setItem(RIBBON_KEY, name); } catch (e) {}
  }
  var openName = loadOpen();
  var heads = {};
  document.querySelectorAll('[data-panel-head]').forEach(function (head) {
    heads[head.getAttribute('data-panel-head')] = head;
  });
  // 役割：openName の状態を画面へ反映します（帯に開くのは常に1つだけです）。
  function apply() {
    NAMES.forEach(function (name) {
      var body = document.getElementById('panelBody-' + name);
      var head = heads[name];
      var open = (name === openName);
      if (body) body.style.display = open ? '' : 'none';
      if (head) {
        head.setAttribute('aria-expanded', open ? 'true' : 'false');
        head.classList.toggle('active', open);
      }
    });
  }
  apply();
  NAMES.forEach(function (name) {
    var head = heads[name];
    if (!head) return;
    head.addEventListener('click', function () {
      /* 開いているタブをもう一度押したら閉じ、別のタブを押したらそちらへ切り替えます */
      openName = (openName === name) ? '' : name;
      apply();
      saveOpen(openName);
    });
  });
})();
