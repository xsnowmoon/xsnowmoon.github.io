/* ============================================================
   SELENE 2D CAD 裁断機能セット Ver.20261205.2.34
   ------------------------------------------------------------
   洋服の型紙を「切って使える形」にする道具をまとめた
   追加モジュール。型紙（縫製）パネルの下半分に集約される。
   ・簡易グレーディング：選択したパーツ（図形群）を、
     基点を中心に縦・横へ拡大量（mm）または倍率（％）で
     拡大・縮小し、複数サイズを並べて複写生成する。
     パラメトリック製図（寸法を変えると線が引き直される
     方式）ではないので「簡易」と明示している。
   ・実寸分割印刷：図面（または選択範囲）を実寸のまま
     A4判に分割した印刷用ページ（HTML）を別窓で作る。
     ページごとに重なり代と位置合わせの十字マーク、
     ページ番号が付く。既存の印刷機能（1枚に収める方式）
     とは別に、実寸を守る専用方式として用意した。
   ・生地レイアウトと用尺：生地幅の帯を表示し、パーツを
     その中に自動で並べ、必要な生地の長さ（用尺）を
     計算する。パーツの90°回転もできる。
   ・レーザーカッター用データ出力：裁断線を実寸の
     SVG／DXF で書き出す（単位は mm）。縫い代レイヤーを
     含めるかどうか選べる。
   生成した図形には種別情報（kind）を付けるものがある。
   グレーディングの複写は 'graded'（サイズ名は gradeSize）、
   サイズ名ラベルは 'gradelabel'、生地の帯は 'fabricband'、
   生地のラベルは 'fabriclabel'。
   ============================================================ */
