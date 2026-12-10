/* ===== APIカタログ（検索・接続テスト・サンプル挿入） =====
   APIの追加・削除は上の API_CATALOG 配列の行を編集するだけです。
   status: ok=検証OK / unverified=未確認 / cors=ブラウザ制限(CORS) /
           limited=利用制限あり / key=キー必要 / ended=提供終了 / na=ポータル型 */
const API_STATUS_LABEL = { ok: '検証OK', unverified: '未確認', cors: 'ブラウザ制限', limited: '利用制限あり', key: 'キー必要', ended: '提供終了', na: 'ポータル型' };
const API_STATUS_COLOR = { ok: 'var(--ok-bg)', unverified: 'var(--surface2)', cors: 'var(--warn-bg)', limited: 'var(--warn-bg)', key: 'var(--info-bg)', ended: 'var(--err-bg)', na: 'var(--surface2)' };
const apiSearchEl = document.getElementById('apiSearch');
const apiCategoryEl = document.getElementById('apiCategory');
const apiAuthEl = document.getElementById('apiAuth');
const apiStatusEl = document.getElementById('apiStatusFilter');
const apiCountEl = document.getElementById('apiCount');
const apiListEl = document.getElementById('apiList');
const apiTestEl = document.getElementById('apiTestResult');
// 役割：apiEsc の処理をまとめた関数です。引数と戻り値を確認すると、処理の流れを追いやすくなります。
function apiEsc(v) { return String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
(function initApiCategory() {
  const seen = [];
  API_CATALOG.forEach(x => { if (!seen.includes(x.category)) seen.push(x.category); });
  seen.forEach(c => { const o = document.createElement('option'); o.value = c; o.textContent = c; apiCategoryEl.appendChild(o); });
})();
// 役割：APIカタログの検索条件に合う項目を画面へ表示します。
function renderApiCatalog() {
  const q = apiSearchEl.value.trim().toLowerCase(), cat = apiCategoryEl.value, auth = apiAuthEl.value, st = apiStatusEl.value;
  const found = API_CATALOG.filter(x => (!cat || x.category === cat) && (!auth || x.auth === auth) && (!st || x.status === st) && (!q || [x.name, x.category, x.description, x.notes, x.url].join(' ').toLowerCase().includes(q)));
  apiCountEl.textContent = '登録API：' + API_CATALOG.length + '件 ／ 表示：' + found.length + '件（状態は2026-11-25時点の実測ベース。最終確認は接続テストで）';
  apiListEl.innerHTML = found.map(x => {
    const noSample = (x.status === 'ended' || x.status === 'na');
    const testBtn = x.status === 'key'
      ? '<button type="button" data-api-action="keyinfo" data-api-id="' + apiEsc(x.id) + '" style="background:var(--btn-bg)">キーについて</button>'
      : (x.status === 'ended' || x.status === 'na' ? '' : '<button type="button" data-api-action="test" data-api-id="' + apiEsc(x.id) + '" style="background:var(--btn-bg)">接続テスト</button>');
    return '<article class="api-card"><h3>' + apiEsc(x.name) + '</h3><p>' + apiEsc(x.description) + '</p>' +
      '<div class="api-meta"><span class="api-badge" data-badge-for="' + apiEsc(x.id) + '" style="background:' + API_STATUS_COLOR[x.status] + '">' + API_STATUS_LABEL[x.status] + '</span>' +
      '<span class="api-tag">' + apiEsc(x.category) + '</span><span class="api-tag">認証：' + apiEsc(x.auth) + '</span><span class="api-tag">' + apiEsc(x.res) + '</span>' +
      (x.builtin ? '<span class="api-tag">自動作成で使用</span>' : '') + '</div>' +
      '<div class="api-url">' + apiEsc(x.url) + '</div>' +
      (x.notes ? '<p>' + apiEsc(x.notes) + '</p>' : '') +
      '<button type="button" data-api-action="sample" data-api-id="' + apiEsc(x.id) + '" style="background:var(--btn-bg)"' + (noSample ? ' disabled title="このAPIはサンプルを利用できません"' : '') + '>サンプルをエディタへ</button>' + testBtn + '</article>';
  }).join('') || '<div class="issue warn">該当するAPIがありません。</div>';
}
// 役割：選択したAPIを試すためのPythonサンプルコードを作ります。
function apiSampleCode(api) {
  const head = '# ' + api.name + '：' + api.description;
  if (api.res === '画像') {
    return [head, '# 画像を返すAPIです（JSONではありません）。HTMLに埋め込んで保存します。',
      'url = ' + JSON.stringify(api.url), '',
      'html = "<img src=\'" + url + "\' alt=\'api image\'>"',
      'save_file("api_image.html", html)',
      'print("api_image.html に保存しました。ブラウザで開くと画像が見られます")'].join('\n');
  }
  if (api.res === 'XML') {
    return [head, '# XML形式のAPIです。api_get()ではなく requests でテキストとして取得します。',
      'import requests', '',
      'url = ' + JSON.stringify(api.url),
      'res = requests.get(url)',
      'print(res.text[:1000])'].join('\n');
  }
  const lines = [head];
  if (api.status === 'key') lines.push('# ※このAPIはAPIキーが必要です。URLの中の YOUR_API_KEY などを自分のキーに置き換えてください。');
  lines.push('url = ' + JSON.stringify(api.url), '',
    'try:', '    data = await api_get(url)', '    print("取得成功")', '    print(data)',
    'except Exception as e:', '    print("API接続エラー:", e)');
  return lines.join('\n');
}
apiSearchEl.addEventListener('input', renderApiCatalog);
apiCategoryEl.addEventListener('change', renderApiCatalog);
apiAuthEl.addEventListener('change', renderApiCatalog);
apiStatusEl.addEventListener('change', renderApiCatalog);
apiListEl.addEventListener('click', async (ev) => {
  const b = ev.target.closest('button[data-api-action]');
  if (!b || b.disabled) return;
  const api = API_CATALOG.find(x => x.id === b.dataset.apiId);
  if (!api) return;
  if (b.dataset.apiAction === 'keyinfo') {
    apiTestEl.innerHTML = '<span class="err">APIキーが必要です</span>\nAPI：' + apiEsc(api.name) + '\nこのAPIは利用登録とAPIキーが必要なため、キー未設定では接続テストを行いません。\nキーを取得したら、サンプルコードのURLに含まれる YOUR_API_KEY などを自分のキーに置き換えて実行してください。\n（キーをこのHTMLファイルに直接書き込むと、ファイルを渡した相手にも見えてしまうので注意してください）';
    if (apiTestEl.scrollIntoView) apiTestEl.scrollIntoView({ block: "nearest" });
    return;
  }
  if (b.dataset.apiAction === 'sample') {
    pushHistory(editor.value);
    editor.value = apiSampleCode(api);
    pushHistory(editor.value);
    await runFullCheck();
    editor.focus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  if (b.dataset.apiAction === 'test') {
    apiTestEl.textContent = api.name + ' に接続中...';
    if (apiTestEl.scrollIntoView) apiTestEl.scrollIntoView({ block: "nearest" });
    const started = performance.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    let verdict, cls, extra = '';
    try {
      const response = await fetch(api.url, { method: 'GET', headers: { 'Accept': 'application/json' }, signal: controller.signal, cache: 'no-store' });
      clearTimeout(timer);
      const elapsed = Math.round(performance.now() - started);
      const ct = response.headers.get('content-type') || '不明';
      if (!response.ok) {
        verdict = 'API側エラー（サーバーは応答しましたが、エラーが返りました）'; cls = 'err';
      } else if (api.res === '画像') {
        verdict = '接続成功（画像データを取得できます）'; cls = 'ok';
      } else if (api.res === 'XML') {
        verdict = '接続成功（XMLデータ）'; cls = 'ok';
      } else {
        const textBody = await response.text();
        try {
          const parsed = JSON.parse(textBody);
          verdict = '接続成功（JSONを取得できました）'; cls = 'ok';
          extra = '\n\n' + JSON.stringify(parsed, null, 2).slice(0, 500) + (textBody.length > 500 ? '\n…（以下省略）' : '');
        } catch (_) {
          verdict = '応答はありましたが、JSONとして解析できませんでした（形式違い）'; cls = 'err';
          extra = '\n\n' + textBody.slice(0, 300);
        }
      }
      apiTestEl.innerHTML = '<span class="' + cls + '">' + verdict + '</span>\nAPI：' + apiEsc(api.name) + '\nHTTPステータス：' + response.status + '\n応答時間：約' + elapsed + ' ms\nContent-Type：' + apiEsc(ct) + extra;
      const badge = apiListEl.querySelector('[data-badge-for="' + api.id + '"]');
      if (badge) { badge.textContent = cls === 'ok' ? 'テスト成功' : 'テスト失敗'; badge.style.background = cls === 'ok' ? 'var(--ok-bg)' : 'var(--err-bg)'; }
    } catch (e) {
      clearTimeout(timer);
      const elapsed = Math.round(performance.now() - started);
      if (e.name === 'AbortError') {
        apiTestEl.innerHTML = '<span class="err">タイムアウト（12秒以内に応答がありませんでした）</span>\nAPI：' + apiEsc(api.name) + '\nサーバーが混雑しているか、応答が非常に遅い可能性があります。時間をおいて再試行してください。';
      } else {
        apiTestEl.innerHTML = '<span class="err">応答なし（接続できませんでした）</span>\nAPI：' + apiEsc(api.name) + '（約' + elapsed + ' ms）\n考えられる原因：CORS制限（ブラウザからの直接アクセス禁止）／ネットワーク不通／API提供終了・URL変更\n※応答そのものが返らない場合、ブラウザではHTTPステータスを確認できません。「API側エラー」とは区別して表示しています。';
      }
      const badge = apiListEl.querySelector('[data-badge-for="' + api.id + '"]');
      if (badge) { badge.textContent = 'テスト失敗'; badge.style.background = 'var(--err-bg)'; }
    }
  }
});
document.getElementById('btnCatalog').addEventListener('click', () => {
  const panel = document.getElementById('apiCatalogPanel');
  const show = panel.style.display === 'none';
  panel.style.display = show ? '' : 'none';
  if (show) { renderApiCatalog(); if (panel.scrollIntoView) panel.scrollIntoView({ behavior: "smooth" }); }
});

/*
 * ===== 複数ファイル（タブ＋ブラウザ内保存） =====
 * タブの追加・切替・名前変更・削除と、ブラウザ内への自動保存を担当します。
   タブ＝{名前, コード}。全タブとアクティブ位置を localStorage に自動保存し、次回開いたときに復元する。
   実行時は全タブを仮想ファイルシステムへ「<タブ名>.py」として書き出し、タブ間 import を可能にする。 */
// タブ情報をブラウザ内に保存するときに使うキー名です。
const FILES_KEY = 'pychecker_files';
let fileTabs = [{ name: 'python_program', code: '' }];
let activeTab = 0;
const tabsEl = document.getElementById('tabs');
// 役割：現在の複数タブの内容をブラウザ内へ保存します。
function saveTabs() {
  try {
    fileTabs[activeTab].code = editor.value;
    localStorage.setItem(FILES_KEY, JSON.stringify({ tabs: fileTabs, active: activeTab }));
  } catch (e) {}
}
// 役割：ブラウザに保存されているタブ情報を読み込みます。
function loadTabs() {
  try {
    const raw = localStorage.getItem(FILES_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.tabs) || !data.tabs.length) return false;
    const list = data.tabs.filter(t => t && typeof t.name === 'string').map(t => ({ name: t.name, code: String(t.code || ''), hid: (typeof t.hid === 'string' && t.hid) ? t.hid : undefined }));
    if (!list.length) return false;
    fileTabs = list;
    activeTab = Math.min(Math.max(0, data.active | 0), fileTabs.length - 1);
    return true;
  } catch (e) { return false; }
}
// 役割：タブ名をHTMLへ安全に表示できる文字列へ変換します。
function escTab(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
// 役割：現在のタブ一覧を画面へ描画します。
function renderTabs() {
  tabsEl.innerHTML = fileTabs.map((t, i) =>
    '<span class="ftab' + (i === activeTab ? ' active' : '') + '" data-i="' + i + '">' +
    '<span class="ftab-name">' + escTab(t.name) + '</span>' +
    '<button class="ftab-rename" data-i="' + i + '" title="名前を変更">✎</button>' +
    '<button class="ftab-close" data-i="' + i + '" title="このタブを閉じる">×</button></span>'
  ).join('');
}
// 役割：指定されたタブへ切り替え、対応するコードをエディタに表示します。
function switchTab(i) {
  if (i < 0 || i >= fileTabs.length || i === activeTab) { if (i === activeTab) renderTabs(); return; }
  fileTabs[activeTab].code = editor.value;
  activeTab = i;
  editor.value = fileTabs[i].code;
  titleInput.value = fileTabs[i].name;
  gengoHistLoad(fileTabs[activeTab]);
  renderTabs();
  saveTabs();
  renderEditor();
  runFullCheck();
}
// 役割：他のタブと重複しない新しいタブ名を作ります。
function uniqueTabName() {
  let n = fileTabs.length + 1, name;
  do { name = 'program' + n; n++; } while (fileTabs.some(t => t.name === name));
  return name;
}
// 役割：新しいプログラムタブを追加します。
function addTab(name, code) {
  fileTabs[activeTab].code = editor.value;
  fileTabs.push({ name: name || uniqueTabName(), code: code || '' });
  activeTab = fileTabs.length - 1;
  editor.value = fileTabs[activeTab].code;
  titleInput.value = fileTabs[activeTab].name;
  gengoHistLoad(fileTabs[activeTab]);
  pushHistory(editor.value);
  renderTabs();
  saveTabs();
  renderEditor();
}
// 役割：指定されたプログラムタブを閉じます。
function closeTab(i) {
  fileTabs[activeTab].code = editor.value;
  const gengoClosedTab = fileTabs[i];
  fileTabs.splice(i, 1);
  if (!fileTabs.length) fileTabs.push({ name: 'python_program', code: '' });
  if (activeTab > i) activeTab--;
  if (activeTab >= fileTabs.length) activeTab = fileTabs.length - 1;
  editor.value = fileTabs[activeTab].code;
  titleInput.value = fileTabs[activeTab].name;
  gengoHistLoad(fileTabs[activeTab]);
  gengoHistForget(gengoClosedTab);
  renderTabs();
  saveTabs();
  renderEditor();
  runFullCheck();
}
// 役割：タブの名前を変更します。
function renameTab(i) {
  const cur = fileTabs[i].name;
  const name = prompt('タブの名前を入力してください（実行時に「名前.py」として読み込まれ、import できます）', cur);
  if (name === null) return;
  const v = String(name).trim();
  if (!v || v === cur) return;
  if (fileTabs.some((t, j) => j !== i && t.name === v)) { alert('同じ名前のタブがすでにあります。別の名前を付けてください。'); return; }
  fileTabs[i].name = v;
  if (i === activeTab) titleInput.value = v;
  renderTabs();
  saveTabs();
}
tabsEl.addEventListener('click', (e) => {
  const closeBtn = e.target.closest('.ftab-close');
  if (closeBtn) { closeTab(+closeBtn.dataset.i); return; }
  const renBtn = e.target.closest('.ftab-rename');
  if (renBtn) { renameTab(+renBtn.dataset.i); return; }
  const tab = e.target.closest('.ftab');
  if (tab) switchTab(+tab.dataset.i);
});
tabsEl.addEventListener('dblclick', (e) => {
  const tab = e.target.closest('.ftab');
  if (tab) renameTab(+tab.dataset.i);
});
document.getElementById('btnTabAdd').addEventListener('click', () => { addTab('', ''); editor.focus(); });
titleInput.addEventListener('input', () => {
  fileTabs[activeTab].name = titleInput.value;
  renderTabs();
  saveTabs();
});
let tabSaveTimer = null;
editor.addEventListener('input', () => {
  clearTimeout(tabSaveTimer);
  tabSaveTimer = setTimeout(saveTabs, 400);
});
window.addEventListener('beforeunload', saveTabs);
/* タブ名 → 仮想FS上のファイル名の元（英数字・_・- に整形、不正なら fileN） */
// 役割：保存ファイル名に使えるよう、タブ名を整えます。
function tabBaseName(name, idx) {
  const base = String(name || '').replace(/[^A-Za-z0-9_-]/g, '_').replace(/^[-_]+|[-_]+$/g, '');
  return base || ('file' + (idx + 1));
}
// 役割：複数タブのプログラムをファイルシステムへ書き出します。
async function writeTabsToFS() {
  if (!pyReady || !pyodide) return;
  fileTabs[activeTab].code = editor.value;
  const used = {}, map = {}, mods = [];
  fileTabs.forEach((t, i) => {
    const base = tabBaseName(t.name, i);
    let fn = base + '.py', k = 2;
    while (used[fn]) { fn = base + '_' + (k++) + '.py'; }
    used[fn] = true;
    map[fn] = t.code;
    mods.push(fn.slice(0, -3));
  });
  const pyMap = pyodide.toPy(map);
  const pyMods = pyodide.toPy(mods);
  pyodide.globals.set('__tab_files__', pyMap);
  pyodide.globals.set('__tab_mods__', pyMods);
  try {
    await pyodide.runPythonAsync([
      'import os, sys',
      'for __fn, __src in __tab_files__.items():',
      '    with open(os.path.join(os.getcwd(), __fn), "w", encoding="utf-8") as __f:',
      '        __f.write(__src)',
      'for __m in __tab_mods__:',
      '    sys.modules.pop(__m, None)',
      'if "" not in sys.path:',
      '    sys.path.insert(0, "")'
    ].join('\n'));
  } finally {
    try { pyodide.globals.delete('__tab_files__'); } catch (e) {}
    try { pyodide.globals.delete('__tab_mods__'); } catch (e) {}
    pyMap.destroy();
    pyMods.destroy();
  }
}
/* 起動時：保存済みタブを復元（初回は従来通り1タブ） */
if (loadTabs()) {
  editor.value = fileTabs[activeTab].code;
  titleInput.value = fileTabs[activeTab].name;
}
renderTabs();
renderEditor();
gengoHistLoad(fileTabs[activeTab]);

/*
 * ===== プログラムファイルを開く（過去に保存したプログラムの読み込み） =====
 * ファイル選択やドラッグ＆ドロップで、保存済みのプログラムをエディタへ読み込みます。
   文字コードは UTF-8 → Shift_JIS の順に自動判定します。ドラッグ＆ドロップでも開けます。 */
const fileOpenEl = document.createElement('input');
fileOpenEl.type = 'file';
fileOpenEl.accept = '.txt,.py,text/plain';
fileOpenEl.style.display = 'none';
document.body.appendChild(fileOpenEl);
// 役割：選択されたプログラムファイルを読み込み、エディタへ表示します。
async function loadProgramFile(file) {
  if (!file) return;
  const buf = await file.arrayBuffer();
  let text, enc = 'UTF-8';
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); }
  catch (e) { text = new TextDecoder('shift_jis').decode(buf); enc = 'Shift_JIS'; }
  text = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  addTab(file.name.replace(/\.[^.]+$/, ''), text);
  await runFullCheck();
  fixLogBox.style.display = 'block';
  fixLogBox.innerHTML = '📂 ファイル「' + apiEsc(file.name) + '」を新しいタブで開きました（文字コード：' + enc + '）。そのまま「▶ 実行する」で動かせます。';
  editor.focus();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
document.getElementById('btnOpen').addEventListener('click', () => fileOpenEl.click());
fileOpenEl.addEventListener('change', () => { loadProgramFile(fileOpenEl.files[0]); fileOpenEl.value = ''; });
document.addEventListener('dragover', (e) => { e.preventDefault(); });
document.addEventListener('drop', (e) => { e.preventDefault(); if (e.dataTransfer && e.dataTransfer.files[0]) loadProgramFile(e.dataTransfer.files[0]); });

