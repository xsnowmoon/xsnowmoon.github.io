  /* スマホ専用バーの接続処理（既存ボタンのクリックをそのまま呼ぶだけ） */
  (function () {
    var fileInput = document.getElementById("file-input");
    var mobileInput = document.getElementById("mobile-file-input");
    var openBtn = document.getElementById("mobile-btn-open");
    var demoBtn = document.getElementById("mobile-btn-demo");
    var clearBtn = document.getElementById("mobile-btn-clear");

    /* 📁：複数ファイル対応の入力を開き、選ばれたファイルを1つずつ
       既存の #file-input の change 処理へ渡して順に取り込む */
    if (openBtn && mobileInput && fileInput) {
      openBtn.addEventListener("click", function () { mobileInput.click(); });
      mobileInput.addEventListener("change", function () {
        var files = Array.prototype.slice.call(mobileInput.files || []);
        mobileInput.value = "";
        if (!files.length) return;
        var ok = false;
        try {
          files.forEach(function (f) {
            var dt = new DataTransfer();
            dt.items.add(f);
            fileInput.files = dt.files;
            fileInput.dispatchEvent(new Event("change", { bubbles: true }));
          });
          ok = true;
        } catch (err) { ok = false; }
        if (!ok) fileInput.click(); /* 古い環境では通常の単一選択にフォールバック */
      });
    }

    /* シェーディング表示にして、モデルを画面中央に合わせる
       （縦長画面では横方向が狭いので、少し引いて全体を収める） */
    function shadeAndCenter() {
      if (typeof setDisplayStyle === "function") setDisplayStyle("shaded");
      if (typeof fitAllToView === "function") fitAllToView();
      var c = document.getElementById("viewport-container");
      if (c && window.activeCamera && window.orbit) {
        var a = c.clientWidth / Math.max(1, c.clientHeight);
        if (a < 1) {
          var off = activeCamera.position.clone().sub(orbit.target);
          off.multiplyScalar(Math.min(1.9, 0.92 / Math.max(a, 0.45)));
          activeCamera.position.copy(orbit.target).add(off);
          orbit.update();
        }
      }
    }

    /* DEMO：学習デモパネルは開かず、初期デモを直接中央表示 */
    if (demoBtn) {
      demoBtn.addEventListener("click", function () {
        if (typeof loadDemoAssembly === "function") {
          loadDemoAssembly();
          shadeAndCenter();
        }
      });
    }

    /* 🗑️：既存の「新規シーン」と同じ動作（シーンを空にする。デモは読み込まない） */
    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        var b = document.getElementById("btn-new");
        if (b) b.click();
      });
    }

    /* 起動時：モバイルレイアウト適用後にサイズを合わせ直し、
       シェーディング表示で初期モデルを画面中央に置く
       （app.js の window.onload でデモ／自動保存が読み込まれた後） */
    if (window.matchMedia && window.matchMedia("(max-width: 768px)").matches) {
      window.addEventListener("load", function () {
        setTimeout(function () {
          window.dispatchEvent(new Event("resize"));
          shadeAndCenter();
        }, 120);
      });
    }
  })();
