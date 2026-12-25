/* ライブラリ追加を上部メニューへ（Ver.20261218-43）
   以前は「機能」→「チェックと編集」パネルの中段にあり、
   階層が深くて見つけにくかった。上部メニューバーに
   「ライブラリ」を新設し（機能と実行の間）、実物の
   ライブラリ追加欄（入力欄・追加ボタン・numpy／pandas
   ボタン・状態表示・追加済み一覧）をそのまま移す。
   要素そのものを移すので、追加の仕組み・保存・次回起動時の
   入れ直しは従来どおり働く。元の場所には残さない
   （同じ機能が2か所にあると混乱するため）。
   Python用だが、全10モードで同じ場所・同じ名前で開ける
   （どのモードから追加してもPython側に入る）。 */
(function () {
  'use strict';
  var menusWrap = document.querySelector('.mb-menus');
  var libName = document.getElementById('libName');
  if (!menusWrap || !libName || document.getElementById('libMenu')) return;

  var wrap = document.createElement('div');
  wrap.className = 'mb-menu';
  wrap.id = 'libMenu';
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'mb-btn';
  btn.id = 'btnLibMenu';
  btn.textContent = 'ライブラリ';
  btn.title = 'Pythonの外部ライブラリ追加（numpy／pandasボタン、PyPI名の入力）を開きます';
  btn.setAttribute('aria-haspopup', 'true');
  btn.setAttribute('aria-expanded', 'false');
  var drop = document.createElement('div');
  drop.className = 'mb-drop';
  drop.setAttribute('role', 'menu');
  drop.setAttribute('aria-label', 'ライブラリ');
  drop.style.width = 'min(94vw, 470px)';

  var sec = document.createElement('div');
  sec.className = 'mb-section';
  sec.setAttribute('data-mb-keep', '1');
  var head = document.createElement('div');
  head.style.cssText = 'font-size:14px;font-weight:700;color:var(--text);margin:2px 2px 4px;';
  head.textContent = '📦 ライブラリ追加（Python用）';
  var note = document.createElement('p');
  note.className = 'note';
  note.style.margin = '0 2px 8px';
  note.textContent = 'numpy／pandasは専用ボタン、その他はPyPIの名前（例：jaconv）を入れて「追加」を押します。' +
    '入れたらコードに import 名前 と書いて使えます。同梱外のライブラリはネットから取得します。' +
    'どのモードから追加してもPython側に入ります。';
  sec.appendChild(head);
  sec.appendChild(note);
  /* 実物の追加欄の行と追加済み一覧を移す（イベントはそのまま） */
  var row = libName.parentElement;
  if (row) sec.appendChild(row);
  var list = document.getElementById('libList');
  if (list) sec.appendChild(list);
  drop.appendChild(sec);
  wrap.appendChild(btn);
  wrap.appendChild(drop);

  /* 並び：…機能／ライブラリ／実行／実行結果／辞典／ヘルプ */
  var anchor = null;
  Array.prototype.forEach.call(menusWrap.children, function (w) {
    if (anchor) return;
    var b = w.querySelector && w.querySelector('.mb-btn');
    var t = b ? b.textContent.trim() : '';
    if (t === '実行' || t === '辞典' || t === 'ヘルプ') anchor = w;
  });
  if (anchor) menusWrap.insertBefore(wrap, anchor);
  else menusWrap.appendChild(wrap);

  function close() {
    wrap.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
  }
  function open(focusInput) {
    Array.prototype.forEach.call(
      menusWrap.querySelectorAll('.mb-menu.open'), function (w) {
        if (w !== wrap) w.classList.remove('open');
      });
    wrap.classList.add('open');
    btn.setAttribute('aria-expanded', 'true');
    drop.style.marginLeft = '';
    var r = drop.getBoundingClientRect();
    var over = r.right - (window.innerWidth - 6);
    if (over > 0) drop.style.marginLeft = (-over) + 'px';
    if (focusInput) setTimeout(function () { libName.focus(); }, 30);
  }
  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    if (wrap.classList.contains('open')) close();
    else open(false);
  });
  btn.addEventListener('mouseenter', function () {
    if (menusWrap.querySelector('.mb-menu.open') &&
        !wrap.classList.contains('open')) open(false);
  });
  /* 別のメニューへマウスを移したら、こちらは閉じる */
  Array.prototype.forEach.call(menusWrap.querySelectorAll('.mb-btn'), function (b) {
    if (b === btn) return;
    b.addEventListener('mouseenter', function () {
      if (wrap.classList.contains('open')) close();
    });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('#libMenu')) close();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') close();
  });
  /* 入力欄でEnterを押したら「追加」と同じ */
  libName.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    var add = document.getElementById('btnLibAdd');
    if (add) add.click();
  });
  /* ブロック画面の「ライブラリ」メニューから開くとき用 */
  window.gengoOpenLibraryMenu = function () { open(true); };
})();
