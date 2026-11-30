window.CADGeom = (() => {
  const s = () => window.CADState;

  function worldToScreen(wx, wy) {
    return {
      x: s().view.panX + wx * s().view.scale,
      y: s().view.panY - wy * s().view.scale
    };
  }

  function screenToWorld(sx, sy) {
    return {
      x: (sx - s().view.panX) / s().view.scale,
      y: (s().view.panY - sy) / s().view.scale
    };
  }

  function dist(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  }

  function getDynamicGridStep() {
    const fixed = Number(s().settings.gridStep);
    if (fixed > 0) return fixed;
    const targetPx = 24;
    const rawStep = targetPx / Math.max(0.05, s().view.scale);
    const pow10 = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const norm = rawStep / pow10;
    if (norm < 1.5) return 1 * pow10;
    if (norm < 3.5) return 2 * pow10;
    if (norm < 7.5) return 5 * pow10;
    return 10 * pow10;
  }

  function getXlineSpan(ent, span = 100000) {
    const dx = ent.dx ?? 1;
    const dy = ent.dy ?? 0;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    return [
      { x: ent.x - ux * span, y: ent.y - uy * span },
      { x: ent.x + ux * span, y: ent.y + uy * span }
    ];
  }

  function getInfiniteLineIntersection(p1, p2, p3, p4) {
    const denom = (p4.y - p3.y) * (p2.x - p1.x) - (p4.x - p3.x) * (p2.y - p1.y);
    if (Math.abs(denom) < 1e-9) return null;
    const ua = ((p4.x - p3.x) * (p1.y - p3.y) - (p4.y - p3.y) * (p1.x - p3.x)) / denom;
    return { x: p1.x + ua * (p2.x - p1.x), y: p1.y + ua * (p2.y - p1.y) };
  }

  function getSegmentIntersection(p1, p2, p3, p4) {
    const denom = (p4.y - p3.y) * (p2.x - p1.x) - (p4.x - p3.x) * (p2.y - p1.y);
    if (Math.abs(denom) < 1e-9) return null;
    const ua = ((p4.x - p3.x) * (p1.y - p3.y) - (p4.y - p3.y) * (p1.x - p3.x)) / denom;
    const ub = ((p2.x - p1.x) * (p1.y - p3.y) - (p2.y - p1.y) * (p1.x - p3.x)) / denom;
    if (ua >= -1e-6 && ua <= 1 + 1e-6 && ub >= -1e-6 && ub <= 1 + 1e-6) {
      return { x: p1.x + ua * (p2.x - p1.x), y: p1.y + ua * (p2.y - p1.y), ua, ub };
    }
    return null;
  }

  function getEntitySegments(ent) {
    if (ent.type === 'line') return [[{ x: ent.x1, y: ent.y1 }, { x: ent.x2, y: ent.y2 }]];
    if (ent.type === 'xline') return [getXlineSpan(ent, 100000)];
    if (ent.type === 'rect') {
      const p1 = { x: ent.x, y: ent.y };
      const p2 = { x: ent.x + ent.w, y: ent.y };
      const p3 = { x: ent.x + ent.w, y: ent.y + ent.h };
      const p4 = { x: ent.x, y: ent.y + ent.h };
      return [[p1, p2], [p2, p3], [p3, p4], [p4, p1]];
    }
    if ((ent.type === 'polyline' || ent.type === 'hatch') && ent.points && ent.points.length > 1) {
      const segs = [];
      for (let i = 0; i < ent.points.length - 1; i++) {
        segs.push([ent.points[i], ent.points[i + 1]]);
      }
      if ((ent.closed || ent.type === 'hatch') && ent.points.length > 2) {
        segs.push([ent.points[ent.points.length - 1], ent.points[0]]);
      }
      return segs;
    }
    return [];
  }

  function computeSnap(rawWx, rawWy, forceRadiusPx = null) {
    let wx = rawWx;
    let wy = rawWy;
    const r = window.CADRuntime;
    const draftPoints = r.draftPoints;
    const orthoRef = draftPoints.length > 0 ? draftPoints[draftPoints.length - 1] : (r.isDraggingSelection ? r.dragStartWorld : null);

    if (s().settings.ortho && orthoRef && !forceRadiusPx) {
      if (Math.abs(wx - orthoRef.x) > Math.abs(wy - orthoRef.y)) wy = orthoRef.y;
      else wx = orthoRef.x;
    }

    const tolWorld = (forceRadiusPx || 12) / s().view.scale;
    let best = null;
    let minD = tolWorld;
    const osnapTypes = s().settings.osnapTypes || { endpoint: true, midpoint: true, center: true, intersection: true };
    const anyOsnap = forceRadiusPx ? true : (osnapTypes.endpoint || osnapTypes.midpoint || osnapTypes.center || osnapTypes.intersection);

    if (anyOsnap) {
      const candidates = [];
      const segments = [];

      for (const ent of s().entities) {
        const layer = s().layers.find(l => l.id === ent.layerId);
        if (layer && !layer.visible) continue;

        if (ent.type === 'line') {
          if (forceRadiusPx || osnapTypes.endpoint) {
            candidates.push({ x: ent.x1, y: ent.y1, type: '端点' });
            candidates.push({ x: ent.x2, y: ent.y2, type: '端点' });
          }
          if (forceRadiusPx || osnapTypes.midpoint) {
            candidates.push({ x: (ent.x1 + ent.x2) / 2, y: (ent.y1 + ent.y2) / 2, type: '中点' });
          }
        } else if (ent.type === 'dim') {
          if (forceRadiusPx || osnapTypes.endpoint) {
            candidates.push({ x: ent.x1, y: ent.y1, type: '端点' });
            candidates.push({ x: ent.x2, y: ent.y2, type: '端点' });
          }
        } else if (ent.type === 'xline') {
          if (forceRadiusPx || osnapTypes.endpoint) {
            candidates.push({ x: ent.x, y: ent.y, type: '基準点' });
          }
        } else if (ent.type === 'rect') {
          const pts = [
            { x: ent.x, y: ent.y },
            { x: ent.x + ent.w, y: ent.y },
            { x: ent.x + ent.w, y: ent.y + ent.h },
            { x: ent.x, y: ent.y + ent.h }
          ];
          pts.forEach((p, i) => {
            if (forceRadiusPx || osnapTypes.endpoint) candidates.push({ x: p.x, y: p.y, type: '端点' });
            if (forceRadiusPx || osnapTypes.midpoint) {
              const next = pts[(i + 1) % 4];
              candidates.push({ x: (p.x + next.x) / 2, y: (p.y + next.y) / 2, type: '中点' });
            }
          });
          if (forceRadiusPx || osnapTypes.center) {
            candidates.push({ x: ent.x + ent.w / 2, y: ent.y + ent.h / 2, type: '中心' });
          }
        } else if (ent.type === 'circle' || ent.type === 'arc') {
          if (forceRadiusPx || osnapTypes.center) {
            candidates.push({ x: ent.cx, y: ent.cy, type: '中心' });
          }
          if (ent.type === 'circle' && (forceRadiusPx || osnapTypes.endpoint)) {
            candidates.push({ x: ent.cx + ent.r, y: ent.cy, type: '四半円点' });
            candidates.push({ x: ent.cx - ent.r, y: ent.cy, type: '四半円点' });
            candidates.push({ x: ent.cx, y: ent.cy + ent.r, type: '四半円点' });
            candidates.push({ x: ent.cx, y: ent.cy - ent.r, type: '四半円点' });
          }
          if (ent.type === 'arc' && (forceRadiusPx || osnapTypes.endpoint)) {
            candidates.push({ x: ent.cx + ent.r * Math.cos(ent.startAngle), y: ent.cy + ent.r * Math.sin(ent.startAngle), type: '端点' });
            candidates.push({ x: ent.cx + ent.r * Math.cos(ent.endAngle), y: ent.cy + ent.r * Math.sin(ent.endAngle), type: '端点' });
          }
        } else if (ent.type === 'polyline' || ent.type === 'hatch') {
          (ent.points || []).forEach((p, i) => {
            if (forceRadiusPx || osnapTypes.endpoint) candidates.push({ x: p.x, y: p.y, type: '端点' });
            if ((forceRadiusPx || osnapTypes.midpoint) && i < ent.points.length - 1) {
              const n = ent.points[i + 1];
              candidates.push({ x: (p.x + n.x) / 2, y: (p.y + n.y) / 2, type: '中点' });
            }
          });
        } else if (ent.type === 'point') {
          if (forceRadiusPx || osnapTypes.endpoint) candidates.push({ x: ent.x, y: ent.y, type: '点' });
        }
        if (forceRadiusPx || osnapTypes.intersection) {
          segments.push(...getEntitySegments(ent));
        }
      }

      if (forceRadiusPx || osnapTypes.intersection) {
        for (let i = 0; i < segments.length; i++) {
          for (let j = i + 1; j < segments.length; j++) {
            const inter = getSegmentIntersection(segments[i][0], segments[i][1], segments[j][0], segments[j][1]);
            if (inter) candidates.push({ x: inter.x, y: inter.y, type: '交点' });
          }
        }
      }

      for (const c of candidates) {
        const d = dist(wx, wy, c.x, c.y);
        if (d < minD) {
          minD = d;
          best = c;
        }
      }
    }

    if (best) return { x: best.x, y: best.y, type: best.type, snapped: true };
    if (forceRadiusPx) return null;

    if (s().settings.gridSnap && s().settings.grid) {
      const step = getDynamicGridStep();
      const gx = Math.round(wx / step) * step;
      const gy = Math.round(wy / step) * step;
      if (dist(wx, wy, gx, gy) < tolWorld * 1.35) {
        return { x: gx, y: gy, type: 'グリッド', snapped: false };
      }
    }

    return { x: wx, y: wy, type: null, snapped: false };
  }

  function calcArcFrom3Points(p1, p2, p3) {
    const x1 = p1.x, y1 = p1.y, x2 = p2.x, y2 = p2.y, x3 = p3.x, y3 = p3.y;
    const D = 2 * (x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2));
    if (Math.abs(D) < 1e-6) return null;
    const cx = ((x1 * x1 + y1 * y1) * (y2 - y3) + (x2 * x2 + y2 * y2) * (y3 - y1) + (x3 * x3 + y3 * y3) * (y1 - y2)) / D;
    const cy = ((x1 * x1 + y1 * y1) * (x3 - x2) + (x2 * x2 + y2 * y2) * (x1 - x3) + (x3 * x3 + y3 * y3) * (x2 - x1)) / D;
    const r = dist(cx, cy, x1, y1);
    const a1 = Math.atan2(y1 - cy, x1 - cx);
    const a3 = Math.atan2(y3 - cy, x3 - cx);
    const cross = (x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1);
    return cross > 0 ? { cx, cy, r, startAngle: a1, endAngle: a3 } : { cx, cy, r, startAngle: a3, endAngle: a1 };
  }

  function pointToSegmentDist(px, py, x1, y1, x2, y2) {
    const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
    if (l2 === 0) return dist(px, py, x1, y1);
    let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
    t = Math.max(0, Math.min(1, t));
    return dist(px, py, x1 + t * (x2 - x1), y1 + t * (y2 - y1));
  }

  function pointInPolygon(px, py, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i].x, yi = pts[i].y;
      const xj = pts[j].x, yj = pts[j].y;
      const intersect = ((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / ((yj - yi) || 1e-12) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function hitTestEntity(ent, wx, wy, tol) {
    if (ent.type === 'line') {
      return pointToSegmentDist(wx, wy, ent.x1, ent.y1, ent.x2, ent.y2) < tol;
    }
    if (ent.type === 'dim') {
      if (pointToSegmentDist(wx, wy, ent.x1, ent.y1, ent.x2, ent.y2) < tol) return true;
      const { d1, d2 } = getDimPoints(ent);
      return pointToSegmentDist(wx, wy, d1.x, d1.y, d2.x, d2.y) < tol;
    }
    if (ent.type === 'xline') {
      const [pA, pB] = getXlineSpan(ent, 100000);
      return pointToSegmentDist(wx, wy, pA.x, pA.y, pB.x, pB.y) < tol;
    }
    if (ent.type === 'rect') {
      return getEntitySegments(ent).some(seg => pointToSegmentDist(wx, wy, seg[0].x, seg[0].y, seg[1].x, seg[1].y) < tol);
    }
    if (ent.type === 'circle') {
      return Math.abs(dist(wx, wy, ent.cx, ent.cy) - ent.r) < tol || dist(wx, wy, ent.cx, ent.cy) < tol;
    }
    if (ent.type === 'arc') {
      return Math.abs(dist(wx, wy, ent.cx, ent.cy) - ent.r) < tol;
    }
    if (ent.type === 'polyline') {
      return getEntitySegments(ent).some(seg => pointToSegmentDist(wx, wy, seg[0].x, seg[0].y, seg[1].x, seg[1].y) < tol);
    }
    if (ent.type === 'hatch') {
      if (ent.shape === 'circle') return dist(wx, wy, ent.cx, ent.cy) <= ent.r + tol;
      if (ent.points && ent.points.length >= 3) {
        if (pointInPolygon(wx, wy, ent.points)) return true;
        return getEntitySegments(ent).some(seg => pointToSegmentDist(wx, wy, seg[0].x, seg[0].y, seg[1].x, seg[1].y) < tol);
      }
    }
    if (ent.type === 'leader') {
      const pts = ent.points || [];
      for (let i = 0; i < pts.length - 1; i++) {
        if (pointToSegmentDist(wx, wy, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y) < tol) return true;
      }
      const last = pts[pts.length - 1];
      if (last) {
        const dir = (last.x >= (pts[pts.length - 2]?.x ?? last.x)) ? 1 : -1;
        if (pointToSegmentDist(wx, wy, last.x, last.y, last.x + dir * 20, last.y) < tol) return true;
        if (dist(wx, wy, last.x + dir * 8, last.y + 4) < tol * 3) return true;
      }
      return false;
    }
    if (ent.type === 'text') {
      const h = ent.height || 10;
      const wEst = (ent.text || 'TEXT').length * h * 0.6;
      return wx >= ent.x - tol && wx <= ent.x + wEst + tol && wy >= ent.y - tol && wy <= ent.y + h + tol;
    }
    if (ent.type === 'point') {
      return dist(wx, wy, ent.x, ent.y) < tol * 2.5;
    }
    return false;
  }

  function getDimPoints(ent) {
    const dx = ent.x2 - ent.x1;
    const dy = ent.y2 - ent.y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const off = ent.offset ?? 15;
    return {
      d1: { x: ent.x1 + nx * off, y: ent.y1 + ny * off },
      d2: { x: ent.x2 + nx * off, y: ent.y2 + ny * off },
      nx,
      ny
    };
  }

  function getEntityGrips(ent) {
    if (ent.type === 'line') return [
      { x: ent.x1, y: ent.y1 },
      { x: (ent.x1 + ent.x2) / 2, y: (ent.y1 + ent.y2) / 2 },
      { x: ent.x2, y: ent.y2 }
    ];
    if (ent.type === 'dim') {
      const { d1, d2 } = getDimPoints(ent);
      return [{ x: ent.x1, y: ent.y1 }, { x: ent.x2, y: ent.y2 }, { x: (d1.x + d2.x) / 2, y: (d1.y + d2.y) / 2 }];
    }
    if (ent.type === 'xline') {
      const dx = ent.dx ?? 1, dy = ent.dy ?? 0;
      const len = Math.hypot(dx, dy) || 1;
      return [{ x: ent.x, y: ent.y }, { x: ent.x + (dx / len) * 40, y: ent.y + (dy / len) * 40 }];
    }
    if (ent.type === 'rect') {
      return [
        { x: ent.x, y: ent.y },
        { x: ent.x + ent.w, y: ent.y },
        { x: ent.x + ent.w, y: ent.y + ent.h },
        { x: ent.x, y: ent.y + ent.h }
      ];
    }
    if (ent.type === 'circle') return [
      { x: ent.cx, y: ent.cy },
      { x: ent.cx + ent.r, y: ent.cy },
      { x: ent.cx - ent.r, y: ent.cy },
      { x: ent.cx, y: ent.cy + ent.r },
      { x: ent.cx, y: ent.cy - ent.r }
    ];
    if (ent.type === 'polyline' || ent.type === 'leader' || ent.type === 'hatch') return (ent.points || []).map(p => ({ x: p.x, y: p.y }));
    if (ent.type === 'text' || ent.type === 'point') return [{ x: ent.x, y: ent.y }];
    return [];
  }

  function transformEntity(ent, fn) {
    const clone = JSON.parse(JSON.stringify(ent));
    if (clone.type === 'xline') {
      const pBase = fn(clone.x, clone.y);
      const pTip = fn(clone.x + (clone.dx ?? 1), clone.y + (clone.dy ?? 0));
      clone.x = pBase.x; clone.y = pBase.y;
      clone.dx = pTip.x - pBase.x; clone.dy = pTip.y - pBase.y;
    } else if (clone.type === 'line' || clone.type === 'dim') {
      const p1 = fn(clone.x1, clone.y1);
      const p2 = fn(clone.x2, clone.y2);
      clone.x1 = p1.x; clone.y1 = p1.y; clone.x2 = p2.x; clone.y2 = p2.y;
    } else if (clone.type === 'rect') {
      const p1 = fn(clone.x, clone.y);
      const p2 = fn(clone.x + clone.w, clone.y + clone.h);
      clone.x = Math.min(p1.x, p2.x);
      clone.y = Math.min(p1.y, p2.y);
      clone.w = Math.abs(p2.x - p1.x);
      clone.h = Math.abs(p2.y - p1.y);
    } else if (clone.type === 'circle' || (clone.type === 'hatch' && clone.shape === 'circle')) {
      const c = fn(clone.cx, clone.cy);
      clone.cx = c.x; clone.cy = c.y;
    } else if (clone.type === 'arc') {
      const c = fn(clone.cx, clone.cy);
      const sPt = fn(clone.cx + clone.r * Math.cos(clone.startAngle), clone.cy + clone.r * Math.sin(clone.startAngle));
      const ePt = fn(clone.cx + clone.r * Math.cos(clone.endAngle), clone.cy + clone.r * Math.sin(clone.endAngle));
      clone.cx = c.x; clone.cy = c.y;
      clone.startAngle = Math.atan2(sPt.y - c.y, sPt.x - c.x);
      clone.endAngle = Math.atan2(ePt.y - c.y, ePt.x - c.x);
    } else if (clone.type === 'polyline' || clone.type === 'leader' || clone.type === 'hatch') {
      clone.points = (clone.points || []).map(p => fn(p.x, p.y));
    } else if (clone.type === 'text' || clone.type === 'point') {
      const p = fn(clone.x, clone.y);
      clone.x = p.x; clone.y = p.y;
    }
    return clone;
  }

  function applyOffset(ent, distVal, clickPt) {
    if (ent.type === 'xline') {
      const dx = ent.dx ?? 1, dy = ent.dy ?? 0;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const side = ((clickPt.x - ent.x) * nx + (clickPt.y - ent.y) * ny) >= 0 ? 1 : -1;
      return { ...ent, id: window.uid(), x: ent.x + nx * distVal * side, y: ent.y + ny * distVal * side };
    }
    if (ent.type === 'line') {
      const dx = ent.x2 - ent.x1, dy = ent.y2 - ent.y1;
      const len = Math.hypot(dx, dy);
      if (len < 1e-6) return null;
      const nx = -dy / len, ny = dx / len;
      const side = ((clickPt.x - ent.x1) * nx + (clickPt.y - ent.y1) * ny) >= 0 ? 1 : -1;
      return {
        ...ent, id: window.uid(),
        x1: ent.x1 + nx * distVal * side, y1: ent.y1 + ny * distVal * side,
        x2: ent.x2 + nx * distVal * side, y2: ent.y2 + ny * distVal * side
      };
    }
    if (ent.type === 'circle') {
      const d = dist(clickPt.x, clickPt.y, ent.cx, ent.cy);
      const newR = d > ent.r ? ent.r + distVal : Math.max(0.5, ent.r - distVal);
      return { ...ent, id: window.uid(), r: newR };
    }
    if (ent.type === 'rect') {
      const inside = clickPt.x > ent.x && clickPt.x < ent.x + ent.w && clickPt.y > ent.y && clickPt.y < ent.y + ent.h;
      const delta = inside ? -distVal : distVal;
      return {
        ...ent, id: window.uid(),
        x: ent.x - delta, y: ent.y - delta,
        w: Math.max(1, ent.w + delta * 2), h: Math.max(1, ent.h + delta * 2)
      };
    }
    return null;
  }

  function calcPolygonAreaAndPerimeter(pts, closed = true) {
    if (!pts || pts.length < 3) return { area: 0, perimeter: 0 };
    let area2 = 0;
    let perim = 0;
    for (let i = 0; i < pts.length; i++) {
      const p1 = pts[i];
      const p2 = pts[(i + 1) % pts.length];
      area2 += p1.x * p2.y - p2.x * p1.y;
      if (closed || i < pts.length - 1) perim += dist(p1.x, p1.y, p2.x, p2.y);
    }
    return { area: Math.abs(area2) / 2, perimeter: perim };
  }

  function getEntityAreaInfo(ent) {
    if (ent.type === 'rect') {
      return { area: Math.abs(ent.w * ent.h), perimeter: 2 * (Math.abs(ent.w) + Math.abs(ent.h)) };
    }
    if (ent.type === 'circle') {
      return { area: Math.PI * ent.r * ent.r, perimeter: 2 * Math.PI * ent.r };
    }
    if (ent.type === 'hatch' && ent.shape === 'circle') {
      return { area: Math.PI * ent.r * ent.r, perimeter: 2 * Math.PI * ent.r };
    }
    if ((ent.type === 'polyline' || ent.type === 'hatch') && ent.points && ent.points.length >= 3) {
      return calcPolygonAreaAndPerimeter(ent.points, true);
    }
    return null;
  }

  function getDrawingBounds(entities) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const include = (x, y) => {
      if (typeof x !== 'number' || typeof y !== 'number' || Number.isNaN(x) || Number.isNaN(y)) return;
      minX = Math.min(minX, x); minY = Math.min(minY, y);
      maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
    };
    for (const ent of entities) {
      if (ent.type === 'line' || ent.type === 'dim') {
        include(ent.x1, ent.y1); include(ent.x2, ent.y2);
      } else if (ent.type === 'xline') {
        include(ent.x, ent.y);
      } else if (ent.type === 'rect') {
        include(ent.x, ent.y); include(ent.x + ent.w, ent.y + ent.h);
      } else if (ent.type === 'circle' || ent.type === 'arc' || (ent.type === 'hatch' && ent.shape === 'circle')) {
        include(ent.cx - ent.r, ent.cy - ent.r); include(ent.cx + ent.r, ent.cy + ent.r);
      } else if (ent.type === 'polyline' || ent.type === 'leader' || ent.type === 'hatch') {
        (ent.points || []).forEach(p => include(p.x, p.y));
      } else if (ent.type === 'text' || ent.type === 'point') {
        include(ent.x, ent.y);
      }
    }
    if (!Number.isFinite(minX)) return { minX: -120, minY: -90, maxX: 120, maxY: 90 };
    return { minX, minY, maxX, maxY };
  }

  return {
    worldToScreen,
    screenToWorld,
    dist,
    getDynamicGridStep,
    getXlineSpan,
    getInfiniteLineIntersection,
    getSegmentIntersection,
    getEntitySegments,
    computeSnap,
    calcArcFrom3Points,
    pointToSegmentDist,
    hitTestEntity,
    getDimPoints,
    getEntityGrips,
    transformEntity,
    applyOffset,
    calcPolygonAreaAndPerimeter,
    getEntityAreaInfo,
    getDrawingBounds
  };
})();
