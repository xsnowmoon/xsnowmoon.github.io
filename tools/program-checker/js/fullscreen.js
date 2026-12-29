/* 全画面ボタン（Ver.20261218-48：位置をエディタ／ブロックとも右端に統一）
   メニューバー（ブロック画面ではヘッダー）に「⛶ 全画面」ボタンを
   常時表示する。F11・表示メニューの「全画面」と同じ動作。
   webkit系の予備手段と、非対応ブラウザでのお知らせ付き。 */
(function () {
  'use strict';
  function fsElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }
  function notice(msg) {
    var t = document.getElementById('scToast');
    if (t) {
      t.textContent = msg; t.className = 'show';
      clearTimeout(t._tm); t._tm = setTimeout(function () { t.className = ''; }, 3200);
    } else {
      alert(msg);
    }
  }
  function toggleFullscreen() {
    if (fsElement()) {
      var ex = document.exitFullscreen || document.webkitExitFullscreen;
      if (ex) {
        var pr = ex.call(document);
        if (pr && pr.catch) pr.catch(function () { notice('全画面を解除できませんでした'); });
      }
      return;
    }
    var el = document.documentElement;
    var req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) {
      notice('このブラウザは全画面表示に対応していません');
      return;
    }
    try {
      var pr2 = req.call(el);
      if (pr2 && pr2.catch) pr2.catch(function () {
        notice('全画面にできませんでした（ブラウザが許可しませんでした）');
      });
    } catch (e) {
      notice('全画面にできませんでした（ブラウザが許可しませんでした）');
    }
  }
  window.gengoToggleFullscreen = toggleFullscreen;

  function makeButton() {
    if (document.getElementById('btnFullscreen')) return;
    /* 狭い画面ではメニュー行・言語モード行が画面外へはみ出して
       右側のボタン（全画面・設定・SQL以降のモード）が押せなくなるため、
       横スクロールで届くようにする */
    var st = document.createElement('style');
    st.textContent = '@media (max-width:899px){.mb-menus{overflow-x:auto;max-width:100%;scrollbar-width:none}' +
      '.mode-switch{overflow-x:auto;scrollbar-width:none}.mb-menus>*{flex:none}}';
    document.head.appendChild(st);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btnFullscreen';
    btn.textContent = '⛶ 全画面';
    btn.title = '画面全体に表示します（もう一度押すか Esc で戻ります）';
    btn.setAttribute('aria-pressed', 'false');
    btn.addEventListener('click', toggleFullscreen);

    var menus = document.querySelector('.mb-menus');
    if (menus) {
      /* エディタ画面もブロック画面と同じ「右端・Snow Moon表示の前」に置く */
      btn.className = 'mb-btn';
      btn.style.order = '4';
      btn.style.marginLeft = 'auto';
      var bar = document.querySelector('.titlebar');
      var ver = document.getElementById('appVersion');
      if (bar && ver && ver.parentNode === bar) {
        ver.style.marginLeft = '6px';
        bar.insertBefore(btn, ver);
      } else {
        menus.appendChild(btn);
      }
    } else {
      /* ブロック画面：ヘッダーの右端（Snow Moon表示の前） */
      var header = document.querySelector('header');
      if (!header) return;
      btn.className = 'btn';
      var brand = header.querySelector('.brandVer');
      if (brand) header.insertBefore(btn, brand);
      else header.appendChild(btn);
    }
    function sync() {
      var on = !!fsElement();
      btn.textContent = on ? '⛶ 全画面解除' : '⛶ 全画面';
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      /* 全画面の出入りで画面サイズが変わるので、再配置を促す */
      window.dispatchEvent(new Event('resize'));
    }
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', makeButton);
  } else {
    makeButton();
  }
})();
