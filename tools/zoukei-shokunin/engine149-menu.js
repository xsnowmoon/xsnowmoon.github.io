/* 造形職人 Ver.20270102.1.49 追加エンジン
   置き場所は各画面の既存メニューの中だけ。
   2D・3D・B-Rep: 一番上のタブメニュー（デモ・設定・共有・ヘルプの並びの前）
   VecRas: 上部メニュー（設定・共有・ヘルプの並びの前）
   入口: 上のタブの並び
   スマホ: 上のバーの中
   メニューの外に浮かぶボタンは作らない。 */
(function () {
  "use strict";
  var inSub = /\/(2d|3d|brep|vecras)\//.test(location.pathname);
  var SRC = (inSub ? "../" : "") + "engine149.html?embed=1";
  function openEngine() {
    var old = document.getElementById("zoukei-engine149-modal");
    if (old) { old.remove(); return; }
    var wrap = document.createElement("div");
    wrap.id = "zoukei-engine149-modal";
    wrap.style.cssText = "position:fixed;inset:0;z-index:100020;background:rgba(4,8,24,.72);" +
      "display:flex;align-items:center;justify-content:center;padding:10px;box-sizing:border-box";
    var box = document.createElement("div");
    box.style.cssText = "width:min(1180px,100%);height:min(92vh,100%);display:flex;flex-direction:column;" +
      "background:#101830;border:1px solid #33477a;border-radius:14px;overflow:hidden;box-shadow:0 14px 44px rgba(0,0,0,.6)";
    var head = document.createElement("div");
    head.style.cssText = "display:flex;align-items:center;gap:8px;padding:9px 14px;background:#141f42;" +
      "color:#e8eeff;font-weight:700;font-size:15px;border-bottom:1px solid #2b3a63;flex:none";
    head.innerHTML = "<span>🧰 追加エンジン</span>" +
      "<span style='font-size:11.5px;color:#93a3c8;font-weight:400'>日本語文字・輪郭・メッシュ・計算・画像・詰め込み・描画</span>";
    var close = document.createElement("button");
    close.type = "button"; close.textContent = "閉じる";
    close.style.cssText = "margin-left:auto;border:1px solid #33477a;background:#182240;color:#cfdcff;" +
      "border-radius:8px;padding:6px 16px;cursor:pointer;font:inherit;font-size:13px;flex:none";
    close.onclick = function () { wrap.remove(); };
    head.appendChild(close);
    var frame = document.createElement("iframe");
    frame.src = SRC;
    frame.title = "追加エンジン";
    frame.style.cssText = "flex:1;width:100%;border:none;background:#0c1226;min-height:0";
    box.append(head, frame);
    wrap.appendChild(box);
    wrap.addEventListener("click", function (e) { if (e.target === wrap) wrap.remove(); });
    document.body.appendChild(wrap);
  }
  function makeBtn(id, label, title) {
    var b = document.createElement("button");
    b.type = "button"; b.id = id; b.textContent = label; b.title = title;
    b.addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation(); openEngine();
    });
    return b;
  }
  function place() {
    /* VecRas: 上部メニューの中（設定の前。設定・共有・ヘルプの並びは崩さない） */
    var settings = document.getElementById("menuSettings");
    if (settings && settings.parentNode) {
      var vb = document.getElementById("zoukei-engine149-btn");
      if (!vb) {
        vb = makeBtn("zoukei-engine149-btn", "追加エンジン",
          "日本語文字の立体化・輪郭・メッシュ・計算・画像・詰め込み・描画");
        settings.parentNode.insertBefore(vb, settings);
      } else if (vb.nextSibling !== settings || vb.parentNode !== settings.parentNode) {
        settings.parentNode.insertBefore(vb, settings);
      }
    } else {
      /* 2D・3D・B-Rep: 一番上のタブメニューの中
         （デモ・設定・共有・ヘルプの並びの前に入れる） */
      var tabs = document.querySelector(".ok-tabs");
      if (tabs) {
        var anchor = document.getElementById("ok-demo-tab");
        if (!anchor) {
          var bs = tabs.querySelectorAll("button");
          for (var i = 0; i < bs.length; i++) {
            var t = bs[i].textContent.trim();
            if (t === "設定" || t === "ヘルプ" || t.indexOf("共有") === 0 ||
                t.indexOf("📦") === 0) { anchor = bs[i]; break; }
          }
        }
        var tb = document.getElementById("zoukei-engine149-btn");
        if (!tb) {
          tb = makeBtn("zoukei-engine149-btn", "追加エンジン",
            "日本語文字の立体化・輪郭・メッシュ・計算・画像・詰め込み・描画");
          tb.className = "ok-tab";
          tb.setAttribute("data-tab", "engine149");
          if (anchor) tabs.insertBefore(tb, anchor); else tabs.appendChild(tb);
        } else if (tb.parentNode !== tabs || (anchor && tb.nextSibling !== anchor)) {
          if (anchor) tabs.insertBefore(tb, anchor); else tabs.appendChild(tb);
        }
      } else {
        /* 入口: 上のタブの並びの中 */
        var st = document.querySelector(".studioTabs");
        if (st && !document.getElementById("zoukei-engine149-btn")) {
          var eb = makeBtn("zoukei-engine149-btn", "追加エンジン",
            "日本語文字の立体化・輪郭・メッシュ・計算・画像・詰め込み・描画");
          eb.style.cssText = "color:#c4d1e0;border:1px solid #2c3c50;background:#111925;" +
            "border-radius:6px;padding:7px 14px;font-size:15px;font-weight:600;cursor:pointer;font:inherit";
          st.appendChild(eb);
        }
      }
    }
    /* スマホ: 上のバーの中（外に浮かせない） */
    var mob = document.querySelector(".mobile-actions, #mobile-actions, #ok141-mobile-actions");
    if (mob && !mob.querySelector(".zoukei-engine149-mobile")) {
      var mb = makeBtn("", "🧰", "追加エンジン");
      mb.removeAttribute("id");
      mb.className = "mobile-icon-btn zoukei-engine149-mobile";
      mb.setAttribute("aria-label", "追加エンジン");
      mob.appendChild(mb);
    }
  }
  var queued = false;
  function queue() {
    if (queued) return; queued = true;
    var run = function () { queued = false; place(); };
    if (window.requestAnimationFrame) window.requestAnimationFrame(run);
    else setTimeout(run, 50);
  }
  function init() {
    place();
    window.addEventListener("load", queue);
    if (window.MutationObserver && document.body) {
      new MutationObserver(queue).observe(document.body, { childList: true, subtree: true });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.__zoukeiEngine149 = { open: openEngine };
})();
