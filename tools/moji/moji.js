"use strict";
/* ピンインの声調符号を取る（hàn→han。ピンインでの検索用） */
function pyNorm(s){ return (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
/* HTMLの記号を逃がす（意味の英文用） */
function escapeHtml(s){ return (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
/* 字がこの端末のフォントで出せるかどうか。出せない時はユニコードを出す。
   document.fonts.check は漢字の拡張の字で当たらないことがあるので、
   キャンバスに実際に描いて、豆腐（□）や真っ白になるかどうかで確かめる */
let _tofuCv = null, _tofuCtx = null, _tofuRef = null;
const _dispCache = {};
function canDisplay(ch){
  if (_dispCache[ch] !== undefined) return _dispCache[ch];
  let ok = true;
  try {
    if (!_tofuCv){
      _tofuCv = document.createElement('canvas');
      _tofuCv.width = 40; _tofuCv.height = 40;
      _tofuCtx = _tofuCv.getContext('2d');
      _tofuCtx.font = '32px serif'; _tofuCtx.textBaseline = 'top';
      /* まず無い字（U+FFFF）を描いて、豆腐の形を覚える */
      _tofuCtx.fillText('\uFFFF', 0, 0);
      _tofuRef = _tofuCtx.getImageData(0, 0, 40, 40).data.join(',');
    }
    _tofuCtx.clearRect(0, 0, 40, 40);
    _tofuCtx.font = '32px serif'; _tofuCtx.textBaseline = 'top';
    _tofuCtx.fillText(ch, 0, 0);
    const img = _tofuCtx.getImageData(0, 0, 40, 40).data;
    let blank = true;
    for (let i = 3; i < img.length; i += 4){ if (img[i] !== 0){ blank = false; break; } }
    /* 真っ白か、豆腐と同じ形なら出せない */
    ok = !blank && img.join(',') !== _tofuRef;
  } catch(e){ ok = true; }
  _dispCache[ch] = ok;
  return ok;
}
function dispChar(ch){ return canDisplay(ch) ? ch : unicodeOf(ch); }
/* 一覧のますに字を出す（出せない時はユニコードを小さい字で出す） */
function setCellText(el, ch){
  const dc = dispChar(ch);
  el.textContent = dc;
  if (dc !== ch) el.classList.add('unicode');
}
/* ===== 言語別データの読み込み表示（1.11） =====
   中国語・拡張／ハングル／読み方・意味が無い漢字は、起動時には読まず、
   選んだ時・検索した時に読み込む。読み込み中であることを画面に出す */
let _loadToastTimer = null;
function showLoadToast(msg){
  let el = document.getElementById('loadToast');
  if (!el){
    el = document.createElement('div');
    el.id = 'loadToast';
    el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:86px;' +
      'background:#2e5fa3;color:#fff;font-size:16px;padding:10px 18px;border-radius:999px;' +
      'z-index:60;box-shadow:0 2px 10px rgba(0,0,0,.3);display:none;white-space:nowrap';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.style.display = 'block';
}
function hideLoadToast(){
  const el = document.getElementById('loadToast');
  if (el) el.style.display = 'none';
}
/* 必要な分割データを読む。読めたら true、失敗したら知らせて false */
function ensurePacks(names, msg){
  const need = names.filter(n => !isPackLoaded(n));
  if (!need.length) return Promise.resolve(true);
  showLoadToast(msg || 'データを読み込んでいます…');
  return loadDataPacks(need).then(() => { hideLoadToast(); return true; })
    .catch(() => {
      showLoadToast('データの読み込みに失敗しました。ファイルがそろっているか確認してください。');
      clearTimeout(_loadToastTimer);
      _loadToastTimer = setTimeout(hideLoadToast, 4000);
      return false;
    });
}
/* その字たちを開くのに必要な分割データの一覧 */
function neededPacksForChars(chars){
  const packs = [];
  chars.forEach(ch => {
    if (BY_CHAR[ch]) return;
    const pack = packForChar(ch);
    if (pack){ if (packs.indexOf(pack) < 0) packs.push(pack); }
    else ['chn', 'kor', 'cjk'].forEach(n => { if (packs.indexOf(n) < 0) packs.push(n); });
  });
  return packs;
}
/* ピンインの検索用に、声調なしの小文字をあらかじめ作っておく */
ALL.forEach(e => { if ((e.t === 'chn' || e.t === 'ext') && e.py) e.pyn = pyNorm(e.py).toLowerCase(); });
/* 学年の表示（1〜6は小学N年、8は常用漢字、9は人名用漢字、10・学年なしはその他） */
function gradeName(g){ if (g === 9) return '人名用漢字'; if (g === 10 || g == null) return 'その他'; return g >= 8 ? '常用漢字' : '小学' + g + '年'; }

/* ===== 設定 ===== */
const SET_KEY = 'moji-settings';
let SET = {fontSize:'mid', speed:'normal', guide:'on', step:'on'};
try { const s = JSON.parse(localStorage.getItem(SET_KEY) || '{}'); SET = Object.assign(SET, s); } catch(e) {}
function saveSet(){ try { localStorage.setItem(SET_KEY, JSON.stringify(SET)); } catch(e) {} }
function $(id){ return document.getElementById(id); }

/* ===== 全画面 ===== */
$('bFull').addEventListener('click', function(){
  const d = document.documentElement;
  if (document.fullscreenElement || document.webkitFullscreenElement) {
    if (document.exitFullscreen) document.exitFullscreen();
    else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
  } else {
    if (d.requestFullscreen) d.requestFullscreen();
    else if (d.webkitRequestFullscreen) d.webkitRequestFullscreen();
    else alert('このブラウザは全画面に対応していません');
  }
});

/* ===== タブ切り替え ===== */
document.querySelectorAll('#tabBar button').forEach(b => {
  b.addEventListener('click', () => {
    document.querySelectorAll('#tabBar button').forEach(x => x.classList.remove('on'));
    b.classList.add('on');
    document.querySelectorAll('.view').forEach(v => v.classList.remove('on'));
    $(b.dataset.view).classList.add('on');
    if (b.dataset.view === 'view-search') requestAnimationFrame(sizeDrawCanvas);
    if (b.dataset.view === 'view-memo') renderMemo();
    if (b.dataset.view === 'view-index') renderIndex();
    if (b.dataset.view === 'view-quiz') renderQuizMenu();
  });
});

/* ===== 付箋・履歴 ===== */
const BM_KEY = 'moji-bookmarks', HI_KEY = 'moji-history';
function loadList(k){ try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch(e) { return []; } }
function saveList(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e) {} }
let bookmarks = loadList(BM_KEY), history = loadList(HI_KEY);
function addHistory(ch){
  const now = new Date();
  const t = now.getMonth() + 1 + '/' + now.getDate() + ' ' +
    String(now.getHours()).padStart(2,'0') + ':' + String(now.getMinutes()).padStart(2,'0');
  history = history.filter(h => h.c !== ch);
  history.unshift({c: ch, t: t});
  if (history.length > 100) history.length = 100;
  saveList(HI_KEY, history);
}
function toggleBookmark(ch){
  const i = bookmarks.indexOf(ch);
  if (i >= 0) bookmarks.splice(i, 1); else bookmarks.push(ch);
  saveList(BM_KEY, bookmarks);
  return bookmarks.indexOf(ch) >= 0;
}

/* ===== 認識：画を比べる ===== */
/* 1画を N 個の点にそろえる（元の点は変えない） */
function resample(pts, n){
  const P = pts.map(p => p.slice());
  if (P.length < 2) return P.slice();
  let total = 0;
  for (let i = 1; i < P.length; i++)
    total += Math.hypot(P[i][0]-P[i-1][0], P[i][1]-P[i-1][1]);
  if (total === 0) return Array.from({length:n}, () => P[0].slice());
  const step = total / (n - 1);
  const out = [P[0].slice()];
  let d = 0;
  for (let i = 1; i < P.length; i++){
    let seg = Math.hypot(P[i][0]-P[i-1][0], P[i][1]-P[i-1][1]);
    while (d + seg >= step && out.length < n){
      const need = step - d;
      const r = seg === 0 ? 0 : need / seg;
      const x = P[i-1][0] + (P[i][0]-P[i-1][0]) * r;
      const y = P[i-1][1] + (P[i][1]-P[i-1][1]) * r;
      out.push([x, y]);
      P[i-1] = [x, y];
      seg = Math.hypot(P[i][0]-x, P[i][1]-y);
      d = 0;
    }
    d += seg;
  }
  while (out.length < n) out.push(P[P.length-1].slice());
  return out;
}
/* 書いた画を 0〜100 のますに直す */
function normalize(strokes){
  let xs = [], ys = [];
  strokes.forEach(s => s.forEach(p => { xs.push(p[0]); ys.push(p[1]); }));
  const x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
  const y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
  const w = Math.max(x1 - x0, 1), h = Math.max(y1 - y0, 1);
  const sc = 100 / Math.max(w, h);
  const ox = 50 - (x0 + x1) / 2 * sc, oy = 50 - (y0 + y1) / 2 * sc;
  return strokes.map(s => s.map(p => [p[0]*sc + ox, p[1]*sc + oy]));
}
/* 2画の近さ（点ごとの平均の距離） */
function strokeDist(a, b){
  const A = resample(a, 16), B = resample(b, 16);
  let s = 0;
  for (let i = 0; i < 16; i++) s += Math.hypot(A[i][0]-B[i][0], A[i][1]-B[i][1]);
  return s / 16;
}
/* 1字の近さ：順番通りと、順番を問わず、良い方を取る */
function charScore(user, cand){
  const n = Math.min(user.length, cand.length);
  let ordered = 0;
  for (let i = 0; i < n; i++) ordered += strokeDist(user[i], cand[i]);
  ordered /= Math.max(n, 1);
  /* 順番を問わず：1画ずつ一番近い画を探す */
  let free = 0;
  const used = new Array(cand.length).fill(false);
  for (let i = 0; i < user.length; i++){
    let best = 1e9, bj = -1;
    for (let j = 0; j < cand.length; j++){
      if (used[j]) continue;
      const d = strokeDist(user[i], cand[j]);
      if (d < best){ best = d; bj = j; }
    }
    if (bj >= 0){ used[bj] = true; free += best; }
  }
  free /= Math.max(user.length, 1);
  return Math.min(ordered, free);
}
/* 候補を8個出す（候補の画も同じように 0〜100 のますに直して比べる）。
   字が増えた（ハングル11,172字など）ので、2段階にする。
   1段階目：画数と、画の始点・終点の近さで上位200字にしぼる。
   2段階目：しぼった字だけをくわしく比べる */
function recogPre(e, user){
  const dc = Math.abs(e.p.length - user.length);
  if (dc > 2) return 1e9;
  const uStart = user[0][0], uEnd = user[user.length - 1][user[user.length - 1].length - 1];
  let bestStart = 1e9, bestEnd = 1e9;
  for (const s of e.pn){
    bestStart = Math.min(bestStart, Math.hypot(s[0][0] - uStart[0], s[0][1] - uStart[1]));
    const le = s[s.length - 1];
    bestEnd = Math.min(bestEnd, Math.hypot(le[0] - uEnd[0], le[1] - uEnd[1]));
  }
  return dc * 30 + bestStart + bestEnd;
}
/* 手書き認識の言語しぼり。言語のプルダウンの value → 字の t の一覧。
   漢字は kan（日本の漢字）・chn（中国の漢字）・ext（拡張B〜J）・cjk（読み方・意味が無い字）の4つ。
   ハングルは kor（音節）・korj（字母）の2つ。all は全部（しぼらない） */
const DRAW_LANG_TYPES = {
  kan: ['kan', 'chn', 'ext', 'cjk'],
  hira: ['hira'],
  kata: ['kata'],
  lat: ['lat'],
  gre: ['gre'],
  cyr: ['cyr'],
  kor: ['kor', 'korj'],
  bay: ['bay'],
  tha: ['tha'],
  lao: ['lao'],
  khm: ['khm'],
  mya: ['mya'],
  tib: ['tib'],
  mon: ['mon'],
  arm: ['arm'],
  geo: ['geo'],
  eth: ['eth'],
  che: ['che'],
  all: null
};
function recognize(userStrokes){
  if (!userStrokes.length) return [];
  const user = normalize(userStrokes);
  /* 言語のプルダウンで選んだ言語の字だけにしぼる（はじめは漢字） */
  const langSel = $('drawLangSel');
  const langTypes = langSel ? DRAW_LANG_TYPES[langSel.value] : DRAW_LANG_TYPES.kan;
  const pool = langTypes ? RECOG.filter(e => langTypes.indexOf(e.t) >= 0) : RECOG;
  /* 1段階目：安い比べ方で上位200字にしぼる */
  const pre = [];
  for (const e of pool){
    const cand = e.pn || (e.pn = normalize(e.p));
    const sc = recogPre(e, user);
    if (sc < 1e9) pre.push({e: e, sc: sc});
  }
  pre.sort((a, b) => a.sc - b.sc);
  /* 2段階目：しぼった字だけをくわしく比べる */
  const scored = [];
  for (const item of pre.slice(0, 200)){
    const e = item.e;
    const dc = Math.abs(e.p.length - user.length);
    let sc = charScore(user, e.pn);
    sc += dc * 12; /* 画数の違いは重く見る */
    scored.push({c: e.c, sc: sc});
  }
  scored.sort((a, b) => a.sc - b.sc);
  return scored.slice(0, 8).map(s => s.c);
}

/* ===== 手書きキャンバス ===== */
function makeDrawer(cv, onDone, useGrid){
  const ctx = cv.getContext('2d');
  let strokes = [], cur = null, drawing = false;
  function pos(e){
    const r = cv.getBoundingClientRect();
    const t = e.touches ? e.touches[0] : e;
    return [(t.clientX - r.left) * cv.width / r.width,
            (t.clientY - r.top) * cv.height / r.height];
  }
  /* 区画割り（漢字ノートの升目1つ。薄い大きな四角1つ＋点線の十字。書いた画の下に薄く描く） */
  function drawGrid(){
    const r = cv.getBoundingClientRect();
    const dw = r.width, dh = r.height;  /* 表示サイズ */
    const side = Math.min(dw, dh) * 0.9;  /* 大きな四角の一辺（表示サイズ） */
    const x0 = (dw - side) / 2, y0 = (dh - side) / 2;
    const sx = cv.width / dw, sy = cv.height / dh;  /* 表示→内部の倍率 */
    /* 外枠：薄い青の実線 */
    ctx.strokeStyle = '#a8c8e8'; ctx.lineWidth = 2;
    ctx.setLineDash([]);
    ctx.strokeRect(x0 * sx, y0 * sy, side * sx, side * sy);
    /* 十字：点線（縦と横） */
    ctx.strokeStyle = '#b8c8d8'; ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo((x0 + side / 2) * sx, y0 * sy);
    ctx.lineTo((x0 + side / 2) * sx, (y0 + side) * sy);
    ctx.moveTo(x0 * sx, (y0 + side / 2) * sy);
    ctx.lineTo((x0 + side) * sx, (y0 + side / 2) * sy);
    ctx.stroke();
    ctx.setLineDash([]);  /* 点線を元に戻す */
  }
  function redraw(){
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (useGrid) drawGrid();
    ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = '#222';
    const all = cur ? strokes.concat([cur]) : strokes;
    all.forEach(s => {
      if (s.length < 2) return;
      ctx.beginPath();
      ctx.moveTo(s[0][0], s[0][1]);
      for (let i = 1; i < s.length; i++) ctx.lineTo(s[i][0], s[i][1]);
      ctx.stroke();
    });
  }
  function start(e){
    e.preventDefault();
    drawing = true;
    cur = [pos(e)];
    redraw();
  }
  function move(e){
    if (!drawing) return;
    e.preventDefault();
    const p = pos(e);
    const last = cur[cur.length-1];
    if (Math.hypot(p[0]-last[0], p[1]-last[1]) > 2) { cur.push(p); redraw(); }
  }
  function end(e){
    if (!drawing) return;
    e.preventDefault();
    drawing = false;
    if (cur && cur.length > 1) strokes.push(cur);
    cur = null;
    redraw();
    if (onDone) onDone(strokes);
  }
  cv.addEventListener('pointerdown', start);
  cv.addEventListener('pointermove', move);
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);
  cv.addEventListener('pointerleave', end);
  redraw();  /* はじめから区画割りを出す */
  return {
    get strokes(){ return strokes; },
    redraw(){ redraw(); },
    clear(){ strokes = []; cur = null; redraw(); },
    undo(){ strokes.pop(); redraw(); if (onDone) onDone(strokes); }
  };
}

/* 手書きの言語に必要な分割データ（漢字→中国語・拡張、ハングル→音節、全部→両方） */
function drawLangPacks(){
  const v = $('drawLangSel') ? $('drawLangSel').value : 'kan';
  if (v === 'kan') return ['chn'];
  if (v === 'kor') return ['kor'];
  if (v === 'all') return ['chn', 'kor'];
  return [];
}
function renderCandidates(strokes){
  const cands = recognize(strokes);
  const row = $('candRow');
  row.innerHTML = '';
  cands.forEach(ch => {
    const b = document.createElement('div');
    const dc = dispChar(ch);
    b.className = 'cand' + (dc !== ch ? ' unicode' : ''); b.textContent = dc;
    b.addEventListener('click', () => openDetail(ch));
    row.appendChild(b);
  });
  /* エチオピアの時は候補が出ないので、注記を出す（1.9）。それ以外は今まで通り */
  if (!ethNote()) $('searchHint').textContent = cands.length ? '候補をタップすると、詳しい画面が出ます。' : '候補が見つかりませんでした。もう一度書いてみてください。';
  requestAnimationFrame(sizeDrawCanvas);
}
const drawer = makeDrawer($('drawCv'), (strokes) => {
  if (!strokes.length){ $('candRow').innerHTML = ''; $('searchHint').textContent = ''; }
  /* 書いたら説明文を隠す（1.7。消したらまた出す）。候補が出る場所を空ける */
  const dh = $('drawHint');
  if (dh) dh.style.display = strokes.length ? 'none' : '';
  if (strokes.length){
    const packs = drawLangPacks();
    if (packs.some(n => !isPackLoaded(n))){
      /* まだ読んでいない言語のデータを読んでから候補を出す（1.11） */
      $('searchHint').textContent = 'データを読み込んでいます…';
      ensurePacks(packs).then(ok => {
        if (ok && drawer.strokes.length) renderCandidates(drawer.strokes);
      });
    } else {
      renderCandidates(strokes);
    }
  }
  /* 候補の出し入れで高さが変わるので、キャンバスの大きさを直し直す */
  requestAnimationFrame(sizeDrawCanvas);
}, true);
$('btnClearDraw').addEventListener('click', () => { drawer.clear(); $('candRow').innerHTML = ''; $('searchHint').textContent = ''; const dh = $('drawHint'); if (dh) dh.style.display = ''; requestAnimationFrame(sizeDrawCanvas); });
$('btnUndoDraw').addEventListener('click', () => drawer.undo());

/* ===== エチオピア文字の注記（1.9） =====
   エチオピア文字358字は筆順データが無いので、手書きでは探せない。
   言語のプルダウンでエチオピアをえらんだ時に、そのむねの注記を出す。
   言語はプルダウンから外さない（全部入りで、という決まりのため）。
   注記を出す時は、前に出ていた古い候補も消す（注記と古い候補が並ぶとまぎらわしいため）。
   エチオピア以外をえらんだら、注記が出ていた時だけ消す */
function ethNote(){
  const langSel = $('drawLangSel');
  if (langSel && langSel.value === 'eth'){
    $('searchHint').textContent = 'エチオピア文字は筆順データが無いので、手書きでは探せません。索引から見てください。';
    return true;
  }
  return false;
}
$('drawLangSel').addEventListener('change', () => {
  /* 選んだ言語のデータを先に読み込む（1.11） */
  ensurePacks(drawLangPacks());
  if (ethNote()){
    $('candRow').innerHTML = '';
  } else {
    const sh = $('searchHint');
    if (sh && sh.textContent.indexOf('エチオピア文字は筆順データが無い') === 0) sh.textContent = '';
  }
});

/* ===== 手書きキャンバスの大きさ（1.7：スマホでスクロールなしで使えるように） =====
   画面の高さ（100dvh）からヘッダー・見出し・言語プルダウン・ボタン・
   説明文・候補・タブバーを引いた残りが、キャンバスの入る枠になる。
   その枠に入る一番大きな正方形をキャンバスにする（横幅がせまい時は
   横幅が上限になる）。枠の大きさは画面を回したり候補が出たりすると
   変わるので、そのたびに直し直す。 */
function sizeDrawCanvas(){
  const view = $('view-search');
  if (!view || !view.classList.contains('on')) return;
  const wrap = $('drawWrap'), cv = $('drawCv');
  if (!wrap || !cv) return;
  const size = Math.floor(Math.min(wrap.clientWidth, wrap.clientHeight));
  if (size < 120) return;
  if (cv.style.width !== size + 'px' || cv.style.height !== size + 'px'){
    cv.style.width = size + 'px';
    cv.style.height = size + 'px';
    drawer.redraw();  /* 大きさを変えたら区画割りも描き直す */
  }
}
window.addEventListener('resize', () => requestAnimationFrame(sizeDrawCanvas));
window.addEventListener('orientationchange', () => setTimeout(sizeDrawCanvas, 100));
if (window.ResizeObserver){
  /* 枠の大きさが変わった時（候補が出た時など）に自動で直し直す */
  new ResizeObserver(() => sizeDrawCanvas()).observe($('drawWrap'));
}
sizeDrawCanvas();

/* ===== 詳細画面 ===== */
let curChar = null, curStrokeIdx = 0, strokeTimer = null;
function unicodeOf(ch){ return 'U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0'); }
function openDetail(ch){
  const e = BY_CHAR[ch];
  if (!e) {
    const packs = neededPacksForChars([ch]).filter(n => !isPackLoaded(n));
    if (packs.length){
      /* まだ読んでいない言語の字かもしれないので、読んでから開く（1.11） */
      ensurePacks(packs).then(ok => { if (ok) openDetail(ch); });
      return;
    }
    alert('この字は入っていません'); return;
  }
  curChar = ch;
  addHistory(ch);
  const big = $('dChar');
  const bigCh = dispChar(ch);
  big.textContent = bigCh;
  big.className = 'big ' + SET.fontSize + (bigCh !== ch ? ' unicode' : '');
  $('dName').textContent = (e.sc || TYPE_NAME[e.t]) + (e.t !== 'script' && e.n ? '　' + e.n : '');
  let rows = '';
  if (e.t === 'kan'){
    rows += '<tr><th>音読み</th><td>' + (e.o || []).join('・') + '</td></tr>';
    rows += '<tr><th>訓読み</th><td>' + (e.u || []).join('・') + '</td></tr>';
    rows += '<tr><th>部首</th><td>' + e.r + '（' + e.rn + '）</td></tr>';
    rows += '<tr><th>習得学年</th><td>' + gradeName(e.g) + '</td></tr>';
    if (e.old){
      rows += '<tr><th>種類</th><td>旧字体</td></tr>';
      rows += '<tr><th>新字体</th><td><a href="#" onclick="openDetail(\'' + e.shin + '\');return false;">' + e.shin + '</a></td></tr>';
    } else if (e.k && e.k.length){
      rows += '<tr><th>旧字体</th><td>' + e.k.map(k => '<a href="#" onclick="openDetail(\'' + k + '\');return false;">' + k + '</a>').join('、') + '</td></tr>';
    }
    rows += '<tr><th>画数</th><td>' + e.s + '画</td></tr>';
    rows += '<tr><th>ユニコード</th><td>' + unicodeOf(ch) + '</td></tr>';
  } else if (e.t === 'chn' || e.t === 'ext'){
    rows += '<tr><th>種類</th><td>' + TYPE_NAME[e.t] + '</td></tr>';
    rows += '<tr><th>ピンイン</th><td>' + escapeHtml(e.py || '') + '</td></tr>';
    if (e.d) rows += '<tr><th>意味</th><td>' + escapeHtml(e.d) + '</td></tr>';
    if (e.jp && e.jp.length){
      rows += '<tr><th>日本の漢字</th><td>' + e.jp.map(j => '<a href="#" onclick="openDetail(\'' + j + '\');return false;">' + j + '</a>').join('、') + '</td></tr>';
    }
    if (e.r) rows += '<tr><th>部首</th><td>' + e.r + '（' + e.rn + '）</td></tr>';
    rows += '<tr><th>画数</th><td>' + e.s + '画</td></tr>';
    rows += '<tr><th>ユニコード</th><td>' + unicodeOf(ch) + '</td></tr>';
  } else if (e.t === 'cjk'){
    rows += '<tr><th>種類</th><td>漢字</td></tr>';
    rows += '<tr><th>ユニコード</th><td>' + unicodeOf(ch) + '</td></tr>';
    rows += '<tr><td colspan="2">読み方・意味のデータがありません</td></tr>';
  } else if (e.t === 'kor'){
    rows += '<tr><th>ローマ字</th><td>' + escapeHtml(e.r || '') + '</td></tr>';
    rows += '<tr><th>読み方</th><td>' + (e.n || '') + '</td></tr>';
    rows += '<tr><th>字母の分解</th><td>初声 <a href="#" onclick="openDetail(\'' + e.ini + '\');return false;">' + e.ini + '</a>　中声 <a href="#" onclick="openDetail(\'' + e.med + '\');return false;">' + e.med + '</a>' + (e.fin ? '　終声 <a href="#" onclick="openDetail(\'' + e.fin + '\');return false;">' + e.fin + '</a>' : '　終声なし') + '</td></tr>';
    rows += '<tr><th>画数</th><td>' + e.p.length + '画</td></tr>';
    rows += '<tr><th>ユニコード</th><td>' + unicodeOf(ch) + '</td></tr>';
  } else if (e.t === 'korj'){
    rows += '<tr><th>ローマ字</th><td>' + escapeHtml(e.r || '') + '</td></tr>';
    rows += '<tr><th>名前</th><td>' + (e.n || '') + '</td></tr>';
    rows += '<tr><th>種類</th><td>ハングル字母（' + (e.role || '') + '）</td></tr>';
    rows += '<tr><th>画数</th><td>' + e.p.length + '画</td></tr>';
    rows += '<tr><th>ユニコード</th><td>' + unicodeOf(ch) + '</td></tr>';
  } else if (e.t === 'script'){
    rows += '<tr><th>種類</th><td>' + e.sc + '</td></tr>';
    rows += '<tr><th>名前（英語）</th><td>' + escapeHtml(e.n || '') + '</td></tr>';
    rows += '<tr><th>ユニコード</th><td>' + unicodeOf(ch) + '</td></tr>';
    rows += '<tr><td colspan="2">意味・筆順のデータがありません（意味が無くても、一文字として収録しています）</td></tr>';
  } else {
    if (e.n) rows += '<tr><th>読み方</th><td>' + (e.n || '') + '</td></tr>';
    if (e.r) rows += '<tr><th>ローマ字</th><td>' + escapeHtml(e.r) + '</td></tr>';
    if (e.d) rows += '<tr><th>意味</th><td>' + escapeHtml(e.d) + '</td></tr>';
    if (e.l) rows += '<tr><th>使う国・言語</th><td>' + e.l + '</td></tr>';
    rows += '<tr><th>画数</th><td>' + (e.p.length ? e.p.length + '画' : '筆順データがありません') + '</td></tr>';
    rows += '<tr><th>ユニコード</th><td>' + unicodeOf(ch) + '</td></tr>';
  }
  $('dInfo').innerHTML = rows;
  $('dEx').innerHTML = (e.x && e.x.length) ? '<h3>例</h3>' + (e.x || []).map(w =>
    '<div class="ex"><b>' + w[0] + '</b>（' + w[1] + '）</div>').join('') : '';
  $('btnBookmark').textContent = bookmarks.indexOf(ch) >= 0 ? '📌 付箋をはずす' : '📌 付箋にする';
  $('detail').classList.add('on');
  playStroke();
}
function closeDetail(){ $('detail').classList.remove('on'); stopStroke(); }
$('detailClose').addEventListener('click', closeDetail);
$('detail').addEventListener('click', (e) => { if (e.target === $('detail')) closeDetail(); });

/* 筆順アニメーション
   下書き（うすい字）も筆順の線も、同じ画データ・同じ座標変換で描く。
   以前は下書きだけフォントの字を描いていたため、字形の中心や大きさが
   画データと合わず、全部ずれていた。今は下書き自体を画データの太い
   うすい線で描くので、線は必ず下書きの真ん中を通る。 */
function strokeDelay(){
  return SET.speed === 'slow' ? 900 : SET.speed === 'fast' ? 300 : 550;
}
/* 画データ（およそ0〜100の正方形）をキャンバスへ移す変換。
   縦横同じ倍率（ゆがませない）。 */
function strokeTransform(cv){
  const sc = Math.min((cv.width - 24) / 104, (cv.height - 28) / 108);
  return {
    sc: sc,
    x: (v) => cv.width / 2 + (v - 51) * sc,
    y: (v) => cv.height / 2 + 6 + (v - 47) * sc
  };
}
/* 1画を筆で書いたように描く。frac（0〜1）まで描くので、
   書いている途中の動きも出せる。入りは細く、途中は太く、
   終わりは少し細く（払いの感じ）。 */
function drawBrushStroke(ctx, pts, tr, color, baseWidth, frac){
  if (!pts || !pts.length || frac <= 0) return;
  const P = pts.map(p => [tr.x(p[0]), tr.y(p[1])]);
  /* 点の間を細かく分けて、長さの割合で切れるようにする */
  const dense = [P[0]];
  let total = 0;
  for (let i = 1; i < P.length; i++){
    const seg = Math.hypot(P[i][0] - P[i-1][0], P[i][1] - P[i-1][1]);
    const steps = Math.max(1, Math.ceil(seg / 3));
    for (let k = 1; k <= steps; k++)
      dense.push([P[i-1][0] + (P[i][0] - P[i-1][0]) * k / steps,
                  P[i-1][1] + (P[i][1] - P[i-1][1]) * k / steps]);
    total += seg;
  }
  if (total === 0){
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(P[0][0], P[0][1], baseWidth / 2, 0, Math.PI * 2); ctx.fill();
    return;
  }
  const target = total * Math.min(1, frac);
  ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  let done = 0;
  for (let i = 1; i < dense.length && done < target; i++){
    const seg = Math.hypot(dense[i][0] - dense[i-1][0], dense[i][1] - dense[i-1][1]);
    const t = (done + seg / 2) / total;              /* 画の中の位置 0〜1 */
    const head = Math.min(1, t / 0.10);              /* 入り */
    const tail = t > 0.82 ? 1 - (t - 0.82) / 0.18 * 0.55 : 1;  /* 払い */
    ctx.lineWidth = Math.max(1.5, baseWidth * (0.45 + 0.55 * head) * tail);
    ctx.beginPath();
    ctx.moveTo(dense[i-1][0], dense[i-1][1]);
    ctx.lineTo(dense[i][0], dense[i][1]);
    ctx.stroke();
    done += seg;
  }
}
/* 下書きは字ごとに1回だけ別キャンバスへ描いて使い回す */
let _guideCache = {ch: null, cv: null};
function guideCanvas(e, cv, tr){
  if (_guideCache.ch === curChar && _guideCache.cv) return _guideCache.cv;
  const g = document.createElement('canvas');
  g.width = cv.width; g.height = cv.height;
  const gctx = g.getContext('2d');
  e.p.forEach(pts => drawBrushStroke(gctx, pts, tr, '#e7e7e7', 21, 1));
  _guideCache = {ch: curChar, cv: g};
  return g;
}
function drawStroke(upto, frac){
  const e = BY_CHAR[curChar];
  if (!e) return;
  const cv = $('strokeCv'), ctx = cv.getContext('2d');
  const tr = strokeTransform(cv);
  ctx.clearRect(0, 0, cv.width, cv.height);
  const n = e.p.length;
  if (n === 0){
    /* 筆順データが無い字。下書きだけフォントで出す */
    if (SET.guide === 'on'){
      const gch = dispChar(curChar);
      ctx.font = gch === curChar ? '200px serif' : '30px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#eee';
      ctx.fillText(gch, cv.width/2, cv.height/2 + 8);
    }
    ctx.font = '22px sans-serif'; ctx.fillStyle = '#666'; ctx.textAlign = 'center';
    ctx.fillText('筆順データがありません', cv.width / 2, cv.height / 2);
    curStrokeIdx = 0;
    return;
  }
  /* 下書き（うすい字）＝同じ画データの太い線。ずれようがない */
  if (SET.guide === 'on') ctx.drawImage(guideCanvas(e, cv, tr), 0, 0);
  const show = Math.max(0, Math.min(upto, n));
  const f = (frac === undefined) ? 1 : frac;
  for (let i = 0; i < show; i++){
    const last = i === show - 1;
    drawBrushStroke(ctx, e.p[i], tr, last ? '#d33' : '#2e5fa3', 14, last ? f : 1);
  }
  /* 画数のしるし */
  ctx.font = '20px sans-serif'; ctx.fillStyle = '#666'; ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(show + '画目 / ' + n + '画', 10, 24);
  curStrokeIdx = show;
}
let strokeAnim = null;
function stopStroke(){
  if (strokeTimer){ clearTimeout(strokeTimer); strokeTimer = null; }
  if (strokeAnim){ cancelAnimationFrame(strokeAnim); strokeAnim = null; }
}
function playStroke(){
  stopStroke();
  const e = BY_CHAR[curChar];
  if (!e) return;
  if (SET.step === 'off' || !e.p.length){ drawStroke(e.p.length); return; }
  /* 1画ずつ、筆が進む動きで書く */
  let i = 0;
  drawStroke(0);
  const next = () => {
    i++;
    if (i > e.p.length){ strokeAnim = null; return; }
    const dur = strokeDelay();
    const t0 = performance.now();
    const frame = (now) => {
      const f = Math.min(1, (now - t0) / dur);
      drawStroke(i, f);
      if (f < 1){ strokeAnim = requestAnimationFrame(frame); }
      else { strokeAnim = null; strokeTimer = setTimeout(next, 90); }
    };
    strokeAnim = requestAnimationFrame(frame);
  };
  strokeTimer = setTimeout(next, 250);
}
$('btnPlayStroke').addEventListener('click', playStroke);
$('btnPrevStroke').addEventListener('click', () => { stopStroke(); drawStroke(Math.max(0, curStrokeIdx - 1)); });
$('btnNextStroke').addEventListener('click', () => { stopStroke(); drawStroke(curStrokeIdx + 1); });

$('btnBookmark').addEventListener('click', () => {
  const on = toggleBookmark(curChar);
  $('btnBookmark').textContent = on ? '📌 付箋をはずす' : '📌 付箋にする';
});
$('btnCopyChar').addEventListener('click', () => {
  copyText(curChar, '字をコピーしました');
});
$('btnCopyDetail').addEventListener('click', () => {
  const e = BY_CHAR[curChar];
  let t = curChar + '（' + (e.sc || TYPE_NAME[e.t]) + '）\n';
  if (e.t === 'kan'){
    t += '音読み：' + (e.o || []).join('・') + '\n訓読み：' + (e.u || []).join('・') +
      '\n部首：' + e.r + '（' + e.rn + '）\n' + gradeName(e.g) + '　' + e.s + '画\n';
    if (e.old) t += '種類：旧字体\n新字体：' + e.shin + '\n';
    else if (e.k && e.k.length) t += '旧字体：' + e.k.join('、') + '\n';
  } else if (e.t === 'chn' || e.t === 'ext'){
    t += '種類：' + TYPE_NAME[e.t] + '\nピンイン：' + (e.py || '') + '\n';
    if (e.d) t += '意味：' + e.d + '\n';
    if (e.jp && e.jp.length) t += '日本の漢字：' + e.jp.join('、') + '\n';
    if (e.r) t += '部首：' + e.r + '（' + e.rn + '）\n';
    t += e.s + '画\n';
  } else if (e.t === 'cjk'){
    t += 'ユニコード：' + unicodeOf(curChar) + '\n読み方・意味のデータがありません\n';
  } else if (e.t === 'kor'){
    t += 'ローマ字：' + (e.r || '') + '\n読み方：' + (e.n || '') + '\n';
    t += '字母の分解：初声' + e.ini + '　中声' + e.med + (e.fin ? '　終声' + e.fin : '　終声なし') + '\n';
    t += e.p.length + '画\n';
  } else if (e.t === 'korj'){
    t += 'ローマ字：' + (e.r || '') + '\n名前：' + (e.n || '') + '\n種類：ハングル字母（' + (e.role || '') + '）\n';
    t += e.p.length + '画\n';
  } else if (e.t === 'script'){
    t += '名前（英語）：' + (e.n || '') + '\nユニコード：' + unicodeOf(curChar) + '\n';
  } else {
    if (e.n) t += '読み方：' + (e.n || '') + '\n';
    if (e.r) t += 'ローマ字：' + e.r + '\n';
    if (e.d) t += '意味：' + e.d + '\n';
    if (e.l) t += '使う国・言語：' + e.l + '\n';
    t += (e.p.length ? e.p.length + '画' : '筆順データがありません') + '\n';
  }
  if (e.x && e.x.length) t += '例：' + (e.x || []).map(w => w[0] + '（' + w[1] + '）').join('、');
  copyText(t, '詳細をコピーしました');
});
function copyText(t, msg){
  if (navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(t).then(() => alert(msg)).catch(() => fallbackCopy(t, msg));
  } else fallbackCopy(t, msg);
}
function fallbackCopy(t, msg){
  const ta = document.createElement('textarea');
  ta.value = t; document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); alert(msg); } catch(e) { alert('コピーできませんでした'); }
  document.body.removeChild(ta);
}

