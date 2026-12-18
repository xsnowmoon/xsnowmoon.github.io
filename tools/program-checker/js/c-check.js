

function gengoCCurrentTabName() {
  try { return (typeof fileTabs !== 'undefined' && fileTabs[activeTab]) ? fileTabs[activeTab].name : ''; } catch (e) { return ''; }
}

/* 他のタブで定義されている関数・変数の名前（未定義チェックの誤検出防止） */
function gengoCKnownNamesFromTabs() {
  var names = [];
  try {
    fileTabs.forEach(function (t, i) {
      if (i === activeTab) return;
      var code = String(t.code || '');
      var m, re = /(?:^|[;{}])\s*[A-Za-z_][\w\s\*]*?\b([A-Za-z_]\w*)\s*\([^;{}]*\)\s*(?:\{|;)/g;
      while ((m = re.exec(code))) names.push(m[1]);
      var re2 = /^\s*(?:extern\s+)?(?:const\s+|static\s+)?(?:unsigned\s+|signed\s+)?(?:int|long|short|char|double|float|void|size_t|bool)\s+\*?\s*([A-Za-z_]\w*)\s*(?:\[[^\]]*\])?\s*(?:=[^;]*)?;/gm;
      while ((m = re2.exec(code))) names.push(m[1]);
    });
  } catch (e) {}
  return names;
}

/* 同名タブがあれば増やさずに切り替える。update=true なら内容も置き換える */
function gengoCOpenOrAddTab(name, code, update) {
  for (var i = 0; i < fileTabs.length; i++) {
    if (fileTabs[i].name === name) {
      if (update && fileTabs[i].code !== code) {
        fileTabs[i].code = code;
        if (i === activeTab) { editor.value = code; renderEditor(); }
      }
      switchTab(i);
      return i;
    }
  }
  addTab(name, code);
  return fileTabs.length - 1;
}

async function gengoCRunCheck() {
  var res = gengoCCheck(editor.value, gengoCCurrentTabName(), gengoCKnownNamesFromTabs());
  renderIssues(res.issues);
  if (!res.issues.length && editor.value.trim() !== '') {
    /* 「問題なし。このまま実行できそうです」と言い切らない */
    issuesBox.innerHTML = res.nonC
      ? '<div class="issue ok">ℹ ' + (res.nonC === 'makefile' ? 'Makefile' : 'シェルスクリプト') +
        'として表示しています。C のチェック対象ではありません。</div>'
      : '<div class="issue ok">✅ チェックで問題は見つかりませんでした。ただし、このチェックは一部の書き方だけを見ています。' +
        '「▶ 実行する」で実際に動かして、結果も確認してください。</div>';
  }
  if (res.infos.length) {
    var html = res.infos.map(function (inf) {
      return '<div class="issue info"><span class="where">ℹ ' + esc(inf.title) + '</span><br>' +
        '<span class="hint">💡 ' + esc(inf.hint) + '</span></div>';
    }).join('');
    issuesBox.insertAdjacentHTML('beforeend', html);
  }
  var now = new Date();
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var st = document.getElementById('cCheckStatus');
  if (st) {
    st.textContent = '（最終チェック ' + pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds()) +
      '：' + (res.issues.length ? res.issues.length + '件の指摘' : '指摘なし') + '）';
  }
  return res.issues;
}

/* C モード専用のファイルを開く（複数選択可・拡張子を落とさない） */
var gengoCFileInput = document.createElement('input');
gengoCFileInput.type = 'file';
gengoCFileInput.multiple = true;
gengoCFileInput.accept = '.c,.h,.txt,.sh,.mk,.cpp,.hpp,text/plain';
gengoCFileInput.style.display = 'none';
document.body.appendChild(gengoCFileInput);

async function gengoCLoadExternalFiles(fileList) {
  var files = Array.prototype.slice.call(fileList || []);
  if (!files.length) return;
  var loaded = [];
  for (var fi = 0; fi < files.length; fi++) {
    var file = files[fi];
    var buf = await file.arrayBuffer();
    var text, enc = 'UTF-8';
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); }
    catch (e) { text = new TextDecoder('shift_jis').decode(buf); enc = 'Shift_JIS'; }
    text = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    loaded.push({ name: file.name, code: text, enc: enc });
  }
  var differing = loaded.filter(function (f) {
    return fileTabs.some(function (t) { return t.name === f.name && t.code !== f.code; });
  });
  var update = true;
  if (differing.length && typeof confirm === 'function') {
    update = confirm('タブ「' + differing.map(function (f) { return f.name; }).join('、') +
      '」はすでにあります。開いたファイルの内容で置き換えますか？\n（キャンセルすると、今のタブの内容のまま開きます）');
  }
  loaded.forEach(function (f) { gengoCOpenOrAddTab(f.name, f.code, update); });
  /* main のあるファイルを最後に表示する */
  var pick = null;
  loaded.forEach(function (f) { if (f.name === 'main.c') pick = f; });
  if (!pick) loaded.forEach(function (f) { if (/\.c$/i.test(f.name) && /\bint\s+main\s*\(/.test(f.code)) pick = f; });
  if (pick) {
    for (var i = 0; i < fileTabs.length; i++) {
      if (fileTabs[i].name === pick.name) { switchTab(i); break; }
    }
  }
  saveTabs();
  fixLogBox.style.display = 'block';
  fixLogBox.innerHTML = '📂 ファイル「' + loaded.map(function (f) { return esc(f.name); }).join('、') +
    '」を開きました（文字コード：' + loaded[0].enc + '）。' +
    (loaded.length > 1 ? '複数ファイルはタブに分かれて入っています。#include "..." で読み込めます。' : 'そのまま「▶ 実行する」で動かせます。');
  if (typeof gengoMode !== 'undefined' && gengoMode === 'c') gengoCRunCheck();
  editor.focus();
}
gengoCFileInput.addEventListener('change', function () {
  gengoCLoadExternalFiles(gengoCFileInput.files);
  gengoCFileInput.value = '';
});
document.addEventListener('drop', function (e) {
  if (typeof gengoMode === 'undefined' || gengoMode !== 'c') return;
  if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
    e.preventDefault();
    e.stopPropagation();
    gengoCLoadExternalFiles(e.dataTransfer.files);
  }
}, true);

/* Makefile / シェルスクリプトを整形・コメント削除で壊さない */
document.addEventListener('click', function (e) {
  if (typeof gengoMode === 'undefined' || gengoMode !== 'c') return;
  var id = e.target && e.target.id;
  if (id !== 'btnFormat' && id !== 'toolFormatBtn' && id !== 'btnStripComments') return;
  var nonC = (typeof gengoCDetectNonC === 'function') ? gengoCDetectNonC(editor.value, gengoCCurrentTabName()) : null;
  if (!nonC) return;
  e.preventDefault();
  e.stopPropagation();
  fixLogBox.style.display = 'block';
  fixLogBox.innerHTML = (nonC === 'makefile'
    ? 'ℹ これは Makefile なので、整形・コメント削除は行いませんでした（レシピ行の先頭のタブが消えると壊れてしまうためです）。'
    : 'ℹ これはシェルスクリプトなので、整形・コメント削除は行いませんでした。');
}, true);

var GENGO_H8_PORTS = {
  P1: ['0xFFFC0', '0xFFFC2'],
  P2: ['0xFFFC1', '0xFFFC3'],
  P3: ['0xFFFC4', '0xFFFC6'],
  P4: ['0xFFFC5', '0xFFFC7'],
  P5: ['0xFFFC8', '0xFFFCA'],
  P6: ['0xFFFC9', '0xFFFCB'],
  P8: ['0xFFFCD', '0xFFFCF'],
  P9: ['0xFFFD0', '0xFFFD2'],
  PA: ['0xFFFD1', '0xFFFD3'],
  PB: ['0xFFFD4', '0xFFFD6']
};
function gengoCGenerateH8(port, bit) {
  var addr = GENGO_H8_PORTS[port] || GENGO_H8_PORTS.P3;
  var mask = '0x' + ('0' + (1 << bit).toString(16).toUpperCase()).slice(-2);
  var note = '';
  if (port === 'P3') {
    note = '   番地は公式マニュアルの値です\n' +
      '   ※授業の最初の LED プログラムで使った 0xFFFC8／0xFFFCA は、\n' +
      '     マニュアルでは P5DDR／P5DR（ポート5）の番地です\n';
  } else if (port === 'P5') {
    note = '   ※この番地（0xFFFC8／0xFFFCA）は、授業の最初の LED プログラムで\n' +
      '     使った番地です（マニュアル上の名前は P5DDR／P5DR です）\n';
  }
  return '/* AKI-H8/3052F：' + port + '.' + bit + ' の LED を点灯させるプログラム\n' +
    '   書き込み：ジャンパーは MD2 だけ付ける\n' +
    '   実行：ジャンパーは全部外す（モード7）\n' +
    '   ジャンパーは電源を入れる前にセットすること\n' +
    note +
    '   */\n' +
    '#define ' + port + 'DDR (*(volatile unsigned char *)' + addr[0] + ')\n' +
    '#define ' + port + 'DR  (*(volatile unsigned char *)' + addr[1] + ')\n' +
    '\n' +
    'int main(void)\n' +
    '{\n' +
    '    ' + port + 'DDR = ' + mask + ';   /* ' + port + '.' + bit + ' を出力に設定（このビットが1で出力） */\n' +
    '    ' + port + 'DR  = ' + mask + ';   /* ' + port + '.' + bit + ' を High にして LED を点灯 */\n' +
    '\n' +
    '    while (1) {\n' +
    '    }\n' +
    '\n' +
    '    return 0;\n' +
    '}\n';
}

var GENGO_PARTS_ROLES = {
  led: 'LED（出力）',
  sw: 'スイッチ（入力）',
  seg: '7セグLED（出力）'
};

function gengoPartsSave(key, state) {
  try { localStorage.setItem(key, JSON.stringify(state)); } catch (e) {}
}

function gengoPartsLoad(key) {
  try {
    var raw = localStorage.getItem(key);
    if (raw) {
      var data = JSON.parse(raw);
      if (data && typeof data === 'object') return data;
    }
  } catch (e) {}
  return null;
}

function gengoPartsToRows(parts) {
  var rows = {};
  parts.forEach(function (p) {
    rows[p.port] = { use: p.use, role: p.role, bit: p.bit, name: p.name };
  });
  return rows;
}

function gengoPartsCollect(prefix, ports) {
  var parts = [];
  ports.forEach(function (port) {
    var useEl = document.getElementById(prefix + '-use-' + port);
    if (!useEl) return;
    var roleEl = document.getElementById(prefix + '-role-' + port);
    var bitEl = document.getElementById(prefix + '-bit-' + port);
    var nameEl = document.getElementById(prefix + '-name-' + port);
    parts.push({
      port: port,
      use: !!useEl.checked,
      role: roleEl ? roleEl.value : '',
      bit: bitEl ? (parseInt(bitEl.value, 10) || 0) : 0,
      name: nameEl ? nameEl.value.trim() : ''
    });
  });
  return parts;
}

function gengoPartsApply(prefix, state) {
  if (!state || !state.rows) return;
  Object.keys(state.rows).forEach(function (port) {
    var row = state.rows[port] || {};
    var useEl = document.getElementById(prefix + '-use-' + port);
    var roleEl = document.getElementById(prefix + '-role-' + port);
    var bitEl = document.getElementById(prefix + '-bit-' + port);
    var nameEl = document.getElementById(prefix + '-name-' + port);
    if (useEl) useEl.checked = !!row.use;
    if (roleEl && row.role) roleEl.value = row.role;
    if (bitEl && row.bit != null) bitEl.value = String(row.bit);
    if (nameEl && row.name != null) nameEl.value = row.name;
  });
}

function gengoPartsPick(parts, role) {
  for (var i = 0; i < parts.length; i++) {
    if (parts[i].use && parts[i].role === role) return parts[i];
  }
  return null;
}

function gengoPartsDispName(part, defaults) {
  if (part.name) return part.name;
  return (defaults && defaults[part.role]) || part.role;
}

function gengoPartsIdent(name, fallback) {
  var s = String(name || '').replace(/[^A-Za-z0-9_]/g, '_');
  if (!/[A-Za-z]/.test(s)) return fallback;
  if (/^[0-9]/.test(s)) s = '_' + s;
  return s;
}

var GENGO_H8_PARTS_KEY = 'pychecker_h8parts';
var GENGO_H8_PARTS_PREFIX = 'h8part';
var GENGO_H8_PARTS_DEFAULTS = { led: 'LED1', sw: 'SW1', seg: 'SEG1' };

var GENGO_H8_TEMPLATES = {
  sw_led: { label: 'スイッチを押すと LED が点く', need: ['sw', 'led'] },
  sw_seg: { label: 'スイッチを押すたびに 7セグがカウントアップ（0〜9）', need: ['sw', 'seg'] },
  sw_toggle: { label: 'スイッチを押すたびに LED が点いたり消えたり（トグル）', need: ['sw', 'led'] },
  blink: { label: 'LED を点滅させる', need: ['led'] }
};

