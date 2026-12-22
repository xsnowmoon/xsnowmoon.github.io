

function gengoScanLine(line, st, lang) {
var segs = [], masked = '', i = 0, n = line.length;
function push(t, txt) {
if (!txt) return;
var last = segs[segs.length - 1];
if (last && last.t === t && t === 'code') last.s += txt;
else segs.push({ t: t, s: txt});
masked += (t === 'code')? txt: txt.replace(/[^\n]/g, ' ');
}

if (st.tri) {
var q3 = st.tri + st.tri + st.tri;
var e3 = line.indexOf(q3);
if (e3 < 0) { push('str', line); return { segs: segs, masked: masked, inert: true};}
push('str', line.slice(0, e3 + 3)); i = e3 + 3; st.tri = null;
var restScan = gengoScanLine(line.slice(i), st, lang);
return { segs: segs.concat(restScan.segs), masked: masked + restScan.masked, inert: true, startsInStr: true};
}
if (st.tpl) {
var et = 0, foundT = false;
while (et < n) {
if (line[et] === '\\') { et += 2; continue;}
if (line[et] === '`') { foundT = true; break;}
et++;
}
if (!foundT) { push('str', line); return { segs: segs, masked: masked, inert: true};}
push('str', line.slice(0, et + 1)); i = et + 1; st.tpl = false;
var restTpl = gengoScanLine(line.slice(i), st, lang);
return { segs: segs.concat(restTpl.segs), masked: masked + restTpl.masked, inert: true, startsInStr: true};
}
if (st.block) {
var eb = line.indexOf('*/');
if (eb < 0) { push('com', line); return { segs: segs, masked: masked, inert: false};}
push('com', line.slice(0, eb + 2)); i = eb + 2; st.block = false;
}
var codeBuf = '';
function flushCode() { if (codeBuf) { push('code', codeBuf); codeBuf = '';}}
while (i < n) {
var ch = line[i], nx = line[i + 1] || '', nx2 = line[i + 2] || '';
if (lang === 'python' && ch === '#') { flushCode(); push('com', line.slice(i)); i = n; break;}
if (lang!== 'python' && ch === '/' && nx === '/') { flushCode(); push('com', line.slice(i)); i = n; break;}
if (lang!== 'python' && ch === '/' && nx === '*') {
flushCode();
var ebc = line.indexOf('*/', i + 2);
if (ebc < 0) { push('com', line.slice(i)); st.block = true; i = n; break;}
push('com', line.slice(i, ebc + 2)); i = ebc + 2; continue;
}

if ((lang === 'python' && (ch === '"' || ch === "'") && nx === ch && nx2 === ch) ||
(lang === 'kotlin' && ch === '"' && nx === '"' && nx2 === '"')) {

var pm = codeBuf.match(/(^|[^A-Za-z0-9_.])([rRbBfFuU]{1,2})$/);
var pre = '';
if (lang === 'python' && pm) { pre = pm[2]; codeBuf = codeBuf.slice(0, codeBuf.length - pre.length);}
flushCode();
var close = line.indexOf(ch + ch + ch, i + 3);
if (close < 0) { push('str', pre + line.slice(i)); st.tri = ch; i = n; break;}
push('str', pre + line.slice(i, close + 3)); i = close + 3; continue;
}

if (ch === '"' || ch === "'" || (ch!== "'" && ch === '`')) {
var pm2 = codeBuf.match(/(^|[^A-Za-z0-9_.])([rRbBfFuU]{1,2})$/);
var pre2 = '', raw = false;
if (lang === 'python' && pm2) { pre2 = pm2[2]; raw = /[rR]/.test(pre2); codeBuf = codeBuf.slice(0, codeBuf.length - pre2.length);}
flushCode();
var j = i + 1;
while (j < n) {
if (!raw && line[j] === '\\') { j += 2; continue;}
if (lang === 'kotlin' && ch === '"' && line[j] === '$' && line[j + 1] === '{') {
/* 文字列テンプレート ${...} の中の引用符で文字列が終わったと誤認しない */
var tplDepth = 1; j += 2;
while (j < n && tplDepth > 0) {
if (line[j] === '{') tplDepth++;
else if (line[j] === '}') tplDepth--;
else if (line[j] === '"' || line[j] === "'") {
var innerQ = line[j]; j++;
while (j < n && line[j] !== innerQ) { if (line[j] === '\\') j++; j++; }
}
j++;
}
continue;
}
if (line[j] === ch) break;
j++;
}
if (j >= n) {
if (ch === '`') { push('str', pre2 + line.slice(i)); st.tpl = true;}
else push('str', pre2 + line.slice(i));
i = n; break;
}
push('str', pre2 + line.slice(i, j + 1)); i = j + 1; continue;
}

if (lang === 'js' && ch === '/') {
var cbr = codeBuf.replace(/\s+$/, ''), isRe = false;
if (cbr === '') { var lsg = segs[segs.length - 1]; isRe = (!lsg || lsg.t === 'com');}
else if ('(,=:[!&|?{};+-*%<>~^'.indexOf(cbr.slice(-1)) >= 0) isRe = true;
else if (/(^|[^\w$.])(return|typeof|case|in|of|delete|void|throw|new|else|do)$/.test(cbr)) isRe = true;
if (isRe) {
var rj = i + 1, rcls = false;
while (rj < n) {
var rc = line[rj];
if (rc === '\\') { rj += 2; continue;}
if (rc === '[') rcls = true;
else if (rc === ']') rcls = false;
else if (rc === '/' && !rcls) break;
rj++;
}
if (rj < n) {
rj++;
while (rj < n && /[a-z]/.test(line[rj])) rj++;
flushCode(); push('str', line.slice(i, rj)); i = rj; continue;
}
}
}
codeBuf += ch; i++;
}
flushCode();
return { segs: segs, masked: masked, inert: false};
}

