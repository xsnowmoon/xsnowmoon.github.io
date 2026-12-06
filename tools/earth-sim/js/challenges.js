// ============================================================
// 天体職人 — 科学実験チャレンジ（Ver.20261202-27 で追加）
// Ver.20261202-29: 問題ヘッダーに検証ステータス（p.verify）を表示する行を追加。
// 問題データは js/data_challenges.js（window.ES_CHALLENGES）。
// 流れ： ①問題・学習目標 → ②予想 → ③実験 → ④結果・解説 → ⑤考察
// 解説は「予想」と「実験した」の両方が終わるまで表示しない。
// 進み具合は localStorage（earthsim_challenges_v1）に保存する。
// ============================================================
(function () {
  "use strict";
  var LS_KEY = "earthsim_challenges_v1";
  var PROBLEMS = window.ES_CHALLENGES || [];
  if (!PROBLEMS.length) return;
  var byId = {};
  PROBLEMS.forEach(function (p) { byId[String(p.id)] = p; });

  // ---------- 保存データ ----------
  function loadState() {
    try {
      var s = JSON.parse(localStorage.getItem(LS_KEY) || "null");
      if (s && s.items) return s;
    } catch (e) { /* こわれていたら作り直す */ }
    return { cur: null, items: {} };
  }
  var state = loadState();
  function save() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) { /* 保存できない環境では何もしない */ }
  }
  function item(id) {
    var k = String(id);
    if (!state.items[k]) state.items[k] = { pred: null, exp: false, done: false, correct: false, memo: "" };
    return state.items[k];
  }

  // ---------- DOM ----------
  function $(id) { return document.getElementById(id); }
  var sec = $("secChallenge");
  if (!sec) return;
  var body = sec.querySelector(".secBody");

  body.innerHTML =
    '<p class="note">マニュアルにある「計算方法」を、実際の操作で確かめる問題集です。まず予想してから実験しましょう。解説は、予想と実験が終わるまで出てきません。</p>' +
    '<div class="row"><span class="val" id="chProgress" style="text-align:left;">挑戦 0 / 正解 0 / 完了 0（全' + PROBLEMS.length + '問）</span>' +
    '<button type="button" id="chReset">記録をリセット</button></div>' +
    '<div class="row"><label for="chField">分野</label><select id="chField"></select>' +
    '<label for="chDiff">難易度</label><select id="chDiff">' +
    '<option value="">すべて</option><option value="初級">初級</option><option value="中級">中級</option><option value="上級">上級</option></select></div>' +
    '<div class="row"><label for="chProblem">問題</label><select id="chProblem" style="flex:1; min-width:0;"></select></div>' +
    '<div id="chFlow"></div>';

  var selField = $("chField"), selDiff = $("chDiff"), selProblem = $("chProblem"), flow = $("chFlow");

  // 分野リスト（データの登場順）
  var fields = [];
  PROBLEMS.forEach(function (p) { if (fields.indexOf(p.field) < 0) fields.push(p.field); });
  selField.innerHTML = '<option value="">すべての分野</option>' + fields.map(function (f) {
    return '<option value="' + f + '">' + f + '</option>';
  }).join("");

  function filtered() {
    var f = selField.value, d = selDiff.value;
    return PROBLEMS.filter(function (p) {
      return (!f || p.field === f) && (!d || p.diff === d);
    });
  }
  function fillProblems(keepId) {
    var list = filtered();
    selProblem.innerHTML = list.map(function (p) {
      var it = state.items[String(p.id)];
      var mark = it && it.done ? "✅ " : (it && (it.pred != null || it.exp) ? "✏️ " : "");
      var no = typeof p.id === "number" ? "No." + ("00" + p.id).slice(-3) : String(p.id);
      return '<option value="' + p.id + '">' + mark + no + " " + escapeHtml(p.title) + "</option>";
    }).join("");
    if (keepId && byId[String(keepId)] && list.indexOf(byId[String(keepId)]) >= 0) selProblem.value = String(keepId);
    return list;
  }
  function escapeHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function progress() {
    var tried = 0, correct = 0, done = 0;
    PROBLEMS.forEach(function (p) {
      var it = state.items[String(p.id)];
      if (!it) return;
      if (it.pred != null || it.exp || it.done) tried++;
      if (it.correct) correct++;
      if (it.done) done++;
    });
    $("chProgress").textContent = "挑戦 " + tried + " / 正解 " + correct + " / 完了 " + done + "（全" + PROBLEMS.length + "問）";
  }

  // ---------- 条件セット（既存のコントロールを操作する） ----------
  function fire(el, type) {
    el.dispatchEvent(new Event(type, { bubbles: true }));
  }
  function waitFor(fn, timeoutMs) {
    return new Promise(function (resolve) {
      var t0 = Date.now();
      (function poll() {
        if (fn()) return resolve(true);
        if (Date.now() - t0 > timeoutMs) return resolve(false);
        setTimeout(poll, 120);
      })();
    });
  }
  function setVal(id, v) {
    var el = $(id); if (!el) return;
    el.value = String(v); fire(el, "input"); fire(el, "change");
  }
  function runAction(a) {
    switch (a.t) {
      case "open": {
        var s = $(a.id);
        if (s && s.classList.contains("closed")) {
          var t = s.querySelector(".secToggle"); if (t) t.click();
        }
        return Promise.resolve();
      }
      case "set": setVal(a.id, a.v); return Promise.resolve();
      case "check": {
        var c = $(a.id);
        if (c) { c.checked = !!a.v; fire(c, "input"); fire(c, "change"); }
        return Promise.resolve();
      }
      case "select": setVal(a.id, a.v); return Promise.resolve();
      case "click": {
        var b = $(a.id); if (!b) return Promise.resolve();
        return waitFor(function () { return !!b.onclick; }, 9000).then(function () { b.click(); });
      }
      case "metkm": {
        var m = $("metSize"); if (!m) return Promise.resolve();
        m.value = String(Math.round(100 * Math.log10(a.km / 0.01) / 4));
        fire(m, "input"); fire(m, "change");
        return Promise.resolve();
      }
      case "speed": {
        var btns = document.querySelectorAll(".spd");
        for (var i = 0; i < btns.length; i++) {
          if (Math.abs(parseFloat(btns[i].getAttribute("data-dps")) - a.dps) < 1e-9) { btns[i].click(); break; }
        }
        return Promise.resolve();
      }
      case "learn": {
        var lb = document.querySelector('.learnBtn[data-learn="' + a.v + '"]');
        if (lb) lb.click();
        return Promise.resolve();
      }
      case "focus": setVal("selFocus", a.v); return Promise.resolve();
      case "place": {
        setVal("selPlace", a.v);
        var g = $("btnPlaceGo"); if (g) g.click();
        return Promise.resolve();
      }
      case "flood": {
        return waitFor(function () { return typeof window.__setFloodLevel === "function"; }, 12000).then(function (ok) {
          if (ok) window.__setFloodLevel(a.m);
          else { var n = $("numDzSea"); if (n) { n.value = String(a.m); fire(n, "change"); } }
        });
      }
      case "date": {
        // Ver.20261202-37: set the date-jump inputs and jump.
        setVal("inJumpYear", a.y); setVal("inJumpMonth", a.m || 1); setVal("inJumpDay", a.d || 1);
        var jb = $("btnJumpDate");
        if (jb) return waitFor(function () { return !!jb.onclick; }, 9000).then(function () { jb.click(); });
        return Promise.resolve();
      }
      case "maglimit": setVal("selMagLimit", a.v); return Promise.resolve();
      case "quakehist": {
        return waitFor(function () {
          var sq = $("selQuake");
          return sq && sq.options.length > 0 && $("btnQuakePlay") && !!$("btnQuakePlay").onclick;
        }, 12000).then(function () {
          var sq = $("selQuake"); if (!sq) return;
          for (var i = 0; i < sq.options.length; i++) {
            if (sq.options[i].text.indexOf(a.match) >= 0) { sq.value = sq.options[i].value; break; }
          }
          fire(sq, "change");
          var bp = $("btnQuakePlay"); if (bp) bp.click();
        });
      }
    }
    return Promise.resolve();
  }
  function applySetup(p, btn) {
    if (!p.setup || !p.setup.length) return;
    var old = btn.textContent;
    btn.disabled = true; btn.textContent = "セット中…";
    var chain = Promise.resolve();
    p.setup.forEach(function (a) { chain = chain.then(function () { return runAction(a); }); });
    chain.then(function () {
      btn.disabled = false; btn.textContent = "✅ セットしました（もう一度押すと再セット）";
      setTimeout(function () { btn.textContent = old; }, 4000);
    });
  }

  // ---------- 問題の表示 ----------
  var curId = null;
  function render() {
    var p = byId[String(curId)];
    if (!p) { flow.innerHTML = '<p class="note">問題を選んでください。</p>'; return; }
    var it = item(p.id);
    var isChallenge = p.type === "チャレンジ" || !p.predict;
    var no = typeof p.id === "number" ? "No." + ("00" + p.id).slice(-3) : String(p.id);
    var h = "";
    h += "<h3>" + no + " " + escapeHtml(p.title) + "</h3>";
    h += '<p class="note">分野：' + escapeHtml(p.field) + "｜難易度：" + escapeHtml(p.diff) + "｜種別：" + escapeHtml(p.type) +
      (it.done ? "｜✅ 完了" : "") + "</p>";
    // 検証ステータス（Ver.20261202-29 の4段階品質検証で付与。根拠のあるものだけ表示）
    if (p.verify && p.verify.length) {
      h += '<p class="note">検証：' + p.verify.map(function (v) {
        return '<span style="color:#ffd97a;">✓ ' + escapeHtml(v) + "</span>";
      }).join("　") + "</p>";
    }

    // ① 問題・学習目標
    h += "<h3>① 問題・学習目標</h3>";
    h += '<p class="note" style="color:inherit;">' + escapeHtml(p.goal) + "</p>";

    // ② 予想
    if (!isChallenge) {
      h += "<h3>② 予想しよう</h3>";
      h += '<p class="note" style="color:inherit;">' + escapeHtml(p.predict.q) + "</p>";
      h += '<div class="row" style="flex-wrap:wrap;">';
      p.predict.choices.forEach(function (c, i) {
        h += '<button type="button" class="chChoice' + (it.pred === i ? " on" : "") + '" data-i="' + i + '">' +
          "ABCD"[i] + ". " + escapeHtml(c) + "</button>";
      });
      h += "</div>";
      h += '<p class="note">' + (it.pred == null ? "まず予想を選んでください。選ぶと実験に進めます。" : "予想は記録されました。実験のあとで答え合わせができます。") + "</p>";
    }

    // ③ 実験
    h += "<h3>③ 実験しよう</h3><ol style='margin:4px 0 8px 20px; padding:0;'>";
    p.steps.forEach(function (s) { h += "<li>" + escapeHtml(s) + "</li>"; });
    h += "</ol>";
    h += '<div class="row">';
    if (p.setup && p.setup.length) h += '<button type="button" id="chSetup">⚙ 条件をセット</button>';
    h += '<button type="button" id="chExpDone"' + (!isChallenge && it.pred == null ? " disabled" : "") + ">" +
      (it.exp ? "✅ 実験しました" : "実験した（結果を見た）") + "</button></div>";
    if (p.guide) h += '<p class="note">ヒント：' + escapeHtml(p.guide) + "</p>";

    // ④ 結果・解説
    h += "<h3>④ 結果・解説</h3>";
    var revealed = isChallenge ? it.exp : (it.pred != null && it.exp);
    if (!revealed) {
      h += '<p class="note">🔒 ' + (isChallenge ? "実験が終わったら、ここに解説が出ます。" : "予想と実験が終わると、ここに正解と解説が出ます。") + "</p>";
    } else {
      if (!isChallenge) {
        h += '<p class="note" style="color:inherit;">' +
          (it.pred === p.predict.answer ? "🎉 正解です！" : "ざんねん。正解は「" + "ABCD"[p.predict.answer] + ". " + escapeHtml(p.predict.choices[p.predict.answer]) + "」でした。") + "</p>";
      }
      h += '<p class="note" style="color:inherit;">' + escapeHtml(p.explain) + "</p>";
      h += '<table class="stats"><tr><td class="k">計算式</td><td class="v">' + escapeHtml(p.formula) + "</td></tr></table>";
    }

    // ⑤ 考察
    h += "<h3>⑤ 考えてみよう</h3><ul style='margin:4px 0 8px 20px; padding:0;'>";
    p.think.forEach(function (s) { h += "<li>" + escapeHtml(s) + "</li>"; });
    h += "</ul>";
    h += '<div class="row"><textarea id="chMemo" rows="3" style="flex:1; min-width:0;" placeholder="考察メモ（自動で保存されます）">' +
      escapeHtml(it.memo || "") + "</textarea></div>";

    // 前後ナビ
    var idx = PROBLEMS.indexOf(p);
    h += '<div class="row">';
    if (idx > 0) h += '<button type="button" id="chPrev">← まえの問題</button>';
    if (idx < PROBLEMS.length - 1) h += '<button type="button" id="chNext">つぎの問題 →</button>';
    h += "</div>";

    flow.innerHTML = h;

    // イベント配線
    flow.querySelectorAll(".chChoice").forEach(function (b) {
      b.onclick = function () {
        it.pred = parseInt(b.getAttribute("data-i"), 10);
        save(); render(); progress();
      };
    });
    var bs = $("chSetup");
    if (bs) bs.onclick = function () { applySetup(p, bs); };
    var be = $("chExpDone");
    if (be) be.onclick = function () {
      it.exp = true;
      it.done = true;
      if (!isChallenge) it.correct = (it.pred === p.predict.answer);
      save(); render(); progress(); fillProblems(p.id);
    };
    var memo = $("chMemo");
    if (memo) {
      var timer = null;
      memo.addEventListener("input", function () {
        clearTimeout(timer);
        timer = setTimeout(function () { it.memo = memo.value; save(); }, 400);
      });
      memo.addEventListener("change", function () { it.memo = memo.value; save(); });
    }
    var bp = $("chPrev"), bn = $("chNext");
    if (bp) bp.onclick = function () { gotoProblem(PROBLEMS[idx - 1].id); };
    if (bn) bn.onclick = function () { gotoProblem(PROBLEMS[idx + 1].id); };
  }

  function gotoProblem(id) {
    curId = id;
    state.cur = id; save();
    // フィルターの外の問題に飛んだら、フィルターを解除して一覧に含める
    var list = filtered();
    if (list.indexOf(byId[String(id)]) < 0) { selField.value = ""; selDiff.value = ""; }
    fillProblems(id);
    selProblem.value = String(id);
    render(); progress();
  }

  selField.onchange = function () { var l = fillProblems(); if (l.length) gotoProblem(l[0].id); else { flow.innerHTML = '<p class="note">条件に合う問題がありません。</p>'; } };
  selDiff.onchange = selField.onchange;
  selProblem.onchange = function () { gotoProblem(selProblem.value); };
  $("chReset").onclick = function () {
    if (!confirm("科学実験チャレンジの記録（予想・正解・メモ）をすべて消します。よろしいですか？")) return;
    state = { cur: null, items: {} };
    save(); fillProblems(curId); render(); progress();
  };

  // 初期表示：前回の続き、なければ No.001
  var startId = state.cur != null && byId[String(state.cur)] ? state.cur : PROBLEMS[0].id;
  fillProblems(startId);
  gotoProblem(startId);
})();
