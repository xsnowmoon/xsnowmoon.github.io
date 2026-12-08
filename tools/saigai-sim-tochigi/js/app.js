'use strict';
/* 災害シミュレーション 栃木県版 Ver.20261207.1.00 */
const SAIGAI = window.SAIGAI || (window.SAIGAI = {});
const $ = id => document.getElementById(id);
const KY = 1.2472; // px-per-degree latitude factor at lat 36.7
const view = { clon: 139.79, clat: 36.67, S: 760 };
const HOME = { clon: 139.79, clat: 36.67, S: 760 };
let CW = 0, CH = 0, DPR = 1;
const canvas = $('map'), ctx = canvas.getContext('2d');

const state = {
  mode: 'hazard',
  floodScale: 'max', floodOn: true, floodOldOn: false, floodOp: 0.75,
  doshaOn: false, doshaOp: 0.70, doshaTypes: { slope: true, debris: true, slide: true },
  nasuOn: false, labelsOn: true, buildingsOn: true,
  pastEvent: 'ty2019',
  simSystem: 'all', simScale: 'max', simEq: '', simEqMetric: 'total',
  anim: { playing: false, t: 2880, speed: 1, lastTs: 0 }, // t: minutes from 10/11 12:00; initial = end (full record shown)
  click: null,
};
const NAKA = ['那珂川','逆川','荒川','内川','箒川','蛇尾川','余笹川'];
const TONE = ['田川','思川','姿川','黒川','小貝川','巴波川','永野川','秋山川','旗川','袋川','五行川','利根川','鬼怒川','渡良瀬川'];
const RANKCOL = { 1: '#f7f5a8', 2: '#ffd76e', 3: '#ffa03d', 4: '#ff5a5a', 5: '#c13ddb' };
const RANKLBL = { 1: '0.5m未満', 2: '0.5〜1.0m', 3: '1.0〜2.0m', 4: '2.0〜5.0m', 5: '5.0m以上' };

/* ---------- lazy data loading ---------- */
const loaded = {}, loadingP = {};
function loadData(file, key) {
  if (loaded[key]) return Promise.resolve();
  if (loadingP[key]) return loadingP[key];
  loadingP[key] = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'data/' + file; s.onload = () => { loaded[key] = true; res(); };
    s.onerror = () => rej(new Error('load failed: ' + file));
    document.head.appendChild(s);
  });
  return loadingP[key];
}

