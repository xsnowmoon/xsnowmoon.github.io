"use strict";

const APP_VERSION = 'Ver.20261218-48';

var appVerNumEl = document.getElementById('appVerNum');
if (appVerNumEl) appVerNumEl.textContent = APP_VERSION;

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

let historyStack = [''], hIndex = 0;
const btnUndo = document.getElementById('btnUndo');
const btnRedo = document.getElementById('btnRedo');
const checkStatus = document.getElementById('checkStatus');

const gengoHistMap = new Map();
let gengoHistTab = null;   
let gengoHistSeq = 0;

function gengoTabHid(tab) {
  if (!tab) return '';
  if (!tab.hid) {
    gengoHistSeq++;
    tab.hid = 'h' + Date.now().toString(36) + 'x' + gengoHistSeq + 'x' +
      Math.floor(Math.random() * 46656).toString(36);
  }
  return tab.hid;
}

function gengoHistStore() {
  if (!gengoHistTab) return;
  gengoHistMap.set(gengoTabHid(gengoHistTab), { stack: historyStack, idx: hIndex });
}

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
  

  if (historyStack[hIndex] !== editor.value) pushHistory(editor.value);
  updateUndoButtons();
}

function gengoHistForget(tab) {
  if (tab && tab.hid) gengoHistMap.delete(tab.hid);
}

function gengoHistSync() {
  try {
    const tab = fileTabs[activeTab];
    if (tab && tab !== gengoHistTab) gengoHistLoad(tab);
  } catch (e) {}
}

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

function pushHistory(code) {
  gengoHistSync();
  if (historyStack[hIndex] === code) return;
  historyStack = historyStack.slice(0, hIndex + 1);
  historyStack.push(code);
  if (historyStack.length > 100) historyStack.shift();
  hIndex = historyStack.length - 1;
  updateUndoButtons();
}

async function applyHistory() {
  editor.value = historyStack[hIndex];
  updateUndoButtons();
  fixLogBox.style.display = 'none';
  await runFullCheck();
  editor.focus();
}
btnUndo.addEventListener('click', () => { pushHistory(editor.value); if (hIndex > 0) { hIndex--; applyHistory(); } });
btnRedo.addEventListener('click', () => { gengoHistSync(); if (hIndex < historyStack.length - 1) { hIndex++; applyHistory(); } });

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

function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

const dbgBreakpoints = new Set();
window.__debugLine = 0;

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

function syncScroll() {
  

  var extra = Math.max(0, editor.offsetHeight - editor.clientHeight);
  backdrop.style.paddingBottom = (12 + extra) + 'px';
  gutter.style.paddingBottom = (12 + extra) + 'px';
  backdrop.scrollTop = editor.scrollTop;
  backdrop.scrollLeft = editor.scrollLeft;
  gutter.scrollTop = editor.scrollTop;
}
editor.addEventListener('scroll', syncScroll);

gutter.addEventListener('click', (e) => {
  const t = e.target;
  if (!t || !t.dataset || !t.dataset.line) return;
  const ln = parseInt(t.dataset.line, 10);
  if (dbgBreakpoints.has(ln)) dbgBreakpoints.delete(ln);
  else dbgBreakpoints.add(ln);
  renderEditor();
});

let wrapMode = false;

function applyWrapHeights() {
  const spans = gutter.querySelectorAll('span');
  if (!wrapMode) { spans.forEach(s => { s.style.height = ''; }); return; }
  const lines = backdrop.querySelectorAll('.line');
  spans.forEach((s, i) => { if (lines[i]) s.style.height = lines[i].offsetHeight + 'px'; });
}

const editorRowsSelect = document.getElementById('editorRows');
let editorRowsMode = '10';

