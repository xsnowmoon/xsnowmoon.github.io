/* =====================================================================
   SELENE 2D CAD 地図データ読み込み (Ver.20261205.2.31 で追加)

   国土地理院の基盤地図情報や、国土交通省 PLATEAU などの公開地図データを
   SELENE の図面 (mm 単位) として取り込むためのモジュールです。

   対応形式:
     - GeoJSON (.geojson / .json)
         Point / LineString / Polygon と、それらの Multi* / GeometryCollection。
         PLATEAU の配布 GeoJSON はこの形式です。
     - 基盤地図情報 XML (FG-GML 簡易読み込み) と PLATEAU の CityGML (.gml)
         gml:posList / gml:pos を持つ地物の外形を取り込む簡易パーサです。
         完全な JPGIS / CityGML 準拠ではありません (対応範囲はマニュアル参照)。
         CityGML の3次元座標は高さを捨て、平面の輪郭として取り込みます。

   座標の扱い:
     緯度経度で配られているデータは、日本の「平面直角座標系」に変換して
     から mm に直します。変換式は国土地理院が公開している公式換算式
     (ガウス・クリューゲル法、GRS80 楕円体、縮尺係数 m0 = 0.9999) です。
     系番号 (1〜19系) は、データの場所 (重心の緯度経度) から自動で選びます。
     取り込んだ図形は、データ全体の中心が原点 (0,0) に来るようずらして
     配置します (元の平面直角座標の値は、中心からの相対位置として残ります)。
   ===================================================================== */