/* ---------- projection ---------- */
function proj(lon, lat) { return [CW / 2 + (lon - view.clon) * view.S, CH / 2 - (lat - view.clat) * view.S * KY]; }
function unproj(x, y) { return [view.clon + (x - CW / 2) / view.S, view.clat - (y - CH / 2) / (view.S * KY)]; }
function resize() {
  const r = canvas.parentElement.getBoundingClientRect();
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  CW = r.width; CH = r.height;
  canvas.width = Math.round(CW * DPR); canvas.height = Math.round(CH * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  render();
}
window.addEventListener('resize', resize);

/* ---------- geometry helpers ---------- */
function pip(lon, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
    if (((yi > lat) !== (yj > lat)) && (lon < (xj - xi) * (lat - yi) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}
function muniAt(lon, lat) {
  const B = SAIGAI.boundaries; if (!B) return null;
  for (const m of B.munis) for (const r of m.rings) if (pip(lon, lat, r)) return m;
  return null;
}
function viewBBox() {
  const a = unproj(-80, CH + 80), b = unproj(CW + 80, -80);
  return { lon0: a[0], lat0: a[1], lon1: b[0], lat1: b[1] };
}
function pathOf(pts, close) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) { const p = proj(pts[i][0], pts[i][1]); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }
  if (close) ctx.closePath();
}
function lineVisible(pts, bb) {
  for (const p of pts) if (p[0] >= bb.lon0 && p[0] <= bb.lon1 && p[1] >= bb.lat0 && p[1] <= bb.lat1) return true;
  return false;
}

/* ---------- flood raster ---------- */
const floodGrids = {}, floodCanvas = {};
function decodeFlood(scale, river) {
  const key = scale + '/' + river;
  if (floodGrids[key]) return floodGrids[key];
  const F = SAIGAI.flood; if (!F) return null;
  const info = F.data[scale] && F.data[scale][river]; if (!info) return null;
  const bin = atob(info.b64); const arr = new Uint8Array(info.w * info.h);
  let pos = 0;
  for (let k = 0; k < bin.length; k += 2) {
    const cnt = bin.charCodeAt(k), val = bin.charCodeAt(k + 1);
    arr.fill(val, pos, pos + cnt); pos += cnt;
  }
  floodGrids[key] = { arr, info };
  return floodGrids[key];
}
function floodCanvasFor(scale, river) {
  const key = scale + '/' + river;
  if (floodCanvas[key]) return floodCanvas[key];
  const g = decodeFlood(scale, river); if (!g) return null;
  const { arr, info } = g;
  const cv = document.createElement('canvas'); cv.width = info.w; cv.height = info.h;
  const c2 = cv.getContext('2d'); const img = c2.createImageData(info.w, info.h);
  const cols = { 1: [247, 245, 168], 2: [255, 215, 110], 3: [255, 160, 61], 4: [255, 90, 90], 5: [193, 61, 219] };
  for (let r = 0; r < info.h; r++) {
    const srcRow = info.h - 1 - r; // grid row 0 = south
    for (let c = 0; c < info.w; c++) {
      const v = arr[srcRow * info.w + c]; if (!v) continue;
      const o = (r * info.w + c) * 4, col = cols[v];
      img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 235;
    }
  }
  c2.putImageData(img, 0, 0);
  floodCanvas[key] = cv; return cv;
}
function floodRankAt(scale, lon, lat) {
  const F = SAIGAI.flood; if (!F || !F.data[scale]) return null;
  const M = F.meta;
  const I = Math.floor((lon - M.lon0) / M.dlon), J = Math.floor((lat - M.lat0) / M.dlat);
  let best = null;
  for (const river in F.data[scale]) {
    const info = F.data[scale][river];
    const ci = I - info.i0, cj = J - info.j0;
    if (ci < 0 || cj < 0 || ci >= info.w || cj >= info.h) continue;
    const g = decodeFlood(scale, river); if (!g) continue;
    const v = g.arr[cj * info.w + ci];
    if (v && (!best || v > best.rank)) best = { river, rank: v };
  }
  return best;
}
function drawFlood(scale, systemFilter) {
  const F = SAIGAI.flood; if (!F || !F.data[scale]) return;
  const M = F.meta;
  ctx.save(); ctx.globalAlpha = state.floodOp; ctx.imageSmoothingEnabled = true;
  for (const river in F.data[scale]) {
    if (systemFilter === 'naka' && !NAKA.includes(river)) continue;
    if (systemFilter === 'tone' && !TONE.includes(river)) continue;
    const info = F.data[scale][river];
    const cv = floodCanvasFor(scale, river); if (!cv) continue;
    const x0 = M.lon0 + info.i0 * M.dlon, x1 = M.lon0 + (info.i0 + info.w) * M.dlon;
    const y1 = M.lat0 + (info.j0 + info.h) * M.dlat, y0 = M.lat0 + info.j0 * M.dlat;
    const a = proj(x0, y1), b = proj(x1, y0);
    if (b[0] < 0 || a[0] > CW || b[1] < 0 || a[1] > CH) continue;
    ctx.drawImage(cv, a[0], a[1], b[0] - a[0], b[1] - a[1]);
  }
  ctx.restore();
}

/* ---------- dosha decode ---------- */
let doshaDecoded = null;
function decodeDosha() {
  if (doshaDecoded) return doshaDecoded;
  const D = SAIGAI.dosha; if (!D) return null;
  doshaDecoded = {};
  for (const t in D.zones) {
    doshaDecoded[t] = D.zones[t].map(z => {
      const p = z.p, pts = []; let x = p[0] / 10000, y = p[1] / 10000; pts.push([x, y]);
      let minx = x, maxx = x, miny = y, maxy = y;
      for (let i = 2; i < p.length; i += 2) {
        x += p[i] / 10000; y += p[i + 1] / 10000; pts.push([x, y]);
        if (x < minx) minx = x; if (x > maxx) maxx = x; if (y < miny) miny = y; if (y > maxy) maxy = y;
      }
      return { m: D.names[z.m], pts, bb: [minx, miny, maxx, maxy] };
    });
  }
  return doshaDecoded;
}
function doshaAt(lon, lat) {
  const D = decodeDosha(); if (!D) return [];
  const hits = [];
  for (const t in D) {
    if (!state.doshaTypes[t]) continue;
    for (const z of D[t]) {
      if (lon < z.bb[0] || lon > z.bb[2] || lat < z.bb[1] || lat > z.bb[3]) continue;
      if (pip(lon, lat, z.pts)) { hits.push({ type: t, muni: z.m }); break; }
    }
  }
  return hits;
}

/* ---------- choropleth helpers ---------- */
function choroFill(values, colorFn) {
  const B = SAIGAI.boundaries; if (!B) return;
  for (const m of B.munis) {
    const v = values[m.name]; if (v === undefined || v === null) continue;
    ctx.fillStyle = colorFn(v);
    for (const r of m.rings) { pathOf(r, true); ctx.fill(); }
  }
}
const INTLBL = { 5: '5弱', 6: '5強', 7: '6弱', 8: '6強' };
const INTCOL = { 5: 'rgba(110,180,230,0.65)', 6: 'rgba(40,110,200,0.65)', 7: 'rgba(242,177,56,0.7)', 8: 'rgba(229,57,53,0.7)' };
function dmg2019Total(name) { const d = SAIGAI.events.ty2019.damage[name]; return d ? d[0] + d[1] + d[2] : 0; }
function dmgColor(v) {
  if (v <= 0) return 'rgba(200,214,228,0.35)';
  if (v < 50) return 'rgba(140,190,235,0.6)';
  if (v < 200) return 'rgba(70,140,215,0.65)';
  if (v < 1000) return 'rgba(245,166,35,0.7)';
  return 'rgba(229,57,53,0.72)';
}
function scenColor(v) {
  if (v <= 0) return 'rgba(200,214,228,0.35)';
  if (v < 100) return 'rgba(170,205,240,0.6)';
  if (v < 500) return 'rgba(110,170,230,0.65)';
  if (v < 2000) return 'rgba(60,120,205,0.7)';
  if (v < 10000) return 'rgba(245,166,35,0.72)';
  return 'rgba(229,57,53,0.75)';
}

/* ---------- delta-encoded geometry ---------- */
function decFlat(flat) {
  const pts = []; let x = flat[0] / 100000, y = flat[1] / 100000; pts.push([x, y]);
  for (let i = 2; i < flat.length; i += 2) { x += flat[i] / 100000; y += flat[i + 1] / 100000; pts.push([x, y]); }
  return pts;
}
let streamsDecoded = null;
function getStreams() {
  if (streamsDecoded) return streamsDecoded;
  if (!SAIGAI.mid) return [];
  streamsDecoded = SAIGAI.mid.streams.map(it => [it[0], decFlat(it[1])]);
  return streamsDecoded;
}
const roadCellDecoded = {};
function decRoadCell(k) {
  if (roadCellDecoded[k]) return roadCellDecoded[k];
  const raw = SAIGAI.rmap && SAIGAI.rmap[k]; if (!raw) return null;
  roadCellDecoded[k] = raw.map(it => ({ name: it[0], tier: it[1], pts: decFlat(it[2]) }));
  return roadCellDecoded[k];
}
const bCellDecoded = {};
function decBuildingCell(k) {
  if (bCellDecoded[k]) return bCellDecoded[k];
  const raw = SAIGAI.buildings && SAIGAI.buildings[k]; if (!raw) return null;
  bCellDecoded[k] = raw.map(it => [it[0], decFlat(it[1])]);
  return bCellDecoded[k];
}
const rLoadedCells = {};
function ensureRoads(bb) {
  if (!SAIGAI.rindex || view.S < 5000) return;
  const idx = SAIGAI.rindex, cs = idx.cell;
  const i0 = Math.floor(bb.lon0 / cs), i1 = Math.floor(bb.lon1 / cs);
  const j0 = Math.floor(bb.lat0 / cs), j1 = Math.floor(bb.lat1 / cs);
  if ((i1 - i0 + 1) * (j1 - j0 + 1) > 60) return;
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const k = i + '_' + j;
    if (rLoadedCells[k] || !idx.cells[k]) { rLoadedCells[k] = rLoadedCells[k] || 'none'; continue; }
    rLoadedCells[k] = 'loading';
    const sc = document.createElement('script');
    sc.src = 'data/r/rm_' + k + '.js';
    sc.onload = () => { rLoadedCells[k] = 'done'; render(); };
    sc.onerror = () => { rLoadedCells[k] = 'none'; };
    document.head.appendChild(sc);
  }
}

