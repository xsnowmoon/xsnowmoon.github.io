/* ============================================================
   SELENE 2D CAD 図形ライブラリ
   よく使う部品を「原点基準のエンティティ」として定義し、
   拡大・回転・移動してキャンバスへ配置できるようにする。
   座標はすべて mm、Y軸上向き。部品は原点まわりに描く。
   ============================================================ */
window.CADLibrary = (() => {
  const id = () => window.uid();
  const D2R = Math.PI / 180;

  /* ---------- エンティティ生成ヘルパー（原点基準） ---------- */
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
    return { id: id(), type: 'text', layerId: layerId || 'dim', x, y, text: str, height: h || 100 };
  }
  function hatch(pts, spacing) {
    return { id: id(), type: 'hatch', layerId: 'hatch', shape: 'poly', points: pts.map(p => ({ x: p[0], y: p[1] })), pattern: 'diag45', spacing: spacing || 40, opacity: 0.55, lineWidth: 0.13 };
  }

  /* ---------- 変形（拡大・回転・移動） ---------- */
  function transformEntities(ents, dx, dy, scale, rotDeg) {
    const s = (scale == null || scale === 0) ? 1 : scale;
    const th = (rotDeg || 0) * D2R;
    const cs = Math.cos(th), sn = Math.sin(th);
    const rotN = ((rotDeg || 0) % 360 + 360) % 360;
    const P = (x, y) => {
      const X = x * s, Y = y * s;
      return { x: X * cs - Y * sn + dx, y: X * sn + Y * cs + dy };
    };
    const out = [];
    for (const src of ents) {
      const e = Object.assign({}, src, { id: id() });
      switch (src.type) {
        case 'line': {
          const a = P(src.x1, src.y1), b = P(src.x2, src.y2);
          e.x1 = a.x; e.y1 = a.y; e.x2 = b.x; e.y2 = b.y;
          break;
        }
        case 'rect': {
          if (rotN === 0) {
            const a = P(src.x, src.y), b = P(src.x + src.w, src.y + src.h);
            e.x = Math.min(a.x, b.x); e.y = Math.min(a.y, b.y);
            e.w = Math.abs(b.x - a.x); e.h = Math.abs(b.y - a.y);
          } else {
            const pts = [P(src.x, src.y), P(src.x + src.w, src.y), P(src.x + src.w, src.y + src.h), P(src.x, src.y + src.h)];
            e.type = 'polyline'; e.points = pts; e.closed = true;
            delete e.x; delete e.y; delete e.w; delete e.h;
          }
          break;
        }
        case 'circle': {
          const c = P(src.cx, src.cy);
          e.cx = c.x; e.cy = c.y; e.r = Math.abs(src.r * s);
          break;
        }
        case 'arc': {
          const c = P(src.cx, src.cy);
          e.cx = c.x; e.cy = c.y; e.r = Math.abs(src.r * s);
          e.startAngle = src.startAngle + th; e.endAngle = src.endAngle + th;
          break;
        }
        case 'ellipse': {
          const c = P(src.cx, src.cy);
          e.cx = c.x; e.cy = c.y; e.rx = Math.abs(src.rx * s); e.ry = Math.abs(src.ry * s);
          e.rotation = (src.rotation || 0) + th;
          break;
        }
        case 'polyline':
        case 'spline':
          e.points = (src.points || []).map(p => P(p.x, p.y));
          break;
        case 'text': {
          const p = P(src.x, src.y);
          e.x = p.x; e.y = p.y; e.height = Math.abs((src.height || 100) * s);
          break;
        }
        case 'dim': {
          const a = P(src.x1, src.y1), b = P(src.x2, src.y2);
          e.x1 = a.x; e.y1 = a.y; e.x2 = b.x; e.y2 = b.y; e.offset = (src.offset || 0) * s;
          break;
        }
        case 'leader': {
          e.points = (src.points || []).map(p => P(p.x, p.y));
          e.height = Math.abs((src.height || 100) * s);
          break;
        }
        case 'hatch': {
          if (src.shape === 'circle') {
            const c = P(src.cx, src.cy);
            e.cx = c.x; e.cy = c.y; e.r = Math.abs(src.r * s);
          } else {
            e.points = (src.points || []).map(p => P(p.x, p.y));
          }
          if (src.spacing) e.spacing = Math.abs(src.spacing * s);
          break;
        }
        case 'point': {
          const p = P(src.x, src.y);
          e.x = p.x; e.y = p.y;
          break;
        }
        default: {
          if (typeof src.x === 'number' && typeof src.y === 'number') {
            const p = P(src.x, src.y);
            e.x = p.x; e.y = p.y;
          }
          if (typeof src.cx === 'number' && typeof src.cy === 'number') {
            const c = P(src.cx, src.cy);
            e.cx = c.x; e.cy = c.y;
          }
        }
      }
      out.push(e);
    }
    return out;
  }

  /* ================= 建築 ================= */
  function doorSingle() {           // 片開きドア（幅900、ヒンジが原点）
    return [
      line(-300, 0, 0, 0), line(900, 0, 1200, 0),
      line(0, 0, 0, 900, '0', 0.25),
      arc(0, 0, 900, 0, 90, '0', 0.18)
    ];
  }
  function doorDouble() {           // 両開きドア（幅1800）
    return [
      line(-300, 0, 0, 0), line(1800, 0, 2100, 0),
      line(0, 0, 0, 900, '0', 0.25), arc(0, 0, 900, 0, 90, '0', 0.18),
      line(1800, 0, 1800, 900, '0', 0.25), arc(1800, 0, 900, 90, 180, '0', 0.18)
    ];
  }
  function doorSliding() {          // 引き戸（幅1800）
    return [
      line(-300, 0, 0, 0), line(1800, 0, 2100, 0),
      line(0, -70, 1800, -70, '0', 0.18), line(0, 70, 1800, 70, '0', 0.18),
      rect(60, -45, 880, 90, '0', 0.25),
      rect(880, 5, 880, 90, '0', 0.25)
    ];
  }
  function windowSliding() {        // 引き違い窓（幅1800）
    return [
      line(0, -55, 1800, -55), line(0, 0, 1800, 0), line(0, 55, 1800, 55),
      line(0, -55, 0, 55), line(1800, -55, 1800, 55),
      line(450, -55, 450, 0, '0', 0.25), line(1350, 0, 1350, 55, '0', 0.25),
      line(900, -55, 900, 55, '0', 0.18)
    ];
  }
  function toilet() {               // 便器（平面）
    return [
      rect(-260, 300, 520, 190, '0', 0.25),
      ellipse(0, 0, 235, 340),
      ellipse(0, -10, 150, 235, '0', 0.25)
    ];
  }
  function bath() {                 // 浴槽 1700×750
    return [
      rect(-850, -375, 1700, 750),
      rect(-790, -315, 1580, 630, '0', 0.25),
      circle(640, 0, 42, '0', 0.25)
    ];
  }
  function washbasin() {            // 洗面台 900×500
    return [
      rect(-450, -250, 900, 500),
      ellipse(0, -20, 300, 165, '0', 0.25),
      circle(0, 185, 26, '0', 0.25),
      line(0, 250, 0, 160, '0', 0.25)
    ];
  }
  function kitchen() {              // キッチン（シンク＋コンロ）2700×600
    return [
      rect(-1350, -300, 2700, 600),
      rect(-1150, -210, 950, 420, '0', 0.25),
      rect(-1080, -150, 810, 300, '0', 0.18),
      circle(620, 115, 105, '0', 0.25), circle(620, -125, 75, '0', 0.25),
      circle(1010, 115, 75, '0', 0.25), circle(1010, -125, 95, '0', 0.25)
    ];
  }
  function fridge() {               // 冷蔵庫 700×650
    return [
      rect(-350, -325, 700, 650),
      line(-350, 120, 350, 120, '0', 0.25),
      line(300, 325, 300, 180, '0', 0.25),
      line(300, 60, 300, -280, '0', 0.25)
    ];
  }
  function washer() {               // 洗濯機 640×640
    return [
      rect(-320, -320, 640, 640),
      circle(0, -20, 215, '0', 0.25),
      circle(0, -20, 150, '0', 0.18),
      line(-320, 265, 320, 265, '0', 0.25)
    ];
  }
  function bed() {                  // ベッド（シングル）1000×2000
    return [
      rect(-500, -1000, 1000, 2000),
      rect(-420, 690, 840, 240, '0', 0.25),
      line(-500, 560, 500, 560, '0', 0.18),
      rect(-500, -1000, 1000, 120, '0', 0.25)
    ];
  }
  function sofa() {                 // ソファ 1800×800
    return [
      rect(-900, -400, 1800, 800),
      rect(-900, 180, 1800, 220, '0', 0.25),
      rect(-900, -400, 240, 800, '0', 0.25),
      rect(660, -400, 240, 800, '0', 0.25),
      line(-20, -400, -20, 180, '0', 0.18)
    ];
  }
  function dining() {               // ダイニングセット（テーブル＋椅子4）
    return [
      rect(-750, -450, 1500, 900),
      rect(-580, -800, 420, 300, '0', 0.25), rect(160, -800, 420, 300, '0', 0.25),
      rect(-580, 500, 420, 300, '0', 0.25), rect(160, 500, 420, 300, '0', 0.25),
      line(-580, -650, 580, -650, '0', 0.18), line(-580, 650, 580, 650, '0', 0.18)
    ];
  }
  function stairs() {               // 階段（10段、幅900）
    const e = [rect(0, -450, 2500, 900)];
    for (let i = 1; i < 10; i++) e.push(line(i * 250, -450, i * 250, 450, '0', 0.25));
    e.push(line(150, 0, 2250, 0, 'center', 0.18, 'center'));
    e.push(poly([[2250, 0], [2080, -70], [2080, 70]], true, '0', 0.25));
    e.push(text(300, 120, 'UP', 170));
    return e;
  }

  /* ================= 電気 ================= */
  function swSwitch() {             // スイッチ
    return [
      line(-260, 0, -30, 0), line(190, 0, 260, 0),
      circle(0, 0, 26, '0', 0.3),
      line(0, 0, 165, 105, '0', 0.3),
      circle(190, 0, 26, '0', 0.3)
    ];
  }
  function outlet() {               // コンセント
    return [
      arc(0, 0, 110, 0, 180),
      line(-110, 0, 110, 0),
      line(-45, 20, -45, 95, '0', 0.3), line(45, 20, 45, 95, '0', 0.3),
      line(0, -110, 0, -40, '0', 0.25)
    ];
  }
  function light() {                // 照明（天井灯）
    return [
      circle(0, 0, 130),
      line(-92, -92, 92, 92, '0', 0.25), line(-92, 92, 92, -92, '0', 0.25)
    ];
  }
  function fluor() {                // 蛍光灯 1200×180
    return [
      rect(-600, -90, 1200, 180),
      line(-600, 0, 600, 0, '0', 0.18),
      line(-520, -90, -520, 90, '0', 0.25), line(520, -90, 520, 90, '0', 0.25)
    ];
  }
  function motorSym() {             // モーター記号
    return [
      line(0, 170, 0, 320, '0', 0.4),
      circle(0, 0, 170),
      text(-52, -55, 'M', 160),
      line(0, -170, 0, -320, '0', 0.4)
    ];
  }
  function breaker() {              // ブレーカ
    return [
      rect(-110, -70, 220, 140),
      line(-110, -70, 110, 70, '0', 0.25), line(-110, 70, 110, -70, '0', 0.25),
      line(0, 70, 0, 170, '0', 0.3)
    ];
  }
  function resistor() {             // 抵抗
    return [
      line(-460, 0, -310, 0),
      poly([[-310, 0], [-235, 85], [-85, -85], [65, 85], [215, -85], [310, 0]], false, '0', 0.3),
      line(310, 0, 460, 0)
    ];
  }
  function capacitor() {            // コンデンサ
    return [
      line(-260, 0, -28, 0),
      line(-28, -160, -28, 160, '0', 0.4), line(28, -160, 28, 160, '0', 0.4),
      line(28, 0, 260, 0)
    ];
  }

  /* ================= 機械 ================= */
  function boltFront() {            // ボルト正面（六角頭＋ねじ円）
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = (i * 60 + 30) * D2R;
      pts.push([110 * Math.cos(a), 110 * Math.sin(a)]);
    }
    return [
      poly(pts, true),
      circle(0, 0, 95, '0', 0.25),
      circle(0, 0, 78, 'hidden', 0.18, 'dashed'),
      cen(-150, 0, 150, 0), cen(0, -150, 0, 150)
    ];
  }
  function boltSide() {             // ボルト側面（M16×60相当）
    return [
      rect(-360, -110, 130, 220),                     // 頭（六角の側面）
      line(-360, -70, -230, -70, '0', 0.18), line(-360, 70, -230, 70, '0', 0.18),
      rect(-230, -80, 460, 160),                      // 軸部
      hid(-230, -62, 230, -62), hid(-230, 62, 230, 62), // ねじ谷径
      line(230, -80, 265, -45, '0', 0.25), line(230, 80, 265, 45, '0', 0.25), // 先端面取り
      cen(-420, 0, 320, 0)
    ];
  }
  function nutSide() {              // ナット側面
    return [
      rect(-110, -105, 220, 210),
      line(-110, -105, -70, -65, '0', 0.25), line(110, -105, 70, -65, '0', 0.25),
      line(-110, 105, -70, 65, '0', 0.25), line(110, 105, 70, 65, '0', 0.25),
      hid(-110, -55, 110, -55), hid(-110, 55, 110, 55),
      cen(-170, 0, 170, 0)
    ];
  }
  function bearingSection() {       // ベアリング断面
    return [
      rect(-190, -125, 380, 250),
      rect(-105, -125, 210, 250),
      circle(-148, 0, 40, '0', 0.3), circle(148, 0, 40, '0', 0.3),
      hatch([[-190, 42], [-105, 42], [-105, 125], [-190, 125]], 26),
      hatch([[-190, -125], [-105, -125], [-105, -42], [-190, -42]], 26),
      hatch([[105, 42], [190, 42], [190, 125], [105, 125]], 26),
      hatch([[105, -125], [190, -125], [190, -42], [105, -42]], 26),
      cen(-240, 0, 240, 0)
    ];
  }
  function springSide() {           // ばね側面（コイルばね）
    const top = [], bot = [];
    for (let i = 0; i <= 10; i++) {
      const x = -500 + i * 100;
      top.push([x, (i % 2 === 0) ? 85 : -85]);
      bot.push([x, (i % 2 === 0) ? -85 : 85]);
    }
    return [
      poly(top, false, '0', 0.3),
      poly(bot, false, '0', 0.3),
      line(-500, -85, -500, 85, '0', 0.3), line(500, -85, 500, 85, '0', 0.3),
      cen(-580, 0, 580, 0)
    ];
  }

  /* ================= 配管 ================= */
  function valveGate() {            // ゲートバルブ
    return [
      line(-260, 0, -95, 0, '0', 0.4), line(95, 0, 260, 0, '0', 0.4),
      poly([[-95, 0], [0, 78], [0, -78]], true, '0', 0.3),
      poly([[95, 0], [0, 78], [0, -78]], true, '0', 0.3),
      line(-95, -120, -95, 120, '0', 0.25), line(95, -120, 95, 120, '0', 0.25),
      line(0, 0, 0, 210, '0', 0.3),
      ellipse(0, 235, 120, 34, '0', 0.3)
    ];
  }
  function valveBall() {            // ボールバルブ
    return [
      line(-260, 0, -95, 0, '0', 0.4), line(95, 0, 260, 0, '0', 0.4),
      poly([[-95, 0], [0, 78], [0, -78]], true, '0', 0.3),
      poly([[95, 0], [0, 78], [0, -78]], true, '0', 0.3),
      circle(0, 0, 50, '0', 0.3),
      line(0, 0, 0, 95, '0', 0.3),
      line(0, 95, 185, 165, '0', 0.35)
    ];
  }
  function pumpSym() {              // ポンプ
    return [
      circle(0, 0, 185),
      poly([[0, 95], [-85, -70], [85, -70]], true, '0', 0.3),
      line(-185, 0, -320, 0, '0', 0.4), line(185, 0, 320, 0, '0', 0.4),
      text(-38, -330, 'P', 130)
    ];
  }
  function tankSym() {              // タンク
    return [
      rect(-420, -620, 840, 1240),
      ellipse(0, 620, 420, 105, '0', 0.3),
      line(-420, -80, 420, -80, 'hidden', 0.18, 'dashed'),
      line(-330, -620, -330, -760, '0', 0.3), line(330, -620, 330, -760, '0', 0.3),
      line(420, 200, 560, 200, '0', 0.4)
    ];
  }
  function elbow() {                // エルボ（90°）
    return [
      arc(0, 0, 320, 0, 90, '0', 0.5),
      arc(0, 0, 200, 0, 90, '0', 0.5),
      line(200, 0, 320, 0, '0', 0.5), line(0, 200, 0, 320, '0', 0.5),
      line(320, 0, 460, 0, '0', 0.5), line(200, 0, 340, 0, '0', 0.5),
      line(0, 320, 0, 460, '0', 0.5), line(0, 200, 0, 340, '0', 0.5)
    ];
  }

  /* ================= その他 ================= */
  function northArrow() {           // 北矢印
    return [
      circle(0, 0, 210, '0', 0.25),
      poly([[0, 330], [-70, 40], [0, 110], [70, 40]], true, '0', 0.35),
      line(0, 40, 0, -260, '0', 0.25),
      text(-58, 400, 'N', 190)
    ];
  }
  function treePlan() {             // 樹木（平面）
    return [
      circle(0, 0, 320, '0', 0.25),
      circle(0, 0, 215, '0', 0.18),
      circle(0, 0, 110, '0', 0.18),
      circle(0, 0, 26, '0', 0.35),
      line(0, 26, 0, 300, '0', 0.18), line(26, 0, 300, 0, '0', 0.18),
      line(0, -26, 0, -300, '0', 0.18), line(-26, 0, -300, 0, '0', 0.18)
    ];
  }
  function carPlan() {              // 自動車（平面）4400×1800
    const e = [];
    e.push(poly([[300, -650], [300, 650], [480, 830], [1150, 900], [3250, 900], [3920, 830], [4100, 650], [4100, -650], [3920, -830], [3250, -900], [1150, -900], [480, -830]], true));
    e.push(line(1750, -790, 1750, 790, '0', 0.25));   // フロントガラス
    e.push(line(3350, -760, 3350, 760, '0', 0.25));   // リアガラス
    e.push(rect(2000, -680, 1150, 1360, '0', 0.25));  // ルーフ
    e.push(rect(420, -900, 480, 130, '0', 0.25));     // タイヤ
    e.push(rect(420, 770, 480, 130, '0', 0.25));
    e.push(rect(3500, -900, 480, 130, '0', 0.25));
    e.push(rect(3500, 770, 480, 130, '0', 0.25));
    e.push(cen(100, 0, 4300, 0));
    return e;
  }

  /* ---------- 部品一覧 ---------- */
  const PARTS = [
    { id: 'door-single', cat: '建築', name: '片開きドア', build: doorSingle },
    { id: 'door-double', cat: '建築', name: '両開きドア', build: doorDouble },
    { id: 'door-sliding', cat: '建築', name: '引き戸', build: doorSliding },
    { id: 'window-sliding', cat: '建築', name: '引き違い窓', build: windowSliding },
    { id: 'toilet', cat: '建築', name: 'トイレ', build: toilet },
    { id: 'bath', cat: '建築', name: '浴槽', build: bath },
    { id: 'washbasin', cat: '建築', name: '洗面台', build: washbasin },
    { id: 'kitchen', cat: '建築', name: 'キッチン', build: kitchen },
    { id: 'fridge', cat: '建築', name: '冷蔵庫', build: fridge },
    { id: 'washer', cat: '建築', name: '洗濯機', build: washer },
    { id: 'bed', cat: '建築', name: 'ベッド', build: bed },
    { id: 'sofa', cat: '建築', name: 'ソファ', build: sofa },
    { id: 'dining', cat: '建築', name: 'ダイニングセット', build: dining },
    { id: 'stairs', cat: '建築', name: '階段', build: stairs },
    { id: 'sw-switch', cat: '電気', name: 'スイッチ', build: swSwitch },
    { id: 'outlet', cat: '電気', name: 'コンセント', build: outlet },
    { id: 'light', cat: '電気', name: '照明', build: light },
    { id: 'fluor', cat: '電気', name: '蛍光灯', build: fluor },
    { id: 'motor', cat: '電気', name: 'モーター', build: motorSym },
    { id: 'breaker', cat: '電気', name: 'ブレーカ', build: breaker },
    { id: 'resistor', cat: '電気', name: '抵抗', build: resistor },
    { id: 'capacitor', cat: '電気', name: 'コンデンサ', build: capacitor },
    { id: 'bolt-front', cat: '機械', name: 'ボルト正面', build: boltFront },
    { id: 'bolt-side', cat: '機械', name: 'ボルト側面', build: boltSide },
    { id: 'nut-side', cat: '機械', name: 'ナット側面', build: nutSide },
    { id: 'bearing', cat: '機械', name: 'ベアリング断面', build: bearingSection },
    { id: 'spring', cat: '機械', name: 'ばね側面', build: springSide },
    { id: 'valve-gate', cat: '配管', name: 'ゲートバルブ', build: valveGate },
    { id: 'valve-ball', cat: '配管', name: 'ボールバルブ', build: valveBall },
    { id: 'pump', cat: '配管', name: 'ポンプ', build: pumpSym },
    { id: 'tank', cat: '配管', name: 'タンク', build: tankSym },
    { id: 'elbow', cat: '配管', name: 'エルボ', build: elbow },
    { id: 'north', cat: 'その他', name: '北矢印', build: northArrow },
    { id: 'tree', cat: 'その他', name: '樹木（平面）', build: treePlan },
    { id: 'car-plan', cat: 'その他', name: '自動車（平面）', build: carPlan }
  ];
  const CATEGORIES = ['建築', '電気', '機械', '配管', 'その他'];

  return { PARTS, CATEGORIES, transformEntities };
})();