var GENGO_OPS = ['>>>=', '===', '!==', '**=', '//=', '<<=', '>>=', '...', '=>', '?.', '??', '>>>', '**', '//', '==', '!=', '>=', '<=',
'+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '&&', '||', '++', '--', '->', '::', '<<', '>>'];
function gengoLexCode(text) {
var toks = [], i = 0, n = text.length, sp = false;
while (i < n) {
var ch = text[i];
if (/\s/.test(ch)) { sp = true; i++; continue;}
var cc = ch.charCodeAt(0);
if (/[A-Za-z_$]/.test(ch) || cc > 127) {
var j = i + 1;
while (j < n && (/[A-Za-z0-9_$]/.test(text[j]) || text.charCodeAt(j) > 127)) j++;
toks.push({ k: 'w', s: text.slice(i, j), sp: sp}); i = j;
} else if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(text[i + 1] || ''))) {
var j2 = i;
var numM = text.slice(i).match(/^(0[xX][0-9a-fA-F_]+|0[oO][0-7_]+|0[bB][01_]+|(?:\d[\d_]*)?\.\d[\d_]*(?:[eE][+-]?\d+)?|\d[\d_]*(?:\.(?:\d[\d_]*)?)?(?:[eE][+-]?\d+)?)[jJfFlLuU]*/);
if (numM) j2 = i + numM[0].length;
else { j2 = i + 1; while (j2 < n && /[0-9A-Za-z._]/.test(text[j2])) j2++; }
toks.push({ k: 'n', s: text.slice(i, j2), sp: sp}); i = j2;
} else {
var op = null;
for (var k = 0; k < GENGO_OPS.length; k++) {
if (text.substr(i, GENGO_OPS[k].length) === GENGO_OPS[k]) { op = GENGO_OPS[k]; break;}
}
if (op) { toks.push({ k: 'op', s: op, sp: sp}); i += op.length;}
else if ('=<>+-*/%&|^!~'.indexOf(ch) >= 0) { toks.push({ k: 'op', s: ch, sp: sp}); i++;}
else { toks.push({ k: 'p', s: ch, sp: sp}); i++;}
}
sp = false;
}
return toks;
}