function fitEditorHeight(lineCount) {
  const lineHeight = parseFloat(getComputedStyle(editor).lineHeight) || 22.4;
  let targetHeight;
  if (/^(FIT|自動)$/i.test(editorRowsMode)) {
    const ew = document.querySelector('.editor-wrap');
    if (ew.offsetParent === null) return;
    const r = ew.getBoundingClientRect();
    targetHeight = Math.max(180, Math.floor((window.visualViewport ? window.visualViewport.height : window.innerHeight) - (r.top + window.scrollY) - 16));
  } else if (editorRowsMode !== 'ALL') {
    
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

function explainIssue(iss) {
  const mode = window.__gengoMode || 'python';
  const kind = String(iss.kind || '').toLowerCase();
  const title = String(iss.title || '');
  const hint = String(iss.hint || '');
  const t = title + ' ' + hint;
  const out = { why: '', fix: '', prevent: '', example: '', confidence: 'この説明は検出ルールに基づく解説です。実際の原因は前後のコードや実行環境でも変わることがあります。' };
  const PY_TYPE_KINDS = {
    'type-arith': ['input() で受け取った値は、数字に見えても文字列です。文字列は割り算・引き算・掛け算などの計算ができないため、TypeError になります。',
      '計算する前に float()（小数も扱う）や int()（整数だけ）で数値に変換します。「🪄 自動訂正」でも直せます。',
      "total = float(input('合計：'))\nshare = total / 3",
      'input() の結果は文字列、と覚えます。計算する前に変換しましょう。'],
    'type-concat': ['文字列と数値は + でくっつけられません。数値を文字列に変換するか、f文字列で埋め込む必要があります。',
      '数値を str() で文字列に変換してからつなぐか、f"..." の f文字列を使います。「🪄 自動訂正」でも直せます。',
      "print('1人あたり' + str(share) + '円です')\nprint(f'1人あたり{share}円です')",
      '文字列 + 数値 はエラー。str() か f文字列を使いましょう。'],
    'type-compare': ['文字列と数値は大小を比べられません。比べる前に数値へ変換する必要があります。',
      'float() / int() で数値に変換してから比べます。「🪄 自動訂正」でも直せます。',
      "score = int(input('得点：'))\nif score >= 70:",
      'input() の結果は文字列。比べる前に変換しましょう。'],
    'type-dict-attr': ['辞書の値はドット（.）では取り出せません。ドットはオブジェクトの属性用で、辞書はキーで取り出します。',
      'character["name"] のように、角括弧とキーで取り出します。「🪄 自動訂正」でも直せます。',
      'print(character["name"])',
      '辞書は 辞書["キー"]、オブジェクトは オブジェクト.属性 と使い分けます。'],
    'type-index': ['リストやタプルの添字は0から始まります。要素の数以上の添字を指定すると、存在しない場所を読もうとして IndexError になります。',
      '最後の要素は添字 -1、または「要素数-1」で取り出します。直し方が1つに決まらないため、自動訂正では書き換えません。練習問題なら「📖 答え合わせ」で確認できます。',
      'items = [10, 20, 30]\nprint(items[2])  # 30\nprint(items[-1])  # 30',
      '添字は0から。要素数3なら使える添字は0〜2です。'],
    'type-tuple': ['タプルは作った後に中身を書き換えられない決まりです。書き換えようとすると TypeError になります。',
      '書き換えたい場合はリスト [ ] に変えます。直し方が1つに決まらないため、自動訂正では書き換えません。練習問題なら「📖 答え合わせ」で確認できます。',
      'seat_numbers = [4, 7, 9]\nseat_numbers[0] = 5',
      '書き換えるものはリスト、変えないものはタプルを使いましょう。'],
    'type-paren-str': ["('受付') は文字列を括弧で囲んだだけで、タプルにはなりません。要素1つのタプルにはカンマが必要です。",
      "('受付',) とカンマを付けます。ただの括弧の可能性もあるため、自動訂正では書き換えません。練習問題なら「📖 答え合わせ」で確認できます。",
      "desk_label = ('受付',)",
      '要素1つのタプルは (値,) とカンマを付けます。'],
    'bare-expr': ['計算しただけで結果を変数に入れ直していないため、値は変わりません。エラーにはなりませんが、意図した動作になりません。',
      'plant_height += 2 のように、足して入れ直す形にします。「🪄 自動訂正」でも直せます。',
      'plant_height += 2',
      '計算結果を使いたいときは = や += で入れ直しましょう。'],
    'empty-block': ['def や if などの次に処理が無いと、Pythonはブロックの中身が分からず文法エラーになります。',
      '中身を後で書くときは pass と書きます。「🪄 自動訂正」では pass を入れるので、後から本当の処理に書き換えてください。',
      'def explore_cave():\n    pass',
      '空のブロックには pass を書きます。'],
    'loop-counter': ['while の条件に使う変数が繰り返しの中で更新されていないため、条件がずっと成り立って無限ループになります。',
      '繰り返しの最後にカウンタを増やす（+= 1）行を加えます。「🪄 自動訂正」でも直せます。',
      'while count < 4:\n    print(count)\n    count += 1',
      'while を書いたら、条件がいつか終わるか確認しましょう。'],
    'close-in-loop': ['for で読み込んでいる途中でファイルを閉じると、閉じたファイルを読もうとしてエラーになります。',
      'close() は繰り返しが終わった後に置きます。「🪄 自動訂正」でも直せます。with 文を使うと自動で閉じてくれます。',
      'with open("data.txt") as f:\n    for line in f:\n        print(line.strip())',
      'ファイルは使い終わってから閉じます。'],
    'div-zero-var': ['0で割ることはできないため、ZeroDivisionError になります。割る数が変数の場合も、値が0なら同じです。',
      '割る前に「0でないか」を確認し、0のときは割らずに案内を出します。人数などの値を勝手に変えられないため、自動訂正では書き換えません。練習問題なら「📖 答え合わせ」で確認できます。',
      'if member_count == 0:\n    print("計算できません")\nelse:\n    print(total_fee / member_count)',
      '割り算の前に、割る数が0でないか確認しましょう。'],
    'scope-local': ['関数の中で作った変数は、その関数の中だけで使えます。外から使おうとすると NameError になります。',
      'return で値を返し、呼び出し側で受け取ります。「🪄 自動訂正」でも直せます。',
      'def prepare_box():\n    items = ["鉛筆"]\n    return items\n\nitems = prepare_box()',
      '関数の中の変数は外に見えません。値は return で返しましょう。'],
    'lookup-undefined': ['使っている変数がまだ作られていません。対応表（辞書）から取り出して入れる行が欠けています。',
      '表から値を取り出して変数に入れてから使います。「🪄 自動訂正」でも直せます。',
      'mark = ELEMENT_MARKS[character["element"]]',
      '使う変数は先に作っておきましょう。']
  };
  if (/^func-|^css-var/.test(kind || '')) {
    out.why = iss.hint || iss.title || '';
    out.fix = '「🪄 自動訂正」で直せるものは、直した内容をログに表示します。直せないもの（足りない引数・多すぎる引数・知らない名前など）は、どれを渡すつもりだったか決められないため書き換えません。説明を見て、呼び出しと定義のどちらを直すか決めてください。';
    out.example = "修正前：def eat(breakfast='カレー', lunch, dinner):\n修正後：def eat(lunch, dinner, breakfast='カレー'):";
    out.prevent = '省略できる引数（初期値のある引数）は後ろに置く、名前付きで渡すときは定義の名前とそろえる、呼ぶときは必須の引数を全部渡す、という3点を確認しましょう。言語ごとに決まりが違うので、マニュアルの「関数の制約」の表も見てください。';
    return out;
  }
  if (PY_TYPE_KINDS[kind]) {
    const d = PY_TYPE_KINDS[kind];
    out.why = d[0]; out.fix = d[1]; out.example = d[2]; out.prevent = d[3];
    return out;
  }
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

/* 起動の高速化（Ver.20261218-48）：Python実行用データ
   （lib/offline-data.js 約9MB）は起動時に読まず、Pythonの初期化を
   始める時点で読み込む。初期化自体も画面表示後の空き時間へ回す。 */
let __offlineDataPromise = null;
function ensureOfflineData() {
  if (typeof window.__offlineFile === 'function' && window.__offlineAsmB64) {
    return Promise.resolve(true);
  }
  if (!__offlineDataPromise) {
    __offlineDataPromise = new Promise((resolve) => {
      const sc = document.createElement('script');
      sc.src = 'lib/offline-data.js';
      sc.onload = () => resolve(true);
      sc.onerror = () => { __offlineDataPromise = null; resolve(false); };
      document.body.appendChild(sc);
    });
  }
  return __offlineDataPromise;
}
window.__gengoEnsureOfflineData = ensureOfflineData;

let __pyInitPromise = null;
function ensurePyodideInit() {
  if (!__pyInitPromise) __pyInitPromise = /* 画面が出てから空き時間に初期化する（起動を軽くするため）。
   実行ボタンが先に押されたら、その場で初期化を始めて待つ。 */
(function schedulePyodideInit() {
  const start = () => { ensurePyodideInit(); };
  const idle = () => {
    /* 読み込み中画面が消えてから、少し置いて初期化する
       （初期化の重い処理で画面表示を止めないため） */
    let tries = 0;
    const waitBoot = () => {
      if (!document.getElementById('bootScreen') || ++tries > 40) {
        setTimeout(start, 6000);
      } else {
        setTimeout(waitBoot, 250);
      }
    };
    waitBoot();
  };
  if (document.readyState === 'complete') idle();
  else window.addEventListener('load', idle);
})();
  return __pyInitPromise;
}
window.__gengoEnsurePyodide = ensurePyodideInit;

async function initPyodide() {
  try {
    await ensureOfflineData();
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

let lastNameFixes = [];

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

const LIB_KEY = 'pychecker_libs';
let libBusy = false;

function loadSavedLibs() {
  try { return JSON.parse(localStorage.getItem(LIB_KEY) || '[]'); } catch (e) { return []; }
}

function saveLibs(list) {
  try { localStorage.setItem(LIB_KEY, JSON.stringify(list)); } catch (e) {}
}

function renderLibList() {
  const names = loadSavedLibs().map(x => x.name);
  document.getElementById('libList').textContent = names.length ? '追加済みライブラリ：' + names.join('、') + '（import して使えます）' : '';
}

function libStatusMsg(t) { document.getElementById('libStatus').textContent = t; }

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
      if (!pyodide.loadedPackages || !pyodide.loadedPackages[name.toLowerCase()]) {
        throw new Error('ネットから取得できませんでした。インターネット接続を確認してください');
      }
    } else {
      await pyodide.loadPackage('micropip');
      const micropip = pyodide.pyimport('micropip');
      await micropip.install(name);
      const installed = JSON.parse(await pyodide.runPythonAsync(
        "import micropip, json; json.dumps(list(micropip.list().keys()))"));
      const norm = (s) => String(s).toLowerCase().replace(/[-_.]+/g, '-');
      if (!installed.some((x) => norm(x) === norm(name))) {
        throw new Error('ネットから取得できませんでした。インターネット接続とライブラリ名を確認してください');
      }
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

let pyflakesState = 'idle';

async function ensurePyflakes() {
  if (pyflakesState !== 'idle') return;
  pyflakesState = 'loading';
  try {
    await pyodide.loadPackage('https://offline.local/pyodide/pyflakes-4.1.0-py2.py3-none-any.whl');
    pyflakesState = 'ready';
  } catch (e) { pyflakesState = 'failed'; }
}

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
        
      } else {
        out.push({ line: d.line, level: 'warn', kind: 'pyflakes', title: '高精度チェック（pyflakes）からの指摘です', hint: 'エラーメッセージ：' + m });
      }
    }
    return out;
  } catch (e) { return []; }
}

let checkSeq = 0;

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
    else if (/デフォルト引数にリストや辞書/.test(di.title||'') && issues.some(i => i.line === di.line && i.kind === 'func-mutable-default')) { /* 制約チェック側で説明済み */ }
    else if (!issues.some(i => i.line === di.line && i.title === di.title)) issues.push(di);
  }
  const pfIssues = await pythonPyflakesIssues(code);
  for (const pf of pfIssues) {
    if (pf.kind === 'name') { if (!issues.some(i => i.line === pf.line && i.kind === 'name')) issues.push(pf); }
    else issues.push(pf);
  }
  issues.sort((a, b) => a.line - b.line);
  if (mySeq !== checkSeq) return issues; 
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

