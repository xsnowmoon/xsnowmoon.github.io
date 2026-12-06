/* ============================================================
   SELENE 2D CAD 計測図形（定規・分度器） Ver.20261205.2.42
   ------------------------------------------------------------
   図面の中に「本物の定規や分度器そっくりの図形」を置く道具。
   2.42 からは、上部バーの「計測図形」ボタンで開く専用
   パネルに移った（2.41 までは型紙パネルの中にあった）。
   あわせて、実機チェックで「数字が大きすぎる」との指摘が
   あったため、数字（文字）の高さを指定できるようにし、
   既定の大きさも見本の定規・分度器の比率に合わせて
   控えめにした。文字の高さは生成条件として図形の属性
   （rulerTextHeight／protractorTextHeight）に残る。
   使い道は主に、実寸で印刷した図の検査である。印刷は
   紙の伸び縮みや送りの誤差で、ほぼ必ず寸法が狂う。
   図の横に定規を一緒に印刷しておけば、印刷された目盛りを
   実物の定規で測ることで、その印刷がどれだけ狂って
   いるかがその場で分かる。印刷した図の上に完成品を
   載せて寸法を確かめる検査にも、そのまま使える。

   ・定規／巻き尺：単位は mm とインチの切替。長さは
     自由入力で上限なし（数百メートル級でも動く）。
     最小の目盛りは 0.1mm まで選べる（それより細かい
     目盛りは印刷しても見分けがつかないので実用の限界）。
     目盛りは普通の定規の段取りで、小目盛り、5単位で
     少し長く、10単位で一番長い。主要目盛りには数字が
     入る（mm系はcmの数字、インチはインチの数字、長い
     ものはmの数字）。長い定規では目盛りの間隔を自動で
     粗くして本数が爆発しないようにし、その場合も
     「5で中、10で大」の段取りと数字は保つ。
     横置き／縦置きの両対応。
   ・分度器：種類が選べる。半円180度（学校用の見慣れた
     形。両方向の目盛りと数字つき）、全円360度、
     四半円90度。種類ごとに目盛り・数字・中心線の
     付け方を合わせている。半径は指定可能。
   ・生成物は通常の図形（線・矩形・円弧・円・文字）の
     集まりで、レイヤー「計測」に置かれる。移動・複写・
     削除・保存・印刷・SVG／DXF書き出しがそのまま使え、
     実寸のまま印刷・出力される（寸法の正確さが命の
     道具なので、座標はすべて実寸mmで作る）。
   ・各図形には kind（'ruler'／'protractor'）と
     measureId（同じ道具の図形をまとめる番号）、
     role（'body'本体／'tick'目盛り／'label'数字／
     'arc'円弧／'spoke'放射線／'center'中心まわり）を持たせ、
     生成条件（単位・長さ・目盛り間隔・種類・半径・
     文字の高さ）も属性として残すので、保存・再読み込み
     しても残る。
   ============================================================ */
