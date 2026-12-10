"use strict";
// アプリのバージョン表示。更新時はこの値も変更します。
const APP_VERSION = 'Ver.20261210-12';
/* バージョン表示の行は「Snow Moon　Ver.……」の形です（Ver.20261128-06 から
   全ソフト共通のルール）。「Snow Moon」の部分は HTML 側でホームページ
   （https://xsnowmoon.github.io/）へのリンクにしてあるので、ここでは
   版番号の <span id="appVerNum"> だけを書き換えます */
var appVerNumEl = document.getElementById('appVerNum');
if (appVerNumEl) appVerNumEl.textContent = APP_VERSION;
// HTML上の各部品を取得しておき、以降の処理から操作できるようにします。
const editor = document.getElementById('editor');
const backdrop = document.getElementById('backdrop');
const gutter = document.getElementById('gutter');
const issuesBox = document.getElementById('issues');
const fixLogBox = document.getElementById('fixLog');
const consoleBox = document.getElementById('console');
const pyStatus = document.getElementById('pyStatus');
const titleInput = document.getElementById('titleInput');
editor.setAttribute('wrap', 'off');

let pyodide = null, pyReady = false, currentIssues = [];

/* ---------- 履歴（戻る／進む） ---------- */
let historyStack = [''], hIndex = 0;
const btnUndo = document.getElementById('btnUndo');
const btnRedo = document.getElementById('btnRedo');
const checkStatus = document.getElementById('checkStatus');
/* 【Ver.20261128-16】履歴はタブごとに持つようにしました。
   従来は全タブ共通の履歴1本だったので、タブを切り替えてから
   「戻る」を押すと、別タブで編集した内容が今のタブに出てしまう
   （履歴の混ざり）がありました。仕組みは次のとおりです。
   ・各タブに永続ID（タブの hid プロパティ）を付けます。ID は
     タブの保存データ（localStorage）にも一緒に残るので、
     モード切替でタブが保存データから作り直されても、同じタブの
     履歴を引き継げます。
   ・履歴そのものは gengoHistMap（ID → {stack, idx}）に置きます。
   ・画面に出ているタブの履歴は、これまでどおり historyStack と
     hIndex が持ちます（pushHistory など既存の呼び出しをそのまま
     生かすため）。タブが切り替わる箇所では gengoHistLoad(タブ) が
     「今のタブの履歴を Map へしまい、切り替え先の履歴を出す」
     入れ替えをします。
   ・pushHistory と「進む」の入口では、表示中タブと履歴の持ち主が
     ずれていないかを gengoHistSync で確かめるので、入れ替えを
     経ない経路でタブが変わっても履歴は混ざりません。 */
const gengoHistMap = new Map();
let gengoHistTab = null;   /* いま historyStack が履歴を持っているタブ */
let gengoHistSeq = 0;
// 役割：タブの永続IDを返します（まだ無ければ付けてから返します）。
function gengoTabHid(tab) {
  if (!tab) return '';
  if (!tab.hid) {
    gengoHistSeq++;
    tab.hid = 'h' + Date.now().toString(36) + 'x' + gengoHistSeq + 'x' +
      Math.floor(Math.random() * 46656).toString(36);
  }
  return tab.hid;
}
// 役割：いま historyStack が持っている履歴を、そのタブの分として Map へしまいます。
function gengoHistStore() {
  if (!gengoHistTab) return;
  gengoHistMap.set(gengoTabHid(gengoHistTab), { stack: historyStack, idx: hIndex });
}
// 役割：指定タブの履歴を historyStack／hIndex へ出します。
// タブ切替・モード切替・タブ追加／削除・起動の直後に、そのタブの内容が
// エディタへ入った後で呼んでください。
function gengoHistLoad(tab) {
  if (!tab) return;
  if (gengoHistTab !== tab) {
    gengoHistStore();
    const rec = gengoHistMap.get(gengoTabHid(tab));
    if (rec && Array.isArray(rec.stack) && rec.stack.length) {
      historyStack = rec.stack;
      hIndex = Math.min(Math.max(0, rec.idx | 0), historyStack.length - 1);
    } else {
      historyStack = [editor.value];
      hIndex = 0;
    }
    gengoHistTab = tab;
  }
  /* 表示内容と履歴の最新状態がずれていたら、表示内容を最新として記録します
     （生成・読込など、pushHistory を経ない変更を取りこぼさないため） */
  if (historyStack[hIndex] !== editor.value) pushHistory(editor.value);
  updateUndoButtons();
}
// 役割：閉じたタブの履歴を捨てます。
function gengoHistForget(tab) {
  if (tab && tab.hid) gengoHistMap.delete(tab.hid);
}
// 役割：表示中タブと履歴の持ち主がずれていたら、履歴を入れ替えます。
function gengoHistSync() {
  try {
    const tab = fileTabs[activeTab];
    if (tab && tab !== gengoHistTab) gengoHistLoad(tab);
  } catch (e) {}
}
// 役割：戻る・進むボタンを、履歴の有無に応じて有効／無効にします。
// Python のボタンだけでなく、C／Web／Kotlin の各パネルにある同じ役割の
// ボタン（押すと Python のボタンを押す作り）にも連動させます
// （Ver.20261128-16）。
function updateUndoButtons() {
  const cantUndo = hIndex <= 0;
  const cantRedo = hIndex >= historyStack.length - 1;
  btnUndo.disabled = cantUndo;
  btnRedo.disabled = cantRedo;
  const pairs = [['btnCUndo', 'btnCRedo'], ['btnWebUndo', 'btnWebRedo'], ['btnKtUndo', 'btnKtRedo']];
  for (const pair of pairs) {
    const u = document.getElementById(pair[0]);
    const r = document.getElementById(pair[1]);
    if (u) u.disabled = cantUndo;
    if (r) r.disabled = cantRedo;
  }
}
// 役割：編集内容を履歴へ追加し、取り消し・やり直しに備えます。
function pushHistory(code) {
  gengoHistSync();
  if (historyStack[hIndex] === code) return;
  historyStack = historyStack.slice(0, hIndex + 1);
  historyStack.push(code);
  if (historyStack.length > 100) historyStack.shift();
  hIndex = historyStack.length - 1;
  updateUndoButtons();
}
// 役割：履歴から選んだコードをエディタへ戻して画面を更新します。
async function applyHistory() {
  editor.value = historyStack[hIndex];
  updateUndoButtons();
  fixLogBox.style.display = 'none';
  await runFullCheck();
  editor.focus();
}
btnUndo.addEventListener('click', () => { pushHistory(editor.value); if (hIndex > 0) { hIndex--; applyHistory(); } });
btnRedo.addEventListener('click', () => { gengoHistSync(); if (hIndex < historyStack.length - 1) { hIndex++; applyHistory(); } });

/* ---------- リセット ---------- */
document.getElementById('btnReset').addEventListener('click', () => {
  if (!editor.value) return;
  pushHistory(editor.value);
  pushHistory('');
  editor.value = '';
  currentIssues = [];
  issuesBox.innerHTML = '<div class="issue ok">リセットしました。新しいプログラムを貼り付けるか、書き込んでください。（⏪ 戻る で元に戻せます）</div>';
  fixLogBox.style.display = 'none';
  consoleBox.innerHTML = '<span class="csys">「実行する」を押すと、ここに結果が表示されます。</span>';
  checkStatus.textContent = '';
  updateUndoButtons();
  renderEditor();
  editor.focus();
});

// 役割：HTMLとして意味を持つ記号を無害化し、文字として安全に表示できるようにします。
function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

/* ---------- ハイライト・行番号の描画 ---------- */
/* ---------- ステップ実行デバッガーの状態 ---------- */
const dbgBreakpoints = new Set();
window.__debugLine = 0;

