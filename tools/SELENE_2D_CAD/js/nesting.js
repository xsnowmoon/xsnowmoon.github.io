/* ============================================================
   SELENE 2D CAD ネスティング Ver.20261205.2.43
   ------------------------------------------------------------
   材料（生地・シート・板材）の上に、大きさも形も違う
   パーツをすき間なく並べて歩留まりを上げる「ネスティング」
   （洋裁ではマーキングとも呼ばれる配置）の道具。
   2.42 からは、上部バーの「ネスティング」ボタンで開く
   専用パネルに移った（2.41 までは型紙パネルの中にあった）。
   材料の決め方は「定尺プリセット」「自由入力」の2方式で、
   既定は定尺プリセット。ロール材（巻物）の項目は廃止し、
   巻物は自由入力で幅（W）と高さ（H）を入れて扱う。
   2.43で、材料の寸法表記を「幅（W）×高さ（H）」に
   統一した（2D平面の一般的な横×縦の表記に合わせた）。
   配置エンジン自体は従来通りで、シート複数枚の配置と
   歩留まり計算を行う。
   ・パーツ検出：図面上の閉じた輪郭をパーツとして拾い、
     番号・名前（パーツ名ラベルがあればその名前）・
     必要枚数・方向（回転しない／90度のみ／自由）を
     パーツごとに設定できる。
   ・実形状ネスティング：パーツを外接矩形ではなく実際の
     輪郭（多角形）として、間隔と余白を守って左下から
     詰めて配置する。凹んだ部分への食い込み配置にも
     対応する。穴（輪郭の内側に閉じた小さな輪郭がある
     場合）は、その内側にも小さいパーツを置ける。
   ・材料は定尺シート（複数枚に分かれる）として扱い、
     歩留まり（使用率）を出す。配置エンジン（nestParts）
     にはロール材（幅だけ決めて長さを伸ばす）モードも
     残っているが、画面の材料指定からは 2.42 で外した。
   ・結果は専用レイヤー「ネスティング」に描くほか、
     シート機能で「ネスティング配置図」のシートとしても
     出力できる（材料1枚につき1シート）。
   ・配置結果は SVG／DXF で書き出せる。これが
     カッティングプロッター対応の出力になる（実寸mm、
     輪郭のみ。プロッター付属ソフトで読み込む）。
   配置の探索は「大きいパーツから、左下に詰める」
   貪欲法で、業務用ネスティングソフトのような
   組み合わせ最適化（メタヒューリスティクス）はしない。
   曲線の輪郭は多角形に近似して扱う。
   生成図形の種別（kind）：材料枠は 'nestframe'、
   パーツ輪郭は 'nestpart'、穴の輪郭は 'nesthole'、
   番号ラベルは 'nestlabel'。配置情報として
   nestPartNo（パーツ番号）・nestAngle（回転角）・
   nestSheet（材料の何枚目か）を保持する。
   ============================================================ */