var GENGO_H8_PCR = { P2: '0xFFFD8', P4: '0xFFFDA', P5: '0xFFFDB' };

function gengoH8Mask(bit) {
  return '0x' + ('0' + (1 << bit).toString(16).toUpperCase()).slice(-2);
}
function gengoH8Byte(v) {
  return '0x' + ('0' + v.toString(16).toUpperCase()).slice(-2);
}

function gengoH8PortNote(port) {
  if (port === 'P3') {
    return '   ※P3 の番地は公式マニュアルの値です。授業の最初の LED プログラムで\n' +
      '     使った 0xFFFC8／0xFFFCA は、マニュアルでは P5DDR／P5DR（ポート5）\n' +
      '     の番地です\n';
  }
  if (port === 'P5') {
    return '   ※P5 の番地（0xFFFC8／0xFFFCA）は、授業の最初の LED プログラムで\n' +
      '     使った番地です（マニュアル上の名前は P5DDR／P5DR です）\n';
  }
  return '';
}

function gengoH8PartsGenerate(templateId, parts) {
  var tpl = GENGO_H8_TEMPLATES[templateId] || GENGO_H8_TEMPLATES.sw_led;
  var picked = {};
  var missing = [];
  tpl.need.forEach(function (role) {
    var p = gengoPartsPick(parts, role);
    if (p) picked[role] = p;
    else missing.push(GENGO_PARTS_ROLES[role] || role);
  });
  if (missing.length) {
    return { error: '「' + tpl.label + '」には ' + missing.join(' と ') +
      ' の部品が必要です。部品リストで、その役割の行にチェックを入れてください。' };
  }
  var led = picked.led || null, sw = picked.sw || null, seg = picked.seg || null;
  if (seg && sw && seg.port === sw.port) {
    return { error: '7セグとスイッチに同じポート（' + seg.port + '）は使えません。別のポートに分けてください。' };
  }
  if (led && sw && led.port === sw.port && led.bit === sw.bit) {
    return { error: 'LED とスイッチが同じポート・同じビット（' + led.port + ' のビット' + led.bit +
      '）になっています。ビットを分けてください。' };
  }

  var ledName = led ? gengoPartsDispName(led, GENGO_H8_PARTS_DEFAULTS) : '';
  var swName = sw ? gengoPartsDispName(sw, GENGO_H8_PARTS_DEFAULTS) : '';
  var segName = seg ? gengoPartsDispName(seg, GENGO_H8_PARTS_DEFAULTS) : '';
  var ledId = led ? gengoPartsIdent(ledName, 'LED_' + led.port) : '';
  var swId = sw ? gengoPartsIdent(swName, 'SW_' + sw.port) : '';

  
  var usedPorts = [];
  Object.keys(GENGO_H8_PORTS).forEach(function (port) {
    var ddr = 0, has = false;
    if (led && led.port === port) { ddr |= (1 << led.bit); has = true; }
    if (seg && seg.port === port) { ddr |= 0xFF; has = true; }
    if (sw && sw.port === port) { has = true; }
    if (has) usedPorts.push({ port: port, ddr: ddr });
  });

  
  var head = '/* AKI-H8/3052F：部品リストから作ったプログラム\n' +
    '   動き：' + tpl.label + '\n';
  var partLines = [];
  if (led) partLines.push(ledName + '＝' + led.port + ' のビット' + led.bit + '（LED）');
  if (sw) partLines.push(swName + '＝' + sw.port + ' のビット' + sw.bit + '（スイッチ）');
  if (seg) partLines.push(segName + '＝' + seg.port + '（7セグLED）');
  head += '   部品：' + partLines.join('／') + '\n' +
    '   書き込み：ジャンパーは MD2 だけ付ける\n' +
    '   実行：ジャンパーは全部外す（モード7）\n' +
    '   ジャンパーは電源を入れる前にセットすること\n';
  usedPorts.forEach(function (u) { head += gengoH8PortNote(u.port); });
  if (seg) {
    head += '   ※7セグは、' + seg.port + ' に 7セグLED が接続されている前提です。\n' +
      '     配線が違う場合は、下の SEG_PATTERN 表とポート指定を直してください\n';
  }
  head += '   */\n';

  
  var defs = '';
  usedPorts.forEach(function (u) {
    var addr = GENGO_H8_PORTS[u.port];
    defs += '#define ' + u.port + 'DDR (*(volatile unsigned char *)' + addr[0] + ')\n' +
      '#define ' + u.port + 'DR  (*(volatile unsigned char *)' + addr[1] + ')\n';
  });
  if (sw && GENGO_H8_PCR[sw.port]) {
    defs += '#define ' + sw.port + 'PCR (*(volatile unsigned char *)' + GENGO_H8_PCR[sw.port] + ')\n';
  }
  defs += '\n';
  if (led) defs += '#define ' + ledId + '_MASK ' + gengoH8Mask(led.bit) + '   /* ' + ledName + '：' + led.port + ' のビット' + led.bit + ' */\n';
  if (sw) {
    defs += '#define ' + swId + '_MASK ' + gengoH8Mask(sw.bit) + '   /* ' + swName + '：' + sw.port + ' のビット' + sw.bit + ' */\n' +
      '#define ' + swId + '_PRESSED 0x00   /* ' + swName + ' を押したときに (' + sw.port + 'DR & ' + swId + '_MASK) がなる値。\n' +
      '   押すと 1 になる配線のときは、' + swId + '_MASK と同じ値に変えてください */\n';
  }
  if (seg) {
    defs += '\n/* 7セグの数字パターン（0〜9）：ビット0＝セグメント a、ビット1＝b、…、ビット6＝g で、\n' +
      '   1 のビットが点灯します（コモンカソード前提）。\n' +
      '   配線が違う場合や、コモンアノードの場合は、この表を直してください\n' +
      '   （コモンアノードなら、各値を反転した値にします） */\n' +
      'const unsigned char SEG_PATTERN[10] = { 0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x6F };\n';
  }

  
  var needWait = (templateId === 'blink' || templateId === 'sw_toggle' || templateId === 'sw_seg');
  var waitFn = '';
  if (needWait) {
    waitFn = '\n/* 少し待つ（点滅の間隔と、スイッチのチャタリング＝接点の震え対策）。\n' +
      '   数字を大きくすると長く待ちます。ざっくりした待ちなので、\n' +
      '   正確な時間が必要なときはタイマを使ってください */\n' +
      'void wait_loop(void)\n' +
      '{\n' +
      '    volatile unsigned long i;\n' +
      '    for (i = 0; i < 20000; i++) {\n' +
      '    }\n' +
      '}\n';
  }

  
  var decl = '';
  if (templateId === 'sw_toggle') decl += '    unsigned char led_on = 0;   /* ' + ledName + ' の今の状態（0＝消灯、1＝点灯） */\n';
  if (templateId === 'sw_seg') decl += '    unsigned char num = 0;   /* 今表示している数字（0〜9） */\n';

  var setup = '';
  usedPorts.forEach(function (u) {
    var descs = [];
    if (led && led.port === u.port) descs.push(ledName + '（LED）');
    if (seg && seg.port === u.port) descs.push(segName + '（7セグ）');
    if (sw && sw.port === u.port) descs.push(swName + '（スイッチ）');
    var cmt = (u.ddr === 0)
      ? '   /* ' + descs.join('・') + ' は入力に設定 */'
      : '   /* ' + descs.join('・') + ' を出力に設定 */';
    setup += '    ' + u.port + 'DDR = ' + gengoH8Byte(u.ddr) + ';' + cmt + '\n';
  });
  if (sw && GENGO_H8_PCR[sw.port]) {
    setup += '    ' + sw.port + 'PCR = ' + gengoH8Mask(sw.bit) + ';   /* ' + swName + ' のビットのプルアップを有効にする */\n';
  }
  if (led && templateId !== 'sw_seg') {
    setup += '    ' + led.port + 'DR = ' + led.port + 'DR & (0xFF ^ ' + ledId + '_MASK);   /* 最初は ' + ledName + ' を消しておく */\n';
  }
  if (seg) {
    setup += '    ' + seg.port + 'DR = SEG_PATTERN[num];   /* 最初は 0 を表示 */\n';
  }

  var swRead = sw ? '(' + sw.port + 'DR & ' + swId + '_MASK)' : '';
  var body = '';
  if (templateId === 'sw_led') {
    body = '    while (1) {\n' +
      '        if (' + swRead + ' == ' + swId + '_PRESSED) {\n' +
      '            ' + led.port + 'DR = ' + led.port + 'DR | ' + ledId + '_MASK;   /* 押している間は点灯 */\n' +
      '        } else {\n' +
      '            ' + led.port + 'DR = ' + led.port + 'DR & (0xFF ^ ' + ledId + '_MASK);   /* 離したら消灯 */\n' +
      '        }\n' +
      '    }\n';
  } else if (templateId === 'blink') {
    body = '    while (1) {\n' +
      '        ' + led.port + 'DR = ' + led.port + 'DR | ' + ledId + '_MASK;   /* 点灯 */\n' +
      '        wait_loop();\n' +
      '        ' + led.port + 'DR = ' + led.port + 'DR & (0xFF ^ ' + ledId + '_MASK);   /* 消灯 */\n' +
      '        wait_loop();\n' +
      '    }\n';
  } else if (templateId === 'sw_toggle') {
    body = '    while (1) {\n' +
      '        /* 押されるのを待つ */\n' +
      '        while (' + swRead + ' != ' + swId + '_PRESSED) {\n' +
      '        }\n' +
      '        wait_loop();\n' +
      '        /* 離されるのを待つ */\n' +
      '        while (' + swRead + ' == ' + swId + '_PRESSED) {\n' +
      '        }\n' +
      '        wait_loop();\n' +
      '        /* ' + ledName + ' の状態を切り替える */\n' +
      '        if (led_on == 0) {\n' +
      '            led_on = 1;\n' +
      '            ' + led.port + 'DR = ' + led.port + 'DR | ' + ledId + '_MASK;\n' +
      '        } else {\n' +
      '            led_on = 0;\n' +
      '            ' + led.port + 'DR = ' + led.port + 'DR & (0xFF ^ ' + ledId + '_MASK);\n' +
      '        }\n' +
      '    }\n';
  } else if (templateId === 'sw_seg') {
    body = '    while (1) {\n' +
      '        /* 押されるのを待つ */\n' +
      '        while (' + swRead + ' != ' + swId + '_PRESSED) {\n' +
      '        }\n' +
      '        wait_loop();\n' +
      '        /* 離されるのを待つ */\n' +
      '        while (' + swRead + ' == ' + swId + '_PRESSED) {\n' +
      '        }\n' +
      '        wait_loop();\n' +
      '        /* 数字を1つ進める（9 の次は 0 に戻る） */\n' +
      '        num = num + 1;\n' +
      '        if (num >= 10) {\n' +
      '            num = 0;\n' +
      '        }\n' +
      '        ' + seg.port + 'DR = SEG_PATTERN[num];\n' +
      '    }\n';
  }

  var mainFn = '\nint main(void)\n{\n' + decl + setup + '\n' + body + '\n    return 0;\n}\n';
  return { code: head + defs + waitFn + mainFn };
}

function gengoH8PartsSave() {
  var parts = gengoPartsCollect(GENGO_H8_PARTS_PREFIX, Object.keys(GENGO_H8_PORTS));
  var tplEl = document.getElementById('h8Template');
  gengoPartsSave(GENGO_H8_PARTS_KEY, {
    template: tplEl ? tplEl.value : 'sw_led',
    rows: gengoPartsToRows(parts)
  });
}

function gengoH8PartsRun() {
  var parts = gengoPartsCollect(GENGO_H8_PARTS_PREFIX, Object.keys(GENGO_H8_PORTS));
  var tplEl = document.getElementById('h8Template');
  var msg = document.getElementById('h8PartsMsg');
  var tplId = tplEl ? tplEl.value : 'sw_led';
  var r = gengoH8PartsGenerate(tplId, parts);
  if (r.error) {
    if (msg) msg.textContent = '⚠️ ' + r.error;
    return;
  }
  if (msg) msg.textContent = '新しいタブにプログラムを入れました。';
  gengoCOpenOrAddTab('h8_parts_' + tplId, r.code, true);
  if (gengoMode === 'c') gengoCRunCheck();
  

}

function gengoH8PartsInit() {
  var saved = gengoPartsLoad(GENGO_H8_PARTS_KEY);
  if (saved) {
    gengoPartsApply(GENGO_H8_PARTS_PREFIX, saved);
    var tplEl = document.getElementById('h8Template');
    if (tplEl && saved.template && GENGO_H8_TEMPLATES[saved.template]) tplEl.value = saved.template;
  }
  var table = document.getElementById('h8PartsTable');
  if (table) {
    table.addEventListener('change', gengoH8PartsSave);
    table.addEventListener('input', gengoH8PartsSave);
  }
  var tpl = document.getElementById('h8Template');
  if (tpl) tpl.addEventListener('change', gengoH8PartsSave);
  var btn = document.getElementById('btnH8PartsGen');
  if (btn) btn.addEventListener('click', gengoH8PartsRun);
}