function gengoIsUnaryCtx(t, prev) {
if (!t || t.k!== 'op') return false;
if (t.s!== '+' && t.s!== '-' && t.s!== '*' && t.s!== '&' && t.s!== '!' && t.s!== '~' && t.s!== '**') return false;
if (!prev) return true;
if (prev.k === 'op') return true;
if (prev.s === '(' || prev.s === '[' || prev.s === '{' || prev.s === ',' || prev.s === ';') return true;
if (prev.s === ':' || prev.s === '?') return true; 
if (prev.k === 'w' && /^(return|case|else|and|or|not|in|is|if|elif|while|yield|lambda|assert|print)$/.test(prev.s) && prev.s !== 'print') return true;
return false;
}
var GENGO_C_TYPES = { 'int': 1, 'char': 1, 'float': 1, 'double': 1, 'long': 1, 'short': 1, 'unsigned': 1, 'signed': 1, 'void': 1, 'bool': 1, 'size_t': 1, 'struct': 1, 'enum': 1, 'const': 1 };
var GENGO_KW_PAREN = { 'if': 1, 'for': 1, 'while': 1, 'switch': 1, 'catch': 1, 'elif': 1, 'with': 1, 'when': 1, 'sizeof': 1};

function gengoJoinTokens(toks, lang) {
var out = '', prev = null, prevUnary = false;

if (lang === 'c') {
var cst = [];
for (var ci = 0; ci < toks.length; ci++) {
if (toks[ci].k === 'p' && toks[ci].s === '(') cst.push(ci);
else if (toks[ci].k === 'p' && toks[ci].s === ')' && cst.length) {
var co = cst.pop(), allTy = (ci - co > 1);
for (var cj = co + 1; cj < ci && allTy; cj++) {
var ct = toks[cj];
if (!((ct.k === 'w' && (GENGO_C_TYPES[ct.s] || /_t$/.test(ct.s))) || ct.s === '*')) allTy = false;
}
var cb = toks[co - 1];
if (allTy && (!cb || cb.k !== 'w' || cb.s === 'return' || cb.s === 'case')) toks[ci].cast = true;
}
}
}

if (lang === 'kotlin') {
for (var gi = 0; gi < toks.length; gi++) {
var gt = toks[gi];
if (gt.k !== 'op' || gt.s !== '<') continue;
var gp = toks[gi - 1];
if (!(gp && gp.k === 'w' && (gp.s === 'fun' || !gt.sp))) continue;
var gd = 0, gpd = 0, gclose = -1, gprevW = false;
for (var gj = gi; gj < toks.length; gj++) {
var q = toks[gj];
if (q.s === '<') gd++;
else if (q.s === '>') gd--;
else if (q.s === '>>') gd -= 2;
else if (q.s === '(') gpd++;
else if (q.s === ')') { gpd--; if (gpd < 0) break;}
else if (q.k === 'w') {
if (gprevW && !/^(in|out|vararg|reified)$/.test(toks[gj - 1].s)) break;
}
else if (!(q.s === ',' || q.s === '?' || q.s === '.' || q.s === '*' || q.s === '->' || q.s === '[' || q.s === ']' || q.s === ':')) break;
gprevW = (q.k === 'w');
if (gd < 0) break;
if (gd === 0 && gj > gi) { gclose = gj; break;}
}
if (gclose > 0 && gpd === 0) { gt.gen = 'open'; toks[gclose].gen = 'close';}
}
}
var pstack = []; 
for (var idx = 0; idx < toks.length; idx++) {
var t = toks[idx];
t.tightEq = (lang === 'python' && t.k === 'op' && t.s === '=' && pstack.length > 0 && !pstack[pstack.length - 1].annot);
var unary = gengoIsUnaryCtx(t, prev);
if (!unary && lang === 'c' && prev && prev.cast && t.k === 'op' && /^(\*|&|-|\+|~|!)$/.test(t.s)) unary = true;
if (!unary && lang === 'c' && (t.s === '*' || t.s === '&') && prev && prev.k === 'w' && (GENGO_C_TYPES[prev.s] || /_t$/.test(prev.s))) unary = true;
if (prev) {
var space = false;
if (t.k === 'com') space = true;
else if (t.tightEq || prev.tightEq) space = false; 
else if (t.gen === 'open') space = (prev.s === 'fun'); 
else if (prev.gen === 'open' || t.gen === 'close') space = false;
else if (prev.gen === 'close' && (t.s === '(' || t.s === '::')) space = false;
else if (t.s === ')' || t.s === ']') space = false;
else if (prev.s === '(' || prev.s === '[') space = false;
else if (t.s === ',') space = false;
else if (prev.s === ',') space = true;
else if (t.s === ';') space = false;
else if (prev.s === ';') space = (t.s!== ')');
else if (t.s === '.' || t.s === '::' || (t.s === '->' && lang === 'c')) space = false;
else if (prev.s === '.' || prev.s === '::' || (prev.s === '->' && lang === 'c')) space = false;
else if (t.s === '++' || t.s === '--' || prev.s === '++' || prev.s === '--') space = false;
else if (t.s === ':' || prev.s === ':') space = t.sp;
else if (t.s === '?' || prev.s === '?') space = t.sp;
else if (t.s === '(' || t.s === '[') {
if (prev.k === 'w') space =!!GENGO_KW_PAREN[prev.s];
else if (prev.k === 'op') space =!prevUnary;
else space = t.sp;
}
else if (lang === 'python' && (prev.s === '{' || t.s === '}')) space = false;
else if (lang!== 'python' && t.s === '{') space =!(prev.s === '(' || prev.s === '[' || prev.s === '{');
else if (lang!== 'python' && prev.s === '{') space = (t.s!== '}');
else if (lang!== 'python' && t.s === '}') space = (prev.s!== '{');
else if (lang!== 'python' && prev.s === '}' && t.k === 'w') space = true; 
else if (prev.k === 'op' &&!prevUnary) space = true; 
else if (t.k === 'op' &&!unary) space = true; 
else if (prev.k === 'op' && prevUnary) space = false; 
else if (t.k === 'op' && unary) space = (prev.k === 'w'); 
else space = t.sp;
if (space) out += ' ';
}
out += t.s;
if (lang === 'python' && t.k === 'p') {
if (t.s === '(') pstack.push({ annot: false});
else if (t.s === ')') pstack.pop();
else if (t.s === ',' && pstack.length) pstack[pstack.length - 1].annot = false;
else if (t.s === ':' && pstack.length) pstack[pstack.length - 1].annot = true;
}
prevUnary = unary;
prev = t;
}
return out;
}

