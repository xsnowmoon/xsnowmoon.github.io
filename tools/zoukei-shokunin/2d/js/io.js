window.CADIO = (() => {
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 2000);
  }

  function exportJson() {
    const s = window.CADState;
    if (window.__syncSheet) window.__syncSheet();
    // 履歴スタック（_hist/_redo）は保存対象に含めない
    const sheetsOut = (s.sheets || []).map(sh => window.__stripSheetForSave ? window.__stripSheetForSave(sh) : sh);
    const data = JSON.stringify({ version: '2.1', app: 'SELENE 2D CAD Offline', layers: s.layers, entities: s.entities, blocks: s.blocks || {}, sheets: sheetsOut, activeSheetId: s.activeSheetId || null }, null, 2);
    downloadBlob(new Blob([data], { type: 'application/json' }), 'selene_2d_drawing.json');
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
      source: 'SELENE 2D CAD',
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
    downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), 'selene_2d_exchange.json');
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

  // ===== SELENE 3D連携JSON（selene-exchange v1） =====
  // 形式: { format: 'selene-exchange', version: 1, unit: 'mm', source: 'SELENE 2D',
  //         outlines: [{ name, kind, layer, closed, points: [[x, y], ...] }] }
  // 座標は2D平面・mm（x右・y上）。輪郭（outline）の受け渡し専用形式で、
  // SELENE 3D CAD（2.43）と同一仕様。3Dで型紙展開した輪郭を2Dで読み込んで
  // 縫い代・記号を付けて仕上げたり、2Dで描いた輪郭を3Dへ渡したりする。
  const SELENE_EXCHANGE_FORMAT = 'selene-exchange';

  // 点列（閉じた輪郭）の内側に点があるか（レイキャスティング）
  function outlinePointInPolygon(pts, px, py) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i].x, yi = pts[i].y, xj = pts[j].x, yj = pts[j].y;
      if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }

  // 自前エンティティ → selene-exchange の outline。変換できないものは null を返す。
  // 戻り値: { outline, pts }（pts は name 付けの判定に使う点列）。
  // パーツ名ラベルによる name 付けは buildSeleneExchange 側で行う。
  function entityToOutline(ent, layerName) {
    const R = exchRound;
    let pts = null;
    let closed = false;
    switch (ent.type) {
      case 'line':
        pts = [{ x: ent.x1, y: ent.y1 }, { x: ent.x2, y: ent.y2 }];
        closed = false;
        break;
      case 'polyline':
        if (!ent.points || ent.points.length < 2) return null;
        pts = ent.points.map(p => ({ x: p.x, y: p.y }));
        closed = !!ent.closed;
        break;
      case 'rect':
        pts = [
          { x: ent.x, y: ent.y }, { x: ent.x + ent.w, y: ent.y },
          { x: ent.x + ent.w, y: ent.y + ent.h }, { x: ent.x, y: ent.y + ent.h }
        ];
        closed = true;
        break;
      case 'circle': {
        pts = [];
        const N = 64;
        for (let i = 0; i < N; i++) {
          const a = (i / N) * Math.PI * 2;
          pts.push({ x: ent.cx + ent.r * Math.cos(a), y: ent.cy + ent.r * Math.sin(a) });
        }
        closed = true;
        break;
      }
      case 'arc': {
        // 円弧は補間点列にする（反時計回り startAngle → endAngle）
        let sweep = (ent.endAngle || 0) - (ent.startAngle || 0);
        if (sweep < 0) sweep += Math.PI * 2;
        if (!(sweep > 0)) return null;
        const steps = Math.max(2, Math.ceil(sweep / (Math.PI / 36)));
        pts = [];
        for (let i = 0; i <= steps; i++) {
          const a = (ent.startAngle || 0) + sweep * (i / steps);
          pts.push({ x: ent.cx + ent.r * Math.cos(a), y: ent.cy + ent.r * Math.sin(a) });
        }
        closed = false;
        break;
      }
      case 'ellipse': {
        const ep = window.CADGeom.getEllipsePoints(ent, 64);
        if (!ep || ep.length < 2) return null;
        pts = ep;
        closed = true;
        break;
      }
      case 'spline': {
        if (!ent.points || ent.points.length < 2) return null;
        const sp = window.CADGeom.getSplinePoints(ent);
        if (!sp || sp.length < 2) return null;
        pts = sp;
        closed = !!ent.closed;
        break;
      }
      case 'hatch': {
        // ハッチングは境界形状のみを輪郭として出す
        if (ent.shape === 'circle') {
          pts = [];
          const N = 64;
          for (let i = 0; i < N; i++) {
            const a = (i / N) * Math.PI * 2;
            pts.push({ x: ent.cx + ent.r * Math.cos(a), y: ent.cy + ent.r * Math.sin(a) });
          }
          closed = true;
        } else if (ent.points && ent.points.length >= 2) {
          pts = ent.points.map(p => ({ x: p.x, y: p.y }));
          closed = true;
        } else {
          return null;
        }
        break;
      }
      default:
        return null;
    }
    if (!pts || pts.length < 2) return null;
    const kind = (typeof ent.kind === 'string' && ent.kind) ? ent.kind : 'outline';
    const name = (typeof ent.partName === 'string' && ent.partName) ? ent.partName : '';
    return {
      outline: {
        name, kind, layer: layerName, closed,
        points: pts.map(p => [R(p.x), R(p.y)])
      },
      pts
    };
  }

  // 図形群 → selene-exchange データ。戻り値: { data, exported, skipped }
  // 非表示・凍結レイヤーの図形と、文字・寸法・点など輪郭でない図形は対象外。
  function buildSeleneExchange(entities) {
    const s = window.CADState;
    const partLabels = entities.filter(e => e.type === 'text' && e.kind === 'partlabel');
    const data = {
      format: SELENE_EXCHANGE_FORMAT,
      version: 1,
      unit: 'mm',
      source: 'SELENE 2D',
      outlines: []
    };
    let skipped = 0;
    const builtPts = []; // data.outlines と同じ順の点列（name 付け判定用）
    const pushConverted = (ent) => {
      const layer = s.layers.find(l => l.id === ent.layerId) || s.layers[0];
      if (!layer || !layer.visible || layer.frozen) { skipped++; return; }
      const r = entityToOutline(ent, layer.name);
      if (r) { data.outlines.push(r.outline); builtPts.push(r.pts); }
      else skipped++;
    };
    entities.forEach(ent => {
      if (ent.type === 'blockref') {
        // ブロック参照は実図形へ分解して出す（共通交換JSONと同じ方針）
        const def = (s.blocks || {})[ent.name];
        if (!def || !def.entities) { skipped++; return; }
        window.CADGeom.explodeBlockRef(ent).forEach(pushConverted);
      } else {
        pushConverted(ent);
      }
    });
    // パーツ名ラベルの name 付け：ラベルを含む閉じた輪郭のうち面積最小のものへ。
    // （縫い代のように本体を囲む輪郭ではなく、ラベルが書かれた本体側へ付ける）
    const polyArea = (pts) => {
      let a = 0;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += (pts[j].x + pts[i].x) * (pts[j].y - pts[i].y);
      return Math.abs(a / 2);
    };
    partLabels.forEach(lb => {
      if (typeof lb.partName !== 'string' || !lb.partName) return;
      let best = -1, bestArea = Infinity;
      data.outlines.forEach((o, idx) => {
        if (!o.closed || o.name) return;
        const pts = builtPts[idx];
        if (!pts || pts.length < 3) return;
        if (!outlinePointInPolygon(pts, lb.x, lb.y)) return;
        const area = polyArea(pts);
        if (area < bestArea) { bestArea = area; best = idx; }
      });
      if (best >= 0) data.outlines[best].name = lb.partName;
    });
    return { data, exported: data.outlines.length, skipped };
  }

  // 選択図形（無ければ全体）を selene-exchange 形式でダウンロードする
  function exportSeleneExchangeJson() {
    const s = window.CADState;
    const targets = (s.selectedIds && s.selectedIds.size > 0)
      ? s.entities.filter(e => s.selectedIds.has(e.id))
      : s.entities;
    const res = buildSeleneExchange(targets);
    downloadBlob(new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' }), 'selene_2d_to_3d.json');
    return res;
  }

  // selene-exchange JSON（パース済みオブジェクト）→ 自前エンティティ群へ変換する。
  // 各 outline をポリライン図形にし、name があれば中心にパーツ名ラベル（text、
  // kind: 'partlabel'）を置く。レイヤーは名前で突き合わせ、無いものは新規作成する。
  // 戻り値: { entities, skipped, createdLayers: [name...] }
  function parseSeleneExchangeJson(parsed) {
    const s = window.CADState;
    const createdLayers = [];
    let layerSeq = 0;
    const resolveLayerId = (name) => {
      const nm = (typeof name === 'string' && name) ? name : '0';
      const found = s.layers.find(l => l.name === nm);
      if (found) return found.id;
      const id = 'layer_' + Date.now() + '_' + (layerSeq++);
      s.layers.push({
        id, name: nm, color: '#ffffff',
        visible: true, locked: false, frozen: false, lineWidth: 0.25
      });
      createdLayers.push(nm);
      return id;
    };
    const entities = [];
    let skipped = 0;
    const list = (parsed && Array.isArray(parsed.outlines)) ? parsed.outlines : [];
    list.forEach(o => {
      if (!o || !Array.isArray(o.points)) { skipped++; return; }
      const pts = [];
      o.points.forEach(p => {
        let px = NaN, py = NaN;
        if (Array.isArray(p) && p.length >= 2) { px = Number(p[0]); py = Number(p[1]); }
        else if (p && typeof p === 'object') { px = Number(p.x); py = Number(p.y); }
        if (Number.isFinite(px) && Number.isFinite(py)) pts.push({ x: px, y: py });
      });
      let closed = !!o.closed;
      // 閉じた輪郭で終点が始点と重なっていたら落とす（2Dのポリラインの流儀）
      if (closed && pts.length >= 2) {
        const f = pts[0], l = pts[pts.length - 1];
        if (Math.abs(f.x - l.x) < 1e-9 && Math.abs(f.y - l.y) < 1e-9) pts.pop();
      }
      if (pts.length < 2) { skipped++; return; }
      if (closed && pts.length < 3) closed = false;
      const layerId = resolveLayerId(o.layer);
      const kind = (typeof o.kind === 'string' && o.kind) ? o.kind : 'outline';
      entities.push({
        id: window.uid(), type: 'polyline', layerId, lineType: 'continuous',
        points: pts, closed, kind
      });
      if (typeof o.name === 'string' && o.name) {
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        pts.forEach(p => {
          if (p.x < minX) minX = p.x; if (p.y < minY) minY = p.y;
          if (p.x > maxX) maxX = p.x; if (p.y > maxY) maxY = p.y;
        });
        entities.push({
          id: window.uid(), type: 'text', layerId,
          x: (minX + maxX) / 2, y: (minY + maxY) / 2,
          height: 7, text: o.name, kind: 'partlabel', partName: o.name
        });
      }
    });
    return { entities, skipped, createdLayers };
  }

  // DXF HATCH（塗りつぶし）専用リーダー。開始位置 i は '0','HATCH' の直後。
  // 境界（ポリライン形式／エッジ形式）を点列に変換し、 hatch 要素として返す。
  function dxfReadHatch(lines, start) {
    let i = start;
    const entities = [];
    let patName = '', solidFlag = 0, patAngle = 0, patScale = 1, patType = 1, dblFlag = 0;
    let defAngle = null, defSpacing = 0, defOffX = null;
    const paths = [];
    while (i < lines.length - 1 && lines[i] !== '0') {
      const c = lines[i], v = lines[i + 1];
      if (c === '92') {
        const flags = parseInt(v, 10) || 0;
        i += 2;
        const pts = [];
        if (flags & 2) {
          let nVerts = 0;
          while (i < lines.length - 1 && lines[i] !== '0' && lines[i] !== '97') {
            if (lines[i] === '93') { nVerts = parseInt(lines[i + 1], 10) || 0; i += 2; break; }
            i += 2;
          }
          let px = null, got = 0;
          while (i < lines.length - 1 && got < nVerts) {
            const cc = lines[i], vv = lines[i + 1];
            if (cc === '10') { px = parseFloat(vv); i += 2; }
            else if (cc === '20' && px !== null) { pts.push({ x: px, y: parseFloat(vv) }); px = null; got++; i += 2; }
            else if (cc === '0') break;
            else i += 2;
          }
        } else {
          let nEdges = 0;
          while (i < lines.length - 1 && lines[i] !== '0' && lines[i] !== '97') {
            if (lines[i] === '93') { nEdges = parseInt(lines[i + 1], 10) || 0; i += 2; break; }
            i += 2;
          }
          for (let e = 0; e < nEdges && i < lines.length - 1; e++) {
            let etype = 0;
            while (i < lines.length - 1 && lines[i] !== '97' && lines[i] !== '0') {
              if (lines[i] === '72') { etype = parseInt(lines[i + 1], 10) || 0; i += 2; break; }
              i += 2;
            }
            if (!etype) break;
            const data = {};
            while (i < lines.length - 1 && lines[i] !== '72' && lines[i] !== '97' && lines[i] !== '0') {
              const cc = lines[i], vv = lines[i + 1];
              if (cc === '10') data.x10 = parseFloat(vv);
              else if (cc === '20') data.y10 = parseFloat(vv);
              else if (cc === '11') data.x11 = parseFloat(vv);
              else if (cc === '21') data.y11 = parseFloat(vv);
              else if (cc === '40') data.r40 = parseFloat(vv);
              else if (cc === '50') data.a50 = parseFloat(vv);
              else if (cc === '51') data.a51 = parseFloat(vv);
              else if (cc === '73') data.f73 = parseInt(vv, 10);
              i += 2;
            }
            if (etype === 1) {
              if (data.x10 !== undefined && data.y10 !== undefined) pts.push({ x: data.x10, y: data.y10 });
            } else if (etype === 2) {
              const cx = data.x10, cy = data.y10, r = Math.abs(data.r40 || 0);
              if (r > 0 && cx !== undefined) {
                const a0 = (data.a50 || 0) * Math.PI / 180;
                let sweep = (data.a51 || 0) * Math.PI / 180 - a0;
                if (data.f73 !== 0) { while (sweep <= 0) sweep += Math.PI * 2; }
                else { while (sweep >= 0) sweep -= Math.PI * 2; }
                const steps = Math.max(2, Math.min(64, Math.ceil(Math.abs(sweep) / (Math.PI / 24))));
                for (let k = 0; k < steps; k++) {
                  const a = a0 + sweep * (k / steps);
                  pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
                }
              }
            } else if (etype === 3) {
              const cx = data.x10, cy = data.y10;
              if (cx !== undefined) {
                const mx = data.x11 || 0, my = data.y11 || 0;
                const ratio = Math.min(1, Math.abs(data.r40 || 1) || 1);
                const major = Math.hypot(mx, my), rot = Math.atan2(my, mx);
                const a0 = data.a50 || 0;
                let sweep = (data.a51 === undefined ? Math.PI * 2 : data.a51) - a0;
                if (data.f73 !== 0) { while (sweep <= 0) sweep += Math.PI * 2; }
                else { while (sweep >= 0) sweep -= Math.PI * 2; }
                const steps = Math.max(2, Math.min(64, Math.ceil(Math.abs(sweep) / (Math.PI / 24))));
                for (let k = 0; k < steps; k++) {
                  const t = a0 + sweep * (k / steps);
                  const lx = major * Math.cos(t), ly = major * ratio * Math.sin(t);
                  pts.push({ x: cx + lx * Math.cos(rot) - ly * Math.sin(rot), y: cy + lx * Math.sin(rot) + ly * Math.cos(rot) });
                }
              }
            }
          }
        }
        if (pts.length >= 3) paths.push(pts);
      } else if (c === '2') { patName = v; i += 2; }
      else if (c === '70') { solidFlag = parseInt(v, 10) || 0; i += 2; }
      else if (c === '76') { patType = parseInt(v, 10) || 0; i += 2; }
      else if (c === '77') { dblFlag = parseInt(v, 10) || 0; i += 2; }
      else if (c === '52') { patAngle = parseFloat(v) || 0; i += 2; }
      else if (c === '53') { if (defAngle === null) defAngle = parseFloat(v) || 0; i += 2; }
      else if (c === '45') { defOffX = parseFloat(v) || 0; i += 2; }
      else if (c === '46') { if (defOffX !== null && defSpacing === 0) defSpacing = Math.hypot(defOffX, parseFloat(v) || 0); i += 2; }
      else if (c === '41') { patScale = parseFloat(v) || 1; i += 2; }
      else i += 2;
    }
    let pattern = 'diag45';
    if (solidFlag === 1 || patName.toUpperCase() === 'SOLID') pattern = 'solid';
    else if (dblFlag === 1 || /CROSS/i.test(patName)) pattern = 'cross';
    else {
      const effAngle = defAngle !== null ? defAngle : patAngle;
      const a = ((effAngle % 180) + 180) % 180;
      if (a < 8 || a > 172) pattern = 'horiz';
      else if (Math.abs(a - 90) < 8) pattern = 'vert';
      else pattern = 'diag45';
    }
    let spacing = defSpacing > 0 ? defSpacing : (patType === 0 ? patScale : patScale * 3.175);
    spacing = Math.min(100, Math.max(0.5, spacing || 4));
    paths.forEach(pts => {
      entities.push({
        id: window.uid(), type: 'hatch', layerId: 'hatch', shape: 'poly',
        points: pts, pattern, spacing, opacity: pattern === 'solid' ? 0.28 : 0.65
      });
    });
    return { entities, next: i };
  }

  function parseDxfText(text) {
    const lines = text.split(/\r?\n/).map(l => l.trim());
    const entities = [];
    let i = 0;
    while (i < lines.length - 1) {
      const code = lines[i];
      const val = lines[i + 1];
      if (code === '0' && ['LINE', 'CIRCLE', 'ARC', 'LWPOLYLINE', 'POLYLINE', 'TEXT', 'MTEXT', 'XLINE', 'ELLIPSE', 'SPLINE', 'HATCH'].includes(val)) {
        const type = val;
        i += 2;
        if (type === 'HATCH') {
          const hr = dxfReadHatch(lines, i);
          entities.push(...hr.entities);
          i = hr.next;
          continue;
        }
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
        if (type === 'POLYLINE') {
          // 旧形式ポリライン：続く VERTEX 群を頂点として読み取り、SEQEND まで進める
          while (i < lines.length - 1 && lines[i] === '0' && lines[i + 1] === 'VERTEX') {
            i += 2;
            let vx = null, vy = null;
            while (i < lines.length - 1 && lines[i] !== '0') {
              if (lines[i] === '10') vx = parseFloat(lines[i + 1]);
              else if (lines[i] === '20') vy = parseFloat(lines[i + 1]);
              i += 2;
            }
            if (vx !== null && vy !== null) polyPts.push({ x: vx, y: vy });
          }
          if (i < lines.length - 1 && lines[i] === '0' && lines[i + 1] === 'SEQEND') {
            i += 2;
            while (i < lines.length - 1 && lines[i] !== '0') i += 2;
          }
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
        } else if (type === 'POLYLINE' && polyPts.length >= 2) {
          entities.push({
            id: window.uid(), type: 'polyline', layerId: '0', lineType: 'continuous',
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
            height: parseFloat(props['40'] || 8), text: props['1'] || 'TEXT',
            // 回転角（グループコード50・度）があれば文字の向きとして取り込む
            ...(props['50'] ? { rotation: parseFloat(props['50']) * Math.PI / 180 } : {})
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

  // SXF（SFC/P21）の線を読む。SFCは line_feature 等のフィーチャ形式、
  // P21は AP202形式（LINE+VECTOR を TRIMMED_CURVE で切り取る）。
  // mobile-import145.js の parseSxfLines と同じ方式。
  function parseCadTextFallback(rawText, ext) {
    const entities = [];
    if (!(ext === 'sfc' || ext === 'p21' || ext === 'step' || ext === 'stp')) return entities;
    const lines = [];
    const num = x => parseFloat(String(x).replace(/'/g, ''));
    const arcSegs = (cx, cy, r, a0deg, a1deg) => {
      let a0 = a0deg * Math.PI / 180, a1 = a1deg * Math.PI / 180;
      while (a1 <= a0) a1 += Math.PI * 2;
      const n = Math.max(4, Math.min(72, Math.ceil((a1 - a0) / (Math.PI / 36))));
      let prev = null;
      for (let i = 0; i <= n; i++) {
        const a = a0 + (a1 - a0) * i / n;
        const p = [cx + r * Math.cos(a), cy + r * Math.sin(a)];
        if (prev) lines.push([prev, p]);
        prev = p;
      }
    };
    let m;
    const reFeat = /(line|polyline|circle|arc)_feature\s*\(([^)]*)\)/gi;
    while ((m = reFeat.exec(rawText)) !== null) {
      const kind = m[1].toLowerCase();
      const args = m[2].split(',').map(x => x.trim().replace(/^'|'$/g, ''));
      if (kind === 'line' && args.length >= 8) {
        const p1 = [num(args[4]), num(args[5])], p2 = [num(args[6]), num(args[7])];
        if (p1.concat(p2).every(isFinite)) lines.push([p1, p2]);
      } else if (kind === 'circle' && args.length >= 7) {
        arcSegs(num(args[4]), num(args[5]), num(args[6]), 0, 360);
      } else if (kind === 'arc' && args.length >= 10) {
        arcSegs(num(args[4]), num(args[5]), num(args[6]), num(args[8]), num(args[9]));
      }
    }
    const rePoly = /polyline_feature\s*\((?:'[^']*'\s*,\s*){5}'\(([^)]*)\)'\s*,\s*'\(([^)]*)\)'\)/gi;
    while ((m = rePoly.exec(rawText)) !== null) {
      const xs = m[1].split(',').map(num), ys = m[2].split(',').map(num);
      for (let i = 0; i + 1 < Math.min(xs.length, ys.length); i++) {
        if ([xs[i], ys[i], xs[i + 1], ys[i + 1]].every(isFinite))
          lines.push([[xs[i], ys[i]], [xs[i + 1], ys[i + 1]]]);
      }
    }
    if (!lines.length) {
      const ents = {};
      const reEnt = /#(\d+)\s*=\s*([A-Z_0-9]+)\s*\(/g;
      while ((m = reEnt.exec(rawText)) !== null) {
        const start = reEnt.lastIndex;
        let depth = 1, i = start, inStr = false;
        while (i < rawText.length && depth > 0) {
          const ch = rawText[i];
          if (ch === "'") inStr = !inStr;
          else if (!inStr && ch === '(') depth++;
          else if (!inStr && ch === ')') depth--;
          i++;
        }
        ents[m[1]] = { type: m[2], args: rawText.slice(start, i - 1) };
      }
      const splitArgs = str => {
        const out = [];
        let cur = '', depth = 0, inStr = false;
        for (let i = 0; i < str.length; i++) {
          const ch = str[i];
          if (ch === "'") inStr = !inStr;
          if (!inStr && ch === '(') depth++;
          if (!inStr && ch === ')') depth--;
          if (ch === ',' && depth === 0 && !inStr) { out.push(cur.trim()); cur = ''; }
          else cur += ch;
        }
        if (cur.trim() !== '') out.push(cur.trim());
        return out;
      };
      const refId = x => { const mm = /#(\d+)/.exec(x || ''); return mm ? mm[1] : null; };
      const coordsOf = id => {
        const e = ents[id];
        if (!e) return null;
        const mm = /\(\s*([+-]?[\d.]+(?:[eE][+-]?\d+)?)\s*,\s*([+-]?[\d.]+(?:[eE][+-]?\d+)?)/.exec(e.args);
        return mm ? [parseFloat(mm[1]), parseFloat(mm[2])] : null;
      };
      const usedLine = {};
      Object.keys(ents).forEach(id => {
        const e = ents[id], a = splitArgs(e.args);
        if (e.type === 'TRIMMED_CURVE' && a.length >= 4) {
          const basis = ents[refId(a[1])];
          const t1 = coordsOf(refId(a[2])), t2 = coordsOf(refId(a[3]));
          if (basis && basis.type === 'LINE' && t1 && t2) {
            lines.push([t1, t2]);
            usedLine[refId(a[1])] = true;
          } else if (basis && basis.type === 'CIRCLE' && t1 && t2) {
            const ba = splitArgs(basis.args);
            const place = ents[refId(ba[1])];
            const center = place ? coordsOf(refId(splitArgs(place.args)[1])) : null;
            const r = num(ba[2]);
            if (center && isFinite(r)) {
              arcSegs(center[0], center[1], r,
                Math.atan2(t1[1] - center[1], t1[0] - center[0]) * 180 / Math.PI,
                Math.atan2(t2[1] - center[1], t2[0] - center[0]) * 180 / Math.PI);
            }
          }
        } else if (e.type === 'POLYLINE' && a.length >= 2) {
          const ids = (a[1].match(/#(\d+)/g) || []).map(x => x.slice(1));
          for (let i = 0; i + 1 < ids.length; i++) {
            const q1 = coordsOf(ids[i]), q2 = coordsOf(ids[i + 1]);
            if (q1 && q2) lines.push([q1, q2]);
          }
        }
      });
      Object.keys(ents).forEach(id => {
        const e = ents[id];
        if (e.type !== 'LINE' || usedLine[id]) return;
        const a = splitArgs(e.args);
        const pnt = coordsOf(refId(a[1]));
        const vec = ents[refId(a[2])];
        if (!pnt || !vec || vec.type !== 'VECTOR') return;
        const va = splitArgs(vec.args);
        const dir = coordsOf(refId(va[1])), mag = num(va[2]);
        if (!dir || !isFinite(mag)) return;
        const dl = Math.hypot(dir[0], dir[1]);
        if (!dl) return;
        const ex = (mag === 1 && Math.abs(dl - 1) > 1e-6) ? dir[0] : dir[0] / dl * mag;
        const ey = (mag === 1 && Math.abs(dl - 1) > 1e-6) ? dir[1] : dir[1] / dl * mag;
        lines.push([pnt, [pnt[0] + ex, pnt[1] + ey]]);
      });
    }
    lines.forEach(l => {
      entities.push({ id: window.uid(), type: 'line', layerId: '0', lineType: 'continuous',
        x1: l[0][0], y1: l[0][1], x2: l[1][0], y2: l[1][1] });
    });
    return entities;
  }

  // ===== JWW（他CAD）バイナリ取り込み =====
  // 形式: "JwwData." + DWORD バージョン (600/700) + ヘッダ + クラス参照付き図形リスト。
  // 線・円弧・円・楕円・文字・点・寸法線・ソリッドを取り込む（ブロック参照はスキップ）。
  function parseJwwBuffer(buffer) {
    const bytes = new Uint8Array(buffer);
    const dv = new DataView(buffer);
    const sig = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3], bytes[4], bytes[5], bytes[6], bytes[7]);
    if (sig !== 'JwwData.') throw new Error('JWWファイルではありません（署名不一致）');
    const version = dv.getUint32(8, true);
    const stats = { version, declared: 0, lines: 0, arcs: 0, texts: 0, points: 0, solids: 0, skipped: 0, stopReason: '' };
    const entities = [];
    if (version !== 600 && version !== 700) {
      stats.stopReason = '未対応バージョン ' + version;
      return { entities, stats };
    }
    let listPos = -1;
    const schemaLo = version & 255, schemaHi = (version >> 8) & 255;
    for (let i = 100; i + 8 < bytes.length; i++) {
      if (bytes[i] === 255 && bytes[i + 1] === 255 && bytes[i + 2] === schemaLo && bytes[i + 3] === schemaHi) {
        const nl = bytes[i + 4] | (bytes[i + 5] << 8);
        if (nl >= 5 && nl <= 20 && i + 6 + nl <= bytes.length) {
          let name = '';
          for (let k = 0; k < nl; k++) name += String.fromCharCode(bytes[i + 6 + k]);
          if (name.startsWith('CData')) { listPos = i - 2; break; }
        }
      }
    }
    if (listPos < 0) throw new Error('JWWの図形リストが見つかりません');
    let pos = listPos;
    const need = n => { if (pos + n > bytes.length) throw new Error('EOF'); };
    const rdWORD = () => { need(2); const v = dv.getUint16(pos, true); pos += 2; return v; };
    const rdDWORD = () => { need(4); const v = dv.getUint32(pos, true); pos += 4; return v; };
    const rdBYTE = () => { need(1); return bytes[pos++]; };
    const rdF64 = () => { need(8); const v = dv.getFloat64(pos, true); pos += 8; return v; };
    const readBase = () => {
      rdDWORD();
      const penStyle = rdBYTE();
      const penColor = rdWORD();
      rdWORD(); rdWORD(); rdWORD(); rdWORD();
      return { penStyle, penColor };
    };
    const readStrLen = fb => {
      if (fb < 255) return fb;
      const w = rdWORD();
      if (w === 65535) return rdDWORD();
      return w;
    };
    const readCString = () => {
      const b = rdBYTE();
      if (b === 255) {
        need(2);
        if (dv.getUint16(pos, true) === 65534) {
          pos += 2;
          const len2 = readStrLen(rdBYTE());
          need(len2 * 2);
          const u8 = bytes.subarray(pos, pos + len2 * 2);
          pos += len2 * 2;
          try { return new TextDecoder('utf-16le').decode(u8); } catch (e) { return ''; }
        }
      }
      const len = readStrLen(b);
      need(len);
      const u8 = bytes.subarray(pos, pos + len);
      pos += len;
      try { return new TextDecoder('shift_jis').decode(u8); } catch (e) { return ''; }
    };
    const readLineBody = () => { const b = readBase(); return { x1: rdF64(), y1: rdF64(), x2: rdF64(), y2: rdF64(), penStyle: b.penStyle }; };
    const readArcBody = () => {
      const ab = readBase();
      const cx = rdF64(), cy = rdF64(), r = rdF64(), a0 = rdF64(), sweep = rdF64(), tilt = rdF64(), flat = rdF64();
      const full = rdDWORD();
      return { cx, cy, r, a0, sweep, tilt, flat, full: full !== 0, penStyle: ab.penStyle };
    };
    const readPointBody = () => {
      const base = readBase();
      const x = rdF64(), y = rdF64();
      rdDWORD();
      if (base.penStyle === 100) { rdDWORD(); rdF64(); rdF64(); }
      return { x, y, penStyle: base.penStyle };
    };
    const readTextBody = () => {
      const tb = readBase();
      const x = rdF64(), y = rdF64();
      rdF64(); rdF64();
      rdDWORD();
      const h1 = rdF64(), h2 = rdF64();
      rdF64(); rdF64();
      readCString(); // フォント名は読み飛ばす
      const text = readCString();
      return { x, y, height: h2 || h1 || 3.5, text, penStyle: tb.penStyle };
    };
    // 他CAD の補助線（線種9）は印刷されない作図用ジオメトリ。
    // そのまま取り込むと画面全体が格子に見えるため、非表示レイヤーへ分ける。
    let auxLayerId = null;
    const layerFor = penStyle => {
      if (penStyle !== 9) return null;
      if (!auxLayerId) {
        const st = window.CADState;
        let found = st.layers.find(l => l.name === '補助線（JWW）');
        if (!found) {
          found = { id: 'layer_jww_aux', name: '補助線（JWW）', color: '#64748b', visible: false, locked: false, frozen: false, lineWidth: 0.25 };
          st.layers.push(found);
        }
        auxLayerId = found.id;
      }
      stats.aux = (stats.aux || 0) + 1;
      return auxLayerId;
    };
    const pushArc = a => {
      const arcLayer = layerFor(a.penStyle) || '0';
      const flat = a.flat || 1;
      const isCircleFlat = Math.abs(flat - 1) < 1e-6;
      if (a.full && isCircleFlat) {
        entities.push({ id: window.uid(), type: 'circle', layerId: arcLayer, lineType: 'continuous', cx: a.cx, cy: a.cy, r: Math.abs(a.r) });
      } else if (isCircleFlat) {
        entities.push({
          id: window.uid(), type: 'arc', layerId: arcLayer, lineType: 'continuous', cx: a.cx, cy: a.cy, r: Math.abs(a.r),
          startAngle: a.a0 + (a.tilt || 0), endAngle: a.a0 + (a.tilt || 0) + a.sweep
        });
      } else if (a.full) {
        entities.push({ id: window.uid(), type: 'ellipse', layerId: arcLayer, lineType: 'continuous', cx: a.cx, cy: a.cy, rx: Math.abs(a.r), ry: Math.abs(a.r) * flat, rotation: a.tilt || 0 });
      } else {
        const steps = Math.max(4, Math.min(48, Math.ceil(Math.abs(a.sweep) / (Math.PI / 12))));
        const pts = [];
        const cosT = Math.cos(a.tilt || 0), sinT = Math.sin(a.tilt || 0);
        for (let k = 0; k <= steps; k++) {
          const t = a.a0 + a.sweep * (k / steps);
          const lx = a.r * Math.cos(t), ly = a.r * flat * Math.sin(t);
          pts.push({ x: a.cx + lx * cosT - ly * sinT, y: a.cy + lx * sinT + ly * cosT });
        }
        entities.push({ id: window.uid(), type: 'polyline', layerId: arcLayer, lineType: 'continuous', points: pts, closed: false });
      }
      stats.arcs++;
    };
    const count = rdWORD();
    stats.declared = count;
    const pidToClass = new Map();
    let nextPid = 1;
    for (let i = 0; i < count; i++) {
      let className = null;
      try {
        const tag = rdWORD();
        if (tag === 65535) {
          rdWORD();
          const nl = rdWORD();
          need(nl);
          let name = '';
          for (let k = 0; k < nl; k++) name += String.fromCharCode(bytes[pos++]);
          className = name;
          pidToClass.set(nextPid++, className);
        } else if (tag === 32768) {
          continue;
        } else if (tag & 32768) {
          className = pidToClass.get(tag & 32767);
          if (!className) { stats.stopReason = '未知のクラス参照'; break; }
        } else {
          stats.stopReason = '不正なタグ';
          break;
        }
        if (className === 'CDataSen') {
          const l = readLineBody();
          entities.push({ id: window.uid(), type: 'line', layerId: layerFor(l.penStyle) || '0', lineType: 'continuous', x1: l.x1, y1: l.y1, x2: l.x2, y2: l.y2 });
          stats.lines++;
        } else if (className === 'CDataEnko') {
          pushArc(readArcBody());
        } else if (className === 'CDataTen') {
          const p = readPointBody();
          entities.push({ id: window.uid(), type: 'point', layerId: layerFor(p.penStyle) || 'dim', x: p.x, y: p.y });
          stats.points++;
        } else if (className === 'CDataMoji') {
          const t = readTextBody();
          if (t.text) {
            entities.push({ id: window.uid(), type: 'text', layerId: layerFor(t.penStyle) || 'dim', x: t.x, y: t.y, height: t.height, text: t.text });
            stats.texts++;
          }
        } else if (className === 'CDataSunpou') {
          readBase();
          const l = readLineBody();
          entities.push({ id: window.uid(), type: 'line', layerId: layerFor(l.penStyle) || 'dim', lineType: 'continuous', x1: l.x1, y1: l.y1, x2: l.x2, y2: l.y2 });
          stats.lines++;
          const t = readTextBody();
          if (t.text) {
            entities.push({ id: window.uid(), type: 'text', layerId: layerFor(t.penStyle) || 'dim', x: t.x, y: t.y, height: t.height, text: t.text });
            stats.texts++;
          }
          if (version >= 420) {
            rdWORD();
            readLineBody(); readLineBody();
            readPointBody(); readPointBody(); readPointBody(); readPointBody();
          }
        } else if (className === 'CDataSolid') {
          const base = readBase();
          const corners = [];
          for (let k = 0; k < 4; k++) corners.push({ x: rdF64(), y: rdF64() });
          if (base.penColor === 10) rdDWORD();
          entities.push({ id: window.uid(), type: 'hatch', layerId: layerFor(base.penStyle) || 'hatch', shape: 'poly', points: corners, pattern: 'solid', spacing: 4, opacity: 0.28 });
          stats.solids++;
        } else if (className === 'CDataBlock') {
          readBase();
          for (let k = 0; k < 5; k++) rdF64();
          rdDWORD();
          stats.skipped++;
        } else {
          stats.stopReason = '未対応クラス ' + className;
          break;
        }
        nextPid++;
      } catch (err) {
        stats.stopReason = '読み取りエラー';
        break;
      }
    }
    return { entities, stats };
  }

  // ===== 画像トレース（ベクター画像変換）Ver.20261202.2.09 で追加 / 2.10 で調整式に改修 =====
  // SELENE 3D CAD と同じ ImageTracer で画像を SVG 化し、既存の SVG 取り込み
  // (parseSvgText) で図形として読み込みます。座標の単位はピクセル相当に
  // なります。実寸へは拡大・縮小で合わせてください。
  // 2.10 からは、取り込み前にプレビューで線の出方を確認しながら、色数・
  // 小さい線の省略・ぼかし・輪郭の単純さを調整できるようになりました
  // （アプリ側の画像トレースモーダルと連携します）。
  // 線が細切れになる場合は pathomit（小さい線を消す）を上げるのが一番
  // 効きます。既定値も 8 から 20 に上げました。
  const TRACE_DEFAULTS = { numberofcolors: 4, pathomit: 20, ltres: 1.5, qtres: 1.5, blurradius: 0, blurdelta: 20 };

  // 画像ファイルを読み、長辺 1024px まで縮小した canvas を返す共通処理
  function loadTraceCanvas(file, cb) {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, 1024 / Math.max(img.width, img.height));
        const cw = Math.max(1, Math.round(img.width * scale));
        const ch = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, cw, ch);
        ctx.drawImage(img, 0, 0, cw, ch);
        cb(null, canvas);
      } catch (err) {
        cb(err);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      cb(new Error('画像ファイルを読み込めませんでした'));
    };
    img.src = url;
  }

  // 画像をベクター化して SVG 文字列を返す（図面は変更しません。プレビュー用）
  // コールバック: cb(err, svgStr, pathCount)。options は TRACE_DEFAULTS と合成されます
  function traceImageToSvg(file, options, cb) {
    if (typeof window.ImageTracer === 'undefined') {
      cb(new Error('ベクター化ライブラリ(ImageTracer)が読み込まれていません'));
      return;
    }
    loadTraceCanvas(file, (err, canvas) => {
      if (err) { cb(err); return; }
      try {
        const opts = Object.assign({}, TRACE_DEFAULTS, options || {});
        const ctx = canvas.getContext('2d');
        const imgd = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const svgStr = window.ImageTracer.imagedataToSVG(imgd, opts);
        const pathCount = (svgStr.match(/<path/g) || []).length;
        cb(null, svgStr, pathCount);
      } catch (e) {
        cb(e);
      }
    });
  }

  // トレース済みの SVG を図形として現在の図面へ追加する
  function importTracedSvg(svgStr, fname, onDone) {
    try {
      const imported = parseSvgText(svgStr);
      if (imported.length > 0) {
        window.saveHistory();
        window.CADState.entities.push(...imported);
        window.CADState.selectedIds.clear();
        imported.forEach(e => window.CADState.selectedIds.add(e.id));
      }
      if (onDone) onDone(fname, imported.length, imported.length > 0 ? '画像をベクター化して取り込みました' : '※取り込める図形がありませんでした');
    } catch (err) {
      alert('画像のベクター化中にエラーが発生しました: ' + err.message);
      if (onDone) onDone(fname, 0, '※ベクター化エラー');
    }
  }

  // 画像トレース（プレビューを介さない即取り込み。互換用に残しています）
  function importImageTrace(file, onDone, options) {
    traceImageToSvg(file, options, (err, svgStr) => {
      if (err) {
        alert(err.message);
        if (onDone) onDone(file.name, 0, '※ベクター化エラー');
        return;
      }
      importTracedSvg(svgStr, file.name, onDone);
    });
  }

  // ===== PDFベクター取り込み Ver.20261202.2.10 で追加 =====
  // PDF.js (js/pdf.min.js) で PDF を解析し、内容ストリームのパス（直線・
  // 曲線・矩形）を CAD 図形として取り込みます。圧縮ストリームの PDF でも
  // 読めます。文字と画像は対象外です（線だけを取り込みます）。
  // 単位は PDF のポイント (1/72 inch) から mm へ換算します。
  // 複数ページは横に並べて取り込みます（ページ間隔 50mm）。
  const PDF_PT_TO_MM = 25.4 / 72;

  // 取り込み中の進み具合を、画面下のコマンド履歴へ表示する。
  // 重い処理の途中でもこの表示が書き換わることで、固まって見えない
  // ようにします（処理を小分けにして画面の再描画を挟むのが前提）。
  const tick = () => new Promise(r => setTimeout(r, 0));
  function pdfProgress(msg) {
    const hist = document.getElementById('cmdHistory');
    if (!hist) return;
    let el = document.getElementById('pdfProgLine');
    if (!el) {
      el = document.createElement('div');
      el.id = 'pdfProgLine';
      el.style.color = 'var(--accent, #4da3ff)';
      hist.appendChild(el);
    }
    el.textContent = msg;
    hist.scrollTop = hist.scrollHeight;
  }

  // 変換行列 [a,b,c,d,e,f] の積 M×N（点には N を先に、M を後に適用する）
  function pdfConcat(M, N) {
    return [
      M[0] * N[0] + M[2] * N[1],
      M[1] * N[0] + M[3] * N[1],
      M[0] * N[2] + M[2] * N[3],
      M[1] * N[2] + M[3] * N[3],
      M[0] * N[4] + M[2] * N[5] + M[4],
      M[1] * N[4] + M[3] * N[5] + M[5]
    ];
  }

  // 1ページ分の演算子リストを、サブパス（点列）の配列へ変換する。
  // 戻り値: { items: [{ pts: [[x, y], ...], closed, filled }], pageWidthMm }
  // 座標は CAD の mm 単位（Y は上向き）で、ページの回転 (rotate) も
  // ここで反映します。xOffMm は複数ページを横に並べるためのオフセットです。
  // 曲線は12分割で直線に近似します。
  async function pdfPageToSubpaths(fnArray, argsArray, view, rotate, xOffMm, onProgress) {
    const OPS = window.pdfjsLib.OPS;
    const fmt = n => Math.round(n * 1000) / 1000;
    const W = (view[2] - view[0]) * PDF_PT_TO_MM;
    const H = (view[3] - view[1]) * PDF_PT_TO_MM;
    const rot = ((rotate % 360) + 360) % 360;
    let ctm = [1, 0, 0, 1, 0, 0];
    const stack = [];
    let pending = [];   // ペイント待ちのサブパス
    const out = [];     // 確定した { pts, closed, filled }
    // PDF ユーザ座標 (pt) へ CTM を適用 → mm 化（Y上向き）→ 回転 → オフセット
    const P = (x, y) => {
      const X = ctm[0] * x + ctm[2] * y + ctm[4];
      const Y = ctm[1] * x + ctm[3] * y + ctm[5];
      const bx = (X - view[0]) * PDF_PT_TO_MM;
      const by = (Y - view[1]) * PDF_PT_TO_MM;
      let rx, ry;
      if (rot === 90) { rx = by; ry = W - bx; }
      else if (rot === 180) { rx = W - bx; ry = H - by; }
      else if (rot === 270) { rx = H - by; ry = bx; }
      else { rx = bx; ry = by; }
      return [fmt(rx + xOffMm), fmt(ry)];
    };
    const emit = filled => {
      for (const sp of pending) {
        if (sp.pts.length >= 2) out.push({ pts: sp.pts, closed: sp.closed, filled });
      }
      pending = [];
    };
    // 3次ベジエ曲線を12分割で点列化し、sub の末尾へ追加する
    const addCurve = (sub, c1, c2, end) => {
      const p0 = sub.pts[sub.pts.length - 1];
      if (!p0) { sub.pts.push(c1, c2, end); return; }
      const N = 12;
      for (let k = 1; k <= N; k++) {
        const t = k / N, u = 1 - t;
        sub.pts.push([
          fmt(u * u * u * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * end[0]),
          fmt(u * u * u * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * end[1])
        ]);
      }
    };
    for (let i = 0; i < fnArray.length; i++) {
      // 一定量ごとに画面の再描画を挟む（応答なしに見えるのを防ぐ）
      if (i > 0 && (i & 1023) === 0) {
        if (onProgress) onProgress(i, fnArray.length, out.length);
        await tick();
      }
      const fn = fnArray[i];
      const args = argsArray[i];
      if (fn === OPS.save) {
        stack.push(ctm.slice());
      } else if (fn === OPS.restore) {
        if (stack.length > 0) ctm = stack.pop();
      } else if (fn === OPS.transform) {
        ctm = pdfConcat(ctm, args);
      } else if (fn === OPS.constructPath) {
        const subOps = args[0];
        const pts = args[1];
        let p = 0;
        let sub = null;
        const flush = () => { if (sub && sub.pts.length > 0) pending.push(sub); sub = null; };
        for (let sIdx = 0; sIdx < subOps.length; sIdx++) {
          const op = subOps[sIdx];
          if (op === OPS.moveTo) {
            flush();
            sub = { pts: [P(pts[p], pts[p + 1])], closed: false };
            p += 2;
          } else if (op === OPS.lineTo) {
            const q = P(pts[p], pts[p + 1]); p += 2;
            if (!sub) sub = { pts: [q], closed: false };
            else sub.pts.push(q);
          } else if (op === OPS.curveTo) {
            const c1 = P(pts[p], pts[p + 1]);
            const c2 = P(pts[p + 2], pts[p + 3]);
            const end = P(pts[p + 4], pts[p + 5]); p += 6;
            if (!sub) sub = { pts: [], closed: false };
            addCurve(sub, c1, c2, end);
          } else if (op === OPS.curveTo2) {
            const c2 = P(pts[p], pts[p + 1]);
            const end = P(pts[p + 2], pts[p + 3]); p += 4;
            if (!sub) sub = { pts: [], closed: false };
            addCurve(sub, sub.pts.length > 0 ? sub.pts[sub.pts.length - 1] : c2, c2, end);
          } else if (op === OPS.curveTo3) {
            const c1 = P(pts[p], pts[p + 1]);
            const end = P(pts[p + 2], pts[p + 3]); p += 4;
            if (!sub) sub = { pts: [], closed: false };
            addCurve(sub, c1, end, end);
          } else if (op === OPS.closePath) {
            if (sub) { sub.closed = true; flush(); }
          } else if (op === OPS.rectangle) {
            const rx = pts[p], ry = pts[p + 1], rw = pts[p + 2], rh = pts[p + 3]; p += 4;
            flush();
            pending.push({ pts: [P(rx, ry), P(rx + rw, ry), P(rx + rw, ry + rh), P(rx, ry + rh)], closed: true });
          }
        }
        flush();
      } else if (fn === OPS.fill || fn === OPS.eoFill || fn === OPS.fillStroke || fn === OPS.eoFillStroke || fn === OPS.closeFillStroke) {
        emit(true);
      } else if (fn === OPS.stroke) {
        emit(false);
      } else if (fn === OPS.closeStroke) {
        for (const sp of pending) sp.closed = true;
        emit(false);
      } else if (fn === OPS.endPath) {
        pending = [];
      }
      // clip / eoClip のパスは PDF の仕様上そのまま残るので捨てません
    }
    return { items: out, pageWidthMm: (rot === 90 || rot === 270) ? H : W };
  }

  // 点列から「まっすぐな区間の途中にある点」を取り除く。
  // 線をつないだ結果や曲線の近似で点が増えすぎると、画面の描画や
  // 保存が重くなるためです。直線区間の中間点は見た目が変わらない
  // ので安全に間引けます（許容誤差 0.02mm）。
  function simplifyCollinear(pts, closed, tol) {
    if (pts.length < 3) return pts;
    const TOL = (typeof tol === 'number' && tol > 0) ? tol : 0.02;
    const keep = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const a = keep[keep.length - 1], b = pts[i], c = pts[i + 1];
      const abx = b[0] - a[0], aby = b[1] - a[1];
      const acx = c[0] - a[0], acy = c[1] - a[1];
      const len = Math.hypot(acx, acy);
      // c へ向かう直線から b がどれだけ外れているか（垂直距離）
      const perp = len > 0 ? Math.abs(abx * acy - aby * acx) / len : 0;
      // b が a と c の間にあるか（行き過ぎ・戻りは残す）
      const dot = abx * acx + aby * acy;
      const between = dot >= 0 && dot <= len * len;
      if (perp <= TOL && between) continue;
      keep.push(b);
    }
    keep.push(pts[pts.length - 1]);
    // 閉じた図形では、先頭と末尾の重なりを除く
    if (closed && keep.length > 1) {
      const f = keep[0], l = keep[keep.length - 1];
      if (Math.abs(f[0] - l[0]) < 1e-9 && Math.abs(f[1] - l[1]) < 1e-9) keep.pop();
    }
    return keep.length >= 2 ? keep : pts;
  }

  // 端点が近い線分同士を、なるべくまっすぐにつないで1本の連続線に
  // まとめる。タイル割付図のように小さな線分が大量にある PDF で、
  // 図形の数を大幅に減らすための処理です。重複した線分は取り除きます。
  // 端点の一致判定は joinTol（結合レベル）単位に丸めて行います
  // （タイルの目地のような小さな隙間で切れた線もつなぐため）。
  async function chainSegments(segs, joinTol, onProgress) {
    const key = joinTol > 0
      ? (p => Math.round(p[0] / joinTol) + ',' + Math.round(p[1] / joinTol))
      : (p => p[0] + ',' + p[1]);
    // 重複線分の除去
    const seen = new Set();
    const uniq = [];
    for (const sg of segs) {
      const k1 = key(sg[0]), k2 = key(sg[1]);
      if (k1 === k2) continue;
      const dk = k1 < k2 ? k1 + '|' + k2 : k2 + '|' + k1;
      if (seen.has(dk)) continue;
      seen.add(dk);
      uniq.push(sg);
    }
    const adj = new Map();
    uniq.forEach((sg, idx) => {
      for (const pt of sg) {
        const k = key(pt);
        if (!adj.has(k)) adj.set(k, []);
        adj.get(k).push(idx);
      }
    });
    const used = new Array(uniq.length).fill(false);
    const chains = [];
    const otherEnd = (sg, pt) => (key(sg[0]) === key(pt) ? sg[1] : sg[0]);
    for (let i = 0; i < uniq.length; i++) {
      // 一定量ごとに画面の再描画を挟み、進み具合を知らせる
      if (i > 0 && (i & 255) === 0) {
        if (onProgress) onProgress(i, uniq.length);
        await tick();
      }
      if (used[i]) continue;
      used[i] = true;
      const chain = [uniq[i][0], uniq[i][1]];
      // 末尾側へ、なるべくまっすぐな続きを選んで伸ばす
      for (;;) {
        const end = chain[chain.length - 1];
        const prev = chain[chain.length - 2];
        const cand = (adj.get(key(end)) || []).filter(j => !used[j]);
        if (cand.length === 0 || chain.length > 4000) break;
        const dx = end[0] - prev[0], dy = end[1] - prev[1];
        const dl = Math.hypot(dx, dy) || 1;
        let best = -1, bestScore = -Infinity;
        for (const j of cand) {
          const o = otherEnd(uniq[j], end);
          const ex = o[0] - end[0], ey = o[1] - end[1];
          const el = Math.hypot(ex, ey) || 1;
          const score = (dx * ex + dy * ey) / (dl * el);
          if (score > bestScore) { bestScore = score; best = j; }
        }
        used[best] = true;
        chain.push(otherEnd(uniq[best], end));
      }
      // 先頭側へも伸ばす
      for (;;) {
        const head = chain[0];
        const next = chain[1];
        const cand = (adj.get(key(head)) || []).filter(j => !used[j]);
        if (cand.length === 0 || chain.length > 4000) break;
        const dx = head[0] - next[0], dy = head[1] - next[1];
        const dl = Math.hypot(dx, dy) || 1;
        let best = -1, bestScore = -Infinity;
        for (const j of cand) {
          const o = otherEnd(uniq[j], head);
          const ex = o[0] - head[0], ey = o[1] - head[1];
          const el = Math.hypot(ex, ey) || 1;
          const score = (dx * ex + dy * ey) / (dl * el);
          if (score > bestScore) { bestScore = score; best = j; }
        }
        used[best] = true;
        chain.unshift(otherEnd(uniq[best], head));
      }
      chains.push(chain);
    }
    return chains;
  }

  // ===== PDF 取り込み（プレビュー付きモーダル） =====
  // 流れ: ファイルを選ぶ → モーダルが開いて解析 → プレビューと
  // 予定件数を見ながら モード（編集／下絵）と結合レベルを選ぶ →
  // 「取り込む」で確定。解析結果は使い回すので二度読みしません。
  let pdfWired = false;
  let pdfSession = null; // { file, onDone, conv, builtLevel, builtEntities }
  let pdfCountSeq = 0;

  function pdfModalStatus(msg) {
    const el = document.getElementById('pdfModalStatus');
    if (el) el.textContent = msg;
  }
  function pdfModalMode() {
    const cur = document.querySelector('input[name="pdfMode"]:checked');
    return cur ? cur.value : 'edit';
  }
  function pdfModalLevel() {
    const sel = document.getElementById('pdfLevel');
    return sel ? sel.value : 'std';
  }

  // ページ指定の文字列（例: "2" / "1,3" / "2-4" / 空欄=全ページ）を
  // ページ番号の配列へ変換する。おかしい指定は error を返す。
  function parsePageSpec(str, numPages) {
    const all = [];
    for (let p = 1; p <= numPages; p++) all.push(p);
    if (!str || !String(str).trim()) return { pages: all };
    const norm = String(str)
      .replace(/[０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
      .replace(/[、，\s　]/g, ',').replace(/[〜～ー－]/g, '-');
    const set = new Set();
    for (const tok of norm.split(',')) {
      if (!tok) continue;
      const m = tok.match(/^(\d+)(?:-(\d+))?$/);
      if (!m) return { error: `ページ指定「${tok}」が分かりません` };
      const a = parseInt(m[1], 10);
      const b = m[2] ? parseInt(m[2], 10) : a;
      if (a < 1 || b > numPages || a > b) return { error: `ページは 1〜${numPages} で指定してください` };
      for (let p = a; p <= b; p++) set.add(p);
    }
    if (set.size === 0) return { pages: all };
    return { pages: [...set].sort((x, y) => x - y) };
  }

  function pdfPageLabel(selected, numPages) {
    if (!selected || selected.length === numPages) return '全' + numPages + 'ページ';
    return 'ページ ' + selected.join(', ');
  }

  // ページのサブパス列を X 方向へずらした複製を作る
  function shiftItems(items, dx) {
    if (!dx) return items;
    return items.map(it => ({ pts: it.pts.map(q => [q[0] + dx, q[1]]), closed: it.closed, filled: it.filled }));
  }

  // 選んだページだけを、左から横並びになるようずらした列で返す
  function selectedPageItems(conv, selected) {
    const out = [];
    let offset = 0;
    for (const pn of selected) {
      out.push(shiftItems(conv.pagesItems[pn - 1] || [], offset));
      offset += (conv.pageWidths[pn - 1] || 0) + 50;
    }
    return out;
  }

  // PDF を解析して、ページごとのサブパス列を取り出す
  // （ページの横ずらしは取り込み時に選んだページだけで行う）
  async function convertPdf(file, onStatus) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'js/pdf.worker.min.js';
    const buf = await file.arrayBuffer();
    const pdf = await window.pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
    const pagesItems = [];
    const pageWidths = [];
    let totalPaths = 0;
    for (let pn = 1; pn <= pdf.numPages; pn++) {
      const page = await pdf.getPage(pn);
      const opList = await page.getOperatorList();
      if (onStatus) onStatus(`解析中… ページ ${pn}/${pdf.numPages}`);
      const conv = await pdfPageToSubpaths(opList.fnArray, opList.argsArray, page.view, page.rotate, 0,
        (i, total, n) => { if (onStatus) onStatus(`解析中… ページ ${pn}/${pdf.numPages}： ${i.toLocaleString()} / ${total.toLocaleString()}（線 ${n.toLocaleString()} 本）`); });
      pagesItems.push(conv.items);
      pageWidths.push(conv.pageWidthMm);
      totalPaths += conv.items.length;
    }
    return { pdf, pagesItems, pageWidths, totalPaths, numPages: pdf.numPages };
  }

  // 編集モード用: 選んだページのサブパス列から図形を作る
  async function buildEditEntities(conv, selected, level, onProgress) {
    const lv = PDF_LEVELS[level] || PDF_LEVELS.std;
    const entities = [];
    const pageSets = selectedPageItems(conv, selected);
    for (let pn = 0; pn < pageSets.length; pn++) {
      const items = pageSets[pn];
      const segs = [];
      for (const it of items) {
        if (!it.filled && !it.closed && it.pts.length === 2) {
          segs.push(it.pts);
        } else {
          const simple = simplifyCollinear(it.pts, it.closed || it.filled, lv.simp);
          entities.push({ id: window.uid(), type: 'polyline', layerId: '0', lineType: 'continuous', points: simple.map(q => ({ x: q[0], y: q[1] })), closed: it.closed || it.filled });
        }
      }
      const chains = await chainSegments(segs, lv.join,
        onProgress ? (d, t) => onProgress(selected[pn], selected.length, d, t) : null);
      for (const ch of chains) {
        if (ch.length === 2) {
          entities.push({ id: window.uid(), type: 'line', layerId: '0', lineType: 'continuous', x1: ch[0][0], y1: ch[0][1], x2: ch[1][0], y2: ch[1][1] });
        } else {
          const simple = simplifyCollinear(ch, false, lv.simp);
          if (simple.length === 2) {
            entities.push({ id: window.uid(), type: 'line', layerId: '0', lineType: 'continuous', x1: simple[0][0], y1: simple[0][1], x2: simple[1][0], y2: simple[1][1] });
          } else {
            entities.push({ id: window.uid(), type: 'polyline', layerId: '0', lineType: 'continuous', points: simple.map(q => ({ x: q[0], y: q[1] })), closed: false });
          }
        }
      }
    }
    return entities;
  }

  // パス（点列）の長さ mm
  function pathLenOf(pts, closed) {
    let L = 0;
    for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (closed && pts.length > 2) L += Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]);
    return L;
  }

  // 拾うレベル(0〜100)から、残すパスの長さのしきい値を決める。
  // 長い順にレベルの割合だけ残す（100 なら全部）。
  function levelThreshold(lens, level) {
    if (level >= 100 || lens.length === 0) return 0;
    const sorted = [...lens].sort((a, b) => a - b);
    const idx = Math.floor((100 - level) / 100 * sorted.length);
    return idx >= sorted.length ? Infinity : sorted[idx];
  }

  // プレビュー描画: 選んだページの線をキャンバスへ描く
  // （下絵の拾うレベルが 100 未満なら、短い線を間引いて描く）
  function drawPdfPreview(conv, selected, ulevel) {
    const uThr = (() => {
      const lv = (ulevel === undefined || ulevel === null) ? 100 : ulevel;
      if (lv >= 100) return 0;
      const lens = [];
      for (const items of selectedPageItems(conv, selected || conv.pagesItems.map((_, i) => i + 1))) {
        for (const it of items) lens.push(pathLenOf(it.pts, it.closed || it.filled));
      }
      return levelThreshold(lens, lv);
    })();
    const pageSets = selectedPageItems(conv, selected || conv.pagesItems.map((_, i) => i + 1));
    const cv = document.getElementById('pdfPreview');
    if (!cv) return;
    const ctx = cv.getContext && cv.getContext('2d');
    if (!ctx) return;
    const W = cv.width, H = cv.height;
    ctx.fillStyle = '#10151f';
    ctx.fillRect(0, 0, W, H);
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const items of pageSets) {
      for (const it of items) {
        for (const q of it.pts) {
          if (q[0] < minX) minX = q[0];
          if (q[0] > maxX) maxX = q[0];
          if (q[1] < minY) minY = q[1];
          if (q[1] > maxY) maxY = q[1];
        }
      }
    }
    if (!isFinite(minX) || maxX - minX <= 0 || maxY - minY <= 0) return;
    const sc = Math.min((W - 16) / (maxX - minX), (H - 16) / (maxY - minY));
    const X = x => (x - minX) * sc + (W - (maxX - minX) * sc) / 2;
    const Y = y => H - ((y - minY) * sc + (H - (maxY - minY) * sc) / 2);
    ctx.fillStyle = 'rgba(126,168,224,0.45)';
    for (const items of pageSets) {
      ctx.beginPath();
      for (const it of items) {
        if (!it.filled || it.pts.length < 3) continue;
        if (uThr > 0 && pathLenOf(it.pts, true) < uThr) continue;
        it.pts.forEach((q, idx) => { if (idx === 0) ctx.moveTo(X(q[0]), Y(q[1])); else ctx.lineTo(X(q[0]), Y(q[1])); });
        ctx.closePath();
      }
      ctx.fill('evenodd');
    }
    ctx.strokeStyle = '#cfe3ff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const items of pageSets) {
      for (const it of items) {
        if (it.filled || it.pts.length < 2) continue;
        if (uThr > 0 && pathLenOf(it.pts, it.closed) < uThr) continue;
        it.pts.forEach((q, idx) => { if (idx === 0) ctx.moveTo(X(q[0]), Y(q[1])); else ctx.lineTo(X(q[0]), Y(q[1])); });
        if (it.closed) ctx.closePath();
      }
    }
    ctx.stroke();
  }

  // モーダルの件数表示を更新する（編集モードは実際に作って数える）
  async function updatePdfModalCount() {
    if (!pdfSession || !pdfSession.conv) return;
    const countEl = document.getElementById('pdfModalCount');
    if (!countEl) return;
    const conv = pdfSession.conv;
    const selected = pdfSession.selected;
    if (!selected) { countEl.textContent = 'ページ指定を確認してください'; return; }
    const label = pdfPageLabel(selected, conv.numPages);
    if (pdfModalMode() === 'underlay') {
      pdfCountSeq++;
      pdfSession.builtEntities = null;
      const lv = pdfSession.ulevel === undefined ? 100 : pdfSession.ulevel;
      let total = 0;
      const lens = [];
      for (const items of selectedPageItems(conv, selected)) {
        for (const it of items) { lens.push(pathLenOf(it.pts, it.closed || it.filled)); total++; }
      }
      const thr = levelThreshold(lens, lv);
      const kept = thr === 0 ? total : lens.filter(L => L >= thr).length;
      countEl.textContent = lv >= 100
        ? `下絵モード： ${total.toLocaleString()} パスを1枚の下絵にします（${label}）`
        : `下絵モード： ${kept.toLocaleString()} / ${total.toLocaleString()} パスを表示します（拾うレベル ${lv}／${label}）`;
      return;
    }
    const level = pdfModalLevel();
    countEl.textContent = '件数を計算中…';
    const seq = ++pdfCountSeq;
    const ents = await buildEditEntities(conv, selected, level, null);
    if (seq !== pdfCountSeq || !pdfSession) return;
    pdfSession.builtLevel = level;
    pdfSession.builtKey = level + '|' + selected.join(',');
    pdfSession.builtEntities = ents;
    countEl.textContent = `編集モード： 約 ${ents.length.toLocaleString()} 件の図形になります（${label}）` +
      (ents.length > 5000 ? '（多いので重くなります。下絵モードがおすすめです）' : '');
  }

  // ページ指定の入力が変わったら、プレビューと件数をやり直す
  function refreshPdfSelection() {
    if (!pdfSession || !pdfSession.conv) return;
    const input = document.getElementById('pdfPages');
    const spec = parsePageSpec(input ? input.value : '', pdfSession.conv.numPages);
    const applyBtn = document.getElementById('btnPdfApply');
    const countEl = document.getElementById('pdfModalCount');
    if (spec.error) {
      pdfSession.selected = null;
      pdfCountSeq++;
      if (countEl) countEl.textContent = '※' + spec.error;
      if (applyBtn) applyBtn.disabled = true;
      return;
    }
    pdfSession.selected = spec.pages;
    pdfSession.builtEntities = null;
    if (applyBtn) applyBtn.disabled = false;
    drawPdfPreview(pdfSession.conv, spec.pages, pdfSession.ulevel);
    updatePdfModalCount();
  }

  function syncPdfLevelRow() {
    const under = pdfModalMode() === 'underlay';
    const row = document.getElementById('pdfLevelRow');
    if (row) row.style.opacity = under ? '0.4' : '1';
    const sel = document.getElementById('pdfLevel');
    if (sel) sel.disabled = under;
    const urow = document.getElementById('pdfULevelRow');
    if (urow) urow.style.opacity = under ? '1' : '0.4';
    const uslider = document.getElementById('pdfULevel');
    if (uslider) uslider.disabled = !under;
  }

  function closePdfModal(result) {
    const modal = document.getElementById('pdfModal');
    if (modal) modal.style.display = 'none';
    const sess = pdfSession;
    pdfSession = null;
    if (!sess) return;
    if (!result) {
      if (sess.onDone) sess.onDone(sess.file.name, 0, '※取り込みをやめました');
      return;
    }
    finalizePdfImport(sess, result).catch(err => {
      alert('PDFの取り込み中にエラーが発生しました: ' + err.message);
      if (sess.onDone) sess.onDone(sess.file.name, 0, '※PDFの取り込みに失敗しました');
    });
  }

  // 確定後の実処理（モーダルを閉じてから、コマンド履歴へ進捗を出す）
  async function finalizePdfImport(sess, opts) {
    const file = sess.file;
    const conv = sess.conv;
    const onDone = sess.onDone;
    const selected = (opts.pages && opts.pages.length) ? opts.pages : conv.pagesItems.map((_, i) => i + 1);
    const label = pdfPageLabel(selected, conv.numPages);
    let selPaths = 0;
    for (const pn of selected) selPaths += (conv.pagesItems[pn - 1] || []).length;
    if (opts.mode === 'underlay') {
      const paths = [];
      let bMinX = Infinity, bMinY = Infinity, bMaxX = -Infinity, bMaxY = -Infinity;
      for (const items of selectedPageItems(conv, selected)) {
        for (const it of items) {
          const simple = simplifyCollinear(it.pts, it.closed || it.filled, 0.05);
          if (simple.length < 2) continue;
          paths.push({ pts: simple, closed: it.closed, filled: it.filled, len: pathLenOf(simple, it.closed) });
          for (const q of simple) {
            if (q[0] < bMinX) bMinX = q[0];
            if (q[0] > bMaxX) bMaxX = q[0];
            if (q[1] < bMinY) bMinY = q[1];
            if (q[1] > bMaxY) bMaxY = q[1];
          }
        }
      }
      if (paths.length === 0) {
        if (onDone) onDone(file.name, 0, '※PDFの中に取り込める線が見つかりませんでした（文字・画像のみのPDFは対象外です）');
        return;
      }
      const layer = ensureUnderlayLayer();
      const ulevel = (opts.ulevel === undefined || opts.ulevel === null) ? 100 : opts.ulevel;
      window.saveHistory();
      window.CADState.entities.push({ id: window.uid(), type: 'underlay', layerId: layer.id, lineType: 'continuous', paths, level: ulevel, minX: bMinX, minY: bMinY, maxX: bMaxX, maxY: bMaxY });
      pdfProgress('PDF取り込み完了： 下絵として取り込みました');
      if (onDone) onDone(file.name, 1, `PDFを下絵として取り込み： ${label}・${selPaths.toLocaleString()}パス（レイヤー「PDF下絵」に固定され、線の編集はできません。消すときはレイヤー「PDF下絵」を削除してください${ulevel < 100 ? `／拾うレベル ${ulevel} で取り込みました。レイヤー欄のバーで後から変えられます` : ''}）`);
      return;
    }
    // 編集モード
    const builtKey = opts.level + '|' + selected.join(',');
    let entities = (sess.builtEntities && sess.builtKey === builtKey) ? sess.builtEntities : null;
    if (!entities) {
      entities = await buildEditEntities(conv, selected, opts.level,
        (pn, pages, d, t) => pdfProgress(`PDF取り込み中… ページ ${pn}： 線をつないでいます ${d.toLocaleString()} / ${t.toLocaleString()} 本`));
    }
    if (entities.length === 0) {
      if (onDone) onDone(file.name, 0, '※PDFの中に取り込める線が見つかりませんでした（文字・画像のみのPDFは対象外です）');
      return;
    }
    if (entities.length > 5000) {
      const ok = window.confirm(`線の数が多いPDFです（約 ${entities.length.toLocaleString()} 件）。
取り込むと動作が重くなることがあります。取り込みますか？
（軽くしたい場合は、次回から「下絵モード」がおすすめです）`);
      if (!ok) {
        if (onDone) onDone(file.name, 0, '※件数が多いため取り込みを中止しました');
        return;
      }
    }
    pdfProgress(`PDF取り込み完了： ${entities.length.toLocaleString()} 件を取り込みました`);
    window.saveHistory();
    window.CADState.entities.push(...entities);
    window.CADState.selectedIds.clear();
    if (entities.length <= 5000) {
      entities.forEach(e => window.CADState.selectedIds.add(e.id));
    }
    if (onDone) onDone(file.name, entities.length, `PDFベクター取り込み： ${label}・${selPaths.toLocaleString()}パスを ${entities.length.toLocaleString()} 件に取り込みました（結合レベル: ${opts.level}／文字と画像は対象外）`);
  }

  // PDF ファイルのベクターを取り込む本体
  function importPdfFile(file, onDone) {
    if (typeof window.pdfjsLib === 'undefined') {
      // ライブラリが読み込めていない場合は従来の簡易解析へフォールバック
      const reader = new FileReader();
      reader.onload = ev => {
        const imported = parsePdfVectorFallback(String(ev.target.result || ''));
        if (imported.length > 0) {
          window.saveHistory();
          window.CADState.entities.push(...imported);
          window.CADState.selectedIds.clear();
          imported.forEach(e => window.CADState.selectedIds.add(e.id));
        }
        if (onDone) onDone(file.name, imported.length, '※PDFライブラリ未読込のため簡易解析で取り込みました');
      };
      reader.onerror = () => { if (onDone) onDone(file.name, 0, '※読み込みに失敗しました'); };
      reader.readAsText(file);
      return;
    }
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'js/pdf.worker.min.js';
    const modal = document.getElementById('pdfModal');
    if (!modal) {
      // モーダルが無い環境では既定値（編集・標準）でそのまま取り込む
      (async () => {
        try {
          const conv = await convertPdf(file, null);
          await finalizePdfImport({ file, onDone, conv, builtEntities: null, builtKey: null }, { mode: 'edit', level: 'std', pages: conv.pagesItems.map((_, i) => i + 1) });
        } catch (err) {
          alert('PDFの読み込み中にエラーが発生しました: ' + err.message);
          if (onDone) onDone(file.name, 0, '※PDFの解析に失敗しました');
        }
      })();
      return;
    }
    // 前回の選択を復元
    let saved = { mode: 'edit', level: 'std' };
    try { saved = Object.assign(saved, JSON.parse(localStorage.getItem('selene2d_pdf_opts') || '{}')); } catch (_) {}
    document.querySelectorAll('input[name="pdfMode"]').forEach(r => { r.checked = (r.value === saved.mode); });
    const sel = document.getElementById('pdfLevel');
    if (sel) sel.value = saved.level;
    const fileEl = document.getElementById('pdfModalFile');
    if (fileEl) fileEl.textContent = 'ファイル: ' + file.name;
    const pagesInput = document.getElementById('pdfPages');
    if (pagesInput) pagesInput.value = '';
    const countEl = document.getElementById('pdfModalCount');
    if (countEl) countEl.textContent = '―';
    const applyBtn = document.getElementById('btnPdfApply');
    if (applyBtn) applyBtn.disabled = true;
    syncPdfLevelRow();
    pdfModalStatus('解析中…');
    pdfSession = { file, onDone, conv: null, builtEntities: null, builtLevel: null, builtKey: null, selected: null, ulevel: 100 };
    const uSlider0 = document.getElementById('pdfULevel');
    if (uSlider0) uSlider0.value = '100';
    const uVal0 = document.getElementById('pdfULevelVal');
    if (uVal0) uVal0.textContent = '100';
    modal.style.display = '';
    if (!pdfWired) {
      pdfWired = true;
      document.querySelectorAll('input[name="pdfMode"]').forEach(r => r.addEventListener('change', () => { syncPdfLevelRow(); updatePdfModalCount(); }));
      if (sel) sel.addEventListener('change', updatePdfModalCount);
      const pgInput = document.getElementById('pdfPages');
      if (pgInput) {
        let pgTimer = null;
        pgInput.addEventListener('input', () => {
          if (pgTimer) clearTimeout(pgTimer);
          pgTimer = setTimeout(refreshPdfSelection, 300);
        });
      }
      const uSlider = document.getElementById('pdfULevel');
      if (uSlider) {
        uSlider.addEventListener('input', () => {
          if (!pdfSession) return;
          pdfSession.ulevel = parseInt(uSlider.value, 10);
          const uVal = document.getElementById('pdfULevelVal');
          if (uVal) uVal.textContent = uSlider.value;
          if (pdfSession.conv && pdfSession.selected) {
            drawPdfPreview(pdfSession.conv, pdfSession.selected, pdfSession.ulevel);
            updatePdfModalCount();
          }
        });
      }
      document.getElementById('btnPdfCancel').addEventListener('click', () => closePdfModal(null));
      document.getElementById('btnClosePdf').addEventListener('click', () => closePdfModal(null));
      if (applyBtn) applyBtn.addEventListener('click', () => {
        const pgInput = document.getElementById('pdfPages');
        const spec = parsePageSpec(pgInput ? pgInput.value : '', pdfSession && pdfSession.conv ? pdfSession.conv.numPages : 0);
        if (spec.error) { alert('ページ指定が正しくありません: ' + spec.error); return; }
        const opts = { mode: pdfModalMode(), level: pdfModalLevel(), pages: spec.pages, ulevel: pdfSession ? pdfSession.ulevel : 100 };
        try { localStorage.setItem('selene2d_pdf_opts', JSON.stringify({ mode: opts.mode, level: opts.level })); } catch (_) {}
        closePdfModal(opts);
      });
    }
    convertPdf(file, msg => pdfModalStatus(msg)).then(conv => {
      if (!pdfSession || pdfSession.file !== file) return; // 途中で閉じられた
      pdfSession.conv = conv;
      if (conv.totalPaths === 0) {
        pdfModalStatus('このPDFには取り込める線がありませんでした（文字・画像のみのPDFは対象外です）');
        if (countEl) countEl.textContent = '線がありません';
        return;
      }
      pdfSession.selected = conv.pagesItems.map((_, i) => i + 1);
      pdfModalStatus(`解析が終わりました（${conv.numPages}ページ・${conv.totalPaths.toLocaleString()}パス）。取り込み方を選んで「取り込む」を押してください`);
      drawPdfPreview(conv, pdfSession.selected, pdfSession.ulevel);
      if (applyBtn) applyBtn.disabled = false;
      updatePdfModalCount();
    }).catch(err => {
      pdfModalStatus('PDFの解析に失敗しました: ' + err.message);
    });
  }

  // 結合レベルの対応表（join: 端点の隙間を何mmまでつなぐか、
  // simp: 直線区間の点を間引く許容誤差mm）
  const PDF_LEVELS = {
    none: { join: 0, simp: 0.02 },
    weak: { join: 0.5, simp: 0.02 },
    std: { join: 1, simp: 0.02 },
    strong: { join: 3, simp: 0.1 }
  };

  // 下絵用のレイヤーを用意する（無ければ作る）。下絵はロックして
  // 選択・編集の対象から外します。
  function ensureUnderlayLayer() {
    const st = window.CADState;
    let layer = st.layers.find(l => l.name === 'PDF下絵');
    if (!layer) {
      layer = { id: 'layer_pdf_underlay', name: 'PDF下絵', color: '#7ea8e0', visible: true, locked: true, frozen: false, lineWidth: 0.25 };
      st.layers.push(layer);
    }
    return layer;
  }


  function importAnyFile(file, onDone) {
    const ext = file.name.split('.').pop().toLowerCase();
    if (ext === 'jww' || ext === 'jwc') {
      const reader = new FileReader();
      reader.onload = ev => {
        try {
          const { entities: imported, stats } = parseJwwBuffer(ev.target.result);
          if (imported.length > 0) {
            window.saveHistory();
            window.CADState.entities.push(...imported);
            window.CADState.selectedIds.clear();
            imported.forEach(e => window.CADState.selectedIds.add(e.id));
          }
          let note = `JWW v${stats.version}：線${stats.lines}・円弧${stats.arcs}・文字${stats.texts}・点${stats.points}${stats.solids ? `・塗り${stats.solids}` : ''}を取り込みました`;
          if (stats.skipped > 0) note += `（ブロック参照 ${stats.skipped} 件はスキップ）`;
          if (stats.aux > 0) note += `（補助線 ${stats.aux} 件は非表示レイヤー「補助線（JWW）」へ）`;
          if (stats.stopReason) note += ` ※${stats.stopReason}のため途中までの取り込みです`;
          if (imported.length === 0 && !stats.stopReason) note = '※取り込める図形がありませんでした';
          onDone(file.name, imported.length, note);
        } catch (err) {
          alert('ファイルの読み込み中にエラーが発生しました: ' + err.message);
        }
      };
      reader.readAsArrayBuffer(file);
      return;
    }
    if (ext === 'pdf') {
      // PDF は PDF.js でベクターを取り込む専用ルート (Ver.20261202.2.10)
      importPdfFile(file, onDone);
      return;
    }
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const text = String(ev.target.result || '');
        if (ext === 'geojson' && window.CADMapImport) {
          // 地図データ (GeoJSON) は専用ルートで平面直角座標へ変換して取り込む (2.31)
          window.CADMapImport.importGeoJsonData(text, file.name, onDone);
          return;
        }
        if ((ext === 'xml' || ext === 'gml') && window.CADMapImport && window.CADMapImport.looksLikeFgGml(text)) {
          // 基盤地図情報 XML (FG-GML 簡易) の専用ルート (2.31)
          window.CADMapImport.importFgGmlData(text, file.name, onDone);
          return;
        }
        if (ext === 'json') {
          const parsed = JSON.parse(text);
          if (parsed && parsed.format === 'oekaki-cad-common') {
            // 2D・3D・3D B-Rep共通JSON
            if (window.__commonJson2d) window.__commonJson2d.importData(parsed);
            onDone(file.name, window.CADState.entities.length, '共通JSONとして開きました');
            return;
          }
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
          if (parsed && parsed.format === SELENE_EXCHANGE_FORMAT) {
            // SELENE 3D連携JSON（selene-exchange）：輪郭を現在の図面へ「追加」として取り込む
            const res = parseSeleneExchangeJson(parsed);
            if (res.entities.length > 0) {
              window.saveHistory();
              window.CADState.entities.push(...res.entities);
              window.CADState.selectedIds.clear();
              res.entities.forEach(e => window.CADState.selectedIds.add(e.id));
            }
            let note = 'SELENE 3D連携JSON（selene-exchange）として取り込みました';
            if (res.createdLayers.length > 0) note += `（レイヤー「${res.createdLayers.join('」「')}」を新規作成）`;
            if (res.skipped > 0) note += ` ※読み込めない輪郭 ${res.skipped} 件をスキップしました`;
            onDone(file.name, res.entities.length, note);
            return;
          }
          if (window.CADMapImport && window.CADMapImport.isGeoJson(parsed)) {
            // .json でも中身が GeoJSON なら地図データとして取り込む (2.31)
            window.CADMapImport.importGeoJsonData(parsed, file.name, onDone);
            return;
          }
          // ここに来るのは2DプロジェクトJSONだけ。他画面（3D／B-Rep／VecRas）の
          // プロジェクトJSONや不明なJSONでレイヤーを置き換えないよう中身を確かめる。
          const looks2d = parsed && typeof parsed === 'object' && (
            /SELENE 2D/.test(String(parsed.app || '')) ||
            (Array.isArray(parsed.layers) && Array.isArray(parsed.entities)) ||
            (Array.isArray(parsed.sheets) && parsed.sheets.some(sh => sh && Array.isArray(sh.entities))));
          const layersOk = !parsed.layers || (Array.isArray(parsed.layers) &&
            parsed.layers.every(l => l && typeof l === 'object' && (l.id !== undefined || typeof l.name === 'string')));
          const entitiesOk = !parsed.entities || (Array.isArray(parsed.entities) &&
            parsed.entities.every(e => e && typeof e === 'object' && typeof e.type === 'string'));
          if (!looks2d || !layersOk || !entitiesOk) {
            onDone(file.name, 0, '※このJSONは2D用ではありません（3D／B-Rep／VecRasのプロジェクトJSONは2Dでは開けません）');
            return;
          }
          // 読込前の全体状態（シート構成・レイヤー・ブロックごと）を控える。
          // 置き換えで履歴スタックごと消えてしまうため、控えた全体状態は
          // 読込後の新しいアクティブシートの履歴に積み、Undoで丸ごと
          // 戻せるようにする（従来は図形だけしか戻らなかった）
          if (window.__syncSheet) window.__syncSheet();
          const prevFull = JSON.stringify({
            full: {
              sheets: (window.CADState.sheets || []).map(sh => window.__stripSheetForSave ? window.__stripSheetForSave(sh) : sh),
              activeSheetId: window.CADState.activeSheetId,
              layers: window.CADState.layers,
              blocks: window.CADState.blocks || {},
              al: window.CADState.activeLayerId,
              e: window.CADState.entities
            }
          });
          if (parsed.layers) window.CADState.layers = parsed.layers;
          if (parsed.entities) window.CADState.entities = parsed.entities;
          if (parsed.sheets && parsed.sheets.length) {
            window.CADState.sheets = parsed.sheets.map(sh => window.__stripSheetForSave ? window.__stripSheetForSave(sh) : sh);
            const act = window.CADState.sheets.find(x => x.id === parsed.activeSheetId) || window.CADState.sheets[0];
            window.CADState.activeSheetId = act.id;
            window.CADState.entities = act.entities || [];
            /* 2.40: シートごとに保存された表示（倍率・パン）があれば戻す */
            if (window.__applySheetView) window.__applySheetView(act);
          } else if (parsed.entities) {
            window.CADState.sheets = [{ id: 'sheet_main', name: '\u30B7\u30FC\u30C81', kind: 'model', entities: window.CADState.entities }];
            window.CADState.activeSheetId = 'sheet_main';
          }
          if (window.__refreshSheetTabs) window.__refreshSheetTabs();
          window.CADState.blocks = parsed.blocks || {};
          window.CADState.selectedIds.clear();
          const loadStacks = window.__histStacks ? window.__histStacks() : null;
          if (loadStacks) {
            loadStacks.hist.push(prevFull);
            if (loadStacks.hist.length > 120) loadStacks.hist.shift();
            loadStacks.redo.length = 0;
          }
          if (window.__persistAutosave) window.__persistAutosave();
          if (window.__updateUndoRedoButtons) window.__updateUndoRedoButtons();
          onDone(file.name, window.CADState.entities.length, '');
          return;
        }
        let imported = [];
        let note = '';
        if (ext === 'dxf') {
          imported = parseDxfText(text);
        } else if (ext === 'svg') {
          imported = parseSvgText(text);
        } else {
          imported = parseCadTextFallback(text, ext);
          if (imported.length === 0) {
            note = `※.${ext.toUpperCase()} 独自バイナリ形式は直接解析できる要素が0件でした（他CADでDXF保存して読み込むと100%再現できます）`;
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
    canvas.toBlob(blob => { if (blob) downloadBlob(blob, 'selene_2d_export.png'); });
  }

  function exportSvg(buildOnly) {
    const s = window.CADState;
    const b = window.CADGeom.getDrawingBounds(s.entities);
    const pad = 20;
    const vx = b.minX - pad, vy = -(b.maxY + pad);
    const vw = Math.max(100, (b.maxX - b.minX) + pad * 2);
    const vh = Math.max(100, (b.maxY - b.minY) + pad * 2);
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" style="background:#111317">\n`;
    const svgEnts = [];
    const svgHatchPatId = new Map();
    {
      let defs = '';
      let pidx = 0;
      s.entities.forEach(ent => {
        if (ent.type !== 'hatch' || (ent.pattern || 'diag45') === 'solid') return;
        const pid = `hp${pidx++}`;
        svgHatchPatId.set(ent.id, pid);
        const sp = Math.max(0.5, ent.spacing || 4);
        const col = ent.color || '#f59e0b';
        const pat = ent.pattern || 'diag45';
        let inner = '';
        if (pat === 'diag45') inner = `<path d="M0 ${sp} L${sp} 0" stroke="${col}" stroke-width="0.25"/><path d="M-${sp * 0.5} ${sp * 0.5} L${sp * 0.5} -${sp * 0.5}" stroke="${col}" stroke-width="0.25"/><path d="M${sp * 0.5} ${sp * 1.5} L${sp * 1.5} ${sp * 0.5}" stroke="${col}" stroke-width="0.25"/>`;
        else if (pat === 'cross') inner = `<path d="M0 0 L${sp} ${sp} M${sp} 0 L0 ${sp}" stroke="${col}" stroke-width="0.25"/>`;
        else if (pat === 'horiz') inner = `<path d="M0 0 H${sp}" stroke="${col}" stroke-width="0.25"/>`;
        else if (pat === 'vert') inner = `<path d="M0 0 V${sp}" stroke="${col}" stroke-width="0.25"/>`;
        else if (pat === 'dots') inner = `<circle cx="0" cy="0" r="0.6" fill="${col}"/>`;
        defs += `<pattern id="${pid}" width="${sp}" height="${sp}" patternUnits="userSpaceOnUse">${inner}</pattern>`;
      });
      if (defs) svg += `<defs>${defs}</defs>\n`;
    }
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
      if (ent.type === 'line') svg += `  <line x1="${ent.x1}" y1="${-ent.y1}" x2="${ent.x2}" y2="${-ent.y2}" stroke="${c}" stroke-width="${sw}" ${dash} />\n`;
      if (ent.type === 'dim') {
        // 寸法は元の線分位置の1本線ではなく、寸法線・引出線・矢印・
        // 寸法値を画面表示（drawDimension）と同じ要素で出力する
        const gp = window.CADGeom.getDimPoints(ent);
        const ahLen = Number(s.settings.dimArrowLen) || 3;
        const th = Number(s.settings.dimTextHeight) || 5;
        const val = ent.overrideText || `${window.CADGeom.dist(ent.x1, ent.y1, ent.x2, ent.y2).toFixed(2)} mm`;
        const extEnd = (px, py, d) => {
          const vx = d.x - px, vy = d.y - py;
          const L = Math.hypot(vx, vy) || 1;
          return { x: d.x + vx / L * 2, y: d.y + vy / L * 2 };
        };
        const e1 = extEnd(ent.x1, ent.y1, gp.d1), e2 = extEnd(ent.x2, ent.y2, gp.d2);
        svg += `  <line x1="${ent.x1}" y1="${-ent.y1}" x2="${e1.x.toFixed(3)}" y2="${(-e1.y).toFixed(3)}" stroke="${c}" stroke-width="${sw}" />\n`;
        svg += `  <line x1="${ent.x2}" y1="${-ent.y2}" x2="${e2.x.toFixed(3)}" y2="${(-e2.y).toFixed(3)}" stroke="${c}" stroke-width="${sw}" />\n`;
        svg += `  <line x1="${gp.d1.x.toFixed(3)}" y1="${(-gp.d1.y).toFixed(3)}" x2="${gp.d2.x.toFixed(3)}" y2="${(-gp.d2.y).toFixed(3)}" stroke="${c}" stroke-width="${sw}" />\n`;
        const dux = gp.d2.x - gp.d1.x, duy = gp.d2.y - gp.d1.y;
        const dLen = Math.hypot(dux, duy) || 1;
        const ux = dux / dLen, uy = duy / dLen;
        const hw = ahLen * Math.tan(0.35);
        const arrow = (tip, sgn) => {
          const bx = tip.x + sgn * ux * ahLen, by = tip.y + sgn * uy * ahLen;
          return `  <polygon points="${(bx + gp.nx * hw).toFixed(3)},${(-(by + gp.ny * hw)).toFixed(3)} ${tip.x.toFixed(3)},${(-tip.y).toFixed(3)} ${(bx - gp.nx * hw).toFixed(3)},${(-(by - gp.ny * hw)).toFixed(3)}" fill="${c}" />\n`;
        };
        svg += arrow(gp.d1, 1);
        svg += arrow(gp.d2, -1);
        const midX = (gp.d1.x + gp.d2.x) / 2 + gp.nx * th * 0.4;
        const midY = (gp.d1.y + gp.d2.y) / 2 + gp.ny * th * 0.4;
        const escVal = String(val).replace(/&/g, '&amp;').replace(/</g, '&lt;');
        svg += `  <text x="${midX.toFixed(3)}" y="${(-midY).toFixed(3)}" fill="${c}" font-size="${th}">${escVal}</text>\n`;
      }
      if (ent.type === 'xline') {
        const [a, bPt] = window.CADGeom.getXlineSpan(ent, 2000);
        svg += `  <line x1="${a.x}" y1="${-a.y}" x2="${bPt.x}" y2="${-bPt.y}" stroke="${c}" stroke-dasharray="6,4" stroke-width="${sw}" />\n`;
      }
      if (ent.type === 'rect') svg += `  <rect x="${ent.x}" y="${-(ent.y + ent.h)}" width="${ent.w}" height="${ent.h}" fill="none" stroke="${c}" stroke-width="${sw}" ${dash} />\n`;
      if (ent.type === 'table') {
        const colW = ent.colW || [];
        const rows = ent.rows || 0, rowH = ent.rowH || 10;
        const W = colW.reduce((a, b) => a + b, 0), H = rows * rowH;
        const xs = [0]; let acc = 0;
        colW.forEach(wd => { acc += wd; xs.push(acc); });
        xs.forEach(xo => { svg += `  <line x1="${ent.x + xo}" y1="${-ent.y}" x2="${ent.x + xo}" y2="${-(ent.y + H)}" stroke="${c}" stroke-width="${sw}" />\n`; });
        for (let i = 0; i <= rows; i++) { const yy = ent.y + i * rowH; svg += `  <line x1="${ent.x}" y1="${-yy}" x2="${ent.x + W}" y2="${-yy}" stroke="${c}" stroke-width="${sw}" />\n`; }
        for (let ri = 0; ri < rows; ri++) {
          for (let ci = 0; ci < colW.length; ci++) {
            const txt = (ent.cells && ent.cells[ri] && ent.cells[ri][ci]) || '';
            if (!txt) continue;
            const esc = txt.replace(/&/g, '&amp;').replace(/</g, '&lt;');
            const cxw = ent.x + xs[ci] + colW[ci] / 2;
            const cyw = ent.y + H - (ri + 0.5) * rowH;
            svg += `  <text x="${cxw}" y="${-cyw}" font-size="${ent.textH || 4}" fill="${c}" text-anchor="middle" dominant-baseline="central">${esc}</text>\n`;
          }
        }
      }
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
      if (ent.type === 'hatch') {
        const hpts = ent.shape === 'circle'
          ? Array.from({ length: 36 }, (_, k) => { const a = (k / 36) * Math.PI * 2; return { x: ent.cx + ent.r * Math.cos(a), y: ent.cy + ent.r * Math.sin(a) }; })
          : (ent.points || []);
        if (hpts.length >= 3) {
          const ptsStr = hpts.map(p => `${p.x.toFixed(3)},${(-p.y).toFixed(3)}`).join(' ');
          const pat = ent.pattern || 'diag45';
          if (pat === 'solid') svg += `  <polygon points="${ptsStr}" fill="${c}" fill-opacity="0.28" stroke="${c}" stroke-width="${sw}" />\n`;
          else {
            const pid = svgHatchPatId.get(ent.id);
            svg += `  <polygon points="${ptsStr}" fill="${pid ? `url(#${pid})` : c}" ${pid ? '' : 'fill-opacity="0.15"'} stroke="${c}" stroke-width="${sw}" />\n`;
          }
        }
      }
      if (ent.type === 'polyline' && ent.points) svg += `  <polyline points="${ent.points.map(p => `${p.x},${-p.y}`).join(' ')}" fill="none" stroke="${c}" stroke-width="${sw}" ${dash} />\n`;
      if (ent.type === 'text') {
        // 文字の回転（rotation）もSVGへ反映する（画面はY反転のため符号反転）
        const rotAttr = ent.rotation ? ` transform="rotate(${(-ent.rotation * 180 / Math.PI).toFixed(3)} ${ent.x} ${-ent.y})"` : '';
        svg += `  <text x="${ent.x}" y="${-ent.y}" fill="${c}" font-size="${ent.height || 10}"${rotAttr}>${ent.text}</text>\n`;
      }
      if (ent.type === 'leader' && ent.points && ent.points.length >= 2) {
        const ptsStr = ent.points.map(p => `${p.x},${-p.y}`).join(' ');
        const last = ent.points[ent.points.length - 1];
        svg += `  <polyline points="${ptsStr}" fill="none" stroke="${c}" stroke-width="${sw}" />\n`;
        svg += `  <text x="${last.x + 2}" y="${-last.y - 2}" fill="${c}" font-size="${ent.height || 8}">${ent.text || ''}</text>\n`;
      }
    });
    svg += '</svg>';
    if (buildOnly) return svg;
    downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), 'selene_2d_export.svg');
  }

  function exportDxf() {
    const s = window.CADState;
    const lines = ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '0', 'ENDSEC', '0', 'SECTION', '2', 'TABLES', '0', 'TABLE', '2', 'LAYER', '70', String(s.layers.length)];
    // ヘッダは R12 (AC1009) のままにする。R12 で表現できない図形
    // （ELLIPSE / XLINE / HATCH）は、R12 の図形（LINE / CIRCLE 等）へ
    // 近似変換して出力する方針（厳格なソフトでも開け、自前パーサーへも
    // そのまま読み戻せる）。ヘッダだけを上げるとテーブル構造と食い違い、
    // かえって開けなくなるため引き上げはしない
    const layerNameMap = {};
    const usedLayerNames = new Set();
    s.layers.forEach((l, idx) => {
      // R12 のレイヤー名は英数字と _- のみ・最大31文字。日本語名を
      // 単純置換すると全て「___」になって同名化し、再読込で統合されて
      // しまうため、読める部分を残しつつ必ず重ならない名前を作る
      let base = String(l.name || '').replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_').replace(/^_+|_+$/g, '');
      if (!base) base = `LAYER_${idx + 1}`;
      base = base.slice(0, 24);
      let cleanName = base, k = 1;
      while (usedLayerNames.has(cleanName.toLowerCase())) { k++; cleanName = `${base}_${k}`; }
      usedLayerNames.add(cleanName.toLowerCase());
      layerNameMap[l.id] = cleanName;
      lines.push('0', 'LAYER', '2', cleanName, '70', '0', '62', String(idx === 0 ? 7 : (idx === 1 ? 1 : (idx === 2 ? 3 : 4))), '6', 'CONTINUOUS');
    });
    lines.push('0', 'ENDTAB', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES');

    const dxfLine = (ln, x1, y1, x2, y2) => {
      lines.push('0', 'LINE', '8', ln, '10', Number(x1).toFixed(4), '20', Number(y1).toFixed(4), '30', '0.0', '11', Number(x2).toFixed(4), '21', Number(y2).toFixed(4), '31', '0.0');
    };
    const dxfSolid = (ln, tip, w1, w2) => {
      lines.push('0', 'SOLID', '8', ln,
        '10', tip.x.toFixed(4), '20', tip.y.toFixed(4), '30', '0.0',
        '11', w1.x.toFixed(4), '21', w1.y.toFixed(4), '31', '0.0',
        '12', w2.x.toFixed(4), '22', w2.y.toFixed(4), '32', '0.0',
        '13', w2.x.toFixed(4), '23', w2.y.toFixed(4), '33', '0.0');
    };
    // ハッチのパターンを境界ポリゴンで切り取った線分の集まりにする
    const hatchPatternSegments = (poly, pattern, spacing) => {
      const segs = [];
      if (pattern === 'dots') {
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        poly.forEach(p => { minX = Math.min(minX, p.x); minY = Math.min(minY, p.y); maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y); });
        const m = Math.max(0.6, spacing * 0.18);
        for (let gx = Math.ceil(minX / spacing) * spacing; gx <= maxX; gx += spacing) {
          for (let gy = Math.ceil(minY / spacing) * spacing; gy <= maxY; gy += spacing) {
            if (window.CADGeom.pointInPolygon(gx, gy, poly)) {
              segs.push([gx - m, gy, gx + m, gy], [gx, gy - m, gx, gy + m]);
            }
          }
        }
        return segs;
      }
      const angles = pattern === 'cross' ? [45, 135] : pattern === 'horiz' ? [0] : pattern === 'vert' ? [90] : [45];
      for (const deg of angles) {
        const rad = deg * Math.PI / 180;
        const ux = Math.cos(rad), uy = Math.sin(rad);
        const nx = -uy, ny = ux;
        let mn = Infinity, mx = -Infinity;
        poly.forEach(p => { const v = p.x * nx + p.y * ny; if (v < mn) mn = v; if (v > mx) mx = v; });
        for (let c = Math.ceil(mn / spacing) * spacing; c <= mx; c += spacing) {
          const ts = [];
          for (let i = 0; i < poly.length; i++) {
            const a = poly[i], b = poly[(i + 1) % poly.length];
            const da = a.x * nx + a.y * ny - c, db = b.x * nx + b.y * ny - c;
            if ((da <= 0 && db > 0) || (db <= 0 && da > 0)) {
              const t = da / (da - db);
              const ix = a.x + (b.x - a.x) * t, iy = a.y + (b.y - a.y) * t;
              ts.push(ix * ux + iy * uy);
            }
          }
          ts.sort((p, q) => p - q);
          for (let i = 0; i + 1 < ts.length; i += 2) {
            if (ts[i + 1] - ts[i] < 1e-4) continue;
            segs.push([nx * c + ux * ts[i], ny * c + uy * ts[i], nx * c + ux * ts[i + 1], ny * c + uy * ts[i + 1]]);
            if (segs.length > 4000) return segs;
          }
        }
      }
      return segs;
    };
    // 無限線を有限線にするための広がり（図面全体を少し超える長さ）
    const bounds = window.CADGeom.getDrawingBounds(s.entities);
    const xlineHalf = Math.max(100, Math.hypot((bounds.maxX - bounds.minX) || 0, (bounds.maxY - bounds.minY) || 0));

    const dxfEnts = [];
    s.entities.forEach(ent => {
      if (ent.type === 'blockref') dxfEnts.push(...window.CADGeom.explodeBlockRef(ent));
      else dxfEnts.push(ent);
    });
    dxfEnts.forEach(ent => {
      const layerName = layerNameMap[ent.layerId] || '0';
      if (ent.type === 'line') {
        dxfLine(layerName, ent.x1, ent.y1, ent.x2, ent.y2);
      } else if (ent.type === 'dim') {
        // 寸法は寸法線・引出線・矢印（SOLID）・寸法値（TEXT）で出力する
        // （従来は元の線分位置の LINE 1本だけで、値も矢印も落ちていた）
        const gp = window.CADGeom.getDimPoints(ent);
        const ahLen = Number(s.settings.dimArrowLen) || 3;
        const th = Number(s.settings.dimTextHeight) || 5;
        const val = ent.overrideText || `${window.CADGeom.dist(ent.x1, ent.y1, ent.x2, ent.y2).toFixed(2)} mm`;
        const extEnd = (px, py, d) => {
          const vx = d.x - px, vy = d.y - py;
          const L = Math.hypot(vx, vy) || 1;
          return { x: d.x + vx / L * 2, y: d.y + vy / L * 2 };
        };
        const e1 = extEnd(ent.x1, ent.y1, gp.d1), e2 = extEnd(ent.x2, ent.y2, gp.d2);
        dxfLine(layerName, ent.x1, ent.y1, e1.x, e1.y);
        dxfLine(layerName, ent.x2, ent.y2, e2.x, e2.y);
        dxfLine(layerName, gp.d1.x, gp.d1.y, gp.d2.x, gp.d2.y);
        const dux = gp.d2.x - gp.d1.x, duy = gp.d2.y - gp.d1.y;
        const dLen = Math.hypot(dux, duy) || 1;
        const ux = dux / dLen, uy = duy / dLen;
        const hw = ahLen * Math.tan(0.35);
        dxfSolid(layerName, gp.d1,
          { x: gp.d1.x + ux * ahLen + gp.nx * hw, y: gp.d1.y + uy * ahLen + gp.ny * hw },
          { x: gp.d1.x + ux * ahLen - gp.nx * hw, y: gp.d1.y + uy * ahLen - gp.ny * hw });
        dxfSolid(layerName, gp.d2,
          { x: gp.d2.x - ux * ahLen + gp.nx * hw, y: gp.d2.y - uy * ahLen + gp.ny * hw },
          { x: gp.d2.x - ux * ahLen - gp.nx * hw, y: gp.d2.y - uy * ahLen - gp.ny * hw });
        const midX = (gp.d1.x + gp.d2.x) / 2 + gp.nx * th * 0.4;
        const midY = (gp.d1.y + gp.d2.y) / 2 + gp.ny * th * 0.4;
        lines.push('0', 'TEXT', '8', layerName, '10', midX.toFixed(4), '20', midY.toFixed(4), '30', '0.0', '40', th.toFixed(2), '1', val);
      } else if (ent.type === 'xline') {
        // XLINE は R13 以降の図形なので、図面範囲を超える有限の LINE にする
        const dx = ent.dx ?? 1, dy = ent.dy ?? 0;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len, uy = dy / len;
        dxfLine(layerName, ent.x - ux * xlineHalf, ent.y - uy * xlineHalf, ent.x + ux * xlineHalf, ent.y + uy * xlineHalf);
      } else if (ent.type === 'circle') {
        lines.push('0', 'CIRCLE', '8', layerName, '10', ent.cx.toFixed(4), '20', ent.cy.toFixed(4), '30', '0.0', '40', ent.r.toFixed(4));
      } else if (ent.type === 'arc') {
        lines.push('0', 'ARC', '8', layerName, '10', ent.cx.toFixed(4), '20', ent.cy.toFixed(4), '30', '0.0', '40', ent.r.toFixed(4), '50', (ent.startAngle * 180 / Math.PI).toFixed(4), '51', (ent.endAngle * 180 / Math.PI).toFixed(4));
      } else if (ent.type === 'ellipse') {
        // ELLIPSE は R13 以降の図形なので、48分割の LINE 列に近似する
        // （スプラインの書き出しと同じ方式）
        const epts = window.CADGeom.getEllipsePoints(ent, 48);
        for (let i = 0; i < epts.length; i++) {
          const p1 = epts[i], p2 = epts[(i + 1) % epts.length];
          dxfLine(layerName, p1.x, p1.y, p2.x, p2.y);
        }
      } else if (ent.type === 'spline' && ent.points && ent.points.length > 1) {
        const spts = window.CADGeom.getSplinePoints(ent);
        const chain = ent.closed && spts.length > 2 ? [...spts, spts[0]] : spts;
        for (let i = 0; i < chain.length - 1; i++) {
          dxfLine(layerName, chain[i].x, chain[i].y, chain[i + 1].x, chain[i + 1].y);
        }
      } else if (ent.type === 'rect') {
        const pts = [[ent.x, ent.y], [ent.x + ent.w, ent.y], [ent.x + ent.w, ent.y + ent.h], [ent.x, ent.y + ent.h]];
        for (let i = 0; i < 4; i++) {
          const p1 = pts[i], p2 = pts[(i + 1) % 4];
          dxfLine(layerName, p1[0], p1[1], p2[0], p2[1]);
        }
      } else if (ent.type === 'hatch' && (ent.shape === 'circle' || (ent.points && ent.points.length >= 3))) {
        // HATCH は R13 以降の図形なので、境界＋パターン線（LINE）で
        // 近似する。円形ハッチの境界は CIRCLE（R12対応）を使う
        const isCircle = ent.shape === 'circle';
        const hpts = isCircle
          ? Array.from({ length: 36 }, (_, k) => { const a = (k / 36) * Math.PI * 2; return { x: ent.cx + ent.r * Math.cos(a), y: ent.cy + ent.r * Math.sin(a) }; })
          : ent.points;
        const pat = ent.pattern || 'diag45';
        const spacing = Math.max(0.1, ent.spacing || 4);
        if (isCircle) {
          lines.push('0', 'CIRCLE', '8', layerName, '10', ent.cx.toFixed(4), '20', ent.cy.toFixed(4), '30', '0.0', '40', ent.r.toFixed(4));
        } else {
          for (let i = 0; i < hpts.length; i++) {
            const p1 = hpts[i], p2 = hpts[(i + 1) % hpts.length];
            dxfLine(layerName, p1.x, p1.y, p2.x, p2.y);
          }
        }
        if (pat !== 'solid') {
          hatchPatternSegments(hpts, pat, spacing).forEach(sg => dxfLine(layerName, sg[0], sg[1], sg[2], sg[3]));
        }
      } else if (ent.type === 'polyline' && ent.points && ent.points.length > 1) {
        for (let i = 0; i < ent.points.length - 1; i++) {
          const p1 = ent.points[i], p2 = ent.points[i + 1];
          dxfLine(layerName, p1.x, p1.y, p2.x, p2.y);
        }
        if (ent.closed && ent.points.length > 2) {
          const p1 = ent.points[ent.points.length - 1], p2 = ent.points[0];
          dxfLine(layerName, p1.x, p1.y, p2.x, p2.y);
        }
      } else if (ent.type === 'text') {
        const txtParts = ['0', 'TEXT', '8', layerName, '10', ent.x.toFixed(4), '20', ent.y.toFixed(4), '30', '0.0', '40', (ent.height || 10).toFixed(2), '1', ent.text];
        // 文字の回転角があればグループコード50（度）で出力する
        if (ent.rotation) txtParts.push('50', (ent.rotation * 180 / Math.PI).toFixed(4));
        lines.push(...txtParts);
      } else if (ent.type === 'table') {
        const colW = ent.colW || [];
        const rows = ent.rows || 0, rowH = ent.rowH || 10;
        const W = colW.reduce((a, b) => a + b, 0), H = rows * rowH;
        const xs = [0]; let acc = 0;
        colW.forEach(wd => { acc += wd; xs.push(acc); });
        xs.forEach(xo => {
          lines.push('0', 'LINE', '8', layerName, '10', (ent.x + xo).toFixed(4), '20', ent.y.toFixed(4), '30', '0.0', '11', (ent.x + xo).toFixed(4), '21', (ent.y + H).toFixed(4), '31', '0.0');
        });
        for (let i = 0; i <= rows; i++) {
          const yy = ent.y + i * rowH;
          lines.push('0', 'LINE', '8', layerName, '10', ent.x.toFixed(4), '20', yy.toFixed(4), '30', '0.0', '11', (ent.x + W).toFixed(4), '21', yy.toFixed(4), '31', '0.0');
        }
        for (let ri = 0; ri < rows; ri++) {
          for (let ci = 0; ci < colW.length; ci++) {
            const txt = (ent.cells && ent.cells[ri] && ent.cells[ri][ci]) || '';
            if (!txt) continue;
            const tx = ent.x + xs[ci] + 1.5;
            const ty = ent.y + H - (ri + 1) * rowH + (rowH - (ent.textH || 4)) / 2;
            lines.push('0', 'TEXT', '8', layerName, '10', tx.toFixed(4), '20', ty.toFixed(4), '30', '0.0', '40', (ent.textH || 4).toFixed(2), '1', txt);
          }
        }
      } else if (ent.type === 'leader' && ent.points && ent.points.length >= 2) {
        for (let i = 0; i < ent.points.length - 1; i++) {
          const p1 = ent.points[i], p2 = ent.points[i + 1];
          dxfLine(layerName, p1.x, p1.y, p2.x, p2.y);
        }
        const last = ent.points[ent.points.length - 1];
        if (ent.text) lines.push('0', 'TEXT', '8', layerName, '10', (last.x + 2).toFixed(4), '20', (last.y + 2).toFixed(4), '30', '0.0', '40', (ent.height || 8).toFixed(2), '1', ent.text);
      }
    });
    lines.push('0', 'ENDSEC', '0', 'EOF');
    downloadBlob(new Blob([lines.join('\r\n')], { type: 'application/dxf' }), 'selene_2d_export.dxf');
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
      ctx.fillText(`SELENE 2D CAD | ${opts.paper.replace('_', ' ')} | ${scaleLabel}`, margin + 6, targetCanvas.height - margin - 6);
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
    exportSeleneExchangeJson,
    buildSeleneExchange,
    parseSeleneExchangeJson,
    /* 2.42：手取り足取りガイドの下書き生成が、読み込んだ
       CADデータをそのまま手順化に使えるよう、個別の
       パーサも公開する（本読み込みと同じ解析を使う） */
    parseDxfText,
    parseJwwBuffer,
    parseSvgText,
    importAnyFile,
    importImageTrace,
    traceImageToSvg,
    importTracedSvg,
    importPdfFile,
    exportPng,
    exportSvg,
    exportDxf,
    renderPrintCanvas
  };
})();
