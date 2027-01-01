/* ============================================================
   SELENE 2D CAD 洋服パターン集 Ver.20261205.2.35
   ------------------------------------------------------------
   「サンプル読込」から選べる、出来上がった型紙10種。
   各パーツは、出来上がり線（実線の輪郭）に型紙機能
   （CADPattern）で作った縫い代・布目線・パーツ名ラベル・
   合い印（ノッチ）・ダーツ・「わ」記号を付けた完成形で、
   読み込んですぐ実寸分割印刷やレーザー出力に使える。
   記号には種別情報（kind）がそのまま付く。
   寸法は標準サイズ（M／頭回り56cm）を基準にした
   学習・趣味用の簡易製図。座標はすべて mm、Y軸上向き。
   輪郭の図形には gpart（パーツ識別コード）を付けてある。
   ============================================================ */
window.CADGarment = (() => {
  'use strict';

  const D2R = Math.PI / 180;
  const uid = () => window.uid();
  const P = () => window.CADPattern;

  /* ---------- 基本図形ヘルパー ---------- */
  function outline(pts, gpart) {
    return { id: uid(), type: 'polyline', layerId: '0', points: pts.map(p => ({ x: p.x, y: p.y })), closed: true, lineType: 'continuous', lineWidth: 0.35, gpart: gpart };
  }
  function outlineRect(x, y, w, h, gpart) {
    return outline([{ x: x, y: y }, { x: x + w, y: y }, { x: x + w, y: y + h }, { x: x, y: y + h }], gpart);
  }
  function outlineCircle(cx, cy, r, gpart) {
    return { id: uid(), type: 'circle', layerId: '0', cx: cx, cy: cy, r: r, lineType: 'continuous', lineWidth: 0.35, gpart: gpart };
  }
  function lineEnt(x1, y1, x2, y2, lineType) {
    return { id: uid(), type: 'line', layerId: '0', x1: x1, y1: y1, x2: x2, y2: y2, lineType: lineType || 'continuous', lineWidth: 0.25 };
  }
  function textEnt(x, y, str, h) {
    return { id: uid(), type: 'text', layerId: 'dim', x: x, y: y, text: str, height: h || 10 };
  }
  function head(x, y, title, note) {
    return [textEnt(x, y, title, 22), textEnt(x, y - 26, note, 11)];
  }

  /* ---------- 曲線サンプリング ---------- */
  function arcPts(cx, cy, r, a1, a2, n) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const a = (a1 + (a2 - a1) * (i / n)) * D2R;
      pts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
    }
    return pts;
  }
  function ellPts(cx, cy, rx, ry, n) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      pts.push({ x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) });
    }
    return pts;
  }
  /* 2次ベジェ：始点を含まず終点を含む n 分割 */
  function quadPts(p0, pc, p1, n) {
    const pts = [];
    for (let i = 1; i <= n; i++) {
      const t = i / n, m = 1 - t;
      pts.push({
        x: m * m * p0.x + 2 * m * t * pc.x + t * t * p1.x,
        y: m * m * p0.y + 2 * m * t * pc.y + t * t * p1.y
      });
    }
    return pts;
  }
  const pt = (x, y) => ({ x: x, y: y });

  /* ---------- パーツ組み立て ----------
     輪郭に、縫い代・ノッチ・ダーツ・布目線・「わ」・
     パーツ名ラベルを CADPattern の生成関数で付ける。
     o: { seam(幅, 0で無し), label, count, labelAt:[x,y],
          grain:[x1,y1,x2,y2], fold:[x1,y1,x2,y2],
          notches:[[x,y,style,size]...], darts:[[x,y,幅,長さ]...] } */
  function part(ent, o) {
    const ents = [ent];
    const PP = P();
    if (!PP) return ents;
    const seamW = o.seam == null ? 10 : o.seam;
    if (seamW > 0) {
      const r = PP.makeSeamAllowance(ent, { width: seamW, side: 'out', corner: 'round' });
      if (r.ok) ents.push(r.entity);
    }
    (o.notches || []).forEach(n => {
      const r = PP.makeNotch(ent, pt(n[0], n[1]), { style: n[2] || 'line', size: n[3] || 6 });
      if (r.ok) ents.push(...r.entities);
    });
    (o.darts || []).forEach(d => {
      const r = PP.makeDart(ent, pt(d[0], d[1]), { width: d[2], length: d[3] });
      if (r.ok) ents.push(...r.entities);
    });
    if (o.grain) {
      const r = PP.makeGrainLine(pt(o.grain[0], o.grain[1]), pt(o.grain[2], o.grain[3]), { textHeight: 7 });
      if (r.ok) ents.push(...r.entities);
    }
    if (o.fold) {
      const r = PP.makeFoldMark(pt(o.fold[0], o.fold[1]), pt(o.fold[2], o.fold[3]), { textHeight: 7 });
      if (r.ok) ents.push(...r.entities);
    }
    if (o.label) {
      const at = o.labelAt || [0, 0];
      const r = PP.makePartLabel(pt(at[0], at[1]), o.label, o.count || 1, { height: 9 });
      if (r.ok) ents.push(...r.entities);
    }
    return ents;
  }

  function ready() { if (P()) P().ensureLayers(); }

  /* ============================================================
     1. ハンチング帽子（頭回り56cm）
     サイドは下辺（出来上がり線）が頭回りと同じ560mm。
     ============================================================ */
  function buildHunting() {
    ready();
    const e = [];
    e.push(...head(0, 252, '型紙：ハンチング帽子（頭回り56cm）',
      '基準寸法：頭回り56cm／サイド高さ約75mm／縫い代10mm。実線＝出来上がり線、外側の線＝縫い代（裁断線）'));
    // サイド：下辺560 × 高さ52〜78（上辺はゆるい山形）
    const sidePts = [pt(0, 0), pt(560, 0), pt(560, 52)];
    for (let i = 1; i <= 12; i++) {
      const t = i / 12;
      sidePts.push(pt(560 * (1 - t), 52 + 26 * Math.sin(Math.PI * t)));
    }
    e.push(...part(outline(sidePts, 'hunting-side'), {
      label: 'サイド', count: 1, labelAt: [243, 16],
      grain: [280, 10, 280, 56],
      notches: [[140, 0], [280, 0], [420, 0]]
    }));
    // トップ：楕円 300×210
    e.push(...part(outline(ellPts(820, 40, 150, 105, 48), 'hunting-top'), {
      label: 'トップ', count: 1, labelAt: [773, 31],
      grain: [705, 40, 935, 40],
      notches: [[970, 40], [670, 40]]
    }));
    // ブリム：扇形（外R150・内R80）
    const brimPts = arcPts(1230, 40, 150, 12, 168, 13).concat(arcPts(1230, 40, 80, 168, 12, 13));
    e.push(...part(outline(brimPts, 'hunting-brim'), {
      label: 'ブリム', count: 2, labelAt: [1193, 118],
      notches: [[1230, 190]]
    }));
    return e;
  }

  /* ============================================================
     2. ベレー帽（頭回り56cm）
     ============================================================ */
  function buildBeret() {
    ready();
    const e = [];
    e.push(...head(0, 545, '型紙：ベレー帽（頭回り56cm）',
      '基準寸法：頭回り56cm／トップ直径29cm／縫い代10mm（ボタンだけ5mm）'));
    e.push(...part(outlineCircle(170, 330, 145, 'beret-top'), {
      label: 'トップ', count: 1, labelAt: [126, 321],
      grain: [170, 222, 170, 438],
      notches: [[170, 185]]
    }));
    e.push(...part(outlineRect(0, 0, 560, 55, 'beret-band'), {
      label: 'サイド', count: 1, labelAt: [246, 19],
      grain: [280, 8, 280, 47],
      notches: [[280, 0]]
    }));
    e.push(...part(outlineCircle(625, 27, 14, 'beret-button'), {
      seam: 5,
      label: 'ボタン', count: 1, labelAt: [652, 19]
    }));
    return e;
  }

  /* ============================================================
     3. キャップ（頭回り56cm・6枚パネル）
     パネル下辺は 560÷6 ≒ 93mm。
     ============================================================ */
  function buildCap() {
    ready();
    const e = [];
    e.push(...head(0, 252, '型紙：キャップ（頭回り56cm・6枚パネル）',
      '基準寸法：頭回り56cm／パネル下辺9.3cm／縫い代10mm'));
    const panelPts = [pt(0, 0), pt(93, 0)]
      .concat(quadPts(pt(93, 0), pt(89, 95), pt(46.5, 178), 10))
      .concat(quadPts(pt(46.5, 178), pt(4, 95), pt(0, 0), 10));
    panelPts.pop(); // 終点＝始点の重複を除く
    e.push(...part(outline(panelPts, 'cap-panel'), {
      label: 'パネル', count: 6, labelAt: [21, 52],
      grain: [46.5, 14, 46.5, 118],
      notches: [[46.5, 0]]
    }));
    const brimPts = arcPts(330, 30, 165, 10, 170, 13).concat(arcPts(330, 30, 82, 170, 10, 13));
    e.push(...part(outline(brimPts, 'cap-brim'), {
      label: 'ブリム', count: 2, labelAt: [293, 118],
      notches: [[330, 195]]
    }));
    e.push(...part(outlineRect(560, 0, 150, 26, 'cap-belt'), {
      label: '後ろベルト', count: 1, labelAt: [574, 7]
    }));
    return e;
  }

  /* ============================================================
     4. エプロン（M）
     ============================================================ */
  function buildApron() {
    ready();
    const e = [];
    e.push(...head(0, 1095, '型紙：エプロン（M）',
      '基準寸法：着丈95cm／身幅72cm／縫い代10mm'));
    const bodyPts = [pt(0, 0), pt(720, 0), pt(720, 580)]
      .concat(quadPts(pt(720, 580), pt(700, 642), pt(612, 650), 6))
      .concat([pt(612, 950), pt(108, 950), pt(108, 650)])
      .concat(quadPts(pt(108, 650), pt(20, 642), pt(0, 580), 6));
    e.push(...part(outline(bodyPts, 'apron-body'), {
      label: '本体', count: 1, labelAt: [318, 428],
      grain: [360, 60, 360, 880],
      notches: [[720, 400], [0, 400]]
    }));
    e.push(...part(outlineRect(800, 60, 200, 180, 'apron-pocket'), {
      label: 'ポケット', count: 1, labelAt: [843, 138],
      grain: [900, 82, 900, 218]
    }));
    e.push(...part(outlineRect(800, 320, 40, 550, 'apron-neck'), {
      label: '首ひも', count: 1, labelAt: [850, 578]
    }));
    e.push(...part(outlineRect(905, 320, 40, 700, 'apron-waist'), {
      label: '腰ひも', count: 2, labelAt: [955, 638]
    }));
    return e;
  }

  /* ============================================================
     5. トートバッグ
     ============================================================ */
  function buildTote() {
    ready();
    const e = [];
    e.push(...head(0, 852, '型紙：トートバッグ',
      '基準寸法：本体40×42cm／マチ6cm／持ち手56cm／縫い代10mm'));
    e.push(...part(outlineRect(0, 0, 400, 420, 'tote-body'), {
      label: '本体', count: 2, labelAt: [163, 203],
      grain: [200, 92, 200, 388],
      notches: [[70, 420, 'tri'], [330, 420, 'tri']]
    }));
    e.push(lineEnt(0, 60, 400, 60, 'dashed'));
    e.push(textEnt(148, 70, 'マチ 60', 9));
    e.push(...part(outlineRect(480, 0, 150, 150, 'tote-pocket'), {
      label: 'ポケット', count: 1, labelAt: [506, 66],
      grain: [555, 22, 555, 128]
    }));
    e.push(...part(outlineRect(480, 220, 45, 560, 'tote-handle'), {
      label: '持ち手', count: 2, labelAt: [535, 468]
    }));
    return e;
  }

  /* ============================================================
     6. 巾着ポーチ（わ裁ち）
     ============================================================ */
  function buildPouch() {
    ready();
    const e = [];
    e.push(...head(0, 668, '型紙：巾着ポーチ',
      '基準寸法：出来上がり22×25cm（中央が「わ」）／縫い代10mm'));
    e.push(...part(outlineRect(0, 0, 220, 500, 'pouch-body'), {
      label: '本体', count: 1, labelAt: [70, 108],
      grain: [110, 22, 110, 222],
      fold: [8, 250, 212, 250]
    }));
    e.push(lineEnt(0, 440, 220, 440, 'dashed'));
    e.push(lineEnt(0, 468, 220, 468, 'dashed'));
    e.push(textEnt(56, 480, '紐通し', 9));
    e.push(...part(outlineRect(300, 0, 30, 600, 'pouch-cord'), {
      label: 'ひも', count: 1, labelAt: [340, 288]
    }));
    return e;
  }

  /* ============================================================
     7. フレアスカート（M・ウエスト64cm）
     円形スカートの半円パネル。ウエスト弧の半径は
     640÷(2π) ≒ 102mm、丈580mm。
     ============================================================ */
  function buildSkirt() {
    ready();
    const e = [];
    e.push(...head(18, 882, '型紙：フレアスカート（M）',
      '基準寸法：ウエスト64cm／丈58cm／縫い代10mm。半円パネルを2枚つなぎます'));
    const pts = arcPts(700, 700, 102, 180, 360, 25).concat(arcPts(700, 700, 682, 360, 180, 49));
    e.push(...part(outline(pts, 'skirt-panel'), {
      label: 'スカートパネル', count: 2, labelAt: [598, 292],
      grain: [700, 140, 700, 540],
      notches: [[627.9, 627.9], [772.1, 627.9]]
    }));
    e.push(...part(outlineRect(18, 770, 680, 40, 'skirt-belt'), {
      label: 'ウエストベルト', count: 1, labelAt: [228, 781]
    }));
    return e;
  }

  /* ============================================================
     8. Tシャツ（M・胸囲88cm）
     ============================================================ */
  function buildTshirt() {
    ready();
    const e = [];
    e.push(...head(-250, 735, '型紙：Tシャツ（M）',
      '基準寸法：胸囲88cm／着丈66cm／袖丈25cm／縫い代10mm'));
    const frontPts = [pt(250, 0), pt(250, 380)]
      .concat(quadPts(pt(250, 380), pt(246, 500), pt(200, 615), 8))
      .concat([pt(78, 645)])
      .concat(quadPts(pt(78, 645), pt(40, 608), pt(0, 596), 6))
      .concat(quadPts(pt(0, 596), pt(-40, 608), pt(-78, 645), 6))
      .concat([pt(-200, 615)])
      .concat(quadPts(pt(-200, 615), pt(-246, 500), pt(-250, 380), 8))
      .concat([pt(-250, 0)]);
    e.push(...part(outline(frontPts, 'tshirt-front'), {
      label: '前身頃', count: 1, labelAt: [-49, 298],
      grain: [0, 40, 0, 540],
      notches: [[250, 380]]
    }));
    const backPts = [pt(870, 0), pt(870, 380)]
      .concat(quadPts(pt(870, 380), pt(866, 500), pt(820, 615), 8))
      .concat([pt(698, 645)])
      .concat(quadPts(pt(698, 645), pt(660, 636), pt(620, 632), 6))
      .concat(quadPts(pt(620, 632), pt(580, 636), pt(542, 645), 6))
      .concat([pt(420, 615)])
      .concat(quadPts(pt(420, 615), pt(374, 500), pt(370, 380), 8))
      .concat([pt(370, 0)]);
    e.push(...part(outline(backPts, 'tshirt-back'), {
      label: '後身頃', count: 1, labelAt: [571, 298],
      grain: [620, 40, 620, 540],
      notches: [[870, 380]]
    }));
    const sleevePts = [pt(950, 720), pt(1350, 720), pt(1350, 890)]
      .concat(quadPts(pt(1350, 890), pt(1275, 948), pt(1150, 972), 8))
      .concat(quadPts(pt(1150, 972), pt(1025, 948), pt(950, 890), 8));
    e.push(...part(outline(sleevePts, 'tshirt-sleeve'), {
      label: '袖', count: 2, labelAt: [1101, 798],
      grain: [1150, 738, 1150, 930],
      notches: [[1150, 972]]
    }));
    return e;
  }

  /* ============================================================
     9. イージーパンツ（M）
     ゴムウエストの簡易製図（前後とも直線基調のパネル）。
     ============================================================ */
  function buildPants() {
    ready();
    const e = [];
    e.push(...head(0, 1145, '型紙：イージーパンツ（M）',
      '基準寸法：ウエスト68cm（ゴム）／ヒップ94cm／丈95cm／縫い代10mm'));
    const frontPts = [pt(0, 950), pt(280, 950), pt(262, 470), pt(248, 0), pt(58, 0), pt(88, 628)]
      .concat(quadPts(pt(88, 628), pt(18, 668), pt(6, 700), 6));
    e.push(...part(outline(frontPts, 'pants-front'), {
      label: '前パンツ', count: 2, labelAt: [103, 288],
      grain: [150, 80, 150, 880],
      notches: [[262, 470]]
    }));
    const backPts = [pt(400, 950), pt(700, 950), pt(682, 470), pt(668, 0), pt(458, 0), pt(492, 612)]
      .concat(quadPts(pt(492, 612), pt(424, 655), pt(408, 692), 6));
    e.push(...part(outline(backPts, 'pants-back'), {
      label: '後パンツ', count: 2, labelAt: [503, 288],
      grain: [550, 80, 550, 880],
      notches: [[682, 470]]
    }));
    e.push(...part(outlineRect(0, 1010, 720, 45, 'pants-belt'), {
      label: 'ウエストベルト', count: 1, labelAt: [233, 1021]
    }));
    return e;
  }

  /* ============================================================
     10. ワンピース（M・バスト83cm／ウエスト64cm）
     身頃は半身（中心が「わ」）、ウエストにダーツ入り。
     ============================================================ */
  function buildOnepiece() {
    ready();
    const e = [];
    e.push(...head(0, 485, '型紙：ワンピース（M）',
      '基準寸法：バスト83cm／ウエスト64cm／身頃丈約40cm／スカート丈58cm／縫い代10mm'));
    const fbPts = [pt(0, 0), pt(192, 0), pt(218, 205)]
      .concat(quadPts(pt(218, 205), pt(214, 318), pt(172, 398), 7))
      .concat(quadPts(pt(172, 398), pt(60, 390), pt(0, 372), 6));
    e.push(...part(outline(fbPts, 'dress-fbodice'), {
      label: '前身頃', count: 1, labelAt: [30, 252],
      fold: [0, 350, 0, 12],
      darts: [[96, 0, 30, 150]]
    }));
    const bbPts = [pt(330, 0), pt(522, 0), pt(548, 205)]
      .concat(quadPts(pt(548, 205), pt(544, 318), pt(502, 398), 7))
      .concat(quadPts(pt(502, 398), pt(392, 404), pt(330, 394), 6));
    e.push(...part(outline(bbPts, 'dress-bbodice'), {
      label: '後身頃', count: 1, labelAt: [360, 252],
      fold: [330, 350, 330, 12],
      darts: [[426, 0, 30, 140]]
    }));
    const fskPts = [pt(0, -60), pt(178, -60)]
      .concat(quadPts(pt(178, -60), pt(252, -350), pt(338, -640), 10))
      .concat([pt(0, -640)]);
    e.push(...part(outline(fskPts, 'dress-fskirt'), {
      label: '前スカート', count: 1, labelAt: [78, -408],
      fold: [0, -80, 0, -620],
      grain: [48, -120, 48, -580]
    }));
    const bskPts = [pt(330, -60), pt(508, -60)]
      .concat(quadPts(pt(508, -60), pt(582, -350), pt(668, -640), 10))
      .concat([pt(330, -640)]);
    e.push(...part(outline(bskPts, 'dress-bskirt'), {
      label: '後スカート', count: 1, labelAt: [408, -408],
      fold: [330, -80, 330, -620],
      grain: [378, -120, 378, -580]
    }));
    const slPts = [pt(720, 0), pt(1020, 0), pt(1020, 150)]
      .concat(quadPts(pt(1020, 150), pt(985, 232), pt(870, 262), 7))
      .concat(quadPts(pt(870, 262), pt(755, 232), pt(720, 150), 7));
    e.push(...part(outline(slPts, 'dress-sleeve'), {
      label: '袖', count: 2, labelAt: [821, 52],
      grain: [870, 18, 870, 212],
      notches: [[870, 262]]
    }));
    return e;
  }

  /* ---------- パターン一覧とサンプル集への登録 ---------- */
  const PATTERNS = [
    { id: 'garment-hunting', name: '型紙：ハンチング帽子（頭回り56cm）', size: '頭回り56cm／サイド高さ約75mm／ブリム奥行約70mm', build: buildHunting },
    { id: 'garment-beret', name: '型紙：ベレー帽（頭回り56cm）', size: '頭回り56cm／トップ直径29cm', build: buildBeret },
    { id: 'garment-cap', name: '型紙：キャップ（頭回り56cm）', size: '頭回り56cm／パネル6枚（1枚の下辺9.3cm）', build: buildCap },
    { id: 'garment-apron', name: '型紙：エプロン（M）', size: '着丈95cm／身幅72cm', build: buildApron },
    { id: 'garment-tote', name: '型紙：トートバッグ', size: '本体40×42cm／マチ6cm／持ち手56cm', build: buildTote },
    { id: 'garment-pouch', name: '型紙：巾着ポーチ', size: '出来上がり22×25cm（わ裁ち）', build: buildPouch },
    { id: 'garment-skirt', name: '型紙：フレアスカート（M）', size: 'ウエスト64cm／丈58cm（円形スカートの半円パネル）', build: buildSkirt },
    { id: 'garment-tshirt', name: '型紙：Tシャツ（M）', size: '胸囲88cm／着丈66cm／袖丈25cm', build: buildTshirt },
    { id: 'garment-pants', name: '型紙：イージーパンツ（M）', size: 'ウエスト68cm（ゴム）／ヒップ94cm／丈95cm', build: buildPants },
    { id: 'garment-onepiece', name: '型紙：ワンピース（M）', size: 'バスト83cm／ウエスト64cm／身頃丈約40cm／スカート丈58cm', build: buildOnepiece }
  ];

  if (window.CADSample && Array.isArray(window.CADSample.SAMPLES)) {
    PATTERNS.forEach(p => {
      if (!window.CADSample.SAMPLES.some(s => s.id === p.id)) {
        window.CADSample.SAMPLES.push({ id: p.id, name: p.name, build: p.build });
      }
    });
  }

  return { PATTERNS };
})();