/* ---------- buildings (lazy grid cells) ---------- */
const bLoadedCells = {};
function ensureBuildings(bb) {
  if (!SAIGAI.bindex || !state.buildingsOn || view.S < 55000) return;
  const idx = SAIGAI.bindex, cs = idx.cell;
  const i0 = Math.floor(bb.lon0 / cs), i1 = Math.floor(bb.lon1 / cs);
  const j0 = Math.floor(bb.lat0 / cs), j1 = Math.floor(bb.lat1 / cs);
  if ((i1 - i0 + 1) * (j1 - j0 + 1) > 80) return;
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const k = i + '_' + j;
    if (bLoadedCells[k] || !idx.cells[k]) { bLoadedCells[k] = bLoadedCells[k] || 'none'; continue; }
    bLoadedCells[k] = 'loading';
    const s = document.createElement('script');
    s.src = 'data/b/b_' + k + '.js';
    s.onload = () => { bLoadedCells[k] = 'done'; render(); };
    s.onerror = () => { bLoadedCells[k] = 'none'; };
    document.head.appendChild(s);
  }
}
function drawBuildings(bb) {
  if (!SAIGAI.buildings || !state.buildingsOn || view.S < 55000) return;
  ctx.fillStyle = '#ddd2c2'; ctx.strokeStyle = '#b3a48f'; ctx.lineWidth = 0.6;
  for (const k in SAIGAI.buildings) {
    const cell = decBuildingCell(k); if (!cell) continue;
    for (const b of cell) {
      const pts = b[1];
      let mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9;
      for (const p of pts) { if (p[0] < mnx) mnx = p[0]; if (p[0] > mxx) mxx = p[0]; if (p[1] < mny) mny = p[1]; if (p[1] > mxy) mxy = p[1]; }
      if (mxx < bb.lon0 || mnx > bb.lon1 || mxy < bb.lat0 || mny > bb.lat1) continue;
      pathOf(pts, true); ctx.fill(); ctx.stroke();
    }
  }
}

