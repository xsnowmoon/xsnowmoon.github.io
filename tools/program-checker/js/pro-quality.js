/* 言語職人 Professional 品質・セキュリティ診断
 * 既存の文法チェック・書式チェックとは別に、危険な記述と保守上の問題に
 * 絞って追加検査する、ルールベースの補助診断です。外部通信はしません。
 * 文字列・コメントの中身は言語別に伏せて（マスクして）から検査するので、
 * 文字列やコメントに書かれただけの eval( などは指摘しません。
 * 例外は、コメント内の TODO 等の未対応メモと、鍵・トークンらしき文字列
 * そのもの（コメントや文字列の中でも漏えいになるため）です。
 * window.GengoQuality.scan(source, langName) を公開します。
 * langName は 'python' のようなモード名でも 'Python' のような表示名でも可。
 */
(function () {
  'use strict';
  var root = typeof window !== 'undefined' ? window : globalThis;
  var hasDom = typeof document !== 'undefined';
  function $(id) { return hasDom ? document.getElementById(id) : null; }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- 実行中イベントの記録（診断結果の下に参考表示） ---------- */
  var events = [];
  function addEvent(type, message) {
    events.push({ time: new Date().toISOString(), type: type, message: String(message).slice(0, 500) });
    if (events.length > 100) events.shift();
  }
  if (hasDom && root.addEventListener) {
    root.addEventListener('error', function (e) {
      addEvent('JavaScriptエラー', (e.message || '不明') +
        (e.filename ? ' (' + String(e.filename).split('/').pop() + ':' + e.lineno + ')' : ''));
    });
    root.addEventListener('unhandledrejection', function (e) {
      addEvent('未処理Promise拒否', (e.reason && (e.reason.message || e.reason)) || '理由不明');
    });
    if ('PerformanceObserver' in root) {
      try {
        new PerformanceObserver(function (list) {
          list.getEntries().forEach(function (x) {
            addEvent('長時間処理', Math.round(x.duration) + 'ms のメインスレッド処理');
          });
        }).observe({ type: 'longtask', buffered: true });
      } catch (_) { /* 対応していない環境では記録しないだけ */ }
    }
  }

  /* ---------- モード判定 ---------- */
  var MODE_LABEL = {
    python: 'Python', c: 'C言語', web: 'Web', kotlin: 'Kotlin', java: 'Java',
    javascript: 'JavaScript', sql: 'SQL', css: 'CSS', text: 'テキスト', binary: 'バイナリ'
  };
  function normalizeLang(input) {
    if (input == null || input === '') return null;
    var s = String(input).trim().toLowerCase();
    var map = {
      python: 'python', py: 'python', 'python3': 'python',
      c: 'c', 'c言語': 'c', 'c language': 'c',
      web: 'web', html: 'web',
      kotlin: 'kotlin', kt: 'kotlin',
      java: 'java',
      javascript: 'javascript', js: 'javascript',
      sql: 'sql', css: 'css',
      text: 'text', txt: 'text', 'テキスト': 'text',
      binary: 'binary', bin: 'binary', 'バイナリ': 'binary'
    };
    return map[s] || null;
  }
  function currentMode() {
    /* window.__gengoMode を優先する（ボタンclass依存の判定は壊れやすい） */
    var m = normalizeLang(root.__gengoMode);
    if (m) return m;
    if (hasDom) {
      var ids = [['modeBtnPy', 'python'], ['modeBtnC', 'c'], ['modeBtnWeb', 'web'],
        ['modeBtnKt', 'kotlin'], ['modeBtnJava', 'java'], ['modeBtnJs', 'javascript'],
        ['modeBtnSql', 'sql'], ['modeBtnCss', 'css'], ['modeBtnTxt', 'text'], ['modeBtnBin', 'binary']];
      for (var i = 0; i < ids.length; i++) {
        var el = $(ids[i][0]);
        if (el && el.classList && el.classList.contains('active')) return ids[i][1];
      }
    }
    return 'python';
  }
  function isFileMode(mode) { return mode === 'text' || mode === 'binary'; }

  /* ---------- 文字列・コメントのマスク ----------
   * 元の文字数と改行位置を保ったまま、文字列の中身とコメントを空白に置き換える。
   * 引用符そのものは残すので、password = "…" のような形は検出できる。
   * f文字列・テンプレートリテラルの {} / ${} の中はコードとして残す。
   * 文字列リテラルとコメントの一覧も返す（秘密情報・TODO等の検査用）。 */
  function lineStartsOf(src) {
    var starts = [0];
    for (var i = 0; i < src.length; i++) if (src[i] === '\n') starts.push(i + 1);
    return starts;
  }
  function lineOf(ctx, offset) {
    var starts = ctx.lineStarts, lo = 0, hi = starts.length - 1;
    while (lo < hi) {
      var mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= offset) lo = mid; else hi = mid - 1;
    }
    return lo + 1;
  }
  function blank(ctx, s, e) {
    for (var i = s; i < e && i < ctx.out.length; i++) {
      if (ctx.out[i] !== '\n') ctx.out[i] = ' ';
    }
  }
  function recordLiteral(ctx, start, end, content, quote) {
    ctx.literals.push({ start: start, end: end, line: lineOf(ctx, start), content: content, quote: quote });
  }
  function recordComment(ctx, start, end) {
    ctx.comments.push({ start: start, end: end, line: lineOf(ctx, start), text: ctx.src.slice(start, end) });
  }
  function isIdentChar(c) { return !!c && /[A-Za-z0-9_$]/.test(c); }

  /* ---- Python ---- */
  function pyStringStart(src, i, end) {
    var c = src[i];
    if (c === '"' || c === "'") {
      var triple = src.substr(i, 3) === c + c + c;
      return { prefix: '', quoteAt: i, quote: c, triple: triple, contentStart: i + (triple ? 3 : 1) };
    }
    if (/[rRbBfFuU]/.test(c) && !isIdentChar(src[i - 1])) {
      var j = i;
      while (j < end && j < i + 3 && /[rRbBfFuU]/.test(src[j])) j++;
      var prefix = src.slice(i, j).toLowerCase();
      var q = src[j];
      if ((q === '"' || q === "'") && !/(.).*\1/.test(prefix)) {
        var tr = src.substr(j, 3) === q + q + q;
        return { prefix: prefix, quoteAt: j, quote: q, triple: tr, contentStart: j + (tr ? 3 : 1) };
      }
    }
    return null;
  }
  function pyStringEnd(src, st, end) {
    var i = st.contentStart;
    if (st.triple) {
      var close = st.quote + st.quote + st.quote;
      while (i < end) {
        if (src[i] === '\\') { i += 2; continue; }
        if (src.substr(i, 3) === close) return { contentEnd: i, stringEnd: i + 3 };
        i++;
      }
      return { contentEnd: end, stringEnd: end };
    }
    while (i < end) {
      var c = src[i];
      if (c === '\\') { i += 2; continue; }
      if (c === st.quote) return { contentEnd: i, stringEnd: i + 1 };
      if (c === '\n') return { contentEnd: i, stringEnd: i };
      i++;
    }
    return { contentEnd: end, stringEnd: end };
  }
  /* f文字列の {…} の中だけコードとして戻す（中の文字列は改めて伏せる） */
  function pyUnmaskFString(ctx, s, e) {
    var src = ctx.src, i = s;
    while (i < e) {
      if (src[i] === '{' && src[i + 1] === '{') { i += 2; continue; }
      if (src[i] === '}' && src[i + 1] === '}') { i += 2; continue; }
      if (src[i] === '{') {
        var depth = 1, j = i + 1, colon = -1;
        while (j < e && depth > 0) {
          var st = pyStringStart(src, j, e);
          if (st && (st.quoteAt === j || st.prefix)) { j = pyStringEnd(src, st, e).stringEnd; continue; }
          var c = src[j];
          if (c === '{' || c === '[' || c === '(') depth++;
          else if (c === '}' || c === ']' || c === ')') { depth--; if (depth === 0) break; }
          else if (c === ':' && depth === 1 && colon < 0 && src[j + 1] !== '=') colon = j;
          j++;
        }
        var exprEnd = colon >= 0 ? colon : j;
        /* 式の部分を元に戻し、その中の文字列だけ伏せ直す */
        for (var k = i; k < exprEnd; k++) ctx.out[k] = src[k];
        maskPython(ctx, i + 1, exprEnd, true);
        ctx.out[i] = '{';
        if (j < e) ctx.out[j] = '}';
        /* 書式指定（: の後ろ）は文字として扱い、入れ子の {…} だけ式として戻す */
        if (colon >= 0 && colon + 1 < j) pyUnmaskFString(ctx, colon + 1, j);
        i = j + 1;
        continue;
      }
      i++;
    }
  }
  function maskPython(ctx, start, end, inExpr) {
    var src = ctx.src, i = start;
    while (i < end) {
      var c = src[i];
      if (c === '#' && !inExpr) {
        var j = i;
        while (j < end && src[j] !== '\n') j++;
        recordComment(ctx, i, j);
        blank(ctx, i, j);
        i = j;
        continue;
      }
      var st = pyStringStart(src, i, end);
      if (st) {
        var r = pyStringEnd(src, st, end);
        recordLiteral(ctx, st.quoteAt, r.stringEnd, src.slice(st.contentStart, r.contentEnd), st.quote);
        blank(ctx, st.contentStart, r.contentEnd);
        if (st.prefix.indexOf('f') >= 0) pyUnmaskFString(ctx, st.contentStart, r.contentEnd);
        i = r.stringEnd;
        continue;
      }
      i++;
    }
  }

  /* ---- C / Java / JavaScript / Kotlin / CSS 共通 ---- */
  function scanQuoted(ctx, i, end, quote) {
    var src = ctx.src, j = i + 1;
    while (j < end) {
      var c = src[j];
      if (c === '\\') { j += 2; continue; }
      if (c === quote) return { contentEnd: j, stringEnd: j + 1 };
      if (c === '\n') return { contentEnd: j, stringEnd: j };
      j++;
    }
    return { contentEnd: end, stringEnd: end };
  }
  /* ${…} / {…} の式の終わり（入れ子と文字列を考慮） */
  function findExprEnd(ctx, s, end, lang) {
    var src = ctx.src, depth = 1, j = s;
    while (j < end && depth > 0) {
      var c = src[j];
      if (c === '"' || c === "'" || (lang === 'javascript' && c === '`')) {
        j = (c === '`' ? scanTemplate(ctx, j, end, false) : scanQuoted(ctx, j, end, c)).stringEnd;
        continue;
      }
      if (c === '/' && src[j + 1] === '/') { while (j < end && src[j] !== '\n') j++; continue; }
      if (c === '/' && src[j + 1] === '*') {
        var k = src.indexOf('*/', j + 2);
        j = (k < 0 || k + 2 > end) ? end : k + 2;
        continue;
      }
      if (c === '{') depth++;
      else if (c === '}') { depth--; if (depth === 0) break; }
      j++;
    }
    return j;
  }
  /* JSテンプレートリテラル `…${式}…`。apply=true なら実際に伏せる */
  function scanTemplate(ctx, i, end, apply) {
    var src = ctx.src, j = i + 1, contentStart = j;
    while (j < end) {
      var c = src[j];
      if (c === '\\') { j += 2; continue; }
      if (c === '`') {
        if (apply) {
          recordLiteral(ctx, i, j + 1, src.slice(contentStart, j), '`');
          blankTemplateText(ctx, contentStart, j);
        }
        return { contentEnd: j, stringEnd: j + 1 };
      }
      if (c === '$' && src[j + 1] === '{') {
        var exprEnd = findExprEnd(ctx, j + 2, end, 'javascript');
        if (apply) maskCLike(ctx, j + 2, exprEnd, 'javascript');
        j = exprEnd + 1;
        continue;
      }
      j++;
    }
    if (apply) {
      recordLiteral(ctx, i, end, src.slice(contentStart, end), '`');
      blankTemplateText(ctx, contentStart, end);
    }
    return { contentEnd: end, stringEnd: end };
  }
  function blankTemplateText(ctx, s, e) {
    /* ${…} の中は maskCLike 済みなので、そこ以外だけ伏せる。
       式の部分は既にコードとして残っているため、区間を分けて処理する */
    var src = ctx.src, i = s, segStart = s;
    while (i < e) {
      if (src[i] === '\\') { i += 2; continue; }
      if (src[i] === '$' && src[i + 1] === '{') {
        blank(ctx, segStart, i);
        var exprEnd = findExprEnd(ctx, i + 2, e, 'javascript');
        i = exprEnd + 1;
        segStart = i;
        continue;
      }
      i++;
    }
    blank(ctx, segStart, e);
  }
  /* Kotlinの文字列内 ${式} をコードとして戻す */
  function kotlinUnmaskTemplates(ctx, s, e) {
    var src = ctx.src, i = s;
    while (i < e) {
      if (src[i] === '\\') { i += 2; continue; }
      if (src[i] === '$' && src[i + 1] === '{') {
        var exprEnd = findExprEnd(ctx, i + 2, e, 'kotlin');
        for (var k = i; k < exprEnd && k < e; k++) ctx.out[k] = src[k];
        if (exprEnd < e) ctx.out[exprEnd] = '}';
        maskCLike(ctx, i + 2, Math.min(exprEnd, e), 'kotlin');
        i = exprEnd + 1;
        continue;
      }
      i++;
    }
  }
  function regexAllowedHere(ctx, i) {
    /* 直前の意味のある文字から、正規表現リテラルか割り算かを推定する */
    var j = i - 1;
    while (j >= 0 && /\s/.test(ctx.out[j])) j--;
    if (j < 0) return true;
    var c = ctx.out[j];
    if ('(,=:[!&|?{};+-*%<>^~'.indexOf(c) >= 0) return true;
    if (isIdentChar(c)) {
      var s = j;
      while (s >= 0 && isIdentChar(ctx.out[s])) s--;
      var word = ctx.out.slice(s + 1, j + 1).join('');
      return /^(return|typeof|case|delete|void|in|of|new|yield|await|do|else|instanceof)$/.test(word);
    }
    return false;
  }
  function maskCLike(ctx, start, end, lang) {
    var src = ctx.src, i = start;
    var lineComment = lang !== 'css';
    while (i < end) {
      var c = src[i], n = src[i + 1] || '';
      if (lineComment && c === '/' && n === '/') {
        var j = i;
        while (j < end && src[j] !== '\n') j++;
        recordComment(ctx, i, j);
        blank(ctx, i, j);
        i = j;
        continue;
      }
      if (c === '/' && n === '*') {
        var depth = 1, k = i + 2;
        while (k < end && depth > 0) {
          if (lang === 'kotlin' && src[k] === '/' && src[k + 1] === '*') { depth++; k += 2; continue; }
          if (src[k] === '*' && src[k + 1] === '/') { depth--; k += 2; continue; }
          k++;
        }
        recordComment(ctx, i, k);
        blank(ctx, i, k);
        i = k;
        continue;
      }
      /* Javaテキストブロック / Kotlin生文字列 """…""" */
      if ((lang === 'java' || lang === 'kotlin') && src.substr(i, 3) === '"""') {
        var closeAt = src.indexOf('"""', i + 3);
        var contentEnd = (closeAt < 0 || closeAt + 3 > end) ? end : closeAt;
        var stringEnd = (closeAt < 0 || closeAt + 3 > end) ? end : closeAt + 3;
        recordLiteral(ctx, i, stringEnd, src.slice(i + 3, contentEnd), '"');
        blank(ctx, i + 3, contentEnd);
        if (lang === 'kotlin') kotlinUnmaskTemplates(ctx, i + 3, contentEnd);
        i = stringEnd;
        continue;
      }
      /* C++風生文字列 R"区切り(…)区切り"（Cモードでも誤検出を避ける） */
      if (lang === 'c' && c === 'R' && n === '"' && !isIdentChar(src[i - 1])) {
        var m = /^R"([^()\s\\]{0,16})\(/.exec(src.slice(i, Math.min(end, i + 24)));
        if (m) {
          var term = ')' + m[1] + '"';
          var tAt = src.indexOf(term, i + m[0].length);
          var cEnd = (tAt < 0 || tAt + term.length > end) ? end : tAt;
          var sEnd = (tAt < 0 || tAt + term.length > end) ? end : tAt + term.length;
          recordLiteral(ctx, i + 1, sEnd, src.slice(i + m[0].length, cEnd), '"');
          blank(ctx, i + m[0].length, cEnd);
          i = sEnd;
          continue;
        }
      }
      if (lang === 'javascript' && c === '`') {
        i = scanTemplate(ctx, i, end, true).stringEnd;
        continue;
      }
      if (c === '"' || c === "'") {
        var r = scanQuoted(ctx, i, end, c);
        recordLiteral(ctx, i, r.stringEnd, src.slice(i + 1, r.contentEnd), c);
        blank(ctx, i + 1, r.contentEnd);
        if (lang === 'kotlin' && c === '"') kotlinUnmaskTemplates(ctx, i + 1, r.contentEnd);
        i = r.stringEnd;
        continue;
      }
      /* JSの正規表現リテラル（中身の eval( 等を誤検出しない） */
      if (lang === 'javascript' && c === '/' && regexAllowedHere(ctx, i)) {
        var p = i + 1, inClass = false, ok = false;
        while (p < end) {
          var rc = src[p];
          if (rc === '\\') { p += 2; continue; }
          if (rc === '\n') break;
          if (rc === '[') inClass = true;
          else if (rc === ']') inClass = false;
          else if (rc === '/' && !inClass) { ok = true; break; }
          p++;
        }
        if (ok) {
          blank(ctx, i + 1, p);
          p++;
          while (p < end && /[a-z]/i.test(src[p])) p++;
          i = p;
          continue;
        }
      }
      /* CSSの url(…) は中身を伏せ、内容はリテラルとして記録する */
      if (lang === 'css' && (c === 'u' || c === 'U') && !isIdentChar(src[i - 1]) &&
          /^url\s*\(/i.test(src.slice(i, Math.min(end, i + 8)))) {
        var open = src.indexOf('(', i);
        var q = open + 1, inner = '';
        while (q < end && /\s/.test(src[q])) q++;
        if (src[q] === '"' || src[q] === "'") {
          var qr = scanQuoted(ctx, q, end, src[q]);
          inner = src.slice(q + 1, qr.contentEnd);
          recordLiteral(ctx, q, qr.stringEnd, inner, src[q]);
          blank(ctx, q + 1, qr.contentEnd);
          q = qr.stringEnd;
          while (q < end && src[q] !== ')') q++;
        } else {
          var uStart = q;
          while (q < end && src[q] !== ')') q++;
          inner = src.slice(uStart, q).trim();
          recordLiteral(ctx, uStart, q, inner, 'url');
          blank(ctx, uStart, q);
        }
        i = Math.min(end, q + 1);
        continue;
      }
      i++;
    }
  }

  /* ---- SQL ---- */
  function maskSql(ctx, start, end) {
    var src = ctx.src, i = start;
    while (i < end) {
      var c = src[i], n = src[i + 1] || '';
      if (c === '-' && n === '-') {
        var j = i;
        while (j < end && src[j] !== '\n') j++;
        recordComment(ctx, i, j);
        blank(ctx, i, j);
        i = j;
        continue;
      }
      if (c === '#' && /(^|\n)[ \t]*$/.test(src.slice(Math.max(start, i - 40), i))) {
        var j2 = i;
        while (j2 < end && src[j2] !== '\n') j2++;
        recordComment(ctx, i, j2);
        blank(ctx, i, j2);
        i = j2;
        continue;
      }
      if (c === '/' && n === '*') {
        var depth = 1, k = i + 2;
        while (k < end && depth > 0) {
          if (src[k] === '/' && src[k + 1] === '*') { depth++; k += 2; continue; }
          if (src[k] === '*' && src[k + 1] === '/') { depth--; k += 2; continue; }
          k++;
        }
        recordComment(ctx, i, k);
        blank(ctx, i, k);
        i = k;
        continue;
      }
      if (c === "'" || c === '"' || c === '`') {
        var p = i + 1;
        while (p < end) {
          if (src[p] === '\\' && c === "'") { p += 2; continue; }
          if (src[p] === c) {
            if (src[p + 1] === c) { p += 2; continue; }
            break;
          }
          p++;
        }
        var contentEnd = Math.min(p, end);
        var stringEnd = Math.min(p + 1, end);
        if (c !== '`') recordLiteral(ctx, i, stringEnd, src.slice(i + 1, contentEnd), c);
        blank(ctx, i + 1, contentEnd);
        i = stringEnd;
        continue;
      }
      if (c === '$') {
        var dm = /^\$[A-Za-z_][A-Za-z0-9_]*\$|^\$\$/.exec(src.slice(i, Math.min(end, i + 40)));
        if (dm) {
          var tag = dm[0];
          var tAt = src.indexOf(tag, i + tag.length);
          var dEnd = (tAt < 0 || tAt + tag.length > end) ? end : tAt;
          var dStrEnd = (tAt < 0 || tAt + tag.length > end) ? end : tAt + tag.length;
          recordLiteral(ctx, i, dStrEnd, src.slice(i + tag.length, dEnd), '$');
          blank(ctx, i + tag.length, dEnd);
          i = dStrEnd;
          continue;
        }
      }
      i++;
    }
  }

  /* ---- Web（HTMLの中の script / style / 属性 / 本文を分ける） ---- */
  function maskTagAttrs(ctx, tagStart, tagEnd) {
    var src = ctx.src, attrs = {};
    var i = tagStart + 1;
    if (src[i] === '/') i++;
    while (i < tagEnd && /[A-Za-z0-9-]/.test(src[i])) i++;
    while (i < tagEnd) {
      while (i < tagEnd && /[\s/]/.test(src[i])) i++;
      if (i >= tagEnd || src[i] === '>') break;
      var nameStart = i;
      while (i < tagEnd && !/[\s=/>]/.test(src[i])) i++;
      var name = src.slice(nameStart, i).toLowerCase();
      while (i < tagEnd && /\s/.test(src[i])) i++;
      if (src[i] !== '=') { if (name) attrs[name] = ''; continue; }
      i++;
      while (i < tagEnd && /\s/.test(src[i])) i++;
      var q = src[i];
      if (q === '"' || q === "'") {
        var r = scanQuoted(ctx, i, tagEnd, q);
        var content = src.slice(i + 1, r.contentEnd);
        if (name) attrs[name] = content;
        if (/^on/.test(name)) {
          /* onclick 等の中身はJavaScriptとして検査する */
          maskCLike(ctx, i + 1, r.contentEnd, 'javascript');
        } else {
          recordLiteral(ctx, i, r.stringEnd, content, q);
          blank(ctx, i + 1, r.contentEnd);
        }
        i = r.stringEnd;
      } else {
        var vStart = i;
        while (i < tagEnd && !/[\s>]/.test(src[i])) i++;
        if (name) attrs[name] = src.slice(vStart, i);
        /* 引用符なしの属性値も本文扱いにして伏せる（javascript: 等は別途検査） */
        recordLiteral(ctx, vStart, i, src.slice(vStart, i), '');
        blank(ctx, vStart, i);
      }
    }
    return attrs;
  }
  function findTagEnd(src, i, end) {
    var j = i + 1, q = null;
    while (j < end) {
      var c = src[j];
      if (q) { if (c === q) q = null; }
      else if (c === '"' || c === "'") q = c;
      else if (c === '>') return j + 1;
      j++;
    }
    return end;
  }
  function maskWeb(ctx, start, end) {
    var src = ctx.src;
    var body = src.slice(start, end);
    if (!/<\/?[A-Za-z][^>]*>|<!--/.test(body)) {
      /* タグのない断片はJavaScriptとして扱う */
      maskCLike(ctx, start, end, 'javascript');
      return;
    }
    var i = start;
    while (i < end) {
      if (src.substr(i, 4) === '<!--') {
        var cEnd = src.indexOf('-->', i + 4);
        var stop = (cEnd < 0 || cEnd + 3 > end) ? end : cEnd + 3;
        recordComment(ctx, i, stop);
        blank(ctx, i, stop);
        i = stop;
        continue;
      }
      var tm = /^<(\/?)([A-Za-z][A-Za-z0-9-]*)/.exec(src.slice(i, Math.min(end, i + 40)));
      if (src[i] === '<' && (tm || src[i + 1] === '!' || src[i + 1] === '?')) {
        var tagEnd = findTagEnd(src, i, end);
        var tagName = tm ? tm[2].toLowerCase() : '';
        var isClose = !!(tm && tm[1]);
        var attrs = maskTagAttrs(ctx, i, tagEnd);
        i = tagEnd;
        if (!isClose && (tagName === 'script' || tagName === 'style' || tagName === 'textarea' || tagName === 'title')) {
          var closeRe = new RegExp('</' + tagName + '\\s*>', 'i');
          var rest = src.slice(i, end);
          var cm = closeRe.exec(rest);
          var contentEnd = cm ? i + cm.index : end;
          if (tagName === 'script') {
            var type = (attrs.type || '').toLowerCase();
            if (!type || /javascript|ecmascript|module|babel|typescript/.test(type)) {
              maskCLike(ctx, i, contentEnd, 'javascript');
            } else {
              blank(ctx, i, contentEnd);
            }
          } else if (tagName === 'style') {
            maskCLike(ctx, i, contentEnd, 'css');
          } else {
            blank(ctx, i, contentEnd);
          }
          i = contentEnd;
        }
        continue;
      }
      /* タグの外の本文はコードではないので伏せる */
      var next = src.indexOf('<', i);
      var stop2 = (next < 0 || next > end) ? end : next;
      if (stop2 === i) stop2 = i + 1;
      blank(ctx, i, stop2);
      i = stop2;
    }
  }

  function maskSource(src, mode) {
    var ctx = {
      src: src, out: src.split(''), literals: [], comments: [],
      lineStarts: lineStartsOf(src)
    };
    if (mode === 'python') maskPython(ctx, 0, src.length, false);
    else if (mode === 'sql') maskSql(ctx, 0, src.length);
    else if (mode === 'web') maskWeb(ctx, 0, src.length);
    else if (mode === 'css') maskCLike(ctx, 0, src.length, 'css');
    else if (mode === 'javascript') maskCLike(ctx, 0, src.length, 'javascript');
    else if (mode === 'java') maskCLike(ctx, 0, src.length, 'java');
    else if (mode === 'kotlin') maskCLike(ctx, 0, src.length, 'kotlin');
    else if (mode === 'c') maskCLike(ctx, 0, src.length, 'c');
    return { masked: ctx.out.join(''), literals: ctx.literals, comments: ctx.comments, lineStarts: ctx.lineStarts };
  }

  /* ---------- 診断本体 ---------- */
  var SECRET_NAME = /(password|passwd|pwd|secret|api[_-]?key|access[_-]?token|auth[_-]?token|private[_-]?key|client[_-]?secret)/i;
  var SECRET_NAME_SUFFIX_OK = /(_hint|_label|_placeholder|_prompt|_message|_text|_title|_field|_input|_length|_count|_type|Hint|Label|Placeholder|Prompt|Message|Text|Title|Field|Input|Length|Count|Type)$/;
  function isPlaceholderSecret(v) {
    var t = String(v).trim();
    if (t.length < 6) return true;
    if (/^(.)\1+$/.test(t)) return true;
    if (/[{}]/.test(t)) return true;
    if (/^(x+|\*+|•+|\.+|-+|_+)$/i.test(t)) return true;
    if (/^(changeme|change-me|password|passwd|example|sample|dummy|test|testing|placeholder|your[-_ ].*|.*[-_ ]here|<.*>|\$\{.*\}|\$[A-Z_]+|%\(.*\)s|true|false|null|none|undefined|default|secret|token)$/i.test(t)) return true;
    if (/^(https?:)?\/\//i.test(t)) return true;
    return false;
  }

  function scan(source, langName) {
    var mode = normalizeLang(langName) || (langName == null ? currentMode() : 'python');
    var src = String(source == null ? '' : source).replace(/\r\n?/g, '\n');
    var origLines = src.split('\n');
    var nonEmpty = 0;
    origLines.forEach(function (l) { if (l.trim()) nonEmpty++; });
    if (isFileMode(mode)) {
      return {
        lang: MODE_LABEL[mode], mode: mode, skipped: true,
        lines: origLines.length, nonEmpty: nonEmpty, complexity: 1,
        findings: [], totalFindings: 0,
        counts: { critical: 0, warning: 0, info: 0 }
      };
    }
    var maskedInfo = maskSource(src, mode);
    var masked = maskedInfo.masked;
    var maskedLines = masked.split('\n');
    var literals = maskedInfo.literals;
    var literalByStart = {};
    literals.forEach(function (lit) { literalByStart[lit.start] = lit; });

    var findings = [];
    var seenKey = {};
    function add(severity, category, line, title, why, fix, rule) {
      line = Math.max(1, Math.min(line || 1, origLines.length));
      var key = line + '|' + title;
      if (seenKey[key]) return;
      seenKey[key] = true;
      findings.push({
        severity: severity, category: category, line: line, title: title,
        why: why, fix: fix, rule: rule || ''
      });
    }
    function lineAt(offset) {
      var starts = maskedInfo.lineStarts, lo = 0, hi = starts.length - 1;
      while (lo < hi) {
        var mid = (lo + hi + 1) >> 1;
        if (starts[mid] <= offset) lo = mid; else hi = mid - 1;
      }
      return lo + 1;
    }
    /* マスク後の各行に対する検査（文字列・コメント内は当たらない） */
    function pushMatches(re, severity, category, title, why, fix, rule, guard) {
      for (var i = 0; i < maskedLines.length; i++) {
        re.lastIndex = 0;
        var m = re.exec(maskedLines[i]);
        if (m && (!guard || guard(maskedLines[i], i, m))) {
          add(severity, category, i + 1, title, why, fix, rule);
        }
      }
    }
    function pushGlobal(re, severity, category, title, why, fix, rule, guard) {
      var m;
      re.lastIndex = 0;
      while ((m = re.exec(masked)) !== null) {
        if (!guard || guard(m, masked)) add(severity, category, lineAt(m.index), title, why, fix, rule);
        if (m[0].length === 0) re.lastIndex++;
      }
    }

    /* --- 秘密情報の直書き（変数名と代入はコード、値の中身で判定） --- */
    (function checkSecrets() {
      var title = '秘密情報らしき値がコードに直書きされています';
      var why = 'パスワードや鍵をコードに書くと、ファイルの共有・公開・履歴からそのまま漏れてしまいます。';
      var fix = 'その値を無効化して作り直し（ローテーション）、環境変数や秘密情報管理の仕組みから読み込む形に変えてください。';
      var re = /(--[A-Za-z][A-Za-z0-9-]*|[A-Za-z_$][A-Za-z0-9_$]*)\s*(?::\s*[A-Za-z_][\w\[\], ]*?)?\s*(===?|!==?|:|=)\s*[rRbBfFuU]{0,3}(["'`])/g;
      var m;
      while ((m = re.exec(masked)) !== null) {
        var name = m[1];
        if (!SECRET_NAME.test(name) || SECRET_NAME_SUFFIX_OK.test(name)) continue;
        if (m[2] === ':' && mode !== 'javascript' && mode !== 'web' && mode !== 'sql' && mode !== 'css') {
          /* Pythonの型注釈 password: str のような形を拾わない。
             ただし注釈付き代入 password: str = "…" は上の正規表現で = 側が取れる */
          var after = masked.slice(m.index + m[0].length - 1, m.index + m[0].length + 40);
          if (!/^\s*[:=]/.test(after)) {
            /* 辞書・JSON風の "password": "…" はリテラル側で別途検査する */
            if (mode !== 'python' && mode !== 'kotlin' && mode !== 'java' && mode !== 'c') { /* fallthrough */ }
            else continue;
          }
        }
        var quoteAt = m.index + m[0].length - 1;
        var lit = literalByStart[quoteAt];
        if (!lit) continue;
        if (isPlaceholderSecret(lit.content)) continue;
        add('critical', '秘密情報', lit.line, title, why, fix, 'hardcoded-secret');
      }
      /* 辞書・JSON風 {"password": "…"} / {'api_key': '…'} */
      literals.forEach(function (lit) {
        if (!SECRET_NAME.test(lit.content.trim()) || SECRET_NAME_SUFFIX_OK.test(lit.content.trim())) return;
        var rest = masked.slice(lit.end, lit.end + 30);
        var mm = /^\s*[:=]\s*[rRbBfFuU]{0,3}(["'`])/.exec(rest);
        if (!mm) return;
        var valueLit = literalByStart[lit.end + mm[0].length - 1];
        if (!valueLit || isPlaceholderSecret(valueLit.content)) return;
        add('critical', '秘密情報', valueLit.line, title, why, fix, 'hardcoded-secret');
      });
      /* 鍵・トークンらしき文字列そのもの（コメント・文字列内でも漏えいになる） */
      var tokenPatterns = [
        /-----BEGIN (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----/,
        /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/,
        /\bgh[pousr]_[A-Za-z0-9]{20,}\b/,
        /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
        /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/,
        /\bAIza[0-9A-Za-z_-]{35}\b/,
        /\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{20,}\b/
      ];
      tokenPatterns.forEach(function (re2) {
        var mm;
        var g = new RegExp(re2.source, 'g');
        while ((mm = g.exec(src)) !== null) {
          if (/x{6,}|\*{4,}|EXAMPLE/i.test(mm[0])) continue;
          add('critical', '秘密情報', lineAt(mm.index),
            '鍵・トークンらしき文字列が含まれています',
            'この形式の文字列は本物の鍵である可能性が高く、コメントや文字列の中にあっても、共有されればそのまま使われてしまいます。',
            'すぐにその鍵を無効化して作り直し、コードやコメントには書かず、環境変数などから読み込んでください。',
            'known-token');
        }
      });
      var bearerRe = /\bBearer\s+([A-Za-z0-9._~+/=-]{16,})/g;
      var bm;
      while ((bm = bearerRe.exec(src)) !== null) {
        if (/YOUR|EXAMPLE|TOKEN_HERE|x{6,}|\*{4,}/i.test(bm[1])) continue;
        add('critical', '秘密情報', lineAt(bm.index),
          '認証トークン（Bearer）らしき値が直書きされています',
          '認証に使うトークンをコードやコメントに書くと、共有・公開された時点で第三者に使われてしまいます。',
          'トークンを無効化して作り直し、環境変数や秘密情報管理から読み込む形に変えてください。',
          'bearer-token');
      }
      var urlCredRe = /https?:\/\/([^/\s:@"']+):([^/\s@"']+)@/g;
      var um;
      while ((um = urlCredRe.exec(src)) !== null) {
        if (/^(user|username|example|your[-_]?user)$/i.test(um[1]) ||
            /^(pass|password|example|your[-_]?pass.*|x+|\*+)$/i.test(um[2])) continue;
        add('critical', '秘密情報', lineAt(um.index),
          'URLの中にパスワードが含まれています',
          'URLに埋め込んだパスワードは、ログや履歴、共有されたリンクから漏れやすくなります。',
          'パスワードをURLから外し、認証情報は環境変数など安全な場所から渡してください。',
          'url-credentials');
      }
    })();

    /* --- 文字列リテラルの内容に基づく検査 --- */
    literals.forEach(function (lit) {
      var content = lit.content.trim();
      var before = masked.slice(Math.max(0, lit.start - 90), lit.start);
      if (mode !== 'sql' && /^http:\/\//i.test(content) &&
          !/^http:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])([:/?#]|$)/i.test(content) &&
          !/^http:\/\/(www\.)?w3\.org\//i.test(content) &&
          !/^http:\/\/schemas\./i.test(content) &&
          !/^http:\/\/([^/]*\.)?example\.(com|org|net)([:/?#]|$)/i.test(content)) {
        add('info', '通信', lit.line, '暗号化されないHTTPのURLがあります',
          'http:// の通信は途中で読み取られたり書き換えられたりする可能性があります。',
          '相手が対応していれば https:// に変えてください。名前空間など通信しない文字列なら、そのままで問題ありません。',
          'plain-http');
      }
      if ((mode === 'web' || mode === 'javascript') && /^javascript:/i.test(content) &&
          /\b(href|src|action|formaction)\s*=\s*$/i.test(before)) {
        add('warning', 'セキュリティ', lit.line, 'javascript: リンクがあります',
          'リンク先にJavaScriptを埋め込む形は、クリック時の想定外の実行やXSSの温床になりやすい書き方です。',
          '通常のURLと、クリック時の処理（イベントリスナー）に分けてください。',
          'javascript-url');
      }
      if ((mode === 'javascript' || mode === 'web') &&
          /(token|password|secret|api[_-]?key)/i.test(content) &&
          /\b(localStorage|sessionStorage)\s*\.\s*setItem\s*\(\s*$/.test(before)) {
        add('warning', 'セキュリティ', lit.line, '認証情報をブラウザ保存領域に入れています',
          'localStorage等に入れたトークンは、XSSが起きるとそのまま読み取られてしまいます。',
          '可能ならHttpOnlyクッキーなど、JavaScriptから読めない保存方法を検討してください。',
          'token-in-storage');
      }
      if ((mode === 'java' || mode === 'kotlin') &&
          /^(MD5|SHA-?1)$/i.test(content) && /MessageDigest\s*\.\s*getInstance\s*\(\s*$/.test(before)) {
        add('warning', 'セキュリティ', lit.line, '弱いハッシュ方式（MD5／SHA-1）を使っています',
          'MD5やSHA-1は衝突を作れることが知られており、パスワードや改ざん検知には向きません。',
          '用途に応じてSHA-256以上、パスワード保存なら専用の方式（bcrypt等）を検討してください。単なるチェックサムなら問題にならない場合もあります。',
          'weak-hash');
      }
      if ((mode === 'java' || mode === 'kotlin') &&
          /(^|\/)ECB(\/|$)/.test(content) && /Cipher\s*\.\s*getInstance\s*\(\s*$/.test(before)) {
        add('warning', 'セキュリティ', lit.line, 'ECBモードの暗号を使っています',
          'ECBモードは同じ平文が同じ暗号文になるため、データのパターンが漏れてしまいます。',
          'AES/GCMなど、認証付きの方式を検討してください。',
          'ecb-cipher');
      }
      if (mode === 'css' && /^javascript:/i.test(content)) {
        add('warning', 'セキュリティ', lit.line, 'url() の中に javascript: があります',
          '古いブラウザ向けの危険な記述で、スクリプト実行につながる場合があります。',
          'この指定を削除し、必要な処理はJavaScript側に書いてください。',
          'css-javascript-url');
      }
    });

    /* --- 言語別の検査（すべてマスク後のコードに対する） --- */
    if (mode === 'python') {
      pushMatches(/\b(?:eval|exec)\s*\(/, 'critical', 'セキュリティ', 'eval／execを使用しています',
        '文字列をコードとして実行するため、外部入力が混ざると任意のコード実行につながります。',
        '可能なら ast.literal_eval、辞書による分岐、専用パーサーへ置き換えてください。', 'py-eval');
      pushMatches(/\b(?:pickle|marshal|dill)\.(?:load|loads)\s*\(/, 'critical', 'セキュリティ',
        'pickle等のデシリアライズがあります',
        '信頼できないデータを読み込むと、その中のコードが実行されてしまう危険があります。',
        '信頼できるデータだけを扱い、JSON等の安全な形式を検討してください。', 'py-pickle');
      pushMatches(/\byaml\.load\s*\(/, 'warning', 'セキュリティ', 'yaml.loadを使用しています',
        'Loaderを指定しないyaml.loadは、任意のオブジェクト生成につながる場合があります。',
        'yaml.safe_load を使うか、SafeLoaderを指定してください。', 'py-yaml',
        function (line, i) {
          return !/SafeLoader|safe_load/.test(masked.slice(maskedInfo.lineStarts[i], maskedInfo.lineStarts[i] + 300));
        });
      pushMatches(/\b(?:os\.system|os\.popen)\s*\(/, 'warning', 'セキュリティ', '外部コマンドを実行しています',
        '入力値を文字列でつなぐと、コマンドインジェクションにつながる場合があります。',
        'subprocessの引数配列形式を使い、入力値を検証してください。', 'py-os-system');
      pushMatches(/\bsubprocess\.(?:run|Popen|call|check_output|check_call)\s*\(/, 'warning', 'セキュリティ',
        '外部コマンドを実行しています',
        '入力値の連結やshell=Trueの使用は、コマンドインジェクションにつながる場合があります。',
        '引数配列を使い、shell=Trueを避け、入力値を検証してください。', 'py-subprocess');
      pushGlobal(/\bshell\s*=\s*True\b/g, 'critical', 'セキュリティ', 'shell=Trueでコマンドを実行しています',
        'シェル経由の実行は、入力値に記号が混ざると別のコマンドまで実行されてしまいます。',
        'shell=False（既定）にして、コマンドと引数を配列で渡してください。', 'py-shell-true',
        function (m) {
          return /subprocess|Popen/.test(masked.slice(Math.max(0, m.index - 300), m.index));
        });
      pushMatches(/\.execute(?:many)?\s*\(\s*f["']/, 'warning', 'セキュリティ',
        'SQL文をf文字列で組み立てています',
        '値を文字列に埋め込むと、入力次第でSQLの意味が変わってしまう（SQLインジェクション）危険があります。',
        'プレースホルダー（? や %s）を使い、値は引数として別に渡してください。', 'py-sql-fstring');
      pushMatches(/\.execute(?:many)?\s*\(\s*["'][^"']*["']\s*(?:\+|%)/, 'warning', 'セキュリティ',
        'SQL文を文字列連結で組み立てています',
        '値を文字列に埋め込むと、入力次第でSQLの意味が変わってしまう（SQLインジェクション）危険があります。',
        'プレースホルダー（? や %s）を使い、値は引数として別に渡してください。', 'py-sql-concat');
      pushMatches(/\bhashlib\.(?:md5|sha1)\s*\(/, 'warning', 'セキュリティ',
        '弱いハッシュ方式（MD5／SHA-1）を使っています',
        'MD5やSHA-1は衝突を作れることが知られており、パスワードや改ざん検知には向きません。',
        '用途に応じてSHA-256以上、パスワード保存なら専用の方式を検討してください。単なるチェックサムなら問題にならない場合もあります。',
        'py-weak-hash');
      pushMatches(/\bverify\s*=\s*False\b/, 'warning', 'セキュリティ',
        'TLS証明書の検証を無効にしています',
        'verify=Falseにすると、なりすましサーバーとの通信に気付けなくなります。',
        '証明書の問題を直して検証を有効に戻してください。自己署名証明書ならCA証明書を指定する方法があります。',
        'py-verify-false');
      pushMatches(/\b(?:CERT_NONE|_create_unverified_context)\b/, 'warning', 'セキュリティ',
        'TLS証明書の検証を無効にしています',
        '証明書を検証しないと、なりすましサーバーとの通信に気付けなくなります。',
        '証明書を検証する設定に戻してください。', 'py-cert-none');
      pushMatches(/\bDEBUG\s*=\s*True\b/, 'warning', '設定', 'DEBUG=Trueになっています',
        'デバッグ表示が有効なまま公開されると、内部情報が画面に出てしまう場合があります。',
        '公開環境ではFalseにし、環境ごとに設定を切り替えてください。', 'py-debug-true');
      pushMatches(/\.run\s*\([^)]*\bdebug\s*=\s*True\b/, 'warning', '設定',
        'デバッグモードでサーバーを起動しています',
        '開発用デバッガーが有効なまま公開されると、重大な情報漏えいやコード実行につながる場合があります。',
        '公開環境ではdebug=Falseにしてください。', 'py-run-debug');
      pushMatches(/\bexcept\s*:/, 'warning', '例外処理', '例外を無条件に捕捉しています',
        'KeyboardInterruptやSystemExitまで捕捉し、問題を隠してしまう場合があります。',
        '捕捉する例外型を具体的に指定してください。', 'py-bare-except');
      pushMatches(/\bexcept\s+Exception\b/, 'info', '例外処理', '広い範囲の例外を捕捉しています',
        '予期しない不具合まで隠してしまう可能性があります。',
        '回復可能な例外だけを捕捉し、必要なログを残してください。', 'py-broad-except');
      pushGlobal(/\bexcept\b[^:\n]*:\s*(?:pass\b|\n[ \t]+pass\b)/g, 'warning', '例外処理',
        '例外を握りつぶしています（except: pass）',
        '失敗しても何も起きないため、不具合に気付けず、原因調査が難しくなります。',
        '少なくともログに残すか、回復できない場合は例外をそのまま伝えてください。', 'py-except-pass');
      pushGlobal(/\bdef\s+[A-Za-z_]\w*\s*\([^)]*=\s*(?:\[\s*\]|\{\s*\}|set\s*\(\s*\))/g,
        'warning', '品質', '引数の既定値に変更可能な値（[]や{}）を使っています',
        '既定値のリストや辞書は呼び出しのたびに使い回されるため、前回の変更が次回に残ってしまいます。',
        '既定値をNoneにして、関数の中で新しいリストや辞書を作ってください。', 'py-mutable-default');
      pushMatches(/(?:[=!]=\s*None\b|\bNone\s*[=!]=)/, 'info', '品質', 'Noneとの比較に == ／ != を使っています',
        '== は相手の __eq__ によって結果が変わる場合があり、Noneの判定には向きません。',
        'is None ／ is not None を使ってください。', 'py-none-compare');
    } else if (mode === 'javascript' || mode === 'web') {
      pushMatches(/\beval\s*\(/, 'critical', 'セキュリティ', 'evalを使用しています',
        '文字列をJavaScriptとして実行するため、コード注入の危険があります。',
        'JSON.parseや明示的な関数・データ処理に置き換えてください。', 'js-eval');
      pushMatches(/\bnew\s+Function\s*\(|\bFunction\s*\(\s*["'`]/, 'critical', 'セキュリティ',
        'Functionコンストラクタでコードを生成しています',
        'evalと同様に、文字列をコードとして実行するためコード注入の危険があります。',
        '通常の関数定義やデータ処理に置き換えてください。', 'js-new-function');
      pushMatches(/\bset(?:Timeout|Interval)\s*\(\s*["'`]/, 'warning', 'セキュリティ',
        'setTimeout／setIntervalに文字列を渡しています',
        '文字列はevalのように実行されるため、コード注入の危険があります。',
        '関数そのものを渡してください（例：setTimeout(() => …, 1000)）。', 'js-settimeout-string');
      pushMatches(/\.(?:innerHTML|outerHTML)\s*\+?=/, 'warning', 'セキュリティ',
        'innerHTMLへ値を代入しています',
        '外部入力を直接入れると、スクリプトが埋め込まれるXSSにつながる可能性があります。',
        'テキストならtextContentを使い、HTMLが必要なら信頼できるサニタイザーを使用してください。', 'js-innerhtml');
      pushMatches(/\binsertAdjacentHTML\s*\(|\bdangerouslySetInnerHTML\b/, 'warning', 'セキュリティ',
        'HTML文字列をそのまま差し込んでいます',
        '外部入力が混ざると、スクリプトが埋め込まれるXSSにつながる可能性があります。',
        'textContentやDOM APIで組み立てるか、信頼できるサニタイザーを使用してください。', 'js-insert-html');
      pushMatches(/\bdocument\.write(?:ln)?\s*\(/, 'warning', '保守性', 'document.writeを使用しています',
        '読み込み後の呼び出しは文書を置き換えるなど、予期しない挙動になる場合があります。',
        'DOM APIで要素を作成・更新してください。', 'js-document-write');
      pushMatches(/\bdebugger\s*;?/, 'warning', 'デバッグ', 'debugger文が残っています',
        '実行環境によって処理が停止し、利用者の操作を妨げることがあります。',
        '確認後に削除してください。', 'js-debugger');
      pushMatches(/\bconsole\.(?:log|debug)\s*\(/, 'info', 'デバッグ', 'デバッグ出力が残っています',
        '本番画面のコンソールに内部情報が出る場合があります。',
        '必要なログだけ残し、機密情報を出力しないようにしてください。', 'js-console');
      pushGlobal(/\bcatch\s*(?:\([^)]*\))?\s*\{\s*\}/g, 'warning', '例外処理',
        '例外を握りつぶしています（空のcatch）',
        '失敗しても何も起きないため、不具合に気付けず、原因調査が難しくなります。',
        '少なくともログに残すか、回復できない場合は例外を投げ直してください。', 'js-empty-catch',
        function (m) { return !/\/\*|\/\//.test(src.slice(m.index, m.index + m[0].length)); });
    } else if (mode === 'c') {
      pushMatches(/\b(?:gets|strcpy|strcat|sprintf|vsprintf)\s*\(/, 'critical', 'メモリ安全性',
        '境界チェックが不十分になりやすい関数を使用しています',
        '入力長や出力先サイズを誤ると、バッファオーバーフローにつながります。',
        'サイズを検査できる設計にし、snprintf等や明示的な境界チェックを検討してください。', 'c-unsafe-func');
      pushMatches(/\b(?:scanf|sscanf|fscanf)\s*\(/, 'warning', '入力検証', 'scanf系の入力処理があります',
        '書式指定や配列幅が不適切だと、メモリ破壊や入力失敗につながります。',
        '戻り値を確認し、文字列には幅指定（例：%63s）を付けてください。', 'c-scanf');
      pushMatches(/\bsystem\s*\(/, 'warning', 'セキュリティ', 'system()で外部コマンドを実行しています',
        '入力値が混ざると、意図しないコマンドまで実行されてしまいます。',
        '固定のコマンドだけにするか、引数を分けて渡せる方法を検討し、入力値を検証してください。', 'c-system');
      pushMatches(/\bprintf\s*\(\s*[A-Za-z_]\w*\s*\)/, 'warning', 'セキュリティ',
        'printfに変数をそのまま渡しています',
        '文字列の中の % が書式として解釈され、メモリ読み取りや破壊につながる場合があります。',
        'printf("%s", 変数) の形にしてください。', 'c-printf-format');
      maskedLines.forEach(function (line, i) {
        var m = /([A-Za-z_]\w*)\s*=\s*(?:\([^)]*\)\s*)?(?:malloc|calloc|realloc)\s*\(/.exec(line);
        if (!m) return;
        var v = m[1];
        var near = maskedLines.slice(i, i + 5).join('\n');
        var checked = new RegExp(
          '(\\b' + v + '\\s*[=!]=\\s*NULL\\b|\\bNULL\\s*[=!]=\\s*' + v + '\\b|!\\s*' + v + '\\b|\\bif\\s*\\(\\s*' + v + '\\s*\\))'
        ).test(near);
        if (!checked) {
          add('warning', 'メモリ管理', i + 1, 'メモリ確保の失敗（NULL）を確認していません',
            '確保に失敗するとNULLが返り、そのまま使うとプログラムが落ちてしまいます。',
            '確保直後にNULLかどうか確認し、失敗時の処理を書いてください。解放（free）の漏れも合わせて確認してください。',
            'c-malloc-null');
        }
      });
    } else if (mode === 'java' || mode === 'kotlin') {
      pushMatches(/\bRuntime\.getRuntime\(\)\.exec\s*\(|\bProcessBuilder\s*\(/, 'warning', 'セキュリティ',
        '外部プロセスを起動しています',
        '入力値がコマンド引数へ混ざると、コマンドインジェクションにつながる場合があります。',
        '固定コマンドと引数配列を使い、入力値を検証し、実行権限を最小化してください。', 'jvm-exec');
      pushMatches(/\bObjectInputStream\s*\(|\breadObject\s*\(/, 'warning', 'デシリアライズ',
        'オブジェクトのデシリアライズがあります',
        '信頼できないデータの復元は、危険なオブジェクト生成につながる場合があります。',
        '信頼できる入力に限定し、可能ならJSON等のデータ形式を使用してください。', 'jvm-deserialize');
      pushMatches(/\.printStackTrace\s*\(/, 'info', 'デバッグ', 'printStackTraceが残っています',
        '標準エラーへの直接出力は、ログの集約や本番での確認がしにくくなります。',
        'ロガーで記録するか、利用者向けのメッセージに置き換えてください。', 'jvm-printstacktrace');
      pushGlobal(/\bcatch\s*\([^)]*\)\s*\{\s*\}/g, 'warning', '例外処理',
        '例外を握りつぶしています（空のcatch）',
        '失敗しても何も起きないため、不具合に気付けず、原因調査が難しくなります。',
        '少なくともログに残すか、回復できない場合は例外を投げ直してください。', 'jvm-empty-catch',
        function (m) { return !/\/\*|\/\//.test(src.slice(m.index, m.index + m[0].length)); });
      if (mode === 'kotlin') {
        pushMatches(/!!/, 'info', 'Null安全性', '強制アンラップ（!!）を使っています',
          '値がnullだった場合に、その場で実行時例外になってしまいます。',
          '値が存在する条件を確認し、安全呼び出し（?.）やエルビス演算子（?:）を検討してください。', 'kt-bang-bang');
        pushMatches(/\blateinit\b/, 'info', 'Null安全性', 'lateinitを使っています',
          '初期化前に使われると実行時例外になってしまいます。',
          '初期化のタイミングが保証できるか確認してください。', 'kt-lateinit');
      }
    } else if (mode === 'sql') {
      pushMatches(/\bDROP\s+(?:TABLE|DATABASE|SCHEMA|INDEX|VIEW|USER|ROLE)\b/i, 'critical', '破壊的操作',
        'DROP文があります',
        '対象オブジェクトを削除する破壊的な操作で、データも失われます。',
        '実行環境・対象名・バックアップを確認し、検証環境で先に試してください。', 'sql-drop');
      pushMatches(/\bTRUNCATE\s+(?:TABLE\s+)?[A-Za-z_"`]/i, 'warning', '破壊的操作', 'TRUNCATE文があります',
        'テーブルの全行を削除する操作で、通常はロールバックできません。',
        '対象テーブルとバックアップを確認してください。', 'sql-truncate');
      pushMatches(/\bALTER\s+TABLE\b[^;]*\bDROP\b/i, 'warning', '破壊的操作',
        'ALTER TABLE … DROP があります',
        '列や制約を削除すると、そのデータも失われます。',
        '対象とバックアップを確認し、検証環境で先に試してください。', 'sql-alter-drop');
      pushMatches(/\bGRANT\s+ALL\b/i, 'warning', '権限', 'GRANT ALL（全権限の付与）があります',
        '必要以上の権限を与えると、漏えいや誤操作の被害が大きくなります。',
        '必要な操作だけに絞った権限を付与してください。', 'sql-grant-all');
      /* 文単位の検査：WHEREのないUPDATE／DELETE、SELECT * など */
      var offset = 0;
      masked.split(';').forEach(function (stmt) {
        var stmtStart = offset;
        offset += stmt.length + 1;
        var lead = stmt.length - stmt.replace(/^\s+/, '').length;
        var line = lineAt(stmtStart + lead);
        var head = stmt.replace(/^\s+/, '');
        if (/^UPDATE\b/i.test(head) && !/\bWHERE\b/i.test(stmt)) {
          add('warning', '破壊的操作', line, 'WHEREのないUPDATE文です（全行が対象になります）',
            '条件がないため、テーブルの全行が書き換わってしまいます。',
            '対象を絞るWHERE句を付けてください。全行更新が意図通りなら、その旨をコメントに残すと安全です。',
            'sql-update-no-where');
        }
        if (/^DELETE\b/i.test(head) && !/\bWHERE\b/i.test(stmt)) {
          add('warning', '破壊的操作', line, 'WHEREのないDELETE文です（全行が対象になります）',
            '条件がないため、テーブルの全行が削除されてしまいます。',
            '対象を絞るWHERE句を付けてください。全行削除が意図通りなら、その旨をコメントに残すと安全です。',
            'sql-delete-no-where');
        }
        if (/^(?:UPDATE|DELETE)\b/i.test(head) && /\bWHERE\s+(?:1\s*=\s*1|TRUE\b)/i.test(stmt)) {
          add('warning', '破壊的操作', line, 'WHERE句が常に真になっています（全行が対象になります）',
            'WHERE 1=1 のような条件は、条件がないのと同じで全行が対象になります。',
            '本当に全行が対象でよいか確認してください。', 'sql-where-true');
        }
        if (/^SELECT\s+\*/i.test(head)) {
          add('info', '品質', line, 'SELECT * で全列を取得しています',
            '列が増減すると結果の形が変わり、不要なデータ転送も増えます。',
            '必要な列名を明示してください。調査用の使い捨てクエリなら問題ありません。', 'sql-select-star');
        }
      });
    } else if (mode === 'css') {
      pushMatches(/\bexpression\s*\(/i, 'warning', 'セキュリティ', 'expression() が使われています',
        '古いInternet Explorer向けの、スクリプト実行につながる危険な記述です。',
        '削除し、必要な処理はJavaScript側に書いてください。', 'css-expression');
      pushMatches(/\bbehavior\s*:/i, 'warning', 'セキュリティ', 'behavior プロパティが使われています',
        '古いInternet Explorer向けの、スクリプト実行につながる危険な記述です。',
        '削除してください。', 'css-behavior');
      var importantCount = 0, importantLine = 0;
      maskedLines.forEach(function (line, i) {
        var ms = line.match(/!important\b/g);
        if (ms) { importantCount += ms.length; if (!importantLine) importantLine = i + 1; }
      });
      if (importantCount >= 5) {
        add('info', '品質', importantLine,
          '!important が ' + importantCount + ' か所あります',
          '!important が増えると、後からスタイルを上書きしにくくなり、保守が難しくなります。',
          'セレクタの優先順位（詳細度）で調整できないか確認してください。', 'css-important');
      }
    }

    /* --- 共通の品質検査 --- */
    /* 長い行：文字列・コメントを除いたコード部分の長さで判定する。
       行末空白などの書式はPEP 8チェック等と重なるため、ここでは扱わない。 */
    var longLineLimit = (mode === 'web' || mode === 'css') ? 200 : (mode === 'sql' ? 160 : 120);
    maskedLines.forEach(function (line, i) {
      var effective = line.replace(/\s+/g, ' ').trim().length;
      if (effective > longLineLimit) {
        add('warning', '可読性', i + 1,
          '1行が長すぎます（コード部分で約' + effective + '文字）',
          '長い行は差分確認やレビューが難しくなり、画面幅によって読みにくくなります。',
          '処理のまとまりや引数ごとに改行してください。', 'long-line');
      }
    });
    /* 同じ内容の行の重複（コメント行は除く） */
    var seenLine = {};
    var reportedDup = {};
    origLines.forEach(function (line, i) {
      var t = line.trim();
      if (t.length < 18) return;
      if (maskedLines[i].replace(/\s+/g, ' ').trim().length < 10) return;
      if (/^[}\])]+[;,]?$/.test(t) || /^(else|try|finally)\b/.test(t)) return;
      if (seenLine[t] && !reportedDup[t]) {
        reportedDup[t] = true;
        add('info', '重複', i + 1, '同じ内容の行が ' + seenLine[t] + ' 行目にもあります',
          '重複は修正漏れの原因になることがあります。',
          '共通処理にまとめられるか確認してください。意図した繰り返しなら、そのままで問題ありません。',
          'duplicate-line');
      } else if (!seenLine[t]) {
        seenLine[t] = i + 1;
      }
    });
    /* コメント内の未対応メモ（TODO等はコメントに書くものなので、ここだけコメントを見る） */
    maskedInfo.comments.forEach(function (comment) {
      comment.text.split('\n').forEach(function (part, idx) {
        if (/\b(TODO|FIXME|XXX|HACK)(?=$|[\s:：(（])/i.test(part)) {
          add('info', '保守性', comment.line + idx, '未対応メモ（TODO等）が残っています',
            'TODO等は、未完了の作業が残っている可能性を示します。',
            '対応済みにするか、担当・期限・課題管理番号を記録してください。', 'todo-comment');
        }
      });
    });

    /* 分岐の数の簡易目安（文字列・コメントを除いて数える）。
       詳しい複雑度は便利機能の複雑度表示でも確認できるため、ここでは目安だけ示す。 */
    var complexity = 1;
    var branchRe = mode === 'python'
      ? /\b(?:if|elif|for|while|except|and|or)\b/g
      : /\b(?:if|for|while|case|catch)\b|&&|\|\|/g;
    var bm2;
    branchRe.lastIndex = 0;
    while ((bm2 = branchRe.exec(masked)) !== null) complexity++;

    var rank = { critical: 0, warning: 1, info: 2 };
    findings.sort(function (a, b) {
      return rank[a.severity] - rank[b.severity] || a.line - b.line;
    });
    var counts = { critical: 0, warning: 0, info: 0 };
    findings.forEach(function (f) { counts[f.severity]++; });
    return {
      lang: MODE_LABEL[mode], mode: mode, skipped: false,
      lines: origLines.length, nonEmpty: nonEmpty, complexity: complexity,
      findings: findings, totalFindings: findings.length, counts: counts
    };
  }

  root.GengoQuality = {
    scan: scan,
    getRuntimeEvents: function () { return events.slice(); },
    _mask: function (source, langName) {
      var mode = normalizeLang(langName) || 'python';
      return maskSource(String(source == null ? '' : source).replace(/\r\n?/g, '\n'), mode).masked;
    }
  };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = root.GengoQuality;
  }
  if (!hasDom) return;

  /* ---------- 画面まわり ---------- */
  var DISPLAY_LIMIT = 200;
  var AUTO_MAX_CHARS = 200000;
  var AUTO_MAX_LINES = 10000;
  var latest = null;
  var latestKey = null;
  var autoTimer = null;
  var autoStateNote = '';

  function editorEl() { return $('editor'); }
  function resultsEl() { return $('proQualityResults'); }
  function autoChecked() {
    var el = $('btnProQualityAuto');
    return !!(el && el.checked);
  }
  function currentKey() {
    var ed = editorEl();
    return currentMode() + '\n' + (ed ? ed.value : '');
  }

  function render(report) {
    var out = resultsEl();
    if (!out) return;
    var c = report.counts;
    var total = report.totalFindings;
    function pill(n, label, cls) {
      return '<span class="pq-pill pq-pill-' + cls + '">' + label + ' ' + n + '</span>';
    }
    var html = '<div class="pq-summary"><strong>' + esc(report.lang) + ' 診断結果</strong>' +
      '<div>' + pill(c.critical, '重大', 'critical') + pill(c.warning, '警告', 'warning') +
      pill(c.info, '参考', 'info') + '<span class="pq-pill">合計 ' + total + '件</span></div>' +
      '<small>総 ' + report.lines + ' 行／空行以外 ' + report.nonEmpty + ' 行' +
      (report.mode !== 'sql' && report.mode !== 'css'
        ? '／分岐の数の簡易目安 ' + report.complexity + '（詳しい複雑度は便利機能でも確認できます）'
        : '') +
      '</small>' +
      '<small>文法チェック・書式チェックとは別に、危険な記述と保守上の問題に絞った補助診断です。' +
      '文字列・コメントの中の記述は原則として指摘しません（TODO等のメモと、鍵らしき文字列そのものは例外）。' +
      '指摘をクリックすると該当行へ移動します。</small></div>';
    if (!total) {
      html += '<p class="pq-good">この診断では指摘事項は見つかりませんでした。' +
        'ルールベースの補助診断のため、安全性・正確性を保証するものではありません。</p>';
    } else {
      var shown = report.findings.slice(0, DISPLAY_LIMIT);
      var sevLabel = { critical: '重大', warning: '警告', info: '参考' };
      html += '<ol class="pq-list">' + shown.map(function (f) {
        return '<li class="pq-item pq-' + f.severity + '" data-pq-line="' + f.line +
          '" data-pq-sev="' + f.severity + '" title="クリックで ' + f.line + ' 行目へ移動">' +
          '<div class="pq-head"><span class="pq-sev pq-sev-' + f.severity + '">' + sevLabel[f.severity] + '</span>' +
          '<b>' + esc(f.title) + '</b> <span class="pq-meta">行 ' + f.line + '・' + esc(f.category) + '</span>' +
          '<button type="button" class="pq-jump" data-pq-line="' + f.line + '" data-pq-sev="' + f.severity +
          '">📍 この行へ</button></div>' +
          '<p><b>なぜ：</b>' + esc(f.why) + '</p>' +
          '<p><b>改善：</b>' + esc(f.fix) + '</p></li>';
      }).join('') + '</ol>';
      if (total > shown.length) {
        html += '<p class="pq-more">指摘は全部で ' + total + ' 件あります。表示は重大・警告を優先して先頭 ' +
          shown.length + ' 件までとし、残り ' + (total - shown.length) +
          ' 件は表示を省略しています（件数は実数です）。上から直して再診断すると、残りも確認できます。</p>';
      }
    }
    if (events.length) {
      html += '<details class="pq-events"><summary>アプリ実行中に記録したエラー・負荷イベント（' +
        events.length + '件）</summary><ul>' +
        events.slice(-20).map(function (e) {
          return '<li>' + esc(e.time) + ' [' + esc(e.type) + '] ' + esc(e.message) + '</li>';
        }).join('') + '</ul></details>';
    }
    out.innerHTML = html;
  }

  function showNote(message) {
    var out = resultsEl();
    if (out) out.innerHTML = '<p class="note">' + esc(message) + '</p>';
  }
  function guardMessage(mode) {
    return MODE_LABEL[mode] + 'モードでは品質診断の対象外です。コードのモード（Python・C言語・Web・Kotlin・Java・JavaScript・SQL・CSS）に切り替えてから実行してください。';
  }

  /* --- 該当行の色付け（ブロック画面の色付けと同じ方式） --- */
  var hlLine = 0, hlSev = 'info', hlAt = 0;
  function applyHighlight() {
    var backdrop = $('backdrop'), gutter = $('gutter');
    if (backdrop) {
      Array.prototype.forEach.call(backdrop.querySelectorAll('.line'), function (el, i) {
        var on = hlLine > 0 && i + 1 === hlLine;
        el.classList.toggle('pq-hl', on);
        el.classList.toggle('pq-hl-critical', on && hlSev === 'critical');
        el.classList.toggle('pq-hl-warning', on && hlSev === 'warning');
        el.classList.toggle('pq-hl-info', on && hlSev === 'info');
      });
    }
    if (gutter) {
      Array.prototype.forEach.call(gutter.querySelectorAll('span'), function (el, i) {
        el.classList.toggle('pq-hl', hlLine > 0 && i + 1 === hlLine);
      });
    }
  }
  function clearHighlight() {
    if (!hlLine) return;
    hlLine = 0;
    applyHighlight();
  }
  function jumpToLine(lineNo, severity) {
    var ed = editorEl();
    if (!ed) return;
    var lines = ed.value.split('\n');
    var target = Math.max(1, Math.min(lineNo || 1, lines.length));
    hlLine = target;
    hlSev = severity || 'info';
    hlAt = Date.now();
    var start = 0;
    for (var i = 0; i < target - 1; i++) start += lines[i].length + 1;
    var end = start + (lines[target - 1] || '').length;
    try { ed.focus({ preventScroll: true }); } catch (_) { ed.focus(); }
    try { ed.setSelectionRange(start, end); } catch (_) { /* 選択できない環境では色付けだけ */ }
    var backdrop = $('backdrop');
    var rect = ed.getBoundingClientRect();
    var visH = Math.max(120, Math.min(ed.clientHeight, window.innerHeight - Math.max(rect.top, 0)));
    var lineEl = backdrop ? backdrop.querySelectorAll('.line')[target - 1] : null;
    if (lineEl) {
      ed.scrollTop = Math.max(0, lineEl.offsetTop - visH / 2);
    } else {
      var lh = parseFloat(getComputedStyle(ed).lineHeight) || 22.4;
      ed.scrollTop = Math.max(0, (target - 1) * lh - visH / 2);
    }
    ed.scrollLeft = 0;
    try { ed.dispatchEvent(new Event('scroll')); } catch (_) { /* 同期は既存処理に任せる */ }
    if (rect.bottom < 80 || rect.top > window.innerHeight - 80) {
      try { ed.scrollIntoView({ block: 'center' }); } catch (_) { ed.scrollIntoView(); }
    }
    applyHighlight();
    /* 背景の描き直しが遅れても色が付くよう、少し後にもう一度付ける */
    setTimeout(applyHighlight, 60);
    setTimeout(applyHighlight, 250);
  }

  function runScan() {
    var ed = editorEl();
    if (!ed) return null;
    var mode = currentMode();
    if (isFileMode(mode)) {
      latest = null;
      latestKey = null;
      clearHighlight();
      showNote(guardMessage(mode));
      return null;
    }
    latest = scan(ed.value, mode);
    latestKey = currentKey();
    autoStateNote = '';
    render(latest);
    return latest;
  }
  function cancelAuto() {
    if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
  }
  function scheduleAuto() {
    if (!autoChecked()) return;
    cancelAuto();
    /* 入力のたびに走らせず、500msあけてから1回だけ診断する */
    autoTimer = setTimeout(function () {
      autoTimer = null;
      if (!autoChecked()) return;
      var ed = editorEl();
      if (!ed) return;
      var mode = currentMode();
      if (isFileMode(mode)) {
        if (autoStateNote !== 'file') { autoStateNote = 'file'; showNote(guardMessage(mode)); }
        return;
      }
      var lineCount = ed.value ? ed.value.split('\n').length : 0;
      if (ed.value.length > AUTO_MAX_CHARS || lineCount > AUTO_MAX_LINES) {
        if (autoStateNote !== 'large') {
          autoStateNote = 'large';
          showNote('コードが大きいため、自動再診断は停止しています（' + AUTO_MAX_CHARS.toLocaleString() +
            '文字／' + AUTO_MAX_LINES.toLocaleString() + '行まで）。必要なときに「品質診断を実行」を押してください。');
        }
        return;
      }
      runScan();
    }, 500);
  }

  function exportReport() {
    var ed = editorEl();
    if (!ed) return;
    var mode = currentMode();
    if (isFileMode(mode)) {
      showNote(guardMessage(mode));
      return;
    }
    if (!latest || latestKey !== currentKey()) runScan();
    if (!latest) return;
    var verEl = $('appVerNum');
    var payload = {
      product: '言語職人 Professional 品質・セキュリティ診断',
      generatedAt: new Date().toISOString(),
      version: verEl ? verEl.textContent : '',
      note: 'ルールベースの補助診断です。文字列・コメント内は原則として除外しています。指摘は全件を含みます。',
      report: latest,
      runtimeEvents: events.slice()
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'gengo-quality-report-' + new Date().toISOString().replace(/[:.]/g, '-') + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function init() {
    if (root.__gengoQualityInit) return;
    root.__gengoQualityInit = true;
    var ed = editorEl();

    /* パネルがメニュー内へ移動しても動くよう、documentで受け取る */
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var jump = t.closest('[data-pq-line]');
      if (jump && resultsEl() && resultsEl().contains(jump)) {
        var lineNo = parseInt(jump.getAttribute('data-pq-line'), 10) || 1;
        var sev = jump.getAttribute('data-pq-sev') || 'info';
        /* メニューがエディタを覆うので、先に閉じてから移動する */
        if (typeof root.gengoCloseMenus === 'function') {
          try { root.gengoCloseMenus(); } catch (_) { /* 閉じられなくても移動はする */ }
          setTimeout(function () { jumpToLine(lineNo, sev); }, 60);
        } else {
          jumpToLine(lineNo, sev);
        }
        return;
      }
      if (t.closest('#btnProQualityScan')) { clearHighlight(); runScan(); return; }
      if (t.closest('#btnProQualityExport')) { exportReport(); return; }
      if (t.closest('#btnProQualityClear')) {
        cancelAuto();
        latest = null;
        latestKey = null;
        autoStateNote = '';
        clearHighlight();
        showNote('診断結果をクリアしました。コードの検査は必要なときに実行してください。');
        return;
      }
      if (t.closest('[id^="modeBtn"]')) {
        /* モード切替後は前のモードの結果を残さない */
        setTimeout(function () {
          cancelAuto();
          clearHighlight();
          if (autoChecked()) { scheduleAuto(); return; }
          if (latest && latest.mode !== currentMode()) {
            latest = null;
            latestKey = null;
            showNote('モードが変わりました。「品質診断を実行」で現在のモードのコードを診断してください。');
          }
        }, 80);
      }
    });
    document.addEventListener('change', function (e) {
      if (e.target && e.target.id === 'btnProQualityAuto') {
        if (e.target.checked) scheduleAuto();
        else cancelAuto();
      }
    });
    /* 折りたたみパネルを開いたとき、内容が変わっていればその場で診断する */
    document.addEventListener('toggle', function (e) {
      var panel = $('proQualityPanel');
      if (!panel || e.target !== panel || !panel.open) return;
      var mode = currentMode();
      if (isFileMode(mode)) { showNote(guardMessage(mode)); return; }
      var ed2 = editorEl();
      if (!ed2) return;
      if (latestKey === currentKey()) return;
      if (ed2.value.length > AUTO_MAX_CHARS) return;
      runScan();
    }, true);

    if (ed) {
      ed.addEventListener('input', function (e) {
        if (e.isTrusted) clearHighlight();
        scheduleAuto();
      });
      ed.addEventListener('click', function () {
        if (Date.now() - hlAt > 400) clearHighlight();
      });
      ed.addEventListener('keydown', function (e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key && (e.key.length === 1 ||
            /^(Enter|Backspace|Delete|ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Home|End|PageUp|PageDown|Tab)$/.test(e.key))) {
          clearHighlight();
        }
      });
    }
    /* エディタ背景が描き直されても色付けを保つ */
    var backdrop = $('backdrop');
    if (backdrop && root.MutationObserver) {
      var applying = false;
      new MutationObserver(function () {
        if (applying || !hlLine) return;
        applying = true;
        applyHighlight();
        applying = false;
      }).observe(backdrop, { childList: true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