/* ===== 索引 ===== */
let curStrokeFilter = null;
function renderIndex(){
  /* 画数チップ */
  const chips = $('strokeChips');
  if (!chips.dataset.done){
    chips.dataset.done = '1';
    /* 件数は中国語・拡張も含めた全体の数（DATA_META）。データ自体は
       画数をタップした時に読み込む（1.11） */
    const counts = DATA_META.strokeCounts;
    for (let s = 1; s <= 30; s++){
      if (!counts[s]) continue;
      const c = document.createElement('span');
      c.className = 'chip'; c.textContent = s + '画（' + counts[s] + '）';
      c.addEventListener('click', () => {
        document.querySelectorAll('#strokeChips .chip').forEach(x => x.classList.remove('on'));
        c.classList.add('on');
        curStrokeFilter = s;
        showStrokeList(s);
      });
      chips.appendChild(c);
    }
    const c20 = document.createElement('span');
    if (Object.keys(counts).some(k => Number(k) >= 31)){
      c20.className = 'chip'; c20.textContent = '31画以上';
      c20.addEventListener('click', () => {
        document.querySelectorAll('#strokeChips .chip').forEach(x => x.classList.remove('on'));
        c20.classList.add('on');
        curStrokeFilter = 31;
        showStrokeList(31);
      });
      chips.appendChild(c20);
    }
  }
  /* 部首の一覧（214部首。部首の画数順＝康熙字典の順番） */
  const radEl = $('radChips');
  if (!radEl.dataset.done){
    radEl.dataset.done = '1';
    RADICALS.forEach(r => {
      const c = document.createElement('span');
      c.className = 'chip'; c.textContent = r.c + ' ' + r.nm + '（' + r.k + '）';
      c.addEventListener('click', () => {
        document.querySelectorAll('#radChips .chip').forEach(x => x.classList.remove('on'));
        c.classList.add('on');
        showRadList(r.n);
      });
      radEl.appendChild(c);
    });
  }
  /* かな・ラテン・ギリシャ・キリル */
  const fill = (id, list) => {
    const el = $(id);
    if (el.dataset.done) return;
    el.dataset.done = '1';
    list.forEach(e => {
      const d = document.createElement('div');
      d.className = 'cell'; setCellText(d, e.c);
      d.addEventListener('click', () => openDetail(e.c));
      el.appendChild(d);
    });
  };
  fill('kanaIdx', OTHER.filter(e => e.t === 'hira' || e.t === 'kata'));
  fill('latIdx', OTHER.filter(e => e.t === 'lat' && /^[A-Z]$/.test(e.c)));
  fill('greIdx', OTHER.filter(e => e.t === 'gre'));
  fill('cyrIdx', OTHER.filter(e => e.t === 'cyr'));
  fill('korjIdx', OTHER.filter(e => e.t === 'korj'));
  /* 世界の文字（バイバイン・タイ・ラオ・クメール・ビルマ・チベット・モンゴル・アルメニア・グルジア・エチオピア・チェロキー） */
  const wEl = $('worldChips');
  if (!wEl.dataset.done){
    wEl.dataset.done = '1';
    const scripts = [['bay', 'バイバイン'], ['tha', 'タイ文字'], ['lao', 'ラオ文字'], ['khm', 'クメール文字'], ['mya', 'ビルマ文字'], ['tib', 'チベット文字'], ['mon', 'モンゴル文字'], ['arm', 'アルメニア文字'], ['geo', 'グルジア文字'], ['eth', 'エチオピア文字'], ['che', 'チェロキー文字']];
    scripts.forEach(([t, nm]) => {
      const c = document.createElement('span');
      c.className = 'chip';
      c.textContent = nm + '（' + OTHER.filter(e => e.t === t).length + '）';
      c.addEventListener('click', () => {
        document.querySelectorAll('#worldChips .chip').forEach(x => x.classList.remove('on'));
        c.classList.add('on');
        showWorldList(t);
      });
      wEl.appendChild(c);
    });
  }
  /* 読み方・意味が無い漢字（意味が無くても一文字のものは全部入れる。1.11） */
  const cjkEl = $('cjkChips');
  if (cjkEl && !cjkEl.dataset.done){
    cjkEl.dataset.done = '1';
    const c = document.createElement('span');
    c.className = 'chip';
    c.textContent = '読み方・意味が無い漢字（' + DATA_META.cjk + '）';
    c.addEventListener('click', () => {
      document.querySelectorAll('#cjkChips .chip').forEach(x => x.classList.remove('on'));
      c.classList.add('on');
      showCjkList();
    });
    cjkEl.appendChild(c);
  }
  /* その他の言語・文字全部（言語別パック。タップした言語だけ読み込む。1.11） */
  const scrEl = $('scriptChips');
  if (scrEl && !scrEl.dataset.done){
    scrEl.dataset.done = '1';
    SCRIPT_PACKS.forEach(pack => {
      const c = document.createElement('span');
      c.className = 'chip';
      c.textContent = pack[1] + '（' + pack[2] + '）';
      c.addEventListener('click', () => {
        document.querySelectorAll('#scriptChips .chip').forEach(x => x.classList.remove('on'));
        c.classList.add('on');
        showScriptList(pack[0], pack[1]);
      });
      scrEl.appendChild(c);
    });
  }
}
function showScriptList(slug, label){
  const el = $('scriptList');
  const name = 'script-' + slug;
  if (!isPackLoaded(name)){
    el.innerHTML = '<div class="empty">データを読み込んでいます…</div>';
    ensurePacks([name]).then(ok => { if (ok) showScriptList(slug, label); });
    return;
  }
  const list = ALL.filter(e => e.t === 'script' && e.sc === label);
  el.innerHTML = '<div class="hint">' + label + 'は全部で' + list.length + '字入っています。' +
    (list.length > 300 ? 'はじめの300字を出します。ほかの字は上の検索に字そのものを入れてください。' : '') + '</div>';
  const g = document.createElement('div');
  g.className = 'grid';
  list.slice(0, 300).forEach(e => {
    const d = document.createElement('div');
    d.className = 'cell'; setCellText(d, e.c);
    d.addEventListener('click', () => openDetail(e.c));
    g.appendChild(d);
  });
  el.appendChild(g);
}
function showCjkList(){
  const el = $('cjkList');
  if (!isPackLoaded('cjk')){
    el.innerHTML = '<div class="empty">データを読み込んでいます…</div>';
    ensurePacks(['cjk']).then(ok => { if (ok) showCjkList(); });
    return;
  }
  const list = ALL.filter(e => e.t === 'cjk');
  el.innerHTML = '<div class="hint">全部で' + list.length + '字入っています。はじめの300字を出します。ほかの字は上の検索に字そのものを入れてください。</div>';
  const g = document.createElement('div');
  g.className = 'grid';
  list.slice(0, 300).forEach(e => {
    const d = document.createElement('div');
    d.className = 'cell'; setCellText(d, e.c);
    d.addEventListener('click', () => openDetail(e.c));
    g.appendChild(d);
  });
  el.appendChild(g);
}
function showWorldList(t){
  const list = OTHER.filter(e => e.t === t);
  const el = $('worldList');
  el.innerHTML = '';
  const g = document.createElement('div');
  g.className = 'grid';
  list.forEach(e => {
    const d = document.createElement('div');
    d.className = 'cell'; setCellText(d, e.c);
    d.addEventListener('click', () => openDetail(e.c));
    g.appendChild(d);
  });
  el.appendChild(g);
}
function showStrokeList(s){
  const el = $('strokeList');
  if (!isPackLoaded('chn')){
    el.innerHTML = '<div class="empty">データを読み込んでいます…</div>';
    ensurePacks(['chn']).then(ok => { if (ok && curStrokeFilter === s) showStrokeList(s); });
    return;
  }
  const list = s === 31 ? KANJI.filter(e => e.s >= 31) : KANJI.filter(e => e.s === s);
  el.innerHTML = '';
  const g = document.createElement('div');
  g.className = 'grid';
  list.forEach(e => {
    const d = document.createElement('div');
    d.className = 'cell'; setCellText(d, e.c);
    d.addEventListener('click', () => openDetail(e.c));
    g.appendChild(d);
  });
  el.appendChild(g);
}
let curRadFilter = null;
function showRadList(n){
  const r = RADICALS.find(x => x.n === n);
  if (!r) return;
  curRadFilter = n;
  const el = $('radList');
  if (!isPackLoaded('chn')){
    el.innerHTML = '<div class="empty">データを読み込んでいます…</div>';
    ensurePacks(['chn']).then(ok => { if (ok && curRadFilter === n) showRadList(n); });
    return;
  }
  const list = KANJI.filter(e => e.r === r.c).sort((a, b) => a.s - b.s || (a.c < b.c ? -1 : 1));
  el.innerHTML = '';
  const g = document.createElement('div');
  g.className = 'grid';
  list.forEach(e => {
    const d = document.createElement('div');
    d.className = 'cell'; setCellText(d, e.c);
    d.addEventListener('click', () => openDetail(e.c));
    g.appendChild(d);
  });
  el.appendChild(g);
}
function doIdxSearch(){
  const q = $('idxSearch').value.trim();
  const el = $('idxResult');
  el.innerHTML = '';
  if (!q) return;
  /* 全言語を横断検索するので、必要なデータを読んでから探す（1.11）。
     字そのものの検索はその言語のパックだけ、英語の名前の検索は全部の言語パックを読む */
  const qn0 = pyNorm(q).toLowerCase();
  let packs = ['chn', 'kor', 'cjk'];
  if (Array.from(q).length === 1){
    const pack = packForChar(q);
    if (pack) packs.push(pack);
  }
  if (qn0.length >= 2 && /^[a-z0-9][a-z0-9 \-]*$/.test(qn0))
    packs = packs.concat(SCRIPT_PACKS.map(p => 'script-' + p[0]));
  packs = packs.filter(n => !isPackLoaded(n));
  if (packs.length){
    el.innerHTML = '<div class="empty">データを読み込んでいます…</div>';
    ensurePacks(packs).then(ok => {
      if (ok && $('idxSearch').value.trim() === q) doIdxSearch();
      else if (!ok) el.innerHTML = '<div class="empty">データの読み込みに失敗しました。</div>';
    });
    return;
  }
  const qn = pyNorm(q).toLowerCase();
  const hits = ALL.filter(e => {
    if (e.c === q) return true;
    if (e.t === 'kan'){
      if ((e.o || []).some(r => r.indexOf(q) >= 0)) return true;
      if ((e.u || []).some(r => r.indexOf(q) >= 0)) return true;
    }
    if ((e.t === 'chn' || e.t === 'ext') && e.pyn){
      /* ピンインは音節で比べる（han が zhan に合わないようにする） */
      if (e.pyn.split(' ').some(s => s === qn || s.indexOf(qn) === 0)) return true;
    }
    /* ローマ字でもさがす（ハングル・バイバイン・世界の文字。2字以上で比べる） */
    if (e.r && typeof e.r === 'string' && qn.length >= 2 && e.r.toLowerCase().indexOf(qn) >= 0) return true;
    if (e.n && (e.n.indexOf(q) >= 0 || e.n.toLowerCase().indexOf(qn) >= 0)) return true;
    if (e.sc && e.sc.indexOf(q) >= 0) return true;
    return false;
  });
  /* 並び替え：字そのもの→日本の漢字→中国の字（日本の漢字があるもの）→中国の字（その他）→それ以外 */
  const hitScore = (e) => {
    if (e.c === q) return 0;
    if (e.t === 'kan') return 1;
    if (e.t === 'chn' || e.t === 'ext') return (e.jp && e.jp.length) ? 2 : 3;
    return 4;
  };
  hits.sort((a, b) => hitScore(a) - hitScore(b));
  hits.splice(60);
  if (!hits.length){ el.innerHTML = '<div class="empty">見つかりませんでした</div>'; return; }
  const g = document.createElement('div');
  g.className = 'grid';
  hits.forEach(e => {
    const d = document.createElement('div');
    d.className = 'cell'; setCellText(d, e.c);
    d.addEventListener('click', () => openDetail(e.c));
    g.appendChild(d);
  });
  el.appendChild(g);
}
$('idxSearch').addEventListener('input', doIdxSearch);