window.CADNesting = (() => {
  'use strict';

  const NEST_LAYER_DEF = { id: 'nesting', name: 'ネスティング', color: '#22d3ee', visible: true, locked: false, frozen: false, lineWidth: 0.25 };
  const NEST_KINDS = { nestframe: 1, nestpart: 1, nesthole: 1, nestlabel: 1 };

  function uid() {
    if (typeof window.uid === 'function') return window.uid();
    return 'ent_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 6);
  }
  const clone = o => JSON.parse(JSON.stringify(o));
  const R3 = n => Math.round(n * 1000) / 1000;

  /* ============================================================
     多角形の基本計算
     ============================================================ */
  function polyArea(pts) {
    let a = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      a += p.x * q.y - q.x * p.y;
    }
    return a / 2;
  }
  function polyBBox(pts) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    pts.forEach(p => {
      if (p.x < minX) minX = p.x; if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x; if (p.y > maxY) maxY = p.y;
    });
    return { minX: minX, minY: minY, maxX: maxX, maxY: maxY, w: maxX - minX, h: maxY - minY };
  }
  function polyCentroid(pts) {
    let a = 0, cx = 0, cy = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      const f = p.x * q.y - q.x * p.y;
      a += f; cx += (p.x + q.x) * f; cy += (p.y + q.y) * f;
    }
    a /= 2;
    if (Math.abs(a) < 1e-12) {
      const b = polyBBox(pts);
      return { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 };
    }
    return { x: cx / (6 * a), y: cy / (6 * a) };
  }
  function pointInPoly(pt, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const a = pts[i], b = pts[j];
      if ((a.y > pt.y) !== (b.y > pt.y)) {
        const x = a.x + (pt.y - a.y) * (b.x - a.x) / (b.y - a.y);
        if (pt.x < x) inside = !inside;
      }
    }
    return inside;
  }
  /* 輪郭を原点 (0,0) が最小隅になるよう平行移動した複製 */
  function normalizePoly(pts) {
    const b = polyBBox(pts);
    return {
      pts: pts.map(p => ({ x: R3(p.x - b.minX), y: R3(p.y - b.minY) })),
      w: b.w, h: b.h
    };
  }
  function rotatePoly(pts, deg) {
    const rad = deg * Math.PI / 180;
    const c = Math.cos(rad), s = Math.sin(rad);
    const rot = pts.map(p => ({ x: p.x * c - p.y * s, y: p.x * s + p.y * c }));
    return normalizePoly(rot);
  }

  /* ============================================================
     図形 → 輪郭（多角形）
     閉じた輪郭として扱える図形だけを対象にする。
     戻り値：点列（始点と同一点の終端は除く）または null
     ============================================================ */
  function cleanPts(pts) {
    if (!pts || pts.length < 3) return null;
    const out = pts.map(p => ({ x: p.x, y: p.y }));
    const f = out[0], l = out[out.length - 1];
    if (Math.abs(f.x - l.x) < 1e-9 && Math.abs(f.y - l.y) < 1e-9) out.pop();
    return out.length >= 3 ? out : null;
  }
  function outlineOfEntity(ent) {
    if (!ent) return null;
    switch (ent.type) {
      case 'rect':
        return [
          { x: ent.x, y: ent.y }, { x: ent.x + ent.w, y: ent.y },
          { x: ent.x + ent.w, y: ent.y + ent.h }, { x: ent.x, y: ent.y + ent.h }
        ];
      case 'circle': {
        const pts = [];
        for (let k = 0; k < 48; k++) {
          const a = (k / 48) * Math.PI * 2;
          pts.push({ x: ent.cx + ent.r * Math.cos(a), y: ent.cy + ent.r * Math.sin(a) });
        }
        return pts;
      }
      case 'ellipse':
        return window.CADGeom ? cleanPts(window.CADGeom.getEllipsePoints(ent, 48)) : null;
      case 'polyline':
        return ent.closed ? cleanPts(ent.points) : null;
      case 'spline':
        if (!ent.closed || !window.CADGeom) return null;
        return cleanPts(window.CADGeom.getSplinePoints(ent));
      case 'hatch': {
        if (ent.shape === 'circle') {
          const pts = [];
          for (let k = 0; k < 48; k++) {
            const a = (k / 48) * Math.PI * 2;
            pts.push({ x: ent.cx + ent.r * Math.cos(a), y: ent.cy + ent.r * Math.sin(a) });
          }
          return pts;
        }
        return cleanPts(ent.points);
      }
      default:
        return null;
    }
  }

  /* ============================================================
     パーツ検出
     図形群をパーツ（バウンディングボックスが重なる
     ひとかたまり）に分け、裁断線になる輪郭を選ぶ。
     ・縫い代（kind 'seamallowance'／レイヤー「縫い代」）が
       あればそれを裁断線にする。無ければ一番大きい輪郭。
     ・主輪郭の内側に完全に入る小さな閉輪郭（面積比0.6未満、
       縫い代・縫い線を除く）は「穴」として保持し、
       その内側にも小さいパーツを置けるようにする。
     ・名前は、輪郭の内側にあるパーツ名ラベル
       （kind 'partlabel' の partName）を優先する。
     ・布目線（kind 'grainline'）を持つパーツは、
       方向の初期値を「回転しない」にする。
     ============================================================ */
  function detectParts(entities) {
    if (!window.CADCutting) return { ok: false, error: '裁断モジュールが読み込まれていません', parts: [] };
    const pool = (entities || []).filter(e => e && !NEST_KINDS[e.kind] && e.layerId !== NEST_LAYER_DEF.id);
    const groups = window.CADCutting.groupParts(pool);
    const parts = [];
    groups.forEach((g, gi) => {
      const cands = [];
      g.entities.forEach(ent => {
        const pts = outlineOfEntity(ent);
        if (!pts) return;
        const area = Math.abs(polyArea(pts));
        if (area < 1e-6) return;
        cands.push({ ent: ent, pts: pts, area: area });
      });
      if (cands.length === 0) return;
      const isSeam = c => c.ent.kind === 'seamallowance' || c.ent.layerId === 'seam';
      const isStitch = c => c.ent.kind === 'stitchline' || c.ent.layerId === 'stitch';
      let main = cands.filter(isSeam)[0] || null;
      if (!main) main = cands.reduce((a, b) => (b.area > a.area ? b : a));
      const norm = normalizePoly(main.pts);
      /* 穴の座標を主輪郭の正規化座標系（最小隅が原点）へそろえる */
      const mb = polyBBox(main.pts);
      const holePolys = [];
      cands.forEach(c => {
        if (c === main || isSeam(c) || isStitch(c)) return;
        if (c.area >= main.area * 0.6) return;
        if (c.pts.every(p => pointInPoly(p, main.pts))) {
          holePolys.push(c.pts.map(p => ({ x: R3(p.x - mb.minX), y: R3(p.y - mb.minY) })));
        }
      });
      let name = '', cutCount = 1, label = null;
      g.entities.forEach(ent => {
        if (ent.kind === 'partlabel' && ent.partName) {
          if (pointInPoly({ x: ent.x, y: ent.y }, main.pts)) { label = ent; }
          else if (!label) label = ent;
        }
      });
      if (label) {
        name = String(label.partName);
        if (Number(label.cutCount) > 0) cutCount = Math.floor(Number(label.cutCount));
      }
      const hasGrain = g.entities.some(e => e.kind === 'grainline');
      parts.push({
        no: parts.length + 1,
        name: name || ('パーツ' + (parts.length + 1)),
        polygon: norm.pts,
        holes: holePolys,
        area: Math.abs(polyArea(norm.pts)),
        w: norm.w, h: norm.h,
        qty: cutCount,
        rotMode: hasGrain ? 'fixed' : 'rot90',
        hasGrain: hasGrain,
        sourceIds: g.entities.map(e => e.id)
      });
    });
    return { ok: true, parts: parts };
  }

  /* ============================================================
     ラスタマスク（輪郭の塗り＋間隔ぶんの膨張）
     輪郭を格子（セル）に落として「置ける／置けない」を
     高速に判定する。間隔は、各パーツを間隔の半分だけ
     膨らませることで確保する（チェビシェフ距離で近似。
     実際の間隔は指定値からセル1〜2個ぶん前後する）。
     ============================================================ */
  function buildMask(pts, holes, cell, gap) {
    const b = polyBBox(pts);
    const bw = Math.max(1, Math.ceil(b.w / cell - 1e-9));
    const bh = Math.max(1, Math.ceil(b.h / cell - 1e-9));
    /* 膨張ぶんのパディングを周囲に確保する。
       マスク内での輪郭原点の位置は (ox, oy) セルぶんずれる */
    const r = gap > 0 ? Math.max(0, Math.ceil(gap / 2 / cell - 1e-9)) : 0;
    const gw = bw + r * 2, gh = bh + r * 2;
    const grid = new Uint8Array(gw * gh);
    const rings = [pts].concat(holes || []);
    for (let j = 0; j < bh; j++) {
      const y = (j + 0.5) * cell;
      const xs = [];
      rings.forEach(ring => {
        for (let i = 0; i < ring.length; i++) {
          const p = ring[i], q = ring[(i + 1) % ring.length];
          if ((p.y <= y && q.y > y) || (q.y <= y && p.y > y)) {
            xs.push(p.x + (y - p.y) * (q.x - p.x) / (q.y - p.y));
          }
        }
      });
      xs.sort((a, z) => a - z);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        let i0 = Math.floor(xs[k] / cell) + r;
        let i1 = Math.ceil(xs[k + 1] / cell) - 1 + r;
        if (i0 < 0) i0 = 0;
        if (i1 > gw - 1) i1 = gw - 1;
        for (let i = i0; i <= i1; i++) grid[(j + r) * gw + i] = 1;
      }
    }
    const dil = r > 0 ? dilateGrid(grid, gw, gh, r) : grid;
    /* 行ごとの占有区間（ラン）に変換 */
    const rows = [];
    for (let j = 0; j < gh; j++) {
      const runs = [];
      let i = 0;
      while (i < gw) {
        if (dil[j * gw + i]) {
          let e = i;
          while (e + 1 < gw && dil[j * gw + e + 1]) e++;
          runs.push([i, e]);
          i = e + 1;
        } else i++;
      }
      rows.push(runs);
    }
    return { gw: gw, gh: gh, bw: bw, bh: bh, pad: r, rows: rows, cell: cell };
  }
  /* 半径 r セルの膨張（横→縦の順に、累積和で対称に広げる） */
  function dilateGrid(grid, gw, gh, r) {
    const tmp = new Uint8Array(gw * gh);
    const out = new Uint8Array(gw * gh);
    for (let j = 0; j < gh; j++) {
      const base = j * gw;
      const pre = new Int32Array(gw + 1);
      for (let i = 0; i < gw; i++) pre[i + 1] = pre[i] + grid[base + i];
      for (let i = 0; i < gw; i++) {
        const a = Math.max(0, i - r), b = Math.min(gw, i + r + 1);
        if (pre[b] - pre[a] > 0) tmp[base + i] = 1;
      }
    }
    for (let i = 0; i < gw; i++) {
      const pre = new Int32Array(gh + 1);
      for (let j = 0; j < gh; j++) pre[j + 1] = pre[j] + tmp[j * gw + i];
      for (let j = 0; j < gh; j++) {
        const a = Math.max(0, j - r), b = Math.min(gh, j + r + 1);
        if (pre[b] - pre[a] > 0) out[j * gw + i] = 1;
      }
    }
    return out;
  }

  /* ============================================================
     材料（ビン）：格子で占有を管理する
     原点は「余白の内側・左下」。ロール材は高さを伸ばせる。
     ============================================================ */
  function makeBin(widthMm, heightMm, cell, growable) {
    return {
      widthMm: widthMm, heightMm: heightMm, cell: cell, growable: !!growable,
      cols: Math.max(1, Math.floor(widthMm / cell)),
      rows: Math.max(1, Math.floor(heightMm / cell)),
      occ: null,
      placedRecs: [],
      init() { this.occ = new Uint8Array(this.cols * this.rows); },
      grow(newHeightMm) {
        const newRows = Math.max(this.rows + 1, Math.floor(newHeightMm / this.cell));
        const next = new Uint8Array(this.cols * newRows);
        next.set(this.occ.subarray(0, this.cols * this.rows));
        this.occ = next;
        this.rows = newRows;
        this.heightMm = newHeightMm;
      },
      /* (gx, gy) は輪郭の最小隅が来るセル位置。
         膨張ぶん（pad）は材料の端ではみ出してよい
         （余白の側に入るだけなので、輪郭自体は範囲内） */
      fits(mask, gx, gy) {
        if (gx < 0 || gy < 0 || gx + mask.bw > this.cols || gy + mask.bh > this.rows) return false;
        const r = mask.pad;
        for (let j = 0; j < mask.gh; j++) {
          const brow = gy - r + j;
          if (brow < 0 || brow >= this.rows) continue;
          const runs = mask.rows[j];
          const base = brow * this.cols - r + gx;
          for (let k = 0; k < runs.length; k++) {
            const i0 = Math.max(runs[k][0], r - gx);
            const i1 = Math.min(runs[k][1], r - gx + this.cols - 1);
            for (let i = i0; i <= i1; i++) {
              if (this.occ[base + i]) return false;
            }
          }
        }
        return true;
      },
      mark(mask, gx, gy) {
        const r = mask.pad;
        for (let j = 0; j < mask.gh; j++) {
          const brow = gy - r + j;
          if (brow < 0 || brow >= this.rows) continue;
          const runs = mask.rows[j];
          const base = brow * this.cols - r + gx;
          for (let k = 0; k < runs.length; k++) {
            const i0 = Math.max(runs[k][0], r - gx);
            const i1 = Math.min(runs[k][1], r - gx + this.cols - 1);
            for (let i = i0; i <= i1; i++) this.occ[base + i] = 1;
          }
        }
      },
      tryPlace(mask) {
        const cand = [[0, 0]];
        const seen = new Set(['0,0']);
        this.placedRecs.forEach(rc => {
          [[rc.gx + rc.gw, rc.gy], [rc.gx, rc.gy + rc.gh]].forEach(c => {
            const key = c[0] + ',' + c[1];
            if (!seen.has(key)) { seen.add(key); cand.push(c); }
          });
        });
        cand.sort((a, b) => (a[1] - b[1]) || (a[0] - b[0]));
        for (const c of cand) {
          if (this.fits(mask, c[0], c[1])) return { gx: c[0], gy: c[1] };
        }
        for (let gy = 0; gy + mask.bh <= this.rows; gy++) {
          for (let gx = 0; gx + mask.bw <= this.cols; gx++) {
            if (this.fits(mask, gx, gy)) return { gx: gx, gy: gy };
          }
        }
        return null;
      }
    };
  }

  /* ============================================================
     ネスティング本体
     parts: detectParts の parts（qty / rotMode を上書き可）
     opts: { gap, margin, mode:'sheet'|'roll',
             width, length（シート時の1枚の高さ）,
             cellSize, maxSheets }
     戻り値: { ok, error, sheets:[{index,width,height,
               utilization,placements}], unplaced, ... }
     配置（placement）は材料の左下を (0,0) とした実寸座標で、
     polygon / holes は配置後の実座標（点列）。
     ============================================================ */
  const ROT_ANGLES = {
    fixed: [0],
    rot90: [0, 90, 180, 270],
    free: [0, 15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 180, 195, 210, 225, 240, 255, 270, 285, 300, 315, 330, 345]
  };

  function nestParts(parts, opts) {
    const o = opts || {};
    const gap = Math.max(0, Number(o.gap) || 0);
    const margin = Math.max(0, Number(o.margin) || 0);
    const mode = o.mode === 'roll' ? 'roll' : 'sheet';
    const matW = Number(o.width);
    if (!parts || parts.length === 0) return { ok: false, error: 'パーツがありません' };
    if (!(matW > 0)) return { ok: false, error: '材料の幅（W）を指定してください' };
    const matL = mode === 'sheet' ? Number(o.length) : 0;
    if (mode === 'sheet' && !(matL > 0)) return { ok: false, error: '材料の高さ（H）を指定してください' };
    const usableW = matW - margin * 2;
    if (usableW <= 0) return { ok: false, error: '余白が材料の幅（W）に対して大きすぎます' };
    if (mode === 'sheet' && matL - margin * 2 <= 0) return { ok: false, error: '余白が材料の高さ（H）に対して大きすぎます' };
    const cell = Number(o.cellSize) > 0 ? Number(o.cellSize)
      : Math.min(5, Math.max(0.5, Math.min(matW, mode === 'sheet' ? matL : matW) / 500));
    const maxSheets = Math.max(1, Math.floor(Number(o.maxSheets) || 20));

    /* 回転バリエーション（マスク）をパーツごとに用意 */
    const variantsOf = parts.map(part => {
      const angles = ROT_ANGLES[part.rotMode] || ROT_ANGLES.rot90;
      return angles.map(deg => {
        const rp = rotatePoly(part.polygon, deg);
        const rh = (part.holes || []).map(h => rotatePolyRaw(h, deg, part.polygon));
        const mask = buildMask(rp.pts, rh, cell, gap);
        return { deg: deg, pts: rp.pts, holes: rh, w: rp.w, h: rp.h, mask: mask };
      });
    });

    /* 配置する実体の一覧（大きい順） */
    const instances = [];
    parts.forEach((part, pi) => {
      const qty = Math.max(0, Math.floor(Number(part.qty) || 0));
      for (let k = 0; k < qty; k++) instances.push({ pi: pi, part: part });
    });
    instances.sort((a, b) => (b.part.area - a.part.area) || (a.part.no - b.part.no));
    if (instances.length === 0) return { ok: false, error: '必要枚数がすべて0です' };
    if (instances.length > 2000) return { ok: false, error: 'パーツの総数が多すぎます（2000個まで）' };

    const bins = [];
    const newBin = () => {
      let h;
      if (mode === 'roll') {
        let maxH = 0;
        variantsOf.forEach(vs => vs.forEach(v => { maxH = Math.max(maxH, v.h); }));
        h = Math.max(100, maxH + margin * 2 + cell);
      } else h = matL;
      const bin = makeBin(usableW, h - margin * 2, cell, mode === 'roll');
      bin.init();
      bin.sheetHeightMm = h;
      bins.push(bin);
      return bin;
    };

    const placedCount = parts.map(() => 0);
    const sheetPlacements = [];
    instances.forEach(inst => {
      const variants = variantsOf[inst.pi];
      let done = false;
      for (let bi = 0; bi <= bins.length && !done; bi++) {
        let bin = bins[bi];
        if (!bin) {
          if (mode === 'roll' && bins.length >= 1) break;
          if (bins.length >= maxSheets) break;
          bin = newBin();
        }
        for (const v of variants) {
          let pos = bin.tryPlace(v.mask);
          if (!pos && bin.growable) {
            /* ロール：長さを伸ばして再挑戦（上限3万mm） */
            let guard = 0;
            while (!pos && bin.sheetHeightMm < 30000 && guard++ < 24) {
              const target = Math.min(30000, bin.sheetHeightMm * 2);
              bin.grow(target - margin * 2);
              bin.sheetHeightMm = target;
              pos = bin.tryPlace(v.mask);
            }
          }
          if (pos) {
            bin.mark(v.mask, pos.gx, pos.gy);
            bin.placedRecs.push({ gx: pos.gx, gy: pos.gy, gw: v.mask.bw, gh: v.mask.bh });
            const ox = margin + pos.gx * cell, oy = margin + pos.gy * cell;
            const place = {
              no: inst.part.no, name: inst.part.name, angle: v.deg,
              x: R3(ox), y: R3(oy),
              polygon: v.pts.map(p => ({ x: R3(p.x + ox), y: R3(p.y + oy) })),
              holes: v.holes.map(h => h.map(p => ({ x: R3(p.x + ox), y: R3(p.y + oy) }))),
              area: inst.part.area
            };
            if (!sheetPlacements[bi]) sheetPlacements[bi] = [];
            sheetPlacements[bi].push(place);
            placedCount[inst.pi]++;
            done = true;
            break;
          }
        }
      }
    });

    const sheets = bins.map((bin, i) => {
      const pls = sheetPlacements[i] || [];
      const usedArea = pls.reduce((s, p) => s + p.area, 0);
      let height = bin.sheetHeightMm;
      if (mode === 'roll') {
        let maxY = 0;
        pls.forEach(p => p.polygon.forEach(pt => { if (pt.y > maxY) maxY = pt.y; }));
        height = pls.length ? maxY + margin : 0;
      }
      return {
        index: i, width: matW, height: R3(height),
        utilization: height > 0 ? usedArea / (matW * height) : 0,
        usedArea: usedArea, placements: pls
      };
    }).filter(sh => sh.placements.length > 0);

    const unplaced = [];
    parts.forEach((part, pi) => {
      const missing = Math.max(0, Math.floor(Number(part.qty) || 0)) - placedCount[pi];
      if (missing > 0) unplaced.push({ no: part.no, name: part.name, missing: missing });
    });
    const totalArea = sheets.reduce((s, sh) => s + sh.usedArea, 0);
    const totalMat = sheets.reduce((s, sh) => s + sh.width * sh.height, 0);
    return {
      ok: true, mode: mode, gap: gap, margin: margin, cell: cell,
      width: matW, length: mode === 'sheet' ? matL : (sheets.length ? sheets[0].height : 0),
      sheets: sheets, unplaced: unplaced,
      placedCount: instances.length - unplaced.reduce((s, u) => s + u.missing, 0),
      requestedCount: instances.length,
      totalUtilization: totalMat > 0 ? totalArea / totalMat : 0
    };
  }
  /* 穴の回転：主輪郭と同じ回転＋正規化を、主輪郭の回転後の
     最小隅に合わせて適用する */
  function rotatePolyRaw(holePts, deg, mainPts) {
    const rad = deg * Math.PI / 180;
    const c = Math.cos(rad), s = Math.sin(rad);
    const rotMain = mainPts.map(p => ({ x: p.x * c - p.y * s, y: p.x * s + p.y * c }));
    const mb = polyBBox(rotMain);
    return holePts.map(p => {
      const rx = p.x * c - p.y * s, ry = p.x * s + p.y * c;
      return { x: R3(rx - mb.minX), y: R3(ry - mb.minY) };
    });
  }

  /* ============================================================
     結果 → 図形（レイヤー描画・シート共用）
     1枚の材料ぶんの図形を、材料の左下を (0,0) として作る。
     ============================================================ */
  function buildSheetEntities(sheet, opts) {
    const o = opts || {};
    const layerId = o.layerId || NEST_LAYER_DEF.id;
    const ents = [];
    ents.push({
      id: uid(), type: 'rect', layerId: layerId,
      x: 0, y: 0, w: sheet.width, h: sheet.height,
      lineType: 'continuous', lineWidth: 0.35,
      kind: 'nestframe', nestSheet: sheet.index
    });
    sheet.placements.forEach(pl => {
      ents.push({
        id: uid(), type: 'polyline', layerId: layerId, closed: true,
        points: pl.polygon.map(p => ({ x: p.x, y: p.y })),
        lineType: 'continuous', lineWidth: 0.25,
        kind: 'nestpart', nestPartNo: pl.no, nestAngle: pl.angle, nestSheet: sheet.index
      });
      (pl.holes || []).forEach(h => {
        ents.push({
          id: uid(), type: 'polyline', layerId: layerId, closed: true,
          points: h.map(p => ({ x: p.x, y: p.y })),
          lineType: 'continuous', lineWidth: 0.25,
          kind: 'nesthole', nestPartNo: pl.no, nestAngle: pl.angle, nestSheet: sheet.index
        });
      });
      const cen = polyCentroid(pl.polygon);
      const bb = polyBBox(pl.polygon);
      const lh = Math.min(12, Math.max(3.5, Math.min(bb.w, bb.h) * 0.22));
      ents.push({
        id: uid(), type: 'text', layerId: layerId,
        x: R3(cen.x - lh * 0.3), y: R3(cen.y - lh * 0.35), height: R3(lh),
        text: String(pl.no),
        kind: 'nestlabel', nestPartNo: pl.no, nestSheet: sheet.index
      });
    });
    return ents;
  }

  /* 結果全体（全材料）の図形。材料ごとに x 方向へ並べる */
  function buildResultEntities(result, opts) {
    const o = opts || {};
    const out = [];
    result.sheets.forEach((sh, i) => {
      const dx = (o.baseX || 0) + i * (result.width + (o.sheetGap != null ? o.sheetGap : 100));
      const dy = o.baseY || 0;
      buildSheetEntities(sh, o).forEach(e => {
        out.push(translateEntitySimple(e, dx, dy));
      });
    });
    return out;
  }

  /* シート機能用：材料1枚につき1シート分の
     { name, entities } を作る（シート内の座標は材料左下が原点） */
  function buildNestSheets(result) {
    return result.sheets.map((sh, i) => ({
      name: 'ネスティング配置図' + (i + 1),
      sheetIndex: i,
      entities: buildSheetEntities(sh, {})
    }));
  }

  /* プロッター出力用：フレームと番号ラベルを除いた輪郭のみ */
  function buildExportEntities(result) {
    return buildResultEntities(result, {}).filter(e => e.kind === 'nestpart' || e.kind === 'nesthole');
  }

  function translateEntitySimple(ent, dx, dy) {
    const c = clone(ent);
    if (dx === 0 && dy === 0) return c;
    switch (c.type) {
      case 'rect': case 'text': case 'point':
        c.x += dx; c.y += dy; break;
      case 'polyline':
        c.points = c.points.map(p => ({ x: p.x + dx, y: p.y + dy })); break;
      case 'circle': case 'arc': case 'ellipse':
        c.cx += dx; c.cy += dy; break;
      case 'line':
        c.x1 += dx; c.y1 += dy; c.x2 += dx; c.y2 += dy; break;
      default:
        if (typeof c.x === 'number') { c.x += dx; c.y += dy; }
    }
    return c;
  }

  function ensureLayers() {
    const st = window.CADState;
    if (!st || !Array.isArray(st.layers)) return;
    if (!st.layers.some(l => l.id === NEST_LAYER_DEF.id)) st.layers.push(Object.assign({}, NEST_LAYER_DEF));
  }

  /* ============================================================
     以下 UI（ブラウザ環境でのみ動く）
     ============================================================ */
  let detected = [];
  let lastResult = null;

  function toast(msg) {
    const el = document.getElementById('toastBanner');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(() => { el.style.display = 'none'; }, 2400);
  }
  function setStatus(msg) {
    const st = document.getElementById('nx2-nest-status');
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

  /* 2.42：専用パネル（上部バーのボタンで開閉）の開閉 */
  function onPanelToggle() {
    const panel = document.getElementById('nx2-nest-panel');
    if (!panel) return;
    panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
  }
  function onPanelClose() {
    const panel = document.getElementById('nx2-nest-panel');
    if (panel) panel.style.display = 'none';
  }

  function onDetect() {
    ensureLayers();
    let pool = selectedEntities();
    if (pool.length === 0) pool = (window.CADState.entities || []).slice();
    pool = pool.filter(e => e.type !== 'viewport' && e.type !== 'xline' && e.type !== 'underlay');
    const res = detectParts(pool);
    if (!res.ok) { window.alert('パーツを取り込めませんでした：' + res.error); return; }
    detected = res.parts;
    renderPartList();
    if (detected.length === 0) {
      setStatus('閉じた輪郭のパーツが見つかりませんでした。型紙や閉じた図形を描いてから取り込んでください。');
    } else {
      setStatus(`パーツを${detected.length}種取り込みました。枚数と方向を確認して「配置する」を押してください。`);
    }
  }

  function renderPartList() {
    const box = document.getElementById('nx2-nest-list');
    if (!box) return;
    box.innerHTML = '';
    detected.forEach((p, i) => {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex; gap:4px; align-items:center; margin-top:3px; flex-wrap:wrap;';
      const size = `${Math.round(p.w)}×${Math.round(p.h)}mm`;
      row.innerHTML =
        `<span style="min-width:18px;">${p.no}.</span>` +
        `<input id="nx2-nest-name-${i}" type="text" value="${String(p.name).replace(/"/g, '&quot;')}" style="width:96px;">` +
        `<span style="color:#9ca3af;">${size}</span>` +
        `<label>枚数 <input id="nx2-nest-qty-${i}" type="number" value="${p.qty}" step="1" min="0" style="width:44px;"></label>` +
        `<select id="nx2-nest-rot-${i}">` +
        `<option value="fixed"${p.rotMode === 'fixed' ? ' selected' : ''}>回転しない</option>` +
        `<option value="rot90"${p.rotMode === 'rot90' ? ' selected' : ''}>90度のみ</option>` +
        `<option value="free"${p.rotMode === 'free' ? ' selected' : ''}>自由（15度刻み）</option>` +
        `</select>` +
        (p.hasGrain ? '<span style="color:#9ca3af;">布目あり</span>' : '');
      box.appendChild(row);
    });
  }

  function readPartList() {
    detected.forEach((p, i) => {
      const nm = document.getElementById(`nx2-nest-name-${i}`);
      if (nm && nm.value.trim() !== '') p.name = nm.value.trim();
      p.qty = Math.max(0, Math.floor(numVal(`nx2-nest-qty-${i}`, p.qty)));
      p.rotMode = strVal(`nx2-nest-rot-${i}`, p.rotMode);
    });
  }

  /* ============================================================
     材料の指定（2.40で作り替え、2.42で2方式に整理）
     以前は「幅のプリセット」と「自由入力」が並んでいて、
     自由入力が空でなければ優先、という見えない決まりで
     切り替わっていた。全角数字などで入力が空になると、
     何も言わずにプリセット（110cm）に戻ってしまうため、
     「自由入力が効かない」「幅が足りず一列配置になる」
     という症状になっていた。
     2.40からは、材料の決め方はラジオボタン（レ点）だけに
     し、選ばれている方式の値だけを計算が見る。選ばれて
     いない方式の欄は無効化して薄く表示し、「実際に使う
     材料」を常時表示する。
     2.42では、方式を「定尺プリセット」「自由入力」の
     2つに絞り、既定を定尺プリセットにした。ロール材
     （巻物）の項目は廃止し、巻物は自由入力で幅（W）と
     高さ（H）を入れて扱う。
     2.43では、寸法の呼び方を「幅（W）」「高さ（H）」に
     統一した。自由入力の欄の見出しと「実際に使う材料」の
     表示（W○○×H○○の順）が対象で、内部の変数名や
     計算は従来通り触っていない。
     定尺プリセットは A判・B判の実寸（JIS、mm）。
     ============================================================ */
  const PAPER_SIZES = {
    A0: [841, 1189], A1: [594, 841], A2: [420, 594], A3: [297, 420],
    A4: [210, 297], A5: [148, 210], A6: [105, 148],
    B0: [1030, 1456], B1: [728, 1030], B2: [515, 728], B3: [364, 515],
    B4: [257, 364], B5: [182, 257], B6: [128, 182]
  };

  /* 材料指定の解決（純粋関数・テスト対象）
     spec: { source:'preset'|'free', preset, orient,
             freeW, freeL, gap, margin }
     戻り値は nestParts の opts 形式＋ matLabel（表示用の名前）。
     選ばれた方式の値だけを見る。他方式の値は一切見ない。
     source が無い・不明なときは既定の定尺プリセットになる
     （2.41までの 'roll' 指定も、項目の廃止に伴いこちらへ
     落ちる）。 */
  function resolveMaterial(spec) {
    const sp = spec || {};
    const gap = Math.max(0, Number(sp.gap) || 0);
    const margin = Math.max(0, Number(sp.margin) || 0);
    if (sp.source === 'free') {
      const w = Number(sp.freeW), l = Number(sp.freeL);
      return {
        mode: 'sheet', width: w, length: l, gap: gap, margin: margin,
        matLabel: '自由入力 W' + w + '×H' + l + 'mm'
      };
    }
    const key = PAPER_SIZES[sp.preset] ? sp.preset : 'A3';
    const sz = PAPER_SIZES[key];
    const land = sp.orient !== 'port';
    const width = land ? sz[1] : sz[0];
    const length = land ? sz[0] : sz[1];
    return {
      mode: 'sheet', width: width, length: length, gap: gap, margin: margin,
      matLabel: key + (land ? ' 横長' : ' 縦長') + ' W' + width + '×H' + length + 'mm'
    };
  }

  function matSource() {
    const free = document.getElementById('nx2-nest-src-free');
    if (free && free.checked) return 'free';
    return 'preset';
  }

  function materialSettings() {
    return resolveMaterial({
      source: matSource(),
      preset: strVal('nx2-nest-preset-sel', 'A3'),
      orient: strVal('nx2-nest-orient', 'land'),
      freeW: numVal('nx2-nest-free-w', NaN),
      freeL: numVal('nx2-nest-free-l', NaN),
      gap: Math.max(0, numVal('nx2-nest-gap', 5)),
      margin: Math.max(0, numVal('nx2-nest-margin', 5))
    });
  }

  /* 選ばれている方式の欄だけを有効にし、「実際に使う材料」を出す */
  function updateMatUI() {
    const src = matSource();
    const rows = { preset: 'nx2-nest-row-preset', free: 'nx2-nest-row-free' };
    Object.keys(rows).forEach(k => {
      const row = document.getElementById(rows[k]);
      if (!row) return;
      const on = k === src;
      row.style.opacity = on ? '1' : '0.45';
      row.querySelectorAll('input, select, button').forEach(el => {
        if (el.type === 'radio') return; /* レ点自体はいつでも押せる */
        el.disabled = !on;
      });
    });
    const eff = document.getElementById('nx2-nest-mat-eff');
    if (eff) {
      const ms = materialSettings();
      eff.textContent = '実際に使う材料：' + ms.matLabel + '（定尺シート）';
    }
  }

  function onRun() {
    if (detected.length === 0) { toast('先に「パーツを取り込む」を押してください'); return; }
    readPartList();
    const ms = materialSettings();
    const res = nestParts(detected.map(p => Object.assign({}, p)), ms);
    if (!res.ok) { window.alert('配置できませんでした：' + res.error); setStatus('配置できませんでした：' + res.error); return; }
    lastResult = res;
    ensureLayers();
    const st = window.CADState;

    /* 配置図シートの作り替え（先にシート側を処理する） */
    let sheetMsg = '';
    const chk = document.getElementById('nx2-nest-sheets');
    if (chk && chk.checked && Array.isArray(st.sheets)) {
      if (window.__syncSheet) window.__syncSheet();
      const wasActiveNest = (st.sheets.find(s => s.id === st.activeSheetId) || {}).nestLayout === true;
      st.sheets = st.sheets.filter(s => s.nestLayout !== true);
      if (wasActiveNest || !st.sheets.some(s => s.id === st.activeSheetId)) {
        st.activeSheetId = st.sheets[0].id;
        st.entities = st.sheets[0].entities;
        if (window.__applySheetView) window.__applySheetView(st.sheets[0]);
        if (st.selectedIds) st.selectedIds.clear();
      }
      buildNestSheets(res).forEach((ns, i) => {
        st.sheets.push({
          id: 'sheet_nest_' + Date.now().toString(36) + '_' + i,
          name: ns.name, kind: 'model', entities: ns.entities, nestLayout: true
        });
      });
      if (window.__refreshSheetTabs) window.__refreshSheetTabs();
      sheetMsg = ` 配置図シート${res.sheets.length}枚を作りました（シートタブで切り替えて見られます）。`;
    }

    /* 現在のシートのレイヤーへ描画（図面の右側へ並べる） */
    window.saveHistory();
    st.entities = (st.entities || []).filter(e => !NEST_KINDS[e.kind]);
    let baseX = 0;
    if (window.CADGeom && st.entities.length) {
      const b = window.CADGeom.getDrawingBounds(st.entities);
      if (b && Number.isFinite(b.maxX)) baseX = Math.ceil(b.maxX) + 100;
    }
    const drawEnts = buildResultEntities(res, { baseX: baseX, baseY: 0 });
    drawEnts.forEach(e => st.entities.push(e));
    if (window.__syncSheet) window.__syncSheet();
    redraw();

    const pct = (res.totalUtilization * 100).toFixed(1);
    let msg = '材料は ' + ms.matLabel + ' で、';
    msg += `配置しました：${res.placedCount}／${res.requestedCount}個、材料${res.sheets.length}枚、歩留まり ${pct}％。`;
    if (res.unplaced.length) {
      msg += ' 置けなかったパーツ：' + res.unplaced.map(u => `${u.no}.${u.name}（あと${u.missing}枚）`).join('、') + '。';
    }
    msg += sheetMsg;
    setStatus(msg);
    toast('ネスティング配置ができました');
  }

  function onExportSvg() {
    if (!lastResult) { toast('先に「配置する」を押してください'); return; }
    ensureLayers();
    const res = window.CADCutting.buildLaserSvg(buildExportEntities(lastResult), { includeSeam: true });
    if (!res.ok) { window.alert('SVGを書き出せませんでした：' + res.error); return; }
    downloadText(res.svg, 'selene_2d_nesting.svg', 'image/svg+xml');
    setStatus(`カッティングプロッター用SVGを書き出しました（${res.count}輪郭・実寸mm）。`);
  }
  function onExportDxf() {
    if (!lastResult) { toast('先に「配置する」を押してください'); return; }
    ensureLayers();
    const res = window.CADCutting.buildLaserDxf(buildExportEntities(lastResult), { includeSeam: true });
    if (!res.ok) { window.alert('DXFを書き出せませんでした：' + res.error); return; }
    downloadText(res.dxf, 'selene_2d_nesting.dxf', 'application/dxf');
    setStatus(`カッティングプロッター用DXFを書き出しました（${res.count}輪郭・実寸mm）。`);
  }

  function initUI() {
    const bind = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', fn);
    };
    bind('btnNesting', onPanelToggle);
    bind('nx2-nest-close', onPanelClose);
    bind('nx2-nest-detect', onDetect);
    bind('nx2-nest-run', onRun);
    bind('nx2-nest-svg', onExportSvg);
    bind('nx2-nest-dxf', onExportDxf);
    /* 材料の指定：方式の切り替えと入力のたびに表示を合わせる */
    ['nx2-nest-src-preset', 'nx2-nest-src-free',
     'nx2-nest-preset-sel', 'nx2-nest-orient', 'nx2-nest-free-w',
     'nx2-nest-free-l'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('change', updateMatUI);
        el.addEventListener('input', updateMatUI);
      }
    });
    updateMatUI();
  }

  if (typeof document !== 'undefined' && document.getElementById) {
    initUI();
  }

  return {
    NEST_LAYER_DEF, NEST_KINDS, ROT_ANGLES,
    PAPER_SIZES, resolveMaterial, materialSettings,
    polyArea, polyBBox, polyCentroid, pointInPoly, rotatePoly,
    outlineOfEntity, detectParts, buildMask, nestParts,
    buildSheetEntities, buildResultEntities, buildNestSheets, buildExportEntities,
    ensureLayers
  };
})();