/* ---------- main render ---------- */
function render() {
  if (!CW) return;
  const bb = viewBBox();
  ctx.fillStyle = '#e9efe3'; ctx.fillRect(0, 0, CW, CH);
  const B = SAIGAI.base, M = SAIGAI.mid;
  // choropleth underlays
  if (state.mode === 'past' && SAIGAI.events) {
    if (state.pastEvent === 'eq2011') {
      choroFill(SAIGAI.events.eq2011.intensity, v => INTCOL[v]);
    } else if (state.pastEvent === 'ty2019') {
      const vals = {}; for (const n in SAIGAI.events.ty2019.damage) vals[n] = dmg2019Total(n);
      const a = animDamageAlpha();
      ctx.save(); ctx.globalAlpha = a; choroFill(vals, dmgColor); ctx.restore();
    }
  }
  if (state.mode === 'sim' && state.simEq && SAIGAI.scenarios) {
    const sc = SAIGAI.scenarios.scenarios.find(s => s.name === state.simEq);
    if (sc) {
      const vals = {};
      for (const n in sc.rows) {
        const r = sc.rows[n];
        vals[n] = state.simEqMetric === 'total' ? r.total[0] + r.total[1] : state.simEqMetric === 'shake' ? r.shake[0] : r.liq[0];
      }
      choroFill(vals, scenColor);
    }
  }
  if (B) {
    // forest / residential / water
    ctx.fillStyle = '#cfe0bd';
    for (const p of B.forest) { if (lineVisible(p, bb)) { pathOf(p, true); ctx.fill(); } }
    ctx.fillStyle = '#f2ecdd';
    for (const p of B.resi) { if (lineVisible(p, bb)) { pathOf(p, true); ctx.fill(); } }
    ctx.fillStyle = '#a9cdec';
    for (const w of B.water) { if (lineVisible(w[1], bb)) { pathOf(w[1], true); ctx.fill(); } }
  }
  // outside-prefecture mask
  if (SAIGAI.boundaries) {
    ctx.beginPath(); ctx.rect(0, 0, CW, CH);
    for (const m of SAIGAI.boundaries.munis) for (const r of m.rings) {
      for (let i = 0; i < r.length; i++) { const p = proj(r[i][0], r[i][1]); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }
      ctx.closePath();
    }
    ctx.fillStyle = 'rgba(233,238,244,0.85)'; ctx.fill('evenodd');
  }
  // hazard layers
  const floodActive = (state.mode === 'hazard' && state.floodOn) || state.mode === 'sim';
  if (floodActive && SAIGAI.flood) {
    if (state.mode === 'sim') drawFlood(state.simScale, state.simSystem);
    else drawFlood(state.floodScale, 'all');
  }
  if (state.floodOldOn && SAIGAI.floodOld && state.mode === 'hazard') {
    ctx.fillStyle = 'rgba(30,100,200,0.20)'; ctx.strokeStyle = 'rgba(30,80,170,0.55)'; ctx.lineWidth = 0.7;
    for (const river in SAIGAI.floodOld) for (const poly of SAIGAI.floodOld[river]) {
      if (!lineVisible(poly, bb)) continue;
      pathOf(poly, true); ctx.fill(); ctx.stroke();
    }
  }
  if (state.doshaOn && SAIGAI.dosha && state.mode === 'hazard') {
    const D = decodeDosha();
    const cols = { slope: 'rgba(230,126,34,', debris: 'rgba(211,47,47,', slide: 'rgba(142,36,170,' };
    if (D) for (const t in D) {
      if (!state.doshaTypes[t]) continue;
      ctx.fillStyle = cols[t] + (state.doshaOp * 0.55) + ')';
      ctx.strokeStyle = cols[t] + state.doshaOp + ')'; ctx.lineWidth = 0.7;
      for (const z of D[t]) {
        if (z.bb[2] < bb.lon0 || z.bb[0] > bb.lon1 || z.bb[3] < bb.lat0 || z.bb[1] > bb.lat1) continue;
        pathOf(z.pts, true); ctx.fill(); ctx.stroke();
      }
    }
  }
  if (state.nasuOn && SAIGAI.events) drawNasu();
  // rivers & streams
  if (B) {
    ctx.strokeStyle = '#5b9bd5'; ctx.lineCap = 'round';
    for (const r of B.rivers) {
      if (!lineVisible(r[1], bb)) continue;
      ctx.lineWidth = Math.max(0.8, Math.min(3.2, view.S * 0.000012));
      pathOf(r[1], false); ctx.stroke();
    }
  }
  if (M && view.S >= 5000) {
    ctx.strokeStyle = '#8ab6e0'; ctx.lineWidth = 0.7;
    for (const r of getStreams()) { if (lineVisible(r[1], bb)) { pathOf(r[1], false); ctx.stroke(); } }
  }
  // 2019 Akiyamagawa highlight during/after flood info time
  if (state.mode === 'past' && state.pastEvent === 'ty2019' && B && state.anim.t >= 2145) {
    ctx.strokeStyle = 'rgba(229,57,53,0.9)'; ctx.lineWidth = 3;
    for (const r of B.rivers) if (r[0] === '秋山川') { pathOf(r[1], false); ctx.stroke(); }
  }
  // roads
  drawRoads(B, M, bb);
  // rail
  if (B) {
    ctx.strokeStyle = '#555'; ctx.lineWidth = 1.1; ctx.setLineDash([5, 3]);
    for (const r of B.rail) { if (lineVisible(r[1], bb)) { pathOf(r[1], false); ctx.stroke(); } }
    ctx.setLineDash([]);
  }
  ensureBuildings(bb);
  drawBuildings(bb);
  // municipality boundaries
  if (SAIGAI.boundaries) {
    ctx.strokeStyle = 'rgba(90,110,130,0.75)'; ctx.lineWidth = 0.8;
    for (const m of SAIGAI.boundaries.munis) for (const r of m.rings) { pathOf(r, true); ctx.stroke(); }
  }
  if (state.labelsOn) drawLabels(B, M, bb);
  if (state.mode === 'past' && state.pastEvent === 'ty2019' && SAIGAI.events) drawRainMarkers();
  if (state.click) {
    const p = proj(state.click.lon, state.click.lat);
    ctx.strokeStyle = '#e53935'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p[0], p[1], 9, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.arc(p[0], p[1], 2.5, 0, 7); ctx.fillStyle = '#e53935'; ctx.fill();
  }
  updateScaleBar();
}
function drawRoads(B, M, bb) {
  if (!B) return;
  ctx.lineCap = 'round';
  const wpx = Math.max(1.2, Math.min(8, view.S * 0.00016));
  for (const pass of [0, 1]) {
    ctx.strokeStyle = pass ? '#ffffff' : 'rgba(110,110,110,0.6)'; ctx.lineWidth = pass ? wpx : wpx + 1.3;
    for (const r of B.roadsMajor) { if (lineVisible(r[1], bb)) { pathOf(r[1], false); ctx.stroke(); } }
  }
  ensureRoads(bb);
  if (view.S >= 5000 && SAIGAI.rmap) {
    for (const tier of [0, 1]) {
      if (tier === 1 && view.S < 40000) continue;
      const w2 = tier === 0 ? Math.max(0.8, Math.min(4.5, view.S * 0.0001)) : Math.max(0.5, Math.min(2.4, view.S * 0.00006));
      for (const pass of [0, 1]) {
        ctx.strokeStyle = pass ? '#ffffff' : (tier === 0 ? 'rgba(130,130,130,0.5)' : 'rgba(150,150,150,0.4)');
        ctx.lineWidth = pass ? w2 : w2 + 1.1;
        for (const k in SAIGAI.rmap) {
          const cell = decRoadCell(k); if (!cell) continue;
          for (const r of cell) { if (r.tier !== tier) continue; if (lineVisible(r.pts, bb)) { pathOf(r.pts, false); ctx.stroke(); } }
        }
      }
    }
  }
}
function drawNasu() {
  const N = SAIGAI.events.nasu, c = proj(N.summit[0], N.summit[1]);
  const cols = ['rgba(229,57,53,0.75)', 'rgba(245,140,0,0.75)', 'rgba(120,60,180,0.75)'];
  N.rings.forEach((r, i) => {
    const dlon = r[0] / (111.32 * Math.cos(N.summit[1] * Math.PI / 180)), dlat = r[0] / 110.9;
    const a = proj(N.summit[0] - dlon, N.summit[1]), b = proj(N.summit[0], N.summit[1] - dlat);
    ctx.beginPath(); ctx.ellipse(c[0], c[1], Math.abs(a[0] - c[0]), Math.abs(b[1] - c[1]), 0, 0, 7);
    ctx.strokeStyle = cols[i]; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = cols[i].replace('0.75', '0.10'); ctx.fill();
  });
  ctx.fillStyle = '#b71c1c';
  ctx.beginPath(); ctx.moveTo(c[0], c[1] - 8); ctx.lineTo(c[0] - 6, c[1] + 5); ctx.lineTo(c[0] + 6, c[1] + 5); ctx.closePath(); ctx.fill();
  if (state.labelsOn) { ctx.font = 'bold 12px sans-serif'; ctx.fillStyle = '#7f1010'; ctx.fillText('那須岳（茶臼岳）', c[0] + 9, c[1] + 3); }
}
function drawRainMarkers() {
  const E = SAIGAI.events.ty2019;
  ctx.textAlign = 'center';
  for (const st of E.rain) {
    const p = proj(st[1], st[2]);
    if (p[0] < -40 || p[0] > CW + 40 || p[1] < -20 || p[1] > CH + 20) continue;
    const daily = st[3];
    ctx.fillStyle = '#1565c0';
    ctx.beginPath(); ctx.arc(p[0], p[1], 5, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.font = 'bold 11px sans-serif'; ctx.fillStyle = '#0f2c52';
    const label = st[0] + (daily ? ' ' + daily + 'mm/日' : '') + (st[4] ? '（総' + st[4] + 'mm）' : '');
    const w = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(p[0] - w / 2 - 3, p[1] - 24, w + 6, 14);
    ctx.fillStyle = '#0f2c52'; ctx.fillText(label, p[0], p[1] - 13);
  }
  ctx.textAlign = 'left';
}
function drawLabels(B, M, bb) {
  if (!B) return;
  ctx.fillStyle = '#33506e';
  // municipality names
  if (view.S < 26000 && SAIGAI.boundaries) {
    ctx.font = 'bold ' + (view.S < 3000 ? 12 : 13) + 'px sans-serif'; ctx.textAlign = 'center';
    for (const m of SAIGAI.boundaries.munis) {
      if (m.c[0] < bb.lon0 || m.c[0] > bb.lon1 || m.c[1] < bb.lat0 || m.c[1] > bb.lat1) continue;
      const p = proj(m.c[0], m.c[1]);
      ctx.fillText(m.name, p[0], p[1]);
    }
    ctx.textAlign = 'left';
  }
  // places by tier
  const tiers = view.S < 3000 ? ['city'] : view.S < 12000 ? ['city', 'town'] : view.S < 45000 ? ['city', 'town', 'village'] : ['city', 'town', 'village', 'suburb', 'neighbourhood', 'hamlet'];
  ctx.font = (view.S >= 45000 ? '11px' : 'bold 11.5px') + ' sans-serif';
  ctx.fillStyle = '#4a5a68';
  for (const pl of B.places) {
    if (!tiers.includes(pl[1])) continue;
    if (pl[2] < bb.lon0 || pl[2] > bb.lon1 || pl[3] < bb.lat0 || pl[3] > bb.lat1) continue;
    if (view.S >= 26000 && SAIGAI.boundaries && SAIGAI.boundaries.munis.some(m => m.name === pl[0])) continue;
    const p = proj(pl[2], pl[3]); ctx.fillText(pl[0], p[0] + 3, p[1] - 3);
  }
  // river names
  if (view.S >= 3500) {
    ctx.font = 'italic 11px sans-serif'; ctx.fillStyle = '#2f6db3';
    for (const r of B.rivers) {
      if (!r[0] || !lineVisible(r[1], bb)) continue;
      const mid = r[1][Math.floor(r[1].length / 2)];
      if (mid[0] < bb.lon0 || mid[0] > bb.lon1 || mid[1] < bb.lat0 || mid[1] > bb.lat1) continue;
      const p = proj(mid[0], mid[1]); ctx.fillText(r[0], p[0] + 3, p[1] - 3);
    }
  }
  // stations
  if (view.S >= 45000) {
    ctx.font = '10.5px sans-serif';
    for (const st of B.stations) {
      if (st[1] < bb.lon0 || st[1] > bb.lon1 || st[2] < bb.lat0 || st[2] > bb.lat1) continue;
      const p = proj(st[1], st[2]);
      ctx.fillStyle = '#333'; ctx.fillRect(p[0] - 2.5, p[1] - 2.5, 5, 5);
      ctx.fillStyle = '#4a5a68'; ctx.fillText(st[0] + '駅', p[0] + 5, p[1] + 3);
    }
  }
  // named buildings at deepest zoom
  if (view.S >= 110000 && SAIGAI.buildings) {
    ctx.font = '10px sans-serif'; ctx.fillStyle = '#6b5d4f';
    for (const k in SAIGAI.buildings) { const cell = decBuildingCell(k); if (!cell) continue; for (const b of cell) {
      if (!b[0]) continue;
      const c = b[1][0];
      if (c[0] < bb.lon0 || c[0] > bb.lon1 || c[1] < bb.lat0 || c[1] > bb.lat1) continue;
      const p = proj(c[0], c[1]); ctx.fillText(b[0], p[0] + 2, p[1] - 2);
    } }
  }
}
function updateScaleBar() {
  const metersPerPx = 111320 * Math.cos(36.67 * Math.PI / 180) / view.S;
  const target = 100 * metersPerPx;
  const steps = [50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000];
  let best = steps[0];
  for (const s of steps) if (Math.abs(s - target) < Math.abs(best - target)) best = s;
  const px = best / metersPerPx;
  $('scalebar').textContent = (best >= 1000 ? (best / 1000) + ' km' : best + ' m') + '（幅 ' + Math.round(px) + ' px）';
  $('scalebar').style.width = Math.round(px) + 'px';
}

/* ---------- interaction ---------- */
let drag = null, pinch = null, downPos = null;
canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY };
  downPos = { x: e.clientX, y: e.clientY, lonlat: unproj(e.offsetX, e.offsetY) };
});
canvas.addEventListener('pointermove', e => {
  const r = canvas.getBoundingClientRect();
  const ll = unproj(e.clientX - r.left, e.clientY - r.top);
  $('coordbar').textContent = '北緯 ' + ll[1].toFixed(5) + '° / 東経 ' + ll[0].toFixed(5) + '°';
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  view.clon -= dx / view.S; view.clat += dy / (view.S * KY);
  drag = { x: e.clientX, y: e.clientY };
  render();
});
canvas.addEventListener('pointerup', e => {
  const wasDrag = downPos && (Math.abs(e.clientX - downPos.x) + Math.abs(e.clientY - downPos.y)) < 10;
  drag = null;
  if (wasDrag && downPos) { state.click = { lon: downPos.lonlat[0], lat: downPos.lonlat[1] }; showCard(); render(); }
  downPos = null;
});
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  const r = canvas.getBoundingClientRect();
  const mx = e.clientX - r.left, my = e.clientY - r.top;
  const before = unproj(mx, my);
  const f = e.deltaY < 0 ? 1.18 : 1 / 1.18;
  view.S = Math.max(500, Math.min(600000, view.S * f));
  const after = unproj(mx, my);
  view.clon += before[0] - after[0]; view.clat += before[1] - after[1];
  render();
}, { passive: false });
canvas.addEventListener('touchstart', e => { if (e.touches.length === 2) { const a = e.touches[0], b = e.touches[1]; pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), S: view.S }; } }, { passive: true });
canvas.addEventListener('touchmove', e => {
  if (e.touches.length === 2 && pinch) {
    const a = e.touches[0], b = e.touches[1];
    const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    view.S = Math.max(500, Math.min(600000, pinch.S * d / pinch.d));
    render();
  }
}, { passive: true });
canvas.addEventListener('touchend', () => { pinch = null; });
function zoomBy(f) { view.S = Math.max(500, Math.min(600000, view.S * f)); render(); }
$('zin').onclick = () => zoomBy(1.35);
$('zout').onclick = () => zoomBy(1 / 1.35);
function goHome() { view.clon = HOME.clon; view.clat = HOME.clat; view.S = HOME.S; render(); }
$('zhome').onclick = goHome;
$('btn-home').onclick = goHome;
$('btn-otawara').onclick = () => { view.clon = 140.018; view.clat = 36.862; view.S = 150000; render(); };