/* ===== 付箋・履歴 ===== */
let _memoLoadFailed = false;
function renderMemo(){
  /* 付箋・履歴に、まだ読んでいない言語の字がある時は全部読んでから出す（1.11） */
  const memoPacks = neededPacksForChars(bookmarks.concat(history.map(h => h.c)))
    .filter(n => !isPackLoaded(n));
  if (memoPacks.length && !_memoLoadFailed){
    $('bookmarkList').innerHTML = '<div class="empty">データを読み込んでいます…</div>';
    $('historyList').innerHTML = '';
    ensurePacks(memoPacks).then(ok => {
      if (!ok) _memoLoadFailed = true;
      renderMemo();
    });
    return;
  }
  const bl = $('bookmarkList');
  bl.innerHTML = '';
  if (!bookmarks.length) bl.innerHTML = '<div class="empty">付箋はまだありません。詳細画面の「付箋にする」で保存できます。</div>';
  bookmarks.forEach(ch => {
    const e = BY_CHAR[ch];
    if (!e) return;
    const row = document.createElement('div');
    row.className = 'listRow';
    row.innerHTML = '<div class="ch' + (dispChar(ch) !== ch ? ' unicode' : '') + '">' + dispChar(ch) + '</div><div class="sub">' + (e.sc || TYPE_NAME[e.t]) +
      (e.t !== 'script' && e.n ? '　' + e.n : '') + '</div>';
    const x = document.createElement('button');
    x.className = 'x'; x.textContent = 'はずす';
    x.addEventListener('click', (ev) => { ev.stopPropagation(); toggleBookmark(ch); renderMemo(); });
    row.appendChild(x);
    row.addEventListener('click', () => openDetail(ch));
    bl.appendChild(row);
  });
  const hl = $('historyList');
  hl.innerHTML = '';
  if (!history.length) hl.innerHTML = '<div class="empty">履歴はまだありません。</div>';
  history.forEach(h => {
    const e = BY_CHAR[h.c];
    if (!e) return;
    const row = document.createElement('div');
    row.className = 'listRow';
    row.innerHTML = '<div class="ch' + (dispChar(h.c) !== h.c ? ' unicode' : '') + '">' + dispChar(h.c) + '</div><div class="sub">' + (e.sc || TYPE_NAME[e.t]) +
      (e.t !== 'script' && e.n ? '　' + e.n : '') + '<br>' + h.t + '</div>';
    row.addEventListener('click', () => openDetail(h.c));
    hl.appendChild(row);
  });
}
$('btnClearHist').addEventListener('click', () => {
  if (!confirm('履歴を全部消しますか？')) return;
  history = []; saveList(HI_KEY, history); renderMemo();
});