// 役割：行番号、エラー行の色付け、エディタ表示を現在のコードに合わせて描き直します。
function renderEditor() {
  const code = editor.value;
  const lines = code.split('\n');
  const levelByLine = {};
  for (const iss of currentIssues) {
    if (iss.level === 'err') levelByLine[iss.line] = 'err';
    else if (levelByLine[iss.line] !== 'err') levelByLine[iss.line] = 'warn';
  }
  backdrop.innerHTML = lines.map((ln, i) => {
    let cls = levelByLine[i + 1] || '';
    if (window.__debugLine === i + 1) cls = 'dbg';
    return '<span class="line ' + cls + '">' + (esc(ln) || ' ') + '</span>';
  }).join('');
  gutter.innerHTML = lines.map((_, i) => {
    const clsList = [];
    if (levelByLine[i + 1] === 'err') clsList.push('gerr');
    else if (levelByLine[i + 1] === 'warn') clsList.push('gwarn');
    if (dbgBreakpoints.has(i + 1)) clsList.push('bp');
    return '<span data-line="' + (i + 1) + '" class="' + clsList.join(' ') + '">' + (i + 1) + '</span>';
  }).join('\n');
  syncScroll();
  applyWrapHeights();
  fitEditorHeight(lines.length);
}
// 役割：コード欄をスクロールしたとき、行番号欄や背景表示の位置を同期します。
function syncScroll() {
  /* 横スクロールバーぶんの下パディング補正（Ver.20261128-15）：
     入力欄（textarea）に横スクロールバーが出ると、その高さ（実測15px）
     ぶん入力欄の見える高さが減り、一番下までスクロールしたときの
     最大値が、行番号欄・背景表示より大きくなる。補正しないと一番下で
     番号と色分けがスクロールバー1本ぶん（15px）遅れてずれる。
     そこで、入力欄の「外側の高さ−内側の高さ」（＝横スクロールバーの
     高さ。出ていなければ0）を、行番号欄と背景表示の下パディングに
     足して、スクロールできる量をそろえる。 */
  var extra = Math.max(0, editor.offsetHeight - editor.clientHeight);
  backdrop.style.paddingBottom = (12 + extra) + 'px';
  gutter.style.paddingBottom = (12 + extra) + 'px';
  backdrop.scrollTop = editor.scrollTop;
  backdrop.scrollLeft = editor.scrollLeft;
  gutter.scrollTop = editor.scrollTop;
}
editor.addEventListener('scroll', syncScroll);

/* 行番号クリックでブレークポイントを付け外し */
gutter.addEventListener('click', (e) => {
  const t = e.target;
  if (!t || !t.dataset || !t.dataset.line) return;
  const ln = parseInt(t.dataset.line, 10);
  if (dbgBreakpoints.has(ln)) dbgBreakpoints.delete(ln);
  else dbgBreakpoints.add(ln);
  renderEditor();
});

/* ---------- 折り返し表示の切り替え ---------- */
let wrapMode = false;
// 役割：折り返し表示の状態に合わせて、行番号欄などの高さを調整します。
function applyWrapHeights() {
  const spans = gutter.querySelectorAll('span');
  if (!wrapMode) { spans.forEach(s => { s.style.height = ''; }); return; }
  const lines = backdrop.querySelectorAll('.line');
  spans.forEach((s, i) => { if (lines[i]) s.style.height = lines[i].offsetHeight + 'px'; });
}
/* 表示行数に合わせて、入力欄・行番号欄・外枠をまとめて変更 */
// 表示行数プルダウン。選択値に応じて入力枠の高さを変えます。
const editorRowsSelect = document.getElementById('editorRows');
let editorRowsMode = '10';
// 役割：選択された表示行数に合わせて、プログラム入力枠の高さを変更します。
function fitEditorHeight(lineCount) {
  const lineHeight = parseFloat(getComputedStyle(editor).lineHeight) || 22.4;
  let targetHeight;
  if (/^(FIT|自動)$/i.test(editorRowsMode)) {
    const ew = document.querySelector('.editor-wrap');
    if (ew.offsetParent === null) return;
    const r = ew.getBoundingClientRect();
    targetHeight = Math.max(180, Math.floor((window.visualViewport ? window.visualViewport.height : window.innerHeight) - (r.top + window.scrollY) - 16));
  } else if (editorRowsMode !== 'ALL') {
    // 指定行数分だけ外枠そのものを縮める。残りは入力欄内でスクロール。
    targetHeight = Math.ceil(lineHeight * Number(editorRowsMode)) + 24;
  } else {
    let contentH = 24;
    backdrop.querySelectorAll('.line').forEach(s => { contentH += s.offsetHeight; });
    if (contentH <= 24) contentH = Math.ceil(lineCount * lineHeight) + 24;
    targetHeight = Math.min(Math.max(contentH, 340), 2264);
  }
  const h = targetHeight + 'px';
  document.querySelector('.editor-wrap').style.height = h;
  document.querySelector('.code-area').style.height = h;
  gutter.style.height = h;
  editor.style.height = h;
}
editorRowsSelect.addEventListener('change', () => {
  editorRowsMode = editorRowsSelect.value;
  renderEditor();
});
document.getElementById('btnWrap').addEventListener('click', () => {
  wrapMode = !wrapMode;
  document.querySelector('.code-area').classList.toggle('wrap-on', wrapMode);
  gutter.classList.toggle('wrap-on', wrapMode);
  editor.wrap = wrapMode ? 'soft' : 'off';
  document.getElementById('btnWrap').textContent = wrapMode ? '↩ 折り返し：ON' : '↩ 折り返し：OFF';
  renderEditor();
});
window.addEventListener('resize', () => { if (wrapMode) renderEditor(); });