/* ---------- point query card ---------- */
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
function showCard() {
  if (!SAIGAI.floodOld || !SAIGAI.dosha) {
    Promise.all([loadData('data_flood_old.js', 'floodold'), loadData('data_dosha.js', 'dosha')]).then(() => { if (state.click) showCard(); });
  }
  const { lon, lat } = state.click;
  const m = muniAt(lon, lat);
  let h = '<h3>' + (m ? esc(m.name) : '栃木県外／境界付近') + '</h3>';
  h += '<div class="kv">北緯 ' + lat.toFixed(5) + '°・東経 ' + lon.toFixed(5) + '°</div>';
  h += '<table>';
  if (SAIGAI.flood) {
    const mx = floodRankAt('max', lon, lat), pl = floodRankAt('plan', lon, lat);
    h += '<tr><th>浸水想定（想定最大規模）</th><td>' + (mx ? esc(mx.river) + '：' + RANKLBL[mx.rank] : '対象区域外') + '</td></tr>';
    h += '<tr><th>浸水想定（計画規模）</th><td>' + (pl ? esc(pl.river) + '：' + RANKLBL[pl.rank] : '対象区域外') + '</td></tr>';
  } else h += '<tr><th>浸水想定</th><td>データ読み込み中…</td></tr>';
  if (SAIGAI.floodOld) {
    let hit = null;
    for (const river in SAIGAI.floodOld) { for (const poly of SAIGAI.floodOld[river]) if (pip(lon, lat, poly)) { hit = river; break; } if (hit) break; }
    h += '<tr><th>旧公示の浸水想定区域</th><td>' + (hit ? esc(hit) + '（深さ区分なし）' : '対象区域外') + '</td></tr>';
  }
  if (SAIGAI.dosha) {
    const hits = doshaAt(lon, lat);
    const lbl = { slope: '急傾斜地の崩壊', debris: '土石流', slide: '地すべり' };
    h += '<tr><th>土砂災害警戒区域</th><td>' + (hits.length ? hits.map(x => lbl[x.type]).join('・') + ' の警戒区域内' : '対象区域外') + '</td></tr>';
  }
  if (SAIGAI.events) {
    const N = SAIGAI.events.nasu;
    const dkm = Math.hypot((lon - N.summit[0]) * 111.32 * Math.cos(lat * Math.PI / 180), (lat - N.summit[1]) * 110.9);
    let nasu = '茶臼岳山頂から約 ' + dkm.toFixed(1) + ' km';
    for (const r of N.rings) if (dkm <= r[0]) { nasu += '（' + r[1] + 'の範囲内）'; break; }
    h += '<tr><th>那須岳（模式）</th><td>' + nasu + '</td></tr>';
    if (m) {
      const iv = SAIGAI.events.eq2011.intensity[m.name];
      h += '<tr><th>2011年地震の実績震度</th><td>' + (iv ? INTLBL[iv] + '（' + m.name + 'の最大）' : '—') + '</td></tr>';
      const d = SAIGAI.events.ty2019.damage[m.name];
      if (d) h += '<tr><th>2019年台風19号の住家被害</th><td>全壊 ' + d[0] + '棟・半壊 ' + d[1] + '棟・一部損壊 ' + d[2] + '棟（' + m.name + '）</td></tr>';
    }
  }
  if (state.mode === 'sim' && state.simEq && SAIGAI.scenarios && m) {
    const sc = SAIGAI.scenarios.scenarios.find(s => s.name === state.simEq);
    const r = sc && sc.rows[m.name];
    if (r) h += '<tr><th>' + esc(sc.name) + '</th><td>全壊 ' + r.total[0].toLocaleString() + '棟・半壊 ' + r.total[1].toLocaleString() + '棟（揺れ全壊 ' + r.shake[0].toLocaleString() + '／液状化全壊 ' + r.liq[0].toLocaleString() + '）</td></tr>';
  }
  h += '</table>';
  h += '<div class="src">浸水想定：国土数値情報A31（国土交通省）／土砂災害：栃木県公表データ（BODIK）／震度実績：気象庁発表地点の集計／被害：栃木県公表資料。区域の内外はデータの精度により実際と異なる場合があります。</div>';
  $('card-body').innerHTML = h;
  $('card').style.display = 'block';
}
$('card-x').onclick = () => { $('card').style.display = 'none'; state.click = null; render(); };