GENGO_PARTS_ROLES.motor_r = '右モーター';
GENGO_PARTS_ROLES.motor_l = '左モーター';
GENGO_PARTS_ROLES.sen_r = '右センサー';
GENGO_PARTS_ROLES.sen_l = '左センサー';
GENGO_PARTS_ROLES.sen = 'ラインセンサー';
GENGO_PARTS_ROLES.buzzer = 'ブザー';
GENGO_PARTS_ROLES.pwm = 'PWM LED';

function gengoPartsPickAll(parts, role) {
  var out = [];
  parts.forEach(function (p) { if (p.use && p.role === role) out.push(p); });
  return out;
}

function gengoPartsMissingMsg(label, missingRoles) {
  var names = [];
  missingRoles.forEach(function (r) { names.push(GENGO_PARTS_ROLES[r] || r); });
  return '「' + label + '」には ' + names.join(' と ') +
    ' の部品が必要です。部品リストで、その役割の行にチェックを入れてください。';
}

function gengoPartsShowEditor() {
  if (gengoMode === 'c' && typeof gengoCApplyRibbon === 'function') {
    gengoCOpen = 'cedit';
    try { localStorage.setItem(GENGO_CRIBBON_KEY, gengoCOpen); } catch (e) {}
    gengoCApplyRibbon();
  }
  gengoScrollToEditorHead();
}

function gengoScrollToEditorHead() {
  if (!editor) return;
  try { editor.scrollTop = 0; editor.scrollLeft = 0; } catch (e) {}
  try { editor.setSelectionRange(0, 0); } catch (e) {}
  try { editor.focus({ preventScroll: true }); } catch (e) { try { editor.focus(); } catch (e2) {} }
  var anchor = document.getElementById('tabBar') || editor;
  var doScroll = function () {
    if (!anchor || !anchor.getBoundingClientRect) return;
    var header = document.querySelector('header');
    var hh = header ? (header.offsetHeight || 0) : 0;
    var rect = anchor.getBoundingClientRect();
    var target = (window.scrollY || 0) + rect.top - hh - 8;
    if (target < 0) target = 0;
    var reduce = false;
    try { reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}
    try { window.scrollTo({ top: target, behavior: reduce ? 'auto' : 'smooth' }); }
    catch (e) { window.scrollTo(0, target); }
  };
  if (typeof window.requestAnimationFrame === 'function') window.requestAnimationFrame(doScroll);
  else doScroll();
}

function gengoPartsShowTemplateDesc(selectId, descId, templates) {
  var sel = document.getElementById(selectId);
  var desc = document.getElementById(descId);
  if (!sel || !desc) return;
  var tpl = templates[sel.value];
  desc.textContent = (tpl && tpl.desc) ? '💡 ' + tpl.desc : '';
}

GENGO_H8_PARTS_DEFAULTS.buzzer = 'BUZZER1';
GENGO_H8_TEMPLATES.sw_led.desc = 'スイッチを押している間だけ LED が点く、入力と出力の基本形です';
GENGO_H8_TEMPLATES.sw_seg.desc = 'スイッチを押すたびに、7セグの数字が 0→1→…→9→0 と進みます';
GENGO_H8_TEMPLATES.sw_toggle.desc = 'スイッチを押すたびに、LED の点いたり消えたりが切り替わります';
GENGO_H8_TEMPLATES.blink.desc = 'LED が点いては消える、を繰り返します';
GENGO_H8_TEMPLATES.sw_buzzer = { label: 'スイッチを押すとブザーが鳴る', need: ['sw', 'buzzer'], desc: 'スイッチを押している間、ブザーが鳴り続けます' };
GENGO_H8_TEMPLATES.buzzer_beep = { label: 'スイッチを押すたびにブザーが短く鳴る', need: ['sw', 'buzzer'], desc: 'スイッチを押すたびに、ブザーが「ピッ」と短く1回鳴ります' };

function gengoH8BuzzerGenerate(templateId, parts) {
  var tpl = GENGO_H8_TEMPLATES[templateId];
  var sw = gengoPartsPick(parts, 'sw');
  var buzzer = gengoPartsPick(parts, 'buzzer');
  var missing = [];
  if (!sw) missing.push('sw');
  if (!buzzer) missing.push('buzzer');
  if (missing.length) return { error: gengoPartsMissingMsg(tpl.label, missing) };
  if (buzzer.port === sw.port && buzzer.bit === sw.bit) {
    return { error: 'ブザーとスイッチが同じポート・同じビット（' + buzzer.port + ' のビット' + buzzer.bit +
      '）になっています。ビットを分けてください。' };
  }
  var swName = gengoPartsDispName(sw, GENGO_H8_PARTS_DEFAULTS);
  var bzName = gengoPartsDispName(buzzer, GENGO_H8_PARTS_DEFAULTS);
  var swId = gengoPartsIdent(swName, 'SW_' + sw.port);
  var bzId = gengoPartsIdent(bzName, 'BUZZER_' + buzzer.port);

  var head = '/* AKI-H8/3052F：部品リストから作ったプログラム\n' +
    '   動き：' + tpl.label + '\n' +
    '   部品：' + bzName + '＝' + buzzer.port + ' のビット' + buzzer.bit + '（ブザー）／' +
    swName + '＝' + sw.port + ' のビット' + sw.bit + '（スイッチ）\n' +
    '   書き込み：ジャンパーは MD2 だけ付ける\n' +
    '   実行：ジャンパーは全部外す（モード7）\n' +
    '   ジャンパーは電源を入れる前にセットすること\n' +
    gengoH8PortNote(buzzer.port) + gengoH8PortNote(sw.port) +
    '   */\n';

  var usedPorts = [];
  Object.keys(GENGO_H8_PORTS).forEach(function (port) {
    if (port === buzzer.port || port === sw.port) usedPorts.push(port);
  });
  var defs = '';
  usedPorts.forEach(function (port) {
    var addr = GENGO_H8_PORTS[port];
    defs += '#define ' + port + 'DDR (*(volatile unsigned char *)' + addr[0] + ')\n' +
      '#define ' + port + 'DR  (*(volatile unsigned char *)' + addr[1] + ')\n';
  });
  if (GENGO_H8_PCR[sw.port]) {
    defs += '#define ' + sw.port + 'PCR (*(volatile unsigned char *)' + GENGO_H8_PCR[sw.port] + ')\n';
  }
  defs += '\n#define ' + swId + '_MASK ' + gengoH8Mask(sw.bit) + '   /* ' + swName + '：' + sw.port + ' のビット' + sw.bit + ' */\n' +
    '#define ' + swId + '_PRESSED 0x00   /* ' + swName + ' を押したときに (' + sw.port + 'DR & ' + swId + '_MASK) がなる値。\n' +
    '   押すと 1 になる配線のときは、' + swId + '_MASK と同じ値に変えてください */\n' +
    '#define ' + bzId + '_MASK ' + gengoH8Mask(buzzer.bit) + '   /* ' + bzName + '：' + buzzer.port + ' のビット' + buzzer.bit + ' */\n';

  var soundFn = '\n/* 音を出す：ブザーのピンを細かく ON／OFF する（パッシブ型ブザー用）。\n' +
    '   count が鳴らす長さ、待ちの回数（30）が音の高さの目安です。\n' +
    '   電源を入れるだけで鳴るアクティブ型ブザーでも、そのまま使えます */\n' +
    'void buzzer_sound(unsigned int count)\n' +
    '{\n' +
    '    unsigned int i;\n' +
    '    volatile unsigned int j;\n' +
    '    for (i = 0; i < count; i++) {\n' +
    '        ' + buzzer.port + 'DR = ' + buzzer.port + 'DR | ' + bzId + '_MASK;\n' +
    '        for (j = 0; j < 30; j++) {\n' +
    '        }\n' +
    '        ' + buzzer.port + 'DR = ' + buzzer.port + 'DR & (0xFF ^ ' + bzId + '_MASK);\n' +
    '        for (j = 0; j < 30; j++) {\n' +
    '        }\n' +
    '    }\n' +
    '}\n';

  var waitFn = '';
  if (templateId === 'buzzer_beep') {
    waitFn = '\n/* 少し待つ（スイッチのチャタリング＝接点の震え対策） */\n' +
      'void wait_loop(void)\n' +
      '{\n' +
      '    volatile unsigned long i;\n' +
      '    for (i = 0; i < 20000; i++) {\n' +
      '    }\n' +
      '}\n';
  }

  var setup = '    ' + buzzer.port + 'DDR = ' + gengoH8Byte(1 << buzzer.bit) + ';   /* ' + bzName + ' を出力に設定 */\n';
  if (sw.port !== buzzer.port) {
    setup += '    ' + sw.port + 'DDR = 0x00;   /* ' + swName + ' は入力に設定 */\n';
  }
  if (GENGO_H8_PCR[sw.port]) {
    setup += '    ' + sw.port + 'PCR = ' + gengoH8Mask(sw.bit) + ';   /* ' + swName + ' のビットのプルアップを有効にする */\n';
  }
  setup += '    ' + buzzer.port + 'DR = ' + buzzer.port + 'DR & (0xFF ^ ' + bzId + '_MASK);   /* 最初は音を止めておく */\n';

  var swRead = '(' + sw.port + 'DR & ' + swId + '_MASK)';
  var body = '';
  if (templateId === 'sw_buzzer') {
    body = '    while (1) {\n' +
      '        if (' + swRead + ' == ' + swId + '_PRESSED) {\n' +
      '            buzzer_sound(40);   /* 押している間は鳴らし続ける */\n' +
      '        } else {\n' +
      '            ' + buzzer.port + 'DR = ' + buzzer.port + 'DR & (0xFF ^ ' + bzId + '_MASK);   /* 離したら止める */\n' +
      '        }\n' +
      '    }\n';
  } else {
    body = '    while (1) {\n' +
      '        /* 押されるのを待つ */\n' +
      '        while (' + swRead + ' != ' + swId + '_PRESSED) {\n' +
      '        }\n' +
      '        wait_loop();\n' +
      '        /* 離されるのを待つ */\n' +
      '        while (' + swRead + ' == ' + swId + '_PRESSED) {\n' +
      '        }\n' +
      '        wait_loop();\n' +
      '        buzzer_sound(200);   /* 「ピッ」と短く鳴らす */\n' +
      '    }\n';
  }
  return { code: head + defs + soundFn + waitFn + '\nint main(void)\n{\n' + setup + '\n' + body + '\n    return 0;\n}\n' };
}

var gengoH8PartsGenerateBase13 = gengoH8PartsGenerate;
gengoH8PartsGenerate = function (templateId, parts) {
  if (templateId === 'sw_buzzer' || templateId === 'buzzer_beep') {
    return gengoH8BuzzerGenerate(templateId, parts);
  }
  return gengoH8PartsGenerateBase13(templateId, parts);
};
var gengoH8PartsRunBase13 = gengoH8PartsRun;
gengoH8PartsRun = function () {
  var before = fileTabs.length;
  gengoH8PartsRunBase13();
  if (fileTabs.length > before) gengoPartsShowEditor();
};

function gengoH8Parts13Init() {
  var sel = document.getElementById('h8Template');
  if (sel) {
    sel.addEventListener('change', function () {
      gengoPartsShowTemplateDesc('h8Template', 'h8TemplateDesc', GENGO_H8_TEMPLATES);
    });
  }
  gengoPartsShowTemplateDesc('h8Template', 'h8TemplateDesc', GENGO_H8_TEMPLATES);
}

var GENGO_RVH8_PARTS_KEY = 'pychecker_roverh8parts';
var GENGO_RVH8_PART_KEYS = ['m1', 'm2', 'led1', 'led2', 'buzzer', 'sw1', 'sen1', 'sen2'];
var GENGO_RVH8_PARTS_DEFAULTS = { motor_r: 'M1', motor_l: 'M2', led: 'LED1', buzzer: 'BUZZER', sw: 'SW1', sen_r: 'SEN1', sen_l: 'SEN2' };
var GENGO_RVH8_TEMPLATES = {
  sw_fwd: { label: 'スイッチを押している間、前進する', need: ['motor_r', 'motor_l', 'sw'], desc: '基板のスイッチを押している間だけ、左右のモーターで前進します' },
  blink: { label: 'LED を点滅させる', need: ['led'], desc: 'ボードの LED が点いては消える、を繰り返します' },
  sw_buzzer: { label: 'スイッチを押すとブザーが鳴る', need: ['sw', 'buzzer'], desc: 'スイッチを押している間、ブザーが鳴り続けます' },
  sensor_stop: { label: 'センサーが黒いラインを見たら止まる', need: ['motor_r', 'motor_l', 'sen'], desc: '前進し続け、センサーが黒いライン（止まる位置の目印）を見たら止まります' },
  line_trace: { label: '簡単なライントレース（左右のセンサーで曲がる）', need: ['motor_r', 'motor_l', 'sen_r', 'sen_l'], desc: '左右のセンサーでラインの位置を見て、ラインに沿って進みます（ライントレースの入口）' }
};