const PY_RUN_PRELUDE = document.getElementById('pyrunprelude').textContent;

function outAppend(text, cls) {
  const span = document.createElement('span');
  if (cls) span.className = cls;
  span.textContent = text;
  consoleBox.appendChild(span);
  consoleBox.scrollTop = consoleBox.scrollHeight;
}
/* ===== Python実行のWorker分離（Ver.20261218-10） =====
   「▶ 実行する」は画面とは別のWeb Worker内のPyodideで実行し、
   無限ループでも画面が固まらないようにする。
   - WorkerはBlob URL方式（file://のダブルクリック起動でも動く）。
   - Pyodide本体のデータは同梱データ（window.__offlineFile / __offlineAsmB64）を
     postMessageで渡すので、エンジン起動に外部通信は一切使わない（完全オフライン）。
     loadPyodideのソースは js/py-run-worker.js が window.__gengoPyodideJsSrc に
     用意する（無い場合は同一フォルダの lib/pyodide.js を読む。それも駄目なら
     従来の画面側実行にフォールバックし、その旨を表示する）。
   - 文法チェック等は従来どおり画面側のPyodideを使う（変更なし）。
   - input() は同期入力のため、SharedArrayBufferが使える環境ではWorker内で
     受け付け、使えない環境では従来方式（画面側）で実行する。
     documentなど画面を直接使うプログラムも従来方式で実行する。
   - save_file等の保存系はWorkerから画面側へ依頼して実行する。
   - タイムアウトは「実行時間」30秒。入力待ち・API通信中・準備中は数えない。 */
const PY_RUN_TIMEOUT_MS = 30000;
const PY_RUN_INIT_TIMEOUT_MS = 60000;
const PY_RUN_PREP_TIMEOUT_MS = 180000;
const PY_RUN_NET_TIMEOUT_MS = 180000;
const PY_RUN_OFFLINE_FILES = [
  'pyodide.asm.wasm',
  'python_stdlib.zip',
  'pyodide-lock.json',
  'tzdata-2024.1-py2.py3-none-any.whl',
  'micropip-0.6.0-py3-none-any.whl',
  'packaging-23.2-py3-none-any.whl',
  'pyflakes-4.1.0-py2.py3-none-any.whl'
];

let pyRunBusy = false;
let pyRunWorker = null;
let pyRunWorkerUrl = null;
let pyRunWorkerReady = false;
let pyRunWorkerUnavailable = '';
let pyRunSab = null;
let pyRunSeq = 0;
let pyRunCurrent = null;
let pyodideJsSrcCache = null;

const btnRunEl = document.getElementById('btnRun');
let btnRunStopEl = null;

function ensureRunStopButton() {
  if (btnRunStopEl || !btnRunEl) return;
  btnRunStopEl = document.createElement('button');
  btnRunStopEl.type = 'button';
  btnRunStopEl.id = 'btnRunStop';
  btnRunStopEl.textContent = '⏹ 強制停止';
  btnRunStopEl.title = '実行中のPythonプログラムを今すぐ止めます（無限ループのときなど）';
  btnRunStopEl.style.cssText = 'display:none;background:#b71c1c;color:#fff;';
  btnRunEl.parentNode.insertBefore(btnRunStopEl, btnRunEl.nextSibling);
  btnRunStopEl.addEventListener('click', () => {
    const cur = pyRunCurrent;
    if (cur && !cur.finished) finishPyRun(cur, { kind: 'stopped' });
  });
}
ensureRunStopButton();

function setPyRunUi(running, canStop) {
  if (btnRunEl) btnRunEl.disabled = !!running;
  if (btnRunStopEl) {
    btnRunStopEl.style.display = (running && canStop) ? '' : 'none';
    btnRunStopEl.disabled = !(running && canStop);
  }
}

function collectTabFilesForRun() {
  const map = {};
  let allCode = editor.value;
  try {
    if (typeof fileTabs !== 'undefined' && Array.isArray(fileTabs) && fileTabs.length) {
      if (fileTabs[activeTab]) fileTabs[activeTab].code = editor.value;
      const used = {};
      fileTabs.forEach((t, i) => {
        let base;
        if (typeof tabBaseName === 'function') base = tabBaseName(t.name, i);
        else base = String(t.name || '').replace(/[^A-Za-z0-9_-]/g, '_').replace(/^[-_]+|[-_]+$/g, '') || ('file' + (i + 1));
        let fn = base + '.py', k = 2;
        while (used[fn]) { fn = base + '_' + (k++) + '.py'; }
        used[fn] = true;
        map[fn] = t.code;
        if (i !== activeTab) allCode += '\n' + t.code;
      });
    }
  } catch (e) { /* タブ情報が取れなくても、現在のコードだけで実行する */ }
  return { map: map, allCode: allCode };
}

function pyRunSabAvailable() {
  return typeof SharedArrayBuffer !== 'undefined' && window.crossOriginIsolated === true;
}