/* ---------- 結果表示 ---------- */
// 役割：カーソル位置が何行目かを計算します。
function caretLine(srcline, offset) {
  if (!srcline || !offset) return '';
  let width = 0;
  const upto = srcline.slice(0, offset - 1);
  for (const ch of upto) {
    if (ch === '\t') width += 4;
    else if (ch.charCodeAt(0) > 0xff) width += 2;
    else width += 1;
  }
  return ' '.repeat(width) + '^ ここ';
}
// 役割：エラーの種類・言語に応じて、原因、直し方、再発防止を具体的に組み立てます。
function explainIssue(iss) {
  const mode = window.__gengoMode || 'python';
  const kind = String(iss.kind || '').toLowerCase();
  const title = String(iss.title || '');
  const hint = String(iss.hint || '');
  const t = title + ' ' + hint;
  const out = { why: '', fix: '', prevent: '', example: '', confidence: 'この説明は検出ルールに基づく解説です。実際の原因は前後のコードや実行環境でも変わることがあります。' };
  if (kind.indexOf('punct-') === 0) {
    out.why = '「;」と「:」、「\'」と「\"」、「,」と「.」、「1」と「l」と「|」、「0」と「O」、「\\」と「/」などは、見た目が似ていて打ち間違えやすい記号・文字です。プログラムでは1文字違うだけで意味が変わったり、エラーになったりします。';
    out.fix = hint ? hint.replace(/<[^>]*>/g, '') : '指摘された記号を正しいものに直します。';
    out.example = 'Python：if x > 0:（行末はコロン）／C・JavaScript：文の終わりはセミコロン ;／文字列は同じ引用符で囲む／小数は 3.14';
    out.prevent = '似た記号を打ったときは、読み上げて確認します（セミコロン／コロン、カンマ／ピリオド）。全角の記号も混ざりやすいので、記号は半角で入力します。';
    return out;
  }
  if (kind === 'css' || (mode === 'web' && /CSS|セミコロン|プロパティ/.test(t))) {
    out.why = 'CSSの宣言は「プロパティ名: 値;」という形です。区切りのコロンや宣言末尾のセミコロン、波括弧の対応が崩れると、ブラウザが意図したスタイルとして解釈できません。';
    out.fix = 'セレクタの { } の中で、プロパティ名・コロン・値・セミコロンの順に並んでいるか確認します。プロパティ名の誤字なら正しいCSSプロパティ名に直します。';
    out.example = 'color: red;\nmargin: 8px;';
    out.prevent = 'CSSの宣言を1行1項目にし、入力後に「:」と「;」を確認します。';
  } else if (kind === 'html' || /HTML|タグ|属性の引用符/.test(t)) {
    out.why = 'HTMLは開始タグ・終了タグ・属性を組み合わせて文書の構造を表します。タグの「>」や引用符、対応する終了タグが欠けると、ブラウザが後ろの要素まで誤った範囲として解釈することがあります。';
    out.fix = '指摘されたタグの開始位置から、属性値の引用符と「>」を確認します。通常の要素は開始タグと終了タグを対にし、img・br などの空要素は終了タグを追加しない形にします。';
    out.example = '<p class="note">説明</p>';
    out.prevent = 'タグを入力したら開始タグと終了タグをセットで確認し、属性値は半角の引用符で囲みます。';
  } else if (kind === 'js' || (mode === 'web' && /JavaScript|document\.write/.test(t))) {
    out.why = 'JavaScriptの文法やAPIの使い方に問題がある可能性があります。文法エラーでは、表示された位置より前にある括弧・引用符・演算子の不整合が原因のこともあります。';
    out.fix = 'エラーメッセージの位置とその直前を確認し、括弧・引用符・カンマ・波括弧を順に照合します。APIの注意なら、指摘されたAPIが実行タイミングに適しているか見直します。';
    out.example = 'const message = "Hello";\nconsole.log(message);';
    out.prevent = '処理を小さく分け、構文チェックとブラウザのコンソール確認をこまめに行います。';
  } else if (kind === 'colon' || (mode !== 'web' && /コロン/.test(t))) {
    out.why = 'Pythonでは if・for・while・def・class などの行の末尾に「:」を置き、その次の字下げされた範囲が処理ブロックになることを示します。コロンがないと、Pythonはブロックの開始位置を判断できません。';
    out.fix = '条件や定義の行の末尾（コメントがある場合はコメントの前）に半角の「:」を追加します。次の処理行は通常4個の半角スペースで字下げします。';
    out.example = '修正前：if score >= 60\n修正後：if score >= 60:';
    out.prevent = 'if / elif / else / for / while / def / class の行を書いたら、末尾の「:」と次行のインデントをセットで確認します。';
  } else if (kind === 'assign' || kind === 'kt-cond-assign' || /条件.*「=」|代入/.test(t)) {
    out.why = '「=」は変数へ値を代入する記号で、「==」は左右が等しいか比較する記号です。条件式で代入記号を使うと、意図した比較にならないか、言語によっては文法エラーになります。';
    out.fix = '「等しいか」を調べたい条件なら「==」にします。「等しくない」は「!=」です。値を入れる処理なら「=」のままにします。';
    out.example = '比較：if (a == 10) { ... }\n代入：a = 10;';
    out.prevent = '「値を入れる」のか「同じか調べる」のかを日本語に置き換えてから記号を選びます。';
  } else if (kind === 'bracket' || kind === 'kt-bracket' || /カッコ/.test(t)) {
    out.why = '開きカッコと閉じカッコは、式や関数呼び出し、配列、ブロックの範囲を明確にするペアです。閉じ忘れ・余分な閉じカッコ・種類の取り違えがあると、後ろのコードの構造まで正しく読めなくなります。';
    out.fix = '指摘行だけでなく、その前後から開きカッコを順番に対応付けます。「( )」「[ ]」「{ }」の種類を合わせ、最初に対応が崩れる箇所を直します。';
    out.example = '( a + b )   [1, 2]   { key: value }';
    out.prevent = '入力時に開きカッコと閉じカッコを続けて入力し、その間に式を書く習慣を付けます。';
  } else if (/zenkaku|fullwidth/.test(kind) || /全角文字/.test(t)) {
    out.why = 'プログラムの演算子・区切り記号・空白には、言語が定めた半角文字が必要です。見た目が似た全角の「＝」「（」「；」などは別の文字コードなので、演算子や区切りとして認識されません。';
    out.fix = '該当箇所の記号を半角で入力し直します。文字列やコメントの日本語まで機械的に変換しないよう、コード部分だけを確認します。';
    out.example = '全角：ｉｆ（ａ＝１）：\n半角：if (a == 1):';
    out.prevent = '日本語入力中に記号を打たず、記号・英数字を入力するときは半角英数モードにします。';
  } else if (/smartquote/.test(kind) || /曲がった引用符/.test(t)) {
    out.why = '文章作成ソフトなどが引用符を見た目重視の曲線記号に自動変換することがあります。プログラム言語は通常の半角引用符を文字列の開始・終了として扱うため、別文字だと文字列として認識されません。';
    out.fix = "文字列の開始と終了を半角の同じ引用符（\' または \"）にそろえます。";
    out.example = '誤：print(“Hello”)\n正：print("Hello")';
    out.prevent = 'コードはメモ帳やコードエディタで編集し、スマート引用符への自動置換を避けます。';
  } else if (kind === 'tab' || /インデント.*タブ/.test(t)) {
    out.why = 'タブ文字とスペースは別の文字です。表示幅が同じに見えても、混在するとPythonなどでは字下げレベルが一致しない原因になります。';
    out.fix = 'ブロック内の字下げを半角スペース4個など、プロジェクト内で決めた方式に統一します。自動変換後も階層が崩れていないか確認します。';
    out.example = '推奨：各ブロックの先頭に半角スペース4個';
    out.prevent = 'エディタの「タブをスペースに変換」を有効にし、タブとスペースを混ぜないようにします。';
  } else if (kind === 'print2' || /print.*カッコ/.test(t)) {
    out.why = '現在のPython 3では print は関数です。関数呼び出しには引数を丸カッコで囲む必要があります。';
    out.fix = '表示したい式を print( と ) の間に入れます。';
    out.example = "修正前：print \'Hello\'\n修正後：print(\'Hello\')";
    out.prevent = 'Python 3では関数を呼び出すときに「関数名(引数)」の形にする、と覚えます。';
  } else if (kind === 'name' || /定義されていません|未定義/.test(t)) {
    out.why = '使用している変数名・関数名を、実行時点でプログラムが見つけられていません。スペル違い、定義前の使用、大文字・小文字の違い、スコープ外のいずれかがよくある原因です。';
    out.fix = '指摘された名前の綴りを定義側と照合します。未定義なら先に代入・定義し、関数や変数が別の関数内だけで作られていないかも確認します。';
    out.example = 'count = 0\nprint(count)  # 定義した名前と同じ綴りで使う';
    out.prevent = '変数名をコピーして再利用し、似た名前（total / totals など）を混在させないようにします。';
  } else if (/c.*semicolon|c-semicolon/.test(kind) || (mode === 'c' && /セミコロン/.test(t))) {
    out.why = 'C言語では多くの宣言文・代入文・関数呼び出し文の末尾にセミコロン「;」が必要です。これがないと、コンパイラは次の行まで同じ文として読み、別の場所をエラーとして報告することがあります。';
    out.fix = '文が終わる位置に半角の「;」を追加します。ただし if・for・while の条件行や関数定義の行末など、セミコロンを置かない構文もあるため、行の役割を確認します。';
    out.example = 'int count = 10;\nprintf("%d\\n", count);';
    out.prevent = 'Cでは「文の終わりに ;」を基本にし、ブロック開始の { や制御構文の条件行と区別します。';
  } else if (kind === 'c-include' || /#include/.test(t)) {
    out.why = 'Cの#includeは、別ファイルにある関数宣言や型定義などをコンパイル前に取り込む指示です。ヘッダ名や囲み記号が欠けると、必要な宣言を読み込めません。';
    out.fix = '標準ヘッダなら #include <stdio.h>、自作ヘッダなら #include "lcd.h" のように、実在するファイル名と囲み方を確認します。';
    out.example = '#include <stdio.h>\n#include "lcd.h"';
    out.prevent = '使う関数がどのヘッダで宣言されているか確認し、ファイル名・拡張子・大文字小文字を一致させます。';
  } else if (/lex|文字列が閉じ|コメント.*閉じ/.test(kind + ' ' + t)) {
    out.why = '文字列やコメントの開始記号に対して終了記号が見つからないため、解析器が後続の文字をどこまで文字列・コメントとして扱うか判断できません。';
    out.fix = '開始した引用符またはコメント記号と同じ種類の終了記号を追加します。途中にエスケープ用の「\\」がないか、閉じ記号を誤って消していないかも確認します。';
    out.example = '文字列："Hello"\nCコメント：/* 説明 */';
    out.prevent = '開始記号を入力した直後に閉じ記号も入力し、その間を編集します。';
  } else if (kind === 'syntax' || /文法エラー/.test(t)) {
    out.why = '言語の文法規則に合わない並びが見つかりました。表示される行は、間違いが始まった場所ではなく、解析器が矛盾に気付いた場所の場合もあります。';
    out.fix = 'エラーメッセージと指摘行を確認し、その直前の行も含めて、括弧・引用符・コロン・カンマ・演算子・インデントを順に調べます。複数件ある場合は、まず最初のエラーを直して再チェックします。';
    out.example = '行番号だけで決めつけず、直前の式やブロックの閉じ忘れも確認します。';
    out.prevent = '少しずつコードを書き、数行追加するごとにチェック・実行して、原因箇所を小さく保ちます。';
  } else if (kind === 'kt-java' || /Java.*書き方|Kotlin/.test(t)) {
    out.why = 'KotlinとJavaは似た構文もありますが、型宣言・関数定義・null安全などのルールが異なります。Javaの書き方をそのまま使うとKotlinの文法や型規則に合わない場合があります。';
    out.fix = '指摘された箇所をKotlinの宣言形式・型推論・関数定義に合わせて書き換えます。';
    out.example = 'Kotlin：fun main() { println("Hello") }';
    out.prevent = 'Javaの例を移植するときは、構文だけでなく型とnull許容の違いも確認します。';
  } else {
    out.why = '診断エンジンが「' + title + '」という問題を検出しました。現在のチェック情報だけでは、周辺コードを含めた根本原因を一意に断定できない場合があります。';
    out.fix = hint ? hint.replace(/<[^>]*>/g, '') : '指摘行とその前後のコードを確認し、言語の文法・型・変数の定義・記号の対応を順番に確認してください。';
    out.example = 'まず指摘行を確認し、必要に応じて直前の行や同じブロック内のコードも見直します。';
    out.prevent = 'コードを小さな単位で書き、変更のたびに再チェック・実行して原因を早く特定します。';
  }
  return out;
}

