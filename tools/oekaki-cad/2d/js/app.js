(() => {
  const canvas = document.getElementById('cadCanvas');
  const ctx = canvas.getContext('2d');
  const wrap = document.getElementById('canvasWrap');
  const cmdInput = document.getElementById('cmdInput');

  const s = () => window.CADState;
  const r = () => window.CADRuntime;
  const g = () => window.CADGeom;

  const CLOCK_ACTIONS = [
    { label: '線分', run: () => setTool('line') },
    { label: '円', run: () => setTool('circle') },
    { label: '円弧', run: () => setTool('arc') },
    { label: '矩形', run: () => setTool('rect') },
    { label: '連続線', run: () => setTool('polyline') },
    { label: '中心線', run: () => setTool('centerline') },
    { label: '寸法', run: () => setTool('dim') },
    { label: '文字', run: () => setTool('text') },
    { label: '移動', run: () => startTransformTool('move') },
    { label: '複写', run: () => startTransformTool('copy') },
    { label: '回転', run: () => startTransformTool('rotate') },
    { label: '削除', run: () => deleteSelectedEntities() }
  ];

  function showToast(msg) {
    const el = document.getElementById('toastBanner');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(() => { el.style.display = 'none'; }, 2400);
  }

  function logCmd(msg) {
    const hist = document.getElementById('cmdHistory');
    hist.innerHTML += `<div>&gt; ${msg}</div>`;
    hist.scrollTop = hist.scrollHeight;
    showToast(msg);
  }

  function drawNow() {
    window.CADRenderer.render(canvas, ctx);
  }
  window.addEventListener('ok-theme-change', function () { drawNow(); });

  function updateUndoRedoButtons() {
    const u = document.getElementById('btnUndo');
    const rd = document.getElementById('btnRedo');
    const st = window.__histStacks ? window.__histStacks() : null;
    const hLen = st ? st.hist.length : s().history.length;
    const rLen = st ? st.redo.length : s().redoStack.length;
    if (u) u.disabled = hLen === 0;
    if (rd) rd.disabled = rLen === 0;
  }
  // シート切替時など、他ファイルからボタン状態を更新できるように公開する
  window.__updateUndoRedoButtons = updateUndoRedoButtons;
  // 作法統一（improve132.js）から使う内部操作の公開
  window.__cad2d = {
    drawNow, logCmd, showToast, setTool, startTransformTool,
    deleteSelectedEntities, undo, redo, selectAllEntities,
    updatePropPanel: function () { updatePropPanel(); },
    renderLayers: function () { renderLayers(); },
    tryOpenContextMenu: function (wx, wy, sx, sy) { return tryOpenContextMenu(wx, wy, sx, sy); },
    showContextMenu: function (sx, sy) { showContextMenu(sx, sy); }
  };

  function zoomExtentsView() {
    const w = canvas.width || wrap.clientWidth || 800;
    const h = canvas.height || wrap.clientHeight || 600;
    const b = g().getDrawingBounds(s().entities);
    const spanX = Math.max(40, b.maxX - b.minX);
    const spanY = Math.max(40, b.maxY - b.minY);
    const scaleX = (w * 0.68) / spanX;
    const scaleY = (h * 0.68) / spanY;
    s().view.scale = Math.max(0.001, Math.min(12.0, Math.min(scaleX, scaleY)));
    const midX = (b.minX + b.maxX) / 2;
    const midY = (b.minY + b.maxY) / 2;
    s().view.panX = w / 2 - midX * s().view.scale;
    s().view.panY = h / 2 + midY * s().view.scale;
    document.getElementById('zoomLevel').textContent = `${Math.round(s().view.scale * 50)}%`;
    drawNow();
  }

  function resetOriginView() {
    const w = canvas.width || wrap.clientWidth || 800;
    const h = canvas.height || wrap.clientHeight || 600;
    s().view.scale = 2.0;
    s().view.panX = w / 2;
    s().view.panY = h / 2;
    document.getElementById('zoomLevel').textContent = '100%';
    drawNow();
  }

  function loadFlangeSample() {
    window.saveHistory();
    s().entities = window.CADSample.getFlangeEntities();
    s().selectedIds.clear();
    zoomExtentsView();
    updatePropPanel();
    updateUndoRedoButtons();
    logCmd('サンプル機械部品図面（フランジプレート）を読み込みました');
  }

  /* ---------- 2.28 サンプル選択メニュー ---------- */
  function loadSampleById(sampleId) {
    const list = (window.CADSample && window.CADSample.SAMPLES) || [];
    const smp = list.find(x => x.id === sampleId);
    if (!smp) { loadFlangeSample(); return; }
    window.saveHistory();
    s().entities = smp.build();
    s().selectedIds.clear();
    zoomExtentsView();
    updatePropPanel();
    updateUndoRedoButtons();
    logCmd(`サンプル「${smp.name}」を読み込みました`);
  }
  window.loadSampleById = loadSampleById;
  window.__nx2Recenter = zoomExtentsView; /* スマホ表示の中央合わせ用 */

  function toggleSampleMenu() {
    const menu = document.getElementById('nx2-sample-menu');
    if (!menu) { loadFlangeSample(); return; }
    if (menu.style.display !== 'none' && menu.style.display !== '') { menu.style.display = 'none'; return; }
    const listEl = document.getElementById('nx2-sample-list');
    if (listEl && !listEl.children.length) {
      ((window.CADSample && window.CADSample.SAMPLES) || []).forEach(smp => {
        const b = document.createElement('button');
        b.className = 'btn';
        b.style.cssText = 'display:block; width:100%; text-align:left; margin-top:4px;';
        b.textContent = smp.name;
        b.addEventListener('click', () => { menu.style.display = 'none'; loadSampleById(smp.id); });
        listEl.appendChild(b);
      });
    }
    menu.style.display = 'block';
  }

  /* ---------- 2.28 図形ライブラリ ---------- */
  function nx2LibDisarm() {
    if (!window.__libArm) return;
    window.__libArm = null;
    const st = document.getElementById('nx2-lib-status');
    if (st) st.textContent = '部品を選ぶと配置モードになります。';
    document.querySelectorAll('#nx2-lib-list button').forEach(b => b.classList.remove('primary'));
  }

  function nx2LibScaleRot() {
    const scEl = document.getElementById('nx2-lib-scale');
    const rtEl = document.getElementById('nx2-lib-rot');
    const sc = scEl ? parseFloat(scEl.value) : NaN;
    const rt = rtEl ? parseFloat(rtEl.value) : NaN;
    return { scale: (isNaN(sc) || sc === 0) ? 1 : sc, rot: isNaN(rt) ? 0 : rt };
  }

  function nx2LibArmPart(part) {
    window.__libArm = { partId: part.id, mode: part.mode || 'one', pending: null };
    const st = document.getElementById('nx2-lib-status');
    if (part.mode === 'two') {
      if (st) st.textContent = `配置中：「${part.name}」始点をクリックしてください（続けて置けます）。Escで解除します。`;
      showToast(`「${part.name}」を配置します。始点をクリックしてください`);
    } else {
      if (st) st.textContent = `配置中：「${part.name}」キャンバスをクリックして配置（連続配置できます）。Escで解除します。`;
      showToast(`「${part.name}」を配置します。キャンバスをクリックしてください`);
    }
  }

  function toggleLibraryPanel() {
    const panel = document.getElementById('nx2-lib-panel');
    if (!panel) return;
    if (panel.style.display !== 'none' && panel.style.display !== '') { panel.style.display = 'none'; return; }
    const listEl = document.getElementById('nx2-lib-list');
    if (listEl && !listEl.children.length && window.CADLibrary) {
      window.CADLibrary.CATEGORIES.forEach((cat, ci) => {
        const parts = window.CADLibrary.PARTS.filter(p => p.cat === cat);
        const det = document.createElement('details');
        if (ci === 0) det.open = true;
        det.style.cssText = 'margin-top:6px; border:1px solid rgba(147,197,253,.35); border-radius:6px; padding:4px 6px;';
        const sum = document.createElement('summary');
        sum.style.cssText = 'font-weight:bold; color:#93c5fd; cursor:pointer;';
        sum.textContent = `${cat}（${parts.length}種）`;
        det.appendChild(sum);
        const box = document.createElement('div');
        box.style.cssText = 'margin-top:4px;';
        parts.forEach(part => {
          const b = document.createElement('button');
          b.className = 'btn';
          b.style.cssText = 'margin:2px 2px 0 0;';
          b.textContent = part.name;
          b.addEventListener('click', () => {
            document.querySelectorAll('#nx2-lib-list button').forEach(x => x.classList.remove('primary'));
            b.classList.add('primary');
            nx2LibArmPart(part);
          });
          box.appendChild(b);
        });
        det.appendChild(box);
        listEl.appendChild(det);
      });
    }
    panel.style.display = 'block';
  }

  // 履歴エントリを現在の状態へ適用する。
  // 通常エントリ {e,l,b,al} はアクティブシートの図形・全体のレイヤー・
  // ブロックを戻す。{full} エントリはJSON読込前の全体（シート構成ごと）を戻す
  function applyHistoryEntry(entry) {
    if (!entry) return;
    if (Array.isArray(entry)) {
      // 旧形式（図形だけの配列）への互換
      s().entities = entry;
    } else if (entry.full) {
      const f = entry.full;
      if (f.layers) s().layers = f.layers;
      if (f.blocks) s().blocks = f.blocks;
      if (f.al) s().activeLayerId = f.al;
      if (f.sheets && f.sheets.length) {
        s().sheets = f.sheets;
        const act = s().sheets.find(x => x.id === f.activeSheetId) || s().sheets[0];
        s().activeSheetId = act.id;
        s().entities = act.entities || [];
        if (window.__applySheetView) window.__applySheetView(act);
      } else if (f.e) {
        s().entities = f.e;
      }
      if (window.__refreshSheetTabs) window.__refreshSheetTabs();
    } else {
      if (entry.e) s().entities = entry.e;
      if (entry.l) s().layers = entry.l;
      if (entry.b) s().blocks = entry.b;
      if (entry.al && s().layers.some(l => l.id === entry.al)) s().activeLayerId = entry.al;
    }
    if (window.__syncSheet) window.__syncSheet();
    s().selectedIds.clear();
    if (typeof renderLayers === 'function') renderLayers();
    updatePropPanel();
  }

  // 全体状態（シート構成ごと）を履歴エントリとして切り取る
  function takeFullEntry() {
    if (window.__syncSheet) window.__syncSheet();
    return JSON.stringify({
      full: {
        sheets: (s().sheets || []).map(sh => window.__stripSheetForSave ? window.__stripSheetForSave(sh) : sh),
        activeSheetId: s().activeSheetId,
        layers: s().layers,
        blocks: s().blocks || {},
        al: s().activeLayerId,
        e: s().entities
      }
    });
  }

  function undo() {
    const st = window.__histStacks ? window.__histStacks() : null;
    if (!st || st.hist.length === 0) return;
    let entry = null;
    try { entry = JSON.parse(st.hist[st.hist.length - 1]); } catch (_) {}
    const isFull = !!(entry && entry.full);
    // 全体復元エントリを戻すときは、Redo用にも全体を控える
    const redoEntry = isFull ? takeFullEntry() : window.__takeEntry();
    st.hist.pop();
    st.redo.push(redoEntry);
    applyHistoryEntry(entry);
    if (isFull) {
      // シートごと入れ替わったので、Redo用エントリは復元後の
      // アクティブシートのスタックへ移し替える
      const nst = window.__histStacks ? window.__histStacks() : null;
      if (nst && nst !== st) nst.redo.push(redoEntry);
    }
    updateUndoRedoButtons();
    logCmd('元に戻しました (Undo)');
    drawNow();
  }

  function redo() {
    const st = window.__histStacks ? window.__histStacks() : null;
    if (!st || st.redo.length === 0) return;
    let entry = null;
    try { entry = JSON.parse(st.redo[st.redo.length - 1]); } catch (_) {}
    const isFull = !!(entry && entry.full);
    const histEntry = isFull ? takeFullEntry() : window.__takeEntry();
    st.redo.pop();
    st.hist.push(histEntry);
    applyHistoryEntry(entry);
    if (isFull) {
      const nst = window.__histStacks ? window.__histStacks() : null;
      if (nst && nst !== st) nst.hist.push(histEntry);
    }
    updateUndoRedoButtons();
    logCmd('やり直しました (Redo)');
    drawNow();
  }

  function deleteSelectedEntities() {
    if (s().selectedIds.size === 0) {
      showToast('削除する図形が選択されていません');
      return;
    }
    window.saveHistory();
    s().entities = s().entities.filter(ent => {
      if (!s().selectedIds.has(ent.id)) return true;
      const layer = s().layers.find(l => l.id === ent.layerId);
      return layer && (layer.locked || layer.frozen);
    });
    s().selectedIds.clear();
    updatePropPanel();
    updateUndoRedoButtons();
    drawNow();
    logCmd('選択オブジェクトを削除しました');
  }

  /* ===== ブロック（定義・挿入・分解） ===== */
  function defineBlockFromSelection() {
    if (s().selectedIds.size === 0) { showToast('先にブロック化する図形を選択してください'); return; }
    const src = s().entities.filter(e => s().selectedIds.has(e.id));
    if (src.some(e => e.type === 'blockref')) { showToast('ブロック参照はブロック化できません（先に分解してください）'); return; }
    const nameRaw = prompt('ブロック名を入力してください:', `ブロック${Object.keys(s().blocks || {}).length + 1}`);
    if (!nameRaw || !nameRaw.trim()) return;
    const name = nameRaw.trim();
    if ((s().blocks || {})[name] && !confirm(`ブロック「${name}」は既に存在します。上書きしますか？`)) return;
    const grips0 = g().getEntityGrips(src[0]);
    const base = grips0.length ? grips0[0] : { x: 0, y: 0 };
    window.saveHistory();
    if (!s().blocks) s().blocks = {};
    s().blocks[name] = {
      base: { x: base.x, y: base.y },
      entities: src.map(e => g().transformEntity(e, (x, y) => ({ x: x - base.x, y: y - base.y })))
    };
    const ref = { id: window.uid(), type: 'blockref', layerId: s().activeLayerId, name, x: base.x, y: base.y, angle: 0, scale: 1, flip: false, lineType: 'continuous', lineWidth: 0.25 };
    s().entities = s().entities.filter(e => !s().selectedIds.has(e.id));
    s().entities.push(ref);
    s().selectedIds.clear();
    s().selectedIds.add(ref.id);
    updatePropPanel();
    updateUndoRedoButtons();
    drawNow();
    logCmd(`ブロック「${name}」を作成しました（${src.length} 図形を1つのブロック参照に置換）`);
  }

  function startInsertBlock() {
    const names = Object.keys(s().blocks || {});
    if (names.length === 0) { showToast('ブロックが定義されていません（図形を選択して BLOCK コマンドで作成してください）'); return; }
    const name = prompt(`挿入するブロック名:\n${names.join(' / ')}`, names[0]);
    if (!name) return;
    if (!(s().blocks || {})[name.trim()]) { showToast('そのブロックは存在しません'); return; }
    const ang = parseFloat(prompt('回転角度（度）:', '0'));
    const sc = parseFloat(prompt('倍率:', '1'));
    r().pendingBlock = name.trim();
    r().pendingBlockAngle = isNaN(ang) ? 0 : ang * Math.PI / 180;
    r().pendingBlockScale = (isNaN(sc) || sc === 0) ? 1 : sc;
    setTool('insertblock');
  }

  function explodeSelectedBlocks() {
    const refs = s().entities.filter(e => s().selectedIds.has(e.id) && e.type === 'blockref');
    if (refs.length === 0) { showToast('分解するブロック参照が選択されていません'); return; }
    window.saveHistory();
    const added = [];
    refs.forEach(ref => added.push(...g().explodeBlockRef(ref)));
    s().entities = s().entities.filter(e => !(s().selectedIds.has(e.id) && e.type === 'blockref'));
    s().entities.push(...added);
    s().selectedIds.clear();
    added.forEach(e => s().selectedIds.add(e.id));
    updatePropPanel();
    updateUndoRedoButtons();
    drawNow();
    logCmd(`ブロックを分解しました（${added.length} 図形）`);
  }

  // 拡大縮小: transformEntity は円/円弧の半径・文字高さを変えないため補正する
  function scaleEntityAbout(ent, base, f) {
    const t = g().transformEntity(ent, (x, y) => ({ x: base.x + (x - base.x) * f, y: base.y + (y - base.y) * f }));
    const af = Math.abs(f);
    if ((ent.type === 'circle' || ent.type === 'arc') && typeof ent.r === 'number') t.r = ent.r * af;
    if (ent.type === 'hatch' && ent.shape === 'circle') t.r = ent.r * af;
    if (ent.type === 'text' || ent.type === 'leader') t.height = (ent.height || 10) * af;
    if (ent.type === 'dim') t.offset = (ent.offset ?? 15) * f;
    return t;
  }
  function applyScaleFactor(base, f) {
    if (!isFinite(f) || Math.abs(f) < 1e-6 || s().selectedIds.size === 0) return;
    window.saveHistory();
    s().entities = s().entities.map(ent => s().selectedIds.has(ent.id) ? scaleEntityAbout(ent, base, f) : ent);
    updatePropPanel();
    updateUndoRedoButtons();
    logCmd(`拡大縮小を実行しました (倍率 ${f.toFixed(3)})`);
    drawNow();
  }

  // スプライン確定（Enter / ダブルクリック / 右クリック確定で共通利用）
  function finishSpline(closed = false) {
    if (r().draftPoints.length < 2) { r().draftPoints = []; return; }
    window.saveHistory();
    s().entities.push({
      id: window.uid(), type: 'spline', layerId: s().activeLayerId,
      points: [...r().draftPoints], closed: !!closed,
      lineType: 'continuous', lineWidth: s().settings.defaultLineWidth
    });
    r().draftPoints = [];
    updateUndoRedoButtons();
    logCmd(closed ? '閉スプラインを作成しました' : 'スプラインを作成しました');
  }

  /* ===== 右クリック コンテキストメニュー =====
     役割分担: JwモードON時の右クリック単押しは従来どおり「スナップ読取」が基本。
     ただし選択ツールで図形の上を右クリックした場合のみ、その図形を選択して
     コンテキストメニューを開く（読取は作図ツール側で従来どおり有効）。
     JwモードOFF時は選択ツールの右クリックで常にメニューを開く。 */
  function hideContextMenu() {
    const m = document.getElementById('contextMenu');
    if (m) m.style.display = 'none';
  }

  function selectAllEntities() {
    s().entities.forEach(ent => {
      const layer = s().layers.find(l => l.id === ent.layerId);
      if (!layer || (layer.visible && !layer.locked && !layer.frozen)) s().selectedIds.add(ent.id);
    });
    updatePropPanel();
    drawNow();
  }

  function selectSameLayer() {
    const first = s().entities.find(e => s().selectedIds.has(e.id));
    if (!first) return;
    s().entities.forEach(e => {
      if (e.layerId !== first.layerId) return;
      const layer = s().layers.find(l => l.id === e.layerId);
      if (!layer || (layer.visible && !layer.locked && !layer.frozen)) s().selectedIds.add(e.id);
    });
    updatePropPanel();
    drawNow();
    logCmd('同じレイヤーの図形をすべて選択しました');
  }

  function buildContextMenuItems() {
    if (s().selectedIds.size > 0) {
      return [
        { label: '複写', act: () => startTransformTool('copy') },
        { label: '移動', act: () => startTransformTool('move') },
        { label: '回転', act: () => startTransformTool('rotate') },
        { label: '鏡像', act: () => startTransformTool('mirror') },
        { label: 'オフセット', act: () => startTransformTool('offset') },
        { label: '拡大縮小', act: () => startTransformTool('scale') },
        { label: '配列複写', act: () => startTransformTool('array') },
        { label: 'ブロック化', act: () => defineBlockFromSelection() },
        ...(s().entities.some(e => s().selectedIds.has(e.id) && e.type === 'blockref') ? [{ label: 'ブロック分解', act: () => explodeSelectedBlocks() }] : []),
        { label: '削除', act: () => deleteSelectedEntities() },
        { sep: true },
        {
          label: 'レイヤー変更', sub: s().layers.map(l => ({
            label: l.name,
            act: () => {
              window.saveHistory();
              s().selectedIds.forEach(id => { const e = s().entities.find(x => x.id === id); if (e) e.layerId = l.id; });
              updateUndoRedoButtons();
              drawNow();
              logCmd(`レイヤーを「${l.name}」へ変更しました`);
            }
          }))
        },
        { label: '同じレイヤーを全選択', act: () => selectSameLayer() },
        { label: '全選択', act: () => selectAllEntities() },
        { label: '選択解除', act: () => { s().selectedIds.clear(); updatePropPanel(); drawNow(); } },
        { label: 'プロパティ（右欄）', act: () => { updatePropPanel(); document.getElementById('propPanel')?.scrollIntoView({ block: 'nearest' }); } }
      ];
    }
    return [
      { label: '全選択', act: () => selectAllEntities() },
      { label: '全体表示', act: () => zoomExtentsView() },
      { label: '原点リセット', act: () => resetOriginView() },
      { label: '印刷 / PDF', act: () => document.getElementById('btnPrintDialog').click() }
    ];
  }

  function showContextMenu(sx, sy) {
    const m = document.getElementById('contextMenu');
    if (!m) return;
    const items = buildContextMenuItems();
    m.innerHTML = '';
    items.forEach(item => {
      if (item.sep) {
        const sep = document.createElement('div');
        sep.className = 'ctx-sep';
        m.appendChild(sep);
        return;
      }
      const div = document.createElement('div');
      div.className = 'ctx-item';
      div.dataset.ctxLabel = item.label;
      const nameSpan = document.createElement('span');
      nameSpan.textContent = item.label;
      div.appendChild(nameSpan);
      if (item.sub) {
        const arrow = document.createElement('span');
        arrow.className = 'ctx-arrow';
        arrow.textContent = '▶';
        div.appendChild(arrow);
        const sub = document.createElement('div');
        sub.className = 'ctx-sub';
        item.sub.forEach(subItem => {
          const sd = document.createElement('div');
          sd.className = 'ctx-item';
          sd.dataset.ctxLabel = subItem.label;
          sd.textContent = subItem.label;
          sd.addEventListener('click', ev => { ev.stopPropagation(); hideContextMenu(); subItem.act(); });
          sub.appendChild(sd);
        });
        div.appendChild(sub);
      } else {
        div.addEventListener('click', () => { hideContextMenu(); item.act(); });
      }
      m.appendChild(div);
    });
    const wrapW = wrap.clientWidth || 800;
    const wrapH = wrap.clientHeight || 600;
    m.style.display = 'block';
    m.style.left = Math.max(4, Math.min(sx, wrapW - 190)) + 'px';
    m.style.top = Math.max(4, Math.min(sy, wrapH - items.length * 32 - 16)) + 'px';
  }

  // 図形ヒット時: 未選択なら選択してからメニューを開く。開いたら true
  function tryOpenContextMenu(wx, wy, sx, sy) {
    const tolW = 8 / s().view.scale;
    const hit = [...s().entities].reverse().find(ent => {
      const layer = s().layers.find(l => l.id === ent.layerId);
      return (!layer || (layer.visible && !layer.locked && !layer.frozen)) && g().hitTestEntity(ent, wx, wy, tolW);
    });
    if (!hit) return false;
    if (!s().selectedIds.has(hit.id)) {
      s().selectedIds.clear();
      s().selectedIds.add(hit.id);
      updatePropPanel();
      drawNow();
    }
    showContextMenu(sx, sy);
    return true;
  }

  function openInlineTextPrompt(wx, wy) {
    r().pendingTextPt = { x: wx, y: wy };
    const sp = g().worldToScreen(wx, wy);
    const box = document.getElementById('textPromptBox');
    const w = wrap.clientWidth || 800;
    const h = wrap.clientHeight || 600;
    box.style.left = Math.min(w - 270, Math.max(10, sp.x)) + 'px';
    box.style.top = Math.min(h - 110, Math.max(10, sp.y)) + 'px';
    box.style.display = 'block';
    const inp = document.getElementById('inlineTextInput');
    inp.value = '';
    setTimeout(() => inp.focus(), 20);
  }

  function confirmInlineTextPrompt() {
    const val = document.getElementById('inlineTextInput').value.trim();
    const size = parseFloat(document.getElementById('inlineTextSize').value) || 10;
    if (val && r().pendingTextPt) {
      window.saveHistory();
      s().entities.push({
        id: window.uid(), type: 'text', layerId: s().activeLayerId,
        x: r().pendingTextPt.x, y: r().pendingTextPt.y, text: val, height: size
      });
      updateUndoRedoButtons();
      logCmd(`文字を配置しました: ${val}`);
    }
    cancelInlineTextPrompt();
    setTool('select');
  }

  function cancelInlineTextPrompt() {
    const box = document.getElementById('textPromptBox');
    if (box) box.style.display = 'none';
    r().pendingTextPt = null;
  }

  function createHatchFromSelection() {
    if (s().selectedIds.size !== 1) return false;
    const id = [...s().selectedIds][0];
    const ent = s().entities.find(e => e.id === id);
    if (!ent) return false;
    if (ent.type === 'rect') {
      window.saveHistory();
      const h = {
        id: window.uid(), type: 'hatch', layerId: 'hatch', shape: 'poly',
        points: [
          { x: ent.x, y: ent.y }, { x: ent.x + ent.w, y: ent.y },
          { x: ent.x + ent.w, y: ent.y + ent.h }, { x: ent.x, y: ent.y + ent.h }
        ],
        pattern: r().hatchPattern, spacing: r().hatchSpacing, opacity: 0.65
      };
      s().entities.push(h);
      s().selectedIds.clear();
      s().selectedIds.add(h.id);
      updatePropPanel();
      updateUndoRedoButtons();
      drawNow();
      logCmd('選択した長方形にハッチング（網掛け）を作成しました');
      return true;
    } else if (ent.type === 'circle') {
      window.saveHistory();
      const h = {
        id: window.uid(), type: 'hatch', layerId: 'hatch', shape: 'circle',
        cx: ent.cx, cy: ent.cy, r: ent.r,
        pattern: r().hatchPattern, spacing: r().hatchSpacing, opacity: 0.65
      };
      s().entities.push(h);
      s().selectedIds.clear();
      s().selectedIds.add(h.id);
      updatePropPanel();
      updateUndoRedoButtons();
      drawNow();
      logCmd('選択した円にハッチング（網掛け）を作成しました');
      return true;
    } else if (ent.type === 'ellipse') {
      window.saveHistory();
      const h = {
        id: window.uid(), type: 'hatch', layerId: 'hatch', shape: 'poly',
        points: g().getEllipsePoints(ent, 36),
        pattern: r().hatchPattern, spacing: r().hatchSpacing, opacity: 0.65
      };
      s().entities.push(h);
      s().selectedIds.clear();
      s().selectedIds.add(h.id);
      updatePropPanel();
      updateUndoRedoButtons();
      drawNow();
      logCmd('選択した楕円にハッチング（網掛け）を作成しました');
      return true;
    } else if (ent.type === 'spline' && ent.closed && ent.points.length >= 3) {
      window.saveHistory();
      const h = {
        id: window.uid(), type: 'hatch', layerId: 'hatch', shape: 'poly',
        points: g().getSplinePoints(ent, 8),
        pattern: r().hatchPattern, spacing: r().hatchSpacing, opacity: 0.65
      };
      s().entities.push(h);
      s().selectedIds.clear();
      s().selectedIds.add(h.id);
      updatePropPanel();
      updateUndoRedoButtons();
      drawNow();
      logCmd('選択した閉スプラインにハッチング（網掛け）を作成しました');
      return true;
    } else if (ent.type === 'polyline' && ent.points.length >= 3) {
      window.saveHistory();
      const h = {
        id: window.uid(), type: 'hatch', layerId: 'hatch', shape: 'poly',
        points: JSON.parse(JSON.stringify(ent.points)),
        pattern: r().hatchPattern, spacing: r().hatchSpacing, opacity: 0.65
      };
      s().entities.push(h);
      s().selectedIds.clear();
      s().selectedIds.add(h.id);
      updatePropPanel();
      updateUndoRedoButtons();
      drawNow();
      logCmd('選択した閉ポリラインにハッチング（網掛け）を作成しました');
      return true;
    }
    return false;
  }

  function startTransformTool(mode) {
    if (mode !== 'offset' && s().selectedIds.size === 0) {
      showToast('先に変形する図形を選択してください');
      setTool('select');
      return;
    }
    setTool(mode);
  }

  function setTool(toolName) {
    if (window.__libArm) nx2LibDisarm();
    if (toolName === 'hatch' && createHatchFromSelection()) {
      s().tool = 'select';
      return;
    }
    if (toolName === 'area' && s().selectedIds.size === 1) {
      const ent = s().entities.find(e => e.id === [...s().selectedIds][0]);
      const info = ent && g().getEntityAreaInfo(ent);
      if (info) {
        logCmd(`【図形面積】 面積 = ${info.area.toFixed(2)} mm² (${(info.area / 1e6).toFixed(6)} m²) | 周長 = ${info.perimeter.toFixed(2)} mm${info.centroid ? ` | 重心 = (${info.centroid.x.toFixed(2)}, ${info.centroid.y.toFixed(2)})` : ''}`);
        return;
      }
    }

    s().tool = toolName;
    r().draftPoints = [];
    r().arrayPolar = null;
    r().activeGrip = null;
    r().isDraggingSelection = false;
    hideContextMenu();
    cancelInlineTextPrompt();

    document.querySelectorAll('.tool-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.tool === toolName);
    });

    canvas.style.cursor = toolName === 'pan' ? 'grab' : (toolName === 'select' ? 'default' : 'crosshair');

    const prompts = {
      select: 'コマンド [選択]: 図形クリック（Shift/Ctrlまたは連続選択ONで複数追加）/ 選択中ドラッグ移動 / グリップ編集',
      pan: 'コマンド [画面移動]: ドラッグしてキャンバスの表示位置を移動します',
      line: 'コマンド [線分]: 始点を指定 (右クリックでスナップ点読取):',
      polyline: 'コマンド [連続線]: 始点を指定 (Enterで確定 / Cで閉じる):',
      rect: 'コマンド [矩形]: 1つ目のコーナーを指定:',
      polygon: `コマンド [正多角形 ${r().polygonSides}角]: 中心点を指定 (数値入力で角数変更):`,
      circle: 'コマンド [円]: 中心点を指定:',
      arc: 'コマンド [円弧]: 始点を指定:',
      ellipse: 'コマンド [楕円]: 中心点を指定:',
      spline: 'コマンド [スプライン]: 始点を指定 (Enterで確定 / Cで閉じる):',
      centerline: 'コマンド [中心線]: 円をクリックで十字中心線、または1本目の線分をクリック:',
      xline: 'コマンド [無限補助線]: 基点をクリック（H:水平 / V:垂直 / 角度数値入力可）:',
      hatch: 'コマンド [ハッチング]: 塗りつぶす領域の頂点を順次クリック (Enterで確定、図形選択後に押すと即作成):',
      dim: 'コマンド [寸法]: 1点目を指定:',
      leader: 'コマンド [引出線]: 1点目（矢印を向ける先端位置）をクリック:',
      text: 'コマンド [文字]: 配置点を指定:',
      move: 'コマンド [移動]: 基点を指定:',
      snapmove: 'コマンド [ピッタリ移動]: 基点を指定（端点・中心・交点にスナップします）:',
      table: 'コマンド [表]: 表の左下の位置をクリック:',
      copy: 'コマンド [複写]: 基点を指定:',
      rotate: 'コマンド [回転]: 回転中心を指定:',
      mirror: 'コマンド [鏡像]: 対称軸の1点目を指定:',
      offset: `コマンド [複線/オフセット]: 距離 = ${r().offsetDist}mm (図形をクリック、数値入力で距離変更):`,
      corner: 'コマンド [コーナー処理]: 1本目の線分をクリック:',
      trim: 'コマンド [トリム/消去]: 交点で切り取る線分部分をクリック:',
      fillet: `コマンド [面取り/R]: 半径 R = ${r().filletRadius}mm (1本目の線分をクリック、数値入力でR変更):`,
      chamfer: `コマンド [面取り/C]: 面取り量 C = ${r().chamferDist}mm (1本目の線分をクリック、数値入力で変更):`,
      scale: 'コマンド [拡大縮小]: 基準点を指定 (倍率は数値入力でも指定可):',
      array: 'コマンド [配列複写]: 任意の点をクリックして配列条件を入力:',
      break: 'コマンド [切断]: 切断する線分・円・円弧をクリック:',
      point: 'コマンド [点]: 配置点を指定 (連続配置可、ESCで終了):',
      dimr: 'コマンド [半径寸法]: 円または円弧をクリック:',
      dimd: 'コマンド [直径寸法]: 円または円弧をクリック:',
      insertblock: 'コマンド [ブロック挿入]: 挿入点を指定:',
      divide: `コマンド [等分割]: ${r().divideCount}分割 (線分をクリック、数値入力で分割数変更):`,
      measure: 'コマンド [距離計測]: 1点目を指定:',
      area: 'コマンド [面積計測]: 計測エリアの頂点を順番にクリック (Enterで面積・周長を算出):'
    };
    document.getElementById('cmdPrompt').textContent = prompts[toolName] || 'コマンド:';
    drawNow();
  }

  function handlePointInput(wx, wy) {
    if (window.__libArm && window.CADLibrary) {
      const part = (window.CADLibrary.PARTS || []).find(p => p.id === window.__libArm.partId);
      if (part) {
        if (part.mode === 'two' && typeof part.build2 === 'function') {
          const st = document.getElementById('nx2-lib-status');
          if (!window.__libArm.pending) {
            window.__libArm.pending = { x: wx, y: wy };
            if (st) st.textContent = `「${part.name}」：終点をクリックしてください。`;
            drawNow();
            return;
          }
          const p1 = window.__libArm.pending;
          window.__libArm.pending = null;
          const wtEl = document.getElementById('nx2-lib-wallt');
          const thickness = wtEl ? (parseFloat(wtEl.value) || 120) : 120;
          window.saveHistory();
          part.build2(p1, { x: wx, y: wy }, { thickness }).forEach(e => s().entities.push(e));
          if (window.__syncSheet) window.__syncSheet();
          updateUndoRedoButtons();
          updatePropPanel();
          drawNow();
          logCmd(`ライブラリ部品「${part.name}」を配置しました`);
          if (st) st.textContent = `配置中：「${part.name}」始点をクリックしてください（続けて置けます）。Escで解除します。`;
          return;
        }
        const sr = nx2LibScaleRot();
        window.saveHistory();
        const ents = window.CADLibrary.transformEntities(part.build(), wx, wy, sr.scale, sr.rot);
        ents.forEach(e => s().entities.push(e));
        if (window.__syncSheet) window.__syncSheet();
        updateUndoRedoButtons();
        updatePropPanel();
        drawNow();
        logCmd(`ライブラリ部品「${part.name}」を配置しました`);
      }
      return;
    }
    const tool = s().tool;
    const layerId = s().activeLayerId;
    const activeLayer = s().layers.find(l => l.id === layerId);
    const isDrawing = ['line', 'polyline', 'rect', 'polygon', 'circle', 'arc', 'ellipse', 'spline', 'hatch', 'text'].includes(tool);
    if (isDrawing && activeLayer && (activeLayer.locked || activeLayer.frozen)) {
      showToast(`レイヤー「${activeLayer.name}」はロックされています`);
      return;
    }

    const lw = Number(s().settings.defaultLineWidth) || 0.25;
    const draft = r().draftPoints;
    const tol = 10 / s().view.scale;

    if (tool === 'line') {
      draft.push({ x: wx, y: wy });
      if (draft.length === 2) {
        window.saveHistory();
        s().entities.push({ id: window.uid(), type: 'line', layerId, x1: draft[0].x, y1: draft[0].y, x2: draft[1].x, y2: draft[1].y, lineType: 'continuous', lineWidth: lw });
        r().draftPoints = [draft[1]];
        updateUndoRedoButtons();
        document.getElementById('cmdPrompt').textContent = '次の点を指定 (ESCまたはEnterで終了):';
      } else {
        document.getElementById('cmdPrompt').textContent = '終点を指定 (クリックまたは長さ数値入力):';
      }
    } else if (tool === 'polyline' || tool === 'hatch' || tool === 'area') {
      draft.push({ x: wx, y: wy });
      document.getElementById('cmdPrompt').textContent = `次の頂点を指定 (${draft.length}点目 - Enterで確定):`;
    } else if (tool === 'rect') {
      draft.push({ x: wx, y: wy });
      if (draft.length === 2) {
        window.saveHistory();
        s().entities.push({
          id: window.uid(), type: 'rect', layerId, lineType: 'continuous', lineWidth: lw,
          x: Math.min(draft[0].x, draft[1].x), y: Math.min(draft[0].y, draft[1].y),
          w: Math.abs(draft[1].x - draft[0].x), h: Math.abs(draft[1].y - draft[0].y)
        });
        r().draftPoints = [];
        updateUndoRedoButtons();
        setTool('select');
      } else {
        document.getElementById('cmdPrompt').textContent = '対角のコーナーを指定:';
      }
    } else if (tool === 'polygon') {
      draft.push({ x: wx, y: wy });
      if (draft.length === 2) {
        const rad = g().dist(draft[0].x, draft[0].y, draft[1].x, draft[1].y);
        const sides = r().polygonSides || 6;
        if (rad > 0) {
          const baseAng = Math.atan2(draft[1].y - draft[0].y, draft[1].x - draft[0].x);
          const pts = [];
          for (let i = 0; i < sides; i++) {
            const a = baseAng + (i * 2 * Math.PI) / sides;
            pts.push({ x: draft[0].x + rad * Math.cos(a), y: draft[0].y + rad * Math.sin(a) });
          }
          window.saveHistory();
          s().entities.push({ id: window.uid(), type: 'polyline', layerId, points: pts, closed: true, lineType: 'continuous', lineWidth: lw });
          updateUndoRedoButtons();
        }
        r().draftPoints = [];
        setTool('select');
      } else {
        document.getElementById('cmdPrompt').textContent = '頂点位置（外接円半径）を指定:';
      }
    } else if (tool === 'circle') {
      draft.push({ x: wx, y: wy });
      if (draft.length === 2) {
        window.saveHistory();
        const rad = g().dist(draft[0].x, draft[0].y, draft[1].x, draft[1].y);
        if (rad > 0) s().entities.push({ id: window.uid(), type: 'circle', layerId, cx: draft[0].x, cy: draft[0].y, r: rad, lineType: 'continuous', lineWidth: lw });
        r().draftPoints = [];
        updateUndoRedoButtons();
        setTool('select');
      } else {
        document.getElementById('cmdPrompt').textContent = '半径を指定 (または数値入力):';
      }
    } else if (tool === 'arc') {
      draft.push({ x: wx, y: wy });
      if (draft.length === 3) {
        const arc = g().calcArcFrom3Points(draft[0], draft[1], draft[2]);
        if (arc) {
          window.saveHistory();
          s().entities.push({ id: window.uid(), type: 'arc', layerId, ...arc, lineType: 'continuous', lineWidth: lw });
          updateUndoRedoButtons();
        } else {
          showToast('3点が一直線上にあるため円弧を作成できません');
        }
        r().draftPoints = [];
        setTool('select');
      } else {
        document.getElementById('cmdPrompt').textContent = draft.length === 1 ? '通過点を指定:' : '終点を指定:';
      }
    } else if (tool === 'ellipse') {
      draft.push({ x: wx, y: wy });
      if (draft.length === 2) {
        const rx = Math.abs(draft[1].x - draft[0].x);
        const ry = Math.abs(draft[1].y - draft[0].y);
        if (rx >= 0.1 && ry >= 0.1) {
          window.saveHistory();
          s().entities.push({ id: window.uid(), type: 'ellipse', layerId, cx: draft[0].x, cy: draft[0].y, rx, ry, rotation: 0, lineType: 'continuous', lineWidth: lw });
          updateUndoRedoButtons();
          logCmd(`楕円を作成しました (半径X ${rx.toFixed(1)} / 半径Y ${ry.toFixed(1)})`);
          r().draftPoints = [];
          setTool('select');
        } else {
          // 半径が小さすぎる場合は無言で消さず、理由を知らせて
          // 中心は保持したまま半径点の指定をやり直せるようにする
          showToast('楕円を作成できません：縦・横どちらの半径も0.1mm以上必要です。中心から離して指定してください');
          logCmd('楕円の指定が小さすぎるため作成しませんでした（半径は縦・横とも0.1mm以上）');
          r().draftPoints = [draft[0]];
          document.getElementById('cmdPrompt').textContent = '半径点（反対側コーナー）を指定:';
        }
      } else {
        document.getElementById('cmdPrompt').textContent = '半径点（反対側コーナー）を指定:';
      }
    } else if (tool === 'spline') {
      draft.push({ x: wx, y: wy });
      document.getElementById('cmdPrompt').textContent = `次の制御点を指定 (${draft.length}点目 - Enterで確定 / Cで閉じる):`;
    } else if (tool === 'insertblock') {
      const name = r().pendingBlock;
      if (!name || !(s().blocks || {})[name]) { setTool('select'); return; }
      window.saveHistory();
      s().entities.push({
        id: window.uid(), type: 'blockref', layerId,
        name, x: wx, y: wy,
        angle: r().pendingBlockAngle || 0, scale: r().pendingBlockScale || 1, flip: false,
        lineType: 'continuous', lineWidth: lw
      });
      updateUndoRedoButtons();
      logCmd(`ブロック「${name}」を挿入しました`);
      setTool('select');
    } else if (tool === 'centerline') {
      const hit = [...s().entities].reverse().find(e => g().hitTestEntity(e, wx, wy, tol));
      if (hit && hit.type === 'circle') {
        window.saveHistory();
        const ext = hit.r * 1.25;
        s().entities.push(
          { id: window.uid(), type: 'line', layerId: 'center', x1: hit.cx - ext, y1: hit.cy, x2: hit.cx + ext, y2: hit.cy, lineType: 'center', lineWidth: 0.18 },
          { id: window.uid(), type: 'line', layerId: 'center', x1: hit.cx, y1: hit.cy - ext, x2: hit.cx, y2: hit.cy + ext, lineType: 'center', lineWidth: 0.18 }
        );
        updateUndoRedoButtons();
        logCmd('円の十字中心線を作成しました');
        setTool('select');
      } else if (hit && hit.type === 'line') {
        draft.push(hit);
        if (draft.length === 1) {
          document.getElementById('cmdPrompt').textContent = '2本目の線分をクリック:';
        } else if (draft.length === 2) {
          const l1 = draft[0];
          // 2本目の向きを1本目に揃える。向きが逆のままだと
          // 始点同士・終点同士の平均が重なり、長さ0の点になってしまう
          const dotDir = (l1.x2 - l1.x1) * (draft[1].x2 - draft[1].x1) + (l1.y2 - l1.y1) * (draft[1].y2 - draft[1].y1);
          const l2 = dotDir < 0
            ? { x1: draft[1].x2, y1: draft[1].y2, x2: draft[1].x1, y2: draft[1].y1 }
            : draft[1];
          window.saveHistory();
          s().entities.push({
            id: window.uid(), type: 'line', layerId: 'center', lineType: 'center', lineWidth: 0.18,
            x1: (l1.x1 + l2.x1) / 2, y1: (l1.y1 + l2.y1) / 2,
            x2: (l1.x2 + l2.x2) / 2, y2: (l1.y2 + l2.y2) / 2
          });
          r().draftPoints = [];
          updateUndoRedoButtons();
          logCmd('2線間の中心線を作成しました');
          setTool('select');
        }
      }
    } else if (tool === 'xline') {
      if (r().xlineMode === 'h') {
        window.saveHistory();
        s().entities.push({ id: window.uid(), type: 'xline', layerId: 'hidden', x: wx, y: wy, dx: 1, dy: 0, lineType: 'dashed', lineWidth: 0.13 });
        updateUndoRedoButtons();
        logCmd(`水平無限補助線を作成しました (Y = ${wy.toFixed(2)})`);
      } else if (r().xlineMode === 'v') {
        window.saveHistory();
        s().entities.push({ id: window.uid(), type: 'xline', layerId: 'hidden', x: wx, y: wy, dx: 0, dy: 1, lineType: 'dashed', lineWidth: 0.13 });
        updateUndoRedoButtons();
        logCmd(`垂直無限補助線を作成しました (X = ${wx.toFixed(2)})`);
      } else if (r().xlineMode === 'angle') {
        const rad = (r().xlineAngle || 45) * Math.PI / 180;
        window.saveHistory();
        s().entities.push({ id: window.uid(), type: 'xline', layerId: 'hidden', x: wx, y: wy, dx: Math.cos(rad), dy: Math.sin(rad), lineType: 'dashed', lineWidth: 0.13 });
        updateUndoRedoButtons();
        logCmd(`角度 ${r().xlineAngle}° の無限補助線を作成しました`);
      } else {
        draft.push({ x: wx, y: wy });
        if (draft.length === 1) {
          document.getElementById('cmdPrompt').textContent = '2点目（補助線の向き）をクリック:';
        } else if (draft.length === 2) {
          const dx = draft[1].x - draft[0].x, dy = draft[1].y - draft[0].y;
          if (Math.hypot(dx, dy) > 1e-5) {
            window.saveHistory();
            s().entities.push({ id: window.uid(), type: 'xline', layerId: 'hidden', x: draft[0].x, y: draft[0].y, dx, dy, lineType: 'dashed', lineWidth: 0.13 });
            updateUndoRedoButtons();
            logCmd('無限補助線を作成しました');
          }
          r().draftPoints = [];
          document.getElementById('cmdPrompt').textContent = 'コマンド [無限補助線]: 次の基点をクリック（ESCで終了）:';
        }
      }
    } else if (tool === 'dim') {
      draft.push({ x: wx, y: wy });
      if (draft.length === 1) {
        document.getElementById('cmdPrompt').textContent = '寸法の2点目を指定:';
      } else if (draft.length === 2) {
        document.getElementById('cmdPrompt').textContent = '3点目（寸法線の引出方向・高さ位置）をクリック:';
      } else if (draft.length === 3) {
        const dx = draft[1].x - draft[0].x;
        const dy = draft[1].y - draft[0].y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        const signedOff = (draft[2].x - draft[0].x) * nx + (draft[2].y - draft[0].y) * ny;
        window.saveHistory();
        s().entities.push({
          id: window.uid(), type: 'dim', layerId: 'dim',
          x1: draft[0].x, y1: draft[0].y, x2: draft[1].x, y2: draft[1].y,
          offset: Math.abs(signedOff) < 1 ? 15 : signedOff, lineWidth: 0.18
        });
        r().draftPoints = [];
        updateUndoRedoButtons();
        setTool('select');
        logCmd('寸法線を作成しました（プロパティ欄からいつでも方向反転・距離変更可能）');
      }
    } else if (tool === 'leader') {
      draft.push({ x: wx, y: wy });
      if (draft.length === 1) {
        document.getElementById('cmdPrompt').textContent = '2点目（引出線の折れ点・文字位置）をクリック:';
      } else if (draft.length === 2) {
        const defaultLabel = r().leaderText || '4-Φ12';
        const txt = prompt('引出線の寸法・注記テキストを入力してください:', defaultLabel);
        window.saveHistory();
        const finalText = (txt !== null && txt.trim() !== '') ? txt.trim() : defaultLabel;
        r().leaderText = finalText;
        s().entities.push({
          id: window.uid(), type: 'leader', layerId: 'dim',
          points: [{ x: draft[0].x, y: draft[0].y }, { x: draft[1].x, y: draft[1].y }],
          text: finalText, height: 8,
          arrowStyle: s().settings.defaultArrowStyle || 'arrow',
          lineWidth: 0.18
        });
        r().draftPoints = [];
        updatePropPanel();
        updateUndoRedoButtons();
        setTool('select');
        logCmd(`引出線を作成しました: ${finalText}`);
      }
    } else if (tool === 'table') {
      window.saveHistory();
      const tEnt = nx2MakeTable(wx, wy);
      s().entities.push(tEnt);
      s().selectedIds = new Set([tEnt.id]);
      updateUndoRedoButtons();
      updatePropPanel();
      drawNow();
      setTool('select');
      nx2OpenTableEditor(tEnt.id);
      logCmd('表を作成しました（ダブルクリックでいつでも編集できます）');
    } else if (tool === 'text') {
      openInlineTextPrompt(wx, wy);
    } else if (tool === 'move' || tool === 'copy') {
      if (s().selectedIds.size === 0) { logCmd('先に図形を選択してください'); setTool('select'); return; }
      draft.push({ x: wx, y: wy });
      if (draft.length === 2) {
        const dx = draft[1].x - draft[0].x, dy = draft[1].y - draft[0].y;
        window.saveHistory();
        const created = [];
        s().entities = s().entities.map(ent => {
          if (!s().selectedIds.has(ent.id)) return ent;
          const moved = g().transformEntity(ent, (x, y) => ({ x: x + dx, y: y + dy }));
          if (tool === 'copy') { moved.id = window.uid(); created.push(moved); return ent; }
          return moved;
        });
        s().entities.push(...created);
        updateUndoRedoButtons();
        if (tool === 'copy') {
          r().draftPoints = [draft[0]];
          document.getElementById('cmdPrompt').textContent = '連続複写の次の目的点を指定 (ESCで終了):';
          logCmd('複写しました（続けてクリックで連続複写、ESCで終了）');
        } else {
          r().draftPoints = [];
          updatePropPanel();
          setTool('select');
        }
      } else {
        document.getElementById('cmdPrompt').textContent = '目的点を指定:';
      }
    } else if (tool === 'snapmove') {
      if (s().selectedIds.size === 0) { logCmd('先に図形を選択してください'); setTool('select'); return; }
      draft.push({ x: wx, y: wy });
      if (draft.length === 1) {
        document.getElementById('cmdPrompt').textContent = 'ピッタリ移動: 目的点を指定（端点・中心・交点にスナップします）:';
        logCmd(`ピッタリ移動: 基点を決めました (${wx.toFixed(1)}, ${wy.toFixed(1)})`);
      } else if (draft.length === 2) {
        const dx = draft[1].x - draft[0].x, dy = draft[1].y - draft[0].y;
        window.saveHistory();
        s().entities = s().entities.map(ent => s().selectedIds.has(ent.id) ? g().transformEntity(ent, (x, y) => ({ x: x + dx, y: y + dy })) : ent);
        r().draftPoints = [];
        updateUndoRedoButtons();
        updatePropPanel();
        drawNow();
        logCmd(`ピッタリ移動しました (移動量 ${dx.toFixed(1)}, ${dy.toFixed(1)})`);
        setTool('select');
      }
    } else if (tool === 'rotate') {
      if (s().selectedIds.size === 0) { logCmd('先に図形を選択してください'); setTool('select'); return; }
      draft.push({ x: wx, y: wy });
      if (draft.length === 2) {
        const c = draft[0];
        const ang = Math.atan2(draft[1].y - c.y, draft[1].x - c.x);
        window.saveHistory();
        s().entities = s().entities.map(ent => {
          if (!s().selectedIds.has(ent.id)) return ent;
          return g().transformEntity(ent, (x, y) => {
            const rx = x - c.x, ry = y - c.y;
            return { x: c.x + rx * Math.cos(ang) - ry * Math.sin(ang), y: c.y + rx * Math.sin(ang) + ry * Math.cos(ang) };
          });
        });
        r().draftPoints = [];
        updatePropPanel();
        updateUndoRedoButtons();
        setTool('select');
      } else {
        document.getElementById('cmdPrompt').textContent = '回転角度をマウスまたは数値(度)で指定:';
      }
    } else if (tool === 'mirror') {
      if (s().selectedIds.size === 0) { logCmd('先に図形を選択してください'); setTool('select'); return; }
      draft.push({ x: wx, y: wy });
      if (draft.length === 2) {
        const p1 = draft[0], p2 = draft[1];
        const dx = p2.x - p1.x, dy = p2.y - p1.y;
        const len2 = dx * dx + dy * dy;
        if (len2 > 1e-6) {
          window.saveHistory();
          const mirrored = [];
          s().entities.forEach(ent => {
            if (!s().selectedIds.has(ent.id)) return;
            const m = g().transformEntity(ent, (x, y) => {
              const t = ((x - p1.x) * dx + (y - p1.y) * dy) / len2;
              const px = p1.x + t * dx, py = p1.y + t * dy;
              return { x: 2 * px - x, y: 2 * py - y };
            });
            m.id = window.uid();
            mirrored.push(m);
          });
          s().entities.push(...mirrored);
          updateUndoRedoButtons();
        }
        r().draftPoints = [];
        setTool('select');
      } else {
        document.getElementById('cmdPrompt').textContent = '対称軸の2点目を指定:';
      }
    } else if (tool === 'offset') {
      const target = [...s().entities].reverse().find(e => g().hitTestEntity(e, wx, wy, tol));
      if (target) {
        const created = g().applyOffset(target, r().offsetDist, { x: wx, y: wy });
        if (created) {
          window.saveHistory();
          s().entities.push(created);
          updateUndoRedoButtons();
          logCmd(`複線/オフセット作成 (${r().offsetDist}mm)`);
        }
      }
    } else if (tool === 'corner') {
      const hit = [...s().entities].reverse().find(e => e.type === 'line' && g().hitTestEntity(e, wx, wy, tol));
      if (hit) {
        // 同じ線分を2回選ぶと待ち状態から抜けられなくなるため防ぐ
        if (draft.length > 0 && draft[0].ent.id === hit.id) {
          showToast('同じ線分です。もう1本、別の線分をクリックしてください');
          return;
        }
        draft.push({ ent: hit, click: { x: wx, y: wy } });
        if (draft.length === 1) {
          document.getElementById('cmdPrompt').textContent = '2本目の線分をクリック:';
        } else if (draft.length === 2 && draft[0].ent.id !== draft[1].ent.id) {
          const l1 = draft[0].ent, l2 = draft[1].ent;
          const inter = g().getInfiniteLineIntersection({ x: l1.x1, y: l1.y1 }, { x: l1.x2, y: l1.y2 }, { x: l2.x1, y: l2.y1 }, { x: l2.x2, y: l2.y2 });
          if (inter) {
            window.saveHistory();
            if (g().dist(draft[0].click.x, draft[0].click.y, l1.x1, l1.y1) < g().dist(draft[0].click.x, draft[0].click.y, l1.x2, l1.y2)) {
              l1.x2 = inter.x; l1.y2 = inter.y;
            } else {
              l1.x1 = inter.x; l1.y1 = inter.y;
            }
            if (g().dist(draft[1].click.x, draft[1].click.y, l2.x1, l2.y1) < g().dist(draft[1].click.x, draft[1].click.y, l2.x2, l2.y2)) {
              l2.x2 = inter.x; l2.y2 = inter.y;
            } else {
              l2.x1 = inter.x; l2.y1 = inter.y;
            }
            updateUndoRedoButtons();
            logCmd('2線のコーナー交点処理を実行しました');
          }
          r().draftPoints = [];
        }
      }
    } else if (tool === 'fillet') {
      const hit = [...s().entities].reverse().find(e => e.type === 'line' && g().hitTestEntity(e, wx, wy, tol));
      if (hit) {
        // 同じ線分を2回選ぶと待ち状態から抜けられなくなるため防ぐ
        if (draft.length > 0 && draft[0].ent.id === hit.id) {
          showToast('同じ線分です。もう1本、別の線分をクリックしてください');
          return;
        }
        draft.push({ ent: hit, click: { x: wx, y: wy } });
        if (draft.length === 1) {
          document.getElementById('cmdPrompt').textContent = '2本目の線分をクリック:';
        } else if (draft.length === 2 && draft[0].ent.id !== draft[1].ent.id) {
          const l1 = draft[0].ent, l2 = draft[1].ent;
          const inter = g().getInfiniteLineIntersection({ x: l1.x1, y: l1.y1 }, { x: l1.x2, y: l1.y2 }, { x: l2.x1, y: l2.y1 }, { x: l2.x2, y: l2.y2 });
          if (inter) {
            const R = r().filletRadius || 5;
            const k1 = g().dist(draft[0].click.x, draft[0].click.y, l1.x1, l1.y1) < g().dist(draft[0].click.x, draft[0].click.y, l1.x2, l1.y2)
              ? { x: l1.x1, y: l1.y1 } : { x: l1.x2, y: l1.y2 };
            const k2 = g().dist(draft[1].click.x, draft[1].click.y, l2.x1, l2.y1) < g().dist(draft[1].click.x, draft[1].click.y, l2.x2, l2.y2)
              ? { x: l2.x1, y: l2.y1 } : { x: l2.x2, y: l2.y2 };
            const u1 = { x: (k1.x - inter.x) / (g().dist(k1.x, k1.y, inter.x, inter.y) || 1), y: (k1.y - inter.y) / (g().dist(k1.x, k1.y, inter.x, inter.y) || 1) };
            const u2 = { x: (k2.x - inter.x) / (g().dist(k2.x, k2.y, inter.x, inter.y) || 1), y: (k2.y - inter.y) / (g().dist(k2.x, k2.y, inter.x, inter.y) || 1) };
            const dot = Math.max(-0.999, Math.min(0.999, u1.x * u2.x + u1.y * u2.y));
            const halfAng = Math.acos(dot) / 2;
            const dTan = R / Math.max(0.05, Math.tan(halfAng));
            const t1 = { x: inter.x + u1.x * dTan, y: inter.y + u1.y * dTan };
            const t2 = { x: inter.x + u2.x * dTan, y: inter.y + u2.y * dTan };
            window.saveHistory();
            if (k1.x === l1.x1 && k1.y === l1.y1) { l1.x2 = t1.x; l1.y2 = t1.y; } else { l1.x1 = t1.x; l1.y1 = t1.y; }
            if (k2.x === l2.x1 && k2.y === l2.y1) { l2.x2 = t2.x; l2.y2 = t2.y; } else { l2.x1 = t2.x; l2.y1 = t2.y; }
            const bis = { x: u1.x + u2.x, y: u1.y + u2.y };
            const bl = Math.hypot(bis.x, bis.y) || 1;
            const distCenter = R / Math.max(0.05, Math.sin(halfAng));
            const midArc = { x: inter.x + (bis.x / bl) * (distCenter - R), y: inter.y + (bis.y / bl) * (distCenter - R) };
            const arc = g().calcArcFrom3Points(t1, midArc, t2);
            if (arc) s().entities.push({ id: window.uid(), type: 'arc', layerId: l1.layerId, ...arc, lineType: l1.lineType || 'continuous', lineWidth: l1.lineWidth || lw });
            updateUndoRedoButtons();
            logCmd(`フィレット R=${R}mm を作成しました`);
          }
          r().draftPoints = [];
        }
      }
    } else if (tool === 'chamfer') {
      const hit = [...s().entities].reverse().find(e => e.type === 'line' && g().hitTestEntity(e, wx, wy, tol));
      if (hit) {
        // 同じ線分を2回選ぶと待ち状態から抜けられなくなるため防ぐ
        if (draft.length > 0 && draft[0].ent.id === hit.id) {
          showToast('同じ線分です。もう1本、別の線分をクリックしてください');
          return;
        }
        draft.push({ ent: hit, click: { x: wx, y: wy } });
        if (draft.length === 1) {
          document.getElementById('cmdPrompt').textContent = '2本目の線分をクリック:';
        } else if (draft.length === 2 && draft[0].ent.id !== draft[1].ent.id) {
          const l1 = draft[0].ent, l2 = draft[1].ent;
          const inter = g().getInfiniteLineIntersection({ x: l1.x1, y: l1.y1 }, { x: l1.x2, y: l1.y2 }, { x: l2.x1, y: l2.y1 }, { x: l2.x2, y: l2.y2 });
          if (inter) {
            const C = r().chamferDist || 5;
            const k1 = g().dist(draft[0].click.x, draft[0].click.y, l1.x1, l1.y1) < g().dist(draft[0].click.x, draft[0].click.y, l1.x2, l1.y2)
              ? { x: l1.x1, y: l1.y1 } : { x: l1.x2, y: l1.y2 };
            const k2 = g().dist(draft[1].click.x, draft[1].click.y, l2.x1, l2.y1) < g().dist(draft[1].click.x, draft[1].click.y, l2.x2, l2.y2)
              ? { x: l2.x1, y: l2.y1 } : { x: l2.x2, y: l2.y2 };
            const d1 = g().dist(k1.x, k1.y, inter.x, inter.y) || 1;
            const d2 = g().dist(k2.x, k2.y, inter.x, inter.y) || 1;
            const t1 = { x: inter.x + (k1.x - inter.x) / d1 * C, y: inter.y + (k1.y - inter.y) / d1 * C };
            const t2 = { x: inter.x + (k2.x - inter.x) / d2 * C, y: inter.y + (k2.y - inter.y) / d2 * C };
            window.saveHistory();
            if (k1.x === l1.x1 && k1.y === l1.y1) { l1.x2 = t1.x; l1.y2 = t1.y; } else { l1.x1 = t1.x; l1.y1 = t1.y; }
            if (k2.x === l2.x1 && k2.y === l2.y1) { l2.x2 = t2.x; l2.y2 = t2.y; } else { l2.x1 = t2.x; l2.y1 = t2.y; }
            s().entities.push({ id: window.uid(), type: 'line', layerId: l1.layerId, x1: t1.x, y1: t1.y, x2: t2.x, y2: t2.y, lineType: l1.lineType || 'continuous', lineWidth: l1.lineWidth || lw });
            updateUndoRedoButtons();
            logCmd(`面取り C=${C}mm を作成しました`);
          }
          r().draftPoints = [];
        }
      }
    } else if (tool === 'scale') {
      if (s().selectedIds.size === 0) { logCmd('先に図形を選択してください'); setTool('select'); return; }
      draft.push({ x: wx, y: wy });
      if (draft.length === 1) {
        document.getElementById('cmdPrompt').textContent = '参照点を指定 (または倍率を数値入力):';
      } else if (draft.length === 2) {
        document.getElementById('cmdPrompt').textContent = '倍率を決める点を指定:';
      } else if (draft.length === 3) {
        const base = draft[0];
        const dRef = g().dist(base.x, base.y, draft[1].x, draft[1].y);
        const dTgt = g().dist(base.x, base.y, draft[2].x, draft[2].y);
        if (dRef > 1e-6) applyScaleFactor(base, dTgt / dRef);
        r().draftPoints = [];
        setTool('select');
      }
    } else if (tool === 'array') {
      if (s().selectedIds.size === 0) { logCmd('先に図形を選択してください'); setTool('select'); return; }
      if (r().arrayPolar) {
        const { count, totalAngle } = r().arrayPolar;
        r().arrayPolar = null;
        window.saveHistory();
        const src = s().entities.filter(e => s().selectedIds.has(e.id));
        const full = Math.abs(Math.abs(totalAngle) - 360) < 0.01;
        const step = (totalAngle * Math.PI / 180) / (full ? count : Math.max(1, count - 1));
        const created = [];
        for (let k = 1; k < count; k++) {
          const a = step * k, cosA = Math.cos(a), sinA = Math.sin(a);
          src.forEach(ent => {
            const c = g().transformEntity(ent, (x, y) => {
              const rx = x - wx, ry = y - wy;
              return { x: wx + rx * cosA - ry * sinA, y: wy + rx * sinA + ry * cosA };
            });
            c.id = window.uid();
            created.push(c);
          });
        }
        s().entities.push(...created);
        updateUndoRedoButtons();
        logCmd(`円形配列を作成しました (${count} 個 / ${totalAngle}°)`);
        setTool('select');
      } else {
        const ans = prompt('配列の種類: R = 矩形配列 / P = 円形配列 / L = 方向配列', 'R');
        if (ans === null) { setTool('select'); return; }
        if (ans.trim().toUpperCase().startsWith('L')) {
          const cnt = parseInt(prompt('複写総数（元の図形を含む）:', '5'), 10);
          const spc = parseFloat(prompt('間隔 (mm):', '25'));
          const ang = parseFloat(prompt('方向の角度（度、0=右 / 90=上 / 180=左 / 270=下）:', '0'));
          if (isNaN(cnt) || cnt < 2 || isNaN(spc) || isNaN(ang)) { showToast('入力が不正なため配列を中止しました'); setTool('select'); return; }
          window.saveHistory();
          const src = s().entities.filter(e => s().selectedIds.has(e.id));
          const rad = ang * Math.PI / 180, dxu = Math.cos(rad) * spc, dyu = Math.sin(rad) * spc;
          const created = [];
          for (let k = 1; k < cnt; k++) {
            src.forEach(ent => {
              const c = g().transformEntity(ent, (x, y) => ({ x: x + dxu * k, y: y + dyu * k }));
              c.id = window.uid();
              created.push(c);
            });
          }
          s().entities.push(...created);
          updateUndoRedoButtons();
          logCmd(`方向配列を作成しました (${cnt} 個 / ${ang}° / 間隔 ${spc}mm)`);
          setTool('select');
        } else if (ans.trim().toUpperCase().startsWith('P')) {
          const cnt = parseInt(prompt('複写総数（元の図形を含む）:', '6'), 10);
          const ang = parseFloat(prompt('全体の角度（度、360で全周）:', '360'));
          if (isNaN(cnt) || cnt < 2 || isNaN(ang)) { showToast('入力が不正なため配列を中止しました'); setTool('select'); return; }
          r().arrayPolar = { count: cnt, totalAngle: ang };
          document.getElementById('cmdPrompt').textContent = '円形配列の中心点を指定:';
        } else {
          const cols = parseInt(prompt('列数（横方向の個数）:', '3'), 10);
          const rows = parseInt(prompt('行数（縦方向の個数）:', '2'), 10);
          const adx = parseFloat(prompt('列間隔 dx (mm):', '30'));
          const ady = parseFloat(prompt('行間隔 dy (mm):', '30'));
          if (isNaN(cols) || isNaN(rows) || cols < 1 || rows < 1 || isNaN(adx) || isNaN(ady)) { showToast('入力が不正なため配列を中止しました'); setTool('select'); return; }
          window.saveHistory();
          const src = s().entities.filter(e => s().selectedIds.has(e.id));
          const created = [];
          for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
            if (i === 0 && j === 0) continue;
            src.forEach(ent => {
              const c = g().transformEntity(ent, (x, y) => ({ x: x + adx * i, y: y + ady * j }));
              c.id = window.uid();
              created.push(c);
            });
          }
          s().entities.push(...created);
          updateUndoRedoButtons();
          logCmd(`矩形配列を作成しました (${cols}列 × ${rows}行)`);
          setTool('select');
        }
      }
    } else if (tool === 'break') {
      const target = [...s().entities].reverse().find(e => ['line', 'circle', 'arc'].includes(e.type) && g().hitTestEntity(e, wx, wy, tol));
      if (target) {
        if (target.type === 'line') {
          const dx = target.x2 - target.x1, dy = target.y2 - target.y1;
          const len2 = dx * dx + dy * dy || 1;
          // クリック位置そのもので切断する（旧実装は端から2%内側に
          // 寄せていたため、端付近で最大2%ずれていた）
          const t = Math.max(0, Math.min(1, ((wx - target.x1) * dx + (wy - target.y1) * dy) / len2));
          if (t <= 1e-4 || t >= 1 - 1e-4) {
            showToast('線分の端付近では切断できません');
            return;
          }
          const bp = { x: target.x1 + dx * t, y: target.y1 + dy * t };
          window.saveHistory();
          const idx = s().entities.indexOf(target);
          s().entities.splice(idx, 1,
            { ...target, id: window.uid(), x2: bp.x, y2: bp.y },
            { ...target, id: window.uid(), x1: bp.x, y1: bp.y });
          updateUndoRedoButtons();
          logCmd('線分を切断しました');
        } else if (target.type === 'circle') {
          const a = Math.atan2(wy - target.cy, wx - target.cx);
          const gap = 0.06;
          window.saveHistory();
          const idx = s().entities.indexOf(target);
          const rest = { ...target };
          delete rest.id;
          s().entities.splice(idx, 1, { ...rest, id: window.uid(), type: 'arc', startAngle: a + gap, endAngle: a + Math.PI * 2 - gap });
          updateUndoRedoButtons();
          logCmd('円を切断して円弧にしました');
        } else if (target.type === 'arc') {
          const TAU = Math.PI * 2;
          const norm = v => ((v % TAU) + TAU) % TAU;
          const span = norm(target.endAngle - target.startAngle) || TAU;
          const rel = norm(Math.atan2(wy - target.cy, wx - target.cx) - target.startAngle);
          if (rel > 0.01 && rel < span - 0.01) {
            window.saveHistory();
            const idx = s().entities.indexOf(target);
            s().entities.splice(idx, 1,
              { ...target, id: window.uid(), endAngle: target.startAngle + rel },
              { ...target, id: window.uid(), startAngle: target.startAngle + rel });
            updateUndoRedoButtons();
            logCmd('円弧を2つに切断しました');
          } else {
            showToast('円弧の端付近では切断できません');
          }
        }
      }
    } else if (tool === 'point') {
      window.saveHistory();
      s().entities.push({ id: window.uid(), type: 'point', layerId: 'dim', x: wx, y: wy });
      updateUndoRedoButtons();
      logCmd(`点を配置しました (${wx.toFixed(1)}, ${wy.toFixed(1)})`);
    } else if (tool === 'dimr' || tool === 'dimd') {
      const target = [...s().entities].reverse().find(e => (e.type === 'circle' || e.type === 'arc') && g().hitTestEntity(e, wx, wy, tol));
      if (target) {
        window.saveHistory();
        const isD = tool === 'dimd';
        const ca = Math.cos(Math.PI / 4), sa = Math.sin(Math.PI / 4);
        const tip = { x: target.cx + target.r * ca, y: target.cy + target.r * sa };
        let pts, label;
        if (isD) {
          const opp = { x: target.cx - target.r * ca, y: target.cy - target.r * sa };
          const elbow = { x: target.cx - (target.r + 12) * ca, y: target.cy - (target.r + 12) * sa };
          pts = [tip, opp, elbow];
          label = `Φ${(target.r * 2).toFixed(2)}`;
        } else {
          pts = [tip, { x: tip.x + 14, y: tip.y + 10 }];
          label = `R${target.r.toFixed(2)}`;
        }
        s().entities.push({
          id: window.uid(), type: 'leader', layerId: 'dim', points: pts,
          text: label, height: 8,
          arrowStyle: s().settings.defaultArrowStyle || 'arrow', lineWidth: 0.18
        });
        updateUndoRedoButtons();
        logCmd(isD ? `直径寸法 ${label} を作成しました` : `半径寸法 ${label} を作成しました`);
        setTool('select');
      }
    } else if (tool === 'trim') {
      const target = [...s().entities].reverse().find(e => e.type === 'line' && g().hitTestEntity(e, wx, wy, tol));
      if (target) {
        const cuts = [];
        for (const other of s().entities) {
          if (other.id === target.id) continue;
          for (const seg of g().getEntitySegments(other)) {
            const inter = g().getSegmentIntersection({ x: target.x1, y: target.y1 }, { x: target.x2, y: target.y2 }, seg[0], seg[1]);
            if (inter && inter.ua > 1e-4 && inter.ua < 1 - 1e-4) {
              cuts.push({ pt: { x: inter.x, y: inter.y }, t: inter.ua });
            }
          }
        }
        if (cuts.length === 0) {
          window.saveHistory();
          s().entities = s().entities.filter(e => e.id !== target.id);
          updateUndoRedoButtons();
          logCmd('線分を消去しました');
        } else {
          cuts.sort((a, b) => a.t - b.t);
          // 1点に3本以上の線が交わると同じ位置の切断点が重なる。
          // 重なった切断点をまとめないと長さ0の線分が残ってしまう
          const uniqCuts = [];
          for (const c of cuts) {
            if (!uniqCuts.length || Math.abs(c.t - uniqCuts[uniqCuts.length - 1].t) > 1e-9) uniqCuts.push(c);
          }
          const allPts = [{ x: target.x1, y: target.y1 }, ...uniqCuts.map(c => c.pt), { x: target.x2, y: target.y2 }];
          let hitSegIdx = 0;
          let minD = Infinity;
          for (let i = 0; i < allPts.length - 1; i++) {
            const d = g().pointToSegmentDist(wx, wy, allPts[i].x, allPts[i].y, allPts[i + 1].x, allPts[i + 1].y);
            if (d < minD) { minD = d; hitSegIdx = i; }
          }
          window.saveHistory();
          s().entities = s().entities.filter(e => e.id !== target.id);
          for (let i = 0; i < allPts.length - 1; i++) {
            if (i === hitSegIdx) continue;
            // 長さ0（に等しい）線分は残さない
            if (g().dist(allPts[i].x, allPts[i].y, allPts[i + 1].x, allPts[i + 1].y) < 1e-7) continue;
            s().entities.push({ ...target, id: window.uid(), x1: allPts[i].x, y1: allPts[i].y, x2: allPts[i + 1].x, y2: allPts[i + 1].y });
          }
          updateUndoRedoButtons();
          logCmd('交点間の線分をトリム（節間消し）しました');
        }
      }
    } else if (tool === 'divide') {
      const target = [...s().entities].reverse().find(e => e.type === 'line' && g().hitTestEntity(e, wx, wy, tol));
      if (target) {
        const n = Math.max(2, r().divideCount || 4);
        window.saveHistory();
        for (let i = 1; i < n; i++) {
          const t = i / n;
          s().entities.push({
            id: window.uid(), type: 'point', layerId: 'dim',
            x: target.x1 + (target.x2 - target.x1) * t,
            y: target.y1 + (target.y2 - target.y1) * t
          });
        }
        updateUndoRedoButtons();
        logCmd(`線分を ${n} 等分し、${n - 1} 個の分割点を配置しました`);
      }
    } else if (tool === 'measure') {
      draft.push({ x: wx, y: wy });
      if (draft.length === 2) {
        const d = g().dist(draft[0].x, draft[0].y, draft[1].x, draft[1].y);
        const dx = draft[1].x - draft[0].x, dy = draft[1].y - draft[0].y;
        const ang = Math.atan2(dy, dx) * 180 / Math.PI;
        logCmd(`【計測結果】 距離 = ${d.toFixed(3)} mm | ΔX = ${dx.toFixed(3)} | ΔY = ${dy.toFixed(3)} | 角度 = ${ang.toFixed(2)}°`);
        r().draftPoints = [];
      }
    }
    drawNow();
  }

  canvas.addEventListener('contextmenu', e => e.preventDefault());

  function onPointerDown(e) {
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const w = g().screenToWorld(sx, sy);
    const snap = g().computeSnap(w.x, w.y);

    r().pointer = { sx, sy, wx: w.x, wy: w.y, snapWx: snap.x, snapWy: snap.y, snapType: snap.type };

    // 図形ライブラリ配置モードはツール状態に関係なく最優先で配置する
    // (選択ツールのままだと handlePointInput に届かず配置できない不具合の修正)
    if (window.__libArm && e.button !== 2) {
      handlePointInput(snap.x, snap.y);
      return;
    }

    // 他CAD both-button drag (Pan / Zoom Extents / Zoom Out)
    if (s().settings.jwMode && (e.buttons & 1) && (e.buttons & 2)) {
      r().bothDrag = { active: true, start: { x: sx, y: sy }, last: { x: sx, y: sy }, totalDx: 0, totalDy: 0 };
      r().clockMenu.active = false;
      r().boxSelect = null;
      r().isDraggingSelection = false;
      canvas.style.cursor = 'move';
      drawNow();
      return;
    }

    // Right button down: Jw Clock Menu & Readout Snap
    if (e.button === 2) {
      if (s().settings.jwMode) {
        r().rightDownScreen = { x: sx, y: sy };
        r().clockMenu = { active: false, origin: { x: sx, y: sy }, hoveredSector: -1 };
      } else {
        // Jw OFF時: 右ドラッグは画面移動（パン）。動かさずに離した
        // 右クリック単押しの動作（メニュー／確定／取消）は pointerup で行う。
        r().rightPan = { sx, sy, wx: w.x, wy: w.y, panX: s().view.panX, panY: s().view.panY, moved: false };
        hideContextMenu();
      }
      return;
    }

    // Middle button or Space+Left or Pan tool
    if (e.button === 1 || (e.button === 0 && (r().spacePressed || s().tool === 'pan'))) {
      r().isPanning = true;
      r().panStart = { x: sx - s().view.panX, y: sy - s().view.panY };
      canvas.style.cursor = 'grabbing';
      return;
    }

    if (e.button !== 0) return;
    r().mouseDownPos = { sx, sy, wx: snap.x, wy: snap.y };

    if (s().tool === 'select') {
      const tol = 8 / s().view.scale;
      for (const id of s().selectedIds) {
        const ent = s().entities.find(x => x.id === id);
        if (!ent) continue;
        const layer = s().layers.find(l => l.id === ent.layerId);
        if (layer && (!layer.visible || layer.locked || layer.frozen)) continue;
        const grips = g().getEntityGrips(ent);
        for (let i = 0; i < grips.length; i++) {
          if (g().dist(r().pointer.wx, r().pointer.wy, grips[i].x, grips[i].y) < tol) {
            window.saveHistory();
            r().activeGrip = { entityId: id, gripIndex: i, origEntity: JSON.parse(JSON.stringify(ent)), grabPt: { x: grips[i].x, y: grips[i].y } };
            return;
          }
        }
      }

      const hit = [...s().entities].reverse().find(ent => {
        const layer = s().layers.find(l => l.id === ent.layerId);
        return (!layer || (layer.visible && !layer.locked && !layer.frozen)) && g().hitTestEntity(ent, r().pointer.wx, r().pointer.wy, tol);
      });

      const additive = e.shiftKey || e.ctrlKey || e.metaKey || s().settings.multiSelectLock;
      if (hit) {
        if (!additive) {
          if (!s().selectedIds.has(hit.id)) {
            s().selectedIds.clear();
            s().selectedIds.add(hit.id);
          }
          // Enable direct drag-move of selected entities
          window.saveHistory();
          r().isDraggingSelection = true;
          r().dragStartWorld = { x: snap.x, y: snap.y };
          r().dragOrigEntities = {};
          s().selectedIds.forEach(id => {
            const x = s().entities.find(item => item.id === id);
            if (x) r().dragOrigEntities[id] = JSON.parse(JSON.stringify(x));
          });
        } else {
          if (s().selectedIds.has(hit.id)) s().selectedIds.delete(hit.id);
          else s().selectedIds.add(hit.id);
        }
        updatePropPanel();
        drawNow();
      } else {
        if (!additive) s().selectedIds.clear();
        r().boxSelect = { x1: r().pointer.wx, y1: r().pointer.wy, x2: r().pointer.wx, y2: r().pointer.wy, additive };
        updatePropPanel();
        drawNow();
      }
    } else {
      handlePointInput(r().pointer.snapWx, r().pointer.snapWy);
    }
  }

  function onPointerMove(e) {
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    r().pointer.sx = sx;
    r().pointer.sy = sy;

    if (r().bothDrag.active) {
      const dx = sx - r().bothDrag.last.x;
      const dy = sy - r().bothDrag.last.y;
      r().bothDrag.totalDx += dx;
      r().bothDrag.totalDy += dy;
      r().bothDrag.last = { x: sx, y: sy };
      s().view.panX += dx;
      s().view.panY += dy;
      drawNow();
      return;
    }

    if (s().settings.jwMode && r().rightDownScreen && (e.buttons & 2)) {
      const dx = sx - r().rightDownScreen.x;
      const dy = sy - r().rightDownScreen.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 16) {
        r().clockMenu.active = true;
        let angle = Math.atan2(dy, dx) + Math.PI / 2;
        if (angle < 0) angle += Math.PI * 2;
        const sector = Math.floor(((angle + Math.PI / 12) % (Math.PI * 2)) / (Math.PI / 6));
        r().clockMenu.hoveredSector = dist > 22 ? sector : -1;
      }
      drawNow();
      return;
    }

    if (r().rightPan && !(e.buttons & 2)) r().rightPan = null;
    if (r().rightPan && (e.buttons & 2)) {
      const dx = sx - r().rightPan.sx;
      const dy = sy - r().rightPan.sy;
      if (Math.hypot(dx, dy) > 4) r().rightPan.moved = true;
      if (r().rightPan.moved) {
        s().view.panX = r().rightPan.panX + dx;
        s().view.panY = r().rightPan.panY + dy;
        canvas.style.cursor = 'grabbing';
      }
      drawNow();
      return;
    }

    if (r().isPanning) {
      s().view.panX = sx - r().panStart.x;
      s().view.panY = sy - r().panStart.y;
      drawNow();
      return;
    }

    const w = g().screenToWorld(sx, sy);
    r().pointer.wx = w.x;
    r().pointer.wy = w.y;

    const snap = g().computeSnap(w.x, w.y);
    r().pointer.snapWx = snap.x;
    r().pointer.snapWy = snap.y;
    r().pointer.snapType = snap.type;

    document.getElementById('coordX').textContent = `X: ${snap.x.toFixed(2)}`;
    document.getElementById('coordY').textContent = `Y: ${snap.y.toFixed(2)}`;
    document.getElementById('snapStatus').textContent = snap.type ? `スナップ: ${snap.type}` : 'スナップ: なし';

    if (r().activeGrip) {
      const ent = s().entities.find(x => x.id === r().activeGrip.entityId);
      if (ent) {
        const idx = r().activeGrip.gripIndex;
        const orig = r().activeGrip.origEntity;
        if (ent.type === 'line') {
          if (idx === 0) { ent.x1 = snap.x; ent.y1 = snap.y; }
          else if (idx === 2) { ent.x2 = snap.x; ent.y2 = snap.y; }
          else if (idx === 1 && orig) {
            const dx = snap.x - (orig.x1 + orig.x2) / 2;
            const dy = snap.y - (orig.y1 + orig.y2) / 2;
            ent.x1 = orig.x1 + dx; ent.y1 = orig.y1 + dy;
            ent.x2 = orig.x2 + dx; ent.y2 = orig.y2 + dy;
          }
        } else if (ent.type === 'rect' && orig) {
          const opp = [
            { x: orig.x + orig.w, y: orig.y + orig.h },
            { x: orig.x, y: orig.y + orig.h },
            { x: orig.x, y: orig.y },
            { x: orig.x + orig.w, y: orig.y }
          ][idx];
          if (opp) {
            ent.x = Math.min(opp.x, snap.x); ent.y = Math.min(opp.y, snap.y);
            ent.w = Math.abs(snap.x - opp.x); ent.h = Math.abs(snap.y - opp.y);
          }
        } else if (ent.type === 'dim') {
          if (idx === 0) { ent.x1 = snap.x; ent.y1 = snap.y; }
          else if (idx === 1) { ent.x2 = snap.x; ent.y2 = snap.y; }
          else {
            const dx = ent.x2 - ent.x1, dy = ent.y2 - ent.y1;
            const len = Math.hypot(dx, dy) || 1;
            const nx = -dy / len, ny = dx / len;
            ent.offset = (snap.x - ent.x1) * nx + (snap.y - ent.y1) * ny;
          }
        } else if (ent.type === 'circle') {
          if (idx === 0) { ent.cx = snap.x; ent.cy = snap.y; }
          else { ent.r = Math.max(0.5, g().dist(ent.cx, ent.cy, snap.x, snap.y)); }
        } else if (ent.type === 'blockref' && orig) {
          const grab = r().activeGrip.grabPt || { x: orig.x, y: orig.y };
          ent.x = orig.x + (snap.x - grab.x);
          ent.y = orig.y + (snap.y - grab.y);
        } else if (ent.type === 'ellipse' && orig) {
          if (idx === 0) { ent.cx = snap.x; ent.cy = snap.y; }
          else {
            const rot = orig.rotation || 0;
            const ux = Math.cos(rot), uy = Math.sin(rot);
            const vx = -Math.sin(rot), vy = Math.cos(rot);
            if (idx === 1 || idx === 3) ent.rx = Math.max(0.5, Math.abs((snap.x - orig.cx) * ux + (snap.y - orig.cy) * uy));
            else ent.ry = Math.max(0.5, Math.abs((snap.x - orig.cx) * vx + (snap.y - orig.cy) * vy));
          }
        } else if (ent.type === 'polyline' || ent.type === 'leader' || ent.type === 'hatch' || ent.type === 'spline') {
          ent.points[idx] = { x: snap.x, y: snap.y };
        } else if (ent.type === 'text' || ent.type === 'point') {
          ent.x = snap.x; ent.y = snap.y;
        }
        updatePropPanel();
      }
    }

    if (r().isDraggingSelection && r().dragStartWorld && r().dragOrigEntities) {
      const dx = snap.x - r().dragStartWorld.x;
      const dy = snap.y - r().dragStartWorld.y;
      s().selectedIds.forEach(id => {
        const orig = r().dragOrigEntities[id];
        const target = s().entities.find(x => x.id === id);
        if (orig && target) {
          Object.assign(target, g().transformEntity(orig, (x, y) => ({ x: x + dx, y: y + dy })));
        }
      });
      updatePropPanel();
    }

    if (r().boxSelect) {
      r().boxSelect.x2 = w.x;
      r().boxSelect.y2 = w.y;
    }

    drawNow();
  }

  function onPointerUp(e) {
    if (r().bothDrag.active) {
      const dx = r().bothDrag.totalDx;
      const dy = r().bothDrag.totalDy;
      const dist = Math.hypot(dx, dy);
      r().bothDrag.active = false;
      r().rightDownScreen = null;
      canvas.style.cursor = s().tool === 'pan' ? 'grab' : (s().tool === 'select' ? 'default' : 'crosshair');

      if (dist > 60 && dx > 45 && dy < -45) {
        zoomExtentsView();
        showToast('クロック操作: 全体表示');
      } else if (dist > 60 && dx < -45 && dy > 45) {
        s().view.scale = Math.max(0.002, s().view.scale * 0.5);
        document.getElementById('zoomLevel').textContent = `${Math.round(s().view.scale * 50)}%`;
        showToast('クロック操作: 縮小表示');
      }
      drawNow();
      return;
    }

    if (e.button === 2 && s().settings.jwMode && r().rightDownScreen) {
      const wasClockActive = r().clockMenu.active;
      const sector = r().clockMenu.hoveredSector;
      r().clockMenu.active = false;
      r().rightDownScreen = null;

      if (wasClockActive) {
        if (sector >= 0 && CLOCK_ACTIONS[sector]) {
          showToast(`クロックメニュー: ${CLOCK_ACTIONS[sector].label}`);
          CLOCK_ACTIONS[sector].run();
        }
        drawNow();
        return;
      } else {
        // 選択ツールで図形上の右クリック単押し → コンテキストメニュー（スナップ読取より優先）
        if (s().tool === 'select' && tryOpenContextMenu(r().pointer.wx, r().pointer.wy, r().pointer.sx, r().pointer.sy)) {
          drawNow();
          return;
        }
        const snapPt = g().computeSnap(r().pointer.wx, r().pointer.wy, 28);
        if (snapPt && snapPt.snapped) {
          showToast(`読取スナップ (${snapPt.type}): ${snapPt.x.toFixed(1)}, ${snapPt.y.toFixed(1)}`);
          r().pointer.snapWx = snapPt.x;
          r().pointer.snapWy = snapPt.y;
          r().pointer.snapType = snapPt.type;
          if (s().tool !== 'select' && s().tool !== 'pan') {
            handlePointInput(snapPt.x, snapPt.y);
          }
        } else {
          if ((s().tool === 'polyline' || s().tool === 'spline') && r().draftPoints.length >= 2) {
            window.saveHistory();
            s().entities.push({ id: window.uid(), type: s().tool === 'spline' ? 'spline' : 'polyline', layerId: s().activeLayerId, points: [...r().draftPoints], closed: false, lineType: 'continuous', lineWidth: s().settings.defaultLineWidth });
            r().draftPoints = [];
            updateUndoRedoButtons();
            setTool('select');
          } else if (r().draftPoints.length > 0) {
            setTool(s().tool);
          } else {
            setTool('select');
          }
        }
        drawNow();
        return;
      }
    }

    if (e.button === 2 && r().rightPan) {
      const rp = r().rightPan;
      r().rightPan = null;
      canvas.style.cursor = s().tool === 'pan' ? 'grab' : (s().tool === 'select' ? 'default' : 'crosshair');
      if (rp.moved) {
        // 右ドラッグ＝画面移動として確定（メニューは開かない）
        drawNow();
        return;
      }
      // 右クリック単押し（Jw OFF時）の従来動作
      if (s().tool === 'select') {
        if (!tryOpenContextMenu(rp.wx, rp.wy, rp.sx, rp.sy)) showContextMenu(rp.sx, rp.sy);
      } else if ((s().tool === 'polyline' || s().tool === 'spline') && r().draftPoints.length >= 2) {
        window.saveHistory();
        s().entities.push({ id: window.uid(), type: s().tool === 'spline' ? 'spline' : 'polyline', layerId: s().activeLayerId, points: [...r().draftPoints], closed: false, lineType: 'continuous', lineWidth: s().settings.defaultLineWidth });
        r().draftPoints = [];
        updateUndoRedoButtons();
        setTool('select');
      } else if (r().draftPoints.length > 0) {
        setTool(s().tool);
      } else {
        setTool('select');
      }
      drawNow();
      return;
    }

    if (r().isPanning) {
      r().isPanning = false;
      canvas.style.cursor = r().spacePressed || s().tool === 'pan' ? 'grab' : (s().tool === 'select' ? 'default' : 'crosshair');
    }
    r().mouseDownPos = null;
    if (r().activeGrip) {
      r().activeGrip = null;
      updateUndoRedoButtons();
    }
    if (r().isDraggingSelection) {
      const moved = r().dragStartWorld && (Math.abs(r().pointer.snapWx - r().dragStartWorld.x) > 1e-4 || Math.abs(r().pointer.snapWy - r().dragStartWorld.y) > 1e-4);
      if (!moved) {
        const st = window.__histStacks ? window.__histStacks() : null;
        if (st && st.hist.length > 0) st.hist.pop();
      }
      r().isDraggingSelection = false;
      r().dragStartWorld = null;
      r().dragOrigEntities = null;
      updateUndoRedoButtons();
    }

    if (r().boxSelect) {
      const minX = Math.min(r().boxSelect.x1, r().boxSelect.x2);
      const maxX = Math.max(r().boxSelect.x1, r().boxSelect.x2);
      const minY = Math.min(r().boxSelect.y1, r().boxSelect.y2);
      const maxY = Math.max(r().boxSelect.y1, r().boxSelect.y2);
      const isCrossing = r().boxSelect.x2 < r().boxSelect.x1;

      if (Math.hypot(maxX - minX, maxY - minY) * s().view.scale > 4) {
        s().entities.forEach(ent => {
          const layer = s().layers.find(l => l.id === ent.layerId);
          if (layer && (!layer.visible || layer.locked || layer.frozen)) return;
          const grips = g().getEntityGrips(ent);
          if (grips.length === 0) return;
          const inBox = grips.map(pt => pt.x >= minX && pt.x <= maxX && pt.y >= minY && pt.y <= maxY);
          if (isCrossing ? inBox.some(Boolean) : inBox.every(Boolean)) {
            s().selectedIds.add(ent.id);
          }
        });
      }
      r().boxSelect = null;
      updatePropPanel();
      drawNow();
    }
  }

  /* ===== タッチ操作対応（Ver.20261130.2.02で追加） =====
     マウス用の処理（onPointerDown/Move/Up）を Pointer Events で
     そのまま使い、2本指のときだけピンチ（拡大縮小＋移動）に
     切り替える。canvas に touch-action:none を付けてあるので、
     ブラウザ側のページ拡大やスクロールにはならない。 */
  const touchPoints = new Map();
  let pinch = null;        /* ピンチ中の基準値 */
  let pinchSession = false; /* ピンチが関与したタッチは離すまでCAD操作に使わない */
  let preTouch = null;      /* 1本目の指が触れた時点の作図状態（2本目で巻き戻す用） */

  function beginPinch() {
    /* 1本目で始まってしまった作図操作を巻き戻す */
    if (preTouch) {
      r().draftPoints.length = preTouch.draft;
      if (s().entities.length > preTouch.ents) s().entities.length = preTouch.ents;
    }
    if (r().isDraggingSelection && r().dragOrigEntities) {
      Object.keys(r().dragOrigEntities).forEach(id => {
        const i = s().entities.findIndex(x => x.id === id);
        if (i >= 0) s().entities[i] = r().dragOrigEntities[id];
      });
    }
    if (r().activeGrip && r().activeGrip.origEntity) {
      const i = s().entities.findIndex(x => x.id === r().activeGrip.entityId);
      if (i >= 0) s().entities[i] = r().activeGrip.origEntity;
    }
    r().boxSelect = null;
    r().isDraggingSelection = false;
    r().dragOrigEntities = null;
    r().activeGrip = null;
    r().isPanning = false;
    r().bothDrag.active = false;
    r().rightDownScreen = null;
    r().mouseDownPos = null;

    const pts = [...touchPoints.values()];
    const rect = canvas.getBoundingClientRect();
    const mid = { x: (pts[0].x + pts[1].x) / 2 - rect.left, y: (pts[0].y + pts[1].y) / 2 - rect.top };
    pinch = {
      dist: Math.max(10, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)),
      scale: s().view.scale,
      world: g().screenToWorld(mid.x, mid.y)
    };
    pinchSession = true;
    drawNow();
  }

  function movePinch() {
    const pts = [...touchPoints.values()];
    if (pts.length < 2 || !pinch) return;
    const rect = canvas.getBoundingClientRect();
    const mid = { x: (pts[0].x + pts[1].x) / 2 - rect.left, y: (pts[0].y + pts[1].y) / 2 - rect.top };
    const dist = Math.max(10, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
    const newScale = Math.max(0.002, Math.min(100, pinch.scale * dist / pinch.dist));
    s().view.scale = newScale;
    s().view.panX = mid.x - pinch.world.x * newScale;
    s().view.panY = mid.y + pinch.world.y * newScale;
    document.getElementById('zoomLevel').textContent = `${Math.round(newScale * 50)}%`;
    drawNow();
  }

  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') {
      const wasEmpty = touchPoints.size === 0;
      touchPoints.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touchPoints.size === 2) { beginPinch(); return; }
      if (pinchSession) return;
      if (wasEmpty) preTouch = { draft: r().draftPoints.length, ents: s().entities.length };
    }
    onPointerDown(e);
  });
  window.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') {
      if (touchPoints.has(e.pointerId)) touchPoints.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch) { movePinch(); return; }
      if (pinchSession) return;
    }
    onPointerMove(e);
  });
  function endTouch(e) {
    if (e.pointerType === 'touch') {
      touchPoints.delete(e.pointerId);
      if (pinchSession) {
        if (touchPoints.size === 0) { pinch = null; pinchSession = false; preTouch = null; }
        return;
      }
      onPointerUp(e);
      preTouch = null;
      return;
    }
    onPointerUp(e);
  }
  window.addEventListener('pointerup', endTouch);
  window.addEventListener('pointercancel', endTouch);

  canvas.addEventListener('dblclick', () => {
    if ((s().tool === 'polyline' || s().tool === 'spline') && r().draftPoints.length >= 2) {
      window.saveHistory();
      s().entities.push({ id: window.uid(), type: s().tool === 'spline' ? 'spline' : 'polyline', layerId: s().activeLayerId, points: [...r().draftPoints], closed: false, lineType: 'continuous', lineWidth: s().settings.defaultLineWidth });
      r().draftPoints = [];
      updateUndoRedoButtons();
      setTool('select');
    }
  });

  // コンテキストメニュー: メニュー外を押したら閉じる
  window.addEventListener('pointerdown', e => {
    const m = document.getElementById('contextMenu');
    if (m && m.style.display !== 'none' && !m.contains(e.target)) hideContextMenu();
  }, true);

  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    hideContextMenu();
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const zoomFactor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    const newScale = Math.max(0.002, Math.min(100, s().view.scale * zoomFactor));

    s().view.panX = sx - (sx - s().view.panX) * (newScale / s().view.scale);
    s().view.panY = sy - (sy - s().view.panY) * (newScale / s().view.scale);
    s().view.scale = newScale;
    document.getElementById('zoomLevel').textContent = `${Math.round(newScale * 50)}%`;
    drawNow();
  }, { passive: false });

  cmdInput.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      cmdInput.blur();
      setTool('select');
      return;
    }
    if (e.key !== 'Enter') return;
    const raw = cmdInput.value.trim();
    cmdInput.value = '';
    if (!raw) {
      if ((s().tool === 'polyline' || s().tool === 'spline') && r().draftPoints.length >= 2) {
        window.saveHistory();
        s().entities.push({ id: window.uid(), type: s().tool === 'spline' ? 'spline' : 'polyline', layerId: s().activeLayerId, points: [...r().draftPoints], closed: false, lineType: 'continuous', lineWidth: s().settings.defaultLineWidth });
        r().draftPoints = [];
        updateUndoRedoButtons();
        setTool('select');
      } else if (s().tool === 'hatch' && r().draftPoints.length >= 3) {
        window.saveHistory();
        s().entities.push({ id: window.uid(), type: 'hatch', layerId: 'hatch', shape: 'poly', points: [...r().draftPoints], pattern: r().hatchPattern, spacing: r().hatchSpacing, opacity: 0.65 });
        r().draftPoints = [];
        updateUndoRedoButtons();
        setTool('select');
        logCmd('指定領域にハッチング（網掛け）を作成しました');
      } else if (s().tool === 'area' && r().draftPoints.length >= 3) {
        const info = g().calcPolygonAreaAndPerimeter(r().draftPoints, true);
        logCmd(`【計測面積】 面積 = ${info.area.toFixed(2)} mm² (${(info.area / 1e6).toFixed(6)} m²) | 周長 = ${info.perimeter.toFixed(2)} mm${info.centroid ? ` | 重心 = (${info.centroid.x.toFixed(2)}, ${info.centroid.y.toFixed(2)})` : ''}`);
        r().draftPoints = [];
        setTool('select');
      } else if (s().tool === 'line' && r().draftPoints.length > 0) {
        r().draftPoints = [];
        setTool('select');
      }
      return;
    }

    logCmd(raw);
    const up = raw.toUpperCase();
    if (up === 'BLOCK') { defineBlockFromSelection(); return; }
    if (up === 'INSERT') { startInsertBlock(); return; }
    if (up === 'XP' || up === 'EXPLODE') { explodeSelectedBlocks(); return; }
    if (up === 'C' && (s().tool === 'polyline' || s().tool === 'spline') && r().draftPoints.length >= 3) {
      window.saveHistory();
      s().entities.push({ id: window.uid(), type: s().tool === 'spline' ? 'spline' : 'polyline', layerId: s().activeLayerId, points: [...r().draftPoints], closed: true, lineType: 'continuous', lineWidth: s().settings.defaultLineWidth });
      r().draftPoints = [];
      updateUndoRedoButtons();
      setTool('select');
      return;
    }

    const aliasMap = {
      L: 'line', LINE: 'line', PL: 'polyline', P: 'polyline', POLYLINE: 'polyline',
      REC: 'rect', R: 'rect', RECT: 'rect', POL: 'polygon', C: 'circle', CIRCLE: 'circle',
      A: 'arc', ARC: 'arc', EL: 'ellipse', ELLIPSE: 'ellipse', SPL: 'spline', SPLINE: 'spline',
      CL: 'centerline', XL: 'xline', HATCH: 'hatch',
      DIM: 'dim', D: 'dim', LD: 'leader', T: 'text', TEXT: 'text',
      M: 'move', MOVE: 'move', CO: 'copy', COPY: 'copy', RO: 'rotate', ROTATE: 'rotate',
      MI: 'mirror', MIRROR: 'mirror', O: 'offset', OFFSET: 'offset',
      CN: 'corner', TR: 'trim', F: 'fillet', DIV: 'divide', DI: 'measure', AREA: 'area', ESC: 'select',
      CH: 'chamfer', CHAMFER: 'chamfer', SC: 'scale', SCALE: 'scale', AR: 'array', ARRAY: 'array',
      BR: 'break', BREAK: 'break', PO: 'point', POINT: 'point',
      RD: 'dimr', DIMR: 'dimr', DD: 'dimd', DIMD: 'dimd'
    };
    if (aliasMap[up]) {
      if (up === 'XL') r().xlineMode = 'through';
      const targetTool = aliasMap[up];
      if (['move', 'copy', 'rotate', 'mirror', 'offset', 'scale', 'array'].includes(targetTool)) startTransformTool(targetTool);
      else setTool(targetTool);
      return;
    }
    if (up === 'Z') { zoomExtentsView(); return; }
    if (up === 'H') { r().xlineMode = 'h'; setTool('xline'); logCmd('水平無限補助線モード (H)'); return; }
    if (up === 'V') { r().xlineMode = 'v'; setTool('xline'); logCmd('垂直無限補助線モード (V)'); return; }

    const numVal = parseFloat(raw);
    if (!isNaN(numVal)) {
      if (s().tool === 'xline') { r().xlineMode = 'angle'; r().xlineAngle = numVal; logCmd(`角度 ${numVal}° の無限補助線モード`); return; }
      if (s().tool === 'offset') { r().offsetDist = Math.abs(numVal); logCmd(`複線/オフセット距離 = ${r().offsetDist}mm`); return; }
      if (s().tool === 'fillet') { r().filletRadius = Math.max(0.5, Math.abs(numVal)); logCmd(`フィレット半径 R = ${r().filletRadius}mm`); return; }
      if (s().tool === 'chamfer') { r().chamferDist = Math.max(0.5, Math.abs(numVal)); logCmd(`面取り量 C = ${r().chamferDist}mm`); return; }
      if (s().tool === 'scale' && r().draftPoints.length === 1) { applyScaleFactor(r().draftPoints[0], numVal); r().draftPoints = []; setTool('select'); return; }
      if (s().tool === 'polygon') { r().polygonSides = Math.max(3, Math.round(numVal)); logCmd(`正${r().polygonSides}角形に設定`); return; }
      if (s().tool === 'divide') { r().divideCount = Math.max(2, Math.round(numVal)); logCmd(`${r().divideCount}等分に設定`); return; }
      if (s().tool === 'rotate' && r().draftPoints.length === 1) {
        const rad = numVal * Math.PI / 180;
        const c = r().draftPoints[0];
        handlePointInput(c.x + Math.cos(rad) * 10, c.y + Math.sin(rad) * 10);
        return;
      }
      if (r().draftPoints.length > 0) {
        const base = r().draftPoints[r().draftPoints.length - 1];
        const dx = r().pointer.snapWx - base.x;
        const dy = r().pointer.snapWy - base.y;
        const len = Math.hypot(dx, dy);
        const ux = len > 1e-6 ? dx / len : 1;
        const uy = len > 1e-6 ? dy / len : 0;
        handlePointInput(base.x + ux * numVal, base.y + uy * numVal);
        return;
      }
    }

    if (raw.startsWith('@') && raw.includes(',')) {
      const parts = raw.slice(1).split(',').map(Number);
      if (!isNaN(parts[0]) && !isNaN(parts[1])) {
        const base = r().draftPoints.length > 0 ? r().draftPoints[r().draftPoints.length - 1] : { x: r().pointer.snapWx, y: r().pointer.snapWy };
        handlePointInput(base.x + parts[0], base.y + parts[1]);
        return;
      }
    }

    if (raw.includes(',')) {
      const parts = raw.split(',').map(Number);
      if (!isNaN(parts[0]) && !isNaN(parts[1])) {
        handlePointInput(parts[0], parts[1]);
        return;
      }
    }

    logCmd('コマンドを実行できませんでした');
  });

  const inlineTextInput = document.getElementById('inlineTextInput');
  if (inlineTextInput) {
    inlineTextInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); confirmInlineTextPrompt(); }
      else if (e.key === 'Escape') { cancelInlineTextPrompt(); }
    });
  }
  document.getElementById('btnConfirmTextPrompt')?.addEventListener('click', confirmInlineTextPrompt);
  document.getElementById('btnCancelTextPrompt')?.addEventListener('click', cancelInlineTextPrompt);

  window.addEventListener('keydown', e => {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
      if (e.key === 'Escape') { document.activeElement.blur(); setTool('select'); }
      return;
    }
    if (e.code === 'Space') { r().spacePressed = true; canvas.style.cursor = 'grab'; e.preventDefault(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
      e.preventDefault();
      s().entities.forEach(ent => {
        const layer = s().layers.find(l => l.id === ent.layerId);
        if (!layer || (layer.visible && !layer.locked && !layer.frozen)) s().selectedIds.add(ent.id);
      });
      updatePropPanel();
      drawNow();
      return;
    }
    // Ctrl/Meta との組み合わせ（Ctrl+C=コピー、Ctrl+P=印刷など）は
    // ブラウザ標準の動作に任せ、1キーだけのツールショートカットは発動させない
    if (e.ctrlKey || e.metaKey) return;

    const key = e.key.toLowerCase();
    if (e.key === 'Escape') {
      if (r().draftPoints.length > 0) setTool(s().tool);
      else { setTool('select'); s().selectedIds.clear(); updatePropPanel(); drawNow(); }
    } else if (e.key === 'Enter') {
      if ((s().tool === 'polyline' || s().tool === 'spline') && r().draftPoints.length >= 2) {
        window.saveHistory();
        s().entities.push({ id: window.uid(), type: s().tool === 'spline' ? 'spline' : 'polyline', layerId: s().activeLayerId, points: [...r().draftPoints], closed: false, lineType: 'continuous', lineWidth: s().settings.defaultLineWidth });
        r().draftPoints = [];
        updateUndoRedoButtons();
        setTool('select');
      } else if (s().tool === 'hatch' && r().draftPoints.length >= 3) {
        // キャンバスにフォーカスがあるときも Enter で確定できるようにする
        // （コマンド入力欄フォーカス時と同じ処理）
        window.saveHistory();
        s().entities.push({ id: window.uid(), type: 'hatch', layerId: 'hatch', shape: 'poly', points: [...r().draftPoints], pattern: r().hatchPattern, spacing: r().hatchSpacing, opacity: 0.65 });
        r().draftPoints = [];
        updateUndoRedoButtons();
        setTool('select');
        logCmd('指定領域にハッチング（網掛け）を作成しました');
      } else if (s().tool === 'area' && r().draftPoints.length >= 3) {
        const info = g().calcPolygonAreaAndPerimeter(r().draftPoints, true);
        logCmd(`【計測面積】 面積 = ${info.area.toFixed(2)} mm² (${(info.area / 1e6).toFixed(6)} m²) | 周長 = ${info.perimeter.toFixed(2)} mm${info.centroid ? ` | 重心 = (${info.centroid.x.toFixed(2)}, ${info.centroid.y.toFixed(2)})` : ''}`);
        r().draftPoints = [];
        setTool('select');
      } else if (s().tool === 'line' && r().draftPoints.length > 0) {
        r().draftPoints = [];
        setTool('select');
      }
    } else if (e.key === 'F7') { e.preventDefault(); toggleSetting('grid', 'togGrid'); }
    else if (e.key === 'F8') { e.preventDefault(); toggleOrtho(); }
    else if (e.key === 'F9') { e.preventDefault(); toggleSetting('gridSnap', 'togSnapGrid'); }
    else if (e.key === 'Delete' || e.key === 'Backspace' || key === 'e') deleteSelectedEntities();
    else if (key === 'l') setTool('line');
    else if (key === 'p') setTool('polyline');
    else if (key === 'r') setTool('rect');
    else if (key === 'c') {
      if ((s().tool === 'polyline' || s().tool === 'spline') && r().draftPoints.length >= 3) {
        window.saveHistory();
        s().entities.push({ id: window.uid(), type: s().tool === 'spline' ? 'spline' : 'polyline', layerId: s().activeLayerId, points: [...r().draftPoints], closed: true, lineType: 'continuous', lineWidth: s().settings.defaultLineWidth });
        r().draftPoints = [];
        updateUndoRedoButtons();
        setTool('select');
      } else {
        setTool('circle');
      }
    }
    else if (key === 'a') setTool('arc');
    else if (key === 'd') setTool('dim');
    else if (key === 't') setTool('text');
    else if (key === 'm') startTransformTool('move');
    else if (key === 'o') startTransformTool('offset');
  });

  window.addEventListener('keyup', e => {
    if (e.code === 'Space') {
      r().spacePressed = false;
      canvas.style.cursor = s().tool === 'pan' ? 'grab' : (s().tool === 'select' ? 'default' : 'crosshair');
    }
  });

  function renderLayers() {
    const list = document.getElementById('layerList');
    list.innerHTML = '';
    s().layers.forEach(layer => {
      if (layer.frozen === undefined) layer.frozen = false;
      const div = document.createElement('div');
      div.className = 'layer-item' + (layer.id === s().activeLayerId ? ' active' : '');
      const nameStyle = layer.frozen
        ? 'color:#7dd3fc; opacity:0.75;'
        : (!layer.visible ? 'text-decoration:line-through; opacity:0.4;' : '');
      div.innerHTML = `
        <input type="color" class="layer-color" value="${layer.color}" title="レイヤー色変更">
        <span class="layer-name" style="${nameStyle}" title="ダブルクリックで名前変更">${layer.frozen ? '❄ ' : ''}${layer.name}</span>
        <span class="layer-toggle ${layer.visible ? '' : 'off'}" data-act="visible" title="表示/非表示">👁</span>
        <span class="layer-toggle ${layer.frozen ? '' : 'off'}" data-act="frozen" title="凍結/解凍（凍結中は非表示になり選択・編集・スナップ対象外）">❄</span>
        <span class="layer-toggle ${layer.locked ? '' : 'off'}" data-act="locked" title="ロック切替">🔒</span>
        <span class="layer-toggle off" data-act="del" title="レイヤー削除（図形は他のレイヤーへ移動）" style="font-size:10px;">✕</span>
      `;
      div.querySelector('.layer-color').addEventListener('input', e => { layer.color = e.target.value; drawNow(); });
      div.querySelectorAll('.layer-toggle').forEach(tgl => {
        tgl.addEventListener('click', e => {
          e.stopPropagation();
          const act = tgl.dataset.act;
          if (act === 'visible') { layer.visible = !layer.visible; renderLayers(); drawNow(); }
          else if (act === 'locked') { layer.locked = !layer.locked; renderLayers(); }
          else if (act === 'frozen') { layer.frozen = !layer.frozen; renderLayers(); drawNow(); logCmd(`レイヤー「${layer.name}」を${layer.frozen ? '凍結' : '解凍'}しました`); }
          else if (act === 'del') deleteLayer(layer);
        });
      });
      div.querySelector('.layer-name').addEventListener('dblclick', e => {
        e.stopPropagation();
        const name = prompt('レイヤー名を変更:', layer.name);
        if (name && name.trim() && name.trim() !== layer.name) {
          window.saveHistory();
          layer.name = name.trim();
          renderLayers();
          logCmd(`レイヤー名を「${layer.name}」に変更しました`);
        }
      });
      div.addEventListener('click', () => { s().activeLayerId = layer.id; renderLayers(); });
      list.appendChild(div);
      // PDF下絵のあるレイヤーには「拾うレベル」のバーを出す
      const unds = s().entities.filter(e => e.type === 'underlay' && e.layerId === layer.id);
      if (unds.length) {
        const lv0 = unds[0].level === undefined ? 100 : unds[0].level;
        const row = document.createElement('div');
        row.className = 'layer-item';
        row.style.paddingLeft = '24px';
        row.innerHTML = `<span style="font-size:11px;">拾うレベル</span><input type="range" min="0" max="100" step="1" value="${lv0}" style="flex:1;"><span style="font-size:11px;min-width:26px;text-align:right;">${lv0}</span>`;
        const slider = row.querySelector('input');
        const val = row.querySelector('span:last-child');
        slider.addEventListener('input', () => {
          const v = parseInt(slider.value, 10);
          unds.forEach(e => { e.level = v; });
          val.textContent = v;
          drawNow();
        });
        list.appendChild(row);
      }
    });
  }

  function deleteLayer(layer) {
    if (s().layers.length <= 1) { showToast('最後のレイヤーは削除できません'); return; }
    const target = s().layers.find(l => l.id !== layer.id);
    if (!confirm(`レイヤー「${layer.name}」を削除しますか？\n所属する図形は「${target.name}」へ移動します。`)) return;
    window.saveHistory();
    // 下絵（underlay）はレイヤーと一緒に削除する（他の図形は移動）。
    // アクティブシートだけでなく全シートの図形を対象にする
    // （他シートの図形が消えたレイヤーを参照したまま残らないように）
    (s().sheets || []).forEach(sh => {
      const ents = (sh.id === s().activeSheetId) ? s().entities : sh.entities;
      if (!ents) return;
      const kept = ents.filter(ent => !(ent.layerId === layer.id && ent.type === 'underlay'));
      kept.forEach(ent => { if (ent.layerId === layer.id) ent.layerId = target.id; });
      if (sh.id === s().activeSheetId) s().entities = kept; else sh.entities = kept;
    });
    if (window.__syncSheet) window.__syncSheet();
    s().layers = s().layers.filter(l => l.id !== layer.id);
    if (s().activeLayerId === layer.id) s().activeLayerId = target.id;
    renderLayers();
    updatePropPanel();
    updateUndoRedoButtons();
    drawNow();
    logCmd(`レイヤー「${layer.name}」を削除しました（図形は「${target.name}」へ移動）`);
  }

  document.getElementById('btnAddLayer').addEventListener('click', () => {
    const name = prompt('新規レイヤー名:', `レイヤー ${s().layers.length}`);
    if (!name) return;
    // レイヤーの追加もUndoで戻せるよう履歴に積む
    window.saveHistory();
    const colors = ['#f59e0b', '#a855f7', '#ec4899', '#14b8a6'];
    const id = 'layer_' + Date.now();
    s().layers.push({ id, name, color: colors[s().layers.length % colors.length], visible: true, locked: false, frozen: false, lineWidth: 0.25 });
    s().activeLayerId = id;
    renderLayers();
    updateUndoRedoButtons();
  });

  function updatePropPanel() {
    const panel = document.getElementById('propPanel');
    document.getElementById('selCount').textContent = `${s().selectedIds.size} 選択`;

    if (s().selectedIds.size === 0) {
      panel.innerHTML = `<div style="color:var(--text-muted); text-align:center; padding:16px 0;">図形を選択すると座標・太さ・線種・寸法方向・引出先端・面積を編集できます</div>`;
      return;
    }

    if (s().selectedIds.size > 1) {
      let totalArea = 0;
      let areaCount = 0;
      s().selectedIds.forEach(id => {
        const e = s().entities.find(x => x.id === id);
        const ai = e && g().getEntityAreaInfo(e);
        if (ai) { totalArea += ai.area; areaCount++; }
      });
      panel.innerHTML = `
        <div style="color:var(--text-main); margin-bottom:8px;">${s().selectedIds.size} 個の図形を選択中</div>
        ${areaCount > 0 ? `<div class="prop-row"><label>合計面積</label><input type="text" value="${totalArea.toFixed(2)} mm²" disabled></div>` : ''}
        <div class="prop-row"><label>一括線幅</label>
          <select id="bulkLineWidth">
            <option value="">変更...</option>
            <option value="0.13">0.13 mm</option><option value="0.18">0.18 mm</option>
            <option value="0.25">0.25 mm</option><option value="0.35">0.35 mm</option>
            <option value="0.50">0.50 mm</option><option value="0.70">0.70 mm</option>
          </select>
        </div>
        <div class="prop-row"><label>一括レイヤー</label>
          <select id="bulkLayer"><option value="">変更...</option>${s().layers.map(l => `<option value="${l.id}">${l.name}</option>`).join('')}</select>
        </div>
        <div class="prop-actions">
          <button class="btn" id="btnBulkDel">選択を一括削除</button>
        </div>
      `;
      panel.querySelector('#bulkLineWidth')?.addEventListener('change', e => {
        if (!e.target.value) return;
        window.saveHistory();
        s().selectedIds.forEach(id => { const x = s().entities.find(i => i.id === id); if (x) x.lineWidth = parseFloat(e.target.value); });
        updateUndoRedoButtons();
        drawNow();
      });
      panel.querySelector('#bulkLayer')?.addEventListener('change', e => {
        if (!e.target.value) return;
        window.saveHistory();
        s().selectedIds.forEach(id => { const x = s().entities.find(i => i.id === id); if (x) x.layerId = e.target.value; });
        updateUndoRedoButtons();
        drawNow();
      });
      panel.querySelector('#btnBulkDel')?.addEventListener('click', () => deleteSelectedEntities());
      return;
    }

    const id = [...s().selectedIds][0];
    const ent = s().entities.find(e => e.id === id);
    if (!ent) return;

    const areaInfo = g().getEntityAreaInfo(ent);
    const curLw = ent.lineWidth || 0.25;

    let html = `
      <div class="prop-row"><label>種類</label><input type="text" value="${ent.type.toUpperCase()}" disabled></div>
      <div class="prop-row"><label>レイヤー</label>
        <select id="propLayer">${s().layers.map(l => `<option value="${l.id}" ${l.id === ent.layerId ? 'selected' : ''}>${l.name}</option>`).join('')}</select>
      </div>
      <div class="prop-row"><label>線種</label>
        <select id="propLineType">
          <option value="continuous" ${ent.lineType === 'continuous' ? 'selected' : ''}>実線 (Continuous)</option>
          <option value="dashed" ${ent.lineType === 'dashed' ? 'selected' : ''}>破線 (Dashed)</option>
          <option value="center" ${ent.lineType === 'center' ? 'selected' : ''}>一点鎖線 (Center)</option>
        </select>
      </div>
      <div class="prop-row"><label>線の太さ</label>
        <select id="propLineWidth">
          ${[0.13, 0.18, 0.25, 0.35, 0.50, 0.70, 1.00].map(w => `<option value="${w}" ${Math.abs(curLw - w) < 0.01 ? 'selected' : ''}>${w.toFixed(2)} mm</option>`).join('')}
        </select>
      </div>
    `;

    if (areaInfo) {
      html += `
        <div class="prop-row"><label>面積</label><input type="text" value="${areaInfo.area.toFixed(2)} mm²" disabled></div>
        <div class="prop-row"><label>周長</label><input type="text" value="${areaInfo.perimeter.toFixed(2)} mm" disabled></div>
        ${areaInfo.centroid ? `<div class="prop-row"><label>重心</label><input type="text" value="X ${areaInfo.centroid.x.toFixed(2)} / Y ${areaInfo.centroid.y.toFixed(2)}" disabled></div>` : ''}
      `;
    }

    if (ent.type === 'line') {
      const ang = Math.atan2(ent.y2 - ent.y1, ent.x2 - ent.x1) * 180 / Math.PI;
      html += `
        <div class="prop-row"><label>始点 X</label><input type="number" step="any" data-k="x1" value="${ent.x1.toFixed(2)}"></div>
        <div class="prop-row"><label>始点 Y</label><input type="number" step="any" data-k="y1" value="${ent.y1.toFixed(2)}"></div>
        <div class="prop-row"><label>終点 X</label><input type="number" step="any" data-k="x2" value="${ent.x2.toFixed(2)}"></div>
        <div class="prop-row"><label>終点 Y</label><input type="number" step="any" data-k="y2" value="${ent.y2.toFixed(2)}"></div>
        <div class="prop-row"><label>長さ / 角度</label><input type="text" value="${g().dist(ent.x1, ent.y1, ent.x2, ent.y2).toFixed(2)}mm / ${ang.toFixed(1)}°" disabled></div>
      `;
    } else if (ent.type === 'circle') {
      html += `
        <div class="prop-row"><label>中心 X</label><input type="number" step="any" data-k="cx" value="${ent.cx.toFixed(2)}"></div>
        <div class="prop-row"><label>中心 Y</label><input type="number" step="any" data-k="cy" value="${ent.cy.toFixed(2)}"></div>
        <div class="prop-row"><label>半径 R</label><input type="number" step="any" data-k="r" value="${ent.r.toFixed(2)}"></div>
        <div class="prop-row"><label>直径 Φ</label><input type="number" step="any" id="propDia" value="${(ent.r * 2).toFixed(2)}"></div>
      `;
    } else if (ent.type === 'rect') {
      html += `
        <div class="prop-row"><label>基準 X</label><input type="number" step="any" data-k="x" value="${ent.x.toFixed(2)}"></div>
        <div class="prop-row"><label>基準 Y</label><input type="number" step="any" data-k="y" value="${ent.y.toFixed(2)}"></div>
        <div class="prop-row"><label>幅 W</label><input type="number" step="any" data-k="w" value="${ent.w.toFixed(2)}"></div>
        <div class="prop-row"><label>高さ H</label><input type="number" step="any" data-k="h" value="${ent.h.toFixed(2)}"></div>
      `;
    } else if (ent.type === 'ellipse') {
      html += `
        <div class="prop-row"><label>中心 X</label><input type="number" step="any" data-k="cx" value="${ent.cx.toFixed(2)}"></div>
        <div class="prop-row"><label>中心 Y</label><input type="number" step="any" data-k="cy" value="${ent.cy.toFixed(2)}"></div>
        <div class="prop-row"><label>半径 X</label><input type="number" step="any" data-k="rx" value="${ent.rx.toFixed(2)}"></div>
        <div class="prop-row"><label>半径 Y</label><input type="number" step="any" data-k="ry" value="${ent.ry.toFixed(2)}"></div>
        <div class="prop-row"><label>直径 X / Y</label><input type="text" value="Φ${(ent.rx * 2).toFixed(2)} / Φ${(ent.ry * 2).toFixed(2)}" disabled></div>
        <div class="prop-row"><label>回転角 (度)</label><input type="number" step="any" id="propEllipseRot" value="${((ent.rotation || 0) * 180 / Math.PI).toFixed(1)}"></div>
      `;
    } else if (ent.type === 'spline') {
      html += `
        <div class="prop-row"><label>制御点数</label><input type="text" value="${(ent.points || []).length} 点" disabled></div>
        <div class="prop-row"><label>形状</label><button class="btn" id="btnSplineClosed" style="flex:1; justify-content:center;">${ent.closed ? '閉じている（開く）' : '開いている（閉じる）'}</button></div>
      `;
    } else if (ent.type === 'blockref') {
      html += `
        <div class="prop-row"><label>ブロック名</label><input type="text" value="${ent.name}" disabled></div>
        <div class="prop-row"><label>挿入点 X</label><input type="number" step="any" data-k="x" value="${ent.x.toFixed(2)}"></div>
        <div class="prop-row"><label>挿入点 Y</label><input type="number" step="any" data-k="y" value="${ent.y.toFixed(2)}"></div>
        <div class="prop-row"><label>倍率</label><input type="number" step="any" id="propBlockScale" value="${ent.scale || 1}"></div>
        <div class="prop-row"><label>回転角 (度)</label><input type="number" step="any" id="propBlockAngle" value="${((ent.angle || 0) * 180 / Math.PI).toFixed(1)}"></div>
        <div class="prop-row"><label>分解</label><button class="btn" id="btnPropExplode" style="flex:1; justify-content:center;">ブロックを分解</button></div>
      `;
    } else if (ent.type === 'dim') {
      html += `
        <div class="prop-row"><label>計測寸法</label><input type="text" value="${g().dist(ent.x1, ent.y1, ent.x2, ent.y2).toFixed(2)} mm" disabled></div>
        <div class="prop-row"><label>引出距離 (±)</label><input type="number" step="any" data-k="offset" value="${(ent.offset ?? 15).toFixed(1)}"></div>
        <div class="prop-row"><label>引出方向</label><button class="btn" id="btnFlipDimDir" style="flex:1; justify-content:center;">⇅ 反対側へ反転</button></div>
      `;
    } else if (ent.type === 'leader') {
      const aStyle = ent.arrowStyle || 'arrow';
      html += `
        <div class="prop-row"><label>先端形状</label>
          <select id="propArrowStyle">
            <option value="arrow" ${aStyle === 'arrow' ? 'selected' : ''}>塗りつぶし矢印 (▲)</option>
            <option value="open" ${aStyle === 'open' ? 'selected' : ''}>開き矢印 (&gt;)</option>
            <option value="dot" ${aStyle === 'dot' ? 'selected' : ''}>黒丸 (●)</option>
            <option value="slash" ${aStyle === 'slash' ? 'selected' : ''}>斜線 (／)</option>
            <option value="none" ${aStyle === 'none' ? 'selected' : ''}>先端なし</option>
          </select>
        </div>
        <div class="prop-row"><label>注記文字列</label><input type="text" id="propText" value="${ent.text || ''}"></div>
        <div class="prop-row"><label>文字高さ</label><input type="number" step="any" data-k="height" value="${ent.height || 8}"></div>
      `;
    } else if (ent.type === 'hatch') {
      const pat = ent.pattern || 'diag45';
      html += `
        <div class="prop-row"><label>パターン</label>
          <select id="propHatchPattern">
            <option value="diag45" ${pat === 'diag45' ? 'selected' : ''}>斜線 (45°)</option>
            <option value="cross" ${pat === 'cross' ? 'selected' : ''}>クロス網掛け</option>
            <option value="horiz" ${pat === 'horiz' ? 'selected' : ''}>水平ハッチ</option>
            <option value="vert" ${pat === 'vert' ? 'selected' : ''}>垂直ハッチ</option>
            <option value="dots" ${pat === 'dots' ? 'selected' : ''}>ドット網点</option>
            <option value="solid" ${pat === 'solid' ? 'selected' : ''}>ソリッド塗りつぶし</option>
          </select>
        </div>
        <div class="prop-row"><label>間隔 (mm)</label><input type="number" step="any" data-k="spacing" value="${ent.spacing || 4}"></div>
      `;
    } else if (ent.type === 'text') {
      html += `
        <div class="prop-row"><label>文字列</label><input type="text" id="propText" value="${ent.text || ''}"></div>
        <div class="prop-row"><label>X 座標</label><input type="number" step="any" data-k="x" value="${ent.x.toFixed(2)}"></div>
        <div class="prop-row"><label>Y 座標</label><input type="number" step="any" data-k="y" value="${ent.y.toFixed(2)}"></div>
        <div class="prop-row"><label>文字高さ</label><input type="number" step="any" data-k="height" value="${ent.height || 10}"></div>
        <div class="prop-row"><label>回転角 (度)</label><input type="number" step="any" id="propTextRot" value="${((ent.rotation || 0) * 180 / Math.PI).toFixed(1)}"></div>
      `;
    }

    html += `
      <div class="prop-actions">
        ${(['rect', 'circle', 'polyline', 'ellipse'].includes(ent.type) || (ent.type === 'spline' && ent.closed)) ? '<button class="btn" id="btnPropHatch">網掛け/塗潰</button>' : ''}
        <button class="btn" id="btnPropDup">複製</button>
        <button class="btn" id="btnPropDel">削除</button>
      </div>
    `;
    panel.innerHTML = html;

    panel.querySelector('#propLayer')?.addEventListener('change', e => { window.saveHistory(); ent.layerId = e.target.value; updateUndoRedoButtons(); drawNow(); });
    panel.querySelector('#propLineType')?.addEventListener('change', e => { window.saveHistory(); ent.lineType = e.target.value; updateUndoRedoButtons(); drawNow(); });
    panel.querySelector('#propLineWidth')?.addEventListener('change', e => { window.saveHistory(); ent.lineWidth = parseFloat(e.target.value); updateUndoRedoButtons(); drawNow(); });
    panel.querySelector('#propDia')?.addEventListener('change', e => { window.saveHistory(); ent.r = Math.max(0.1, parseFloat(e.target.value) / 2); updatePropPanel(); updateUndoRedoButtons(); drawNow(); });
    panel.querySelector('#propText')?.addEventListener('change', e => { window.saveHistory(); ent.text = e.target.value; updateUndoRedoButtons(); drawNow(); });
    panel.querySelector('#propTextRot')?.addEventListener('change', e => {
      const deg = parseFloat(e.target.value);
      if (!isNaN(deg)) { window.saveHistory(); ent.rotation = deg * Math.PI / 180; updatePropPanel(); updateUndoRedoButtons(); drawNow(); }
    });
    panel.querySelector('#propArrowStyle')?.addEventListener('change', e => { window.saveHistory(); ent.arrowStyle = e.target.value; updateUndoRedoButtons(); drawNow(); });
    panel.querySelector('#propHatchPattern')?.addEventListener('change', e => { window.saveHistory(); ent.pattern = e.target.value; updateUndoRedoButtons(); drawNow(); });
    panel.querySelector('#btnFlipDimDir')?.addEventListener('click', () => {
      window.saveHistory();
      ent.offset = -(ent.offset ?? 15);
      updatePropPanel();
      updateUndoRedoButtons();
      drawNow();
      logCmd('寸法線の引出方向を反転しました');
    });
    panel.querySelector('#propEllipseRot')?.addEventListener('change', e => {
      const deg = parseFloat(e.target.value);
      if (!isNaN(deg)) { window.saveHistory(); ent.rotation = deg * Math.PI / 180; updatePropPanel(); updateUndoRedoButtons(); drawNow(); }
    });
    panel.querySelector('#propBlockScale')?.addEventListener('change', e => {
      const v = parseFloat(e.target.value);
      if (!isNaN(v) && v !== 0) { window.saveHistory(); ent.scale = v; updatePropPanel(); updateUndoRedoButtons(); drawNow(); }
    });
    panel.querySelector('#propBlockAngle')?.addEventListener('change', e => {
      const v = parseFloat(e.target.value);
      if (!isNaN(v)) { window.saveHistory(); ent.angle = v * Math.PI / 180; updatePropPanel(); updateUndoRedoButtons(); drawNow(); }
    });
    panel.querySelector('#btnPropExplode')?.addEventListener('click', () => explodeSelectedBlocks());
    panel.querySelector('#btnSplineClosed')?.addEventListener('click', () => {
      window.saveHistory();
      ent.closed = !ent.closed;
      updatePropPanel();
      updateUndoRedoButtons();
      drawNow();
    });
    panel.querySelector('#btnPropHatch')?.addEventListener('click', () => createHatchFromSelection());
    panel.querySelector('#btnPropDup')?.addEventListener('click', () => {
      window.saveHistory();
      const dup = g().transformEntity(ent, (x, y) => ({ x: x + 10, y: y - 10 }));
      dup.id = window.uid();
      s().entities.push(dup);
      s().selectedIds.clear();
      s().selectedIds.add(dup.id);
      updatePropPanel();
      updateUndoRedoButtons();
      drawNow();
    });
    panel.querySelector('#btnPropDel')?.addEventListener('click', () => deleteSelectedEntities());
    panel.querySelectorAll('input[data-k]').forEach(inp => {
      inp.addEventListener('change', e => {
        const val = parseFloat(e.target.value);
        if (!isNaN(val)) { window.saveHistory(); ent[inp.dataset.k] = val; updatePropPanel(); updateUndoRedoButtons(); drawNow(); }
      });
    });
  }

  function toggleSetting(key, btnId) {
    s().settings[key] = !s().settings[key];
    const btn = document.getElementById(btnId);
    if (!btn) return;
    if (key === 'gridSnap') btn.classList.toggle('snap-on', s().settings[key]);
    else if (key === 'jwMode') {
      btn.classList.toggle('jw-on', s().settings[key]);
      showToast(`クロック式マウス操作: ${s().settings.jwMode ? 'ON' : 'OFF'}`);
    } else {
      btn.classList.toggle('on', s().settings[key]);
    }
    drawNow();
  }

  function toggleOrtho() {
    s().settings.ortho = !s().settings.ortho;
    const btn = document.getElementById('togOrthoBtn');
    if (btn) btn.classList.toggle('on', s().settings.ortho);
    drawNow();
  }

  function toggleOsnapType(typeKey, btnId) {
    s().settings.osnapTypes[typeKey] = !s().settings.osnapTypes[typeKey];
    const btn = document.getElementById(btnId);
    if (btn) btn.classList.toggle('snap-on', s().settings.osnapTypes[typeKey]);
    drawNow();
  }

  document.getElementById('togJwMode')?.addEventListener('click', () => toggleSetting('jwMode', 'togJwMode'));
  document.getElementById('togGrid')?.addEventListener('click', () => toggleSetting('grid', 'togGrid'));
  document.getElementById('togSnapGrid')?.addEventListener('click', () => toggleSetting('gridSnap', 'togSnapGrid'));
  document.getElementById('togOrthoBtn')?.addEventListener('click', toggleOrtho);
  document.getElementById('snapEndpoint')?.addEventListener('click', () => toggleOsnapType('endpoint', 'snapEndpoint'));
  document.getElementById('snapMidpoint')?.addEventListener('click', () => toggleOsnapType('midpoint', 'snapMidpoint'));
  document.getElementById('snapCenter')?.addEventListener('click', () => toggleOsnapType('center', 'snapCenter'));
  document.getElementById('snapIntersection')?.addEventListener('click', () => toggleOsnapType('intersection', 'snapIntersection'));

  document.getElementById('gridStepSelect').addEventListener('change', e => {
    s().settings.gridStep = Number(e.target.value);
    document.getElementById('gridInfoHud').textContent = s().settings.gridStep > 0 ? `グリッド: ${s().settings.gridStep}mm` : 'グリッド: 自動';
    drawNow();
  });
  document.getElementById('defaultLineWidth').addEventListener('change', e => { s().settings.defaultLineWidth = parseFloat(e.target.value); });
  document.getElementById('defaultArrowStyle').addEventListener('change', e => { s().settings.defaultArrowStyle = e.target.value; });
  document.getElementById('dimTextHeight')?.addEventListener('change', e => { s().settings.dimTextHeight = parseFloat(e.target.value); drawNow(); });
  document.getElementById('dimArrowLen')?.addEventListener('change', e => { s().settings.dimArrowLen = parseFloat(e.target.value); drawNow(); });

  document.getElementById('btnMultiSelectMode').addEventListener('click', e => {
    s().settings.multiSelectLock = !s().settings.multiSelectLock;
    e.target.textContent = `連続選択: ${s().settings.multiSelectLock ? 'ON' : 'OFF'}`;
    e.target.classList.toggle('active-toggle', s().settings.multiSelectLock);
  });

  document.querySelectorAll('.tool-btn[data-tool]').forEach(btn => btn.addEventListener('click', () => {
    const t = btn.dataset.tool;
    if (['move', 'copy', 'rotate', 'mirror', 'offset', 'scale', 'array', 'snapmove'].includes(t)) startTransformTool(t);
    else setTool(t);
  }));
  document.getElementById('btnDeleteSelectedTool')?.addEventListener('click', deleteSelectedEntities);

  document.querySelectorAll('.chip-btn[data-cmd]').forEach(btn => {
    btn.addEventListener('click', () => {
      const cmd = btn.dataset.cmd;
      if (cmd === 'H') { r().xlineMode = 'h'; setTool('xline'); }
      else if (cmd === 'V') { r().xlineMode = 'v'; setTool('xline'); }
      else if (cmd === 'XL') { r().xlineMode = 'through'; setTool('xline'); }
      else if (cmd === 'BLOCK') defineBlockFromSelection();
      else if (cmd === 'INSERT') startInsertBlock();
      else if (cmd === 'XP') explodeSelectedBlocks();
      else {
        const map = { CL: 'centerline', DIM: 'dim', LD: 'leader', HATCH: 'hatch', CN: 'corner', TR: 'trim', F: 'fillet', O: 'offset', AREA: 'area', CH: 'chamfer', SC: 'scale', AR: 'array', BR: 'break', RD: 'dimr', DD: 'dimd', PO: 'point' };
        if (map[cmd]) {
          if (cmd === 'SC' || cmd === 'AR') startTransformTool(map[cmd]);
          else setTool(map[cmd]);
        }
      }
    });
  });

  /* ===== 最近使ったファイル（localStorageに名前・日時・要素数を記録） ===== */
  const RECENT_KEY = 'selene_2d_recent_files';
  function recordRecentFile(name, count) {
    try {
      const list = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      const filtered = list.filter(x => x.name !== name);
      filtered.unshift({ name, date: new Date().toLocaleString('ja-JP'), count });
      localStorage.setItem(RECENT_KEY, JSON.stringify(filtered.slice(0, 10)));
    } catch (_) {}
  }
  function openRecentModal() {
    const modal = document.getElementById('recentModal');
    const listEl = document.getElementById('recentList');
    let list = [];
    try { list = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); } catch (_) {}
    if (list.length === 0) {
      listEl.innerHTML = '<div style="color:var(--text-muted); text-align:center; padding:14px 0;">まだ記録がありません。ファイル読み込むとここに履歴が残ります。</div>';
    } else {
      listEl.innerHTML = list.map((x, i) => `
        <div style="display:flex; align-items:center; gap:8px; padding:6px 4px; border-bottom:1px solid var(--border);">
          <span style="flex:1; font-size:12px;">${x.name}</span>
          <span style="font-size:11px; color:var(--text-muted);">${x.date} / ${x.count}要素</span>
          <button class="btn" data-recent-open="${i}">読込</button>
        </div>`).join('');
      listEl.querySelectorAll('[data-recent-open]').forEach(btn => {
        btn.addEventListener('click', () => {
          modal.style.display = 'none';
          document.getElementById('fileInput').click();
        });
      });
    }
    modal.style.display = 'flex';
  }
  document.getElementById('btnRecentFiles')?.addEventListener('click', openRecentModal);
  document.getElementById('btnCloseRecent')?.addEventListener('click', () => { document.getElementById('recentModal').style.display = 'none'; });
  document.getElementById('btnCloseRecentBottom')?.addEventListener('click', () => { document.getElementById('recentModal').style.display = 'none'; });

  /* ===== 図面比較（JSON同士を要素単位で照合し、追加分を選択） ===== */
  function entitySignature(ent) {
    const c = { ...ent };
    delete c.id;
    const sorted = {};
    Object.keys(c).sort().forEach(k => {
      let v = c[k];
      if (typeof v === 'number') v = Math.round(v * 1000) / 1000;
      else if (Array.isArray(v)) v = v.map(p => (p && typeof p === 'object' && 'x' in p) ? { x: Math.round(p.x * 1000) / 1000, y: Math.round(p.y * 1000) / 1000 } : p);
      sorted[k] = v;
    });
    return JSON.stringify(sorted);
  }
  function compareDrawing(file) {
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const parsed = JSON.parse(String(ev.target.result || ''));
        const other = parsed.entities || [];
        const curMap = new Map(), othMap = new Map();
        s().entities.forEach(e => { const k = entitySignature(e); curMap.set(k, (curMap.get(k) || 0) + 1); });
        other.forEach(e => { const k = entitySignature(e); othMap.set(k, (othMap.get(k) || 0) + 1); });
        let same = 0;
        othMap.forEach((cnt, k) => { same += Math.min(cnt, curMap.get(k) || 0); });
        const added = s().entities.length - same;
        const removed = other.length - same;
        const pool = new Map(othMap);
        s().selectedIds.clear();
        s().entities.forEach(e => {
          const k = entitySignature(e);
          const left = pool.get(k) || 0;
          if (left > 0) pool.set(k, left - 1);
          else s().selectedIds.add(e.id);
        });
        updatePropPanel();
        drawNow();
        logCmd(`【図面比較】 ${file.name}: 同一 ${same} 件 / 追加（現在のみ） ${added} 件 / 削除（比較先のみ） ${removed} 件（追加分を選択しました）`);
      } catch (err) {
        alert('比較ファイルの読み込みに失敗しました: ' + err.message);
      }
    };
    reader.readAsText(file, 'utf-8');
  }
  document.getElementById('btnCompare')?.addEventListener('click', () => document.getElementById('compareFileInput').click());
  document.getElementById('compareFileInput')?.addEventListener('change', e => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) compareDrawing(file);
  });

  document.getElementById('btnClearXlines').addEventListener('click', () => {
    const before = s().entities.length;
    window.saveHistory();
    s().entities = s().entities.filter(e => e.type !== 'xline');
    const removed = before - s().entities.length;
    s().selectedIds.clear();
    updatePropPanel();
    updateUndoRedoButtons();
    drawNow();
    logCmd(`無限補助線を ${removed} 本削除しました`);
  });

  document.getElementById('btnNew').addEventListener('click', () => {
    if (confirm('現在の図面をクリアして新規作成しますか？')) {
      window.saveHistory(); s().entities = []; s().selectedIds.clear(); updatePropPanel(); updateUndoRedoButtons(); resetOriginView();
      logCmd('新規図面を作成しました');
    }
  });
  document.getElementById('btnUndo').addEventListener('click', undo);
  document.getElementById('btnRedo').addEventListener('click', redo);
  document.getElementById('btnZoomExtents').addEventListener('click', zoomExtentsView);
  document.getElementById('btnResetOrigin')?.addEventListener('click', resetOriginView);
  document.getElementById('btnSample').addEventListener('click', toggleSampleMenu);
  document.getElementById('nx2-sample-close')?.addEventListener('click', () => { document.getElementById('nx2-sample-menu').style.display = 'none'; });
  document.getElementById('btnLibrary')?.addEventListener('click', toggleLibraryPanel);
  document.getElementById('nx2-lib-close')?.addEventListener('click', () => { document.getElementById('nx2-lib-panel').style.display = 'none'; });
  document.getElementById('nx2-lib-disarm')?.addEventListener('click', nx2LibDisarm);

  document.getElementById('btnSaveJson').addEventListener('click', () => window.CADIO.exportJson());
  document.getElementById('btnSaveExchangeJson').addEventListener('click', () => {
    const res = window.CADIO.exportExchangeJson();
    if (res) {
      let msg = `共通交換JSON（Snow Moon CAD交換形式）を出力しました（${res.exported}要素）`;
      if (res.skipped > 0) msg += ` ※変換できない要素 ${res.skipped} 件は除外しました`;
      if (res.blockFailed > 0) msg += ` ※定義不明のブロック参照 ${res.blockFailed} 件は除外しました`;
      logCmd(msg);
    }
  });
  document.getElementById('btnSaveSeleneExchange')?.addEventListener('click', () => {
    const res = window.CADIO.exportSeleneExchangeJson();
    if (res) {
      let msg = `SELENE 3D連携JSON（selene-exchange）を出力しました（輪郭 ${res.exported} 件）`;
      if (res.skipped > 0) msg += ` ※輪郭にできない要素 ${res.skipped} 件は除外しました`;
      logCmd(msg);
    }
  });
  document.getElementById('btnOpenMulti').addEventListener('click', () => document.getElementById('fileInput').click());
  document.getElementById('fileInput').addEventListener('change', e => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    // 複数ファイル対応: 選択した全ファイルを1つずつ順番に取り込む
    // （JSONは図面を置換、それ以外の形式は既存の図面へ要素を追加する既存仕様どおり）
    let idx = 0;
    const importNext = () => {
      if (idx >= files.length) return;
      const file = files[idx++];
      window.CADIO.importAnyFile(file, (fname, count, note) => {
        renderLayers();
        updatePropPanel();
        updateUndoRedoButtons();
        if (count > 0) zoomExtentsView();
        else drawNow();
        logCmd(`読込完了: ${fname} (${count}要素取り込み) ${note}`);
        recordRecentFile(fname, count);
        importNext();
      });
    };
    importNext();
  });

  // 画像トレース（ベクター画像変換）Ver.20261202.2.09 で追加
  // 2.10: 取り込み前にプレビューで線の出方を確認しながら調整できる
  // モーダル方式に変更しました。スライダーを動かすと変換し直します。
  const traceModal = document.getElementById('traceModal');
  const traceOrigImg = document.getElementById('traceOrigImg');
  const traceSvgBox = document.getElementById('traceSvgBox');
  const traceCount = document.getElementById('traceCount');
  const traceBusy = document.getElementById('traceBusy');
  let traceFile = null;
  let traceSvg = '';
  let traceObjUrl = '';
  let traceTimer = null;

  function traceOptions() {
    const smooth = parseFloat(document.getElementById('traceSmooth').value);
    return {
      numberofcolors: parseInt(document.getElementById('traceColors').value, 10),
      pathomit: parseInt(document.getElementById('traceOmit').value, 10),
      blurradius: parseInt(document.getElementById('traceBlur').value, 10),
      ltres: smooth,
      qtres: smooth,
      blurdelta: 20
    };
  }
  function traceLabels() {
    document.getElementById('traceColorsVal').textContent = document.getElementById('traceColors').value + '色';
    document.getElementById('traceOmitVal').textContent = document.getElementById('traceOmit').value;
    document.getElementById('traceBlurVal').textContent = document.getElementById('traceBlur').value;
    document.getElementById('traceSmoothVal').textContent = document.getElementById('traceSmooth').value;
  }
  function runTracePreview() {
    if (!traceFile) return;
    traceBusy.style.display = '';
    window.CADIO.traceImageToSvg(traceFile, traceOptions(), (err, svgStr, pathCount) => {
      traceBusy.style.display = 'none';
      if (err) {
        traceSvg = '';
        traceCount.textContent = '※' + err.message;
        return;
      }
      traceSvg = svgStr;
      traceSvgBox.innerHTML = svgStr;
      traceCount.textContent = '約 ' + pathCount + ' 本';
    });
  }
  function scheduleTracePreview() {
    traceLabels();
    if (traceTimer) clearTimeout(traceTimer);
    traceTimer = setTimeout(runTracePreview, 250);
  }
  function closeTraceModal() {
    traceModal.style.display = 'none';
    if (traceObjUrl) { URL.revokeObjectURL(traceObjUrl); traceObjUrl = ''; }
    traceFile = null;
    traceSvg = '';
  }
  document.getElementById('btnImageTrace').addEventListener('click', () => document.getElementById('imageTraceInput').click());
  document.getElementById('imageTraceInput').addEventListener('change', e => {
    const file = (e.target.files || [])[0];
    e.target.value = '';
    if (!file) return;
    traceFile = file;
    traceObjUrl = URL.createObjectURL(file);
    traceOrigImg.src = traceObjUrl;
    traceSvgBox.innerHTML = '';
    traceCount.textContent = '―';
    traceLabels();
    traceModal.style.display = '';
    runTracePreview();
  });
  ['traceColors', 'traceOmit', 'traceBlur', 'traceSmooth'].forEach(id => {
    document.getElementById(id).addEventListener('input', scheduleTracePreview);
  });
  // トレースのレベル（プリセット）: 4つの調整をまとめて切り替える
  const TRACE_PRESETS = {
    coarse: { traceColors: 2, traceOmit: 40, traceBlur: 2, traceSmooth: 3 },
    std: { traceColors: 4, traceOmit: 20, traceBlur: 0, traceSmooth: 1.5 },
    fine: { traceColors: 8, traceOmit: 4, traceBlur: 0, traceSmooth: 0.5 }
  };
  document.querySelectorAll('[data-trace-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-trace-preset');
      const preset = TRACE_PRESETS[key];
      if (!preset) return;
      for (const id of Object.keys(preset)) document.getElementById(id).value = preset[id];
      const lvMap = { coarse: 0, std: 50, fine: 100 };
      const lvEl = document.getElementById('traceLevel');
      if (lvEl && lvMap[key] !== undefined) {
        lvEl.value = lvMap[key];
        document.getElementById('traceLevelVal').textContent = lvMap[key];
      }
      scheduleTracePreview();
    });
  });
  // 拾うレベル: 1本のバーで4つの調整をまとめて動かす
  // （左端=粗めプリセット、右端=細かめプリセット、その間を補間）
  const traceLevelEl = document.getElementById('traceLevel');
  if (traceLevelEl) {
    traceLevelEl.addEventListener('input', () => {
      const t = parseInt(traceLevelEl.value, 10) / 100;
      document.getElementById('traceLevelVal').textContent = traceLevelEl.value;
      document.getElementById('traceColors').value = Math.round(2 + 6 * t);
      document.getElementById('traceOmit').value = Math.round(40 - 36 * t);
      document.getElementById('traceBlur').value = Math.round(2 - 2 * t);
      document.getElementById('traceSmooth').value = (3 - 2.5 * t).toFixed(1);
      scheduleTracePreview();
    });
  }
  document.getElementById('btnCloseTrace').addEventListener('click', closeTraceModal);
  document.getElementById('btnTraceCancel').addEventListener('click', closeTraceModal);
  document.getElementById('btnTraceApply').addEventListener('click', () => {
    if (!traceFile || !traceSvg) {
      alert('まだ変換が終わっていないか、取り込める線がありません');
      return;
    }
    const fname = traceFile.name;
    window.CADIO.importTracedSvg(traceSvg, fname, (fn, count, note) => {
      closeTraceModal();
      renderLayers();
      updatePropPanel();
      updateUndoRedoButtons();
      if (count > 0) zoomExtentsView();
      else drawNow();
      logCmd(`画像トレース完了: ${fn} (${count}要素取り込み) ${note}`);
      recordRecentFile(fn, count);
    });
  });

  wrap.addEventListener('dragover', e => e.preventDefault());
  wrap.addEventListener('drop', e => {
    e.preventDefault();
    const file = e.dataTransfer?.files?.[0];
    if (!file) return;
    window.CADIO.importAnyFile(file, (fname, count, note) => {
      renderLayers();
      updatePropPanel();
      updateUndoRedoButtons();
      if (count > 0) zoomExtentsView();
      else drawNow();
      logCmd(`ドロップ読込: ${fname} (${count}要素) ${note}`);
      recordRecentFile(fname, count);
    });
  });

  // Print / PDF Dialog
  const printModal = document.getElementById('printModal');
  const printPreviewCanvas = document.getElementById('printPreviewCanvas');
  // 印刷設定をまとめて取得（白黒印刷ON時はカラー設定より優先してモノクロにする）
  function getPrintOptions() {
    const mono = document.getElementById('printMono').checked;
    return {
      paper: document.getElementById('printPaper').value,
      scaleMode: document.getElementById('printScale').value,
      customScale: document.getElementById('printCustomScaleVal').value,
      filterMode: document.getElementById('printFilterMode').value,
      colorMode: mono ? 'mono' : document.getElementById('printColorMode').value,
      frame: document.getElementById('printFrame').checked,
      titleBlock: document.getElementById('printTitleBlock').checked,
      docTitle: document.getElementById('printDocTitle').value,
      author: document.getElementById('printAuthor').value,
      lineBoost: document.getElementById('printLineBoost').checked,
      iso: document.getElementById('printIso').checked,
      isoHeight: document.getElementById('printIsoHeight').value
    };
  }
  function refreshPrintPreview() {
    const scaleMode = document.getElementById('printScale').value;
    document.getElementById('printCustomScaleRow').style.display = scaleMode === 'custom' ? 'flex' : 'none';
    // 白黒印刷ONの間はカラー設定セレクトを無効化（モノクロが優先されることを明示）
    document.getElementById('printColorMode').disabled = document.getElementById('printMono').checked;
    window.CADIO.renderPrintCanvas(printPreviewCanvas, getPrintOptions());
  }

  document.getElementById('btnPrintDialog').addEventListener('click', () => {
    printModal.style.display = 'flex';
    refreshPrintPreview();
  });
  document.getElementById('btnClosePrint').addEventListener('click', () => { printModal.style.display = 'none'; });
  ['printPaper', 'printScale', 'printCustomScaleVal', 'printFilterMode', 'printColorMode',
   'printMono', 'printFrame', 'printTitleBlock', 'printLineBoost', 'printIso', 'printIsoHeight'].forEach(id => {
    document.getElementById(id).addEventListener('change', refreshPrintPreview);
  });
  ['printDocTitle', 'printAuthor', 'printIsoHeight'].forEach(id => {
    document.getElementById(id).addEventListener('input', refreshPrintPreview);
  });

  document.getElementById('btnDownloadPrintPng').addEventListener('click', () => {
    const hiRes = document.createElement('canvas');
    hiRes.width = 2400;
    window.CADIO.renderPrintCanvas(hiRes, getPrintOptions());
    window.CADIO.exportPng(hiRes);
  });

  document.getElementById('btnExecutePrint').addEventListener('click', () => {
    const printOpts = getPrintOptions();
    const hiRes = document.createElement('canvas');
    hiRes.width = 2200;
    // forPrint: 斜め立体図は印刷実行時のみ描く（プレビュー・PNG保存には出さない）
    window.CADIO.renderPrintCanvas(hiRes, { ...printOpts, forPrint: true });
    // 用紙サイズ・向きを @page に反映する
    const pageSizeMap = { A4_L: 'A4 landscape', A4_P: 'A4 portrait', A3_L: 'A3 landscape', A3_P: 'A3 portrait', A2_L: 'A2 landscape' };
    let pageStyle = document.getElementById('printPageStyle');
    if (!pageStyle) {
      pageStyle = document.createElement('style');
      pageStyle.id = 'printPageStyle';
      document.head.appendChild(pageStyle);
    }
    pageStyle.textContent = `@page { size: ${pageSizeMap[printOpts.paper] || 'A4 landscape'}; margin: 0; }`;
    let area = document.getElementById('printAreaContainer');
    if (!area) {
      area = document.createElement('div');
      area.id = 'printAreaContainer';
      document.body.appendChild(area);
    }
    area.innerHTML = `<img src="${hiRes.toDataURL('image/png')}" style="width:100%;height:100%;object-fit:contain;">`;
    printModal.style.display = 'none';
    setTimeout(() => { window.print(); }, 150);
  });

  // 印刷が終わったら印刷用コンテナを空にする（大きな画像データを残さない）
  window.addEventListener('afterprint', () => {
    const area = document.getElementById('printAreaContainer');
    if (area) area.innerHTML = '';
  });

  // Help Modal
  const helpModal = document.getElementById('helpModal');
  document.getElementById('btnHelpDialog')?.addEventListener('click', () => { helpModal.style.display = 'flex'; });
  document.getElementById('btnCloseHelp')?.addEventListener('click', () => { helpModal.style.display = 'none'; });
  document.getElementById('btnCloseHelpBottom')?.addEventListener('click', () => { helpModal.style.display = 'none'; });

  document.getElementById('btnExportPng').addEventListener('click', () => window.CADIO.exportPng(canvas));
  document.getElementById('btnExportSvg').addEventListener('click', () => window.CADIO.exportSvg());
  document.getElementById('btnExportDxf').addEventListener('click', () => {
    window.CADIO.exportDxf();
    logCmd('汎用 DXF ファイルを出力しました');
  });

  // Dynamic responsive check for left toolbar columns (1 column vs 2 columns based on available height/width)
  function updateToolbarColumns() {
    const tb = document.getElementById('toolbar');
    if (!tb) return;
    const availH = tb.clientHeight || window.innerHeight - 160;
    const winW = window.innerWidth;
    const btnCount = tb.querySelectorAll('.tool-btn').length;
    const needed1ColHeight = btnCount * 32 + 24;
    tb.classList.remove('cols-1', 'cols-2');
    if (winW <= 768) {
      tb.classList.add('cols-1');
    } else if (availH >= needed1ColHeight) {
      tb.classList.add('cols-1');
    } else {
      tb.classList.add('cols-2');
    }
  }

  function resizeCanvas() {
    updateToolbarColumns();
    canvas.width = wrap.clientWidth || 800;
    canvas.height = wrap.clientHeight || 600;
    drawNow();
  }
  window.addEventListener('resize', resizeCanvas);

  renderLayers();
  updateToolbarColumns();
  canvas.width = wrap.clientWidth || 800;
  canvas.height = wrap.clientHeight || 600;
  loadFlangeSample();
  if (window.__clearHistory) window.__clearHistory();
  updateUndoRedoButtons();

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
  function nx2FitBox(minX, minY, maxX, maxY) {
    const w = canvas.clientWidth || 800, h = canvas.clientHeight || 600;
    const bw = Math.max(10, maxX - minX), bh = Math.max(10, maxY - minY);
    const sc = Math.max(0.02, Math.min(w / (bw * 1.12), h / (bh * 1.12)));
    s().view.scale = sc;
    s().view.panX = w / 2 - (minX + bw / 2) * sc;
    s().view.panY = h / 2 + (minY + bh / 2) * sc;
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
    if (window.__clearHistory) window.__clearHistory();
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

  /* ---------- 自動再生デモ：題材 ---------- */
  async function nx2Tour(session, pts, addFn) {
    for (const p of pts) {
      if (!await nx2DemoGoTo(p[0], p[1], session)) return false;
      const c = nx2DemoClientOf(p[0], p[1]);
      nx2DemoRipple(c.x, c.y);
      if (!await nx2DemoSleep(260, session)) return false;
    }
    addFn();
    drawNow();
    return true;
  }
  function nx2RectStep(x, y, w, h) {
    return {
      ui: async (sess) => {
        if (!await nx2DemoToolBtn('rect', sess)) return false;
        if (!await nx2DemoClick(x, y, sess)) return false;
        return nx2DemoClick(x + w, y + h, sess);
      },
      act: () => { nx2AddEnt(nx2EntRect(x, y, w, h)); }
    };
  }
  function nx2CircleStep(cx, cy, r) {
    return {
      ui: async (sess) => {
        if (!await nx2DemoToolBtn('circle', sess)) return false;
        if (!await nx2DemoClick(cx, cy, sess)) return false;
        return nx2DemoClick(cx + r, cy, sess);
      },
      act: () => { nx2AddEnt(nx2EntCircle(cx, cy, r)); }
    };
  }
  function nx2DimStep(x1, y1, x2, y2, ox, oy, offset) {
    return {
      ui: async (sess) => {
        if (!await nx2DemoToolBtn('dim', sess)) return false;
        if (!await nx2DemoClick(x1, y1, sess)) return false;
        if (!await nx2DemoClick(x2, y2, sess)) return false;
        return nx2DemoClick(ox, oy, sess);
      },
      act: () => { nx2AddEnt(nx2EntDim(x1, y1, x2, y2, offset)); }
    };
  }
  function nx2AddStep(pts, addFn) {
    return {
      ui: async (sess) => nx2Tour(sess, pts, addFn),
      act: () => { addFn(); }
    };
  }
  /* ---------- 裁断デモ用ヘルパー（2.35） ---------- */
  var nx2DemoG = {};
  function nx2DemoPatternLayers() {
    if (window.CADPattern) window.CADPattern.ensureLayers();
    if (window.CADCutting) window.CADCutting.ensureLayers();
  }
  function nx2DemoAddMany(ents) {
    if (!ents || !ents.length) return;
    window.saveHistory();
    ents.forEach(e => s().entities.push(e));
    updateUndoRedoButtons();
    drawNow();
  }
  function nx2DemoOutline(pts, key) {
    const ent = { id: window.uid(), type: 'polyline', layerId: '0', points: pts.map(p => ({ x: p[0], y: p[1] })), closed: true, lineType: 'continuous', lineWidth: 0.3 };
    nx2AddEnt(ent);
    if (key) nx2DemoG[key] = ent;
    return ent;
  }
  function nx2DemoSeamOf(ent, width) {
    nx2DemoPatternLayers();
    if (!ent || !window.CADPattern) return;
    const r = window.CADPattern.makeSeamAllowance(ent, { width: width || 10, side: 'out', corner: 'round' });
    if (r.ok) nx2AddEnt(r.entity);
  }
  function nx2DemoStitchOf(ent, width) {
    nx2DemoPatternLayers();
    if (!ent || !window.CADPattern) return;
    const r = window.CADPattern.makeStitchLine(ent, { width: width || 10 });
    if (r.ok) nx2AddEnt(r.entity);
  }
  function nx2DemoSymbolsA() {
    nx2DemoPatternLayers();
    const ent = nx2DemoG.a;
    if (!ent || !window.CADPattern) return;
    const n = window.CADPattern.makeNotch(ent, { x: 120, y: 0 }, { style: 'tri', size: 9 });
    if (n.ok) n.entities.forEach(e => nx2AddEnt(e));
    const g = window.CADPattern.makeGrainLine({ x: 120, y: 34 }, { x: 120, y: 238 }, { textHeight: 8 });
    if (g.ok) g.entities.forEach(e => nx2AddEnt(e));
    const l = window.CADPattern.makePartLabel({ x: 76, y: 126 }, 'ポケットA', 1, { height: 11 });
    if (l.ok) l.entities.forEach(e => nx2AddEnt(e));
  }
  function nx2DemoGrade() {
    nx2DemoPatternLayers();
    if (!nx2DemoG.g || !window.CADCutting) return;
    const r = window.CADCutting.gradeEntities([nx2DemoG.g], {
      mode: 'grow',
      sizes: [{ name: 'S', a: -24, b: -30 }, { name: 'L', a: 24, b: 30 }],
      basePoint: { x: 100, y: 0 }, gap: 40
    });
    if (r.ok) r.entities.forEach(e => nx2AddEnt(e));
  }
  function nx2DemoFabric() {
    nx2DemoPatternLayers();
    if (!window.CADCutting) return;
    const r = window.CADCutting.makeFabricBand({ x: 0, y: 0 }, 1100, 2000);
    if (r.ok) r.entities.forEach(e => nx2AddEnt(e));
  }
  function nx2DemoPack() {
    nx2DemoPatternLayers();
    const C = window.CADCutting;
    if (!C) return;
    const all = s().entities.slice();
    const band = all.find(e => C.isFabricEnt(e) && e.type === 'rect');
    if (!band) return;
    const parts = C.groupParts(all);
    const res = C.packParts(parts, { x: band.x, y: band.y, width: band.fabricWidth || band.h }, { gap: 10 });
    const placed = [];
    res.placements.forEach(p => placed.push(...p.entities));
    s().entities = all.filter(e => C.isFabricEnt(e)).concat(placed);
    s().selectedIds = new Set();
    drawNow();
  }
  function nx2DemoLoadHunting() {
    nx2DemoPatternLayers();
    if (!window.CADGarment) return;
    const p = window.CADGarment.PATTERNS.find(x => x.id === 'garment-hunting');
    if (p) nx2DemoAddMany(p.build());
  }
  function nx2DemoTiles() {
    nx2DemoPatternLayers();
    const C = window.CADCutting;
    if (!C) return;
    const ents = s().entities.filter(e => e.layerId !== 'dim');
    const b = C.bboxOfEntities(ents);
    if (!b) return;
    const T = C.computeTiles(b, { orient: 'portrait', overlap: 10 });
    const add = [];
    T.tiles.forEach(t => {
      add.push({ id: window.uid(), type: 'rect', layerId: 'dim', x: t.x0, y: t.y0, w: t.w, h: t.h, lineType: 'dashed', lineWidth: 0.18 });
      add.push(nx2EntText(t.x0 + 8, t.y0 + t.h - 22, 12, 'P' + (t.index + 1)));
    });
    nx2DemoAddMany(add);
  }
  const NX2_DEMO_SCRIPTS = [
    {
      fit: [-30, -45, 195, 125], id: 'flange-intro', title: '入門：フランジを描く',
      steps: [
        { cap: '自動再生デモです。四角・円・寸法だけで、フランジ（円盤の部品）を描きます', ui: async (s) => nx2DemoSleep(300, s), act: () => {} },
        Object.assign({ cap: '外形は160×100の四角です。「矩形」ツールを選んで、向かい合う2つの角をクリックします' }, nx2RectStep(0, 0, 160, 100)),
        Object.assign({ cap: '中心に直径60の円を描きます。「円」ツールで中心と半径をクリックします' }, nx2CircleStep(80, 50, 30)),
        Object.assign({ cap: 'ボルト穴を2つ描きます（直径12）' }, {
          ui: async (s) => {
            const a = nx2CircleStep(30, 25, 6); if (!await a.ui(s)) return false;
            const b = nx2CircleStep(130, 25, 6); return b.ui(s);
          },
          act: () => { nx2AddEnt(nx2EntCircle(30, 25, 6)); nx2AddEnt(nx2EntCircle(130, 25, 6)); }
        }),
        Object.assign({ cap: '上のボルト穴2つです' }, {
          ui: async (s) => {
            const a = nx2CircleStep(30, 75, 6); if (!await a.ui(s)) return false;
            const b = nx2CircleStep(130, 75, 6); return b.ui(s);
          },
          act: () => { nx2AddEnt(nx2EntCircle(30, 75, 6)); nx2AddEnt(nx2EntCircle(130, 75, 6)); }
        }),
        Object.assign({ cap: '中心線を引きます（赤い一点鎖線が中心線です）' }, nx2AddStep([[-10, 50], [170, 50], [80, -10], [80, 110]], () => {
          nx2AddEnt(nx2EntCenter(-10, 50, 170, 50));
          nx2AddEnt(nx2EntCenter(80, -10, 80, 110));
        })),
        Object.assign({ cap: '幅の寸法を入れます。「寸法」ツールで2点をクリックし、寸法線の位置をクリックします' }, nx2DimStep(0, 0, 160, 0, 80, -18, -18)),
        Object.assign({ cap: '高さの寸法を入れます' }, nx2DimStep(160, 0, 160, 100, 178, 50, -18)),
        { cap: '完成です。戻る／進むで見直したり、「ここから自分で作る」で続きを描いたりできます', ui: async (s) => { nx2FitView(); return nx2DemoSleep(300, s); }, act: () => { nx2FitView(); } }
      ]
    },
    {
      fit: [-30, -55, 155, 45], id: 'exam-shaft', title: '練習 機械1：段付き軸',
      steps: [
        { cap: '段付き軸を、寸法を読みながら描く練習です', ui: async (s) => nx2DemoSleep(300, s), act: () => {} },
        Object.assign({ cap: 'まず中心線を引きます' }, nx2AddStep([[-15, 0], [140, 0]], () => { nx2AddEnt(nx2EntCenter(-15, 0, 140, 0)); })),
        Object.assign({ cap: '1段目：直径40・長さ50です。正面から見ると、幅50・高さ40の四角になります' }, nx2RectStep(0, -20, 50, 40)),
        Object.assign({ cap: '2段目：直径28・長さ45です' }, nx2RectStep(50, -14, 45, 28)),
        Object.assign({ cap: '3段目：直径20・長さ30です。全長は125になります' }, nx2RectStep(95, -10, 30, 20)),
        Object.assign({ cap: '各段の長さの寸法を入れます' }, {
          ui: async (s) => {
            const a = nx2DimStep(0, -20, 50, -20, 25, -34, -14); if (!await a.ui(s)) return false;
            const b = nx2DimStep(50, -14, 95, -14, 72, -28, -14); if (!await b.ui(s)) return false;
            const c = nx2DimStep(95, -10, 125, -10, 110, -24, -14); return c.ui(s);
          },
          act: () => {
            nx2AddEnt(nx2EntDim(0, -20, 50, -20, -14));
            nx2AddEnt(nx2EntDim(50, -14, 95, -14, -14));
            nx2AddEnt(nx2EntDim(95, -10, 125, -10, -14));
          }
        }),
        Object.assign({ cap: '直径の寸法を入れます（40は1段目の高さ方向で測ります）' }, nx2DimStep(0, -20, 0, 20, -14, 0, 14)),
        { cap: '完成です。寸法から形を読み取る力が身につきます', ui: async (s) => { nx2FitView(); return nx2DemoSleep(300, s); }, act: () => { nx2FitView(); } }
      ]
    },
    {
      fit: [-30, -40, 155, 100], id: 'exam-bracket', title: '練習 機械2：L字ブラケット',
      steps: [
        { cap: '練習の2つ目、L字ブラケットです。輪郭は「連続線」で一筆書きします', ui: async (s) => nx2DemoSleep(300, s), act: () => {} },
        Object.assign({ cap: '輪郭を描きます。幅120・高さ80・板の厚さ20です' }, nx2AddStep([[0, 0], [120, 0], [120, 20], [20, 20], [20, 80], [0, 80], [0, 0]], () => {
          nx2AddEnt({ id: window.uid(), type: 'polyline', layerId: '0', points: [{ x: 0, y: 0 }, { x: 120, y: 0 }, { x: 120, y: 20 }, { x: 20, y: 20 }, { x: 20, y: 80 }, { x: 0, y: 80 }], closed: true, lineType: 'continuous', lineWidth: 0.25 });
        })),
        Object.assign({ cap: '底の部分に穴（直径12）を開けます' }, nx2CircleStep(85, 10, 6)),
        Object.assign({ cap: '立っている部分にも穴を開けます' }, nx2CircleStep(10, 55, 6)),
        Object.assign({ cap: '幅と高さの寸法を入れます' }, {
          ui: async (s) => {
            const a = nx2DimStep(0, 0, 120, 0, 60, -16, -16); if (!await a.ui(s)) return false;
            const b = nx2DimStep(0, 0, 0, 80, -16, 40, 16); return b.ui(s);
          },
          act: () => {
            nx2AddEnt(nx2EntDim(0, 0, 120, 0, -16));
            nx2AddEnt(nx2EntDim(0, 0, 0, 80, 16));
          }
        }),
        Object.assign({ cap: '板の厚さ20の寸法を入れます' }, nx2DimStep(120, 0, 120, 20, 136, 10, -16)),
        { cap: '完成です', ui: async (s) => { nx2FitView(); return nx2DemoSleep(300, s); }, act: () => { nx2FitView(); } }
      ]
    },
    {
      fit: [-650, -650, 4650, 3650], id: 'arch-room', title: '練習 建築1：部屋の平面図',
      steps: [
        { cap: '建築の平面図です。部屋の大きさは4000×3000（約7畳半）、壁の厚さは150です。単位はmmのまま描きます', ui: async (s) => nx2DemoSleep(300, s), act: () => {} },
        Object.assign({ cap: '壁の外側を描きます' }, nx2RectStep(0, 0, 4000, 3000)),
        Object.assign({ cap: '壁の内側を描きます。この2本の線の間が壁です' }, nx2RectStep(150, 150, 3700, 2700)),
        Object.assign({ cap: 'ドアを描きます。下の壁に、幅900のドアです。葉（とびら）と、開く軌跡の円弧を描きます' }, nx2AddStep([[1000, 150], [1000, 1050]], () => {
          nx2AddEnt(nx2EntLine(1000, 150, 1000, 1050));
          nx2AddEnt({ id: window.uid(), type: 'arc', layerId: '0', cx: 1000, cy: 150, r: 900, startAngle: 0, endAngle: Math.PI / 2, lineType: 'continuous', lineWidth: 0.18 });
        })),
        Object.assign({ cap: '窓を描きます。上の壁に、幅1200の窓です。壁の中に線を2本足すと窓らしくなります' }, nx2AddStep([[1500, 2870], [2700, 2870]], () => {
          nx2AddEnt(nx2EntLine(1500, 2870, 2700, 2870));
          nx2AddEnt(nx2EntLine(1500, 2980, 2700, 2980));
          nx2AddEnt(nx2EntLine(1500, 2850, 1500, 3000));
          nx2AddEnt(nx2EntLine(2700, 2850, 2700, 3000));
        })),
        Object.assign({ cap: '寸法を入れます。幅4000と奥行き3000です' }, {
          ui: async (s) => {
            const a = nx2DimStep(0, 0, 4000, 0, 2000, -450, -450); if (!await a.ui(s)) return false;
            const b = nx2DimStep(0, 0, 0, 3000, -450, 1500, 450); return b.ui(s);
          },
          act: () => {
            nx2AddEnt(nx2EntDim(0, 0, 4000, 0, -450));
            nx2AddEnt(nx2EntDim(0, 0, 0, 3000, 450));
          }
        }),
        Object.assign({ cap: '部屋の名前を書きます' }, nx2AddStep([[1750, 1400]], () => { nx2AddEnt(nx2EntText(1750, 1400, 250, 'リビング')); })),
        { cap: '完成です。平面図は「真上から見た形」を描くのが基本です', ui: async (s) => { nx2FitView(); return nx2DemoSleep(300, s); }, act: () => { nx2FitView(); } }
      ]
    },
    {
      fit: [-750, -750, 8750, 6750], id: 'arch-house', title: '練習 建築2：住宅の平面図',
      steps: [
        { cap: '住宅の平面図です。8000×6000の中に、リビング・和室・玄関を配置します', ui: async (s) => nx2DemoSleep(300, s), act: () => {} },
        Object.assign({ cap: '外壁を描きます（外側と内側の2重線）' }, {
          ui: async (s) => {
            const a = nx2RectStep(0, 0, 8000, 6000); if (!await a.ui(s)) return false;
            const b = nx2RectStep(150, 150, 7700, 5700); return b.ui(s);
          },
          act: () => { nx2AddEnt(nx2EntRect(0, 0, 8000, 6000)); nx2AddEnt(nx2EntRect(150, 150, 7700, 5700)); }
        }),
        Object.assign({ cap: '間仕切り壁を入れます。縦の壁と横の壁で、部屋を分けます' }, nx2AddStep([[4000, 0], [4000, 3600]], () => {
          nx2AddEnt(nx2EntRect(3925, 150, 150, 3450));
          nx2AddEnt(nx2EntRect(4075, 3600, 3775, 150));
        })),
        Object.assign({ cap: '玄関ドア（右下）と、リビングのドアを描きます' }, nx2AddStep([[6900, 150], [6900, 1050]], () => {
          nx2AddEnt(nx2EntLine(6900, 150, 6900, 1050));
          nx2AddEnt({ id: window.uid(), type: 'arc', layerId: '0', cx: 6900, cy: 150, r: 900, startAngle: 0, endAngle: Math.PI / 2, lineType: 'continuous', lineWidth: 0.18 });
          nx2AddEnt(nx2EntLine(4075, 2400, 4975, 2400));
          nx2AddEnt({ id: window.uid(), type: 'arc', layerId: '0', cx: 4075, cy: 2400, r: 900, startAngle: 0, endAngle: Math.PI / 2, lineType: 'continuous', lineWidth: 0.18 });
        })),
        Object.assign({ cap: '窓を2か所に入れます' }, nx2AddStep([[1000, 5870], [3400, 5870]], () => {
          nx2AddEnt(nx2EntLine(1000, 5870, 3400, 5870));
          nx2AddEnt(nx2EntLine(1000, 5980, 3400, 5980));
          nx2AddEnt(nx2EntLine(5600, 5870, 7600, 5870));
          nx2AddEnt(nx2EntLine(5600, 5980, 7600, 5980));
        })),
        Object.assign({ cap: '部屋の名前を書きます' }, nx2AddStep([[1500, 4400]], () => {
          nx2AddEnt(nx2EntText(1300, 4400, 300, 'リビング'));
          nx2AddEnt(nx2EntText(5600, 1500, 300, '和室'));
          nx2AddEnt(nx2EntText(5800, 4400, 300, '玄関'));
        })),
        Object.assign({ cap: '外形の寸法を入れます' }, {
          ui: async (s) => {
            const a = nx2DimStep(0, 0, 8000, 0, 4000, -500, -500); if (!await a.ui(s)) return false;
            const b = nx2DimStep(0, 0, 0, 6000, -500, 3000, 500); return b.ui(s);
          },
          act: () => {
            nx2AddEnt(nx2EntDim(0, 0, 8000, 0, -500));
            nx2AddEnt(nx2EntDim(0, 0, 0, 6000, 500));
          }
        }),
        { cap: '完成です。この調子で、水まわりや階段を足していくと本格的な間取り図になります', ui: async (s) => { nx2FitView(); return nx2DemoSleep(300, s); }, act: () => { nx2FitView(); } }
      ]
    },
    {
      fit: [-30, -45, 195, 140], id: 'drawing-set', title: '図面セット：全体図・部品図・パーツ一覧',
      steps: [
        { cap: '仕上げの題材です。シート機能で「全体図・部品図・パーツ一覧」を、1つの図面ファイルにまとめます', ui: async (s) => nx2DemoSleep(300, s), act: () => {} },
        Object.assign({ cap: 'シート1は全体図です。フランジの組立図を描きます' }, {
          ui: async (s) => {
            const a = nx2RectStep(0, 0, 160, 100); if (!await a.ui(s)) return false;
            const b = nx2CircleStep(80, 50, 30); if (!await b.ui(s)) return false;
            const c = nx2CircleStep(30, 25, 6); if (!await c.ui(s)) return false;
            const d = nx2CircleStep(130, 75, 6); return d.ui(s);
          },
          act: () => {
            nx2AddEnt(nx2EntRect(0, 0, 160, 100));
            nx2AddEnt(nx2EntCircle(80, 50, 30));
            nx2AddEnt(nx2EntCircle(30, 25, 6));
            nx2AddEnt(nx2EntCircle(130, 75, 6));
          }
        }),
        Object.assign({ cap: 'シート2を追加して、部品図（取付板だけの図面）にします' }, {
          ui: async (s) => {
            if (!await nx2DemoGoTo(80, 50, s)) return false;
            nx2DemoAddSheet('シート2 部品図');
            const a = nx2RectStep(0, 0, 160, 100); if (!await a.ui(s)) return false;
            const b = nx2CircleStep(80, 50, 15); if (!await b.ui(s)) return false;
            const c = nx2DimStep(0, 0, 160, 0, 80, -18, -18); return c.ui(s);
          },
          act: () => {
            nx2DemoAddSheet('シート2 部品図');
            nx2AddEnt(nx2EntRect(0, 0, 160, 100));
            nx2AddEnt(nx2EntCircle(80, 50, 15));
            nx2AddEnt(nx2EntDim(0, 0, 160, 0, -18));
          }
        }),
        Object.assign({ cap: 'シート3を追加して、パーツ一覧の表を作ります。表は「表」ツールで作り、ダブルクリックで編集できます' }, {
          ui: async (s) => {
            nx2DemoAddSheet('シート3 パーツ一覧');
            if (!await nx2DemoGoTo(60, 60, s)) return false;
            const t = nx2MakeTable(0, 40);
            t.cells = [
              ['番号', '部品名', '個数', '仕様'],
              ['1', '取付板', '1', 'SS400 t3'],
              ['2', 'ボルト', '4', 'M12×30'],
              ['3', 'ナット', '4', 'M12'],
              ['4', '座金', '4', 'M12用']
            ];
            nx2AutoFitTable(t);
            nx2AddEnt(t);
            nx2AddEnt(nx2EntText(0, 105, 7, 'パーツ一覧'));
            nx2FitView();
            return nx2DemoSleep(400, s);
          },
          act: () => {
            nx2DemoAddSheet('シート3 パーツ一覧');
            const t = nx2MakeTable(0, 40);
            t.cells = [
              ['番号', '部品名', '個数', '仕様'],
              ['1', '取付板', '1', 'SS400 t3'],
              ['2', 'ボルト', '4', 'M12×30'],
              ['3', 'ナット', '4', 'M12'],
              ['4', '座金', '4', 'M12用']
            ];
            nx2AutoFitTable(t);
            nx2AddEnt(t);
            nx2AddEnt(nx2EntText(0, 105, 7, 'パーツ一覧'));
            nx2FitView();
          }
        }),
        Object.assign({ cap: 'シートを切り替えて見てみます。まずシート1（全体図）です' }, {
          ui: async (s) => {
            const sh = s().sheets[0];
            if (sh) { nx2DemoSwitchSheet(sh.id); nx2FitView(); }
            return nx2DemoSleep(500, s);
          },
          act: () => {
            const sh = s().sheets[0];
            if (sh) { nx2DemoSwitchSheet(sh.id); nx2FitView(); }
          }
        }),
        { cap: '完成です。全体図・部品図・部品表が1ファイルに収まりました。これが図面セットです', ui: async (s) => nx2DemoSleep(300, s), act: () => {} }
      ]
    },
    {
      fit: [-55, -60, 665, 350], id: 'cut-seam', title: '裁断1：縫い代と縫い線',
      steps: [
        { cap: '裁断の学習デモ、1つ目です。型紙の基本「2本線」（出来上がり線と裁断線）の作り方を見ます', ui: async (s) => nx2DemoSleep(300, s), act: () => {} },
        Object.assign({ cap: '型紙Aを描きます。この線が「出来上がり線（縫う位置）」です' }, nx2AddStep([[0, 0], [240, 0], [240, 280], [0, 280]], () => { nx2DemoOutline([[0, 0], [240, 0], [240, 280], [0, 280]], 'a'); })),
        Object.assign({ cap: '「型紙」パネルの縫い代で、外側へ10mm広げた線を作ります。この外側の線が「裁断線」で、布はこの線で切ります' }, {
          ui: async (s) => nx2Tour(s, [[120, 0], [240, 140]], () => nx2DemoSeamOf(nx2DemoG.a, 10)),
          act: () => { nx2DemoSeamOf(nx2DemoG.a, 10); }
        }),
        Object.assign({ cap: '型紙Bを描きます。こちらは、線を「裁断線」として描いたものとします' }, nx2AddStep([[340, 0], [580, 0], [580, 280], [340, 280]], () => { nx2DemoOutline([[340, 0], [580, 0], [580, 280], [340, 280]], 'b'); })),
        Object.assign({ cap: '裁断線から描いた型紙には、内側へ「縫い線（仕上がり線）」を引きます。破線で入ります。これが2本線の考え方です' }, {
          ui: async (s) => nx2Tour(s, [[460, 0], [580, 140]], () => nx2DemoStitchOf(nx2DemoG.b, 10)),
          act: () => { nx2DemoStitchOf(nx2DemoG.b, 10); }
        }),
        Object.assign({ cap: '仕上げに、Aへ合い印（ノッチ）・布目線・パーツ名を入れます。記号には種類の情報が付いて保存されます' }, {
          ui: async (s) => nx2Tour(s, [[120, 0], [120, 140]], () => nx2DemoSymbolsA()),
          act: () => { nx2DemoSymbolsA(); }
        }),
        { cap: '完成です。縫い代と縫い線は「型紙」パネルからいつでも作れます', ui: async (s) => { nx2FitView(); return nx2DemoSleep(300, s); }, act: () => { nx2FitView(); } }
      ]
    },
    {
      fit: [-55, -75, 735, 400], id: 'cut-grade', title: '裁断2：グレーディング',
      steps: [
        { cap: '裁断の学習デモ、2つ目です。グレーディング（サイズ展開）で、MサイズからSとLを作ります', ui: async (s) => nx2DemoSleep(300, s), act: () => {} },
        Object.assign({ cap: 'Mサイズの型紙（200×250）です' }, nx2AddStep([[0, 0], [200, 0], [200, 250], [0, 250]], () => {
          nx2DemoOutline([[0, 0], [200, 0], [200, 250], [0, 250]], 'g');
          nx2AddEnt(nx2EntText(84, 112, 16, 'M'));
        })),
        Object.assign({ cap: '「裁断」欄のグレーディングで、S（横-24mm・縦-30mm）とL（横+24mm・縦+30mm）を並べて複写します' }, {
          ui: async (s) => nx2Tour(s, [[100, 250], [430, 125]], () => nx2DemoGrade()),
          act: () => { nx2DemoGrade(); }
        }),
        { cap: 'これは縦横の拡大量だけの「簡易グレーディング」です。部位ごとに広げ量が違う本格的な展開ではないので、出来上がりの寸法確認が大切です', ui: async (s) => nx2DemoSleep(300, s), act: () => {} },
        { cap: '完成です', ui: async (s) => { nx2FitView(); return nx2DemoSleep(300, s); }, act: () => { nx2FitView(); } }
      ]
    },
    {
      fit: [-70, -170, 2090, 1980], id: 'cut-layout', title: '裁断3：生地レイアウトと用尺',
      steps: [
        { cap: '裁断の学習デモ、3つ目です。トートバッグのパーツ5個を、幅110cmの生地に並べて、用尺（必要な生地の長さ）を見ます', ui: async (s) => nx2DemoSleep(300, s), act: () => {} },
        Object.assign({ cap: 'パーツは、本体×2・持ち手×2・ポケット×1 の5個です' }, nx2AddStep([[200, 1610], [700, 1610], [1022, 1570], [1325, 1575]], () => {
          nx2DemoAddMany([
            nx2EntRect(0, 1400, 400, 420), nx2EntText(150, 1590, 16, '本体'),
            nx2EntRect(500, 1400, 400, 420), nx2EntText(650, 1590, 16, '本体'),
            nx2EntRect(1000, 1290, 45, 560), nx2EntText(1008, 1560, 11, '持ち手'),
            nx2EntRect(1100, 1290, 45, 560), nx2EntText(1108, 1560, 11, '持ち手'),
            nx2EntRect(1250, 1500, 150, 150), nx2EntText(1282, 1565, 12, 'ポケット')
          ]);
        })),
        Object.assign({ cap: '生地の帯を置きます。幅1100mm（110cm）、長さ2000mmです' }, {
          ui: async (s) => nx2Tour(s, [[0, 0], [1000, 550], [2000, 1100]], () => nx2DemoFabric()),
          act: () => { nx2DemoFabric(); }
        }),
        Object.assign({ cap: '「自動配置」で、パーツを生地の中へ並べ替えます。背の高いパーツから、棚状に詰めていきます' }, {
          ui: async (s) => nx2Tour(s, [[200, 1610], [500, 500]], () => nx2DemoPack()),
          act: () => { nx2DemoPack(); }
        }),
        { cap: '用尺は865mm（約87cm）です。生地の左端から、一番右にあるパーツの端までの長さが用尺になります', ui: async (s) => nx2DemoSleep(300, s), act: () => {} },
        { cap: '完成です。生地を買う前に、用尺を見ておくと無駄がありません', ui: async (s) => { nx2FitView(); return nx2DemoSleep(300, s); }, act: () => { nx2FitView(); } }
      ]
    },
    {
      fit: [-70, -135, 1470, 340], id: 'cut-print', title: '裁断4：実寸分割印刷',
      steps: [
        { cap: '裁断の学習デモ、4つ目です。実寸分割印刷の流れを、ハンチング帽子の型紙で見ます', ui: async (s) => nx2DemoSleep(300, s), act: () => {} },
        Object.assign({ cap: 'サンプルの「型紙：ハンチング帽子（頭回り56cm）」を読み込みました' }, nx2AddStep([[280, 40], [820, 40], [1230, 120]], () => { nx2DemoLoadHunting(); })),
        Object.assign({ cap: '型紙の範囲を、A4縦・重なり代10mmで分けると、横8枚×縦1枚＝8枚になります。破線の四角が、1ページ分の印刷範囲です' }, {
          ui: async (s) => nx2Tour(s, [[100, 100], [700, 40], [1300, 100]], () => nx2DemoTiles()),
          act: () => { nx2DemoTiles(); }
        }),
        { cap: '実際の印刷では、別窓に印刷プレビューが開きます。倍率100％（実寸）で印刷し、1枚目の「100mm確認線」が実寸どおりか確かめてから、重なり代を合わせて貼ります', ui: async (s) => nx2DemoSleep(300, s), act: () => {} },
        { cap: '完成です。大きな型紙も、家庭のプリンターで実寸印刷できます', ui: async (s) => { nx2FitView(); return nx2DemoSleep(300, s); }, act: () => { nx2FitView(); } }
      ]
    }
  ];

  /* ---------- 自動再生デモ：再生エンジン ---------- */
  async function nx2DemoRun(session) {
    while (nx2DemoAlive(session) && nx2Demo.idx < nx2DemoSteps().length) {
      if (nx2Demo.paused) { await nx2DemoRawSleep(120); continue; }
      const step = nx2DemoSteps()[nx2Demo.idx];
      nx2DemoSetCaption(step.cap);
      const readMs = Math.min(7000, Math.max(2200, step.cap.length * 120));
      if (!await nx2DemoSleep(readMs, session)) return;
      const ok = step.ui ? await step.ui(session) : true;
      if (!nx2DemoAlive(session)) return;
      if (ok === false) return;
      nx2Demo.idx++;
      nx2Demo.snaps[nx2Demo.idx] = nx2DemoSnap();
      nx2DemoSetProgress();
      if (!await nx2DemoSleep(900, session)) return;
    }
    if (nx2DemoAlive(session)) {
      nx2Demo.playing = false;
      nx2DemoCursorEl().style.display = 'none';
      nx2DemoSetCaption('終わりです。巻き戻して見ることも、ここから自分で作ることもできます');
    }
  }
  function nx2DemoResetRun() {
    nx2DemoClear();
    const f = NX2_DEMO_SCRIPTS[nx2Demo.scriptIdx].fit;
    if (f) nx2FitBox(f[0], f[1], f[2], f[3]);
    else { s().view.scale = 2; s().view.panX = (canvas.clientWidth || 800) / 2 - 160; s().view.panY = (canvas.clientHeight || 600) / 2 + 100; drawNow(); }
    nx2Demo.snaps = [nx2DemoSnap()];
    nx2Demo.idx = 0;
    nx2Demo.started = true;
  }
  function nx2DemoPlay() {
    if (nx2Demo.playing) { nx2Demo.paused = false; return; }
    if (!nx2Demo.started || nx2Demo.idx >= nx2DemoSteps().length) nx2DemoResetRun();
    nx2Demo.playing = true;
    nx2Demo.paused = false;
    const sess = ++nx2Demo.session;
    nx2DemoRun(sess);
  }
  function nx2DemoStop() {
    nx2Demo.session++;
    nx2Demo.playing = false;
    nx2Demo.paused = false;
    nx2DemoCursorEl().style.display = 'none';
  }
  function nx2DemoBack() {
    if (!nx2Demo.started) return;
    nx2DemoStop();
    if (nx2Demo.idx > 0) {
      const target = nx2Demo.idx - 1;
      if (nx2Demo.snaps[target] != null) {
        const d = JSON.parse(nx2Demo.snaps[target]);
        s().sheets = d.sheets;
        s().activeSheetId = d.activeSheetId;
        const sh = s().sheets.find(x => x.id === s().activeSheetId);
        if (sh) s().entities = sh.entities;
        s().selectedIds = new Set();
        if (window.__refreshSheetTabs) window.__refreshSheetTabs();
        drawNow();
        nx2Demo.idx = target;
        nx2DemoSetCaption(target === 0 ? nx2DemoSteps()[0].cap : nx2DemoSteps()[target - 1].cap);
        nx2DemoSetProgress();
      }
    }
  }
  function nx2DemoFwd() {
    if (!nx2Demo.started) nx2DemoResetRun();
    nx2DemoStop();
    if (nx2Demo.idx >= nx2DemoSteps().length) return;
    if (nx2Demo.snaps[nx2Demo.idx + 1] != null) { nx2DemoBackRestore(nx2Demo.idx + 1); return; }
    const step = nx2DemoSteps()[nx2Demo.idx];
    if (step.act) step.act();
    nx2Demo.idx++;
    nx2Demo.snaps[nx2Demo.idx] = nx2DemoSnap();
    nx2DemoSetCaption(step.cap);
    nx2DemoSetProgress();
  }
  function nx2DemoBackRestore(idx) {
    const d = JSON.parse(nx2Demo.snaps[idx]);
    s().sheets = d.sheets;
    s().activeSheetId = d.activeSheetId;
    const sh = s().sheets.find(x => x.id === s().activeSheetId);
    if (sh) s().entities = sh.entities;
    s().selectedIds = new Set();
    if (window.__refreshSheetTabs) window.__refreshSheetTabs();
    drawNow();
    nx2Demo.idx = idx;
    nx2DemoSetCaption(nx2DemoSteps()[idx - 1].cap);
    nx2DemoSetProgress();
  }
  function nx2DemoTakeover() {
    nx2DemoStop();
    document.getElementById('nx2-demo-panel').style.display = 'none';
    nx2DemoSetCaption('');
    showToast('ここから自由に描けます');
  }
  document.getElementById('btnNx2Demo').addEventListener('click', () => {
    const p = document.getElementById('nx2-demo-panel');
    p.style.display = p.style.display === 'none' ? 'block' : 'none';
  });
  document.getElementById('nx2-demo-close').addEventListener('click', () => {
    document.getElementById('nx2-demo-panel').style.display = 'none';
  });
  document.getElementById('nx2-demo-play').addEventListener('click', nx2DemoPlay);
  document.getElementById('nx2-demo-pause').addEventListener('click', () => { if (nx2Demo.playing) nx2Demo.paused = true; });
  document.getElementById('nx2-demo-back').addEventListener('click', nx2DemoBack);
  document.getElementById('nx2-demo-fwd').addEventListener('click', nx2DemoFwd);
  document.getElementById('nx2-demo-stop').addEventListener('click', () => { nx2DemoStop(); showToast('自動再生を止めました'); });
  document.getElementById('nx2-demo-takeover').addEventListener('click', nx2DemoTakeover);
  document.getElementById('nx2-demo-speed').addEventListener('change', e => { nx2Demo.speed = parseFloat(e.target.value) || 1; });
  document.getElementById('nx2-demo-script').addEventListener('change', e => {
    nx2DemoStop();
    nx2Demo.scriptIdx = parseInt(e.target.value, 10) || 0;
    nx2Demo.started = false;
    nx2Demo.snaps = [];
    nx2Demo.idx = 0;
    nx2DemoSetCaption(NX2_DEMO_SCRIPTS[nx2Demo.scriptIdx].title + '。再生ボタンを押すと始まります');
    nx2DemoSetProgress();
  });

})();
