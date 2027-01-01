/* ============================================================
   SELENE 2D CAD 型紙（縫製）機能セット Ver.20261205.2.33
   ------------------------------------------------------------
   洋服の型紙づくりに使う道具をまとめた追加モジュール。
   ・縫い代：選択した閉じた図形（閉ポリライン／矩形／円／
     閉スプライン／楕円）から、指定幅で外側・内側へ広げた
     輪郭を新レイヤー「縫い代」に生成する。
   ・縫い線（仕上がり線）：元の輪郭を裁断線として、その
     内側に縫い代幅だけオフセットした線を、別レイヤー
     「縫い線」に破線で生成する。縫い代と同時にも単独でも
     作れる。
   ・点（マーカー）：裁布の上に十字の点を置く。役割
     （基準点／合い印／ボタン位置／ポケット位置／ダーツ点
     ／その他）を種別情報として持ち、任意で名前ラベルも
     付けられる。点は通常の点図形なので、スナップや寸法
     の基点としてそのまま使える。
   ・ノッチ（合い印）：輪郭上のクリック点に小さな印を付ける。
   ・ダーツ：輪郭上のクリック点に、幅と長さを指定した
     三角形の摘み（ダーツ）の線を入れる。
   ・布目線：2点指定で両端矢印の線＋「布目」文字を置く。
   ・「わ」記号：2点指定で中心線＋「わ」文字を置く。
   ・パーツ名ラベル：クリック点に「名前 ○枚」の文字を置く。
   生成した図形はすべて通常図形として編集・印刷・保存できる。
   記号として生成した図形には種別情報（kind プロパティ）を
   持たせてある。縫い代は 'seamallowance'、縫い線は
   'stitchline'、ノッチは 'notch'、ダーツは 'dart'、
   布目線は 'grainline'、「わ」は 'fold'、パーツ名は
   'partlabel'、点は 'markpoint'（役割は pointRole に
   base/match/button/pocket/dart/other のコードで持つ）。
   複数図形で1つの記号になるものは
   symbolId で部品をひも付け、role で役割（legs/center/
   line/arrow/label）を区別する。これらは図面JSONにそのまま
   保存・復元され、将来 SELENE 3D のバーチャルフィッティング
   で記号の種類を判別するために使う。
   ============================================================ */
