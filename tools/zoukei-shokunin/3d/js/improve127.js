/* 造形職人 Ver.20261229.1.27 改善（3D側）
   7) 2D⇔3D localStorage ワンクリック連携（送る/受け取る）
   8) 自己診断（保存→再読込ラウンドトリップ等）
   ※自動保存2世代は app.js 本体側で実装 */
(function () {
  "use strict";
  var KEY_TO_3D = "oekaki_cad_exchange_2d_to_3d";
  var KEY_TO_2D = "oekaki_cad_exchange_3d_to_2d";
  function $(id) { return document.getElementById(id); }
  function toast(msg) {
    if (typeof window.showToast === "function") { try { window.showToast(msg); return; } catch (e) {} }
    var el = document.createElement("div");
    el.textContent = msg;
    el.style.cssText = "position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:100000;background:rgba(10,17,71,.95);color:#eaf0ff;padding:10px 16px;border-radius:10px;font-size:14px;box-shadow:0 4px 16px rgba(0,0,0,.5);max-width:92vw;text-align:center";
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 3600);
  }

  /* ---------- 7) 2Dへ送る（選択中の平らな形状の輪郭） ---------- */
  function sendTo2D() {
    try {
      if (typeof selectedIds === "undefined" || selectedIds.length !== 1) {
        toast("型紙展開の結果（平らな形）を1つ選択してください"); return;
      }
      var target = findNodeById(selectedIds[0]);
      if (!target) return;
      var geo = target.mesh.geometry;
      geo.computeBoundingBox();
      var bb = geo.boundingBox;
      if (!bb || bb.max.y - bb.min.y > 0.5) { toast("平らな形状（型紙展開の結果など）を選択してください"); return; }
      var obj = nxBuildSeleneExchange(geo, target.name);
      if (!obj) { toast("輪郭を取り出せませんでした"); return; }
      localStorage.setItem(KEY_TO_2D, JSON.stringify({ savedAt: Date.now(), data: obj }));
      location.href = "../2d/zoukei-2d.html?from3d=1";
    } catch (e) { toast("2Dへ送れませんでした: " + e.message); }
  }

  /* ---------- 7) 2Dから受け取る ---------- */
  function receiveFrom2D() {
    if (!/[?&]from2d=1/.test(location.search)) return;
    /* 本体の初期化（自動保存復元／デモ読込）が終わってから取り込む */
    setTimeout(function () {
      try {
        var raw = localStorage.getItem(KEY_TO_3D);
        if (!raw) return;
        var obj = JSON.parse(raw);
        var data = obj && obj.data ? obj.data : obj;
        if (!window.confirm("2Dから送られた輪郭を取り込みますか？")) return;
        nxImportSeleneExchange(data, "2Dから連携.json");
      } catch (e) { toast("2Dからの取り込みに失敗しました: " + e.message); }
    }, 1200);
  }

  /* ---------- 8) 自己診断 ---------- */
  function selfCheck() {
    var lines = [];
    function ok(name, fn) {
      try { var r = fn(); lines.push((r ? "✅ " : "❌ ") + name + (typeof r === "string" ? "（" + r + "）" : "")); }
      catch (e) { lines.push("❌ " + name + "（" + e.message + "）"); }
    }
    ok("立体データ", function () {
      return (typeof nodes !== "undefined" ? nodes.length : 0) + "部品";
    });
    ok("シーン保存→読み戻し（JSON往復）", function () {
      var s = JSON.stringify({ version: "2.0", nodes: serializeScene() });
      var back = JSON.parse(s);
      return Array.isArray(back.nodes) ? back.nodes.length + "部品" : false;
    });
    ok("自動保存（2世代）", function () {
      var a = localStorage.getItem("selene_3d_autosave_v1");
      var b = localStorage.getItem("selene_3d_autosave_v1_prev");
      return "現行" + (a ? Math.round(a.length / 1024) + "KB" : "なし") + "／前世代" + (b ? Math.round(b.length / 1024) + "KB" : "なし");
    });
    ok("連携JSON輪郭の往復", function () {
      var shape = new Shape();
      shape.moveTo(0, 0); shape.lineTo(40, 0); shape.lineTo(40, 30); shape.lineTo(0, 30); shape.closePath();
      var g = new ShapeGeometry(shape); g.rotateX(Math.PI / 2);
      var obj = nxBuildSeleneExchange(g, "診断");
      return obj && obj.outlines.length >= 1 ? "輪郭" + obj.outlines.length + "件" : false;
    });
    ok("STL/OBJ/JSON書き出し関数", function () {
      return typeof downloadBlob === "function";
    });
    ok("localStorage読み書き", function () {
      localStorage.setItem("oekaki_diag", "1");
      var v = localStorage.getItem("oekaki_diag"); localStorage.removeItem("oekaki_diag");
      return v === "1";
    });
    ok("全画面API", function () {
      return !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen) || "非対応ブラウザ";
    });
    var box = document.createElement("div");
    box.style.cssText = "position:fixed;inset:0;z-index:100001;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center";
    box.innerHTML = '<div style="background:#101830;color:#e8eeff;border:1px solid #46579f;border-radius:14px;padding:20px 22px;max-width:92vw;max-height:86vh;overflow:auto;font-size:15px;line-height:1.9">' +
      "<b>🩺 自己診断（3D）</b><br>" + lines.join("<br>") +
      '<br><button type="button" style="margin-top:12px;padding:8px 22px;border-radius:999px;border:1px solid #46579f;background:#1d2c56;color:#fff;cursor:pointer">閉じる</button></div>';
    box.querySelector("button").addEventListener("click", function () { box.remove(); });
    box.addEventListener("click", function (e) { if (e.target === box) box.remove(); });
    document.body.appendChild(box);
  }

  function init() {
    var send = $("btnSendTo2d"); if (send) send.addEventListener("click", sendTo2D);
    var diag = $("btnSelfCheck"); if (diag) diag.addEventListener("click", selfCheck);
    receiveFrom2D();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.__oekakiSelfCheck3d = selfCheck;
})();
