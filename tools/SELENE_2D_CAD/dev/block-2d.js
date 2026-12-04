
  /* ===== Ver.20261204.2.27 追加：表（部品表）・ピッタリ移動補助・自動再生デモ =====
     学習コーナー「スノームーンと楽しく学習」の2D版。
     表は entity type 'table'。セル文字は常に上下左右中央で描かれ、
     文字が長くなったら列が自動で広がる。 */

  /* ---------- 表 ---------- */
  var nx2MeasureCanvas = null;
  function nx2MakeTable(x, y) {
    return {
      id: window.uid(), type: 'table', layerId: 'dim',
      x: x, y: y, rows: 5, rowH: 9, textH: 4, header: true,
      colW: [14, 52, 14, 46],
      cells: [
        ['番号', '部品名', '個数', '仕様'],
        ['1', '', '', ''],
        ['2', '', '', ''],
        ['3', '', '', ''],
        ['4', '', '', '']
      ],
      lineWidth: 0.25
    };
  }
  function nx2TableSize(ent) {
    return { W: (ent.colW || []).reduce((a, b) => a + b, 0), H: (ent.rows || 0) * (ent.rowH || 10) };
  }
  function nx2MeasureCol(ent, ci) {
    if (!nx2MeasureCanvas) nx2MeasureCanvas = document.createElement('canvas');
    const c = nx2MeasureCanvas.getContext('2d');
    c.font = '100px sans-serif';
    let w = 12;
    (ent.cells || []).forEach(row => {
      const t = (row && row[ci]) || '';
      if (t) w = Math.max(w, c.measureText(t).width / 100 * (ent.textH || 4) + 5);
    });
    return Math.round(w * 10) / 10;
  }
  function nx2AutoFitTable(ent) {
    ent.colW = ent.colW.map((_, ci) => nx2MeasureCol(ent, ci));
  }
  var nx2EditingTableId = null;
  function nx2OpenTableEditor(id) {
    const ent = s().entities.find(e => e.id === id);
    if (!ent || ent.type !== 'table') return;
    nx2EditingTableId = id;
    nx2RenderTableEditor();
    document.getElementById('nx2-table-panel').style.display = 'block';
  }
  function nx2CloseTableEditor() {
    nx2EditingTableId = null;
    const p = document.getElementById('nx2-table-panel');
    if (p) p.style.display = 'none';
  }
  function nx2RenderTableEditor() {
    const ent = s().entities.find(e => e.id === nx2EditingTableId);
    const grid = document.getElementById('nx2-table-grid');
    if (!ent || !grid) return;
    grid.innerHTML = '';
    grid.style.gridTemplateColumns = `repeat(${ent.colW.length}, minmax(0,1fr))`;
    ent.cells.forEach((row, ri) => {
      ent.colW.forEach((_, ci) => {
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.value = (row && row[ci]) || '';
        inp.style.cssText = 'width:100%;box-sizing:border-box;background:#1f2937;color:#fff;border:1px solid #374151;border-radius:4px;padding:3px 4px;font-size:12px;';
        if (ri === 0 && ent.header !== false) inp.style.fontWeight = 'bold';
        inp.addEventListener('change', () => {
          window.saveHistory();
          ent.cells[ri][ci] = inp.value;
          const need = nx2MeasureCol(ent, ci);
          if (need > ent.colW[ci]) ent.colW[ci] = need; /* 長い文字は列を自動で広げる */
          updateUndoRedoButtons();
          drawNow();
        });
        grid.appendChild(inp);
      });
    });
  }
  function nx2TableMutate(fn) {
    const ent = s().entities.find(e => e.id === nx2EditingTableId);
    if (!ent) return;
    window.saveHistory();
    fn(ent);
    updateUndoRedoButtons();
    nx2RenderTableEditor();
    drawNow();
  }
  document.getElementById('nx2-table-close').addEventListener('click', nx2CloseTableEditor);
  document.getElementById('nx2-table-addrow').addEventListener('click', () => nx2TableMutate(ent => {
    ent.cells.push(ent.colW.map(() => ''));
    ent.rows = ent.cells.length;
  }));
  document.getElementById('nx2-table-delrow').addEventListener('click', () => nx2TableMutate(ent => {
    if (ent.cells.length > 1) ent.cells.pop();
    ent.rows = ent.cells.length;
  }));
  document.getElementById('nx2-table-addcol').addEventListener('click', () => nx2TableMutate(ent => {
    ent.colW.push(24);
    ent.cells.forEach(row => row.push(''));
  }));
  document.getElementById('nx2-table-delcol').addEventListener('click', () => nx2TableMutate(ent => {
    if (ent.colW.length > 1) { ent.colW.pop(); ent.cells.forEach(row => row.pop()); }
  }));
  document.getElementById('nx2-table-fit').addEventListener('click', () => nx2TableMutate(ent => nx2AutoFitTable(ent)));
  canvas.addEventListener('dblclick', e => {
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
    const wx = (sx - s().view.panX) / s().view.scale;
    const wy = (s().view.panY - sy) / s().view.scale;
    const hit = s().entities.find(en => en.type === 'table' && g().hitTestEntity(en, wx, wy, 10 / s().view.scale));
    if (hit) nx2OpenTableEditor(hit.id);
  });

  /* ---------- 自動再生デモ ---------- */
  var nx2Demo = { playing: false, paused: false, idx: 0, session: 0, snaps: [], speed: 1, started: false, scriptIdx: 0 };
  function nx2DemoSteps() { return NX2_DEMO_SCRIPTS[nx2Demo.scriptIdx].steps; }
  function nx2DemoSetCaption(text) {
    const cap = document.getElementById('nx2-demo-caption');
    if (cap) cap.textContent = text || '';
    const sub = document.getElementById('nx2-demo-subtitle');
    if (sub) { sub.textContent = text || ''; sub.style.display = text ? 'block' : 'none'; }
    nx2DemoSetProgress();
  }
  function nx2DemoSetProgress() {
    const el = document.getElementById('nx2-demo-progress');
    if (el) el.textContent = nx2Demo.started ? `ステップ ${nx2Demo.idx} / ${nx2DemoSteps().length}` : '';
  }
  function nx2DemoCursorEl() {
    let el = document.getElementById('nx2-demo-cursor');
    if (!el) {
      el = document.createElement('div');
      el.id = 'nx2-demo-cursor';
      el.style.cssText = 'position:fixed;left:0;top:0;width:24px;height:24px;margin:-12px 0 0 -12px;border-radius:50%;background:#ef4444;border:3px solid #fff;box-shadow:0 2px 10px rgba(0,0,0,.55);z-index:80;pointer-events:none;display:none;transition:left .7s ease,top .7s ease;';
      document.body.appendChild(el);
    }
    return el;
  }
  function nx2DemoAlive(session) { return nx2Demo.session === session && nx2Demo.playing; }
  function nx2DemoRawSleep(ms) { return new Promise(res => setTimeout(res, ms)); }
  async function nx2DemoSleep(ms, session) {
    let left = ms / (nx2Demo.speed || 1);
    while (left > 0) {
      if (!nx2DemoAlive(session)) return false;
      if (nx2Demo.paused) { await nx2DemoRawSleep(120); continue; }
      const stepMs = Math.min(100, left);
      await nx2DemoRawSleep(stepMs);
      left -= stepMs;
    }
    return nx2DemoAlive(session);
  }
  function nx2DemoCursorTo(clientX, clientY, session) {
    return new Promise(res => {
      const el = nx2DemoCursorEl();
      el.style.display = 'block';
      el.style.left = clientX + 'px';
      el.style.top = clientY + 'px';
      setTimeout(() => res(nx2DemoAlive(session)), 750 / (nx2Demo.speed || 1));
    });
  }
  function nx2DemoRipple(clientX, clientY) {
    const d = document.createElement('div');
    d.style.cssText = `position:fixed;left:${clientX - 5}px;top:${clientY - 5}px;width:10px;height:10px;border-radius:50%;border:3px solid #f59e0b;z-index:80;pointer-events:none;`;
    document.body.appendChild(d);
    const a = d.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(6)', opacity: 0 }], { duration: 500, easing: 'ease-out' });
    a.onfinish = () => d.remove();
  }
  function nx2DemoClientOf(wx, wy) {
    const sp = g().worldToScreen(wx, wy);
    const rect = canvas.getBoundingClientRect();
    return { x: rect.left + sp.x, y: rect.top + sp.y };
  }
  async function nx2DemoGoTo(wx, wy, session) {
    const c = nx2DemoClientOf(wx, wy);
    return nx2DemoCursorTo(c.x, c.y, session);
  }
  async function nx2DemoClick(wx, wy, session) {
    if (!await nx2DemoGoTo(wx, wy, session)) return false;
    const c = nx2DemoClientOf(wx, wy);
    nx2DemoRipple(c.x, c.y);
    handlePointInput(wx, wy);
    drawNow();
    return nx2DemoSleep(420, session);
  }
  async function nx2DemoToolBtn(tool, session) {
    const btn = document.querySelector(`.tool-btn[data-tool="${tool}"]`);
    if (btn) {
      const rect = btn.getBoundingClientRect();
      if (!await nx2DemoCursorTo(rect.left + rect.width / 2, rect.top + rect.height / 2, session)) return false;
      nx2DemoRipple(rect.left + rect.width / 2, rect.top + rect.height / 2);
      btn.click();
      return nx2DemoSleep(350, session);
    }
    setTool(tool);
    return true;
  }
  /* 図形を直接追加する（act と、文字などの ui 代替で使う） */
  function nx2AddEnt(ent) {
    window.saveHistory();
    s().entities.push(ent);
    updateUndoRedoButtons();
    drawNow();
    return ent;
  }
  function nx2EntLine(x1, y1, x2, y2, layerId, lineType) {
    return { id: window.uid(), type: 'line', layerId: layerId || '0', x1, y1, x2, y2, lineType: lineType || 'continuous', lineWidth: 0.25 };
  }
  function nx2EntRect(x, y, w, h) {
    return { id: window.uid(), type: 'rect', layerId: '0', x, y, w, h, lineType: 'continuous', lineWidth: 0.25 };
  }
  function nx2EntCircle(cx, cy, r) {
    return { id: window.uid(), type: 'circle', layerId: '0', cx, cy, r, lineType: 'continuous', lineWidth: 0.25 };
  }
  function nx2EntDim(x1, y1, x2, y2, offset) {
    return { id: window.uid(), type: 'dim', layerId: 'dim', x1, y1, x2, y2, offset, lineWidth: 0.18 };
  }
  function nx2EntText(x, y, h, text) {
    return { id: window.uid(), type: 'text', layerId: 'dim', x, y, height: h, text };
  }
  function nx2EntCenter(x1, y1, x2, y2) {
    return { id: window.uid(), type: 'line', layerId: 'center', x1, y1, x2, y2, lineType: 'center', lineWidth: 0.18 };
  }
  function nx2FitView() {
    const b = g().getDrawingBounds(s().entities);
    if (!b || !isFinite(b.minX)) return;
    const w = canvas.clientWidth || 800, h = canvas.clientHeight || 600;
    const bw = Math.max(10, b.maxX - b.minX), bh = Math.max(10, b.maxY - b.minY);
    const sc = Math.max(0.02, Math.min(w / (bw * 1.3), h / (bh * 1.3)));
    s().view.scale = sc;
    s().view.panX = w / 2 - (b.minX + bw / 2) * sc;
    s().view.panY = h / 2 + (b.minY + bh / 2) * sc;
    drawNow();
  }
  function nx2DemoSnap() {
    if (window.__syncSheet) window.__syncSheet();
    return JSON.stringify({ sheets: s().sheets, activeSheetId: s().activeSheetId });
  }
  function nx2DemoRestore(json) {
    const d = JSON.parse(json);
    s().sheets = d.sheets;
    s().activeSheetId = d.activeSheetId;
    const sh = s().sheets.find(x => x.id === s().activeSheetId);
    if (sh) s().entities = sh.entities;
    s().selectedIds = new Set();
    if (window.__refreshSheetTabs) window.__refreshSheetTabs();
    drawNow();
  }
  function nx2DemoClear() {
    const ents = [];
    s().sheets = [{ id: 'sheet_main', name: 'シート1', kind: 'model', entities: ents }];
    s().activeSheetId = 'sheet_main';
    s().entities = ents;
    s().selectedIds = new Set();
    s().history = [];
    if (window.__refreshSheetTabs) window.__refreshSheetTabs();
    drawNow();
  }
  function nx2DemoAddSheet(name) {
    if (window.__syncSheet) window.__syncSheet();
    const sh = { id: 'sheet_' + Date.now().toString(36) + Math.floor(Math.random() * 999), name, kind: 'model', entities: [] };
    s().sheets.push(sh);
    s().activeSheetId = sh.id;
    s().entities = sh.entities;
    s().selectedIds = new Set();
    if (window.__refreshSheetTabs) window.__refreshSheetTabs();
    drawNow();
    return sh;
  }
  function nx2DemoSwitchSheet(id) {
    if (window.__syncSheet) window.__syncSheet();
    const sh = s().sheets.find(x => x.id === id);
    if (!sh) return;
    s().activeSheetId = id;
    s().entities = sh.entities;
    s().selectedIds = new Set();
    if (window.__refreshSheetTabs) window.__refreshSheetTabs();
    drawNow();
  }