// 役割：エラーを直す順番を示します。後続エラーが最初のエラーから派生する場合があるためです。
function renderIssues(issues) {
  currentIssues = issues;
  if (!issues.length) {
    issuesBox.innerHTML = editor.value.trim() === ''
      ? '<div class="issue ok">まだチェックしていません。プログラムを入力すると自動でチェックします。</div>'
      : '<div class="issue ok">✅ 問題は見つかりませんでした。このまま実行できそうです。</div>';
  } else {
    let html = issues.map(iss => {
      let extra = '';
      if (iss.srcline) {
        extra = '<br><code style="white-space:pre">' + esc(iss.srcline) + '</code>';
        const caret = caretLine(iss.srcline, iss.offset);
        if (caret) extra += '<br><code style="white-space:pre">' + esc(caret) + '</code>';
      }
      const diag = explainIssue(iss);
      const isFirstError = iss.level === 'err' && issues.findIndex(x => x.level === 'err') >= 0 && issues.findIndex(x => x.level === 'err') === issues.indexOf(iss);
      const detailId = 'diag-' + (issues.indexOf(iss) + 1);
      return '<div class="issue ' + (iss.level === 'err' ? 'err' : 'warn') + '">' +
        '<span class="where">' + (iss.level === 'err' ? '🔴' : '🟡') + ' ' + iss.line + '行目：' + esc(iss.title) + (isFirstError ? '<span class="diag-priority">最初に確認</span>' : '') + '</span>' + extra + '<br>' +
        '<span class="hint">💡 ' + iss.hint + '</span>' +
        '<div class="diag-actions"><button type="button" class="diag-jump" data-goto-line="' + Math.max(1, Number(iss.line) || 1) + '">📍 この行へ移動</button></div>' +
        '<details class="diag-detail"><summary>なぜ？ どうして？ どうすればいい？</summary>' +
        '<h4>① なぜエラーになる？</h4><p>' + esc(diag.why) + '</p>' +
        '<h4>② どう直せばいい？</h4><p>' + esc(diag.fix) + '</p>' +
        '<h4>③ 修正例・確認ポイント</h4><p><code>' + esc(diag.example) + '</code></p>' +
        '<h4>④ 次から間違えないために</h4><p>' + esc(diag.prevent) + '</p>' +
        '<div class="diag-confidence">' + esc(diag.confidence) + '</div></details></div>';
    }).join('');
    if (issues.filter(i => i.level === 'err').length >= 2) {
      html += '<div class="issue warn">📌 エラーが複数あります。最初の文法ミスや記号の閉じ忘れが、後ろのエラーを連鎖的に発生させている場合があります。<b>上から順に、まず最初のエラーを直して再チェック</b>してください。最初を直すだけで後続の指摘が消えることがあります。</div>';
    }
    issuesBox.innerHTML = html;
  }
  renderEditor();
}

// 診断カードの「この行へ移動」から、エディタの該当行へカーソルを移します。
issuesBox.addEventListener('click', function (e) {
  const btn = e.target && e.target.closest ? e.target.closest('[data-goto-line]') : null;
  if (!btn) return;
  const lineNo = Math.max(1, parseInt(btn.getAttribute('data-goto-line'), 10) || 1);
  const lines = editor.value.split('\n');
  const target = Math.min(lineNo, lines.length);
  let start = 0;
  for (let i = 0; i < target - 1; i++) start += lines[i].length + 1;
  const end = start + (lines[target - 1] || '').length;
  editor.focus();
  editor.setSelectionRange(start, end);
  const lineHeight = parseFloat(getComputedStyle(editor).lineHeight) || 22;
  editor.scrollTop = Math.max(0, (target - 1) * lineHeight - editor.clientHeight / 2);
  syncScroll();
});

/* ---------- Python（Pyodide）読み込み ---------- */
// 役割：ブラウザ内でPythonを動かすPyodideを読み込み、実行環境を初期化します。
async function initPyodide() {
  try {
    if (typeof _createPyodideModule !== 'function') {
      const bin = atob(window.__offlineAsmB64);
      let bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      if (typeof DecompressionStream !== 'undefined') {
        const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
        bytes = new Uint8Array(await new Response(stream).arrayBuffer());
      }
      (0, eval)(new TextDecoder().decode(bytes));
    }
    pyodide = await loadPyodide({ indexURL: 'https://offline.local/pyodide/' });
    pyodide.globals.set('__js_input', (p) => {
      const v = window.prompt(p ? String(p) : '入力してください');
      return v === null ? '' : v;
    });
    await pyodide.runPythonAsync(document.getElementById('pyhelpers').textContent);
    pyReady = true;
    pyStatus.textContent = '✅ Python準備OK（文法チェック・実行が使えます）';
    ensurePyflakes();
    restoreLibs();
  } catch (e) {
    pyStatus.textContent = '⚠ Pythonの読み込みに失敗しました。基本チェックだけ使えます。';
  }
}
initPyodide();

// 役割：PyodideのPython構文解析機能で、文法エラーの行や内容を調べます。
async function pythonSyntaxIssues(code) {
  if (!pyReady) return [];
  try {
    const res = pyodide.globals.get('__check_all')(code);
    const list = JSON.parse(res || '[]');
    const lines = code.split('\n');
    return list.map(d => ({
      line: d.line, level: 'err', kind: 'syntax',
      title: '文法エラーです',
      hint: syntaxHint(d.msg),
      srcline: lines[d.line - 1] || '',
      offset: d.offset || 0
    }));
  } catch (e) { return []; }
}

/* ---------- 名前チェック（未定義の名前・つづり間違い） ---------- */
let lastNameFixes = [];
// 役割：未定義の名前や名前の誤りなどを調べます。
async function pythonNameIssues(code) {
  if (!pyReady) { lastNameFixes = []; return []; }
  try {
    const res = pyodide.globals.get('__namecheck')(code);
    const list = JSON.parse(res || '[]');
    lastNameFixes = list.filter(d => d.suggestion).map(d => ({ name: d.name, suggestion: d.suggestion, line: d.line }));
    return list.map(d => ({
      line: d.line, level: 'err', kind: 'name',
      title: '「' + d.name + '」という名前は定義されていません',
      hint: d.suggestion
        ? '名前のつづり間違いかもしれません。もしかして「' + d.suggestion + '」ですか？「自動訂正」で直せます。'
        : 'その名前の変数や関数は、プログラムの中に作られていません。つづりを確認するか、先に作ってから使いましょう。'
    }));
  } catch (e) { return []; }
}