window.CADMeasure = (() => {
  'use strict';

  const MEASURE_LAYER_DEF = { id: 'measure', name: '計測', color: '#fbbf24', visible: true, locked: false, frozen: false, lineWidth: 0.18 };
  const INCH_MM = 25.4;
  /* 目盛りの本数の上限。自動のときは約2000本に収まる間隔を
     選び、間隔を固定したときも10000本を超えたら粗くする
     （図形の数が増えすぎて描画が重くなるのを防ぐため） */
  const AUTO_MAX_TICKS = 2000;
  const HARD_MAX_TICKS = 10000;

  function uid() {
    if (typeof window.uid === 'function') return window.uid();
    return 'ent_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 6);
  }
  const R4 = n => Math.round(n * 10000) / 10000;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  /* 1・2・5 の系列（…0.1, 0.2, 0.5, 1, 2, 5, 10, 20…）。
     目盛り間隔や数字の間隔は、この系列から選ぶと
     「5で中、10で大」の段取りが自然に保てる */
  function niceSeries(kMin, kMax) {
    const out = [];
    for (let k = kMin; k <= kMax; k++) {
      [1, 2, 5].forEach(m => out.push(m * Math.pow(10, k)));
    }
    return out;
  }
  const MM_STEPS = niceSeries(-1, 7);           // 0.1mm 〜 5000万mm
  const MM_LABEL_STEPS = niceSeries(1, 8);      // 10mm 〜
  const IN_LABEL_STEPS_IN = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
  /* インチの目盛り間隔は「1インチの何分の1か」で決まる。
     1/16インチを1とする単位（16分単位）で数えると、
     間隔は 1,2,4,8,16,32（＝1/16,1/8,1/4,1/2,1,2インチ）
     のようになり、数字も分数の段取りも扱いやすい */
  const IN_STEPS_16 = [1, 2, 4, 8, 16, 32, 80, 160, 320, 800, 1600];

  /* ============================================================
     定規の目盛り計画
     lengthMm：定規の長さ（mm）
     unit：'mm' | 'in'
     stepReqMm：希望の目盛り間隔（mm）。'auto' または null で自動
     戻り値：{ stepMm, coarsened, ticks:[{pos, level}],
              labels:[{pos, text}], labelUnit:'cm'|'m'|'in' }
     level は目盛りの段取り（0=小、大きいほど長い）。
     mm系は 0=小目盛り、2=5単位、4=10単位。
     インチ系は 0=1/16、1=1/8、2=1/4、3=1/2、4=1インチ。
     ============================================================ */
  function planRulerTicks(lengthMm, unit, stepReqMm) {
    const auto = (stepReqMm == null || stepReqMm === 'auto' || !(stepReqMm > 0));
    let stepMm, coarsened = false;

    if (unit === 'in') {
      /* --- インチ系：16分単位で計画する --- */
      const total16 = lengthMm / INCH_MM * 16;
      let step16;
      if (auto) {
        /* 標準は1/16インチ。本数が上限を超えるなら粗くする */
        step16 = IN_STEPS_16[IN_STEPS_16.length - 1];
        for (const cand of IN_STEPS_16) {
          if (total16 / cand <= AUTO_MAX_TICKS) { step16 = cand; break; }
        }
      } else {
        step16 = Math.max(1, Math.round(stepReqMm / INCH_MM * 16));
        /* 系列に無い間隔は一番近い系列へ寄せる */
        let best = IN_STEPS_16[0], bd = Infinity;
        IN_STEPS_16.forEach(c => { const d = Math.abs(c - step16); if (d < bd) { bd = d; best = c; } });
        step16 = best;
        while (total16 / step16 > HARD_MAX_TICKS && step16 < IN_STEPS_16[IN_STEPS_16.length - 1]) {
          step16 = IN_STEPS_16[IN_STEPS_16.indexOf(step16) + 1];
          coarsened = true;
        }
      }
      stepMm = step16 * INCH_MM / 16;
      const n = Math.floor(total16 / step16 + 1e-9);
      const ticks = [];
      for (let i = 0; i <= n; i++) {
        const t16 = i * step16;
        let level = 0;
        if (t16 % 16 === 0) level = 4;
        else if (t16 % 8 === 0) level = 3;
        else if (t16 % 4 === 0) level = 2;
        else if (t16 % 2 === 0) level = 1;
        ticks.push({ pos: R4(t16 * INCH_MM / 16), level: level });
      }
      /* 長さが間隔で割り切れないときは、終端に一番長い目盛りを足す */
      if (lengthMm - ticks[ticks.length - 1].pos > stepMm * 0.01) {
        ticks.push({ pos: R4(lengthMm), level: 4 });
      }
      /* 数字：インチ単位。間隔は本数が250を超えない範囲で最小のもの */
      let labelStepIn = IN_LABEL_STEPS_IN[IN_LABEL_STEPS_IN.length - 1];
      for (const cand of IN_LABEL_STEPS_IN) {
        if ((cand * 16) % step16 !== 0) continue;
        if (lengthMm / (cand * INCH_MM) <= 250) { labelStepIn = cand; break; }
      }
      const labels = [];
      const labelStepMm = labelStepIn * INCH_MM;
      for (let p = labelStepMm; p <= lengthMm + 1e-9; p += labelStepMm) {
        labels.push({ pos: R4(p), text: String(Math.round(p / INCH_MM)) });
      }
      return { stepMm: R4(stepMm), coarsened: coarsened, ticks: ticks, labels: labels, labelUnit: 'in' };
    }

    /* --- mm系：10進の段取り --- */
    if (auto) {
      /* 標準は1mm。本数が上限を超えるなら系列の次の間隔へ */
      stepMm = MM_STEPS[MM_STEPS.length - 1];
      for (const cand of MM_STEPS) {
        if (cand < 1 && lengthMm >= 1) continue;   // 通常の長さでは1mmを標準にする
        if (lengthMm / cand <= AUTO_MAX_TICKS) { stepMm = cand; break; }
      }
    } else {
      stepMm = stepReqMm;
      /* 系列に無い間隔は一番近い系列へ寄せる */
      let best = MM_STEPS[0], bd = Infinity;
      MM_STEPS.forEach(c => { const d = Math.abs(Math.log(c / stepMm)); if (d < bd) { bd = d; best = c; } });
      stepMm = best;
      while (lengthMm / stepMm > HARD_MAX_TICKS && stepMm < MM_STEPS[MM_STEPS.length - 1]) {
        stepMm = MM_STEPS[MM_STEPS.indexOf(stepMm) + 1];
        coarsened = true;
      }
    }
    const n = Math.floor(lengthMm / stepMm + 1e-9);
    const ticks = [];
    for (let i = 0; i <= n; i++) {
      let level = 0;
      if (i % 10 === 0) level = 4;
      else if (i % 5 === 0) level = 2;
      ticks.push({ pos: R4(i * stepMm), level: level });
    }
    if (lengthMm - ticks[ticks.length - 1].pos > stepMm * 0.01) {
      ticks.push({ pos: R4(lengthMm), level: 4 });
    }
    /* 数字：短い定規はcm、長いもの（3m超）はmで数える。
       間隔は「10単位の目盛り」以上で、本数が250を超えない最小のもの */
    const useM = lengthMm > 3000;
    const divisor = useM ? 1000 : 10;
    let labelStepMm = MM_LABEL_STEPS[MM_LABEL_STEPS.length - 1];
    for (const cand of MM_LABEL_STEPS) {
      if (cand < stepMm * 10) continue;
      if (Math.abs(cand / stepMm - Math.round(cand / stepMm)) > 1e-9) continue;
      if (useM && cand < 1000) continue;
      if (!useM && cand > 1000) continue;
      if (lengthMm / cand <= 250) { labelStepMm = cand; break; }
    }
    const labels = [];
    for (let p = labelStepMm; p <= lengthMm + 1e-9; p += labelStepMm) {
      const v = p / divisor;
      labels.push({ pos: R4(p), text: String(Math.round(v * 1000) / 1000) });
    }
    return { stepMm: R4(stepMm), coarsened: coarsened, ticks: ticks, labels: labels, labelUnit: useM ? 'm' : 'cm' };
  }

  /* 目盛りの長さ（本体の高さHに対する割合）。
     小さい目盛りほど短く、段取りの大きい目盛りほど長い */
  function tickLenFrac(level) {
    return [0.16, 0.225, 0.29, 0.355, 0.42][level] || 0.16;
  }

  /* 定規の本体の高さ。短い定規は実物らしく細く、
     長いものは図面の上でも見える太さにする */
  function rulerHeight(lengthMm) {
    if (lengthMm <= 1000) return R4(clamp(lengthMm * 0.08, 6, 50));
    return R4(clamp(lengthMm * 0.02, 50, 800));
  }

  /* ============================================================
     定規／巻き尺の生成
     opts: { origin:{x,y}, unit:'mm'|'in', lengthMm,
             stepMm:'auto'|数値, orient:'h'|'v',
             textHeight: 数字の高さmm（任意。無いときは
             本体の高さの0.30倍＝2.42からの控えめな既定） }
     原点は「目盛りの0の位置・本体の左下隅」。
     横置きは目盛りが上端に付く（見本の定規と同じ）。
     縦置きは目盛りが左端に付き、下から上へ増える。
     ============================================================ */
  function makeRuler(opts) {
    const o = opts || {};
    const origin = o.origin || { x: 0, y: 0 };
    const unit = o.unit === 'in' ? 'in' : 'mm';
    const lengthMm = Number(o.lengthMm);
    if (!Number.isFinite(lengthMm) || lengthMm <= 0) {
      return { ok: false, error: '長さは0より大きい数で指定してください', entities: [] };
    }
    const orient = o.orient === 'v' ? 'v' : 'h';
    const plan = planRulerTicks(lengthMm, unit, o.stepMm == null ? 'auto' : o.stepMm);
    const H = rulerHeight(lengthMm);
    const textH = R4(Number(o.textHeight) > 0 ? Number(o.textHeight) : H * 0.30);
    const mid = uid();
    const layerId = MEASURE_LAYER_DEF.id;
    const meta = {
      kind: 'ruler', measureId: mid,
      rulerUnit: unit, rulerLengthMm: R4(lengthMm), rulerStepMm: plan.stepMm,
      rulerOrient: orient, rulerLabelUnit: plan.labelUnit,
      rulerTextHeight: textH
    };
    const ents = [];
    const push = e => ents.push(Object.assign({}, e, meta));

    /* 本体の輪郭 */
    if (orient === 'h') {
      push({ id: uid(), type: 'rect', layerId: layerId, x: R4(origin.x), y: R4(origin.y), w: R4(lengthMm), h: H, lineType: 'continuous', lineWidth: 0.25, role: 'body' });
    } else {
      push({ id: uid(), type: 'rect', layerId: layerId, x: R4(origin.x), y: R4(origin.y), w: H, h: R4(lengthMm), lineType: 'continuous', lineWidth: 0.25, role: 'body' });
    }
    /* 目盛り */
    plan.ticks.forEach(t => {
      const len = H * tickLenFrac(t.level);
      if (orient === 'h') {
        push({ id: uid(), type: 'line', layerId: layerId, x1: R4(origin.x + t.pos), y1: R4(origin.y + H), x2: R4(origin.x + t.pos), y2: R4(origin.y + H - len), lineType: 'continuous', lineWidth: 0.18, role: 'tick', tickLevel: t.level });
      } else {
        push({ id: uid(), type: 'line', layerId: layerId, x1: R4(origin.x), y1: R4(origin.y + t.pos), x2: R4(origin.x + len), y2: R4(origin.y + t.pos), lineType: 'continuous', lineWidth: 0.18, role: 'tick', tickLevel: t.level });
      }
    });
    /* 数字（高さは textH。2.42から指定可能になった） */
    plan.labels.forEach(lb => {
      const halfW = textH * 0.30 * String(lb.text).length;
      if (orient === 'h') {
        push({ id: uid(), type: 'text', layerId: layerId, x: R4(origin.x + lb.pos - halfW), y: R4(origin.y + H * 0.08), height: textH, text: lb.text, role: 'label' });
      } else {
        push({ id: uid(), type: 'text', layerId: layerId, x: R4(origin.x + H * 0.42 + textH * 0.25), y: R4(origin.y + lb.pos - textH * 0.35), height: textH, text: lb.text, role: 'label' });
      }
    });
    /* 単位の表示（右端／上端の内側） */
    const unitText = plan.labelUnit === 'in' ? 'inch' : plan.labelUnit;
    if (orient === 'h') {
      push({ id: uid(), type: 'text', layerId: layerId, x: R4(origin.x + lengthMm - textH * 0.30 * unitText.length - H * 0.15), y: R4(origin.y + H * 0.08), height: textH, text: unitText, role: 'unitlabel' });
    } else {
      push({ id: uid(), type: 'text', layerId: layerId, x: R4(origin.x + H * 0.1), y: R4(origin.y + lengthMm - textH * 1.3), height: textH, text: unitText, role: 'unitlabel' });
    }
    return {
      ok: true, entities: ents,
      info: { stepMm: plan.stepMm, coarsened: plan.coarsened, tickCount: plan.ticks.length, labelCount: plan.labels.length, labelUnit: plan.labelUnit, heightMm: H, lengthMm: R4(lengthMm), unit: unit, orient: orient, textHeight: textH }
    };
  }

  /* ============================================================
     分度器の生成
     opts: { center:{x,y}, type:'half'|'full'|'quarter', radius,
             textHeight: 数字の高さmm（任意。無いときは
             半径の0.07倍＝2.42からの控えめな既定） }
     half（180度）：学校用の半円。0度が右、反時計回りに増える
       外側の数字と、逆向きに読む内側の数字の2列。中心線
       （縦）と基線（直径）が入る。
     full（360度）：全円。0度が右、反時計回りに10度ごとの
       数字。十字の中心線が入る。
     quarter（90度）：四半円（扇形）。0度が右の辺、90度が
       上の辺。2本の直線の辺と円弧で囲まれる。
     どの種類も目盛りは1度刻み、5度で少し長く、
     10度で一番長くし、数字は10度ごとに付ける。
     ============================================================ */
  const PRO_TYPES = {
    half: { label: '半円 180度', from: 0, to: 180 },
    full: { label: '全円 360度', from: 0, to: 360 },
    quarter: { label: '四半円 90度', from: 0, to: 90 }
  };

  function makeProtractor(opts) {
    const o = opts || {};
    const center = o.center || { x: 0, y: 0 };
    const type = PRO_TYPES[o.type] ? o.type : 'half';
    const R = Number(o.radius);
    if (!Number.isFinite(R) || R <= 0) {
      return { ok: false, error: '半径は0より大きい数で指定してください', entities: [] };
    }
    const spec = PRO_TYPES[type];
    const mid = uid();
    const layerId = MEASURE_LAYER_DEF.id;
    const textH = R4(Number(o.textHeight) > 0 ? Number(o.textHeight) : Math.max(1.2, R * 0.07));
    const meta = { kind: 'protractor', measureId: mid, protractorType: type, protractorRadius: R4(R), protractorTextHeight: textH };
    const ents = [];
    const push = e => ents.push(Object.assign({}, e, meta));
    const cx = center.x, cy = center.y;
    const pt = (r, deg) => {
      const a = deg * Math.PI / 180;
      return { x: R4(cx + r * Math.cos(a)), y: R4(cy + r * Math.sin(a)) };
    };
    const numAt = (r, deg, text, role) => {
      const p = pt(r, deg);
      push({ id: uid(), type: 'text', layerId: layerId, x: R4(p.x - textH * 0.30 * String(text).length), y: R4(p.y - textH * 0.35), height: textH, text: String(text), role: role || 'label' });
    };

    /* 外周と内周 */
    if (type === 'full') {
      push({ id: uid(), type: 'circle', layerId: layerId, cx: R4(cx), cy: R4(cy), r: R4(R), lineType: 'continuous', lineWidth: 0.25, role: 'body' });
      push({ id: uid(), type: 'circle', layerId: layerId, cx: R4(cx), cy: R4(cy), r: R4(R * 0.86), lineType: 'continuous', lineWidth: 0.18, role: 'arc' });
    } else {
      push({ id: uid(), type: 'arc', layerId: layerId, cx: R4(cx), cy: R4(cy), r: R4(R), startAngle: 0, endAngle: R4(spec.to * Math.PI / 180), lineType: 'continuous', lineWidth: 0.25, role: 'body' });
      push({ id: uid(), type: 'arc', layerId: layerId, cx: R4(cx), cy: R4(cy), r: R4(R * 0.86), startAngle: 0, endAngle: R4(spec.to * Math.PI / 180), lineType: 'continuous', lineWidth: 0.18, role: 'arc' });
    }
    /* 基線・中心線・辺 */
    if (type === 'half') {
      const a = pt(R, 180), b = pt(R, 0), t = pt(R, 90);
      push({ id: uid(), type: 'line', layerId: layerId, x1: a.x, y1: a.y, x2: b.x, y2: b.y, lineType: 'continuous', lineWidth: 0.25, role: 'center' });
      push({ id: uid(), type: 'line', layerId: layerId, x1: R4(cx), y1: R4(cy), x2: t.x, y2: t.y, lineType: 'continuous', lineWidth: 0.18, role: 'center' });
    } else if (type === 'full') {
      const w = pt(R, 180), e = pt(R, 0), n2 = pt(R, 90), s2 = pt(R, 270);
      push({ id: uid(), type: 'line', layerId: layerId, x1: w.x, y1: w.y, x2: e.x, y2: e.y, lineType: 'continuous', lineWidth: 0.18, role: 'center' });
      push({ id: uid(), type: 'line', layerId: layerId, x1: s2.x, y1: s2.y, x2: n2.x, y2: n2.y, lineType: 'continuous', lineWidth: 0.18, role: 'center' });
    } else {
      const e = pt(R, 0), n2 = pt(R, 90);
      push({ id: uid(), type: 'line', layerId: layerId, x1: R4(cx), y1: R4(cy), x2: e.x, y2: e.y, lineType: 'continuous', lineWidth: 0.25, role: 'center' });
      push({ id: uid(), type: 'line', layerId: layerId, x1: R4(cx), y1: R4(cy), x2: n2.x, y2: n2.y, lineType: 'continuous', lineWidth: 0.25, role: 'center' });
    }
    /* 放射線（10度ごと、中心近くから数字の手前まで） */
    if (type !== 'full') {
      for (let d = spec.from; d <= spec.to; d += 10) {
        const p1 = pt(R * 0.14, d), p2 = pt(R * 0.52, d);
        push({ id: uid(), type: 'line', layerId: layerId, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, lineType: 'continuous', lineWidth: 0.13, role: 'spoke' });
      }
    }
    /* 目盛り（1度刻み） */
    let tickCount = 0;
    const lastDeg = type === 'full' ? 359 : spec.to;
    for (let d = spec.from; d <= lastDeg; d++) {
      let frac = 0.05;
      if (d % 10 === 0) frac = 0.14;
      else if (d % 5 === 0) frac = 0.09;
      const p1 = pt(R, d), p2 = pt(R * (1 - frac), d);
      push({ id: uid(), type: 'line', layerId: layerId, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, lineType: 'continuous', lineWidth: 0.18, role: 'tick', tickDeg: d });
      tickCount++;
    }
    /* 数字（10度ごと） */
    if (type === 'half') {
      for (let d = 0; d <= 180; d += 10) {
        numAt(R * 0.76, d, d, 'label');            // 外側：右から反時計回り
        numAt(R * 0.60, d, 180 - d, 'label-inner'); // 内側：逆向きに読む
      }
    } else if (type === 'full') {
      for (let d = 0; d < 360; d += 10) numAt(R * 0.74, d, d, 'label');
    } else {
      for (let d = 0; d <= 90; d += 10) numAt(R * 0.70, d, d, 'label');
    }
    /* 中心の印 */
    push({ id: uid(), type: 'point', layerId: layerId, x: R4(cx), y: R4(cy), role: 'center' });
    return { ok: true, entities: ents, info: { type: type, typeLabel: spec.label, radius: R4(R), tickCount: tickCount, textHeight: textH } };
  }

  /* ---------- レイヤー ---------- */
  function ensureLayers() {
    const st = window.CADState;
    if (!st || !Array.isArray(st.layers)) return;
    if (!st.layers.some(l => l.id === MEASURE_LAYER_DEF.id)) {
      st.layers.push(Object.assign({}, MEASURE_LAYER_DEF));
    }
  }

  /* ============================================================
     以下 UI（ブラウザ環境でのみ動く）
     ============================================================ */
  let arm = null;   // 'ruler' | 'protractor'

  function toast(msg) {
    const el = document.getElementById('toastBanner');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(() => { el.style.display = 'none'; }, 2400);
  }
  function setStatus(msg) {
    const st = document.getElementById('nx2-ms-status');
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

  /* 文字の高さの入力（mm）。空欄・0以下なら undefined（自動） */
  function textHeightVal(id) {
    const el = document.getElementById(id);
    const v = el ? Number(el.value) : NaN;
    return Number.isFinite(v) && v > 0 ? v : undefined;
  }

  /* パネルの入力から定規の生成条件を組み立てる */
  function rulerOptsFromPanel() {
    const unit = selVal('nx2-ms-runit', 'mm');
    const len = Math.abs(numVal('nx2-ms-rlen', unit === 'in' ? 12 : 300));
    const stepSel = selVal('nx2-ms-rstep', 'auto');
    return {
      unit: unit,
      lengthMm: unit === 'in' ? len * INCH_MM : len,
      stepMm: stepSel === 'auto' ? 'auto' : Number(stepSel),
      orient: selVal('nx2-ms-rorient', 'h'),
      textHeight: textHeightVal('nx2-ms-rth')
    };
  }
  function protractorOptsFromPanel() {
    return {
      type: selVal('nx2-ms-ptype', 'half'),
      radius: Math.abs(numVal('nx2-ms-pr', 100)),
      textHeight: textHeightVal('nx2-ms-pth')
    };
  }

  function describeRuler(info) {
    const stepTxt = info.unit === 'in'
      ? (Math.round(info.stepMm / INCH_MM * 16) + '/16インチ')
      : (info.stepMm >= 1000 ? (info.stepMm / 1000) + 'm' : info.stepMm + 'mm');
    return '目盛り ' + stepTxt + ' 刻み・' + info.tickCount + '本、数字は' +
      (info.labelUnit === 'in' ? 'インチ' : info.labelUnit) + '単位' +
      (info.coarsened ? '（本数が多すぎるため間隔を粗くしました）' : '');
  }

  function placeRulerAt(origin) {
    const o = rulerOptsFromPanel();
    o.origin = origin;
    const res = makeRuler(o);
    if (!res.ok) { window.alert(res.error); return; }
    commitEntities(res.entities, '定規を置きました');
    setStatus('定規を置きました。' + describeRuler(res.info) + '。印刷すると実寸の目盛りになります。');
  }
  function placeProtractorAt(center) {
    const o = protractorOptsFromPanel();
    o.center = center;
    const res = makeProtractor(o);
    if (!res.ok) { window.alert(res.error); return; }
    commitEntities(res.entities, '分度器を置きました');
    setStatus('分度器（' + res.info.typeLabel + '・半径' + res.info.radius + 'mm）を置きました。目盛りは1度刻みです。');
  }

  /* 図面（計測図形以外）の範囲。図の横への自動配置に使う */
  function drawingBounds() {
    const st = window.CADState;
    if (!st || !window.CADGeom || !window.CADGeom.getDrawingBounds) return null;
    const ents = (st.entities || []).filter(e => e.kind !== 'ruler' && e.kind !== 'protractor');
    if (ents.length === 0) return null;
    const b = window.CADGeom.getDrawingBounds(ents);
    if (!b || !Number.isFinite(b.minX)) return null;
    return b;
  }

  function setArm(mode) {
    arm = mode;
    if (mode === 'ruler') setStatus('定規：置く位置（目盛りの0の場所）をクリックしてください。Escでやめます。');
    else if (mode === 'protractor') setStatus('分度器：中心にする場所をクリックしてください。Escでやめます。');
  }

  function initUI() {
    /* 2.42：専用パネル（上部バーのボタンで開閉）の開閉 */
    const panel = document.getElementById('nx2-measure-panel');
    const openBtn = document.getElementById('btnMeasure');
    if (openBtn && panel) {
      openBtn.addEventListener('click', () => {
        panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
      });
    }
    const closeBtn = document.getElementById('nx2-ms-close');
    if (closeBtn && panel) {
      closeBtn.addEventListener('click', () => { panel.style.display = 'none'; });
    }
    /* 単位を切り替えたら、目盛りの選択肢と長さの初期値を合わせる */
    const unitSel = document.getElementById('nx2-ms-runit');
    const stepSel = document.getElementById('nx2-ms-rstep');
    const lenInput = document.getElementById('nx2-ms-rlen');
    function refreshStepOptions() {
      if (!stepSel || !unitSel) return;
      const unit = unitSel.value;
      const opts = unit === 'in'
        ? [['auto', '自動'], ['1.5875', '1/16インチ'], ['3.175', '1/8インチ'], ['6.35', '1/4インチ'], ['12.7', '1/2インチ'], ['25.4', '1インチ']]
        : [['auto', '自動'], ['0.1', '0.1mm'], ['0.5', '0.5mm'], ['1', '1mm'], ['5', '5mm'], ['10', '10mm'], ['100', '100mm'], ['1000', '1m']];
      stepSel.innerHTML = opts.map(p => '<option value="' + p[0] + '">' + p[1] + '</option>').join('');
      if (lenInput) lenInput.value = unit === 'in' ? '12' : '300';
    }
    if (unitSel) unitSel.addEventListener('change', refreshStepOptions);

    const bind = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', fn);
    };
    bind('nx2-ms-ruler-arm', () => setArm('ruler'));
    bind('nx2-ms-prot-arm', () => setArm('protractor'));
    bind('nx2-ms-ruler-auto', () => {
      const b = drawingBounds();
      const o = rulerOptsFromPanel();
      const H = rulerHeight(o.lengthMm);
      const gap = b ? Math.max(20, (b.maxY - b.minY) * 0.03) : 0;
      const origin = b ? { x: b.minX, y: b.minY - gap - H } : { x: 0, y: -H - 20 };
      placeRulerAt(origin);
    });
    bind('nx2-ms-prot-auto', () => {
      const b = drawingBounds();
      const o = protractorOptsFromPanel();
      const gap = b ? Math.max(20, (b.maxX - b.minX) * 0.03) : 0;
      const center = b
        ? { x: b.maxX + gap + o.radius, y: (b.minY + b.maxY) / 2 }
        : { x: o.radius + 20, y: o.radius + 20 };
      placeProtractorAt(center);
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
      const mode = arm;
      arm = null;
      if (mode === 'ruler') placeRulerAt({ x: R4(w.x), y: R4(w.y) });
      else placeProtractorAt({ x: R4(w.x), y: R4(w.y) });
    }, true);

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && arm) {
        arm = null;
        setStatus('配置をやめました。');
      }
    });
  }

  if (typeof document !== 'undefined' && document.getElementById) {
    initUI();
  }

  return {
    MEASURE_LAYER_DEF, INCH_MM,
    planRulerTicks, rulerHeight, tickLenFrac,
    makeRuler, makeProtractor, PRO_TYPES,
    ensureLayers
  };
})();