window.CADMapImport = (() => {
  'use strict';

  // 一度に取り込む要素数の上限。地図データは数万件になりやすく、
  // ブラウザが固まるのを防ぐため、先頭からこの件数で打ち切ります。
  const ENTITY_LIMIT = 20000;
  // 1つの地物 (海岸線など) の頂点数の上限。
  const POINT_LIMIT_PER_GEOM = 20000;

  /* ------------------------------------------------------------------
     平面直角座標系: 系の原点 (緯度・経度) 一覧
     出典: 国土地理院「平面直角座標系」(測量法施行令) の原点表。
     ------------------------------------------------------------------ */
  const ZONES = [null,
    { no: 1, lat0: 33, lon0: 129.5 },        // 長崎・鹿児島の一部 など
    { no: 2, lat0: 33, lon0: 131.0 },        // 福岡・大分・熊本・宮崎 など
    { no: 3, lat0: 36, lon0: 132 + 10 / 60 }, // 山口・島根・広島 など
    { no: 4, lat0: 33, lon0: 133.5 },        // 香川・愛媛・徳島・高知 など
    { no: 5, lat0: 36, lon0: 134 + 20 / 60 }, // 兵庫・鳥取・岡山 など
    { no: 6, lat0: 36, lon0: 136.0 },        // 京都・大阪・福井・滋賀・三重・奈良・和歌山 など
    { no: 7, lat0: 36, lon0: 137 + 10 / 60 }, // 石川・富山・岐阜・愛知 など
    { no: 8, lat0: 36, lon0: 138.5 },        // 新潟・長野・山梨・静岡 など
    { no: 9, lat0: 36, lon0: 139 + 50 / 60 }, // 東京・千葉・埼玉・神奈川・群馬・栃木・茨城・福島・山形の一部 など
    { no: 10, lat0: 40, lon0: 140 + 50 / 60 }, // 青森・秋田・岩手・宮城・山形の一部 など
    { no: 11, lat0: 44, lon0: 140.25 },      // 北海道 (小樽・函館方面)
    { no: 12, lat0: 44, lon0: 142.25 },      // 北海道 (札幌・旭川方面)
    { no: 13, lat0: 44, lon0: 144.25 },      // 北海道 (釧路・北見方面)
    { no: 14, lat0: 26, lon0: 142.0 },       // 小笠原諸島
    { no: 15, lat0: 26, lon0: 127.5 },       // 沖縄本島 など
    { no: 16, lat0: 26, lon0: 124.0 },       // 宮古・八重山 など
    { no: 17, lat0: 26, lon0: 131.0 },       // 大東諸島
    { no: 18, lat0: 20, lon0: 136.0 },       // 沖ノ鳥島
    { no: 19, lat0: 26, lon0: 154.0 }        // 南鳥島
  ];

  // 緯度経度から系を選ぶ。正式には市区町村で決まるため、ここでの自動選択は
  // 近似です (北海道は緯度で、沖縄の島々は経度帯で振り分け、それ以外は
  // 原点に最も近い系を選ぶ)。境界付近では公式の系と違う場合があります。
  function selectZone(lat, lon) {
    if (lat >= 41.0) { // 北海道は経度帯で 11/12/13 系に分かれる
      if (lon < 141.25) return ZONES[11];
      if (lon < 143.25) return ZONES[12];
      return ZONES[13];
    }
    if (lat < 28.5 && lon < 133) { // 沖縄・島嶼部
      if (lon < 125.75) return ZONES[16];
      if (lon < 129.25) return ZONES[15];
      return ZONES[17];
    }
    let best = ZONES[9], bestD = Infinity;
    for (let i = 1; i <= 19; i++) {
      const z = ZONES[i];
      const d = (lat - z.lat0) * (lat - z.lat0) + (lon - z.lon0) * (lon - z.lon0);
      if (d < bestD) { bestD = d; best = z; }
    }
    return best;
  }

  /* ------------------------------------------------------------------
     ガウス・クリューゲル変換 (国土地理院の公式換算式)
     Krüger の n 展開 (5次まで) を使います。検証済み: pyproj (JGD2011
     各系) の変換値と 1mm 未満の差で一致 (テストデータで確認)。
     ------------------------------------------------------------------ */
  const GEO_A = 6378137;          // GRS80 の長半径 (m)
  const GEO_F = 298.257222101;    // GRS80 の逆扁平率
  const M0 = 0.9999;              // 系原点での縮尺係数
  const NN = 1 / (2 * GEO_F - 1); // 第3扁平率 n
  const A_BAR = (GEO_A / (1 + NN)) * (1 + (NN * NN) / 4 + Math.pow(NN, 4) / 64);
  const ALPHA = [
    NN / 2 - (2 / 3) * NN * NN + (5 / 16) * Math.pow(NN, 3) + (41 / 180) * Math.pow(NN, 4) - (127 / 288) * Math.pow(NN, 5),
    (13 / 48) * NN * NN - (3 / 5) * Math.pow(NN, 3) + (557 / 1440) * Math.pow(NN, 4) + (281 / 630) * Math.pow(NN, 5),
    (61 / 240) * Math.pow(NN, 3) - (103 / 140) * Math.pow(NN, 4) + (15061 / 26880) * Math.pow(NN, 5),
    (49561 / 161280) * Math.pow(NN, 4) - (179 / 168) * Math.pow(NN, 5),
    (34729 / 80640) * Math.pow(NN, 5)
  ];
  const ECC = Math.sqrt(1 - Math.pow(1 - 1 / GEO_F, 2)); // 第1離心率 e

  // 緯度 (rad) と原点からの経度差 (rad) を、無次元の (xi, eta) に変換する。
  function planeXiEta(latRad, dLonRad) {
    const tau = Math.tan(latRad);
    const sigma = Math.sinh(ECC * Math.atanh(ECC * Math.sin(latRad)));
    const tauP = tau * Math.sqrt(1 + sigma * sigma) - sigma * Math.sqrt(1 + tau * tau);
    const cosL = Math.cos(dLonRad);
    const xiP = Math.atan2(tauP, cosL);
    const etaP = Math.asinh(Math.sin(dLonRad) / Math.hypot(tauP, cosL));
    let xi = xiP, eta = etaP;
    for (let j = 1; j <= 5; j++) {
      xi += ALPHA[j - 1] * Math.sin(2 * j * xiP) * Math.cosh(2 * j * etaP);
      eta += ALPHA[j - 1] * Math.cos(2 * j * xiP) * Math.sinh(2 * j * etaP);
    }
    return { xi, eta };
  }

  // 系ごとの原点 xi を一度だけ計算して覚えておく。
  ZONES.forEach(z => {
    if (z) z._xi0 = planeXiEta(z.lat0 * Math.PI / 180, 0).xi;
  });

  // 緯度経度 (度) → 平面直角座標 (m)。x = 北方向、y = 東方向 (日本の慣例)。
  function latLonToPlane(latDeg, lonDeg, zone) {
    const r = planeXiEta(latDeg * Math.PI / 180, (lonDeg - zone.lon0) * Math.PI / 180);
    return { x: M0 * A_BAR * (r.xi - zone._xi0), y: M0 * A_BAR * r.eta, zone: zone.no };
  }

  /* ------------------------------------------------------------------
     レイヤー振り分け
     io.js の共通交換JSONと同じ流儀で、名前からレイヤーを探し、
     無ければ色つきで新規作成します。
     ------------------------------------------------------------------ */
  const MAP_LAYER_COLORS = ['#60a5fa', '#34d399', '#fbbf24', '#f472b6', '#a78bfa', '#f87171', '#22d3ee', '#a3e635'];
  function makeLayerResolver(createdNames) {
    const st = window.CADState;
    let seq = 0;
    return (name) => {
      const found = st.layers.find(l => l.name === name);
      if (found) return found.id;
      const color = MAP_LAYER_COLORS[seq % MAP_LAYER_COLORS.length];
      const id = 'layer_map_' + Date.now().toString(36) + '_' + (seq++);
      st.layers.push({ id, name, color, visible: true, locked: false, frozen: false, lineWidth: 0.25 });
      createdNames.push(name);
      return id;
    };
  }

  /* ------------------------------------------------------------------
     進捗表示 (画面下部の小さい帯)。io.js 本体には進捗表示の仕組みが
     無いため、このモジュール内で完結させます。
     ------------------------------------------------------------------ */
  function showProgress(msg) {
    if (typeof document === 'undefined') return () => {};
    let el = document.getElementById('nx2MapProgress');
    if (!el) {
      el = document.createElement('div');
      el.id = 'nx2MapProgress';
      el.style.cssText = 'position:fixed; left:50%; bottom:56px; transform:translateX(-50%); z-index:200; background:rgba(17,24,39,.96); color:#e5e7eb; border:1px solid #38bdf8; border-radius:8px; padding:8px 16px; font-size:13px; box-shadow:0 8px 24px rgba(0,0,0,.5);';
      document.body.appendChild(el);
    }
    el.style.display = 'block';
    el.textContent = msg;
    return (m) => { el.textContent = m; };
  }
  function hideProgress() {
    if (typeof document === 'undefined') return;
    const el = document.getElementById('nx2MapProgress');
    if (el) el.style.display = 'none';
  }
  const nextTick = () => new Promise(r => setTimeout(r, 0));
  const r3 = (v) => Math.round(v * 1000) / 1000;

  /* ------------------------------------------------------------------
     GeoJSON の収集
     geoms は { layer, kind: 'point'|'line'|'ring', coords: [[lat, lon], ...] }
     の配列にそろえます (GeoJSON の [lon, lat] 順はここで入れ替える)。
     ------------------------------------------------------------------ */
  const CLASS_KEYS = ['featureType', '分類', '種類', 'class', 'type', '用途', 'buildingType', 'zoneType'];
  function classOf(props) {
    if (!props || typeof props !== 'object') return null;
    for (const k of CLASS_KEYS) {
      const v = props[k];
      if (typeof v === 'string' && v.trim() && v.trim().length <= 20) return v.trim();
      if (typeof v === 'number' && Number.isFinite(v)) return String(v);
    }
    return null;
  }
  function isGeoJson(p) {
    if (!p || typeof p !== 'object') return false;
    return ['FeatureCollection', 'Feature', 'Point', 'LineString', 'Polygon',
      'MultiPoint', 'MultiLineString', 'MultiPolygon', 'GeometryCollection'].includes(p.type);
  }
  function normPair(c) {
    if (!Array.isArray(c) || c.length < 2) return null;
    const lon = Number(c[0]), lat = Number(c[1]);
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) return null;
    if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
    return [lat, lon];
  }
  function collectGeoJson(root) {
    const geoms = [];
    const addSeq = (kind, rawCoords, cls) => {
      const pts = [];
      if (Array.isArray(rawCoords)) rawCoords.forEach(c => { const p = normPair(c); if (p) pts.push(p); });
      if (kind === 'point') { if (pts.length) geoms.push({ layer: cls || '地図_点', kind, coords: [pts[0]] }); return; }
      if (pts.length >= 2) geoms.push({ layer: cls || (kind === 'ring' ? '地図_面' : '地図_線'), kind, coords: pts });
    };
    const visitGeom = (geom, props) => {
      if (!geom || typeof geom.type !== 'string') return;
      const cls = classOf(props);
      switch (geom.type) {
        case 'Point': { const p = normPair(geom.coordinates); if (p) geoms.push({ layer: cls || '地図_点', kind: 'point', coords: [p] }); break; }
        case 'MultiPoint': (geom.coordinates || []).forEach(c => { const p = normPair(c); if (p) geoms.push({ layer: cls || '地図_点', kind: 'point', coords: [p] }); }); break;
        case 'LineString': addSeq('line', geom.coordinates, cls); break;
        case 'MultiLineString': (geom.coordinates || []).forEach(seq => addSeq('line', seq, cls)); break;
        case 'Polygon': (geom.coordinates || []).forEach(ring => addSeq('ring', ring, cls)); break;
        case 'MultiPolygon': (geom.coordinates || []).forEach(poly => (poly || []).forEach(ring => addSeq('ring', ring, cls))); break;
        case 'GeometryCollection': (geom.geometries || []).forEach(g2 => visitGeom(g2, props)); break;
      }
    };
    if (root.type === 'FeatureCollection') (root.features || []).forEach(f => f && visitGeom(f.geometry, f.properties));
    else if (root.type === 'Feature') visitGeom(root.geometry, root.properties);
    else visitGeom(root, null);
    return geoms;
  }

  /* ------------------------------------------------------------------
     基盤地図情報 XML (FG-GML) の簡易収集
     DOMParser には頼らず、文字列走査で取り出します (Node でも検証可能)。
     手順:
       1. gml:boundedBy (範囲の矩形) は地物ではないので先に取り除く。
       2. gml:featureMember ごとに分け、最初の要素名を地物の種別とする。
       3. gml:posList (座標列) と gml:pos (単独の点) を取り出す。
     座標列の並びは基盤地図情報では (緯度, 経度)。すでに平面直角座標 (m)
     で書かれたデータは、値の大きさと srsName から判定してそのまま使う。
     ------------------------------------------------------------------ */
  const FG_NAMES = {
    BldA: '地図_建築物', BldL: '地図_建築物', Building: '地図_建築物',
    RdComL: '地図_道路', RdEdg: '地図_道路', RdArea: '地図_道路', RdCL: '地図_道路',
    WA: '地図_水域', WL: '地図_水涯線',
    RailCL: '地図_鉄道', RailSL: '地図_鉄道',
    ElevPt: '地図_標高点', Ctr: '地図_等高線',
    AdmPt: '地図_行政', AdmArea: '地図_行政',
    CommPt: '地図_地名', WStrA: '地図_水域', Levee: '地図_堤防'
  };
  function looksLikeFgGml(text) {
    if (typeof text !== 'string') return false;
    return /<gml:posList/.test(text) || (/<Dataset/.test(text) && /gml:/.test(text)) ||
      text.includes('基盤地図情報') || /<core:CityModel/.test(text);
  }
  function collectFgGml(text) {
    const noBounds = String(text).replace(/<gml:boundedBy[\s\S]*?<\/gml:boundedBy>/g, ' ');
    // 基盤地図情報は gml:featureMember、PLATEAU (CityGML) は core:cityObjectMember
    // で地物が区切られている。どちらも無ければ文書全体を1ブロックとして扱う。
    const blocks = noBounds.match(/<(?:gml:featureMember|core:cityObjectMember)>[\s\S]*?<\/(?:gml:featureMember|core:cityObjectMember)>/g) || [noBounds];
    const geoms = [];
    blocks.forEach(block => {
      const cleaned = block.replace(/<\/?(?:gml:featureMember|core:cityObjectMember)>/g, ' ');
      const tm = cleaned.match(/<([A-Za-z][\w:.-]*)/);
      const tag = tm ? tm[1].split(':').pop() : '不明';
      const layer = FG_NAMES[tag] || ('地図_' + tag);
      const listRe = /<gml:posList([^>]*)>([\s\S]*?)<\/gml:posList>/g;
      let m;
      while ((m = listRe.exec(cleaned)) !== null) {
        // CityGML は (緯度, 経度, 高さ) の3値組。srsDimension="3" なら
        // 3つ組として読み、高さは捨てて平面の輪郭だけを取り込む。
        const step = /srsDimension="3"/.test(m[1]) ? 3 : 2;
        const nums = m[2].trim().split(/\s+/).map(Number).filter(v => Number.isFinite(v));
        const pairs = [];
        for (let i = 0; i + 1 < nums.length; i += step) pairs.push([nums[i], nums[i + 1]]);
        if (pairs.length >= 2) geoms.push({ layer, kind: 'auto', coords: pairs });
      }
      const posRe = /<gml:pos(?:\s[^>]*)?>([\s\S]*?)<\/gml:pos>/g;
      while ((m = posRe.exec(cleaned)) !== null) {
        const nums = m[1].trim().split(/\s+/).map(Number).filter(v => Number.isFinite(v));
        if (nums.length >= 2) geoms.push({ layer, kind: 'point', coords: [[nums[0], nums[1]]] });
      }
    });
    return geoms;
  }

  // 座標が緯度経度か、すでに平面座標 (m) かを推定する。
  // 緯度経度なら全ての値が ±180 以内。平面座標は普通それを超える。
  // FG-GML は srsName に平面直角座標系の EPSG コードが入ることもある。
  function detectMode(geoms, rawText) {
    if (rawText && /srsName="[^"]*(667[3-9]|668[0-7]|24[4-5][0-9])/.test(rawText)) return 'planeNE';
    let maxAbs = 0;
    for (const g of geoms) {
      for (const p of g.coords) {
        maxAbs = Math.max(maxAbs, Math.abs(p[0]), Math.abs(p[1]));
        if (maxAbs > 180) break;
      }
      if (maxAbs > 180) break;
    }
    return maxAbs > 180 ? 'plane' : 'latlon';
  }

  /* ------------------------------------------------------------------
     geoms → SELENE エンティティ (mm) への変換
     mode: 'latlon'  … coords は [緯度, 経度] (度)。平面直角座標へ変換。
           'planeNE' … coords は [北方向m, 東方向m] (FG-GML の平面座標)。
           'planeEN' … coords は [東方向m, 北方向m] (GeoJSON の平面座標)。
     データ全体の外接矩形の中心を原点に合わせます。
     大量データでも固まらないよう、変換はチャンク単位で進捗を返します。
     ------------------------------------------------------------------ */
  async function buildEntities(geoms, opts) {
    const stats = { total: geoms.length, made: 0, skipped: 0, truncated: false, points: 0 };
    let zone = null;
    if (opts.mode === 'latlon') {
      let la = 0, lo = 0, n = 0;
      for (const g of geoms) { const p = g.coords[0]; if (p) { la += p[0]; lo += p[1]; n++; } }
      if (n > 0) zone = selectZone(la / n, lo / n);
    }
    const converted = [];
    let minN = Infinity, maxN = -Infinity, minE = Infinity, maxE = -Infinity;
    for (let i = 0; i < geoms.length; i++) {
      if (converted.length >= ENTITY_LIMIT) { stats.truncated = true; break; }
      const g = geoms[i];
      let src = g.coords;
      if (src.length > POINT_LIMIT_PER_GEOM) src = src.slice(0, POINT_LIMIT_PER_GEOM);
      const out = [];
      let prevKey = null;
      for (const pr of src) {
        let nm, em;
        if (opts.mode === 'planeNE') { nm = pr[0]; em = pr[1]; }
        else if (opts.mode === 'planeEN') { nm = pr[1]; em = pr[0]; }
        else { const r = latLonToPlane(pr[0], pr[1], zone); nm = r.x; em = r.y; }
        if (!Number.isFinite(nm) || !Number.isFinite(em)) continue;
        const key = nm.toFixed(3) + ',' + em.toFixed(3);
        if (key === prevKey) continue; // 連続する同一点は間引く
        prevKey = key;
        out.push([nm, em]);
        if (nm < minN) minN = nm;
        if (nm > maxN) maxN = nm;
        if (em < minE) minE = em;
        if (em > maxE) maxE = em;
      }
      let kind = g.kind;
      if (kind === 'auto') {
        // FG-GML の座標列は、始点と終点が同じなら閉じた輪 (面の外形)。
        const f = out[0], l = out[out.length - 1];
        const closed = out.length >= 3 && f && l && Math.abs(f[0] - l[0]) < 1e-9 && Math.abs(f[1] - l[1]) < 1e-9;
        kind = closed ? 'ring' : 'line';
        if (closed) out.pop(); // 閉じ点は closed フラグで表現するので落とす
      } else if (kind === 'ring' && out.length >= 2) {
        // GeoJSON の輪も始点=終点の重複点を持つので、同じく落とす。
        const f = out[0], l = out[out.length - 1];
        if (Math.abs(f[0] - l[0]) < 1e-6 && Math.abs(f[1] - l[1]) < 1e-6) out.pop();
      }
      if (kind === 'point') {
        if (out.length >= 1) { converted.push({ layer: g.layer, kind, pts: [out[0]] }); stats.made++; }
        else stats.skipped++;
      } else if (out.length < 2 || (kind === 'ring' && out.length < 3)) {
        stats.skipped++;
      } else {
        converted.push({ layer: g.layer, kind, pts: out });
        stats.made++;
        stats.points += out.length;
      }
      if (opts.onProgress && i % 400 === 399) {
        opts.onProgress(i + 1, geoms.length);
        await nextTick();
      }
    }
    if (!converted.length) return { entities: [], stats, zone };
    const offN = (minN + maxN) / 2, offE = (minE + maxE) / 2;
    const entities = [];
    for (const c of converted) {
      const layerId = opts.resolveLayer(c.layer);
      if (c.kind === 'point') {
        entities.push({
          id: opts.uid(), type: 'point', layerId, lineType: 'continuous',
          x: r3(c.pts[0][1] * 1000 - offE * 1000), y: r3(c.pts[0][0] * 1000 - offN * 1000)
        });
      } else {
        entities.push({
          id: opts.uid(), type: 'polyline', layerId, lineType: 'continuous',
          points: c.pts.map(([nm, em]) => ({ x: r3(em * 1000 - offE * 1000), y: r3(nm * 1000 - offN * 1000) })),
          closed: c.kind === 'ring'
        });
      }
    }
    return { entities, stats, zone };
  }

  // 変換した図形を現在の図面へ追加し、結果を onDone へ返す (io.js の流儀)。
  function finishImport(res, fname, onDone, createdLayers, label) {
    hideProgress();
    const { entities, stats } = res;
    if (entities.length > 0) {
      window.saveHistory();
      window.CADState.entities.push(...entities);
      window.CADState.selectedIds.clear();
      entities.forEach(e => window.CADState.selectedIds.add(e.id));
    }
    let note = label + 'を取り込みました';
    if (createdLayers.length) note += `（レイヤー「${createdLayers.join('」「')}」を新規作成）`;
    if (stats.skipped > 0) note += ` ※形にならない地物 ${stats.skipped} 件をスキップ`;
    if (stats.truncated) note += ` ※上限 ${ENTITY_LIMIT.toLocaleString()} 要素に達したため途中までの取り込みです`;
    onDone(fname, entities.length, note);
  }

  // GeoJSON (文字列でもパース済みオブジェクトでも可) を取り込む。
  async function importGeoJsonData(data, fname, onDone) {
    const setProgress = showProgress('地図データを読み込んでいます…');
    try {
      const parsed = typeof data === 'string' ? JSON.parse(data) : data;
      if (!isGeoJson(parsed)) { hideProgress(); onDone(fname, 0, '※GeoJSON形式として認識できませんでした'); return; }
      const geoms = collectGeoJson(parsed);
      if (!geoms.length) { hideProgress(); onDone(fname, 0, '※取り込める地物がありませんでした'); return; }
      const detected = detectMode(geoms, null);
      const mode = detected === 'plane' ? 'planeEN' : 'latlon';
      const created = [];
      const res = await buildEntities(geoms, {
        mode,
        resolveLayer: makeLayerResolver(created),
        uid: () => window.uid(),
        onProgress: (d, t) => setProgress(`地図データを変換中… ${d.toLocaleString()} / ${t.toLocaleString()} 件`)
      });
      const label = mode === 'latlon'
        ? `GeoJSON（第${res.zone ? res.zone.no : '?'}系・平面直角座標へ変換）`
        : 'GeoJSON（平面座標として取り込み）';
      finishImport(res, fname, onDone, created, label);
    } catch (err) {
      hideProgress();
      onDone(fname, 0, '※地図データの読み込みエラー: ' + err.message);
    }
  }

  // 基盤地図情報 XML (FG-GML 簡易) を取り込む。
  async function importFgGmlData(text, fname, onDone) {
    const setProgress = showProgress('基盤地図情報を読み込んでいます…');
    try {
      const geoms = collectFgGml(text);
      if (!geoms.length) { hideProgress(); onDone(fname, 0, '※取り込める地物がありませんでした（対応する gml:posList / gml:pos が見つかりません）'); return; }
      const detected = detectMode(geoms, text);
      const mode = detected === 'latlon' ? 'latlon' : 'planeNE';
      const created = [];
      const res = await buildEntities(geoms, {
        mode,
        resolveLayer: makeLayerResolver(created),
        uid: () => window.uid(),
        onProgress: (d, t) => setProgress(`基盤地図情報を変換中… ${d.toLocaleString()} / ${t.toLocaleString()} 件`)
      });
      const label = mode === 'latlon'
        ? `基盤地図情報XML（第${res.zone ? res.zone.no : '?'}系・平面直角座標へ変換）`
        : '基盤地図情報XML（平面座標として取り込み）';
      finishImport(res, fname, onDone, created, label);
    } catch (err) {
      hideProgress();
      onDone(fname, 0, '※基盤地図情報の読み込みエラー: ' + err.message);
    }
  }

  return {
    importGeoJsonData,
    importFgGmlData,
    isGeoJson,
    looksLikeFgGml,
    // 単体検証用 (画面からは使いません)
    _test: { latLonToPlane, selectZone, collectGeoJson, collectFgGml, buildEntities, detectMode, ZONES, ENTITY_LIMIT }
  };
})();
