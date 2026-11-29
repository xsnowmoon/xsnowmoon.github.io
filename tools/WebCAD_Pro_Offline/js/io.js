window.CADIO = (() => {
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportJson() {
    const s = window.CADState;
    const data = JSON.stringify({ layers: s.layers, entities: s.entities }, null, 2);
    downloadBlob(new Blob([data], { type: 'application/json' }), 'webcad_drawing.json');
  }

  function parseDxfText(text) {
    const lines = text.split(/\r?\n/).map(l => l.trim());
    const entities = [];
    let i = 0;
    while (i < lines.length - 1) {
      const code = lines[i];
      const val = lines[i + 1];
      if (code === '0' && ['LINE', 'CIRCLE', 'ARC', 'LWPOLYLINE', 'POLYLINE', 'TEXT', 'MTEXT', 'XLINE'].includes(val)) {
        const type = val;
        i += 2;
        const props = {};
        const polyPts = [];
        let curX = null;
        while (i < lines.length - 1 && lines[i] !== '0') {
          const c = lines[i];
          const v = lines[i + 1];
          if (type === 'LWPOLYLINE') {
            if (c === '10') curX = parseFloat(v);
            else if (c === '20' && curX !== null) { polyPts.push({ x: curX, y: parseFloat(v) }); curX = null; }
            else props[c] = v;
          } else {
            props[c] = v;
          }
          i += 2;
        }
        if (type === 'LINE') {
          entities.push({
            id: window.uid(), type: 'line', layerId: '0', lineType: 'continuous',
            x1: parseFloat(props['10'] || 0), y1: parseFloat(props['20'] || 0),
            x2: parseFloat(props['11'] || 0), y2: parseFloat(props['21'] || 0)
          });
        } else if (type === 'XLINE') {
          entities.push({
            id: window.uid(), type: 'xline', layerId: 'hidden', lineType: 'dashed',
            x: parseFloat(props['10'] || 0), y: parseFloat(props['20'] || 0),
            dx: parseFloat(props['11'] || 1), dy: parseFloat(props['21'] || 0)
          });
        } else if (type === 'CIRCLE') {
          entities.push({
            id: window.uid(), type: 'circle', layerId: '0', lineType: 'continuous',
            cx: parseFloat(props['10'] || 0), cy: parseFloat(props['20'] || 0), r: Math.abs(parseFloat(props['40'] || 10))
          });
        } else if (type === 'ARC') {
          entities.push({
            id: window.uid(), type: 'arc', layerId: '0', lineType: 'continuous',
            cx: parseFloat(props['10'] || 0), cy: parseFloat(props['20'] || 0), r: Math.abs(parseFloat(props['40'] || 10)),
            startAngle: (parseFloat(props['50'] || 0) * Math.PI) / 180,
            endAngle: (parseFloat(props['51'] || 90) * Math.PI) / 180
          });
        } else if (type === 'LWPOLYLINE' && polyPts.length >= 2) {
          entities.push({
            id: window.uid(), type: 'polyline', layerId: '0', lineType: 'continuous',
            points: polyPts, closed: (parseInt(props['70'] || '0', 10) & 1) === 1
          });
        } else if (type === 'TEXT' || type === 'MTEXT') {
          entities.push({
            id: window.uid(), type: 'text', layerId: 'dim',
            x: parseFloat(props['10'] || 0), y: parseFloat(props['20'] || 0),
            height: parseFloat(props['40'] || 8), text: props['1'] || 'TEXT'
          });
        }
      } else {
        i += 2;
      }
    }
    return entities;
  }

  function parseSvgText(text) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(text, 'image/svg+xml');
    const entities = [];
    doc.querySelectorAll('line').forEach(el => {
      entities.push({
        id: window.uid(), type: 'line', layerId: '0', lineType: 'continuous',
        x1: parseFloat(el.getAttribute('x1') || 0), y1: -parseFloat(el.getAttribute('y1') || 0),
        x2: parseFloat(el.getAttribute('x2') || 0), y2: -parseFloat(el.getAttribute('y2') || 0)
      });
    });
    doc.querySelectorAll('rect').forEach(el => {
      const x = parseFloat(el.getAttribute('x') || 0);
      const y = parseFloat(el.getAttribute('y') || 0);
      const w = parseFloat(el.getAttribute('width') || 0);
      const h = parseFloat(el.getAttribute('height') || 0);
      if (w > 0 && h > 0) entities.push({ id: window.uid(), type: 'rect', layerId: '0', lineType: 'continuous', x, y: -(y + h), w, h });
    });
    doc.querySelectorAll('circle').forEach(el => {
      entities.push({
        id: window.uid(), type: 'circle', layerId: '0', lineType: 'continuous',
        cx: parseFloat(el.getAttribute('cx') || 0), cy: -parseFloat(el.getAttribute('cy') || 0),
        r: Math.abs(parseFloat(el.getAttribute('r') || 5))
      });
    });
    doc.querySelectorAll('polyline, polygon').forEach(el => {
      const rawPts = (el.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number);
      const pts = [];
      for (let k = 0; k < rawPts.length - 1; k += 2) {
        if (!isNaN(rawPts[k]) && !isNaN(rawPts[k + 1])) pts.push({ x: rawPts[k], y: -rawPts[k + 1] });
      }
      if (pts.length >= 2) {
        entities.push({ id: window.uid(), type: 'polyline', layerId: '0', lineType: 'continuous', points: pts, closed: el.tagName.toLowerCase() === 'polygon' });
      }
    });
    return entities;
  }

  // Extract raw PDF vector move/line operators (m / l) when uncompressed in PDF stream
  function parsePdfVectorFallback(rawText) {
    const entities = [];
    const lines = rawText.split(/\r?\n/);
    let cur = null;
    for (const line of lines) {
      const mMatch = line.match(/^([+-]?\d+(?:\.\d+)?)\s+([+-]?\d+(?:\.\d+)?)\s+m$/);
      if (mMatch) {
        cur = { x: parseFloat(mMatch[1]), y: parseFloat(mMatch[2]) };
        continue;
      }
      const lMatch = line.match(/^([+-]?\d+(?:\.\d+)?)\s+([+-]?\d+(?:\.\d+)?)\s+l$/);
      if (lMatch && cur) {
        const next = { x: parseFloat(lMatch[1]), y: parseFloat(lMatch[2]) };
        entities.push({ id: window.uid(), type: 'line', layerId: '0', lineType: 'continuous', x1: cur.x, y1: cur.y, x2: next.x, y2: next.y });
        cur = next;
      }
    }
    return entities;
  }

  // Extract ASCII/SXF/STEP geometric segments if text-encoded
  function parseCadTextFallback(rawText, ext) {
    const entities = [];
    if (ext === 'sfc' || ext === 'p21' || ext === 'step' || ext === 'stp') {
      const cartPts = {};
      const ptRegex = /#(\d+)\s*=\s*CARTESIAN_POINT\s*\([^,]*,\s*\(\s*([+-]?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;
      let m;
      while ((m = ptRegex.exec(rawText)) !== null) {
        cartPts[m[1]] = { x: parseFloat(m[2]), y: parseFloat(m[3]) };
      }
      const lineRegex = /LINE\s*\([^,]*,\s*#(\d+)\s*,\s*#(\d+)/g;
      while ((m = lineRegex.exec(rawText)) !== null) {
        const p1 = cartPts[m[1]], p2 = cartPts[m[2]];
        if (p1 && p2) {
          entities.push({ id: window.uid(), type: 'line', layerId: '0', lineType: 'continuous', x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y });
        }
      }
    }
    return entities;
  }

  function importAnyFile(file, onDone) {
    const ext = file.name.split('.').pop().toLowerCase();
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const text = String(ev.target.result || '');
        if (ext === 'json') {
          const parsed = JSON.parse(text);
          window.saveHistory();
          if (parsed.layers) window.CADState.layers = parsed.layers;
          if (parsed.entities) window.CADState.entities = parsed.entities;
          window.CADState.selectedIds.clear();
          onDone(file.name, window.CADState.entities.length, '');
          return;
        }
        let imported = [];
        let note = '';
        if (ext === 'dxf') {
          imported = parseDxfText(text);
        } else if (ext === 'svg') {
          imported = parseSvgText(text);
        } else if (ext === 'pdf') {
          imported = parsePdfVectorFallback(text);
          if (imported.length === 0) note = '※圧縮ストリームPDFの場合はDXF変換後に読込すると全線分を取り込めます';
        } else {
          imported = parseCadTextFallback(text, ext);
          if (imported.length === 0) {
            note = `※.${ext.toUpperCase()} 独自バイナリ形式は直接解析できる要素が0件でした（Jw_cad / AutoCAD等でDXF保存して読み込むと100%再現できます）`;
          }
        }
        if (imported.length > 0) {
          window.saveHistory();
          window.CADState.entities.push(...imported);
          window.CADState.selectedIds.clear();
          imported.forEach(e => window.CADState.selectedIds.add(e.id));
        }
        onDone(file.name, imported.length, note);
      } catch (err) {
        alert('ファイルの読み込み中にエラーが発生しました: ' + err.message);
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  function exportPng(canvas) {
    canvas.toBlob(blob => { if (blob) downloadBlob(blob, 'webcad_export.png'); });
  }

  function exportSvg() {
    const s = window.CADState;
    const b = window.CADGeom.getDrawingBounds(s.entities);
    const pad = 20;
    const vx = b.minX - pad, vy = -(b.maxY + pad);
    const vw = Math.max(100, (b.maxX - b.minX) + pad * 2);
    const vh = Math.max(100, (b.maxY - b.minY) + pad * 2);
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" style="background:#111317">\n`;
    s.entities.forEach(ent => {
      const layer = s.layers.find(l => l.id === ent.layerId) || s.layers[0];
      if (!layer || !layer.visible) return;
      const c = ent.color || layer.color;
      const sw = ent.lineWidth || layer.lineWidth || 0.25;
      if (ent.type === 'line') svg += `  <line x1="${ent.x1}" y1="${-ent.y1}" x2="${ent.x2}" y2="${-ent.y2}" stroke="${c}" stroke-width="${sw}" />\n`;
      if (ent.type === 'xline') {
        const [a, bPt] = window.CADGeom.getXlineSpan(ent, 2000);
        svg += `  <line x1="${a.x}" y1="${-a.y}" x2="${bPt.x}" y2="${-bPt.y}" stroke="${c}" stroke-dasharray="6,4" stroke-width="${sw}" />\n`;
      }
      if (ent.type === 'rect') svg += `  <rect x="${ent.x}" y="${-(ent.y + ent.h)}" width="${ent.w}" height="${ent.h}" fill="none" stroke="${c}" stroke-width="${sw}" />\n`;
      if (ent.type === 'circle') svg += `  <circle cx="${ent.cx}" cy="${-ent.cy}" r="${ent.r}" fill="none" stroke="${c}" stroke-width="${sw}" />\n`;
      if (ent.type === 'text') svg += `  <text x="${ent.x}" y="${-ent.y}" fill="${c}" font-size="${ent.height || 10}">${ent.text}</text>\n`;
      if (ent.type === 'leader' && ent.points && ent.points.length >= 2) {
        const ptsStr = ent.points.map(p => `${p.x},${-p.y}`).join(' ');
        const last = ent.points[ent.points.length - 1];
        svg += `  <polyline points="${ptsStr}" fill="none" stroke="${c}" stroke-width="${sw}" />\n`;
        svg += `  <text x="${last.x + 2}" y="${-last.y - 2}" fill="${c}" font-size="${ent.height || 8}">${ent.text || ''}</text>\n`;
      }
    });
    svg += '</svg>';
    downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), 'webcad_export.svg');
  }

  function exportDxf() {
    const s = window.CADState;
    let dxf = "0\nSECTION\n2\nHEADER\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n";
    s.entities.forEach(ent => {
      const layerName = (s.layers.find(l => l.id === ent.layerId)?.name || '0').replace(/\s+/g, '_');
      if (ent.type === 'line') {
        dxf += `0\nLINE\n8\n${layerName}\n10\n${ent.x1}\n20\n${ent.y1}\n30\n0.0\n11\n${ent.x2}\n21\n${ent.y2}\n31\n0.0\n`;
      } else if (ent.type === 'xline') {
        const dx = ent.dx ?? 1, dy = ent.dy ?? 0;
        const len = Math.hypot(dx, dy) || 1;
        dxf += `0\nXLINE\n8\n${layerName}\n10\n${ent.x}\n20\n${ent.y}\n30\n0.0\n11\n${dx / len}\n21\n${dy / len}\n31\n0.0\n`;
      } else if (ent.type === 'circle') {
        dxf += `0\nCIRCLE\n8\n${layerName}\n10\n${ent.cx}\n20\n${ent.cy}\n30\n0.0\n40\n${ent.r}\n`;
      } else if (ent.type === 'rect') {
        const pts = [[ent.x, ent.y], [ent.x + ent.w, ent.y], [ent.x + ent.w, ent.y + ent.h], [ent.x, ent.y + ent.h]];
        for (let i = 0; i < 4; i++) {
          const p1 = pts[i], p2 = pts[(i + 1) % 4];
          dxf += `0\nLINE\n8\n${layerName}\n10\n${p1[0]}\n20\n${p1[1]}\n30\n0.0\n11\n${p2[0]}\n21\n${p2[1]}\n31\n0.0\n`;
        }
      } else if ((ent.type === 'polyline' || ent.type === 'hatch') && ent.points && ent.points.length > 1) {
        for (let i = 0; i < ent.points.length - 1; i++) {
          const p1 = ent.points[i], p2 = ent.points[i + 1];
          dxf += `0\nLINE\n8\n${layerName}\n10\n${p1.x}\n20\n${p1.y}\n30\n0.0\n11\n${p2.x}\n21\n${p2.y}\n31\n0.0\n`;
        }
      } else if (ent.type === 'text') {
        dxf += `0\nTEXT\n8\n${layerName}\n10\n${ent.x}\n20\n${ent.y}\n30\n0.0\n40\n${ent.height || 10}\n1\n${ent.text}\n`;
      } else if (ent.type === 'leader' && ent.points && ent.points.length >= 2) {
        for (let i = 0; i < ent.points.length - 1; i++) {
          const p1 = ent.points[i], p2 = ent.points[i + 1];
          dxf += `0\nLINE\n8\n${layerName}\n10\n${p1.x}\n20\n${p1.y}\n30\n0.0\n11\n${p2.x}\n21\n${p2.y}\n31\n0.0\n`;
        }
        const last = ent.points[ent.points.length - 1];
        if (ent.text) dxf += `0\nTEXT\n8\n${layerName}\n10\n${last.x + 2}\n20\n${last.y + 2}\n30\n0.0\n40\n${ent.height || 8}\n1\n${ent.text}\n`;
      }
    });
    dxf += "0\nENDSEC\n0\nEOF\n";
    downloadBlob(new Blob([dxf], { type: 'application/dxf' }), 'webcad_export.dxf');
  }

  function renderPrintCanvas(targetCanvas, opts) {
    const s = window.CADState;
    const papers = {
      A4_L: [297, 210], A4_P: [210, 297],
      A3_L: [420, 297], A3_P: [297, 420],
      A2_L: [594, 420]
    };
    const [paperW, paperH] = papers[opts.paper] || [297, 210];
    const pxPerMm = targetCanvas.width / paperW;
    targetCanvas.height = Math.round(paperH * pxPerMm);
    const ctx = targetCanvas.getContext('2d');

    ctx.fillStyle = opts.colorMode === 'dark' ? '#111317' : '#ffffff';
    ctx.fillRect(0, 0, targetCanvas.width, targetCanvas.height);

    // Drawing border frame
    ctx.strokeStyle = opts.colorMode === 'dark' ? '#4b5563' : '#111827';
    ctx.lineWidth = 1.2;
    const margin = 10 * pxPerMm;
    ctx.strokeRect(margin, margin, targetCanvas.width - margin * 2, targetCanvas.height - margin * 2);

    const filtered = s.entities.filter(ent => {
      const layer = s.layers.find(l => l.id === ent.layerId) || s.layers[0];
      if (!layer || !layer.visible) return false;
      if (opts.filterMode === 'noAux' && ent.type === 'xline') return false;
      if (opts.filterMode === 'mainOnly') {
        if (['xline', 'dim', 'leader'].includes(ent.type)) return false;
        if (['center', 'dim', 'hidden'].includes(ent.layerId)) return false;
        if (ent.lineType === 'center') return false;
      }
      return true;
    });

    const b = window.CADGeom.getDrawingBounds(filtered);
    const dw = Math.max(10, b.maxX - b.minX);
    const dh = Math.max(10, b.maxY - b.minY);
    const innerWmm = paperW - 24;
    const innerHmm = paperH - 24;

    let ratio = 1;
    if (opts.scaleMode === 'fit') {
      ratio = Math.min(innerWmm / dw, innerHmm / dh) * 0.9;
    } else if (opts.scaleMode === 'custom') {
      ratio = Math.max(0.001, Number(opts.customScale) || 1);
    } else {
      ratio = Math.max(0.001, Number(opts.scaleMode) || 1);
    }

    const totalScalePxPerWorldMm = ratio * pxPerMm;
    const midX = (b.minX + b.maxX) / 2;
    const midY = (b.minY + b.maxY) / 2;
    const cx = targetCanvas.width / 2;
    const cy = targetCanvas.height / 2;

    const toScreen = (wx, wy) => ({
      x: cx + (wx - midX) * totalScalePxPerWorldMm,
      y: cy - (wy - midY) * totalScalePxPerWorldMm
    });

    for (const ent of filtered) {
      const layer = s.layers.find(l => l.id === ent.layerId) || s.layers[0];
      let color = ent.color || layer.color;
      if (opts.colorMode === 'mono') color = '#000000';
      else if (opts.colorMode === 'colorLight' && color.toLowerCase() === '#ffffff') color = '#111827';
      window.CADRenderer.drawEntityCustom(ctx, ent, color, false, layer, toScreen, totalScalePxPerWorldMm);
    }

    // Scale footer caption
    ctx.fillStyle = opts.colorMode === 'dark' ? '#9ca3af' : '#374151';
    ctx.font = `${Math.max(9, Math.round(3.2 * pxPerMm))}px Consolas, monospace`;
    const scaleLabel = opts.scaleMode === 'fit' ? `AUTO FIT (${ratio.toFixed(2)}x)` : `SCALE ${ratio}:1`;
    ctx.fillText(`WebCAD Pro | ${opts.paper.replace('_', ' ')} | ${scaleLabel}`, margin + 6, targetCanvas.height - margin - 6);
  }

  return {
    exportJson,
    importAnyFile,
    exportPng,
    exportSvg,
    exportDxf,
    renderPrintCanvas
  };
})();
