window.CADRenderer = (() => {
  const s = () => window.CADState;
  const r = () => window.CADRuntime;
  const g = () => window.CADGeom;

  const CLOCK_ITEMS = [
    '12時: 線分', '1時: 円', '2時: 円弧', '3時: 矩形', '4時: 連続線', '5時: 中心線',
    '6時: 寸法', '7時: 文字', '8時: 移動', '9時: 複写', '10時: 回転', '11時: 削除'
  ];

  function applyLineStyle(ctx, lineType) {
    if (lineType === 'dashed') ctx.setLineDash([8, 5]);
    else if (lineType === 'center') ctx.setLineDash([14, 4, 3, 4]);
    else ctx.setLineDash([]);
  }

  function getStrokePx(ent, layer, isSelected, printPxPerMm) {
    const mm = Number(ent.lineWidth || (layer && layer.lineWidth) || 0.25);
    if (printPxPerMm) {
      // 印刷用：線幅(mm)を用紙上の実寸pxに換算し、細すぎて消える線を最低1pxまで底上げする
      const px = Math.max(1.0, mm * printPxPerMm);
      return isSelected ? px + 1.1 : px;
    }
    const basePx = Math.max(1.0, mm * 5.2);
    return isSelected ? basePx + 1.1 : basePx;
  }

  /* ライト表示では白・薄い色の線を濃い色に置き換えて見えるようにする */
  function themeColor(c) {
    try {
      if (!window.__okTheme || window.__okTheme.get().mode !== 'light') return c;
    } catch (e) { return c; }
    if (!c || typeof c !== 'string') return c;
    var m = c.match(/^#([0-9a-fA-F]{6})$/);
    if (!m) return c;
    var n = parseInt(m[1], 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    var lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    if (lum > 200) return '#1f2937';
    if (lum > 165) return '#475569';
    return c;
  }
  function gridColor(major) {
    var light = false;
    try { light = window.__okTheme && window.__okTheme.get().mode === 'light'; } catch (e) {}
    return light ? (major ? 'rgba(0,0,0,0.16)' : 'rgba(0,0,0,0.07)')
                 : (major ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.035)');
  }
  function drawGrid(ctx, width, height, toScreen, toWorld) {
    let step = g().getDynamicGridStep();
    // 2.31: 都市計画スケール (scale 0.001 級) では固定間隔のままだと線が
    // 数万本になるため、画面内の本数が約300本以下になるよう間隔を広げる。
    // 通常の倍率では span/step が小さく、この処理は働かない。
    const tl0 = toWorld(0, 0);
    const br0 = toWorld(width, height);
    const span0 = Math.max(Math.abs(br0.x - tl0.x), Math.abs(tl0.y - br0.y));
    while (span0 / step > 300) step *= 2;
    const topLeft = toWorld(0, 0);
    const botRight = toWorld(width, height);

    const startX = Math.floor(topLeft.x / step) * step;
    const endX = Math.ceil(botRight.x / step) * step;
    const startY = Math.floor(botRight.y / step) * step;
    const endY = Math.ceil(topLeft.y / step) * step;

    ctx.lineWidth = 1;
    for (let x = startX; x <= endX; x += step) {
      const sx = toScreen(x, 0).x;
      const isMajor = Math.abs(Math.round(x / step) % 5) === 0;
      ctx.strokeStyle = gridColor(isMajor);
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, height);
      ctx.stroke();
    }
    for (let y = startY; y <= endY; y += step) {
      const sy = toScreen(0, y).y;
      const isMajor = Math.abs(Math.round(y / step) % 5) === 0;
      ctx.strokeStyle = gridColor(isMajor);
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(width, sy);
      ctx.stroke();
    }
  }

  function drawXline(ctx, ent, color, isSelected, toScreen) {
    const [pW1, pW2] = g().getXlineSpan(ent, 100000);
    const p1 = toScreen(pW1.x, pW1.y);
    const p2 = toScreen(pW2.x, pW2.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = isSelected ? 1.8 : 1.0;
    ctx.setLineDash(ent.lineType === 'center' ? [14, 4, 3, 4] : [8, 6]);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawHatch(ctx, ent, color, isSelected, toScreen, scaleVal) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = isSelected ? 1.6 : 1.0;
    ctx.setLineDash([]);

    ctx.beginPath();
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    if (ent.shape === 'circle') {
      const c = toScreen(ent.cx, ent.cy);
      const radPx = ent.r * scaleVal;
      ctx.arc(c.x, c.y, radPx, 0, Math.PI * 2);
      minX = c.x - radPx; maxX = c.x + radPx;
      minY = c.y - radPx; maxY = c.y + radPx;
    } else if (ent.points && ent.points.length >= 3) {
      ent.points.forEach((p, idx) => {
        const sp = toScreen(p.x, p.y);
        if (idx === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
        minX = Math.min(minX, sp.x); maxX = Math.max(maxX, sp.x);
        minY = Math.min(minY, sp.y); maxY = Math.max(maxY, sp.y);
      });
      ctx.closePath();
    } else {
      ctx.restore();
      return;
    }

    const pattern = ent.pattern || 'diag45';
    const alpha = ent.opacity ?? (pattern === 'solid' ? 0.28 : 0.75);

    if (pattern === 'solid') {
      ctx.globalAlpha = alpha;
      ctx.fill();
      ctx.globalAlpha = 1.0;
      ctx.stroke();
      ctx.restore();
      return;
    }

    ctx.stroke();
    ctx.clip();
    ctx.globalAlpha = alpha;
    const stepPx = Math.max(4, (ent.spacing || 4) * scaleVal);
    const diag = Math.hypot(maxX - minX, maxY - minY) + stepPx * 2;
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;

    const drawLinesAtAngle = (deg) => {
      const rad = deg * Math.PI / 180;
      const cos = Math.cos(rad), sin = Math.sin(rad);
      const nx = -sin, ny = cos;
      for (let d = -diag; d <= diag; d += stepPx) {
        const ox = cx + nx * d;
        const oy = cy + ny * d;
        ctx.beginPath();
        ctx.moveTo(ox - cos * diag, oy - sin * diag);
        ctx.lineTo(ox + cos * diag, oy + sin * diag);
        ctx.stroke();
      }
    };

    if (pattern === 'diag45') drawLinesAtAngle(-45);
    else if (pattern === 'cross') { drawLinesAtAngle(-45); drawLinesAtAngle(45); }
    else if (pattern === 'horiz') drawLinesAtAngle(0);
    else if (pattern === 'vert') drawLinesAtAngle(90);
    else if (pattern === 'dots') {
      for (let x = minX; x <= maxX; x += stepPx) {
        for (let y = minY; y <= maxY; y += stepPx) {
          ctx.beginPath();
          ctx.arc(x, y, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  function drawLeader(ctx, ent, color, toScreen, scaleVal) {
    const pts = ent.points || [];
    if (pts.length < 2) return;
    const screenPts = pts.map(p => toScreen(p.x, p.y));

    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = Math.max(1.2, (ent.lineWidth || 0.25) * 4.5);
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
    const shelfLen = Math.max(20, 20 * Math.min(1.5, scaleVal / 2));
    const pShelfEnd = { x: pLast.x + dir * shelfLen, y: pLast.y };

    ctx.moveTo(pLast.x, pLast.y);
    ctx.lineTo(pShelfEnd.x, pShelfEnd.y);
    ctx.stroke();

    const arrowType = ent.arrowStyle || s().settings.defaultArrowStyle || 'arrow';
    const ang = Math.atan2(pStart.y - pElbow.y, pStart.x - pElbow.x);
    const headLen = Math.max(5, Math.min(18, (Number(s().settings.dimArrowLen) || 3) * scaleVal * 1.2));

    if (arrowType === 'arrow') {
      ctx.beginPath();
      ctx.moveTo(pStart.x, pStart.y);
      ctx.lineTo(pStart.x - headLen * Math.cos(ang - Math.PI / 6), pStart.y - headLen * Math.sin(ang - Math.PI / 6));
      ctx.lineTo(pStart.x - headLen * Math.cos(ang + Math.PI / 6), pStart.y - headLen * Math.sin(ang + Math.PI / 6));
      ctx.closePath();
      ctx.fill();
    } else if (arrowType === 'open') {
      ctx.beginPath();
      ctx.moveTo(pStart.x - headLen * Math.cos(ang - Math.PI / 5), pStart.y - headLen * Math.sin(ang - Math.PI / 5));
      ctx.lineTo(pStart.x, pStart.y);
      ctx.lineTo(pStart.x - headLen * Math.cos(ang + Math.PI / 5), pStart.y - headLen * Math.sin(ang + Math.PI / 5));
      ctx.stroke();
    } else if (arrowType === 'dot') {
      ctx.beginPath();
      ctx.arc(pStart.x, pStart.y, 3.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (arrowType === 'slash') {
      ctx.beginPath();
      ctx.moveTo(pStart.x - 5, pStart.y + 5);
      ctx.lineTo(pStart.x + 5, pStart.y - 5);
      ctx.stroke();
    }

    const fontSize = Math.max(11, (ent.height || 8) * scaleVal);
    ctx.font = `${fontSize}px sans-serif`;
    const label = ent.text || '注記';
    const textX = dir > 0 ? pLast.x + 4 : pShelfEnd.x + 4;
    ctx.fillText(label, textX, pLast.y - 4);
  }

  function drawDimension(ctx, ent, color, toScreen, scaleVal) {
    const p1 = toScreen(ent.x1, ent.y1);
    const p2 = toScreen(ent.x2, ent.y2);
    const offsetPx = (ent.offset ?? 15) * scaleVal;
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const lenPx = Math.hypot(dx, dy);
    if (lenPx < 1) return;
    const wdx = ent.x2 - ent.x1;
    const wdy = ent.y2 - ent.y1;
    const wlen = Math.hypot(wdx, wdy) || 1;
    const snx = -wdy / wlen;
    const sny = -(wdx / wlen);

    const d1 = { x: p1.x + snx * offsetPx, y: p1.y + sny * offsetPx };
    const d2 = { x: p2.x + snx * offsetPx, y: p2.y + sny * offsetPx };
    const sign = offsetPx >= 0 ? 1 : -1;

    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = Math.max(1.0, (ent.lineWidth || 0.18) * 4.5);
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(d1.x + snx * 5 * sign, d1.y + sny * 5 * sign);
    ctx.moveTo(p2.x, p2.y);
    ctx.lineTo(d2.x + snx * 5 * sign, d2.y + sny * 5 * sign);
    ctx.moveTo(d1.x, d1.y);
    ctx.lineTo(d2.x, d2.y);
    ctx.stroke();

    const ang = Math.atan2(d2.y - d1.y, d2.x - d1.x);
    const ah = Math.max(4, Math.min(16, (Number(s().settings.dimArrowLen) || 3) * scaleVal));
    [[d1, ang + Math.PI], [d2, ang]].forEach(([pt, a]) => {
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x - ah * Math.cos(a - 0.35), pt.y - ah * Math.sin(a - 0.35));
      ctx.lineTo(pt.x - ah * Math.cos(a + 0.35), pt.y - ah * Math.sin(a + 0.35));
      ctx.closePath();
      ctx.fill();
    });

    const realDist = ent.overrideText || `${g().dist(ent.x1, ent.y1, ent.x2, ent.y2).toFixed(2)} mm`;
    const midX = (d1.x + d2.x) / 2;
    const midY = (d1.y + d2.y) / 2;
    const dimFontPx = Math.max(8, Math.min(60, (Number(s().settings.dimTextHeight) || 5) * scaleVal));
    ctx.font = `${dimFontPx}px Consolas, monospace`;
    ctx.fillText(realDist, midX + 4, midY - 5);
  }

  function drawTable(ctx, ent, color, toScreen, scaleVal) {
    const colW = ent.colW || [];
    const rows = ent.rows || 0, rowH = ent.rowH || 10;
    const W = colW.reduce((a, b) => a + b, 0), H = rows * rowH;
    if (ent.header !== false && rows > 0) {
      const tl = toScreen(ent.x, ent.y + H);
      ctx.save();
      ctx.fillStyle = 'rgba(59,130,246,0.13)';
      ctx.fillRect(tl.x, tl.y, W * scaleVal, rowH * scaleVal);
      ctx.restore();
    }
    ctx.beginPath();
    const xs = [0];
    let acc = 0;
    colW.forEach(wd => { acc += wd; xs.push(acc); });
    xs.forEach(xo => {
      const a = toScreen(ent.x + xo, ent.y);
      const b = toScreen(ent.x + xo, ent.y + H);
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    });
    for (let i = 0; i <= rows; i++) {
      const a = toScreen(ent.x, ent.y + i * rowH);
      const b = toScreen(ent.x + W, ent.y + i * rowH);
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    }
    ctx.stroke();
    const fontPx = Math.max(8, (ent.textH || 4) * scaleVal);
    ctx.save();
    ctx.font = fontPx + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    for (let ri = 0; ri < rows; ri++) {
      for (let ci = 0; ci < colW.length; ci++) {
        const txt = (ent.cells && ent.cells[ri] && ent.cells[ri][ci]) || '';
        if (!txt) continue;
        const sp = toScreen(ent.x + xs[ci] + colW[ci] / 2, ent.y + H - (ri + 0.5) * rowH);
        ctx.fillText(txt, sp.x, sp.y);
      }
    }
    ctx.restore();
  }

  function drawEntityCustom(ctx, ent, color, isSelected, layer, toScreen, scaleVal, printPxPerMm) {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = getStrokePx(ent, layer, isSelected, printPxPerMm);
    applyLineStyle(ctx, ent.lineType);

    if (ent.type === 'xline') {
      drawXline(ctx, ent, color, isSelected, toScreen);
    } else if (ent.type === 'hatch') {
      drawHatch(ctx, ent, color, isSelected, toScreen, scaleVal);
    } else if (ent.type === 'line') {
      const p1 = toScreen(ent.x1, ent.y1);
      const p2 = toScreen(ent.x2, ent.y2);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    } else if (ent.type === 'rect') {
      const p1 = toScreen(ent.x, ent.y);
      const p2 = toScreen(ent.x + ent.w, ent.y + ent.h);
      ctx.strokeRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
    } else if (ent.type === 'circle') {
      const c = toScreen(ent.cx, ent.cy);
      ctx.beginPath();
      ctx.arc(c.x, c.y, ent.r * scaleVal, 0, Math.PI * 2);
      ctx.stroke();
    } else if (ent.type === 'arc') {
      const c = toScreen(ent.cx, ent.cy);
      ctx.beginPath();
      ctx.arc(c.x, c.y, ent.r * scaleVal, -ent.endAngle, -ent.startAngle);
      ctx.stroke();
    } else if (ent.type === 'ellipse') {
      const c = toScreen(ent.cx, ent.cy);
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, Math.max(0.1, ent.rx * scaleVal), Math.max(0.1, ent.ry * scaleVal), -(ent.rotation || 0), 0, Math.PI * 2);
      ctx.stroke();
    } else if (ent.type === 'spline' && ent.points && ent.points.length > 1) {
      const pts = g().getSplinePoints(ent);
      ctx.beginPath();
      pts.forEach((pt, idx) => {
        const sp = toScreen(pt.x, pt.y);
        if (idx === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      });
      if (ent.closed) ctx.closePath();
      ctx.stroke();
    } else if (ent.type === 'polyline' && ent.points.length > 1) {
      ctx.beginPath();
      ent.points.forEach((pt, idx) => {
        const sp = toScreen(pt.x, pt.y);
        if (idx === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      });
      if (ent.closed) ctx.closePath();
      ctx.stroke();
    } else if (ent.type === 'text') {
      const sp = toScreen(ent.x, ent.y);
      ctx.setLineDash([]);
      const fontSize = Math.max(10, (ent.height || 10) * scaleVal);
      ctx.font = `${fontSize}px sans-serif`;
      if (ent.rotation) {
        // 文字の向き（rotation）を描画に反映する。画面はY軸が反転して
        // いるため、回転角の符号を反転して基点まわりに回す
        ctx.save();
        ctx.translate(sp.x, sp.y);
        ctx.rotate(-ent.rotation);
        ctx.fillText(ent.text, 0, 0);
        ctx.restore();
      } else {
        ctx.fillText(ent.text, sp.x, sp.y);
      }
    } else if (ent.type === 'table') {
      drawTable(ctx, ent, color, toScreen, scaleVal);
    } else if (ent.type === 'point') {
      const sp = toScreen(ent.x, ent.y);
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(sp.x - 4, sp.y); ctx.lineTo(sp.x + 4, sp.y);
      ctx.moveTo(sp.x, sp.y - 4); ctx.lineTo(sp.x, sp.y + 4);
      ctx.stroke();
    } else if (ent.type === 'dim') {
      drawDimension(ctx, ent, color, toScreen, scaleVal);
    } else if (ent.type === 'leader') {
      drawLeader(ctx, ent, color, toScreen, scaleVal);
    } else if (ent.type === 'blockref') {
      const def = (s().blocks || {})[ent.name];
      if (def && def.entities) {
        const ang = ent.angle || 0, bsc = ent.scale || 1, fx = ent.flip ? -1 : 1;
        const cosA = Math.cos(ang), sinA = Math.sin(ang);
        const toScr = (lx, ly) => {
          const sx2 = lx * bsc * fx, sy2 = ly * bsc;
          return toScreen(ent.x + sx2 * cosA - sy2 * sinA, ent.y + sx2 * sinA + sy2 * cosA);
        };
        def.entities.forEach(de => {
          if (de.type === 'blockref') return; // 入れ子ブロックは描かない
          drawEntityCustom(ctx, de, color, isSelected, layer, toScr, scaleVal * bsc, printPxPerMm);
        });
      }
    } else if (ent.type === 'underlay' && ent.paths) {
      // PDF下絵: 全パスをまとめて描く（1図形として扱うので軽い）
      // 拾うレベル（ent.level）が 100 未満なら、短いパスから間引く
      const uVis = underlayVisibility(ent);
      ctx.setLineDash([]);
      ctx.beginPath();
      for (let pi = 0; pi < ent.paths.length; pi++) {
        const pth = ent.paths[pi];
        if (uVis && !uVis[pi]) continue;
        if (!pth.filled || !pth.pts || pth.pts.length < 3) continue;
        pth.pts.forEach((q, idx) => {
          const sp = toScreen(q[0], q[1]);
          if (idx === 0) ctx.moveTo(sp.x, sp.y); else ctx.lineTo(sp.x, sp.y);
        });
        ctx.closePath();
      }
      ctx.globalAlpha = 0.8;
      ctx.fill('evenodd');
      ctx.globalAlpha = 1;
      ctx.beginPath();
      for (let pi = 0; pi < ent.paths.length; pi++) {
        const pth = ent.paths[pi];
        if (uVis && !uVis[pi]) continue;
        if (pth.filled || !pth.pts || pth.pts.length < 2) continue;
        pth.pts.forEach((q, idx) => {
          const sp = toScreen(q[0], q[1]);
          if (idx === 0) ctx.moveTo(sp.x, sp.y); else ctx.lineTo(sp.x, sp.y);
        });
        if (pth.closed) ctx.closePath();
      }
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  // 下絵の「拾うレベル」判定: パスごとの表示可否を返す（全部表示なら null）
  const _undCache = new Map();
  function underlayVisibility(ent) {
    const lv = ent.level === undefined ? 100 : ent.level;
    if (lv >= 100 || !ent.paths || ent.paths.length === 0) return null;
    let c = _undCache.get(ent.id);
    if (!c) {
      const lens = ent.paths.map(pth => {
        if (typeof pth.len === 'number') return pth.len;
        let L = 0;
        const pts = pth.pts || [];
        for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        return L;
      });
      const sorted = [...lens].sort((a, b) => a - b);
      c = { lens, sorted };
      _undCache.set(ent.id, c);
    }
    const idx = Math.floor((100 - lv) / 100 * c.sorted.length);
    const thr = idx >= c.sorted.length ? Infinity : c.sorted[idx];
    return c.lens.map(L => L >= thr);
  }

  function drawDynamicHud(ctx, p1, p2) {
    const d = g().dist(p1.x, p1.y, p2.x, p2.y);
    const ang = Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180 / Math.PI;
    const sp = g().worldToScreen(p2.x, p2.y);
    ctx.save();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(17, 24, 39, 0.90)';
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 1;
    ctx.fillRect(sp.x + 12, sp.y - 26, 134, 20);
    ctx.strokeRect(sp.x + 12, sp.y - 26, 134, 20);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '11px Consolas, monospace';
    ctx.fillText(`${d.toFixed(1)}mm ∠${ang.toFixed(1)}°`, sp.x + 16, sp.y - 12);
    ctx.restore();
  }

  function drawToolPreview(ctx) {
    const pointer = r().pointer;
    const draftPoints = r().draftPoints;
    const cur = { x: pointer.snapWx, y: pointer.snapWy };
    const toScreen = g().worldToScreen;
    const scaleVal = s().view.scale;
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);

    if (s().tool === 'line' && draftPoints.length === 1) {
      const p1 = toScreen(draftPoints[0].x, draftPoints[0].y);
      const p2 = toScreen(cur.x, cur.y);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      drawDynamicHud(ctx, draftPoints[0], cur);
    } else if ((s().tool === 'polyline' || s().tool === 'area' || s().tool === 'hatch') && draftPoints.length >= 1) {
      ctx.beginPath();
      draftPoints.forEach((pt, i) => {
        const sp = toScreen(pt.x, pt.y);
        if (i === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      });
      const spCur = toScreen(cur.x, cur.y);
      ctx.lineTo(spCur.x, spCur.y);
      if ((s().tool === 'area' || s().tool === 'hatch') && draftPoints.length >= 2) ctx.closePath();
      ctx.stroke();
      drawDynamicHud(ctx, draftPoints[draftPoints.length - 1], cur);
    } else if (s().tool === 'rect' && draftPoints.length === 1) {
      const p1 = toScreen(draftPoints[0].x, draftPoints[0].y);
      const p2 = toScreen(cur.x, cur.y);
      ctx.strokeRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
      drawDynamicHud(ctx, draftPoints[0], cur);
    } else if (s().tool === 'ellipse' && draftPoints.length === 1) {
      const c = toScreen(draftPoints[0].x, draftPoints[0].y);
      const rx = Math.abs(cur.x - draftPoints[0].x) * scaleVal;
      const ry = Math.abs(cur.y - draftPoints[0].y) * scaleVal;
      ctx.beginPath(); ctx.ellipse(c.x, c.y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2); ctx.stroke();
      drawDynamicHud(ctx, draftPoints[0], cur);
    } else if (s().tool === 'spline' && draftPoints.length >= 1) {
      const pts = g().getSplinePoints({ type: 'spline', points: [...draftPoints, cur] });
      ctx.beginPath();
      pts.forEach((pt, i) => {
        const sp = toScreen(pt.x, pt.y);
        if (i === 0) ctx.moveTo(sp.x, sp.y); else ctx.lineTo(sp.x, sp.y);
      });
      ctx.stroke();
      drawDynamicHud(ctx, draftPoints[draftPoints.length - 1], cur);
    } else if ((s().tool === 'circle' || s().tool === 'polygon') && draftPoints.length === 1) {
      const c = toScreen(draftPoints[0].x, draftPoints[0].y);
      const rad = g().dist(draftPoints[0].x, draftPoints[0].y, cur.x, cur.y);
      if (s().tool === 'circle') {
        ctx.beginPath(); ctx.arc(c.x, c.y, rad * scaleVal, 0, Math.PI * 2); ctx.stroke();
      } else {
        const sides = r().polygonSides || 6;
        const baseAng = Math.atan2(cur.y - draftPoints[0].y, cur.x - draftPoints[0].x);
        ctx.beginPath();
        for (let i = 0; i < sides; i++) {
          const a = baseAng + (i * 2 * Math.PI) / sides;
          const sp = toScreen(draftPoints[0].x + rad * Math.cos(a), draftPoints[0].y + rad * Math.sin(a));
          if (i === 0) ctx.moveTo(sp.x, sp.y); else ctx.lineTo(sp.x, sp.y);
        }
        ctx.closePath(); ctx.stroke();
      }
      drawDynamicHud(ctx, draftPoints[0], cur);
    } else if (s().tool === 'arc' && draftPoints.length >= 1) {
      if (draftPoints.length === 1) {
        const p1 = toScreen(draftPoints[0].x, draftPoints[0].y);
        const p2 = toScreen(cur.x, cur.y);
        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      } else if (draftPoints.length === 2) {
        const arc = g().calcArcFrom3Points(draftPoints[0], draftPoints[1], cur);
        if (arc) {
          const c = toScreen(arc.cx, arc.cy);
          ctx.beginPath(); ctx.arc(c.x, c.y, arc.r * scaleVal, -arc.endAngle, -arc.startAngle); ctx.stroke();
        }
      }
    } else if (s().tool === 'dim') {
      if (draftPoints.length === 1) {
        drawDimension(ctx, { x1: draftPoints[0].x, y1: draftPoints[0].y, x2: cur.x, y2: cur.y, offset: 15 }, '#34d399', toScreen, scaleVal);
      } else if (draftPoints.length === 2) {
        const dx = draftPoints[1].x - draftPoints[0].x;
        const dy = draftPoints[1].y - draftPoints[0].y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        const signedOff = (cur.x - draftPoints[0].x) * nx + (cur.y - draftPoints[0].y) * ny;
        drawDimension(ctx, { x1: draftPoints[0].x, y1: draftPoints[0].y, x2: draftPoints[1].x, y2: draftPoints[1].y, offset: signedOff }, '#34d399', toScreen, scaleVal);
      }
    } else if (s().tool === 'leader' && draftPoints.length >= 1) {
      drawLeader(ctx, { points: [...draftPoints, cur], text: r().leaderText || 'Φ...', height: 8, arrowStyle: s().settings.defaultArrowStyle }, '#34d399', toScreen, scaleVal);
    } else if (s().tool === 'xline') {
      if (r().xlineMode === 'h' && draftPoints.length === 0) drawXline(ctx, { x: cur.x, y: cur.y, dx: 1, dy: 0, lineType: 'dashed' }, '#38bdf8', false, toScreen);
      else if (r().xlineMode === 'v' && draftPoints.length === 0) drawXline(ctx, { x: cur.x, y: cur.y, dx: 0, dy: 1, lineType: 'dashed' }, '#38bdf8', false, toScreen);
      else if (r().xlineMode === 'angle' && draftPoints.length === 0) {
        const rad = (r().xlineAngle || 45) * Math.PI / 180;
        drawXline(ctx, { x: cur.x, y: cur.y, dx: Math.cos(rad), dy: Math.sin(rad), lineType: 'dashed' }, '#38bdf8', false, toScreen);
      } else if (draftPoints.length === 1) {
        const dx = cur.x - draftPoints[0].x, dy = cur.y - draftPoints[0].y;
        if (Math.hypot(dx, dy) > 1e-5) drawXline(ctx, { x: draftPoints[0].x, y: draftPoints[0].y, dx, dy, lineType: 'dashed' }, '#38bdf8', false, toScreen);
      }
    } else if (['move', 'copy', 'rotate', 'mirror', 'measure', 'scale'].includes(s().tool) && draftPoints.length === 1) {
      const p1 = toScreen(draftPoints[0].x, draftPoints[0].y);
      const p2 = toScreen(cur.x, cur.y);
      ctx.strokeStyle = '#f59e0b';
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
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

  function drawClockMenu(ctx) {
    const cm = r().clockMenu;
    if (!cm || !cm.active) return;
    const { x, y } = cm.origin;
    const outerR = 96;
    const innerR = 24;
    const labels = ['線分', '円', '円弧', '矩形', '連続線', '中心線', '寸法', '文字', '移動', '複写', '回転', '削除'];

    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, outerR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(20, 23, 28, 0.93)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(139, 92, 246, 0.7)';
    ctx.stroke();

    if (cm.hoveredSector >= 0) {
      const sec = cm.hoveredSector;
      const startAng = -Math.PI / 2 + sec * (Math.PI / 6) - Math.PI / 12;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.arc(x, y, outerR - 1, startAng, startAng + Math.PI / 6);
      ctx.closePath();
      ctx.fillStyle = 'rgba(139, 92, 246, 0.38)';
      ctx.fill();
    }

    for (let i = 0; i < 12; i++) {
      const divAng = -Math.PI / 2 + i * (Math.PI / 6) - Math.PI / 12;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(divAng) * innerR, y + Math.sin(divAng) * innerR);
      ctx.lineTo(x + Math.cos(divAng) * outerR, y + Math.sin(divAng) * outerR);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1;
      ctx.stroke();

      const midAng = -Math.PI / 2 + i * (Math.PI / 6);
      const isHov = cm.hoveredSector === i;
      ctx.font = isHov ? 'bold 10px sans-serif' : '500 9px sans-serif';
      ctx.fillStyle = isHov ? '#ffffff' : '#cbd5e1';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labels[i], x + Math.cos(midAng) * 62, y + Math.sin(midAng) * 62);
    }

    ctx.beginPath();
    ctx.arc(x, y, innerR, 0, Math.PI * 2);
    ctx.fillStyle = '#1c2026';
    ctx.fill();
    ctx.strokeStyle = 'rgba(139, 92, 246, 0.85)';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(r().pointer.sx, r().pointer.sy);
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  /* 2.19 取り込み枠（ビューポート）：別シートの図を倍率つきで表示する */
  function drawViewport(ctx, ent, isSelected) {
    const sheets = s().sheets || [];
    const src = sheets.find(x => x.id === ent.sheetId);
    const tl = g().worldToScreen(ent.x, ent.y + ent.h);
    const br = g().worldToScreen(ent.x + ent.w, ent.y);
    const rx = tl.x, ry = tl.y, rw = br.x - tl.x, rh = br.y - tl.y;
    ctx.save();
    ctx.beginPath(); ctx.rect(rx, ry, rw, rh); ctx.clip();
    ctx.fillStyle = '#0b0e13';
    ctx.fillRect(rx, ry, rw, rh);
    if (src) {
      const srcEnts = (src.id === s().activeSheetId) ? s().entities : (src.entities || []);
      const sc = ent.scale || 1;
      const toScreen = (wx, wy) => g().worldToScreen(ent.x + ent.w / 2 + (wx - ent.cx) * sc, ent.y + ent.h / 2 + (wy - ent.cy) * sc);
      for (const se of srcEnts) {
        if (se.type === 'viewport') continue;
        const sl = s().layers.find(l => l.id === se.layerId) || s().layers[0];
        if (!sl || !sl.visible || sl.frozen) continue;
        drawEntityCustom(ctx, se, themeColor(se.color || sl.color), false, sl, toScreen, s().view.scale * sc);
      }
    }
    ctx.restore();
    ctx.strokeStyle = isSelected ? '#3b82f6' : '#64748b';
    ctx.lineWidth = isSelected ? 2 : 1;
    ctx.strokeRect(rx, ry, rw, rh);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px sans-serif';
    ctx.fillText((src ? src.name : '(シートなし)') + ' x' + (ent.scale || 1), rx + 4, ry + 13);
  }

  function render(canvas, ctx) {
    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    if (s().settings.grid) drawGrid(ctx, width, height, g().worldToScreen, g().screenToWorld);

    const origin = g().worldToScreen(0, 0);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
    ctx.beginPath(); ctx.moveTo(0, origin.y); ctx.lineTo(width, origin.y); ctx.stroke();
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
    ctx.beginPath(); ctx.moveTo(origin.x, 0); ctx.lineTo(origin.x, height); ctx.stroke();

    for (const ent of s().entities) {
      const layer = s().layers.find(l => l.id === ent.layerId) || s().layers[0];
      if (!layer || !layer.visible || layer.frozen) continue;
      const isSelected = s().selectedIds.has(ent.id);
      if (ent.type === 'viewport') { drawViewport(ctx, ent, isSelected); continue; }
      drawEntityCustom(ctx, ent, isSelected ? '#3b82f6' : themeColor(ent.color || layer.color), isSelected, layer, g().worldToScreen, s().view.scale);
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
    const sp = g().worldToScreen(pointer.snapWx, pointer.snapWy);
    if (pointer.snapType) {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.setLineDash([]);
      ctx.beginPath();
      if (pointer.snapType === '端点') ctx.strokeRect(sp.x - 5, sp.y - 5, 10, 10);
      else if (pointer.snapType === '中点') {
        ctx.moveTo(sp.x, sp.y - 6); ctx.lineTo(sp.x + 6, sp.y + 5); ctx.lineTo(sp.x - 6, sp.y + 5); ctx.closePath(); ctx.stroke();
      } else if (pointer.snapType === '中心' || pointer.snapType === '四半円点') {
        ctx.arc(sp.x, sp.y, 5, 0, Math.PI * 2); ctx.stroke();
      } else if (pointer.snapType === '交点') {
        ctx.moveTo(sp.x - 5, sp.y - 5); ctx.lineTo(sp.x + 5, sp.y + 5);
        ctx.moveTo(sp.x + 5, sp.y - 5); ctx.lineTo(sp.x - 5, sp.y + 5); ctx.stroke();
      } else {
        ctx.arc(sp.x, sp.y, 3, 0, Math.PI * 2); ctx.stroke();
      }
    }

    if (s().tool !== 'select' && s().tool !== 'pan') {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sp.x - 16, sp.y); ctx.lineTo(sp.x + 16, sp.y);
      ctx.moveTo(sp.x, sp.y - 16); ctx.lineTo(sp.x, sp.y + 16);
      ctx.stroke();
    }

    drawClockMenu(ctx);
  }

  return { render, drawEntityCustom };
})();