/* ===== 確認（クイズ） ===== */
/* 区分の一覧は quiz-categories.txt のとおり。1回10問 */
let quizTotal = 0, quizRight = 0, quizAnswer = null, quizQNum = 0;
let quizCat = null, quizType = 'onyomi', quizPool = [], quizWrong = [], quizCur = null;
let _quizCats = null;
/* 漢字を学年・画数・部首で分けておく（メニューを速く作るため） */
function quizGroups(){
  const g = {grade: {}, stroke: {}, rad: {}, chn: [], ext: [], daily: []};
  KANJI.forEach(e => {
    if (e.t === 'chn'){ if (e.py) g.chn.push(e); return; }
    if (e.t === 'ext'){ if (e.py) g.ext.push(e); return; }
    if (e.t !== 'kan' || !e.o || !e.o.length) return;
    (g.grade[e.g] = g.grade[e.g] || []).push(e);
    const s = e.s >= 31 ? 31 : e.s;
    (g.stroke[s] = g.stroke[s] || []).push(e);
    (g.rad[e.r] = g.rad[e.r] || []).push(e);
    if ([1, 2, 3, 4, 5, 6, 8].indexOf(e.g) >= 0) g.daily.push(e);
  });
  return g;
}
function quizCategories(){
  if (_quizCats) return _quizCats;
  const G = quizGroups();
  const cats = [];
  const gradeNames = {1: '小学1年', 2: '小学2年', 3: '小学3年', 4: '小学4年', 5: '小学5年', 6: '小学6年', 8: '中学・高校・一般', 9: '人名用漢字', 10: 'その他'};
  [1, 2, 3, 4, 5, 6, 8, 9, 10].forEach(g => {
    if (G.grade[g] && G.grade[g].length)
      cats.push({id: 'grade' + g, group: '学年別', name: gradeNames[g], pool: G.grade[g], kind: 'kan'});
  });
  for (let s = 1; s <= 30; s++){
    if (G.stroke[s] && G.stroke[s].length)
      cats.push({id: 'stroke' + s, group: '画数別', name: s + '画', pool: G.stroke[s], kind: 'kan'});
  }
  if (G.stroke[31] && G.stroke[31].length)
    cats.push({id: 'stroke31', group: '画数別', name: '31画以上', pool: G.stroke[31], kind: 'kan'});
  RADICALS.forEach(r => {
    if (G.rad[r.c] && G.rad[r.c].length)
      cats.push({id: 'rad' + r.n, group: '部首別', name: r.c + '（' + r.nm + '）', pool: G.rad[r.c], kind: 'kan'});
  });
  if (G.rad['魚'] && G.rad['魚'].length)
    cats.push({id: 'fish', group: 'なかま別', name: '魚の漢字', pool: G.rad['魚'], kind: 'kan'});
  const animals = ['犬', '鳥', '馬', '虫', '魚'].reduce((a, r) => a.concat(G.rad[r] || []), []);
  if (animals.length)
    cats.push({id: 'animals', group: 'なかま別', name: '動物の漢字', pool: animals, kind: 'kan'});
  const plants = ['艸', '木', '竹'].reduce((a, r) => a.concat(G.rad[r] || []), []);
  if (plants.length)
    cats.push({id: 'plants', group: 'なかま別', name: '植物の漢字', pool: plants, kind: 'kan'});
  if (G.daily.length)
    cats.push({id: 'daily', group: 'なかま別', name: '日常漢字', pool: G.daily, kind: 'kan'});
  /* 中国語・拡張はまだ読んでいない時は、件数だけの仮の項目を出す。
     選んだ時にデータを読み込んで作り直す（1.11） */
  if (G.chn.length || !isPackLoaded('chn'))
    cats.push({id: 'chn', group: '中国語', name: '中国語の漢字',
      pool: G.chn.length ? G.chn : {length: DATA_META.quizChn}, kind: 'chn'});
  if (G.ext.length || !isPackLoaded('chn'))
    cats.push({id: 'ext', group: '中国語', name: '拡張の漢字',
      pool: G.ext.length ? G.ext : {length: DATA_META.quizExt}, kind: 'chn'});
  /* 漢字検別（10級〜5級は学年と同じ、2級は常用漢字、4級・3級・準2級・準1級・1級はリスト） */
  const kk = QUIZ.kanken || {};
  const kkNames = {'10': '漢字検 10級', '9': '漢字検 9級', '8': '漢字検 8級', '7': '漢字検 7級', '6': '漢字検 6級', '5': '漢字検 5級', '4': '漢字検 4級', '3': '漢字検 3級', 'jun2': '漢字検 準2級', '2': '漢字検 2級', 'jun1': '漢字検 準1級', '1': '漢字検 1級'};
  const kkGrade = {'10': 1, '9': 2, '8': 3, '7': 4, '6': 5, '5': 6};
  Object.keys(kkNames).forEach(k => {
    let list = [];
    if (kkGrade[k]) list = G.grade[kkGrade[k]] || [];
    else if (k === '2') list = G.daily;
    else if (kk[k] && kk[k].length){
      const set = {};
      kk[k].forEach(c => { set[c] = true; });
      list = KANJI.filter(e => e.t === 'kan' && set[e.c] && e.o && e.o.length);
    }
    if (list.length)
      cats.push({id: 'kk' + k, group: '漢字検別', name: kkNames[k], pool: list, kind: 'kan'});
  });
  const yj = QUIZ.yojijukugo || [];
  if (yj.length)
    cats.push({id: 'yojijukugo', group: '四文字熟語', name: '四文字熟語', pool: yj, kind: 'yojijukugo'});
  const cur = QUIZ.curated || {};
  const curNames = {embarrassing: '知らないと恥ずかしい漢字', showoff: '少し自慢できる漢字', flowers: '花の漢字', fun: '面白い漢字', colors: '色の漢字', numbers: '数字の漢字', body: '体の漢字'};
  Object.keys(curNames).forEach(k => {
    const arr = cur[k] || [];
    if (!arr.length) return;
    const set = {};
    arr.forEach(c => { set[c] = true; });
    const list = KANJI.filter(e => e.t === 'kan' && set[e.c] && e.o && e.o.length);
    if (list.length)
      cats.push({id: 'cur_' + k, group: 'リスト', name: curNames[k], pool: list, kind: 'kan'});
  });
  _quizCats = cats;
  return cats;
}
function renderQuizMenu(){
  const el = $('quizCats');
  if (el.dataset.done) return;
  el.dataset.done = '1';
  const cats = quizCategories();
  /* グループは8つ。区分のプルダウンはこの順番で並べる（上から：学年別→漢字検定別→四文字熟語→なかま別→リスト→画数別→部首別→中国語） */
  const groupOrder = ['学年別', '漢字検別', '四文字熟語', 'なかま別', 'リスト', '画数別', '部首別', '中国語'];
  /* 表示名の対応表。「漢字検別」はプルダウンでは「漢字検定別」と表示する（quizCategories() の中の group は「漢字検別」のまま） */
  const groupLabel = {'学年別': '学年別', '漢字検別': '漢字検定別', '四文字熟語': '四文字熟語', 'なかま別': 'なかま別', 'リスト': 'リスト', '画数別': '画数別', '部首別': '部首別', '中国語': '中国語'};
  const groups = [];
  groupOrder.forEach(g => { if (cats.some(c => c.group === g) && groups.indexOf(g) < 0) groups.push(g); });
  /* 念のため：groupOrder に無いグループがあっても落とさない */
  cats.forEach(c => { if (groups.indexOf(c.group) < 0) groups.push(c.group); });
  /* 「区分」のプルダウン */
  const labG = document.createElement('label');
  labG.className = 'quizLabel';
  labG.textContent = '区分';
  labG.htmlFor = 'quizGroupSel';
  el.appendChild(labG);
  const selG = document.createElement('select');
  selG.id = 'quizGroupSel';
  groups.forEach(g => {
    const o = document.createElement('option');
    o.value = g; /* value は中の名前のまま（「漢字検別」）。表示だけ groupLabel で変える */
    o.textContent = groupLabel[g] || g;
    selG.appendChild(o);
  });
  el.appendChild(selG);
  /* 「項目」のプルダウン。名前と字数を出す（部首は「山（やま）（203）」の形） */
  const labI = document.createElement('label');
  labI.className = 'quizLabel';
  labI.textContent = '項目';
  labI.htmlFor = 'quizItemSel';
  el.appendChild(labI);
  const selI = document.createElement('select');
  selI.id = 'quizItemSel';
  el.appendChild(selI);
  /* はじめるボタンは、項目が選ばれている時だけ押せる */
  function updateStartBtn(){
    const b = $('btnStartQuiz');
    b.disabled = !(quizCat && selI.options.length && selI.value);
  }
  function fillItems(group){
    selI.innerHTML = '';
    cats.forEach(cat => {
      if (cat.group !== group) return;
      const o = document.createElement('option');
      o.value = cat.id;
      o.textContent = cat.name + '（' + cat.pool.length + '）';
      selI.appendChild(o);
    });
    if (selI.options.length){
      selI.value = selI.options[0].value;
      quizCat = cats.find(c => c.id === selI.value) || cats[0];
      renderQuizTypes();
    }
    updateStartBtn();
  }
  selG.addEventListener('change', () => {
    fillItems(selG.value);
    if (selG.value === '中国語' && !isPackLoaded('chn')){
      const itemId = selI.value;
      ensurePacks(['chn']).then(ok => { if (ok) rebuildQuizMenu('中国語', itemId); });
    }
  });
  selI.addEventListener('change', () => {
    quizCat = cats.find(c => c.id === selI.value) || quizCat;
    renderQuizTypes();
    updateStartBtn();
  });
  /* 最初は一番目のグループ・一番目の区分（今までと同じ） */
  if (cats.length && !quizCat) quizCat = cats[0];
  if (groups.length){
    selG.value = quizCat ? quizCat.group : groups[0];
    fillItems(selG.value);
  }
  updateStartBtn();
}
function renderQuizTypes(){
  const el = $('quizTypes');
  el.innerHTML = '';
  if (!quizCat) return;
  let types;
  if (quizCat.kind === 'yojijukugo') types = [['reading', '読み方'], ['meaning', '意味']];
  else if (quizCat.kind === 'chn') types = [['pinyin', 'ピンイン'], ['meaning', '意味']];
  else types = [['onyomi', '音読み'], ['kunyomi', '訓読み'], ['meaning', '意味'], ['strokes', '画数']];
  const vals = types.map(t => t[0]);
  if (vals.indexOf(quizType) < 0) quizType = vals[0];
  types.forEach(([v, nm]) => {
    const c = document.createElement('span');
    c.className = 'chip' + (quizType === v ? ' on' : '');
    c.textContent = nm;
    c.addEventListener('click', () => { quizType = v; renderQuizTypes(); });
    el.appendChild(c);
  });
}
function quizPick(){
  for (let t = 0; t < 40; t++){
    const e = quizPool[Math.floor(Math.random() * quizPool.length)];
    if (quizCat.kind === 'kan'){
      if (quizType === 'kunyomi' && !(e.u && e.u.length)) continue;
      if (quizType === 'meaning' && !(e.x && e.x.length)) continue;
    }
    if (quizCat.kind === 'chn' && quizType === 'meaning' && !e.d) continue;
    return e;
  }
  return quizPool[0];
}
function quizChoices(getVal){
  const choices = [quizAnswer];
  let guard = 0;
  while (choices.length < 4 && guard++ < 300){
    const r = quizPool[Math.floor(Math.random() * quizPool.length)];
    const v = getVal(r);
    if (v && choices.indexOf(v) < 0) choices.push(v);
  }
  while (choices.length < 4) choices.push('—');
  choices.sort(() => Math.random() - 0.5);
  return choices;
}
function quizRenderChoices(choices, qLabel){
  const box = $('quizBtns');
  box.innerHTML = '';
  choices.forEach(c => {
    const b = document.createElement('button');
    b.textContent = c;
    b.addEventListener('click', () => {
      quizTotal++;
      const ok = c === quizAnswer;
      if (ok){
        quizRight++; b.classList.add('ok');
        $('quizMsg').textContent = 'せいかい！ ' + qLabel + '＝' + quizAnswer;
      } else {
        b.classList.add('ng');
        $('quizMsg').textContent = 'ざんねん。正解は「' + quizAnswer + '」でした。';
        if (quizCur && quizCur.c) quizWrong.push(quizCur.c);
      }
      box.querySelectorAll('button').forEach(x => { x.disabled = true; if (x.textContent === quizAnswer) x.classList.add('ok'); });
      $('quizScore').textContent = quizRight + '問正解 / ' + quizTotal + '問（' + quizQNum + '問目 / 10問）';
      $('btnNextQuiz').disabled = false;
    });
    box.appendChild(b);
  });
}
function quizShow(e){
  let choices;
  if (quizCat.kind === 'yojijukugo'){
    $('quizQ').textContent = e.y;
    $('quizQ').style.fontSize = '56px';
    if (quizType === 'reading'){
      quizAnswer = e.r;
      $('quizMsg').textContent = 'この四字熟語の読み方はどれ？';
      choices = quizChoices(r => r.r);
    } else {
      quizAnswer = e.d;
      $('quizMsg').textContent = 'この四字熟語の意味はどれ？';
      choices = quizChoices(r => r.d);
    }
    quizRenderChoices(choices, e.y);
    return;
  }
  $('quizQ').textContent = e.c;
  $('quizQ').style.fontSize = '';
  if (quizCat.kind === 'chn'){
    if (quizType === 'meaning'){
      quizAnswer = e.d;
      $('quizMsg').textContent = 'この字の意味はどれ？';
      choices = quizChoices(r => r.d);
    } else {
      quizAnswer = e.py;
      $('quizMsg').textContent = 'この字のピンインはどれ？';
      choices = quizChoices(r => r.py);
    }
  } else if (quizType === 'onyomi'){
    quizAnswer = e.o[0];
    $('quizMsg').textContent = 'この漢字の音読みはどれ？';
    choices = quizChoices(r => (r.o && r.o.length) ? r.o[0] : null);
  } else if (quizType === 'kunyomi'){
    quizAnswer = e.u[0];
    $('quizMsg').textContent = 'この漢字の訓読みはどれ？';
    choices = quizChoices(r => (r.u && r.u.length) ? r.u[0] : null);
  } else if (quizType === 'strokes'){
    quizAnswer = String(e.s);
    $('quizMsg').textContent = 'この漢字の画数はどれ？';
    const s = e.s;
    const cs = [String(s)];
    [s - 1, s + 1, s + 2, s - 2].forEach(v => { if (v >= 1 && cs.indexOf(String(v)) < 0) cs.push(String(v)); });
    while (cs.length < 4) cs.push(String(s + cs.length));
    cs.sort(() => Math.random() - 0.5);
    choices = cs.slice(0, 4);
  } else {
    quizAnswer = e.x[0][0];
    $('quizMsg').textContent = 'この漢字を使った言葉はどれ？';
    choices = quizChoices(r => (r.x && r.x.length) ? r.x[0][0] : null);
  }
  quizRenderChoices(choices, e.c);
}
function nextQuiz(){
  if (quizQNum >= 10){
    $('quizQ').textContent = 'おわり！';
    $('quizMsg').textContent = quizRight + '問正解 / 10問でした。';
    $('quizBtns').innerHTML = '';
    const w = $('quizWrong');
    if (quizWrong.length){
      w.innerHTML = '<h3>まちがえた字（タップで詳細を見る）</h3>';
      quizWrong.forEach(c => {
        const b = document.createElement('button');
        b.textContent = c + ' 詳細を見る';
        b.addEventListener('click', () => openDetail(c));
        w.appendChild(b);
      });
    } else {
      w.innerHTML = '<h3>全問正解！すごい！</h3>';
    }
    $('btnNextQuiz').style.display = 'none';
    return;
  }
  quizQNum++;
  quizCur = quizPick();
  $('btnNextQuiz').disabled = true;
  quizShow(quizCur);
}
$('btnNextQuiz').addEventListener('click', nextQuiz);
/* 中国語データを読んだ後に、クイズの区分を作り直す（1.11） */
function rebuildQuizMenu(group, itemId){
  _quizCats = null;
  const el = $('quizCats');
  el.innerHTML = '';
  delete el.dataset.done;
  renderQuizMenu();
  const selG = $('quizGroupSel'), selI = $('quizItemSel');
  if (group && selG){
    selG.value = group;
    selG.dispatchEvent(new Event('change'));
    if (itemId && selI){
      selI.value = itemId;
      selI.dispatchEvent(new Event('change'));
    }
  }
}
$('btnStartQuiz').addEventListener('click', () => {
  if (!quizCat) return;
  if (quizCat.kind === 'chn' && !isPackLoaded('chn')){
    const itemId = quizCat.id;
    ensurePacks(['chn']).then(ok => {
      if (!ok) return;
      rebuildQuizMenu('中国語', itemId);
      $('btnStartQuiz').click();
    });
    return;
  }
  quizPool = quizCat.pool;
  quizTotal = 0; quizRight = 0; quizQNum = 0; quizWrong = [];
  $('quizMenu').style.display = 'none';
  $('quizPlay').style.display = 'block';
  $('btnNextQuiz').style.display = '';
  $('quizWrong').innerHTML = '';
  $('quizScore').textContent = '0問正解 / 0問';
  nextQuiz();
});
$('btnQuitQuiz').addEventListener('click', () => {
  $('quizMenu').style.display = 'block';
  $('quizPlay').style.display = 'none';
});