/* ---------- modes & panel wiring ---------- */
function setMode(mode) {
  state.mode = mode;
  for (const m of ['hazard', 'past', 'sim']) {
    $('tab-' + m).classList.toggle('on', m === mode);
    $('pane-' + m).style.display = m === mode ? '' : 'none';
  }
  $('animbar').style.display = (mode === 'past' && state.pastEvent === 'ty2019') ? 'flex' : 'none';
  if (mode === 'past') loadData('data_events.js', 'events').then(render);
  if (mode === 'sim') Promise.all([loadData('data_scenarios.js', 'scenarios'), loadData('data_flood.js', 'flood')]).then(render);
  render();
}
$('tab-hazard').onclick = () => setMode('hazard');
$('tab-past').onclick = () => setMode('past');
$('tab-sim').onclick = () => setMode('sim');
$('menubtn').onclick = () => $('panel').classList.toggle('hide');

$('ly-flood').onchange = e => { state.floodOn = e.target.checked; if (state.floodOn) loadData('data_flood.js', 'flood').then(render); else render(); };
$('flood-scale').onchange = e => { state.floodScale = e.target.value; render(); };
$('op-flood').oninput = e => { state.floodOp = e.target.value / 100; $('op-flood-v').textContent = e.target.value + '%'; render(); };
$('ly-floodold').onchange = e => { state.floodOldOn = e.target.checked; if (state.floodOldOn) loadData('data_flood_old.js', 'floodold').then(render); else render(); };
$('ly-dosha').onchange = e => { state.doshaOn = e.target.checked; if (state.doshaOn) loadData('data_dosha.js', 'dosha').then(render); else render(); };
for (const t of ['slope', 'debris', 'slide']) $('ds-' + t).onchange = e => { state.doshaTypes[t] = e.target.checked; render(); };
$('op-dosha').oninput = e => { state.doshaOp = e.target.value / 100; $('op-dosha-v').textContent = e.target.value + '%'; render(); };
$('ly-nasu').onchange = e => { state.nasuOn = e.target.checked; if (state.nasuOn) loadData('data_events.js', 'events').then(render); else render(); };
$('ly-labels').onchange = e => { state.labelsOn = e.target.checked; render(); };
$('ly-buildings').onchange = e => { state.buildingsOn = e.target.checked; render(); };

