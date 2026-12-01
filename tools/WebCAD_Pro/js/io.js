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
    const data = JSON.stringify({ version: '2.0', app: 'WebCAD Pro Offline', layers: s.layers, entities: s.entities, blocks: s.blocks || {} }, null, 2);
    downloadBlob(new Blob([data], { type: 'application/json' }), 'webcad_drawing.json');
  }

  // ===== 共通JSON（Snow Moon CAD交換形式 v1） =====
  // 形式: { format: 'snowmoon-cad-exchange', version: 1, source, units: 'mm', layers: [{name, color}], entities: [...] }
  // 座標は2D・Y上向き・mm、角度は度。エンティティの layer はレイヤー名（文字列）。
  const EXCHANGE_FORMAT = 'snowmoon-cad-exchange';

  function exchRound(n) {
    const v = Math.round((Number(n) || 0) * 1e6) / 1e6;
    return Object.is(v, -0) ? 0 : v;
  }

  // 自前エンティティ → 交換形式。変換できないものは null を返す
  function entityToExchange(ent, layerName) {
    const R = exchRound;
    switch (ent.type) {
      case 'line':
        return { type: 'line', layer: layerName, x1: R(ent.x1), y1: R(ent.y1), x2: R(ent.x2), y2: R(ent.y2) };
      case 'circle':
        return { type: 'circle', layer: layerName, cx: R(ent.cx), cy: R(ent.cy), r: R(ent.r) };
      case 'arc':
        return {
          type: 'arc', layer: layerName, cx: R(ent.cx), cy: R(ent.cy), r: R(ent.r),
          startAngle: R((ent.startAngle || 0) * 180 / Math.PI), endAngle: R(((ent.endAngle ?? 0)) * 180 / Math.PI)
        };
      case 'ellipse':
        return {
          type: 'ellipse', layer: layerName, cx: R(ent.cx), cy: R(ent.cy),
          rx: R(ent.rx), ry: R(ent.ry), rotation: R((ent.rotation || 0) * 180 / Math.PI)
        };
      case 'rect':
        return { type: 'rect', layer: layerName, x: R(ent.x), y: R(ent.y), w: R(ent.w), h: R(ent.h) };
      case 'polyline':
        if (!ent.points || ent.points.length < 2) return null;
        return { type: 'polyline', layer: layerName, points: ent.points.map(p => [R(p.x), R(p.y)]), closed: !!ent.closed };
      case 'spline': {
        // スプラインは補間点列として polyline 化する
        if (!ent.points || ent.points.length < 2) return null;
        const pts = window.CADGeom.getSplinePoints(ent);
        if (!pts || pts.length < 2) return null;
        return { type: 'polyline', layer: layerName, points: pts.map(p => [R(p.x), R(p.y)]), closed: !!ent.closed };
      }
      case 'hatch': {
        // ハッチングは境界形状のみを出力する（パターン・間隔は交換形式に無い）
        if (ent.shape === 'circle') return { type: 'circle', layer: layerName, cx: R(ent.cx), cy: R(ent.cy), r: R(ent.r) };
        if (ent.points && ent.points.length >= 2) {
          return { type: 'polyline', layer: layerName, points: ent.points.map(p => [R(p.x), R(p.y)]), closed: true };
        }
        return null;
      }
      case 'text':
        return { type: 'text', layer: layerName, x: R(ent.x), y: R(ent.y), height: R(ent.height || 10), text: String(ent.text ?? '') };
      case 'dim':
        return {
          type: 'dim', kind: 'linear', layer: layerName,
          x1: R(ent.x1), y1: R(ent.y1), x2: R(ent.x2), y2: R(ent.y2),
          offset: R(ent.offset ?? 15), value: R(Math.hypot(ent.x2 - ent.x1, ent.y2 - ent.y1))
        };
      default:
        return null;
    }
  }

  // 交換形式で現在の図面を保存する。戻り値: { exported, skipped, blockFailed }
  function exportExchangeJson() {
    const s = window.CADState;
    // 印刷・SVG書き出しと同じ方針：非表示レイヤーと凍結レイヤーは対象外
    const outLayers = s.layers.filter(l => l.visible && !l.frozen);
    const outLayerIds = new Set(outLayers.map(l => l.id));
    const data = {
      format: EXCHANGE_FORMAT,
      version: 1,
      source: 'WebCAD Pro',
      units: 'mm',
      layers: outLayers.map(l => ({ name: l.name, color: l.color })),
      entities: []
    };
    let skipped = 0;
    let blockFailed = 0;
    const pushConverted = (ent) => {
      const layer = s.layers.find(l => l.id === ent.layerId) || s.layers[0];
      if (!layer || !outLayerIds.has(layer.id)) return;
      if (ent.type === 'leader') {
        // 引出線は交換形式に無いため、折れ線＋テキストへ分解して出力する
        if (ent.points && ent.points.length >= 2) {
          data.entities.push({ type: 'polyline', layer: layer.name, points: ent.points.map(p => [exchRound(p.x), exchRound(p.y)]), closed: false });
          const last = ent.points[ent.points.length - 1];
          if (ent.text) data.entities.push({ type: 'text', layer: layer.name, x: exchRound(last.x), y: exchRound(last.y), height: exchRound(ent.height || 8), text: String(ent.text) });
        } else {
          skipped++;
        }
        return;
      }
      const converted = entityToExchange(ent, layer.name);
      if (converted) data.entities.push(converted);
      else skipped++;
    };
    s.entities.forEach(ent => {
      if (ent.type === 'blockref') {
        // ブロック参照は SVG書き出しと同じく実図形へ分解して出す
        const def = (s.blocks || {})[ent.name];
        if (!def || !def.entities) { blockFailed++; return; }
        window.CADGeom.explodeBlockRef(ent).forEach(pushConverted);
      } else {
        pushConverted(ent);
      }
    });
    downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), 'webcad_exchange.json');
    return { exported: data.entities.length, skipped, blockFailed };
  }

  // 交換形式JSON（パース済みオブジェクト）→ 自前エンティティ群へ変換する
  // レイヤーは名前で突き合わせ、無いものは CADState.layers へ新規作成する
  // 戻り値: { entities, skipped, createdLayers: [name...] }
  function parseExchangeJson(parsed) {
    const s = window.CADState;
    const createdLayers = [];
    const colorByName = {};
    if (Array.isArray(parsed.layers)) {
      parsed.layers.forEach(l => {
        if (l && typeof l.name === 'string') colorByName[l.name] = l.color;
      });
    }
    let layerSeq = 0;
    const resolveLayerId = (name) => {
      const nm = (typeof name === 'string' && name) ? name : '0';
      const found = s.layers.find(l => l.name === nm);
      if (found) return found.id;
      const id = 'layer_' + Date.now() + '_' + (layerSeq++);
      s.layers.push({
        id, name: nm,
        color: (typeof colorByName[nm] === 'string' && colorByName[nm]) || '#ffffff',
        visible: true, locked: false, frozen: false, lineWidth: 0.25
      });
      createdLayers.push(nm);
      return id;
    };
    const num = (v, def) => {
      const n = Number(v);
      return Number.isFinite(n) ? n : def;
    };
    const entities = [];
    let skipped = 0;
    const list = Array.isArray(parsed.entities) ? parsed.entities : [];
    list.forEach(e => {
      if (!e || typeof e.type !== 'string') { skipped++; return; }
      const layerId = resolveLayerId(e.layer);
      switch (e.type) {
        case 'line':
          entities.push({ id: window.uid(), type: 'line', layerId, lineType: 'continuous', x1: num(e.x1, 0), y1: num(e.y1, 0), x2: num(e.x2, 0), y2: num(e.y2, 0) });
          break;
        case 'circle':
          entities.push({ id: window.uid(), type: 'circle', layerId, lineType: 'continuous', cx: num(e.cx, 0), cy: num(e.cy, 0), r: Math.abs(num(e.r, 0)) });
          break;
        case 'arc':
          entities.push({
            id: window.uid(), type: 'arc', layerId, lineType: 'continuous',
            cx: num(e.cx, 0), cy: num(e.cy, 0), r: Math.abs(num(e.r, 0)),
            startAngle: num(e.startAngle, 0) * Math.PI / 180, endAngle: num(e.endAngle, 0) * Math.PI / 180
          });
          break;
        case 'ellipse':
          entities.push({
            id: window.uid(), type: 'ellipse', layerId, lineType: 'continuous',
            cx: num(e.cx, 0), cy: num(e.cy, 0), rx: Math.abs(num(e.rx, 0)), ry: Math.abs(num(e.ry, 0)),
            rotation: num(e.rotation, 0) * Math.PI / 180
          });
          break;
        case 'rect':
          entities.push({ id: window.uid(), type: 'rect', layerId, lineType: 'continuous', x: num(e.x, 0), y: num(e.y, 0), w: num(e.w, 0), h: num(e.h, 0) });
          break;
        case 'polyline': {
          const pts = [];
          if (Array.isArray(e.points)) {
            e.points.forEach(p => {
              if (Array.isArray(p) && p.length >= 2) {
                const px = Number(p[0]), py = Number(p[1]);
                if (Number.isFinite(px) && Number.isFinite(py)) pts.push({ x: px, y: py });
              } else if (p && typeof p === 'object') {
                const px = Number(p.x), py = Number(p.y);
                if (Number.isFinite(px) && Number.isFinite(py)) pts.push({ x: px, y: py });
              }
            });
          }
          if (pts.length >= 2) entities.push({ id: window.uid(), type: 'polyline', layerId, lineType: 'continuous', points: pts, closed: !!e.closed });
          else skipped++;
          break;
        }
        case 'text':
          entities.push({ id: window.uid(), type: 'text', layerId, x: num(e.x, 0), y: num(e.y, 0), height: num(e.height, 10), text: String(e.text ?? '') });
          break;
        case 'dim': {
          if (e.kind !== undefined && e.kind !== 'linear') { skipped++; break; }
          entities.push({
            id: window.uid(), type: 'dim', layerId,
            x1: num(e.x1, 0), y1: num(e.y1, 0), x2: num(e.x2, 0), y2: num(e.y2, 0),
            offset: num(e.offset, 15), lineWidth: 0.18
          });
          break;
        }
        default:
          skipped++;
      }
    });
    return { entities, skipped, createdLayers };
  }

  function parseDxfText(text) {
    const lines = text.split(/\r?\n/).map(l => l.trim());
    const entities = [];
    let i = 0;
    while (i < lines.length - 1) {
      const code = lines[i];
      const val = lines[i + 1];
      if (code === '0' && ['LINE', 'CIRCLE', 'ARC', 'LWPOLYLINE', 'POLYLINE', 'TEXT', 'MTEXT', 'XLINE', 'ELLIPSE', 'SPLINE'].includes(val)) {
        const type = val;
        i += 2;
        const props = {};
        const polyPts = [];
        let curX = null;
        while (i < lines.length - 1 && lines[i] !== '0') {
          const c = lines[i];
          const v = lines[i + 1];
          if (type === 'LWPOLYLINE' || type === 'SPLINE') {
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
        } else if (type === 'ELLIPSE') {
          const ecx = parseFloat(props['10'] || 0), ecy = parseFloat(props['20'] || 0);
          const emx = parseFloat(props['11'] || 0), emy = parseFloat(props['21'] || 0);
          const eratio = Math.min(1, Math.abs(parseFloat(props['40'] || 1)) || 1);
          const estart = parseFloat(props['41'] || 0);
          const eend = props['42'] !== undefined ? parseFloat(props['42']) : Math.PI * 2;
          const emajor = Math.hypot(emx, emy) || 10;
          const erot = Math.atan2(emy, emx);
          const esweep = eend - estart;
          if (Math.abs(Math.abs(esweep) - Math.PI * 2) < 1e-4) {
            entities.push({
              id: window.uid(), type: 'ellipse', layerId: '0', lineType: 'continuous',
              cx: ecx, cy: ecy, rx: emajor, ry: emajor * eratio, rotation: erot
            });
          } else {
            // 部分楕円はポリライン近似で取り込む
            const epts = [];
            const esteps = 24;
            for (let k = 0; k <= esteps; k++) {
              const t = estart + esweep * (k / esteps);
              const lx = emajor * Math.cos(t), ly = emajor * eratio * Math.sin(t);
              epts.push({ x: ecx + lx * Math.cos(erot) - ly * Math.sin(erot), y: ecy + lx * Math.sin(erot) + ly * Math.cos(erot) });
            }
            entities.push({ id: window.uid(), type: 'polyline', layerId: '0', lineType: 'continuous', points: epts, closed: false });
          }
        } else if (type === 'SPLINE' && polyPts.length >= 2) {
          entities.push({
            id: window.uid(), type: 'spline', layerId: '0', lineType: 'continuous',
            points: polyPts, closed: (parseInt(props['70'] || '0', 10) & 1) === 1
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

  // ===== SVG 取り込み用ヘルパー（2Dアフィン変換・パス解析） =====
  // 変換行列は SVG 形式 [a, b, c, d, e, f]（x' = a*x + c*y + e, y' = b*x + d*y + f）
  function svgMatMultiply(m, n) {
    return [
      m[0] * n[0] + m[2] * n[1],
      m[1] * n[0] + m[3] * n[1],
      m[0] * n[2] + m[2] * n[3],
      m[1] * n[2] + m[3] * n[3],
      m[0] * n[4] + m[2] * n[5] + m[4],
      m[1] * n[4] + m[3] * n[5] + m[5]
    ];
  }

  function svgParseTransform(str) {
    let mat = [1, 0, 0, 1, 0, 0];
    if (!str) return mat;
    const re = /([a-zA-Z]+)\s*\(([^)]*)\)/g;
    let m;
    while ((m = re.exec(str)) !== null) {
      const args = m[2].trim() === '' ? [] : m[2].trim().split(/[\s,]+/).map(Number);
      const name = m[1].toLowerCase();
      let t = null;
      if (name === 'translate') {
        t = [1, 0, 0, 1, args[0] || 0, args.length > 1 ? args[1] : 0];
      } else if (name === 'scale') {
        const sx = args.length > 0 ? args[0] : 1;
        const sy = args.length > 1 ? args[1] : sx;
        t = [sx, 0, 0, sy, 0, 0];
      } else if (name === 'rotate') {
        const ang = (args[0] || 0) * Math.PI / 180;
        const cos = Math.cos(ang), sin = Math.sin(ang);
        t = [cos, sin, -sin, cos, 0, 0];
        if (args.length >= 3) {
          t = svgMatMultiply(svgMatMultiply([1, 0, 0, 1, args[1], args[2]], t), [1, 0, 0, 1, -args[1], -args[2]]);
        }
      } else if (name === 'matrix') {
        if (args.length >= 6) t = [args[0], args[1], args[2], args[3], args[4], args[5]];
      } else if (name === 'skewx') {
        t = [1, 0, Math.tan((args[0] || 0) * Math.PI / 180), 1, 0, 0];
      } else if (name === 'skewy') {
        t = [1, Math.tan((args[0] || 0) * Math.PI / 180), 0, 1, 0, 0];
      }
      if (t) mat = svgMatMultiply(mat, t);
    }
    return mat;
  }

  function svgApplyMat(mat, x, y) {
    return { x: mat[0] * x + mat[2] * y + mat[4], y: mat[1] * x + mat[3] * y + mat[5] };
  }

  // SVG座標（y下向き）→ CAD座標（y上向き）：変換行列を適用してから y を反転する
  function svgToCad(mat, x, y) {
    const p = svgApplyMat(mat, x, y);
    return { x: p.x, y: -p.y };
  }

  // 円・楕円へ変換行列を適用した結果を、circle（等方スケールの場合）または ellipse エンティティとして返す
  function svgEllipseEntity(cxSvg, cySvg, rx, ry, mat, preferCircle) {
    const center = svgToCad(mat, cxSvg, cySvg);
    const a = mat[0], b = mat[1], c = mat[2], d = mat[3];
    if (preferCircle) {
      const s1 = a * a + b * b, s2 = c * c + d * d, dot = a * c + b * d;
      const ref = Math.max(s1, s2, 1e-12);
      if (Math.abs(s1 - s2) <= ref * 1e-6 && Math.abs(dot) <= ref * 1e-6) {
        return { id: window.uid(), type: 'circle', layerId: '0', lineType: 'continuous', cx: center.x, cy: center.y, r: rx * Math.sqrt(s1) };
      }
    }
    // CAD空間での線形部 S = diag(1,-1) * L * diag(rx, ry) の主軸（S*S^T の固有分解）から楕円を求める
    const s11 = a * rx, s12 = c * ry, s21 = -b * rx, s22 = -d * ry;
    const p = s11 * s11 + s12 * s12;
    const q = s11 * s21 + s12 * s22;
    const r2 = s21 * s21 + s22 * s22;
    const disc = Math.sqrt(Math.max(0, (p - r2) * (p - r2) / 4 + q * q));
    const lmax = (p + r2) / 2 + disc;
    const lmin = Math.max(0, (p + r2) / 2 - disc);
    const erx = Math.sqrt(Math.max(0, lmax));
    const ery = Math.sqrt(Math.max(0, lmin));
    if (!(erx > 0) || !(ery > 1e-9)) return null;
    const rot = 0.5 * Math.atan2(2 * q, p - r2);
    return { id: window.uid(), type: 'ellipse', layerId: '0', lineType: 'continuous', cx: center.x, cy: center.y, rx: erx, ry: ery, rotation: rot };
  }

  // SVG パス（d属性）を解析し、CAD座標のサブパス配列 [{points, closed}] を返す
  // 対応コマンド: M/L/H/V/C/S/Q/T/A/Z（絶対・相対）。曲線と円弧は点列に分割する
  function svgParsePath(d, mat) {
    const subs = [];
    const n = d.length;
    let i = 0;
    let cmd = null;
    let cx = 0, cy = 0;             // 現在点（SVG座標）
    let startX = 0, startY = 0;     // サブパス開始点
    let pts = null;                 // 現在のサブパス（SVG座標の点列）
    let prevCmd = '';
    let prevC2 = null;              // 直前の3次ベジェ第2制御点（S の反射用）
    let prevQ1 = null;              // 直前の2次ベジェ制御点（T の反射用）

    function skipSep() { while (i < n && /[\s,]/.test(d[i])) i++; }
    function readNum() {
      skipSep();
      const m = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(d.slice(i));
      if (!m) return null;
      i += m[0].length;
      return parseFloat(m[0]);
    }
    function readFlag() {
      skipSep();
      if (i < n && (d[i] === '0' || d[i] === '1')) { const v = d[i] === '1'; i++; return v; }
      return false;
    }
    function hasMore() { skipSep(); return i < n && /[+\-.0-9]/.test(d[i]); }
    function flush(closed) {
      if (pts && pts.length >= 2) {
        subs.push({ points: pts.map(p => svgToCad(mat, p.x, p.y)), closed: !!closed });
      }
      pts = null;
    }
    function beginSub(x, y) {
      flush(false);
      pts = [{ x, y }];
      cx = startX = x; cy = startY = y;
    }
    function lineTo(x, y) {
      if (!pts) beginSub(cx, cy);
      pts.push({ x, y });
      cx = x; cy = y;
    }
    function cubicTo(x1, y1, x2, y2, x, y) {
      if (!pts) beginSub(cx, cy);
      const p0x = cx, p0y = cy;
      const len = Math.hypot(x1 - p0x, y1 - p0y) + Math.hypot(x2 - x1, y2 - y1) + Math.hypot(x - x2, y - y2);
      const steps = Math.max(4, Math.min(48, Math.ceil(len / 3)));
      for (let k = 1; k <= steps; k++) {
        const t = k / steps, u = 1 - t;
        pts.push({
          x: u * u * u * p0x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x,
          y: u * u * u * p0y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y
        });
      }
      prevC2 = { x: x2, y: y2 };
      cx = x; cy = y;
    }
    function quadTo(x1, y1, x, y) {
      if (!pts) beginSub(cx, cy);
      const p0x = cx, p0y = cy;
      const len = Math.hypot(x1 - p0x, y1 - p0y) + Math.hypot(x - x1, y - y1);
      const steps = Math.max(4, Math.min(36, Math.ceil(len / 3)));
      for (let k = 1; k <= steps; k++) {
        const t = k / steps, u = 1 - t;
        pts.push({ x: u * u * p0x + 2 * u * t * x1 + t * t * x, y: u * u * p0y + 2 * u * t * y1 + t * t * y });
      }
      prevQ1 = { x: x1, y: y1 };
      cx = x; cy = y;
    }
    function arcTo(rx, ry, phiDeg, largeArc, sweep, x, y) {
      if (!pts) beginSub(cx, cy);
      const x1 = cx, y1 = cy;
      rx = Math.abs(rx); ry = Math.abs(ry);
      if (rx === 0 || ry === 0) { lineTo(x, y); prevC2 = null; prevQ1 = null; return; }
      if (x1 === x && y1 === y) return;
      const phi = phiDeg * Math.PI / 180;
      const cosP = Math.cos(phi), sinP = Math.sin(phi);
      const dx = (x1 - x) / 2, dy = (y1 - y) / 2;
      const x1p = cosP * dx + sinP * dy;
      const y1p = -sinP * dx + cosP * dy;
      let rx2 = rx * rx, ry2 = ry * ry;
      const lambda = (x1p * x1p) / rx2 + (y1p * y1p) / ry2;
      if (lambda > 1) { const s = Math.sqrt(lambda); rx *= s; ry *= s; rx2 = rx * rx; ry2 = ry * ry; }
      const num = rx2 * ry2 - rx2 * y1p * y1p - ry2 * x1p * x1p;
      const den = rx2 * y1p * y1p + ry2 * x1p * x1p;
      let co = den === 0 ? 0 : Math.sqrt(Math.max(0, num / den));
      if (largeArc === sweep) co = -co;
      const cxp = co * rx * y1p / ry;
      const cyp = -co * ry * x1p / rx;
      const ccx = cosP * cxp - sinP * cyp + (x1 + x) / 2;
      const ccy = sinP * cxp + cosP * cyp + (y1 + y) / 2;
      const ang = (ux, uy, vx, vy) => {
        const dot = (ux * vx + uy * vy) / (Math.hypot(ux, uy) * Math.hypot(vx, vy));
        let a = Math.acos(Math.max(-1, Math.min(1, dot)));
        if (ux * vy - uy * vx < 0) a = -a;
        return a;
      };
      const th1 = ang(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
      let dth = ang((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry) % (Math.PI * 2);
      if (!sweep && dth > 0) dth -= Math.PI * 2;
      if (sweep && dth < 0) dth += Math.PI * 2;
      const steps = Math.max(2, Math.min(72, Math.ceil(Math.abs(dth) / (Math.PI / 12))));
      for (let k = 1; k <= steps; k++) {
        const th = th1 + dth * (k / steps);
        const ex = rx * Math.cos(th), ey = ry * Math.sin(th);
        pts.push({ x: ccx + cosP * ex - sinP * ey, y: ccy + sinP * ex + cosP * ey });
      }
      cx = x; cy = y;
    }

    while (i < n) {
      skipSep();
      if (i >= n) break;
      if (/[a-zA-Z]/.test(d[i])) {
        cmd = d[i]; i++;
        if (cmd === 'Z' || cmd === 'z') {
          if (pts && pts.length >= 2) {
            const first = pts[0], last = pts[pts.length - 1];
            if (Math.abs(first.x - last.x) < 1e-9 && Math.abs(first.y - last.y) < 1e-9) pts.pop();
          }
          flush(true);
          cx = startX; cy = startY;
          prevCmd = 'Z'; prevC2 = null; prevQ1 = null;
          cmd = null;
          continue;
        }
      }
      if (!cmd) break;
      const rel = cmd >= 'a' && cmd <= 'z';
      const C = cmd.toUpperCase();
      const ox = rel ? cx : 0, oy = rel ? cy : 0;
      if (C === 'M') {
        const x = readNum(), y = readNum();
        if (x === null || y === null) break;
        beginSub(x + ox, y + oy);
        prevCmd = 'M'; prevC2 = null; prevQ1 = null;
        cmd = rel ? 'l' : 'L'; // 以後の座標ペアは暗黙の lineto
      } else if (C === 'L') {
        const x = readNum(), y = readNum();
        if (x === null || y === null) break;
        lineTo(x + ox, y + oy);
        prevCmd = 'L'; prevC2 = null; prevQ1 = null;
      } else if (C === 'H') {
        const x = readNum();
        if (x === null) break;
        lineTo(x + ox, cy);
        prevCmd = 'H'; prevC2 = null; prevQ1 = null;
      } else if (C === 'V') {
        const y = readNum();
        if (y === null) break;
        lineTo(cx, y + oy);
        prevCmd = 'V'; prevC2 = null; prevQ1 = null;
      } else if (C === 'C') {
        const x1 = readNum(), y1 = readNum(), x2 = readNum(), y2 = readNum(), x = readNum(), y = readNum();
        if (y === null) break;
        cubicTo(x1 + ox, y1 + oy, x2 + ox, y2 + oy, x + ox, y + oy);
        prevCmd = 'C'; prevQ1 = null;
      } else if (C === 'S') {
        const x2 = readNum(), y2 = readNum(), x = readNum(), y = readNum();
        if (y === null) break;
        const hasPrev = (prevCmd === 'C' || prevCmd === 'S') && prevC2;
        cubicTo(hasPrev ? 2 * cx - prevC2.x : cx, hasPrev ? 2 * cy - prevC2.y : cy, x2 + ox, y2 + oy, x + ox, y + oy);
        prevCmd = 'S'; prevQ1 = null;
      } else if (C === 'Q') {
        const x1 = readNum(), y1 = readNum(), x = readNum(), y = readNum();
        if (y === null) break;
        quadTo(x1 + ox, y1 + oy, x + ox, y + oy);
        prevCmd = 'Q'; prevC2 = null;
      } else if (C === 'T') {
        const x = readNum(), y = readNum();
        if (y === null) break;
        const hasPrev = (prevCmd === 'Q' || prevCmd === 'T') && prevQ1;
        quadTo(hasPrev ? 2 * cx - prevQ1.x : cx, hasPrev ? 2 * cy - prevQ1.y : cy, x + ox, y + oy);
        prevCmd = 'T'; prevC2 = null;
      } else if (C === 'A') {
        const rx = readNum(), ry = readNum(), phi = readNum();
        const laf = readFlag(), sf = readFlag();
        const x = readNum(), y = readNum();
        if (y === null) break;
        arcTo(rx, ry, phi, laf, sf, x + ox, y + oy);
        prevCmd = 'A'; prevC2 = null; prevQ1 = null;
      } else {
        break;
      }
      if (!hasMore()) cmd = null;
    }
    flush(false);
    return subs;
  }

  function parseSvgText(text) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(text, 'image/svg+xml');
    const buckets = { line: [], rect: [], circle: [], ellipse: [], poly: [] };
    const IDENTITY = [1, 0, 0, 1, 0, 0];

    function visit(el, parentMat) {
      const mat = svgMatMultiply(parentMat, svgParseTransform(el.getAttribute ? el.getAttribute('transform') : null));
      const tag = el.tagName ? el.tagName.toLowerCase() : '';
      if (tag === 'line') {
        const p1 = svgToCad(mat, parseFloat(el.getAttribute('x1') || 0), parseFloat(el.getAttribute('y1') || 0));
        const p2 = svgToCad(mat, parseFloat(el.getAttribute('x2') || 0), parseFloat(el.getAttribute('y2') || 0));
        buckets.line.push({ id: window.uid(), type: 'line', layerId: '0', lineType: 'continuous', x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y });
      } else if (tag === 'rect') {
        const x = parseFloat(el.getAttribute('x') || 0);
        const y = parseFloat(el.getAttribute('y') || 0);
        const w = parseFloat(el.getAttribute('width') || 0);
        const h = parseFloat(el.getAttribute('height') || 0);
        if (w > 0 && h > 0) {
          const corners = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([px, py]) => svgToCad(mat, px, py));
          if (Math.abs(mat[1]) < 1e-12 && Math.abs(mat[2]) < 1e-12) {
            // 軸平行のままなら従来どおり rect エンティティ（角の min/max で正規化）
            const xs = corners.map(p => p.x), ys = corners.map(p => p.y);
            const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
            buckets.rect.push({ id: window.uid(), type: 'rect', layerId: '0', lineType: 'continuous', x: minX, y: minY, w: maxX - minX, h: maxY - minY });
          } else {
            buckets.poly.push({ id: window.uid(), type: 'polyline', layerId: '0', lineType: 'continuous', points: corners, closed: true });
          }
        }
      } else if (tag === 'circle') {
        const r = Math.abs(parseFloat(el.getAttribute('r') || 5));
        const ent = svgEllipseEntity(parseFloat(el.getAttribute('cx') || 0), parseFloat(el.getAttribute('cy') || 0), r, r, mat, true);
        if (ent) buckets[ent.type === 'circle' ? 'circle' : 'ellipse'].push(ent);
      } else if (tag === 'ellipse') {
        const rx = Math.abs(parseFloat(el.getAttribute('rx') || 0));
        const ry = Math.abs(parseFloat(el.getAttribute('ry') || 0));
        if (rx > 0 && ry > 0) {
          const ent = svgEllipseEntity(parseFloat(el.getAttribute('cx') || 0), parseFloat(el.getAttribute('cy') || 0), rx, ry, mat, false);
          if (ent) buckets.ellipse.push(ent);
        }
      } else if (tag === 'polyline' || tag === 'polygon') {
        const rawPts = (el.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number);
        const pts = [];
        for (let k = 0; k < rawPts.length - 1; k += 2) {
          if (!isNaN(rawPts[k]) && !isNaN(rawPts[k + 1])) pts.push(svgToCad(mat, rawPts[k], rawPts[k + 1]));
        }
        if (pts.length >= 2) {
          buckets.poly.push({ id: window.uid(), type: 'polyline', layerId: '0', lineType: 'continuous', points: pts, closed: tag === 'polygon' });
        }
      } else if (tag === 'path') {
        const dAttr = el.getAttribute('d') || '';
        if (dAttr.trim()) {
          svgParsePath(dAttr, mat).forEach(sub => {
            buckets.poly.push({ id: window.uid(), type: 'polyline', layerId: '0', lineType: 'continuous', points: sub.points, closed: sub.closed });
          });
        }
      }
      const children = el.children || [];
      for (let k = 0; k < children.length; k++) visit(children[k], mat);
    }

    if (doc.documentElement) visit(doc.documentElement, IDENTITY);
    return [...buckets.line, ...buckets.rect, ...buckets.circle, ...buckets.poly, ...buckets.ellipse];
  }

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
          if (parsed && parsed.format === EXCHANGE_FORMAT) {
            // 共通交換JSON：自前形式と判別し、現在の図面へ「追加」として取り込む
            const res = parseExchangeJson(parsed);
            if (res.entities.length > 0) {
              window.saveHistory();
              window.CADState.entities.push(...res.entities);
              window.CADState.selectedIds.clear();
              res.entities.forEach(e => window.CADState.selectedIds.add(e.id));
            }
            let note = '共通交換JSONとして取り込みました';
            if (res.createdLayers.length > 0) note += `（レイヤー「${res.createdLayers.join('」「')}」を新規作成）`;
            if (res.skipped > 0) note += ` ※対応できない要素 ${res.skipped} 件をスキップしました`;
            onDone(file.name, res.entities.length, note);
            return;
          }
          window.saveHistory();
          if (parsed.layers) window.CADState.layers = parsed.layers;
          if (parsed.entities) window.CADState.entities = parsed.entities;
          window.CADState.blocks = parsed.blocks || {};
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
    const svgEnts = [];
    s.entities.forEach(ent => {
      if (ent.type === 'blockref') svgEnts.push(...window.CADGeom.explodeBlockRef(ent));
      else svgEnts.push(ent);
    });
    svgEnts.forEach(ent => {
      const layer = s.layers.find(l => l.id === ent.layerId) || s.layers[0];
      if (!layer || !layer.visible || layer.frozen) return;
      const c = ent.color || layer.color;
      const sw = ent.lineWidth || layer.lineWidth || 0.25;
      const dash = ent.lineType === 'dashed' ? 'stroke-dasharray="4,3"' : (ent.lineType === 'center' ? 'stroke-dasharray="8,2,1,2"' : '');
      if (ent.type === 'line' || ent.type === 'dim') svg += `  <line x1="${ent.x1}" y1="${-ent.y1}" x2="${ent.x2}" y2="${-ent.y2}" stroke="${c}" stroke-width="${sw}" ${dash} />\n`;
      if (ent.type === 'xline') {
        const [a, bPt] = window.CADGeom.getXlineSpan(ent, 2000);
        svg += `  <line x1="${a.x}" y1="${-a.y}" x2="${bPt.x}" y2="${-bPt.y}" stroke="${c}" stroke-dasharray="6,4" stroke-width="${sw}" />\n`;
      }
      if (ent.type === 'rect') svg += `  <rect x="${ent.x}" y="${-(ent.y + ent.h)}" width="${ent.w}" height="${ent.h}" fill="none" stroke="${c}" stroke-width="${sw}" ${dash} />\n`;
      if (ent.type === 'circle') svg += `  <circle cx="${ent.cx}" cy="${-ent.cy}" r="${ent.r}" fill="none" stroke="${c}" stroke-width="${sw}" ${dash} />\n`;
      if (ent.type === 'arc') {
        const a0 = ent.startAngle || 0, a1 = (ent.endAngle ?? a0);
        const steps = Math.max(2, Math.ceil(Math.abs(a1 - a0) / (Math.PI / 16)));
        const apts = [];
        for (let k = 0; k <= steps; k++) { const a = a0 + (a1 - a0) * (k / steps); apts.push(`${(ent.cx + ent.r * Math.cos(a)).toFixed(3)},${-(ent.cy + ent.r * Math.sin(a)).toFixed(3)}`); }
        svg += `  <polyline points="${apts.join(' ')}" fill="none" stroke="${c}" stroke-width="${sw}" ${dash} />\n`;
      }
      if (ent.type === 'ellipse') {
        const epts = window.CADGeom.getEllipsePoints(ent, 48).map(p => `${p.x.toFixed(3)},${(-p.y).toFixed(3)}`).join(' ');
        svg += `  <polygon points="${epts}" fill="none" stroke="${c}" stroke-width="${sw}" ${dash} />\n`;
      }
      if (ent.type === 'spline' && ent.points) {
        const spts = window.CADGeom.getSplinePoints(ent).map(p => `${p.x.toFixed(3)},${(-p.y).toFixed(3)}`).join(' ');
        svg += ent.closed
          ? `  <polygon points="${spts}" fill="none" stroke="${c}" stroke-width="${sw}" ${dash} />\n`
          : `  <polyline points="${spts}" fill="none" stroke="${c}" stroke-width="${sw}" ${dash} />\n`;
      }
      if (ent.type === 'polyline' && ent.points) svg += `  <polyline points="${ent.points.map(p => `${p.x},${-p.y}`).join(' ')}" fill="none" stroke="${c}" stroke-width="${sw}" ${dash} />\n`;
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
    const lines = ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '0', 'ENDSEC', '0', 'SECTION', '2', 'TABLES', '0', 'TABLE', '2', 'LAYER', '70', String(s.layers.length)];
    const layerNameMap = {};
    s.layers.forEach((l, idx) => {
      const cleanName = l.name.replace(/[^a-zA-Z0-9_-]/g, '_') || `LAYER_${idx}`;
      layerNameMap[l.id] = cleanName;
      lines.push('0', 'LAYER', '2', cleanName, '70', '0', '62', String(idx === 0 ? 7 : (idx === 1 ? 1 : (idx === 2 ? 3 : 4))), '6', 'CONTINUOUS');
    });
    lines.push('0', 'ENDTAB', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES');

    const dxfEnts = [];
    s.entities.forEach(ent => {
      if (ent.type === 'blockref') dxfEnts.push(...window.CADGeom.explodeBlockRef(ent));
      else dxfEnts.push(ent);
    });
    dxfEnts.forEach(ent => {
      const layerName = layerNameMap[ent.layerId] || '0';
      if (ent.type === 'line' || ent.type === 'dim') {
        lines.push('0', 'LINE', '8', layerName, '10', ent.x1.toFixed(4), '20', ent.y1.toFixed(4), '30', '0.0', '11', ent.x2.toFixed(4), '21', ent.y2.toFixed(4), '31', '0.0');
      } else if (ent.type === 'xline') {
        const dx = ent.dx ?? 1, dy = ent.dy ?? 0;
        const len = Math.hypot(dx, dy) || 1;
        lines.push('0', 'XLINE', '8', layerName, '10', ent.x.toFixed(4), '20', ent.y.toFixed(4), '30', '0.0', '11', (dx / len).toFixed(6), '21', (dy / len).toFixed(6), '31', '0.0');
      } else if (ent.type === 'circle') {
        lines.push('0', 'CIRCLE', '8', layerName, '10', ent.cx.toFixed(4), '20', ent.cy.toFixed(4), '30', '0.0', '40', ent.r.toFixed(4));
      } else if (ent.type === 'arc') {
        lines.push('0', 'ARC', '8', layerName, '10', ent.cx.toFixed(4), '20', ent.cy.toFixed(4), '30', '0.0', '40', ent.r.toFixed(4), '50', (ent.startAngle * 180 / Math.PI).toFixed(4), '51', (ent.endAngle * 180 / Math.PI).toFixed(4));
      } else if (ent.type === 'ellipse') {
        const rot = ent.rotation || 0;
        let emx, emy, eratio;
        if (ent.rx >= ent.ry) { emx = ent.rx * Math.cos(rot); emy = ent.rx * Math.sin(rot); eratio = ent.rx > 0 ? ent.ry / ent.rx : 1; }
        else { emx = -ent.ry * Math.sin(rot); emy = ent.ry * Math.cos(rot); eratio = ent.ry > 0 ? ent.rx / ent.ry : 1; }
        lines.push('0', 'ELLIPSE', '8', layerName, '10', ent.cx.toFixed(4), '20', ent.cy.toFixed(4), '30', '0.0', '11', emx.toFixed(4), '21', emy.toFixed(4), '31', '0.0', '40', eratio.toFixed(6), '41', '0.0', '42', (Math.PI * 2).toFixed(6));
      } else if (ent.type === 'spline' && ent.points && ent.points.length > 1) {
        const spts = window.CADGeom.getSplinePoints(ent);
        const chain = ent.closed && spts.length > 2 ? [...spts, spts[0]] : spts;
        for (let i = 0; i < chain.length - 1; i++) {
          const p1 = chain[i], p2 = chain[i + 1];
          lines.push('0', 'LINE', '8', layerName, '10', p1.x.toFixed(4), '20', p1.y.toFixed(4), '30', '0.0', '11', p2.x.toFixed(4), '21', p2.y.toFixed(4), '31', '0.0');
        }
      } else if (ent.type === 'rect') {
        const pts = [[ent.x, ent.y], [ent.x + ent.w, ent.y], [ent.x + ent.w, ent.y + ent.h], [ent.x, ent.y + ent.h]];
        for (let i = 0; i < 4; i++) {
          const p1 = pts[i], p2 = pts[(i + 1) % 4];
          lines.push('0', 'LINE', '8', layerName, '10', p1[0].toFixed(4), '20', p1[1].toFixed(4), '30', '0.0', '11', p2[0].toFixed(4), '21', p2[1].toFixed(4), '31', '0.0');
        }
      } else if ((ent.type === 'polyline' || ent.type === 'hatch') && ent.points && ent.points.length > 1) {
        for (let i = 0; i < ent.points.length - 1; i++) {
          const p1 = ent.points[i], p2 = ent.points[i + 1];
          lines.push('0', 'LINE', '8', layerName, '10', p1.x.toFixed(4), '20', p1.y.toFixed(4), '30', '0.0', '11', p2.x.toFixed(4), '21', p2.y.toFixed(4), '31', '0.0');
        }
      } else if (ent.type === 'text') {
        lines.push('0', 'TEXT', '8', layerName, '10', ent.x.toFixed(4), '20', ent.y.toFixed(4), '30', '0.0', '40', (ent.height || 10).toFixed(2), '1', ent.text);
      } else if (ent.type === 'leader' && ent.points && ent.points.length >= 2) {
        for (let i = 0; i < ent.points.length - 1; i++) {
          const p1 = ent.points[i], p2 = ent.points[i + 1];
          lines.push('0', 'LINE', '8', layerName, '10', p1.x.toFixed(4), '20', p1.y.toFixed(4), '30', '0.0', '11', p2.x.toFixed(4), '21', p2.y.toFixed(4), '31', '0.0');
        }
        const last = ent.points[ent.points.length - 1];
        if (ent.text) lines.push('0', 'TEXT', '8', layerName, '10', (last.x + 2).toFixed(4), '20', (last.y + 2).toFixed(4), '30', '0.0', '40', (ent.height || 8).toFixed(2), '1', ent.text);
      }
    });
    lines.push('0', 'ENDSEC', '0', 'EOF');
    downloadBlob(new Blob([lines.join('\r\n')], { type: 'application/dxf' }), 'webcad_export.dxf');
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

    ctx.strokeStyle = opts.colorMode === 'dark' ? '#4b5563' : '#111827';
    ctx.lineWidth = 1.2;
    const margin = 10 * pxPerMm;
    // 図面枠（印刷時のみ。既定ON）
    if (opts.frame !== false) {
      ctx.strokeRect(margin, margin, targetCanvas.width - margin * 2, targetCanvas.height - margin * 2);
    }

    const filtered = s.entities.filter(ent => {
      const layer = s.layers.find(l => l.id === ent.layerId) || s.layers[0];
      if (!layer || !layer.visible || layer.frozen) return false;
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
    // 表題欄ON時は下部に帯（14mm）と間隔分の余白を確保し、図面と重ならないようにする
    const titleReserveMm = opts.titleBlock ? 14 : 0;
    const innerHmm = paperH - 24 - titleReserveMm;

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
    const cy = targetCanvas.height / 2 - (titleReserveMm / 2) * pxPerMm;

    const toScreen = (wx, wy) => ({
      x: cx + (wx - midX) * totalScalePxPerWorldMm,
      y: cy - (wy - midY) * totalScalePxPerWorldMm
    });

    for (const ent of filtered) {
      const layer = s.layers.find(l => l.id === ent.layerId) || s.layers[0];
      let color = ent.color || layer.color;
      if (opts.colorMode === 'mono') color = '#000000';
      else if (opts.colorMode === 'colorLight' && color.toLowerCase() === '#ffffff') color = '#111827';
      window.CADRenderer.drawEntityCustom(ctx, ent, color, false, layer, toScreen, totalScalePxPerWorldMm, opts.lineBoost ? pxPerMm : 0);
    }

    // 縮尺の表示文字列（実寸縮尺）
    let scaleText;
    if (opts.scaleMode === 'fit') {
      scaleText = ratio <= 1 ? `約 1 : ${Math.max(1, Math.round(1 / ratio))}` : `約 ${ratio.toFixed(1)} : 1`;
    } else {
      const denom = 1 / ratio;
      scaleText = `1 : ${Number.isInteger(denom) ? denom : denom.toFixed(1)}`;
    }

    if (opts.titleBlock) {
      // ===== 表題欄（下辺の帯状・セル区切り／印刷時のみ） =====
      const ink = opts.colorMode === 'dark' ? '#e5e7eb' : '#111827';
      const subInk = opts.colorMode === 'dark' ? '#9ca3af' : '#4b5563';
      const docTitle = (opts.docTitle && String(opts.docTitle).trim()) || '無題';
      const author = (opts.author && String(opts.author).trim()) || '';
      const now = new Date();
      const dateStr = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')}`;
      const bandH = 14 * pxPerMm;
      const bandX = margin, bandY = targetCanvas.height - margin - bandH, bandW = targetCanvas.width - margin * 2;
      const authorW = 48 * pxPerMm, dateW = 40 * pxPerMm, scaleW = 40 * pxPerMm;
      const titleW = bandW - authorW - dateW - scaleW;
      const div1X = bandX + titleW, div2X = div1X + scaleW, div3X = div2X + dateW;
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(1, 0.35 * pxPerMm);
      ctx.strokeRect(bandX, bandY, bandW, bandH);
      ctx.beginPath();
      ctx.moveTo(div1X, bandY); ctx.lineTo(div1X, bandY + bandH);
      ctx.moveTo(div2X, bandY); ctx.lineTo(div2X, bandY + bandH);
      ctx.moveTo(div3X, bandY); ctx.lineTo(div3X, bandY + bandH);
      ctx.stroke();
      const labelFont = `${Math.max(7, Math.round(1.9 * pxPerMm))}px sans-serif`;
      const valueFont = `${Math.max(8, Math.round(2.9 * pxPerMm))}px sans-serif`;
      const cellLabel = (x, txt) => { ctx.fillStyle = subInk; ctx.font = labelFont; ctx.fillText(txt, x + 1.6 * pxPerMm, bandY + 4.4 * pxPerMm); };
      const cellValue = (x, txt) => { ctx.fillStyle = ink; ctx.font = valueFont; ctx.fillText(txt, x + 1.6 * pxPerMm, bandY + 11.4 * pxPerMm); };
      // 図名セル（左・大）
      cellLabel(bandX, '図名');
      let titleFontPx = Math.max(9, Math.round(4.0 * pxPerMm));
      ctx.fillStyle = ink;
      ctx.font = `bold ${titleFontPx}px sans-serif`;
      const maxTitleW = titleW - 4 * pxPerMm;
      while (titleFontPx > 8 && ctx.measureText(docTitle).width > maxTitleW) {
        titleFontPx -= 1;
        ctx.font = `bold ${titleFontPx}px sans-serif`;
      }
      ctx.fillText(docTitle, bandX + 1.6 * pxPerMm, bandY + 11.4 * pxPerMm);
      cellLabel(div1X, '縮尺'); cellValue(div1X, scaleText);
      cellLabel(div2X, '日付'); cellValue(div2X, dateStr);
      cellLabel(div3X, '作成者'); cellValue(div3X, author);
    } else {
      ctx.fillStyle = opts.colorMode === 'dark' ? '#9ca3af' : '#374151';
      ctx.font = `${Math.max(9, Math.round(3.2 * pxPerMm))}px Consolas, monospace`;
      const scaleLabel = opts.scaleMode === 'fit' ? `AUTO FIT (${ratio.toFixed(2)}x)` : `SCALE ${ratio}:1`;
      ctx.fillText(`WebCAD Pro | ${opts.paper.replace('_', ' ')} | ${scaleLabel}`, margin + 6, targetCanvas.height - margin - 6);
    }

    // ===== 斜め立体図（アイソメ線画／印刷実行時のみ・プレビューには出さない） =====
    // 2D図形を opts.isoHeight (mm) の高さで押し出したものとしてアイソメ投影する簡易方式。
    // 対応要素：line / rect / circle / arc / polyline / hatch / point
    // 非対応（注記・無限線のため除外）：text / dim / leader / xline
    if (opts.iso && opts.forPrint) {
      const H3 = Math.max(0, Number(opts.isoHeight) || 0);
      const shapes = [];
      const pushChain = (pts, closed, color, pointOnly) => {
        if (pts && (pts.length >= 2 || pointOnly)) shapes.push({ pts, closed, color, pointOnly: !!pointOnly });
      };
      const isoEnts = [];
      for (const fe of filtered) {
        if (fe.type === 'blockref') isoEnts.push(...window.CADGeom.explodeBlockRef(fe));
        else isoEnts.push(fe);
      }
      for (const ent of isoEnts) {
        const layer = s.layers.find(l => l.id === ent.layerId) || s.layers[0];
        let color = ent.color || layer.color;
        if (opts.colorMode === 'mono') color = '#000000';
        else if (opts.colorMode === 'colorLight' && color.toLowerCase() === '#ffffff') color = '#111827';
        if (ent.type === 'line') {
          pushChain([{ x: ent.x1, y: ent.y1 }, { x: ent.x2, y: ent.y2 }], false, color);
        } else if (ent.type === 'rect') {
          pushChain([
            { x: ent.x, y: ent.y }, { x: ent.x + ent.w, y: ent.y },
            { x: ent.x + ent.w, y: ent.y + ent.h }, { x: ent.x, y: ent.y + ent.h }
          ], true, color);
        } else if (ent.type === 'circle') {
          const pts = [];
          for (let i = 0; i < 24; i++) {
            const a = (i / 24) * Math.PI * 2;
            pts.push({ x: ent.cx + ent.r * Math.cos(a), y: ent.cy + ent.r * Math.sin(a) });
          }
          pushChain(pts, true, color);
        } else if (ent.type === 'arc') {
          const a0 = Number(ent.startAngle) || 0;
          const a1 = (ent.endAngle !== undefined && ent.endAngle !== null) ? Number(ent.endAngle) : a0 + Math.PI * 2;
          const steps = Math.max(2, Math.ceil(Math.abs(a1 - a0) / (Math.PI / 12)));
          const pts = [];
          for (let i = 0; i <= steps; i++) {
            const a = a0 + (a1 - a0) * (i / steps);
            pts.push({ x: ent.cx + ent.r * Math.cos(a), y: ent.cy + ent.r * Math.sin(a) });
          }
          pushChain(pts, false, color);
        } else if (ent.type === 'ellipse') {
          pushChain(window.CADGeom.getEllipsePoints(ent, 24), true, color);
        } else if (ent.type === 'spline' && ent.points && ent.points.length > 1) {
          pushChain(window.CADGeom.getSplinePoints(ent), !!ent.closed, color);
        } else if ((ent.type === 'polyline' || ent.type === 'hatch') && ent.points && ent.points.length > 1) {
          pushChain(ent.points.map(p => ({ x: p.x, y: p.y })), !!ent.closed, color);
        } else if (ent.type === 'point') {
          pushChain([{ x: ent.x, y: ent.y }], false, color, true);
        }
      }
      if (shapes.length) {
        const proj = (x, y, z) => ({ x: (x - y) * 0.8660254, y: (x + y) * 0.5 - z });
        let mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity;
        const allShapes = shapes.map(sh => {
          const pp = sh.pts.map(p => ({ b: proj(p.x, p.y, 0), t: proj(p.x, p.y, H3) }));
          for (const q of pp) for (const r of [q.b, q.t]) {
            if (r.x < mnx) mnx = r.x; if (r.x > mxx) mxx = r.x;
            if (r.y < mny) mny = r.y; if (r.y > mxy) mxy = r.y;
          }
          return { ...sh, pp };
        });
        // 右上の隅パネル（背景を塗って下の図面と切り分ける）
        const boxW = (paperW - 20) * 0.34 * pxPerMm;
        const boxH = (paperH - 20) * 0.36 * pxPerMm;
        const boxX = targetCanvas.width - margin - boxW;
        const boxY = margin;
        ctx.fillStyle = opts.colorMode === 'dark' ? '#111317' : '#ffffff';
        ctx.fillRect(boxX, boxY, boxW, boxH);
        ctx.strokeStyle = opts.colorMode === 'dark' ? '#4b5563' : '#9ca3af';
        ctx.lineWidth = 1;
        ctx.setLineDash([]);
        ctx.strokeRect(boxX, boxY, boxW, boxH);
        const pad = 3 * pxPerMm;
        const iw = Math.max(1, mxx - mnx), ih = Math.max(1, mxy - mny);
        const k = Math.min((boxW - pad * 2) / iw, (boxH - pad * 2) / ih);
        const ox = boxX + boxW / 2, oy = boxY + boxH / 2;
        const ccx = (mnx + mxx) / 2, ccy = (mny + mxy) / 2;
        const toIso = (p) => ({ x: ox + (p.x - ccx) * k, y: oy + (p.y - ccy) * k });
        ctx.lineWidth = Math.max(1, 0.22 * pxPerMm);
        const strokeChain = (pts, closed) => {
          ctx.beginPath();
          pts.forEach((p, i) => { const sp = toIso(p); if (i === 0) ctx.moveTo(sp.x, sp.y); else ctx.lineTo(sp.x, sp.y); });
          if (closed) ctx.closePath();
          ctx.stroke();
        };
        for (const sh of allShapes) {
          ctx.strokeStyle = sh.color;
          if (sh.pointOnly) {
            const b = toIso(sh.pp[0].b), t = toIso(sh.pp[0].t);
            ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(t.x, t.y); ctx.stroke();
            continue;
          }
          strokeChain(sh.pp.map(q => q.b), sh.closed);
          strokeChain(sh.pp.map(q => q.t), sh.closed);
          const n = sh.pp.length;
          const step = Math.max(1, Math.ceil(n / 6));
          for (let i = 0; i < n; i += step) {
            const b = toIso(sh.pp[i].b), t = toIso(sh.pp[i].t);
            ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(t.x, t.y); ctx.stroke();
          }
        }
      }
    }
  }

  return {
    exportJson,
    exportExchangeJson,
    importAnyFile,
    exportPng,
    exportSvg,
    exportDxf,
    renderPrintCanvas
  };
})();