/* ===== 設定 ===== */
function applySettings(){
  $('setFontSize').value = SET.fontSize;
  $('setSpeed').value = SET.speed;
  $('setGuide').value = SET.guide;
  $('setStep').value = SET.step;
}
$('setFontSize').addEventListener('change', (e) => { SET.fontSize = e.target.value; saveSet(); });
$('setSpeed').addEventListener('change', (e) => { SET.speed = e.target.value; saveSet(); });
$('setGuide').addEventListener('change', (e) => { SET.guide = e.target.value; saveSet(); });
$('setStep').addEventListener('change', (e) => { SET.step = e.target.value; saveSet(); });
$('btnClearBm').addEventListener('click', () => {
  if (!confirm('付箋を全部はずしますか？')) return;
  bookmarks = []; saveList(BM_KEY, bookmarks); alert('付箋を全部はずしました');
});

/* ===== 画像から文字を拾う ===== */
let imgEl = null, imgScale = 1, imgOffX = 0, imgOffY = 0, corners = [];
let ocrReady = false, ocrTried = false;

/* Tesseract.js をCDNから読み込む（オンラインの時だけ） */
function loadTesseract(){
  if (ocrTried) return;
  ocrTried = true;
  const s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
  s.onload = () => { ocrReady = true; $('ocrStatus').innerHTML = ''; };
  s.onerror = () => { ocrReady = false; showOfflineTrace(); };
  document.head.appendChild(s);
}
function showOfflineTrace(){
  $('ocrStatus').innerHTML = '<div class="notice">OCRはオンラインの時だけ使えます。画像の上の文字を指でなぞって調べることもできます。</div>';
  if (imgEl) setupTrace();
}

