/* Ver.20261204：インデントの縦線。描き直し（renderEditor）のあとに、各行の字下げ桁数を --ind に入れるだけ */
(function () {
  var KEY = 'gengo_indent_guides', on = true;
  try { if (localStorage.getItem(KEY) === '0') on = false; } catch (e) {}
  function width(ws) { var w = 0; for (var i = 0; i < ws.length; i++) w += (ws[i] === '\t') ? 4 - (w % 4) : 1; return w; }
  function apply() {
    var bd = document.getElementById('backdrop'), ed = document.getElementById('editor');
    if (!bd || !ed) return;
    bd.classList.toggle('guides-off', !on);
    if (!on) return;
    var lines = ed.value.split('\n'), n = lines.length, ind = new Array(n), nxt = new Array(n), i, min = 99, nx = 0, prev = 0;
    for (i = 0; i < n; i++) {
      if (lines[i].trim() === '') ind[i] = -1;
      else { ind[i] = width(/^[ \t]*/.exec(lines[i])[0]); if (ind[i] > 0 && ind[i] < min) min = ind[i]; }
    }
    for (i = n - 1; i >= 0; i--) { if (ind[i] >= 0) nx = ind[i]; nxt[i] = nx; }
    bd.style.setProperty('--step', (min === 2 || min === 3) ? min : 4);
    var kids = bd.children;
    for (i = 0; i < n && i < kids.length; i++) {
      var v = ind[i];
      if (v < 0) v = Math.min(prev, nxt[i]); else prev = v;
      kids[i].style.setProperty('--ind', v);
    }
  }
  if (typeof renderEditor === 'function') {
    var base = renderEditor;
    renderEditor = function () { var r = base.apply(this, arguments); apply(); return r; };
  }
  var tg = document.getElementById('guideToggle');
  if (tg) {
    tg.checked = on;
    tg.addEventListener('change', function () { on = tg.checked; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {} if (typeof renderEditor === 'function') renderEditor(); });
  }
  apply();
})();
