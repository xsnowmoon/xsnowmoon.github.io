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

  /* ================= 建具（寸法バリエーション） ================= */
  function doorS(w) {              // 片開きドア 幅w（ヒンジが原点）
    return [
      line(-300, 0, 0, 0), line(w, 0, w + 300, 0),
      line(0, 0, 0, w, '0', 0.25),
      arc(0, 0, w, 0, 90, '0', 0.18)
    ];
  }
  function doorD(w) {              // 両開きドア 全幅w
    const h = w / 2;
    return [
      line(-300, 0, 0, 0), line(w, 0, w + 300, 0),
      line(0, 0, 0, h, '0', 0.25), arc(0, 0, h, 0, 90, '0', 0.18),
      line(w, 0, w, h, '0', 0.25), arc(w, 0, h, 90, 180, '0', 0.18)
    ];
  }
  function doorParent() {          // 親子ドア 1200（親900＋子300）
    return [
      line(-300, 0, 0, 0), line(1200, 0, 1500, 0),
      line(0, 0, 0, 900, '0', 0.25), arc(0, 0, 900, 0, 90, '0', 0.18),
      line(1200, 0, 1200, 300, '0', 0.25), arc(1200, 0, 300, 90, 180, '0', 0.18)
    ];
  }
  function doorGenkan() {          // 玄関ドア 1000（取っ手付き）
    return [
      line(-300, 0, 0, 0), line(1000, 0, 1300, 0),
      line(0, 0, 0, 1000, '0', 0.25),
      arc(0, 0, 1000, 0, 90, '0', 0.18),
      circle(120, 880, 45, '0', 0.25)
    ];
  }
  function doorSlide1(w) {         // 引き戸（片引き）幅w
    return [
      line(-300, 0, 0, 0), line(w, 0, w + 300, 0),
      line(-40, -70, w + w * 0.9, -70, '0', 0.18),
      rect(30, -48, w - 60, 96, '0', 0.25),
      line(w + 60, -70, w + 60, 70, '0', 0.18)
    ];
  }
  function doorHikichigai() {      // 引違い戸 1800（2枚）
    return [
      line(-300, 0, 0, 0), line(1800, 0, 2100, 0),
      line(0, -70, 1800, -70, '0', 0.18), line(0, 70, 1800, 70, '0', 0.18),
      rect(40, -48, 860, 96, '0', 0.25),
      rect(900, 4, 860, 96, '0', 0.25)
    ];
  }
  function doorOreto(w) {          // 折れ戸 全幅w
    const h = w / 2, d = w * 0.28;
    return [
      line(-300, 0, 0, 0), line(w, 0, w + 300, 0),
      line(0, 0, h, d, '0', 0.3), line(h, d, w, 0, '0', 0.3),
      line(0, -60, w, -60, '0', 0.18),
      arc(0, 0, h, 0, 34, '0', 0.18)
    ];
  }
  function winS(w) {               // 引違い窓 幅w
    return [
      line(0, -55, w, -55), line(0, 0, w, 0), line(0, 55, w, 55),
      line(0, -55, 0, 55), line(w, -55, w, 55),
      line(w * 0.25, -55, w * 0.25, 0, '0', 0.25), line(w * 0.75, 0, w * 0.75, 55, '0', 0.25),
      line(w / 2, -55, w / 2, 55, '0', 0.18)
    ];
  }
  function winHakidashi(w) {       // 掃き出し窓 幅w
    return [
      line(0, -90, w, -90), line(0, -55, w, -55), line(0, 0, w, 0), line(0, 55, w, 55), line(0, 90, w, 90),
      line(0, -90, 0, 90), line(w, -90, w, 90),
      line(w * 0.25, -55, w * 0.25, 0, '0', 0.25), line(w * 0.75, 0, w * 0.75, 55, '0', 0.25),
      line(w / 2, -55, w / 2, 55, '0', 0.18)
    ];
  }
  function winFix(w) {             // FIX窓 幅w
    return [
      line(0, -55, w, -55), line(0, 55, w, 55),
      line(0, -55, 0, 55), line(w, -55, w, 55),
      rect(45, -32, w - 90, 64, '0', 0.18),
      line(w / 2, -55, w / 2, 55, '0', 0.18)
    ];
  }
  function winCasement(w) {        // 片開き窓 幅w
    return [
      line(-200, 0, 0, 0), line(w, 0, w + 200, 0),
      line(0, -55, w, -55, '0', 0.18), line(0, 55, w, 55, '0', 0.18),
      line(0, 0, 0, w, '0', 0.25),
      arc(0, 0, w, 0, 90, '0', 0.18)
    ];
  }
  function winDemado() {           // 出窓 1800（台形に張り出し）
    return [
      line(-300, 0, 0, 0), line(1800, 0, 2100, 0),
      poly([[0, 0], [250, 450], [1550, 450], [1800, 0]], false),
      poly([[70, 30], [300, 390], [1500, 390], [1730, 30]], false, '0', 0.18),
      line(900, 390, 900, 450, '0', 0.25),
      line(250, 450, 250, 520, '0', 0.18), line(1550, 450, 1550, 520, '0', 0.18)
    ];
  }

  /* ================= 住宅設備 ================= */
  function kitchenI(len) {         // I型キッチン 長さlen×奥行600
    const x0 = -len / 2;
    return [
      rect(x0, -300, len, 600),
      rect(x0 + 150, -210, len * 0.34, 420, '0', 0.25),
      rect(x0 + 220, -150, len * 0.34 - 140, 300, '0', 0.18),
      circle(x0 + len * 0.68, 115, 100, '0', 0.25), circle(x0 + len * 0.68, -125, 72, '0', 0.25),
      circle(x0 + len * 0.88, 115, 72, '0', 0.25), circle(x0 + len * 0.88, -125, 92, '0', 0.25),
      line(x0 + len * 0.5, -300, x0 + len * 0.5, 300, '0', 0.18)
    ];
  }
  function kitchenL() {            // L型キッチン 2550×1650
    return [
      poly([[-1275, -300], [1275, -300], [1275, 300], [-675, 300], [-675, 1350], [-1275, 1350]], true),
      rect(-1100, -210, 950, 420, '0', 0.25),
      rect(-1030, -150, 810, 300, '0', 0.18),
      circle(-975, 880, 100, '0', 0.25), circle(-975, 1130, 72, '0', 0.25),
      circle(-975, 620, 60, '0', 0.18),
      line(-675, 300, -675, 1350, '0', 0.18)
    ];
  }
  function kitchenSink() {         // 流し台 1200×600
    return [
      rect(-600, -300, 1200, 600),
      rect(-480, -210, 960, 420, '0', 0.25),
      rect(-400, -140, 800, 280, '0', 0.18),
      circle(0, 240, 30, '0', 0.25),
      line(0, 300, 0, 210, '0', 0.25)
    ];
  }
  function kitchenStove() {        // コンロ 600×600
    return [
      rect(-300, -300, 600, 600),
      circle(-130, 120, 100, '0', 0.25), circle(-130, -130, 70, '0', 0.25),
      circle(150, 120, 70, '0', 0.25), circle(150, -130, 88, '0', 0.25)
    ];
  }
  function unitBath(w, d) {        // ユニットバス w×d（1216=1200×1600）
    const x0 = -w / 2, y0 = -d / 2;
    return [
      rect(x0, y0, w, d),
      rect(x0 + 60, y0 + d - 810, w - 120, 750, '0', 0.25),
      rect(x0 + 120, y0 + d - 750, w - 240, 630, '0', 0.18),
      circle(x0 + w - 200, y0 + d - 435, 40, '0', 0.25),
      line(x0 + 80, y0 + d - 900, x0 + w - 80, y0 + d - 900, '0', 0.18),
      circle(x0 + 220, y0 + 260, 55, '0', 0.25),
      line(x0 + w - 320, y0, x0 + w - 320, y0 + 120, '0', 0.25)
    ];
  }
  function bathTub(len) {          // 浴槽単体 len×750
    return [
      rect(-len / 2, -375, len, 750),
      rect(-len / 2 + 60, -315, len - 120, 630, '0', 0.25),
      circle(len / 2 - 210, 0, 42, '0', 0.25),
      circle(-len / 2 + 210, 0, 30, '0', 0.18)
    ];
  }
  function toiletTankless() {      // タンクレス便器
    return [
      rect(-230, 290, 460, 130, '0', 0.25),
      ellipse(0, 0, 235, 340),
      ellipse(0, -10, 150, 235, '0', 0.25),
      circle(150, 355, 22, '0', 0.18)
    ];
  }
  function toiletJapanese() {      // 和式便器
    return [
      rect(-450, -500, 900, 1000, '0', 0.18),
      ellipse(0, -40, 165, 330),
      arc(0, 240, 165, 0, 180, '0', 0.3),
      line(-165, 240, -165, 120, '0', 0.3), line(165, 240, 165, 120, '0', 0.3),
      line(-450, -500, 450, -500, '0', 0.25)
    ];
  }
  function washB(w) {              // 洗面台 幅w×500
    return [
      rect(-w / 2, -250, w, 500),
      ellipse(0, -20, w * 0.33, 165, '0', 0.25),
      circle(0, 185, 26, '0', 0.25),
      line(0, 250, 0, 160, '0', 0.25),
      line(-w / 2 + 60, -250, -w / 2 + 60, 250, '0', 0.18)
    ];
  }
  function washerPan() {           // 洗濯機パン 640×640
    return [
      rect(-320, -320, 640, 640),
      rect(-270, -270, 540, 540, '0', 0.25),
      circle(210, -210, 45, '0', 0.25),
      circle(210, -210, 22, '0', 0.18)
    ];
  }
  function fridgeS(w, d) {         // 冷蔵庫 幅w×奥行d
    return [
      rect(-w / 2, -d / 2, w, d),
      line(-w / 2, d * 0.18, w / 2, d * 0.18, '0', 0.25),
      line(w / 2 - 50, d / 2, w / 2 - 50, d * 0.32, '0', 0.25),
      line(w / 2 - 50, -d * 0.05, w / 2 - 50, -d * 0.42, '0', 0.25)
    ];
  }
  function waterHeater() {         // 給湯器（壁掛け）450×250
    return [
      rect(-225, -125, 450, 250),
      rect(-180, -80, 360, 160, '0', 0.18),
      circle(-120, -190, 28, '0', 0.3), circle(120, -190, 28, '0', 0.3),
      line(-120, -125, -120, -162, '0', 0.3), line(120, -125, 120, -162, '0', 0.3),
      text(-110, -30, '給湯', 90)
    ];
  }
  function acIndoor() {            // エアコン室内機 800×250
    return [
      rect(-400, -125, 800, 250),
      line(-400, -45, 400, -45, '0', 0.18),
      line(-400, 45, 400, 45, '0', 0.18),
      line(-320, -125, -320, 125, '0', 0.18), line(320, -125, 320, 125, '0', 0.18)
    ];
  }
  function acOutdoor() {           // エアコン室外機 800×300
    return [
      rect(-400, -150, 800, 300),
      circle(-140, 0, 115, '0', 0.25),
      line(-140, -115, -140, 115, '0', 0.18), line(-255, 0, -25, 0, '0', 0.18),
      line(120, -150, 120, 150, '0', 0.18),
      line(200, -60, 340, -60, '0', 0.18), line(200, 0, 340, 0, '0', 0.18), line(200, 60, 340, 60, '0', 0.18)
    ];
  }
  function cupboard() {            // 食器棚 1200×450
    return [
      rect(-600, -225, 1200, 450),
      line(-200, -225, -200, 225, '0', 0.25), line(200, -225, 200, 225, '0', 0.25),
      line(-600, 0, 600, 0, '0', 0.18),
      circle(-230, 0, 16, '0', 0.25), circle(230, 0, 16, '0', 0.25)
    ];
  }

  /* ================= 家具 ================= */
  function bedW(w) {               // ベッド 幅w×2000
    const e = [
      rect(-w / 2, -1000, w, 2000),
      line(-w / 2, 560, w / 2, 560, '0', 0.18),
      rect(-w / 2, -1000, w, 120, '0', 0.25)
    ];
    if (w >= 1300) {
      e.push(rect(-w / 2 + 60, 660, w / 2 - 110, 240, '0', 0.25));
      e.push(rect(50, 660, w / 2 - 110, 240, '0', 0.25));
    } else {
      e.push(rect(-w / 2 + 60, 660, w - 120, 240, '0', 0.25));
    }
    return e;
  }
  function sofa1() {               // 1人掛けソファ 850×850
    return [
      rect(-425, -425, 850, 850),
      rect(-425, 205, 850, 220, '0', 0.25),
      rect(-425, -425, 200, 850, '0', 0.25),
      rect(225, -425, 200, 850, '0', 0.25)
    ];
  }
  function sofa3() {               // 3人掛けソファ 2100×850
    return [
      rect(-1050, -425, 2100, 850),
      rect(-1050, 205, 2100, 220, '0', 0.25),
      rect(-1050, -425, 240, 850, '0', 0.25),
      rect(810, -425, 240, 850, '0', 0.25),
      line(-270, -425, -270, 205, '0', 0.18), line(270, -425, 270, 205, '0', 0.18)
    ];
  }
  function sofaL() {               // L字ソファ 2200×1600
    return [
      poly([[-1100, -800], [1100, -800], [1100, 100], [300, 100], [300, 800], [-1100, 800]], true),
      line(-1100, 420, 300, 420, '0', 0.25),
      line(-860, -800, -860, 100, '0', 0.25), line(860, -800, 860, 100, '0', 0.25),
      line(-370, -800, -370, 100, '0', 0.18), line(300, -800, 300, 100, '0', 0.18),
      line(-1100, -560, 1100, -560, '0', 0.18)
    ];
  }
  function dining6() {             // 6人ダイニング 1800×950
    return [
      rect(-900, -475, 1800, 950),
      rect(-800, -830, 420, 300, '0', 0.25), rect(-210, -830, 420, 300, '0', 0.25), rect(380, -830, 420, 300, '0', 0.25),
      rect(-800, 530, 420, 300, '0', 0.25), rect(-210, 530, 420, 300, '0', 0.25), rect(380, 530, 420, 300, '0', 0.25),
      line(-800, -680, 800, -680, '0', 0.18), line(-800, 680, 800, 680, '0', 0.18)
    ];
  }
  function tableOnly(w, d) {       // テーブル単体 w×d
    return [
      rect(-w / 2, -d / 2, w, d),
      rect(-w / 2 + 90, -d / 2 + 90, w - 180, d - 180, '0', 0.18),
      circle(-w / 2 + 90, -d / 2 + 90, 35, '0', 0.25), circle(w / 2 - 90, -d / 2 + 90, 35, '0', 0.25),
      circle(-w / 2 + 90, d / 2 - 90, 35, '0', 0.25), circle(w / 2 - 90, d / 2 - 90, 35, '0', 0.25)
    ];
  }
  function zataku() {              // 座卓 1200×800
    return [
      rect(-600, -400, 1200, 800),
      rect(-510, -310, 1020, 620, '0', 0.18),
      line(-600, -400, -510, -310, '0', 0.18), line(600, -400, 510, -310, '0', 0.18),
      line(-600, 400, -510, 310, '0', 0.18), line(600, 400, 510, 310, '0', 0.18)
    ];
  }
  function deskW(w) {              // デスク 幅w×600
    return [
      rect(-w / 2, -300, w, 600),
      rect(w / 2 - 460, -260, 400, 520, '0', 0.25),
      line(w / 2 - 460, -90, w / 2 - 60, -90, '0', 0.18), line(w / 2 - 460, 80, w / 2 - 60, 80, '0', 0.18),
      line(-w / 2, -300, -w / 2, 300, '0', 0.3)
    ];
  }
  function deskWagon() {           // デスクワゴン 500×600
    return [
      rect(-250, -300, 500, 600),
      line(-250, -100, 250, -100, '0', 0.25), line(-250, 100, 250, 100, '0', 0.25),
      circle(-60, 0, 14, '0', 0.25),
      circle(-190, -240, 22, '0', 0.18), circle(190, -240, 22, '0', 0.18)
    ];
  }
  function chairSingle() {         // 椅子 450×450
    return [
      rect(-225, -225, 450, 450),
      rect(-225, 130, 450, 95, '0', 0.25),
      line(-225, -40, 225, -40, '0', 0.18)
    ];
  }
  function chairSwivel() {         // 回転椅子 φ600
    return [
      circle(0, -40, 250, '0', 0.25),
      rect(-260, 210, 520, 110, '0', 0.25),
      circle(0, -40, 45, '0', 0.25),
      line(0, -40, -200, -240, '0', 0.18), line(0, -40, 200, -240, '0', 0.18), line(0, -40, 0, -290, '0', 0.18)
    ];
  }
  function shelfW(w) {             // 本棚 幅w×300
    const e = [rect(-w / 2, -150, w, 300), line(-w / 2, -110, w / 2, -110, '0', 0.18)];
    const n = Math.max(1, Math.round(w / 450));
    for (let i = 1; i < n; i++) e.push(line(-w / 2 + (w / n) * i, -150, -w / 2 + (w / n) * i, 150, '0', 0.25));
    return e;
  }
  function tvStand() {             // テレビ台 1500×450（テレビ付き）
    return [
      rect(-750, -225, 1500, 450),
      line(-250, -225, -250, 225, '0', 0.25), line(250, -225, 250, 225, '0', 0.25),
      rect(-560, 285, 1120, 55, '0', 0.3),
      line(-70, 225, -70, 285, '0', 0.25), line(70, 225, 70, 285, '0', 0.25)
    ];
  }
  function tansuW(w) {             // タンス 幅w×600
    return [
      rect(-w / 2, -300, w, 600),
      line(-w / 2, 0, w / 2, 0, '0', 0.25),
      line(0, -300, 0, 300, '0', 0.25),
      line(-w / 2, 150, w / 2, 150, '0', 0.18),
      line(-w / 2, -150, w / 2, -150, '0', 0.18),
      circle(-70, 75, 14, '0', 0.25), circle(70, 75, 14, '0', 0.25)
    ];
  }
  function dresser() {             // ドレッサー 900×450
    return [
      rect(-450, -225, 900, 450),
      rect(-330, 285, 660, 40, '0', 0.25),
      line(-450, -40, 150, -40, '0', 0.18), line(-450, 110, 150, 110, '0', 0.18),
      line(150, -225, 150, 225, '0', 0.25),
      circle(-160, 35, 14, '0', 0.25)
    ];
  }
  function ottoman() {             // オットマン 600×600
    return [
      rect(-300, -300, 600, 600),
      rect(-230, -230, 460, 460, '0', 0.18),
      line(-300, -300, -230, -230, '0', 0.18), line(300, 300, 230, 230, '0', 0.18)
    ];
  }

  /* ================= 建築・外構 ================= */
  function pillarWood() {          // 柱（木造105角）
    return [
      rect(-52, -52, 105, 105),
      line(-52, -52, 52, 52, '0', 0.18), line(-52, 52, 52, -52, '0', 0.18),
      cen(-160, 0, 160, 0), cen(0, -160, 0, 160)
    ];
  }
  function pillarSteel() {         // 柱（鉄骨200角・H形鋼の簡略）
    return [
      rect(-100, -100, 200, 200),
      rect(-100, -30, 200, 60, '0', 0.25),
      line(-30, -100, -30, 100, '0', 0.25), line(30, -100, 30, 100, '0', 0.25),
      cen(-220, 0, 220, 0), cen(0, -220, 0, 220)
    ];
  }
  function stairsL() {             // L字階段（幅900、6段＋踊り場＋5段）
    const e = [rect(0, -450, 1500, 900)];
    for (let i = 1; i < 6; i++) e.push(line(i * 250, -450, i * 250, 450, '0', 0.25));
    e.push(rect(1500, -450, 900, 900));
    e.push(rect(1500, 450, 900, 1250));
    for (let i = 1; i < 5; i++) e.push(line(1500, 450 + i * 250, 2400, 450 + i * 250, '0', 0.25));
    e.push(line(150, 0, 1350, 0, 'center', 0.18, 'center'));
    e.push(poly([[1350, 0], [1180, -70], [1180, 70]], true, '0', 0.25));
    e.push(line(1950, 600, 1950, 1550, 'center', 0.18, 'center'));
    e.push(poly([[1950, 1550], [1880, 1380], [2020, 1380]], true, '0', 0.25));
    e.push(text(300, 120, 'UP', 170));
    return e;
  }
  function stairsSpiral() {        // 螺旋階段 φ1800
    const e = [circle(0, 0, 900, '0', 0.25), circle(0, 0, 110)];
    for (let i = 0; i < 12; i++) {
      const a = i * 30 * D2R;
      e.push(line(110 * Math.cos(a), 110 * Math.sin(a), 900 * Math.cos(a), 900 * Math.sin(a), '0', 0.25));
    }
    e.push(text(-80, -1080, '螺旋', 150));
    return e;
  }
  function porch() {               // 玄関ポーチ 1400×1000
    return [
      rect(-700, -500, 1400, 1000),
      rect(-580, -380, 1160, 760, '0', 0.25),
      line(-700, -500, -580, -380, '0', 0.18), line(700, 500, 580, 380, '0', 0.18),
      text(-160, -60, 'ポーチ', 130)
    ];
  }
  function parkingW(w, d) {        // 駐車場枠 幅w×奥行d
    return [
      line(-w / 2, -d / 2, -w / 2, d / 2), line(w / 2, -d / 2, w / 2, d / 2),
      line(-w / 2, d / 2, w / 2, d / 2),
      rect(-w / 2 + 150, d / 2 - 450, 300, 150, '0', 0.25), rect(w / 2 - 450, d / 2 - 450, 300, 150, '0', 0.25),
      text(-w / 4, -140, '駐車場', 220)
    ];
  }
  function carport() {             // カーポート 2800×5500
    return [
      poly([[-1400, -2750], [1400, -2750], [1400, 2750], [-1400, 2750]], true, '0', 0.18, 'dashed'),
      rect(-1400, -2750, 220, 220), rect(1180, -2750, 220, 220),
      rect(-1400, 2530, 220, 220), rect(1180, 2530, 220, 220),
      line(-1400, 0, 1400, 0, 'hidden', 0.18, 'dashed')
    ];
  }
  function gateW(w) {              // 門扉 全幅w（両開き）
    const h = w / 2;
    return [
      rect(-80, -80, 160, 160), rect(w - 80, -80, 160, 160),
      line(0, 0, 0, h, '0', 0.3), arc(0, 0, h, 0, 90, '0', 0.18),
      line(w, 0, w, h, '0', 0.3), arc(w, 0, h, 90, 180, '0', 0.18),
      line(0, 0, w, 0, '0', 0.18)
    ];
  }
  function shedW(w) {              // 物置 幅w×1200
    return [
      rect(-w / 2, -600, w, 1200),
      line(-w / 2, -600, w / 2, 600, '0', 0.13),
      rect(-450, -600, 900, 90, '0', 0.25),
      line(0, -600, 0, -510, '0', 0.25),
      line(-w / 2, 600, w / 2, 600, '0', 0.3)
    ];
  }
  function treeR(r) {              // 樹木（平面）半径r
    return [
      circle(0, 0, r, '0', 0.25),
      circle(0, 0, r * 0.67, '0', 0.18),
      circle(0, 0, r * 0.34, '0', 0.18),
      circle(0, 0, r * 0.08, '0', 0.35),
      line(0, r * 0.08, 0, r * 0.94, '0', 0.18), line(r * 0.08, 0, r * 0.94, 0, '0', 0.18),
      line(0, -r * 0.08, 0, -r * 0.94, '0', 0.18), line(-r * 0.08, 0, -r * 0.94, 0, '0', 0.18)
    ];
  }
  function hedge() {               // 植込み 2400×600
    const e = [rect(-1200, -300, 2400, 600)];
    for (let i = 0; i < 5; i++) e.push(circle(-960 + i * 480, 0, 300, '0', 0.18));
    e.push(line(-1200, -300, 1200, -300, '0', 0.25));
    return e;
  }
  function carGen(len, wid) {      // 自動車（平面）汎用 len×wid、原点中心
    const x0 = -len / 2, x1 = len / 2, hw = wid / 2;
    const e = [];
    e.push(poly([[x0 + len * 0.07, -hw * 0.72], [x0 + len * 0.07, hw * 0.72], [x0 + len * 0.16, hw * 0.92], [x0 + len * 0.32, hw], [x0 + len * 0.68, hw], [x0 + len * 0.84, hw * 0.92], [x0 + len * 0.93, hw * 0.72], [x0 + len * 0.93, -hw * 0.72], [x0 + len * 0.84, -hw * 0.92], [x0 + len * 0.68, -hw], [x0 + len * 0.32, -hw], [x0 + len * 0.16, -hw * 0.92]], true));
    e.push(line(x0 + len * 0.38, -hw * 0.86, x0 + len * 0.38, hw * 0.86, '0', 0.25));
    e.push(line(x0 + len * 0.74, -hw * 0.82, x0 + len * 0.74, hw * 0.82, '0', 0.25));
    e.push(rect(x0 + len * 0.44, -hw * 0.74, len * 0.26, wid * 0.74, '0', 0.25));
    const tw = Math.min(520, len * 0.12), td = 150;
    e.push(rect(x0 + len * 0.09, -hw, tw, td, '0', 0.25));
    e.push(rect(x0 + len * 0.09, hw - td, tw, td, '0', 0.25));
    e.push(rect(x0 + len * 0.79, -hw, tw, td, '0', 0.25));
    e.push(rect(x0 + len * 0.79, hw - td, tw, td, '0', 0.25));
    e.push(cen(x0 - 200, 0, x1 + 200, 0));
    return e;
  }
  function truckPlan() {           // トラック（平面）6300×2100
    return [
      rect(-3150, -1050, 6300, 2100),
      line(-1250, -1050, -1250, 1050, '0', 0.25),
      line(-1950, -880, -1950, 880, '0', 0.25),
      rect(-2900, -1050, 480, 170, '0', 0.25), rect(-2900, 880, 480, 170, '0', 0.25),
      rect(2300, -1050, 480, 170, '0', 0.25), rect(2300, 880, 480, 170, '0', 0.25),
      line(-1250, 0, 3150, 0, '0', 0.13),
      cen(-3450, 0, 3450, 0)
    ];
  }
  function carSide() {             // セダン側面 4400×高さ1450
    return [
      poly([[0, 250], [60, 620], [420, 700], [1050, 760], [1500, 1180], [2150, 1230], [2900, 1180], [3350, 800], [4050, 760], [4340, 620], [4400, 250]], false),
      line(0, 250, 4400, 250, '0', 0.3),
      circle(820, 250, 330), circle(820, 250, 170, '0', 0.25),
      circle(3580, 250, 330), circle(3580, 250, 170, '0', 0.25),
      poly([[1620, 800], [2050, 1140], [2350, 1140], [2350, 800]], false, '0', 0.25),
      poly([[2450, 800], [2450, 1140], [2800, 1120], [3180, 800]], false, '0', 0.25),
      line(2380, 780, 2380, 300, '0', 0.25),
      line(1150, 700, 1150, 320, '0', 0.18),
      cen(-300, 0, 4700, 0)
    ];
  }
  function busPlan() {             // バス（平面）10500×2490
    const e = [rect(-5250, -1245, 10500, 2490)];
    for (let i = 1; i < 10; i++) e.push(line(-5250 + i * 950, -1245, -5250 + i * 950, -900, '0', 0.18));
    e.push(rect(4300, -1245, 800, 180, '0', 0.25));
    e.push(rect(-4800, -1245, 700, 220, '0', 0.25));
    e.push(rect(3900, -1245, 700, 220, '0', 0.25));
    e.push(rect(-4800, 1025, 700, 220, '0', 0.25));
    e.push(rect(3900, 1025, 700, 220, '0', 0.25));
    e.push(line(-5250, 700, 5250, 700, '0', 0.18));
    return e;
  }
  function bikePlan() {            // バイク（平面）2100×700
    return [
      circle(-750, 0, 290, '0', 0.3), circle(750, 0, 290, '0', 0.3),
      circle(-750, 0, 90, '0', 0.25), circle(750, 0, 90, '0', 0.25),
      poly([[-750, 60], [-150, 160], [350, 120], [750, 60]], false, '0', 0.3),
      rect(-320, -70, 420, 140, '0', 0.25),
      line(350, 120, 520, 260, '0', 0.25), line(520, 260, 640, 260, '0', 0.25),
      cen(-1150, 0, 1150, 0)
    ];
  }

  /* ================= 2点指定パーツ ================= */
  function segFrame(p1, p2) {      // 2点から長さ・方向・法線を求める
    const dx = p2.x - p1.x, dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy) || 1;
    return { len, ux: dx / len, uy: dy / len, nx: -dy / len, ny: dx / len };
  }
  function wallTwo(p1, p2, opt) {  // 壁（厚さはパネルの「壁厚」、既定120。両端は直角に閉じる）
    const t = (opt && opt.thickness) || 120;
    const f = segFrame(p1, p2), h = t / 2;
    const ax = p1.x + f.nx * h, ay = p1.y + f.ny * h, bx = p2.x + f.nx * h, by = p2.y + f.ny * h;
    const cx = p1.x - f.nx * h, cy = p1.y - f.ny * h, dx = p2.x - f.nx * h, dy = p2.y - f.ny * h;
    return [
      line(ax, ay, bx, by, '0', 0.35),
      line(cx, cy, dx, dy, '0', 0.35),
      line(ax, ay, cx, cy, '0', 0.35),
      line(bx, by, dx, dy, '0', 0.35)
    ];
  }
  function beamTwo(p1, p2) {       // 梁（幅200＋中心線）
    const f = segFrame(p1, p2), h = 100;
    const ax = p1.x + f.nx * h, ay = p1.y + f.ny * h, bx = p2.x + f.nx * h, by = p2.y + f.ny * h;
    const cx = p1.x - f.nx * h, cy = p1.y - f.ny * h, dx = p2.x - f.nx * h, dy = p2.y - f.ny * h;
    return [
      line(ax, ay, bx, by, '0', 0.3),
      line(cx, cy, dx, dy, '0', 0.3),
      line(ax, ay, cx, cy, '0', 0.3),
      line(bx, by, dx, dy, '0', 0.3),
      cen(p1.x, p1.y, p2.x, p2.y)
    ];
  }
  function pipeTwo(p1, p2) {       // 配管ライン（中心線＋両端のティック）
    const f = segFrame(p1, p2);
    const ex = f.ux * 300, ey = f.uy * 300;
    return [
      cen(p1.x - ex, p1.y - ey, p2.x + ex, p2.y + ey),
      line(p1.x - f.nx * 90, p1.y - f.ny * 90, p1.x + f.nx * 90, p1.y + f.ny * 90, 'center', 0.18, 'center'),
      line(p2.x - f.nx * 90, p2.y - f.ny * 90, p2.x + f.nx * 90, p2.y + f.ny * 90, 'center', 0.18, 'center')
    ];
  }
  function fenceTwo(p1, p2) {      // フェンス（支柱＋2段レール）
    const f = segFrame(p1, p2);
    const e = [];
    [-45, 45].forEach(o => {
      e.push(line(p1.x + f.nx * o, p1.y + f.ny * o, p2.x + f.nx * o, p2.y + f.ny * o, '0', 0.25));
    });
    const n = Math.max(1, Math.round(f.len / 1800));
    for (let i = 0; i <= n; i++) {
      const t = i / n, px = p1.x + (p2.x - p1.x) * t, py = p1.y + (p2.y - p1.y) * t;
      const pts = [[-45, -45], [45, -45], [45, 45], [-45, 45]].map(q => [px + f.ux * q[0] + f.nx * q[1], py + f.uy * q[0] + f.ny * q[1]]);
      e.push(poly(pts, true, '0', 0.3));
    }
    return e;
  }
  function trackTwo(p1, p2) {      // 線路（レール2本＋枕木）
    const f = segFrame(p1, p2);
    const e = [];
    [-500, 500].forEach(o => {
      e.push(line(p1.x + f.nx * o, p1.y + f.ny * o, p2.x + f.nx * o, p2.y + f.ny * o, '0', 0.4));
    });
    const n = Math.max(1, Math.floor(f.len / 650));
    for (let i = 0; i <= n; i++) {
      const d = Math.min(i * 650, f.len);
      const px = p1.x + f.ux * d, py = p1.y + f.uy * d;
      e.push(line(px - f.nx * 750, py - f.ny * 750, px + f.nx * 750, py + f.ny * 750, '0', 0.25));
    }
    return e;
  }

  /* ================= 電気・設備（増補） ================= */
  function panelBoard() {          // 分電盤 500×200
    const e = [rect(-250, -100, 500, 200), rect(-225, -75, 450, 150, '0', 0.18)];
    for (let i = 0; i < 5; i++) e.push(rect(-210 + i * 88, -45, 60, 90, '0', 0.25));
    return e;
  }
  function lightSquare() {         // 照明（角）450×450
    return [
      rect(-225, -225, 450, 450),
      rect(-160, -160, 320, 320, '0', 0.25),
      line(-225, -225, -160, -160, '0', 0.18), line(225, 225, 160, 160, '0', 0.18),
      line(-225, 225, -160, 160, '0', 0.18), line(225, -225, 160, -160, '0', 0.18)
    ];
  }
  function downlight() {           // ダウンライト φ150
    return [
      circle(0, 0, 75, '0', 0.3),
      circle(0, 0, 42, '0', 0.25),
      line(-53, -53, 53, 53, '0', 0.18), line(-53, 53, 53, -53, '0', 0.18)
    ];
  }
  function pendant() {             // ペンダントライト
    return [
      line(0, 90, 0, 700, '0', 0.25),
      poly([[-150, 90], [150, 90], [60, -110], [-60, -110]], true, '0', 0.3),
      circle(0, -150, 42, '0', 0.25)
    ];
  }
  function ventFan() {             // 換気扇 250×250
    return [
      rect(-125, -125, 250, 250),
      circle(0, 0, 88, '0', 0.25),
      line(-88, 0, 88, 0, '0', 0.18), line(0, -88, 0, 88, '0', 0.18),
      line(-62, -62, 62, 62, '0', 0.18), line(-62, 62, 62, -62, '0', 0.18)
    ];
  }
  function switchUnit(cx) {        // スイッチ1個分（中心cx）
    return [
      line(cx - 130, 0, cx - 15, 0, '0', 0.3), line(cx + 95, 0, cx + 130, 0, '0', 0.3),
      circle(cx, 0, 15, '0', 0.3),
      line(cx, 0, cx + 82, 52, '0', 0.3),
      circle(cx + 95, 0, 15, '0', 0.3)
    ];
  }
  function switch2() {             // スイッチ（2個口）
    return switchUnit(-160).concat(switchUnit(160));
  }
  function switch3way() {          // 三路スイッチ
    const e = switchUnit(0);
    e.push(text(60, 90, '3', 110));
    return e;
  }
  function outletUnit(cx) {        // コンセント1個分（中心cx）
    return [
      arc(cx, 0, 60, 0, 180, '0', 0.3),
      line(cx - 60, 0, cx + 60, 0, '0', 0.3),
      line(cx - 24, 12, cx - 24, 52, '0', 0.3), line(cx + 24, 12, cx + 24, 52, '0', 0.3)
    ];
  }
  function outletDouble() {        // コンセント（二口）
    return outletUnit(-85).concat(outletUnit(85));
  }
  function outletEarth() {         // アース付きコンセント
    const e = outletUnit(0);
    e.push(line(0, -60, 0, -110, '0', 0.3));
    e.push(line(-45, -110, 45, -110, '0', 0.3));
    e.push(line(-30, -128, 30, -128, '0', 0.3));
    e.push(line(-15, -146, 15, -146, '0', 0.3));
    return e;
  }
  function outletFloor() {         // フロアコンセント 150×150
    return [
      rect(-75, -75, 150, 150),
      circle(0, 0, 48, '0', 0.25),
      line(-24, -10, -24, 30, '0', 0.3), line(24, -10, 24, 30, '0', 0.3),
      line(-75, -75, 75, 75, '0', 0.13)
    ];
  }
  function fireAlarm() {           // 火災報知器 φ120
    return [
      circle(0, 0, 60, '0', 0.3),
      circle(0, 0, 26, '0', 0.25),
      line(-60, 0, -26, 0, '0', 0.25), line(26, 0, 60, 0, '0', 0.25),
      line(0, -60, 0, -26, '0', 0.25), line(0, 26, 0, 60, '0', 0.25)
    ];
  }
  function intercom() {            // インターホン 120×180
    return [
      rect(-60, -90, 120, 180),
      circle(0, 35, 26, '0', 0.25),
      line(-35, -25, 35, -25, '0', 0.18), line(-35, -48, 35, -48, '0', 0.18),
      circle(0, -72, 10, '0', 0.25)
    ];
  }
  function infoOutlet() {          // 情報コンセント（LAN）
    return [
      rect(-70, -50, 140, 100),
      rect(-40, -28, 34, 56, '0', 0.25), rect(6, -28, 34, 56, '0', 0.25),
      text(-52, -110, 'LAN', 60)
    ];
  }

  /* ================= 機械（増補） ================= */
  function motorPlan(r) {          // モーター（平面）半径r
    return [
      circle(0, 0, r),
      rect(-r * 0.32, r * 0.82, r * 0.64, r * 0.42, '0', 0.25),
      circle(0, 0, r * 0.18, '0', 0.25),
      cen(-r * 1.35, 0, r * 1.35, 0), cen(0, -r * 1.35, 0, r * 1.35)
    ];
  }
  function fanSym() {              // ファン φ560
    const e = [circle(0, 0, 280), circle(0, 0, 60, '0', 0.3)];
    for (let i = 0; i < 3; i++) {
      const a = i * 120 * D2R, a2 = a + 0.9;
      e.push(poly([[60 * Math.cos(a), 60 * Math.sin(a)], [250 * Math.cos(a + 0.35), 250 * Math.sin(a + 0.35)], [250 * Math.cos(a2), 250 * Math.sin(a2)]], true, '0', 0.25));
    }
    return e;
  }
  function pumpSide() {            // ポンプ（横型・側面）
    return [
      rect(-560, -420, 1120, 90, '0', 0.3),
      circle(-300, -80, 250),
      circle(-300, -80, 120, '0', 0.25),
      rect(60, -330, 480, 260, '0', 0.3),
      line(-180, -80, 60, -80, '0', 0.3),
      line(-300, 170, -300, 330, '0', 0.4),
      line(-385, 330, -215, 330, '0', 0.4),
      cen(-660, -80, 660, -80)
    ];
  }
  function cylinderSym() {         // エアシリンダ（側面）
    return [
      rect(-260, -90, 520, 180),
      line(260, 0, 560, 0, '0', 0.4),
      rect(520, -28, 90, 56, '0', 0.3),
      line(-260, -90, -320, -90, '0', 0.3), line(-260, 90, -320, 90, '0', 0.3),
      cen(-380, 0, 680, 0),
      line(-180, -90, -180, -150, '0', 0.25), line(180, -90, 180, -150, '0', 0.25)
    ];
  }
  function coupling() {            // カップリング
    return [
      rect(-200, -110, 150, 220), rect(50, -110, 150, 220),
      rect(-50, -80, 100, 160, '0', 0.25),
      line(-200, 0, -420, 0, '0', 0.4), line(200, 0, 420, 0, '0', 0.4),
      cen(-480, 0, 480, 0),
      circle(-125, 0, 26, '0', 0.25), circle(125, 0, 26, '0', 0.25)
    ];
  }
  function gearPlan() {            // 歯車（平面）歯数12
    const teeth = 12, rO = 235, rR = 185, step = Math.PI * 2 / teeth, pts = [];
    for (let i = 0; i < teeth; i++) {
      const a = i * step;
      pts.push([rR * Math.cos(a), rR * Math.sin(a)]);
      pts.push([rO * Math.cos(a + step * 0.30), rO * Math.sin(a + step * 0.30)]);
      pts.push([rO * Math.cos(a + step * 0.55), rO * Math.sin(a + step * 0.55)]);
      pts.push([rR * Math.cos(a + step * 0.85), rR * Math.sin(a + step * 0.85)]);
    }
    return [
      poly(pts, true),
      circle(0, 0, 200, 'hidden', 0.18, 'dashed'),
      circle(0, 0, 60),
      rect(-18, 42, 36, 30, '0', 0.25),
      cen(-290, 0, 290, 0), cen(0, -290, 0, 290)
    ];
  }

  /* ================= 配管（増補） ================= */
  function valveCheck() {          // 逆止弁
    return [
      line(-260, 0, -95, 0, '0', 0.4), line(95, 0, 260, 0, '0', 0.4),
      poly([[-95, 0], [0, 78], [0, -78]], true, '0', 0.3),
      poly([[95, 0], [0, 78], [0, -78]], true, '0', 0.3),
      line(-60, -60, 60, 60, '0', 0.35),
      line(60, 60, 60, 20, '0', 0.25)
    ];
  }
  function valveGlobe() {          // 玉形弁（グローブ弁）
    return [
      line(-260, 0, -95, 0, '0', 0.4), line(95, 0, 260, 0, '0', 0.4),
      poly([[-95, 0], [0, 78], [0, -78]], true, '0', 0.3),
      poly([[95, 0], [0, 78], [0, -78]], true, '0', 0.3),
      circle(0, 30, 62, '0', 0.3),
      line(0, 92, 0, 200, '0', 0.3),
      ellipse(0, 222, 110, 30, '0', 0.3)
    ];
  }
  function valveSafety() {         // 安全弁
    return [
      line(-260, 0, -80, 0, '0', 0.4), line(80, 0, 260, 0, '0', 0.4),
      poly([[-80, 0], [0, 65], [0, -65]], true, '0', 0.3),
      poly([[80, 0], [0, 65], [0, -65]], true, '0', 0.3),
      line(0, 0, 0, 130, '0', 0.3),
      poly([[-38, 130], [38, 165], [-38, 200], [38, 235], [-38, 270]], false, '0', 0.3),
      rect(-70, 270, 140, 42, '0', 0.3),
      line(260, 0, 260, -140, '0', 0.4)
    ];
  }
  function teeJoint() {            // チーズ
    return [
      line(-320, 60, 320, 60, '0', 0.45), line(-320, -60, 320, -60, '0', 0.45),
      line(-60, -60, -60, -320, '0', 0.45), line(60, -60, 60, -320, '0', 0.45),
      line(-320, 60, -320, -60, '0', 0.45), line(320, 60, 320, -60, '0', 0.45),
      line(-60, -320, 60, -320, '0', 0.45),
      cen(-380, 0, 380, 0)
    ];
  }
  function reducerJoint() {        // レジューサ
    return [
      line(-340, 90, -80, 45, '0', 0.45), line(-340, -90, -80, -45, '0', 0.45),
      line(-80, 45, 340, 45, '0', 0.45), line(-80, -45, 340, -45, '0', 0.45),
      line(-340, 90, -340, -90, '0', 0.45), line(340, 45, 340, -45, '0', 0.45),
      line(-460, 90, -340, 90, '0', 0.45), line(-460, -90, -340, -90, '0', 0.45),
      line(340, 45, 460, 45, '0', 0.45), line(340, -45, 460, -45, '0', 0.45),
      cen(-520, 0, 520, 0)
    ];
  }
  function flangeJoint() {         // フランジ継手
    return [
      line(-340, 70, -40, 70, '0', 0.45), line(-340, -70, -40, -70, '0', 0.45),
      line(40, 70, 340, 70, '0', 0.45), line(40, -70, 340, -70, '0', 0.45),
      rect(-40, -120, 34, 240, '0', 0.4), rect(6, -120, 34, 240, '0', 0.4),
      circle(0, 84, 13, '0', 0.3), circle(0, -84, 13, '0', 0.3),
      cen(-400, 0, 400, 0)
    ];
  }
  function tankRound() {           // タンク（丸・平面）φ1000
    return [
      circle(0, 0, 500),
      circle(0, 0, 430, '0', 0.18),
      circle(0, 0, 70, '0', 0.25),
      line(0, 500, 0, 640, '0', 0.4), line(-40, 640, 40, 640, '0', 0.4),
      line(500, 0, 640, 0, '0', 0.4),
      cen(-580, 0, 580, 0), cen(0, -580, 0, 580)
    ];
  }
  function tankSquare() {          // タンク（角・平面）1000×1000
    return [
      rect(-500, -500, 1000, 1000),
      rect(-430, -430, 860, 860, '0', 0.18),
      circle(0, 0, 80, '0', 0.25),
      line(0, 500, 0, 640, '0', 0.4), line(-40, 640, 40, 640, '0', 0.4),
      line(500, -200, 640, -200, '0', 0.4)
    ];
  }
  function trapDrain() {           // 排水トラップ（U字）
    return [
      line(-70, 300, -70, 0, '0', 0.4), line(70, 300, 70, 0, '0', 0.4),
      arc(0, 0, 70, 180, 360, '0', 0.4),
      line(-35, 300, -35, 0, '0', 0.4), line(35, 300, 35, 0, '0', 0.4),
      arc(0, 0, 35, 180, 360, '0', 0.4),
      line(-160, 300, 160, 300, '0', 0.3)
    ];
  }
  function pressureGauge() {       // 圧力計
    return [
      circle(0, 60, 110),
      circle(0, 60, 88, '0', 0.18),
      line(0, 60, 62, 118, '0', 0.3),
      line(0, -50, 0, -190, '0', 0.4),
      line(-30, -190, 30, -190, '0', 0.4),
      text(-30, 8, 'P', 70)
    ];
  }
  function strainerSym() {         // ストレーナ（Y型）
    return [
      line(-320, 50, 320, 50, '0', 0.45), line(-320, -50, 320, -50, '0', 0.45),
      line(-40, -50, 130, -220, '0', 0.45), line(60, -50, 230, -220, '0', 0.45),
      line(130, -220, 230, -220, '0', 0.45),
      line(-10, -90, 160, -190, '0', 0.18), line(20, -70, 190, -170, '0', 0.18),
      cen(-380, 0, 380, 0)
    ];
  }

  /* ================= 記号 ================= */
  function north2() {              // 北矢印（三角）
    return [
      poly([[0, 380], [-110, -180], [0, -60], [110, -180]], true, '0', 0.35),
      line(0, -60, 0, -330, '0', 0.25),
      text(-58, 450, 'N', 190)
    ];
  }
  function north3() {              // 北矢印（シンプル）
    return [
      line(0, -300, 0, 300, '0', 0.3),
      poly([[0, 380], [-60, 180], [60, 180]], true, '0', 0.35),
      text(-52, 470, 'N', 170)
    ];
  }
  function scaleBar() {            // 縮尺バー（0〜5m）
    const e = [];
    for (let i = 0; i < 5; i++) {
      e.push(rect(i * 1000, 0, 1000, 120, '0', 0.3));
      e.push(text(i * 1000 - 60, 200, String(i), 150));
    }
    e.push(text(4940, 200, '5m', 150));
    e.push(line(0, -90, 5000, -90, '0', 0.18));
    return e;
  }
  function sectionMark() {         // 断面記号
    return [
      circle(-420, 0, 150, '0', 0.3),
      text(-475, -70, 'A', 190),
      line(-270, 0, 330, 0, '0', 0.35),
      poly([[330, 0], [210, -60], [210, 60]], true, '0', 0.35),
      line(-420, -150, -420, -320, '0', 0.25), line(-420, 150, -420, 320, '0', 0.25)
    ];
  }
  function levelMark() {           // レベル記号（GL）
    return [
      poly([[0, 0], [-110, 170], [110, 170]], true, '0', 0.3),
      line(-420, 170, 420, 170, '0', 0.3),
      text(150, 230, 'GL', 150),
      line(0, 0, 0, -160, '0', 0.25)
    ];
  }
  function gridBubble() {          // 通り芯記号
    return [
      circle(0, 0, 170, '0', 0.3),
      text(-55, -75, '1', 200),
      line(0, 170, 0, 900, 'center', 0.18, 'center'),
      line(-170, 0, 170, 0, '0', 0.18)
    ];
  }
  function benchMark() {           // ベンチマーク
    return [
      circle(0, 0, 150, '0', 0.3),
      line(-106, -106, 106, 106, '0', 0.25), line(-106, 106, 106, -106, '0', 0.25),
      text(-95, 210, 'BM', 130)
    ];
  }
  function dimArrow() {            // 寸法矢印
    return [
      line(-500, 0, 500, 0, 'dim', 0.25),
      poly([[-500, 0], [-380, -45], [-380, 45]], true, 'dim', 0.3),
      poly([[500, 0], [380, -45], [380, 45]], true, 'dim', 0.3)
    ];
  }
  function roomTag(str) {          // 室名タグ（文字＋下線）
    const w = str.length * 320;
    return [
      text(-w / 2 + 20, -110, str, 300),
      line(-w / 2, -190, w / 2, -190, 'dim', 0.25)
    ];
  }

  /* ---------- 部品一覧 ---------- */
  const PARTS = [
    /* 建具 */
    { id: 'door-single', cat: '建具', name: '片開きドア900', build: doorSingle },
    { id: 'door-single-600', cat: '建具', name: '片開きドア600', build: () => doorS(600) },
    { id: 'door-single-700', cat: '建具', name: '片開きドア700', build: () => doorS(700) },
    { id: 'door-single-800', cat: '建具', name: '片開きドア800', build: () => doorS(800) },
    { id: 'door-genkan', cat: '建具', name: '玄関ドア1000', build: doorGenkan },
    { id: 'door-parent', cat: '建具', name: '親子ドア1200', build: doorParent },
    { id: 'door-double', cat: '建具', name: '両開きドア1800', build: doorDouble },
    { id: 'door-double-1200', cat: '建具', name: '両開きドア1200', build: () => doorD(1200) },
    { id: 'door-double-1600', cat: '建具', name: '両開きドア1600', build: () => doorD(1600) },
    { id: 'door-sliding', cat: '建具', name: '引き戸1800', build: doorSliding },
    { id: 'door-slide-900', cat: '建具', name: '引き戸900', build: () => doorSlide1(900) },
    { id: 'door-slide-1200', cat: '建具', name: '引き戸1200', build: () => doorSlide1(1200) },
    { id: 'door-hikichigai', cat: '建具', name: '引違い戸1800', build: doorHikichigai },
    { id: 'door-oreto-900', cat: '建具', name: '折れ戸900', build: () => doorOreto(900) },
    { id: 'door-oreto-1200', cat: '建具', name: '折れ戸1200', build: () => doorOreto(1200) },
    { id: 'window-sliding', cat: '建具', name: '引違い窓1800', build: windowSliding },
    { id: 'window-1200', cat: '建具', name: '引違い窓1200', build: () => winS(1200) },
    { id: 'window-1600', cat: '建具', name: '引違い窓1600', build: () => winS(1600) },
    { id: 'window-hakidashi-1800', cat: '建具', name: '掃き出し窓1800', build: () => winHakidashi(1800) },
    { id: 'window-hakidashi-2400', cat: '建具', name: '掃き出し窓2400', build: () => winHakidashi(2400) },
    { id: 'window-fix-600', cat: '建具', name: 'FIX窓600', build: () => winFix(600) },
    { id: 'window-fix-900', cat: '建具', name: 'FIX窓900', build: () => winFix(900) },
    { id: 'window-fix-1200', cat: '建具', name: 'FIX窓1200', build: () => winFix(1200) },
    { id: 'window-casement-600', cat: '建具', name: '片開き窓600', build: () => winCasement(600) },
    { id: 'window-casement-900', cat: '建具', name: '片開き窓900', build: () => winCasement(900) },
    { id: 'window-demado', cat: '建具', name: '出窓1800', build: winDemado },
    /* 住宅設備 */
    { id: 'kitchen', cat: '住宅設備', name: 'キッチン2700', build: kitchen },
    { id: 'kitchen-i1800', cat: '住宅設備', name: 'キッチンI型1800', build: () => kitchenI(1800) },
    { id: 'kitchen-i2100', cat: '住宅設備', name: 'キッチンI型2100', build: () => kitchenI(2100) },
    { id: 'kitchen-i2400', cat: '住宅設備', name: 'キッチンI型2400', build: () => kitchenI(2400) },
    { id: 'kitchen-l', cat: '住宅設備', name: 'キッチンL型', build: kitchenL },
    { id: 'kitchen-sink', cat: '住宅設備', name: '流し台1200', build: kitchenSink },
    { id: 'kitchen-stove', cat: '住宅設備', name: 'コンロ600', build: kitchenStove },
    { id: 'unitbath-1216', cat: '住宅設備', name: 'ユニットバス1216', build: () => unitBath(1200, 1600) },
    { id: 'unitbath-1317', cat: '住宅設備', name: 'ユニットバス1317', build: () => unitBath(1300, 1700) },
    { id: 'unitbath-1416', cat: '住宅設備', name: 'ユニットバス1416', build: () => unitBath(1400, 1600) },
    { id: 'unitbath-1616', cat: '住宅設備', name: 'ユニットバス1616', build: () => unitBath(1600, 1600) },
    { id: 'bath', cat: '住宅設備', name: '浴槽1700', build: bath },
    { id: 'bath-1100', cat: '住宅設備', name: '浴槽1100', build: () => bathTub(1100) },
    { id: 'bath-1200', cat: '住宅設備', name: '浴槽1200', build: () => bathTub(1200) },
    { id: 'bath-1400', cat: '住宅設備', name: '浴槽1400', build: () => bathTub(1400) },
    { id: 'bath-1600', cat: '住宅設備', name: '浴槽1600', build: () => bathTub(1600) },
    { id: 'toilet', cat: '住宅設備', name: 'トイレ（タンク付き）', build: toilet },
    { id: 'toilet-tankless', cat: '住宅設備', name: 'トイレ（タンクレス）', build: toiletTankless },
    { id: 'toilet-washiki', cat: '住宅設備', name: '和式トイレ', build: toiletJapanese },
    { id: 'washbasin', cat: '住宅設備', name: '洗面台900', build: washbasin },
    { id: 'washbasin-450', cat: '住宅設備', name: '洗面台450', build: () => washB(450) },
    { id: 'washbasin-600', cat: '住宅設備', name: '洗面台600', build: () => washB(600) },
    { id: 'washbasin-750', cat: '住宅設備', name: '洗面台750', build: () => washB(750) },
    { id: 'washbasin-1200', cat: '住宅設備', name: '洗面台1200', build: () => washB(1200) },
    { id: 'washer', cat: '住宅設備', name: '洗濯機', build: washer },
    { id: 'washer-pan', cat: '住宅設備', name: '洗濯機パン', build: washerPan },
    { id: 'fridge', cat: '住宅設備', name: '冷蔵庫700', build: fridge },
    { id: 'fridge-small', cat: '住宅設備', name: '冷蔵庫（小）550', build: () => fridgeS(550, 600) },
    { id: 'fridge-large', cat: '住宅設備', name: '冷蔵庫（大）800', build: () => fridgeS(800, 750) },
    { id: 'water-heater', cat: '住宅設備', name: '給湯器', build: waterHeater },
    { id: 'ac-indoor', cat: '住宅設備', name: 'エアコン室内機', build: acIndoor },
    { id: 'ac-outdoor', cat: '住宅設備', name: 'エアコン室外機', build: acOutdoor },
    { id: 'cupboard', cat: '住宅設備', name: '食器棚', build: cupboard },
    /* 家具 */
    { id: 'bed', cat: '家具', name: 'ベッド（シングル）', build: bed },
    { id: 'bed-semidouble', cat: '家具', name: 'ベッド（セミダブル）', build: () => bedW(1200) },
    { id: 'bed-double', cat: '家具', name: 'ベッド（ダブル）', build: () => bedW(1400) },
    { id: 'bed-queen', cat: '家具', name: 'ベッド（クイーン）', build: () => bedW(1600) },
    { id: 'sofa', cat: '家具', name: 'ソファ（2人）', build: sofa },
    { id: 'sofa-1', cat: '家具', name: 'ソファ（1人）', build: sofa1 },
    { id: 'sofa-3', cat: '家具', name: 'ソファ（3人）', build: sofa3 },
    { id: 'sofa-l', cat: '家具', name: 'ソファ（L字）', build: sofaL },
    { id: 'dining', cat: '家具', name: 'ダイニング（4人）', build: dining },
    { id: 'dining-6', cat: '家具', name: 'ダイニング（6人）', build: dining6 },
    { id: 'table-1200', cat: '家具', name: 'テーブル1200', build: () => tableOnly(1200, 750) },
    { id: 'table-1500', cat: '家具', name: 'テーブル1500', build: () => tableOnly(1500, 900) },
    { id: 'zataku', cat: '家具', name: '座卓', build: zataku },
    { id: 'desk-1000', cat: '家具', name: 'デスク1000', build: () => deskW(1000) },
    { id: 'desk-1200', cat: '家具', name: 'デスク1200', build: () => deskW(1200) },
    { id: 'desk-1400', cat: '家具', name: 'デスク1400', build: () => deskW(1400) },
    { id: 'desk-wagon', cat: '家具', name: 'デスクワゴン', build: deskWagon },
    { id: 'chair', cat: '家具', name: '椅子', build: chairSingle },
    { id: 'chair-swivel', cat: '家具', name: '回転椅子', build: chairSwivel },
    { id: 'bookshelf-600', cat: '家具', name: '本棚600', build: () => shelfW(600) },
    { id: 'bookshelf-900', cat: '家具', name: '本棚900', build: () => shelfW(900) },
    { id: 'bookshelf-1200', cat: '家具', name: '本棚1200', build: () => shelfW(1200) },
    { id: 'tv-stand', cat: '家具', name: 'テレビ台', build: tvStand },
    { id: 'tansu-900', cat: '家具', name: 'タンス900', build: () => tansuW(900) },
    { id: 'tansu-1200', cat: '家具', name: 'タンス1200', build: () => tansuW(1200) },
    { id: 'tansu-1500', cat: '家具', name: 'タンス1500', build: () => tansuW(1500) },
    { id: 'dresser', cat: '家具', name: 'ドレッサー', build: dresser },
    { id: 'ottoman', cat: '家具', name: 'オットマン', build: ottoman },
    /* 建築・外構 */
    { id: 'wall-2p', cat: '建築・外構', name: '壁（2点指定）', mode: 'two', build2: wallTwo },
    { id: 'beam-2p', cat: '建築・外構', name: '梁（2点指定）', mode: 'two', build2: beamTwo },
    { id: 'fence-2p', cat: '建築・外構', name: 'フェンス（2点指定）', mode: 'two', build2: fenceTwo },
    { id: 'track-2p', cat: '建築・外構', name: '線路（2点指定）', mode: 'two', build2: trackTwo },
    { id: 'pillar-wood', cat: '建築・外構', name: '柱（木造105角）', build: pillarWood },
    { id: 'pillar-steel', cat: '建築・外構', name: '柱（鉄骨200）', build: pillarSteel },
    { id: 'stairs', cat: '建築・外構', name: '階段（直進）', build: stairs },
    { id: 'stairs-l', cat: '建築・外構', name: 'L字階段', build: stairsL },
    { id: 'stairs-spiral', cat: '建築・外構', name: '螺旋階段', build: stairsSpiral },
    { id: 'porch', cat: '建築・外構', name: '玄関ポーチ', build: porch },
    { id: 'parking', cat: '建築・外構', name: '駐車場枠', build: () => parkingW(2500, 5000) },
    { id: 'parking-kei', cat: '建築・外構', name: '駐車場枠（軽）', build: () => parkingW(2300, 3600) },
    { id: 'carport', cat: '建築・外構', name: 'カーポート', build: carport },
    { id: 'gate-1200', cat: '建築・外構', name: '門扉1200', build: () => gateW(1200) },
    { id: 'gate-1800', cat: '建築・外構', name: '門扉1800', build: () => gateW(1800) },
    { id: 'shed-1800', cat: '建築・外構', name: '物置1800', build: () => shedW(1800) },
    { id: 'shed-2700', cat: '建築・外構', name: '物置2700', build: () => shedW(2700) },
    { id: 'tree', cat: '建築・外構', name: '樹木（平面）', build: treePlan },
    { id: 'tree-big', cat: '建築・外構', name: '樹木（大）', build: () => treeR(1200) },
    { id: 'tree-small', cat: '建築・外構', name: '樹木（小）', build: () => treeR(180) },
    { id: 'hedge', cat: '建築・外構', name: '植込み', build: hedge },
    { id: 'car-plan', cat: '建築・外構', name: '自動車（平面）', build: carPlan },
    { id: 'car-kei', cat: '建築・外構', name: '軽自動車（平面）', build: () => carGen(3400, 1480) },
    { id: 'car-wagon', cat: '建築・外構', name: 'ワゴン車（平面）', build: () => carGen(4700, 1700) },
    { id: 'car-truck', cat: '建築・外構', name: 'トラック（平面）', build: truckPlan },
    { id: 'car-side', cat: '建築・外構', name: 'セダン（側面）', build: carSide },
    { id: 'bus', cat: '建築・外構', name: 'バス（平面）', build: busPlan },
    { id: 'bike', cat: '建築・外構', name: 'バイク（平面）', build: bikePlan },
    /* 電気・設備 */
    { id: 'sw-switch', cat: '電気・設備', name: 'スイッチ', build: swSwitch },
    { id: 'switch-2', cat: '電気・設備', name: 'スイッチ（2個口）', build: switch2 },
    { id: 'switch-3way', cat: '電気・設備', name: '三路スイッチ', build: switch3way },
    { id: 'outlet', cat: '電気・設備', name: 'コンセント', build: outlet },
    { id: 'outlet-double', cat: '電気・設備', name: 'コンセント（二口）', build: outletDouble },
    { id: 'outlet-earth', cat: '電気・設備', name: 'アース付きコンセント', build: outletEarth },
    { id: 'outlet-floor', cat: '電気・設備', name: 'フロアコンセント', build: outletFloor },
    { id: 'light', cat: '電気・設備', name: '照明（丸）', build: light },
    { id: 'light-square', cat: '電気・設備', name: '照明（角）', build: lightSquare },
    { id: 'downlight', cat: '電気・設備', name: 'ダウンライト', build: downlight },
    { id: 'pendant', cat: '電気・設備', name: 'ペンダントライト', build: pendant },
    { id: 'fluor', cat: '電気・設備', name: '蛍光灯', build: fluor },
    { id: 'panel-board', cat: '電気・設備', name: '分電盤', build: panelBoard },
    { id: 'vent-fan', cat: '電気・設備', name: '換気扇', build: ventFan },
    { id: 'fire-alarm', cat: '電気・設備', name: '火災報知器', build: fireAlarm },
    { id: 'intercom', cat: '電気・設備', name: 'インターホン', build: intercom },
    { id: 'info-outlet', cat: '電気・設備', name: '情報コンセント', build: infoOutlet },
    { id: 'motor', cat: '電気・設備', name: 'モーター記号', build: motorSym },
    { id: 'breaker', cat: '電気・設備', name: 'ブレーカ', build: breaker },
    { id: 'resistor', cat: '電気・設備', name: '抵抗', build: resistor },
    { id: 'capacitor', cat: '電気・設備', name: 'コンデンサ', build: capacitor },
    /* 機械 */
    { id: 'bolt-front', cat: '機械', name: 'ボルト正面', build: boltFront },
    { id: 'bolt-side', cat: '機械', name: 'ボルト側面', build: boltSide },
    { id: 'nut-side', cat: '機械', name: 'ナット側面', build: nutSide },
    { id: 'bearing', cat: '機械', name: 'ベアリング断面', build: bearingSection },
    { id: 'spring', cat: '機械', name: 'ばね側面', build: springSide },
    { id: 'gear-plan', cat: '機械', name: '歯車（平面）', build: gearPlan },
    { id: 'motor-big', cat: '機械', name: 'モーター（大）', build: () => motorPlan(300) },
    { id: 'motor-small', cat: '機械', name: 'モーター（小）', build: () => motorPlan(120) },
    { id: 'fan', cat: '機械', name: 'ファン', build: fanSym },
    { id: 'pump-side', cat: '機械', name: 'ポンプ（横型）', build: pumpSide },
    { id: 'cylinder', cat: '機械', name: 'エアシリンダ', build: cylinderSym },
    { id: 'coupling', cat: '機械', name: 'カップリング', build: coupling },
    /* 配管 */
    { id: 'pipe-2p', cat: '配管', name: '配管ライン（2点指定）', mode: 'two', build2: pipeTwo },
    { id: 'valve-gate', cat: '配管', name: 'ゲートバルブ', build: valveGate },
    { id: 'valve-ball', cat: '配管', name: 'ボールバルブ', build: valveBall },
    { id: 'valve-check', cat: '配管', name: '逆止弁', build: valveCheck },
    { id: 'valve-globe', cat: '配管', name: '玉形弁', build: valveGlobe },
    { id: 'valve-safety', cat: '配管', name: '安全弁', build: valveSafety },
    { id: 'pump', cat: '配管', name: 'ポンプ（記号）', build: pumpSym },
    { id: 'elbow', cat: '配管', name: 'エルボ', build: elbow },
    { id: 'tee', cat: '配管', name: 'チーズ', build: teeJoint },
    { id: 'reducer', cat: '配管', name: 'レジューサ', build: reducerJoint },
    { id: 'flange-joint', cat: '配管', name: 'フランジ継手', build: flangeJoint },
    { id: 'tank', cat: '配管', name: 'タンク（立面）', build: tankSym },
    { id: 'tank-round', cat: '配管', name: 'タンク（丸・平面）', build: tankRound },
    { id: 'tank-square', cat: '配管', name: 'タンク（角・平面）', build: tankSquare },
    { id: 'trap', cat: '配管', name: '排水トラップ', build: trapDrain },
    { id: 'pressure-gauge', cat: '配管', name: '圧力計', build: pressureGauge },
    { id: 'strainer', cat: '配管', name: 'ストレーナ', build: strainerSym },
    /* 記号 */
    { id: 'north', cat: '記号', name: '北矢印', build: northArrow },
    { id: 'north-2', cat: '記号', name: '北矢印（三角）', build: north2 },
    { id: 'north-3', cat: '記号', name: '北矢印（シンプル）', build: north3 },
    { id: 'scale-bar', cat: '記号', name: '縮尺バー', build: scaleBar },
    { id: 'section-mark', cat: '記号', name: '断面記号', build: sectionMark },
    { id: 'level-mark', cat: '記号', name: 'レベル記号', build: levelMark },
    { id: 'grid-bubble', cat: '記号', name: '通り芯記号', build: gridBubble },
    { id: 'benchmark', cat: '記号', name: 'ベンチマーク', build: benchMark },
    { id: 'dim-arrow', cat: '記号', name: '寸法矢印', build: dimArrow },
    { id: 'room-ldk', cat: '記号', name: '室名タグ LDK', build: () => roomTag('LDK') },
    { id: 'room-yoshitsu', cat: '記号', name: '室名タグ 洋室', build: () => roomTag('洋室') },
    { id: 'room-washitsu', cat: '記号', name: '室名タグ 和室', build: () => roomTag('和室') },
    { id: 'room-genkan', cat: '記号', name: '室名タグ 玄関', build: () => roomTag('玄関') },
    { id: 'room-rouka', cat: '記号', name: '室名タグ 廊下', build: () => roomTag('廊下') },
    { id: 'room-yokushitsu', cat: '記号', name: '室名タグ 浴室', build: () => roomTag('浴室') },
    { id: 'room-toilet', cat: '記号', name: '室名タグ トイレ', build: () => roomTag('トイレ') },
    { id: 'room-kitchen', cat: '記号', name: '室名タグ キッチン', build: () => roomTag('キッチン') },
    { id: 'room-senmen', cat: '記号', name: '室名タグ 洗面室', build: () => roomTag('洗面室') }
  ];
  const CATEGORIES = ['建具', '住宅設備', '家具', '建築・外構', '電気・設備', '機械', '配管', '記号'];

  return { PARTS, CATEGORIES, transformEntities };
})();