function drawImgCanvas(){
  const cv = $('imgCv'), ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.fillStyle = '#eee'; ctx.fillRect(0, 0, cv.width, cv.height);
  if (!imgEl){
    ctx.fillStyle = '#999'; ctx.font = '22px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('画像がありません', cv.width/2, cv.height/2);
    return;
  }
  const sc = Math.min(cv.width / imgEl.width, cv.height / imgEl.height);
  imgScale = sc;
  imgOffX = (cv.width - imgEl.width * sc) / 2;
  imgOffY = (cv.height - imgEl.height * sc) / 2;
  ctx.drawImage(imgEl, imgOffX, imgOffY, imgEl.width * sc, imgEl.height * sc);
  /* 4つの角のしるし */
  corners.forEach((p, i) => {
    const x = imgOffX + p[0] * sc, y = imgOffY + p[1] * sc;
    ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2);
    ctx.fillStyle = '#d33'; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), x, y);
  });
  if (corners.length >= 2){
    ctx.beginPath();
    for (let i = 0; i < corners.length; i++){
      const p = corners[i], x = imgOffX + p[0] * sc, y = imgOffY + p[1] * sc;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    if (corners.length === 4) ctx.closePath();
    ctx.strokeStyle = '#d33'; ctx.lineWidth = 3; ctx.stroke();
  }
  $('cornerHint').textContent = corners.length < 4 ?
    '角をタップしてください（' + corners.length + '/4）。順番はどこからでも大丈夫です。' :
    '4つの角が決まりました。「正面に直す」を押してください。';
  $('btnCorrect').disabled = corners.length !== 4;
}
function loadImageFile(file){
  if (!file || file.type.indexOf('image/') !== 0) return;
  const url = URL.createObjectURL(file);
  const im = new Image();
  im.onload = () => {
    imgEl = im; corners = [];
    $('corrCv').style.display = 'none';
    $('ocrResult').innerHTML = ''; $('ocrStatus').innerHTML = '';
    $('btnOcr').disabled = false;
    drawImgCanvas();
    loadTesseract();
    if (!ocrReady) showOfflineTrace();
  };
  im.src = url;
}
$('imgFile').addEventListener('change', (e) => loadImageFile(e.target.files[0]));
document.addEventListener('paste', (e) => {
  if (!$('view-image').classList.contains('on')) return;
  const items = (e.clipboardData || window.clipboardData).items;
  for (const it of items){
    if (it.type.indexOf('image/') === 0){ loadImageFile(it.getAsFile()); e.preventDefault(); return; }
  }
});
$('btnPasteHint').addEventListener('click', () => alert('画像をコピーして、ここで Ctrl+V（貼り付け）を押してください。'));
$('imgCv').addEventListener('pointerdown', (e) => {
  if (!imgEl) return;
  const r = $('imgCv').getBoundingClientRect();
  const cx = (e.clientX - r.left) * $('imgCv').width / r.width;
  const cy = (e.clientY - r.top) * $('imgCv').height / r.height;
  const ix = (cx - imgOffX) / imgScale, iy = (cy - imgOffY) / imgScale;
  if (ix < 0 || iy < 0 || ix > imgEl.width || iy > imgEl.height) return;
  if (corners.length >= 4) corners = [];
  corners.push([ix, iy]);
  drawImgCanvas();
});
$('btnImgClear').addEventListener('click', () => {
  imgEl = null; corners = [];
  $('corrCv').style.display = 'none'; $('ocrResult').innerHTML = '';
  $('traceWrap').style.display = 'none'; $('ocrStatus').innerHTML = '';
  $('btnCorrect').disabled = true; $('btnOcr').disabled = true;
  drawImgCanvas();
});