function gengoSpaceLine(scanned, lang) {
var toks = [];
for (var i = 0; i < scanned.segs.length; i++) {
var seg = scanned.segs[i];
if (seg.t === 'code') {
var lt = gengoLexCode(seg.s);
for (var j = 0; j < lt.length; j++) toks.push(lt[j]);
} else {
toks.push({ k: seg.t, s: seg.s.replace(/\s+$/, ''), sp: true});
}
}
return gengoJoinTokens(toks, lang);
}

function gengoVisualWidth(ws) {
var w = 0;
for (var i = 0; i < ws.length; i++) w += (ws[i] === '\t')? (4 - (w % 4)): 1;
return w;
}
function gengoBracketNet(masked, open, close) {
var d = 0;
for (var i = 0; i < masked.length; i++) {
if (masked[i] === open) d++;
else if (masked[i] === close) d--;
}
return d;
}

function gengoFormatCode(code, lang, indentOnly) {
var lines = String(code).split('\n');
var st = { block: false, tri: null, tpl: false};
var scanned = [];
var i, sc;
for (i = 0; i < lines.length; i++) {
sc = gengoScanLine(lines[i], st, lang);
scanned.push(sc);
}
var out = [];
if (lang === 'python') {
var stack = [], prevOpener = false, prevW = 0, prevBackslash = false, bracket = 0, stmtW = 0, openerW = 0;
for (i = 0; i < lines.length; i++) {
sc = scanned[i];
var raw = lines[i];
if (raw.trim() === '') { out.push(''); continue;}
if (sc.inert) { out.push(raw.replace(/\s+$/, '')); continue;}
var w = gengoVisualWidth(raw.match(/^[ \t]*/)[0]);
var maskedTrim = sc.masked.replace(/\s+$/, '');
var stripped = maskedTrim.trim();
var depthBefore = bracket;
bracket += gengoBracketNet(sc.masked, '(', ')') + gengoBracketNet(sc.masked, '[', ']') + gengoBracketNet(sc.masked, '{', '}');
if (depthBefore === 0 && !prevBackslash) stmtW = w;
var level;
if (prevOpener && w > openerW) {
if (stack.length === 0 || w > stack[stack.length - 1]) { stack.push(w); level = stack.length;}
else if (w > openerW) { stack.push(w); level = stack.length;}
else level = stack.length + 1;
} else {
while (stack.length && w < stack[stack.length - 1]) stack.pop();
level = stack.length;
}
if (prevBackslash) level += 1;
if (depthBefore > 0 &&!/^[\)\]\}]/.test(stripped)) level += 1;
var opener = /:$/.test(maskedTrim) && bracket === 0 &&
(/^\s*(async\s+def|async\s+for|async\s+with|def|class|if|elif|else|for|while|try|except|finally|with|match|case)\b/.test(sc.masked) || depthBefore > 0 || prevBackslash);
prevOpener = opener;
if (opener) openerW = stmtW;
prevBackslash = /\\$/.test(maskedTrim);
prevW = w;
out.push(' '.repeat(level * 4) + (indentOnly ? raw.trim() : gengoSpaceLine(sc, lang)));
}
} else {
var depth = 0, brk = 0;
for (i = 0; i < lines.length; i++) {
sc = scanned[i];
var raw2 = lines[i];
if (raw2.trim() === '') { out.push(''); continue;}
if (sc.inert) { out.push(raw2.replace(/\s+$/, '')); continue;}
var stripped2 = sc.masked.trim();
if (/^#/.test(stripped2)) { out.push(raw2.trim()); continue;} 
var startsCloseBrace = stripped2.charAt(0) === '}';
var startsCloser = /^[\)\]]/.test(stripped2);
var lv = depth - (startsCloseBrace? 1: 0);
if (lv < 0) lv = 0;
if (brk > 0 &&!startsCloser &&!startsCloseBrace) lv += 1;
depth += gengoBracketNet(sc.masked, '{', '}');
brk += gengoBracketNet(sc.masked, '(', ')') + gengoBracketNet(sc.masked, '[', ']');
out.push(' '.repeat(lv * 4) + (indentOnly ? raw2.trim() : gengoSpaceLine(sc, lang)));
}
}
return out.join('\n');
}

