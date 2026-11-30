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
    { label: '矩形', run: () => setTool('rect') },
    { label: '連続線', run: () => setTool('polyline') },
    { label: '削除', run: () => deleteSelectedEntities() },
    { label: '複写', run: () => startTransformTool('copy') },
    { label: '移動', run: () => startTransformTool('move') },
    { label: '寸法', run: () => setTool('dim') }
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

  function updateUndoRedoButtons() {
    const u = document.getElementById('btnUndo');
    const rd = document.getElementById('btnRedo');
    if (u) u.disabled = s().history.length === 0;
    if (rd) rd.disabled = s().redoStack.length === 0;
  }

  function zoomExtentsView() {
    const w = canvas.width || wrap.clientWidth || 800;
    const h = canvas.height || wrap.clientHeight || 600;
    const b = g().getDrawingBounds(s().entities);
    const spanX = Math.max(40, b.maxX - b.minX);
    const spanY = Math.max(40, b.maxY - b.minY);
    const scaleX = (w * 0.68) / spanX;
    const scaleY = (h * 0.68) / spanY;
    s().view.scale = Math.max(0.1, Math.min(12.0, Math.min(scaleX, scaleY)));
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

  function undo() {
    if (s().history.length === 0) return;
    s().redoStack.push(JSON.stringify(s().entities));
    s().entities = JSON.parse(s().history.pop());
    s().selectedIds.clear();
    updatePropPanel();
    updateUndoRedoButtons();
    logCmd('元に戻しました (Undo)');
    drawNow();
  }

  function redo() {
    if (s().redoStack.length === 0) return;
    s().history.push(JSON.stringify(s().entities));
    s().entities = JSON.parse(s().redoStack.pop());
    s().selectedIds.clear();
    updatePropPanel();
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
      return layer && layer.locked;
    });
    s().selectedIds.clear();
    updatePropPanel();
    updateUndoRedoButtons();
    drawNow();
    logCmd('選択オブジェクトを削除しました');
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
    if (toolName === 'hatch' && createHatchFromSelection()) {
      s().tool = 'select';
      return;
    }
    if (toolName === 'area' && s().selectedIds.size === 1) {
      const ent = s().entities.find(e => e.id === [...s().selectedIds][0]);
      const info = ent && g().getEntityAreaInfo(ent);
      if (info) {
        logCmd(`【図形面積】 面積 = ${info.area.toFixed(2)} mm² (${(info.area / 1e6).toFixed(6)} m²) | 周長 = ${info.perimeter.toFixed(2)} mm`);
        return;
      }
    }

    s().tool = toolName;
    r().draftPoints = [];
    r().activeGrip = null;
    r().isDraggingSelection = false;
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
      centerline: 'コマンド [中心線]: 円をクリックで十字中心線、または1本目の線分をクリック:',
      xline: 'コマンド [無限補助線]: 基点をクリック（H:水平 / V:垂直 / 角度数値入力可）:',
      hatch: 'コマンド [ハッチング]: 塗りつぶす領域の頂点を順次クリック (Enterで確定、図形選択後に押すと即作成):',
      dim: 'コマンド [寸法]: 1点目を指定:',
      leader: 'コマンド [引出線]: 1点目（矢印を向ける先端位置）をクリック:',
      text: 'コマンド [文字]: 配置点を指定:',
      move: 'コマンド [移動]: 基点を指定:',
      copy: 'コマンド [複写]: 基点を指定:',
      rotate: 'コマンド [回転]: 回転中心を指定:',
      mirror: 'コマンド [鏡像]: 対称軸の1点目を指定:',
      offset: `コマンド [複線/オフセット]: 距離 = ${r().offsetDist}mm (図形をクリック、数値入力で距離変更):`,
      corner: 'コマンド [コーナー処理]: 1本目の線分をクリック:',
      trim: 'コマンド [トリム/消去]: 交点で切り取る線分部分をクリック:',
      fillet: `コマンド [面取り/R]: 半径 R = ${r().filletRadius}mm (1本目の線分をクリック、数値入力でR変更):`,
      divide: `コマンド [等分割]: ${r().divideCount}分割 (線分をクリック、数値入力で分割数変更):`,
      measure: 'コマンド [距離計測]: 1点目を指定:',
      area: 'コマンド [面積計測]: 計測エリアの頂点を順番にクリック (Enterで面積・周長を算出):'
    };
    document.getElementById('cmdPrompt').textContent = prompts[toolName] || 'コマンド:';
    drawNow();
  }

  function handlePointInput(wx, wy) {
    const tool = s().tool;
    const layerId = s().activeLayerId;
    const activeLayer = s().layers.find(l => l.id === layerId);
    const isDrawing = ['line', 'polyline', 'rect', 'polygon', 'circle', 'arc', 'hatch', 'text'].includes(tool);
    if (isDrawing && activeLayer && activeLayer.locked) {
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
          const l1 = draft[0], l2 = draft[1];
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
          const allPts = [{ x: target.x1, y: target.y1 }, ...cuts.map(c => c.pt), { x: target.x2, y: target.y2 }];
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

    // Jw_cad both-button drag (Pan / Zoom Extents / Zoom Out)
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
        if (s().tool === 'polyline' && r().draftPoints.length >= 2) {
          window.saveHistory();
          s().entities.push({ id: window.uid(), type: 'polyline', layerId: s().activeLayerId, points: [...r().draftPoints], closed: false, lineType: 'continuous', lineWidth: s().settings.defaultLineWidth });
          r().draftPoints = [];
          updateUndoRedoButtons();
          setTool('select');
        } else if (r().draftPoints.length > 0) {
          setTool(s().tool);
        } else {
          setTool('select');
        }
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
        if (layer && (!layer.visible || layer.locked)) continue;
        const grips = g().getEntityGrips(ent);
        for (let i = 0; i < grips.length; i++) {
          if (g().dist(r().pointer.wx, r().pointer.wy, grips[i].x, grips[i].y) < tol) {
            window.saveHistory();
            r().activeGrip = { entityId: id, gripIndex: i, origEntity: JSON.parse(JSON.stringify(ent)) };
            return;
          }
        }
      }

      const hit = [...s().entities].reverse().find(ent => {
        const layer = s().layers.find(l => l.id === ent.layerId);
        return (!layer || (layer.visible && !layer.locked)) && g().hitTestEntity(ent, r().pointer.wx, r().pointer.wy, tol);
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
        const sector = Math.floor(((angle + Math.PI / 8) % (Math.PI * 2)) / (Math.PI / 4));
        r().clockMenu.hoveredSector = dist > 22 ? sector : -1;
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
        } else if (ent.type === 'polyline' || ent.type === 'leader' || ent.type === 'hatch') {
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
        showToast('Jw操作: 全体表示');
      } else if (dist > 60 && dx < -45 && dy > 45) {
        s().view.scale = Math.max(0.05, s().view.scale * 0.5);
        document.getElementById('zoomLevel').textContent = `${Math.round(s().view.scale * 50)}%`;
        showToast('Jw操作: 縮小表示');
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
          if (s().tool === 'polyline' && r().draftPoints.length >= 2) {
            window.saveHistory();
            s().entities.push({ id: window.uid(), type: 'polyline', layerId: s().activeLayerId, points: [...r().draftPoints], closed: false, lineType: 'continuous', lineWidth: s().settings.defaultLineWidth });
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
      if (!moved && s().history.length > 0) {
        s().history.pop();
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
          if (layer && (!layer.visible || layer.locked)) return;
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
    const newScale = Math.max(0.05, Math.min(100, pinch.scale * dist / pinch.dist));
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
    if (s().tool === 'polyline' && r().draftPoints.length >= 2) {
      window.saveHistory();
      s().entities.push({ id: window.uid(), type: 'polyline', layerId: s().activeLayerId, points: [...r().draftPoints], closed: false, lineType: 'continuous', lineWidth: s().settings.defaultLineWidth });
      r().draftPoints = [];
      updateUndoRedoButtons();
      setTool('select');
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
    if (e.key === 'Escape') {
      cmdInput.blur();
      setTool('select');
      return;
    }
    if (e.key !== 'Enter') return;
    const raw = cmdInput.value.trim();
    cmdInput.value = '';
    if (!raw) {
      if (s().tool === 'polyline' && r().draftPoints.length >= 2) {
        window.saveHistory();
        s().entities.push({ id: window.uid(), type: 'polyline', layerId: s().activeLayerId, points: [...r().draftPoints], closed: false, lineType: 'continuous', lineWidth: s().settings.defaultLineWidth });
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
        logCmd(`【計測面積】 面積 = ${info.area.toFixed(2)} mm² (${(info.area / 1e6).toFixed(6)} m²) | 周長 = ${info.perimeter.toFixed(2)} mm`);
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
    if (up === 'C' && s().tool === 'polyline' && r().draftPoints.length >= 3) {
      window.saveHistory();
      s().entities.push({ id: window.uid(), type: 'polyline', layerId: s().activeLayerId, points: [...r().draftPoints], closed: true, lineType: 'continuous', lineWidth: s().settings.defaultLineWidth });
      r().draftPoints = [];
      updateUndoRedoButtons();
      setTool('select');
      return;
    }

    const aliasMap = {
      L: 'line', LINE: 'line', PL: 'polyline', P: 'polyline', POLYLINE: 'polyline',
      REC: 'rect', R: 'rect', RECT: 'rect', POL: 'polygon', C: 'circle', CIRCLE: 'circle',
      A: 'arc', ARC: 'arc', CL: 'centerline', XL: 'xline', HATCH: 'hatch',
      DIM: 'dim', D: 'dim', LD: 'leader', T: 'text', TEXT: 'text',
      M: 'move', MOVE: 'move', CO: 'copy', COPY: 'copy', RO: 'rotate', ROTATE: 'rotate',
      MI: 'mirror', MIRROR: 'mirror', O: 'offset', OFFSET: 'offset',
      CN: 'corner', TR: 'trim', F: 'fillet', DIV: 'divide', DI: 'measure', AREA: 'area', ESC: 'select'
    };
    if (aliasMap[up]) {
      if (up === 'XL') r().xlineMode = 'through';
      const targetTool = aliasMap[up];
      if (['move', 'copy', 'rotate', 'mirror', 'offset'].includes(targetTool)) startTransformTool(targetTool);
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
        if (!layer || (layer.visible && !layer.locked)) s().selectedIds.add(ent.id);
      });
      updatePropPanel();
      drawNow();
      return;
    }

    const key = e.key.toLowerCase();
    if (e.key === 'Escape') {
      if (r().draftPoints.length > 0) setTool(s().tool);
      else { setTool('select'); s().selectedIds.clear(); updatePropPanel(); drawNow(); }
    } else if (e.key === 'Enter') {
      if (s().tool === 'polyline' && r().draftPoints.length >= 2) {
        window.saveHistory();
        s().entities.push({ id: window.uid(), type: 'polyline', layerId: s().activeLayerId, points: [...r().draftPoints], closed: false, lineType: 'continuous', lineWidth: s().settings.defaultLineWidth });
        r().draftPoints = [];
        updateUndoRedoButtons();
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
      if (s().tool === 'polyline' && r().draftPoints.length >= 3) {
        window.saveHistory();
        s().entities.push({ id: window.uid(), type: 'polyline', layerId: s().activeLayerId, points: [...r().draftPoints], closed: true, lineType: 'continuous', lineWidth: s().settings.defaultLineWidth });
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
      const div = document.createElement('div');
      div.className = 'layer-item' + (layer.id === s().activeLayerId ? ' active' : '');
      div.innerHTML = `
        <input type="color" class="layer-color" value="${layer.color}" title="レイヤー色変更">
        <span class="layer-name" style="${!layer.visible ? 'text-decoration:line-through; opacity:0.4;' : ''}">${layer.name}</span>
        <span class="layer-toggle ${layer.visible ? '' : 'off'}" title="表示/非表示">👁</span>
        <span class="layer-toggle ${layer.locked ? '' : 'off'}" title="ロック切替">🔒</span>
      `;
      div.querySelector('.layer-color').addEventListener('input', e => { layer.color = e.target.value; drawNow(); });
      div.querySelectorAll('.layer-toggle')[0].addEventListener('click', e => { e.stopPropagation(); layer.visible = !layer.visible; renderLayers(); drawNow(); });
      div.querySelectorAll('.layer-toggle')[1].addEventListener('click', e => { e.stopPropagation(); layer.locked = !layer.locked; renderLayers(); });
      div.addEventListener('click', () => { s().activeLayerId = layer.id; renderLayers(); });
      list.appendChild(div);
    });
  }

  document.getElementById('btnAddLayer').addEventListener('click', () => {
    const name = prompt('新規レイヤー名:', `レイヤー ${s().layers.length}`);
    if (!name) return;
    const colors = ['#f59e0b', '#a855f7', '#ec4899', '#14b8a6'];
    const id = 'layer_' + Date.now();
    s().layers.push({ id, name, color: colors[s().layers.length % colors.length], visible: true, locked: false, lineWidth: 0.25 });
    s().activeLayerId = id;
    renderLayers();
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
      `;
    }

    html += `
      <div class="prop-actions">
        ${['rect', 'circle', 'polyline'].includes(ent.type) ? '<button class="btn" id="btnPropHatch">網掛け/塗潰</button>' : ''}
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
      showToast(`Jw_cad風マウス操作: ${s().settings.jwMode ? 'ON' : 'OFF'}`);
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

  document.getElementById('btnMultiSelectMode').addEventListener('click', e => {
    s().settings.multiSelectLock = !s().settings.multiSelectLock;
    e.target.textContent = `連続選択: ${s().settings.multiSelectLock ? 'ON' : 'OFF'}`;
    e.target.classList.toggle('active-toggle', s().settings.multiSelectLock);
  });

  document.querySelectorAll('.tool-btn[data-tool]').forEach(btn => btn.addEventListener('click', () => {
    const t = btn.dataset.tool;
    if (['move', 'copy', 'rotate', 'mirror', 'offset'].includes(t)) startTransformTool(t);
    else setTool(t);
  }));
  document.getElementById('btnDeleteSelectedTool')?.addEventListener('click', deleteSelectedEntities);

  document.querySelectorAll('.chip-btn[data-cmd]').forEach(btn => {
    btn.addEventListener('click', () => {
      const cmd = btn.dataset.cmd;
      if (cmd === 'H') { r().xlineMode = 'h'; setTool('xline'); }
      else if (cmd === 'V') { r().xlineMode = 'v'; setTool('xline'); }
      else if (cmd === 'XL') { r().xlineMode = 'through'; setTool('xline'); }
      else {
        const map = { CL: 'centerline', DIM: 'dim', LD: 'leader', HATCH: 'hatch', CN: 'corner', TR: 'trim', F: 'fillet', O: 'offset', AREA: 'area' };
        if (map[cmd]) setTool(map[cmd]);
      }
    });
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
  document.getElementById('btnSample').addEventListener('click', loadFlangeSample);

  document.getElementById('btnSaveJson').addEventListener('click', () => window.CADIO.exportJson());
  document.getElementById('btnOpenMulti').addEventListener('click', () => document.getElementById('fileInput').click());
  document.getElementById('fileInput').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    window.CADIO.importAnyFile(file, (fname, count, note) => {
      renderLayers();
      updatePropPanel();
      updateUndoRedoButtons();
      if (count > 0) zoomExtentsView();
      else drawNow();
      logCmd(`読込完了: ${fname} (${count}要素取り込み) ${note}`);
    });
    e.target.value = '';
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
    });
  });

  // Print / PDF Dialog
  const printModal = document.getElementById('printModal');
  const printPreviewCanvas = document.getElementById('printPreviewCanvas');
  function refreshPrintPreview() {
    const scaleMode = document.getElementById('printScale').value;
    document.getElementById('printCustomScaleRow').style.display = scaleMode === 'custom' ? 'flex' : 'none';
    window.CADIO.renderPrintCanvas(printPreviewCanvas, {
      paper: document.getElementById('printPaper').value,
      scaleMode,
      customScale: document.getElementById('printCustomScaleVal').value,
      filterMode: document.getElementById('printFilterMode').value,
      colorMode: document.getElementById('printColorMode').value
    });
  }

  document.getElementById('btnPrintDialog').addEventListener('click', () => {
    printModal.style.display = 'flex';
    refreshPrintPreview();
  });
  document.getElementById('btnClosePrint').addEventListener('click', () => { printModal.style.display = 'none'; });
  ['printPaper', 'printScale', 'printCustomScaleVal', 'printFilterMode', 'printColorMode'].forEach(id => {
    document.getElementById(id).addEventListener('change', refreshPrintPreview);
  });

  document.getElementById('btnDownloadPrintPng').addEventListener('click', () => {
    const hiRes = document.createElement('canvas');
    hiRes.width = 2400;
    window.CADIO.renderPrintCanvas(hiRes, {
      paper: document.getElementById('printPaper').value,
      scaleMode: document.getElementById('printScale').value,
      customScale: document.getElementById('printCustomScaleVal').value,
      filterMode: document.getElementById('printFilterMode').value,
      colorMode: document.getElementById('printColorMode').value
    });
    window.CADIO.exportPng(hiRes);
  });

  document.getElementById('btnExecutePrint').addEventListener('click', () => {
    const hiRes = document.createElement('canvas');
    hiRes.width = 2200;
    window.CADIO.renderPrintCanvas(hiRes, {
      paper: document.getElementById('printPaper').value,
      scaleMode: document.getElementById('printScale').value,
      customScale: document.getElementById('printCustomScaleVal').value,
      filterMode: document.getElementById('printFilterMode').value,
      colorMode: document.getElementById('printColorMode').value
    });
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

  // Help Modal
  const helpModal = document.getElementById('helpModal');
  document.getElementById('btnHelpDialog')?.addEventListener('click', () => { helpModal.style.display = 'flex'; });
  document.getElementById('btnCloseHelp')?.addEventListener('click', () => { helpModal.style.display = 'none'; });
  document.getElementById('btnCloseHelpBottom')?.addEventListener('click', () => { helpModal.style.display = 'none'; });

  document.getElementById('btnExportPng').addEventListener('click', () => window.CADIO.exportPng(canvas));
  document.getElementById('btnExportSvg').addEventListener('click', () => window.CADIO.exportSvg());
  document.getElementById('btnExportDxf').addEventListener('click', () => {
    window.CADIO.exportDxf();
    logCmd('AutoCAD / Jw_cad互換 DXF ファイルを出力しました');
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
  s().history = [];
  updateUndoRedoButtons();
})();
