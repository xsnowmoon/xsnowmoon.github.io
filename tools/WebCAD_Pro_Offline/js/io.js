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

  function importJsonFile(file, onDone) {
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const parsed = JSON.parse(ev.target.result);
        window.saveHistory();
        if (parsed.layers) window.CADState.layers = parsed.layers;
        if (parsed.entities) window.CADState.entities = parsed.entities;
        window.CADState.selectedIds.clear();
        onDone(file.name);
      } catch (err) {
        alert('JSONの読み込みに失敗しました');
      }
    };
    reader.readAsText(file);
  }

  function exportPng(canvas) {
    canvas.toBlob(blob => {
      if (blob) downloadBlob(blob, 'webcad_export.png');
    });
  }

  function exportSvg() {
    const s = window.CADState;
    let svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-300 -300 600 600" style="background:#111317">\n';
    s.entities.forEach(ent => {
      const layer = s.layers.find(l => l.id === ent.layerId) || s.layers[0];
      if (!layer || !layer.visible) return;
      const c = layer.color;
      if (ent.type === 'line') svg += `  <line x1="${ent.x1}" y1="${-ent.y1}" x2="${ent.x2}" y2="${-ent.y2}" stroke="${c}" stroke-width="1" />\n`;
      if (ent.type === 'xline') {
        const [a, b] = window.CADGeom.getXlineSpan(ent, 2000);
        svg += `  <line x1="${a.x}" y1="${-a.y}" x2="${b.x}" y2="${-b.y}" stroke="${c}" stroke-dasharray="6,4" stroke-width="0.8" />\n`;
      }
      if (ent.type === 'rect') svg += `  <rect x="${ent.x}" y="${-(ent.y + ent.h)}" width="${ent.w}" height="${ent.h}" fill="none" stroke="${c}" stroke-width="1" />\n`;
      if (ent.type === 'circle') svg += `  <circle cx="${ent.cx}" cy="${-ent.cy}" r="${ent.r}" fill="none" stroke="${c}" stroke-width="1" />\n`;
      if (ent.type === 'text') svg += `  <text x="${ent.x}" y="${-ent.y}" fill="${c}" font-size="${ent.height || 10}">${ent.text}</text>\n`;
      if (ent.type === 'leader' && ent.points && ent.points.length >= 2) {
        const ptsStr = ent.points.map(p => `${p.x},${-p.y}`).join(' ');
        const last = ent.points[ent.points.length - 1];
        svg += `  <polyline points="${ptsStr}" fill="none" stroke="${c}" stroke-width="1" />\n`;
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
      } else if (ent.type === 'polyline' && ent.points.length > 1) {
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
        if (ent.text) {
          dxf += `0\nTEXT\n8\n${layerName}\n10\n${last.x + 2}\n20\n${last.y + 2}\n30\n0.0\n40\n${ent.height || 8}\n1\n${ent.text}\n`;
        }
      }
    });
    dxf += "0\nENDSEC\n0\nEOF\n";
    downloadBlob(new Blob([dxf], { type: 'application/dxf' }), 'webcad_export.dxf');
  }

  return {
    exportJson,
    importJsonFile,
    exportPng,
    exportSvg,
    exportDxf
  };
})();