function gengoWithFormat(r, lang) {
  try {
    var indented = (lang === 'web' && typeof gengoWebFormat === 'function') ? gengoWebFormat(r.code) : gengoFormatCode(r.code, lang, true);
    var after = (lang === 'web' && typeof gengoWebCorrect === 'function') ? gengoWebCorrect(r.code) : gengoFormatCode(r.code, lang, false);
    if (typeof after === 'string' && after !== r.code) {
      var logs = [];
      if (typeof indented === 'string' && indented !== r.code) logs.push('インデント（字下げ）を、ブロックの深さに合わせて整えました');
      if (after !== indented) logs.push('演算子や代入（=）の前後など、文字の隙間（空白）をそろえました');
      r.code = after;
      r.log = (r.log || []).concat(logs);
    }
  } catch (e) {}
  return r;
}

function gengoDiffLines(aLines, bLines) {
var a = aLines, b = bLines, n = a.length, m = b.length, ops = [];
var tooBig = (n + 1) * (m + 1) > 2500000;
if (!tooBig) {
var W = m + 1, dp = new Uint32Array((n + 1) * W), i2, j2;
for (i2 = n - 1; i2 >= 0; i2--) {
for (j2 = m - 1; j2 >= 0; j2--) {
dp[i2 * W + j2] = (a[i2] === b[j2])
? dp[(i2 + 1) * W + j2 + 1] + 1
: Math.max(dp[(i2 + 1) * W + j2], dp[i2 * W + j2 + 1]);
}
}
var x = 0, y = 0;
while (x < n && y < m) {
if (a[x] === b[y]) { ops.push({ t: 'eq', ai: x, bi: y}); x++; y++;}
else if (dp[(x + 1) * W + y] >= dp[x * W + y + 1]) { ops.push({ t: 'del', ai: x}); x++;}
else { ops.push({ t: 'add', bi: y}); y++;}
}
while (x < n) { ops.push({ t: 'del', ai: x}); x++;}
while (y < m) { ops.push({ t: 'add', bi: y}); y++;}
} else {

var inB = {}, inA = {}, k3;
for (k3 = 0; k3 < m; k3++) inB[b[k3]] = true;
for (k3 = 0; k3 < n; k3++) inA[a[k3]] = true;
var usedB = {};
for (var x2 = 0; x2 < n; x2++) {
if (inB[a[x2]] &&!usedB[a[x2]]) { ops.push({ t: 'eq', ai: x2, bi: -1}); usedB[a[x2]] = true;}
else ops.push({ t: 'del', ai: x2});
}
var addOps = [];
for (var y2 = 0; y2 < m; y2++) if (!inA[b[y2]]) addOps.push({ t: 'add', bi: y2});
ops = ops.concat(addOps);
}

var entries = [], bandsP = {}, bandsT = {}, p = 0;
while (p < ops.length) {
if (ops[p].t === 'eq') { p++; continue;}
var dels = [], adds = [];
while (p < ops.length && ops[p].t!== 'eq') {
if (ops[p].t === 'del') dels.push(ops[p].ai); else adds.push(ops[p].bi);
p++;
}
var pairs = Math.min(dels.length, adds.length), k2;
for (k2 = 0; k2 < pairs; k2++) {
entries.push({ type: 'chg', parentLine: dels[k2] + 1, targetLine: adds[k2] + 1, parentText: a[dels[k2]], targetText: b[adds[k2]]});
bandsP[dels[k2] + 1] = 'diff-chg'; bandsT[adds[k2] + 1] = 'diff-chg';
}
for (; k2 < dels.length; k2++) {
entries.push({ type: 'del', parentLine: dels[k2] + 1, targetLine: 0, parentText: a[dels[k2]], targetText: ''});
bandsP[dels[k2] + 1] = 'diff-del';
}
for (; k2 < adds.length; k2++) {
entries.push({ type: 'add', parentLine: 0, targetLine: adds[k2] + 1, parentText: '', targetText: b[adds[k2]]});
bandsT[adds[k2] + 1] = 'diff-add';
}
}
return { entries: entries, bands: { parent: bandsP, target: bandsT}};
}

