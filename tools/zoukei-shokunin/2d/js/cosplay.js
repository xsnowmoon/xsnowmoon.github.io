/* ============================================================
   SELENE 2D CAD コスプレパターン集 Ver.20261205.2.36
   ------------------------------------------------------------
   「サンプル読込」から選べる、コスプレ衣装の型紙10種。
   洋服パターン集（CADGarment）と同じ方式で、各パーツは
   出来上がり線（実線の輪郭）に型紙機能（CADPattern）で
   作った縫い代・布目線・パーツ名ラベル・合い印（ノッチ）
   を付けた完成形。記号には種別情報（kind）が付く。
   寸法はフリーサイズ／M基準の、学習・趣味用の簡易製図。
   座標はすべて mm、Y軸上向き。
   輪郭の図形には gpart（パーツ識別コード）を付けてある。
   ============================================================ */
window.CADCosplay = (() => {
  'use strict';

  const D2R = Math.PI / 180;
  const uid = () => window.uid();
  const P = () => window.CADPattern;

  /* ---------- 基本図形ヘルパー（garment.js と同方式） ---------- */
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

  /* ---------- パーツ組み立て（garment.js の part と同方式） ---------- */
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
     1. マント（ロング・フリーサイズ）
     半円の扇形。内側の弧（半径120mm）の長さ ≒ 377mm が
     首回りの付け寸法で、襟に縫い付けます。着丈85cm。
     ============================================================ */
  function buildCloak() {
    ready();
    const e = [];
    e.push(...head(-970, 1052, 'コスプレ：マント（ロング）',
      '基準寸法：着丈85cm／首回り付け寸法約38cm／縫い代10mm。実線＝出来上がり線、外側の線＝縫い代（裁断線）'));
    const pts = arcPts(0, 0, 970, 0, 180, 37).concat(arcPts(0, 0, 120, 180, 0, 25));
    e.push(...part(outline(pts, 'cloak-body'), {
      label: 'マント本体', count: 1, labelAt: [-52, 470],
      grain: [0, 190, 0, 900],
      notches: [[84.9, 84.9], [-84.9, 84.9], [0, 970]]
    }));
    e.push(...part(outlineRect(-200, -150, 400, 50, 'cloak-collar'), {
      label: '襟', count: 1, labelAt: [-18, -131],
      grain: [-170, -125, 170, -125]
    }));
    return e;
  }

  /* ============================================================
     2. ケープ（短丈・フリーサイズ）
     マントと同じ半円の扇形で、着丈33cmの短丈版。
     ============================================================ */
  function buildCape() {
    ready();
    const e = [];
    e.push(...head(-445, 512, 'コスプレ：ケープ（短丈）',
      '基準寸法：着丈33cm／首回り付け寸法約36cm／縫い代10mm'));
    const pts = arcPts(0, 0, 445, 0, 180, 25).concat(arcPts(0, 0, 115, 180, 0, 13));
    e.push(...part(outline(pts, 'cape-body'), {
      label: 'ケープ本体', count: 1, labelAt: [-52, 218],
      grain: [0, 150, 0, 398],
      notches: [[81.3, 81.3], [-81.3, 81.3], [0, 445]]
    }));
    e.push(...part(outlineRect(540, 130, 380, 45, 'cape-collar'), {
      label: '襟', count: 1, labelAt: [692, 141],
      grain: [570, 152, 890, 152]
    }));
    return e;
  }

  /* ============================================================
     3. フード（フリーサイズ）
     サイド2枚＋中央のマチ1枚の、かぶるフードの基本形。
     ============================================================ */
  function buildHood() {
    ready();
    const e = [];
    e.push(...head(0, 388, 'コスプレ：フード',
      '基準寸法：高さ約33cm／奥行約27cm／縫い代10mm。サイドは左右2枚を縫い合わせます'));
    const sidePts = [pt(0, 0), pt(0, 235)]
      .concat(quadPts(pt(0, 235), pt(28, 300), pt(100, 320), 6))
      .concat(quadPts(pt(100, 320), pt(180, 328), pt(235, 275), 6))
      .concat(quadPts(pt(235, 275), pt(265, 220), pt(265, 130), 5))
      .concat([pt(265, 10)])
      .concat(quadPts(pt(265, 10), pt(185, -16), pt(95, -12), 6))
      .concat(quadPts(pt(95, -12), pt(35, -8), pt(0, 0), 4));
    sidePts.pop(); // 終点＝始点の重複を除く
    e.push(...part(outline(sidePts, 'hood-side'), {
      label: 'フード（サイド）', count: 2, labelAt: [62, 108],
      grain: [130, 30, 130, 258],
      notches: [[0, 120], [265, 60]]
    }));
    e.push(...part(outlineRect(360, 20, 95, 290, 'hood-center'), {
      label: 'フード（マチ）', count: 1, labelAt: [322, 152],
      grain: [407, 50, 407, 280]
    }));
    return e;
  }

  /* ============================================================
     4. つけ襟（丸襟・フリーサイズ）
     内円（半径64mm）の周長 ≒ 402mm が首回り40cm。
     外円に縫い代、内円は内側へ縫い代を付けます。
     ============================================================ */
  function buildCollar() {
    ready();
    const e = [];
    e.push(...head(-150, 218, 'コスプレ：つけ襟（丸襟）',
      '基準寸法：首回り40cm／襟幅約8.5cm／縫い代10mm。表・裏の2枚を中表に縫って返します'));
    const outer = outlineCircle(0, 0, 150, 'collar-main');
    e.push(...part(outer, {
      label: 'つけ襟', count: 2, labelAt: [-33, -122],
      grain: [0, -146, 0, -102],
      notches: [[150, 0], [-150, 0], [0, 150]]
    }));
    const neck = outlineCircle(0, 0, 64, 'collar-neck');
    e.push(neck);
    const PP = P();
    if (PP) {
      const r = PP.makeSeamAllowance(neck, { width: 10, side: 'in', corner: 'round' });
      if (r.ok) e.push(r.entity);
    }
    e.push(textEnt(80, -8, '首回り40cm', 8));
    e.push(...part(outlineRect(215, -16, 62, 32, 'collar-loop'), {
      seam: 5,
      label: 'ボタンループ', count: 1, labelAt: [196, 34]
    }));
    return e;
  }

  /* ============================================================
     5. リボン（フリーサイズ）
     結び目1枚・輪2枚・垂れ2枚の大きなリボン。
     ============================================================ */
  function buildRibbon() {
    ready();
    const e = [];
    e.push(...head(-208, 292, 'コスプレ：リボン',
      '基準寸法：全幅約42cm／垂れ長さ約19cm／縫い代10mm（結び目だけ5mm）'));
    const loopR = [pt(40, 150)]
      .concat(quadPts(pt(40, 150), pt(150, 238), pt(208, 158), 8))
      .concat(quadPts(pt(208, 158), pt(150, 92), pt(40, 170), 8));
    e.push(...part(outline(loopR, 'ribbon-loop'), {
      label: '輪', count: 2, labelAt: [102, 148],
      grain: [72, 158, 178, 158]
    }));
    const loopL = [pt(-40, 150)]
      .concat(quadPts(pt(-40, 150), pt(-150, 238), pt(-208, 158), 8))
      .concat(quadPts(pt(-208, 158), pt(-150, 92), pt(-40, 170), 8));
    e.push(...part(outline(loopL, 'ribbon-loop'), {
      grain: [-178, 158, -72, 158]
    }));
    const tailR = [pt(18, 128), pt(72, 128), pt(72, -60), pt(45, -28), pt(18, -60)];
    e.push(...part(outline(tailR, 'ribbon-tail'), {
      label: '垂れ', count: 2, labelAt: [16, -108],
      grain: [45, 100, 45, -20]
    }));
    const tailL = [pt(-18, 128), pt(-72, 128), pt(-72, -60), pt(-45, -28), pt(-18, -60)];
    e.push(...part(outline(tailL, 'ribbon-tail'), {
      grain: [-45, 100, -45, -20]
    }));
    e.push(...part(outlineRect(-45, 130, 90, 62, 'ribbon-knot'), {
      seam: 5,
      label: '結び目', count: 1, labelAt: [-38, 94]
    }));
    return e;
  }

  /* ============================================================
     6. アームカバー（フリーサイズ）
     手首から肘上までの筒を平らにした形。親指穴つき。
     ============================================================ */
  function buildArmCover() {
    ready();
    const e = [];
    e.push(...head(0, 448, 'コスプレ：アームカバー',
      '基準寸法：長さ約39cm／手首回り約19cm／上部回り約21cm／縫い代10mm'));
    const pts = [pt(0, 0), pt(95, 0)]
      .concat(quadPts(pt(95, 0), pt(101, 190), pt(103, 378), 8))
      .concat(quadPts(pt(103, 378), pt(52, 396), pt(0, 378), 5))
      .concat(quadPts(pt(0, 378), pt(-3, 190), pt(0, 0), 8));
    pts.pop();
    e.push(...part(outline(pts, 'arm-main'), {
      label: 'アームカバー', count: 2, labelAt: [2, 176],
      grain: [50, 30, 50, 338],
      notches: [[47, 0], [51.8, 387], [0, 190]]
    }));
    e.push(lineEnt(3, 346, 100, 346, 'dashed'));
    e.push(textEnt(24, 354, 'ゴム通し', 8));
    e.push(lineEnt(3, 32, 92, 32, 'dashed'));
    e.push(outlineCircle(19, 62, 11, 'arm-thumb'));
    e.push(textEnt(36, 54, '親指穴', 8));
    return e;
  }

  /* ============================================================
     7. レッグカバー（フリーサイズ）
     ふくらはぎを覆う筒に、裾フリルの帯を付けます。
     ============================================================ */
  function buildLegCover() {
    ready();
    const e = [];
    e.push(...head(0, 492, 'コスプレ：レッグカバー',
      '基準寸法：長さ約44cm／上部回り約34cm／裾幅約20cm／縫い代10mm'));
    const pts = [pt(0, 0), pt(200, 0)]
      .concat(quadPts(pt(200, 0), pt(180, 210), pt(172, 440), 8))
      .concat([pt(28, 440)])
      .concat(quadPts(pt(28, 440), pt(14, 210), pt(0, 0), 8));
    pts.pop();
    e.push(...part(outline(pts, 'leg-main'), {
      label: 'レッグカバー', count: 2, labelAt: [44, 196],
      grain: [100, 42, 100, 382],
      notches: [[100, 0], [100, 440]]
    }));
    e.push(lineEnt(31, 404, 169, 404, 'dashed'));
    e.push(textEnt(72, 412, 'ゴム通し', 8));
    e.push(...part(outlineRect(300, 0, 420, 55, 'leg-frill'), {
      label: '裾フリル', count: 1, labelAt: [452, 16],
      grain: [510, 10, 510, 45],
      notches: [[510, 0]]
    }));
    return e;
  }

  /* ============================================================
     8. 多段フリルスカート（M・ウエスト68cm）
     3段の帯をギャザーでつなぐティアードスカート。
     段の幅は 70cm → 105cm → 157.5cm（各1.5倍）。
     ============================================================ */
  function buildFrillSkirt() {
    ready();
    const e = [];
    e.push(...head(0, 742, 'コスプレ：多段フリルスカート（M）',
      '基準寸法：ウエスト68cm／丈約45cm／縫い代10mm。各段は上の段にギャザーを寄せて縫います'));
    e.push(...part(outlineRect(0, 640, 680, 42, 'frill-belt'), {
      label: 'ウエストベルト', count: 1, labelAt: [242, 650],
      grain: [40, 661, 640, 661]
    }));
    e.push(...part(outlineRect(0, 470, 700, 150, 'frill-t1'), {
      label: '1段目', count: 1, labelAt: [316, 532],
      grain: [350, 492, 350, 598],
      notches: [[175, 470], [525, 470]]
    }));
    e.push(...part(outlineRect(0, 300, 1050, 150, 'frill-t2'), {
      label: '2段目', count: 1, labelAt: [491, 362],
      grain: [525, 322, 525, 428],
      notches: [[262, 300], [787, 300]]
    }));
    e.push(...part(outlineRect(0, 110, 1575, 170, 'frill-t3'), {
      label: '3段目（裾）', count: 1, labelAt: [712, 182],
      grain: [787, 132, 787, 258],
      notches: [[394, 110], [1181, 110]]
    }));
    e.push(textEnt(0, 56, '各段の下辺にギャザーを寄せ、上の段・ベルトに縫い付けます', 10));
    return e;
  }

  /* ============================================================
     9. ベスト（M〜L・胸囲92cm）
     前身頃はVネックのプルオーバー型（1枚裁ち）。
     ============================================================ */
  function buildVest() {
    ready();
    const e = [];
    e.push(...head(0, 668, 'コスプレ：ベスト（M〜L）',
      '基準寸法：胸囲92cm／着丈62cm／縫い代10mm。前身頃はVネックのプルオーバー型です'));
    const frontPts = [pt(0, 0), pt(470, 0), pt(470, 430)]
      .concat(quadPts(pt(470, 430), pt(455, 540), pt(415, 585), 7))
      .concat([pt(330, 610)])
      .concat(quadPts(pt(330, 610), pt(255, 480), pt(235, 335), 8))
      .concat(quadPts(pt(235, 335), pt(215, 480), pt(140, 610), 8))
      .concat([pt(55, 585)])
      .concat(quadPts(pt(55, 585), pt(15, 540), pt(0, 430), 7));
    e.push(...part(outline(frontPts, 'vest-front'), {
      label: '前身頃', count: 1, labelAt: [196, 116],
      grain: [235, 30, 235, 298],
      notches: [[470, 430], [0, 430]]
    }));
    const backPts = [pt(560, 0), pt(1030, 0), pt(1030, 430)]
      .concat(quadPts(pt(1030, 430), pt(1015, 540), pt(975, 588), 7))
      .concat(quadPts(pt(975, 588), pt(795, 622), pt(625, 588), 7))
      .concat(quadPts(pt(625, 588), pt(575, 540), pt(560, 430), 7));
    e.push(...part(outline(backPts, 'vest-back'), {
      label: '後身頃', count: 1, labelAt: [756, 116],
      grain: [795, 30, 795, 538],
      notches: [[1030, 430], [560, 430]]
    }));
    e.push(...part(outlineRect(1120, 300, 130, 120, 'vest-pocket'), {
      label: 'ポケット', count: 1, labelAt: [1140, 348],
      grain: [1185, 318, 1185, 402]
    }));
    return e;
  }

  /* ============================================================
     10. サッシュベルト（フリーサイズ）
     両端を尖らせた長い帯。結び目と飾りひもつき。
     ============================================================ */
  function buildSash() {
    ready();
    const e = [];
    e.push(...head(0, 302, 'コスプレ：サッシュベルト',
      '基準寸法：長さ約156cm／幅9cm／縫い代10mm。腰に巻いて結び目で留めます'));
    const mainPts = [pt(-60, 45), pt(0, 90), pt(1500, 90), pt(1560, 45), pt(1500, 0), pt(0, 0)];
    e.push(...part(outline(mainPts, 'sash-main'), {
      label: 'サッシュベルト', count: 1, labelAt: [664, 32],
      grain: [110, 45, 1390, 45],
      notches: [[375, 90], [1125, 90]]
    }));
    e.push(...part(outlineRect(0, 150, 520, 60, 'sash-cord'), {
      label: '飾りひも', count: 1, labelAt: [208, 168],
      grain: [260, 162, 260, 198]
    }));
    e.push(...part(outlineRect(620, 150, 160, 90, 'sash-knot'), {
      label: '結び目', count: 1, labelAt: [664, 182],
      grain: [700, 164, 700, 226]
    }));
    return e;
  }

  /* ---------- パターン一覧とサンプル集への登録 ---------- */
  const PATTERNS = [
    { id: 'cosplay-cloak', name: 'コスプレ：マント（ロング）', size: '着丈85cm／首回り付け寸法約38cm（半円の扇形＋襟）', build: buildCloak },
    { id: 'cosplay-cape', name: 'コスプレ：ケープ（短丈）', size: '着丈33cm／首回り付け寸法約36cm（半円の扇形＋襟）', build: buildCape },
    { id: 'cosplay-hood', name: 'コスプレ：フード', size: '高さ約33cm／奥行約27cm（サイド2枚＋マチ1枚）', build: buildHood },
    { id: 'cosplay-collar', name: 'コスプレ：つけ襟（丸襟）', size: '首回り40cm／襟幅約8.5cm', build: buildCollar },
    { id: 'cosplay-ribbon', name: 'コスプレ：リボン', size: '全幅約42cm／垂れ長さ約19cm（結び目1・輪2・垂れ2）', build: buildRibbon },
    { id: 'cosplay-armcover', name: 'コスプレ：アームカバー', size: '長さ約39cm／手首回り約19cm／親指穴つき', build: buildArmCover },
    { id: 'cosplay-legcover', name: 'コスプレ：レッグカバー', size: '長さ約44cm／上部回り約34cm／裾フリルつき', build: buildLegCover },
    { id: 'cosplay-frillskirt', name: 'コスプレ：多段フリルスカート（M）', size: 'ウエスト68cm／丈約45cm（3段ティアード）', build: buildFrillSkirt },
    { id: 'cosplay-vest', name: 'コスプレ：ベスト（M〜L）', size: '胸囲92cm／着丈62cm（Vネック・プルオーバー型）', build: buildVest },
    { id: 'cosplay-sash', name: 'コスプレ：サッシュベルト', size: '長さ約156cm／幅9cm（結び目・飾りひもつき）', build: buildSash }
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