function gengoRoverH8PartsCollect() {
  return gengoPartsCollect('rvh8part', GENGO_RVH8_PART_KEYS);
}
function gengoRoverH8PartsSave() {
  var sel = document.getElementById('roverH8Template');
  gengoPartsSave(GENGO_RVH8_PARTS_KEY, {
    template: sel ? sel.value : 'sw_fwd',
    rows: gengoPartsToRows(gengoRoverH8PartsCollect())
  });
}

function gengoRoverH8PartsGenerate(templateId, parts) {
  var tpl = GENGO_RVH8_TEMPLATES[templateId] || GENGO_RVH8_TEMPLATES.sw_fwd;
  var motorR = gengoPartsPick(parts, 'motor_r');
  var motorL = gengoPartsPick(parts, 'motor_l');
  var sw = gengoPartsPick(parts, 'sw');
  var buzzer = gengoPartsPick(parts, 'buzzer');
  var leds = gengoPartsPickAll(parts, 'led');
  var senR = gengoPartsPick(parts, 'sen_r');
  var senL = gengoPartsPick(parts, 'sen_l');
  var sensors = [];
  if (senR) sensors.push(senR);
  if (senL) sensors.push(senL);
  var missing = [];
  tpl.need.forEach(function (role) {
    if (role === 'motor_r' && !motorR) missing.push(role);
    else if (role === 'motor_l' && !motorL) missing.push(role);
    else if (role === 'sw' && !sw) missing.push(role);
    else if (role === 'buzzer' && !buzzer) missing.push(role);
    else if (role === 'led' && !leds.length) missing.push(role);
    else if (role === 'sen' && !sensors.length) missing.push(role);
    else if (role === 'sen_r' && !senR) missing.push(role);
    else if (role === 'sen_l' && !senL) missing.push(role);
  });
  if (missing.length) return { error: gengoPartsMissingMsg(tpl.label, missing) };

  var useMotors = !!(motorR && motorL);
  var useSw = !!sw && tpl.need.indexOf('sw') >= 0;
  var useBuzzer = !!buzzer && templateId === 'sw_buzzer';
  var useSensors = sensors.length > 0 && (templateId === 'sensor_stop' || templateId === 'line_trace');
  var useLeds = templateId === 'blink';
  var swId = useSw ? gengoPartsIdent(gengoPartsDispName(sw, GENGO_RVH8_PARTS_DEFAULTS), 'SW1') : '';
  var usedParts = [];
  parts.forEach(function (p) {
    if (!p.use) return;
    if ((p.role === 'motor_r' || p.role === 'motor_l') && useMotors) usedParts.push(p);
    else if (p.role === 'sw' && useSw) usedParts.push(p);
    else if (p.role === 'buzzer' && useBuzzer) usedParts.push(p);
    else if (p.role === 'led' && useLeds) usedParts.push(p);
    else if ((p.role === 'sen_r' || p.role === 'sen_l') && useSensors) usedParts.push(p);
  });
  
  var partDesc = {
    m1: 'モーター M1（CN3）', m2: 'モーター M2（CN4）',
    led1: 'LED1（オレンジ、P60）', led2: 'LED2（グリーン、P64）',
    buzzer: '圧電ブザー（P76）', sw1: 'プッシュスイッチ SW1（P74）',
    sen1: '赤外線センサー1（AN0）', sen2: '赤外線センサー2（AN1）'
  };
  partLines = usedParts.map(function (p) {
    return '   ' + gengoPartsDispName(p, GENGO_RVH8_PARTS_DEFAULTS) + '＝' + (partDesc[p.port] || p.port) +
      '・' + (GENGO_PARTS_ROLES[p.role] || p.role);
  });

  var head = '/* ビュートローバーH8（VS-WRC003LV／H8/36064G）：部品リストから作ったプログラム\n' +
    '   動き：' + tpl.label + '\n' +
    '   部品：\n' + partLines.join('\n') + '\n' +
    '   ※ビュートローバーH8 実機専用のプログラムです。このツールの「▶ 実行する」\n' +
    '     （PC側の実行）では動きません。\n' +
    '   開発の作法（HEW＋36064s.h＋H8Writer）は「🔌 ボード対応」の\n' +
    '   ビュートローバーH8 の節を見てください。\n' +
    '   モーターを回すには電池を入れて電池スイッチを ON にしてください\n' +
    '   （USB 給電だけでは回りません）。\n' +
    '   */\n#include "iodefine.h"\n';

  var defs = '';
  if (useSensors) {
    defs += '\n#define LINE_THRESHOLD 500   /* センサーの値がこの値より大きければ「黒いラインの上」 */\n';
  }
  if (useSw) {
    defs += '\n#define ' + swId + '_PRESSED 0   /* ' + gengoPartsDispName(sw, GENGO_RVH8_PARTS_DEFAULTS) +
      ' を押したときに P74 の読みがなる値。押すと 1 になる配線なら 1 に変える */\n';
  }

  
  var initLines = '/* ボードの用意：ウォッチドッグタイマ停止と、ポートの向きの設定 */\n' +
    'static void board_init(void)\n' +
    '{\n' +
    '    /* ウォッチドッグタイマを止める（この2行は消さないこと） */\n' +
    '    WDT.TCSRWD.BYTE = 0x92;\n' +
    '    WDT.TCSRWD.BYTE = 0x92;\n';
  if (useMotors) initLines += '    IO.PCR3 = 0x0F;   /* P30〜P33 を出力（モーター方向制御） */\n';
  if (useLeds) {
    var pcr6 = 0;
    leds.forEach(function (p) { pcr6 |= (p.port === 'led1' ? 0x01 : 0x10); });
    initLines += '    IO.PCR6 = ' + gengoH8Byte(pcr6) + ';   /* LED の付いているビットを出力に設定 */\n';
  }
  if (useBuzzer) {
    initLines += '    IO.PCR7 = 0x40;   /* P76 を出力（ブザー）。P74（スイッチ）は入力のまま */\n';
  } else if (useSw) {
    initLines += '    IO.PCR7 = 0x00;   /* P74 を入力（スイッチ） */\n';
  }
  if (useMotors) {
    initLines += '    /* タイマZ（モーターの PWM）の用意 */\n' +
      '    TZ.TSTR.BIT.STR0 = 0;\n' +
      '    TZ0.TPMR.BIT.PWMB0 = 1;\n' +
      '    TZ0.TPMR.BIT.PWMC0 = 1;\n' +
      '    TZ0.TOER.BIT.EB0 = 0;\n' +
      '    TZ0.TOER.BIT.EC0 = 0;\n' +
      '    TZ0.TPSC.BYTE = 0;\n' +
      '    TZ0.CCLR.BYTE = 1;\n' +
      '    TZ0.TCNT = 0;\n' +
      '    TZ0.GRA = 12000;\n' +
      '    TZ0.GRB = 0;\n' +
      '    TZ0.GRC = 0;\n' +
      '    TZ.TSTR.BIT.STR0 = 1;\n';
  }
  initLines += '}\n';

  var fns = '';
  if (useMotors) {
    [motorR, motorL].forEach(function (part) {
      var isM1 = part.port === 'm1';
      var side = part.role === 'motor_r' ? '右' : '左';
      var fname = part.role === 'motor_r' ? 'motor_right_run' : 'motor_left_run';
      var conn = isM1 ? 'M1（CN3）' : 'M2（CN4）';
      var gr = isM1 ? 'GRB' : 'GRC';
      var b1 = isM1 ? 'B0' : 'B2';
      var b2 = isM1 ? 'B1' : 'B3';
      fns += '\n/* ' + side + 'モーター（' + conn + '＝' + gengoPartsDispName(part, GENGO_RVH8_PARTS_DEFAULTS) +
        '）を前進方向に回す。pct は速さ（0〜100%） */\n' +
        'static void ' + fname + '(int pct)\n' +
        '{\n' +
        '    IO.PDR3.BIT.' + b1 + ' = 1;\n' +
        '    IO.PDR3.BIT.' + b2 + ' = 0;\n' +
        '    TZ0.' + gr + ' = (unsigned short)(12000 * pct / 100);\n' +
        '}\n';
    });
    fns += '\n/* 両モーターを止める（ブレーキ） */\n' +
      'static void motor_stop(void)\n' +
      '{\n' +
      '    TZ0.GRB = 0;\n' +
      '    TZ0.GRC = 0;\n' +
      '    IO.PDR3.BIT.B0 = 1;\n' +
      '    IO.PDR3.BIT.B1 = 1;\n' +
      '    IO.PDR3.BIT.B2 = 1;\n' +
      '    IO.PDR3.BIT.B3 = 1;\n' +
      '}\n';
  }
  if (useLeds) {
    leds.forEach(function (part) {
      var bit = part.port === 'led1' ? 'B0' : 'B4';
      var pin = part.port === 'led1' ? 'P60' : 'P64';
      var color = part.port === 'led1' ? 'オレンジ' : 'グリーン';
      fns += '\n/* ' + gengoPartsDispName(part, GENGO_RVH8_PARTS_DEFAULTS) + '（' + color + '、' + pin + '）の点け消し（負論理：0 で点灯） */\n' +
        'static void ' + part.port + '_on(void) { IO.PDR6.BIT.' + bit + ' = 0; }\n' +
        'static void ' + part.port + '_off(void) { IO.PDR6.BIT.' + bit + ' = 1; }\n';
    });
    fns += '\n/* 少し待つ（点滅の間隔） */\n' +
      'static void wait_loop(void)\n' +
      '{\n' +
      '    volatile unsigned long i;\n' +
      '    for (i = 0; i < 80000; i++) {\n' +
      '    }\n' +
      '}\n';
  }
  if (useSw) {
    fns += '\n/* スイッチが押されているかを返す（1＝押されている） */\n' +
      'static int sw_pressed(void)\n' +
      '{\n' +
      '    return IO.PDR7.BIT.B4 == ' + swId + '_PRESSED;\n' +
      '}\n';
  }
  if (useBuzzer) {
    fns += '\n/* ブザーを鳴らす：P76 を細かく ON／OFF する簡単な方法。\n' +
      '   本来はタイマV の出力（TMOV）で鳴らす部品です。count が鳴らす長さ、\n' +
      '   待ちの回数（30）が音の高さの目安です */\n' +
      'static void buzzer_sound(unsigned int count)\n' +
      '{\n' +
      '    unsigned int i;\n' +
      '    volatile unsigned int j;\n' +
      '    for (i = 0; i < count; i++) {\n' +
      '        IO.PDR7.BIT.B6 = 1;\n' +
      '        for (j = 0; j < 30; j++) {\n' +
      '        }\n' +
      '        IO.PDR7.BIT.B6 = 0;\n' +
      '        for (j = 0; j < 30; j++) {\n' +
      '        }\n' +
      '    }\n' +
      '}\n';
  }
  if (useSensors) {
    fns += '\n/* 赤外線センサーの値を読む（ch：0＝AN0、1＝AN1）。0〜1023、明るい所ほど小さい */\n' +
      'static int sensor_read(int ch)\n' +
      '{\n' +
      '    AD.ADCSR.BYTE = 0x00;\n' +
      '    AD.ADCSR.BIT.CH = ch;\n' +
      '    AD.ADCSR.BIT.ADST = 1;\n' +
      '    while (AD.ADCSR.BIT.ADF == 0) {\n' +
      '    }\n' +
      '    if (ch == 0) return AD.ADDRA >> 6;\n' +
      '    return AD.ADDRB >> 6;\n' +
      '}\n';
  }

  var mainInit = '';
  if (useLeds) {
    leds.forEach(function (part) { mainInit += '    ' + part.port + '_off();   /* 最初は消しておく */\n'; });
  }
  if (useMotors) mainInit += '    motor_stop();\n';
  var body = '';
  if (templateId === 'sw_fwd') {
    body = '    while (1) {\n' +
      '        if (sw_pressed()) {\n' +
      '            motor_right_run(50);\n' +
      '            motor_left_run(50);\n' +
      '        } else {\n' +
      '            motor_stop();\n' +
      '        }\n' +
      '    }\n';
  } else if (templateId === 'blink') {
    var ons = leds.map(function (p) { return '        ' + p.port + '_on();'; }).join('\n');
    var offs = leds.map(function (p) { return '        ' + p.port + '_off();'; }).join('\n');
    body = '    while (1) {\n' + ons + '\n        wait_loop();\n' + offs + '\n        wait_loop();\n    }\n';
  } else if (templateId === 'sw_buzzer') {
    body = '    while (1) {\n' +
      '        if (sw_pressed()) {\n' +
      '            buzzer_sound(40);   /* 押している間は鳴らし続ける */\n' +
      '        }\n' +
      '    }\n';
  } else if (templateId === 'sensor_stop') {
    var conds = sensors.map(function (p) {
      return 'sensor_read(' + (p.port === 'sen1' ? 0 : 1) + ') > LINE_THRESHOLD';
    }).join(' && ');
    body = '    motor_right_run(50);\n' +
      '    motor_left_run(50);\n' +
      '    /* センサーが黒いラインを見たら止まる（白い床では値は小さい） */\n' +
      '    while (!(' + conds + ')) {\n' +
      '    }\n' +
      '    motor_stop();\n' +
      '    while (1) {\n' +
      '    }\n';
  } else if (templateId === 'line_trace') {
    var chR = senR.port === 'sen1' ? 0 : 1;
    var chL = senL.port === 'sen1' ? 0 : 1;
    body = '    while (1) {\n' +
      '        int r = sensor_read(' + chR + ');   /* 右センサー */\n' +
      '        int l = sensor_read(' + chL + ');   /* 左センサー */\n' +
      '        if (r > LINE_THRESHOLD && l > LINE_THRESHOLD) {\n' +
      '            /* 両方とも黒いラインの上：まっすぐ進む */\n' +
      '            motor_right_run(50);\n' +
      '            motor_left_run(50);\n' +
      '        } else if (r > LINE_THRESHOLD) {\n' +
      '            /* 右だけがラインの上：右へ寄せる */\n' +
      '            motor_right_run(20);\n' +
      '            motor_left_run(60);\n' +
      '        } else if (l > LINE_THRESHOLD) {\n' +
      '            /* 左だけがラインの上：左へ寄せる */\n' +
      '            motor_right_run(60);\n' +
      '            motor_left_run(20);\n' +
      '        } else {\n' +
      '            /* ラインを見失った：ゆっくり探しながら進む */\n' +
      '            motor_right_run(25);\n' +
      '            motor_left_run(25);\n' +
      '        }\n' +
      '    }\n';
  }
  return { code: head + defs + '\n' + initLines + fns + '\nint main(void)\n{\n    board_init();\n' + mainInit + body + '\n    return 0;\n}\n' };
}

