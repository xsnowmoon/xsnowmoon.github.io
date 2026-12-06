/* ============================================================
   SELENE 2D CAD 手取り足取りガイド（手順解説） Ver.20261205.2.42
   ------------------------------------------------------------
   「手取り足取り教える方式」のガイド機能。
   ネットで拾ってきたような図をこのCADで描くとき、
   どのボタンを押せばいいのかを画面の上で赤い□（枠）で
   囲んで示し、説明文を読みながら、線が1本ずつ増えて
   いくのを見て学べるプレイヤーである。
   2.42 では、下書き生成の材料が増えた。画像に加えて
   CADデータ（DXF・JWW／JWC・SVG、本体の読み込みと
   同じ解析を使う）と今開いている図面からも下書きを
   作れる。CADデータはベクトルなので座標はそのまま
   正確に手順化できる。また、材料の中で「範囲（矩形）を
   指定した部分だけ」をレッスンの対象にできる。

   ・レッスンは「データ」でできている。このファイルの
     LESSONS に、ステップの並びを追加するだけでレッスンを
     増やせる（エンジン側の改修は要らない）。
     ステップの形は次の通り。
       { target: 'tool:circle'   … 赤枠で囲む対象。
                                   'tool:○○' は左ツールバーの
                                   ボタン、'#id' は要素のid、
                                   'point:x,y' は作図領域の座標、
                                   null は囲まない（導入・締め）。
         text:   '説明文',
         tool:   'circle'        … 実際にクリックするツール名
                                   （任意。アニメーション用）。
         points: [[x,y], ...]    … カーソルがたどる作図座標
                                   （任意。アニメーション用）。
         ents:   [図形, ...]     … そのステップで増える図形。
                                   id は付けない（再生時に採番）。
         fitLesson: true         … 描いた後に全体表示する
                                   （任意。最終ステップ用） }
   ・再生は学習デモ（app.js の自動再生デモ）と同じ作法：
     ステップごとのスナップショットで戻る／進むができ、
     再生ループは ui と act を二重に実行しない。
     ここでは「アニメーションしながら図形を足す」処理が
     1ステップにつき1回だけ走る形に統一してある。
   ・画像からの下書き生成もこのファイルに入っている。
     画像を二値化し、線を細線化（間引き）して中心線を
     たどり、直線・円・折れ線に近似してレッスンの
     ステップに変換する。すべて自前の新規コードで、
     既存ライブラリの複写はしていない。
     これは元の図の寸法や設計意図を復元するものでは
     なく、あくまで「下書き」である。白地に黒線の
     はっきりした線画ほど当たり、写真や複雑な図では
     粗くなる。
   ・下書きの材料は、内部では「mm座標の図形の並び」に
     統一してからレッスン化する（画像は画素→mm換算、
     CADデータと今の図面は図形要素→図形への変換）。
     変換できる図形は 直線・円・円弧・矩形・楕円・
     折れ線・スプラインで、文字・寸法・点などは
     手順化の対象外として数えて報告する。
   ============================================================ */
