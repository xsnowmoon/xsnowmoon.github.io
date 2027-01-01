/* ============================================================
   SELENE 2D CAD マイ部品（ユーザー登録部品）Ver.20261205.2.32
   ------------------------------------------------------------
   ・図面上で選択した図形群を、名前を付けて「マイ部品」として
     登録できるようにする追加モジュール。
   ・保存先は localStorage の専用キー selene_2d_myparts_v1。
     図面データ（selene_2d_complete_v2）とは混ぜないので、
     どの図面を開いても同じマイ部品が使える。
   ・登録時の原点は、選択図形のバウンディングボックス左下
     （最小X・最小Y）。部品は原点からの相対座標で保存する。
   ・配置は既存の図形ライブラリと同じ仕組みに乗る：
     CADLibrary.PARTS へ build() 付きで登録し、
     window.__libArm → handlePointInput → transformEntities
     で通常図形として展開される（部品参照にはならない）。
   ============================================================ */
window.CADMyParts = (() => {
  const KEY = 'selene_2d_myparts_v1';
  let parts = [];        // { id, name, entities:[原点基準の相対座標], w, h }
  let storageOK = null;  // null=未確認 / true / false

  /* ---------- 小物 ---------- */
  function deepCopy(o) { return JSON.parse(JSON.stringify(o)); }
  function newId() {
    return 'my_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 6);
  }
  function isValidPart(p) {
    return !!p && typeof p.name === 'string' && p.name.length > 0 &&
      Array.isArray(p.entities) && p.entities.length > 0;
  }

  /* ---------- localStorage ---------- */
  function probeStorage() {
    if (storageOK !== null) return storageOK;
    try {
      const k = KEY + '__probe';
      localStorage.setItem(k, '1');
      localStorage.removeItem(k);
      storageOK = true;
    } catch (e) {
      storageOK = false;
    }
    return storageOK;
  }

  function save() {
    if (!probeStorage()) return false;
    try {
      localStorage.setItem(KEY, JSON.stringify(parts));
      return true;
    } catch (e) {
      return false;
    }
  }

  function load() {
    parts = [];
    if (!probeStorage()) return parts;
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return parts;
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        arr.forEach(p => {
          if (isValidPart(p)) {
            parts.push({
              id: typeof p.id === 'string' && p.id ? p.id : newId(),
              name: String(p.name),
              entities: deepCopy(p.entities),
              w: p.w, h: p.h
            });
          }
        });
      }
    } catch (e) {
      /* 壊れた保存データは無視して空から始める */
      parts = [];
    }
    return parts;
  }

  /* ---------- 部品データの作成（原点＝bbox左下） ---------- */
  function makePartData(name, entities) {
    const b = window.CADGeom.getDrawingBounds(entities);
    const rel = window.CADLibrary.transformEntities(deepCopy(entities), -b.minX, -b.minY, 1, 0);
    rel.forEach(e => { delete e.id; });
    return {
      id: newId(),
      name: name,
      entities: rel,
      w: Math.round((b.maxX - b.minX) * 100) / 100,
      h: Math.round((b.maxY - b.minY) * 100) / 100
    };
  }

  /* ---------- CADLibrary.PARTS への登録／解除 ---------- */
  function registerIntoLibrary(part) {
    if (!window.CADLibrary || !Array.isArray(window.CADLibrary.PARTS)) return;
    const entry = {
      id: part.id, cat: 'マイ部品', name: part.name, myPart: true,
      build: () => deepCopy(part.entities)
    };
    const ix = window.CADLibrary.PARTS.findIndex(p => p.id === part.id);
    if (ix >= 0) window.CADLibrary.PARTS[ix] = entry;
    else window.CADLibrary.PARTS.push(entry);
  }
  function unregisterFromLibrary(id) {
    if (!window.CADLibrary || !Array.isArray(window.CADLibrary.PARTS)) return;
    const ix = window.CADLibrary.PARTS.findIndex(p => p.id === id);
    if (ix >= 0) window.CADLibrary.PARTS.splice(ix, 1);
  }

  /* ---------- 追加・削除・入出力（UI非依存の中核） ---------- */
  function addPart(name, entities) {
    const data = makePartData(name, entities);
    const same = parts.findIndex(p => p.name === name);
    if (same >= 0) {
      data.id = parts[same].id;   // 同名は上書き（IDは引き継ぐ）
      parts[same] = data;
    } else {
      parts.push(data);
    }
    registerIntoLibrary(data);
    const saved = save();
    return { part: data, saved: saved, overwritten: same >= 0 };
  }

  function removePart(id) {
    const ix = parts.findIndex(p => p.id === id);
    if (ix < 0) return false;
    parts.splice(ix, 1);
    unregisterFromLibrary(id);
    save();
    return true;
  }

  function findByName(name) { return parts.find(p => p.name === name) || null; }
  function list() { return parts.slice(); }

  function exportJSON() {
    return JSON.stringify({
      app: 'SELENE 2D CAD', kind: 'myparts', version: 1,
      parts: parts.map(p => ({ name: p.name, entities: p.entities, w: p.w, h: p.h }))
    }, null, 2);
  }

  function importJSON(text) {
    let obj;
    try { obj = JSON.parse(text); } catch (e) { return { ok: false, error: 'JSONとして読み取れませんでした' }; }
    const arr = Array.isArray(obj) ? obj : (obj && Array.isArray(obj.parts) ? obj.parts : null);
    if (!arr) return { ok: false, error: 'マイ部品のデータ形式ではありませんでした' };
    let count = 0;
    arr.forEach(p => {
      if (!isValidPart(p)) return;
      const np = {
        id: newId(), name: String(p.name),
        entities: deepCopy(p.entities), w: p.w, h: p.h
      };
      parts.push(np);
      registerIntoLibrary(np);
      count++;
    });
    if (count > 0) save();
    return { ok: count > 0, count: count, error: count > 0 ? null : '取り込める部品がありませんでした' };
  }

  /* ============================================================
     以下 UI（ブラウザ環境でのみ動く）
     ============================================================ */
  function toast(msg) {
    const el = document.getElementById('toastBanner');
    if (!el) return;
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(() => { el.style.display = 'none'; }, 2400);
  }

  function setStatus(msg) {
    const st = document.getElementById('nx2-lib-status');
    if (st) st.textContent = msg;
  }

  function clearPrimaryInPanel() {
    document.querySelectorAll('#nx2-lib-panel button').forEach(b => b.classList.remove('primary'));
  }

  function armMyPart(part, btn) {
    clearPrimaryInPanel();
    if (btn) btn.classList.add('primary');
    window.__libArm = { partId: part.id, mode: 'one', pending: null };
    setStatus(`配置中：「${part.name}」キャンバスをクリックして配置（連続配置できます）。Escで解除します。`);
    toast(`「${part.name}」を配置します。キャンバスをクリックしてください`);
  }

  function disarmIfArmed(id) {
    if (window.__libArm && window.__libArm.partId === id) {
      window.__libArm = null;
      setStatus('部品を選ぶと配置モードになります。');
    }
  }

  function renderUI() {
    const box = document.getElementById('nx2-myparts-box');
    if (!box) return;
    box.innerHTML = '';

    const det = document.createElement('details');
    det.style.cssText = 'margin-top:6px; border:1px solid rgba(52,211,153,.45); border-radius:6px; padding:4px 6px;';
    if (parts.length > 0) det.open = true;
    const sum = document.createElement('summary');
    sum.style.cssText = 'font-weight:bold; color:#6ee7b7; cursor:pointer;';
    sum.textContent = `マイ部品（${parts.length}種）`;
    det.appendChild(sum);

    const listBox = document.createElement('div');
    listBox.style.cssText = 'margin-top:4px;';
    if (parts.length === 0) {
      const note = document.createElement('div');
      note.textContent = 'まだ登録がありません。図形を選んで下の「選択図形を登録」を押すと、ここに自分専用の部品が並びます。';
      listBox.appendChild(note);
    }
    parts.forEach(part => {
      const row = document.createElement('span');
      row.style.cssText = 'display:inline-flex; align-items:center; margin:2px 2px 0 0;';
      const b = document.createElement('button');
      b.className = 'btn';
      b.textContent = part.name;
      b.title = 'クリックで配置モード';
      b.addEventListener('click', () => armMyPart(part, b));
      const del = document.createElement('button');
      del.className = 'btn';
      del.textContent = '✕';
      del.title = `「${part.name}」を削除`;
      del.style.cssText = 'margin-left:2px; padding-left:5px; padding-right:5px;';
      del.addEventListener('click', () => {
        if (!window.confirm(`マイ部品「${part.name}」を削除しますか？`)) return;
        disarmIfArmed(part.id);
        removePart(part.id);
        renderUI();
        toast(`「${part.name}」を削除しました`);
      });
      row.appendChild(b);
      row.appendChild(del);
      listBox.appendChild(row);
    });
    det.appendChild(listBox);

    const ctrl = document.createElement('div');
    ctrl.style.cssText = 'margin-top:6px; display:flex; gap:6px; flex-wrap:wrap;';
    const regBtn = document.createElement('button');
    regBtn.className = 'btn';
    regBtn.textContent = '＋ 選択図形を登録';
    regBtn.addEventListener('click', onRegisterClick);
    const expBtn = document.createElement('button');
    expBtn.className = 'btn';
    expBtn.textContent = '書き出し';
    expBtn.title = 'マイ部品をJSONファイルに保存します';
    expBtn.addEventListener('click', onExportClick);
    const impBtn = document.createElement('button');
    impBtn.className = 'btn';
    impBtn.textContent = '読み込み';
    impBtn.title = '書き出したJSONファイルからマイ部品を追加します';
    const fileIn = document.createElement('input');
    fileIn.type = 'file';
    fileIn.accept = '.json,application/json';
    fileIn.style.display = 'none';
    impBtn.addEventListener('click', () => fileIn.click());
    fileIn.addEventListener('change', () => {
      const f = fileIn.files && fileIn.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        const res = importJSON(String(reader.result || ''));
        if (res.ok) {
          renderUI();
          toast(`マイ部品を${res.count}件取り込みました`);
        } else {
          window.alert('読み込みに失敗しました：' + res.error);
        }
        fileIn.value = '';
      };
      reader.onerror = () => { window.alert('ファイルが読めませんでした'); fileIn.value = ''; };
      reader.readAsText(f);
    });
    ctrl.appendChild(regBtn);
    ctrl.appendChild(expBtn);
    ctrl.appendChild(impBtn);
    ctrl.appendChild(fileIn);
    det.appendChild(ctrl);

    if (!probeStorage()) {
      const warn = document.createElement('div');
      warn.style.cssText = 'margin-top:6px; color:#fca5a5;';
      warn.textContent = '注意：この環境ではブラウザの保存領域（localStorage）が使えないため、登録しても再読み込みで消えます。';
      det.appendChild(warn);
    }

    box.appendChild(det);
  }

  function onRegisterClick() {
    const st = window.CADState;
    if (!st || !st.selectedIds || st.selectedIds.size === 0) {
      toast('部品にしたい図形を先に選択してください');
      return;
    }
    const ents = (st.entities || []).filter(e => st.selectedIds.has(e.id));
    if (ents.length === 0) {
      toast('部品にしたい図形を先に選択してください');
      return;
    }
    if (!probeStorage()) {
      window.alert('この環境ではブラウザの保存領域（localStorage）が使えないため、マイ部品を登録できません。');
      return;
    }
    let defName = 'マイ部品' + (parts.length + 1);
    let n = parts.length + 1;
    while (findByName(defName)) { n++; defName = 'マイ部品' + n; }
    const name = window.prompt('マイ部品の名前を入力してください', defName);
    if (name === null) return;
    const nm = String(name).trim();
    if (!nm) { toast('名前が空のため登録しませんでした'); return; }
    if (findByName(nm)) {
      if (!window.confirm(`「${nm}」は既に登録されています。上書きしますか？`)) return;
    }
    const res = addPart(nm, ents);
    renderUI();
    if (!res.saved) {
      window.alert('登録はしましたが、保存に失敗しました。ブラウザの保存領域が使えない環境では、再読み込みで消えます。');
    } else {
      toast(`マイ部品「${nm}」を登録しました（図形${ents.length}件）`);
    }
    setStatus(`「${nm}」を登録しました。部品名ボタンを押すと配置できます。`);
  }

  function onExportClick() {
    if (parts.length === 0) { toast('書き出すマイ部品がありません'); return; }
    const blob = new Blob([exportJSON()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'selene-2d-myparts.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast(`マイ部品${parts.length}件を書き出しました`);
  }

  /* ---------- 初期化 ---------- */
  load();
  parts.forEach(registerIntoLibrary);
  if (typeof document !== 'undefined' && document.getElementById) {
    renderUI();
    /* 組み込み部品を選んだら、マイ部品側のハイライトを消す */
    const listEl = document.getElementById('nx2-lib-list');
    if (listEl) {
      listEl.addEventListener('click', () => {
        document.querySelectorAll('#nx2-myparts-box button').forEach(b => b.classList.remove('primary'));
      });
    }
    /* Escで配置解除されたら、マイ部品側のハイライトも消す */
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        document.querySelectorAll('#nx2-myparts-box button').forEach(b => b.classList.remove('primary'));
      }
    });
  }

  return {
    KEY, load, save, addPart, removePart, findByName, list,
    makePartData, exportJSON, importJSON, probeStorage, renderUI
  };
})();