function gengoRoverH8PartsRun() {
  var sel = document.getElementById('roverH8Template');
  var msg = document.getElementById('roverH8PartsMsg');
  var templateId = sel ? sel.value : 'sw_fwd';
  var res = gengoRoverH8PartsGenerate(templateId, gengoRoverH8PartsCollect());
  if (res.error) { if (msg) msg.textContent = res.error; return; }
  gengoRoverH8PartsSave();
  gengoCOpenOrAddTab('roverh8_' + templateId, res.code, true);
  if (msg) msg.textContent = '新しいタブ「' + fileTabs[activeTab].name + '」にプログラムを入れました。';
  gengoCRunCheck();
  gengoPartsShowEditor();
}
function gengoRoverH8PartsInit() {
  var saved = gengoPartsLoad(GENGO_RVH8_PARTS_KEY);
  if (saved) {
    gengoPartsApply('rvh8part', saved);
    var tplEl0 = document.getElementById('roverH8Template');
    if (tplEl0 && saved.template && GENGO_RVH8_TEMPLATES[saved.template]) tplEl0.value = saved.template;
  }
  var table = document.getElementById('roverH8PartsTable');
  if (table) {
    table.addEventListener('change', gengoRoverH8PartsSave);
    table.addEventListener('input', gengoRoverH8PartsSave);
  }
  var tpl = document.getElementById('roverH8Template');
  if (tpl) {
    tpl.addEventListener('change', gengoRoverH8PartsSave);
    tpl.addEventListener('change', function () {
      gengoPartsShowTemplateDesc('roverH8Template', 'roverH8TemplateDesc', GENGO_RVH8_TEMPLATES);
    });
  }
  var btn = document.getElementById('btnRoverH8PartsGen');
  if (btn) btn.addEventListener('click', gengoRoverH8PartsRun);
  gengoPartsShowTemplateDesc('roverH8Template', 'roverH8TemplateDesc', GENGO_RVH8_TEMPLATES);
}

var GENGO_RVARM_PARTS_KEY = 'pychecker_roverarmparts';
var GENGO_RVARM_PART_KEYS = ['ml', 'mr', 'led1', 'led2', 'sw1', 'sen1', 'sen2'];
var GENGO_RVARM_PARTS_DEFAULTS = { motor_l: 'LMOTOR', motor_r: 'RMOTOR', led: 'LED1', sw: 'SW1', sen_l: 'SEN1', sen_r: 'SEN2' };
var GENGO_RVARM_TEMPLATES = {
  sw_fwd: { label: 'スイッチを押している間、前進する', need: ['motor_r', 'motor_l', 'sw'], desc: '基板のスイッチを押している間だけ、左右のモーターで前進します' },
  blink: { label: 'LED を点滅させる', need: ['led'], desc: 'ボードの LED が点いては消える、を繰り返します' },
  sw_led: { label: 'スイッチを押すと LED が点く', need: ['sw', 'led'], desc: 'スイッチを押している間だけ LED が点く、入力と出力の基本形です' },
  sensor_stop: { label: 'センサーが黒いラインを見たら止まる', need: ['motor_r', 'motor_l', 'sen'], desc: '前進し続け、センサーが黒いライン（止まる位置の目印）を見たら止まります' }
};

function gengoRoverArmPartsCollect() {
  return gengoPartsCollect('rvarmpart', GENGO_RVARM_PART_KEYS);
}
function gengoRoverArmPartsSave() {
  var sel = document.getElementById('roverArmTemplate');
  gengoPartsSave(GENGO_RVARM_PARTS_KEY, {
    template: sel ? sel.value : 'sw_fwd',
    rows: gengoPartsToRows(gengoRoverArmPartsCollect())
  });
}

function gengoRoverArmPartsGenerate(templateId, parts) {
  var tpl = GENGO_RVARM_TEMPLATES[templateId] || GENGO_RVARM_TEMPLATES.sw_fwd;
  var motorR = gengoPartsPick(parts, 'motor_r');
  var motorL = gengoPartsPick(parts, 'motor_l');
  var sw = gengoPartsPick(parts, 'sw');
  var leds = gengoPartsPickAll(parts, 'led');
  var senParts = gengoPartsPickAll(parts, 'sen_r').concat(gengoPartsPickAll(parts, 'sen_l'));
  var missing = [];
  tpl.need.forEach(function (role) {
    if (role === 'motor_r' && !motorR) missing.push(role);
    else if (role === 'motor_l' && !motorL) missing.push(role);
    else if (role === 'sw' && !sw) missing.push(role);
    else if (role === 'led' && !leds.length) missing.push(role);
    else if (role === 'sen' && !senParts.length) missing.push(role);
  });
  if (missing.length) return { error: gengoPartsMissingMsg(tpl.label, missing) };

  var useMotors = !!(motorR && motorL);
  var useSw = !!sw && tpl.need.indexOf('sw') >= 0;
  var useLeds = leds.length > 0 && (templateId === 'blink' || templateId === 'sw_led');
  var useSensors = senParts.length > 0 && templateId === 'sensor_stop';
  var swId = useSw ? gengoPartsIdent(gengoPartsDispName(sw, GENGO_RVARM_PARTS_DEFAULTS), 'SW1') : '';
  var partDesc = {
    ml: '左モーター（CN3）', mr: '右モーター（CN4）',
    led1: 'LED（緑、PIO0_3）', led2: 'LED（橙、PIO0_7）',
    sw1: 'プッシュスイッチ SW1（PIO0_1）',
    sen1: '赤外線センサー1（AD0）', sen2: '赤外線センサー2（AD1）'
  };
  var usedParts = [];
  parts.forEach(function (p) {
    if (!p.use) return;
    if ((p.role === 'motor_r' || p.role === 'motor_l') && useMotors) usedParts.push(p);
    else if (p.role === 'sw' && useSw) usedParts.push(p);
    else if (p.role === 'led' && useLeds) usedParts.push(p);
    else if ((p.role === 'sen_r' || p.role === 'sen_l') && useSensors) usedParts.push(p);
  });
  var partLines = usedParts.map(function (p) {
    return '   ' + gengoPartsDispName(p, GENGO_RVARM_PARTS_DEFAULTS) + '＝' + (partDesc[p.port] || p.port) +
      '・' + (GENGO_PARTS_ROLES[p.role] || p.role);
  });

  var head = '/* ビュートローバーARM（VS-WRC103LV／LPC1343）：部品リストから作ったプログラム\n' +
    '   動き：' + tpl.label + '\n' +
    '   部品：\n' + partLines.join('\n') + '\n' +
    '   ※ビュートローバーARM 実機専用のプログラムです。このツールの「▶ 実行する」\n' +
    '     （PC側の実行）では動きません。\n' +
    '   開発の作法（LPCXpresso＋.bin を USB ドライブへコピー）は\n' +
    '   「🔌 ボード対応」のビュートローバーARM の節を見てください。\n' +
    '   */\n#include "LPC13xx.h"\n';

  
  var needGpio0 = useMotors || useLeds || useSw;
  var needGpio1 = useMotors;
  var needGpio2 = useMotors;
  var defs = '';
  if (needGpio0 || needGpio1 || needGpio2) defs += '\n/* GPIO の番地（データシートの値） */\n';
  if (needGpio0) defs += '#define GPIO0_DIR  (*(volatile unsigned int *)0x50008000)\n#define GPIO0_DATA (*(volatile unsigned int *)0x50003FFC)\n';
  if (needGpio1) defs += '#define GPIO1_DIR  (*(volatile unsigned int *)0x50018000)\n#define GPIO1_DATA (*(volatile unsigned int *)0x50013FFC)\n';
  if (needGpio2) defs += '#define GPIO2_DIR  (*(volatile unsigned int *)0x50028000)\n#define GPIO2_DATA (*(volatile unsigned int *)0x50023FFC)\n';
  if (useSensors) defs += '\n#define LINE_THRESHOLD 500   /* センサーの値がこの値より大きければ「黒いラインの上」 */\n';
  if (useSw) defs += '\n#define ' + swId + '_PRESSED 0   /* ' + gengoPartsDispName(sw, GENGO_RVARM_PARTS_DEFAULTS) + ' を押したときに PIO0_1 の読みがなる値（プルアップあり：押すと 0） */\n';

  var fns = '';
  if (useSensors) {
    var ioconLines = '';
    senParts.forEach(function (p) {
      if (p.port === 'sen1') ioconLines += '    LPC_IOCON->PIO0_11 = 0x02;   /* PIO0_11 を AD0（アナログ入力）に切り替える */\n';
      else ioconLines += '    LPC_IOCON->PIO1_0 = 0x02;   /* PIO1_0 を AD1（アナログ入力）に切り替える */\n';
    });
    fns += '\n/* A/D コンバータの用意（センサーの値を読むため） */\n' +
      'static void adc_init(void)\n' +
      '{\n' +
      '    LPC_SYSCON->PDRUNCFG &= ~(1 << 4);   /* A/D コンバータの電源を入れる */\n' +
      '    LPC_SYSCON->SYSAHBCLKCTRL |= (1 << 13);   /* A/D コンバータへクロックを供給する */\n' +
      ioconLines +
      '    LPC_ADC->CR = (5 << 8);   /* クロック分周（72MHz → 12MHz） */\n' +
      '}\n' +
      '\n/* 赤外線センサーの値を読む（ch：0＝AD0、1＝AD1）。0〜1023、明るい所ほど小さい */\n' +
      'static int sensor_read(int ch)\n' +
      '{\n' +
      '    LPC_ADC->CR = (5 << 8) | (1 << ch) | (1 << 24);\n' +
      '    while ((LPC_ADC->DR[ch] & (1 << 31)) == 0) {\n' +
      '    }\n' +
      '    return (int)((LPC_ADC->DR[ch] >> 6) & 0x3FF);\n' +
      '}\n';
  }
  if (useMotors) {
    fns += '\n/* 左右のモーターを前進方向に回す（速度ピンは ON＝全速） */\n' +
      'static void motor_forward(void)\n' +
      '{\n' +
      '    GPIO2_DATA = (GPIO2_DATA & ~0x0000000F) | 0x00000005;   /* 前進のパターン */\n' +
      '    GPIO0_DATA = GPIO0_DATA | 0x00000100;   /* 左モーターの速度ピン PIO0_8 を ON */\n' +
      '    GPIO1_DATA = GPIO1_DATA | 0x00000200;   /* 右モーターの速度ピン PIO1_9 を ON */\n' +
      '}\n' +
      '\n/* 両モーターを止める（速度ピンを OFF） */\n' +
      'static void motor_stop(void)\n' +
      '{\n' +
      '    GPIO0_DATA = GPIO0_DATA & ~0x00000100;\n' +
      '    GPIO1_DATA = GPIO1_DATA & ~0x00000200;\n' +
      '}\n';
  }
  if (useLeds) {
    leds.forEach(function (part) {
      var mask = part.port === 'led1' ? '0x00000008' : '0x00000080';
      var pin = part.port === 'led1' ? 'PIO0_3' : 'PIO0_7';
      var color = part.port === 'led1' ? '緑' : '橙';
      fns += '\n/* ' + gengoPartsDispName(part, GENGO_RVARM_PARTS_DEFAULTS) + '（' + color + '、' + pin + '）の点け消し（負論理：0 で点灯） */\n' +
        'static void ' + part.port + '_on(void) { GPIO0_DATA = GPIO0_DATA & ~' + mask + '; }\n' +
        'static void ' + part.port + '_off(void) { GPIO0_DATA = GPIO0_DATA | ' + mask + '; }\n';
    });
  }
  if (templateId === 'blink') {
    fns += '\n/* 少し待つ（点滅の間隔。数値が大きいほどゆっくり） */\n' +
      'static void wait_loop(void)\n' +
      '{\n' +
      '    volatile unsigned int i;\n' +
      '    for (i = 0; i < 500000; i++) {\n' +
      '    }\n' +
      '}\n';
  }
  if (useSw) {
    fns += '\n/* スイッチが押されているかを返す（1＝押されている） */\n' +
      'static int sw_pressed(void)\n' +
      '{\n' +
      '    int v = (GPIO0_DATA & 0x00000002) ? 1 : 0;\n' +
      '    return v == ' + swId + '_PRESSED;\n' +
      '}\n';
  }

  var setup = '';
  if (useMotors) {
    setup += '    GPIO2_DIR = GPIO2_DIR | 0x0000000F;   /* モーター方向ピン PIO2_0〜PIO2_3 を出力に */\n' +
      '    GPIO0_DIR = GPIO0_DIR | 0x00000100;   /* 左モーターの速度ピン PIO0_8 を出力に */\n' +
      '    GPIO1_DIR = GPIO1_DIR | 0x00000200;   /* 右モーターの速度ピン PIO1_9 を出力に */\n';
  }
  if (useLeds) {
    leds.forEach(function (part) {
      var mask = part.port === 'led1' ? '0x00000008' : '0x00000080';
      var pin = part.port === 'led1' ? 'PIO0_3' : 'PIO0_7';
      setup += '    GPIO0_DIR = GPIO0_DIR | ' + mask + ';   /* ' + gengoPartsDispName(part, GENGO_RVARM_PARTS_DEFAULTS) + '（' + pin + '）を出力に */\n';
    });
  }
  if (useSw) setup += '    GPIO0_DIR = GPIO0_DIR & ~0x00000002;   /* SW1（PIO0_1）を入力に */\n';
  if (useSensors) setup += '    adc_init();\n';
  if (useLeds) leds.forEach(function (part) { setup += '    ' + part.port + '_off();   /* 最初は消しておく */\n'; });
  if (useMotors) setup += '    motor_stop();\n';

  var body = '';
  if (templateId === 'sw_fwd') {
    body = '    while (1) {\n' +
      '        if (sw_pressed()) {\n' +
      '            motor_forward();\n' +
      '        } else {\n' +
      '            motor_stop();\n' +
      '        }\n' +
      '    }\n';
  } else if (templateId === 'blink') {
    var ons = leds.map(function (p) { return '        ' + p.port + '_on();'; }).join('\n');
    var offs = leds.map(function (p) { return '        ' + p.port + '_off();'; }).join('\n');
    body = '    while (1) {\n' + ons + '\n        wait_loop();\n' + offs + '\n        wait_loop();\n    }\n';
  } else if (templateId === 'sw_led') {
    var ons2 = leds.map(function (p) { return '            ' + p.port + '_on();'; }).join('\n');
    var offs2 = leds.map(function (p) { return '            ' + p.port + '_off();'; }).join('\n');
    body = '    while (1) {\n' +
      '        if (sw_pressed()) {\n' + ons2 + '\n' +
      '        } else {\n' + offs2 + '\n' +
      '        }\n' +
      '    }\n';
  } else if (templateId === 'sensor_stop') {
    var conds = senParts.map(function (p) {
      return 'sensor_read(' + (p.port === 'sen1' ? 0 : 1) + ') > LINE_THRESHOLD';
    }).join(' && ');
    body = '    motor_forward();\n' +
      '    /* センサーが黒いラインを見たら止まる（白い床では値は小さい） */\n' +
      '    while (!(' + conds + ')) {\n' +
      '    }\n' +
      '    motor_stop();\n' +
      '    while (1) {\n' +
      '    }\n';
  }
  return { code: head + defs + fns + '\nint main(void)\n{\n' + setup + body + '\n    return 0;\n}\n' };
}

