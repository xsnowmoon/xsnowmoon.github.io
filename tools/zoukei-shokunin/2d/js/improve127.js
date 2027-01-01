/* 造形職人 Ver.20261229.1.27 改善
   1) スマホ初期表示の全体表示自動フィット
   2) スマホ簡易ツールバー（選択/線/四角/円/消す/戻す/全体）
   7) 2D⇔3D localStorage ワンクリック連携（送る/受け取る）
   8) 自己診断（保存→再読込ラウンドトリップ等） */
(function () {
  "use strict";
  var KEY_TO_3D = "oekaki_cad_exchange_2d_to_3d";
  var KEY_TO_2D = "oekaki_cad_exchange_3d_to_2d";
  function $(id) { return document.getElementById(id); }
  function toast(msg) {
    var el = document.createElement("div");
    el.textContent = msg;
    el.style.cssText = "position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:100000;background:rgba(10,17,71,.95);color:#eaf0ff;padding:10px 16px;border-radius:10px;font-size:14px;box-shadow:0 4px 16px rgba(0,0,0,.5);max-width:92vw;text-align:center";
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 3600);
  }

  /* ---------- 2) スマホ簡易ツールバー ---------- */
  function buildMobileTools() {
    var bar = $("mobileBar");
    if (!bar || $("mobileTools")) return;
    var row = document.createElement("div");
    row.id = "mobileTools";
    row.className = "mobile-tools";
    var defs = [
      { tool: "select", label: "👆選択" }, { tool: "line", label: "✏️線" },
      { tool: "rect", label: "⬜四角" }, { tool: "circle", label: "⭕円" },
      { act: "delete", label: "🗑消す" }, { act: "undo", label: "↩戻す" },
      { act: "fit", label: "🔍全体" }
    ];
    defs.forEach(function (d) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "mobile-tool-btn" + (d.tool === "select" ? " on" : "");
      b.textContent = d.label;
      if (d.tool) b.setAttribute("data-mtool", d.tool);
      b.addEventListener("click", function () {
        if (d.tool) {
          var t = document.querySelector('.tool-btn[data-tool="' + d.tool + '"]');
          if (t) t.click();
          row.querySelectorAll("[data-mtool]").forEach(function (x) { x.classList.toggle("on", x === b); });
        } else if (d.act === "delete") { var del = $("btnDeleteSelectedTool"); if (del) del.click(); }
        else if (d.act === "undo") { var u = $("btnUndo"); if (u) u.click(); }
        else if (d.act === "fit") { var f = $("btnZoomExtents"); if (f) f.click(); }
      });
      row.appendChild(b);
    });
    bar.appendChild(row);
  }

  /* ---------- 1) スマホ全体表示自動フィット ---------- */
  function autoFitMobile() {
    if (window.innerWidth > 768) return;
    var f = $("btnZoomExtents");
    if (!f) return;
    f.click();
    /* 注記文字まで収まるよう、中心を保ったまま少し引く */
    try {
      var v = window.CADState.view, c = $("cadCanvas");
      if (v && c) {
        var k = 0.78, cx = c.clientWidth / 2, cy = c.clientHeight / 2;
        v.panX = cx - (cx - v.panX) * k;
        v.panY = cy - (cy - v.panY) * k;
        v.scale *= k;
        window.dispatchEvent(new Event("resize"));
      }
    } catch (e) {}
  }

  /* ---------- 7) 3Dへ送る ---------- */
  function sendTo3D() {
    try {
      var s = window.CADState;
      var targets = (s.selectedIds && s.selectedIds.size > 0)
        ? s.entities.filter(function (e) { return s.selectedIds.has(e.id); }) : s.entities;
      var res = window.CADIO.buildSeleneExchange(targets);
      if (!res || !res.data.outlines.length) { toast("3Dへ送れる輪郭がありません（閉じた形を描いてください）"); return; }
      localStorage.setItem(KEY_TO_3D, JSON.stringify({ savedAt: Date.now(), data: res.data }));
      location.href = "../3d/zoukei-3d.html?from2d=1";
    } catch (e) { toast("3Dへ送れませんでした: " + e.message); }
  }

  /* ---------- 7) 3Dから受け取る ---------- */
  function receiveFrom3D() {
    if (!/[?&]from3d=1/.test(location.search)) return;
    try {
      var raw = localStorage.getItem(KEY_TO_3D.replace("2d_to_3d", "3d_to_2d")) || localStorage.getItem(KEY_TO_2D);
      if (!raw) return;
      var obj = JSON.parse(raw);
      var data = obj && obj.data ? obj.data : obj;
      if (!window.confirm("3Dから送られた輪郭を取り込みますか？")) return;
      var res = window.CADIO.parseSeleneExchangeJson(data);
      if (res.entities.length > 0) {
        if (window.saveHistory) window.saveHistory();
        window.CADState.entities.push.apply(window.CADState.entities, res.entities);
        window.CADState.selectedIds.clear();
        res.entities.forEach(function (e) { if (e.id) window.CADState.selectedIds.add(e.id); });
        var f = $("btnZoomExtents"); if (f) f.click();
        toast("3Dから輪郭を " + res.entities.length + " 件取り込みました");
      } else toast("取り込める輪郭がありませんでした");
    } catch (e) { toast("3Dからの取り込みに失敗しました: " + e.message); }
  }

  /* ---------- 8) 自己診断 ---------- */
  function selfCheck() {
    var lines = [];
    function ok(name, fn) {
      try { var r = fn(); lines.push((r ? "✅ " : "❌ ") + name + (typeof r === "string" ? "（" + r + "）" : "")); }
      catch (e) { lines.push("❌ " + name + "（" + e.message + "）"); }
    }
    ok("図形データ", function () { return window.CADState.entities.length + "件"; });
    ok("連携JSON書き出し→読み戻し", function () {
      var sample = [{ id: "diag1", type: "rect", layerId: "0", x: 0, y: 0, w: 40, h: 30 }];
      var res = window.CADIO.buildSeleneExchange(sample);
      if (!res.data.outlines.length) return false;
      var back = window.CADIO.parseSeleneExchangeJson(JSON.parse(JSON.stringify(res.data)));
      return back.entities.length >= 1 ? "輪郭" + res.data.outlines.length + "件→図形" + back.entities.length + "件" : false;
    });
    ok("JSON保存形式の往復", function () {
      var s = JSON.stringify({ entities: window.CADState.entities.slice(0, 5) });
      return JSON.parse(s).entities.length + "件";
    });
    ok("DXF/SVG/PNG書き出し関数", function () {
      return !!(window.CADIO.exportDxf && window.CADIO.exportSvg && window.CADIO.exportPng);
    });
    ok("localStorage読み書き", function () {
      localStorage.setItem("oekaki_diag", "1");
      var v = localStorage.getItem("oekaki_diag"); localStorage.removeItem("oekaki_diag");
      return v === "1";
    });
    ok("全画面API", function () {
      return !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen) || "非対応ブラウザ";
    });
    ok("ロゴ画像（WebP共通参照）", function () {
      var img = new Image(); img.src = "../snow-moon-logo.webp";
      return "読み込み開始";
    });
    var box = document.createElement("div");
    box.style.cssText = "position:fixed;inset:0;z-index:100001;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center";
    box.innerHTML = '<div style="background:#101830;color:#e8eeff;border:1px solid #46579f;border-radius:14px;padding:20px 22px;max-width:92vw;max-height:86vh;overflow:auto;font-size:15px;line-height:1.9">' +
      "<b>🩺 自己診断（2D）</b><br>" + lines.join("<br>") +
      '<br><button type="button" style="margin-top:12px;padding:8px 22px;border-radius:999px;border:1px solid #46579f;background:#1d2c56;color:#fff;cursor:pointer">閉じる</button></div>';
    box.querySelector("button").addEventListener("click", function () { box.remove(); });
    box.addEventListener("click", function (e) { if (e.target === box) box.remove(); });
    document.body.appendChild(box);
  }

  function init() {
    buildMobileTools();
    var send = $("btnSendTo3d"); if (send) send.addEventListener("click", sendTo3D);
    var diag = $("btnSelfCheck"); if (diag) diag.addEventListener("click", selfCheck);
    receiveFrom3D();
    /* サンプル図面の読み込み後に全体表示へ合わせる */
    setTimeout(autoFitMobile, 600);
    setTimeout(autoFitMobile, 1600);
    window.addEventListener("orientationchange", function () { setTimeout(autoFitMobile, 400); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.__oekakiSelfCheck2d = selfCheck;
})();