(function () {
  var editorEl = document.getElementById('editor');
  var backdropEl = document.getElementById('backdrop');
  var gutterEl = document.getElementById('gutter');
  var cmpInfo = document.getElementById('cmpInfo');
  var cmpPanel = document.getElementById('cmpPanel');
  var cmpList = document.getElementById('cmpList');
  var cmpTitle = document.getElementById('cmpPanelTitle');
  var targetSel = document.getElementById('cmpTargetSel');
  if (!editorEl || !targetSel) return;

  function mode() { return window.__gengoMode || 'python'; }
  function escHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  
  function gotoLine(n) {
    var lines = editorEl.value.split('\n');
    var total = lines.length;
    if (n < 1) n = 1;
    if (n > total) n = total;
    var start = 0;
    for (var i = 0; i < n - 1; i++) start += lines[i].length + 1;
    editorEl.focus();
    editorEl.setSelectionRange(start, start + lines[n - 1].length);
    var lh = parseFloat(getComputedStyle(editorEl).lineHeight) || 22.4;
    editorEl.scrollTop = Math.max(0, (n - 3) * lh);
  }

  
  document.getElementById('btnFormat').addEventListener('click', function () {
    var m = mode();
    if (m === 'text' || m === 'binary') return;
    var before = editorEl.value;
    if (!before) { cmpInfo.textContent = '整形するプログラムがありません。'; return; }
    var after;
    if (m === 'web' && typeof gengoWebCorrect === 'function') after = gengoWebCorrect(before);
    else if (m === 'web' && typeof gengoWebFormat === 'function') after = gengoWebFormat(before);
    else after = gengoFormatCode(before, m);
    if (after === before) { cmpInfo.textContent = '🧹 整形の必要はありませんでした（すでに整っています）。'; return; }
    if (typeof pushHistory === 'function') pushHistory(before);
    editorEl.value = after;
    if (typeof pushHistory === 'function') pushHistory(after);
    clearCompare(false);
    if (typeof renderEditor === 'function') renderEditor();
    if (typeof runFullCheck === 'function') runFullCheck();
    if (typeof saveTabs === 'function') saveTabs();
    cmpInfo.textContent = '🧹 整形しました（インデントと演算子の前後の空白をそろえました）。';
  });

  
  var cmpState = null; 

  function syncActiveTab() {
    if (typeof fileTabs !== 'undefined' && fileTabs[activeTab]) fileTabs[activeTab].code = editorEl.value;
  }
  function refreshTargets() {
    var cur = targetSel.value;
    targetSel.innerHTML = '';
    if (typeof fileTabs === 'undefined') return;
    for (var i = 1; i < fileTabs.length; i++) {
      var opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = '「' + fileTabs[i].name + '」と比べる';
      targetSel.appendChild(opt);
    }
    var few = fileTabs.length < 2;
    targetSel.disabled = few;
    document.getElementById('btnCmpRun').disabled = few;
    if (few) { cmpInfo.textContent = '比較にはタブが2つ以上必要です（＋新規で追加できます）。'; return; }
    if (cur && parseInt(cur, 10) < fileTabs.length) targetSel.value = cur;
  }
  if (typeof renderTabs === 'function') {
    var prevRenderTabs = renderTabs;
    renderTabs = function () { prevRenderTabs(); refreshTargets(); };
  }

  function bandMapFor(tabIdx) {
    if (!cmpState) return null;
    if (tabIdx === 0) return cmpState.bands.parent;
    if (tabIdx === cmpState.target) return cmpState.bands.target;
    return null;
  }
  function applyDiffBands() {
    var map = bandMapFor(activeTab);
    if (!map) return;
    var spans = backdropEl.querySelectorAll('.line');
    var gspans = gutterEl.querySelectorAll('span');
    for (var ln in map) {
      var idx = parseInt(ln, 10) - 1;
      if (spans[idx]) spans[idx].classList.add(map[ln]);
      if (gspans[idx]) gspans[idx].classList.add('g' + map[ln]);
    }
  }
  if (typeof renderEditor === 'function') {
    var prevRenderEditor = renderEditor;
    renderEditor = function () { prevRenderEditor(); applyDiffBands(); };
  }

  function renderCmpPanel() {
    if (!cmpState) { cmpPanel.style.display = 'none'; return; }
    var parentName = fileTabs[0].name, targetName = fileTabs[cmpState.target].name;
    cmpTitle.textContent = '🔍 比較結果：親「' + parentName + '」 ⇔ 「' + targetName + '」（変更 ' + cmpState.entries.length + ' 件）';
    cmpList.innerHTML = '';
    cmpState.entries.forEach(function (e, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cmp-row' + (i === cmpState.pos ? ' current' : '');
      var badge = e.type === 'chg' ? '変更' : (e.type === 'add' ? '追加' : '削除');
      var lines = e.type === 'chg' ? ('親 ' + e.parentLine + ' 行 ⇔ 比較先 ' + e.targetLine + ' 行')
        : (e.type === 'add' ? ('比較先 ' + e.targetLine + ' 行') : ('親 ' + e.parentLine + ' 行'));
      var texts = e.type === 'chg' ? (e.parentText + '  →  ' + e.targetText)
        : (e.type === 'add' ? e.targetText : e.parentText);
      btn.innerHTML = '<span class="cmp-badge ' + e.type + '">' + badge + '</span>' +
        '<span class="cmp-lines">' + lines + '</span>' +
        '<span class="cmp-texts">' + escHtml(texts) + '</span>';
      btn.addEventListener('click', function () { jumpToEntry(i); });
      cmpList.appendChild(btn);
    });
    cmpPanel.style.display = '';
  }

  function jumpToEntry(i) {
    if (!cmpState || !cmpState.entries.length) return;
    var len = cmpState.entries.length;
    cmpState.pos = ((i % len) + len) % len;
    var e = cmpState.entries[cmpState.pos];
    if (e.type === 'del') {
      if (activeTab !== 0 && typeof switchTab === 'function') switchTab(0);
      gotoLine(e.parentLine);
    } else {
      if (activeTab !== cmpState.target && typeof switchTab === 'function') switchTab(cmpState.target);
      gotoLine(e.targetLine);
    }
    renderCmpPanel();
    cmpInfo.textContent = '変更 ' + (cmpState.pos + 1) + ' / ' + len + ' 件目です。';
  }

  function clearCompare(announce) {
    if (!cmpState) return;
    cmpState = null;
    cmpPanel.style.display = 'none';
    if (typeof renderEditor === 'function') renderEditor();
    if (announce) cmpInfo.textContent = '比較結果を消しました。';
  }

  document.getElementById('btnCmpRun').addEventListener('click', function () {
    syncActiveTab();
    var t = parseInt(targetSel.value, 10);
    if (isNaN(t) || t < 1 || t >= fileTabs.length) { cmpInfo.textContent = '比べる相手のタブを選んでください。'; return; }
    var res = gengoDiffLines(fileTabs[0].code.split('\n'), fileTabs[t].code.split('\n'));
    cmpState = { target: t, entries: res.entries, pos: -1, bands: res.bands };
    renderCmpPanel();
    if (typeof renderEditor === 'function') renderEditor();
    cmpInfo.textContent = res.entries.length
      ? ('親「' + fileTabs[0].name + '」と「' + fileTabs[t].name + '」を比べました。変更は ' + res.entries.length + ' 件です。')
      : ('親「' + fileTabs[0].name + '」と「' + fileTabs[t].name + '」は同じ内容でした。');
  });
  document.getElementById('btnCmpNext').addEventListener('click', function () {
    if (!cmpState || !cmpState.entries.length) { cmpInfo.textContent = '先に「比較する」を押してください。'; return; }
    jumpToEntry(cmpState.pos + 1);
  });
  document.getElementById('btnCmpPrev').addEventListener('click', function () {
    if (!cmpState || !cmpState.entries.length) { cmpInfo.textContent = '先に「比較する」を押してください。'; return; }
    jumpToEntry(cmpState.pos - 1);
  });
  document.getElementById('btnCmpClear').addEventListener('click', function () { clearCompare(true); });

  
  editorEl.addEventListener('input', function () {
    if (cmpState) {
      cmpState = null;
      cmpPanel.style.display = 'none';
      cmpInfo.textContent = 'コードが編集されたため、比較結果を消しました。もう一度「比較する」を押してください。';
    }
  });

  

  function applyVis() {
    var hide = (mode() === 'text' || mode() === 'binary');
    var row = document.getElementById('fmtCmpRow');
    if (row) row.style.display = hide ? 'none' : '';
    if (hide) cmpPanel.style.display = 'none';
    else if (cmpState) cmpPanel.style.display = '';
  }
  if (typeof gengoApplyModeUI === 'function') {
    var prevApplyModeUI = gengoApplyModeUI;
    gengoApplyModeUI = function () { prevApplyModeUI(); applyVis(); };
  }
  refreshTargets();
  applyVis();
})();
