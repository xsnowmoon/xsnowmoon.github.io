window.CADRenderer = (() => {
  const s = () => window.CADState;
  const r = () => window.CADRuntime;
  const g = () => window.CADGeom;

  function applyLineStyle(ctx, lineType) {
    if (lineType === 'dashed') ctx.setLineDash([8, 5]);
    else if (lineType === 'center') ctx.setLineDash([14, 4, 3, 4]);
    else ctx.setLineDash([]);
  }

  function drawGrid(ctx, width, height) {
    const step = g().getDynamicGridStep();
    const topLeft = g().screenToWorld(0, 0);
    const botRight = g().screenToWorld(width, height);

    const startX = Math.floor(topLeft.x / step) * step;
    const endX = Math.ceil(botRight.x / step) * step;
    const startY = Math.floor(botRight.y / step) * step;
    const endY = Math.ceil(topLeft.y / step) * step;

    ctx.lineWidth = 1;
    for (let x = startX; x <= endX; x += step) {
      const sx = g().worldToScreen(x, 0).x;
      const isMajor = Math.abs(Math.round(x / step) % 5) === 0;
      ctx.strokeStyle = isMajor ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)';
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, height);
      ctx.stroke();
    }
    for (let y = startY; y <= endY; y += step) {
      const sy = g().worldToScreen(0, y).y;
      const isMajor = Math.abs(Math.round(y / step) % 5) === 0;
      ctx.strokeStyle = isMajor ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)';
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(width, sy);
      ctx.stroke();
    }
  }

  function drawXline(ctx, ent, color, isSelected) {
    const [pW1, pW2] = g().getXlineSpan(ent, 100000);
    const p1 = g().worldToScreen(pW1.x, pW1.y);
    const p2 = g().worldToScreen(pW2.x, pW2.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = isSelected ? 1.8 : 1.0;
    ctx.setLineDash(ent.lineType === 'center' ? [14, 4, 3, 4] : [8, 6]);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawLeader(ctx, ent, color) {
    const pts = ent.points || [];
    if (pts.length < 2) return;
    const screenPts = pts.map(p => g().worldToScreen(p.x, p.y));

    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([]);

    ctx.beginPath();
    screenPts.forEach((sp, i) => {
      if (i === 0) ctx.moveTo(sp.x, sp.y);
      else ctx.lineTo(sp.x, sp.y);
    });

    const pStart = screenPts[0];
    const pElbow = screenPts[1];
    const pLast = screenPts[screenPts.length - 1];
    const prev = screenPts[screenPts.length - 2] || pStart;
    const dir = (pLast.x >= prev.x) ? 1 : -1;
    const shelfLen = Math.max(18, 18 * Math.min(1.5, s().view.scale / 2));
    const pShelfEnd = { x: pLast.x + dir * shelfLen, y: pLast.y };

    ctx.moveTo(pLast.x, pLast.y);
    ctx.lineTo(pShelfEnd.x, pShelfEnd.y);
    ctx.stroke();

    // Arrowhead at pStart pointing from pElbow -> pStart
    const ang = Math.atan2(pStart.y - pElbow.y, pStart.x - pElbow.x);
    const headLen = 9;
    ctx.beginPath();
    ctx.moveTo(pStart.x, pStart.y);
    ctx.lineTo(pStart.x - headLen * Math.cos(ang - Math.PI / 6), pStart.y - headLen * Math.sin(ang - Math.PI / 6));
    ctx.lineTo(pStart.x - headLen * Math.cos(ang + Math.PI / 6), pStart.y - headLen * Math.sin(ang + Math.PI / 6));
    ctx.closePath();
    ctx.fill();

    const fontSize = Math.max(11, (ent.height || 8) * s().view.scale);
    ctx.font = `${fontSize}px sans-serif`;
    const label = ent.text || '注記';
    const textX = dir > 0 ? pLast.x + 4 : pShelfEnd.x + 4;
    ctx.fillText(label, textX, pLast.y - 4);
  }

  function drawDimension(ctx, ent, color) {
    const p1 = g().worldToScreen(ent.x1, ent.y1);
    const p2 = g().worldToScreen(ent.x2, ent.y2);
    const offsetPx = (ent.offset || 15) * s().view.scale;
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const lenPx = Math.hypot(dx, dy);
    if (lenPx < 1) return;
    const nx = -dy / lenPx;
    const ny = dx / lenPx;

    const d1 = { x: p1.x + nx * offsetPx, y: p1.y + ny * offsetPx };
    const d2 = { x: p2.x + nx * offsetPx, y: p2.y + ny * offsetPx };

    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(d1.x + nx * 4, d1.y + ny * 4);
    ctx.moveTo(p2.x, p2.y);
    ctx.lineTo(d2.x + nx * 4, d2.y + ny * 4);
    ctx.moveTo(d1.x, d1.y);
    ctx.lineTo(d2.x, d2.y);
    ctx.stroke();

    [d1, d2].forEach(pt => {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });

    const realDist = g().dist(ent.x1, ent.y1, ent.x2, ent.y2).toFixed(2);
    const midX = (d1.x + d2.x) / 2;
    const midY = (d1.y + d2.y) / 2;
    ctx.font = '12px Consolas, monospace';
    ctx.fillText(`${realDist} mm`, midX + 4, midY - 4);
  }

  function drawEntity(ctx, ent, color, isSelected) {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = isSelected ? 2.2 : (ent.lineWidth || 1.5);
    applyLineStyle(ctx, ent.lineType);

    if (ent.type === 'xline') {
      drawXline(ctx, ent, color, isSelected);
    } else if (ent.type === 'line') {
      const p1 = g().worldToScreen(ent.x1, ent.y1);
      const p2 = g().worldToScreen(ent.x2, ent.y2);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    } else if (ent.type === 'rect') {
      const p1 = g().worldToScreen(ent.x, ent.y);
      const p2 = g().worldToScreen(ent.x + ent.w, ent.y + ent.h);
      ctx.strokeRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
    } else if (ent.type === 'circle') {
      const c = g().worldToScreen(ent.cx, ent.cy);
      ctx.beginPath();
      ctx.arc(c.x, c.y, ent.r * s().view.scale, 0, Math.PI * 2);
      ctx.stroke();
    } else if (ent.type === 'arc') {
      const c = g().worldToScreen(ent.cx, ent.cy);
      ctx.beginPath();
      ctx.arc(c.x, c.y, ent.r * s().view.scale, -ent.endAngle, -ent.startAngle);
      ctx.stroke();
    } else if (ent.type === 'polyline' && ent.points.length > 1) {
      ctx.beginPath();
      ent.points.forEach((pt, idx) => {
        const sp = g().worldToScreen(pt.x, pt.y);
        if (idx === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      });
      if (ent.closed) ctx.closePath();
      ctx.stroke();
    } else if (ent.type === 'text') {
      const sp = g().worldToScreen(ent.x, ent.y);
      ctx.setLineDash([]);
      const fontSize = Math.max(10, (ent.height || 10) * s().view.scale);
      ctx.font = `${fontSize}px sans-serif`;
      ctx.fillText(ent.text, sp.x, sp.y);
    } else if (ent.type === 'dim') {
      drawDimension(ctx, ent, color);
    } else if (ent.type === 'leader') {
      drawLeader(ctx, ent, color);
    }
    ctx.setLineDash([]);
  }

  function drawDynamicHud(ctx, p1, p2) {
    const d = g().dist(p1.x, p1.y, p2.x, p2.y);
    const ang = Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180 / Math.PI;
    const sp = g().worldToScreen(p2.x, p2.y);
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(17, 24, 39, 0.85)';
    ctx.fillRect(sp.x + 10, sp.y - 26, 125, 20);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '11px Consolas, monospace';
    ctx.fillText(`${d.toFixed(1)}mm ∠${ang.toFixed(1)}°`, sp.x + 14, sp.y - 12);
  }

  function drawToolPreview(ctx) {
    const pointer = r().pointer;
    const draftPoints = r().draftPoints;
    const cur = { x: pointer.snapWx, y: pointer.snapWy };
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);

    if (s().tool === 'line' && draftPoints.length === 1) {
      const p1 = g().worldToScreen(draftPoints[0].x, draftPoints[0].y);
      const p2 = g().worldToScreen(cur.x, cur.y);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      drawDynamicHud(ctx, draftPoints[0], cur);
    } else if (s().tool === 'polyline' && draftPoints.length >= 1) {
      ctx.beginPath();
      draftPoints.forEach((pt, i) => {
        const sp = g().worldToScreen(pt.x, pt.y);
        if (i === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      });
      const spCur = g().worldToScreen(cur.x, cur.y);
      ctx.lineTo(spCur.x, spCur.y);
      ctx.stroke();
      drawDynamicHud(ctx, draftPoints[draftPoints.length - 1], cur);
    } else if (s().tool === 'rect' && draftPoints.length === 1) {
      const p1 = g().worldToScreen(draftPoints[0].x, draftPoints[0].y);
      const p2 = g().worldToScreen(cur.x, cur.y);
      ctx.strokeRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
      drawDynamicHud(ctx, draftPoints[0], cur);
    } else if (s().tool === 'circle' && draftPoints.length === 1) {
      const c = g().worldToScreen(draftPoints[0].x, draftPoints[0].y);
      const rad = g().dist(draftPoints[0].x, draftPoints[0].y, cur.x, cur.y);
      ctx.beginPath();
      ctx.arc(c.x, c.y, rad * s().view.scale, 0, Math.PI * 2);
      ctx.stroke();
      const spCur = g().worldToScreen(cur.x, cur.y);
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(spCur.x, spCur.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(`R = ${rad.toFixed(2)}`, spCur.x + 8, spCur.y - 8);
    } else if (s().tool === 'arc' && draftPoints.length >= 1) {
      if (draftPoints.length === 1) {
        const p1 = g().worldToScreen(draftPoints[0].x, draftPoints[0].y);
        const p2 = g().worldToScreen(cur.x, cur.y);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      } else if (draftPoints.length === 2) {
        const arc = g().calcArcFrom3Points(draftPoints[0], draftPoints[1], cur);
        if (arc) {
          const c = g().worldToScreen(arc.cx, arc.cy);
          ctx.beginPath();
          ctx.arc(c.x, c.y, arc.r * s().view.scale, -arc.endAngle, -arc.startAngle);
          ctx.stroke();
        }
      }
    } else if (s().tool === 'dim' && draftPoints.length === 1) {
      drawDimension(ctx, { x1: draftPoints[0].x, y1: draftPoints[0].y, x2: cur.x, y2: cur.y, offset: 15 }, '#34d399');
    } else if (s().tool === 'leader' && draftPoints.length >= 1) {
      const previewPts = [...draftPoints, cur];
      drawLeader(ctx, { points: previewPts, text: r().leaderText || 'Φ...', height: 8 }, '#34d399');
    } else if (s().tool === 'xline') {
      if (r().xlineMode === 'h' && draftPoints.length === 0) {
        drawXline(ctx, { x: cur.x, y: cur.y, dx: 1, dy: 0, lineType: 'dashed' }, '#38bdf8', false);
      } else if (r().xlineMode === 'v' && draftPoints.length === 0) {
        drawXline(ctx, { x: cur.x, y: cur.y, dx: 0, dy: 1, lineType: 'dashed' }, '#38bdf8', false);
      } else if (r().xlineMode === 'angle' && draftPoints.length === 0) {
        const rad = (r().xlineAngle || 45) * Math.PI / 180;
        drawXline(ctx, { x: cur.x, y: cur.y, dx: Math.cos(rad), dy: Math.sin(rad), lineType: 'dashed' }, '#38bdf8', false);
      } else if (draftPoints.length === 1) {
        const dx = cur.x - draftPoints[0].x;
        const dy = cur.y - draftPoints[0].y;
        if (Math.hypot(dx, dy) > 1e-5) {
          drawXline(ctx, { x: draftPoints[0].x, y: draftPoints[0].y, dx, dy, lineType: 'dashed' }, '#38bdf8', false);
        }
      }
    } else if (['move', 'copy', 'rotate', 'mirror', 'measure'].includes(s().tool) && draftPoints.length === 1) {
      const p1 = g().worldToScreen(draftPoints[0].x, draftPoints[0].y);
      const p2 = g().worldToScreen(cur.x, cur.y);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      drawDynamicHud(ctx, draftPoints[0], cur);
    }
    ctx.setLineDash([]);
  }

  function drawGrips(ctx, ent) {
    const grips = g().getEntityGrips(ent);
    ctx.fillStyle = '#3b82f6';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    grips.forEach(pt => {
      const sp = g().worldToScreen(pt.x, pt.y);
      ctx.fillRect(sp.x - 4, sp.y - 4, 8, 8);
      ctx.strokeRect(sp.x - 4, sp.y - 4, 8, 8);
    });
  }

  function render(canvas, ctx) {
    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    if (s().settings.grid) drawGrid(ctx, width, height);

    const origin = g().worldToScreen(0, 0);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
    ctx.beginPath();
    ctx.moveTo(0, origin.y);
    ctx.lineTo(width, origin.y);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
    ctx.beginPath();
    ctx.moveTo(origin.x, 0);
    ctx.lineTo(origin.x, height);
    ctx.stroke();

    for (const ent of s().entities) {
      const layer = s().layers.find(l => l.id === ent.layerId) || s().layers[0];
      if (!layer || !layer.visible) continue;
      const isSelected = s().selectedIds.has(ent.id);
      drawEntity(ctx, ent, isSelected ? '#3b82f6' : (ent.color || layer.color), isSelected);
    }

    drawToolPreview(ctx);

    if (s().tool === 'select' && s().selectedIds.size > 0) {
      for (const id of s().selectedIds) {
        const ent = s().entities.find(e => e.id === id);
        if (ent) drawGrips(ctx, ent);
      }
    }

    const boxSelect = r().boxSelect;
    if (boxSelect) {
      const s1 = g().worldToScreen(boxSelect.x1, boxSelect.y1);
      const s2 = g().worldToScreen(boxSelect.x2, boxSelect.y2);
      const isCrossing = boxSelect.x2 < boxSelect.x1;
      ctx.fillStyle = isCrossing ? 'rgba(16, 185, 129, 0.12)' : 'rgba(59, 130, 246, 0.12)';
      ctx.strokeStyle = isCrossing ? '#10b981' : '#3b82f6';
      ctx.setLineDash(isCrossing ? [4, 4] : []);
      ctx.lineWidth = 1;
      ctx.fillRect(s1.x, s1.y, s2.x - s1.x, s2.y - s1.y);
      ctx.strokeRect(s1.x, s1.y, s2.x - s1.x, s2.y - s1.y);
      ctx.setLineDash([]);
    }

    const pointer = r().pointer;
    if (pointer.snapType) {
      const sp = g().worldToScreen(pointer.snapWx, pointer.snapWy);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.setLineDash([]);
      ctx.beginPath();
      if (pointer.snapType === '端点') {
        ctx.strokeRect(sp.x - 5, sp.y - 5, 10, 10);
      } else if (pointer.snapType === '中点') {
        ctx.moveTo(sp.x, sp.y - 6);
        ctx.lineTo(sp.x + 6, sp.y + 5);
        ctx.lineTo(sp.x - 6, sp.y + 5);
        ctx.closePath();
        ctx.stroke();
      } else if (pointer.snapType === '中心' || pointer.snapType === '四半円点') {
        ctx.arc(sp.x, sp.y, 5, 0, Math.PI * 2);
        ctx.stroke();
      } else if (pointer.snapType === '交点') {
        ctx.moveTo(sp.x - 5, sp.y - 5);
        ctx.lineTo(sp.x + 5, sp.y + 5);
        ctx.moveTo(sp.x + 5, sp.y - 5);
        ctx.lineTo(sp.x - 5, sp.y + 5);
        ctx.stroke();
      } else {
        ctx.arc(sp.x, sp.y, 3, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  return { render };
})();