window.CADPattern = (() => {
  'use strict';

  const SEAM_LAYER_DEF = { id: 'seam', name: '縫い代', color: '#e879f9', visible: true, locked: false, frozen: false, lineWidth: 0.25 };
  const PATTERN_LAYER_DEF = { id: 'pattern', name: '型紙記号', color: '#a78bfa', visible: true, locked: false, frozen: false, lineWidth: 0.25 };
  const STITCH_LAYER_DEF = { id: 'stitch', name: '縫い線', color: '#fb923c', visible: true, locked: false, frozen: false, lineWidth: 0.18 };
  const MITER_LIMIT = 4;      // マイター長の上限（幅の何倍まで許すか）
  const EPS = 1e-9;

  function uid() {
    if (typeof window.uid === 'function') return window.uid();
    return 'ent_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 6);
  }

  /* ---------- ベクトル小物 ---------- */
  const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
  const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
  const mul = (a, k) => ({ x: a.x * k, y: a.y * k });
  const dot = (a, b) => a.x * b.x + a.y * b.y;
  const cross = (a, b) => a.x * b.y - a.y * b.x;
  const vlen = a => Math.hypot(a.x, a.y);
  const unit = a => { const l = vlen(a) || 1; return { x: a.x / l, y: a.y / l }; };

  function signedArea(pts) {
    let a = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      a += p.x * q.y - q.x * p.y;
    }
    return a / 2;
  }

  function cleanPoints(pts) {
    const out = [];
    (pts || []).forEach(p => {
      if (!p || typeof p.x !== 'number' || typeof p.y !== 'number') return;
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return;
      const last = out[out.length - 1];
      if (last && Math.hypot(p.x - last.x, p.y - last.y) < 1e-7) return;
      out.push({ x: p.x, y: p.y });
    });
    if (out.length > 1) {
      const f = out[0], l = out[out.length - 1];
      if (Math.hypot(f.x - l.x, f.y - l.y) < 1e-7) out.pop();
    }
    return out;
  }

  function pointInPolygon(pt, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const a = pts[i], b = pts[j];
      if ((a.y > pt.y) !== (b.y > pt.y)) {
        const xInt = a.x + (pt.y - a.y) * (b.x - a.x) / (b.y - a.y);
        if (pt.x < xInt) inside = !inside;
      }
    }
    return inside;
  }

  function pointOnSegment(pt, a, b) {
    if (Math.abs(cross(sub(b, a), sub(pt, a))) > 1e-7) return false;
    return dot(sub(pt, a), sub(pt, b)) <= 1e-7;
  }

  function segSegTouchOrCross(p1, p2, p3, p4) {
    const d1 = cross(sub(p4, p3), sub(p1, p3));
    const d2 = cross(sub(p4, p3), sub(p2, p3));
    const d3 = cross(sub(p2, p1), sub(p3, p1));
    const d4 = cross(sub(p2, p1), sub(p4, p1));
    const s = v => (v > EPS ? 1 : (v < -EPS ? -1 : 0));
    const s1 = s(d1), s2 = s(d2), s3 = s(d3), s4 = s(d4);
    if (s1 * s2 < 0 && s3 * s4 < 0) return true;
    if (s1 === 0 && pointOnSegment(p1, p3, p4)) return true;
    if (s2 === 0 && pointOnSegment(p2, p3, p4)) return true;
    if (s3 === 0 && pointOnSegment(p3, p1, p2)) return true;
    if (s4 === 0 && pointOnSegment(p4, p1, p2)) return true;
    return false;
  }

  function selfIntersects(pts) {
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const a1 = pts[i], a2 = pts[(i + 1) % n];
      for (let j = i + 1; j < n; j++) {
        if (j === i + 1) continue;                    // 隣り合う辺は対象外
        if (i === 0 && j === n - 1) continue;         // 閉じ目の隣接も対象外
        if (segSegTouchOrCross(a1, a2, pts[j], pts[(j + 1) % n])) return true;
      }
    }
    return false;
  }

  function pointSegDist(pt, a, b) {
    const e = sub(b, a);
    const L2 = dot(e, e);
    let t = L2 > 0 ? dot(sub(pt, a), e) / L2 : 0;
    t = Math.max(0, Math.min(1, t));
    return vlen(sub(pt, { x: a.x + e.x * t, y: a.y + e.y * t }));
  }

  function distToBoundary(pt, pts) {
    let m = Infinity;
    for (let i = 0; i < pts.length; i++) {
      m = Math.min(m, pointSegDist(pt, pts[i], pts[(i + 1) % pts.length]));
    }
    return m;
  }

  function lineIntersect(p, dirP, q, dirQ) {
    const den = cross(dirP, dirQ);
    if (Math.abs(den) < 1e-12) return null;
    const t = cross(sub(q, p), dirQ) / den;
    return { x: p.x + dirP.x * t, y: p.y + dirP.y * t };
  }

  /* ============================================================
     ポリゴンのオフセット（縫い代の中核）
     d > 0 ＝ 外側、d < 0 ＝ 内側。corner は 'round' | 'miter'。
     ============================================================ */
  function offsetPolygon(rawPts, d, corner) {
    let pts = cleanPoints(rawPts);
    if (pts.length < 3) return { ok: false, error: '輪郭の点が不足しています' };
    if (!d || !Number.isFinite(d)) return { ok: false, error: '幅が0です' };
    const area0 = signedArea(pts);
    if (Math.abs(area0) < EPS) return { ok: false, error: '面積のない輪郭です' };
    if (area0 < 0) pts = pts.slice().reverse();   // 反時計回りにそろえる
    const n = pts.length;
    const dirs = [], norms = [];
    for (let i = 0; i < n; i++) {
      const e = sub(pts[(i + 1) % n], pts[i]);
      const L = vlen(e) || 1;
      const u = { x: e.x / L, y: e.y / L };
      dirs.push(u);
      norms.push({ x: u.y, y: -u.x });            // CCW輪郭の外向き法線
    }
    const out = [];
    for (let i = 0; i < n; i++) {
      const v = pts[i];
      const ip = (i - 1 + n) % n;
      const a = add(v, mul(norms[ip], d));        // 前の辺のオフセット終端
      const b = add(v, mul(norms[i], d));         // 次の辺のオフセット始端
      const cr = cross(dirs[ip], dirs[i]);
      if (Math.abs(cr) < 1e-9) { out.push(a); continue; }
      if (d * cr > 0) {
        /* オフセット辺どうしが離れる角 → 結合（丸み／マイター） */
        if (corner === 'round') {
          out.push(a);
          const a0 = Math.atan2(a.y - v.y, a.x - v.x);
          const a1 = Math.atan2(b.y - v.y, b.x - v.x);
          let da = a1 - a0;
          while (da <= -Math.PI) da += 2 * Math.PI;
          while (da > Math.PI) da -= 2 * Math.PI;
          if ((da > 0) !== (cr > 0) && Math.abs(da) > 1e-9) da += (da > 0 ? -2 * Math.PI : 2 * Math.PI);
          const steps = Math.min(24, Math.max(1, Math.ceil(Math.abs(da) / (Math.PI / 12))));
          for (let k = 1; k < steps; k++) {
            const t = a0 + da * k / steps;
            out.push({ x: v.x + Math.cos(t) * Math.abs(d), y: v.y + Math.sin(t) * Math.abs(d) });
          }
          out.push(b);
        } else {
          const m = lineIntersect(a, dirs[ip], b, dirs[i]);
          if (m && vlen(sub(m, v)) <= MITER_LIMIT * Math.abs(d)) out.push(m);
          else { out.push(a); out.push(b); }      // 鋭角すぎる場合はベベルに落とす
        }
      } else {
        /* オフセット辺どうしが交わる角 → 交点で切り取る */
        const m = lineIntersect(a, dirs[ip], b, dirs[i]);
        out.push(m || a);
      }
    }
    const res = cleanPoints(out);
    if (res.length < 3) return { ok: false, error: 'オフセットの結果が潰れてしまいました（幅が大きすぎます）' };
    if (signedArea(res) <= EPS) return { ok: false, error: 'オフセットの結果が反転しました（幅が大きすぎます）' };
    if (selfIntersects(res)) return { ok: false, error: 'オフセットの結果が交差しました（幅が大きすぎます）' };
    /* 距離の検証：結果の頂点は、元の輪郭から幅以上離れて
       いなければならない。内側に取りすぎると交点同士で
       裏返った小さい輪郭ができるが、面積や自己交差では検出
       できないため、この距離チェックで弾く。
       （辺の中点は見ない：丸み角の弦は幾何的にわずかに
       内側へ沈むので、中点まで見ると正常な結果を弾く） */
    const dtol = Math.abs(d) - 1e-6;
    for (let i = 0; i < res.length; i++) {
      if (distToBoundary(res[i], pts) < dtol) {
        return { ok: false, error: '幅が大きすぎて輪郭が潰れます（幅を小さくしてください）' };
      }
    }
    if (d > 0 && !pointInPolygon(pts[0], res)) {
      return { ok: false, error: 'オフセットの結果が元の輪郭を含みませんでした' };
    }
    if (d < 0 && !pointInPolygon(res[0], pts)) {
      /* 先頭点が元輪郭の外（＝結果が崩れている）なら作らない */
      let onEdge = false;
      for (let i = 0; i < pts.length; i++) {
        if (pointOnSegment(res[0], pts[i], pts[(i + 1) % pts.length])) { onEdge = true; break; }
      }
      if (!onEdge) return { ok: false, error: '内側オフセットが輪郭からはみ出しました（幅が大きすぎます）' };
    }
    return { ok: true, points: res };
  }

  /* ---------- 図形 → 輪郭点列 ---------- */
  function outlinePointsOf(ent) {
    if (!ent) return null;
    if (ent.type === 'rect') {
      return [
        { x: ent.x, y: ent.y },
        { x: ent.x + ent.w, y: ent.y },
        { x: ent.x + ent.w, y: ent.y + ent.h },
        { x: ent.x, y: ent.y + ent.h }
      ];
    }
    if (ent.type === 'polyline' && ent.closed && ent.points && ent.points.length >= 3) {
      return ent.points.map(p => ({ x: p.x, y: p.y }));
    }
    if (ent.type === 'spline' && ent.closed && window.CADGeom) {
      const pts = window.CADGeom.getSplinePoints(ent);
      return pts && pts.length >= 3 ? pts : null;
    }
    if (ent.type === 'ellipse' && window.CADGeom) {
      return window.CADGeom.getEllipsePoints(ent, 72);
    }
    return null;
  }

  function isSeamTarget(ent) {
    return !!ent && (ent.type === 'circle' || outlinePointsOf(ent) !== null);
  }

  /* ---------- オフセット形状の生成（縫い代・縫い線の共通処理） ---------- */
  function offsetShape(ent, d, corner) {
    if (ent && ent.type === 'circle') {
      const nr = ent.r + d;
      if (nr < 0.5) return { ok: false, error: '内側の幅が円の半径以上です' };
      return { ok: true, geom: { type: 'circle', cx: ent.cx, cy: ent.cy, r: nr } };
    }
    const pts = outlinePointsOf(ent);
    if (!pts) return { ok: false, error: '対象外の図形です（閉じた図形を選んでください）' };
    const res = offsetPolygon(pts, d, corner);
    if (!res.ok) return res;
    return { ok: true, geom: { type: 'polyline', points: res.points, closed: true } };
  }

  /* ---------- 縫い代 ---------- */
  function makeSeamAllowance(ent, opts) {
    const o = opts || {};
    const width = Math.abs(Number(o.width) || 0);
    if (!(width > 0)) return { ok: false, error: '縫い代の幅を指定してください' };
    const d = (o.side === 'in' ? -1 : 1) * width;
    const corner = o.corner === 'miter' ? 'miter' : 'round';
    const sh = offsetShape(ent, d, corner);
    if (!sh.ok) return sh;
    const entity = Object.assign(
      { id: uid(), layerId: SEAM_LAYER_DEF.id, lineType: 'continuous', lineWidth: 0.25, kind: 'seamallowance', seamWidth: width, seamSide: o.side === 'in' ? 'in' : 'out' },
      sh.geom);
    return { ok: true, entity: entity };
  }

  /* ---------- 縫い線（仕上がり線） ----------
     元の輪郭を「裁断線」とみて、その内側に縫い代幅だけ
     オフセットした線を、別レイヤー「縫い線」に破線で作る。 */
  function makeStitchLine(ent, opts) {
    const o = opts || {};
    const width = Math.abs(Number(o.width) || 0);
    if (!(width > 0)) return { ok: false, error: '縫い代の幅を指定してください' };
    const corner = o.corner === 'miter' ? 'miter' : 'round';
    const sh = offsetShape(ent, -width, corner);
    if (!sh.ok) return sh;
    const entity = Object.assign(
      { id: uid(), layerId: STITCH_LAYER_DEF.id, lineType: 'dashed', lineWidth: 0.18, kind: 'stitchline', stitchWidth: width },
      sh.geom);
    return { ok: true, entity: entity };
  }

  /* ---------- 輪郭上の最近点と内向き法線 ---------- */
  function nearestOnOutline(ent, pt) {
    if (!ent || !pt) return null;
    if (ent.type === 'circle') {
      const c = { x: ent.cx, y: ent.cy };
      const v = sub(pt, c);
      const L = vlen(v);
      if (L < 1e-9) return null;
      const u = { x: v.x / L, y: v.y / L };
      return {
        foot: { x: c.x + u.x * ent.r, y: c.y + u.y * ent.r },
        tangent: { x: -u.y, y: u.x },
        dist: Math.abs(L - ent.r)
      };
    }
    if (!window.CADGeom) return null;
    const segs = window.CADGeom.getEntitySegments(ent);
    let best = null;
    for (const sg of segs) {
      const a = sg[0], b = sg[1];
      const e = sub(b, a);
      const L2 = dot(e, e);
      let t = L2 > 0 ? dot(sub(pt, a), e) / L2 : 0;
      t = Math.max(0, Math.min(1, t));
      const foot = { x: a.x + e.x * t, y: a.y + e.y * t };
      const dist = vlen(sub(pt, foot));
      if (!best || dist < best.dist) {
        best = { foot: foot, tangent: unit(e), dist: dist };
      }
    }
    return best;
  }

  function inwardNormal(ent, foot, tangent) {
    const n1 = { x: -tangent.y, y: tangent.x };
    const n2 = { x: tangent.y, y: -tangent.x };
    if (!ent) return n1;
    if (ent.type === 'circle') {
      return dot(n1, sub({ x: ent.cx, y: ent.cy }, foot)) >= 0 ? n1 : n2;
    }
    if (ent.type === 'ellipse') {
      return dot(n1, sub({ x: ent.cx, y: ent.cy }, foot)) >= 0 ? n1 : n2;
    }
    const pts = outlinePointsOf(ent);
    if (pts && pts.length >= 3) {
      const probe = 1.0;
      const in1 = pointInPolygon(add(foot, mul(n1, probe)), pts);
      const in2 = pointInPolygon(add(foot, mul(n2, probe)), pts);
      if (in1 !== in2) return in1 ? n1 : n2;
      let cx = 0, cy = 0;
      pts.forEach(p => { cx += p.x; cy += p.y; });
      const cen = { x: cx / pts.length, y: cy / pts.length };
      return dot(n1, sub(cen, foot)) >= 0 ? n1 : n2;
    }
    return n1;
  }

  /* ---------- ノッチ（合い印） ---------- */
  function makeNotch(ent, clickPt, opts) {
    const o = opts || {};
    const size = Math.abs(Number(o.size) || 5) || 5;
    const hit = nearestOnOutline(ent, clickPt);
    if (!hit) return { ok: false, error: '輪郭の近くを指定してください' };
    const n = inwardNormal(ent, hit.foot, hit.tangent);
    const f = hit.foot, t = hit.tangent;
    if (o.style === 'tri') {
      const p1 = add(f, mul(t, -size / 2));
      const p2 = add(f, mul(t, size / 2));
      const apex = add(f, mul(n, size));
      return {
        ok: true, foot: f, dist: hit.dist,
        entities: [{ id: uid(), type: 'polyline', layerId: PATTERN_LAYER_DEF.id, points: [p1, p2, apex], closed: true, lineType: 'continuous', lineWidth: 0.25, kind: 'notch', symbolId: uid(), notchStyle: 'tri', notchSize: size }]
      };
    }
    const a = add(f, mul(n, -size / 2));
    const b = add(f, mul(n, size / 2));
    return {
      ok: true, foot: f, dist: hit.dist,
      entities: [{ id: uid(), type: 'line', layerId: PATTERN_LAYER_DEF.id, x1: a.x, y1: a.y, x2: b.x, y2: b.y, lineType: 'continuous', lineWidth: 0.25, kind: 'notch', symbolId: uid(), notchStyle: 'line', notchSize: size }]
    };
  }

  /* ---------- ダーツ ---------- */
  function makeDart(ent, clickPt, opts) {
    const o = opts || {};
    const width = Math.abs(Number(o.width) || 0);
    const length = Math.abs(Number(o.length) || 0);
    if (!(width > 0) || !(length > 0)) return { ok: false, error: 'ダーツの幅と長さを指定してください' };
    const hit = nearestOnOutline(ent, clickPt);
    if (!hit) return { ok: false, error: '輪郭の近くを指定してください' };
    const n = inwardNormal(ent, hit.foot, hit.tangent);
    const f = hit.foot, t = hit.tangent;
    const base1 = add(f, mul(t, -width / 2));
    const base2 = add(f, mul(t, width / 2));
    const apex = add(f, mul(n, length));
    const sid = uid();
    return {
      ok: true, foot: f, dist: hit.dist,
      entities: [
        { id: uid(), type: 'polyline', layerId: PATTERN_LAYER_DEF.id, points: [base1, apex, base2], closed: false, lineType: 'continuous', lineWidth: 0.25, kind: 'dart', symbolId: sid, role: 'legs', dartWidth: width, dartLength: length },
        { id: uid(), type: 'line', layerId: PATTERN_LAYER_DEF.id, x1: f.x, y1: f.y, x2: apex.x, y2: apex.y, lineType: 'dashed', lineWidth: 0.18, kind: 'dart', symbolId: sid, role: 'center' }
      ]
    };
  }

  /* ---------- 布目線 ---------- */
  function arrowHeadEntities(tip, dir, sid) {
    const back = add(tip, mul(dir, -6));
    const perp = { x: -dir.y, y: dir.x };
    const s1 = add(back, mul(perp, 2.2));
    const s2 = add(back, mul(perp, -2.2));
    return [
      { id: uid(), type: 'line', layerId: PATTERN_LAYER_DEF.id, x1: tip.x, y1: tip.y, x2: s1.x, y2: s1.y, lineType: 'continuous', lineWidth: 0.25, kind: 'grainline', symbolId: sid, role: 'arrow' },
      { id: uid(), type: 'line', layerId: PATTERN_LAYER_DEF.id, x1: tip.x, y1: tip.y, x2: s2.x, y2: s2.y, lineType: 'continuous', lineWidth: 0.25, kind: 'grainline', symbolId: sid, role: 'arrow' }
    ];
  }

  function makeGrainLine(p1, p2, opts) {
    const o = opts || {};
    const h = Number(o.textHeight) || 5;
    if (vlen(sub(p2, p1)) < 1) return { ok: false, error: '布目線の長さが短すぎます' };
    const dir = unit(sub(p2, p1));
    const perp = { x: -dir.y, y: dir.x };
    const mid = add(mul(add(p1, p2), 0.5), mul(perp, h * 0.9));
    const sid = uid();
    const ents = [
      { id: uid(), type: 'line', layerId: PATTERN_LAYER_DEF.id, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, lineType: 'continuous', lineWidth: 0.25, kind: 'grainline', symbolId: sid, role: 'line' }
    ].concat(arrowHeadEntities(p2, dir, sid), arrowHeadEntities(p1, mul(dir, -1), sid));
    ents.push({ id: uid(), type: 'text', layerId: PATTERN_LAYER_DEF.id, x: mid.x, y: mid.y, text: '布目', height: h, kind: 'grainline', symbolId: sid, role: 'label' });
    return { ok: true, entities: ents };
  }

  /* ---------- 「わ」記号 ---------- */
  function makeFoldMark(p1, p2, opts) {
    const o = opts || {};
    const h = Number(o.textHeight) || 5;
    if (vlen(sub(p2, p1)) < 1) return { ok: false, error: '「わ」の線が短すぎます' };
    const dir = unit(sub(p2, p1));
    const perp = { x: -dir.y, y: dir.x };
    const mid = add(mul(add(p1, p2), 0.5), mul(perp, h * 0.9));
    const sid = uid();
    return {
      ok: true,
      entities: [
        { id: uid(), type: 'line', layerId: PATTERN_LAYER_DEF.id, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, lineType: 'center', lineWidth: 0.25, kind: 'fold', symbolId: sid, role: 'line' },
        { id: uid(), type: 'text', layerId: PATTERN_LAYER_DEF.id, x: mid.x, y: mid.y, text: 'わ', height: h, kind: 'fold', symbolId: sid, role: 'label' }
      ]
    };
  }

  /* ---------- パーツ名ラベル ---------- */
  function makePartLabel(pt, name, count, opts) {
    const o = opts || {};
    const h = Number(o.height) || 7;
    const nm = String(name == null ? '' : name).trim();
    if (!nm) return { ok: false, error: 'パーツ名を入力してください' };
    let cnt = Math.floor(Number(count) || 0);
    if (!(cnt >= 1)) cnt = 1;
    return {
      ok: true,
      entities: [{ id: uid(), type: 'text', layerId: PATTERN_LAYER_DEF.id, x: pt.x, y: pt.y, text: nm + ' ' + cnt + '枚', height: h, kind: 'partlabel', symbolId: uid(), partName: nm, cutCount: cnt }]
    };
  }

  /* ---------- 点（マーカー） ---------- */
  const POINT_ROLES = {
    base: '基準点', match: '合い印', button: 'ボタン位置',
    pocket: 'ポケット位置', dart: 'ダーツ点', other: 'その他'
  };

  function makeMarkPoint(pt, role, name, opts) {
    const o = opts || {};
    const h = Number(o.height) || 5;
    const r = POINT_ROLES[role] ? role : 'other';
    const sid = uid();
    const ents = [{
      id: uid(), type: 'point', layerId: PATTERN_LAYER_DEF.id, x: pt.x, y: pt.y,
      kind: 'markpoint', symbolId: sid, pointRole: r, pointRoleLabel: POINT_ROLES[r]
    }];
    const nm = String(name == null ? '' : name).trim();
    if (nm) {
      ents.push({
        id: uid(), type: 'text', layerId: PATTERN_LAYER_DEF.id, x: pt.x + 3, y: pt.y + 3,
        text: nm, height: h, kind: 'markpoint', symbolId: sid, role: 'label'
      });
    }
    return { ok: true, entities: ents };
  }

  /* ---------- レイヤー ---------- */
  function ensureLayers() {
    const st = window.CADState;
    if (!st || !Array.isArray(st.layers)) return;
    [SEAM_LAYER_DEF, PATTERN_LAYER_DEF, STITCH_LAYER_DEF].forEach(def => {
      if (!st.layers.some(l => l.id === def.id)) st.layers.push(Object.assign({}, def));
    });
  }

  /* ============================================================
     以下 UI（ブラウザ環境でのみ動く）
     ============================================================ */
  let arm = null;   // { mode:'notch'|'dart'|'grain'|'fold'|'label', step, p1 }

  function toast(msg) {
    const el = document.getElementById('toastBanner');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(() => { el.style.display = 'none'; }, 2400);
  }

  function setStatus(msg) {
    const st = document.getElementById('nx2-pattern-status');
    if (st) st.textContent = msg;
  }

  function redraw() {
    const canvas = document.getElementById('cadCanvas');
    if (canvas && window.CADRenderer) {
      const ctx = canvas.getContext('2d');
      if (ctx) window.CADRenderer.render(canvas, ctx);
    }
  }

  function commitEntities(list, message) {
    if (!list || list.length === 0) return;
    ensureLayers();
    window.saveHistory();
    list.forEach(e => window.CADState.entities.push(e));
    if (window.__syncSheet) window.__syncSheet();
    window.CADState.selectedIds = new Set(list.map(e => e.id));
    redraw();
    if (message) toast(message);
  }

  function numVal(id, def) {
    const el = document.getElementById(id);
    const v = el ? Number(el.value) : NaN;
    return Number.isFinite(v) && v !== 0 ? v : def;
  }
  function selVal(id, def) {
    const el = document.getElementById(id);
    return el && el.value ? el.value : def;
  }

  /* ----- 縫い代・縫い線ボタン ----- */
  function selectedOutlines() {
    const st = window.CADState;
    return (st.entities || []).filter(e => st.selectedIds && st.selectedIds.has(e.id));
  }

  function onSeamClick() {
    const sel = selectedOutlines();
    if (sel.length === 0) { toast('先に閉じた図形（型紙の輪郭）を選択してください'); return; }
    const opts = {
      width: Math.abs(numVal('nx2-seam-width', 10)),
      side: selVal('nx2-seam-side', 'out'),
      corner: selVal('nx2-seam-corner', 'round')
    };
    const chk = document.getElementById('nx2-seam-stitch');
    const withStitch = !!(chk && chk.checked);
    const made = [];
    const errors = [];
    let seamCount = 0, stitchCount = 0, stitchErrors = 0;
    sel.forEach(ent => {
      const res = makeSeamAllowance(ent, opts);
      if (res.ok) { made.push(res.entity); seamCount++; }
      else errors.push(res.error);
      if (withStitch) {
        const rs = makeStitchLine(ent, opts);
        if (rs.ok) { made.push(rs.entity); stitchCount++; }
        else stitchErrors++;
      }
    });
    if (made.length > 0) {
      commitEntities(made, withStitch && stitchCount > 0
        ? `縫い代${seamCount}件・縫い線${stitchCount}件を作りました`
        : `縫い代を${seamCount}件作りました`);
      setStatus(`縫い代${seamCount}件` + (withStitch ? `・縫い線${stitchCount}件` : '') + 'を作りました。' +
        (errors.length ? ` 作れなかった図形が${errors.length}件あります：${errors[0]}` : '') +
        (stitchErrors ? ` 縫い線を作れなかった図形が${stitchErrors}件あります。` : ''));
    } else {
      window.alert('縫い代を作れませんでした：' + (errors[0] || '対象外の図形です'));
      setStatus('縫い代を作れませんでした：' + (errors[0] || ''));
    }
  }

  function onStitchClick() {
    const sel = selectedOutlines();
    if (sel.length === 0) { toast('先に閉じた図形（型紙の輪郭）を選択してください'); return; }
    const opts = {
      width: Math.abs(numVal('nx2-seam-width', 10)),
      corner: selVal('nx2-seam-corner', 'round')
    };
    const made = [];
    const errors = [];
    sel.forEach(ent => {
      const res = makeStitchLine(ent, opts);
      if (res.ok) made.push(res.entity);
      else errors.push(res.error);
    });
    if (made.length > 0) {
      commitEntities(made, `縫い線を${made.length}件作りました`);
      setStatus(`縫い線を${made.length}件作りました（レイヤー「縫い線」）。` +
        (errors.length ? ` 作れなかった図形が${errors.length}件あります：${errors[0]}` : ''));
    } else {
      window.alert('縫い線を作れませんでした：' + (errors[0] || '対象外の図形です'));
      setStatus('縫い線を作れませんでした：' + (errors[0] || ''));
    }
  }

  /* ----- 配置モード ----- */
  const ARM_HINTS = {
    notch: 'ノッチ：輪郭の上をクリックしてください（続けて付けられます。Escで終了）',
    dart: 'ダーツ：輪郭の上をクリックしてください（続けて入れられます。Escで終了）',
    grain: '布目線：始点をクリックしてください',
    fold: '「わ」：折り線の始点をクリックしてください',
    label: 'パーツ名：置く場所をクリックしてください',
    point: '点：置く場所をクリックしてください（続けて置けます。Escで終了）'
  };

  function setArm(mode) {
    arm = mode ? { mode: mode, step: 0, p1: null } : null;
    setStatus(mode ? ARM_HINTS[mode] : 'ボタンを選ぶと型紙の道具が使えます。');
  }

  function snapPoint(w) {
    if (window.CADGeom && window.CADGeom.computeSnap) {
      const s = window.CADGeom.computeSnap(w.x, w.y);
      return { x: s.x, y: s.y };
    }
    return { x: w.x, y: w.y };
  }

  function findOutlineAt(w) {
    const st = window.CADState;
    const scale = (st.view && st.view.scale) || 1;
    const tol = Math.max(6, 14 / scale);
    const pool = [];
    const sel = (st.entities || []).filter(e => st.selectedIds && st.selectedIds.has(e.id));
    sel.forEach(e => pool.push(e));
    (st.entities || []).forEach(e => { if (!st.selectedIds || !st.selectedIds.has(e.id)) pool.push(e); });
    let bestEnt = null, bestHit = null;
    for (const ent of pool) {
      if (ent.type === 'text' || ent.type === 'dim' || ent.type === 'leader' || ent.type === 'hatch') continue;
      const hit = nearestOnOutline(ent, w);
      if (hit && hit.dist <= tol && (!bestHit || hit.dist < bestHit.dist)) {
        bestEnt = ent; bestHit = hit;
      }
    }
    return bestEnt ? { ent: bestEnt, hit: bestHit } : null;
  }

  function handleArmClick(w) {
    if (!arm) return;
    const mode = arm.mode;
    if (mode === 'notch' || mode === 'dart') {
      const found = findOutlineAt(w);
      if (!found) { toast('輪郭の近くをクリックしてください'); return; }
      const res = mode === 'notch'
        ? makeNotch(found.ent, w, { size: Math.abs(numVal('nx2-notch-size', 5)), style: selVal('nx2-notch-style', 'line') })
        : makeDart(found.ent, w, { width: Math.abs(numVal('nx2-dart-width', 20)), length: Math.abs(numVal('nx2-dart-length', 100)) });
      if (res.ok) {
        commitEntities(res.entities, mode === 'notch' ? 'ノッチを付けました' : 'ダーツを入れました');
        setStatus(ARM_HINTS[mode]);
      } else {
        toast(res.error);
      }
      return;
    }
    if (mode === 'grain' || mode === 'fold') {
      const p = snapPoint(w);
      if (arm.step === 0) {
        arm.p1 = p; arm.step = 1;
        setStatus(mode === 'grain' ? '布目線：終点をクリックしてください' : '「わ」：折り線の終点をクリックしてください');
        return;
      }
      const res = mode === 'grain' ? makeGrainLine(arm.p1, p, {}) : makeFoldMark(arm.p1, p, {});
      if (res.ok) commitEntities(res.entities, mode === 'grain' ? '布目線を置きました' : '「わ」記号を置きました');
      else toast(res.error);
      setArm(null);
      return;
    }
    if (mode === 'label') {
      const nameEl = document.getElementById('nx2-label-name');
      const res = makePartLabel(snapPoint(w), nameEl ? nameEl.value : '', numVal('nx2-label-count', 1), {});
      if (res.ok) commitEntities(res.entities, 'パーツ名を置きました');
      else toast(res.error);
      setArm(null);
      return;
    }
    if (mode === 'point') {
      const roleEl = document.getElementById('nx2-point-role');
      const nameEl = document.getElementById('nx2-point-name');
      const res = makeMarkPoint(snapPoint(w), roleEl ? roleEl.value : 'base', nameEl ? nameEl.value : '', {});
      commitEntities(res.entities, '点を置きました');
      setStatus(ARM_HINTS.point);
    }
  }

  /* ジャンル折りたたみの開閉状態（セッション内で保持） */
  const genreState = {};

  function initUI() {
    const panel = document.getElementById('nx2-pattern-panel');
    const btn = document.getElementById('btnPattern');
    if (!panel || !btn) return;
    btn.addEventListener('click', () => {
      panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
    });
    const closeBtn = document.getElementById('nx2-pattern-close');
    if (closeBtn) closeBtn.addEventListener('click', () => { panel.style.display = 'none'; setArm(null); });
    const seamBtn = document.getElementById('nx2-seam-btn');
    if (seamBtn) seamBtn.addEventListener('click', onSeamClick);
    const stitchBtn = document.getElementById('nx2-stitch-btn');
    if (stitchBtn) stitchBtn.addEventListener('click', onStitchClick);
    const pointBtn = document.getElementById('nx2-point-btn');
    if (pointBtn) pointBtn.addEventListener('click', () => setArm('point'));
    const notchBtn = document.getElementById('nx2-notch-btn');
    if (notchBtn) notchBtn.addEventListener('click', () => setArm('notch'));
    const dartBtn = document.getElementById('nx2-dart-btn');
    if (dartBtn) dartBtn.addEventListener('click', () => setArm('dart'));
    const grainBtn = document.getElementById('nx2-grain-btn');
    if (grainBtn) grainBtn.addEventListener('click', () => setArm('grain'));
    const foldBtn = document.getElementById('nx2-fold-btn');
    if (foldBtn) foldBtn.addEventListener('click', () => setArm('fold'));
    const labelBtn = document.getElementById('nx2-label-btn');
    if (labelBtn) labelBtn.addEventListener('click', () => setArm('label'));

    /* 2.40：パネル内のジャンル分け折りたたみ。
       data-genre-target を持つ見出しボタンを押すと、対象の
       まとまりが開閉する。開閉状態はこの変数に覚えるので、
       パネルを閉じて開き直しても、そのまま保たれる。
       （2.42で、ネスティングと計測図形は型紙パネルから
       上部バーの専用パネルへ移ったので、このパネルの
       ジャンルは型紙づくり／裁断の2つだけになった） */
    panel.querySelectorAll('[data-genre-target]').forEach(head => {
      const body = document.getElementById(head.getAttribute('data-genre-target'));
      if (!body) return;
      const arrow = head.querySelector('.nx2-genre-arrow');
      genreState[body.id] = body.style.display !== 'none';
      if (arrow) arrow.textContent = genreState[body.id] ? '▼' : '▸';
      head.addEventListener('click', () => {
        genreState[body.id] = !genreState[body.id];
        body.style.display = genreState[body.id] ? 'block' : 'none';
        if (arrow) arrow.textContent = genreState[body.id] ? '▼' : '▸';
      });
    });

    window.addEventListener('pointerdown', e => {
      if (!arm) return;
      if (e.button !== 0) return;
      const canvas = document.getElementById('cadCanvas');
      if (!canvas || e.target !== canvas) return;
      const rect = canvas.getBoundingClientRect();
      const w = window.CADGeom.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
      e.preventDefault();
      e.stopPropagation();
      handleArmClick(w);
    }, true);

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && arm) setArm(null);
    });
  }

  if (typeof document !== 'undefined' && document.getElementById) {
    initUI();
  }

  return {
    SEAM_LAYER_DEF, PATTERN_LAYER_DEF, STITCH_LAYER_DEF,
    offsetPolygon, outlinePointsOf, isSeamTarget,
    makeSeamAllowance, makeStitchLine, nearestOnOutline, inwardNormal,
    makeNotch, makeDart, makeGrainLine, makeFoldMark, makePartLabel,
    makeMarkPoint, POINT_ROLES,
    ensureLayers, pointInPolygon, signedArea, selfIntersects
  };
})();