/* 3x3 行列の逆行列 */
function inv3(m){
  const a=m[0][0], b=m[0][1], c=m[0][2], d=m[1][0], e=m[1][1], f=m[1][2], g=m[2][0], h=m[2][1], i=m[2][2];
  const A=e*i-f*h, B=-(d*i-f*g), C=d*h-e*g;
  const det=a*A+b*B+c*C;
  if (Math.abs(det) < 1e-9) return null;
  return [[A/det, -(b*i-c*h)/det, (b*f-c*e)/det],
          [B/det, (a*i-c*g)/det, -(a*f-c*d)/det],
          [C/det, -(a*h-b*g)/det, (a*e-b*d)/det]];
}
/* 4点からホモグラフィ（元→先）を求める */
function homography(src, dst){
  /* src,dst は各4点 [x,y]。dst は長方形の4隅 */
  const A = [], B = [];
  for (let k = 0; k < 4; k++){
    const x = src[k][0], y = src[k][1], X = dst[k][0], Y = dst[k][1];
    A.push([x, y, 1, 0, 0, 0, -X*x, -X*y]); B.push(X);
    A.push([0, 0, 0, x, y, 1, -Y*x, -Y*y]); B.push(Y);
  }
  /* ガウス消去で8元連立を解く */
  const n = 8;
  for (let col = 0; col < n; col++){
    let piv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
    const t = A[col]; A[col] = A[piv]; A[piv] = t;
    const tb = B[col]; B[col] = B[piv]; B[piv] = tb;
    for (let r = col + 1; r < n; r++){
      const f = A[r][col] / A[col][col];
      for (let c2 = col; c2 < n; c2++) A[r][c2] -= f * A[col][c2];
      B[r] -= f * B[col];
    }
  }
  const h = new Array(n);
  for (let r = n - 1; r >= 0; r--){
    let s = B[r];
    for (let c2 = r + 1; c2 < n; c2++) s -= A[r][c2] * h[c2];
    h[r] = s / A[r][r];
  }
  return [[h[0], h[1], h[2]], [h[3], h[4], h[5]], [h[6], h[7], 1]];
}
function applyH(H, x, y){
  const w = H[2][0]*x + H[2][1]*y + H[2][2];
  return [(H[0][0]*x + H[0][1]*y + H[0][2]) / w, (H[1][0]*x + H[1][1]*y + H[1][2]) / w];
}
/* 三角形1つをアフィン変換で描く */
function drawTri(ctx, img, s0, s1, s2, d0, d1, d2){
  const S = [[s0[0], s1[0], s2[0]], [s0[1], s1[1], s2[1]], [1, 1, 1]];
  const D = [[d0[0], d1[0], d2[0]], [d0[1], d1[1], d2[1]], [1, 1, 1]];
  const Si = inv3(S);
  if (!Si) return;
  const M = [[0,0,0],[0,0,0],[0,0,0]];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++)
    for (let k = 0; k < 3; k++) M[r][c] += D[r][k] * Si[k][c];
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(d0[0], d0[1]); ctx.lineTo(d1[0], d1[1]); ctx.lineTo(d2[0], d2[1]);
  ctx.closePath(); ctx.clip();
  ctx.setTransform(M[0][0], M[1][0], M[0][1], M[1][1], M[0][2], M[1][2]);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}
