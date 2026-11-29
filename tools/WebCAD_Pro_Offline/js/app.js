(() => {
  const canvas = document.getElementById('cadCanvas');
  const ctx = canvas.getContext('2d');
  const wrap = document.getElementById('canvasWrap');
  const cmdInput = document.getElementById('cmdInput');

  const s = () => window.CADState;
  const r = () => window.CADRuntime;
  const g = () => window.CADGeom;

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

  function zoomExtentsView() {
    const w = canvas.width || wrap.clientWidth || 800;
    const h = canvas.height || wrap.clientHeight || 600;
    const b = g().getDrawingBounds(s().entities);
    const spanX = Math.max(40, b.maxX - b.minX);
    const spanY = Math.max(40, b.maxY - b.minY);
    const scaleX = (w * 0.68) / spanX;
    const scaleY = (h * 0.68) / spanY;
    s().view.scale = Math.max(0.15, Math.min(10.0, Math.min(scaleX, scaleY)));
    const midX = (b.minX + b.maxX) / 2;
    const midY = (b.minY + b.maxY) / 2;
    s().view.panX = w / 2 - midX * s().view.scale;
    s().view.panY = h / 2 + midY * s().view.scale;
    document.getElementById('zoomLevel').textContent = `${Math.round(s().view.scale * 50)}%`;
    drawNow();
  }

  function centerFlangeView() {
    zoomExtentsView();
  }

  function loadFlangeSample() {
    window.saveHistory();
    s().entities = window.CADSample.getFlangeEntities();
    s().selectedIds.clear();
    centerFlangeView();
    updatePropPanel();
    logCmd('サンプル機械部品図面（フランジプレート）を中央に表示しました');
  }

  function undo() {
    if (s().history.length === 0) return;
    s().redoStack.push(JSON.stringify(s().entities));
    s().entities = JSON.parse(s().history.pop());
    s().selectedIds.clear();
    updatePropPanel();
    logCmd('元に戻しました (Undo)');
    drawNow();
  }

  function redo() {
    if (s().redoStack.length === 0) return;
    s().history.push(JSON.stringify(s().entities));
    s().entities = JSON.parse(s().redoStack.pop());
    s().selectedIds.clear();
    updatePropPanel();
    logCmd('やり直しました (Redo)');
    drawNow();
  }

  function setTool(toolName) {
    s().tool = toolName;
    r().draftPoints = [];
    r().activeGrip = null;
    document.querySelectorAll('.tool-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.tool === toolName);
    });
    const prompts = {
      select: 'コマンド [選択]: 図形をクリックまたはドラッグで範囲選択',
      line: 'コマンド [線分]: 始点を指定（クリック→クリック、またはドラッグで描画）:',
      polyline: 'コマンド [ポリライン]: 始点を指定 (Enterで終了):',
      rect: 'コマンド [長方形]: 1つ目のコーナーを指定:',
      circle: 'コマンド [円]: 中心点を指定:',
      arc: 'コマンド [円弧]: 始点を指定:',
      dim: 'コマンド [寸法]: 1点目を指定:',
      leader: 'コマンド [引出線]: 1点目（矢印を向ける位置）をクリック:',
      xline: 'コマンド [無限補助線]: 基点をクリック（H:水平 / V:垂直 / 角度数値入力可）:',
      text: 'コマンド [文字]: 配置点を指定:',
      move: 'コマンド [移動]: 基点を指定:',
      copy: 'コマンド [複写]: 基点を指定:',
      rotate: 'コマンド [回転]: 回転中心を指定:',
      mirror: 'コマンド [鏡像]: 対称軸の1点目を指定:',
      offset: `コマンド [オフセット]: オフセット距離 = ${r().offsetDist}mm (図形をクリック、数値入力で距離変更):`,
      measure: 'コマンド [計測]: 1点目を指定:'
    };
    document.getElementById('cmdPrompt').textContent = prompts[toolName] || 'コマンド:';
    logCmd(prompts[toolName]);
    drawNow();
  }

  function handlePointInput(wx, wy) {
    const tool = s().tool;
    const layerId = s().activeLayerId;
    const draft = r().draftPoints;

    if (tool === 'line') {
      draft.push({ x: wx, y: wy });
      if (draft.length === 2) {
        window.saveHistory();
        s().entities.push({
          id: window.uid(), type: 'line', layerId,
          x1: draft[0].x, y1: draft[0].y, x2: draft[1].x, y2: draft[1].y,
          lineType: 'continuous'
        });
        r().draftPoints = [draft[1]];
        document.getElementById('cmdPrompt').textContent = '次の点を指定 (ESCまたはEnterで終了):';
        logCmd(`線分を描画しました (${s().entities.length}個目の図形)`);
      } else {
        document.getElementById('cmdPrompt').textContent = '終点を指定 (クリックまたはドラッグ、または長さ数値入力):';
      }
    } else if (tool === 'polyline') {
      draft.push({ x: wx, y: wy });
      document.getElementById('cmdPrompt').textContent = '次の頂点を指定 (Enterで確定):';
    } else if (tool === 'rect') {
      draft.push({ x: wx, y: wy });
      if (draft.length === 2) {
        window.saveHistory();
        const x = Math.min(draft[0].x, draft[1].x);
        const y = Math.min(draft[0].y, draft[1].y);
        const w = Math.abs(draft[1].x - draft[0].x);
        const h = Math.abs(draft[1].y - draft[0].y);
        s().entities.push({ id: window.uid(), type: 'rect', layerId, x, y, w, h, lineType: 'continuous' });
        r().draftPoints = [];
        setTool('select');
      } else {
        document.getElementById('cmdPrompt').textContent = '対角のコーナーを指定:';
      }
    } else if (tool === 'circle') {
      draft.push({ x: wx, y: wy });
      if (draft.length === 2) {
        window.saveHistory();
        const rad = g().dist(draft[0].x, draft[0].y, draft[1].x, draft[1].y);
        if (rad > 0) {
          s().entities.push({ id: window.uid(), type: 'circle', layerId, cx: draft[0].x, cy: draft[0].y, r: rad, lineType: 'continuous' });
        }
        r().draftPoints = [];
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
          s().entities.push({ id: window.uid(), type: 'arc', layerId, ...arc, lineType: 'continuous' });
        }
        r().draftPoints = [];
        setTool('select');
      } else if (draft.length === 1) {
        document.getElementById('cmdPrompt').textContent = '通過点を指定:';
      } else {
        document.getElementById('cmdPrompt').textContent = '終点を指定:';
      }
    } else if (tool === 'xline') {
      if (r().xlineMode === 'h') {
        window.saveHistory();
        s().entities.push({ id: window.uid(), type: 'xline', layerId: 'hidden', x: wx, y: wy, dx: 1, dy: 0, lineType: 'dashed' });
        logCmd(`水平無限補助線を作成しました (Y = ${wy.toFixed(2)})`);
      } else if (r().xlineMode === 'v') {
        window.saveHistory();
        s().entities.push({ id: window.uid(), type: 'xline', layerId: 'hidden', x: wx, y: wy, dx: 0, dy: 1, lineType: 'dashed' });
        logCmd(`垂直無限補助線を作成しました (X = ${wx.toFixed(2)})`);
      } else if (r().xlineMode === 'angle') {
        const rad = (r().xlineAngle || 45) * Math.PI / 180;
        window.saveHistory();
        s().entities.push({ id: window.uid(), type: 'xline', layerId: 'hidden', x: wx, y: wy, dx: Math.cos(rad), dy: Math.sin(rad), lineType: 'dashed' });
        logCmd(`角度 ${r().xlineAngle}° の無限補助線を作成しました`);
      } else {
        draft.push({ x: wx, y: wy });
        if (draft.length === 1) {
          document.getElementById('cmdPrompt').textContent = '2点目（補助線の向き・通過点）をクリック:';
        } else if (draft.length === 2) {
          const dx = draft[1].x - draft[0].x;
          const dy = draft[1].y - draft[0].y;
          if (Math.hypot(dx, dy) > 1e-5) {
            window.saveHistory();
            s().entities.push({ id: window.uid(), type: 'xline', layerId: 'hidden', x: draft[0].x, y: draft[0].y, dx, dy, lineType: 'dashed' });
            logCmd('無限補助線を作成しました');
          }
          r().draftPoints = [];
          document.getElementById('cmdPrompt').textContent = 'コマンド [無限補助線]: 次の基点をクリック（ESCで終了）:';
        }
      }
    } else if (tool === 'dim') {
      draft.push({ x: wx, y: wy });
      if (draft.length === 2) {
        window.saveHistory();
        s().entities.push({ id: window.uid(), type: 'dim', layerId: 'dim', x1: draft[0].x, y1: draft[0].y, x2: draft[1].x, y2: draft[1].y, offset: 15 });
        r().draftPoints = [];
        setTool('select');
      } else {
        document.getElementById('cmdPrompt').textContent = '寸法の2点目を指定:';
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
          id: window.uid(),
          type: 'leader',
          layerId: 'dim',
          points: [{ x: draft[0].x, y: draft[0].y }, { x: draft[1].x, y: draft[1].y }],
          text: finalText,
          height: 8
        });
        r().draftPoints = [];
        updatePropPanel();
        setTool('select');
        logCmd(`引出線を作成しました: ${finalText}`);
      }
    } else if (tool === 'text') {
      const txt = prompt('配置するテキストを入力してください:', 'NOTE');
      if (txt) {
        window.saveHistory();
        s().entities.push({ id: window.uid(), type: 'text', layerId, x: wx, y: wy, text: txt, height: 10 });
      }
      setTool('select');
    } else if (tool === 'move' || tool === 'copy') {
      if (s().selectedIds.size === 0) { logCmd('先に図形を選択してください'); setTool('select'); return; }
      draft.push({ x: wx, y: wy });
      if (draft.length === 2) {
        const dx = draft[1].x - draft[0].x;
        const dy = draft[1].y - draft[0].y;
        window.saveHistory();
        const created = [];
        s().entities = s().entities.map(ent => {
          if (!s().selectedIds.has(ent.id)) return ent;
          const moved = g().transformEntity(ent, (x, y) => ({ x: x + dx, y: y + dy }));
          if (tool === 'copy') { moved.id = window.uid(); created.push(moved); return ent; }
          return moved;
        });
        s().entities.push(...created);
        r().draftPoints = [];
        updatePropPanel();
        setTool('select');
      } else {
        document.getElementById('cmdPrompt').textContent = '目的点を指定:';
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
        }
        r().draftPoints = [];
        setTool('select');
      } else {
        document.getElementById('cmdPrompt').textContent = '対称軸の2点目を指定:';
      }
    } else if (tool === 'offset') {
      const tol = 10 / s().view.scale;
      const target = [...s().entities].reverse().find(e => g().hitTestEntity(e, wx, wy, tol));
      if (target) {
        const created = g().applyOffset(target, r().offsetDist, { x: wx, y: wy });
        if (created) {
          window.saveHistory();
          s().entities.push(created);
          logCmd(`オフセット作成 (${r().offsetDist}mm)`);
        }
      }
    } else if (tool === 'measure') {
      draft.push({ x: wx, y: wy });
      if (draft.length === 2) {
        const d = g().dist(draft[0].x, draft[0].y, draft[1].x, draft[1].y);
        const dx = draft[1].x - draft[0].x;
        const dy = draft[1].y - draft[0].y;
        const ang = Math.atan2(dy, dx) * 180 / Math.PI;
        logCmd(`【計測結果】 距離 = ${d.toFixed(3)} mm | ΔX = ${dx.toFixed(3)} | ΔY = ${dy.toFixed(3)} | 角度 = ${ang.toFixed(2)}°`);
        r().draftPoints = [];
      }
    }
    drawNow();
  }

  canvas.addEventListener('mousedown', e => {
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const w = g().screenToWorld(sx, sy);
    const snap = g().computeSnap(w.x, w.y);

    r().pointer = { sx, sy, wx: w.x, wy: w.y, snapWx: snap.x, snapWy: snap.y, snapType: snap.type };

    if (e.button === 1 || (e.button === 0 && r().spacePressed)) {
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
        const grips = g().getEntityGrips(ent);
        for (let i = 0; i < grips.length; i++) {
          if (g().dist(r().pointer.wx, r().pointer.wy, grips[i].x, grips[i].y) < tol) {
            window.saveHistory();
            r().activeGrip = { entityId: id, gripIndex: i };
            return;
          }
        }
      }

      const hit = [...s().entities].reverse().find(ent => {
        const layer = s().layers.find(l => l.id === ent.layerId);
        return (!layer || (layer.visible && !layer.locked)) && g().hitTestEntity(ent, r().pointer.wx, r().pointer.wy, tol);
      });

      if (hit) {
        if (!e.shiftKey) s().selectedIds.clear();
        if (s().selectedIds.has(hit.id)) s().selectedIds.delete(hit.id);
        else s().selectedIds.add(hit.id);
        updatePropPanel();
        drawNow();
      } else {
        if (!e.shiftKey) s().selectedIds.clear();
        r().boxSelect = { x1: r().pointer.wx, y1: r().pointer.wy, x2: r().pointer.wx, y2: r().pointer.wy };
        updatePropPanel();
        drawNow();
      }
    } else {
      handlePointInput(r().pointer.snapWx, r().pointer.snapWy);
    }
  });

  window.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    r().pointer.sx = sx;
    r().pointer.sy = sy;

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
        if (ent.type === 'line' || ent.type === 'dim') {
          if (idx === 0) { ent.x1 = snap.x; ent.y1 = snap.y; }
          else { ent.x2 = snap.x; ent.y2 = snap.y; }
        } else if (ent.type === 'circle') {
          if (idx === 0) { ent.cx = snap.x; ent.cy = snap.y; }
          else { ent.r = Math.max(0.5, g().dist(ent.cx, ent.cy, snap.x, snap.y)); }
        } else if (ent.type === 'polyline') {
          ent.points[idx] = { x: snap.x, y: snap.y };
        } else if (ent.type === 'text') {
          ent.x = snap.x; ent.y = snap.y;
        }
        updatePropPanel();
      }
    }

    if (r().boxSelect) {
      r().boxSelect.x2 = w.x;
      r().boxSelect.y2 = w.y;
    }

    drawNow();
  });

  window.addEventListener('mouseup', () => {
    if (r().isPanning) {
      r().isPanning = false;
      canvas.style.cursor = r().spacePressed ? 'grab' : 'crosshair';
    }

    if (r().mouseDownPos && ['line', 'rect', 'circle'].includes(s().tool) && r().draftPoints.length === 1) {
      const movedPx = Math.hypot(r().pointer.sx - r().mouseDownPos.sx, r().pointer.sy - r().mouseDownPos.sy);
      if (movedPx > 6) {
        handlePointInput(r().pointer.snapWx, r().pointer.snapWy);
      }
    }
    r().mouseDownPos = null;

    if (r().activeGrip) r().activeGrip = null;
    if (r().boxSelect) {
      const minX = Math.min(r().boxSelect.x1, r().boxSelect.x2);
      const maxX = Math.max(r().boxSelect.x1, r().boxSelect.x2);
      const minY = Math.min(r().boxSelect.y1, r().boxSelect.y2);
      const maxY = Math.max(r().boxSelect.y1, r().boxSelect.y2);
      const isCrossing = r().boxSelect.x2 < r().boxSelect.x1;

      s().entities.forEach(ent => {
        const layer = s().layers.find(l => l.id === ent.layerId);
        if (layer && (!layer.visible || layer.locked)) return;
        const grips = g().getEntityGrips(ent);
        if (grips.length === 0) return;
        const inBox = grips.map(pt => pt.x >= minX && pt.x <= maxX && pt.y >= minY && pt.y <= maxY);
        if (isCrossing ? inBox.some(Boolean) : inBox.every(Boolean)) {
          s().selectedIds.add(ent.id);
        }
      });
      r().boxSelect = null;
      updatePropPanel();
      drawNow();
    }
  });

  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const zoomFactor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    const newScale = Math.max(0.05, Math.min(100, s().view.scale * zoomFactor));

    s().view.panX = sx - (sx - s().view.panX) * (newScale / s().view.scale);
    s().view.panY = sy - (sy - s().view.panY) * (newScale / s().view.scale);
    s().view.scale = newScale;
    document.getElementById('zoomLevel').textContent = `${Math.round(newScale * 50)}%`;
    drawNow();
  }, { passive: false });

  cmdInput.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    const raw = cmdInput.value.trim();
    cmdInput.value = '';
    if (!raw) {
      if (s().tool === 'polyline' && r().draftPoints.length >= 2) {
        window.saveHistory();
        s().entities.push({ id: window.uid(), type: 'polyline', layerId: s().activeLayerId, points: [...r().draftPoints], closed: false, lineType: 'continuous' });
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
    const aliasMap = { L: 'line', PL: 'polyline', REC: 'rect', C: 'circle', A: 'arc', DIM: 'dim', LD: 'leader', XL: 'xline', T: 'text', M: 'move', CO: 'copy', RO: 'rotate', MI: 'mirror', O: 'offset', DI: 'measure', ESC: 'select' };
    if (aliasMap[up]) { if (up === 'XL') r().xlineMode = 'through'; setTool(aliasMap[up]); return; }
    if (up === 'H') { r().xlineMode = 'h'; setTool('xline'); logCmd('水平無限補助線モード (H)'); return; }
    if (up === 'V') { r().xlineMode = 'v'; setTool('xline'); logCmd('垂直無限補助線モード (V)'); return; }
    if (s().tool === 'xline' && !isNaN(parseFloat(raw))) {
      r().xlineMode = 'angle';
      r().xlineAngle = parseFloat(raw);
      logCmd(`角度 ${r().xlineAngle}° の無限補助線モードに設定しました。基点をクリックしてください`);
      return;
    }

    if (s().tool === 'offset' && !isNaN(parseFloat(raw))) {
      r().offsetDist = Math.abs(parseFloat(raw));
      logCmd(`オフセット距離を ${r().offsetDist}mm に設定しました`);
      return;
    }

    if (s().tool === 'rotate' && r().draftPoints.length === 1 && !isNaN(parseFloat(raw))) {
      const deg = parseFloat(raw);
      const rad = deg * Math.PI / 180;
      const c = r().draftPoints[0];
      handlePointInput(c.x + Math.cos(rad) * 10, c.y + Math.sin(rad) * 10);
      return;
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

    const num = parseFloat(raw);
    if (!isNaN(num) && r().draftPoints.length > 0) {
      const base = r().draftPoints[r().draftPoints.length - 1];
      const ang = Math.atan2(r().pointer.snapWy - base.y, r().pointer.snapWx - base.x);
      handlePointInput(base.x + Math.cos(ang) * num, base.y + Math.sin(ang) * num);
      return;
    }

    logCmd('不明なコマンドまたは数値形式です');
  });

  window.addEventListener('keydown', e => {
    if (document.activeElement === cmdInput || document.activeElement.tagName === 'INPUT') {
      if (e.key === 'Escape') { document.activeElement.blur(); setTool('select'); }
      return;
    }
    if (e.code === 'Space') { r().spacePressed = true; canvas.style.cursor = 'grab'; e.preventDefault(); }
    if (e.key === 'Escape') { setTool('select'); s().selectedIds.clear(); updatePropPanel(); drawNow(); }
    if (e.key === 'F8') { e.preventDefault(); toggleSetting('ortho', 'togOrtho'); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (s().selectedIds.size > 0) {
        window.saveHistory();
        s().entities = s().entities.filter(ent => !s().selectedIds.has(ent.id));
        s().selectedIds.clear();
        updatePropPanel();
        drawNow();
        logCmd('選択オブジェクトを削除しました');
      }
    }
  });

  window.addEventListener('keyup', e => {
    if (e.code === 'Space') { r().spacePressed = false; canvas.style.cursor = 'crosshair'; }
  });

  function renderLayers() {
    const list = document.getElementById('layerList');
    list.innerHTML = '';
    s().layers.forEach(layer => {
      const div = document.createElement('div');
      div.className = 'layer-item' + (layer.id === s().activeLayerId ? ' active' : '');
      div.innerHTML = `
        <input type="color" class="layer-color" value="${layer.color}" title="レイヤー色変更">
        <span class="layer-name">${layer.name}</span>
        <span class="layer-toggle ${layer.visible ? '' : 'off'}" title="表示/非表示">👁</span>
        <span class="layer-toggle ${layer.locked ? '' : 'off'}" title="ロック切替">🔒</span>
      `;
      div.querySelector('.layer-color').addEventListener('input', e => {
        layer.color = e.target.value;
        drawNow();
      });
      div.querySelectorAll('.layer-toggle')[0].addEventListener('click', e => {
        e.stopPropagation();
        layer.visible = !layer.visible;
        renderLayers();
        drawNow();
      });
      div.querySelectorAll('.layer-toggle')[1].addEventListener('click', e => {
        e.stopPropagation();
        layer.locked = !layer.locked;
        renderLayers();
      });
      div.addEventListener('click', () => {
        s().activeLayerId = layer.id;
        renderLayers();
      });
      list.appendChild(div);
    });
  }

  document.getElementById('btnAddLayer').addEventListener('click', () => {
    const name = prompt('新規レイヤー名:', `レイヤー ${s().layers.length}`);
    if (!name) return;
    const colors = ['#f59e0b', '#a855f7', '#ec4899', '#14b8a6'];
    const id = 'layer_' + Date.now();
    s().layers.push({ id, name, color: colors[s().layers.length % colors.length], visible: true, locked: false });
    s().activeLayerId = id;
    renderLayers();
  });

  function updatePropPanel() {
    const panel = document.getElementById('propPanel');
    document.getElementById('selCount').textContent = `${s().selectedIds.size} 選択`;

    if (s().selectedIds.size === 0) {
      panel.innerHTML = `<div style="color:var(--text-muted); text-align:center; padding:20px 0;">図形を選択すると座標・寸法・線種を直接編集できます</div>`;
      return;
    }

    if (s().selectedIds.size > 1) {
      panel.innerHTML = `<div style="color:var(--text-main); padding:10px 0;">${s().selectedIds.size} 個のオブジェクトを選択中</div>`;
      return;
    }

    const id = [...s().selectedIds][0];
    const ent = s().entities.find(e => e.id === id);
    if (!ent) return;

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
    `;

    if (ent.type === 'line') {
      html += `
        <div class="prop-row"><label>始点 X</label><input type="number" step="any" data-k="x1" value="${ent.x1.toFixed(2)}"></div>
        <div class="prop-row"><label>始点 Y</label><input type="number" step="any" data-k="y1" value="${ent.y1.toFixed(2)}"></div>
        <div class="prop-row"><label>終点 X</label><input type="number" step="any" data-k="x2" value="${ent.x2.toFixed(2)}"></div>
        <div class="prop-row"><label>終点 Y</label><input type="number" step="any" data-k="y2" value="${ent.y2.toFixed(2)}"></div>
        <div class="prop-row"><label>長さ (mm)</label><input type="text" value="${g().dist(ent.x1, ent.y1, ent.x2, ent.y2).toFixed(2)}" disabled></div>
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
    } else if (ent.type === 'text' || ent.type === 'leader') {
      html += `
        <div class="prop-row"><label>注記文字列</label><input type="text" id="propText" value="${ent.text || ''}"></div>
        <div class="prop-row"><label>文字高さ</label><input type="number" step="any" data-k="height" value="${ent.height || 8}"></div>
      `;
    }

    html += `
      <div class="prop-actions">
        <button class="btn" id="btnPropDup">複製</button>
        <button class="btn" id="btnPropFront">最前面へ</button>
        <button class="btn" id="btnPropDel">削除</button>
      </div>
    `;
    panel.innerHTML = html;
    panel.querySelector('#btnPropDup')?.addEventListener('click', () => {
      window.saveHistory();
      const dup = g().transformEntity(ent, (x, y) => ({ x: x + 10, y: y - 10 }));
      dup.id = window.uid();
      s().entities.push(dup);
      s().selectedIds.clear();
      s().selectedIds.add(dup.id);
      updatePropPanel();
      drawNow();
      logCmd('選択オブジェクトを複製しました (+10, -10)');
    });
    panel.querySelector('#btnPropFront')?.addEventListener('click', () => {
      window.saveHistory();
      s().entities = s().entities.filter(e => e.id !== ent.id);
      s().entities.push(ent);
      drawNow();
      logCmd('最前面に移動しました');
    });
    panel.querySelector('#btnPropDel')?.addEventListener('click', () => {
      window.saveHistory();
      s().entities = s().entities.filter(e => e.id !== ent.id);
      s().selectedIds.clear();
      updatePropPanel();
      drawNow();
      logCmd('選択オブジェクトを削除しました');
    });
    panel.querySelector('#propLayer')?.addEventListener('change', e => { window.saveHistory(); ent.layerId = e.target.value; drawNow(); });
    panel.querySelector('#propLineType')?.addEventListener('change', e => { window.saveHistory(); ent.lineType = e.target.value; drawNow(); });
    panel.querySelector('#propDia')?.addEventListener('change', e => { window.saveHistory(); ent.r = Math.max(0.1, parseFloat(e.target.value) / 2); updatePropPanel(); drawNow(); });
    panel.querySelector('#propText')?.addEventListener('change', e => { window.saveHistory(); ent.text = e.target.value; drawNow(); });
    panel.querySelectorAll('input[data-k]').forEach(inp => {
      inp.addEventListener('change', e => {
        const val = parseFloat(e.target.value);
        if (!isNaN(val)) {
          window.saveHistory();
          ent[inp.dataset.k] = val;
          updatePropPanel();
          drawNow();
        }
      });
    });
  }

  function toggleSetting(key, btnId) {
    s().settings[key] = !s().settings[key];
    const btn = document.getElementById(btnId);
    if (key === 'osnap' || key === 'gridSnap') btn.classList.toggle('snap-on', s().settings[key]);
    else btn.classList.toggle('on', s().settings[key]);
    drawNow();
  }

  document.getElementById('togGrid').addEventListener('click', () => toggleSetting('grid', 'togGrid'));
  document.getElementById('togSnapGrid').addEventListener('click', () => toggleSetting('gridSnap', 'togSnapGrid'));
  document.getElementById('togOsnap').addEventListener('click', () => toggleSetting('osnap', 'togOsnap'));
  document.getElementById('togOrtho').addEventListener('click', () => toggleSetting('ortho', 'togOrtho'));

  document.querySelectorAll('.tool-btn').forEach(btn => {
    btn.addEventListener('click', () => setTool(btn.dataset.tool));
  });

  document.getElementById('btnNew').addEventListener('click', () => {
    if (confirm('現在の図面をクリアして新規作成しますか？')) {
      window.saveHistory();
      s().entities = [];
      s().selectedIds.clear();
      updatePropPanel();
      drawNow();
    }
  });
  document.getElementById('btnUndo').addEventListener('click', undo);
  document.getElementById('btnRedo').addEventListener('click', redo);
  document.getElementById('btnZoomExtents').addEventListener('click', centerFlangeView);
  document.getElementById('btnSample').addEventListener('click', loadFlangeSample);

  document.getElementById('btnSaveJson').addEventListener('click', () => window.CADIO.exportJson());
  document.getElementById('btnOpenJson').addEventListener('click', () => document.getElementById('fileInput').click());
  document.getElementById('fileInput').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    window.CADIO.importJsonFile(file, fname => {
      renderLayers();
      updatePropPanel();
      drawNow();
      logCmd(`図面を読み込みました: ${fname}`);
    });
  });

  document.getElementById('btnExportPng').addEventListener('click', () => window.CADIO.exportPng(canvas));
  document.getElementById('btnExportSvg').addEventListener('click', () => window.CADIO.exportSvg());
  document.getElementById('btnExportDxf').addEventListener('click', () => {
    window.CADIO.exportDxf();
    logCmd('AutoCAD互換 ASCII DXF ファイルを書き出しました');
  });

  function resizeCanvas() {
    const w = wrap.clientWidth || 800;
    const h = wrap.clientHeight || 600;
    canvas.width = w;
    canvas.height = h;
    centerFlangeView();
  }

  window.addEventListener('resize', resizeCanvas);


  document.querySelectorAll('.chip-btn[data-cmd]').forEach(btn => {
    btn.addEventListener('click', () => {
      const cmd = btn.dataset.cmd;
      if (cmd === 'H') { r().xlineMode = 'h'; setTool('xline'); logCmd('水平無限補助線モード'); }
      else if (cmd === 'V') { r().xlineMode = 'v'; setTool('xline'); logCmd('垂直無限補助線モード'); }
      else if (cmd === 'XL') { r().xlineMode = 'through'; setTool('xline'); }
      else {
        const map = { LD: 'leader', DIM: 'dim', O: 'offset', RO: 'rotate', MI: 'mirror', DI: 'measure' };
        if (map[cmd]) setTool(map[cmd]);
      }
    });
  });

  document.getElementById('btnClearXlines')?.addEventListener('click', () => {
    const before = s().entities.length;
    window.saveHistory();
    s().entities = s().entities.filter(e => e.type !== 'xline');
    const removed = before - s().entities.length;
    s().selectedIds.clear();
    updatePropPanel();
    drawNow();
    logCmd(`無限補助線を ${removed} 本削除しました`);
  });

  document.getElementById('btnToggleLeft')?.addEventListener('click', () => {
    document.querySelector('.toolbar-left')?.classList.toggle('collapsed');
    resizeCanvas();
  });
  document.getElementById('btnToggleRight')?.addEventListener('click', () => {
    document.querySelector('.sidebar-right')?.classList.toggle('collapsed');
    resizeCanvas();
  });
  document.getElementById('btnToggleCmd')?.addEventListener('click', () => {
    document.querySelector('.bottom-area')?.classList.toggle('collapsed');
    resizeCanvas();
  });

  renderLayers();
  try {
    const saved = localStorage.getItem('webcad_pro_offline_autosave_v1');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed.layers) && parsed.layers.length) s().layers = parsed.layers;
      if (Array.isArray(parsed.entities) && parsed.entities.length) {
        s().entities = parsed.entities;
        renderLayers();
        resizeCanvas();
        updatePropPanel();
        logCmd('前回の自動保存図面を復元しました');
      } else {
        resizeCanvas();
        loadFlangeSample();
      }
    } else {
      resizeCanvas();
      loadFlangeSample();
    }
  } catch (_) {
    resizeCanvas();
    loadFlangeSample();
  }
})();