$('past-event').onchange = e => {
  state.pastEvent = e.target.value;
  $('animbar').style.display = e.target.value === 'ty2019' ? 'flex' : 'none';
  $('sec-evlog').style.display = e.target.value === 'ty2019' ? '' : 'none';
  updatePastDesc(); buildPastLegend(); render();
};
function updatePastDesc() {
  const E = SAIGAI.events; if (!E) return;
  if (state.pastEvent === 'ty2019') {
    $('past-desc').innerHTML = '<b>' + E.ty2019.title + '</b>（' + E.ty2019.date + '）<br>' + E.ty2019.summary + '<br><span style="color:var(--mut)">' + E.ty2019.note + '</span>';
  } else {
    $('past-desc').innerHTML = '<b>' + E.eq2011.title + '</b>（' + E.eq2011.date + '、' + E.eq2011.mag + '）<br>栃木県内すべての市町で震度5弱以上を観測しました。<br><span style="color:var(--mut)">' + E.eq2011.note + '</span>';
  }
}
function buildPastLegend() {
  const el = $('legend-past');
  if (state.pastEvent === 'eq2011') {
    el.innerHTML = [8, 7, 6, 5].map(v => '<div class="li"><span class="sw" style="background:' + INTCOL[v] + '"></span>震度' + INTLBL[v] + '</div>').join('');
  } else {
    el.innerHTML = [[1000, '住家被害 1,000棟以上'], [200, '200〜999棟'], [50, '50〜199棟'], [1, '1〜49棟'], [0, '0棟']].map(x =>
      '<div class="li"><span class="sw" style="background:' + dmgColor(x[0] === 0 ? 0 : x[0]) + '"></span>' + x[1] + '</div>').join('') +
      '<div class="note">色は全壊＋半壊＋一部損壊の合計。雨量マーカーは気象庁観測地点の日降水量・総降水量（公表値）。</div>';
  }
}
$('sim-system').onchange = e => { state.simSystem = e.target.value; render(); };
$('sim-scale').onchange = e => { state.simScale = e.target.value; render(); };
$('sim-eq-metric').onchange = e => { state.simEqMetric = e.target.value; render(); };
$('sim-eq').onchange = e => {
  state.simEq = e.target.value;
  const sc = SAIGAI.scenarios && SAIGAI.scenarios.scenarios.find(s => s.name === state.simEq);
  $('sim-eq-desc').innerHTML = sc ? '<b>' + esc(sc.name) + '</b>（' + esc(sc.m) + '・' + esc(sc.type) + '）<br>ケース：' + esc(sc.case) + '<br>県全体：全壊 ' + sc.tot[0].toLocaleString() + '棟・半壊 ' + sc.tot[1].toLocaleString() + '棟' : '地震シナリオを表示していません（洪水シナリオのみ）。';
  render();
};