window.CADGuide = (() => {
  'use strict';

  /* ==========================================================
     1. レッスンデータ（組み込み）
     ========================================================== */
  /* 直径寸法は、このCADでは「引出線（leader）」図形で表す。
     app.js の直径寸法ツールが作る形とそろえてある：
     円周上の45度の点 → 反対側の点 → 引き出しの折れ点、
     文字は Φ○○.○○、文字高さ8。 */
  function dimdEnt(cx, cy, r) {
    const c = Math.SQRT1_2; // cos45° = sin45°
    const tip = { x: cx + r * c, y: cy + r * c };
    const opp = { x: cx - r * c, y: cy - r * c };
    const elbow = { x: cx - (r + 12) * c, y: cy - (r + 12) * c };
    return {
      type: 'leader', layerId: 'dim', points: [tip, opp, elbow],
      text: 'Φ' + (r * 2).toFixed(2), height: 8,
      arrowStyle: 'arrow', lineWidth: 0.18
    };
  }
  function centerLine(x1, y1, x2, y2) {
    return { type: 'line', layerId: 'center', x1, y1, x2, y2, lineType: 'center', lineWidth: 0.18 };
  }
  function outCircle(cx, cy, r) {
    return { type: 'circle', layerId: '0', cx, cy, r, lineType: 'continuous', lineWidth: 0.25 };
  }
  /* ボルト穴の中心（ピッチ円 φ90・45度配置） */
  const BOLT = 31.82; // 45 × cos45° = 31.8198…
  const BOLT_R = 5.5; // φ11

  const LESSONS = [
    {
      id: 'guide-flange',
      title: 'ガイド1：穴あきフランジ板を描く',
      fit: [-95, -95, 95, 95],
      steps: [
        {
          target: null,
          text: '手取り足取りガイドです。ネットの部品図でよく見る「穴あきフランジ板」を描きます。外形は直径120の円盤、真ん中に直径40の穴、直径90のピッチ円の上に直径11のボルト穴が4つあります。押すボタンは赤い□で囲んで示します。始めるといまの図面は消えるので、残したい図面は先に保存してください。',
          ents: []
        },
        {
          target: 'tool:centerline', tool: 'centerline',
          text: 'まず中心線です。「中心線」ボタンを押して、左（-75, 0）から右（75, 0）へ横の中心線を引きます。中心線は図形の中心を表す赤い一点鎖線です。',
          points: [[-75, 0], [75, 0]],
          ents: [centerLine(-75, 0, 75, 0)]
        },
        {
          target: 'tool:centerline', tool: 'centerline',
          text: '同じく「中心線」で、下（0, -75）から上（0, 75）へ縦の中心線を引きます。2本の中心線の交点が、この部品の中心（0, 0）です。',
          points: [[0, -75], [0, 75]],
          ents: [centerLine(0, -75, 0, 75)]
        },
        {
          target: 'tool:circle', tool: 'circle',
          text: '外形を描きます。「円」ボタンを押して、中心（0, 0）をクリックし、次に右へ60の点（60, 0）をクリックすると、直径120の円になります。',
          points: [[0, 0], [60, 0]],
          ents: [outCircle(0, 0, 60)]
        },
        {
          target: 'tool:circle', tool: 'circle',
          text: '真ん中の穴です。同じ「円」で、中心（0, 0）から半径20（20, 0）の円を描きます。直径40の穴になります。',
          points: [[0, 0], [20, 0]],
          ents: [outCircle(0, 0, 20)]
        },
        {
          target: 'tool:circle', tool: 'circle',
          text: 'ボルト穴の中心が並ぶ円（ピッチ円）を、中心線で描きます。「円」で中心（0, 0）から半径45の円です。ピッチ円は実物の線ではないので、中心線のレイヤーで描くのが決まりです。',
          points: [[0, 0], [45, 0]],
          ents: [{ type: 'circle', layerId: 'center', cx: 0, cy: 0, r: 45, lineType: 'center', lineWidth: 0.18 }]
        },
        {
          target: 'tool:circle', tool: 'circle',
          text: 'ボルト穴の1つ目です。ピッチ円の右上（31.82, 31.82）に、半径5.5（直径11）の円を描きます。中心をクリックしてから、右へ5.5の点をクリックします。',
          points: [[BOLT, BOLT], [BOLT + BOLT_R, BOLT]],
          ents: [outCircle(BOLT, BOLT, BOLT_R)]
        },
        {
          target: 'tool:circle', tool: 'circle',
          text: 'ボルト穴の2つ目です。左上（-31.82, 31.82）に同じ直径11の円を描きます。',
          points: [[-BOLT, BOLT], [-BOLT + BOLT_R, BOLT]],
          ents: [outCircle(-BOLT, BOLT, BOLT_R)]
        },
        {
          target: 'tool:circle', tool: 'circle',
          text: 'ボルト穴の3つ目です。左下（-31.82, -31.82）に直径11の円を描きます。',
          points: [[-BOLT, -BOLT], [-BOLT + BOLT_R, -BOLT]],
          ents: [outCircle(-BOLT, -BOLT, BOLT_R)]
        },
        {
          target: 'tool:circle', tool: 'circle',
          text: 'ボルト穴の4つ目です。右下（31.82, -31.82）に直径11の円を描きます。これで穴は4つそろいました。',
          points: [[BOLT, -BOLT], [BOLT + BOLT_R, -BOLT]],
          ents: [outCircle(BOLT, -BOLT, BOLT_R)]
        },
        {
          target: 'tool:centerline', tool: 'centerline',
          text: '各ボルト穴にも中心線を入れます。「中心線」で、穴の中心を通る短い十字を4か所に描きます。どの穴がどこにあるかが読み取りやすくなります。',
          points: [[BOLT - 10, BOLT], [BOLT + 10, BOLT]],
          ents: [
            centerLine(BOLT - 10, BOLT, BOLT + 10, BOLT), centerLine(BOLT, BOLT - 10, BOLT, BOLT + 10),
            centerLine(-BOLT - 10, BOLT, -BOLT + 10, BOLT), centerLine(-BOLT, BOLT - 10, -BOLT, BOLT + 10),
            centerLine(-BOLT - 10, -BOLT, -BOLT + 10, -BOLT), centerLine(-BOLT, -BOLT - 10, -BOLT, -BOLT + 10),
            centerLine(BOLT - 10, -BOLT, BOLT + 10, -BOLT), centerLine(BOLT, -BOLT - 10, BOLT, -BOLT + 10)
          ]
        },
        {
          target: 'tool:dimd', tool: 'dimd',
          text: '寸法を入れます。「直径寸法」ボタンを押して、外形の円をクリックすると Φ120.00 の寸法が付きます。',
          points: [[42.43, 42.43]],
          ents: [dimdEnt(0, 0, 60)]
        },
        {
          target: 'tool:dimd', tool: 'dimd',
          text: '真ん中の穴にも「直径寸法」で Φ40.00 を付けます。',
          points: [[14.14, 14.14]],
          ents: [dimdEnt(0, 0, 20)]
        },
        {
          target: 'tool:dimd', tool: 'dimd',
          text: 'ピッチ円にも「直径寸法」で Φ90.00 を付けます。ボルト穴の並びの大きさを示す寸法です。',
          points: [[BOLT, BOLT]],
          ents: [dimdEnt(0, 0, 45)]
        },
        {
          target: 'tool:dimd', tool: 'dimd',
          text: 'ボルト穴に「直径寸法」で Φ11.00 を付けます。同じ穴が4つあるので、寸法は1か所に付ければ十分です。',
          points: [[BOLT + 3.89, BOLT + 3.89]],
          ents: [dimdEnt(BOLT, BOLT, BOLT_R)]
        },
        {
          target: null,
          text: '完成です。外形・穴・ピッチ円・ボルト穴・中心線・直径寸法がそろいました。「前へ／次へ」で見直したり、「ここから自分で作る」で続きを描いたりできます。描きたい図が別にある場合は、その図を送ってもらえれば手順（レッスン）を作って追加できます。',
          ents: [], fitLesson: true
        }
      ]
    }
  ];

  /* ==========================================================
     2. 画像トレース（二値化→細線化→経路→直線/円/折れ線）
        すべて自前の新規コード。
     ========================================================== */
  /* 輝度がしきい値より暗い画素を「インク」とする */
  function binarize(img, threshold) {
    const W = img.width, H = img.height, d = img.data;
    const ink = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) {
      const a = d[i * 4 + 3];
      if (a < 128) continue; // 透明は白と同じ扱い
      const lum = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
      if (lum < threshold) ink[i] = 1;
    }
    return ink;
  }

  /* 小さな連結成分（ノイズ）を落とす。8近傍で数える */
  function removeSmallComponents(ink, W, H, minSize) {
    const label = new Int32Array(W * H).fill(-1);
    const out = new Uint8Array(W * H);
    let comp = 0;
    const stack = [];
    for (let s = 0; s < W * H; s++) {
      if (!ink[s] || label[s] >= 0) continue;
      const pixels = [];
      stack.length = 0; stack.push(s); label[s] = comp;
      while (stack.length) {
        const cur = stack.pop(); pixels.push(cur);
        const cx = cur % W, cy = (cur / W) | 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const ni = ny * W + nx;
          if (ink[ni] && label[ni] < 0) { label[ni] = comp; stack.push(ni); }
        }
      }
      if (pixels.length >= minSize) pixels.forEach(p => { out[p] = 1; });
      comp++;
    }
    return out;
  }

  /* Zhang–Suen の細線化。線の中心線（骨格）を残す */
  function thinZS(ink, W, H) {
    const a = Uint8Array.from(ink);
    const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : a[y * W + x];
    let changed = true;
    while (changed) {
      changed = false;
      for (let pass = 0; pass < 2; pass++) {
        const del = [];
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          if (!at(x, y)) continue;
          // P2..P9：北から時計回り
          const p2 = at(x, y - 1), p3 = at(x + 1, y - 1), p4 = at(x + 1, y), p5 = at(x + 1, y + 1);
          const p6 = at(x, y + 1), p7 = at(x - 1, y + 1), p8 = at(x - 1, y), p9 = at(x - 1, y - 1);
          const seq = [p2, p3, p4, p5, p6, p7, p8, p9];
          const B = seq.reduce((s, v) => s + v, 0);
          if (B < 2 || B > 6) continue;
          let A = 0;
          for (let i = 0; i < 8; i++) if (seq[i] === 0 && seq[(i + 1) % 8] === 1) A++;
          if (A !== 1) continue;
          if (pass === 0) { if (p2 * p4 * p6 !== 0) continue; if (p4 * p6 * p8 !== 0) continue; }
          else { if (p2 * p4 * p8 !== 0) continue; if (p2 * p6 * p8 !== 0) continue; }
          del.push(y * W + x);
        }
        if (del.length) { changed = true; del.forEach(i => { a[i] = 0; }); }
      }
    }
    return a;
  }

  /* 骨格から経路（画素の並び）を取り出す。
     端点（近傍1）と分岐点（近傍3以上）を区切りとして歩き、
     残った画素は閉じた輪として歩く。 */
  function extractPaths(skel, W, H) {
    const key = (x, y) => y * W + x;
    const inSkel = new Set();
    for (let i = 0; i < W * H; i++) if (skel[i]) inSkel.add(i);
    function nbrs(k) {
      const x = k % W, y = (k / W) | 0, res = [];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const nk = ny * W + nx;
        if (inSkel.has(nk)) res.push(nk);
      }
      return res;
    }
    const deg = new Map();
    inSkel.forEach(k => deg.set(k, nbrs(k).length));
    const isSpecial = k => deg.get(k) !== 2;
    const usedEdge = new Set();
    const ekey = (a, b) => a < b ? a + '|' + b : b + '|' + a;
    const paths = [];
    function walkFrom(start, first) {
      const path = [start, first];
      usedEdge.add(ekey(start, first));
      let prev = start, cur = first;
      while (!isSpecial(cur)) {
        const ns = nbrs(cur).filter(q => q !== prev && !usedEdge.has(ekey(cur, q)));
        if (!ns.length) break;
        const nxt = ns[0];
        usedEdge.add(ekey(cur, nxt));
        path.push(nxt);
        prev = cur; cur = nxt;
      }
      return path;
    }
    inSkel.forEach(k => {
      if (!isSpecial(k)) return;
      nbrs(k).forEach(n => { if (!usedEdge.has(ekey(k, n))) paths.push(walkFrom(k, n)); });
    });
    /* 閉じた輪（端点も分岐点もない画素の集まり） */
    inSkel.forEach(k => {
      if (isSpecial(k)) return;
      const free = nbrs(k).filter(n => !usedEdge.has(ekey(k, n)));
      if (!free.length) return;
      const path = [k];
      let prev = -1, cur = k;
      for (let guard = 0; guard < W * H + 8; guard++) {
        const ns = nbrs(cur).filter(q => q !== prev && !usedEdge.has(ekey(cur, q)));
        if (!ns.length) break;
        const nxt = ns[0];
        usedEdge.add(ekey(cur, nxt));
        if (nxt === k) { path.push(k); break; }
        path.push(nxt);
        prev = cur; cur = nxt;
      }
      if (path.length >= 4) paths.push(path);
    });
    /* ここでは短い経路も捨てない。骨格が2画素幅で残った所では
       画素がすべて分岐点扱いになり、経路が2点ずつに刻まれる
       ため、短い経路は stitchPaths でつないでから選別する */
    return paths.map(p => p.map(k => [k % W, (k / W) | 0]));
  }
  function pathLength(p) {
    let len = 0;
    for (let i = 1; i < p.length; i++) len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    return len;
  }

  /* Douglas–Peucker 法の折れ線単純化（自前実装） */
  function distToSeg(p, a, b) {
    const vx = b[0] - a[0], vy = b[1] - a[1];
    const wx = p[0] - a[0], wy = p[1] - a[1];
    const L2 = vx * vx + vy * vy;
    let t = L2 ? (wx * vx + wy * vy) / L2 : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p[0] - (a[0] + t * vx), p[1] - (a[1] + t * vy));
  }
  function dpSimplify(pts, tol) {
    if (pts.length <= 2) return pts.slice();
    const keep = new Uint8Array(pts.length);
    keep[0] = keep[pts.length - 1] = 1;
    const stack = [[0, pts.length - 1]];
    while (stack.length) {
      const [a, b] = stack.pop();
      let dmax = 0, idx = -1;
      for (let i = a + 1; i < b; i++) {
        const d = distToSeg(pts[i], pts[a], pts[b]);
        if (d > dmax) { dmax = d; idx = i; }
      }
      if (dmax > tol && idx > 0) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
    }
    return pts.filter((_, i) => keep[i]);
  }
  /* 閉じた経路の単純化：重心から一番遠い点で輪を切って2本の鎖にする */
  function dpSimplifyClosed(pts, tol) {
    const n = pts.length;
    let cx = 0, cy = 0;
    pts.forEach(p => { cx += p[0]; cy += p[1]; });
    cx /= n; cy /= n;
    let m = 0, md = -1;
    pts.forEach((p, i) => { const d = Math.hypot(p[0] - cx, p[1] - cy); if (d > md) { md = d; m = i; } });
    let q = 0; md = -1;
    pts.forEach((p, i) => { const d = Math.hypot(p[0] - pts[m][0], p[1] - pts[m][1]); if (d > md) { md = d; q = i; } });
    const chain = (from, to) => {
      const res = [];
      let i = from;
      for (let guard = 0; guard <= n; guard++) { res.push(pts[i]); if (i === to) break; i = (i + 1) % n; }
      return res;
    };
    const c1 = dpSimplify(chain(m, q), tol);
    const c2 = dpSimplify(chain(q, m), tol);
    return c1.concat(c2.slice(1, -1));
  }

  /* 円への当てはめ：重心を中心とし、距離の平均を半径とする */
  function fitCircle(pts) {
    let cx = 0, cy = 0;
    pts.forEach(p => { cx += p[0]; cy += p[1]; });
    cx /= pts.length; cy /= pts.length;
    let r = 0;
    const ds = pts.map(p => Math.hypot(p[0] - cx, p[1] - cy));
    ds.forEach(d => { r += d; });
    r /= ds.length;
    let varSum = 0;
    ds.forEach(d => { varSum += (d - r) * (d - r); });
    return { cx, cy, r, rms: Math.sqrt(varSum / ds.length) };
  }

  /* 経路のつなぎ合わせ：細線化の都合で、1本の線が分岐点で
     複数の経路に割れることがある（円が4つの弧に割れる等）。
     端点同士が重なる経路を繰り返しつないで、元の線に戻す。
     本物の分岐（十字など）では、つながった先が多少
     いい加減になるが、下書きとしては許容範囲とする。 */
  function stitchPaths(paths) {
    const nearPt = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= 2.0;
    let merged = true;
    while (merged) {
      merged = false;
      outer:
      for (let i = 0; i < paths.length; i++) {
        for (let j = i + 1; j < paths.length; j++) {
          const A = paths[i], B = paths[j];
          if (nearPt(A[A.length - 1], B[0])) paths[i] = A.concat(B.slice(1));
          else if (nearPt(A[A.length - 1], B[B.length - 1])) paths[i] = A.concat(B.slice(0, -1).reverse());
          else if (nearPt(A[0], B[B.length - 1])) paths[i] = B.concat(A.slice(1));
          else if (nearPt(A[0], B[0])) paths[i] = A.slice().reverse().concat(B.slice(1));
          else continue;
          paths.splice(j, 1);
          merged = true;
          break outer;
        }
      }
    }
    return paths;
  }

  /* 経路を図形（直線／円／折れ線）に分類する。座標は画素（y下向き） */
  function classifyPath(pts) {
    const first = pts[0], last = pts[pts.length - 1];
    const closed = pts.length > 3 && Math.hypot(first[0] - last[0], first[1] - last[1]) <= 1.6;
    const core = closed ? pts.slice(0, -1) : pts;
    if (closed && core.length >= 12) {
      const f = fitCircle(core);
      if (f.r >= 5 && f.rms <= Math.max(1.6, 0.045 * f.r)) {
        return { kind: 'circle', cx: f.cx, cy: f.cy, r: f.r };
      }
      const simp = dpSimplifyClosed(core, 1.4);
      if (simp.length >= 3) return { kind: 'polyline', points: simp, closed: true };
      return null;
    }
    const simp = dpSimplify(pts, 1.4);
    if (simp.length === 2) {
      return { kind: 'line', x1: simp[0][0], y1: simp[0][1], x2: simp[1][0], y2: simp[1][1] };
    }
    if (simp.length > 2) return { kind: 'polyline', points: simp, closed: false };
    return null;
  }

  function shapeBbox(sh) {
    if (sh.kind === 'circle') return { minX: sh.cx - sh.r, minY: sh.cy - sh.r, maxX: sh.cx + sh.r, maxY: sh.cy + sh.r };
    if (sh.kind === 'line') {
      return { minX: Math.min(sh.x1, sh.x2), minY: Math.min(sh.y1, sh.y2), maxX: Math.max(sh.x1, sh.x2), maxY: Math.max(sh.y1, sh.y2) };
    }
    let minX = 1e18, minY = 1e18, maxX = -1e18, maxY = -1e18;
    sh.points.forEach(p => { minX = Math.min(minX, p[0]); minY = Math.min(minY, p[1]); maxX = Math.max(maxX, p[0]); maxY = Math.max(maxY, p[1]); });
    return { minX, minY, maxX, maxY };
  }

  /* 画像 → 図形の配列（画素座標）。外側の輪郭が先に来るよう、
     外接矩形の面積の大きい順に並べる */
  function traceImage(img, opts) {
    const threshold = (opts && opts.threshold) || 128;
    const W = img.width, H = img.height;
    const ink = removeSmallComponents(binarize(img, threshold), W, H, 6);
    const skel = thinZS(ink, W, H);
    const paths = stitchPaths(extractPaths(skel, W, H))
      .filter(p => pathLength(p) >= 4); // つないだ後の短い経路はノイズとして捨てる
    const shapes = [];
    paths.forEach(p => { const sh = classifyPath(p); if (sh) shapes.push(sh); });
    shapes.sort((a, b) => {
      const ba = shapeBbox(a), bb = shapeBbox(b);
      return (bb.maxX - bb.minX) * (bb.maxY - bb.minY) - (ba.maxX - ba.minX) * (ba.maxY - ba.minY);
    });
    return shapes;
  }

  /* ==========================================================
     3. 図形 → 下書きレッスン（mm・通常レッスン形式）
     材料はすべて「mm座標の図形」に統一してからレッスン化
     する。mm図形の形は次の通り。
       { kind:'line', x1, y1, x2, y2 }
       { kind:'circle', cx, cy, r }
       { kind:'arc', cx, cy, r, startAngle, endAngle }（ラジアン）
       { kind:'rect', x, y, w, h }
       { kind:'ellipse', cx, cy, rx, ry, rotation }（ラジアン）
       { kind:'polyline'|'spline', points:[[x,y],...], closed }
     ========================================================== */
  const R1 = v => Math.round(v * 10) / 10;
  const R4 = v => Math.round(v * 10000) / 10000;
  const fmt = v => String(R1(v));
  const fmtDeg = rad => String(R1(rad * 180 / Math.PI));

  /* 円弧の本当の外接矩形。端点と、弧の途中にある上下左右の
     極点（0・90・180・270度）から正確に求める。
     中心±半径で見積もると、半径が数百mもある「ほぼ直線の
     緩い弧」で範囲が何百mも広がってしまい、範囲指定や
     全体表示が壊れる（実在のDXFで確認した）。弧は反時計
     回り（開始角→終了角）にたどる前提で計算する */
  function arcBboxMm(sh) {
    const TAU = Math.PI * 2;
    let sweep = (sh.endAngle - sh.startAngle) % TAU;
    if (sweep < 0) sweep += TAU;
    let minX = 1e18, minY = 1e18, maxX = -1e18, maxY = -1e18;
    const grow = a => {
      const x = sh.cx + sh.r * Math.cos(a), y = sh.cy + sh.r * Math.sin(a);
      minX = Math.min(minX, x); minY = Math.min(minY, y);
      maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
    };
    grow(sh.startAngle);
    grow(sh.endAngle);
    for (let k = 0; k < 4; k++) {
      const card = k * Math.PI / 2;
      let rel = (card - sh.startAngle) % TAU;
      if (rel < 0) rel += TAU;
      if (rel <= sweep) grow(card);
    }
    return { minX, minY, maxX, maxY };
  }

  /* mm図形の外接矩形。円弧は arcBboxMm で正確に求め、
     楕円は回転を考慮した正確な軸方向の広がりで見る */
  function shapeBboxMm(sh) {
    switch (sh.kind) {
      case 'line':
        return { minX: Math.min(sh.x1, sh.x2), minY: Math.min(sh.y1, sh.y2), maxX: Math.max(sh.x1, sh.x2), maxY: Math.max(sh.y1, sh.y2) };
      case 'circle':
        return { minX: sh.cx - sh.r, minY: sh.cy - sh.r, maxX: sh.cx + sh.r, maxY: sh.cy + sh.r };
      case 'arc':
        return arcBboxMm(sh);
      case 'rect':
        return { minX: Math.min(sh.x, sh.x + sh.w), minY: Math.min(sh.y, sh.y + sh.h), maxX: Math.max(sh.x, sh.x + sh.w), maxY: Math.max(sh.y, sh.y + sh.h) };
      case 'ellipse': {
        const t = sh.rotation || 0;
        const ex = Math.sqrt(Math.pow(sh.rx * Math.cos(t), 2) + Math.pow(sh.ry * Math.sin(t), 2));
        const ey = Math.sqrt(Math.pow(sh.rx * Math.sin(t), 2) + Math.pow(sh.ry * Math.cos(t), 2));
        return { minX: sh.cx - ex, minY: sh.cy - ey, maxX: sh.cx + ex, maxY: sh.cy + ey };
      }
      default: { // polyline / spline
        let minX = 1e18, minY = 1e18, maxX = -1e18, maxY = -1e18;
        (sh.points || []).forEach(p => {
          minX = Math.min(minX, p[0]); minY = Math.min(minY, p[1]);
          maxX = Math.max(maxX, p[0]); maxY = Math.max(maxY, p[1]);
        });
        return { minX, minY, maxX, maxY };
      }
    }
  }

  /* 範囲（矩形）で図形を絞る。外接矩形が範囲と重なる図形を
     残す（範囲の境をまたぐ図形は、丸ごと対象に含める） */
  function filterShapesByRange(shapes, range) {
    if (!range) return shapes.slice();
    const r = {
      minX: Math.min(range.minX, range.maxX), maxX: Math.max(range.minX, range.maxX),
      minY: Math.min(range.minY, range.maxY), maxY: Math.max(range.minY, range.maxY)
    };
    return shapes.filter(sh => {
      const b = shapeBboxMm(sh);
      return b.maxX >= r.minX && b.minX <= r.maxX && b.maxY >= r.minY && b.minY <= r.maxY;
    });
  }

  /* 画像トレースの図形（画素座標・y下向き）を mm図形へ換算する */
  function imageShapesToMm(shapes, pxWidth, pxHeight, realWidthMm) {
    const scale = realWidthMm ? realWidthMm / pxWidth : 300 / pxWidth;
    const X = px => R1(px * scale);
    const Y = py => R1((pxHeight - 1 - py) * scale); // 画像は y 下向き → 作図は y 上向き
    const out = [];
    (shapes || []).forEach(sh => {
      if (sh.kind === 'line') {
        out.push({ kind: 'line', x1: X(sh.x1), y1: Y(sh.y1), x2: X(sh.x2), y2: Y(sh.y2) });
      } else if (sh.kind === 'circle') {
        out.push({ kind: 'circle', cx: X(sh.cx), cy: Y(sh.cy), r: R1(sh.r * scale) });
      } else if (sh.kind === 'polyline') {
        out.push({ kind: 'polyline', points: sh.points.map(p => [X(p[0]), Y(p[1])]), closed: !!sh.closed });
      }
    });
    return out;
  }

  /* mm図形の並び → 下書きレッスン。外側の輪郭から内側の
     細部の順（外接矩形の面積の大きい順）にステップを並べる */
  function buildDraftLessonMm(shapes, opts) {
    const o = opts || {};
    const srcLabel = o.sourceLabel || '画像';
    const title = (o.name && String(o.name).trim()) || (srcLabel + 'からの下書き');
    const sorted = shapes.slice().sort((a, b) => {
      const ba = shapeBboxMm(a), bb = shapeBboxMm(b);
      return (bb.maxX - bb.minX) * (bb.maxY - bb.minY) - (ba.maxX - ba.minX) * (ba.maxY - ba.minY);
    });
    const steps = [{
      target: null,
      text: srcLabel + 'から起こした下書き「' + title + '」です。図形 ' + sorted.length + ' 本を、外側の輪郭から内側の細部の順に描いていきます。これは元の図の寸法や設計意図を復元したものではなく、あくまで下書きです。寸法はあとから整えてください。始めるといまの図面は消えるので、残したい図面は先に保存してください。',
      ents: []
    }];
    let minX = 1e18, minY = 1e18, maxX = -1e18, maxY = -1e18;
    const growB = b => { minX = Math.min(minX, b.minX); minY = Math.min(minY, b.minY); maxX = Math.max(maxX, b.maxX); maxY = Math.max(maxY, b.maxY); };
    sorted.forEach(sh => {
      growB(shapeBboxMm(sh));
      if (sh.kind === 'line') {
        const x1 = R4(sh.x1), y1 = R4(sh.y1), x2 = R4(sh.x2), y2 = R4(sh.y2);
        steps.push({
          target: 'tool:line', tool: 'line',
          text: '直線ツールで (' + fmt(x1) + ', ' + fmt(y1) + ') から (' + fmt(x2) + ', ' + fmt(y2) + ') へ線を引きます',
          points: [[x1, y1], [x2, y2]],
          ents: [{ type: 'line', layerId: '0', x1, y1, x2, y2, lineType: 'continuous', lineWidth: 0.25 }]
        });
      } else if (sh.kind === 'circle') {
        const cx = R4(sh.cx), cy = R4(sh.cy), r = R4(sh.r);
        steps.push({
          target: 'tool:circle', tool: 'circle',
          text: '円ツールで 中心 (' + fmt(cx) + ', ' + fmt(cy) + ')、半径 ' + fmt(r) + ' の円を描きます',
          points: [[cx, cy], [R4(cx + r), cy]],
          ents: [{ type: 'circle', layerId: '0', cx, cy, r, lineType: 'continuous', lineWidth: 0.25 }]
        });
      } else if (sh.kind === 'arc') {
        const cx = R4(sh.cx), cy = R4(sh.cy), r = R4(sh.r);
        const a0 = sh.startAngle, a1 = sh.endAngle;
        const amid = a0 + (a1 - a0) / 2;
        const onArc = a => [R4(cx + r * Math.cos(a)), R4(cy + r * Math.sin(a))];
        steps.push({
          target: 'tool:arc', tool: 'arc',
          text: '円弧ツールで 中心 (' + fmt(cx) + ', ' + fmt(cy) + ')、半径 ' + fmt(r) + '、' + fmtDeg(a0) + '度から' + fmtDeg(a1) + '度の円弧を描きます',
          points: [onArc(a0), onArc(amid), onArc(a1)],
          ents: [{ type: 'arc', layerId: '0', cx, cy, r, startAngle: a0, endAngle: a1, lineType: 'continuous', lineWidth: 0.25 }]
        });
      } else if (sh.kind === 'rect') {
        const x = R4(sh.x), y = R4(sh.y), w = R4(sh.w), h = R4(sh.h);
        steps.push({
          target: 'tool:rect', tool: 'rect',
          text: '矩形ツールで (' + fmt(x) + ', ' + fmt(y) + ') から (' + fmt(x + w) + ', ' + fmt(y + h) + ') へ矩形を描きます',
          points: [[x, y], [R4(x + w), R4(y + h)]],
          ents: [{ type: 'rect', layerId: '0', x, y, w, h, lineType: 'continuous', lineWidth: 0.25 }]
        });
      } else if (sh.kind === 'ellipse') {
        const cx = R4(sh.cx), cy = R4(sh.cy), rx = R4(sh.rx), ry = R4(sh.ry);
        steps.push({
          target: 'tool:ellipse', tool: 'ellipse',
          text: '楕円ツールで 中心 (' + fmt(cx) + ', ' + fmt(cy) + ')、横半径 ' + fmt(rx) + '・縦半径 ' + fmt(ry) + ' の楕円を描きます',
          points: [[cx, cy], [R4(cx + rx), cy]],
          ents: [{ type: 'ellipse', layerId: '0', cx, cy, rx, ry, rotation: sh.rotation || 0, lineType: 'continuous', lineWidth: 0.25 }]
        });
      } else if (sh.kind === 'polyline' || sh.kind === 'spline') {
        const pts = sh.points.map(p => [R4(p[0]), R4(p[1])]);
        const tour = sh.closed ? pts.concat([pts[0]]) : pts;
        const isSpline = sh.kind === 'spline';
        steps.push({
          target: isSpline ? 'tool:spline' : 'tool:polyline', tool: isSpline ? 'spline' : 'polyline',
          text: isSpline
            ? 'スプラインで ' + pts.length + ' 点を通る' + (sh.closed ? '閉じた' : '') + '曲線を描きます'
            : (sh.closed
              ? '連続線ツールで ' + pts.length + ' 点を結ぶ、閉じた折れ線を描きます'
              : '連続線ツールで ' + pts.length + ' 点の折れ線を描きます'),
          points: tour,
          ents: [{
            type: isSpline ? 'spline' : 'polyline', layerId: '0',
            points: pts.map(p => ({ x: p[0], y: p[1] })),
            closed: !!sh.closed, lineType: 'continuous', lineWidth: 0.25
          }]
        });
      }
    });
    steps.push({
      target: null,
      text: '下書きの完成です。ここから寸法を入れたり、線の位置を整えたりして仕上げてください。元の図の寸法そのものではないので、実寸に合わせる確認は必ず行ってください。',
      ents: [], fitLesson: true
    });
    const fit = sorted.length
      ? [R4(minX - 15), R4(minY - 15), R4(maxX + 15), R4(maxY + 15)]
      : [-50, -50, 50, 50];
    return {
      id: 'draft-' + Date.now().toString(36),
      title, fit, steps, draft: true
    };
  }

  /* 画像トレースの図形（画素座標）→ 下書きレッスン。
     従来の入口。mm換算して共通のレッスン化に渡す */
  function buildDraftLesson(shapes, opts) {
    const o = opts || {};
    const mmShapes = imageShapesToMm(shapes, o.pxWidth, o.pxHeight, o.realWidthMm);
    return buildDraftLessonMm(mmShapes, { name: o.name, sourceLabel: '画像' });
  }

  /* ==========================================================
     3.5 CADデータ／今の図面の図形要素 → mm図形
     本体の読み込み（io.js）が作る図形要素を、そのまま
     手順化の材料にする。ベクトルデータなので座標は
     換算なしで正確に使える。文字・寸法・引出線・点・
     ハッチングなどは「描く手順」にしにくいため対象外
     として数える（skipped）。
     ========================================================== */
  function entitiesToShapes(entities) {
    const shapes = [];
    let skipped = 0;
    const fin = v => Number.isFinite(Number(v));
    const ptOk = p => p && fin(p.x) && fin(p.y);
    (entities || []).forEach(ent => {
      if (!ent || !ent.type) { skipped++; return; }
      switch (ent.type) {
        case 'line':
          if (fin(ent.x1) && fin(ent.y1) && fin(ent.x2) && fin(ent.y2)) {
            shapes.push({ kind: 'line', x1: Number(ent.x1), y1: Number(ent.y1), x2: Number(ent.x2), y2: Number(ent.y2) });
          } else skipped++;
          break;
        case 'circle':
          if (fin(ent.cx) && fin(ent.cy) && fin(ent.r) && Number(ent.r) > 0) {
            shapes.push({ kind: 'circle', cx: Number(ent.cx), cy: Number(ent.cy), r: Number(ent.r) });
          } else skipped++;
          break;
        case 'arc':
          if (fin(ent.cx) && fin(ent.cy) && fin(ent.r) && Number(ent.r) > 0 && fin(ent.startAngle) && fin(ent.endAngle)) {
            shapes.push({ kind: 'arc', cx: Number(ent.cx), cy: Number(ent.cy), r: Number(ent.r), startAngle: Number(ent.startAngle), endAngle: Number(ent.endAngle) });
          } else skipped++;
          break;
        case 'rect':
          if (fin(ent.x) && fin(ent.y) && fin(ent.w) && fin(ent.h)) {
            shapes.push({ kind: 'rect', x: Number(ent.x), y: Number(ent.y), w: Number(ent.w), h: Number(ent.h) });
          } else skipped++;
          break;
        case 'ellipse':
          if (fin(ent.cx) && fin(ent.cy) && fin(ent.rx) && fin(ent.ry)) {
            shapes.push({ kind: 'ellipse', cx: Number(ent.cx), cy: Number(ent.cy), rx: Number(ent.rx), ry: Number(ent.ry), rotation: fin(ent.rotation) ? Number(ent.rotation) : 0 });
          } else skipped++;
          break;
        case 'polyline': case 'spline':
          if (Array.isArray(ent.points) && ent.points.length >= 2 && ent.points.every(ptOk)) {
            shapes.push({ kind: ent.type, points: ent.points.map(p => [Number(p.x), Number(p.y)]), closed: !!ent.closed });
          } else skipped++;
          break;
        default:
          skipped++;
      }
    });
    return { shapes, skipped };
  }

  /* 図形要素の並び → 下書きレッスン（範囲指定つき）。
     opts: { name, range:{minX,minY,maxX,maxY}|null, sourceLabel } */
  function buildDraftFromEntities(entities, opts) {
    const o = opts || {};
    const conv = entitiesToShapes(entities);
    let shapes = conv.shapes;
    if (o.range) shapes = filterShapesByRange(shapes, o.range);
    const lesson = buildDraftLessonMm(shapes, { name: o.name, sourceLabel: o.sourceLabel || 'CADデータ' });
    return { lesson, shapeCount: shapes.length, totalShapes: conv.shapes.length, skipped: conv.skipped };
  }

  /* 図形の並び全体の外接矩形（読み込んだ材料の範囲表示用） */
  function shapesBounds(shapes) {
    if (!shapes || !shapes.length) return null;
    let minX = 1e18, minY = 1e18, maxX = -1e18, maxY = -1e18;
    shapes.forEach(sh => {
      const b = shapeBboxMm(sh);
      minX = Math.min(minX, b.minX); minY = Math.min(minY, b.minY);
      maxX = Math.max(maxX, b.maxX); maxY = Math.max(maxY, b.maxY);
    });
    return { minX: R4(minX), minY: R4(minY), maxX: R4(maxX), maxY: R4(maxY) };
  }

  /* ==========================================================
     4. 下書きレッスンの保存（localStorage）
     ========================================================== */
  const DRAFT_KEY = 'selene_2d_guide_drafts_v1';
  function loadDrafts() {
    try {
      const v = JSON.parse(localStorage.getItem(DRAFT_KEY) || '[]');
      return Array.isArray(v) ? v.filter(l => l && l.steps) : [];
    } catch (e) { return []; }
  }
  function saveDraft(lesson) {
    const list = loadDrafts().filter(l => l.id !== lesson.id);
    list.unshift(lesson);
    localStorage.setItem(DRAFT_KEY, JSON.stringify(list));
    return list;
  }
  function deleteDraft(id) {
    const list = loadDrafts().filter(l => l.id !== id);
    localStorage.setItem(DRAFT_KEY, JSON.stringify(list));
    return list;
  }
  function allLessons() { return LESSONS.concat(loadDrafts()); }

  /* ==========================================================
     5. ガイドプレイヤー（ブラウザ用。Node検証では読み込まない）
     ========================================================== */
  const api = {
    LESSONS, traceImage, buildDraftLesson, loadDrafts, saveDraft, deleteDraft, allLessons,
    shapeBboxMm, arcBboxMm, filterShapesByRange, imageShapesToMm, buildDraftLessonMm,
    entitiesToShapes, buildDraftFromEntities, shapesBounds
  };
  if (typeof document === 'undefined' || !document.getElementById || !document.getElementById('nx2-guide-panel')) {
    return api;
  }

  const S = () => window.CADState;
  const canvas = document.getElementById('cadCanvas');
  const $ = id => document.getElementById(id);

  function redraw() {
    if (canvas && window.CADRenderer) {
      const ctx = canvas.getContext('2d');
      if (ctx) window.CADRenderer.render(canvas, ctx);
    }
  }
  function toast(msg) {
    const el = $('toastBanner');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(() => { el.style.display = 'none'; }, 2400);
  }
  function fitBox(minX, minY, maxX, maxY) {
    const w = canvas.clientWidth || 800, h = canvas.clientHeight || 600;
    const bw = Math.max(10, maxX - minX), bh = Math.max(10, maxY - minY);
    const sc = Math.max(0.02, Math.min(w / (bw * 1.12), h / (bh * 1.12)));
    S().view.scale = sc;
    S().view.panX = w / 2 - (minX + bw / 2) * sc;
    S().view.panY = h / 2 + (minY + bh / 2) * sc;
    redraw();
  }
  function snap() {
    if (window.__syncSheet) window.__syncSheet();
    return JSON.stringify({ sheets: S().sheets, activeSheetId: S().activeSheetId });
  }
  function restore(json) {
    const d = JSON.parse(json);
    S().sheets = d.sheets;
    S().activeSheetId = d.activeSheetId;
    const sh = S().sheets.find(x => x.id === S().activeSheetId);
    if (sh) S().entities = sh.entities;
    S().selectedIds = new Set();
    if (window.__refreshSheetTabs) window.__refreshSheetTabs();
    redraw();
  }
  function clearDrawing() {
    const ents = [];
    S().sheets = [{ id: 'sheet_main', name: 'シート1', kind: 'model', entities: ents }];
    S().activeSheetId = 'sheet_main';
    S().entities = ents;
    S().selectedIds = new Set();
    if (window.__clearHistory) window.__clearHistory();
    if (window.__updateUndoRedoButtons) window.__updateUndoRedoButtons();
    if (window.__refreshSheetTabs) window.__refreshSheetTabs();
    redraw();
  }

  /* ---------- 赤枠とカーソル ---------- */
  let styleInjected = false;
  function ensureStyle() {
    if (styleInjected) return;
    styleInjected = true;
    const st = document.createElement('style');
    st.textContent = '@keyframes nx2GuidePulse{0%{box-shadow:0 0 0 0 rgba(239,68,68,.55)}100%{box-shadow:0 0 0 9px rgba(239,68,68,0)}}'
      + '#nx2-guide-box{animation:nx2GuidePulse 1.1s ease-out infinite}';
    document.head.appendChild(st);
  }
  function boxEl() {
    let el = $('nx2-guide-box');
    if (!el) {
      el = document.createElement('div');
      el.id = 'nx2-guide-box';
      el.style.cssText = 'position:fixed;left:0;top:0;width:10px;height:10px;border:3px solid #ef4444;border-radius:6px;z-index:90;pointer-events:none;display:none;';
      document.body.appendChild(el);
    }
    return el;
  }
  function cursorEl() {
    let el = $('nx2-guide-cursor');
    if (!el) {
      el = document.createElement('div');
      el.id = 'nx2-guide-cursor';
      el.style.cssText = 'position:fixed;left:0;top:0;width:24px;height:24px;margin:-12px 0 0 -12px;border-radius:50%;background:#ef4444;border:3px solid #fff;box-shadow:0 2px 10px rgba(0,0,0,.55);z-index:91;pointer-events:none;display:none;transition:left .7s ease,top .7s ease;';
      document.body.appendChild(el);
    }
    return el;
  }
  function ripple(clientX, clientY) {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;left:' + (clientX - 5) + 'px;top:' + (clientY - 5) + 'px;width:10px;height:10px;border-radius:50%;border:3px solid #f59e0b;z-index:91;pointer-events:none;';
    document.body.appendChild(d);
    const a = d.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(6)', opacity: 0 }], { duration: 500, easing: 'ease-out' });
    a.onfinish = () => d.remove();
  }

  const G = { playing: false, paused: false, idx: 0, session: 0, snaps: [], speed: 1, started: false, lesson: null, target: undefined };
  const steps = () => G.lesson.steps;

  function resolveTarget(target) {
    if (!target) return null;
    if (target.indexOf('tool:') === 0) {
      return { el: document.querySelector('.tool-btn[data-tool="' + target.slice(5) + '"]') };
    }
    if (target.charAt(0) === '#') return { el: $(target.slice(1)) };
    if (target.indexOf('point:') === 0) {
      const xy = target.slice(6).split(',').map(Number);
      return { point: xy };
    }
    return null;
  }
  function placeBox() {
    const box = boxEl();
    const r = resolveTarget(G.target);
    if (!r) { box.style.display = 'none'; return; }
    ensureStyle();
    if (r.el) {
      if (!r.el.getBoundingClientRect) { box.style.display = 'none'; return; }
      const rect = r.el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) { box.style.display = 'none'; return; }
      box.style.left = (rect.left - 5) + 'px';
      box.style.top = (rect.top - 5) + 'px';
      box.style.width = (rect.width + 10) + 'px';
      box.style.height = (rect.height + 10) + 'px';
      box.style.display = 'block';
    } else if (r.point && window.CADGeom && canvas) {
      const sp = window.CADGeom.worldToScreen(r.point[0], r.point[1]);
      const rect = canvas.getBoundingClientRect();
      const cx = rect.left + sp.x, cy = rect.top + sp.y;
      box.style.left = (cx - 16) + 'px';
      box.style.top = (cy - 16) + 'px';
      box.style.width = '32px';
      box.style.height = '32px';
      box.style.display = 'block';
    } else {
      box.style.display = 'none';
    }
  }
  function showTarget(target) {
    G.target = target;
    const r = resolveTarget(target);
    if (r && r.el && r.el.scrollIntoView) {
      try { r.el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { /* そのまま続ける */ }
    }
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(placeBox);
    else placeBox();
  }
  function hideBox() { G.target = undefined; boxEl().style.display = 'none'; }

  function setCaption(text) {
    const cap = $('nx2-guide-caption');
    if (cap) cap.textContent = text || '';
    const sub = $('nx2-guide-subtitle');
    if (sub) { sub.textContent = text || ''; sub.style.display = text ? 'block' : 'none'; }
    setProgress();
  }
  function setProgress() {
    const el = $('nx2-guide-progress');
    if (el) el.textContent = G.started && G.lesson ? 'ステップ ' + G.idx + ' / ' + steps().length : '';
  }

  /* ---------- 再生エンジン（学習デモと同じ作法） ---------- */
  const alive = session => G.session === session && G.playing;
  const rawSleep = ms => new Promise(res => setTimeout(res, ms));
  async function sleep(ms, session) {
    let left = ms / (G.speed || 1);
    while (left > 0) {
      if (!alive(session)) return false;
      if (G.paused) { await rawSleep(120); continue; }
      const stepMs = Math.min(100, left);
      await rawSleep(stepMs);
      left -= stepMs;
    }
    return alive(session);
  }
  function cursorTo(clientX, clientY, session) {
    return new Promise(res => {
      const el = cursorEl();
      el.style.display = 'block';
      el.style.left = clientX + 'px';
      el.style.top = clientY + 'px';
      setTimeout(() => res(alive(session)), 750 / (G.speed || 1));
    });
  }
  function clientOf(wx, wy) {
    const sp = window.CADGeom.worldToScreen(wx, wy);
    const rect = canvas.getBoundingClientRect();
    return { x: rect.left + sp.x, y: rect.top + sp.y };
  }
  /* 図形を足すのはここだけ（1ステップ1回。二重実行しない） */
  function applyStep(step) {
    if (step.ents && step.ents.length) {
      if (typeof window.saveHistory === 'function') window.saveHistory();
      step.ents.forEach(spec => {
        const ent = Object.assign({}, spec, { id: window.uid() });
        if (spec.points) ent.points = spec.points.map(p => Array.isArray(p) ? { x: p.x, y: p.y } : Object.assign({}, p));
        S().entities.push(ent);
      });
      if (window.__syncSheet) window.__syncSheet();
      redraw();
    }
    if (step.fitLesson && G.lesson && G.lesson.fit) {
      const f = G.lesson.fit;
      fitBox(f[0], f[1], f[2], f[3]);
    }
  }
  async function animateStep(step, session) {
    if (step.tool) {
      const btn = document.querySelector('.tool-btn[data-tool="' + step.tool + '"]');
      if (btn) {
        const rect = btn.getBoundingClientRect();
        if (!await cursorTo(rect.left + rect.width / 2, rect.top + rect.height / 2, session)) return false;
        ripple(rect.left + rect.width / 2, rect.top + rect.height / 2);
        btn.click();
        if (!await sleep(350, session)) return false;
      }
    }
    if (step.points) {
      for (const p of step.points) {
        const c = clientOf(p[0], p[1]);
        if (!await cursorTo(c.x, c.y, session)) return false;
        ripple(c.x, c.y);
        if (!await sleep(260, session)) return false;
      }
    }
    return alive(session);
  }
  async function run(session) {
    while (alive(session) && G.idx < steps().length) {
      if (G.paused) { await rawSleep(120); continue; }
      const step = steps()[G.idx];
      setCaption(step.text);
      showTarget(step.target);
      const readMs = Math.min(7000, Math.max(2200, (step.text || '').length * 120));
      if (!await sleep(readMs, session)) return;
      if (!await animateStep(step, session)) return;
      if (!alive(session)) return;
      applyStep(step);
      G.idx++;
      G.snaps[G.idx] = snap();
      setProgress();
      placeBox();
      if (!await sleep(800, session)) return;
    }
    if (alive(session)) {
      G.playing = false;
      cursorEl().style.display = 'none';
      hideBox();
      setCaption('終わりです。「前へ／次へ」で見直したり、「ここから自分で作る」で続きを描いたりできます');
    }
  }
  function currentLesson() {
    const sel = $('nx2-guide-lesson');
    const id = sel ? sel.value : null;
    return allLessons().find(l => l.id === id) || allLessons()[0] || null;
  }
  function start() {
    stop();
    const lesson = currentLesson();
    if (!lesson) { toast('レッスンがありません'); return; }
    G.lesson = lesson;
    clearDrawing();
    if (lesson.fit) fitBox(lesson.fit[0], lesson.fit[1], lesson.fit[2], lesson.fit[3]);
    G.snaps = [snap()];
    G.idx = 0;
    G.started = true;
    hideBox();
    setCaption(lesson.title + '。全 ' + lesson.steps.length + ' ステップです。「次へ」か「自動再生」で進めてください');
    setProgress();
  }
  function play() {
    if (G.playing) { G.paused = false; return; }
    if (!G.started || !G.lesson || G.idx >= steps().length) start();
    if (!G.lesson) return;
    G.playing = true;
    G.paused = false;
    const sess = ++G.session;
    run(sess);
  }
  function stop() {
    G.session++;
    G.playing = false;
    G.paused = false;
    const c = $('nx2-guide-cursor');
    if (c) c.style.display = 'none';
  }
  function showCompleted() {
    if (!G.lesson) return;
    if (G.idx > 0) {
      const st = steps()[G.idx - 1];
      setCaption(st.text);
      showTarget(st.target);
    } else {
      hideBox();
      setCaption(G.lesson.title + '。全 ' + steps().length + ' ステップです。「次へ」か「自動再生」で進めてください');
    }
    setProgress();
  }
  function back() {
    if (!G.started) return;
    stop();
    if (G.idx > 0) {
      const target = G.idx - 1;
      if (G.snaps[target] != null) {
        restore(G.snaps[target]);
        G.idx = target;
        showCompleted();
      }
    }
  }
  function fwd() {
    if (!G.started || !G.lesson) start();
    if (!G.lesson) return;
    stop();
    if (G.idx >= steps().length) return;
    if (G.snaps[G.idx + 1] != null) {
      restore(G.snaps[G.idx + 1]);
      G.idx++;
      showCompleted();
      return;
    }
    const step = steps()[G.idx];
    setCaption(step.text);
    showTarget(step.target);
    applyStep(step);
    G.idx++;
    G.snaps[G.idx] = snap();
    setProgress();
    placeBox();
  }
  function endGuide() {
    stop();
    hideBox();
    setCaption('');
    $('nx2-guide-panel').style.display = 'none';
  }
  function takeover() {
    endGuide();
    toast('ここから自由に描けます');
  }

  /* ---------- レッスン一覧 ---------- */
  function refreshLessonList(selectId) {
    const sel = $('nx2-guide-lesson');
    if (!sel) return;
    const list = allLessons();
    sel.innerHTML = '';
    list.forEach(l => {
      const o = document.createElement('option');
      o.value = l.id;
      o.textContent = l.title + (l.draft ? '（下書き）' : '');
      sel.appendChild(o);
    });
    if (selectId && list.some(l => l.id === selectId)) sel.value = selectId;
    updateDraftButtons();
  }
  function updateDraftButtons() {
    const sel = $('nx2-guide-lesson');
    const lesson = sel ? allLessons().find(l => l.id === sel.value) : null;
    const isDraft = !!(lesson && lesson.draft);
    const ex = $('nx2-guide-export'); if (ex) ex.disabled = !isDraft;
    const del = $('nx2-guide-del'); if (del) del.disabled = !isDraft;
  }

  /* ---------- 下書き生成（画像／CADデータ／今の図面） ---------- */
  let imgData = null; // {data, width, height}
  let cadData = null; // {entities, fileName, shapeCount, skipped, bounds}
  function setStatus(msg) {
    const el = $('nx2-guide-status');
    if (el) el.textContent = msg || '';
  }
  function srcMode() {
    const checked = document.querySelector('input[name="nx2-guide-src"]:checked');
    return checked ? checked.value : 'image';
  }
  function setBoundsText(txt) {
    const el = $('nx2-guide-bounds');
    if (el) el.textContent = txt || '';
  }
  function fmtBounds(b) {
    if (!b) return '';
    return '材料の範囲：X ' + fmt(b.minX) + ' 〜 ' + fmt(b.maxX) + '、Y ' + fmt(b.minY) + ' 〜 ' + fmt(b.maxY) + '（mm）';
  }
  /* 材料の切り替えに合わせて、入力欄の表示と範囲表示を合わせる */
  function updateSrcBoxes() {
    const src = srcMode();
    [['image', 'nx2-guide-box-image'], ['cad', 'nx2-guide-box-cad'], ['current', 'nx2-guide-box-current']].forEach(pair => {
      const box = $(pair[1]);
      if (box) box.style.display = src === pair[0] ? 'block' : 'none';
    });
    if (src === 'cad') {
      setBoundsText(cadData ? fmtBounds(cadData.bounds) : 'まだCADデータが読み込まれていません');
    } else if (src === 'current') {
      const conv = entitiesToShapes(S().entities || []);
      setBoundsText(conv.shapes.length ? fmtBounds(shapesBounds(conv.shapes)) : '今の図面に、手順化できる図形がありません');
    } else {
      setBoundsText(imgData ? '画像 ' + imgData.width + '×' + imgData.height + ' px（mmへの換算は「図の実寸の幅」で決まります）' : '');
    }
  }
  function onFileChosen(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const MAXW = 1600;
        const scaleDown = img.width > MAXW ? MAXW / img.width : 1;
        const cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(img.width * scaleDown));
        cv.height = Math.max(1, Math.round(img.height * scaleDown));
        const ctx = cv.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.drawImage(img, 0, 0, cv.width, cv.height);
        const d = ctx.getImageData(0, 0, cv.width, cv.height);
        imgData = { data: d.data, width: d.width, height: d.height };
        setStatus('画像を読み込みました（' + d.width + '×' + d.height + '）。しきい値を調整して「下書きを生成」を押してください');
        updateSrcBoxes();
      };
      img.onerror = () => setStatus('画像を読めませんでした。PNGやJPGの画像を選んでください');
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }
  /* CADデータの読み込み。本体の読み込み（io.js）と同じ解析を
     使い、得られた図形要素をそのまま材料として覚える */
  function finishCadLoad(entities, fileName) {
    const conv = entitiesToShapes(entities);
    cadData = {
      entities, fileName,
      shapeCount: conv.shapes.length, skipped: conv.skipped,
      bounds: shapesBounds(conv.shapes)
    };
    if (!conv.shapes.length) {
      setStatus('「' + fileName + '」から手順化できる図形（直線・円・円弧・矩形・楕円・折れ線）が見つかりませんでした');
    } else {
      setStatus('CADデータ「' + fileName + '」を読み込みました：手順化できる図形 ' + conv.shapes.length + ' 件' +
        (conv.skipped ? '（対象外 ' + conv.skipped + ' 件は除きます）' : '') + '。「下書きを生成」を押してください');
    }
    updateSrcBoxes();
  }
  function onCadFileChosen(file) {
    if (!file) return;
    if (!window.CADIO) { setStatus('読み込みモジュール（io.js）が読み込まれていません'); return; }
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const reader = new FileReader();
    if (ext === 'jww' || ext === 'jwc') {
      reader.onload = ev => {
        try {
          const res = window.CADIO.parseJwwBuffer(ev.target.result);
          finishCadLoad(res.entities, file.name);
        } catch (err) { setStatus('JWWを読めませんでした：' + err.message); }
      };
      reader.readAsArrayBuffer(file);
      return;
    }
    if (ext === 'dxf' || ext === 'svg') {
      reader.onload = ev => {
        try {
          const text = String(ev.target.result || '');
          const entities = ext === 'dxf' ? window.CADIO.parseDxfText(text) : window.CADIO.parseSvgText(text);
          finishCadLoad(entities, file.name);
        } catch (err) { setStatus(ext.toUpperCase() + ' を読めませんでした：' + err.message); }
      };
      reader.readAsText(file, 'utf-8');
      return;
    }
    setStatus('対応しているCADデータは DXF・JWW・JWC・SVG です');
  }
  /* 範囲指定の読み取り。チェックが無いときは null、
     チェックがあるのに数値がそろわないときは 'invalid' */
  function readRangeOpt() {
    const on = $('nx2-guide-range-on');
    if (!on || !on.checked) return null;
    const v = id => parseFloat(($(id) || {}).value);
    const rx1 = v('nx2-guide-rx1'), ry1 = v('nx2-guide-ry1'), rx2 = v('nx2-guide-rx2'), ry2 = v('nx2-guide-ry2');
    if (![rx1, ry1, rx2, ry2].every(Number.isFinite)) return 'invalid';
    return { minX: rx1, minY: ry1, maxX: rx2, maxY: ry2 };
  }
  /* 「選択図形の範囲を入れる」：選択中の図形（無ければ図面
     全体）の範囲を、範囲指定の欄へ写す */
  function fillRangeFromSelection() {
    const st = S();
    let pool = (st.entities || []).filter(e => st.selectedIds && st.selectedIds.has(e.id));
    if (!pool.length) pool = st.entities || [];
    const conv = entitiesToShapes(pool);
    const b = shapesBounds(conv.shapes);
    if (!b) { setStatus('範囲を取る図形がありません'); return; }
    const set = (id, val) => { const el = $(id); if (el) el.value = val; };
    set('nx2-guide-rx1', b.minX); set('nx2-guide-ry1', b.minY);
    set('nx2-guide-rx2', b.maxX); set('nx2-guide-ry2', b.maxY);
    const on = $('nx2-guide-range-on');
    if (on) on.checked = true;
    setStatus('選択図形の範囲を入れました（X ' + fmt(b.minX) + '〜' + fmt(b.maxX) + '、Y ' + fmt(b.minY) + '〜' + fmt(b.maxY) + '）');
  }
  function finishDraft(lesson, shapes, extraNote) {
    try { saveDraft(lesson); } catch (e) { setStatus('保存できませんでした（保存容量の上限かもしれません）。JSONで書き出してください'); return; }
    refreshLessonList(lesson.id);
    const count = kind => shapes.filter(s => s.kind === kind).length;
    const parts = [];
    if (count('line')) parts.push('直線 ' + count('line'));
    if (count('circle')) parts.push('円 ' + count('circle'));
    if (count('arc')) parts.push('円弧 ' + count('arc'));
    if (count('rect')) parts.push('矩形 ' + count('rect'));
    if (count('ellipse')) parts.push('楕円 ' + count('ellipse'));
    if (count('polyline')) parts.push('折れ線 ' + count('polyline'));
    if (count('spline')) parts.push('曲線 ' + count('spline'));
    setStatus('下書きを作りました：全 ' + lesson.steps.length + ' ステップ（' + parts.join('・') + '）。レッスン一覧に残しました。「最初から」で再生できます' + (extraNote || ''));
  }
  function generateDraft() {
    const src = srcMode();
    const name = (($('nx2-guide-name') || {}).value || '').trim();
    const range = readRangeOpt();
    if (range === 'invalid') { setStatus('範囲指定の数値（X1・Y1・X2・Y2）を全部入れてください。範囲を使わないときはチェックを外してください'); return; }
    if (src === 'cad') {
      if (!cadData) { setStatus('先にCADデータファイル（DXF・JWW・JWC・SVG）を選んでください'); return; }
      const res = buildDraftFromEntities(cadData.entities, { name: name || undefined, range, sourceLabel: 'CADデータ' });
      if (!res.shapeCount) { setStatus(range ? '指定した範囲の中に、手順化できる図形がありませんでした' : '手順化できる図形がありませんでした'); return; }
      const shapes = filterShapesByRange(entitiesToShapes(cadData.entities).shapes, range);
      finishDraft(res.lesson, shapes,
        (range ? '（範囲指定で ' + res.totalShapes + ' 件中 ' + res.shapeCount + ' 件が対象）' : '') +
        (res.skipped ? '（対象外 ' + res.skipped + ' 件は除きました）' : ''));
      return;
    }
    if (src === 'current') {
      const res = buildDraftFromEntities(S().entities || [], { name: name || undefined, range, sourceLabel: '今の図面' });
      if (!res.shapeCount) { setStatus(range ? '指定した範囲の中に、手順化できる図形がありませんでした' : '今の図面に、手順化できる図形（直線・円・円弧・矩形・楕円・折れ線）がありません'); return; }
      const shapes = filterShapesByRange(entitiesToShapes(S().entities || []).shapes, range);
      finishDraft(res.lesson, shapes,
        (range ? '（範囲指定で ' + res.totalShapes + ' 件中 ' + res.shapeCount + ' 件が対象）' : '') +
        (res.skipped ? '（対象外 ' + res.skipped + ' 件は除きました）' : ''));
      return;
    }
    /* 画像（従来の経路） */
    if (!imgData) { setStatus('先に画像ファイルを選んでください'); return; }
    const th = parseInt(($('nx2-guide-th') || {}).value, 10) || 128;
    const pxShapes = traceImage(imgData, { threshold: th });
    if (!pxShapes.length) {
      setStatus('図形が見つかりませんでした。しきい値を変えて、もう一度試してください');
      return;
    }
    const wVal = parseFloat(($('nx2-guide-width') || {}).value);
    let shapes = imageShapesToMm(pxShapes, imgData.width, imgData.height, isFinite(wVal) && wVal > 0 ? wVal : null);
    const totalShapes = shapes.length;
    if (range) shapes = filterShapesByRange(shapes, range);
    if (!shapes.length) { setStatus('指定した範囲の中に、図形がありませんでした'); return; }
    const lesson = buildDraftLessonMm(shapes, { name: name || undefined, sourceLabel: '画像' });
    finishDraft(lesson, shapes, range ? '（範囲指定で ' + totalShapes + ' 件中 ' + shapes.length + ' 件が対象）' : '');
  }
  function exportDraft() {
    const lesson = currentLesson();
    if (!lesson || !lesson.draft) return;
    const blob = new Blob([JSON.stringify(lesson, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'guide-draft.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  /* ---------- 配線 ---------- */
  $('btnNx2Guide').addEventListener('click', () => {
    const p = $('nx2-guide-panel');
    p.style.display = p.style.display === 'none' ? 'block' : 'none';
  });
  $('nx2-guide-close').addEventListener('click', endGuide);
  $('nx2-guide-start').addEventListener('click', start);
  $('nx2-guide-play').addEventListener('click', play);
  $('nx2-guide-pause').addEventListener('click', () => { if (G.playing) G.paused = true; });
  $('nx2-guide-back').addEventListener('click', back);
  $('nx2-guide-fwd').addEventListener('click', fwd);
  $('nx2-guide-stop').addEventListener('click', endGuide);
  $('nx2-guide-takeover').addEventListener('click', takeover);
  $('nx2-guide-speed').addEventListener('change', e => { G.speed = parseFloat(e.target.value) || 1; });
  $('nx2-guide-lesson').addEventListener('change', () => {
    stop();
    G.started = false;
    G.snaps = [];
    G.idx = 0;
    G.lesson = currentLesson();
    hideBox();
    setCaption(G.lesson ? G.lesson.title + '。「最初から」を押すと始まります' : '');
    updateDraftButtons();
  });
  $('nx2-guide-file').addEventListener('change', e => onFileChosen(e.target.files && e.target.files[0]));
  $('nx2-guide-th').addEventListener('input', e => {
    const v = $('nx2-guide-thval');
    if (v) v.textContent = e.target.value;
  });
  /* 2.42：下書きの材料（画像／CADデータ／今の図面）の切り替え */
  document.querySelectorAll('input[name="nx2-guide-src"]').forEach(r => {
    r.addEventListener('change', updateSrcBoxes);
  });
  const cadFileEl = $('nx2-guide-cadfile');
  if (cadFileEl) cadFileEl.addEventListener('change', e => onCadFileChosen(e.target.files && e.target.files[0]));
  const rangeFillEl = $('nx2-guide-range-fill');
  if (rangeFillEl) rangeFillEl.addEventListener('click', fillRangeFromSelection);
  updateSrcBoxes();
  $('nx2-guide-gen').addEventListener('click', generateDraft);
  $('nx2-guide-export').addEventListener('click', exportDraft);
  $('nx2-guide-del').addEventListener('click', () => {
    const lesson = currentLesson();
    if (!lesson || !lesson.draft) return;
    deleteDraft(lesson.id);
    if (G.lesson && G.lesson.id === lesson.id) { stop(); G.started = false; G.lesson = null; }
    refreshLessonList();
    setStatus('下書き「' + lesson.title + '」を一覧から消しました');
  });
  window.addEventListener('resize', () => { if (G.target !== undefined) placeBox(); });
  window.addEventListener('scroll', () => { if (G.target !== undefined) placeBox(); }, true);

  refreshLessonList();
  api._player = G; // 検証・保守用
  return api;
})();
