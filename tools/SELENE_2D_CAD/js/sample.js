/* ============================================================
   SELENE 2D CAD サンプル図面集
   「サンプル読込」から選べる図面を、SELENEのエンティティで
   その場で組み立てる。座標はすべて mm、Y軸上向き。
   ============================================================ */
window.CADSample = (() => {
  const id = () => window.uid();
  const D2R = Math.PI / 180;

  /* ---------- エンティティ生成ヘルパー ---------- */
  function line(x1, y1, x2, y2, layerId, lineWidth, lineType) {
    return { id: id(), type: 'line', layerId: layerId || '0', x1, y1, x2, y2, lineType: lineType || 'continuous', lineWidth: lineWidth == null ? 0.35 : lineWidth };
  }
  function cen(x1, y1, x2, y2) { return line(x1, y1, x2, y2, 'center', 0.18, 'center'); }
  function hid(x1, y1, x2, y2) { return line(x1, y1, x2, y2, 'hidden', 0.18, 'dashed'); }
  function circle(cx, cy, r, layerId, lineWidth, lineType) {
    return { id: id(), type: 'circle', layerId: layerId || '0', cx, cy, r, lineType: lineType || 'continuous', lineWidth: lineWidth == null ? 0.35 : lineWidth };
  }
  function arc(cx, cy, r, a1deg, a2deg, layerId, lineWidth) {
    return { id: id(), type: 'arc', layerId: layerId || '0', cx, cy, r, startAngle: a1deg * D2R, endAngle: a2deg * D2R, lineType: 'continuous', lineWidth: lineWidth == null ? 0.35 : lineWidth };
  }
  function rect(x, y, w, h, layerId, lineWidth) {
    return { id: id(), type: 'rect', layerId: layerId || '0', x, y, w, h, lineType: 'continuous', lineWidth: lineWidth == null ? 0.35 : lineWidth };
  }
  function poly(pts, closed, layerId, lineWidth, lineType) {
    return { id: id(), type: 'polyline', layerId: layerId || '0', points: pts.map(p => ({ x: p[0], y: p[1] })), closed: !!closed, lineType: lineType || 'continuous', lineWidth: lineWidth == null ? 0.35 : lineWidth };
  }
  function ellipse(cx, cy, rx, ry, layerId, lineWidth) {
    return { id: id(), type: 'ellipse', layerId: layerId || '0', cx, cy, rx, ry, rotation: 0, lineType: 'continuous', lineWidth: lineWidth == null ? 0.35 : lineWidth };
  }
  function text(x, y, str, h, layerId) {
    return { id: id(), type: 'text', layerId: layerId || 'dim', x, y, text: str, height: h || 7 };
  }
  function dim(x1, y1, x2, y2, offset) {
    return { id: id(), type: 'dim', layerId: 'dim', x1, y1, x2, y2, offset, lineWidth: 0.18 };
  }
  function leader(pts, str, h) {
    return { id: id(), type: 'leader', layerId: 'dim', points: pts.map(p => ({ x: p[0], y: p[1] })), text: str, height: h || 7, arrowStyle: 'arrow', lineWidth: 0.18 };
  }
  function hatch(pts, spacing) {
    return { id: id(), type: 'hatch', layerId: 'hatch', shape: 'poly', points: pts.map(p => ({ x: p[0], y: p[1] })), pattern: 'diag45', spacing: spacing || 6, opacity: 0.55, lineWidth: 0.13 };
  }

  /* ---------- 従来サンプル：フランジプレート ---------- */
  function getFlangeEntities() {
    return [
      { id: id(), type: 'rect', layerId: '0', x: -80, y: -50, w: 160, h: 100, lineType: 'continuous', lineWidth: 0.35 },
      { id: id(), type: 'circle', layerId: '0', cx: 0, cy: 0, r: 28, lineType: 'continuous', lineWidth: 0.35 },
      { id: id(), type: 'circle', layerId: 'hidden', cx: 0, cy: 0, r: 34, lineType: 'dashed', lineWidth: 0.18 },
      { id: id(), type: 'circle', layerId: '0', cx: -60, cy: -32, r: 6, lineType: 'continuous', lineWidth: 0.25 },
      { id: id(), type: 'circle', layerId: '0', cx: 60, cy: -32, r: 6, lineType: 'continuous', lineWidth: 0.25 },
      { id: id(), type: 'circle', layerId: '0', cx: 60, cy: 32, r: 6, lineType: 'continuous', lineWidth: 0.25 },
      { id: id(), type: 'circle', layerId: '0', cx: -60, cy: 32, r: 6, lineType: 'continuous', lineWidth: 0.25 },
      { id: id(), type: 'line', layerId: 'center', x1: -95, y1: 0, x2: 95, y2: 0, lineType: 'center', lineWidth: 0.18 },
      { id: id(), type: 'line', layerId: 'center', x1: 0, y1: -65, x2: 0, y2: 65, lineType: 'center', lineWidth: 0.18 },
      { id: id(), type: 'dim', layerId: 'dim', x1: -80, y1: 50, x2: 80, y2: 50, offset: 18, lineWidth: 0.18 },
      { id: id(), type: 'dim', layerId: 'dim', x1: 80, y1: -50, x2: 80, y2: 50, offset: -18, lineWidth: 0.18 },
      { id: id(), type: 'leader', layerId: 'dim', points: [{ x: 60, y: 32 }, { x: 96, y: 62 }], text: '4-Φ12 通し穴', height: 7, arrowStyle: 'arrow', lineWidth: 0.18 },
      { id: id(), type: 'text', layerId: 'dim', x: -80, y: -72, text: 'FLANGE PLATE A-101 (SUS304)', height: 7 }
    ];
  }

  /* ---------- 1. 機械フランジ部品図（正面図＋A-A断面図） ---------- */
  function getFlangeMechEntities() {
    const e = [];
    const fx = -110, fy = 10; // 正面図の中心
    e.push(circle(fx, fy, 65));                       // 外形 Φ130
    e.push(circle(fx, fy, 30));                       // 貫通穴 Φ60
    e.push(circle(fx, fy, 50, 'center', 0.18, 'center')); // PCD Φ100
    for (let i = 0; i < 6; i++) {
      const a = i * 60 * D2R;
      e.push(circle(fx + 50 * Math.cos(a), fy + 50 * Math.sin(a), 6, '0', 0.25)); // 6-Φ12
    }
    e.push(cen(fx - 80, fy, fx + 80, fy));
    e.push(cen(fx, fy - 80, fx, fy + 80));
    // 断面図（軸は水平、中心 y=10）。板 x:30..54（厚さ24）、ハブ x:54..78
    e.push(rect(30, fy - 65, 24, 130));               // 板の外形
    e.push(line(54, fy + 37.5, 78, fy + 37.5));       // ハブ上面 Φ75
    e.push(line(78, fy - 37.5, 78, fy + 37.5));       // ハブ端面
    e.push(line(54, fy - 37.5, 78, fy - 37.5));       // ハブ下面
    e.push(line(30, fy + 30, 78, fy + 30));           // 穴 Φ60 上
    e.push(line(30, fy - 30, 78, fy - 30));           // 穴 Φ60 下
    e.push(line(30, fy + 44, 54, fy + 44));           // ボルト穴壁
    e.push(line(30, fy + 56, 54, fy + 56));
    e.push(line(30, fy - 56, 54, fy - 56));
    e.push(line(30, fy - 44, 54, fy - 44));
    // ハッチング（材料部）
    e.push(hatch([[30, fy + 56], [54, fy + 56], [54, fy + 65], [30, fy + 65]]));
    e.push(hatch([[30, fy + 30], [54, fy + 30], [54, fy + 44], [30, fy + 44]]));
    e.push(hatch([[54, fy + 30], [78, fy + 30], [78, fy + 37.5], [54, fy + 37.5]]));
    e.push(hatch([[30, fy - 65], [54, fy - 65], [54, fy - 56], [30, fy - 56]]));
    e.push(hatch([[30, fy - 44], [54, fy - 44], [54, fy - 30], [30, fy - 30]]));
    e.push(hatch([[54, fy - 37.5], [78, fy - 37.5], [78, fy - 30], [54, fy - 30]]));
    e.push(cen(20, fy, 92, fy));
    // 注記・寸法
    e.push(leader([[fx + 46, fy + 46], [-20, 95]], 'Φ130'));
    e.push(leader([[fx - 35, fy + 35], [-195, 78]], 'PCD Φ100'));
    e.push(leader([[fx + 21, fy - 21], [-55, -72]], 'Φ60 貫通'));
    e.push(leader([[fx + 50, fy], [-2, -52]], '6-Φ12'));
    e.push(dim(30, fy - 65, 54, fy - 65, -18));       // 板厚 24
    e.push(dim(54, fy + 65, 78, fy + 65, 16));        // ハブ長さ 24
    e.push(text(fx - 65, fy - 100, '正面図'));
    e.push(text(30, fy + 88, 'A-A 断面図'));
    e.push(text(-195, -118, 'フランジ部品図　材質：SUS304', 8));
    return e;
  }

  /* ---------- 2. 機械軸受ブラケット三面図 ---------- */
  function getBracket3ViewEntities() {
    const e = [];
    // 正面図
    e.push(rect(-80, 0, 160, 20));                    // ベース
    e.push(line(-20, 20, 20, 20));
    e.push(line(20, 20, 20, 84));
    e.push(line(-20, 20, -20, 84));
    e.push(arc(0, 84, 20, 0, 180));                   // 立壁の頂部
    e.push(circle(0, 80, 25));                        // 軸受穴 Φ50
    e.push(circle(0, 80, 19, 'hidden', 0.18, 'dashed')); // 内径 Φ38（隠れ線）
    e.push(poly([[20, 20], [54, 20], [20, 54]], true));   // リブ右
    e.push(poly([[-20, 20], [-54, 20], [-20, 54]], true)); // リブ左
    e.push(cen(0, -12, 0, 118));
    e.push(cen(-95, 80, 95, 80));
    e.push(dim(-80, 0, 80, 0, -16));                  // 全幅 160
    e.push(dim(80, 0, 80, 104, -16));                 // 全高 104
    e.push(leader([[18, 97], [66, 118]], 'Φ50'));
    e.push(text(-80, -50, '正面図'));
    // 平面図（正面図の下、中心 y=-190）
    e.push(rect(-80, -225, 160, 70));                 // ベース
    e.push(rect(-20, -208, 40, 36));                  // 立壁（厚さ36）
    e.push(hid(-25, -225, -25, -155));                // 軸受穴（隠れ線）
    e.push(hid(25, -225, 25, -155));
    e.push(circle(-60, -172, 6, '0', 0.25));          // 基礎ボルト穴 4-Φ12
    e.push(circle(60, -172, 6, '0', 0.25));
    e.push(circle(-60, -208, 6, '0', 0.25));
    e.push(circle(60, -208, 6, '0', 0.25));
    e.push(cen(-74, -172, -46, -172)); e.push(cen(-60, -186, -60, -158));
    e.push(cen(46, -208, 74, -208)); e.push(cen(60, -222, 60, -194));
    e.push(dim(80, -225, 80, -155, -14));             // 奥行き 70
    e.push(leader([[64, -166], [112, -148]], '4-Φ12'));
    e.push(text(-80, -262, '平面図'));
    // 側面図（正面図の右）
    e.push(rect(190, 0, 70, 20));                     // ベース
    e.push(line(207, 20, 207, 84));
    e.push(line(243, 20, 243, 84));
    e.push(arc(225, 84, 18, 0, 180));
    e.push(hid(207, 55, 243, 55));                    // 軸受穴（隠れ線）
    e.push(hid(207, 105, 243, 105));
    e.push(cen(225, -12, 225, 118));
    e.push(text(190, -50, '側面図'));
    e.push(text(-80, -292, '軸受ブラケット　材質：FC250', 8));
    return e;
  }

  /* ---------- 3. 自動車（スポーツセダン）三面図 ---------- */
  function getCar3ViewEntities() {
    const e = [];
    // 側面図（全長 約4500、ホイールベース 2200）
    e.push(poly([[120, 320], [160, 640], [420, 760], [900, 830], [1500, 860], [2050, 1240], [2450, 1310], [3050, 1300], [3650, 1240], [4250, 1010], [4480, 880], [4520, 620], [4480, 320]], false));
    e.push(line(120, 320, 705, 320));
    e.push(line(1495, 320, 2905, 320));
    e.push(line(3695, 320, 4480, 320));
    e.push(arc(1100, 330, 395, 0, 180));              // ホイールアーチ後
    e.push(arc(3300, 330, 395, 0, 180));              // ホイールアーチ前
    e.push(circle(1100, 330, 330));                   // 後輪
    e.push(circle(1100, 330, 200, '0', 0.25));
    e.push(circle(1100, 330, 60, '0', 0.25));
    e.push(circle(3300, 330, 330));                   // 前輪
    e.push(circle(3300, 330, 200, '0', 0.25));
    e.push(circle(3300, 330, 60, '0', 0.25));
    e.push(poly([[2150, 1220], [2500, 1280], [3000, 1270], [3600, 1210]], false)); // ガラス下端
    e.push(line(2750, 1275, 2750, 880));              // Bピラー
    e.push(poly([[1620, 855], [2500, 900], [3400, 905], [4200, 990]], false));     // ベルトライン
    e.push(line(2500, 900, 2500, 420));               // 前ドア後端
    e.push(line(3400, 905, 3400, 420));               // 後ドア後端
    e.push(line(2580, 840, 2700, 840));               // ドアハンドル
    e.push(line(3080, 845, 3200, 845));
    e.push(poly([[180, 600], [330, 640], [320, 560], [190, 540]], true));  // ヘッドライト
    e.push(poly([[4380, 860], [4500, 840], [4505, 760], [4390, 770]], true)); // テールランプ
    e.push(poly([[1980, 1060], [2060, 1120], [2100, 1060]], false));      // ドアミラー
    e.push(text(120, 1480, '側面図', 130));
    // 平面図（中心 y=3400）
    e.push(poly([[300, 3050], [300, 3750], [500, 4200], [1200, 4325], [3400, 4325], [4100, 4200], [4300, 3750], [4300, 3050], [4100, 2600], [3400, 2475], [1200, 2475], [500, 2600]], true));
    e.push(line(1900, 2560, 1900, 4240));             // フロントガラス
    e.push(line(3500, 2620, 3500, 4180));             // リアガラス
    e.push(rect(2150, 2725, 1200, 1350));             // ルーフ
    e.push(cen(150, 3400, 4450, 3400));
    e.push(text(300, 4520, '平面図', 130));
    // 正面図（中心 x=6165）
    e.push(poly([[5240, 300], [5280, 880], [5440, 1180], [5620, 1330], [6710, 1330], [6890, 1180], [7050, 880], [7090, 300]], false));
    e.push(line(5240, 300, 7090, 300));
    e.push(rect(5300, 0, 240, 640));                  // 左タイヤ
    e.push(rect(6790, 0, 240, 640));                  // 右タイヤ
    e.push(poly([[5620, 1300], [5890, 1010], [6440, 1010], [6710, 1300]], false)); // フロントガラス
    e.push(rect(5400, 690, 300, 110));                // ヘッドライト左
    e.push(rect(6630, 690, 300, 110));                // ヘッドライト右
    e.push(rect(5865, 560, 600, 90));                 // グリル
    e.push(line(5280, 430, 7050, 430));               // バンパーライン
    e.push(cen(6165, -60, 6165, 1420));
    e.push(text(5240, 1480, '正面図', 130));
    // 寸法・タイトル
    e.push(dim(120, 0, 4520, 0, -280));               // 全長
    e.push(dim(1100, 0, 3300, 0, -150));              // ホイールベース
    e.push(dim(4520, 0, 4520, 1330, -220));           // 全高
    e.push(text(120, -620, 'スポーツセダン　全長4400×全幅1850×全高1330', 150));
    return e;
  }

  /* ---------- 4. 木造2階建住宅 三面図（正面・側面立面＋屋根伏図） ---------- */
  function getHouse3ViewEntities() {
    const e = [];
    // 正面図（南立面）幅9100
    e.push(poly([[0, 0], [9100, 0], [9100, 5400], [4550, 8100], [0, 5400]], true));
    e.push(line(0, 2800, 9100, 2800));                // 2階床ライン
    e.push(line(600, 5400, 4550, 7500));              // 屋根の割り付け線
    e.push(line(8500, 5400, 4550, 7500));
    e.push(line(-300, 0, 9400, 0, '0', 0.5));         // 地盤面
    e.push(rect(800, 900, 1800, 1400));               // 1階窓（左）
    e.push(line(1700, 900, 1700, 2300));
    e.push(line(800, 1600, 2600, 1600));
    e.push(rect(6500, 900, 1800, 1400));              // 1階窓（右）
    e.push(line(7400, 900, 7400, 2300));
    e.push(line(6500, 1600, 8300, 1600));
    e.push(rect(4100, 0, 900, 2100));                 // 玄関ドア
    e.push(circle(4880, 1050, 40, '0', 0.25));        // ドアノブ
    e.push(poly([[3900, 2300], [5300, 2300], [5200, 2520], [4000, 2520]], false)); // ポーチ屋根
    e.push(line(3980, 0, 3980, 2300));                // ポーチ柱
    e.push(line(5220, 0, 5220, 2300));
    e.push(rect(1000, 3400, 1600, 1300));             // 2階窓（左）
    e.push(line(1800, 3400, 1800, 4700));
    e.push(line(1000, 4050, 2600, 4050));
    e.push(rect(6500, 3400, 1600, 1300));             // 2階窓（右）
    e.push(line(7300, 3400, 7300, 4700));
    e.push(line(6500, 4050, 8100, 4050));
    e.push(rect(4300, 3400, 500, 900));               // 2階小窓
    e.push(dim(0, 0, 9100, 0, -500));                 // 全幅
    e.push(dim(9100, 0, 9100, 2800, -450));           // 1階高
    e.push(dim(9100, 2800, 9100, 5400, -900));        // 2階高
    e.push(dim(9100, 5400, 9100, 8100, -1350));       // 屋根高
    e.push(text(0, -1250, '正面図（南立面図）', 300));
    // 側面図（東立面）x:11500..18780
    e.push(poly([[11500, 0], [18780, 0], [18780, 5400], [15140, 8100], [11500, 5400]], true));
    e.push(line(11500, 2800, 18780, 2800));
    e.push(line(11200, 0, 19080, 0, '0', 0.5));
    e.push(rect(12300, 900, 1500, 1400));
    e.push(line(13050, 900, 13050, 2300));
    e.push(line(12300, 1600, 13800, 1600));
    e.push(rect(16000, 3400, 1500, 1300));
    e.push(line(16750, 3400, 16750, 4700));
    e.push(line(16000, 4050, 17500, 4050));
    e.push(rect(16500, 0, 900, 2100));                // 勝手口
    e.push(text(11500, -1250, '側面図（東立面図）', 300));
    // 屋根伏図（下段）
    e.push(rect(0, -7580, 9100, 7280));
    e.push(line(0, -3940, 9100, -3940));              // 棟
    e.push(line(0, -7580, 4550, -3940));              // 隅棟
    e.push(line(0, -300, 4550, -3940));
    e.push(line(9100, -7580, 4550, -3940));
    e.push(line(9100, -300, 4550, -3940));
    e.push(text(0, -8450, '屋根伏図', 300));
    e.push(text(0, -9350, '木造2階建住宅　1階 2800／2階 2600／軒高 5400', 320));
    return e;
  }

  /* ---------- 5. 2LDK 住宅平面間取り図 ---------- */
  function getFloorPlan2LDKEntities() {
    const e = [];
    const W = 0.35;
    e.push(rect(0, 0, 8190, 6370, '0', 0.5));         // 外壁（外側）
    e.push(rect(100, 100, 7990, 6170));               // 外壁（内側）
    // 間仕切り壁
    e.push(line(5000, 100, 5000, 2800));              // 縦壁 x=5000
    e.push(line(5000, 3600, 5000, 4400));
    e.push(line(5000, 5200, 5000, 6270));
    e.push(line(3600, 4200, 3600, 5000));             // 縦壁 x=3600
    e.push(line(3600, 5800, 3600, 6270));
    e.push(line(100, 3600, 2000, 3600));              // 横壁 y=3600
    e.push(line(2800, 3600, 5000, 3600));
    e.push(line(100, 4200, 3600, 4200));              // 横壁 y=4200
    e.push(line(5000, 3000, 6200, 3000));             // 横壁 y=3000
    e.push(line(7000, 3000, 8090, 3000));
    e.push(line(3600, 4700, 5000, 4700));             // 横壁 y=4700
    e.push(line(4300, 4700, 4300, 6270));             // 浴室／WC境
    e.push(line(4300, 5600, 5000, 5600));             // WC／洗面境
    e.push(line(6550, 100, 6550, 1100));              // 玄関境
    e.push(line(6550, 1100, 7300, 1100));
    // 窓（外壁上の3本線）
    const win = (x1, y1, x2, y2) => {
      for (let i = 0; i < 3; i++) {
        const t = 20 + i * 30;
        if (x1 === x2) e.push(line(x1 - 50 + t, y1, x1 - 50 + t, y2, '0', 0.18));
        else e.push(line(x1, y1 - 50 + t, x2, y1 - 50 + t, '0', 0.18));
      }
    };
    win(1200, 0, 3000, 0);                            // 南面（LDK）
    win(800, 6370, 2400, 6370);                       // 北面（洋室2）
    win(5400, 6370, 7000, 6370);                      // 北面（洋室1）
    win(8190, 3800, 8190, 5400);                      // 東面（洋室1）
    // ドア（扉＋開き弧）
    e.push(line(6900, 100, 6900, 1000));              // 玄関ドア
    e.push(arc(6900, 100, 900, 0, 90, '0', 0.25));
    e.push(line(5000, 3600, 5800, 3600));             // LDK→和室
    e.push(arc(5000, 3600, 800, 270, 360, '0', 0.25));
    e.push(line(2000, 4200, 2000, 5000));             // 洋室2
    e.push(arc(2000, 4200, 800, 0, 90, '0', 0.25));
    e.push(line(6200, 3000, 6200, 3800));             // 洋室1
    e.push(arc(6200, 3000, 800, 0, 90, '0', 0.25));
    e.push(line(3600, 5000, 4400, 5000));             // 浴室
    e.push(arc(3600, 5000, 800, 0, 90, '0', 0.25));
    // キッチン（LDK左壁沿い）
    e.push(rect(100, 1800, 600, 1700));
    e.push(rect(160, 2400, 480, 700));                // シンク
    e.push(circle(400, 3250, 100, '0', 0.25));        // コンロ
    e.push(circle(400, 2980, 65, '0', 0.25));
    // ダイニングセット
    e.push(rect(2200, 1200, 1600, 900));
    e.push(rect(2400, 950, 350, 200, '0', 0.25));
    e.push(rect(3200, 950, 350, 200, '0', 0.25));
    e.push(rect(2400, 2150, 350, 200, '0', 0.25));
    e.push(rect(3200, 2150, 350, 200, '0', 0.25));
    e.push(rect(3800, 350, 1100, 420));               // ソファ
    e.push(line(3800, 560, 4900, 560, '0', 0.25));
    // 浴室・WC・洗面
    e.push(rect(3650, 4800, 550, 1200));              // 浴槽
    e.push(circle(3980, 6120, 70, '0', 0.25));        // シャワー
    e.push(ellipse(4650, 5100, 180, 260));            // 便器
    e.push(rect(4470, 5430, 360, 140));               // 便器タンク
    e.push(rect(4350, 5900, 600, 350));               // 洗面台
    e.push(circle(4650, 6075, 110, '0', 0.25));
    // 洋室1ベッド／洋室2デスク
    e.push(rect(6300, 5100, 1500, 1100));
    e.push(rect(6450, 5950, 1200, 220, '0', 0.25));   // 枕
    e.push(rect(200, 5800, 1200, 400));
    e.push(circle(800, 5350, 180, '0', 0.25));        // 椅子
    // 和室（畳の目安）
    e.push(rect(5100, 1300, 2890, 1600, '0', 0.18));
    e.push(line(6545, 1300, 6545, 2900, '0', 0.18));
    e.push(line(5100, 2100, 7990, 2100, '0', 0.18));
    // 部屋名
    e.push(text(2150, 3250, 'LDK 12帖', 230));
    e.push(text(6050, 2550, '和室 6帖', 230));
    e.push(text(6050, 5900, '洋室 6帖', 230));
    e.push(text(650, 5900, '洋室 6帖', 230));
    e.push(text(3680, 6180, '浴室', 150));
    e.push(text(4480, 4950, 'WC', 150));
    e.push(text(4420, 6180, '洗面', 150));
    e.push(text(3750, 4400, '洗面・脱衣', 170));
    e.push(text(6850, 500, '玄関', 200));
    // 寸法・タイトル
    e.push(dim(0, 0, 8190, 0, -450));
    e.push(dim(8190, 0, 8190, 6370, -450));
    e.push(text(0, -1150, '2LDK 住宅平面図　間口8190×奥行6370', 260));
    return e;
  }

  /* ---------- 6. 平歯車図（歯形＋仕様） ---------- */
  function getGearEntities() {
    const e = [];
    const m = 4, z = 18;                              // モジュール4・歯数18
    const rp = m * z / 2;                             // ピッチ円半径 36
    const rt = rp + m;                                // 歯先円半径 40
    const rr = rp - 1.25 * m;                         // 歯元円半径 31
    const hp = Math.PI / z;                           // 半ピッチ角
    const pts = [];
    for (let i = 0; i < z; i++) {
      const c = i * 2 * hp;
      const P = (ang, r) => [r * Math.cos(c + ang), r * Math.sin(c + ang)];
      pts.push(P(-0.55 * hp, rr), P(-0.38 * hp, rp), P(-0.22 * hp, rt),
               P(0.22 * hp, rt), P(0.38 * hp, rp), P(0.55 * hp, rr));
    }
    e.push(poly(pts, true));                          // 歯形
    e.push(circle(0, 0, rp, 'center', 0.18, 'center')); // ピッチ円
    e.push(circle(0, 0, rr, 'hidden', 0.18, 'dashed')); // 歯元円
    e.push(circle(0, 0, 22));                         // ハブ外形
    e.push(circle(0, 0, 10));                         // 軸穴 Φ20
    e.push(line(-3, 10, -3, 14.5));                   // キー溝
    e.push(line(3, 10, 3, 14.5));
    e.push(line(-3, 14.5, 3, 14.5));
    e.push(cen(-55, 0, 55, 0));
    e.push(cen(0, -55, 0, 55));
    // 側面（A-A断面、歯幅20、x:110..130）
    e.push(rect(110, -40, 20, 80));
    e.push(line(104, -22, 110, -22));                 // ハブ
    e.push(line(104, 22, 110, 22));
    e.push(line(104, -22, 104, 22));
    e.push(hid(110, -10, 130, -10));                  // 軸穴（隠れ線）
    e.push(hid(110, 10, 130, 10));
    e.push(hatch([[110, 10], [130, 10], [130, 40], [110, 40]], 4));
    e.push(hatch([[110, -40], [130, -40], [130, -10], [110, -10]], 4));
    e.push(hatch([[104, 10], [110, 10], [110, 22], [104, 22]], 4));
    e.push(hatch([[104, -22], [110, -22], [110, -10], [104, -10]], 4));
    e.push(cen(95, 0, 145, 0));
    e.push(dim(110, -40, 130, -40, -14));             // 歯幅 20
    e.push(leader([[28, 28], [72, 62]], 'Φ80 歯先円'));
    e.push(leader([[-24, -22], [-72, -56]], 'Φ62 歯元円'));
    // 仕様表（テキスト）
    const spec = ['平歯車　仕様', 'モジュール　m = 4', '歯数　z = 18', 'ピッチ円直径　Φ72',
      '歯先円直径　Φ80', '歯元円直径　Φ62', '歯幅　20', '圧力角　20°', '材質　S45C', '熱処理　高周波焼入'];
    spec.forEach((s, i) => e.push(text(165, 62 - i * 15, s, i === 0 ? 9 : 8)));
    e.push(text(-55, -88, '平歯車図', 9));
    return e;
  }

  /* ---------- 7. 鉄骨トラス梁 構造図 ---------- */
  function getTrussEntities() {
    const e = [];
    const span = 12000, panel = 2000, h = 1500;
    e.push(line(0, 0, span, 0, '0', 0.5));            // 下弦材
    e.push(line(0, h, span, h, '0', 0.5));            // 上弦材
    for (let i = 0; i <= 6; i++) e.push(line(i * panel, 0, i * panel, h)); // 垂直材・端柱
    for (let i = 0; i < 3; i++) e.push(line(i * panel, h, (i + 1) * panel, 0));       // 斜材（左半分）
    for (let i = 3; i < 6; i++) e.push(line((i + 1) * panel, h, i * panel, 0));       // 斜材（右半分）
    for (let i = 0; i <= 6; i++) {                    // 節点
      e.push(circle(i * panel, 0, 55, '0', 0.25));
      e.push(circle(i * panel, h, 55, '0', 0.25));
    }
    // 支点：左＝ピン、右＝ローラー
    e.push(poly([[0, -20], [-160, -260], [160, -260]], true));
    e.push(line(-320, -260, 320, -260, '0', 0.5));
    e.push(hatch([[-320, -260], [320, -260], [320, -350], [-320, -350]], 90));
    e.push(poly([[span, -20], [span - 160, -260], [span + 160, -260]], true));
    e.push(circle(span - 70, -305, 40, '0', 0.25));
    e.push(circle(span + 70, -305, 40, '0', 0.25));
    e.push(line(span - 320, -350, span + 320, -350, '0', 0.5));
    // 荷重（上弦節点に集中荷重 P）
    for (let i = 1; i < 6; i++) {
      const x = i * panel;
      e.push(line(x, 2150, x, 1580));
      e.push(poly([[x, 1500], [x - 60, 1630], [x + 60, 1630]], true));
      e.push(text(x - 55, 2280, 'P', 200));
    }
    e.push(text(9300, 2450, '節点荷重 P = 20kN', 210));
    // 寸法
    for (let i = 0; i < 6; i++) e.push(dim(i * panel, 0, (i + 1) * panel, 0, -450));
    e.push(dim(0, 0, span, 0, -1000));                // 全スパン
    e.push(dim(span, 0, span, h, -450));              // トラス高さ
    // 部材注記
    e.push(text(150, 1680, '上弦材 H-200×200', 200));
    e.push(leader([[5000, 720], [5700, -320]], '斜材 L-75×75', 190));
    e.push(text(150, -1500, '下弦材 H-200×200', 200));
    e.push(text(0, -2050, '鉄骨トラス梁　構造図　スパン 12m（6パネル×2m）', 250));
    return e;
  }

  /* ---------- 8. 電動機制御シーケンス回路図 ---------- */
  function getCircuitEntities() {
    const e = [];
    const vl = (x, y1, y2) => e.push(line(x, y1, x, y2));
    // 接点記号（200の高さを使う。yTopから下向きに配置）
    const contactNO = (x, yTop) => {                  // a接点（ノーマルオープン）
      vl(x, yTop, yTop - 30);
      e.push(circle(x, yTop - 45, 14, '0', 0.25));
      e.push(line(x, yTop - 58, x + 75, yTop - 132)); // 開いたブレード
      e.push(circle(x, yTop - 148, 14, '0', 0.25));
      vl(x, yTop - 162, yTop - 200);
    };
    const contactNC = (x, yTop) => {                  // b接点（ノーマルクローズ）
      vl(x, yTop, yTop - 30);
      e.push(circle(x, yTop - 45, 14, '0', 0.25));
      e.push(line(x - 68, yTop - 97, x + 68, yTop - 97)); // 閉じたブレード
      vl(x, yTop - 45, yTop - 97);
      vl(x, yTop - 148, yTop - 97);
      e.push(circle(x, yTop - 148, 14, '0', 0.25));
      vl(x, yTop - 162, yTop - 200);
    };
    const lamp = (x, label, sub) => {
      e.push(circle(x, 300, 70));
      e.push(line(x - 50, 250, x + 50, 350));
      e.push(line(x - 50, 350, x + 50, 250));
      vl(x, 230, 0);
      e.push(text(x + 90, 270, label, 100));
      if (sub) e.push(text(x + 90, 400, sub, 90));
    };
    // 制御回路：電源レール
    e.push(line(100, 1000, 3100, 1000, '0', 0.5));
    e.push(line(100, 0, 3100, 0, '0', 0.5));
    e.push(text(110, 1080, 'R', 90));
    e.push(text(110, -170, 'S', 90));
    e.push(text(2350, 1130, '制御電源 AC200V', 110));
    // 第1分岐：ブレーカ→停止PB→起動PB（自己保持）→MCコイル
    vl(500, 1000, 930);
    e.push(rect(460, 830, 80, 100));
    e.push(line(460, 830, 540, 930, '0', 0.25));
    vl(500, 830, 800);
    contactNC(500, 800);                              // 停止 PB1
    e.push(text(580, 690, 'PB1 停止', 100));
    contactNO(500, 600);                              // 起動 PB2
    e.push(text(580, 490, 'PB2 起動', 100));
    e.push(line(500, 600, 660, 600));                 // 自己保持の並列分岐
    contactNO(660, 600);                              // MC a接点
    e.push(line(660, 400, 500, 400));
    e.push(text(750, 480, 'MC a接点', 100));
    vl(500, 400, 300);
    e.push(circle(500, 230, 70));                     // MCコイル
    e.push(text(600, 200, 'MC 電磁接触器', 100));
    vl(500, 160, 0);
    // 第2分岐：運転表示ランプ
    vl(1400, 1000, 830);
    contactNO(1400, 830);
    e.push(text(1490, 720, 'MC a接点', 90));
    vl(1400, 630, 370);
    lamp(1400, 'GL 運転');
    // 第3分岐：停止表示ランプ
    contactNC(1900, 1000);
    e.push(text(1990, 880, 'MC b接点', 90));
    vl(1900, 800, 370);
    lamp(1900, 'RL 停止');
    // 第4分岐：過負荷表示ランプ
    contactNC(2400, 1000);
    e.push(text(2490, 880, 'THR 接点', 90));
    vl(2400, 800, 370);
    lamp(2400, 'OL 過負荷');
    // 主回路（三相）
    [-500, -700, -900].forEach((y, i) => {
      e.push(line(100, y, 3100, y, '0', 0.5));
      e.push(text(110, y + 45, 'L' + (i + 1), 90));
      e.push(rect(600, y - 40, 90, 80));              // 配線用遮断器
      e.push(line(810, y, 880, y));                   // MC主接点
      e.push(line(880, y, 950, y - 60, '0', 0.25));
      e.push(line(950, y, 1030, y));
      e.push(rect(1200, y - 40, 110, 80));            // サーマルリレー
    });
    e.push(circle(1650, -700, 190));                  // 電動機
    e.push(text(1590, -640, 'M', 130));
    e.push(line(1310, -500, 1480, -615));
    e.push(line(1310, -700, 1460, -700));
    e.push(line(1310, -900, 1480, -785));
    vl(1650, -890, -950);                             // 接地
    e.push(line(1590, -950, 1710, -950));
    e.push(line(1610, -975, 1690, -975));
    e.push(line(1630, -1000, 1670, -1000));
    e.push(text(1420, -1010, '三相電動機 3.7kW', 110));
    e.push(text(100, -1300, '電動機制御回路（自己保持回路）', 140));
    return e;
  }

  /* ---------- 9. プラント配管アイソメ図 ---------- */
  function getPipingEntities() {
    const e = [];
    const P = (x, y, z) => [(x - y) * 0.866, (x + y) * 0.5 + z]; // アイソメ投影
    const pipe = (a, b) => { const p = P(...a), q = P(...b); e.push(line(p[0], p[1], q[0], q[1], '0', 0.5)); };
    const joint = (a) => { const p = P(...a); e.push(circle(p[0], p[1], 26, '0', 0.25)); };
    // バルブ記号（配管方向に沿った蝶ネクタイ形）
    const valve = (a, b, t, ball) => {
      const p = P(...a), q = P(...b);
      const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy);
      const ux = dx / len, uy = dy / len, vx = -uy, vy = ux;
      const mx = p[0] + dx * t, my = p[1] + dy * t, s = 95, w = 68;
      e.push(poly([[mx - ux * s, my - uy * s], [mx + vx * w, my + vy * w], [mx - vx * w, my - vy * w]], true, '0', 0.3));
      e.push(poly([[mx + ux * s, my + uy * s], [mx + vx * w, my + vy * w], [mx - vx * w, my - vy * w]], true, '0', 0.3));
      if (ball) {
        e.push(circle(mx, my, 52, '0', 0.3));
        e.push(line(mx, my, mx + 130, my + 90, '0', 0.3));  // レバーハンドル
      } else {
        e.push(line(mx, my, mx, my + 170, '0', 0.3));       // バルブステム
        e.push(ellipse(mx, my + 195, 95, 30, '0', 0.3));    // ハンドル
      }
      return [mx, my];
    };
    // タンク（円筒）※原点の手前
    e.push(ellipse(-693, -400, 520, 300));
    e.push(ellipse(-693, 800, 520, 300));
    e.push(line(-1213, -400, -1213, 800));
    e.push(line(-173, -400, -173, 800));
    e.push(line(-173, 100, 0, 0));                    // タンクから配管へ
    e.push(leader([[-1000, 800], [-1500, 1250]], 'タンク T-1', 120));
    // 配管ルート
    pipe([0, 0, 0], [3000, 0, 0]);
    pipe([3000, 0, 0], [3000, 2000, 0]);
    pipe([3000, 2000, 0], [3000, 2000, 1500]);
    pipe([3000, 2000, 1500], [1200, 2000, 1500]);
    pipe([1200, 2000, 1500], [1200, 2000, 600]);
    [[3000, 0, 0], [3000, 2000, 0], [3000, 2000, 1500], [1200, 2000, 1500]].forEach(joint);
    // ポンプ（A→B の途中）
    const pp = P(1100, 0, 0);
    e.push(ellipse(pp[0], pp[1], 150, 95, '0', 0.4));
    e.push(text(pp[0] - 60, pp[1] - 260, 'P-1 ポンプ', 110));
    // バルブ2種
    const v1 = valve([3000, 0, 0], [3000, 2000, 0], 0.5, false);
    e.push(leader([[v1[0], v1[1]], [2350, 2650]], 'ゲートバルブ V-1', 110));
    const v2 = valve([3000, 2000, 1500], [1200, 2000, 1500], 0.5, true);
    e.push(leader([[v2[0], v2[1]], [600, 3950]], 'ボールバルブ V-2', 110));
    // 熱交換器（縦配管の途中）
    e.push(poly([[-803, 2400], [-583, 2400], [-583, 2900], [-803, 2900]], true, '0', 0.4));
    e.push(line(-803, 2550, -583, 2550, '0', 0.25));
    e.push(line(-803, 2750, -583, 2750, '0', 0.25));
    e.push(leader([[-803, 2650], [-1500, 2950]], '熱交換器 E-1', 110));
    // 流れ矢印
    const fa = P(1900, 0, 0);
    e.push(poly([[fa[0] + 120, fa[1] + 69], [fa[0] - 40, fa[1] + 37], [fa[0] - 10, fa[1] - 55]], true, '0', 0.3));
    // 注記
    e.push(text(1150, 900, '配管 Φ100A', 120));
    e.push(text(1050, 700, '3000', 110));
    e.push(text(2050, 1750, '2000', 110));
    e.push(text(950, 3350, '1500', 110));
    e.push(text(-1250, -850, 'プラント配管アイソメ図', 160));
    return e;
  }

  /* ---------- 10. ワークデスク家具 三面図 ---------- */
  function getDesk3ViewEntities() {
    const e = [];
    e.push(line(-60, 0, 2560, 0, '0', 0.5));          // 床ライン
    // 正面図（W1500×H720）
    e.push(rect(0, 700, 1500, 20));                   // 天板
    e.push(rect(60, 20, 420, 680));                   // 引出ユニット
    e.push(line(60, 240, 480, 240));
    e.push(line(60, 460, 480, 460));
    e.push(line(240, 130, 300, 130, '0', 0.25));      // 取っ手
    e.push(line(240, 350, 300, 350, '0', 0.25));
    e.push(line(240, 570, 300, 570, '0', 0.25));
    e.push(rect(1380, 20, 60, 680));                  // 脚パネル
    e.push(hid(480, 300, 1380, 300));                 // 幕板（隠れ線）
    e.push(hid(480, 650, 1380, 650));
    e.push(hid(480, 300, 480, 650));
    e.push(hid(1380, 300, 1380, 650));
    e.push(rect(550, 730, 400, 250));                 // モニター
    e.push(line(700, 720, 800, 720));
    e.push(line(750, 720, 750, 730));
    e.push(line(1200, 720, 1200, 900));               // デスクライト
    e.push(poly([[1150, 900], [1300, 900], [1255, 815], [1195, 815]], true));
    e.push(dim(0, 0, 1500, 0, -60));                  // 幅 1500
    e.push(dim(1500, 0, 1500, 720, -60));             // 高さ 720
    e.push(text(620, -150, '正面図', 9));
    // 平面図（D750、y:1000..1750）
    e.push(rect(0, 1000, 1500, 750));                 // 天板
    e.push(rect(60, 1000, 420, 650));                 // 引出ユニット
    e.push(rect(500, 1450, 500, 250));                // モニター台
    e.push(circle(1300, 1550, 40));                   // 配線穴 Φ80
    e.push(circle(1200, 1620, 55, '0', 0.25));        // ライト台座
    e.push(line(550, 1035, 1250, 1035, '0', 0.18));   // キーボードトレイ
    e.push(dim(1500, 1000, 1500, 1750, -60));         // 奥行き 750
    e.push(text(620, 1830, '平面図', 9));
    // 側面図（x:1700..2450）
    e.push(rect(1700, 700, 750, 20));                 // 天板
    e.push(rect(1760, 20, 420, 680));                 // 引出ユニット側面
    e.push(line(1760, 240, 2180, 240));
    e.push(line(1760, 460, 2180, 460));
    e.push(rect(2330, 20, 60, 680));                  // 脚パネル
    e.push(rect(1950, 730, 60, 250));                 // モニター側面
    e.push(text(1980, -150, '側面図', 9));
    e.push(text(0, -300, 'ワークデスク　W1500×D750×H720　天板 t20', 10));
    return e;
  }

  /* ---------- サンプル一覧 ---------- */
  const SAMPLES = [
    { id: 'flange-mech', name: '機械フランジ部品図', build: getFlangeMechEntities },
    { id: 'bracket-3view', name: '機械軸受ブラケット三面図', build: getBracket3ViewEntities },
    { id: 'car-3view', name: '自動車（スポーツセダン）三面図', build: getCar3ViewEntities },
    { id: 'house-3view', name: '木造2階建住宅 三面図', build: getHouse3ViewEntities },
    { id: 'floorplan-2ldk', name: '2LDK 住宅平面間取り図', build: getFloorPlan2LDKEntities },
    { id: 'gear', name: '平歯車図', build: getGearEntities },
    { id: 'truss', name: '鉄骨トラス梁 構造図', build: getTrussEntities },
    { id: 'circuit', name: '電動機制御シーケンス回路図', build: getCircuitEntities },
    { id: 'piping', name: 'プラント配管アイソメ図', build: getPipingEntities },
    { id: 'desk-3view', name: 'ワークデスク家具 三面図', build: getDesk3ViewEntities },
    { id: 'flange-plate', name: 'フランジプレート（入門）', build: getFlangeEntities }
  ];

  return { getFlangeEntities, SAMPLES };
})();
