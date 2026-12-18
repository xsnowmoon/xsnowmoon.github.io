/* フローチャート（Ver.20261218-01）
   メニューバー（上部バー）の「フローチャート」から開く。
   メニューバーの並びは ファイル／編集／表示／移動／機能／
   フローチャート／ヘルプ（フローチャートはヘルプの前）。
   現在のコードを簡易解析して、開始／終了・処理・入出力・条件分岐
   （はい／いいえ、switch／match の各ケース）・繰り返し・関数呼び出し
   などの図形で表示する。図形をクリックすると、その図形が色付き、
   対応するコードの行へ飛んで、その行が少し色付く。コード側を
   クリックすると対応する図形へスクロールして色付く。図形を選んで
   編集（内容変更・ステップ追加・分岐追加・削除）すると、差分を
   確認してからコードへ反映できる（双方向）。
   パネル上部の「HTML出力」「PDF出力」で、図形・流れ線・分岐ラベル・
   記号説明・元のコードを付けた単体HTMLと、A4に収まるPDFを保存できる。
   出力したHTMLでは図形をクリックすると対応するコード行が色付きで
   表示される（コード行クリックで図形へ戻ることもできる）。
   対応：Python／C言語／Web（<script>内のJavaScript）／Kotlin／Java／JavaScript／SQL／CSS。
   簡易解析のため、複雑な式・例外の流れ・goto等は処理として表示する
   場合がある。その旨はパネル内にも表示する。 */