/* ---------- 2019 animation ---------- */
const TL_MIN = {};
function tlMinutes(s) { // "10/12 06:19" -> minutes from 10/11 12:00
  const m = s.match(/10\/(\d+) (\d+):(\d+)/);
  return (parseInt(m[1]) - 11) * 1440 - 720 + parseInt(m[2]) * 60 + parseInt(m[3]);
}
function clockLabel(t) {
  t = Math.floor(t);
  const day = 11 + Math.floor((t + 720) / 1440);
  const mins = (t + 720) % 1440;
  return '10/' + day + ' ' + String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
}
function animDamageAlpha() {
  if (state.pastEvent !== 'ty2019') return 1;
  const start = tlMinutes('10/13 00:00'), end = tlMinutes('10/13 06:00');
  return Math.max(0.12, Math.min(1, (state.anim.t - start) / (end - start)));
}
function updateAnimUI() {
  $('anim-clock').textContent = clockLabel(state.anim.t);
  $('anim-range').value = state.anim.t;
  const E = SAIGAI.events; if (!E) return;
  const log = $('evlog');
  for (const child of log.children) {
    const tm = parseInt(child.dataset.t);
    child.style.opacity = state.anim.t >= tm ? '1' : '0.35';
    child.style.background = (state.anim.t >= tm && state.anim.t < tm + 120) ? '#ffe9a8' : '#f4f8fd';
  }
}
function animStep(ts) {
  if (!state.anim.playing) return;
  if (state.anim.lastTs) {
    const dt = (ts - state.anim.lastTs) / 1000;
    state.anim.t += dt * 24 * state.anim.speed; // 24 min of event time per real second at 1x
    if (state.anim.t >= 2880) { state.anim.t = 2880; state.anim.playing = false; $('anim-play').textContent = '▶ 再生'; }
    updateAnimUI(); render();
  }
  state.anim.lastTs = ts;
  if (state.anim.playing) requestAnimationFrame(animStep);
}
$('anim-play').onclick = () => {
  if (state.anim.t >= 2880) state.anim.t = 0;
  state.anim.playing = !state.anim.playing;
  $('anim-play').textContent = state.anim.playing ? '⏸ 一時停止' : '▶ 再生';
  state.anim.lastTs = 0;
  if (state.anim.playing) requestAnimationFrame(animStep);
};
$('anim-range').oninput = e => { state.anim.t = parseInt(e.target.value); state.anim.playing = false; $('anim-play').textContent = '▶ 再生'; updateAnimUI(); render(); };
$('anim-speed').onchange = e => { state.anim.speed = parseFloat(e.target.value); };

/* ---------- legends & init ---------- */
function buildLegends() {
  $('legend-flood').innerHTML = [5, 4, 3, 2, 1].map(v =>
    '<div class="li"><span class="sw" style="background:' + RANKCOL[v] + '"></span>' + RANKLBL[v] + '</div>').join('') +
    '<div class="li"><span class="sw" style="background:rgba(30,100,200,0.35)"></span>旧公示の区域（深さ区分なし）</div>' +
    '<div class="li"><span class="sw" style="background:rgba(211,47,47,0.5)"></span>土砂災害：土石流</div>' +
    '<div class="li"><span class="sw" style="background:rgba(230,126,34,0.5)"></span>土砂災害：急傾斜地の崩壊</div>' +
    '<div class="li"><span class="sw" style="background:rgba(142,36,170,0.5)"></span>土砂災害：地すべり</div>';
  $('legend-sim').innerHTML = [[10000, '10,000棟以上'], [2000, '2,000〜9,999棟'], [500, '500〜1,999棟'], [100, '100〜499棟'], [1, '1〜99棟'], [0, '0棟']].map(x =>
    '<div class="li"><span class="sw" style="background:' + scenColor(x[0]) + '"></span>' + x[1] + '</div>').join('') +
    '<div class="note">地震シナリオの色は、選択中の表示指標（市町別）の棟数です。</div>';
}
async function init() {
  buildLegends();
  resize();
  try {
    await loadData('data_base.js', 'base');
    render();
    await loadData('data_flood.js', 'flood'); render();
    await loadData('data_events.js', 'events');
    // build 2019 event log
    const E = SAIGAI.events;
    $('evlog').innerHTML = E.ty2019.timeline.map(ev =>
      '<div class="ev" data-t="' + tlMinutes(ev[0]) + '"><b>' + ev[0] + '</b> ' + esc(ev[1]) + '</div>').join('');
    updatePastDesc(); buildPastLegend(); updateAnimUI();
    await loadData('data_scenarios.js', 'scenarios');
    const sel = $('sim-eq');
    sel.innerHTML = '<option value="">（地震シナリオなし）</option>' + SAIGAI.scenarios.scenarios.map(s => '<option value="' + esc(s.name) + '">' + esc(s.name) + '</option>').join('');
    await loadData('data_mid.js', 'mid'); render();
    await loadData('data_rmap_index.js', 'rindex'); render();
    await loadData('data_buildings_index.js', 'bindex'); render();
  } catch (err) {
    console.error(err);
  }
  render();
}
init();
