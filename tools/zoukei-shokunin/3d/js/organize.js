/* 整理・表示（3D側）
   スタイル選択／フォグ（距離で霞む表示）／タグ付け（分類・整理）／
   レポート生成／写真を重ねて位置を合わせる補助。 */
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function toast(m, e) { if (typeof showToast === "function") showToast(m, !!e); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function bodies() {
    return (typeof getTopLevelBodies === "function" ? getTopLevelBodies() : []);
  }
  function history() { if (typeof saveHistorySnapshot === "function") saveHistorySnapshot(); }
  var panel = null, photoEl = null;
  var fogState = { on: false, strength: 40, color: "#aebfd4" };
  var styleState = { name: "standard", savedColors: null };
  try {
    var saved = JSON.parse(localStorage.getItem("oekaki-basic-view") || "null");
    if (saved && saved.fog) fogState = Object.assign(fogState, saved.fog);
    if (saved && saved.style) styleState.name = saved.style;
  } catch (_) {}
  function saveView() {
    try {
      localStorage.setItem("oekaki-basic-view",
        JSON.stringify({ fog: fogState, style: styleState.name }));
    } catch (_) {}
  }

  /* ---------- フォグ ---------- */
  function applyFog() {
    if (typeof scene === "undefined") return;
    var had = !!scene.fog;
    if (!fogState.on) {
      scene.fog = null;
    } else {
      var dist = (typeof activeCamera !== "undefined" && typeof orbit !== "undefined")
        ? activeCamera.position.distanceTo(orbit.target) : 150;
      var near = Math.max(1, dist * (1.6 - fogState.strength / 100));
      var far = Math.max(near + 10, dist * (4.5 - fogState.strength / 28));
      // Fogクラスは同梱バンドルに含まれていないため、描画側が読む形のオブジェクトで渡す
      scene.fog = { isFog: true, name: "", color: new Color(fogState.color), near: near, far: far };
    }
    if (had !== !!scene.fog) {
      scene.traverse(function (o) {
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material])
          .forEach(function (m) { m.needsUpdate = true; });
      });
    }
    saveView();
  }

  /* ---------- スタイル ---------- */
  var STYLES = [
    { key: "standard", label: "標準（面＋辺）", display: "shaded-edges", bg: null },
    { key: "face", label: "面のみ", display: "shaded", bg: null },
    { key: "wire", label: "線だけ", display: "wireframe", bg: null },
    { key: "xray", label: "透過（X線）", display: "xray", bg: null },
    { key: "white", label: "白背景", display: "shaded-edges", bg: "#eef2f7" },
    { key: "blueprint", label: "青焼き風", display: "wireframe", bg: "#173a6b" },
    { key: "mono", label: "モノクロ", display: "shaded-edges", bg: null, mono: true },
    { key: "pastel", label: "明るい背景", display: "shaded", bg: "#f6ead9" }
  ];
  function applyStyle(key) {
    var st = STYLES.find(function (s) { return s.key === key; }) || STYLES[0];
    /* モノクロ前の色を戻す */
    if (styleState.savedColors) {
      Object.keys(styleState.savedColors).forEach(function (id) {
        var n = typeof findNodeById === "function" ? findNodeById(id) : null;
        if (n && n.mesh.material.color) n.mesh.material.color.set(styleState.savedColors[id]);
      });
      styleState.savedColors = null;
    }
    if (typeof setDisplayStyle === "function") setDisplayStyle(st.display);
    if (typeof scene !== "undefined" && typeof Color === "function") {
      var themeBg = "#0f1218";
      try {
        var t = JSON.parse(localStorage.getItem("oekaki-theme-v1") || "null");
        if (t && t.colors && t.colors.grid) themeBg = t.colors.grid;
        else if (t && t.mode === "light") themeBg = "#e8eef6";
      } catch (_) {}
      scene.background = new Color(st.bg || themeBg);
    }
    if (st.mono) {
      styleState.savedColors = {};
      bodies().forEach(function (n) {
        if (n.mesh.material.color) {
          styleState.savedColors[n.id] = "#" + n.mesh.material.color.getHexString();
          n.mesh.material.color.set("#9ca3af");
        }
      });
    }
    styleState.name = st.key;
    saveView();
    if (panel) {
      panel.querySelectorAll("[data-style-key]").forEach(function (b) {
        b.style.background = b.dataset.styleKey === st.key ? "#2563eb" : "#1e293b";
        b.style.color = "#fff";
      });
    }
    toast("スタイル：「" + st.label + "」にしました");
  }

  /* ---------- タグ（分類・整理） ---------- */
  function tagCounts() {
    var counts = {};
    bodies().forEach(function (n) {
      var t = n.group || "";
      counts[t] = (counts[t] || 0) + 1;
    });
    return counts;
  }
  function ensureGroup(name) {
    if (typeof nxGroups !== "undefined" && Array.isArray(nxGroups) &&
        !nxGroups.some(function (g) { return g.name === name; })) {
      nxGroups.push({ name: name, color: "#3b82f6", visible: true, locked: false });
      if (typeof nxSaveGroups === "function") nxSaveGroups();
    }
  }
  function assignTag(name) {
    var sel = bodies().filter(function (n) { return selectedIds.indexOf(n.id) >= 0; });
    if (!sel.length) { toast("タグを付ける立体を選んでください", true); return; }
    history();
    if (name) ensureGroup(name);
    sel.forEach(function (n) { n.group = name || ""; });
    history();
    if (typeof updateOutlinerUI === "function") updateOutlinerUI();
    toast(sel.length + "件に" + (name ? "タグ「" + name + "」を付けました" : "のタグを外しました"));
    renderTags();
  }
  function renderTags() {
    var box = panel && panel.querySelector("#org-tags");
    if (!box) return;
    var counts = tagCounts();
    var names = Object.keys(counts).filter(function (k) { return k !== ""; }).sort();
    if (!names.length) {
      box.innerHTML = "<div style='color:#94a3b8;font-size:12px'>タグはまだありません。立体を選んで名前を入れて「付ける」を押してください。</div>";
      return;
    }
    box.innerHTML = names.map(function (name) {
      var members = bodies().filter(function (n) { return n.group === name; });
      var anyVisible = members.some(function (n) { return n.visible !== false; });
      return "<div style='display:flex;gap:6px;align-items:center;margin:4px 0'>" +
        "<span style='flex:1;font-size:13px'>" + esc(name) + "（" + counts[name] + "件）</span>" +
        "<button type='button' data-tag-sel='" + esc(name) + "' style='" + btnCss() + "'>選ぶ</button>" +
        "<button type='button' data-tag-vis='" + esc(name) + "' style='" + btnCss() + "'>" +
        (anyVisible ? "隠す" : "出す") + "</button></div>";
    }).join("") +
      (counts[""] ? "<div style='color:#94a3b8;font-size:12px;margin-top:4px'>タグなし：" + counts[""] + "件</div>" : "");
    box.querySelectorAll("[data-tag-sel]").forEach(function (b) {
      b.addEventListener("click", function () {
        var ids = bodies().filter(function (n) { return n.group === b.dataset.tagSel; })
          .map(function (n) { return n.id; });
        selectNodes(ids);
        toast("タグ「" + b.dataset.tagSel + "」の" + ids.length + "件を選びました");
      });
    });
    box.querySelectorAll("[data-tag-vis]").forEach(function (b) {
      b.addEventListener("click", function () {
        var members = bodies().filter(function (n) { return n.group === b.dataset.tagVis; });
        var show = !members.some(function (n) { return n.visible !== false; });
        history();
        members.forEach(function (n) { n.visible = show; n.mesh.visible = show; });
        history();
        if (typeof updateOutlinerUI === "function") updateOutlinerUI();
        renderTags();
      });
    });
  }
  function btnCss() {
    return "padding:5px 12px;border-radius:999px;border:1px solid #46579f;background:#1e293b;" +
      "color:#e2e8f0;cursor:pointer;font-size:12px";
  }

  /* ---------- レポート生成 ---------- */
  function bodyVolume(node) {
    try {
      var geo = node.mesh.geometry;
      var pos = geo.attributes.position;
      var idx = geo.index ? geo.index.array : null;
      var vol = 0;
      node.mesh.updateMatrixWorld(true);
      var m = node.mesh.matrixWorld;
      function pt(i) {
        return new Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(m);
      }
      var count = idx ? idx.length : pos.count;
      for (var i = 0; i + 2 < count; i += 3) {
        var a = pt(idx ? idx[i] : i), b = pt(idx ? idx[i + 1] : i + 1), c = pt(idx ? idx[i + 2] : i + 2);
        vol += a.dot(new Vector3().crossVectors(b, c)) / 6;
      }
      return Math.abs(vol);
    } catch (_) { return 0; }
  }
  function reportRows() {
    return bodies().map(function (n) {
      var box = new Box3().setFromObject(n.mesh);
      var size = box.getSize(new Vector3());
      var mat = (typeof MATERIALS !== "undefined" && MATERIALS[n.materialKey])
        ? MATERIALS[n.materialKey].label : (n.materialKey || "");
      return {
        name: n.name, tag: n.group || "（タグなし）",
        component: n.componentId ? "部品" : "",
        material: mat,
        size: [size.x, size.y, size.z],
        volumeCm3: bodyVolume(n) / 1000,
        color: "#" + n.mesh.material.color.getHexString()
      };
    });
  }
  function download(name, text, type) {
    var blob = new Blob([text], { type: type });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function reportText() {
    var rows = reportRows();
    var byTag = {};
    rows.forEach(function (r) {
      byTag[r.tag] = byTag[r.tag] || { count: 0, volume: 0 };
      byTag[r.tag].count++;
      byTag[r.tag].volume += r.volumeCm3;
    });
    var lines = [];
    lines.push("モデルレポート");
    lines.push("作成日時: " + new Date().toLocaleString("ja-JP"));
    lines.push("立体の数: " + rows.length);
    lines.push("");
    lines.push("■ タグ別まとめ");
    Object.keys(byTag).sort().forEach(function (tag) {
      lines.push(tag + ": " + byTag[tag].count + "件 / 体積合計 " +
        byTag[tag].volume.toFixed(2) + " cm3");
    });
    lines.push("");
    lines.push("■ 一覧（名前 / タグ / 部品 / 素材 / 寸法mm / 体積cm3 / 色）");
    rows.forEach(function (r) {
      lines.push([r.name, r.tag, r.component, r.material,
        r.size.map(function (v) { return Math.round(v * 10) / 10; }).join(" x "),
        r.volumeCm3.toFixed(2), r.color].join(" / "));
    });
    return lines.join("\n") + "\n";
  }
  function reportCsv() {
    var rows = reportRows();
    function q(s) { return '"' + String(s).replace(/"/g, '""') + '"'; }
    var lines = ["名前,タグ,部品,素材,幅mm,高さmm,奥行きmm,体積cm3,色"];
    rows.forEach(function (r) {
      lines.push([q(r.name), q(r.tag), q(r.component), q(r.material),
        r.size[0].toFixed(1), r.size[1].toFixed(1), r.size[2].toFixed(1),
        r.volumeCm3.toFixed(2), r.color].join(","));
    });
    return "\ufeff" + lines.join("\n") + "\n";
  }
  function showReport() {
    var rows = reportRows();
    if (!rows.length) { toast("立体がありません", true); return; }
    var box = panel && panel.querySelector("#org-report");
    if (!box) return;
    var byTag = {};
    rows.forEach(function (r) { byTag[r.tag] = (byTag[r.tag] || 0) + 1; });
    box.innerHTML = "<div style='font-size:13px;line-height:1.7'>立体 " + rows.length + "件" +
      Object.keys(byTag).sort().map(function (t) {
        return "<br>・" + esc(t) + "：" + byTag[t] + "件";
      }).join("") + "</div>";
    box.style.display = "";
  }

  /* ---------- 写真を重ねる（位置合わせ補助） ---------- */
  function setPhoto(file) {
    var cont = $("viewport-container");
    if (!cont || !file) return;
    if (!photoEl) {
      photoEl = document.createElement("img");
      photoEl.id = "org-photo-overlay";
      photoEl.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;" +
        "pointer-events:none;z-index:5;opacity:.45";
      cont.appendChild(photoEl);
    }
    var url = URL.createObjectURL(file);
    photoEl.onload = function () { URL.revokeObjectURL(url); };
    photoEl.src = url;
    photoEl.style.display = "";
    toast("写真を重ねました。透明度を調整し、Alt+左ドラッグで視点を回して合わせて使ってください");
  }
  function clearPhoto() {
    if (photoEl) { photoEl.remove(); photoEl = null; }
    toast("重ねた写真を外しました");
  }

  /* ---------- パネル ---------- */
  function buildPanel() {
    if (panel) return panel;
    var cont = $("viewport-container");
    panel = document.createElement("div");
    panel.id = "organize-panel";
    panel.style.cssText = "position:absolute;top:52px;right:14px;z-index:65;width:300px;max-height:82%;" +
      "overflow-y:auto;background:rgba(11,16,32,.97);color:#e8eeff;border:1px solid #46579f;" +
      "border-radius:14px;padding:14px 16px;box-shadow:0 10px 34px rgba(0,0,0,.55);display:none";
    panel.innerHTML =
      "<div style='display:flex;justify-content:space-between;align-items:center'>" +
      "<b style='font-size:15px'>整理・表示</b>" +
      "<button type='button' id='org-close' style='" + btnCss() + "'>閉じる</button></div>" +

      "<div style='margin-top:12px;font-weight:700;color:#93c5fd'>スタイル</div>" +
      "<div style='display:flex;flex-wrap:wrap;gap:6px;margin-top:6px'>" +
      STYLES.map(function (s) {
        return "<button type='button' data-style-key='" + s.key + "' style='" + btnCss() + "'>" +
          esc(s.label) + "</button>";
      }).join("") + "</div>" +
      "<div style='display:flex;gap:6px;margin-top:8px'>" +
      "<button type='button' id='org-grid' style='" + btnCss() + "'>グリッド表示／非表示</button>" +
      "<button type='button' id='org-axes' style='" + btnCss() + "'>軸表示／非表示</button></div>" +

      "<div style='margin-top:14px;font-weight:700;color:#93c5fd'>フォグ（距離で霞む）</div>" +
      "<label style='display:flex;gap:8px;align-items:center;margin-top:6px;font-size:13px'>" +
      "<input type='checkbox' id='org-fog-on'> フォグを使う</label>" +
      "<label style='display:block;margin-top:6px;font-size:13px'>強さ " +
      "<input type='range' id='org-fog-strength' min='5' max='95' step='1' style='width:170px;vertical-align:middle'></label>" +
      "<label style='display:block;margin-top:6px;font-size:13px'>霞の色 " +
      "<input type='color' id='org-fog-color' style='width:44px;height:26px;padding:0;border:0;background:transparent;vertical-align:middle'></label>" +

      "<div style='margin-top:14px;font-weight:700;color:#93c5fd'>タグ付け（分類・整理）</div>" +
      "<div style='display:flex;gap:6px;margin-top:6px'>" +
      "<input type='text' id='org-tag-name' placeholder='タグ名（例 壁・家具）' " +
      "style='flex:1;padding:6px 8px;border-radius:7px;border:1px solid #46579f;background:#0b1020;color:#fff'>" +
      "<button type='button' id='org-tag-assign' style='" + btnCss() + "'>選んだ物に付ける</button></div>" +
      "<div style='display:flex;gap:6px;margin-top:6px'>" +
      "<button type='button' id='org-tag-clear' style='" + btnCss() + "'>タグを外す</button>" +
      "<button type='button' id='org-group' style='" + btnCss() + "'>グループ化 (Shift+G)</button>" +
      "<button type='button' id='org-component' style='" + btnCss() + "'>部品にする (G)</button></div>" +
      "<div id='org-tags' style='margin-top:6px'></div>" +

      "<div style='margin-top:14px;font-weight:700;color:#93c5fd'>レポート生成</div>" +
      "<div style='display:flex;gap:6px;margin-top:6px;flex-wrap:wrap'>" +
      "<button type='button' id='org-report-show' style='" + btnCss() + "'>まとめを見る</button>" +
      "<button type='button' id='org-report-txt' style='" + btnCss() + "'>テキスト保存</button>" +
      "<button type='button' id='org-report-csv' style='" + btnCss() + "'>CSV保存</button></div>" +
      "<div id='org-report' style='display:none;margin-top:6px'></div>" +

      "<div style='margin-top:14px;font-weight:700;color:#93c5fd'>写真を重ねる</div>" +
      "<div style='font-size:12px;color:#94a3b8;line-height:1.6'>現場写真を半透明で重ね、視点を手で合わせて位置の目安にします（自動のカメラ校正はしません）。</div>" +
      "<div style='display:flex;gap:6px;margin-top:6px;align-items:center;flex-wrap:wrap'>" +
      "<label style='" + btnCss() + ";display:inline-block'>写真を選ぶ" +
      "<input type='file' id='org-photo-file' accept='image/*' style='display:none'></label>" +
      "<button type='button' id='org-photo-clear' style='" + btnCss() + "'>写真を外す</button></div>" +
      "<label style='display:block;margin-top:6px;font-size:13px'>透明度 " +
      "<input type='range' id='org-photo-opacity' min='5' max='90' value='45' style='width:170px;vertical-align:middle'></label>";
    cont.appendChild(panel);
    panel.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    panel.querySelector("#org-close").addEventListener("click", function () { panel.style.display = "none"; });
    panel.querySelectorAll("[data-style-key]").forEach(function (b) {
      b.addEventListener("click", function () { applyStyle(b.dataset.styleKey); });
    });
    panel.querySelector("#org-grid").addEventListener("click", function () {
      if (typeof gridMajor !== "undefined") {
        gridMajor.visible = !gridMajor.visible;
        toast(gridMajor.visible ? "グリッドを表示しました" : "グリッドを消しました");
      }
    });
    panel.querySelector("#org-axes").addEventListener("click", function () {
      var axes = null;
      scene.traverse(function (o) { if (o.type === "AxesHelper" && !axes) axes = o; });
      if (axes) {
        axes.visible = !axes.visible;
        toast(axes.visible ? "軸を表示しました（赤X・緑Y・青Z）" : "軸を消しました");
      }
    });
    var fogOn = panel.querySelector("#org-fog-on");
    var fogStrength = panel.querySelector("#org-fog-strength");
    var fogColor = panel.querySelector("#org-fog-color");
    fogOn.checked = fogState.on;
    fogStrength.value = fogState.strength;
    fogColor.value = fogState.color;
    fogOn.addEventListener("change", function () { fogState.on = fogOn.checked; applyFog(); });
    fogStrength.addEventListener("input", function () {
      fogState.strength = parseFloat(fogStrength.value) || 40; applyFog();
    });
    fogColor.addEventListener("input", function () { fogState.color = fogColor.value; applyFog(); });
    panel.querySelector("#org-tag-assign").addEventListener("click", function () {
      var name = panel.querySelector("#org-tag-name").value.trim();
      if (!name) { toast("タグ名を入れてください", true); return; }
      assignTag(name);
    });
    panel.querySelector("#org-tag-name").addEventListener("keydown", function (e) {
      e.stopPropagation();
      if (e.key === "Enter") panel.querySelector("#org-tag-assign").click();
    });
    panel.querySelector("#org-tag-clear").addEventListener("click", function () { assignTag(""); });
    panel.querySelector("#org-group").addEventListener("click", function () {
      var b = $("btn128-group"); if (b) b.click();
      setTimeout(renderTags, 600);
    });
    panel.querySelector("#org-component").addEventListener("click", function () {
      var b = $("btn132-component"); if (b) b.click();
    });
    panel.querySelector("#org-report-show").addEventListener("click", showReport);
    panel.querySelector("#org-report-txt").addEventListener("click", function () {
      download("model-report.txt", reportText(), "text/plain;charset=utf-8");
      toast("レポート（テキスト）を保存しました");
    });
    panel.querySelector("#org-report-csv").addEventListener("click", function () {
      download("model-report.csv", reportCsv(), "text/csv;charset=utf-8");
      toast("レポート（CSV）を保存しました");
    });
    panel.querySelector("#org-photo-file").addEventListener("change", function (e) {
      if (e.target.files && e.target.files[0]) setPhoto(e.target.files[0]);
    });
    panel.querySelector("#org-photo-clear").addEventListener("click", clearPhoto);
    panel.querySelector("#org-photo-opacity").addEventListener("input", function (e) {
      if (photoEl) photoEl.style.opacity = String(parseFloat(e.target.value) / 100);
    });
    return panel;
  }
  function openPanel() {
    buildPanel();
    panel.style.display = panel.style.display === "none" ? "" : "none";
    if (panel.style.display !== "none") {
      renderTags();
      panel.querySelectorAll("[data-style-key]").forEach(function (b) {
        b.style.background = b.dataset.styleKey === styleState.name ? "#2563eb" : "#1e293b";
      });
    }
  }
  function init() {
    buildPanel();
    if (fogState.on) applyFog();
    /* Ver.20270101.1.45：起動時は保存スタイル（面＋辺等）を復元せず、単なるシェーディングで出す */
    styleState.name = "face";
    /* カメラ距離が変わっても霞み具合を保つ */
    setInterval(function () { if (fogState.on) applyFog(); }, 1500);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.__organize = {
    open: openPanel,
    applyStyle: applyStyle,
    applyFog: applyFog,
    fog: function () { return Object.assign({}, fogState); },
    setFog: function (on, strength, color) {
      if (on != null) fogState.on = !!on;
      if (strength != null) fogState.strength = strength;
      if (color) fogState.color = color;
      applyFog();
      return Object.assign({}, fogState);
    },
    assignTag: assignTag,
    reportText: reportText,
    reportCsv: reportCsv,
    clearPhoto: clearPhoto
  };
})();