(function () {
  'use strict';
  var editor = document.getElementById('editor');
  var backdrop = document.getElementById('backdrop');
  var gutter = document.getElementById('gutter');
  if (!editor) return;
  var MAX_NODES = 280;
  var nodeCount = 0, truncated = false;
  var nodes = [];           /* {id,kind,label,line,endLine,el} */
  var selectedId = null;
  var hlStart = 0, hlEnd = 0;
  var zoom = 1, baseW = 0, baseH = 0, userZoom = false;
  var lastChart = null; /* 出力用に最後に生成した図を保持 */
  var MODE_LABEL = { python: 'Python', c: 'C言語', web: 'Web（JavaScript部分）', kotlin: 'Kotlin', java: 'Java', javascript: 'JavaScript', sql: 'SQL', css: 'CSS' };

  function mode() { return window.__gengoMode || 'python'; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function cleanLabel(s) {
    s = String(s || '').replace(/\s+/g, ' ').trim();
    if (s.length > 90) s = s.slice(0, 90) + '…';
    return s || '（処理）';
  }
  function mkNode(kind, label, line, endLine, role) {
    nodeCount++;
    if (nodeCount > MAX_NODES) { truncated = true; return null; }
    var n = { type: 'node', id: 'fc' + nodeCount, kind: kind,
      label: cleanLabel(label), line: line || 1, endLine: endLine || line || 1,
      role: role || ((kind === 'decision' || kind === 'loop' || kind === 'def') ? 'header' : 'stmt') };
    nodes.push(n);
    return n;
  }
  function seq(items) { return { type: 'seq', items: items.filter(Boolean) }; }

  /* ============ Python 解析（字下げでブロック判定） ============ */
  function stripPyComment(s) {
    var q = null;
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (q) { if (c === '\\') i++; else if (c === q) q = null; }
      else if (c === '"' || c === "'") q = c;
      else if (c === '#') return s.slice(0, i);
    }
    return s;
  }
  function bracketDepth(s) {
    var d = 0, q = null;
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (q) { if (c === '\\') i++; else if (c === q) q = null; }
      else if (c === '"' || c === "'") q = c;
      else if ('([{'.indexOf(c) >= 0) d++;
      else if (')]}'.indexOf(c) >= 0) d--;
    }
    return d;
  }
  function pyLogicalLines(code) {
    var raw = code.split('\n'), out = [], i = 0;
    while (i < raw.length) {
      var first = raw[i];
      var text = first.replace(/\t/g, '    ');
      var indent = (text.match(/^ */) || [''])[0].length;
      var body = text.trim();
      var start = i + 1, end = i + 1;
      if (!body || body[0] === '#') { i++; continue; }
      var joined = body;
      while (i + 1 < raw.length &&
             (bracketDepth(stripPyComment(joined)) > 0 || /\\\s*$/.test(joined))) {
        i++; end = i + 1;
        joined += ' ' + raw[i].trim().replace(/\\\s*$/, '');
      }
      out.push({ indent: indent, text: joined, line: start, endLine: end });
      i++;
    }
    return out;
  }
  function pyClassify(text, line, endLine) {
    var t = stripPyComment(text).trim().replace(/;$/, '');
    if (/^(return|break|continue|raise|yield)\b/.test(t)) return mkNode('jump', t, line, endLine);
    if (/\bprint\s*\(/.test(t) || /\binput\s*\(/.test(t)) return mkNode('io', t, line, endLine);
    if (/^(await\s+)?[\w.]+\s*\(.*\)$/.test(t)) return mkNode('call', t, line, endLine);
    return mkNode('process', t, line, endLine);
  }
  function parsePython(code) {
    var lines = pyLogicalLines(code), pos = 0;
    function peek() { return lines[pos] || null; }
    function headerText(t) { return stripPyComment(t).trim().replace(/:\s*$/, ''); }
    function parseBlock(indent) {
      var items = [];
      while (pos < lines.length) {
        var ln = lines[pos];
        if (ln.indent < indent) break;
        if (ln.indent > indent) { /* 想定外の深い字下げは処理として取り込む */
          items.push(pyClassify(ln.text, ln.line, ln.endLine)); pos++; continue;
        }
        var t = headerText(ln.text);
        var m;
        if (/^if\b/.test(t)) { items.push(parseIf(indent)); }
        else if (/^(for|while)\b/.test(t)) {
          pos++;
          var loopNode = mkNode('loop', t, ln.line, ln.endLine);
          var body = parseChild(indent);
          var elseBody = null;
          if (peek() && peek().indent === indent && /^else\b/.test(headerText(peek().text))) {
            pos++; elseBody = parseChild(indent);
          }
          items.push({ type: 'loop', node: loopNode, body: body, elseBody: elseBody });
        } else if (/^(async\s+def|def|class)\b/.test(t)) {
          pos++;
          var defNode = mkNode('def', t, ln.line, ln.endLine);
          items.push({ type: 'container', node: defNode, body: parseChild(indent),
            label: /^class\b/.test(t) ? 'クラスの中' : '関数の中' });
        } else if (/^try\b/.test(t)) {
          pos++;
          var branches = [{ label: '通常', line: ln.line, body: parseChild(indent) }];
          while (peek() && peek().indent === indent &&
                 /^(except|finally|else)\b/.test(headerText(peek().text))) {
            var h = peek(); pos++;
            branches.push({ label: headerText(h.text), line: h.line, body: parseChild(indent) });
          }
          items.push({ type: 'switch', node: mkNode('decision', 'try（例外が起きるか）', ln.line, ln.endLine),
            cases: branches });
        } else if (/^match\b/.test(t)) {
          pos++;
          var cases = [];
          while (peek() && peek().indent > indent) {
            var cIndent = peek().indent;
            if (/^case\b/.test(headerText(peek().text))) {
              var cl = peek(); pos++;
              cases.push({ label: headerText(cl.text), line: cl.line, body: parseChild(cIndent) });
            } else { pos++; }
          }
          items.push({ type: 'switch', node: mkNode('decision', t, ln.line, ln.endLine), cases: cases });
        } else if (/^(with|async\s+with)\b/.test(t)) {
          pos++;
          items.push({ type: 'container', node: mkNode('process', t, ln.line, ln.endLine, 'header'),
            body: parseChild(indent), label: 'with の中' });
        } else if (/^(elif|else|except|finally|case)\b/.test(t)) {
          break; /* 親側で処理する */
        } else {
          /* 1行に ; で複数文がある場合は分ける */
          stripPyComment(ln.text).split(';').forEach(function (part) {
            if (part.trim()) items.push(pyClassify(part, ln.line, ln.endLine));
          });
          pos++;
          /* 直後に深い字下げが続く場合（想定外）は取り込む */
          if (peek() && peek().indent > indent) items.push(parseBlock(peek().indent));
        }
        if (truncated) break;
      }
      return seq(items);
    }
    function parseChild(parentIndent) {
      var nx = peek();
      if (!nx || nx.indent <= parentIndent) {
        /* 同じ行に書かれた処理（if x: print(x) 等）は簡易に空扱い */
        return seq([]);
      }
      return parseBlock(nx.indent);
    }
    function parseIf(indent) {
      var ln = lines[pos]; pos++;
      var node = mkNode('decision', headerText(ln.text), ln.line, ln.endLine);
      var thenBody = parseChild(indent);
      var elseBody = null;
      var nx = peek();
      if (nx && nx.indent === indent && /^elif\b/.test(headerText(nx.text))) {
        elseBody = seq([parseIf(indent)]);
      } else if (nx && nx.indent === indent && /^else\b/.test(headerText(nx.text))) {
        pos++; elseBody = parseChild(indent);
      }
      return { type: 'if', node: node, thenBody: thenBody, elseBody: elseBody };
    }
    return parseBlock(lines.length ? lines[0].indent : 0);
  }

  /* ============ 波括弧言語（C／JavaScript／Kotlin）解析 ============ */
  function braceTokens(code, lineOffset, kotlin) {
    var toks = [], buf = '', bufLine = 1, line = 1, i = 0;
    var state = null; /* ' " ` // /* */
    function flush(type) {
      var text = buf.replace(/\s+/g, ' ').trim();
      if (text || type !== 'stmt') {
        toks.push({ text: text, type: type, line: bufLine + lineOffset, endLine: line + lineOffset });
      }
      buf = ''; bufLine = line;
    }
    var paren = 0;
    while (i < code.length) {
      var c = code[i], c2 = code.substr(i, 2);
      if (c === '\n') {
        if (!state && kotlin && paren === 0) {
          var t = buf.trim();
          if (t && !/[+\-*\/%=<>!&|?:,.(]$/.test(t) && !/^(else|catch|finally|while)$/.test(t)) flush('stmt');
        }
        if (state === '//') state = null;
        buf += ' '; line++; i++; continue;
      }
      if (state === '//') { i++; continue; }
      if (state === '/*') { if (c2 === '*/') { state = null; i += 2; } else i++; continue; }
      if (state) {
        buf += c;
        if (c === '\\') { if (i + 1 < code.length) { buf += code[i + 1]; i += 2; continue; } }
        else if (c === state) state = null;
        i++; continue;
      }
      if (c2 === '//') { state = '//'; i += 2; continue; }
      if (c2 === '/*') { state = '/*'; i += 2; continue; }
      if (c === '"' || c === "'" || c === '`') {
        if (!buf.trim()) bufLine = line;
        state = c; buf += c; i++; continue;
      }
      if (c === '#' && !buf.trim()) { /* Cのプリプロセッサ行 */
        var eol = code.indexOf('\n', i);
        if (eol < 0) eol = code.length;
        bufLine = line; buf = code.slice(i, eol); flush('stmt');
        i = eol; continue;
      }
      if (!buf.trim() && !/\s/.test(c)) bufLine = line;
      if (c === '(') paren++;
      if (c === ')') paren = Math.max(0, paren - 1);
      if (paren === 0 && c === '{') { flush('open'); i++; bufLine = line; continue; }
      if (paren === 0 && c === '}') { flush('stmt'); flush('close'); i++; bufLine = line; continue; }
      if (paren === 0 && c === ';') { buf += c; flush('stmt'); i++; bufLine = line; continue; }
      buf += c; i++;
    }
    flush('stmt');
    return toks.filter(function (t) { return t.type !== 'stmt' || t.text; });
  }
  function braceClassify(text, line, endLine) {
    var t = text.replace(/;$/, '').trim();
    if (/^(return|break|continue|throw|goto)\b/.test(t)) return mkNode('jump', t, line, endLine);
    if (/\b(printf|scanf|puts|putchar|gets|fgets|console\.log|alert|prompt|document\.write|println|print|readLine|readln)\s*\(/.test(t) ||
        /^(cout|cin)\b/.test(t)) return mkNode('io', t, line, endLine);
    if (/^[\w.]+\s*\(.*\)$/.test(t)) return mkNode('call', t, line, endLine);
    return mkNode('process', t, line, endLine);
  }
  function parseBrace(code, lineOffset, kotlin) {
    var toks = braceTokens(code, lineOffset || 0, kotlin), pos = 0;
    function peek() { return toks[pos] || null; }
    function condOf(t) {
      var m = t.match(/\(([\s\S]*)\)\s*$/);
      return m ? m[1].trim() : t;
    }
    function parseBody() {
      var nx = peek();
      if (!nx) return seq([]);
      if (nx.type === 'open') { pos++; return parseSeq(true); }
      if (nx.type === 'close') return seq([]);
      return seq([parseOne()]);
    }
    function parseSeq(inBlock) {
      var items = [];
      while (pos < toks.length) {
        if (peek().type === 'close') { if (inBlock) pos++; break; }
        items.push(parseOne());
        if (truncated) break;
      }
      return seq(items);
    }
    function parseSwitch(headerTok) {
      /* { の中身を case/default ごとに分ける */
      var cases = [], cur = null;
      if (peek() && peek().type === 'open' && !peek().text) pos++;
      while (pos < toks.length && peek().type !== 'close') {
        var tk = peek();
        var cm = tk.text.match(/^(case\s+[^:]+|default)\s*:\s*([\s\S]*)$/) ||
          tk.text.match(/^(.+?)\s*->\s*([\s\S]*)$/); /* Kotlin when の枝 */
        if (cm && tk.type === 'stmt') {
          pos++;
          cur = { label: cm[1].trim(), line: tk.line, items: [] };
          cases.push(cur);
          if (cm[2].trim()) cur.items.push(braceClassify(cm[2], tk.line, tk.endLine));
        } else {
          var item = parseOne();
          if (!cur) { cur = { label: '（先頭）', line: tk.line, items: [] }; cases.push(cur); }
          cur.items.push(item);
        }
        if (truncated) break;
      }
      if (peek() && peek().type === 'close') pos++;
      cases.forEach(function (c) { c.body = seq(c.items); delete c.items; });
      return { type: 'switch',
        node: mkNode('decision', headerTok.text.replace(/\s*\{?\s*$/, ''), headerTok.line, headerTok.endLine),
        cases: cases };
    }
    function parseOne() {
      var tk = toks[pos];
      if (!tk) return seq([]);
      var t = tk.text;
      /* ヘッダ＋{ は「ヘッダ文＋空のopen」か「ヘッダ入りのopen」の
         どちらかになる（例：switch (x) { は後者） */
      var isOpen = tk.type === 'open' ||
        (toks[pos + 1] && toks[pos + 1].type === 'open' && !toks[pos + 1].text);
      var head = t;
      function consumeHead() { pos += (tk.type === 'open' || !isOpen) ? 1 : 2; }
      if (tk.type === 'open' && !t) {
        pos++;
        return { type: 'container', node: mkNode('process', 'ブロック', tk.line, tk.endLine, 'header'),
          body: parseSeq(true), label: 'ブロックの中' };
      }
      if (/^if\b/.test(head) || /^else\s+if\b/.test(head)) {
        consumeHead();
        var thenBody = isOpen ? parseSeq(true) : parseBody();
        var elseBody = null;
        var nx = peek();
        if (nx && /^else\b/.test(nx.text)) {
          if (/^else\s+if\b/.test(nx.text)) elseBody = seq([parseOne()]);
          else {
            var elseWasOpen = nx.type === 'open';
            pos++;
            var nxOpen = (peek() && peek().type === 'open' && !peek().text);
            if (elseWasOpen || nxOpen) { if (nxOpen) pos++; elseBody = parseSeq(true); }
            else elseBody = parseBody();
          }
        }
        return { type: 'if', node: mkNode('decision', 'if (' + condOf(head) + ')', tk.line, tk.endLine),
          thenBody: thenBody, elseBody: elseBody };
      }
      if (/^(for|while)\b/.test(head)) {
        consumeHead();
        var lbody = isOpen ? parseSeq(true) : parseBody();
        return { type: 'loop', node: mkNode('loop', head, tk.line, tk.endLine), body: lbody, elseBody: null };
      }
      if (/^do\b/.test(head)) {
        consumeHead();
        var dbody = isOpen ? parseSeq(true) : parseBody();
        var condTok = peek();
        var condLabel = 'do … while';
        if (condTok && /^while\b/.test(condTok.text)) { condLabel = 'do … ' + condTok.text.replace(/;$/, ''); pos++; }
        return { type: 'loop', node: mkNode('loop', condLabel, tk.line, tk.endLine), body: dbody, elseBody: null };
      }
      if (/^(switch|when)\b/.test(head)) {
        consumeHead();
        return parseSwitch(tk);
      }
      if (/^try\b/.test(head)) {
        consumeHead();
        var branches = [{ label: '通常', line: tk.line, body: isOpen ? parseSeq(true) : parseBody() }];
        while (peek() && /^(catch|finally)\b/.test(peek().text)) {
          var h = peek(); pos++;
          var hOpen = h.type === 'open' || (peek() && peek().type === 'open' && !peek().text);
          if (h.type !== 'open' && hOpen) pos++;
          branches.push({ label: h.text, line: h.line, body: hOpen ? parseSeq(true) : parseBody() });
        }
        return { type: 'switch', node: mkNode('decision', 'try（例外が起きるか）', tk.line, tk.endLine),
          cases: branches };
      }
      if (isOpen && (/^(function|fun|class|struct|enum|interface|object|namespace)\b/.test(head) ||
          /^[\w<>\[\]*&\s]+\b\w+\s*\([^)]*\)\s*(const)?$/.test(head))) {
        pos += (tk.type === 'open' ? 1 : 2);
        return { type: 'container', node: mkNode('def', head, tk.line, tk.endLine),
          body: parseSeq(true), label: /^class|struct|enum|interface|object/.test(head) ? '型の中' : '関数の中' };
      }
      if (isOpen) {
        consumeHead();
        return { type: 'container', node: mkNode('process', head || 'ブロック', tk.line, tk.endLine, 'header'),
          body: parseSeq(true), label: 'ブロックの中' };
      }
      pos++;
      return braceClassify(t, tk.line, tk.endLine);
    }
    return parseSeq(false);
  }
  function parseWeb(code) {
    var re = /<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi, m, parts = [], found = false;
    while ((m = re.exec(code)) !== null) {
      found = true;
      var before = code.slice(0, m.index + m[0].indexOf(m[1]));
      var offset = before.split('\n').length - 1;
      if (m[1].trim()) parts.push(parseBrace(m[1], offset, false));
    }
    if (!found) {
      /* HTMLだけの場合は、タグではなくJSが無いことを示す */
      return { empty: 'Webモードでは <script> の中のJavaScriptをフローチャート化します。' +
        '今のコードには <script> が見つかりませんでした。' };
    }
    return seq(parts);
  }


  /* ============ SQL／CSS 解析（文・ルールごとに図形化） ============ */
  function parseSimple(code, m) {
    var lines = code.split('\n');
    var items = [];
    if (m === 'sql') {
      var buf = [], bufLine = 1;
      function flushSql(endLine) {
        var text = buf.join(' ').replace(/\s+/g, ' ').trim();
        buf = [];
        if (!text) return;
        var kind = 'process';
        if (/\b(WHERE|CASE|HAVING)\b/i.test(text)) kind = 'decision';
        else if (/^SELECT\b/i.test(text)) kind = 'io';
        else if (/^(CREATE|ALTER|DROP)\b/i.test(text)) kind = 'def';
        items.push(mkNode(kind, text, bufLine, endLine));
      }
      lines.forEach(function (line, idx) {
        var t = line.trim();
        if (!buf.length && t) bufLine = idx + 1;
        if (t) buf.push(t);
        if (/;\s*(--.*)?$/.test(t)) flushSql(idx + 1);
      });
      flushSql(lines.length);
      return seq(items);
    }
    /* CSS: ルール（セレクタ { ... }）ごとに図形化。@media等は判断 */
    var depth = 0, startLine = 1, selector = '';
    lines.forEach(function (line, idx) {
      var t = line.trim();
      if (depth === 0 && t && t.indexOf('{') >= 0) {
        selector = t.replace(/\{.*$/, '').trim();
        startLine = idx + 1;
        var kind = /^@(media|container|supports)\b/.test(selector) ? 'decision'
          : /^@/.test(selector) ? 'def' : 'process';
        items.push(mkNode(kind, selector || 'ルール', startLine, idx + 1,
          kind === 'decision' ? 'header' : 'stmt'));
      }
      depth += (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
      if (depth < 0) depth = 0;
    });
    if (!items.length && code.trim()) {
      items.push(mkNode('process', code.trim().split('\n')[0], 1, lines.length));
    }
    return seq(items);
  }

  /* ============ 配置（レイアウト） ============ */
  var KIND_LABEL = { start: '端子', end: '端子', process: '処理', io: '入出力',
    decision: '判断', loop: 'ループ端', call: '定義済み処理', def: '定義済み処理', jump: '処理' };
  function charUnits(s) {
    var u = 0;
    for (var i = 0; i < s.length; i++) u += (s.charCodeAt(i) > 0xff ? 2 : 1);
    return u;
  }
  function wrapLabel(label, kind) {
    var maxU = (kind === 'decision' || kind === 'loop') ? 20 : 27;
    var lines = [], cur = '', u = 0;
    var tokens = String(label).split(/(\s+)/);
    function pushTok(tok) {
      var tu = charUnits(tok);
      if (u + tu > maxU && cur.trim()) { lines.push(cur.trim()); cur = ''; u = 0; }
      if (tu > maxU) {
        for (var i = 0; i < tok.length; i++) {
          var cu = tok.charCodeAt(i) > 0xff ? 2 : 1;
          if (u + cu > maxU && cur.trim()) { lines.push(cur.trim()); cur = ''; u = 0; }
          cur += tok[i]; u += cu;
        }
      } else { cur += tok; u += tu; }
    }
    tokens.forEach(pushTok);
    if (cur.trim()) lines.push(cur.trim());
    if (!lines.length) lines = ['（処理）'];
    if (lines.length > 3) { lines = lines.slice(0, 3); lines[2] = lines[2].replace(/…?$/, '…'); }
    return lines;
  }
  function nodeSize(n) {
    if (n._w) return n;
    var lines = wrapLabel(n.label, n.kind);
    n._lines = lines;
    var maxU = Math.max.apply(null, lines.map(charUnits));
    var textW = maxU * 6.8 + 26;
    if (n.kind === 'decision') { n._w = Math.max(210, textW + 70); n._h = 62 + lines.length * 17; }
    else if (n.kind === 'loop') { n._w = Math.max(200, textW + 44); n._h = 44 + lines.length * 17; }
    else if (n.kind === 'io') { n._w = Math.max(190, textW + 34); n._h = 38 + lines.length * 17; }
    else if (n.kind === 'start' || n.kind === 'end') { n._w = Math.max(150, textW); n._h = 42; }
    else { n._w = Math.max(185, textW); n._h = 36 + lines.length * 17; }
    return n;
  }
  var GAP = 36;
  function measure(b) {
    if (!b) return { w: 90, h: 10, entry: 45 };
    if (b._m) return b._m;
    var m;
    if (b.type === 'node') {
      nodeSize(b);
      m = { w: b._w, h: b._h, entry: b._w / 2 };
    } else if (b.type === 'seq') {
      if (!b.items.length) m = { w: 90, h: 10, entry: 45 };
      else {
        var ms = b.items.map(measure);
        var entry = Math.max.apply(null, ms.map(function (x) { return x.entry; }));
        var right = Math.max.apply(null, ms.map(function (x) { return x.w - x.entry; }));
        var h = ms.reduce(function (a, x) { return a + x.h; }, 0) + GAP * (ms.length - 1);
        m = { w: entry + right, h: h, entry: entry };
      }
    } else if (b.type === 'if') {
      nodeSize(b.node);
      var tm = measure(b.thenBody), em = measure(b.elseBody);
      var branchW = tm.w + 56 + em.w;
      var entry0 = (tm.entry + (tm.w + 56 + em.entry)) / 2;
      var shift = Math.max(0, b.node._w / 2 - entry0);
      var w = Math.max(branchW + shift, entry0 + shift + b.node._w / 2);
      m = { w: w, h: b.node._h + 46 + Math.max(tm.h, em.h) + 46, entry: entry0 + shift, _shift: shift };
    } else if (b.type === 'switch') {
      nodeSize(b.node);
      var cms = b.cases.map(function (c) { return measure(c.body); });
      if (!cms.length) cms = [{ w: 90, h: 10, entry: 45 }];
      var bw = cms.reduce(function (a, x) { return a + x.w; }, 0) + 44 * (cms.length - 1);
      var centers = [], cx = 0;
      cms.forEach(function (x) { centers.push(cx + x.entry); cx += x.w + 44; });
      var e0 = (centers[0] + centers[centers.length - 1]) / 2;
      var sh = Math.max(0, b.node._w / 2 - e0);
      m = { w: Math.max(bw + sh, e0 + sh + b.node._w / 2),
        h: b.node._h + 52 + Math.max.apply(null, cms.map(function (x) { return x.h; })) + 46,
        entry: e0 + sh, _shift: sh };
    } else if (b.type === 'loop') {
      nodeSize(b.node);
      var bm = measure(b.body);
      var innerW = Math.max(bm.w, b.node._w);
      var entryL = 38 + Math.max(bm.entry, b.node._w / 2);
      var rightL = Math.max(bm.w - bm.entry, b.node._w / 2);
      m = { w: entryL + rightL + 38,
        h: b.node._h + GAP + bm.h + 48 + (b.elseBody ? GAP + measure(b.elseBody).h : 0),
        entry: entryL };
    } else if (b.type === 'container') {
      nodeSize(b.node);
      var cm = measure(b.body);
      var entryC = Math.max(cm.entry + 14, b.node._w / 2);
      var rightC = Math.max(cm.w - cm.entry + 14, b.node._w / 2);
      m = { w: entryC + rightC, h: b.node._h + GAP + cm.h + 20, entry: entryC };
    } else {
      m = { w: 90, h: 10, entry: 45 };
    }
    b._m = m;
    return m;
  }

  /* ============ 描画（JIS/ISO フローチャート記号に準じる） ============
     端子＝角丸長方形、処理＝長方形、判断＝ひし形、入出力＝平行四辺形、
     定義済み処理＝両側に縦線のある長方形、ループ端＝六角形、
     結合子＝小さい円、流れ線＝矢印付き線。 */
  var svgParts = [], edgeParts = [];
  function arrowMarker() {
    return '<defs><marker id="fcArrow" viewBox="0 0 10 10" refX="9" refY="5" ' +
      'markerWidth="7" markerHeight="7" orient="auto-start-reverse">' +
      '<path d="M0,0 L10,5 L0,10 z" fill="context-stroke"></path></marker></defs>';
  }
  function edge(points, label, labelAt) {
    var d = points.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    edgeParts.push('<path class="fc-edge" d="' + d + '" marker-end="url(#fcArrow)"></path>');
    if (label && labelAt) {
      edgeParts.push('<text class="fc-edge-label" x="' + labelAt[0] + '" y="' + labelAt[1] +
        '" text-anchor="middle">' + esc(label) + '</text>');
    }
  }
  function connector(x, y) {
    edgeParts.push('<circle class="fc-shape" cx="' + x + '" cy="' + y + '" r="7" ' +
      'fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1.6"></circle>');
  }
  function drawNode(n, cx, y) {
    nodeSize(n);
    var w = n._w, h = n._h, x = cx - w / 2;
    var shape = '';
    if (n.kind === 'start' || n.kind === 'end') {
      shape = '<rect class="fc-shape" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (h / 2) + '"></rect>';
    } else if (n.kind === 'decision') {
      shape = '<polygon class="fc-shape" points="' + cx + ',' + y + ' ' + (x + w) + ',' + (y + h / 2) +
        ' ' + cx + ',' + (y + h) + ' ' + x + ',' + (y + h / 2) + '"></polygon>';
    } else if (n.kind === 'io') {
      var s = 22;
      shape = '<polygon class="fc-shape" points="' + (x + s) + ',' + y + ' ' + (x + w) + ',' + y +
        ' ' + (x + w - s) + ',' + (y + h) + ' ' + x + ',' + (y + h) + '"></polygon>';
    } else if (n.kind === 'loop') {
      var s2 = 26;
      shape = '<polygon class="fc-shape" points="' + (x + s2) + ',' + y + ' ' + (x + w - s2) + ',' + y +
        ' ' + (x + w) + ',' + (y + h / 2) + ' ' + (x + w - s2) + ',' + (y + h) +
        ' ' + (x + s2) + ',' + (y + h) + ' ' + x + ',' + (y + h / 2) + '"></polygon>';
    } else if (n.kind === 'call' || n.kind === 'def') {
      shape = '<rect class="fc-shape" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"></rect>' +
        '<line class="fc-edge" x1="' + (x + 12) + '" y1="' + y + '" x2="' + (x + 12) + '" y2="' + (y + h) + '"></line>' +
        '<line class="fc-edge" x1="' + (x + w - 12) + '" y1="' + y + '" x2="' + (x + w - 12) + '" y2="' + (y + h) + '"></line>';
    } else {
      shape = '<rect class="fc-shape" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"></rect>';
    }
    var lines = n._lines;
    var ty = y + h / 2 - (lines.length - 1) * 8.5 + 4;
    var kindY = y + (n.kind === 'decision' ? 24 : 13);
    var texts = '<text class="fc-kind" x="' + cx + '" y="' + kindY + '" text-anchor="middle">' +
      esc(KIND_LABEL[n.kind] || '処理') + '　' + n.line + '行目</text>';
    lines.forEach(function (ln, i) {
      texts += '<text x="' + cx + '" y="' + (ty + 9 + (n.kind === 'decision' ? 7 : 0) + i * 17) + '" text-anchor="middle">' + esc(ln) + '</text>';
    });
    svgParts.push('<g class="fc-node fc-k-' + n.kind + (selectedId === n.id ? ' selected' : '') +
      '" data-fcid="' + n.id + '" tabindex="0" role="button" aria-label="' +
      esc(n.label) + '（' + n.line + '行目）"><title>' + esc(n.label) + '（' + n.line + '行目）</title>' +
      shape + texts + '</g>');
    n._cx = cx; n._y = y;
    return { x: cx, y: y + h };
  }
  /* ブロックを (x,y) 左上に描き、出口点 {x,y} を返す */
  function draw(b, x, y) {
    if (!b) return { x: x + 45, y: y + 10 };
    var m = measure(b);
    var entryX = x + m.entry;
    if (b.type === 'node') return drawNode(b, entryX, y);
    if (b.type === 'seq') {
      if (!b.items.length) return { x: entryX, y: y + 10 };
      var cy = y, prev = null;
      b.items.forEach(function (item) {
        var im = measure(item);
        var ix = entryX - im.entry;
        if (prev) edge([[prev.x, prev.y], [entryX, prev.y + GAP / 2], [entryX, cy]]);
        prev = draw(item, ix, cy);
        cy += im.h + GAP;
      });
      return prev;
    }
    if (b.type === 'if') {
      var tm = measure(b.thenBody), em = measure(b.elseBody);
      var shift = m._shift || 0;
      var thenX = x + shift, elseX = x + shift + tm.w + 56;
      var thenCx = thenX + tm.entry, elseCx = elseX + em.entry;
      var exit = drawNode(b.node, entryX, y);
      var busY = y + b.node._h + 23, branchY = busY + 23;
      edge([[entryX, exit.y], [entryX, busY], [thenCx, busY], [thenCx, branchY]], 'はい', [thenCx, busY - 5]);
      edge([[entryX, busY], [elseCx, busY], [elseCx, branchY]], 'いいえ', [elseCx, busY - 5]);
      var tExit = draw(b.thenBody, thenX, branchY);
      var eExit = b.elseBody ? draw(b.elseBody, elseX, branchY) : { x: elseCx, y: branchY + 10 };
      var mergeY = y + m.h - 23;
      edge([[tExit.x, tExit.y], [tExit.x, mergeY], [entryX, mergeY]]);
      edge([[eExit.x, eExit.y], [eExit.x, mergeY], [entryX, mergeY]]);
      connector(entryX, mergeY);
      return { x: entryX, y: y + m.h };
    }
    if (b.type === 'switch') {
      var cms = b.cases.map(function (c) { return measure(c.body); });
      var sh2 = m._shift || 0;
      var exitS = drawNode(b.node, entryX, y);
      var busYs = y + b.node._h + 26, branchYs = busYs + 26;
      var mergeYs = y + m.h - 23;
      var cx2 = x + sh2;
      if (!b.cases.length) {
        edge([[entryX, exitS.y], [entryX, mergeYs]]);
        connector(entryX, mergeYs);
      }
      b.cases.forEach(function (c, i) {
        var cm = cms[i], ccx = cx2 + cm.entry;
        var label = c.label.length > 18 ? c.label.slice(0, 18) + '…' : c.label;
        edge([[entryX, exitS.y], [entryX, busYs], [ccx, busYs], [ccx, branchYs]], label, [ccx, busYs - 5]);
        var cExit = draw(c.body, cx2, branchYs);
        edge([[cExit.x, cExit.y], [cExit.x, mergeYs], [entryX, mergeYs]]);
        cx2 += cm.w + 44;
      });
      if (b.cases.length) connector(entryX, mergeYs);
      return { x: entryX, y: y + m.h };
    }
    if (b.type === 'loop') {
      var bm = measure(b.body);
      var bodyX = entryX - bm.entry;
      var exitL = drawNode(b.node, entryX, y);
      var bodyY = y + b.node._h + GAP;
      edge([[entryX, exitL.y], [entryX, bodyY]], '繰り返す', [entryX + 34, exitL.y + 20]);
      var bExit = draw(b.body, bodyX, bodyY);
      var bottomY = bodyY + bm.h + 24;
      var leftX = x + 12, rightX = x + m.w - 12;
      /* 戻り流れ線：本体の出口から左側を通ってループ端へ戻る */
      edge([[bExit.x, bExit.y], [bExit.x, bottomY], [leftX, bottomY],
        [leftX, y + b.node._h / 2], [entryX - b.node._w / 2, y + b.node._h / 2]],
        '戻る', [leftX + 16, bottomY - 6]);
      /* 抜ける流れ線：ループ端の右から下へ */
      var exitY = bottomY + 24;
      edge([[entryX + b.node._w / 2, y + b.node._h / 2], [rightX, y + b.node._h / 2],
        [rightX, exitY], [entryX, exitY]], '終わり', [rightX - 4, y + b.node._h / 2 - 6]);
      connector(entryX, exitY);
      if (b.elseBody) {
        var em2 = measure(b.elseBody);
        edge([[entryX, exitY], [entryX, exitY + GAP]]);
        return draw(b.elseBody, entryX - em2.entry, exitY + GAP);
      }
      return { x: entryX, y: y + m.h };
    }
    if (b.type === 'container') {
      var cm2 = measure(b.body);
      var exitC = drawNode(b.node, entryX, y);
      var bodyY2 = y + b.node._h + GAP;
      var rectX = entryX - cm2.entry - 14, rectW = cm2.w + 28;
      svgParts.push('<rect class="fc-container" x="' + rectX + '" y="' + (bodyY2 - 14) +
        '" width="' + rectW + '" height="' + (cm2.h + 28) + '" rx="8"></rect>');
      svgParts.push('<text class="fc-container-label" x="' + (rectX + 8) + '" y="' + (bodyY2 - 2) + '">' +
        esc(b.label || '') + '</text>');
      edge([[entryX, exitC.y], [entryX, bodyY2]]);
      var cExit2 = draw(b.body, entryX - cm2.entry, bodyY2);
      return { x: entryX, y: y + m.h };
    }
    return { x: entryX, y: y + m.h };
  }

  /* ============ パネルUIとコード連動 ============ */
  var panel = document.createElement('aside');
  panel.id = 'flowchartPanel';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'フローチャート');
  panel.innerHTML =
    '<div id="fcResize" title="ドラッグで幅変更"></div>' +
    '<div class="fc-head"><strong>🔀 フローチャート</strong>' +
    '<button type="button" id="fcRegen" title="今のコードから作り直します">↻ 作り直す</button>' +
    '<button type="button" id="fcZoomOut" title="小さく表示">－</button>' +
    '<button type="button" id="fcZoomIn" title="大きく表示">＋</button>' +
    '<button type="button" id="fcExportHtml" title="フローチャートと元のコードを、単体で開けるHTMLファイルに保存します。出力したHTMLでは図形をクリックすると対応するコードが表示されます">⬇ HTML出力</button>' +
    '<button type="button" id="fcExportPdf" title="フローチャートと元のコードを、印刷できるPDFファイルに保存します（A4・図が切れないようページ分けします）">⬇ PDF出力</button>' +
    '<button type="button" id="fcClose" title="閉じる（Escape）">✖ 閉じる</button></div>' +
    '<div class="fc-status" id="fcStatus"></div>' +
    '<div class="fc-legend">記号：<b>角丸＝端子</b>（開始／終了）・<b>長方形＝処理</b>・' +
    '<b>ひし形＝判断</b>（はい／いいえに分岐）・<b>平行四辺形＝入出力</b>・' +
    '<b>両側に縦線＝定義済み処理</b>（関数呼び出し・定義）・<b>六角形＝ループ端</b>・' +
    '<b>小さい円＝結合子</b>（分岐の合流）・矢印＝流れ線。<br>' +
    '図形をクリックすると、その図形が色付き、対応するコードの行へ飛んで行が色付きます。' +
    'コード側をクリックすると対応する図形へ飛んで色付きます。' +
    '図形を選ぶと編集欄が出て、内容変更・ステップ追加・分岐追加・削除ができ、' +
    '差分を確認してからコードへ反映できます（双方向）。' +
    '上部の「⬇ HTML出力」「⬇ PDF出力」で図と元のコードを保存できます' +
    '（出力HTMLでは図形クリックで対応コードが表示されます）。</div>' +
    '<div id="fcEdit" hidden>' +
    '<div id="fcEditTitle"></div>' +
    '<label class="fc-edit-label">この図形のコード（書き換えて「内容変更」）' +
    '<textarea id="fcEditText" rows="3" spellcheck="false"></textarea></label>' +
    '<label class="fc-edit-label">追加する処理（ステップ追加で使います）' +
    '<input id="fcNewStep" type="text" spellcheck="false"></label>' +
    '<div class="fc-edit-btns">' +
    '<button type="button" id="fcBtnModify">✏️ 内容変更</button>' +
    '<button type="button" id="fcBtnAddStep">＋ ステップ追加</button>' +
    '<button type="button" id="fcBtnAddBranch">＋ 分岐追加</button>' +
    '<button type="button" id="fcBtnDelete">🗑 削除</button></div>' +
    '<div id="fcEditNote"></div>' +
    '<div id="fcDiff" hidden><div id="fcDiffBody"></div>' +
    '<div class="fc-edit-btns">' +
    '<button type="button" id="fcBtnApply">✔ コードへ反映</button>' +
    '<button type="button" id="fcBtnCancelDiff">取り消し</button></div></div>' +
    '</div>' +
    '<div id="fcViewport"></div>';
  document.body.appendChild(panel);
  var viewport = panel.querySelector('#fcViewport');
  var statusEl = panel.querySelector('#fcStatus');

  /* メニューバー（上部バー）の中に入れる */
  var menuBtn = document.createElement('button');
  menuBtn.type = 'button';
  menuBtn.id = 'btnFlowchart';
  menuBtn.className = 'mb-btn';
  menuBtn.textContent = 'フローチャート';
  menuBtn.title = '今のコードをフローチャートにして表示します（図形クリックでコードの行へ移動）';
  menuBtn.setAttribute('aria-expanded', 'false');
  var menusWrap = document.querySelector('.mb-menus');
  if (menusWrap) {
    /* 並びは ファイル／編集／表示／移動／機能／フローチャート／ヘルプ。
       末尾へ足すとヘルプの後ろになってしまうので、「ヘルプ」メニューの
       前へ入れる（見つからなければ末尾） */
    var helpMenu = null;
    Array.prototype.forEach.call(menusWrap.querySelectorAll('.mb-menu'), function (m) {
      var b = m.querySelector('.mb-btn');
      if (b && b.textContent.trim() === 'ヘルプ') helpMenu = m;
    });
    var checkBtn = document.getElementById('btnTopCheckEdit');
    if (checkBtn && checkBtn.parentNode === menusWrap) menusWrap.insertBefore(menuBtn, checkBtn);
    else if (helpMenu) menusWrap.insertBefore(menuBtn, helpMenu);
    else menusWrap.appendChild(menuBtn);
  } else {
    var bar = document.querySelector('.titlebar');
    if (bar) bar.appendChild(menuBtn);
  }

  /* ============ 図形編集 → コード変更（双方向） ============
     図形を選ぶと編集欄が出る。内容変更・ステップ追加・分岐追加・
     削除は、まず差分を表示し、「コードへ反映」を押したときだけ
     コードを書き換える（勝手に壊さない）。反映後はフローチャートを
     作り直して、変わった場所の図形を選択する。
     限界：関数・分岐・繰り返しなどの「入れ物」の図形は削除できない
     （中身ごと消えるため）。switch／match／when の中への追加、
     1行にまとめて書かれた処理の削除なども、安全のため制限する。
     その場合は編集欄に理由を表示する。 */
  var editEl = panel.querySelector('#fcEdit');
  var editTitle = panel.querySelector('#fcEditTitle');
  var editText = panel.querySelector('#fcEditText');
  var newStepText = panel.querySelector('#fcNewStep');
  var editNote = panel.querySelector('#fcEditNote');
  var btnModify = panel.querySelector('#fcBtnModify');
  var btnAddStep = panel.querySelector('#fcBtnAddStep');
  var btnAddBranch = panel.querySelector('#fcBtnAddBranch');
  var btnDelete = panel.querySelector('#fcBtnDelete');
  var diffEl = panel.querySelector('#fcDiff');
  var diffBody = panel.querySelector('#fcDiffBody');
  var pending = null; /* {title, before, after, focusLine} */
  var STEP_DEFAULT = { python: 'print("新しい処理")', c: 'printf("新しい処理\\n");',
    web: 'console.log("新しい処理");', kotlin: 'println("新しい処理")',
    java: 'System.out.println("新しい処理");', javascript: 'console.log("新しい処理");',
    sql: "SELECT '新しい処理';", css: '.new-rule { color: #1565c0; }' };

  function selectedNode() {
    return nodes.filter(function (x) { return x.id === selectedId; })[0] || null;
  }
  function codeLines() { return editor.value.split('\n'); }
  function indentOf(line) { return (String(line || '').match(/^[ \t]*/) || [''])[0]; }
  function nodeSourceText(n) {
    var lines = codeLines();
    var text = lines.slice(n.line - 1, n.endLine).join('\n').trim();
    /* 波括弧言語の入れ物ヘッダは、末尾の { を外して編集しやすくする
       （反映時に付け直す） */
    if (mode() !== 'python' && n.role === 'header') text = text.replace(/\s*\{\s*$/, '');
    return text;
  }
  function nextNonBlank(lines, fromIdx) {
    for (var i = fromIdx; i < lines.length; i++) {
      if (lines[i].trim()) return i;
    }
    return -1;
  }
  function prevNonBlank(lines, fromIdx) {
    for (var i = fromIdx; i >= 0; i--) {
      if (lines[i].trim()) return i;
    }
    return -1;
  }
  /* 追加位置：処理の図形は「後ろ」、入れ物の図形は「中（先頭）」 */
  function insertPoint(n) {
    var lines = codeLines();
    var headLine = lines[n.line - 1] || '';
    var ind = indentOf(headLine);
    if (n.role !== 'header') return { index: n.endLine, indent: ind, where: '後ろ' };
    var label = n.label || '';
    if (/^(switch|when|match)\b/.test(label)) {
      return { error: 'switch／match／when の中へは追加できません（各ケースの中の図形を選んで追加してください）。' };
    }
    if (mode() !== 'python' && /^(struct|enum|interface|object|namespace|class)\b/.test(label)) {
      return { error: '型の定義の中へは追加できません（中の関数などの図形を選んでください）。' };
    }
    if (mode() === 'python') {
      if (!/:\s*(#.*)?$/.test(headLine.trim())) {
        return { error: '1行にまとめて書かれた入れ物の中へは追加できません。コード側で改行してからお試しください。' };
      }
      var nx = nextNonBlank(lines, n.endLine);
      var childInd = ind + '    ';
      if (nx >= 0 && indentOf(lines[nx]).length > ind.length) childInd = indentOf(lines[nx]);
      return { index: n.endLine, indent: childInd, where: '中（先頭）' };
    }
    /* 波括弧言語 */
    var joined = lines.slice(n.line - 1, n.endLine).join('\n');
    if (/\{/.test(joined) && !/\}/.test(joined)) {
      var nx2 = nextNonBlank(lines, n.endLine);
      var childInd2 = ind + '    ';
      if (nx2 >= 0 && indentOf(lines[nx2]).length > ind.length) childInd2 = indentOf(lines[nx2]);
      return { index: n.endLine, indent: childInd2, where: '中（先頭）' };
    }
    var nx3 = nextNonBlank(lines, n.endLine);
    if (nx3 >= 0 && lines[nx3].trim() === '{') {
      var nx4 = nextNonBlank(lines, nx3 + 1);
      var childInd3 = ind + '    ';
      if (nx4 >= 0 && indentOf(lines[nx4]).length > ind.length) childInd3 = indentOf(lines[nx4]);
      return { index: nx3 + 1, indent: childInd3, where: '中（先頭）' };
    }
    return { error: '波括弧 { } のない入れ物の中へは追加できません。コード側で { } を付けてからお試しください。' };
  }
  function deleteInfo(n) {
    if (n.kind === 'start' || n.kind === 'end') return '開始／終了の図形は削除できません。';
    if (n.role === 'header') {
      return '関数・分岐・繰り返しなどの入れ物の図形は削除できません（中身ごと消えてしまうため）。中身の図形を消すか、コード側で消してください。';
    }
    var lines = codeLines();
    var joined = lines.slice(n.line - 1, n.endLine).join('\n');
    if (/[{}]/.test(joined)) return '波括弧を含む行は、図形からは削除できません。コード側で消してください。';
    if ((joined.match(/;/g) || []).length > 1) {
      return '1行に複数の処理が書かれているため、図形からは削除できません。コード側で消してください。';
    }
    if (/^\s*(case\b|default\s*:)/.test(joined) || /->/.test(joined.split('\n')[0])) {
      return 'ケースの行と一緒になっているため、図形からは削除できません。コード側で消してください。';
    }
    if (mode() !== 'python') {
      var pv = prevNonBlank(lines, n.line - 2);
      if (pv >= 0 && /^\s*(if|else|for|while|do)\b/.test(lines[pv]) &&
          !/[{};]/.test(lines[pv])) {
        return '波括弧のない分岐・繰り返しの本体のため、図形からは削除できません（次の処理が本体になってしまいます）。';
      }
    }
    return '';
  }
  function clearPending() {
    pending = null;
    if (diffEl) diffEl.hidden = true;
  }
  function showEdit(n) {
    if (!editEl) return;
    clearPending();
    if (!n || n.kind === 'start' || n.kind === 'end') { editEl.hidden = true; return; }
    editEl.hidden = false;
    editTitle.textContent = '✏️ 図形の編集：' + n.line + '行目「' + n.label + '」';
    editText.value = nodeSourceText(n);
    newStepText.value = STEP_DEFAULT[mode()] || STEP_DEFAULT.python;
    var ip = insertPoint(n);
    var delReason = deleteInfo(n);
    btnModify.disabled = false;
    btnAddStep.disabled = !!ip.error;
    btnAddBranch.disabled = !!ip.error;
    btnDelete.disabled = !!delReason;
    btnAddStep.textContent = ip.error ? '＋ ステップ追加' :
      '＋ ' + ip.where + 'にステップ追加';
    btnAddBranch.textContent = ip.error ? '＋ 分岐追加' :
      '＋ ' + ip.where + 'に分岐追加';
    var notes = [];
    if (ip.error) notes.push(ip.error);
    if (delReason) notes.push(delReason);
    notes.push('編集したら各ボタンを押してください。差分を確認してから「コードへ反映」で書き換わります。');
    editNote.textContent = notes.join(' ');
  }
  function diffHtml(before, after) {
    var a = before.split('\n'), b = after.split('\n');
    var pre = 0;
    while (pre < a.length && pre < b.length && a[pre] === b[pre]) pre++;
    var suf = 0;
    while (suf < a.length - pre && suf < b.length - pre &&
           a[a.length - 1 - suf] === b[b.length - 1 - suf]) suf++;
    var out = [];
    var i;
    for (i = Math.max(0, pre - 2); i < pre; i++) {
      out.push('<div class="fc-diff-ctx">　' + esc(a[i]) + '</div>');
    }
    for (i = pre; i < a.length - suf; i++) {
      out.push('<div class="fc-diff-del">－ ' + esc(a[i]) + '</div>');
    }
    for (i = pre; i < b.length - suf; i++) {
      out.push('<div class="fc-diff-add">＋ ' + esc(b[i]) + '</div>');
    }
    for (i = a.length - suf; i < Math.min(a.length, a.length - suf + 2); i++) {
      out.push('<div class="fc-diff-ctx">　' + esc(a[i]) + '</div>');
    }
    return out.join('') || '<div class="fc-diff-ctx">（変更なし）</div>';
  }
  function makePending(title, afterLines, focusLine) {
    var before = editor.value;
    var after = afterLines.join('\n');
    if (after === before) {
      statusEl.textContent = '変更がありません。編集欄の内容を変えてから押してください。';
      clearPending();
      return;
    }
    pending = { title: title, before: before, after: after, focusLine: focusLine || 1 };
    diffBody.innerHTML = '<div class="fc-diff-title">' + esc(title) +
      '（－が消える行、＋が増える行）</div>' + diffHtml(before, after);
    diffEl.hidden = false;
    diffEl.scrollIntoView({ block: 'nearest' });
    statusEl.textContent = '差分を確認してください。よければ「コードへ反映」を押します。';
  }
  function ensureStmt(text) {
    var t = text.trim();
    if ((mode() === 'c' || mode() === 'web' || mode() === 'java' ||
        mode() === 'javascript' || mode() === 'sql') && t && !/[;}]$/.test(t) && t[0] !== '#') t += ';';
    return t;
  }
  btnModify.addEventListener('click', function () {
    var n = selectedNode();
    if (!n) return;
    var text = editText.value.replace(/\s+$/, '');
    if (!text.trim()) { statusEl.textContent = '編集欄が空です。内容を書いてください。'; return; }
    var lines = codeLines();
    var ind = indentOf(lines[n.line - 1] || '');
    var newLines = text.split('\n').map(function (ln, i) {
      return i === 0 ? ind + ln.trim() : ln;
    });
    if (mode() === 'python' && n.role === 'header' && newLines.length === 1 &&
        newLines[0].indexOf(':') < 0) {
      newLines[0] += ':';
    }
    if (mode() !== 'python' && n.role === 'header') {
      var orig = lines.slice(n.line - 1, n.endLine).join('\n');
      if (/\{/.test(orig) && !/\}/.test(orig) && !/\{\s*$/.test(newLines[newLines.length - 1])) {
        newLines[newLines.length - 1] += ' {';
      }
    }
    if (mode() !== 'python' && n.role !== 'header' && newLines.length === 1) {
      newLines[0] = ind + ensureStmt(newLines[0].trim());
    }
    var after = lines.slice(0, n.line - 1).concat(newLines, lines.slice(n.endLine));
    makePending('図形の内容変更（' + n.line + '行目）', after, n.line);
  });
  btnAddStep.addEventListener('click', function () {
    var n = selectedNode();
    if (!n) return;
    var ip = insertPoint(n);
    if (ip.error) { statusEl.textContent = ip.error; return; }
    var step = newStepText.value.trim();
    if (!step) { statusEl.textContent = '「追加する処理」が空です。内容を書いてください。'; return; }
    if (mode() !== 'python') step = ensureStmt(step);
    var lines = codeLines();
    var after = lines.slice(0, ip.index).concat([ip.indent + step], lines.slice(ip.index));
    makePending('ステップ追加（' + (ip.index + 1) + '行目）', after, ip.index + 1);
  });
  btnAddBranch.addEventListener('click', function () {
    var n = selectedNode();
    if (!n) return;
    var ip = insertPoint(n);
    if (ip.error) { statusEl.textContent = ip.error; return; }
    var ind = ip.indent, inner = ind + '    ', block;
    if (mode() === 'python') {
      block = [ind + 'if True:  # 条件を書き換えてください',
        inner + 'pass  # はいのときの処理',
        ind + 'else:',
        inner + 'pass  # いいえのときの処理'];
    } else if (mode() === 'sql') {
      block = [ind + "SELECT CASE WHEN 1 = 1 THEN 'はい' ELSE 'いいえ' END;  -- 条件を書き換えてください"];
    } else if (mode() === 'css') {
      block = [ind + '@media (max-width: 720px) {  /* 条件を書き換えてください */',
        inner + '.new-rule { color: #1565c0; }',
        ind + '}'];
    } else {
      var cond = mode() === 'c' ? '1' : 'true';
      block = [ind + 'if (' + cond + ') {  // 条件を書き換えてください',
        inner + '/* はいのときの処理 */',
        ind + '} else {',
        inner + '/* いいえのときの処理 */',
        ind + '}'];
    }
    var lines = codeLines();
    var after = lines.slice(0, ip.index).concat(block, lines.slice(ip.index));
    makePending('条件分岐の追加（' + (ip.index + 1) + '行目）', after, ip.index + 1);
  });
  btnDelete.addEventListener('click', function () {
    var n = selectedNode();
    if (!n) return;
    var reason = deleteInfo(n);
    if (reason) { statusEl.textContent = reason; return; }
    var lines = codeLines();
    var after = lines.slice(0, n.line - 1).concat(lines.slice(n.endLine));
    /* Pythonでブロックが空になる場合は pass を残す */
    if (mode() === 'python') {
      var pv = prevNonBlank(lines, n.line - 2);
      var nx = nextNonBlank(lines, n.endLine);
      var ind = indentOf(lines[n.line - 1] || '');
      if (pv >= 0 && /:\s*(#.*)?$/.test(lines[pv].trim()) &&
          (nx < 0 || indentOf(lines[nx]).length < ind.length)) {
        after = lines.slice(0, n.line - 1)
          .concat([ind + 'pass  # 処理を消したため残しました'], lines.slice(n.endLine));
      }
    }
    makePending('図形の削除（' + n.line + '行目）', after, Math.max(1, n.line - 1));
  });
  panel.querySelector('#fcBtnApply').addEventListener('click', function () {
    if (!pending) return;
    if (editor.value !== pending.before) {
      statusEl.textContent = 'コードが先に変わっていたため反映しませんでした。図形を選び直してください。';
      clearPending();
      generate();
      return;
    }
    var focusLine = pending.focusLine;
    var title = pending.title;
    if (typeof window.pushHistory === 'function') {
      try { window.pushHistory(pending.before); window.pushHistory(pending.after); } catch (e) {}
    }
    editor.value = pending.after;
    editor.dispatchEvent(new Event('input', { bubbles: true }));
    clearTimeout(regenTimer);
    clearPending();
    generate();
    var target = null;
    nodes.forEach(function (x) {
      if (!target && x.line >= focusLine && x.kind !== 'start' && x.kind !== 'end') target = x;
    });
    if (!target) {
      for (var i = nodes.length - 1; i >= 0; i--) {
        if (nodes[i].kind !== 'start' && nodes[i].kind !== 'end') { target = nodes[i]; break; }
      }
    }
    if (target) jumpToNode(target, false);
    statusEl.textContent = '反映しました：' + title + '。フローチャートも作り直しました（⏪ 戻る で元に戻せます）。';
  });
  panel.querySelector('#fcBtnCancelDiff').addEventListener('click', function () {
    clearPending();
    statusEl.textContent = '反映を取り消しました。コードは変わっていません。';
  });
  viewport.addEventListener('dblclick', function (e) {
    var g = e.target.closest ? e.target.closest('.fc-node') : null;
    if (!g || editEl.hidden) return;
    editText.focus();
    editText.select();
  });

  function applyLineHighlight() {
    if (!backdrop) return;
    Array.prototype.forEach.call(backdrop.querySelectorAll('.line'), function (el, i) {
      el.classList.toggle('fc-hl', hlStart > 0 && i + 1 >= hlStart && i + 1 <= hlEnd);
    });
    if (gutter) {
      Array.prototype.forEach.call(gutter.querySelectorAll('span'), function (el, i) {
        el.classList.toggle('fc-hl', hlStart > 0 && i + 1 >= hlStart && i + 1 <= hlEnd);
      });
    }
  }
  if (backdrop && window.MutationObserver) {
    var applying = false;
    new MutationObserver(function () {
      if (applying || !hlStart) return;
      applying = true;
      applyLineHighlight();
      applying = false;
    }).observe(backdrop, { childList: true });
  }
  function jumpToNode(n, focusEditor) {
    selectedId = n.id;
    hlStart = n.line; hlEnd = Math.max(n.line, n.endLine || n.line);
    Array.prototype.forEach.call(viewport.querySelectorAll('.fc-node'), function (el) {
      el.classList.toggle('selected', el.getAttribute('data-fcid') === n.id);
    });
    var lines = editor.value.split('\n');
    var startOff = 0, i;
    for (i = 0; i < hlStart - 1 && i < lines.length; i++) startOff += lines[i].length + 1;
    var endOff = startOff;
    for (i = hlStart - 1; i < hlEnd && i < lines.length; i++) endOff += lines[i].length + 1;
    endOff = Math.max(startOff, endOff - 1);
    if (focusEditor !== false) {
      try { editor.focus({ preventScroll: true }); } catch (e) { editor.focus(); }
    }
    try { editor.setSelectionRange(startOff, endOff); } catch (e) {}
    /* 行が画面中央付近に来るようスクロール（折り返し時は backdrop の位置を使う） */
    var lineEl = backdrop ? backdrop.querySelectorAll('.line')[hlStart - 1] : null;
    if (lineEl) {
      editor.scrollTop = Math.max(0, lineEl.offsetTop - editor.clientHeight / 2);
    } else {
      var lh = parseFloat(getComputedStyle(editor).lineHeight) || 22.4;
      editor.scrollTop = Math.max(0, (hlStart - 1) * lh - editor.clientHeight / 2);
    }
    editor.scrollLeft = 0;
    applyLineHighlight();
    statusEl.textContent = '選択中：' + n.line + '行目「' + n.label + '」';
    showEdit(n);
  }
  viewport.addEventListener('click', function (e) {
    var g = e.target.closest ? e.target.closest('.fc-node') : null;
    if (!g) return;
    var n = nodes.filter(function (x) { return x.id === g.getAttribute('data-fcid'); })[0];
    if (n) jumpToNode(n);
  });
  viewport.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var g = e.target.closest ? e.target.closest('.fc-node') : null;
    if (!g) return;
    e.preventDefault();
    var n = nodes.filter(function (x) { return x.id === g.getAttribute('data-fcid'); })[0];
    if (n) jumpToNode(n);
  });
  /* コード側でカーソルを置いた行に対応する図形も色付ける */
  function syncFromCaret() {
    if (panel.hidden || !nodes.length) return;
    var pos = editor.selectionStart || 0;
    var lineNo = editor.value.slice(0, pos).split('\n').length;
    var best = null;
    nodes.forEach(function (n) {
      if (lineNo >= n.line && lineNo <= Math.max(n.line, n.endLine || n.line)) {
        if (!best || (n.endLine - n.line) < (best.endLine - best.line)) best = n;
      }
    });
    if (best) {
      var changed = best.id !== selectedId;
      selectedId = best.id;
      hlStart = best.line; hlEnd = Math.max(best.line, best.endLine || best.line);
      Array.prototype.forEach.call(viewport.querySelectorAll('.fc-node'), function (el) {
        var on = el.getAttribute('data-fcid') === best.id;
        el.classList.toggle('selected', on);
        if (on && el.scrollIntoView) {
          /* コードクリックで対応する図形へ飛ぶ（中央へスクロール） */
          try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
          catch (e) { el.scrollIntoView({ block: 'center' }); }
        }
      });
      applyLineHighlight();
      if (changed) showEdit(best);
      statusEl.textContent = '選択中：' + best.line + '行目「' + best.label + '」';
    }
  }
  editor.addEventListener('click', function () { setTimeout(syncFromCaret, 0); });
  editor.addEventListener('mouseup', function () { setTimeout(syncFromCaret, 0); });
  editor.addEventListener('keyup', function (e) {
    if (/^Arrow|Page|Home|End/.test(e.key)) syncFromCaret();
  });

  function generate(keepSelection) {
    var m = mode();
    var keepLine = (keepSelection && selectedNode()) ? selectedNode().line : 0;
    nodes = []; nodeCount = 0; truncated = false; selectedId = null; lastChart = null;
    hlStart = 0; hlEnd = 0; applyLineHighlight();
    clearPending();
    if (editEl) editEl.hidden = true;
    if (m === 'text' || m === 'binary') {
      viewport.innerHTML = '<div class="fc-empty">フローチャートはプログラム系モード' +
        '（Python／C言語／Web／Kotlin／Java／JavaScript／SQL／CSS）で使えます。今は' +
        (m === 'text' ? 'テキスト' : 'バイナリ') + 'モードです。' +
        '上部バーで言語モードを切り替えてから開いてください。</div>';
      statusEl.textContent = '';
      return;
    }
    var code = editor.value;
    if (!code.trim()) {
      viewport.innerHTML = '<div class="fc-empty">コードが空です。プログラムを書くか、' +
        'サンプルを開いてから「↻ 作り直す」を押してください。</div>';
      statusEl.textContent = '';
      return;
    }
    var body;
    try {
      if (m === 'python') body = parsePython(code);
      else if (m === 'web') body = parseWeb(code);
      else if (m === 'sql' || m === 'css') body = parseSimple(code, m);
      else body = parseBrace(code, 0, m === 'kotlin');
    } catch (err) {
      viewport.innerHTML = '<div class="fc-empty">フローチャートを作れませんでした（' +
        esc(err && err.message) + '）。コードの形を確認してください。</div>';
      statusEl.textContent = '';
      return;
    }
    if (body && body.empty) {
      viewport.innerHTML = '<div class="fc-empty">' + esc(body.empty) + '</div>';
      statusEl.textContent = '';
      return;
    }
    var totalLines = code.split('\n').length;
    var root = seq([mkNode('start', '開始', 1, 1), body, mkNode('end', '終了', totalLines, totalLines)]);
    var rm = measure(root);
    var pad = 24;
    baseW = Math.ceil(rm.w + pad * 2);
    baseH = Math.ceil(rm.h + pad * 2);
    svgParts = []; edgeParts = [];
    draw(root, pad, pad);
    if (!userZoom && viewport.clientWidth > 60) {
      zoom = Math.min(1, Math.max(0.35, (viewport.clientWidth - 30) / baseW));
    }
    lastChart = { mode: m, code: code, w: baseW, h: baseH, count: nodes.length,
      truncated: truncated, svgInner: arrowMarker() + edgeParts.join('') + svgParts.join(''),
      nodeMap: nodes.map(function (n) {
        return { id: n.id, kind: n.kind, label: n.label, line: n.line,
          endLine: Math.max(n.line, n.endLine || n.line) };
      }) };
    viewport.innerHTML = '<svg id="fcSvg" viewBox="0 0 ' + baseW + ' ' + baseH +
      '" width="' + Math.round(baseW * zoom) + '" height="' + Math.round(baseH * zoom) +
      '" role="img" aria-label="フローチャート">' + arrowMarker() +
      edgeParts.join('') + svgParts.join('') + '</svg>';
    statusEl.textContent = (MODE_LABEL[m] || m) + '：図形' + nodes.length + '個' +
      (truncated ? '（多いため先頭' + MAX_NODES + '個まで表示）' : '') +
      '。簡易解析のため、複雑な式・例外の流れ・gotoなどは処理として表示する場合があります。' +
      'コードを書き換えると自動で作り直します。図形を選ぶと編集でき、差分確認後にコードへ反映できます。';
    if (keepLine) {
      /* 入力に伴う自動再生成でも、選んでいた図形の色付きを保つ */
      var target = null;
      nodes.forEach(function (x) {
        if (!target && x.line >= keepLine && x.kind !== 'start' && x.kind !== 'end') target = x;
      });
      if (target) {
        selectedId = target.id;
        hlStart = target.line; hlEnd = Math.max(target.line, target.endLine || target.line);
        Array.prototype.forEach.call(viewport.querySelectorAll('.fc-node'), function (el) {
          el.classList.toggle('selected', el.getAttribute('data-fcid') === target.id);
        });
        applyLineHighlight();
        showEdit(target);
      }
    }
  }
  var regenTimer = 0;
  function scheduleRegen() {
    if (panel.hidden) return;
    clearTimeout(regenTimer);
    regenTimer = setTimeout(function () {
      /* 図形編集中・差分確認中は自動再生成で消さない */
      if (pending || document.activeElement === editText ||
          document.activeElement === newStepText) return;
      generate(true);
    }, 600);
  }
  editor.addEventListener('input', scheduleRegen);
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.mode-btn, .ftab')) {
      setTimeout(function () { if (!panel.hidden) generate(); }, 120);
    }
  });
  function setOpen(open) {
    panel.hidden = !open;
    menuBtn.classList.toggle('active', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) { userZoom = false; generate(); }
    else { hlStart = 0; hlEnd = 0; applyLineHighlight(); }
  }
  menuBtn.addEventListener('click', function () { setOpen(panel.hidden); });
  panel.querySelector('#fcClose').addEventListener('click', function () { setOpen(false); });
  panel.querySelector('#fcRegen').addEventListener('click', generate);
  function applyZoom() {
    var svg = viewport.querySelector('#fcSvg');
    if (svg && baseW) {
      svg.setAttribute('width', Math.round(baseW * zoom));
      svg.setAttribute('height', Math.round(baseH * zoom));
    }
  }
  panel.querySelector('#fcZoomIn').addEventListener('click', function () {
    userZoom = true; zoom = Math.min(2.5, zoom * 1.2); applyZoom();
  });
  panel.querySelector('#fcZoomOut').addEventListener('click', function () {
    userZoom = true; zoom = Math.max(0.35, zoom / 1.2); applyZoom();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || panel.hidden) return;
    if (pending) { clearPending(); statusEl.textContent = '反映を取り消しました。コードは変わっていません。'; return; }
    if (e.target === editText || e.target === newStepText) return;
    setOpen(false);
  });
  /* パネル幅ドラッグ */
  var handle = panel.querySelector('#fcResize');
  handle.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    try { handle.setPointerCapture(e.pointerId); } catch (err) {}
    function move(ev) {
      var w = window.innerWidth - ev.clientX;
      panel.style.width = Math.max(300, Math.min(w, window.innerWidth * 0.96)) + 'px';
    }
    function up() {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
      handle.removeEventListener('pointercancel', up);
    }
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', up);
  });
  /* ============ HTML／PDF出力 ============
     図形・流れ線・分岐ラベル・記号説明・元のコードを付けた単体HTMLと、
     A4に収まるPDFを保存する。出力HTMLでは図形をクリックすると対応する
     コード行が色付きで表示され、コード行をクリックすると図形へ戻る。
     PDFは図を画像化してA4へページ分けする（図形の途中で切れないよう、
     空白の行を探して分ける）。 */
  var EXPORT_FONT = '"Hiragino Kaku Gothic ProN","Yu Gothic",Meiryo,sans-serif';
  var EXPORT_SVG_CSS =
    '.fc-node{cursor:pointer}' +
    '.fc-node .fc-shape{stroke:#555555;stroke-width:1.6}' +
    '.fc-node text{fill:#212121;font-size:12.5px;font-family:' + EXPORT_FONT + ';pointer-events:none}' +
    '.fc-node .fc-kind{font-size:10px;fill:#666666;font-weight:700}' +
    '.fc-node:hover .fc-shape{stroke-width:2.6}' +
    '.fc-node:focus .fc-shape{stroke:#1565c0;stroke-width:2.8}' +
    '.fc-node.selected .fc-shape{stroke:#1565c0;stroke-width:3.2}' +
    '.fc-node.selected text{font-weight:700}' +
    '.fc-k-start .fc-shape,.fc-k-end .fc-shape{fill:#d8ecd8}' +
    '.fc-k-process .fc-shape{fill:#ffffff}' +
    '.fc-k-io .fc-shape{fill:#e3f0fb}' +
    '.fc-k-decision .fc-shape{fill:#fff0bf}' +
    '.fc-k-loop .fc-shape{fill:#ffe3c2}' +
    '.fc-k-call .fc-shape{fill:#e8e2f7}' +
    '.fc-k-def .fc-shape{fill:#dff3ef}' +
    '.fc-k-jump .fc-shape{fill:#fde3e3}' +
    '.fc-edge{fill:none;stroke:#666666;stroke-width:1.6}' +
    '.fc-edge-label{fill:#212121;font-size:11.5px;font-weight:700;font-family:' + EXPORT_FONT + '}' +
    '.fc-container{fill:none;stroke:#888888;stroke-width:1.2;stroke-dasharray:6 4}' +
    '.fc-container-label{fill:#666666;font-size:11px;font-weight:700;font-family:' + EXPORT_FONT + '}';
  var EXPORT_LEGEND = '記号：角丸＝端子（開始／終了）・長方形＝処理・' +
    'ひし形＝判断（はい／いいえに分岐）・平行四辺形＝入出力・' +
    '両側に縦線＝定義済み処理（関数呼び出し・定義）・六角形＝ループ端・' +
    '小さい円＝結合子（分岐の合流）・矢印＝流れ線。';

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function exportDateStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function exportFileName(ext) {
    return 'flowchart-' + (lastChart ? lastChart.mode : mode()) + '-' +
      exportDateStr().replace(/-/g, '') + '.' + ext;
  }
  function ensureChart() {
    if (!lastChart || lastChart.code !== editor.value || lastChart.mode !== mode()) generate();
    if (!lastChart) {
      statusEl.textContent = '出力できるフローチャートがありません。' +
        'プログラム系モード（Python／C言語／Web／Kotlin）でコードを用意してから押してください。';
      return false;
    }
    return true;
  }
  function exportSvg() {
    var inner = lastChart.svgInner
      .replace(/var\(--surface\)/g, '#ffffff')
      .replace(/var\(--border-strong\)/g, '#555555')
      .replace(/fill="context-stroke"/g, 'fill="#666666"')
      .replace(/ selected"/g, '"');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + lastChart.w + ' ' + lastChart.h +
      '" width="' + lastChart.w + '" height="' + lastChart.h +
      '" role="img" aria-label="フローチャート"><style>' + EXPORT_SVG_CSS + '</style>' +
      inner + '</svg>';
  }
  function buildExportHtml() {
    var mLabel = MODE_LABEL[lastChart.mode] || lastChart.mode;
    var title = 'フローチャート（' + mLabel + '）';
    var nodeMap = {};
    lastChart.nodeMap.forEach(function (n) { nodeMap[n.id] = n; });
    var codeLinesHtml = lastChart.code.split('\n').map(function (ln, i) {
      return '<div class="code-line" id="code-line-' + (i + 1) + '" data-line="' + (i + 1) +
        '"><span class="ln">' + (i + 1) + '</span><span class="src">' +
        (ln ? esc(ln) : '&nbsp;') + '</span></div>';
    }).join('\n');
    var script = [
      'var NODE_MAP = ' + JSON.stringify(nodeMap).replace(/</g, '\\u003c') + ';',
      'var info = document.getElementById("info");',
      'function clearSel() {',
      '  document.querySelectorAll(".fc-node.selected").forEach(function (el) { el.classList.remove("selected"); });',
      '  document.querySelectorAll(".code-line.hl").forEach(function (el) { el.classList.remove("hl"); });',
      '}',
      'function showNode(id, scrollTo) {',
      '  var n = NODE_MAP[id];',
      '  if (!n) return;',
      '  clearSel();',
      '  var g = document.querySelector(\'.fc-node[data-fcid="\' + id + \'"]\');',
      '  if (g) g.classList.add("selected");',
      '  var first = null, texts = [];',
      '  for (var i = n.line; i <= n.endLine; i++) {',
      '    var el = document.getElementById("code-line-" + i);',
      '    if (el) { el.classList.add("hl"); if (!first) first = el;',
      '      texts.push(el.querySelector(".src").textContent.trim()); }',
      '  }',
      '  info.textContent = "選択中：" + n.line + "行目" +',
      '    (n.endLine > n.line ? "〜" + n.endLine + "行目" : "") + "「" + n.label + "」" +',
      '    (texts.join(" ") ? "　コード：" + texts.join(" ") : "");',
      '  var target = scrollTo === "chart" ? g : first;',
      '  if (target) target.scrollIntoView({ block: "center", behavior: "smooth" });',
      '}',
      'document.querySelectorAll(".fc-node").forEach(function (g) {',
      '  g.addEventListener("click", function () { showNode(g.getAttribute("data-fcid"), "code"); });',
      '  g.addEventListener("keydown", function (e) {',
      '    if (e.key === "Enter" || e.key === " ") {',
      '      e.preventDefault(); showNode(g.getAttribute("data-fcid"), "code");',
      '    }',
      '  });',
      '});',
      'document.querySelectorAll(".code-line").forEach(function (el) {',
      '  el.addEventListener("click", function () {',
      '    var lineNo = Number(el.getAttribute("data-line")), best = null;',
      '    Object.keys(NODE_MAP).forEach(function (id) {',
      '      var n = NODE_MAP[id];',
      '      if (lineNo >= n.line && lineNo <= n.endLine &&',
      '          (!best || (n.endLine - n.line) < (best.endLine - best.line))) best = n;',
      '    });',
      '    if (best) showNode(best.id, "chart");',
      '  });',
      '});'
    ].join('\n');
    return '<!DOCTYPE html>\n<html lang="ja">\n<head>\n<meta charset="utf-8">\n' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
      '<link rel="icon" href="data:,">\n<title>' + esc(title) + '</title>\n<style>\n' +
      'body{margin:0;padding:20px;background:#f5f7fa;color:#212121;font-family:' + EXPORT_FONT + ';line-height:1.7}' +
      'h1{font-size:22px;margin:0 0 4px}h2{font-size:17px;margin:26px 0 8px}' +
      '.meta{color:#555;font-size:13px;margin:0 0 10px}' +
      '#info{position:sticky;top:0;z-index:5;background:#1565c0;color:#fff;' +
      'padding:9px 14px;border-radius:8px;font-size:14px;margin:0 0 12px;' +
      'box-shadow:0 2px 10px rgba(0,0,0,.25);word-break:break-all}' +
      '.legend{background:#fff;border:1px solid #ccd;border-radius:8px;' +
      'padding:10px 14px;font-size:13px;color:#444;margin:0 0 14px}' +
      '.chart{background:#fff;border:1px solid #ccd;border-radius:8px;padding:14px;overflow:auto}' +
      '.chart svg{display:block;margin:0 auto;max-width:100%;height:auto}' +
      '.code{background:#fff;border:1px solid #ccd;border-radius:8px;padding:10px 0;' +
      'overflow:auto;font-family:ui-monospace,Consolas,"Courier New",monospace;font-size:13px;line-height:1.65}' +
      '.code-line{white-space:pre;cursor:pointer;padding:0 14px 0 0}' +
      '.code-line:hover{background:#eef4fb}' +
      '.code-line .ln{display:inline-block;width:52px;text-align:right;' +
      'padding-right:14px;color:#888;user-select:none}' +
      '.code-line.hl{background:rgba(21,101,192,.22);box-shadow:inset 3px 0 0 #1565c0}' +
      '.note{color:#555;font-size:12.5px}' +
      '@media print{body{background:#fff;padding:0}#info{display:none}' +
      '.chart,.legend,.code{border:none;padding:0}.chart svg{width:100%}' +
      '*{-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      '@page{size:A4 portrait;margin:12mm}}' +
      '\n</style>\n</head>\n<body>\n' +
      '<h1>🔀 ' + esc(title) + '</h1>\n' +
      '<p class="meta">言語職人 Ver.20261218-01 ／ 図形' + lastChart.count + '個' +
      (lastChart.truncated ? '（多いため先頭' + MAX_NODES + '個まで）' : '') +
      ' ／ 作成日 ' + exportDateStr() +
      ' ／ <a href="https://xsnowmoon.github.io/">Snow Moon</a></p>\n' +
      '<div id="info">図形をクリックすると、対応するコードが下に色付きで表示されます。' +
      'コードの行をクリックすると図形へ戻ります。</div>\n' +
      '<p class="legend">' + esc(EXPORT_LEGEND) + '</p>\n' +
      '<div class="chart">' + exportSvg() + '</div>\n' +
      '<h2>元のコード</h2>\n<div class="code">\n' + codeLinesHtml + '\n</div>\n' +
      '<p class="note">簡易解析で作ったフローチャートです。複雑な式・例外の流れ・' +
      'gotoなどは処理として表示する場合があります。</p>\n' +
      '<script>\n' + script + '\n<\/script>\n</body>\n</html>\n';
  }
  function saveExport(filename, blob) {
    if (typeof window.__saveBlob === 'function') return window.__saveBlob(filename, blob);
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    return Promise.resolve(true);
  }
  function exportHtml() {
    if (!ensureChart()) return;
    var filename = exportFileName('html');
    var blob = new Blob([buildExportHtml()], { type: 'text/html;charset=utf-8' });
    saveExport(filename, blob);
    statusEl.textContent = 'HTMLを出力しました：' + filename +
      '（単体で開けます。図形をクリックすると対応するコードが表示されます）';
  }

  function loadSvgImage(svgStr) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' }));
      var img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('図の画像化に失敗しました')); };
      img.src = url;
    });
  }
  function wrapCanvasText(ctx, text, maxW) {
    var lines = [], cur = '';
    String(text).split('').forEach(function (ch) {
      if (ch === '\n') { lines.push(cur); cur = ''; return; }
      if (cur && ctx.measureText(cur + ch).width > maxW) { lines.push(cur); cur = ch; }
      else cur += ch;
    });
    if (cur || !lines.length) lines.push(cur);
    return lines;
  }
  async function exportPdf() {
    if (!ensureChart()) return;
    if (!window.jspdf || !window.jspdf.jsPDF) {
      statusEl.textContent = 'PDF作成の部品が読み込めていないため、PDFを作れませんでした。' +
        '「⬇ HTML出力」をお使いください。';
      return;
    }
    var btn = panel.querySelector('#fcExportPdf');
    btn.disabled = true;
    statusEl.textContent = 'PDFを作成しています…';
    try {
      var img = await loadSvgImage(exportSvg());
      var PW = 1240, PH = 1808, PM = 56, CW = PW - PM * 2;
      var pages = [], cur = null, ctx = null, y = PM;
      function newPage() {
        cur = document.createElement('canvas');
        cur.width = PW; cur.height = PH;
        ctx = cur.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, PW, PH);
        ctx.fillStyle = '#212121';
        ctx.textBaseline = 'top';
        pages.push(cur);
        y = PM;
      }
      function ensureSpace(h) { if (y + h > PH - PM) newPage(); }
      function drawWrapped(text, font, lh, color) {
        ctx.font = font;
        ctx.fillStyle = color || '#212121';
        wrapCanvasText(ctx, text, CW).forEach(function (ln) {
          ensureSpace(lh);
          ctx.font = font;
          ctx.fillStyle = color || '#212121';
          ctx.fillText(ln, PM, y);
          y += lh;
        });
      }
      newPage();
      var mLabel = MODE_LABEL[lastChart.mode] || lastChart.mode;
      drawWrapped('🔀 フローチャート（' + mLabel + '）', '700 36px sans-serif', 48);
      drawWrapped('言語職人 Ver.20261218-01 ／ 図形' + lastChart.count + '個' +
        (lastChart.truncated ? '（多いため先頭' + MAX_NODES + '個まで）' : '') +
        ' ／ 作成日 ' + exportDateStr() + ' ／ Snow Moon', '22px sans-serif', 34, '#555555');
      y += 6;
      drawWrapped(EXPORT_LEGEND, '21px sans-serif', 32, '#444444');
      y += 14;
      /* 図：幅をページに合わせ、長い場合は空白の行で分けて切れを防ぐ */
      var scale = CW / lastChart.w;
      if (lastChart.h * scale > 12000) scale = 12000 / lastChart.h;
      var chartW = Math.round(lastChart.w * scale);
      var chartH = Math.max(1, Math.round(lastChart.h * scale));
      var chartCanvas = document.createElement('canvas');
      chartCanvas.width = chartW; chartCanvas.height = chartH;
      var cctx = chartCanvas.getContext('2d');
      cctx.fillStyle = '#ffffff';
      cctx.fillRect(0, 0, chartW, chartH);
      cctx.drawImage(img, 0, 0, chartW, chartH);
      var chartX = PM + Math.round((CW - chartW) / 2);
      var srcY = 0;
      while (srcY < chartH) {
        var avail = PH - PM - y;
        if (avail < 220) { newPage(); continue; }
        var take = Math.min(avail, chartH - srcY);
        if (take < chartH - srcY) {
          /* 分ける位置の手前で、図形のない空白行を探す */
          var winH = Math.min(300, take - 160);
          if (winH > 20) {
            var stripY = srcY + take - winH;
            var data = cctx.getImageData(0, stripY, chartW, winH).data;
            var bestRow = -1, bestCount = Infinity;
            for (var r = 0; r < winH; r++) {
              var cnt = 0;
              for (var px = 0; px < chartW; px += 4) {
                var o = (r * chartW + px) * 4;
                if (data[o] < 245 || data[o + 1] < 245 || data[o + 2] < 245) cnt++;
              }
              if (cnt <= bestCount) { bestCount = cnt; bestRow = r; }
            }
            if (bestRow >= 0) take = (stripY + bestRow) - srcY;
          }
        }
        ctx.drawImage(chartCanvas, 0, srcY, chartW, take, chartX, y, chartW, take);
        y += take + 18;
        srcY += take;
        if (srcY < chartH) newPage();
      }
      /* 元のコード */
      ensureSpace(90);
      y += 10;
      drawWrapped('元のコード', '700 28px sans-serif', 40);
      y += 4;
      var codeFont = '21px ui-monospace, Consolas, monospace';
      lastChart.code.split('\n').forEach(function (ln, i) {
        ctx.font = codeFont;
        var rows = wrapCanvasText(ctx, ln || ' ', CW - 84);
        rows.forEach(function (row, ri) {
          ensureSpace(30);
          ctx.font = codeFont;
          ctx.fillStyle = '#888888';
          if (ri === 0) {
            var num = String(i + 1);
            ctx.fillText(num, PM + 58 - ctx.measureText(num).width, y);
          }
          ctx.fillStyle = '#212121';
          ctx.fillText(row, PM + 84, y);
          y += 30;
        });
      });
      y += 14;
      drawWrapped('簡易解析で作ったフローチャートです。複雑な式・例外の流れ・' +
        'gotoなどは処理として表示する場合があります。', '20px sans-serif', 30, '#555555');
      var pdf = new window.jspdf.jsPDF('p', 'mm', 'a4');
      pages.forEach(function (page, i) {
        if (i > 0) pdf.addPage();
        pdf.addImage(page.toDataURL('image/jpeg', 0.92), 'JPEG', 10, 10, 190, 277);
        pdf.setFontSize(8);
        pdf.setTextColor(130);
        pdf.text('Snow Moon', 10, 293);
        pdf.text((i + 1) + ' / ' + pages.length, 200, 293, { align: 'right' });
      });
      var filename = exportFileName('pdf');
      await saveExport(filename, pdf.output('blob'));
      statusEl.textContent = 'PDFを出力しました：' + filename + '（A4・' + pages.length +
        'ページ。図が切れないようページ分けしています）';
    } catch (err) {
      statusEl.textContent = 'PDFを作れませんでした（' + (err && err.message) +
        '）。「⬇ HTML出力」をお使いください。';
    } finally {
      btn.disabled = false;
    }
  }
  panel.querySelector('#fcExportHtml').addEventListener('click', exportHtml);
  panel.querySelector('#fcExportPdf').addEventListener('click', exportPdf);

  window.gengoFlowchart = { generate: generate, open: function () { setOpen(true); },
    close: function () { setOpen(false); }, nodes: function () { return nodes; },
    exportHtml: exportHtml, exportPdf: exportPdf, buildExportHtml: buildExportHtml,
    lastChart: function () { return lastChart; } };
})();