function gengoRoverArmPartsRun() {
  var sel = document.getElementById('roverArmTemplate');
  var msg = document.getElementById('roverArmPartsMsg');
  var templateId = sel ? sel.value : 'sw_fwd';
  var res = gengoRoverArmPartsGenerate(templateId, gengoRoverArmPartsCollect());
  if (res.error) { if (msg) msg.textContent = res.error; return; }
  gengoRoverArmPartsSave();
  gengoCOpenOrAddTab('roverarm_' + templateId, res.code, true);
  if (msg) msg.textContent = '新しいタブ「' + fileTabs[activeTab].name + '」にプログラムを入れました。';
  gengoCRunCheck();
  gengoPartsShowEditor();
}
function gengoRoverArmPartsInit() {
  var saved = gengoPartsLoad(GENGO_RVARM_PARTS_KEY);
  if (saved) {
    gengoPartsApply('rvarmpart', saved);
    var tplEl0 = document.getElementById('roverArmTemplate');
    if (tplEl0 && saved.template && GENGO_RVARM_TEMPLATES[saved.template]) tplEl0.value = saved.template;
  }
  var table = document.getElementById('roverArmPartsTable');
  if (table) {
    table.addEventListener('change', gengoRoverArmPartsSave);
    table.addEventListener('input', gengoRoverArmPartsSave);
  }
  var tpl = document.getElementById('roverArmTemplate');
  if (tpl) {
    tpl.addEventListener('change', gengoRoverArmPartsSave);
    tpl.addEventListener('change', function () {
      gengoPartsShowTemplateDesc('roverArmTemplate', 'roverArmTemplateDesc', GENGO_RVARM_TEMPLATES);
    });
  }
  var btn = document.getElementById('btnRoverArmPartsGen');
  if (btn) btn.addEventListener('click', gengoRoverArmPartsRun);
  gengoPartsShowTemplateDesc('roverArmTemplate', 'roverArmTemplateDesc', GENGO_RVARM_TEMPLATES);
}

var GENGO_RASPI_PARTS_KEY = 'pychecker_raspiparts';
var GENGO_RASPI_PART_KEYS = ['4', '17', '27', '22', '23', '24', '25', '5', '6', '12', '13', '26'];
var GENGO_RASPI_PHYS = { '4': 7, '17': 11, '27': 13, '22': 15, '23': 16, '24': 18, '25': 22, '5': 29, '6': 31, '12': 32, '13': 33, '26': 37 };
var GENGO_RASPI_PARTS_DEFAULTS = { led: 'LED1', sw: 'SW1', buzzer: 'BUZZER1', pwm: 'LED2' };
var GENGO_RASPI_TEMPLATES = {
  blink: { label: 'LED を点滅させる', need: ['led'], desc: 'LED が点いては消える、を繰り返します' },
  sw_led: { label: 'ボタンを押すと LED が点く', need: ['sw', 'led'], desc: 'ボタンを押している間だけ LED が点く、入力と出力の基本形です' },
  sw_toggle: { label: 'ボタンを押すたびに LED が点いたり消えたり（トグル）', need: ['sw', 'led'], desc: 'ボタンを押すたびに、LED の点いたり消えたりが切り替わります' },
  sw_buzzer: { label: 'ボタンを押すとブザーが鳴る', need: ['sw', 'buzzer'], desc: 'ボタンを押している間、ブザーが鳴り続けます' },
  pwm_fade: { label: 'PWM LED がふわっと明滅する', need: ['pwm'], desc: 'PWM LED がゆっくり明るくなったり暗くなったりを繰り返します' }
};
var GENGO_RASPI_MODEL_LABELS = {
  pi5: 'Raspberry Pi 5', pi4: 'Raspberry Pi 4／Pi 3', zero2w: 'Raspberry Pi Zero 2 W',
  pico: 'Pico／Pico W', pico2: 'Pico 2／Pico 2 W'
};

function gengoRaspiPartsCollect() {
  return gengoPartsCollect('raspipart', GENGO_RASPI_PART_KEYS);
}
function gengoRaspiPartsSave() {
  var sel = document.getElementById('raspiTemplate');
  gengoPartsSave(GENGO_RASPI_PARTS_KEY, {
    template: sel ? sel.value : 'blink',
    rows: gengoPartsToRows(gengoRaspiPartsCollect())
  });
}

function gengoRaspiPartsGenerate(templateId, parts, model) {
  var tpl = GENGO_RASPI_TEMPLATES[templateId] || GENGO_RASPI_TEMPLATES.blink;
  var leds = gengoPartsPickAll(parts, 'led');
  var sws = gengoPartsPickAll(parts, 'sw');
  var buzzers = gengoPartsPickAll(parts, 'buzzer');
  var pwms = gengoPartsPickAll(parts, 'pwm');
  var missing = [];
  tpl.need.forEach(function (role) {
    if (role === 'led' && !leds.length) missing.push(role);
    else if (role === 'sw' && !sws.length) missing.push(role);
    else if (role === 'buzzer' && !buzzers.length) missing.push(role);
    else if (role === 'pwm' && !pwms.length) missing.push(role);
  });
  if (missing.length) return { error: gengoPartsMissingMsg(tpl.label, missing) };

  
  var rel = { led: [], sw: [], buzzer: [], pwm: [] };
  if (tpl.need.indexOf('led') >= 0) rel.led = leds;
  if (tpl.need.indexOf('sw') >= 0) rel.sw = sws;
  if (tpl.need.indexOf('buzzer') >= 0) rel.buzzer = buzzers;
  if (tpl.need.indexOf('pwm') >= 0) rel.pwm = pwms;
  var sw = rel.sw.length ? rel.sw[0] : null;

  
  var usedIdents = {};
  function identFor(part) {
    var nm = gengoPartsDispName(part, GENGO_RASPI_PARTS_DEFAULTS);
    var id = gengoPartsIdent(nm, 'PART_GPIO' + part.port);
    if (usedIdents[id]) id = id + '_GPIO' + part.port;
    if (usedIdents[id]) id = id + '_2';
    usedIdents[id] = true;
    return { part: part, name: nm, id: id };
  }
  var vLeds = rel.led.map(identFor);
  var vBuzzers = rel.buzzer.map(identFor);
  var vPwms = rel.pwm.map(identFor);
  var vSw = sw ? identFor(sw) : null;

  var modelLabel = GENGO_RASPI_MODEL_LABELS[model] || 'Raspberry Pi 4／Pi 3';
  var allUsed = vLeds.concat(vBuzzers, vPwms);
  if (vSw) allUsed.push(vSw);
  var partComment = allUsed.map(function (v) {
    return '#   ' + v.name + '＝GPIO' + v.part.port + '（物理ピン' + GENGO_RASPI_PHYS[v.part.port] + '）';
  }).join('\n');
  var head = '# ラズベリーパイ：部品リストから作ったプログラム\n' +
    '# 動き：' + tpl.label + '\n' +
    '# 部品：\n' + partComment + '\n' +
    '# 機種：' + modelLabel + '（「🔀 機種ごとの違い」のセレクタで選択中）\n' +
    '# ※このプログラムは、ラズベリーパイ本体の上で実行してください。\n' +
    '#   このツールの「▶ 実行する」では GPIO を操作できません。\n' +
    '#   gpiozero は Raspberry Pi OS に標準で入っています（Pi 5 でもこの書き方で動きます）。\n';
  if (model === 'pico' || model === 'pico2') {
    head += '# ※セレクタでは Pico 系が選ばれていますが、gpiozero は Linux ボード用です。\n' +
      '#   Pico では MicroPython を使ってください。\n';
  }

  var classes = [];
  if (vLeds.length) classes.push('LED');
  if (vSw) classes.push('Button');
  if (vBuzzers.length) classes.push('Buzzer');
  if (vPwms.length) classes.push('PWMLED');
  var code = head + '\nfrom gpiozero import ' + classes.join(', ') + '\n';
  if (templateId === 'sw_toggle') code += 'from signal import pause\n';
  else code += 'from time import sleep\n';
  code += '\n';

  var decls = '';
  vLeds.forEach(function (v) { decls += v.id + ' = LED(' + v.part.port + ')  # ' + v.name + '\n'; });
  if (vSw) decls += vSw.id + ' = Button(' + vSw.part.port + ')  # ' + vSw.name + '（ボタンのもう一方の端子は GND へ）\n';
  vBuzzers.forEach(function (v) { decls += v.id + ' = Buzzer(' + v.part.port + ')  # ' + v.name + '\n'; });
  vPwms.forEach(function (v) { decls += v.id + ' = PWMLED(' + v.part.port + ')  # ' + v.name + '\n'; });
  code += decls + '\n';

  function linesFor(list, method, indent) {
    return list.map(function (v) { return indent + v.id + '.' + method + '()'; }).join('\n');
  }
  var body = '';
  if (templateId === 'blink') {
    body = 'while True:\n' +
      linesFor(vLeds, 'on', '    ') + '\n' +
      '    sleep(0.5)\n' +
      linesFor(vLeds, 'off', '    ') + '\n' +
      '    sleep(0.5)\n';
  } else if (templateId === 'sw_led' || templateId === 'sw_buzzer') {
    var targets = templateId === 'sw_led' ? vLeds : vBuzzers;
    body = 'while True:\n' +
      '    if ' + vSw.id + '.is_pressed:\n' +
      linesFor(targets, 'on', '        ') + '\n' +
      '    else:\n' +
      linesFor(targets, 'off', '        ') + '\n' +
      '    sleep(0.1)\n';
  } else if (templateId === 'sw_toggle') {
    if (vLeds.length === 1) {
      body = '# ボタンが押されるたびに、LED の点いたり消えたりが切り替わります\n' +
        vSw.id + '.when_pressed = ' + vLeds[0].id + '.toggle\n' +
        '\n' +
        '# プログラムを動かし続けるための待ち（終わるときは Ctrl+C）\n' +
        'pause()\n';
    } else {
      body = 'def toggle_leds():\n' +
        linesFor(vLeds, 'toggle', '    ') + '\n' +
        '\n' +
        '\n' +
        '# ボタンが押されるたびに、LED の点いたり消えたりが切り替わります\n' +
        vSw.id + '.when_pressed = toggle_leds\n' +
        '\n' +
        '# プログラムを動かし続けるための待ち（終わるときは Ctrl+C）\n' +
        'pause()\n';
    }
  } else if (templateId === 'pwm_fade') {
    var up = vPwms.map(function (v) { return '        ' + v.id + '.value = v / 100'; }).join('\n');
    body = 'while True:\n' +
      '    for v in range(0, 101, 5):\n' + up + '\n' +
      '        sleep(0.05)\n' +
      '    for v in range(100, -1, -5):\n' + up + '\n' +
      '        sleep(0.05)\n';
  }
  return { code: code + body };
}