/* Workerでは扱えないものを使うプログラムは、従来方式（画面側）で実行する */
function pyRunNeedsMain(allCode) {
  const reasons = [];
  if (!pyRunSabAvailable() &&
      (/\binput\s*\(/.test(allCode) || /sys\.stdin|stdin\s*\.\s*(read|readline)\s*\(/.test(allCode))) {
    reasons.push('input()（入力の小さい窓）を使う');
  }
  if (/from\s+js\s+import\s+[^#\n]*\b(document|window|localStorage|sessionStorage|alert|prompt|confirm|location)\b/.test(allCode) ||
      /\bjs\.(document|window|localStorage|sessionStorage|alert|prompt|confirm)\b/.test(allCode)) {
    reasons.push('画面（documentなど）を直接使う');
  }
  return reasons;
}

/* 従来方式（画面側のPyodideで実行）。フォールバック用にそのまま残す */
async function runPythonOnMain(code) {
  pyodide.setStdout({ batched: s => outAppend(s + '\n') });
  pyodide.setStderr({ batched: s => outAppend(s + '\n', 'cerr') });
  if (/zoneinfo/.test(code) && !window.__tzLoaded) {
    try { await pyodide.loadPackage('tzdata'); window.__tzLoaded = true; outAppend('（タイムゾーンデータを読み込みました）\n', 'csys'); } catch (e) {}
  }
  try { await writeTabsToFS(); } catch (e) {}
  try {
    const freshGlobals = pyodide.toPy({ __name__: '__main__' });
    try {
      try { await pyodide.runPythonAsync(PY_RUN_PRELUDE, { globals: freshGlobals }); } catch (e) {}
      await pyodide.runPythonAsync(code, { globals: freshGlobals });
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
}

/* Workerの中で動くコード。外側の変数は一切参照しないこと（文字列化して渡す） */
function gengoPyRunWorkerMain() {
  var pyodide = null;
  var preludeSrc = '';
  var sabI32 = null;
  var sabBytes = null;
  var installedLibs = {};
  var tzLoaded = false;
  var pyflakesLoaded = false;
  var currentRunId = 0;
  var outBuf = '';
  var outCls = null;
  var outTimer = null;
  var outLastFlush = 0;
  var outTotal = 0;
  var outTruncated = false;
  var OUT_LIMIT = 500000;

  function post(m) { self.postMessage(m); }

  function flushOut() {
    if (outTimer) { clearTimeout(outTimer); outTimer = null; }
    outLastFlush = Date.now();
    if (outBuf) {
      post({ type: 'out', id: currentRunId, text: outBuf, cls: outCls });
      outBuf = '';
      outCls = null;
    }
  }

  function appendOut(text, cls) {
    if (outTotal >= OUT_LIMIT) { outTruncated = true; return; }
    if (outTotal + text.length > OUT_LIMIT) {
      text = text.slice(0, OUT_LIMIT - outTotal);
      outTruncated = true;
    }
    outTotal += text.length;
    if (outCls !== cls) flushOut();
    outCls = cls;
    outBuf += text;
    /* 無限ループ中はWorkerのタイマーが動かないため、行の終わりでは
       同期的に送る（途中までの出力が画面に残る）。大量出力のときは
       50ms間隔に間引いて、画面側が詰まらないようにする */
    if (outBuf.length >= 4096) flushOut();
    else if (text.indexOf('\n') >= 0 && Date.now() - outLastFlush >= 50) flushOut();
    else if (!outTimer) outTimer = setTimeout(flushOut, 60);
  }

  function note(text, cls) {
    flushOut();
    post({ type: 'note', id: currentRunId, text: text, cls: cls || 'csys' });
  }

  /* 保存系（save_fileなど）は画面側へ依頼する */
  self.__gengoWorkerSave = function (kind, filename, payload, extra) {
    flushOut();
    post({ type: 'save', id: currentRunId, kind: kind, filename: filename, payload: payload, extra: extra });
  };

  /* API通信の開始／終了を画面側へ知らせる（通信中はタイムアウトを数えない） */
  self.__gengoWorkerNet = function (delta) {
    flushOut();
    post({ type: 'net', id: currentRunId, delta: delta });
  };

  function jsInput(promptText) {
    if (!sabI32) {
      throw new Error('input() はこの実行方式では使えません。input() を使うプログラムは、画面側の従来方式で実行してください。');
    }
    flushOut();
    Atomics.store(sabI32, 0, 0);
    post({ type: 'input-request', id: currentRunId, prompt: promptText ? String(promptText) : '' });
    Atomics.wait(sabI32, 0, 0);
    var len = Atomics.load(sabI32, 1);
    var bytes = sabBytes.slice(0, len);
    Atomics.store(sabI32, 0, 0);
    return new TextDecoder().decode(bytes);
  }
  self.__js_input = jsInput;

  /* 実行前置き（PY_RUN_PRELUDE）のうち、画面（document）が無いWorkerでは
     働かない部分を、画面側への依頼に置き換える追加コード */
  var SUPPLEMENT = [
    '# 出力を逐次表示する（無限ループでも途中までのprintが画面に残る）',
    'try:',
    '    import sys as _gw_sys0',
    '    _gw_sys0.stdout.reconfigure(line_buffering=True)',
    '    _gw_sys0.stderr.reconfigure(line_buffering=True)',
    'except Exception:',
    '    pass',
    'try:',
    '    import json as _gw_json',
    '    import csv as _gw_csv',
    '    import io as _gw_io',
    '    import html as _gw_html',
    '    import math as _gw_math',
    '    from js import __gengoWorkerSave as _gw_save',
    '',
    '    def save_file(filename, text):',
    "        _gw_save('file', str(filename), str(text), 'text/html;charset=utf-8')",
    '',
    '    def save_text(filename, text):',
    "        _gw_save('file', str(filename), str(text), 'text/plain;charset=utf-8')",
    '',
    '    def save_csv(filename, header, rows):',
    '        _buf = _gw_io.StringIO()',
    '        _w = _gw_csv.writer(_buf)',
    '        if header:',
    '            _w.writerow(header)',
    '        for _r in rows:',
    '            _w.writerow(_r)',
    "        _gw_save('file', str(filename), '\\ufeff' + _buf.getvalue(), 'text/csv;charset=utf-8')",
    '',
    '    def _gw_cell(_v):',
    '        if _v is None or isinstance(_v, (str, bool, int)):',
    '            return _v',
    '        if isinstance(_v, float):',
    '            return _v if _gw_math.isfinite(_v) else str(_v)',
    '        return str(_v)',
    '',
    '    def save_excel(filename, table):',
    '        _norm = [[_gw_cell(_c) for _c in _row] for _row in table]',
    "        _gw_save('excel', str(filename), _gw_json.dumps(_norm, ensure_ascii=False), '')",
    '',
    '    def save_word(filename, title, rows):',
    "        _gw_save('word', str(filename), str(title), _gw_json.dumps([str(_r) for _r in rows], ensure_ascii=False))",
    '',
    '    def save_pdf(filename, title, lines):',
    "        _body = '<br>'.join(_gw_html.escape(str(_x)) for _x in lines)",
    '        _html = \'<h1 style="font-size:20px;">\' + _gw_html.escape(str(title)) + \'</h1><div style="font-size:13px;line-height:1.8;">\' + _body + \'</div>\'',
    "        _gw_save('pdf', str(filename), _html, '')",
    '',
    '    def save_pdf_html(filename, html_text):',
    "        _gw_save('pdf', str(filename), str(html_text), '')",
    'except Exception:',
    '    pass',
    '',
    'try:',
    '    from js import __gengoWorkerNet as _gw_net',
    '    from js import XMLHttpRequest as _gw_XHR',
    '',
    '    def __fetch_sync(url, method=\'GET\', body=None, headers=None):',
    '        _gw_net(1)',
    '        try:',
    '            _xhr = _gw_XHR.new()',
    '            _xhr.open(method, url, False)',
    '            if headers:',
    '                for _hk, _hv in dict(headers).items():',
    '                    try:',
    '                        _xhr.setRequestHeader(str(_hk), str(_hv))',
    '                    except Exception:',
    '                        pass',
    '            if body is None:',
    '                _xhr.send()',
    '            else:',
    '                _xhr.send(body)',
    '            _status = int(_xhr.status or 0)',
    '            if _status == 0:',
    "                raise OSError('APIに接続できませんでした（ネットワークエラー・時間切れの可能性、またはAPI側がブラウザからのアクセスを許可していない可能性があります）')",
    '            return str(_xhr.responseText), _status',
    '        finally:',
    '            _gw_net(-1)',
    'except Exception:',
    '    pass',
    '',
    'try:',
    '    _gw_orig_api_get = api_get',
    '',
    '    async def api_get(url):',
    '        from js import __gengoWorkerNet as _gw_net2',
    '        _gw_net2(1)',
    '        try:',
    '            return await _gw_orig_api_get(url)',
    '        finally:',
    '            _gw_net2(-1)',
    'except Exception:',
    '    pass',
    ''
  ].join('\n');

  async function init(msg) {
    preludeSrc = msg.prelude || '';
    if (msg.sab) {
      sabI32 = new Int32Array(msg.sab, 0, 2);
      sabBytes = new Uint8Array(msg.sab, 8);
    }
    var files = {};
    var types = {
      'pyodide.asm.wasm': 'application/wasm',
      'python_stdlib.zip': 'application/zip',
      'pyodide-lock.json': 'application/json',
      'pyodide.asm.js': 'text/javascript'
    };
    Object.keys(msg.files || {}).forEach(function (name) {
      files[name] = new Uint8Array(msg.files[name]);
    });

    /* 同梱ファイルの取得を横取りして、渡されたデータで応答する（外部通信なし）。
       それ以外の取得（ユーザーのAPI通信・追加ライブラリ取得）はそのまま通す。 */
    var origFetch = self.fetch.bind(self);
    self.fetch = async function (input, initOpt) {
      var url = (typeof input === 'string') ? input : ((input && input.url) || String(input || ''));
      var base = url.split('?')[0].split('/').pop();
      if (files[base] && (url.indexOf('offline.local') >= 0 || url.indexOf('cdn.jsdelivr.net') >= 0)) {
        return new Response(files[base].slice(), {
          status: 200,
          headers: { 'Content-Type': types[base] || 'application/octet-stream' }
        });
      }
      /* 同梱外パッケージは追加ライブラリ取得のときだけ公式配布元から取る */
      if (url.indexOf('offline.local') >= 0 && base) {
        return origFetch('https://cdn.jsdelivr.net/pyodide/v0.26.4/full/' + base, initOpt);
      }
      return origFetch(input, initOpt);
    };

    var bin = atob(msg.asmB64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    if (typeof DecompressionStream !== 'undefined') {
      var stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    }
    var asmText = new TextDecoder().decode(bytes);
    files['pyodide.asm.js'] = new TextEncoder().encode(asmText);
    (0, eval)(asmText);
    (0, eval)(msg.pyodideJsSrc);
    if (typeof self.loadPyodide !== 'function') throw new Error('loadPyodide を読み込めませんでした');
    pyodide = await self.loadPyodide({
      indexURL: 'https://offline.local/pyodide/',
      stdin: function () {
        var v = jsInput('');
        return v ? v + '\n' : null;
      }
    });
    pyodide.globals.set('__js_input', jsInput);
    await pyodide.runPythonAsync("import builtins\nbuiltins.input = lambda prompt='': __js_input(prompt)\n");
    post({ type: 'ready' });
  }

  async function ensureLibs(libs) {
    var list = libs || [];
    for (var i = 0; i < list.length; i++) {
      var lib = list[i];
      if (!lib || !lib.name || installedLibs[lib.name]) continue;
      note('（追加ライブラリ「' + lib.name + '」を実行用エンジンにも入れています…）\n');
      try {
        if (lib.builtin) {
          await pyodide.loadPackage(lib.name);
          if (!pyodide.loadedPackages || !pyodide.loadedPackages[String(lib.name).toLowerCase()]) {
            throw new Error('ネットから取得できませんでした');
          }
        } else {
          await pyodide.loadPackage('micropip');
          var mp = pyodide.pyimport('micropip');
          await mp.install(lib.name);
          var installedNames = JSON.parse(await pyodide.runPythonAsync(
            "import micropip, json; json.dumps(list(micropip.list().keys()))"));
          var normName = function (s) { return String(s).toLowerCase().replace(/[-_.]+/g, '-'); };
          if (!installedNames.some(function (x) { return normName(x) === normName(lib.name); })) {
            throw new Error('ネットから取得できませんでした');
          }
        }
        installedLibs[lib.name] = true;
      } catch (e) {
        note('⚠ 追加ライブラリ「' + lib.name + '」を実行用エンジンに入れられませんでした：' +
          String((e && e.message) || e).slice(0, 160) +
          '\n（このライブラリを import するとエラーになります。ネット接続とライブラリ名を確認してください）\n', 'cerr');
      }
    }
  }

  async function run(msg) {
    currentRunId = msg.id;
    outTotal = 0;
    outTruncated = false;
    outBuf = '';
    outCls = null;
    var outDecoder = new TextDecoder();
    var errDecoder = new TextDecoder();
    pyodide.setStdout({ write: function (buf) { appendOut(outDecoder.decode(buf, { stream: true }), null); return buf.length; } });
    pyodide.setStderr({ write: function (buf) { appendOut(errDecoder.decode(buf, { stream: true }), 'cerr'); return buf.length; } });

    await ensureLibs(msg.libs);
    if (msg.needTz && !tzLoaded) {
      try {
        await pyodide.loadPackage('tzdata');
        tzLoaded = true;
        note('（タイムゾーンデータを読み込みました）\n');
      } catch (e) {
        note('⚠ タイムゾーンデータを読み込めませんでした。zoneinfo を使うとエラーになることがあります。\n', 'cerr');
      }
    }
    if (msg.needPyflakes && !pyflakesLoaded) {
      try {
        await pyodide.loadPackage('https://offline.local/pyodide/pyflakes-4.1.0-py2.py3-none-any.whl');
        pyflakesLoaded = true;
      } catch (e) {
        note('⚠ pyflakes を実行用エンジンに入れられませんでした。import pyflakes はエラーになります。\n', 'cerr');
      }
    }

    /* 全タブを仮想ファイルシステムへ書く（別タブを import できるように） */
    try {
      var tabFiles = msg.tabFiles || {};
      var mods = Object.keys(tabFiles).map(function (fn) { return fn.replace(/\.py$/, ''); });
      var pyMap = pyodide.toPy(tabFiles);
      var pyMods = pyodide.toPy(mods);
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
    } catch (e) { /* タブ書き込みに失敗しても、現在のコードの実行は続ける */ }

    post({ type: 'exec-start', id: msg.id });
    var freshGlobals = pyodide.toPy({ __name__: '__main__' });
    try {
      try { await pyodide.runPythonAsync(preludeSrc, { globals: freshGlobals }); } catch (e) {}
      try { await pyodide.runPythonAsync(SUPPLEMENT, { globals: freshGlobals }); } catch (e) {}
      await pyodide.runPythonAsync(msg.code, { globals: freshGlobals });
      try { await pyodide.runPythonAsync('import sys as _gw_sys; _gw_sys.stdout.flush(); _gw_sys.stderr.flush()'); } catch (e) {}
      flushOut();
      post({ type: 'done', id: msg.id, ok: true, truncated: outTruncated });
    } catch (e) {
      try { await pyodide.runPythonAsync('import sys as _gw_sys; _gw_sys.stdout.flush(); _gw_sys.stderr.flush()'); } catch (e2) {}
      flushOut();
      post({ type: 'done', id: msg.id, ok: false, truncated: outTruncated, message: String((e && e.message) || e) });
    } finally {
      try { freshGlobals.destroy(); } catch (e) {}
    }
  }

  self.onmessage = function (ev) {
    var m = ev.data || {};
    if (m.type === 'init') {
      init(m).catch(function (e) {
        post({ type: 'init-error', message: String((e && e.message) || e) });
      });
    } else if (m.type === 'run') {
      run(m).catch(function (e) {
        flushOut();
        post({ type: 'done', id: m.id, ok: false, truncated: outTruncated, message: String((e && e.message) || e) });
      });
    }
  };
}

async function getPyodideJsSrc() {
  if (typeof window.__gengoPyodideJsSrc === 'string' && window.__gengoPyodideJsSrc) {
    return window.__gengoPyodideJsSrc;
  }
  if (pyodideJsSrcCache) return pyodideJsSrcCache;
  try {
    const r = await fetch('lib/pyodide.js');
    if (r && r.ok) {
      const text = await r.text();
      if (text && text.indexOf('loadPyodide') >= 0) {
        pyodideJsSrcCache = text;
        return text;
      }
    }
  } catch (e) { /* file:// では読めないことがある。その場合はフォールバックする */ }
  return null;
}

function destroyPyRunWorker(cur) {
  if (cur && cur.worker) {
    try { cur.worker.terminate(); } catch (e) {}
    cur.worker = null;
  }
  if (cur && cur.workerUrl) {
    try { URL.revokeObjectURL(cur.workerUrl); } catch (e) {}
    cur.workerUrl = null;
  }
  if (pyRunWorker) {
    try { pyRunWorker.terminate(); } catch (e) {}
    pyRunWorker = null;
  }
  if (pyRunWorkerUrl) {
    try { URL.revokeObjectURL(pyRunWorkerUrl); } catch (e) {}
    pyRunWorkerUrl = null;
  }
  pyRunWorkerReady = false;
  pyRunSab = null;
}

async function createPyRunWorker(cur) {
  if (typeof Worker === 'undefined') throw new Error('このブラウザはWeb Workerに対応していません');
  await ensureOfflineData();
  if (typeof window.__offlineFile !== 'function' || !window.__offlineAsmB64) {
    throw new Error('同梱データ（lib/offline-data.js）を読み込めていません');
  }
  const src = await getPyodideJsSrc();
  if (cur.finished || cur.id !== pyRunSeq) throw new Error('強制停止されました');
  if (!src) throw new Error('実行エンジンの読み込み部品（js/py-run-worker.js）が見つかりません');

  const files = {};
  const transfer = [];
  for (const name of PY_RUN_OFFLINE_FILES) {
    const bytes = await window.__offlineFile(name);
    const copy = bytes.slice();
    files[name] = copy.buffer;
    transfer.push(copy.buffer);
  }
  if (cur.finished || cur.id !== pyRunSeq) throw new Error('強制停止されました');
  const sab = pyRunSabAvailable() ? new SharedArrayBuffer(8 + 65536) : null;
  const workerSrc = '(' + gengoPyRunWorkerMain.toString() + ')();';
  const url = URL.createObjectURL(new Blob([workerSrc], { type: 'text/javascript' }));
  let worker;
  try {
    worker = new Worker(url);
  } catch (e) {
    try { URL.revokeObjectURL(url); } catch (e2) {}
    throw new Error('Web Workerを起動できませんでした：' + String((e && e.message) || e));
  }
  cur.worker = worker;
  cur.workerUrl = url;

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('実行用エンジンの準備が' + (PY_RUN_INIT_TIMEOUT_MS / 1000) + '秒以内に終わりませんでした'));
    }, PY_RUN_INIT_TIMEOUT_MS);
    worker.onmessage = (ev) => {
      const m = ev.data || {};
      if (m.type === 'ready') { clearTimeout(timer); resolve(); }
      else if (m.type === 'init-error') { clearTimeout(timer); reject(new Error(m.message || '初期化に失敗しました')); }
      else handlePyRunMessage(m);
    };
    worker.onerror = (e) => {
      clearTimeout(timer);
      reject(new Error((e && e.message) || 'Workerでエラーが発生しました'));
    };
    worker.postMessage({
      type: 'init',
      pyodideJsSrc: src,
      asmB64: window.__offlineAsmB64,
      prelude: PY_RUN_PRELUDE,
      files: files,
      sab: sab
    }, transfer);
  });

  if (cur.finished || cur.id !== pyRunSeq) { /* 準備中に強制停止された */
    try { worker.terminate(); } catch (e) {}
    try { URL.revokeObjectURL(url); } catch (e) {}
    cur.worker = null;
    cur.workerUrl = null;
    throw new Error('強制停止されました');
  }
  pyRunWorker = worker;
  pyRunWorkerUrl = url;
  pyRunSab = sab;
  pyRunWorkerReady = true;
  cur.worker = null;
  cur.workerUrl = null;
  worker.onmessage = (ev) => handlePyRunMessage(ev.data || {});
  worker.onerror = (e) => handlePyRunWorkerError(e);
}

function pausePyRunExec(cur) {
  if (cur.phase === 'exec' && cur.pauseCount === 0) {
    cur.execActiveMs += Date.now() - cur.lastResume;
  }
  cur.pauseCount++;
}

function resumePyRunExec(cur) {
  cur.pauseCount = Math.max(0, cur.pauseCount - 1);
  if (cur.pauseCount === 0) cur.lastResume = Date.now();
}

function finishPyRun(cur, result) {
  if (!cur || cur.finished) return;
  cur.finished = true;
  if (result.kind === 'timeout' || result.kind === 'stopped' ||
      result.kind === 'net-timeout' || result.kind === 'prep-timeout' ||
      result.kind === 'crash' || result.kind === 'crash-before-exec') {
    destroyPyRunWorker(cur);
  }
  if (cur.resolve) cur.resolve(result);
}

function pyRunTick(cur) {
  if (cur.finished) return;
  const now = Date.now();
  if (cur.phase === 'prep' && now > cur.prepDeadline) {
    finishPyRun(cur, { kind: 'prep-timeout' });
    return;
  }
  if (cur.phase === 'exec') {
    if (cur.netCount > 0 && now - cur.netSince > PY_RUN_NET_TIMEOUT_MS) {
      finishPyRun(cur, { kind: 'net-timeout' });
      return;
    }
    const active = cur.execActiveMs + (cur.pauseCount > 0 ? 0 : now - cur.lastResume);
    if (active > PY_RUN_TIMEOUT_MS) finishPyRun(cur, { kind: 'timeout' });
  }
}

function handleWorkerSave(m) {
  try {
    if (m.kind === 'file') {
      window.__saveBlob(m.filename, new Blob([m.payload], { type: m.extra || 'text/plain;charset=utf-8' }));
    } else if (m.kind === 'excel') {
      window.__makeExcel(JSON.parse(m.payload), m.filename);
    } else if (m.kind === 'word') {
      window.__makeWord(m.filename, m.payload, JSON.parse(m.extra || '[]'));
    } else if (m.kind === 'pdf') {
      window.__makePdf(m.payload, m.filename);
    }
  } catch (e) {
    outAppend('⚠ ファイル保存に失敗しました：' + String((e && e.message) || e) + '\n', 'cerr');
  }
}

function handlePyRunMessage(m) {
  const cur = pyRunCurrent;
  if (!cur || m.id !== cur.id) {
    if (m.type === 'save') handleWorkerSave(m);
    return;
  }
  if (m.type === 'out') {
    outAppend(m.text, m.cls || undefined);
  } else if (m.type === 'note') {
    outAppend(m.text, m.cls || 'csys');
  } else if (m.type === 'save') {
    handleWorkerSave(m);
  } else if (m.type === 'net') {
    if (m.delta > 0) {
      if (cur.netCount === 0) {
        cur.netSince = Date.now();
        pausePyRunExec(cur);
        if (!cur.netNoted) {
          cur.netNoted = true;
          outAppend('（通信中です。応答を待っています。止める場合は「⏹ 強制停止」を押してください）\n', 'csys');
        }
      }
      cur.netCount++;
    } else {
      cur.netCount = Math.max(0, cur.netCount - 1);
      if (cur.netCount === 0) resumePyRunExec(cur);
    }
  } else if (m.type === 'input-request') {
    pausePyRunExec(cur);
    const v = window.prompt(m.prompt || '入力してください');
    if (pyRunSab) {
      const i32 = new Int32Array(pyRunSab, 0, 2);
      const bytes = new TextEncoder().encode(v === null ? '' : v).slice(0, 65536);
      new Uint8Array(pyRunSab, 8).set(bytes);
      Atomics.store(i32, 1, bytes.length);
      Atomics.store(i32, 0, 1);
      Atomics.notify(i32, 0);
    }
    resumePyRunExec(cur);
  } else if (m.type === 'exec-start') {
    cur.phase = 'exec';
    cur.execActiveMs = 0;
    cur.pauseCount = 0;
    cur.netCount = 0;
    cur.lastResume = Date.now();
  } else if (m.type === 'done') {
    finishPyRun(cur, { kind: 'done', ok: !!m.ok, message: m.message || '', truncated: !!m.truncated });
  }
}

function handlePyRunWorkerError(e) {
  const cur = pyRunCurrent;
  const message = String((e && e.message) || '不明なエラー');
  if (cur && !cur.finished) {
    if (cur.phase === 'exec') finishPyRun(cur, { kind: 'crash', message: message });
    else finishPyRun(cur, { kind: 'crash-before-exec', message: message });
  } else {
    destroyPyRunWorker(null);
  }
}

async function runPythonInWorker(code, tabInfo) {
  const cur = {
    id: ++pyRunSeq,
    phase: 'init',
    finished: false,
    execActiveMs: 0,
    lastResume: Date.now(),
    pauseCount: 0,
    netCount: 0,
    netSince: 0,
    netNoted: false,
    prepDeadline: Date.now() + PY_RUN_PREP_TIMEOUT_MS,
    timer: null,
    resolve: null,
    worker: null,
    workerUrl: null
  };
  const donePromise = new Promise(r => { cur.resolve = r; });
  pyRunCurrent = cur;
  cur.timer = setInterval(() => pyRunTick(cur), 200);
  try {
    if (!pyRunWorkerReady) {
      outAppend('（実行用エンジンを準備しています。初回だけ少し時間がかかります）\n', 'csys');
      const created = createPyRunWorker(cur);
      created.catch(() => {}); /* 強制停止と競合した場合の未処理エラーを防ぐ */
      const race = await Promise.race([
        created.then(() => 'created', err => ({ error: err })),
        donePromise
      ]);
      if (race && race.kind) return race; /* 準備中に強制停止された */
      if (race && race.error) throw race.error;
    }
    if (cur.finished) return await donePromise;
    cur.phase = 'prep';
    cur.prepDeadline = Date.now() + PY_RUN_PREP_TIMEOUT_MS;
    pyRunWorker.postMessage({
      type: 'run',
      id: cur.id,
      code: code,
      tabFiles: tabInfo.map,
      needTz: /zoneinfo/.test(tabInfo.allCode),
      needPyflakes: /\bpyflakes\b/.test(tabInfo.allCode),
      libs: loadSavedLibs()
    });
    return await donePromise;
  } catch (e) {
    if (cur.finished) return await donePromise;
    destroyPyRunWorker(cur);
    pyRunWorkerUnavailable = String((e && e.message) || e);
    return { kind: 'init-failed', message: pyRunWorkerUnavailable };
  } finally {
    clearInterval(cur.timer);
    if (pyRunCurrent === cur) pyRunCurrent = null;
  }
}

btnRunEl.addEventListener('click', async () => {
  if (pyRunBusy) return;
  if (!pyReady) {
    pyRunBusy = true;
    try { await ensurePyodideInit(); } finally { pyRunBusy = false; }
    if (!pyReady) { alert('Pythonの読み込みに失敗しました。基本チェックだけ使えます。'); return; }
  }
  pyRunBusy = true;
  setPyRunUi(true, true);
  consoleBox.innerHTML = '';
  outAppend('▶ 実行中…\n', 'csys');
  try {
    const code = editor.value;
    const tabInfo = collectTabFilesForRun();
    const mainReasons = pyRunNeedsMain(tabInfo.allCode);
    if (mainReasons.length) {
      setPyRunUi(true, false);
      outAppend('（' + mainReasons.join('・') + 'プログラムのため、従来方式（画面側）で実行します。無限ループの場合は画面が固まることがあります）\n', 'csys');
      await runPythonOnMain(code);
    } else if (pyRunWorkerUnavailable) {
      setPyRunUi(true, false);
      outAppend('（実行用エンジン（Worker）を起動できなかったため、従来方式で実行します。理由：' + pyRunWorkerUnavailable + '／無限ループの場合は画面が固まることがあります）\n', 'csys');
      await runPythonOnMain(code);
    } else {
      const r = await runPythonInWorker(code, tabInfo);
      if (r.kind === 'init-failed' || r.kind === 'crash-before-exec') {
        setPyRunUi(true, false);
        outAppend('⚠ 実行用エンジン（Worker）を起動できませんでした（' + r.message + '）。従来方式で実行します（無限ループの場合は画面が固まることがあります）。\n', 'cerr');
        await runPythonOnMain(code);
      } else if (r.kind === 'done') {
        if (r.truncated) outAppend('\n（出力が多すぎるため、途中から表示を省略しました）\n', 'csys');
        if (r.ok) {
          outAppend('\n✅ 実行が終わりました', 'csys');
        } else {
          const msg = String(r.message || '');
          outAppend('\n' + msg + '\n', 'cerr');
          const lines = msg.split('\n').filter(l => l.trim());
          const last = lines.length ? lines[lines.length - 1] : '';
          const hint = runtimeHint(last);
          if (hint) outAppend('💡 ' + hint, 'csys');
        }
      } else if (r.kind === 'timeout') {
        outAppend('\n⏱ 実行時間が' + (PY_RUN_TIMEOUT_MS / 1000) + '秒を超えたので、自動で止めました（無限ループの可能性があります）。途中までの出力は上に残っています。\n', 'cerr');
        outAppend('💡 繰り返しの条件や、変数を増やす書き忘れ（i += 1 など）を確認してください。次に「▶ 実行する」を押すと、エンジンを作り直して実行できます（プログラムが作った仮ファイルは消えます）。', 'csys');
      } else if (r.kind === 'stopped') {
        outAppend('\n⏹ 強制停止しました。途中までの出力は上に残っています。\n', 'cerr');
        outAppend('次に「▶ 実行する」を押すと、エンジンを作り直して実行できます（プログラムが作った仮ファイルは消えます）。', 'csys');
      } else if (r.kind === 'net-timeout') {
        outAppend('\n⏱ 通信の応答が' + (PY_RUN_NET_TIMEOUT_MS / 1000) + '秒以上返ってこなかったので、実行を止めました。途中までの出力は上に残っています。\n', 'cerr');
        outAppend('💡 ネット接続やAPIのアドレスを確認して、もう一度実行してください。', 'csys');
      } else if (r.kind === 'prep-timeout') {
        outAppend('\n⏱ 実行の準備（追加ライブラリの取得など）が' + (PY_RUN_PREP_TIMEOUT_MS / 1000) + '秒を超えたので、止めました。\n', 'cerr');
        outAppend('💡 ネット接続を確認して、もう一度「▶ 実行する」を押してください。', 'csys');
      } else if (r.kind === 'crash') {
        outAppend('\n❌ 実行エンジンでエラーが発生したため、実行を止めました：' + r.message + '\n', 'cerr');
        outAppend('もう一度「▶ 実行する」を押すと、エンジンを作り直して実行できます。', 'csys');
      }
    }
  } finally {
    pyRunBusy = false;
    setPyRunUi(false, false);
  }
});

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
  if (!pyReady) {
    await ensurePyodideInit();
    if (!pyReady) { alert('Pythonの読み込みに失敗しました。基本チェックだけ使えます。'); return; }
  }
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

document.getElementById('btnFullSample').addEventListener('click', async () => {
  pushHistory(editor.value);
  editor.value = document.getElementById('sampleFullSystem').textContent;
  pushHistory(editor.value);
  titleInput.value = 'japan_stock_analysis_complete';
  fixLogBox.style.display = 'none';
  await runFullCheck();
});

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
window.__saveNotice = function (msg) {
  let el = document.getElementById('gengoSaveNotice');
  if (!el) {
    el = document.createElement('div');
    el.id = 'gengoSaveNotice';
    el.setAttribute('role', 'status');
    el.style.cssText = 'position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:10001;max-width:min(92vw,640px);padding:10px 16px;border-radius:8px;background:var(--surface);color:var(--text);border:1.5px solid var(--border-strong);box-shadow:0 6px 24px rgba(0,0,0,.3);font-size:13.5px;line-height:1.6;';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.style.display = '';
  clearTimeout(window.__saveNoticeTimer);
  window.__saveNoticeTimer = setTimeout(() => { el.style.display = 'none'; }, 7000);
};
window.__saveBlobToFolder = async function (filename, blob) {
  const handle = window.__saveDirHandle;
  if (!handle) return false;
  try {
    let perm = await handle.queryPermission({ mode: 'readwrite' });
    if (perm !== 'granted' && handle.requestPermission) {
      try { perm = await handle.requestPermission({ mode: 'readwrite' }); } catch (e) { /* ユーザー操作外では許可を求められない */ }
    }
    if (perm !== 'granted') return false;
    const fh = await handle.getFileHandle(filename, { create: true });
    const writable = await fh.createWritable();
    await writable.write(blob);
    await writable.close();
    return true;
  } catch (e) { return false; }
};
window.__saveBlob = async function (filename, blob) {
  const hadFolder = !!window.__saveDirHandle;
  const ok = await window.__saveBlobToFolder(filename, blob);
  if (!ok) {
    window.__downloadBlob(filename, blob);
    if (hadFolder) {
      window.__saveNotice('⚠ 保存先フォルダ「' + window.__saveDirHandle.name + '」へ保存できなかったため、通常のダウンロードで保存しました（' + filename + '）。フォルダの許可を再確認するか、「📁 保存先フォルダ」で選び直してください。');
      __folderLabel(true);
    }
  } else {
    __folderLabel(false);
  }
  return ok;
};

function __idbOpen() {
  return new Promise((res, rej) => {
    const req = indexedDB.open('pychecker', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('kv');
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}

async function __idbSet(key, value) {
  try {
    const db = await __idbOpen();
    db.transaction('kv', 'readwrite').objectStore('kv').put(value, key);
  } catch (e) {}
}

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

async function __idbDel(key) {
  try {
    const db = await __idbOpen();
    db.transaction('kv', 'readwrite').objectStore('kv').delete(key);
  } catch (e) {}
}
function __folderLabel(failed) {
  const el = document.getElementById('folderName');
  const btn = document.getElementById('btnFolder');
  const clearBtn = document.getElementById('btnFolderClear');
  if (el) {
    el.textContent = window.__saveDirHandle
      ? (failed ? '⚠ フォルダへ保存できませんでした（ダウンロード保存）：' : '保存先フォルダ：') + window.__saveDirHandle.name
      : '';
  }
  if (btn) btn.textContent = window.__saveDirHandle ? '📁 保存先フォルダを変更' : '📁 保存先フォルダ';
  if (clearBtn) clearBtn.style.display = window.__saveDirHandle ? '' : 'none';
  if (window.__gengoSyncSaveButtons) window.__gengoSyncSaveButtons();
}
window.__folderLabel = __folderLabel;
document.getElementById('btnFolder').addEventListener('click', async () => {
  if (!window.showDirectoryPicker) {
    alert('このブラウザではフォルダ指定に対応していません（Chrome／Edgeで開いてください）。指定がない場合は通常のダウンロードで保存されます。');
    return;
  }
  try {
    const handle = await window.showDirectoryPicker();
    const perm = await handle.requestPermission({ mode: 'readwrite' });
    if (perm !== 'granted') { alert('フォルダへの書き込みが許可されませんでした。保存先は変更していません。'); return; }
    window.__saveDirHandle = handle;
    __idbSet('saveDir', handle);
    __folderLabel(false);
    window.__saveNotice('📁 保存先フォルダを「' + handle.name + '」にしました。コード・テキスト・バイナリ・SSH設定などの保存がこのフォルダに入ります。');
  } catch (e) { /* 選択をキャンセルした場合は何もしない */ }
});
const __btnFolderClear = document.getElementById('btnFolderClear');
if (__btnFolderClear) __btnFolderClear.addEventListener('click', () => {
  window.__saveDirHandle = null;
  __idbDel('saveDir');
  __folderLabel(false);
  window.__saveNotice('📁 保存先フォルダの指定を解除しました。今後は通常のダウンロードで保存されます。');
});
(async () => {
  const saved = await __idbGet('saveDir');
  if (saved) { window.__saveDirHandle = saved; __folderLabel(); }
})();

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
    
    const altName = String(filename).replace(/\.pdf$/i, '.html');
    try {
      const blob = new Blob([htmlText], { type: 'text/html;charset=utf-8' });
      await window.__saveBlob(altName, blob);
    } catch (e2) {}
    window.__noteSaveFormat('PDF', 'HTML', altName);
    return false;
  }
};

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

window.__makeWord = function (filename, title, rows) {
  const escXml = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const para = (text, bold, size) => '<w:p><w:r><w:rPr>' + (bold ? '<w:b/>' : '') + '<w:sz w:val="' + size + '"/><w:szCs w:val="' + size + '"/></w:rPr><w:t xml:space="preserve">' + escXml(text) + '</w:t></w:r></w:p>';
  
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
  fixLogBox.innerHTML = (summary.indexOf('⚠')===0 ? '🤖 ' : '🤖 自動作成しました：') + esc(summary) + (summary.indexOf('⚠')===0 ? '' : '<br>そのまま「▶ 実行」できます。直したいところがあれば、手で直すか、概要を変えて作り直してください。');
  await runFullCheck();
});

document.getElementById('typeSelect').addEventListener('change', (e) => {
  if (e.target.value) {
    document.getElementById('genText').value = e.target.value;
    document.getElementById('btnGenerate').click();
  }
});

function shareBytesToB64(bytes) {
  let bin = '';
  const CH = 0x8000;
  for (let i = 0; i < bytes.length; i += CH) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function shareB64ToBytes(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function shareStreamThrough(bytes, stream) {
  const buf = await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer();
  return new Uint8Array(buf);
}

const SHARE_MODES = ['python', 'c', 'web', 'kotlin', 'java', 'javascript', 'sql', 'css'];
const SHARE_MODE_LABELS = { python: 'Python', c: 'C言語', web: 'Web', kotlin: 'Kotlin', java: 'Java', javascript: 'JavaScript', sql: 'SQL', css: 'CSS' };
async function encodeShareData(title, code, mode) {
  const m = SHARE_MODES.indexOf(mode) >= 0 ? mode : 'python';
  const raw = new TextEncoder().encode(JSON.stringify({ t: title, c: code, m: m }));
  if (typeof CompressionStream !== 'undefined') {
    try {
      const packed = await shareStreamThrough(raw, new CompressionStream('gzip'));
      if (packed.length < raw.length) return 'z' + shareBytesToB64(packed);
    } catch (e) {  }
  }
  return 'p' + shareBytesToB64(raw);
}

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
  return { title: typeof obj.t === 'string' ? obj.t : '', code: obj.c, mode: SHARE_MODES.indexOf(obj.m) >= 0 ? obj.m : 'python' };
}
async function makeShareLink() {
  const mode = window.__gengoMode || 'python';
  if (SHARE_MODES.indexOf(mode) < 0) { alert('共有リンクは、プログラム系のモード（Python／C言語／Web／Kotlin／Java／JavaScript／SQL／CSS）で使えます。'); return; }
  const data = await encodeShareData(titleInput.value, editor.value, mode);
  const url = location.href.split('#')[0] + '#c=' + data;
  if (url.length > 8000) alert('⚠ リンクが長くなります（約' + url.length + '文字）。ブラウザや送り先によっては開けない場合があります。');
  let copied = false;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try { await navigator.clipboard.writeText(url); copied = true; } catch (e) {}
  }
  if (copied) alert('共有リンクをコピーしました。このリンクを開くと、確認のうえで' + SHARE_MODE_LABELS[mode] + 'モードに切り替えて、今のプログラムが読み込まれます。');
  else window.prompt('共有リンクです（コピーして使ってください）', url);
}
document.getElementById('btnShare').addEventListener('click', makeShareLink);
document.querySelectorAll('.btnShareMode').forEach(b => b.addEventListener('click', makeShareLink));

let shareLoadBusy = false;
async function loadFromShareHash() {
  const m = location.hash.match(/^#c=([A-Za-z0-9\-_]+)$/);
  if (!m || shareLoadBusy) return;
  shareLoadBusy = true;
  try {
    const data = await decodeShareData(m[1]);
    const curMode = window.__gengoMode || 'python';
    const modeDiff = curMode !== data.mode;
    const overwrite = editor.value.trim() !== '' && editor.value !== data.code;
    if (modeDiff || overwrite) {
      const msg = '共有リンクの内容（' + SHARE_MODE_LABELS[data.mode] + 'モード' +
        (data.title ? '「' + data.title + '」' : '') + '）を開きますか？' +
        (modeDiff ? '\n現在の' + (SHARE_MODE_LABELS[curMode] || curMode) + 'モードから切り替えます。' : '') +
        '\n現在のタブの内容は置き換わります（「⏪ 戻る」で元に戻せます）。';
      if (!window.confirm(msg)) {
        try { history.replaceState(null, '', location.href.split('#')[0]); } catch (e) {}
        return;
      }
    }
    if (modeDiff && typeof gengoSetMode === 'function') gengoSetMode(data.mode);
    pushHistory(editor.value);
    editor.value = data.code;
    if (data.title) {
      titleInput.value = data.title;
      titleInput.dispatchEvent(new Event('input', { bubbles: true }));
    }
    pushHistory(data.code);
    if (typeof renderTabs === 'function') renderTabs();
    if (typeof saveTabs === 'function') saveTabs();
    renderEditor();
    await runFullCheck();
  } catch (e) {
    alert('共有リンクを読み込めませんでした。リンクが途中で切れていないか確認してください。');
  } finally { shareLoadBusy = false; }
}
window.__encodeShareData = encodeShareData;
window.__decodeShareData = decodeShareData;
/* 保存モードの復元（後続スクリプト）で上書きされないよう、全スクリプト実行後に読み込む */
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', loadFromShareHash);
else loadFromShareHash();
window.addEventListener('hashchange', loadFromShareHash);

updateUndoButtons();
renderEditor();