/* ---------- 深いチェック（compile検査＋ASTチェック） ---------- */
// 役割：追加の解析処理を使い、通常の簡易チェックより詳しく問題を調べます。
async function pythonDeepIssues(code) {
  if (!pyReady) return [];
  try {
    const res = pyodide.globals.get('__deepcheck_json')(code);
    const list = JSON.parse(res || '[]');
    const lines = code.split('\n');
    return list.map(d => d.kind === 'syntax' ? {
      line: d.line, level: 'err', kind: 'syntax',
      title: '文法エラーです',
      hint: syntaxHint(d.msg),
      srcline: lines[d.line - 1] || '',
      offset: d.offset || 0
    } : {
      line: d.line, level: d.level, kind: 'deep',
      title: d.msg,
      hint: d.level === 'err' ? 'このままだと実行時にエラーになります。' : '実行はできますが、思わぬ動作の原因になりやすい書き方です。'
    });
  } catch (e) { return []; }
}

/* ---------- ライブラリ追加（micropip / 組み込みパッケージ） ---------- */
const LIB_KEY = 'pychecker_libs';
let libBusy = false;
// 役割：以前に追加したPythonライブラリ名の一覧をブラウザから読み込みます。
function loadSavedLibs() {
  try { return JSON.parse(localStorage.getItem(LIB_KEY) || '[]'); } catch (e) { return []; }
}
// 役割：追加済みPythonライブラリの一覧をブラウザへ保存します。
function saveLibs(list) {
  try { localStorage.setItem(LIB_KEY, JSON.stringify(list)); } catch (e) {}
}
// 役割：追加済みライブラリを画面に一覧表示します。
function renderLibList() {
  const names = loadSavedLibs().map(x => x.name);
  document.getElementById('libList').textContent = names.length ? '追加済みライブラリ：' + names.join('、') + '（import して使えます）' : '';
}
// 役割：libStatusMsg の処理をまとめた関数です。引数と戻り値を確認すると、処理の流れを追いやすくなります。
function libStatusMsg(t) { document.getElementById('libStatus').textContent = t; }
// 役割：指定されたPythonライブラリをPyodide環境へインストールします。
async function installLib(name, builtin) {
  name = (name || '').trim();
  if (!name) { libStatusMsg('ライブラリ名を入力してください。'); return false; }
  if (!pyReady) { libStatusMsg('Pythonの読み込みが終わってから追加してください。'); return false; }
  if (libBusy) return false;
  libBusy = true;
  libStatusMsg('「' + name + '」を追加中…（同梱外のライブラリはネットから取得します）');
  try {
    while (pyflakesState === 'loading') await new Promise(r => setTimeout(r, 300));
    if (builtin) {
      await pyodide.loadPackage(name);
    } else {
      await pyodide.loadPackage('micropip');
      const micropip = pyodide.pyimport('micropip');
      await micropip.install(name);
    }
    const list = loadSavedLibs();
    if (!list.some(x => x.name === name)) { list.push({ name: name, builtin: !!builtin }); saveLibs(list); }
    renderLibList();
    libStatusMsg('✅ 「' + name + '」を追加しました。import して使えます。');
    return true;
  } catch (e) {
    libStatusMsg('⚠ 「' + name + '」を追加できませんでした：' + String((e && e.message) || e).slice(0, 160));
    return false;
  } finally { libBusy = false; }
}
// 役割：保存済みのPythonライブラリを起動時に復元します。
async function restoreLibs() {
  const list = loadSavedLibs();
  if (!list.length) return;
  const failed = [];
  for (const item of list) {
    const ok = await installLib(item.name, item.builtin);
    if (!ok) failed.push(item.name);
  }
  if (failed.length) libStatusMsg('前回追加した ' + failed.join('、') + ' は今回は入れ直せませんでした（ネット環境やパッケージの対応状況によります）。');
}
document.getElementById('btnLibAdd').addEventListener('click', async () => {
  const inp = document.getElementById('libName');
  if (await installLib(inp.value, false)) inp.value = '';
});
document.querySelectorAll('.libQuick').forEach(b => b.addEventListener('click', () => installLib(b.dataset.pkg, true)));
renderLibList();

/* ---------- pyflakes（高精度チェック） ---------- */
let pyflakesState = 'idle';
// 役割：Pythonコード解析用のpyflakesを利用できる状態に準備します。
async function ensurePyflakes() {
  if (pyflakesState !== 'idle') return;
  pyflakesState = 'loading';
  try {
    await pyodide.loadPackage('https://offline.local/pyodide/pyflakes-4.1.0-py2.py3-none-any.whl');
    pyflakesState = 'ready';
  } catch (e) { pyflakesState = 'failed'; }
}
// 役割：pyflakesで未使用変数などの静的な問題を調べます。
async function pythonPyflakesIssues(code) {
  if (!pyReady || pyflakesState !== 'ready') return [];
  try {
    const res = pyodide.globals.get('__pyflakes_json')(code);
    const list = JSON.parse(res || '[]');
    const nameMap = {};
    for (const f of lastNameFixes) nameMap[f.name] = f.suggestion;
    const out = [];
    for (const d of list) {
      const m = d.msg;
      let mm;
      if ((mm = m.match(/undefined name '(.+)'/))) {
        const sug = nameMap[mm[1]];
        out.push({
          line: d.line, level: 'err', kind: 'name',
          title: '「' + mm[1] + '」という名前は定義されていません',
          hint: sug
            ? '名前のつづり間違いかもしれません。もしかして「' + sug + '」ですか？「自動訂正」で直せます。'
            : 'その名前の変数や関数は、プログラムの中に作られていません。つづりを確認するか、先に作ってから使いましょう。'
        });
      } else if ((mm = m.match(/'(.+)' imported but unused/))) {
        out.push({ line: d.line, level: 'warn', kind: 'pyflakes', title: '「' + mm[1] + '」はインポートされていますが使われていません', hint: '不要な import です。消しても問題ありません（残しておいても動きます）。' });
      } else if (/redefinition of unused/.test(m)) {
        out.push({ line: d.line, level: 'warn', kind: 'pyflakes', title: '同じ名前が再定義されています', hint: '前に作った同名の定義が、使われないまま上書きされています。意図したものか確認しましょう。' });
      } else if (/unable to detect undefined names/.test(m)) {
        // 判定不能の通知は表示しない
      } else {
        out.push({ line: d.line, level: 'warn', kind: 'pyflakes', title: '高精度チェック（pyflakes）からの指摘です', hint: 'エラーメッセージ：' + m });
      }
    }
    return out;
  } catch (e) { return []; }
}

/* ---------- チェック実行 ---------- */
let checkSeq = 0;
// 役割：簡易チェックとPython本体の解析をまとめて実行し、結果を表示します。
async function runFullCheck() {
  const mySeq = ++checkSeq;
  const code = editor.value;
  const issues = staticChecks(code);
  const synList = await pythonSyntaxIssues(code);
  for (const syn of synList) if (!issues.some(i => i.line === syn.line && i.level === 'err')) issues.push(syn);
  const nameIssues = await pythonNameIssues(code);
  for (const ni of nameIssues) if (!issues.some(i => i.line === ni.line && i.kind === 'name')) issues.push(ni);
  const deepIssues = await pythonDeepIssues(code);
  for (const di of deepIssues) {
    if (di.kind === 'syntax') { if (!issues.some(i => i.line === di.line && i.level === 'err')) issues.push(di); }
    else if (!issues.some(i => i.line === di.line && i.title === di.title)) issues.push(di);
  }
  const pfIssues = await pythonPyflakesIssues(code);
  for (const pf of pfIssues) {
    if (pf.kind === 'name') { if (!issues.some(i => i.line === pf.line && i.kind === 'name')) issues.push(pf); }
    else issues.push(pf);
  }
  issues.sort((a, b) => a.line - b.line);
  if (mySeq !== checkSeq) return issues; // 後から始まった新しいチェックがある場合は、古い結果で画面を上書きしない
  renderIssues(issues);
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  checkStatus.textContent = '（最終チェック ' + pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds()) +
    '：' + (issues.length ? issues.length + '件の問題' : '問題なし') + (pyflakesState === 'ready' ? '・高精度チェック有効' : '') + '）';
  return issues;
}
let debounce = null;
editor.addEventListener('input', () => {
  clearTimeout(debounce);
  debounce = setTimeout(async () => {
    pushHistory(editor.value);
    await runFullCheck();
  }, 500);
});
document.getElementById('btnCheck').addEventListener('click', runFullCheck);