function gengoRaspiPartsRun() {
  var sel = document.getElementById('raspiTemplate');
  var msg = document.getElementById('raspiPartsMsg');
  var templateId = sel ? sel.value : 'blink';
  var modelSel = document.getElementById('raspiModelSelect');
  var model = modelSel ? modelSel.value : 'pi4';
  var res = gengoRaspiPartsGenerate(templateId, gengoRaspiPartsCollect(), model);
  if (res.error) { if (msg) msg.textContent = res.error; return; }
  gengoRaspiPartsSave();
  if (msg) msg.textContent = 'Python のプログラムを作りました。Python モードの新しいタブに入っています。';
  
  gengoSetMode('python');
  gengoCOpenOrAddTab('raspi_' + templateId, res.code, true);
  gengoOrigRunFullCheck();
  gengoPartsShowEditor();
}
function gengoRaspiPartsInit() {
  var saved = gengoPartsLoad(GENGO_RASPI_PARTS_KEY);
  if (saved) {
    gengoPartsApply('raspipart', saved);
    var tplEl0 = document.getElementById('raspiTemplate');
    if (tplEl0 && saved.template && GENGO_RASPI_TEMPLATES[saved.template]) tplEl0.value = saved.template;
  }
  var table = document.getElementById('raspiPartsTable');
  if (table) {
    table.addEventListener('change', gengoRaspiPartsSave);
    table.addEventListener('input', gengoRaspiPartsSave);
  }
  var tpl = document.getElementById('raspiTemplate');
  if (tpl) {
    tpl.addEventListener('change', gengoRaspiPartsSave);
    tpl.addEventListener('change', function () {
      gengoPartsShowTemplateDesc('raspiTemplate', 'raspiTemplateDesc', GENGO_RASPI_TEMPLATES);
    });
  }
  var btn = document.getElementById('btnRaspiPartsGen');
  if (btn) btn.addEventListener('click', gengoRaspiPartsRun);
  gengoPartsShowTemplateDesc('raspiTemplate', 'raspiTemplateDesc', GENGO_RASPI_TEMPLATES);
}

var GENGO_RESET_CODE_KEYS = ['pychecker_files', 'pychecker_cfiles', 'pychecker_webfiles', 'pychecker_ktfiles', 'pychecker_javafiles', 'pychecker_javascriptfiles', 'pychecker_sqlfiles', 'pychecker_cssfiles', 'pychecker_texteditor', 'pychecker_texteditor_bytes', 'pychecker_texttabs', 'pychecker_bintabs'];
var GENGO_RESET_TAB_NAMES = { python: 'python_program', c: 'c_program', web: 'web_page', kotlin: 'kotlin_program', java: 'java_program', javascript: 'javascript_program', sql: 'sql_program', css: 'css_style' };
function gengoResetAllCode() {
  var text = '開いているタブのコードを全部消して、空のタブ1つだけの最初の状態に戻します。\n\n' +
    '消えるもの：Python／C／Web／Kotlin／Java／JavaScript／SQL／CSS の各モードのタブとコード、テキストエディタの内容、自動保存された作業内容\n' +
    '消えないもの：設定（フォント・ハイライトなど）、問題集の解いた記録、ボードの部品の名前\n\n' +
    '本当にコードを全部消しますか？';
  if (!window.confirm(text)) return;
  
  GENGO_RESET_CODE_KEYS.forEach(function (k) {
    try { localStorage.removeItem(k); } catch (e) {}
  });
  
  gengoPyTabs = [{ name: 'python_program', code: '' }];
  gengoPyActive = 0;
  
  var txt = document.getElementById('txtEditor');
  if (txt) txt.value = '';
  try { gengoTxtBytes = null; gengoTxtName = ''; gengoTxtDecoded = ''; } catch (e) {}
  if (typeof gengoTxtUpdateStats === 'function') gengoTxtUpdateStats();
  if (typeof gengoTxtHistReset === 'function') gengoTxtHistReset();
  
  try {
    if (gengoBinData) {
      gengoBinData = null;
      gengoBinOrig = null;
      if (typeof gengoBinRenderAll === 'function') gengoBinRenderAll();
    }
  } catch (e) {}
  
  if (typeof window.gengoClearFileTabs === 'function') window.gengoClearFileTabs();

  var mode = gengoMode;
  if (['python','c','web','kotlin','java','javascript','sql','css'].indexOf(mode) < 0) {
    mode = (typeof gengoFileBackMode !== 'undefined' && gengoFileBackMode) ? gengoFileBackMode : 'python';
  }
  var tabName = GENGO_RESET_TAB_NAMES[mode] || 'python_program';
  fileTabs = [{ name: tabName, code: '' }];
  activeTab = 0;
  editor.value = '';
  if (titleInput) titleInput.value = tabName;
  
  gengoHistMap.clear();
  gengoHistTab = null;
  gengoHistLoad(fileTabs[0]);
  renderTabs();
  renderEditor();
  try { saveTabs(); } catch (e) {}
  
  if (gengoMode === 'c') gengoCRunCheck();
  else if (gengoMode === 'web' && typeof gengoWebRunCheck === 'function') gengoWebRunCheck();
  else if (gengoMode === 'kotlin' && typeof gengoKtRunCheck === 'function') gengoKtRunCheck();
  else if (gengoMode === 'python') gengoOrigRunFullCheck();
  editor.focus();
}
(function () {
  var btnReset = document.getElementById('btnResetCode');
  if (btnReset) btnReset.addEventListener('click', gengoResetAllCode);
})();

function gengoBoardShow() {
  var sel = document.getElementById('boardSelect');
  var v = sel ? sel.value : 'h8';
  ['h8', 'roverh8', 'roverarm', 'raspi'].forEach(function (k) {
    var el = document.getElementById('boardSec-' + k);
    if (el) el.style.display = (k === v) ? '' : 'none';
  });
}

function gengoRaspiModelShow() {
  var sel = document.getElementById('raspiModelSelect');
  var v = sel ? sel.value : 'pi5';
  ['pi5', 'pi4', 'zero2w', 'pico', 'pico2'].forEach(function (k) {
    var el = document.getElementById('raspiCard-' + k);
    if (el) el.style.display = (k === v) ? '' : 'none';
  });
}

var GENGO_MODE_KEY = 'pychecker_mode';
var GENGO_CFILES_KEY = 'pychecker_cfiles';
var GENGO_CRIBBON_KEY = 'pychecker_ribbon_c';
var GENGO_PY_PANELS = ['gen', 'edit', 'run', 'api', 'pysample'];
var GENGO_C_PANELS = ['csample', 'cedit', 'crun', 'board', 'cprob'];
var gengoMode = 'python';
window.__gengoMode = 'python';
var gengoPyTabs = null, gengoPyActive = 0, gengoPyRibbon = '';
var gengoCOpen = '';
try { gengoCOpen = localStorage.getItem(GENGO_CRIBBON_KEY) || ''; } catch (e) {}
if (GENGO_C_PANELS.indexOf(gengoCOpen) < 0) gengoCOpen = '';

var gengoOrigRunFullCheck = runFullCheck;
var gengoOrigSaveTabs = saveTabs;
runFullCheck = async function () {
  if (gengoMode === 'c') return gengoCRunCheck();
  return gengoOrigRunFullCheck();
};
saveTabs = function () {
  if (gengoMode === 'c') {
    try {
      fileTabs[activeTab].code = editor.value;
      localStorage.setItem(GENGO_CFILES_KEY, JSON.stringify({ tabs: fileTabs, active: activeTab }));
    } catch (e) {}
  } else {
    gengoOrigSaveTabs();
  }
};

function gengoCLoadState() {
  try {
    var raw = localStorage.getItem(GENGO_CFILES_KEY);
    if (raw) {
      var data = JSON.parse(raw);
      if (data && Array.isArray(data.tabs) && data.tabs.length) {
        var list = data.tabs.filter(function (t) { return t && typeof t.name === 'string'; })
          .map(function (t) { return { name: t.name, code: String(t.code || ''), hid: (typeof t.hid === 'string' && t.hid) ? t.hid : undefined }; });
        if (list.length) return { tabs: list, active: Math.min(Math.max(0, data.active | 0), list.length - 1) };
      }
    }
  } catch (e) {}
  return { tabs: [{ name: 'c_program', code: '' }], active: 0 };
}

function gengoCurrentPyRibbon() {
  for (var i = 0; i < GENGO_PY_PANELS.length; i++) {
    var b = document.getElementById('panelBody-' + GENGO_PY_PANELS[i]);
    if (b && b.style.display !== 'none') return GENGO_PY_PANELS[i];
  }
  return '';
}
function gengoPyApplyRibbon(openName) {
  GENGO_PY_PANELS.forEach(function (name) {
    var body = document.getElementById('panelBody-' + name);
    var head = document.querySelector('[data-panel-head="' + name + '"]');
    var open = (gengoMode === 'python' && name === openName);
    if (body) body.style.display = open ? '' : 'none';
    if (head) { head.setAttribute('aria-expanded', open ? 'true' : 'false'); head.classList.toggle('active', open); }
  });
  try { localStorage.setItem('pychecker_ribbon', openName || ''); } catch (e) {}
}
function gengoCApplyRibbon() {
  GENGO_C_PANELS.forEach(function (name) {
    var body = document.getElementById('panelBody-' + name);
    var head = document.querySelector('[data-cpanel-head="' + name + '"]');
    var open = (gengoMode === 'c' && name === gengoCOpen);
    if (body) body.style.display = open ? '' : 'none';
    if (head) { head.setAttribute('aria-expanded', open ? 'true' : 'false'); head.classList.toggle('active', open); }
  });
}

function gengoSyncPyCompletionBtn() {
  var stored = 'on';
  try { stored = localStorage.getItem('pychecker_completion') || 'on'; } catch (e) {}
  var btn = document.getElementById('btnCompletion');
  if (!btn) return;
  var shown = btn.textContent.indexOf('ON') >= 0 ? 'on' : 'off';
  if (stored !== shown) btn.click();
}