/* 透視補正：4点を長方形に直す */
function correctPerspective(){
  if (!imgEl || corners.length !== 4) return null;
  /* 角を左上・右上・右下・左下に並べかえる */
  const pts = corners.slice();
  const sum = p => p[0] + p[1], dif = p => p[0] - p[1];
  const tl = pts.reduce((a, b) => sum(a) < sum(b) ? a : b);
  const br = pts.reduce((a, b) => sum(a) > sum(b) ? a : b);
  const tr = pts.reduce((a, b) => dif(a) > dif(b) ? a : b);
  const bl = pts.reduce((a, b) => dif(a) < dif(b) ? a : b);
  const src = [tl, tr, br, bl];
  const topW = Math.hypot(tr[0]-tl[0], tr[1]-tl[1]);
  const botW = Math.hypot(br[0]-bl[0], br[1]-bl[1]);
  const leftH = Math.hypot(bl[0]-tl[0], bl[1]-tl[1]);
  const rightH = Math.hypot(br[0]-tr[0], br[1]-tr[1]);
  let W = Math.round(Math.max(topW, botW)), H = Math.round(Math.max(leftH, rightH));
  if (W > 560){ H = Math.round(H * 560 / W); W = 560; }
  if (H > 560){ W = Math.round(W * 560 / H); H = 560; }
  const dst = [[0,0], [W,0], [W,H], [0,H]];
  const Hm = homography(src, dst);
  const Hi = inv3(Hm);
  const cv = $('corrCv');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
  const N = 24, Mrow = 24;
  for (let j = 0; j < Mrow; j++){
    for (let i = 0; i < N; i++){
      const x0 = W * i / N, x1 = W * (i+1) / N;
      const y0 = H * j / Mrow, y1 = H * (j+1) / Mrow;
      const s00 = applyH(Hi, x0, y0), s10 = applyH(Hi, x1, y0);
      const s01 = applyH(Hi, x0, y1), s11 = applyH(Hi, x1, y1);
      drawTri(ctx, imgEl, s00, s10, s11, [x0,y0], [x1,y0], [x1,y1]);
      drawTri(ctx, imgEl, s00, s11, s01, [x0,y0], [x1,y1], [x0,y1]);
    }
  }
  cv.style.display = 'block';
  return cv;
}
$('btnCorrect').addEventListener('click', () => {
  const cv = correctPerspective();
  if (cv){
    $('ocrStatus').innerHTML = '<div class="notice">正面からの見た目に直しました。よければ「文字を読み取る」を押してください。</div>';
    $('btnOcr').disabled = false;
  }
});

/* OCR */
$('btnOcr').addEventListener('click', async () => {
  if (!ocrReady){
    showOfflineTrace();
    return;
  }
  const src = $('corrCv').style.display === 'block' ? $('corrCv') : $('imgCv');
  $('ocrStatus').innerHTML = '<div class="notice">文字を読み取っています。少しお待ちください。</div>';
  $('ocrResult').innerHTML = '';
  try {
    const worker = await Tesseract.createWorker('jpn+eng+por+spa+ell+rus');
    const ret = await worker.recognize(src);
    await worker.terminate();
    showOcrResult(ret.data);
  } catch (e){
    showOfflineTrace();
  }
});
function showOcrResult(data){
  const words = (data.words || []).filter(w => w.text && w.text.trim());
  if (!words.length){
    $('ocrStatus').innerHTML = '<div class="notice">文字が見つかりませんでした。画像を明るくしたり、近くで撮り直してみてください。</div>';
    return;
  }
  $('ocrStatus').innerHTML = '<div class="notice">' + words.length + '個のことばを読み取りました。文字をタップすると詳しい画面が出ます。</div>';
  const box = $('ocrResult');
  box.innerHTML = '';
  words.forEach(w => {
    const line = document.createElement('div');
    line.style.margin = '6px 0';
    Array.from(w.text).forEach(ch => {
      const s = document.createElement('span');
      s.className = 'ocrChar'; s.textContent = ch;
      s.addEventListener('click', () => openDetail(ch));
      line.appendChild(s);
    });
    box.appendChild(line);
  });
}

/* オフラインの時のなぞり書き */
let traceDrawer = null;
function setupTrace(){
  const wrap = $('traceWrap');
  wrap.style.display = 'block';
  const cv = $('traceCv'), ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, cv.width, cv.height);
  if (imgEl){
    const sc = Math.min(cv.width / imgEl.width, cv.height / imgEl.height);
    const ox = (cv.width - imgEl.width * sc) / 2, oy = (cv.height - imgEl.height * sc) / 2;
    ctx.globalAlpha = 0.25;
    ctx.drawImage(imgEl, ox, oy, imgEl.width * sc, imgEl.height * sc);
    ctx.globalAlpha = 1;
  }
  if (!traceDrawer){
    traceDrawer = makeDrawer(cv, (strokes) => {
      const box = $('traceCand');
      box.innerHTML = '';
      if (!strokes.length) return;
      const packs = drawLangPacks();
      if (packs.some(n => !isPackLoaded(n))){
        ensurePacks(packs).then(ok => {
          if (ok && traceDrawer && traceDrawer.strokes.length){
            box.innerHTML = '';
            recognize(traceDrawer.strokes).forEach(ch => {
              const b = document.createElement('div');
              const dc = dispChar(ch);
              b.className = 'cand' + (dc !== ch ? ' unicode' : ''); b.textContent = dc;
              b.addEventListener('click', () => openDetail(ch));
              box.appendChild(b);
            });
          }
        });
        return;
      }
      recognize(strokes).forEach(ch => {
        const b = document.createElement('div');
        const dc = dispChar(ch);
    b.className = 'cand' + (dc !== ch ? ' unicode' : ''); b.textContent = dc;
        b.addEventListener('click', () => openDetail(ch));
        box.appendChild(b);
      });
    });
  } else {
    traceDrawer.clear();
    $('traceCand').innerHTML = '';
  }
}
$('btnTraceClear').addEventListener('click', () => {
  if (traceDrawer){ traceDrawer.clear(); $('traceCand').innerHTML = ''; }
});

/* ===== 初期化 ===== */
applySettings();
drawImgCanvas();
/* 索引・付箋・クイズは、タブを開いた時に描く（起動を速くするため。1.11）。
   タブ切り替えのところで renderIndex / renderMemo / renderQuizMenu を呼んでいる */
