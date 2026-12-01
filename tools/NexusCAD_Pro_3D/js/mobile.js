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

    /* DEMO：既存の「デモをリセット」と同じ動作
       （loadDemoAssembly がシーンを消してからデモを読み込む） */
    if (demoBtn) {
      demoBtn.addEventListener("click", function () {
        var b = document.getElementById("btn-demo-reset");
        if (b) b.click();
      });
    }

    /* 🗑️：既存の「新規シーン」と同じ動作（シーンを空にする。デモは読み込まない） */
    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        var b = document.getElementById("btn-new");
        if (b) b.click();
      });
    }

    /* モバイルレイアウト適用後、3D表示のサイズを合わせ直す */
    if (window.matchMedia && window.matchMedia("(max-width: 768px)").matches) {
      window.addEventListener("load", function () {
        setTimeout(function () { window.dispatchEvent(new Event("resize")); }, 50);
      });
    }
  })();