var gengoRunEls = null;
function gengoApplyModeUI() {
  var isC = gengoMode === 'c';
  document.getElementById('modeBtnPy').classList.toggle('active', !isC);
  document.getElementById('modeBtnC').classList.toggle('active', isC);
  document.querySelectorAll('[data-panel-head]').forEach(function (h) { h.style.display = isC ? 'none' : ''; });
  document.querySelectorAll('[data-cpanel-head]').forEach(function (h) { h.style.display = isC ? '' : 'none'; });
  var h1 = document.querySelector('header h1');
  if (h1) h1.textContent = '言語職人';
  document.title = '言語職人';
  editor.placeholder = isC
    ? 'ここにCのプログラムを貼り付けるか、書き込んでください'
    : 'ここにPythonのプログラムを貼り付けるか、書き込んでください';
  if (!gengoRunEls) {
    

    gengoRunEls = [];
    document.querySelectorAll('h2.sec').forEach(function (h) {
      if (h.textContent.indexOf('実行結果') >= 0) gengoRunEls.push({ el: h, disp: h.style.display });
    });
    gengoRunEls.push({ el: consoleBox, disp: consoleBox.style.display });
    if (consoleBox.nextElementSibling) gengoRunEls.push({ el: consoleBox.nextElementSibling, disp: consoleBox.nextElementSibling.style.display });
    var dp = document.getElementById('debugPanel');
    if (dp) gengoRunEls.push({ el: dp, disp: dp.style.display });
    var ap = document.getElementById('apiCatalogPanel');
    if (ap) gengoRunEls.push({ el: ap, disp: ap.style.display });
  }
  gengoRunEls.forEach(function (rec) { if (rec.el) rec.el.style.display = isC ? 'none' : rec.disp; });
  fileOpenEl.accept = isC ? '.txt,.c,.h,text/plain' : '.txt,.py,text/plain';
  var cl = document.getElementById('completionList');
  if (cl) cl.style.display = 'none';
  if (isC) {
    GENGO_PY_PANELS.forEach(function (name) {
      var b = document.getElementById('panelBody-' + name);
      if (b) b.style.display = 'none';
    });
    gengoCApplyRibbon();
    document.getElementById('btnCWrap').textContent = document.getElementById('btnWrap').textContent;
  } else {
    GENGO_C_PANELS.forEach(function (name) {
      var b = document.getElementById('panelBody-' + name);
      if (b) b.style.display = 'none';
    });
    gengoPyApplyRibbon(gengoPyRibbon);
    gengoSyncPyCompletionBtn();
  }
}

function gengoSetMode(m) {
  if (m === gengoMode) return;
  fileTabs[activeTab].code = editor.value;
  if (gengoMode === 'python') {
    gengoOrigSaveTabs();
    gengoPyTabs = fileTabs; gengoPyActive = activeTab;
    gengoPyRibbon = gengoCurrentPyRibbon();
    var cs = gengoCLoadState();
    fileTabs = cs.tabs; activeTab = cs.active;
  } else {
    saveTabs(); 
    fileTabs = gengoPyTabs || [{ name: 'python_program', code: '' }];
    activeTab = Math.min(gengoPyActive || 0, fileTabs.length - 1);
  }
  gengoMode = m;
  window.__gengoMode = m;
  try { localStorage.setItem(GENGO_MODE_KEY, m); } catch (e) {}
  editor.value = fileTabs[activeTab].code;
  titleInput.value = fileTabs[activeTab].name;
  gengoHistLoad(fileTabs[activeTab]);
  renderTabs();
  renderEditor();
  gengoApplyModeUI();
  if (m === 'python') { saveTabs(); gengoOrigRunFullCheck(); }
  else { gengoCRunCheck(); }
}

var gengoCSampleShown = 50;
function gengoCOpenSample(s) {
      if (Array.isArray(s.files) && s.files.length > 1) {
        /* 複数ファイルは正確なファイル名のタブで開く。同名タブは増やさない。
           内容が違う同名タブがあるときだけ、置き換えるか確認する */
        var differing = s.files.filter(function (f) {
          return fileTabs.some(function (t) { return t.name === f.name && t.code !== f.code; });
        });
        var update = true;
        if (differing.length && typeof confirm === 'function') {
          update = confirm('タブ「' + differing.map(function (f) { return f.name; }).join('、') +
            '」はすでにあります。サンプルの内容で置き換えますか？\n（キャンセルすると、今のタブの内容のまま開きます）');
        }
        var ordered = s.files.slice().sort(function (a, b2) {
          function rank(f) {
            if (f.name === 'main.c') return 3;
            if (/\.c$/i.test(f.name) && /\bint\s+main\s*\(/.test(f.code)) return 2;
            if (/\.c$/i.test(f.name)) return 1;
            return 0;
          }
          return rank(a) - rank(b2);
        });
        ordered.forEach(function (f) { gengoCOpenOrAddTab(f.name, f.code, update); });
      } else if (Array.isArray(s.files) && s.files.length === 1) {
        /* 1ファイルだけのサンプルはサンプル名のタブで開く（main.c タブの重複防止） */
        gengoCOpenOrAddTab(s.name, s.files[0].code, false);
      } else {
        gengoCOpenOrAddTab(s.name, s.code, false);
      }
      if (gengoMode === 'c') gengoCRunCheck();
      editor.focus();
}

function gengoCSampleCode(s) {
  if (Array.isArray(s.files) && s.files.length) {
    return s.files.map(function (f) { return f.name + '\n' + f.code; }).join('\n');
  }
  return s.code || '';
}

function gengoRenderSampleList() {
  var sel = document.getElementById('cChapSelect');
  var box = document.getElementById('cSampleList');
  if (!sel || !box) return;
  var search = document.getElementById('cSampleSearch');
  var count = document.getElementById('cSampleCount');
  var word = search ? search.value.trim() : '';
  box.innerHTML = '';
  if (word) {
    /* 名前・テーマだけでなく、コードの中の文字でも探す（関連度順） */
    var pool = [];
    Object.keys(GENGO_C_SAMPLES).forEach(function (key) {
      var opt = sel.querySelector('option[value="' + key + '"]');
      var label = opt ? opt.textContent.replace(/（\d+）$/, '') : key;
      (GENGO_C_SAMPLES[key] || []).forEach(function (sample) {
        pool.push({ name: sample.name, category: label, code: gengoCSampleCode(sample), ref: sample });
      });
    });
    var results = window.GengoSampleSearch.searchSamples(word, pool);
    if (count) {
      count.textContent = '「' + word + '」：' + results.length + '件（関連度順）' +
        (results.length > gengoCSampleShown
          ? '／' + Math.min(gengoCSampleShown, results.length) + '件を表示中' : '');
    }
    if (!results.length) {
      box.innerHTML = '<span class="note">「' + esc(word) + '」に合うサンプルはありませんでした。' +
        '別の言葉（例：printf、scanf、ポインタ）で探すか、検索欄を空にするとテーマごとに選べます。</span>';
      return;
    }
    results.slice(0, gengoCSampleShown).forEach(function (result) {
      box.appendChild(window.GengoSampleSearch.resultElement(result, function () {
        gengoCOpenSample(result.ref);
      }));
    });
    var more = window.GengoSampleSearch.moreButton(
      Math.min(gengoCSampleShown, results.length), results.length, function () {
        gengoCSampleShown += window.GengoSampleSearch.PAGE_SIZE;
        gengoRenderSampleList();
      });
    if (more) box.appendChild(more);
    return;
  }
  if (count) count.textContent = '';
  var list = GENGO_C_SAMPLES[sel.value] || [];
  list.forEach(function (s) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = '📄 ' + s.name;
    b.style.background = 'var(--btn-bg)';
    b.addEventListener('click', function () { gengoCOpenSample(s); });
    box.appendChild(b);
  });
  if (!list.length) box.innerHTML = '<span class="note">このテーマのサンプルは準備中です。</span>';
}

document.getElementById('modeBtnPy').addEventListener('click', function () { gengoSetMode('python'); });
document.getElementById('modeBtnC').addEventListener('click', function () { gengoSetMode('c'); });

var gengoManualModal = document.getElementById('manualModal');
function gengoOpenManual() {
  var body = document.getElementById('manualBody');
  var py = document.getElementById('manualPy'), c = document.getElementById('manualC');
  if (body && py && c) {
    if (gengoMode === 'c') body.insertBefore(c, py);
    else body.insertBefore(py, c);
  }
  gengoManualModal.style.display = 'flex';
  gengoManualModal.scrollTop = 0;
}
function gengoCloseManual() { gengoManualModal.style.display = 'none'; }
document.getElementById('btnManual').addEventListener('click', gengoOpenManual);
document.getElementById('btnManualClose').addEventListener('click', gengoCloseManual);
gengoManualModal.addEventListener('click', function (e) { if (e.target === gengoManualModal) gengoCloseManual(); });
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && gengoManualModal.style.display !== 'none') gengoCloseManual();
});
document.querySelectorAll('[data-cpanel-head]').forEach(function (head) {
  head.addEventListener('click', function () {
    var name = head.getAttribute('data-cpanel-head');
    gengoCOpen = (gengoCOpen === name) ? '' : name;
    try { localStorage.setItem(GENGO_CRIBBON_KEY, gengoCOpen); } catch (e) {}
    gengoCApplyRibbon();
  });
});
document.getElementById('btnCCheck').addEventListener('click', function () { gengoCRunCheck(); });
document.getElementById('btnCFix').addEventListener('click', function () {
  var before = editor.value;
  var tabName = gengoCCurrentTabName();
  var nonC = (typeof gengoCDetectNonC === 'function') ? gengoCDetectNonC(before, tabName) : null;
  var r = nonC ? gengoCFix(before, tabName) : gengoWithFormat(gengoCFix(before, tabName), 'c');
  if (r.code !== before) {
    pushHistory(before);
    editor.value = r.code;
    pushHistory(r.code);
    fixLogBox.style.display = 'block';
    fixLogBox.innerHTML = '<b>🪄 訂正した内容</b><br>' + r.log.map(esc).join('<br>');
  } else if (r.log.length) {
    fixLogBox.style.display = 'block';
    fixLogBox.innerHTML = '<b>🪄 訂正した内容</b><br>' + r.log.map(esc).join('<br>');
  } else {
    fixLogBox.style.display = 'block';
    fixLogBox.innerHTML = '自動で直せる所は見つかりませんでした。ヒントを見て手で直してみましょう。';
  }
  gengoCRunCheck();
});
document.getElementById('btnCExplain').addEventListener('click', function () {
  var before = editor.value;
  if (!before.trim()) return;
  var after = gengoCBuildExplained(before, gengoCCurrentTabName());
  if (after === before) {
    var nonC2 = (typeof gengoCDetectNonC === 'function') ? gengoCDetectNonC(before, gengoCCurrentTabName()) : null;
    if (nonC2) {
      fixLogBox.style.display = 'block';
      fixLogBox.innerHTML = 'ℹ これは' + (nonC2 === 'makefile' ? ' Makefile' : 'シェルスクリプト') +
        'なので、C の解説コメントは付けませんでした。';
    }
    return;
  }
  pushHistory(before);
  editor.value = after;
  pushHistory(after);
  editor.dispatchEvent(new Event('input', { bubbles: true }));
  gengoCRunCheck();
  editor.focus();
});
document.getElementById('btnCSave').addEventListener('click', function () { document.getElementById('btnSave').click(); });
document.getElementById('btnCOpen').addEventListener('click', function () { gengoCFileInput.click(); });
document.getElementById('btnCWrap').addEventListener('click', function () {
  document.getElementById('btnWrap').click();
  document.getElementById('btnCWrap').textContent = document.getElementById('btnWrap').textContent;
});
document.getElementById('btnCUndo').addEventListener('click', function () { document.getElementById('btnUndo').click(); });
document.getElementById('btnCRedo').addEventListener('click', function () { document.getElementById('btnRedo').click(); });
document.getElementById('btnCReset').addEventListener('click', function () { document.getElementById('btnReset').click(); });
document.getElementById('cChapSelect').addEventListener('change', function () {
  var search = document.getElementById('cSampleSearch');
  if (search) search.value = '';
  gengoRenderSampleList();
});
(function () {
  var search = document.getElementById('cSampleSearch');
  if (search) search.addEventListener('input', function () {
    gengoCSampleShown = window.GengoSampleSearch.PAGE_SIZE;
    gengoRenderSampleList();
  });
})();
document.getElementById('btnH8Gen').addEventListener('click', function () {
  var port = document.getElementById('h8Port').value || 'P3';
  var bit = parseInt(document.getElementById('h8Bit').value, 10) || 0;
  gengoCOpenOrAddTab('h8_led_' + port.toLowerCase() + '_' + bit, gengoCGenerateH8(port, bit), true);
  if (gengoMode === 'c') gengoCRunCheck();
  

  gengoPartsShowEditor();
});
document.getElementById('boardSelect').addEventListener('change', gengoBoardShow);
document.getElementById('raspiModelSelect').addEventListener('change', gengoRaspiModelShow);
gengoBoardShow();
gengoH8PartsInit();
gengoH8Parts13Init();
gengoRoverH8PartsInit();
gengoRoverArmPartsInit();
gengoRaspiPartsInit();
gengoRaspiModelShow();
gengoRenderSampleList();

(function () {
  var saved = 'python';
  try { saved = localStorage.getItem(GENGO_MODE_KEY) || 'python'; } catch (e) {}
  if (saved === 'c') {
    gengoSetMode('c');
  } else {
    gengoPyRibbon = gengoCurrentPyRibbon();
    gengoApplyModeUI();
  }
})();