window.CADCutting = (() => {
  'use strict';

  const FABRIC_LAYER_DEF = { id: 'fabric', name: '生地', color: '#84cc16', visible: true, locked: false, frozen: false, lineWidth: 0.25 };
  const A4_W = 210, A4_H = 297;      // A4判の寸法（mm）
  const PRINT_MARGIN = 10;           // 分割印刷の余白（mm、固定）

  function uid() {
    if (typeof window.uid === 'function') return window.uid();
    return 'ent_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 6);
  }
  const clone = o => JSON.parse(JSON.stringify(o));
  const R3 = n => Math.round(n * 1000) / 1000;

  /* ---------- バウンディングボックス ---------- */
  function bboxOfEntities(entities) {
    if (!entities || entities.length === 0 || !window.CADGeom) return null;
    const b = window.CADGeom.getDrawingBounds(entities);
    if (!b || !Number.isFinite(b.minX) || !Number.isFinite(b.maxX)) return null;
    return { minX: b.minX, minY: b.minY, maxX: b.maxX, maxY: b.maxY, w: b.maxX - b.minX, h: b.maxY - b.minY };
  }
  function bboxOfEntity(ent) { return bboxOfEntities([ent]); }

  /* ============================================================
     軸方向スケール（グレーディングの中核）
     base を中心に x を sx 倍、y を sy 倍にする。
     円は縦横比が変わる場合は楕円に、円弧は折れ線に変換する
     （形を保てない図形を黙って壊さないための処理）。
     ============================================================ */
  function scaleEntity(ent, base, sx, sy) {
    const c = clone(ent);
    const px = x => base.x + (x - base.x) * sx;
    const py = y => base.y + (y - base.y) * sy;
    const uniform = Math.abs(sx - sy) < 1e-9;
    switch (c.type) {
      case 'line': case 'dim': {
        const x1 = px(c.x1), y1 = py(c.y1), x2 = px(c.x2), y2 = py(c.y2);
        c.x1 = x1; c.y1 = y1; c.x2 = x2; c.y2 = y2;
        break;
      }
      case 'xline': {
        const bx = px(c.x), by = py(c.y);
        const tx = px(c.x + (c.dx ?? 1)), ty = py(c.y + (c.dy ?? 0));
        c.x = bx; c.y = by; c.dx = tx - bx; c.dy = ty - by;
        break;
      }
      case 'rect': {
        const x1 = px(c.x), y1 = py(c.y), x2 = px(c.x + c.w), y2 = py(c.y + c.h);
        c.x = Math.min(x1, x2); c.y = Math.min(y1, y2);
        c.w = Math.abs(x2 - x1); c.h = Math.abs(y2 - y1);
        break;
      }
      case 'circle': {
        c.cx = px(c.cx); c.cy = py(c.cy);
        if (uniform) { c.r = c.r * sx; }
        else {
          const rx = c.r * sx, ry = c.r * sy;
          delete c.r;
          c.type = 'ellipse'; c.rx = rx; c.ry = ry; c.rotation = 0;
        }
        break;
      }
      case 'arc': {
        if (uniform) {
          c.cx = px(c.cx); c.cy = py(c.cy); c.r = c.r * sx;
        } else {
          const a0 = c.startAngle || 0, a1 = (c.endAngle ?? a0);
          const steps = Math.max(4, Math.ceil(Math.abs(a1 - a0) / (Math.PI / 24)));
          const pts = [];
          for (let k = 0; k <= steps; k++) {
            const a = a0 + (a1 - a0) * (k / steps);
            pts.push({ x: px(c.cx + c.r * Math.cos(a)), y: py(c.cy + c.r * Math.sin(a)) });
          }
          const keep = { id: c.id, layerId: c.layerId, lineType: c.lineType, lineWidth: c.lineWidth, color: c.color, kind: c.kind };
          Object.keys(c).forEach(k => delete c[k]);
          Object.assign(c, keep, { type: 'polyline', points: pts, closed: false });
        }
        break;
      }
      case 'ellipse': {
        const rot = c.rotation || 0, cosR = Math.cos(rot), sinR = Math.sin(rot);
        const cx = px(c.cx), cy = py(c.cy);
        const exx = px(c.cx + c.rx * cosR), exy = py(c.cy + c.rx * sinR);
        const eyx = px(c.cx - c.ry * sinR), eyy = py(c.cy + c.ry * cosR);
        c.cx = cx; c.cy = cy;
        c.rx = Math.max(0.1, Math.hypot(exx - cx, exy - cy));
        c.ry = Math.max(0.1, Math.hypot(eyx - cx, eyy - cy));
        c.rotation = Math.atan2(exy - cy, exx - cx);
        break;
      }
      case 'polyline': case 'leader': case 'spline': {
        c.points = (c.points || []).map(p => ({ x: px(p.x), y: py(p.y) }));
        break;
      }
      case 'hatch': {
        if (c.shape === 'circle') {
          c.cx = px(c.cx); c.cy = py(c.cy);
          if (uniform) c.r = c.r * sx;
          else {
            const pts = [];
            for (let k = 0; k < 48; k++) {
              const a = (k / 48) * Math.PI * 2;
              pts.push({ x: px(c.cx + c.r * Math.cos(a)), y: py(c.cy + c.r * Math.sin(a)) });
            }
            c.shape = 'poly'; c.points = pts; delete c.r;
          }
        } else {
          c.points = (c.points || []).map(p => ({ x: px(p.x), y: py(p.y) }));
        }
        break;
      }
      case 'text': case 'point': {
        c.x = px(c.x); c.y = py(c.y);
        if (c.type === 'text' && c.height) c.height = c.height * sy;
        break;
      }
      case 'table': {
        c.x = px(c.x); c.y = py(c.y);
        if (Array.isArray(c.colW)) c.colW = c.colW.map(w => w * sx);
        if (c.rowH) c.rowH = c.rowH * sy;
        break;
      }
      case 'blockref': {
        c.x = px(c.x); c.y = py(c.y);
        if (c.scale) c.scale = c.scale * sx;
        break;
      }
      default: {
        if (typeof c.x === 'number' && typeof c.y === 'number') { c.x = px(c.x); c.y = py(c.y); }
      }
    }
    return c;
  }

  function translateEntity(ent, dx, dy) {
    const c = clone(ent);
    const ax = v => v + dx, ay = v => v + dy;
    switch (c.type) {
      case 'line': case 'dim':
        c.x1 = ax(c.x1); c.y1 = ay(c.y1); c.x2 = ax(c.x2); c.y2 = ay(c.y2); break;
      case 'rect': case 'text': case 'point': case 'table': case 'xline': case 'blockref':
        c.x = ax(c.x); c.y = ay(c.y); break;
      case 'circle': case 'arc': case 'ellipse':
        c.cx = ax(c.cx); c.cy = ay(c.cy); break;
      case 'polyline': case 'leader': case 'spline':
        c.points = (c.points || []).map(p => ({ x: ax(p.x), y: ay(p.y) })); break;
      case 'hatch':
        if (c.shape === 'circle') { c.cx = ax(c.cx); c.cy = ay(c.cy); }
        else c.points = (c.points || []).map(p => ({ x: ax(p.x), y: ay(p.y) }));
        break;
      default:
        if (typeof c.x === 'number' && typeof c.y === 'number') { c.x = ax(c.x); c.y = ay(c.y); }
    }
    return c;
  }

  /* ============================================================
     簡易グレーディング
     opts: { mode:'grow'|'ratio', sizes:[{name, a, b}], basePoint:{x,y}, gap }
       grow : a=横の拡大量(mm), b=縦の拡大量(mm)
       ratio: a=横の倍率(％),  b=縦の倍率(％)
     戻り値: { ok, entities, copies:[{name, sx, sy, bbox}], error }
     ============================================================ */
  function gradeEntities(entities, opts) {
    const o = opts || {};
    if (!entities || entities.length === 0) return { ok: false, error: '対象の図形がありません' };
    const sizes = (o.sizes || []).filter(s => s && String(s.name || '').trim() !== '');
    if (sizes.length === 0) return { ok: false, error: 'サイズ名が入力されていません' };
    const B = bboxOfEntities(entities);
    if (!B) return { ok: false, error: '図形の範囲が分かりません' };
    const base = o.basePoint || { x: B.minX, y: B.minY };
    const gap = Number.isFinite(Number(o.gap)) ? Number(o.gap) : 20;
    const out = [];
    const copies = [];
    let cursorX = B.maxX + gap;
    for (const s of sizes) {
      let sx, sy;
      if (o.mode === 'ratio') {
        sx = (Number(s.a) || 0) / 100; sy = (Number(s.b) || 0) / 100;
      } else {
        const tw = B.w + (Number(s.a) || 0), th = B.h + (Number(s.b) || 0);
        if (tw <= 0 || th <= 0) return { ok: false, error: `サイズ「${s.name}」の拡大量では大きさが0以下になります` };
        sx = B.w > 1e-9 ? tw / B.w : 1;
        sy = B.h > 1e-9 ? th / B.h : 1;
      }
      if (!(sx > 0) || !(sy > 0)) return { ok: false, error: `サイズ「${s.name}」の倍率が不正です` };
      const scaled = entities.map(e => {
        const c = scaleEntity(e, base, sx, sy);
        c.id = uid();
        c.gradeSize = String(s.name);
        if (!c.kind) c.kind = 'graded';
        return c;
      });
      const cb = bboxOfEntities(scaled);
      const dx = cursorX - cb.minX, dy = B.minY - cb.minY;
      const placed = scaled.map(e => translateEntity(e, dx, dy));
      const pb = bboxOfEntities(placed);
      out.push(...placed);
      out.push({
        id: uid(), type: 'text', layerId: 'pattern',
        x: pb.minX, y: pb.maxY + 6, height: 7,
        text: String(s.name), kind: 'gradelabel', gradeSize: String(s.name)
      });
      copies.push({ name: String(s.name), sx: sx, sy: sy, bbox: pb });
      cursorX = pb.maxX + gap;
    }
    return { ok: true, entities: out, copies: copies, srcBbox: B };
  }

  /* ============================================================
     実寸分割印刷：タイル計算
     opts: { orient:'portrait'|'landscape', overlap }
     ============================================================ */
  function computeTiles(bounds, opts) {
    const o = opts || {};
    const landscape = o.orient === 'landscape';
    const pageW = landscape ? A4_H : A4_W;
    const pageH = landscape ? A4_W : A4_H;
    const margin = PRINT_MARGIN;
    const printW = pageW - margin * 2;
    const printH = pageH - margin * 2;
    let overlap = Number(o.overlap);
    if (!Number.isFinite(overlap) || overlap < 0) overlap = 10;
    overlap = Math.min(overlap, Math.min(printW, printH) - 10);
    if (overlap < 0) overlap = 0;
    const pitchX = printW - overlap;
    const pitchY = printH - overlap;
    const W = Math.max(0, bounds.maxX - bounds.minX);
    const H = Math.max(0, bounds.maxY - bounds.minY);
    const cols = W <= printW ? 1 : 1 + Math.ceil((W - printW) / pitchX);
    const rows = H <= printH ? 1 : 1 + Math.ceil((H - printH) / pitchY);
    const tiles = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        tiles.push({
          col: c, row: r, index: r * cols + c,
          x0: bounds.minX + c * pitchX, y0: bounds.minY + r * pitchY,
          w: printW, h: printH
        });
      }
    }
    return {
      cols: cols, rows: rows, tiles: tiles,
      pageW: pageW, pageH: pageH, margin: margin,
      printW: printW, printH: printH, pitchX: pitchX, pitchY: pitchY,
      overlap: overlap
    };
  }

  /* ---------- SVG 描画（分割印刷・レーザー共用） ----------
     proj: { x(wx)->svgX, y(wy)->svgY }（mm単位、yは下向き）
     style: { strokeOf(ent, layer), widthOf(ent, layer), text:boolean, hatchFill:boolean } */
  function escXml(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function entityToSvg(ent, layers, proj, style) {
    const layer = (layers || []).find(l => l.id === ent.layerId);
    if (layer && (!layer.visible || layer.frozen)) return '';
    const col = style.strokeOf(ent, layer);
    const sw = style.widthOf(ent, layer);
    const dash = ent.lineType === 'dashed' ? ' stroke-dasharray="4,3"'
      : (ent.lineType === 'center' ? ' stroke-dasharray="8,2,1,2"' : '');
    const X = proj.x, Y = proj.y;
    const ptsStr = pts => pts.map(p => `${R3(X(p.x))},${R3(Y(p.y))}`).join(' ');
    switch (ent.type) {
      case 'line': case 'dim':
        return `<line x1="${R3(X(ent.x1))}" y1="${R3(Y(ent.y1))}" x2="${R3(X(ent.x2))}" y2="${R3(Y(ent.y2))}" stroke="${col}" stroke-width="${sw}" fill="none"${dash}/>`;
      case 'rect': {
        const x = Math.min(X(ent.x), X(ent.x + ent.w)), y = Math.min(Y(ent.y), Y(ent.y + ent.h));
        return `<rect x="${R3(x)}" y="${R3(y)}" width="${R3(Math.abs(ent.w))}" height="${R3(Math.abs(ent.h))}" stroke="${col}" stroke-width="${sw}" fill="none"${dash}/>`;
      }
      case 'circle':
        return `<circle cx="${R3(X(ent.cx))}" cy="${R3(Y(ent.cy))}" r="${R3(ent.r)}" stroke="${col}" stroke-width="${sw}" fill="none"${dash}/>`;
      case 'arc': {
        if (!window.CADGeom) return '';
        const a0 = ent.startAngle || 0, a1 = (ent.endAngle ?? a0);
        const steps = Math.max(2, Math.ceil(Math.abs(a1 - a0) / (Math.PI / 16)));
        const pts = [];
        for (let k = 0; k <= steps; k++) {
          const a = a0 + (a1 - a0) * (k / steps);
          pts.push({ x: ent.cx + ent.r * Math.cos(a), y: ent.cy + ent.r * Math.sin(a) });
        }
        return `<polyline points="${ptsStr(pts)}" stroke="${col}" stroke-width="${sw}" fill="none"${dash}/>`;
      }
      case 'ellipse': {
        if (!window.CADGeom) return '';
        const pts = window.CADGeom.getEllipsePoints(ent, 48);
        return `<polygon points="${ptsStr(pts)}" stroke="${col}" stroke-width="${sw}" fill="none"${dash}/>`;
      }
      case 'spline': {
        if (!window.CADGeom || !ent.points) return '';
        const pts = window.CADGeom.getSplinePoints(ent);
        return ent.closed
          ? `<polygon points="${ptsStr(pts)}" stroke="${col}" stroke-width="${sw}" fill="none"${dash}/>`
          : `<polyline points="${ptsStr(pts)}" stroke="${col}" stroke-width="${sw}" fill="none"${dash}/>`;
      }
      case 'polyline': {
        if (!ent.points || ent.points.length < 2) return '';
        return ent.closed
          ? `<polygon points="${ptsStr(ent.points)}" stroke="${col}" stroke-width="${sw}" fill="none"${dash}/>`
          : `<polyline points="${ptsStr(ent.points)}" stroke="${col}" stroke-width="${sw}" fill="none"${dash}/>`;
      }
      case 'hatch': {
        const pts = ent.shape === 'circle'
          ? Array.from({ length: 36 }, (_, k) => { const a = (k / 36) * Math.PI * 2; return { x: ent.cx + ent.r * Math.cos(a), y: ent.cy + ent.r * Math.sin(a) }; })
          : (ent.points || []);
        if (pts.length < 3) return '';
        const fill = style.hatchFill ? ` fill="${col}" fill-opacity="0.15"` : ' fill="none"';
        return `<polygon points="${ptsStr(pts)}" stroke="${col}" stroke-width="${sw}"${fill}${dash}/>`;
      }
      case 'text': {
        if (!style.text) return '';
        return `<text x="${R3(X(ent.x))}" y="${R3(Y(ent.y))}" font-size="${R3(ent.height || 10)}" fill="${col}">${escXml(ent.text)}</text>`;
      }
      case 'leader': {
        if (!style.text || !ent.points || ent.points.length < 2) return '';
        let s = `<polyline points="${ptsStr(ent.points)}" stroke="${col}" stroke-width="${sw}" fill="none"/>`;
        const last = ent.points[ent.points.length - 1];
        if (ent.text) s += `<text x="${R3(X(last.x + 2))}" y="${R3(Y(last.y + 2))}" font-size="${R3(ent.height || 8)}" fill="${col}">${escXml(ent.text)}</text>`;
        return s;
      }
      case 'point': {
        if (!style.text) return '';
        const cx = X(ent.x), cy = Y(ent.y), a = 2.5;
        return `<path d="M ${R3(cx - a)} ${R3(cy)} H ${R3(cx + a)} M ${R3(cx)} ${R3(cy - a)} V ${R3(cy + a)}" stroke="${col}" stroke-width="${sw}" fill="none"/>`;
      }
      case 'blockref': {
        if (!window.CADGeom) return '';
        return window.CADGeom.explodeBlockRef(ent).map(e => entityToSvg(e, layers, proj, style)).join('');
      }
      default:
        return '';
    }
  }

  /* ---------- 分割印刷ページ（HTML一式） ---------- */
  function buildTilePrintHtml(entities, layers, opts) {
    const o = opts || {};
    const bounds = o.bounds || bboxOfEntities(entities);
    if (!bounds) return { ok: false, error: '印刷する図形がありません' };
    const T = computeTiles(bounds, o);
    const style = {
      strokeOf: (ent, layer) => ent.color || (layer ? layer.color : '#000000'),
      widthOf: (ent, layer) => Math.max(0.15, ent.lineWidth || (layer ? layer.lineWidth : 0.25) || 0.25),
      text: true, hatchFill: true
    };
    const cross = (cx, cy) => {
      const a = 5;
      return `<path d="M ${R3(cx - a)} ${R3(cy)} H ${R3(cx + a)} M ${R3(cx)} ${R3(cy - a)} V ${R3(cy + a)}" stroke="#000" stroke-width="0.3" fill="none"/>` +
        `<circle cx="${R3(cx)}" cy="${R3(cy)}" r="1.2" stroke="#000" stroke-width="0.3" fill="none"/>`;
    };
    const pages = [];
    T.tiles.forEach(t => {
      const proj = { x: wx => wx - t.x0, y: wy => (t.y0 + t.h) - wy };
      let inner = `<rect x="0" y="0" width="${T.printW}" height="${T.printH}" fill="#ffffff"/>`;
      entities.forEach(ent => { inner += entityToSvg(ent, layers, proj, style); });
      const ov = T.overlap;
      if (ov > 0) {
        inner += cross(ov / 2, ov / 2) + cross(T.printW - ov / 2, ov / 2) +
                 cross(ov / 2, T.printH - ov / 2) + cross(T.printW - ov / 2, T.printH - ov / 2);
      }
      if (t.index === 0 && T.printW >= 130) {
        const y = T.printH - Math.max(4, ov / 2);
        const x1 = (T.printW - 100) / 2;
        inner += `<path d="M ${R3(x1)} ${R3(y - 2)} V ${R3(y + 2)} M ${R3(x1)} ${R3(y)} H ${R3(x1 + 100)} M ${R3(x1 + 100)} ${R3(y - 2)} V ${R3(y + 2)}" stroke="#000" stroke-width="0.3" fill="none"/>` +
          `<text x="${R3(x1)}" y="${R3(y - 4)}" font-size="3.2" fill="#000">印刷後、この線が100mmになっているか確認してください</text>`;
      }
      inner += `<text x="1.5" y="4.5" font-size="3.5" fill="#666">${t.index + 1}ページ目（${t.row + 1}行目・${t.col + 1}列目）</text>`;
      pages.push(`<div class="page"><svg width="${T.printW}mm" height="${T.printH}mm" viewBox="0 0 ${T.printW} ${T.printH}" xmlns="http://www.w3.org/2000/svg">${inner}</svg></div>`);
    });
    /* 表紙：貼り合わせ見取り図 */
    const W = Math.max(1, bounds.maxX - bounds.minX), H = Math.max(1, bounds.maxY - bounds.minY);
    const sc = Math.min(170 / W, 90 / H);
    let map = `<svg width="${R3(W * sc)}mm" height="${R3(H * sc)}mm" viewBox="0 0 ${R3(W)} ${R3(H)}" xmlns="http://www.w3.org/2000/svg">`;
    T.tiles.forEach(t => {
      const rx = t.x0 - bounds.minX, ry = H - (t.y0 - bounds.minY) - t.h;
      map += `<rect x="${R3(rx)}" y="${R3(ry)}" width="${R3(t.w)}" height="${R3(t.h)}" fill="none" stroke="#333" stroke-width="${R3(1 / sc)}"/>` +
        `<text x="${R3(rx + t.w / 2)}" y="${R3(ry + t.h / 2)}" font-size="${R3(9 / sc)}" text-anchor="middle" fill="#333">${t.index + 1}</text>`;
    });
    map += '</svg>';
    const orientJa = T.pageW > T.pageH ? '横' : '縦';
    const html = '<!DOCTYPE html>\n<html lang="ja">\n<head>\n<meta charset="utf-8">\n' +
      '<title>実寸分割印刷 ― SELENE 2D CAD</title>\n<style>\n' +
      `@page { size: A4 ${T.pageW > T.pageH ? 'landscape' : 'portrait'}; margin: ${T.margin}mm; }\n` +
      'body { margin: 0; font-family: sans-serif; color: #111; }\n' +
      '.page { page-break-after: always; }\n' +
      '.page:last-child { page-break-after: auto; }\n' +
      '.cover { padding: 6mm 2mm; page-break-after: always; }\n' +
      'h1 { font-size: 16pt; margin: 0 0 4mm; }\n' +
      'p, li { font-size: 10.5pt; line-height: 1.7; }\n' +
      'svg { display: block; }\n' +
      '</style>\n</head>\n<body>\n' +
      `<div class="cover"><h1>実寸分割印刷（全${T.tiles.length}ページ）</h1>` +
      `<p>用紙：A4 ${orientJa}／余白 ${T.margin}mm／重なり代 ${T.overlap}mm／並び：${T.rows}行 × ${T.cols}列</p>` +
      '<ul>' +
      '<li>印刷の設定で、拡大縮小を「なし（100％・実際のサイズ）」にしてください。「ページに合わせる」が有効だと実寸になりません。</li>' +
      '<li>1ページ目にある確認用の線が、印刷後に定規で100mmになっているか確かめてください。</li>' +
      '<li>貼り合わせは、隣り合うページの十字マーク（重なり代の中央）が重なるように合わせます。</li>' +
      '<li>この表紙は貼り合わせの見取り図です（番号はページ番号）。表紙自体は型紙ではありません。</li>' +
      '</ul>' + map + '</div>\n' +
      pages.join('\n') +
      '\n</body>\n</html>';
    return { ok: true, html: html, tiles: T };
  }

  /* ============================================================
     生地レイアウト
     ============================================================ */
  function ensureLayers() {
    const st = window.CADState;
    if (!st || !Array.isArray(st.layers)) return;
    if (!st.layers.some(l => l.id === FABRIC_LAYER_DEF.id)) st.layers.push(Object.assign({}, FABRIC_LAYER_DEF));
    if (window.CADPattern) window.CADPattern.ensureLayers();
  }

  function makeFabricBand(origin, widthMm, lengthMm) {
    const w = Math.abs(Number(widthMm) || 0);
    const len = Math.abs(Number(lengthMm) || 0) || 2000;
    if (!(w > 0)) return { ok: false, error: '生地幅を指定してください' };
    return {
      ok: true,
      entities: [
        { id: uid(), type: 'rect', layerId: FABRIC_LAYER_DEF.id, x: origin.x, y: origin.y, w: len, h: w, lineType: 'continuous', lineWidth: 0.25, kind: 'fabricband', fabricWidth: w },
        { id: uid(), type: 'text', layerId: FABRIC_LAYER_DEF.id, x: origin.x + 5, y: origin.y + w + 8, height: 8, text: `生地幅 ${Math.round(w / 10)}cm`, kind: 'fabriclabel' }
      ]
    };
  }

  function isFabricEnt(ent) { return !!ent && (ent.kind === 'fabricband' || ent.kind === 'fabriclabel'); }

  /* 図形群をパーツ（バウンディングボックスが重なるひとかたまり）に分ける */
  function groupParts(entities) {
    const items = [];
    (entities || []).forEach(ent => {
      if (!ent || isFabricEnt(ent)) return;
      if (ent.type === 'xline' || ent.type === 'viewport' || ent.type === 'underlay') return;
      const bb = bboxOfEntity(ent);
      if (!bb) return;
      items.push({ ent: ent, bb: bb });
    });
    const parent = items.map((_, i) => i);
    const find = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const tol = 0.01;
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i].bb, b = items[j].bb;
        if (a.minX - tol <= b.maxX && b.minX - tol <= a.maxX && a.minY - tol <= b.maxY && b.minY - tol <= a.maxY) {
          const ri = find(i), rj = find(j);
          if (ri !== rj) parent[ri] = rj;
        }
      }
    }
    const groups = new Map();
    items.forEach((it, i) => {
      const r = find(i);
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(it.ent);
    });
    return [...groups.values()].map(ents => ({ entities: ents, bbox: bboxOfEntities(ents) }));
  }

  /* パーツを生地の帯（x方向が長さ、y方向が幅）に棚状に並べる */
  function packParts(parts, band, opts) {
    const o = opts || {};
    const gap = Number.isFinite(Number(o.gap)) ? Number(o.gap) : 10;
    const sorted = (parts || []).slice().sort((a, b) => (b.bbox.h - a.bbox.h) || (b.bbox.w - a.bbox.w));
    let curX = band.x, colY = band.y, colW = 0;
    const placements = [];
    const unplaced = [];
    sorted.forEach(part => {
      let ents = part.entities.map(e => clone(e));
      let bb = part.bbox;
      let rotated = false;
      if (bb.h > band.width && bb.w <= band.width) {
        const cx = (bb.minX + bb.maxX) / 2, cy = (bb.minY + bb.maxY) / 2;
        if (window.CADGeom) {
          ents = ents.map(e => window.CADGeom.transformEntity(e, (x, y) => ({ x: cx - (y - cy), y: cy + (x - cx) })));
        }
        bb = bboxOfEntities(ents);
        rotated = true;
      }
      if (bb.h > band.width + 1e-9) { unplaced.push(part); return; }
      if (colY > band.y && colY + bb.h > band.y + band.width + 1e-9) {
        curX += colW + gap; colY = band.y; colW = 0;
      }
      const dx = curX - bb.minX, dy = colY - bb.minY;
      const placed = ents.map(e => translateEntity(e, dx, dy));
      placements.push({ entities: placed, bbox: bboxOfEntities(placed), rotated: rotated });
      colY += bb.h + gap;
      colW = Math.max(colW, bb.w);
    });
    const totalLength = placements.length ? (curX + colW - band.x) : 0;
    return { placements: placements, unplaced: unplaced, totalLength: totalLength };
  }

  /* 用尺：生地の帯の中に入っているパーツの右端までの長さ */
  function computeYosun(entities, bandEnt) {
    if (!bandEnt) return { ok: false, error: '生地が置かれていません' };
    const band = { x: bandEnt.x, y: bandEnt.y, width: bandEnt.fabricWidth || bandEnt.h };
    const parts = groupParts(entities);
    let yosun = 0, inside = 0, outside = 0;
    parts.forEach(p => {
      const bb = p.bbox;
      if (bb.minY >= band.y - 0.01 && bb.maxY <= band.y + band.width + 0.01) {
        inside++;
        yosun = Math.max(yosun, bb.maxX - band.x);
      } else outside++;
    });
    return { ok: true, yosun: yosun, inside: inside, outside: outside, parts: parts.length };
  }

  /* ============================================================
     レーザーカッター用データ出力
     ============================================================ */
  const LASER_TYPES = { line: 1, rect: 1, circle: 1, arc: 1, ellipse: 1, polyline: 1, spline: 1, hatch: 1, blockref: 1 };

  function laserTargets(entities, opts) {
    const o = opts || {};
    const st = window.CADState;
    const layers = (st && st.layers) || [];
    return (entities || []).filter(ent => {
      if (!ent || !LASER_TYPES[ent.type]) return false;
      if (isFabricEnt(ent)) return false;
      const layer = layers.find(l => l.id === ent.layerId);
      if (layer && (!layer.visible || layer.frozen)) return false;
      if (!o.includeSeam && ent.layerId === 'seam') return false;
      return true;
    });
  }

  function buildLaserSvg(entities, opts) {
    const targets = laserTargets(entities, opts);
    if (targets.length === 0) return { ok: false, error: '書き出す裁断線がありません' };
    const b = bboxOfEntities(targets);
    if (!b) return { ok: false, error: '図形の範囲が分かりません' };
    const st = window.CADState;
    const layers = (st && st.layers) || [];
    const style = { strokeOf: () => '#ff0000', widthOf: () => 0.1, text: false, hatchFill: false };
    const proj = { x: wx => wx - b.minX, y: wy => b.maxY - wy };
    let inner = '';
    targets.forEach(ent => { inner += entityToSvg(ent, layers, proj, style); });
    const W = R3(b.maxX - b.minX), H = R3(b.maxY - b.minY);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">\n${inner}\n</svg>`;
    return { ok: true, svg: svg, count: targets.length, bounds: b };
  }

  function dxfLayerName(name, idx) {
    return String(name || '').replace(/[^a-zA-Z0-9_-]/g, '_') || `LAYER_${idx}`;
  }

  function buildLaserDxf(entities, opts) {
    const targets = laserTargets(entities, opts);
    if (targets.length === 0) return { ok: false, error: '書き出す裁断線がありません' };
    const st = window.CADState;
    const layersAll = (st && st.layers) || [];
    const usedLayerIds = [];
    targets.forEach(e => { if (!usedLayerIds.includes(e.layerId)) usedLayerIds.push(e.layerId); });
    const nameMap = {};
    usedLayerIds.forEach((id, i) => {
      const l = layersAll.find(x => x.id === id);
      nameMap[id] = dxfLayerName(l ? l.name : id, i);
    });
    const lines = ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC',
      '0', 'SECTION', '2', 'TABLES', '0', 'TABLE', '2', 'LAYER', '70', String(usedLayerIds.length)];
    usedLayerIds.forEach(id => {
      lines.push('0', 'LAYER', '2', nameMap[id], '70', '0', '62', '7', '6', 'CONTINUOUS');
    });
    lines.push('0', 'ENDTAB', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES');
    const F = n => Number(n).toFixed(4);
    const pushPolyline = (layerName, pts, closed) => {
      lines.push('0', 'POLYLINE', '8', layerName, '66', '1', '70', closed ? '1' : '0');
      pts.forEach(p => lines.push('0', 'VERTEX', '8', layerName, '10', F(p.x), '20', F(p.y), '30', '0.0'));
      lines.push('0', 'SEQEND', '8', layerName);
    };
    const emit = ent => {
      const ln = nameMap[ent.layerId] || '0';
      switch (ent.type) {
        case 'line':
          lines.push('0', 'LINE', '8', ln, '10', F(ent.x1), '20', F(ent.y1), '30', '0.0', '11', F(ent.x2), '21', F(ent.y2), '31', '0.0');
          break;
        case 'circle':
          lines.push('0', 'CIRCLE', '8', ln, '10', F(ent.cx), '20', F(ent.cy), '30', '0.0', '40', F(ent.r));
          break;
        case 'arc':
          lines.push('0', 'ARC', '8', ln, '10', F(ent.cx), '20', F(ent.cy), '30', '0.0', '40', F(ent.r), '50', F((ent.startAngle || 0) * 180 / Math.PI), '51', F((ent.endAngle ?? 0) * 180 / Math.PI));
          break;
        case 'rect':
          pushPolyline(ln, [
            { x: ent.x, y: ent.y }, { x: ent.x + ent.w, y: ent.y },
            { x: ent.x + ent.w, y: ent.y + ent.h }, { x: ent.x, y: ent.y + ent.h }
          ], true);
          break;
        case 'polyline':
          if (ent.points && ent.points.length >= 2) pushPolyline(ln, ent.points, !!ent.closed);
          break;
        case 'spline':
          if (window.CADGeom && ent.points) pushPolyline(ln, window.CADGeom.getSplinePoints(ent), !!ent.closed);
          break;
        case 'ellipse':
          if (window.CADGeom) pushPolyline(ln, window.CADGeom.getEllipsePoints(ent, 48), true);
          break;
        case 'hatch': {
          if (ent.shape === 'circle') {
            lines.push('0', 'CIRCLE', '8', ln, '10', F(ent.cx), '20', F(ent.cy), '30', '0.0', '40', F(ent.r));
          } else if (ent.points && ent.points.length >= 3) pushPolyline(ln, ent.points, true);
          break;
        }
        case 'blockref':
          if (window.CADGeom) window.CADGeom.explodeBlockRef(ent).forEach(emit);
          break;
      }
    };
    targets.forEach(emit);
    lines.push('0', 'ENDSEC', '0', 'EOF');
    return { ok: true, dxf: lines.join('\r\n'), count: targets.length };
  }

  /* ============================================================
     以下 UI（ブラウザ環境でのみ動く）
     ============================================================ */
  let fabricArm = false;

  function toast(msg) {
    const el = document.getElementById('toastBanner');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(() => { el.style.display = 'none'; }, 2400);
  }
  function setStatus(msg) {
    const st = document.getElementById('nx2-cut-status');
    if (st) st.textContent = msg;
  }
  function redraw() {
    const canvas = document.getElementById('cadCanvas');
    if (canvas && window.CADRenderer) {
      const ctx = canvas.getContext('2d');
      if (ctx) window.CADRenderer.render(canvas, ctx);
    }
  }
  function numVal(id, def) {
    const el = document.getElementById(id);
    const v = el ? Number(el.value) : NaN;
    return Number.isFinite(v) ? v : def;
  }
  function strVal(id, def) {
    const el = document.getElementById(id);
    return el && el.value !== '' ? el.value : def;
  }
  function downloadText(text, filename, mime) {
    const blob = new Blob([text], { type: mime || 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 400);
  }
  function selectedEntities() {
    const st = window.CADState;
    return (st.entities || []).filter(e => st.selectedIds && st.selectedIds.has(e.id));
  }
  function commitNew(list, message) {
    if (!list || list.length === 0) return;
    ensureLayers();
    window.saveHistory();
    list.forEach(e => window.CADState.entities.push(e));
    if (window.__syncSheet) window.__syncSheet();
    window.CADState.selectedIds = new Set(list.map(e => e.id));
    redraw();
    if (message) toast(message);
  }
  function findBand() {
    const st = window.CADState;
    const bands = (st.entities || []).filter(e => e.kind === 'fabricband');
    return bands.length ? bands[bands.length - 1] : null;
  }

  /* ----- 簡易グレーディング ----- */
  function onGradeClick() {
    const sel = selectedEntities();
    if (sel.length === 0) { toast('先にパーツの図形を選択してください'); return; }
    const mode = strVal('nx2-grade-mode', 'grow');
    const sizes = [];
    for (let i = 1; i <= 3; i++) {
      const name = strVal(`nx2-grade-name${i}`, '').trim();
      if (!name) continue;
      sizes.push({ name: name, a: numVal(`nx2-grade-a${i}`, 0), b: numVal(`nx2-grade-b${i}`, 0) });
    }
    if (sizes.length === 0) { window.alert('サイズ名を1つ以上入力してください'); return; }
    /* 基点：基準点マークがあればそれ、無ければ指定の隅 */
    let base = null;
    const mark = sel.find(e => e.kind === 'markpoint' && e.pointRole === 'base');
    const B = bboxOfEntities(sel);
    if (!B) { toast('図形の範囲が分かりません'); return; }
    if (mark) base = { x: mark.x, y: mark.y };
    else {
      const corner = strVal('nx2-grade-corner', 'bl');
      base = {
        x: (corner === 'br' || corner === 'tr') ? B.maxX : (corner === 'c' ? (B.minX + B.maxX) / 2 : B.minX),
        y: (corner === 'tl' || corner === 'tr') ? B.maxY : (corner === 'c' ? (B.minY + B.maxY) / 2 : B.minY)
      };
    }
    const res = gradeEntities(sel, { mode: mode, sizes: sizes, basePoint: base, gap: numVal('nx2-grade-gap', 20) });
    if (!res.ok) { window.alert('グレーディングできませんでした：' + res.error); setStatus('グレーディングできませんでした：' + res.error); return; }
    commitNew(res.entities, `グレーディング：${res.copies.length}サイズを作りました`);
    setStatus(`簡易グレーディングで ${res.copies.map(c => `${c.name}（横×${c.sx.toFixed(3)}・縦×${c.sy.toFixed(3)}）`).join('、')} を作りました。基点は${mark ? '基準点マーク' : '指定した隅'}です。`);
  }

  /* ----- 実寸分割印刷 ----- */
  function onTilePrintClick() {
    const target = strVal('nx2-tile-target', 'sel');
    let ents = target === 'sel' ? selectedEntities() : (window.CADState.entities || []);
    if (target === 'sel' && ents.length === 0) {
      ents = window.CADState.entities || [];
    }
    if (!ents || ents.length === 0) { toast('印刷する図形がありません'); return; }
    const res = buildTilePrintHtml(ents, window.CADState.layers, {
      orient: strVal('nx2-tile-orient', 'portrait'),
      overlap: numVal('nx2-tile-overlap', 10)
    });
    if (!res.ok) { window.alert('分割印刷ページを作れませんでした：' + res.error); return; }
    const win = window.open('', '_blank');
    if (win) {
      win.document.open();
      win.document.write(res.html);
      win.document.close();
      setStatus(`実寸分割印刷ページを別窓で開きました（全${res.tiles.tiles.length}ページ）。印刷時は拡大縮小「なし（100％）」にしてください。`);
    } else {
      downloadText(res.html, 'selene_2d_tile_print.html', 'text/html');
      setStatus('ポップアップが開けなかったため、印刷用HTMLファイルをダウンロードしました。ブラウザで開いて印刷してください。');
    }
  }

  /* ----- 生地レイアウト ----- */
  function fabricWidthVal() {
    const free = document.getElementById('nx2-fab-width-free');
    if (free && free.value !== '' && Number(free.value) > 0) return Number(free.value) * 10;
    return Number(strVal('nx2-fab-width', '1100')) || 1100;
  }
  function onFabricPlaceClick() {
    fabricArm = true;
    setStatus('生地：左下の角にする場所をクリックしてください（Escで中止）。');
  }
  function placeFabricAt(w) {
    const st = window.CADState;
    const old = (st.entities || []).filter(e => isFabricEnt(e)).map(e => e.id);
    const res = makeFabricBand({ x: Math.round(w.x), y: Math.round(w.y) }, fabricWidthVal(), 2000);
    if (!res.ok) { toast(res.error); return; }
    window.saveHistory();
    if (old.length) st.entities = st.entities.filter(e => !old.includes(e.id));
    res.entities.forEach(e => st.entities.push(e));
    if (window.__syncSheet) window.__syncSheet();
    redraw();
    setStatus('生地を置きました。パーツを選んで「パーツを並べる」を押すか、「用尺を計算」で必要な長さが分かります。');
    toast('生地を置きました');
  }
  function onPackClick() {
    const band = findBand();
    if (!band) { toast('先に「生地を置く」で生地を表示してください'); return; }
    const st = window.CADState;
    let pool = selectedEntities().filter(e => !isFabricEnt(e));
    if (pool.length === 0) pool = (st.entities || []).filter(e => !isFabricEnt(e));
    const parts = groupParts(pool);
    if (parts.length === 0) { toast('並べるパーツがありません'); return; }
    const res = packParts(parts, { x: band.x, y: band.y, width: band.fabricWidth || band.h }, { gap: numVal('nx2-fab-gap', 10) });
    if (res.placements.length === 0) {
      window.alert('生地幅に入るパーツがありませんでした');
      return;
    }
    window.saveHistory();
    const byId = new Map();
    res.placements.forEach(p => p.entities.forEach(e => byId.set(e.id, e)));
    st.entities = st.entities.map(e => byId.get(e.id) || e);
    const bandNow = findBand();
    if (bandNow && res.totalLength > 0) bandNow.w = Math.max(100, Math.ceil(res.totalLength));
    if (window.__syncSheet) window.__syncSheet();
    redraw();
    const msg = `パーツ${res.placements.length}個を生地に並べました。用尺は約 ${Math.ceil(res.totalLength)}mm です。` +
      (res.unplaced.length ? ` 生地幅に入らなかったパーツが${res.unplaced.length}個あります。` : '');
    setStatus(msg);
    toast('パーツを生地に並べました');
  }
  function onRotateClick() {
    const sel = selectedEntities();
    if (sel.length === 0) { toast('先に回転したいパーツの図形を選択してください'); return; }
    const B = bboxOfEntities(sel);
    if (!B || !window.CADGeom) return;
    const cx = (B.minX + B.maxX) / 2, cy = (B.minY + B.maxY) / 2;
    window.saveHistory();
    const st = window.CADState;
    const ids = new Set(sel.map(e => e.id));
    st.entities = st.entities.map(e => ids.has(e.id)
      ? window.CADGeom.transformEntity(e, (x, y) => ({ x: cx - (y - cy), y: cy + (x - cx) }))
      : e);
    if (window.__syncSheet) window.__syncSheet();
    redraw();
    setStatus('選択したパーツを90°回転しました。');
  }
  function onYosunClick() {
    const band = findBand();
    if (!band) { toast('先に「生地を置く」で生地を表示してください'); return; }
    const st = window.CADState;
    const res = computeYosun(st.entities || [], band);
    if (!res.ok) { toast(res.error); return; }
    if (res.inside > 0) {
      band.w = Math.max(100, Math.ceil(res.yosun));
      if (window.__syncSheet) window.__syncSheet();
      redraw();
    }
    const cm = (res.yosun / 10).toFixed(1);
    setStatus(res.inside > 0
      ? `用尺は約 ${Math.ceil(res.yosun)}mm（${cm}cm）です。生地の中のパーツ${res.inside}個で計算しました。` +
        (res.outside ? ` 生地の幅からはみ出しているパーツが${res.outside}個あります（用尺に入っていません）。` : '')
      : '生地の幅の中に入っているパーツがありません。');
  }

  /* ----- レーザーカッター出力 ----- */
  function laserPool() {
    const sel = selectedEntities();
    return sel.length ? sel : (window.CADState.entities || []);
  }
  function onLaserSvgClick() {
    const chk = document.getElementById('nx2-laser-seam');
    const res = buildLaserSvg(laserPool(), { includeSeam: !!(chk && chk.checked) });
    if (!res.ok) { window.alert('SVGを書き出せませんでした：' + res.error); return; }
    downloadText(res.svg, 'selene_2d_cut.svg', 'image/svg+xml');
    setStatus(`レーザーカッター用SVGを書き出しました（${res.count}図形・実寸mm）。`);
  }
  function onLaserDxfClick() {
    const chk = document.getElementById('nx2-laser-seam');
    const res = buildLaserDxf(laserPool(), { includeSeam: !!(chk && chk.checked) });
    if (!res.ok) { window.alert('DXFを書き出せませんでした：' + res.error); return; }
    downloadText(res.dxf, 'selene_2d_cut.dxf', 'application/dxf');
    setStatus(`レーザーカッター用DXFを書き出しました（${res.count}図形・実寸mm）。`);
  }

  function initUI() {
    const bind = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', fn);
    };
    bind('nx2-grade-btn', onGradeClick);
    bind('nx2-tile-btn', onTilePrintClick);
    bind('nx2-fab-place-btn', onFabricPlaceClick);
    bind('nx2-fab-pack-btn', onPackClick);
    bind('nx2-fab-rot-btn', onRotateClick);
    bind('nx2-fab-yosun-btn', onYosunClick);
    bind('nx2-laser-svg-btn', onLaserSvgClick);
    bind('nx2-laser-dxf-btn', onLaserDxfClick);

    window.addEventListener('pointerdown', e => {
      if (!fabricArm) return;
      if (e.button !== 0) return;
      const canvas = document.getElementById('cadCanvas');
      if (!canvas || e.target !== canvas) return;
      const rect = canvas.getBoundingClientRect();
      const w = window.CADGeom.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
      e.preventDefault();
      e.stopPropagation();
      fabricArm = false;
      placeFabricAt(w);
    }, true);

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') fabricArm = false;
    });
  }

  if (typeof document !== 'undefined' && document.getElementById) {
    initUI();
  }

  return {
    FABRIC_LAYER_DEF, PRINT_MARGIN,
    scaleEntity, translateEntity, gradeEntities,
    computeTiles, buildTilePrintHtml, entityToSvg,
    makeFabricBand, groupParts, packParts, computeYosun, isFabricEnt,
    laserTargets, buildLaserSvg, buildLaserDxf,
    ensureLayers, bboxOfEntities
  };
})();