/* ---------- 自動訂正 ---------- */
document.getElementById('btnFix').addEventListener('click', async () => {
  const before = editor.value;
  if (pyReady) { await pythonNameIssues(before); }
  const r1 = autoFix(before);
  const r2 = applyNameFixes(r1.code, lastNameFixes);
  const r3 = gengoWithFormat({ code: r2.code, log: r1.log.concat(r2.log) }, 'python');
  const code = r3.code;
  const log = r3.log;
  if (code !== before) {
    pushHistory(before);
    editor.value = code;
    pushHistory(code);
    fixLogBox.style.display = 'block';
    fixLogBox.innerHTML = '<b>🪄 訂正した内容</b><br>' + log.map(esc).join('<br>');
  } else if (log.length) {
    fixLogBox.style.display = 'block';
    fixLogBox.innerHTML = '<b>🪄 訂正した内容</b><br>' + log.map(esc).join('<br>');
  } else {
    fixLogBox.style.display = 'block';
    fixLogBox.innerHTML = '自動で直せる所は見つかりませんでした。ヒントを見て手で直してみましょう。';
  }
  await runFullCheck();
});

/* ---------- txt出力 ---------- */
document.getElementById('btnSave').addEventListener('click', () => {
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  const stamp = now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate()) + '_' +
    pad(now.getHours()) + pad(now.getMinutes()) + pad(now.getSeconds());
  let title = (titleInput.value || 'python_program').trim().replace(/[\\\/:*?"<>|]/g, '_');
  if (!title) title = 'python_program';
  const blob = new Blob([editor.value], { type: 'text/plain;charset=utf-8' });
  window.__saveBlob(title + '_' + stamp + '.txt', blob);
});

/* ---------- 実行 ---------- */
// API呼び出し用の道具（ユーザーコードの前に、同じ実行環境へ読み込む）
// Python実行前に読み込む共通コードをHTML内の専用領域から取得します。
const PY_RUN_PRELUDE = document.getElementById('pyrunprelude').textContent;
// 役割：実行結果欄へ文字列を追加し、必要に応じてエラー用の表示形式を付けます。
function outAppend(text, cls) {
  const span = document.createElement('span');
  if (cls) span.className = cls;
  span.textContent = text;
  consoleBox.appendChild(span);
  consoleBox.scrollTop = consoleBox.scrollHeight;
}
document.getElementById('btnRun').addEventListener('click', async () => {
  if (!pyReady) { alert('Pythonの読み込みがまだ終わっていません。少し待ってから押してください。'); return; }
  consoleBox.innerHTML = '';
  outAppend('▶ 実行中…\n', 'csys');
  pyodide.setStdout({ batched: s => outAppend(s + '\n') });
  pyodide.setStderr({ batched: s => outAppend(s + '\n', 'cerr') });
  // zoneinfo（タイムゾーン）を使うプログラムのために tzdata を読み込む
  if (/zoneinfo/.test(editor.value) && !window.__tzLoaded) {
    try { await pyodide.loadPackage('tzdata'); window.__tzLoaded = true; outAppend('（タイムゾーンデータを読み込みました）\n', 'csys'); } catch (e) {}
  }
  // 複数ファイル版：全タブを仮想ファイルシステムに書き出し、タブ間 import を可能にする
  try { await writeTabsToFS(); } catch (e) {}
  try {
    // 前回の実行で作った変数・関数が残らないよう、毎回まっさらな実行環境で実行する
    const freshGlobals = pyodide.toPy({ __name__: '__main__' });
    try {
      try { await pyodide.runPythonAsync(PY_RUN_PRELUDE, { globals: freshGlobals }); } catch (e) {}
      await pyodide.runPythonAsync(editor.value, { globals: freshGlobals });
    } finally {
      freshGlobals.destroy();
    }
    outAppend('\n✅ 実行が終わりました', 'csys');
  } catch (e) {
    const msg = String(e.message || e);
    outAppend('\n' + msg + '\n', 'cerr');
    const lines = msg.split('\n').filter(l => l.trim());
    const last = lines.length ? lines[lines.length - 1] : '';
    const hint = runtimeHint(last);
    if (hint) outAppend('💡 ' + hint, 'csys');
  }
});

/* ---------- ステップ実行デバッガー（記録して再生する方式） ---------- */
// ブラウザ実行は途中で止められないので、sys.settrace で全ステップを記録し、あとから再生する
const PY_DEBUG_HARNESS = `
import sys as _dbg_sys
import io as _dbg_io
import ast as _dbg_ast
import json as _dbg_json
import types as _dbg_types
import inspect as _dbg_inspect

class _DbgStop(BaseException):
    pass

_DBG_SKIP_NAMES = ('api_get', 'save_file', 'save_text', 'save_csv', 'save_excel', 'save_word', 'save_pdf', 'save_pdf_html')

def _dbg_snapshot(_frame):
    _merged = {}
    try:
        _merged.update(_frame.f_globals)
    except Exception:
        pass
    try:
        _merged.update(_frame.f_locals)
    except Exception:
        pass
    _out = {}
    for _k, _v in _merged.items():
        if _k.startswith('_'):
            continue
        if _k in _DBG_SKIP_NAMES:
            continue
        if isinstance(_v, (_dbg_types.ModuleType, _dbg_types.FunctionType, _dbg_types.BuiltinFunctionType, _dbg_types.MethodType, type)):
            continue
        try:
            _r = repr(_v)
        except Exception:
            _r = '<表示できません>'
        if len(_r) > 80:
            _r = _r[:80] + '…'
        _out[_k] = _r
    return _out

async def _dbg_run():
    _steps = []
    _note = ''
    _buf = _dbg_io.StringIO()
    _old_out, _old_err = _dbg_sys.stdout, _dbg_sys.stderr
    _g = {'__name__': '__main__'}
    def _local_trace(_frame, _event, _arg):
        if _frame.f_code.co_filename != '<editor>':
            return None
        if _event == 'line':
            if len(_steps) >= 3000:
                raise _DbgStop()
            _steps.append({'line': _frame.f_lineno, 'vars': _dbg_snapshot(_frame), 'out_len': len(_buf.getvalue())})
        return _local_trace
    def _global_trace(_frame, _event, _arg):
        if _frame.f_code.co_filename != '<editor>':
            return None
        return _local_trace
    try:
        try:
            _pre = compile(_dbg_prelude_src, '<prelude>', 'exec')
            _r = exec(_pre, _g)
            if _dbg_inspect.iscoroutine(_r):
                await _r
        except Exception:
            pass
        _code = compile(_dbg_user_src, '<editor>', 'exec', flags=_dbg_ast.PyCF_ALLOW_TOP_LEVEL_AWAIT, dont_inherit=True)
        _dbg_sys.stdout = _buf
        _dbg_sys.stderr = _buf
        _dbg_sys.settrace(_global_trace)
        try:
            _fn = _dbg_types.FunctionType(_code, _g)
            _res = _fn()
            if _dbg_inspect.iscoroutine(_res):
                await _res
        finally:
            _dbg_sys.settrace(None)
            _dbg_sys.stdout = _old_out
            _dbg_sys.stderr = _old_err
    except _DbgStop:
        _note = 'ステップ数が上限（3000）に達したため、途中で止めました。'
    except BaseException as _e:
        _note = 'エラーで終了しました：' + type(_e).__name__ + ': ' + str(_e)
    return {'steps': _steps, 'note': _note, 'out': _buf.getvalue()}

_dbg_result = await _dbg_run()
_dbg_result_json = _dbg_json.dumps(_dbg_result, ensure_ascii=False)
`;

let dbgSteps = [], dbgIdx = -1, dbgOutText = '';

// 役割：記録されたステップ実行データから、指定位置の変数や出力を表示します。
function showDbgStep(i) {
  if (!dbgSteps.length) return;
  dbgIdx = Math.max(0, Math.min(i, dbgSteps.length - 1));
  const st = dbgSteps[dbgIdx];
  window.__debugLine = st.line;
  editor.scrollTop = Math.max(0, (st.line - 3) * 22.4);
  renderEditor();
  document.getElementById('dbgInfo').textContent =
    (dbgIdx + 1) + ' / ' + dbgSteps.length + ' ステップ・' + st.line + ' 行目';
  const vars = st.vars || {};
  const keys = Object.keys(vars);
  document.getElementById('dbgVars').innerHTML = keys.length
    ? '<tr><th>名前</th><th>値</th></tr>' + keys.map(k =>
        '<tr><td>' + esc(k) + '</td><td>' + esc(vars[k]) + '</td></tr>').join('')
    : '<tr><td>（変数はまだありません）</td></tr>';
  document.getElementById('dbgOut').textContent = dbgOutText.slice(0, st.out_len);
}

document.getElementById('btnDebug').addEventListener('click', async () => {
  if (!pyReady) { alert('Pythonの読み込みがまだ終わっていません。少し待ってから押してください。'); return; }
  const panel = document.getElementById('debugPanel');
  panel.style.display = 'block';
  document.getElementById('dbgInfo').textContent = '実行中…（ステップを記録しています）';
  document.getElementById('dbgNote').textContent = '';
  document.getElementById('dbgVars').innerHTML = '';
  document.getElementById('dbgOut').textContent = '';
  if (/zoneinfo/.test(editor.value) && !window.__tzLoaded) {
    try { await pyodide.loadPackage('tzdata'); window.__tzLoaded = true; } catch (e) {}
  }
  pyodide.globals.set('_dbg_user_src', editor.value);
  pyodide.globals.set('_dbg_prelude_src', PY_RUN_PRELUDE);
  try {
    await pyodide.runPythonAsync(PY_DEBUG_HARNESS);
    const res = JSON.parse(pyodide.globals.get('_dbg_result_json'));
    dbgSteps = res.steps || [];
    dbgOutText = res.out || '';
    document.getElementById('dbgNote').textContent = res.note || '';
  } catch (e) {
    dbgSteps = [];
    dbgOutText = '';
    document.getElementById('dbgNote').textContent = 'ステップ実行に失敗しました：' + String(e.message || e);
  }
  if (dbgSteps.length) {
    showDbgStep(0);
  } else {
    window.__debugLine = 0;
    renderEditor();
    if (!document.getElementById('dbgNote').textContent) {
      document.getElementById('dbgInfo').textContent = 'ステップが記録されませんでした。';
    } else {
      document.getElementById('dbgInfo').textContent = '0 ステップ';
    }
  }
  if (panel.scrollIntoView) panel.scrollIntoView({ block: 'nearest' });
});
document.getElementById('dbgFirst').addEventListener('click', () => showDbgStep(0));
document.getElementById('dbgPrev').addEventListener('click', () => showDbgStep(dbgIdx - 1));
document.getElementById('dbgNext').addEventListener('click', () => showDbgStep(dbgIdx + 1));
document.getElementById('dbgLast').addEventListener('click', () => showDbgStep(dbgSteps.length - 1));
document.getElementById('dbgNextBp').addEventListener('click', () => {
  if (!dbgSteps.length) return;
  for (let i = dbgIdx + 1; i < dbgSteps.length; i++) {
    if (dbgBreakpoints.has(dbgSteps[i].line)) { showDbgStep(i); return; }
  }
  showDbgStep(dbgSteps.length - 1);
});
document.getElementById('dbgClose').addEventListener('click', () => {
  document.getElementById('debugPanel').style.display = 'none';
  window.__debugLine = 0;
  renderEditor();
});

/* ---------- サンプル ---------- */
document.getElementById('btnSample').addEventListener('click', async () => {
  pushHistory(editor.value);
  editor.value = [
    '# サンプルのプログラム（わざと間違いが入っています）',
    'name = "たろう"',
    'score = 80',
    '',
    'if score = 100：',
    '    print "すごい！満点です"',
    'elif score >= 60',
    '    print(name + "さん、合格です")',
    'else:',
    '    print(name + "さん、次はがんばろう")',
    ''
  ].join('\n');
  pushHistory(editor.value);
  fixLogBox.style.display = 'none';
  await runFullCheck();
});

/* ---------- APIサンプル ---------- */
document.getElementById('btnApiSample').addEventListener('click', async () => {
  pushHistory(editor.value);
  editor.value = [
    '# APIサンプル：ネットからデータを取ってくる',
    '# api_get(アドレス) で、APIの答え（JSON）を辞書で受け取れます',
    '',
    'data = await api_get("https://jsonplaceholder.typicode.com/todos/1")',
    '',
    'print("取れたデータ:")',
    'print(data)',
    'print()',
    'print("タイトル:", data["title"])',
    'print("完了した？:", data["completed"])',
    ''
  ].join('\n');
  pushHistory(editor.value);
  fixLogBox.style.display = 'none';
  await runFullCheck();
});

/* ---------- 完全版サンプル（日本株 総合分析システム【統合完全版】） ---------- */
document.getElementById('btnFullSample').addEventListener('click', async () => {
  pushHistory(editor.value);
  editor.value = document.getElementById('sampleFullSystem').textContent;
  pushHistory(editor.value);
  titleInput.value = 'japan_stock_analysis_complete';
  fixLogBox.style.display = 'none';
  await runFullCheck();
});

/* ---------- PDF生成（Python側の save_pdf から呼ばれる） ---------- */
/* ---------- 保存先フォルダ（File System Access API） ---------- */
window.__saveDirHandle = null;
window.__downloadBlob = function (filename, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
};
window.__saveBlobToFolder = async function (filename, blob) {
  const handle = window.__saveDirHandle;
  if (!handle) return false;
  try {
    const perm = await handle.queryPermission({ mode: 'readwrite' });
    if (perm !== 'granted') return false;
    const fh = await handle.getFileHandle(filename, { create: true });
    const writable = await fh.createWritable();
    await writable.write(blob);
    await writable.close();
    return true;
  } catch (e) { return false; }
};
window.__saveBlob = async function (filename, blob) {
  const ok = await window.__saveBlobToFolder(filename, blob);
  if (!ok) window.__downloadBlob(filename, blob);
  return ok;
};
// 役割：ブラウザのIndexedDB（保存領域）を開きます。
function __idbOpen() {
  return new Promise((res, rej) => {
    const req = indexedDB.open('pychecker', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('kv');
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}
// 役割：IndexedDBへ値を保存します。
async function __idbSet(key, value) {
  try {
    const db = await __idbOpen();
    db.transaction('kv', 'readwrite').objectStore('kv').put(value, key);
  } catch (e) {}
}
// 役割：IndexedDBから保存済みの値を読み込みます。
async function __idbGet(key) {
  try {
    const db = await __idbOpen();
    return await new Promise(res => {
      const req = db.transaction('kv').objectStore('kv').get(key);
      req.onsuccess = () => res(req.result || null);
      req.onerror = () => res(null);
    });
  } catch (e) { return null; }
}
// 役割：選択中の保存先フォルダ名を画面表示用に整えます。
function __folderLabel() {
  const el = document.getElementById('folderName');
  if (el) el.textContent = window.__saveDirHandle ? '保存先フォルダ：' + window.__saveDirHandle.name : '';
}
document.getElementById('btnFolder').addEventListener('click', async () => {
  if (!window.showDirectoryPicker) {
    alert('このブラウザではフォルダ指定に対応していません（Chrome／Edgeで開いてください）。指定がない場合は通常のダウンロードで保存されます。');
    return;
  }
  try {
    if (window.__saveDirHandle) {
      const perm = await window.__saveDirHandle.requestPermission({ mode: 'readwrite' });
      if (perm === 'granted') { __folderLabel(); return; }
    }
    const handle = await window.showDirectoryPicker();
    const perm = await handle.requestPermission({ mode: 'readwrite' });
    if (perm !== 'granted') { alert('フォルダへの書き込みが許可されませんでした。'); return; }
    window.__saveDirHandle = handle;
    __idbSet('saveDir', handle);
    __folderLabel();
  } catch (e) { /* フォルダ選択がキャンセルされた場合は何もしない */ }
});
(async () => {
  const saved = await __idbGet('saveDir');
  if (saved) { window.__saveDirHandle = saved; __folderLabel(); }
})();

/* 代替形式で保存したことを、実行結果コンソールへ明示する（Python側の完了表示と食い違わないように） */
window.__noteSaveFormat = function (wantFormat, actualFormat, filename) {
  try { outAppend('📄 ' + wantFormat + 'を作成できなかったため、' + actualFormat + '形式で保存しました（' + filename + '）\n', 'csys'); } catch (e) {}
};

window.__makePdf = async function (htmlText, filename) {
  try {
    if (!window.html2canvas || !window.jspdf) throw new Error('pdf libs not loaded');
    const div = document.createElement('div');
    div.style.cssText = 'position:fixed;left:-9999px;top:0;width:760px;padding:24px;background:#ffffff;color:#212121;font-family:sans-serif;';
    div.innerHTML = htmlText;
    document.body.appendChild(div);
    const canvas = await window.html2canvas(div, { scale: 2 });
    div.remove();
    const pdf = new window.jspdf.jsPDF('p', 'mm', 'a4');
    const img = canvas.toDataURL('image/png');
    const imgWidth = 210;
    const imgHeight = canvas.height * imgWidth / canvas.width;
    let heightLeft = imgHeight, position = 0;
    pdf.addImage(img, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= 297;
    while (heightLeft > 0) {
      position -= 297;
      pdf.addPage();
      pdf.addImage(img, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= 297;
    }
    await window.__saveBlob(filename, pdf.output('blob'));
    return true;
  } catch (e) {
    // PDF化できないときは、代わりにHTMLファイルとして保存する
    const altName = String(filename).replace(/\.pdf$/i, '.html');
    try {
      const blob = new Blob([htmlText], { type: 'text/html;charset=utf-8' });
      await window.__saveBlob(altName, blob);
    } catch (e2) {}
    window.__noteSaveFormat('PDF', 'HTML', altName);
    return false;
  }
};

/* ---------- Excel生成（Python側の save_excel から呼ばれる） ---------- */
window.__makeExcel = async function (table, filename) {
  try {
    if (!window.XLSX) throw new Error('xlsx lib not loaded');
    const ws = window.XLSX.utils.aoa_to_sheet(table);
    const wb = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    const xlarr = window.XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    await window.__saveBlob(filename, new Blob([xlarr], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    return true;
  } catch (e) {
    // Excel化できないときは、代わりにCSVファイルとして保存する
    const altName = String(filename).replace(/\.xlsx$/i, '.csv');
    try {
      const csv = table.map(r => r.map(c => '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"').join(',')).join('\r\n');
      const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
      await window.__saveBlob(altName, blob);
    } catch (e2) {}
    window.__noteSaveFormat('Excel', 'CSV', altName);
    return false;
  }
};

/* ---------- Word生成（Python側の save_word から呼ばれる） ---------- */
window.__makeWord = function (filename, title, rows) {
  const escXml = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const para = (text, bold, size) => '<w:p><w:r><w:rPr>' + (bold ? '<w:b/>' : '') + '<w:sz w:val="' + size + '"/><w:szCs w:val="' + size + '"/></w:rPr><w:t xml:space="preserve">' + escXml(text) + '</w:t></w:r></w:p>';
  // Word形式（docx）にできないときは、Wordで開けるHTML形式（.doc）で保存し、その旨をコンソールに明示する
  const fallbackDoc = () => {
    const altName = String(filename).replace(/\.docx$/i, '.doc');
    try {
      const escHtml = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const htmlDoc = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>' + escHtml(title) + '</title></head><body><h1>' + escHtml(title) + '</h1>' + Array.from(rows || []).map(r => '<p>' + escHtml(r) + '</p>').join('') + '</body></html>';
      const blob = new Blob(['\ufeff' + htmlDoc], { type: 'application/msword' });
      window.__saveBlob(altName, blob);
    } catch (e2) {}
    window.__noteSaveFormat('Word（docx）', 'Wordで開けるHTML（.doc）', altName);
    return false;
  };
  try {
    if (!window.JSZip) throw new Error('jszip not loaded');
    const zip = new window.JSZip();
    zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
    zip.folder('_rels').file('.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    const body = [para(title, true, 32)].concat(Array.from(rows || []).map(r => para(r, false, 22))).join('');
    zip.folder('word').file('document.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + body + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>');
    zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }).then(blob => {
      window.__saveBlob(String(filename), blob);
    }).catch(() => { fallbackDoc(); });
    return true;
  } catch (e) {
    return fallbackDoc();
  }
};

/* ---------- プログラム自動作成 ---------- */
document.getElementById('btnGenerate').addEventListener('click', async () => {
  const input = document.getElementById('genText').value.trim();
  const spec = input || '宇都宮の3日間の天気予報を集計して、HTMLファイルに出力して';
  const outs = {
    html: document.getElementById('outHtml').checked,
    txt: document.getElementById('outTxt').checked,
    csv: document.getElementById('outCsv').checked,
    pdf: document.getElementById('outPdf').checked,
    word: document.getElementById('outWord').checked,
    excel: document.getElementById('outExcel').checked
  };
  genOutOverride = Object.values(outs).some(Boolean) ? outs : null;
  const { code, summary } = generateProgram(spec);
  genOutOverride = null;
  pushHistory(editor.value);
  editor.value = code;
  pushHistory(editor.value);
  fixLogBox.style.display = 'block';
  fixLogBox.innerHTML = '🤖 自動作成しました：' + esc(summary) + '<br>そのまま「▶ 実行」できます。直したいところがあれば、手で直すか、概要を変えて作り直してください。';
  await runFullCheck();
});

document.getElementById('typeSelect').addEventListener('change', (e) => {
  if (e.target.value) {
    document.getElementById('genText').value = e.target.value;
    document.getElementById('btnGenerate').click();
  }
});



/* ---------- 共有リンク（コード入りURL） ---------- */
// 役割：共有データのバイト列をBase64文字列へ変換します。
function shareBytesToB64(bytes) {
  let bin = '';
  const CH = 0x8000;
  for (let i = 0; i < bytes.length; i += CH) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
// 役割：Base64文字列を元のバイト列へ戻します。
function shareB64ToBytes(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}
// 役割：データをストリーム経由で順番に受け渡します。
async function shareStreamThrough(bytes, stream) {
  const buf = await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer();
  return new Uint8Array(buf);
}
// 役割：タイトルとプログラム本文を共有用データへ変換します。
async function encodeShareData(title, code) {
  const raw = new TextEncoder().encode(JSON.stringify({ t: title, c: code }));
  if (typeof CompressionStream !== 'undefined') {
    try {
      const packed = await shareStreamThrough(raw, new CompressionStream('gzip'));
      if (packed.length < raw.length) return 'z' + shareBytesToB64(packed);
    } catch (e) { /* 圧縮できなければ無圧縮にフォールバック */ }
  }
  return 'p' + shareBytesToB64(raw);
}
// 役割：共有用データを読み取り、タイトルとプログラム本文へ戻します。
async function decodeShareData(data) {
  const marker = data.charAt(0);
  let bytes = shareB64ToBytes(data.slice(1));
  if (marker === 'z') {
    bytes = await shareStreamThrough(bytes, new DecompressionStream('gzip'));
  } else if (marker !== 'p') {
    throw new Error('unknown marker');
  }
  const obj = JSON.parse(new TextDecoder().decode(bytes));
  if (typeof obj.c !== 'string') throw new Error('bad payload');
  return { title: typeof obj.t === 'string' ? obj.t : '', code: obj.c };
}
document.getElementById('btnShare').addEventListener('click', async () => {
  const data = await encodeShareData(titleInput.value, editor.value);
  const url = location.href.split('#')[0] + '#c=' + data;
  if (url.length > 8000) alert('⚠ リンクが長くなります（約' + url.length + '文字）。ブラウザや送り先によっては開けない場合があります。');
  let copied = false;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try { await navigator.clipboard.writeText(url); copied = true; } catch (e) {}
  }
  if (copied) alert('共有リンクをコピーしました。このリンクを開くと、今のプログラムがそのまま読み込まれます。');
  else window.prompt('共有リンクです（コピーして使ってください）', url);
});
// 役割：loadFromShareHash の処理をまとめた関数です。引数と戻り値を確認すると、処理の流れを追いやすくなります。
async function loadFromShareHash() {
  const m = location.hash.match(/^#c=([A-Za-z0-9\-_]+)$/);
  if (!m) return;
  try {
    const data = await decodeShareData(m[1]);
    if (data.title) titleInput.value = data.title;
    editor.value = data.code;
    pushHistory(data.code);
    renderEditor();
    await runFullCheck();
  } catch (e) { /* 壊れた共有データは無視して通常起動 */ }
}
window.__encodeShareData = encodeShareData;
window.__decodeShareData = decodeShareData;
loadFromShareHash();

updateUndoButtons();
renderEditor();
