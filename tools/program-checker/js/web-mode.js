

"use strict";

var GENGO_WEBFILES_KEY = 'pychecker_webfiles';
var GENGO_WEBRIBBON_KEY = 'pychecker_ribbon_web';
var GENGO_WEB_PANELS = ['websample', 'webedit', 'webpreview'];
var gengoWebOpen = '';
try { gengoWebOpen = localStorage.getItem(GENGO_WEBRIBBON_KEY) || ''; } catch (e) {}
if (GENGO_WEB_PANELS.indexOf(gengoWebOpen) < 0) gengoWebOpen = '';

function gengoWebLineStarts(code) {
  var starts = [0];
  for (var i = 0; i < code.length; i++) if (code.charCodeAt(i) === 10) starts.push(i + 1);
  return starts;
}
function gengoWebLineAt(starts, idx) {
  var lo = 0, hi = starts.length - 1, ans = 0;
  while (lo <= hi) {
    var mid = (lo + hi) >> 1;
    if (starts[mid] <= idx) { ans = mid; lo = mid + 1; } else { hi = mid - 1; }
  }
  return ans + 1;
}

function gengoWebIsBadFw(ch, includeIdeographicSpace) {
  var c = ch.charCodeAt(0);
  if (c >= 0xFF01 && c <= 0xFF5E) return true;
  if (c === 0x201C || c === 0x201D || c === 0x2018 || c === 0x2019) return true;
  if (includeIdeographicSpace && c === 0x3000) return true;
  return false;
}

function gengoWebFwToHalf(ch) {
  var c = ch.charCodeAt(0);
  if (c >= 0xFF01 && c <= 0xFF5E) return String.fromCharCode(c - 0xFEE0);
  if (c === 0x201C || c === 0x201D) return '"';
  if (c === 0x2018 || c === 0x2019) return "'";
  if (c === 0x3000) return ' ';
  return ch;
}

var GENGO_WEB_CSS_PROPS = {
  'color': '文字の色', 'background': '背景（まとめて指定）', 'background-color': '背景の色',
  'background-image': '背景の画像', 'background-size': '背景画像の大きさ', 'background-repeat': '背景画像の繰り返し',
  'background-position': '背景画像の位置', 'background-attachment': '背景画像の固定',
  'font': '文字（まとめて指定）', 'font-family': 'フォントの種類', 'font-size': '文字の大きさ',
  'font-weight': '文字の太さ', 'font-style': '文字のスタイル（斜体など）', 'font-display': 'フォント読み込み中の表示',
  'line-height': '行の高さ', 'letter-spacing': '文字の間隔', 'word-spacing': '単語の間隔',
  'text-align': '文字の寄せ方', 'text-decoration': '文字の飾り（下線など）', 'text-shadow': '文字の影',
  'text-overflow': 'あふれた文字の表示', 'text-indent': '字下げ', 'text-transform': '英字の大文字・小文字変換',
  'vertical-align': '縦方向の位置', 'white-space': '空白と改行の扱い', 'word-break': '単語の途中での改行',
  'overflow-wrap': '長い単語の折り返し', 'writing-mode': '文字の書く方向',
  'margin': '外側の余白', 'margin-top': '上の外側の余白', 'margin-right': '右の外側の余白',
  'margin-bottom': '下の外側の余白', 'margin-left': '左の外側の余白',
  'padding': '内側の余白', 'padding-top': '上の内側の余白', 'padding-right': '右の内側の余白',
  'padding-bottom': '下の内側の余白', 'padding-left': '左の内側の余白',
  'border': '枠線（まとめて指定）', 'border-top': '上の枠線', 'border-right': '右の枠線',
  'border-bottom': '下の枠線', 'border-left': '左の枠線', 'border-color': '枠線の色',
  'border-width': '枠線の太さ', 'border-style': '枠線の種類', 'border-radius': '角の丸み',
  'border-collapse': '表の枠線の重ね方', 'border-spacing': '表のセルの間隔',
  'width': '幅', 'height': '高さ', 'min-width': '最小の幅', 'max-width': '最大の幅',
  'min-height': '最小の高さ', 'max-height': '最大の高さ', 'aspect-ratio': '幅と高さの比率',
  'display': '表示の形式', 'position': '配置の基準', 'top': '上からの位置', 'right': '右からの位置',
  'bottom': '下からの位置', 'left': '左からの位置', 'float': '回り込み', 'clear': '回り込みの解除',
  'overflow': 'あふれた部分の扱い', 'overflow-x': '横にあふれた部分の扱い', 'overflow-y': '縦にあふれた部分の扱い',
  'visibility': '見える・見えない', 'opacity': '透明さ', 'z-index': '重なりの順番',
  'cursor': 'マウスポインタの形', 'pointer-events': 'マウス操作を受けるかどうか',
  'user-select': '文字を選べるかどうか', 'box-shadow': '箱の影', 'box-sizing': '幅と高さの計算方法',
  'flex': 'フレックスの伸び縮み（まとめて指定）', 'flex-direction': 'フレックスの並ぶ方向',
  'flex-wrap': 'フレックスの折り返し', 'flex-grow': 'フレックスの伸びる割合', 'flex-shrink': 'フレックスの縮む割合',
  'flex-basis': 'フレックスの基準の大きさ', 'justify-content': '主軸方向の寄せ方', 'align-items': '交差軸方向の寄せ方',
  'align-content': '複数行のときの寄せ方', 'align-self': 'その要素だけの寄せ方', 'gap': '要素の間隔', 'order': '並び順',
  'grid': 'グリッド（まとめて指定）', 'grid-template-columns': 'グリッドの列の幅', 'grid-template-rows': 'グリッドの行の高さ',
  'grid-column': 'グリッドの列の位置', 'grid-row': 'グリッドの行の位置', 'grid-area': 'グリッドの場所の名前',
  'list-style': 'リストの印（まとめて指定）', 'list-style-type': 'リストの印の種類', 'list-style-position': 'リストの印の位置',
  'transform': '変形（回転・拡大・移動）', 'transform-origin': '変形の中心', 'transition': '変化のなめらかさ',
  'animation': 'アニメーション（まとめて指定）', 'animation-name': 'アニメーションの名前',
  'animation-duration': 'アニメーションの時間', 'animation-delay': 'アニメーションの開始待ち時間',
  'animation-iteration-count': 'アニメーションの繰り返し回数', 'animation-timing-function': 'アニメーションの速さの変化',
  'content': '前後の疑似要素の内容', 'outline': '輪郭線', 'resize': '大きさ変更の可否',
  'scroll-behavior': 'スクロールのなめらかさ', 'object-fit': '画像のはめ込み方', 'object-position': '画像の表示位置',
  'direction': '文字の進む方向', 'src': 'フォントの読み込み先', 'table-layout': '表の幅の決め方',
  'caption-side': '表の題名の位置', 'empty-cells': '空のセルの枠線', 'quotes': '引用符の形',
  'counter-reset': 'カウンタのリセット', 'counter-increment': 'カウンタの増加', 'clip': '切り抜き（古い指定）',
  'filter': 'ぼかしなどの効果', 'backdrop-filter': '背後のぼかしなどの効果', 'mix-blend-mode': '重ね方の混ぜ具合',
  'inset': '上下左右の位置（まとめて指定）', 'translate': '移動（変形）', 'rotate': '回転（変形）', 'scale': '拡大・縮小（変形）',
  'accent-color': 'チェックボックスなどの色', 'caret-color': '入力カーソルの色', 'appearance': '部品の見た目の扱い',
  'touch-action': 'タッチ操作の扱い', 'will-change': '変化の予告（最適化）', 'isolation': '重なりの独立',
  'overflow-anchor': 'スクロール位置の保持', 'overscroll-behavior': 'スクロールのはみ出しの扱い',
  'column-count': '段組みの数', 'column-gap': '段組みの間隔', 'columns': '段組み（まとめて指定）',
  'word-wrap': '長い単語の折り返し（古い名前）', 'background-clip': '背景の表示範囲', 'text-size-adjust': '文字の自動拡大の調整',
  'image-rendering': '画像の拡大表示のしかた', 'font-kerning': '文字詰め', 'tab-size': 'タブの幅',
  'hyphens': 'ハイフンでの改行', 'line-break': '改行の規則', 'text-justify': '両端そろえの方法',
  'stroke': 'SVGの線の色', 'fill': 'SVGの塗りの色', 'stroke-width': 'SVGの線の太さ'
};

Object.assign(GENGO_WEB_CSS_PROPS, {
  'scroll-margin': 'スクロール位置合わせの余白', 'scroll-margin-top': 'スクロール位置合わせの余白（上）',
  'scroll-margin-right': 'スクロール位置合わせの余白（右）', 'scroll-margin-bottom': 'スクロール位置合わせの余白（下）',
  'scroll-margin-left': 'スクロール位置合わせの余白（左）',
  'scroll-padding': 'スクロール側の内側余白', 'scroll-padding-top': 'スクロール側の内側余白（上）',
  'scroll-padding-right': 'スクロール側の内側余白（右）', 'scroll-padding-bottom': 'スクロール側の内側余白（下）',
  'scroll-padding-left': 'スクロール側の内側余白（左）',
  'scroll-snap-type': 'スクロール吸着の方式', 'scroll-snap-align': 'スクロール吸着の位置', 'scroll-snap-stop': 'スクロール吸着の止まり方',
  'overscroll-behavior-x': '端までスクロールした時の横の振る舞い', 'overscroll-behavior-y': '端までスクロールした時の縦の振る舞い',
  'scrollbar-color': 'スクロールバーの色', 'scrollbar-width': 'スクロールバーの太さ',
  'row-gap': '行と行のすき間',
  'border-top-color': '上の枠線の色', 'border-right-color': '右の枠線の色', 'border-bottom-color': '下の枠線の色', 'border-left-color': '左の枠線の色',
  'border-top-width': '上の枠線の太さ', 'border-right-width': '右の枠線の太さ', 'border-bottom-width': '下の枠線の太さ', 'border-left-width': '左の枠線の太さ',
  'border-top-style': '上の枠線の形', 'border-right-style': '右の枠線の形', 'border-bottom-style': '下の枠線の形', 'border-left-style': '左の枠線の形',
  'outline-color': 'アウトラインの色', 'outline-width': 'アウトラインの太さ', 'outline-style': 'アウトラインの形', 'outline-offset': 'アウトラインの離れ具合',
  'text-decoration-color': '文字飾りの色', 'text-decoration-line': '文字飾りの線の種類', 'text-decoration-style': '文字飾りの線の形',
  'text-decoration-thickness': '文字飾りの線の太さ', 'text-underline-offset': '下線の離れ具合',
  'font-variant': 'フォントの字形バリエーション', 'font-variant-numeric': '数字の字形（表組み数字など）',
  'font-variant-ligatures': '合字の使い方', 'font-variant-caps': '大文字の字形', 'font-variant-position': '上付き・下付きの字形',
  'font-variant-east-asian': '東アジア文字の字形', 'font-stretch': 'フォントの幅', 'font-optical-sizing': 'フォントの光学サイズ調整',
  'flex-flow': 'flex の方向と折り返し（まとめ）',
  'place-content': '中身の配置（まとめ）', 'place-items': '中身の配置（まとめ）', 'place-self': '自分の配置（まとめ）',
  'justify-items': '横方向のそろえ方（グリッド）', 'justify-self': '自分の横方向のそろえ方',
  'background-origin': '背景の基準位置', 'background-blend-mode': '背景同士の混ぜ方', 'color-scheme': '色の明暗スキーム',
  'margin-inline': '行方向の外側余白', 'margin-inline-start': '行方向の始まり側の余白', 'margin-inline-end': '行方向の終わり側の余白',
  'margin-block': '段方向の外側余白', 'margin-block-start': '段方向の始まり側の余白', 'margin-block-end': '段方向の終わり側の余白',
  'padding-inline': '行方向の内側余白', 'padding-inline-start': '行方向の始まり側の内側余白', 'padding-inline-end': '行方向の終わり側の内側余白',
  'padding-block': '段方向の内側余白', 'padding-block-start': '段方向の始まり側の内側余白', 'padding-block-end': '段方向の終わり側の内側余白',
  'inset-inline': '行方向の位置', 'inset-inline-start': '行方向の始まり側の位置', 'inset-inline-end': '行方向の終わり側の位置',
  'inset-block': '段方向の位置', 'inset-block-start': '段方向の始まり側の位置', 'inset-block-end': '段方向の終わり側の位置',
  'inline-size': '行方向の大きさ', 'block-size': '段方向の大きさ',
  'min-inline-size': '行方向の最小の大きさ', 'max-inline-size': '行方向の最大の大きさ',
  'min-block-size': '段方向の最小の大きさ', 'max-block-size': '段方向の最大の大きさ',
  'column-rule': '段組みの区切り線', 'column-rule-color': '段組みの区切り線の色', 'column-rule-width': '段組みの区切り線の太さ',
  'column-rule-style': '段組みの区切り線の形', 'column-span': '段をまたぐ指定', 'column-width': '段の幅', 'column-fill': '段の埋め方',
  'mask': 'マスク（切り抜き）', 'mask-image': 'マスク画像', 'clip-path': '切り抜きの形', 'shape-outside': '回り込みの形',
  'text-emphasis': '圏点（傍点）', 'text-emphasis-color': '圏点の色', 'ruby-position': 'ルビの位置', 'line-clamp': '行数の制限',
  'list-style-image': 'リスト記号の画像', 'counter-set': 'カウンタの設定',
  'page-break-before': '前での改ページ', 'page-break-after': '後での改ページ', 'page-break-inside': '中での改ページ禁止',
  'break-before': '前での分割', 'break-after': '後での分割', 'break-inside': '中での分割禁止', 'box-decoration-break': '分割時の飾りの扱い'
});


// 3D・グリッド・アニメーション・印刷・SVG などで不足していたプロパティ
// （正しいCSSに「見つかりません」と警告を出さないため）
Object.assign(GENGO_WEB_CSS_PROPS, {
  'perspective': '3D表示の遠近感（奥行き）', 'perspective-origin': '3D表示の視点の位置',
  'transform-style': '子要素の3D表示のしかた', 'backface-visibility': '裏返った面を見せるかどうか',
  'transform-box': '変形の基準の箱', 'transform-origin': '変形の中心',
  'grid-template-areas': 'グリッドのエリア配置図', 'grid-template': 'グリッド（まとめて指定）',
  'grid-auto-flow': 'グリッドの自動配置の向き', 'grid-auto-columns': '自動で増える列の幅',
  'grid-auto-rows': '自動で増える行の高さ',
  'grid-column-start': 'グリッドの列の開始位置', 'grid-column-end': 'グリッドの列の終了位置',
  'grid-row-start': 'グリッドの行の開始位置', 'grid-row-end': 'グリッドの行の終了位置',
  'transition-property': '変化させるプロパティ', 'transition-duration': '変化にかかる時間',
  'transition-delay': '変化の開始待ち時間', 'transition-timing-function': '変化の速さの変化',
  'transition-behavior': '変化のしかた（離散値など）',
  'animation-fill-mode': 'アニメーション前後の状態', 'animation-direction': 'アニメーションの向き',
  'animation-play-state': 'アニメーションの再生・停止', 'animation-composition': 'アニメーションの合成',
  'animation-range': 'アニメーションの進行範囲', 'animation-timeline': 'アニメーションの時間軸',
  'font-feature-settings': 'フォントの詳細機能', 'font-variation-settings': '可変フォントの軸の値',
  'font-language-override': 'フォントの言語指定', 'font-palette': 'カラーフォントの配色',
  'font-synthesis': '太字・斜体の合成の可否', 'font-size-adjust': 'フォントの大きさの調整',
  'unicode-range': 'フォントを使う文字の範囲', 'font-family': 'フォントの種類',
  'text-wrap': '文字の折り返しのしかた', 'text-wrap-mode': '折り返しの有無',
  'text-wrap-style': '折り返しのバランス', 'text-spacing-trim': '約物の詰め方',
  'text-autospace': '文字間の自動空き', 'text-decoration-skip-ink': '下線と文字の重なり方',
  'text-emphasis-style': '圏点の形', 'text-emphasis-position': '圏点の位置',
  'text-underline-position': '下線の位置', 'text-orientation': '縦書きでの文字の向き',
  'text-combine-upright': '縦書きでの横並び数字', 'text-rendering': '文字描画の最適化',
  'text-shadow': '文字の影', 'text-stroke': '文字の縁取り', 'text-size-adjust': '文字の自動拡大の調整',
  'hanging-punctuation': '句読点のぶら下げ', 'ruby-align': 'ルビのそろえ方',
  'line-height-step': '行の高さの刻み', 'initial-letter': '頭文字の大きさ',
  'border-image': '枠線の画像（まとめて指定）', 'border-image-source': '枠線の画像',
  'border-image-slice': '枠線画像の切り分け', 'border-image-width': '枠線画像の太さ',
  'border-image-outset': '枠線画像のはみ出し', 'border-image-repeat': '枠線画像の繰り返し',
  'border-block': '段方向の枠線（まとめて指定）', 'border-inline': '行方向の枠線（まとめて指定）',
  'border-block-start': '段方向の始まり側の枠線', 'border-block-end': '段方向の終わり側の枠線',
  'border-inline-start': '行方向の始まり側の枠線', 'border-inline-end': '行方向の終わり側の枠線',
  'border-block-color': '段方向の枠線の色', 'border-inline-color': '行方向の枠線の色',
  'border-block-style': '段方向の枠線の形', 'border-inline-style': '行方向の枠線の形',
  'border-block-width': '段方向の枠線の太さ', 'border-inline-width': '行方向の枠線の太さ',
  'border-start-start-radius': '角の丸み（始まり・始まり）', 'border-start-end-radius': '角の丸み（始まり・終わり）',
  'border-end-start-radius': '角の丸み（終わり・始まり）', 'border-end-end-radius': '角の丸み（終わり・終わり）',
  'margin-trim': '余白の切り取り', 'padding-block': '段方向の内側余白',
  'background-position-x': '背景画像の横位置', 'background-position-y': '背景画像の縦位置',
  'object-view-box': '画像の表示範囲', 'image-orientation': '画像の向き', 'image-resolution': '画像の解像度',
  'contain': '描画の影響範囲の限定', 'contain-intrinsic-size': '中身の想定サイズ',
  'contain-intrinsic-width': '中身の想定の幅', 'contain-intrinsic-height': '中身の想定の高さ',
  'content-visibility': '画面外の描画の省略', 'container-type': 'コンテナクエリの種類',
  'container-name': 'コンテナの名前', 'container': 'コンテナ（まとめて指定）',
  'view-transition-name': '画面遷移アニメーションの名前', 'view-transition-class': '画面遷移の分類',
  'field-sizing': '入力欄の大きさの決め方', 'interpolate-size': '大きさの補間のしかた',
  'position-anchor': 'アンカー配置の基準', 'anchor-name': 'アンカーの名前',
  'position-area': 'アンカーに対する配置場所', 'position-try-fallbacks': '配置の代替案',
  'timeline-scope': '時間軸の範囲', 'scroll-timeline': 'スクロール時間軸',
  'scroll-timeline-name': 'スクロール時間軸の名前', 'scroll-timeline-axis': 'スクロール時間軸の向き',
  'view-timeline': '表示時間軸', 'view-timeline-name': '表示時間軸の名前', 'view-timeline-axis': '表示時間軸の向き',
  'scrollbar-gutter': 'スクロールバーの溝', 'forced-color-adjust': '強制カラーモードでの調整',
  'print-color-adjust': '印刷時の色の扱い', 'color-adjust': '印刷時の色の扱い（古い名前）',
  'page': '印刷ページの名前', 'size': '印刷用紙の大きさ', 'marks': '印刷のトンボ',
  'bleed': '印刷の塗り足し', 'orphans': '改ページ時の最低行数', 'widows': '改ページ時の最低行数',
  'shape-rendering': 'SVGの図形描画', 'shape-margin': '回り込みの形の余白', 'shape-image-threshold': '回り込み画像のしきい値',
  'stroke-dasharray': 'SVGの線の破線パターン', 'stroke-dashoffset': 'SVGの破線のずれ',
  'stroke-linecap': 'SVGの線の端の形', 'stroke-linejoin': 'SVGの線の角の形',
  'stroke-miterlimit': 'SVGの角のとがり制限', 'stroke-opacity': 'SVGの線の透明さ',
  'fill-opacity': 'SVGの塗りの透明さ', 'fill-rule': 'SVGの塗りの規則', 'clip-rule': 'SVGの切り抜きの規則',
  'stop-color': 'SVGグラデーションの色', 'stop-opacity': 'SVGグラデーションの透明さ',
  'flood-color': 'SVGフィルターの色', 'flood-opacity': 'SVGフィルターの透明さ',
  'lighting-color': 'SVGの光の色', 'marker': 'SVGのマーカー', 'marker-start': 'SVGの始点マーカー',
  'marker-mid': 'SVGの中間マーカー', 'marker-end': 'SVGの終点マーカー',
  'dominant-baseline': 'SVGの文字の基準線', 'alignment-baseline': 'SVGの文字のそろえ',
  'baseline-shift': 'SVGの基準線のずれ', 'glyph-orientation-vertical': 'SVGの縦書き文字の向き',
  'vector-effect': 'SVGの拡大時の線の扱い', 'paint-order': 'SVGの塗りと線の順序',
  'math-depth': '数式の深さ', 'math-shift': '数式のずらし', 'math-style': '数式の表示形式',
  'speak': '読み上げのしかた', 'azimuth': '音の方向（古い指定）', 'elevation': '音の高さ（古い指定）',
  'cue': '音の合図（古い指定）', 'pause': '読み上げの間（古い指定）', 'pitch': '声の高さ（古い指定）',
  'richness': '声の豊かさ（古い指定）', 'stress': '声の強さ（古い指定）', 'volume': '音量（古い指定）',
  'dynamic-range-limit': 'HDRの明るさの制限', 'color-interpolation': '色の補間方法',
  'color-interpolation-filters': 'フィルターの色補間', 'color-rendering': '色描画の最適化',
  'overlay': '最上位レイヤーの表示', 'inert': '操作の無効化', 'popover': 'ポップオーバーの種類',
  'scroll-initial-target': 'スクロールの初期位置', 'overflow-clip-margin': '切り抜きの余白',
  'overflow-block': '段方向のはみ出し', 'overflow-inline': '行方向のはみ出し',
  'overscroll-behavior-block': '段方向のスクロールのはみ出し', 'overscroll-behavior-inline': '行方向のスクロールのはみ出し',
  'scroll-margin-block': 'スクロール位置合わせの余白（段方向）', 'scroll-margin-inline': 'スクロール位置合わせの余白（行方向）',
  'scroll-padding-block': 'スクロール側の内側余白（段方向）', 'scroll-padding-inline': 'スクロール側の内側余白（行方向）',
  'column-rule-break': '段組み区切り線の分割', 'row-rule': '行の区切り線', 'column-height': '段の高さ',
  'gap': '要素の間隔', 'inset-area': 'アンカー配置場所（古い名前）',
  'position-visibility': 'アンカー配置の表示条件', 'anchor-scope': 'アンカーの範囲',
  'font-width': 'フォントの幅', 'font-variation-settings': '可変フォントの軸の値',
  'letter-spacing': '文字の間隔', 'word-spacing': '単語の間隔', 'line-break': '改行の規則',
  'overflow-wrap': '長い単語の折り返し', 'tab-size': 'タブの幅', 'hyphens': 'ハイフンでの改行',
  'hyphenate-character': 'ハイフンの文字', 'hyphenate-limit-chars': 'ハイフンの制限',
  'list-style-type': 'リストの印の種類', 'counter-increment': 'カウンタの増加',
  'quotes': '引用符の形', 'caption-side': '表の題名の位置', 'empty-cells': '空のセルの枠線',
  'table-layout': '表の幅の決め方', 'border-collapse': '表の枠線の重ね方', 'border-spacing': '表のセルの間隔',
  'vertical-align': '縦方向の位置', 'direction': '文字の進む方向', 'unicode-bidi': '文字方向の埋め込み',
  'writing-mode': '文字の書く方向', 'text-orientation': '縦書きでの文字の向き',
  'all': 'すべてのプロパティのリセット', 'src': 'フォントの読み込み先',
  'font-display': 'フォント読み込み中の表示', 'font-named-instance': 'フォントの名前付きインスタンス',
  'font-feature-settings': 'フォントの詳細機能', 'ascent-override': 'フォントの上部の上書き',
  'descent-override': 'フォントの下部の上書き', 'line-gap-override': 'フォントの行間の上書き',
  'size-adjust': 'フォントの大きさの倍率', 'font-kerning': '文字詰め',
  'font-optical-sizing': 'フォントの光学サイズ調整', 'font-palette': 'カラーフォントの配色',
  'font-variant-alternates': '代替字形', 'font-variant-emoji': '絵文字の字形',
  'font-variant-east-asian': '東アジア文字の字形', 'font-variant-ligatures': '合字の使い方',
  'font-variant-numeric': '数字の字形', 'font-variant-position': '上付き・下付きの字形',
  'font-variant-caps': '大文字の字形', 'font-variant': 'フォントの字形バリエーション',
  'font-stretch': 'フォントの幅', 'font-style': '文字のスタイル', 'font-weight': '文字の太さ'
});

var GENGO_WEB_COMPLETION_DATA = (function () {
  var data = [];
  var tags = [
    ['html', 'HTML文書のいちばん外側'], ['head', 'ページの設定を書く部分'], ['body', '本文（画面に出る内容）'],
    ['title', 'ページの題名'], ['meta', '文字コードなどの設定'], ['link', '外部ファイルの読み込み'],
    ['style', 'CSSを書く場所'], ['script', 'JavaScriptを書く場所'], ['div', '内容をまとめる箱'],
    ['span', '文章の一部分をまとめる'], ['p', '段落'], ['a', 'リンク'], ['img', '画像'],
    ['ul', '箇条書き（順序なし）'], ['ol', '箇条書き（番号つき）'], ['li', 'リストの項目'],
    ['table', '表'], ['tr', '表の行'], ['td', '表のセル'], ['th', '表の見出しセル'],
    ['thead', '表の見出し部分'], ['tbody', '表の本体部分'],
    ['form', 'フォーム'], ['input', '入力欄・ボタンなどの部品'], ['button', 'ボタン'],
    ['label', '入力欄の説明ラベル'], ['select', 'プルダウン'], ['option', 'プルダウンの選択肢'],
    ['textarea', '複数行の入力欄'], ['h1', 'いちばん大きな見出し'], ['h2', '見出し2'], ['h3', '見出し3'],
    ['h4', '見出し4'], ['h5', '見出し5'], ['h6', '見出し6'],
    ['header', 'ページの頭の区画'], ['footer', 'ページの足の区画'], ['main', '中心の内容の区画'],
    ['section', '区画（意味のまとまり）'], ['article', '記事の区画'], ['nav', '案内リンクの区画'],
    ['pre', '書いた通りの形で表示'], ['code', 'プログラムの文字'], ['br', '改行'], ['hr', '区切り線'],
    ['strong', '太字で強調'], ['em', '斜体で強調'], ['small', '小さな文字'],
    ['canvas', '絵を描く場所'], ['video', '動画'], ['audio', '音声'], ['source', '動画・音声の読み込み先'],
    ['iframe', '別のページのはめ込み'], ['figure', '図と説明のまとまり'], ['figcaption', '図の説明'],
    ['dl', '用語リスト'], ['dt', '用語'], ['dd', '用語の説明'], ['blockquote', '引用'],
    ['fieldset', 'フォームのグループ'], ['legend', 'グループの題名'], ['datalist', '入力候補のリスト'],
    ['details', '開閉できる詳細'], ['summary', '詳細の見出し'], ['mark', 'ハイライト表示'],
    ['time', '日付・時刻'], ['abbr', '略語'], ['wbr', '改行してよい場所']
  ];
  tags.forEach(function (t) { data.push([t[0], 'タグ', t[1]]); });
  var attrs = [
    ['id', '要素の名前（1つだけ）'], ['class', '要素のグループ名'], ['href', 'リンク先'],
    ['src', '読み込むファイル'], ['alt', '画像の説明文'], ['type', '部品の種類'],
    ['name', '入力欄の名前'], ['value', '値'], ['placeholder', '入力欄の見本文字'],
    ['rel', '関係の種類（stylesheet など）'], ['charset', '文字コード'], ['content', '設定の内容'],
    ['width', '幅'], ['height', '高さ'], ['for', 'ラベルが指す入力欄'], ['method', '送信の方法'],
    ['action', '送信先'], ['checked', 'チェック済みにする'], ['selected', '選択済みにする'],
    ['disabled', '使えなくする'], ['readonly', '読み取り専用'], ['required', '入力必須にする'],
    ['maxlength', '最大の文字数'], ['min', '最小値'], ['max', '最大値'], ['step', '増減の刻み'],
    ['title', '説明（マウスを乗せると出る）'], ['style', 'その要素だけのCSS'], ['lang', '言語'],
    ['target', 'リンクの開き方'], ['download', 'ダウンロードさせる'], ['colspan', 'セルの横の結合'],
    ['rowspan', 'セルの縦の結合'], ['autoplay', '自動再生'], ['controls', '再生ボタンを出す'],
    ['loop', '繰り返し再生'], ['poster', '動画の表紙画像'], ['loading', '読み込みのタイミング']
  ];
  attrs.forEach(function (a) { data.push([a[0], '属性', a[1]]); });
  Object.keys(GENGO_WEB_CSS_PROPS).forEach(function (p) { data.push([p, 'CSS', GENGO_WEB_CSS_PROPS[p]]); });
  var jsWords = [
    ['const', 'キーワード', '変更しない変数の宣言'], ['let', 'キーワード', '変数の宣言'],
    ['var', 'キーワード', '変数の宣言（古い書き方）'], ['function', 'キーワード', '関数の定義'],
    ['return', 'キーワード', '値を返して関数を終える'], ['if', 'キーワード', 'もし〜なら'],
    ['else', 'キーワード', 'でなければ'], ['for', 'キーワード', '繰り返し'],
    ['while', 'キーワード', '条件が成り立つ間繰り返す'], ['do', 'キーワード', 'まず1回実行して繰り返す'],
    ['switch', 'キーワード', '値によって分ける'], ['case', 'キーワード', 'switch の値ごとの分岐'],
    ['default', 'キーワード', 'どれにも当てはまらない場合'], ['break', 'キーワード', '繰り返しや switch を抜ける'],
    ['continue', 'キーワード', '次の繰り返しへ進む'], ['new', 'キーワード', '新しいオブジェクトを作る'],
    ['class', 'キーワード', 'クラスの定義'], ['extends', 'キーワード', 'クラスを引き継ぐ'],
    ['try', 'キーワード', 'エラーが起きるかもしれない処理'], ['catch', 'キーワード', 'エラーを受け止める'],
    ['finally', 'キーワード', '最後に必ず実行する'], ['throw', 'キーワード', 'エラーを投げる'],
    ['typeof', 'キーワード', '型を調べる'], ['instanceof', 'キーワード', 'そのクラスかどうか調べる'],
    ['in', 'キーワード', '含まれているか／for の中でも使う'], ['of', 'キーワード', 'for〜of で要素を取り出す'],
    ['this', 'キーワード', '今のオブジェクト'], ['true', 'キーワード', '真'], ['false', 'キーワード', '偽'],
    ['null', 'キーワード', '何もないこと'], ['undefined', 'キーワード', '未定義'],
    ['async', 'キーワード', '非同期の関数にする'], ['await', 'キーワード', '非同期の結果を待つ'],
    ['delete', 'キーワード', 'プロパティを消す'], ['void', 'キーワード', '値を捨てる'],
    ['console.log', '組み込み', 'コンソールに表示する'], ['console.error', '組み込み', 'コンソールにエラーを表示する'],
    ['console.warn', '組み込み', 'コンソールに注意を表示する'],
    ['document', '組み込み', 'ページ全体を扱う'], ['window', '組み込み', 'ブラウザの窓を扱う'],
    ['getElementById', '組み込み', 'idで要素を取る（document. の後）'], ['querySelector', '組み込み', 'CSSの書き方で要素を取る'],
    ['querySelectorAll', '組み込み', 'CSSの書き方で要素を全部取る'], ['createElement', '組み込み', '要素を作る'],
    ['addEventListener', '組み込み', 'できごとの処理を登録する'], ['textContent', '組み込み', '要素の文字'],
    ['innerHTML', '組み込み', '要素の中身（HTML）'], ['setAttribute', '組み込み', '属性を付ける'],
    ['getAttribute', '組み込み', '属性の値を取る'], ['appendChild', '組み込み', '要素を追加する'],
    ['Math', '組み込み', '数学の道具（floor・random など）'], ['JSON', '組み込み', 'JSON形式との変換'],
    ['parseInt', '組み込み', '文字列を整数に変換する'], ['parseFloat', '組み込み', '文字列を小数に変換する'],
    ['isNaN', '組み込み', '数値でないか調べる'], ['Number', '組み込み', '数値への変換'],
    ['String', '組み込み', '文字列への変換'], ['Boolean', '組み込み', '真偽値への変換'],
    ['Array', '組み込み', '配列'], ['Object', '組み込み', 'オブジェクト'],
    ['Date', '組み込み', '日付と時刻'], ['Promise', '組み込み', '非同期の結果の約束'],
    ['Map', '組み込み', '対応表（キーと値）'], ['Set', '組み込み', '重ならない集まり'],
    ['setTimeout', '組み込み', '時間をおいて実行する'], ['setInterval', '組み込み', '間隔をあけて繰り返す'],
    ['clearTimeout', '組み込み', '予約した実行を取り消す'], ['clearInterval', '組み込み', '繰り返しを止める'],
    ['fetch', '組み込み', 'ネットからデータを取る'], ['alert', '組み込み', '小さな窓で知らせる'],
    ['localStorage', '組み込み', 'ブラウザに保存する場所'], ['location', '組み込み', '今のページの住所'],
    ['navigator', '組み込み', 'ブラウザの情報'], ['history', '組み込み', 'ページの履歴'],
    ['encodeURIComponent', '組み込み', 'URL用に文字を変換する'], ['decodeURIComponent', '組み込み', 'URL用の文字を戻す']
  ];
  jsWords.forEach(function (w) { data.push([w[0], w[1], w[2]]); });
  return data;
})();

function gengoWebMaskHtmlComments(code) {
  var out = code.split('');
  var n = code.length, i = 0;
  var OPEN = '<' + '!--', CLOSE = '--' + '>';
  while (i < n) {
    if (code.startsWith(OPEN, i)) {
      var end = code.indexOf(CLOSE, i + 4);
      var stop = end < 0 ? n : end + 3;
      for (var k = i; k < stop; k++) if (out[k] !== '\n') out[k] = ' ';
      i = stop; continue;
    }
    i++;
  }
  return out.join('');
}

function gengoWebExtractBlocks(code) {
  var cssBlocks = [], jsBlocks = [];
  var starts = gengoWebLineStarts(code);
  var scan = gengoWebMaskHtmlComments(code);
  var re = /<(style|script)\b([^>]*)>([\s\S]*?)(?:<\/\1\s*>|$)/gi;
  var m;
  while ((m = re.exec(scan)) !== null) {
    var tag = m[1].toLowerCase();
    var attrs = m[2] || '';
    var gt = m[0].indexOf('>');
    var contentStart = m.index + (gt >= 0 ? gt + 1 : m[0].length);
    var content = code.slice(contentStart, contentStart + (m[3] || '').length);
    var startLine = gengoWebLineAt(starts, contentStart);
    if (tag === 'style') {
      var st = /type\s*=\s*"([^"]*)"|type\s*=\s*'([^']*)'/i.exec(attrs);
      var stv = st ? (st[1] || st[2] || '') : '';
      if (!stv || /^text\/css$/i.test(stv)) cssBlocks.push({ code: content, startLine: startLine });
    } else {
      if (/\bsrc\s*=\s*["'][^"']+["']/i.test(attrs)) continue; 
      var tp = /type\s*=\s*"([^"]*)"|type\s*=\s*'([^']*)'/i.exec(attrs);
      var tv = tp ? (tp[1] || tp[2] || '') : '';
      if (!tv || /^(module|text\/javascript|application\/javascript|text\/ecmascript|application\/ecmascript|text\/jscript)$/i.test(tv)) {
        jsBlocks.push({ code: content, startLine: startLine });
      }
    }
  }
  return { cssBlocks: cssBlocks, jsBlocks: jsBlocks };
}

function gengoWebSplit(code) {
  var trimmed = code.replace(/^\s+/, '');
  var looksHtml = /^</.test(trimmed) ||
    /<(!doctype|html|head|body)\b/i.test(code) ||
    /<(script|style)\b[^>]*>/i.test(gengoWebMaskHtmlComments(code));
  var blocks = gengoWebExtractBlocks(code);
  if (looksHtml) return { kind: 'html', cssBlocks: blocks.cssBlocks, jsBlocks: blocks.jsBlocks };
  if (!code.trim()) return { kind: 'js', cssBlocks: [], jsBlocks: [] };
  
  if (window.acorn) {
    try { window.acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'script' }); return { kind: 'js', cssBlocks: [], jsBlocks: [] }; } catch (e) {}
    try { window.acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module' }); return { kind: 'js', cssBlocks: [], jsBlocks: [] }; } catch (e) {}
  }
  

  var noComment = code.replace(/\/\*[\s\S]*?\*\//g, '');
  if (/[^{}]+\{[^{}]*\}/.test(noComment) && /[a-z-]+\s*:\s*[^;{}]+;/.test(noComment)) {
    return { kind: 'css', cssBlocks: [], jsBlocks: [] };
  }
  if (/\{/.test(noComment) && /(^|[\s{;])(color|background|background-color|font-size|font-family|font-weight|margin|padding|border|width|height|display|position|text-align|line-height)\s*:/.test(noComment)) {
    return { kind: 'css', cssBlocks: [], jsBlocks: [] };
  }
  return { kind: 'js', cssBlocks: [], jsBlocks: [] };
}

var GENGO_WEB_VOID_TAGS = { area: 1, base: 1, br: 1, col: 1, embed: 1, hr: 1, img: 1, input: 1, link: 1, meta: 1, param: 1, source: 1, track: 1, wbr: 1 };
var GENGO_WEB_OPTIONAL_CLOSE = { html: 1, head: 1, body: 1, p: 1, li: 1, dt: 1, dd: 1, td: 1, th: 1, tr: 1, thead: 1, tbody: 1, tfoot: 1, option: 1, optgroup: 1, rt: 1, rp: 1, colgroup: 1 };
var GENGO_WEB_IMPLIED_CLOSE = {
  li: { li: 1 }, dt: { dt: 1, dd: 1 }, dd: { dt: 1, dd: 1 }, p: { p: 1 },
  td: { td: 1, th: 1 }, th: { td: 1, th: 1 }, tr: { tr: 1, td: 1, th: 1 },
  option: { option: 1 }, optgroup: { option: 1, optgroup: 1 },
  thead: { tbody: 1, tfoot: 1 }, tbody: { thead: 1, tbody: 1, tfoot: 1 }, tfoot: { thead: 1, tbody: 1 },
  body: { head: 1 }
};
var GENGO_WEB_BLOCK_CLOSES_P = { address: 1, article: 1, aside: 1, blockquote: 1, details: 1, div: 1, dl: 1, fieldset: 1, figure: 1, footer: 1, form: 1, h1: 1, h2: 1, h3: 1, h4: 1, h5: 1, h6: 1, header: 1, hr: 1, main: 1, nav: 1, ol: 1, pre: 1, section: 1, table: 1, ul: 1 };

var GENGO_WEB_KNOWN_TAGS = {};
('html head title base link meta style body article section nav aside h1 h2 h3 h4 h5 h6 hgroup ' +
 'header footer address p hr pre blockquote ol ul menu li dl dt dd figure figcaption main search div ' +
 'a em strong small s cite q dfn abbr ruby rt rp data time code var samp kbd sub sup i b u mark bdi bdo span br wbr ' +
 'ins del picture source img iframe embed object video audio track map area table caption colgroup col tbody thead tfoot tr td th ' +
 'form label input button select datalist optgroup option textarea output progress meter fieldset legend details summary dialog script noscript template slot canvas ' +
 'svg math path circle rect line polyline polygon ellipse text g defs use symbol lineargradient radialgradient stop clippath mask pattern image foreignobject animate animatetransform animatemotion mpath desc metadata switch view cursor filter feblend fecolormatrix fecomponenttransfer fecomposite feconvolvematrix fediffuselighting fedisplacementmap fedistantlight feflood fefunca fefuncb fefuncg fefuncr fegaussianblur feimage femerge femergenode femorphology feoffset fepointlight fespecularlighting fespotlight fetile feturbulence textpath tref tspan altglyph altglyphdef altglyphitem glyph glyphref hkern vkern color-profile font-face font-face-src font-face-uri font-face-format font-face-name missing-glyph ' +
 'mi mo mn ms mtext mrow mfrac msqrt mroot msub msup msubsup munder mover munderover mtable mtr mtd mspace mpadded mphantom maction annotation semantics merror menclose mfenced mmultiscripts mprescripts none maligngroup malignmark mlongdiv mscarries mscarry msgroup msline msrow mstack ' +
 'center font marquee frame frameset noframes applet basefont bgsound blink dir isindex keygen listing menuitem nextid nobr noembed plaintext rb rtc spacer strike tt xmp acronym big').split(' ')
  .forEach(function (t) { GENGO_WEB_KNOWN_TAGS[t] = 1; });

function gengoWebCheckHtml(code, infos) {
  var issues = [];
  var starts = gengoWebLineStarts(code);
  var lower = code.toLowerCase();
  var stack = [];
  var ids = {};
  var warnedTags = {};
  var n = code.length, i = 0;
  var CMT_OPEN = '<' + '!--', CMT_CLOSE = '--' + '>';
  while (i < n) {
    if (code.charAt(i) !== '<') { i++; continue; }
    if (code.startsWith(CMT_OPEN, i)) {
      var cEnd = code.indexOf(CMT_CLOSE, i + 4);
      if (cEnd < 0) {
        issues.push({ line: gengoWebLineAt(starts, i), level: 'err', kind: 'html', title: 'HTMLコメントが閉じていません', hint: 'コメントは、始まりの印と対になる終わりの印で閉じます。' });
        i = n; break;
      }
      i = cEnd + 3; continue;
    }
    if (code.startsWith('<!', i) || code.startsWith('<?', i)) {
      var dEnd = code.indexOf('>', i + 2);
      if (dEnd < 0) { i = n; break; }
      i = dEnd + 1; continue;
    }
    var m = /^<(\/?)([a-zA-Z][a-zA-Z0-9-]*)/.exec(code.slice(i, i + 90));
    if (!m) { i++; continue; } 
    var isClose = m[1] === '/';
    var name = m[2].toLowerCase();
    var tagLine = gengoWebLineAt(starts, i);
    
    var j = i + m[0].length;
    var quote = null, quoteStart = -1, selfClose = false, badFw = false, tagEnd = -1;
    while (j < n) {
      var c = code.charAt(j);
      if (quote) {
        if (c === quote) quote = null;
      } else if (c === '"' || c === "'") {
        quote = c; quoteStart = j;
      } else if (c === '>') {
        tagEnd = j; break;
      } else if (c === '/' && code.charAt(j + 1) === '>') {
        selfClose = true; tagEnd = j + 1; break;
      } else if (gengoWebIsBadFw(c, true)) {
        badFw = true;
      }
      j++;
    }
    if (tagEnd < 0) {
      if (quote) {
        issues.push({ line: gengoWebLineAt(starts, quoteStart), level: 'err', kind: 'html', title: '属性の引用符が閉じていません', hint: '属性の値は " または \' で囲み、必ず同じ記号で閉じます。' });
      } else {
        issues.push({ line: tagLine, level: 'err', kind: 'html', title: 'タグが閉じていません（ > がありません）', hint: 'タグは > で終わります。書き忘れがないか確認してください。' });
      }
      i = n; break;
    }
    if (badFw) {
      issues.push({ line: tagLine, level: 'err', kind: 'html', title: 'タグの中に全角文字（全角の記号）が入っています', hint: 'タグ名や属性名は半角で書きます。日本語は、引用符の中（属性の値）や本文に書くのは大丈夫です。' });
    }
    // 知らないタグ名（つづり間違いの可能性）。ハイフン入りのカスタム要素は正しい書き方なので対象外。
    if (!isClose && !GENGO_WEB_KNOWN_TAGS[name] && name.indexOf('-') < 0 && !warnedTags[name]) {
      warnedTags[name] = 1;
      var bestTag = null, bestTagD = 3;
      Object.keys(GENGO_WEB_KNOWN_TAGS).forEach(function (known) {
        if (Math.abs(known.length - name.length) > 2) return;
        var d = gengoWebLevenshtein(name, known);
        if (d < bestTagD) { bestTagD = d; bestTag = known; }
      });
      issues.push({
        line: tagLine, level: 'warn', kind: 'html',
        title: '「<' + name + '>」というタグは見つかりません',
        hint: bestTag
          ? 'タグ名のつづり間違いかもしれません。もしかして「<' + bestTag + '>」ですか？知らないタグは、ブラウザにただの箱として扱われてしまいます。'
          : 'タグ名のつづりを確認してください。知らないタグは、ブラウザにただの箱として扱われてしまいます（自分で作るカスタム要素は my-card のようにハイフンを入れます）。'
      });
    }
    var attrText = code.slice(i + m[0].length, tagEnd);
    i = tagEnd + 1;
    if (!isClose) {
      
      var idm = /(?:^|\s)id\s*=\s*"([^"]*)"|(?:^|\s)id\s*=\s*'([^']*)'|(?:^|\s)id\s*=\s*([^\s>]+)/i.exec(attrText);
      if (idm) {
        var idv = idm[1] || idm[2] || idm[3] || '';
        if (idv) {
          if (ids[idv]) {
            issues.push({ line: tagLine, level: 'warn', kind: 'html', title: 'id「' + idv + '」が重複しています（' + ids[idv] + '行目にもあります）', hint: 'id は1つのページに1つだけです。JavaScript の getElementById は最初の1つしか取れません。片方の id を別の名前に変えましょう。' });
          } else { ids[idv] = tagLine; }
        }
      }
      
      if (name === 'img' && infos && !/(?:^|\s)alt\s*=/i.test(attrText)) {
        infos.push({ line: tagLine, title: 'img の alt（代替テキスト）について', hint: 'img には alt で画像の説明を書くと、画像が表示できないときや、読み上げのときに役立ちます。飾りだけの画像なら alt="" で構いません。' });
      }
      
      var implied = GENGO_WEB_IMPLIED_CLOSE[name];
      if (implied) {
        while (stack.length && implied[stack[stack.length - 1].name]) stack.pop();
      }
      if (GENGO_WEB_BLOCK_CLOSES_P[name]) {
        while (stack.length && stack[stack.length - 1].name === 'p') stack.pop();
      }
      if (GENGO_WEB_VOID_TAGS[name] || selfClose) continue;
      stack.push({ name: name, line: tagLine });
      if (name === 'script' || name === 'style') {
        
        var closeIdx = lower.indexOf('</' + name, i);
        if (closeIdx < 0) { i = n; break; }
        i = closeIdx;
      }
    } else {
      if (GENGO_WEB_VOID_TAGS[name]) continue;
      var found = -1;
      for (var k = stack.length - 1; k >= 0; k--) { if (stack[k].name === name) { found = k; break; } }
      if (found < 0) {
        if (!GENGO_WEB_OPTIONAL_CLOSE[name]) {
          issues.push({ line: tagLine, level: 'err', kind: 'html', title: '対応する開始タグがない閉じタグです（</' + name + '>）', hint: '開始タグ <' + name + '> がない所に閉じタグがあります。タグの名前のつづりや、余分な閉じタグでないかを確認してください。' });
        }
      } else {
        for (var k2 = stack.length - 1; k2 > found; k2--) {
          var open = stack[k2];
          if (!GENGO_WEB_OPTIONAL_CLOSE[open.name]) {
            issues.push({ line: open.line, level: 'err', kind: 'html', title: '<' + open.name + '> タグが閉じられていません', hint: '</' + name + '> の前に、</' + open.name + '> を書いて閉じます。' });
          }
        }
        stack.length = found;
      }
    }
  }
  for (var s = 0; s < stack.length; s++) {
    var rest = stack[s];
    if (!GENGO_WEB_OPTIONAL_CLOSE[rest.name]) {
      issues.push({ line: rest.line, level: 'err', kind: 'html', title: '<' + rest.name + '> タグの閉じタグがありません', hint: '文書の終わりまでに </' + rest.name + '> を書いて閉じます。' });
    }
  }
  return issues;
}

function gengoWebMaskCss(css, issues, startLine) {
  var starts = gengoWebLineStarts(css);
  var out = css.split('');
  var n = css.length, i = 0;
  while (i < n) {
    if (css.charAt(i) === '/' && css.charAt(i + 1) === '*') {
      var end = css.indexOf('*/', i + 2);
      var stop = end < 0 ? n : end + 2;
      if (end < 0) {
        issues.push({ line: startLine + gengoWebLineAt(starts, i) - 1, level: 'err', kind: 'css', title: 'CSSのコメントが閉じていません', hint: 'コメントは、始まりの印と対になる終わりの印で閉じます。' });
      }
      for (var k = i; k < stop; k++) if (out[k] !== '\n') out[k] = ' ';
      i = stop; continue;
    }
    var q = css.charAt(i);
    if (q === '"' || q === "'") {
      var j = i + 1;
      while (j < n && css.charAt(j) !== q && css.charAt(j) !== '\n') { if (css.charAt(j) === '\\') j++; j++; }
      for (var k2 = i + 1; k2 < j && k2 < n; k2++) out[k2] = ' ';
      i = (j < n && css.charAt(j) === q) ? j + 1 : j;
      continue;
    }
    i++;
  }
  return out.join('');
}

function gengoWebCssSuggest(prop) {
  var best = null, bestD = 3;
  Object.keys(GENGO_WEB_CSS_PROPS).forEach(function (p) {
    if (Math.abs(p.length - prop.length) > 2) return;
    var d = gengoWebLevenshtein(prop, p);
    if (d < bestD) { bestD = d; best = p; }
  });
  return bestD <= 2 ? best : null;
}
function gengoWebLevenshtein(a, b) {
  var m = a.length, n = b.length;
  var dp = [];
  for (var i = 0; i <= m; i++) { dp.push([i]); }
  for (var j = 0; j <= n; j++) dp[0][j] = j;
  for (var x = 1; x <= m; x++) {
    for (var y = 1; y <= n; y++) {
      dp[x][y] = Math.min(dp[x - 1][y] + 1, dp[x][y - 1] + 1, dp[x - 1][y - 1] + (a.charAt(x - 1) === b.charAt(y - 1) ? 0 : 1));
    }
  }
  return dp[m][n];
}

function gengoWebCheckCss(css, startLine) {
  var issues = [];
  var masked = gengoWebMaskCss(css, issues, startLine);
  var starts = gengoWebLineStarts(css);
  function lineOf(idx) { return startLine + gengoWebLineAt(starts, idx) - 1; }
  
  var fwLines = {};
  for (var i = 0; i < masked.length; i++) {
    if (gengoWebIsBadFw(masked.charAt(i), true)) {
      var ln = lineOf(i);
      if (!fwLines[ln]) {
        fwLines[ln] = 1;
        issues.push({ line: ln, level: 'err', kind: 'css', title: '全角文字（全角の記号）が入っています', hint: 'CSSの記号（ : ; { } など）は半角で書きます。文字列の中の日本語は大丈夫です。' });
      }
    }
  }
  var len = masked.length, pos = 0;
  function checkDeclaration(chunk, chunkStart) {
    var trimmed = chunk.trim();
    if (!trimmed || trimmed.charAt(0) === '@') return;
    var firstNonWs = chunkStart + (chunk.length - chunk.replace(/^\s+/, '').length);
    
    var depth = 0, colon = -1;
    for (var i = 0; i < chunk.length; i++) {
      var c = chunk.charAt(i);
      if (c === '(') depth++;
      else if (c === ')') depth = Math.max(0, depth - 1);
      else if (c === ':' && depth === 0) { colon = i; break; }
    }
    if (colon < 0) {
      if (/^(--[a-zA-Z0-9-]+|[a-zA-Z][a-zA-Z-]*)\s+\S/.test(trimmed)) {
        issues.push({ line: lineOf(firstNonWs), level: 'warn', kind: 'css', title: 'コロン（:）が抜けているかもしれません', hint: 'CSSの宣言は「名前: 値;」の形で書きます。例：color: red;' });
      }
      return;
    }
    var prop = chunk.slice(0, colon).trim().toLowerCase();
    if (!prop || prop.indexOf('--') === 0) return;         
    if (/^-[a-z]+-/.test(prop)) return;                    
    if (!/^[a-z][a-z-]*$/.test(prop)) return;              
    if (!(prop in GENGO_WEB_CSS_PROPS)) {
      var sug = gengoWebCssSuggest(prop);
      issues.push({ line: lineOf(firstNonWs), level: 'warn', kind: 'css', title: '「' + prop + '」というCSSプロパティは見つかりません', hint: sug ? '名前のつづり間違いかもしれません。もしかして「' + sug + '」ですか？' : 'プロパティ名のつづりを確認してください。存在しない名前は、ブラウザに無視されてしまいます。' });
      return;
    }
    
    var value = chunk.slice(colon + 1);
    var re = /\s(-?[a-zA-Z][a-zA-Z-]*)\s*:/g, mm;
    while ((mm = re.exec(value)) !== null) {
      var nm = mm[1].toLowerCase();
      if (nm in GENGO_WEB_CSS_PROPS) {
        issues.push({ line: lineOf(chunkStart + colon + 1 + mm.index), level: 'warn', kind: 'css', title: 'セミコロン（;）が抜けているかもしれません', hint: '宣言と宣言の間には ; を書きます。このままだと「' + nm + '」の指定が効きません。' });
        break;
      }
    }
  }
  

  function parseBlock(braceLine) {
    while (true) {
      var chunkStart = pos, depth = 0, term = null;
      while (pos < len) {
        var c = masked.charAt(pos);
        if (c === '(') depth++;
        else if (c === ')') depth = Math.max(0, depth - 1);
        else if (depth === 0 && (c === ';' || c === '{' || c === '}')) { term = c; break; }
        pos++;
      }
      var chunk = masked.slice(chunkStart, pos);
      if (term === null) {
        checkDeclaration(chunk, chunkStart);
        if (braceLine !== null) {
          issues.push({ line: braceLine, level: 'err', kind: 'css', title: '波カッコ（ } ）が閉じていません', hint: ' { で開いたルールは } で閉じます。' });
        }
        return false;
      }
      if (term === ';') { checkDeclaration(chunk, chunkStart); pos++; continue; }
      if (term === '}') {
        checkDeclaration(chunk, chunkStart);
        pos++;
        if (braceLine === null) {
          issues.push({ line: lineOf(pos - 1), level: 'err', kind: 'css', title: '閉じ波カッコ（ } ）が多すぎます', hint: '対応する { がありません。波カッコの数を数えてみてください。' });
          continue;
        }
        return true;
      }
      
      var bl = lineOf(pos);
      pos++;
      parseBlock(bl);
      if (pos >= len) return false;
    }
  }
  parseBlock(null);
  if (typeof gengoFuncConstraintIssues === 'function') {
    gengoFuncConstraintIssues(css, 'css').forEach(function (fi) {
      var ln3 = startLine + fi.line - 1;
      if (!issues.some(function (x) { return x.line === ln3 && x.kind === fi.kind && x.title === fi.title; }))
        issues.push({ line: ln3, level: fi.level, kind: fi.kind, title: fi.title, hint: fi.hint });
    });
  }
  return issues;
}

function gengoWebMaskJs(code) {
  var out = code.split('');
  var n = code.length, i = 0;
  var unterminated = null; 
  var lastWord = '', curWord = '';
  var prevSig = '';
  function mask(k) { if (out[k] !== '\n') out[k] = ' '; }
  function isRegexStart() {
    if (!prevSig) return true;
    if ('(,=:[!&|?{};+-*%~^<>'.indexOf(prevSig) >= 0) return true;
    return /^(return|typeof|case|delete|void|in|of|instanceof|new|yield|await|else|do)$/.test(lastWord);
  }
  
  var stack = [];
  var state = 'code';
  var strStart = -1, strKind = '';
  while (i < n) {
    var c = code.charAt(i), c2 = code.substr(i, 2);
    if (state === 'code') {
      if (c2 === '//') { mask(i); mask(i + 1); i += 2; state = 'line'; continue; }
      if (c2 === '/*') { mask(i); mask(i + 1); strStart = i; strKind = 'コメント'; i += 2; state = 'block'; continue; }
      if (c === "'" || c === '"') { mask(i); strStart = i; strKind = c === "'" ? '文字列（\'）' : '文字列（"）'; i++; state = 'str'; continue; }
      if (c === '`') { mask(i); strStart = i; strKind = 'テンプレート文字列'; i++; state = 'tpl'; continue; }
      if (c === '/' && isRegexStart()) { mask(i); i++; state = 'regex'; continue; }
      if (c === '{') {
        if (stack.length && stack[stack.length - 1].t === 'brace') stack[stack.length - 1].depth++;
        prevSig = c; if (curWord) { lastWord = curWord; curWord = ''; }
        i++; continue;
      }
      if (c === '}') {
        var top = stack[stack.length - 1];
        if (top && top.t === 'brace') {
          top.depth--;
          if (top.depth === 0) { stack.pop(); mask(i); i++; state = 'tpl'; prevSig = '`'; continue; }
        }
        prevSig = c; if (curWord) { lastWord = curWord; curWord = ''; }
        i++; continue;
      }
      if (/[A-Za-z0-9_$]/.test(c)) { curWord += c; prevSig = c; }
      else if (/\s/.test(c)) { if (curWord) { lastWord = curWord; curWord = ''; } }
      else { if (curWord) { lastWord = curWord; curWord = ''; } prevSig = c; }
      i++; continue;
    }
    if (state === 'line') {
      if (c === '\n') { state = 'code'; i++; continue; }
      mask(i); i++; continue;
    }
    if (state === 'block') {
      if (c2 === '*/') { mask(i); mask(i + 1); i += 2; state = 'code'; continue; }
      mask(i); i++; continue;
    }
    if (state === 'str') {
      if (c === '\\') { mask(i); if (i + 1 < n) mask(i + 1); i += 2; continue; }
      if (c === code.charAt(strStart)) { mask(i); i++; state = 'code'; prevSig = '"'; continue; }
      if (c === '\n') {
        if (!unterminated) unterminated = { index: strStart, kind: strKind };
        state = 'code'; i++; continue;
      }
      mask(i); i++; continue;
    }
    if (state === 'tpl') {
      if (c === '\\') { mask(i); if (i + 1 < n) mask(i + 1); i += 2; continue; }
      if (c === '`') { mask(i); i++; state = 'code'; prevSig = '"'; continue; }
      if (c2 === '${') { mask(i); mask(i + 1); stack.push({ t: 'brace', depth: 1 }); i += 2; state = 'code'; continue; }
      mask(i); i++; continue;
    }
    if (state === 'regex') {
      if (c === '\\') { mask(i); if (i + 1 < n) mask(i + 1); i += 2; continue; }
      if (c === '\n') { state = 'code'; i++; continue; } 
      if (c === '[') { mask(i); i++; state = 'regexClass'; continue; }
      if (c === '/') {
        mask(i); i++;
        while (i < n && /[a-z]/i.test(code.charAt(i))) { mask(i); i++; }
        state = 'code'; prevSig = '"'; continue;
      }
      mask(i); i++; continue;
    }
    if (state === 'regexClass') {
      if (c === '\\') { mask(i); if (i + 1 < n) mask(i + 1); i += 2; continue; }
      if (c === '\n') { state = 'code'; i++; continue; }
      if (c === ']') { mask(i); i++; state = 'regex'; continue; }
      mask(i); i++; continue;
    }
    i++;
  }
  if (!unterminated) {
    if (state === 'str') unterminated = { index: strStart, kind: strKind };
    else if (state === 'tpl') unterminated = { index: strStart, kind: 'テンプレート文字列' };
    else if (state === 'block') unterminated = { index: strStart, kind: 'コメント' };
  }
  return { masked: out.join(''), unterminated: unterminated };
}

function gengoWebWalkAst(node, cb) {
  if (!node || typeof node.type !== 'string') return;
  cb(node);
  for (var k in node) {
    if (k === 'loc' || k === 'range' || k === 'start' || k === 'end') continue;
    var v = node[k];
    if (Array.isArray(v)) {
      for (var i = 0; i < v.length; i++) if (v[i] && typeof v[i].type === 'string') gengoWebWalkAst(v[i], cb);
    } else if (v && typeof v.type === 'string') {
      gengoWebWalkAst(v, cb);
    }
  }
}


// ---- JavaScript の未定義変数チェック（スコープ解析） ----
// 宣言されていない名前を使っている所を警告する。var / function の巻き上げ、
// let / const / class のブロック範囲、引数、分割代入、catch の変数、
// ブラウザの組み込み（document など）と id 名（window のプロパティになる）を考慮し、
// 正しいコードに警告を出さないことを優先する。with / eval がある場合は判定をやめる。
var GENGO_WEB_JS_GLOBALS = {};
(('window document navigator location history console localStorage sessionStorage fetch alert confirm prompt ' +
 'setTimeout clearTimeout setInterval clearInterval requestAnimationFrame cancelAnimationFrame ' +
 'getComputedStyle matchMedia addEventListener removeEventListener dispatchEvent postMessage ' +
 'innerWidth innerHeight outerWidth outerHeight devicePixelRatio scrollX scrollY pageXOffset pageYOffset ' +
 'screen performance crypto event name status top parent frames opener closed origin ' +
 'Math JSON Number String Boolean Array Object Date Promise Map Set WeakMap WeakSet WeakRef Symbol BigInt ' +
 'RegExp Error TypeError RangeError SyntaxError ReferenceError EvalError URIError AggregateError ' +
 'parseInt parseFloat isNaN isFinite encodeURI encodeURIComponent decodeURI decodeURIComponent ' +
 'undefined NaN Infinity globalThis Reflect Proxy Intl ArrayBuffer SharedArrayBuffer DataView ' +
 'Int8Array Uint8Array Uint8ClampedArray Int16Array Uint16Array Int32Array Uint32Array Float32Array Float64Array ' +
 'BigInt64Array BigUint64Array URL URLSearchParams Blob File FileReader FormData Headers Request Response ' +
 'Worker Image Audio Option DOMParser XMLSerializer MutationObserver IntersectionObserver ResizeObserver ' +
 'CustomEvent Event KeyboardEvent MouseEvent PointerEvent TouchEvent WheelEvent FocusEvent InputEvent ' +
 'HTMLElement HTMLCanvasElement Element Node NodeList HTMLCollection DocumentFragment Text Comment ' +
 'CanvasRenderingContext2D Path2D AudioContext webkitAudioContext speechSynthesis SpeechSynthesisUtterance ' +
 'Notification btoa atob queueMicrotask structuredClone getSelection print open close focus blur scrollTo scrollBy ' +
 'moveTo moveBy resizeTo resizeBy stop find caches indexedDB customElements visualViewport ' +
 'CSS FontFace MediaQueryList AbortController AbortSignal TextEncoder TextDecoder ReadableStream WritableStream ' +
 'TransformStream MessageChannel BroadcastChannel WebSocket EventSource XMLHttpRequest RTCPeerConnection ' +
 'MediaStream MediaRecorder OffscreenCanvas ImageBitmap createImageBitmap ImageData OffscreenCanvasRenderingContext2D ' +
 'webkitURL webkitRequestAnimationFrame mozRequestAnimationFrame msRequestAnimationFrame ' +
 'showOpenFilePicker showSaveFilePicker showDirectoryPicker requestIdleCallback cancelIdleCallback ' +
 'reportError originAgentCluster isSecureContext crossOriginIsolated credentialless ' +
 'escape unescape eval Function GeneratorFunction AsyncFunction').split(' '))
  .forEach(function (t) { GENGO_WEB_JS_GLOBALS[t] = 1; });

function gengoWebPatternNames(pattern, out) {
  if (!pattern) return out;
  if (pattern.type === 'Identifier') out.push(pattern.name);
  else if (pattern.type === 'ObjectPattern') {
    pattern.properties.forEach(function (pr) {
      gengoWebPatternNames(pr.type === 'RestElement' ? pr.argument : pr.value, out);
    });
  } else if (pattern.type === 'ArrayPattern') {
    pattern.elements.forEach(function (el) { gengoWebPatternNames(el, out); });
  } else if (pattern.type === 'RestElement') gengoWebPatternNames(pattern.argument, out);
  else if (pattern.type === 'AssignmentPattern') gengoWebPatternNames(pattern.left, out);
  return out;
}


/* ---- 未定義名の取り違え判定（JavaScript） ----
   例: function welcome(u){ console.log(`ようこそ${n.name}さん`); u.age++; }
   未定義の n は、つづりが似ていなくても、引数 u の取り違えと分かる。
   使い方（プロパティ・キー・メソッド・呼び出し）と、候補側の
   プロパティ／オブジェクトのキー／呼び出しで渡された値／型を突き合わせ、
   候補が1つに絞れる場合だけ自動訂正の対象にする。曖昧な場合は直さない。 */
function gengoJsMixupAnalyze(ast, extraGlobals) {
  var scopeSeq = 0;
  function newScope(parent, fnId) {
    return { id: ++scopeSeq, parent: parent || null, fnId: fnId || 0, names: Object.create(null) };
  }
  var globalScope = newScope(null, 0);
  var decls = [], uses = [], calls = [];
  var fnParams = {}; // 関数名 -> 引数declの配列（呼び出し側の証拠に使う）
  function declare(scope, name, kind, init) {
    if (!name) return null;
    var d = scope.names[name];
    if (!d) {
      d = { name: name, kind: kind, scope: scope, props: {}, keys: {}, type: null, used: 0, callKeys: {} };
      scope.names[name] = d;
      decls.push(d);
    }
    if (kind === 'param' && d.kind !== 'param') d.kind = 'param';
    if (init) applyInit(d, init);
    return d;
  }
  function objKeys(node) {
    var ks = [];
    if (node && node.type === 'ObjectExpression') {
      node.properties.forEach(function (pr) {
        if (pr.type === 'Property' && pr.key) {
          if (pr.key.type === 'Identifier' && !pr.computed) ks.push(pr.key.name);
          else if (pr.key.type === 'Literal') ks.push(String(pr.key.value));
        }
      });
    }
    return ks;
  }
  function typeOf(node) {
    if (!node) return null;
    if (node.type === 'ObjectExpression') return 'object';
    if (node.type === 'ArrayExpression') return 'array';
    if (node.type === 'Literal') {
      if (typeof node.value === 'string') return 'string';
      if (typeof node.value === 'number') return 'number';
      if (typeof node.value === 'boolean') return 'boolean';
      return null;
    }
    if (node.type === 'TemplateLiteral') return 'string';
    if (/Function/.test(node.type)) return 'function';
    if (node.type === 'NewExpression' && node.callee.type === 'Identifier') {
      if (node.callee.name === 'Array') return 'array';
      if (node.callee.name === 'String') return 'string';
      if (node.callee.name === 'Number') return 'number';
      return 'object';
    }
    return null;
  }
  function applyInit(d, init) {
    var t = typeOf(init);
    if (t && !d.type) d.type = t;
    objKeys(init).forEach(function (k) { d.keys[k] = 1; });
  }
  function declarePattern(scope, pattern, kind, init) {
    if (!pattern) return;
    if (pattern.type === 'Identifier') { declare(scope, pattern.name, kind, init); return; }
    if (pattern.type === 'ObjectPattern') {
      pattern.properties.forEach(function (pr) {
        declarePattern(scope, pr.type === 'RestElement' ? pr.argument : pr.value, kind, null);
      });
    } else if (pattern.type === 'ArrayPattern') {
      pattern.elements.forEach(function (el) { declarePattern(scope, el, kind, null); });
    } else if (pattern.type === 'RestElement') declarePattern(scope, pattern.argument, kind, null);
    else if (pattern.type === 'AssignmentPattern') declarePattern(scope, pattern.left, kind, pattern.right);
  }
  function resolve(scope, name) {
    for (var sc = scope; sc; sc = sc.parent) if (sc.names[name]) return sc.names[name];
    return null;
  }
  function recordUse(node, scope, ctx) {
    uses.push({
      name: node.name, start: node.start, end: node.end,
      line: node.loc ? node.loc.start.line : 1, scope: scope,
      prop: ctx.prop || null, key: ctx.key != null ? String(ctx.key) : null,
      method: ctx.method || null, call: !!ctx.call, assign: !!ctx.assign
    });
  }
  function walkPatternAssign(pattern, scope) {
    if (!pattern) return;
    if (pattern.type === 'Identifier') recordUse(pattern, scope, { assign: true });
    else if (pattern.type === 'MemberExpression') walk(pattern, scope, {});
    else if (pattern.type === 'AssignmentPattern') { walkPatternAssign(pattern.left, scope); walk(pattern.right, scope, {}); }
    else if (pattern.type === 'ObjectPattern') {
      pattern.properties.forEach(function (pr) {
        if (pr.type === 'RestElement') walkPatternAssign(pr.argument, scope);
        else { if (pr.computed) walk(pr.key, scope, {}); walkPatternAssign(pr.value, scope); }
      });
    } else if (pattern.type === 'ArrayPattern') {
      pattern.elements.forEach(function (el) { walkPatternAssign(el, scope); });
    } else if (pattern.type === 'RestElement') walkPatternAssign(pattern.argument, scope);
  }
  function walkFunction(node, scope) {
    var fnScope = newScope(scope, scopeSeq + 1);
    fnScope.fnId = fnScope.id;
    if (node.type === 'FunctionExpression' && node.id) declare(fnScope, node.id.name, 'func', null);
    var paramDecls = [];
    node.params.forEach(function (pr) {
      var before = decls.length;
      declarePattern(fnScope, pr, 'param', null);
      for (var i = before; i < decls.length; i++) paramDecls.push(decls[i]);
      if (pr.type === 'Identifier' && fnScope.names[pr.name] && paramDecls.indexOf(fnScope.names[pr.name]) < 0)
        paramDecls.push(fnScope.names[pr.name]);
    });
    if (node.id && node.id.name) fnParams[node.id.name] = paramDecls;
    node.params.forEach(function (pr) {
      if (pr.type === 'AssignmentPattern') walk(pr.right, fnScope, {});
    });
    if (node.body) walk(node.body, fnScope, {});
    return paramDecls;
  }
  function walk(node, scope, ctx) {
    if (!node || typeof node.type !== 'string') return;
    switch (node.type) {
      case 'Program':
        node.body.forEach(function (st) { walk(st, scope, {}); });
        return;
      case 'FunctionDeclaration':
        if (node.id) {
          var fd = declare(scope, node.id.name, 'func', null);
          if (fd) fd.type = 'function';
        }
        walkFunction(node, scope);
        return;
      case 'FunctionExpression':
      case 'ArrowFunctionExpression':
        walkFunction(node, scope);
        return;
      case 'BlockStatement': {
        var bs = newScope(scope, scope.fnId);
        node.body.forEach(function (st) { walk(st, bs, {}); });
        return;
      }
      case 'StaticBlock': {
        var ss = newScope(scope, scope.fnId);
        node.body.forEach(function (st) { walk(st, ss, {}); });
        return;
      }
      case 'CatchClause': {
        var cs = newScope(scope, scope.fnId);
        if (node.param) declarePattern(cs, node.param, 'local', null);
        walk(node.body, cs, {});
        return;
      }
      case 'VariableDeclaration':
        node.declarations.forEach(function (d) {
          var kind = scope === globalScope ? 'global' : 'local';
          declarePattern(scope, d.id, kind, d.init);
          if (d.init) {
            if (/Function/.test(d.init.type) && d.id.type === 'Identifier') {
              var pd = walkFunction(d.init, scope);
              fnParams[d.id.name] = pd;
            } else walk(d.init, scope, {});
          }
        });
        return;
      case 'ClassDeclaration':
      case 'ClassExpression': {
        if (node.id) declare(scope, node.id.name, 'class', null);
        var cls = newScope(scope, scope.fnId);
        if (node.id) declare(cls, node.id.name, 'class', null);
        if (node.superClass) walk(node.superClass, scope, {});
        (node.body.body || []).forEach(function (el) {
          if (el.computed) walk(el.key, cls, {});
          if (el.value) walk(el.value, cls, {});
          if (el.type === 'StaticBlock') walk(el, cls, {});
        });
        return;
      }
      case 'ImportDeclaration':
        node.specifiers.forEach(function (sp) { declare(globalScope, sp.local.name, 'global', null); });
        return;
      case 'MemberExpression': {
        var prop = null, key = null;
        if (!node.computed && node.property.type === 'Identifier') prop = node.property.name;
        else if (node.computed && node.property.type === 'Literal') key = node.property.value;
        if (node.object.type === 'Identifier') {
          recordUse(node.object, scope, {
            prop: prop, key: key,
            method: ctx.call ? prop : null
          });
        } else walk(node.object, scope, {});
        if (node.computed && node.property.type !== 'Literal') walk(node.property, scope, {});
        return;
      }
      case 'CallExpression':
      case 'NewExpression': {
        if (node.callee.type === 'Identifier') {
          recordUse(node.callee, scope, { call: true });
          calls.push({ name: node.callee.name, args: node.arguments, scope: scope });
        } else walk(node.callee, scope, { call: true });
        node.arguments.forEach(function (a) { walk(a, scope, {}); });
        return;
      }
      case 'AssignmentExpression': {
        if (node.left.type === 'Identifier') {
          recordUse(node.left, scope, { assign: true });
          var d0 = resolve(scope, node.left.name);
          if (d0) applyInit(d0, node.right);
        } else if (node.left.type === 'MemberExpression') {
          walk(node.left, scope, {});
          if (node.left.object.type === 'Identifier' && !node.left.computed &&
              node.left.property.type === 'Identifier') {
            var d1 = resolve(scope, node.left.object.name);
            if (d1) { d1.props[node.left.property.name] = 1; if (!d1.type) d1.type = 'object'; }
          }
        } else walkPatternAssign(node.left, scope);
        walk(node.right, scope, {});
        return;
      }
      case 'Identifier':
        recordUse(node, scope, ctx || {});
        return;
      case 'Property':
        if (node.computed) walk(node.key, scope, {});
        walk(node.value, scope, {});
        return;
      case 'MethodDefinition':
      case 'PropertyDefinition':
        if (node.computed) walk(node.key, scope, {});
        if (node.value) walk(node.value, scope, {});
        return;
      case 'LabeledStatement':
        walk(node.body, scope, {});
        return;
      case 'BreakStatement': case 'ContinueStatement': case 'ThisExpression':
      case 'Super': case 'Literal': case 'PrivateIdentifier': case 'TemplateElement':
      case 'MetaProperty':
        return;
      case 'UnaryExpression':
        if ((node.operator === 'typeof' || node.operator === 'delete') &&
            node.argument.type === 'Identifier') return;
        walk(node.argument, scope, {});
        return;
      default:
        for (var k in node) {
          if (k === 'loc' || k === 'range' || k === 'start' || k === 'end' || k === 'label') continue;
          var v = node[k];
          if (Array.isArray(v)) v.forEach(function (c) { if (c && typeof c.type === 'string') walk(c, scope, {}); });
          else if (v && typeof v.type === 'string') walk(v, scope, {});
        }
        return;
    }
  }
  walk(ast, globalScope, {});

  // 呼び出し側の証拠: welcome(user) の user がオブジェクトなら、そのキーを引数側へ
  calls.forEach(function (c) {
    var params = fnParams[c.name];
    if (!params) return;
    c.args.forEach(function (arg, i) {
      var pd = params[i];
      if (!pd) return;
      objKeys(arg).forEach(function (k) { pd.callKeys[k] = 1; });
      var t = typeOf(arg);
      if (t && !pd.type) pd.type = t;
      if (arg.type === 'Identifier') {
        var ad = resolve(c.scope, arg.name);
        if (ad) {
          Object.keys(ad.keys).forEach(function (k) { pd.callKeys[k] = 1; });
          Object.keys(ad.props).forEach(function (k) { pd.callKeys[k] = 1; });
          if (ad.type && !pd.type) pd.type = ad.type;
        }
      }
    });
  });

  var extra = {};
  (extraGlobals || []).forEach(function (g) { if (g) extra[g] = 1; });
  var undef = {}; // name|fnId -> {name, uses, scope}
  uses.forEach(function (u) {
    var d = resolve(u.scope, u.name);
    if (d) {
      d.used++;
      if (u.prop) d.props[u.prop] = 1;
      if (u.key != null) d.keys[u.key] = 1;
      return;
    }
    if (typeof GENGO_WEB_JS_GLOBALS !== 'undefined' && GENGO_WEB_JS_GLOBALS[u.name]) return;
    if (extra[u.name]) return;
    var gk = u.name + '|' + u.scope.fnId;
    if (!undef[gk]) undef[gk] = { name: u.name, uses: [], scope: u.scope };
    undef[gk].uses.push(u);
  });

  function spellingScore(name, cand) {
    if (name.toLowerCase() === cand.toLowerCase()) return 70;
    var dist = gengoWebLevenshtein(name, cand);
    if (dist === 1 && Math.max(name.length, cand.length) >= 2) return 60;
    // 隣り合う文字の入れ替え (totla -> total)
    if (name.length === cand.length) {
      for (var i = 0; i + 1 < name.length; i++) {
        if (name.slice(0, i) + name[i + 1] + name[i] + name.slice(i + 2) === cand) return 60;
      }
    }
    if (dist === 2 && Math.max(name.length, cand.length) >= 6) return 35;
    if (name.length === 1 && cand.length > 1 && cand.charAt(0).toLowerCase() === name.toLowerCase()) return 25;
    if (cand.indexOf(name) === 0 || name.indexOf(cand) === 0) return 25;
    return 0;
  }

  var fixes = [], byName = {};
  Object.keys(undef).forEach(function (gk) {
    var g = undef[gk];
    var visible = [], seenDecl = [];
    for (var sc = g.scope; sc; sc = sc.parent) {
      Object.keys(sc.names).forEach(function (nm) {
        var d = sc.names[nm];
        if (seenDecl.indexOf(d) < 0) { seenDecl.push(d); visible.push(d); }
      });
    }
    var propsWanted = {}, keysWanted = {}, methodsWanted = {};
    var wantsMember = false, wantsCall = false;
    g.uses.forEach(function (u) {
      if (u.prop) { propsWanted[u.prop] = 1; wantsMember = true; }
      if (u.key != null) { keysWanted[u.key] = 1; wantsMember = true; }
      if (u.method) methodsWanted[u.method] = 1;
      if (u.call) wantsCall = true;
    });
    var scored = visible.map(function (d) {
      var sameFn = d.scope.fnId === g.scope.fnId && g.scope.fnId !== 0;
      var base = d.kind === 'param' ? (sameFn ? 65 : 40)
        : d.kind === 'local' ? (sameFn ? 55 : 40)
        : d.kind === 'global' ? 30 : 10;
      var score = base, reasons = [];
      var hit = 0;
      Object.keys(propsWanted).forEach(function (p) {
        if (d.props[p] || d.keys[p] || d.callKeys[p]) hit++;
      });
      Object.keys(keysWanted).forEach(function (k) {
        if (d.keys[k] || d.callKeys[k] || d.props[k]) hit++;
      });
      if (hit) { score += Math.min(90, hit * 45); reasons.push('同じプロパティ／キーを使っています'); }
      var mHit = 0;
      Object.keys(methodsWanted).forEach(function (m) { if (d.props[m]) mHit++; });
      if (mHit) { score += 45; reasons.push('同じメソッドを使っています'); }
      if (wantsMember) {
        if (d.type === 'object' || d.type === 'array' || d.type === 'string') score += 20;
        else if (d.type === 'number' || d.type === 'boolean') score -= 60;
      }
      if (wantsCall) {
        if (d.kind === 'func' || d.type === 'function') score += 40;
        else if (d.type && d.type !== 'function') score -= 40;
      }
      var sp = spellingScore(g.name, d.name);
      if (sp) { score += sp; reasons.push('名前のつづりが似ています'); }
      if ((d.kind === 'param' || d.kind === 'local') && d.used === 0) {
        score += 15; reasons.push('まだ使われていない' + (d.kind === 'param' ? '引数' : '変数') + 'です');
      }
      return { decl: d, score: score, reasons: reasons };
    }).sort(function (a, b) { return b.score - a.score; });
    if (!scored.length) return;
    var best = scored[0], second = scored[1] ? scored[1].score : 0;
    if (best.score >= 90 && best.score - second >= 25) {
      var kindLabel = best.decl.kind === 'param' ? '引数'
        : best.decl.kind === 'func' ? '関数'
        : best.decl.kind === 'class' ? 'クラス' : '変数';
      var fix = {
        name: g.name, candidate: best.decl.name, kindLabel: kindLabel,
        uses: g.uses, reasons: best.reasons, score: best.score
      };
      fixes.push(fix);
      if (!byName[g.name]) byName[g.name] = fix;
    }
  });
  return { fixes: fixes, byName: byName };
}

function gengoJsMixupFix(code, extraGlobals, lineOffset) {
  var ac = (typeof window !== 'undefined' && window.acorn) ||
           (typeof acorn !== 'undefined' ? acorn : null);
  if (!ac || /\b(with|eval)\s*\(/.test(code)) return { code: code, log: [] };
  var ast = null;
  try { ast = ac.parse(code, { ecmaVersion: 'latest', sourceType: 'script', locations: true }); } catch (e) {}
  if (!ast) {
    try { ast = ac.parse(code, { ecmaVersion: 'latest', sourceType: 'module', locations: true }); } catch (e2) {}
  }
  if (!ast) return { code: code, log: [] };
  var res;
  try { res = gengoJsMixupAnalyze(ast, extraGlobals || []); } catch (e3) { return { code: code, log: [] }; }
  if (!res.fixes.length) return { code: code, log: [] };
  var edits = [];
  res.fixes.forEach(function (f) {
    f.uses.forEach(function (u) { edits.push({ start: u.start, end: u.end, name: f.name, cand: f.candidate, line: u.line }); });
  });
  edits.sort(function (a, b) { return b.start - a.start; });
  var out = code, applied = {};
  edits.forEach(function (ed) {
    if (out.slice(ed.start, ed.end) !== ed.name) return;
    out = out.slice(0, ed.start) + ed.cand + out.slice(ed.end);
    if (!applied[ed.name]) applied[ed.name] = { cand: ed.cand, count: 0, line: ed.line };
    applied[ed.name].count++;
    applied[ed.name].line = Math.min(applied[ed.name].line, ed.line);
  });
  var log = [];
  res.fixes.forEach(function (f) {
    var a = applied[f.name];
    if (a) log.push((a.line + (lineOffset || 0)) + '行目：「' + f.name + '」を' + f.kindLabel + '「' + f.candidate +
      '」の取り違えとして直しました（' + a.count + 'か所）');
  });
  return { code: out, log: log };
}

function gengoWebUndefinedIssues(ast, startLine, extraGlobals) {
  var declared = [];
  function newScope(parent) { return { parent: parent || null, names: Object.create(null) }; }
  var globalScope = newScope(null);
  Object.keys(GENGO_WEB_JS_GLOBALS).forEach(function (g) { globalScope.names[g] = 1; });
  (extraGlobals || []).forEach(function (g) { if (g) { globalScope.names[g] = 1; declared.push(g); } });
  var refs = {}; // 名前 -> {line, assign}
  var refOrder = [];

  function addName(scope, name) {
    if (!name) return;
    if (!scope.names[name]) { scope.names[name] = 1; declared.push(name); }
  }
  function addPattern(scope, pattern) {
    gengoWebPatternNames(pattern, []).forEach(function (nm) { addName(scope, nm); });
  }
  function collectBlockDecls(stmts, scope) {
    (stmts || []).forEach(function (st) {
      if (!st) return;
      if (st.type === 'VariableDeclaration' && st.kind !== 'var') {
        st.declarations.forEach(function (d) { addPattern(scope, d.id); });
      } else if (st.type === 'ClassDeclaration' && st.id) addName(scope, st.id.name);
      else if (st.type === 'FunctionDeclaration' && st.id) addName(scope, st.id.name);
      else if (st.type === 'ImportDeclaration') {
        st.specifiers.forEach(function (sp) { addName(scope, sp.local.name); });
      }
    });
  }
  function collectHoisted(node, scope) {
    if (!node || typeof node.type !== 'string') return;
    if (/^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression|ClassDeclaration|ClassExpression|StaticBlock)$/.test(node.type)) {
      if (node.type === 'FunctionDeclaration' && node.id) addName(scope, node.id.name);
      return;
    }
    if (node.type === 'VariableDeclaration' && node.kind === 'var') {
      node.declarations.forEach(function (d) { addPattern(scope, d.id); });
    }
    for (var k in node) {
      if (k === 'loc' || k === 'range' || k === 'start' || k === 'end') continue;
      var v = node[k];
      if (Array.isArray(v)) v.forEach(function (c) { if (c && typeof c.type === 'string') collectHoisted(c, scope); });
      else if (v && typeof v.type === 'string') collectHoisted(v, scope);
    }
  }
  function resolve(scope, name) {
    for (var sc = scope; sc; sc = sc.parent) if (sc.names[name]) return true;
    return false;
  }
  function reference(node, scope, isAssign) {
    if (resolve(scope, node.name)) return;
    if (!refs[node.name]) {
      refs[node.name] = {
        line: startLine + (node.loc ? node.loc.start.line - 1 : 0),
        assign: !!isAssign
      };
      refOrder.push(node.name);
    }
  }
  function walkPatternDefaults(pattern, scope) {
    if (!pattern) return;
    if (pattern.type === 'AssignmentPattern') { walkPatternDefaults(pattern.left, scope); walk(pattern.right, scope); }
    else if (pattern.type === 'ObjectPattern') {
      pattern.properties.forEach(function (pr) {
        if (pr.type === 'RestElement') walkPatternDefaults(pr.argument, scope);
        else { if (pr.computed) walk(pr.key, scope); walkPatternDefaults(pr.value, scope); }
      });
    } else if (pattern.type === 'ArrayPattern') {
      pattern.elements.forEach(function (el) { walkPatternDefaults(el, scope); });
    } else if (pattern.type === 'RestElement') walkPatternDefaults(pattern.argument, scope);
  }
  function walkPatternAssign(pattern, scope) {
    if (!pattern) return;
    if (pattern.type === 'Identifier') reference(pattern, scope, true);
    else if (pattern.type === 'MemberExpression') walk(pattern, scope);
    else if (pattern.type === 'AssignmentPattern') { walkPatternAssign(pattern.left, scope); walk(pattern.right, scope); }
    else if (pattern.type === 'ObjectPattern') {
      pattern.properties.forEach(function (pr) {
        if (pr.type === 'RestElement') walkPatternAssign(pr.argument, scope);
        else { if (pr.computed) walk(pr.key, scope); walkPatternAssign(pr.value, scope); }
      });
    } else if (pattern.type === 'ArrayPattern') {
      pattern.elements.forEach(function (el) { walkPatternAssign(el, scope); });
    } else if (pattern.type === 'RestElement') walkPatternAssign(pattern.argument, scope);
  }
  function walkFunction(node, scope) {
    var fnScope = newScope(scope);
    if (node.type === 'FunctionExpression' && node.id) addName(fnScope, node.id.name);
    if (node.type !== 'ArrowFunctionExpression') addName(fnScope, 'arguments');
    node.params.forEach(function (pr) { addPattern(fnScope, pr); });
    node.params.forEach(function (pr) { walkPatternDefaults(pr, fnScope); });
    if (node.body && node.body.type === 'BlockStatement') {
      collectHoisted(node.body, fnScope);
      collectBlockDecls(node.body.body, fnScope);
      node.body.body.forEach(function (st) { walk(st, fnScope); });
    } else if (node.body) walk(node.body, fnScope);
  }
  function walk(node, scope) {
    if (!node || typeof node.type !== 'string') return;
    switch (node.type) {
      case 'Program':
        collectHoisted(node, scope);
        collectBlockDecls(node.body, scope);
        node.body.forEach(function (st) { walk(st, scope); });
        return;
      case 'FunctionDeclaration':
        if (node.id) addName(scope, node.id.name);
        walkFunction(node, scope);
        return;
      case 'FunctionExpression':
      case 'ArrowFunctionExpression':
        walkFunction(node, scope);
        return;
      case 'BlockStatement': {
        var bs = newScope(scope);
        collectBlockDecls(node.body, bs);
        node.body.forEach(function (st) { walk(st, bs); });
        return;
      }
      case 'StaticBlock': {
        var ss = newScope(scope);
        collectHoisted(node, ss);
        collectBlockDecls(node.body, ss);
        node.body.forEach(function (st) { walk(st, ss); });
        return;
      }
      case 'CatchClause': {
        var cs = newScope(scope);
        if (node.param) { addPattern(cs, node.param); walkPatternDefaults(node.param, cs); }
        walk(node.body, cs);
        return;
      }
      case 'ForStatement':
      case 'ForInStatement':
      case 'ForOfStatement': {
        var fs = scope;
        var init = node.init || node.left;
        if (init && init.type === 'VariableDeclaration' && init.kind !== 'var') {
          fs = newScope(scope);
          init.declarations.forEach(function (d) { addPattern(fs, d.id); });
        }
        if (node.init) walk(node.init, fs);
        if (node.left && node.type !== 'ForStatement') {
          if (node.left.type === 'VariableDeclaration') walk(node.left, fs);
          else walkPatternAssign(node.left, fs);
        }
        if (node.test) walk(node.test, fs);
        if (node.update) walk(node.update, fs);
        if (node.right) walk(node.right, fs);
        walk(node.body, fs);
        return;
      }
      case 'SwitchStatement': {
        var sws = newScope(scope);
        node.cases.forEach(function (c) { collectBlockDecls(c.consequent, sws); });
        walk(node.discriminant, scope);
        node.cases.forEach(function (c) {
          if (c.test) walk(c.test, sws);
          c.consequent.forEach(function (st) { walk(st, sws); });
        });
        return;
      }
      case 'ClassDeclaration':
      case 'ClassExpression': {
        if (node.type === 'ClassDeclaration' && node.id) addName(scope, node.id.name);
        var cls = newScope(scope);
        if (node.id) addName(cls, node.id.name);
        if (node.superClass) walk(node.superClass, scope);
        (node.body.body || []).forEach(function (el) {
          if (el.computed) walk(el.key, cls);
          if (el.type === 'StaticBlock') walk(el, cls);
          else if (el.value) walk(el.value, cls);
        });
        return;
      }
      case 'VariableDeclaration':
        node.declarations.forEach(function (d) {
          addPattern(scope, d.id);
          walkPatternDefaults(d.id, scope);
          if (d.init) walk(d.init, scope);
        });
        return;
      case 'ImportDeclaration':
        node.specifiers.forEach(function (sp) { addName(globalScope, sp.local.name); });
        return;
      case 'ExportNamedDeclaration':
        if (node.declaration) walk(node.declaration, scope);
        else if (!node.source) node.specifiers.forEach(function (sp) {
          if (sp.local && sp.local.type === 'Identifier') reference(sp.local, scope, false);
        });
        return;
      case 'ExportDefaultDeclaration':
        walk(node.declaration, scope);
        return;
      case 'ExportAllDeclaration':
        return;
      case 'AssignmentExpression':
        walkPatternAssign(node.left, scope);
        walk(node.right, scope);
        return;
      case 'UpdateExpression':
        if (node.argument.type === 'Identifier') reference(node.argument, scope, false);
        else walk(node.argument, scope);
        return;
      case 'UnaryExpression':
        if ((node.operator === 'typeof' || node.operator === 'delete') &&
            node.argument.type === 'Identifier') return;
        walk(node.argument, scope);
        return;
      case 'Identifier':
        reference(node, scope, false);
        return;
      case 'MemberExpression':
        walk(node.object, scope);
        if (node.computed) walk(node.property, scope);
        return;
      case 'Property':
        if (node.computed) walk(node.key, scope);
        walk(node.value, scope);
        return;
      case 'MethodDefinition':
      case 'PropertyDefinition':
        if (node.computed) walk(node.key, scope);
        if (node.value) walk(node.value, scope);
        return;
      case 'LabeledStatement':
        walk(node.body, scope);
        return;
      case 'BreakStatement':
      case 'ContinueStatement':
      case 'MetaProperty':
      case 'ThisExpression':
      case 'Super':
      case 'Literal':
      case 'PrivateIdentifier':
      case 'TemplateElement':
        return;
      default:
        for (var k in node) {
          if (k === 'loc' || k === 'range' || k === 'start' || k === 'end' || k === 'label') continue;
          var v = node[k];
          if (Array.isArray(v)) v.forEach(function (c) { if (c && typeof c.type === 'string') walk(c, scope); });
          else if (v && typeof v.type === 'string') walk(v, scope);
        }
        return;
    }
  }
  walk(ast, globalScope);
  var mixup = null;
  try { mixup = gengoJsMixupAnalyze(ast, extraGlobals || []); } catch (e) { mixup = null; }
  return refOrder.slice(0, 20).map(function (name) {
    var r = refs[name];
    var fix = mixup && mixup.byName[name];
    if (fix && !r.assign) {
      return {
        line: r.line, level: 'warn', kind: 'js',
        title: '「' + name + '」という名前は定義されていません（「' + fix.candidate + '」の取り違え？）',
        hint: 'この場所では' + fix.kindLabel + '「' + fix.candidate + '」を使うつもりだったのではないでしょうか（' +
          (fix.reasons.length ? fix.reasons.join('、') : '使い方から判断しました') +
          '）。「🪄 自動訂正」で「' + name + '」を「' + fix.candidate + '」に直せます。' +
          '別の名前のつもりだった場合は、宣言（let・const・var・function）があるか確認してください。'
      };
    }
    var sug = null;
    declared.forEach(function (d) {
      if (sug || d === name) return;
      if (d.toLowerCase() === name.toLowerCase()) sug = d;
      else if (name.length >= 3 && Math.abs(d.length - name.length) <= 2 &&
               gengoWebLevenshtein(name, d) <= 2) sug = d;
    });
    return {
      line: r.line, level: 'warn', kind: 'js',
      title: r.assign
        ? '宣言されていない変数「' + name + '」に代入しています'
        : '「' + name + '」という名前は定義されていません',
      hint: (sug ? '名前のつづり間違いかもしれません。もしかして「' + sug + '」ですか？' : '') +
        (r.assign
          ? 'let や const、var で宣言してから使いましょう。宣言なしの代入は、思わぬ場所の変数を書き換えてしまうことがあります。'
          : '変数や関数の名前のつづりと、宣言（let・const・var・function）があるかを確認してください。このまま実行するとエラーになります。')
    };
  });
}

function gengoWebTopNames(js) {
  if (!window.acorn) return [];
  var ast = null;
  try { ast = window.acorn.parse(js, { ecmaVersion: 'latest', sourceType: 'script' }); } catch (e) {}
  if (!ast) { try { ast = window.acorn.parse(js, { ecmaVersion: 'latest', sourceType: 'module' }); } catch (e) {} }
  if (!ast) return [];
  var names = [];
  ast.body.forEach(function (st) {
    if (st.type === 'VariableDeclaration') {
      st.declarations.forEach(function (d) { gengoWebPatternNames(d.id, names); });
    } else if ((st.type === 'FunctionDeclaration' || st.type === 'ClassDeclaration') && st.id) {
      names.push(st.id.name);
    }
  });
  return names;
}

function gengoWebCheckJs(js, startLine, extraGlobals) {
  var issues = [], infos = [];
  var starts = gengoWebLineStarts(js);
  function lineOf(idx) { return startLine + gengoWebLineAt(starts, idx) - 1; }
  var lines = js.split('\n');
  var maskRes = gengoWebMaskJs(js);
  var masked = maskRes.masked;
  var fwLines = {};
  for (var i = 0; i < masked.length; i++) {
    if (gengoWebIsBadFw(masked.charAt(i), false)) {
      var ln = lineOf(i);
      if (!fwLines[ln]) {
        fwLines[ln] = 1;
        issues.push({ line: ln, level: 'err', kind: 'syntax', title: '全角文字（全角の記号）が入っています', hint: 'プログラムの記号は半角で書きます。文字列の中の日本語は大丈夫です。' });
      }
    }
  }
  if (maskRes.unterminated) {
    var u = maskRes.unterminated;
    var uline = u.index >= 0 ? lineOf(u.index) : startLine;
    issues.push({ line: uline, level: 'err', kind: 'syntax', title: u.kind + 'が閉じていません', hint: '文字列やコメントは、始まりと対になる記号で必ず閉じます。' });
    issues.sort(function (a, b) { return a.line - b.line; });
    return { issues: issues, infos: infos };
  }
  var syntaxErr = null, ast = null;
  if (window.acorn) {
    var optsList = [
      { ecmaVersion: 'latest', sourceType: 'script', locations: true },
      { ecmaVersion: 'latest', sourceType: 'module', locations: true }
    ];
    for (var oi = 0; oi < optsList.length; oi++) {
      try { ast = window.acorn.parse(js, optsList[oi]); syntaxErr = null; break; }
      catch (e) { syntaxErr = e; ast = null; }
    }
  } else {
    try { new Function(js); } catch (e2) { syntaxErr = e2; }
  }
  if (syntaxErr) {
    var eline = startLine, ecol = 0, emsg = String((syntaxErr && syntaxErr.message) || syntaxErr);
    if (syntaxErr.loc && typeof syntaxErr.loc.line === 'number') {
      eline = startLine + syntaxErr.loc.line - 1;
      ecol = syntaxErr.loc.column + 1;
    } else {
      var sm = /<anonymous>:(\d+):(\d+)/.exec(String((syntaxErr && syntaxErr.stack) || ''));
      if (sm) { eline = startLine + Math.max(0, parseInt(sm[1], 10) - 3); ecol = parseInt(sm[2], 10); }
    }
    emsg = emsg.replace(/\s*\(\d+:\d+\)\s*$/, '');
    if (!fwLines[eline]) {
      issues.push({
        line: eline, level: 'err', kind: 'syntax', title: '文法エラーです',
        hint: 'ブラウザの判定では「' + esc(emsg) + '」という内容です。指されている場所の前後の、記号やカッコの対応を見直してください。',
        srcline: lines[eline - startLine] || '', offset: ecol
      });
    }
  } else if (ast) {
    var eqCount = 0, eqLines = {};
    gengoWebWalkAst(ast, function (node) {
      if (eqCount >= 3) return;
      if (node.type === 'BinaryExpression' && (node.operator === '==' || node.operator === '!=') && node.loc &&
          !eqLines[node.loc.start.line]) {
        eqLines[node.loc.start.line] = 1;
        eqCount++;
        infos.push({
          line: startLine + node.loc.start.line - 1,
          title: '== と === について',
          hint: '== は型を自動で変換して比べるので、思わぬ結果になることがあります。ふつうは ===（反対は !==）を使うのがおすすめです。'
        });
      }
    });
  }
  
  if (ast && !syntaxErr && !/\b(with|eval)\s*\(/.test(masked)) {
    try {
      issues = issues.concat(gengoWebUndefinedIssues(ast, startLine, extraGlobals || []));
    } catch (e) {}
  }
  if (typeof gengoFuncConstraintIssues === 'function') {
    gengoFuncConstraintIssues(js, 'javascript').forEach(function (fi) {
      var ln2 = startLine + fi.line - 1;
      if (!issues.some(function (x) { return x.line === ln2 && x.kind === fi.kind && x.title === fi.title; }))
        issues.push({ line: ln2, level: fi.level, kind: fi.kind, title: fi.title, hint: fi.hint });
    });
  }
  var dwm = /\bdocument\s*\.\s*write\s*\(/.exec(masked);
  if (dwm) {
    issues.push({
      line: lineOf(dwm.index), level: 'warn', kind: 'js', title: 'document.write を使っています',
      hint: 'document.write は、ページの読み込みが終わった後に実行すると画面全体が書き換わって消えてしまいます。文字を出すなら、要素の textContent や innerHTML を書き換える方法がおすすめです。'
    });
  }
  issues.sort(function (a, b) { return a.line - b.line; });
  return { issues: issues, infos: infos };
}

// 同一原因の重複指摘を1件にまとめる（件数の水増し防止）
function gengoWebDedupeIssues(issues) {
  var out = [], seen = {}, fwLine = {}, undefTitle = {}, tagTitle = {};
  // 記号チェックのエラーがある行の「文法エラーです」は同じ原因の可能性が高いので落とす
  var punctErrLine = {};
  issues.forEach(function (x) {
    if (x.kind && x.kind.indexOf('punct-') === 0 && x.level === 'err') punctErrLine[x.line] = 1;
  });
  issues.forEach(function (x) {
    var key = x.line + '|' + x.title;
    if (seen[key]) return;
    if (/全角/.test(x.title)) {
      if (fwLine[x.line]) return;
      fwLine[x.line] = 1;
    }
    if (x.kind === 'syntax' && x.title === '文法エラーです' && punctErrLine[x.line]) return;
    if (x.kind === 'syntax' && /が閉じていません$/.test(x.title) &&
        issues.some(function (y) { return y.line === x.line && y.kind === 'punct-quote-unclosed'; })) return;
    if (/定義されていません$|に代入しています$/.test(x.title)) {
      if (undefTitle[x.title]) return;
      undefTitle[x.title] = 1;
    }
    if (/というタグは見つかりません$/.test(x.title)) {
      if (tagTitle[x.title]) return;
      tagTitle[x.title] = 1;
    }
    seen[key] = 1;
    out.push(x);
  });
  return out;
}

function gengoWebCheck(code) {
  var split = gengoWebSplit(code);
  var issues = [], infos = [];
  if (split.kind === 'html') {
    // id / name は window のプロパティになり、他の script のトップレベル宣言も共有される。
    // 未定義変数チェックで誤って警告しないよう、先に集めて渡す。
    var shared = [];
    var idRe = /\b(?:id|name)\s*=\s*"([^"]*)"|\b(?:id|name)\s*=\s*'([^']*)'/gi, idm;
    var noScript = gengoWebMaskHtmlComments(code)
      .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, function (all) {
        return all.replace(/[^\n]/g, ' ');
      });
    while ((idm = idRe.exec(noScript))) {
      var idv = idm[1] || idm[2] || '';
      if (/^[A-Za-z_$][\w$]*$/.test(idv)) shared.push(idv);
    }
    split.jsBlocks.forEach(function (b) {
      shared = shared.concat(gengoWebTopNames(b.code));
    });
    issues = issues.concat(gengoWebCheckHtml(code, infos));
    split.cssBlocks.forEach(function (b) { issues = issues.concat(gengoWebCheckCss(b.code, b.startLine)); });
    split.jsBlocks.forEach(function (b) {
      var r = gengoWebCheckJs(b.code, b.startLine, shared);
      issues = issues.concat(r.issues); infos = infos.concat(r.infos);
    });
    // onclick="..." の中の未定義の名前も調べる
    if (window.acorn) {
      var starts = gengoWebLineStarts(code);
      var hRe = /\son[a-z]+\s*=\s*"([^"]*)"|\son[a-z]+\s*=\s*'([^']*)'/gi, hm;
      while ((hm = hRe.exec(noScript))) {
        var handlerCode = (hm[1] || hm[2] || '')
          .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
          .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
        if (!handlerCode.trim()) continue;
        var hLine = gengoWebLineAt(starts, hm.index);
        var hAst = null;
        try {
          hAst = window.acorn.parse('function __handler(event) {\n' + handlerCode + '\n}',
            { ecmaVersion: 'latest', sourceType: 'script', locations: true });
        } catch (e) { hAst = null; }
        if (hAst && !/\b(with|eval)\s*\(/.test(handlerCode)) {
          try {
            // 1行目に包みを足した分、行番号を戻す
            issues = issues.concat(gengoWebUndefinedIssues(hAst, hLine - 1, shared.concat(['event'])));
          } catch (e) {}
        }
      }
    }
  } else if (split.kind === 'css') {
    issues = issues.concat(gengoWebCheckCss(code, 1));
  } else {
    var r2 = gengoWebCheckJs(code, 1, []);
    issues = issues.concat(r2.issues); infos = infos.concat(r2.infos);
  }

  if (typeof gengoPunctIssues === 'function') {
    gengoPunctIssues(code, 'web').forEach(function (pi) { issues.push(pi); });
  }
  if (typeof gengoBuiltinShadowIssues === 'function') {
    gengoBuiltinShadowIssues(code, 'web').forEach(function (bi) { issues.push(bi); });
  }
  issues = gengoWebDedupeIssues(issues);
  var seenInfo = {};
  infos = infos.filter(function (inf) {
    var k = inf.line + '|' + inf.title;
    if (seenInfo[k]) return false;
    seenInfo[k] = 1;
    return true;
  });
  issues.sort(function (a, b) { return a.line - b.line; });
  return { issues: issues, infos: infos, kind: split.kind };
}

async function gengoWebRunCheck() {
  var res = gengoWebCheck(editor.value);
  renderIssues(res.issues);
  if (res.infos.length) {
    var html = res.infos.map(function (inf) {
      return '<div class="issue info"><span class="where">ℹ ' + inf.line + '行目：' + esc(inf.title) + '</span><br>' +
        '<span class="hint">💡 ' + esc(inf.hint) + '</span></div>';
    }).join('');
    issuesBox.insertAdjacentHTML('beforeend', html);
  }
  var now = new Date();
  var pad = function (x) { return String(x).padStart(2, '0'); };
  var st = document.getElementById('webCheckStatus');
  if (st) {
    var kindName = res.kind === 'html' ? 'HTML文書' : (res.kind === 'css' ? 'CSS' : 'JavaScript');
    var lineCount = editor.value ? editor.value.split('\n').length : 0;
    st.textContent = '（最終チェック ' + pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds()) +
      '：' + (res.issues.length ? res.issues.length + '件の問題' : '問題なし') + '・種類：' + kindName +
      '・' + lineCount + '行／' + editor.value.length + '文字）';
  }
  return res.issues;
}

// コード中のJavaScriptが全部文法的に正しいか（true / false / 判定不能は null）
function gengoWebJsParses(code) {
  if (!window.acorn) return null;
  var split = gengoWebSplit(code);
  var blocks = split.kind === 'html' ? split.jsBlocks.map(function (b) { return b.code; })
    : split.kind === 'js' ? [code] : [];
  for (var i = 0; i < blocks.length; i++) {
    var ok = false;
    try { window.acorn.parse(blocks[i], { ecmaVersion: 'latest', sourceType: 'script' }); ok = true; } catch (e) {}
    if (!ok) {
      try { window.acorn.parse(blocks[i], { ecmaVersion: 'latest', sourceType: 'module' }); ok = true; } catch (e) {}
    }
    if (!ok) return false;
  }
  return true;
}

function gengoWebFixJsText(text, extraGlobals, lineOffset) {
  var masked = gengoWebMaskJs(text).masked;
  var out = '', count = 0;
  for (var i = 0; i < text.length; i++) {
    var c = text.charAt(i);
    if (masked.charAt(i) === c && gengoWebIsBadFw(c, false)) { out += gengoWebFwToHalf(c); count++; }
    else out += c;
  }
  var log = [];
  try {
    var mf = gengoJsMixupFix(out, extraGlobals, lineOffset);
    if (mf.code !== out) { out = mf.code; log = mf.log; }
  } catch (e) {}
  return { code: out, count: count, log: log };
}
function gengoWebFixCssText(text) {
  var masked = gengoWebMaskCss(text, [], 1);
  var out = '', count = 0;
  for (var i = 0; i < text.length; i++) {
    var c = text.charAt(i);
    if (masked.charAt(i) === c && gengoWebIsBadFw(c, true)) { out += gengoWebFwToHalf(c); count++; }
    else out += c;
  }
  return { code: out, count: count };
}
function gengoWebFixInner(code) {
  var split = gengoWebSplit(code);
  if (split.kind === 'css') {
    var rc = gengoWebFixCssText(code);
    return { code: rc.code, log: rc.count ? ['全角の記号を半角に直しました（' + rc.count + '件）'] : [] };
  }
  if (split.kind === 'js') {
    var rj = gengoWebFixJsText(code);
    var logj = (rj.count ? ['全角の記号を半角に直しました（' + rj.count + '件）'] : []).concat(rj.log || []);
    if (typeof gengoFuncConstraintFix === 'function') {
      var fj = gengoFuncConstraintFix(rj.code, 'javascript');
      if (fj.code !== rj.code) { rj = { code: fj.code, count: rj.count }; logj = logj.concat(fj.log); }
    }
    return { code: rj.code, log: logj };
  }
  
  var count = 0;
  var extraLog = [];
  var out = '';
  // 他の<script>のトップレベル宣言と id 名は共有されるので、
  // 未定義の取り違え判定で誤って直さないよう先に集める（チェック側と同じ扱い）
  var sharedNames = [];
  try {
    var noScript2 = gengoWebMaskHtmlComments(code)
      .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, function (all) {
        return all.replace(/[^\n]/g, ' ');
      });
    var idRe2 = /\b(?:id|name)\s*=\s*"([^"]*)"|\b(?:id|name)\s*=\s*'([^']*)'/gi, idm2;
    while ((idm2 = idRe2.exec(noScript2))) {
      var idv2 = idm2[1] || idm2[2] || '';
      if (/^[A-Za-z_$][\w$]*$/.test(idv2)) sharedNames.push(idv2);
    }
    (split.jsBlocks || []).forEach(function (b) {
      sharedNames = sharedNames.concat(gengoWebTopNames(b.code));
    });
  } catch (e) {}
  var n = code.length, i = 0;
  var lower = code.toLowerCase();
  var CMT_OPEN = '<' + '!--', CMT_CLOSE = '--' + '>';
  while (i < n) {
    if (code.startsWith(CMT_OPEN, i)) {
      var ce = code.indexOf(CMT_CLOSE, i + 4);
      var cstop = ce < 0 ? n : ce + 3;
      out += code.slice(i, cstop); i = cstop; continue;
    }
    var isTagStart = code.charAt(i) === '<' && /[a-zA-Z!/?]/.test(code.charAt(i + 1));
    if (!isTagStart) { out += code.charAt(i); i++; continue; }
    var m = /^<(\/?)([a-zA-Z][a-zA-Z0-9-]*)/.exec(code.slice(i, i + 90));
    var j = i + (m ? m[0].length : 1);
    var quote = null, tagEnd = -1;
    var tagOut = code.slice(i, j);
    while (j < n) {
      var c = code.charAt(j);
      if (quote) {
        tagOut += c;
        if (c === quote) quote = null;
      } else if (c === '"' || c === "'") {
        quote = c; tagOut += c;
      } else if (c === '>') {
        tagOut += c; tagEnd = j; break;
      } else if (gengoWebIsBadFw(c, true)) {
        tagOut += gengoWebFwToHalf(c); count++;
      } else {
        tagOut += c;
      }
      j++;
    }
    if (tagEnd < 0) { out += tagOut; i = n; break; }
    out += tagOut;
    i = tagEnd + 1;
    if (m && !m[1] && (m[2].toLowerCase() === 'script' || m[2].toLowerCase() === 'style')) {
      var tname = m[2].toLowerCase();
      var closeIdx = lower.indexOf('</' + tname, i);
      var contentEnd = closeIdx < 0 ? n : closeIdx;
      var content = code.slice(i, contentEnd);
      var tagAll0 = code.slice(i - tagOut.length, i);
      var tp0 = /type\s*=\s*"([^"]*)"|type\s*=\s*'([^']*)'/i.exec(tagAll0);
      var tv0 = tp0 ? (tp0[1] || tp0[2] || '') : '';
      if (tname === 'style') {
        if (!tv0 || /^text\/css$/i.test(tv0)) {
          var rs = gengoWebFixCssText(content); out += rs.code; count += rs.count;
        } else { out += content; }
      } else if (/\bsrc\s*=\s*["'][^"']+["']/i.test(tagAll0)) {
        out += content;
      } else {
        
        var tagAll = code.slice(i - tagOut.length, i);
        var tp = /type\s*=\s*"([^"]*)"|type\s*=\s*'([^']*)'/i.exec(tagAll);
        var tv = tp ? (tp[1] || tp[2] || '') : '';
        if (!tv || /^(module|text\/javascript|application\/javascript|text\/ecmascript|application\/ecmascript|text\/jscript)$/i.test(tv)) {
          var rj2 = gengoWebFixJsText(content, sharedNames, code.slice(0, i).split('\n').length - 1); count += rj2.count;
          if (rj2.log && rj2.log.length) extraLog = extraLog.concat(rj2.log);
          if (typeof gengoFuncConstraintFix === 'function') {
            var fj2 = gengoFuncConstraintFix(rj2.code, 'javascript');
            if (fj2.code !== rj2.code) { rj2 = { code: fj2.code, count: rj2.count }; extraLog = extraLog.concat(fj2.log); }
          }
          out += rj2.code;
        } else { out += content; }
      }
      i = contentEnd;
    }
  }
  return { code: out, log: (count ? ['全角の記号を半角に直しました（' + count + '件）'] : []).concat(extraLog) };
}
function gengoWebFix(code) {
  var r = gengoWebFixInner(code);
  if (typeof gengoPunctFix === 'function') {
    var pr = gengoPunctFix(r.code, 'web');
    if (pr.code !== r.code) r = { code: pr.code, log: r.log.concat(pr.log) };
  }
  if (typeof gengoBuiltinShadowFix === 'function') {
    var br = gengoBuiltinShadowFix(r.code, 'web');
    if (br.code !== r.code) r = { code: br.code, log: r.log.concat(br.log) };
  }
  // 安全装置：元が正しいJavaScriptなのに訂正で文法エラーになるなら、訂正を取り消す
  if (r.code !== code && gengoWebJsParses(code) === true && gengoWebJsParses(r.code) === false) {
    return { code: code, log: [] };
  }
  return r;
}

var GENGO_WEB_TAG_INFO = {
  html: 'HTML文書の始まりです', head: 'ページの設定を書く部分の始まりです', body: '本文（画面に出る内容）の始まりです',
  title: 'ページの題名です（ブラウザのタブに出ます）', style: 'ここからCSS（見た目の指定）を書きます',
  script: 'ここからJavaScript（動きの指定）を書きます', div: '内容をまとめる箱（div）です',
  span: '文章の一部分をまとめる（span）です', p: '段落（文章のかたまり）です', a: 'リンクです',
  img: '画像を表示します', ul: '箇条書き（順序なし）の始まりです', ol: '番号つき箇条書きの始まりです',
  li: 'リストの項目です', table: '表の始まりです', tr: '表の行です', td: '表のセルです', th: '表の見出しセルです',
  thead: '表の見出し部分の始まりです', tbody: '表の本体部分の始まりです',
  form: 'フォーム（入力欄のまとまり）の始まりです', input: '入力欄やボタンなどの部品です',
  button: 'ボタンです', label: '入力欄の説明ラベルです', select: 'プルダウンの始まりです',
  option: 'プルダウンの選択肢です', textarea: '複数行の入力欄です', br: '改行です', hr: '区切り線です',
  header: 'ページの頭の区画です', footer: 'ページの足の区画です', main: '中心の内容の区画です',
  nav: '案内リンクの区画です', section: '意味のまとまりの区画です', article: '記事の区画です',
  pre: '書いた通りの形で表示する部分です', code: 'プログラムの文字を表示する部分です',
  strong: '太字で強調します', em: '斜体で強調します', small: '小さな文字です',
  canvas: '絵を描く場所（canvas）です', video: '動画を再生する部分です', audio: '音声を再生する部分です',
  iframe: '別のページをはめ込む部分です', figure: '図と説明のまとまりです', dl: '用語リストの始まりです',
  dt: '用語です', dd: '用語の説明です', blockquote: '引用の部分です', fieldset: 'フォームのグループです',
  details: '開閉できる詳細の部分です', summary: '詳細の見出しです', mark: 'ハイライト表示です',
  h1: 'いちばん大きな見出しです', h2: '見出し（h2）です', h3: '見出し（h3）です',
  h4: '見出し（h4）です', h5: '見出し（h5）です', h6: '見出し（h6）です'
};

function gengoWebExplainHtmlLine(trimmed) {
  if (/^<!doctype/i.test(trimmed)) return '文書の種類（HTML5）を宣言しています';
  var closeM = /^<\/([a-zA-Z][a-zA-Z0-9-]*)/.exec(trimmed);
  if (closeM) {
    var cn = closeM[1].toLowerCase();
    if (cn === 'script') return 'JavaScriptを書く部分の終わりです';
    if (cn === 'style') return 'CSSを書く部分の終わりです';
    return '「' + cn + '」の終わりです';
  }
  var openM = /^<([a-zA-Z][a-zA-Z0-9-]*)/.exec(trimmed);
  if (openM) {
    var name = openM[1].toLowerCase();
    if (name === 'meta') {
      if (/charset/i.test(trimmed)) return '文字コード（UTF-8など）の指定です';
      if (/viewport/i.test(trimmed)) return 'スマホ表示の幅の指定です';
      return 'ページの設定（meta）です';
    }
    if (name === 'link') return '外部のファイル（CSSなど）を読み込む指定です';
    if (GENGO_WEB_TAG_INFO[name]) return GENGO_WEB_TAG_INFO[name];
    return '「' + name + '」タグです';
  }
  if (trimmed.charAt(0) === '<') return null;
  return '画面に表示される文字です';
}

function gengoWebExplainCssLine(trimmed) {
  if (trimmed === '}') return 'ルールの終わりです';
  var oneLine = /^([^{]+)\{[^{}]*\}\s*$/.exec(trimmed);
  if (oneLine && trimmed.charAt(0) !== '@') {
    var osel = oneLine[1].trim();
    if (osel.length > 30) osel = osel.slice(0, 30) + '…';
    return '「' + osel + '」の見た目を決めるルールです（この行で完結しています）';
  }
  var decl = /^([a-zA-Z-]+)\s*:\s*([^;]+);?$/.exec(trimmed);
  if (decl && !/^@/.test(trimmed)) {
    var prop = decl[1].toLowerCase();
    var val = decl[2].trim();
    if (val.length > 24) val = val.slice(0, 24) + '…';
    if (GENGO_WEB_CSS_PROPS[prop]) return prop + '（' + GENGO_WEB_CSS_PROPS[prop] + '）を ' + val + ' に設定しています';
    if (prop.indexOf('--') === 0) return 'カスタムプロパティ（変数のようなもの）に値を入れています';
    return null;
  }
  if (/\{\s*$/.test(trimmed)) {
    var sel = trimmed.replace(/\{\s*$/, '').trim();
    if (/^@media/i.test(sel)) return '画面の幅などの条件で、見た目を変えるルールの始まりです';
    if (/^@keyframes/i.test(sel)) return 'アニメーションの動きを決めるルールの始まりです';
    if (/^@font-face/i.test(sel)) return 'フォントを読み込む指定の始まりです';
    if (sel.charAt(0) === '@') return '特殊なルール（' + sel.slice(0, 20) + '）の始まりです';
    if (sel.length > 30) sel = sel.slice(0, 30) + '…';
    return '「' + sel + '」の見た目を決めるルールの始まりです';
  }
  return null;
}

function gengoWebExplainJsLine(trimmed) {
  var m;
  if ((m = /^function\s+([A-Za-z_$][\w$]*)\s*\(/.exec(trimmed))) return '関数「' + m[1] + '」を定義しています';
  if ((m = /^(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(.+)$/.exec(trimmed))) {
    var nm = m[1], rhs = m[2];
    var idm = /getElementById\(\s*['"]([^'"]+)['"]\s*\)/.exec(rhs);
    if (idm) return '画面の要素「' + idm[1] + '」を取ってきて、変数「' + nm + '」に入れています';
    if (/^function\b/.test(rhs) || rhs.indexOf('=>') >= 0) return '変数「' + nm + '」に、関数（処理のかたまり）を入れています';
    if (rhs.charAt(0) === '[') return '変数「' + nm + '」に、配列（データの並び）を入れています';
    if (rhs.charAt(0) === '{') return '変数「' + nm + '」に、オブジェクト（データのまとまり）を入れています';
    if (rhs.charAt(0) === '"' || rhs.charAt(0) === "'" || rhs.charAt(0) === '`') return '変数「' + nm + '」に、文字列を入れています';
    if (/^-?[\d.]/.test(rhs)) return '変数「' + nm + '」に、数値を入れています';
    return '変数「' + nm + '」に、計算や取得の結果を入れています';
  }
  if ((m = /^(?:const|let|var)\s+([A-Za-z_$][\w$]*)/.exec(trimmed))) return '変数「' + m[1] + '」を用意しています（まだ何も入っていません）';
  if ((m = /^else\s+if\s*\(([^)]*)\)/.exec(trimmed))) return 'そうではなく、もし「' + m[1].slice(0, 26) + '」なら、次のブロックを実行します';
  if (/^else\b/.test(trimmed)) return 'そうでない場合は、こちらを実行します';
  if ((m = /^if\s*\(([^)]*)\)/.exec(trimmed))) return 'もし「' + m[1].slice(0, 26) + '」なら、次のブロックを実行します';
  if (/^for\s*\([^)]*\b(of|in)\b/.test(trimmed)) return 'データの要素を1つずつ取り出して、繰り返します';
  if (/^for\s*\(/.test(trimmed)) return '繰り返し（for）です：決めた回数や条件でブロックを繰り返します';
  if (/^while\s*\(/.test(trimmed)) return '条件が成り立つ間、ブロックを繰り返します';
  if (/^do\s*\{/.test(trimmed)) return 'まず1回実行してから、条件を見て繰り返します';
  if (/^switch\s*\(/.test(trimmed)) return '値によって処理を分けます（switch）';
  if (/^case\s+/.test(trimmed)) return 'この値の場合の処理です';
  if (/^default\s*:/.test(trimmed)) return 'どの値にも当てはまらない場合の処理です';
  if ((m = /^return\s+(.+?);?$/.exec(trimmed))) return '「' + m[1].slice(0, 20) + '」を返して、関数を終わります';
  if (/^return\s*;?$/.test(trimmed)) return '値を返さずに、関数を終わります';
  if (/^break\s*;?$/.test(trimmed)) return '繰り返しや switch を途中で抜けます';
  if (/^continue\s*;?$/.test(trimmed)) return '次の繰り返しへ進みます';
  if (/console\.log\s*\(/.test(trimmed)) return 'コンソール（開発者ツールの画面）に、内容を表示します';
  if ((m = /addEventListener\(\s*['"]([^'"]+)['"]/.exec(trimmed))) return '「' + m[1] + '」が起きたときに実行する処理を登録しています';
  if ((m = /getElementById\(\s*['"]([^'"]+)['"]\s*\)/.exec(trimmed))) return '画面の要素「' + m[1] + '」を取ってきています';
  if (/querySelector/.test(trimmed)) return '画面の要素を取ってきています';
  if ((m = /^([A-Za-z_$][\w$.]*)\s*\+=\s*/.exec(trimmed))) return '「' + m[1] + '」に値を加えます';
  if ((m = /^([A-Za-z_$][\w$.]*)\s*=(?!=)\s*/.exec(trimmed))) return '「' + m[1] + '」に値を入れています';
  if ((m = /^([A-Za-z_$][\w$.]*)\s*\(/.exec(trimmed))) return '「' + m[1] + '」を呼び出しています';
  return null;
}

function gengoWebBuildExplained(code) {
  var CMT_OPEN = '<' + '!--', CMT_CLOSE = '--' + '>';
  var lines = code.split('\n').filter(function (l) { return !/^\s*(<\!--|\/\*|\/\/)\s*📖/.test(l); });
  var joined = lines.join('\n');
  var split = gengoWebSplit(joined);
  var kinds = [], skips = [];
  var idx;
  for (idx = 0; idx < lines.length; idx++) { kinds.push(split.kind === 'html' ? 'html' : split.kind); skips.push(false); }
  if (split.kind === 'html') {
    
    var allBlocks = [];
    split.cssBlocks.forEach(function (b) { allBlocks.push({ b: b, kind: 'css' }); });
    split.jsBlocks.forEach(function (b) { allBlocks.push({ b: b, kind: 'js' }); });
    allBlocks.forEach(function (rec) {
      var blines = rec.b.code.split('\n');
      for (var k = 0; k < blines.length; k++) {
        var li = rec.b.startLine - 1 + k;
        if (li < 0 || li >= lines.length) continue;
        var lt = lines[li];
        if (k === 0 && /<(style|script)\b/i.test(lt)) continue;       
        if (/<\/(style|script)\s*>/i.test(lt)) continue;              
        kinds[li] = rec.kind;
      }
    });
    
    var inCmt = false;
    for (idx = 0; idx < lines.length; idx++) {
      if (kinds[idx] !== 'html') continue;
      if (inCmt) {
        skips[idx] = true;
        if (lines[idx].indexOf(CMT_CLOSE) >= 0) inCmt = false;
        continue;
      }
      var op = lines[idx].indexOf(CMT_OPEN);
      if (op >= 0 && lines[idx].indexOf(CMT_CLOSE, op) < 0) inCmt = true;
    }
  }
  
  function markMaskedSkips(text, kindName, blockStartLine) {
    var masked = kindName === 'css' ? gengoWebMaskCss(text, [], 1) : gengoWebMaskJs(text).masked;
    var ml = masked.split('\n'), ol = text.split('\n');
    for (var k = 0; k < ml.length; k++) {
      var li = blockStartLine - 1 + k;
      if (li < 0 || li >= lines.length) continue;
      if (ol[k].trim() && !ml[k].trim()) skips[li] = true;
    }
  }
  if (split.kind === 'css') markMaskedSkips(joined, 'css', 1);
  else if (split.kind === 'js') markMaskedSkips(joined, 'js', 1);
  else {
    split.cssBlocks.forEach(function (b) { markMaskedSkips(b.code, 'css', b.startLine); });
    split.jsBlocks.forEach(function (b) { markMaskedSkips(b.code, 'js', b.startLine); });
  }
  var out = [];
  for (idx = 0; idx < lines.length; idx++) {
    var line = lines[idx], trimmed = line.trim();
    if (!trimmed || skips[idx]) { out.push(line); continue; }
    var text = null;
    try {
      if (kinds[idx] === 'css') text = gengoWebExplainCssLine(trimmed);
      else if (kinds[idx] === 'js') text = gengoWebExplainJsLine(trimmed);
      else text = gengoWebExplainHtmlLine(trimmed);
    } catch (e) { text = null; }
    if (text) {
      var indent = (line.match(/^\s*/) || [''])[0];
      if (kinds[idx] === 'css') out.push(indent + '/* 📖 ' + text + ' */');
      else if (kinds[idx] === 'js') out.push(indent + '// 📖 ' + text);
      else out.push(indent + CMT_OPEN + ' 📖 ' + text + ' ' + CMT_CLOSE);
    }
    out.push(line);
  }
  return out.join('\n');
}

function gengoWebFormat(code) {
  var lines = code.split('\n');
  var split = gengoWebSplit(code);
  var kinds = [], skips = [], maskedByLine = [];
  var idx;
  for (idx = 0; idx < lines.length; idx++) {
    kinds.push(split.kind === 'html' ? 'html' : split.kind);
    skips.push(false); maskedByLine.push(null);
  }
  if (split.kind === 'html') {
    var allBlocks = [];
    split.cssBlocks.forEach(function (b) { allBlocks.push({ b: b, kind: 'css' }); });
    split.jsBlocks.forEach(function (b) { allBlocks.push({ b: b, kind: 'js' }); });
    allBlocks.forEach(function (rec) {
      var blines = rec.b.code.split('\n');
      for (var k = 0; k < blines.length; k++) {
        var li = rec.b.startLine - 1 + k;
        if (li < 0 || li >= lines.length) continue;
        var lt = lines[li];
        if (k === 0 && /<(style|script)\b/i.test(lt)) continue;
        if (/<\/(style|script)\s*>/i.test(lt)) continue;
        kinds[li] = rec.kind;
      }
    });
    var inCmt = false;
    for (idx = 0; idx < lines.length; idx++) {
      if (kinds[idx] !== 'html') continue;
      if (inCmt) {
        skips[idx] = true;
        if (lines[idx].indexOf('--' + '>') >= 0) inCmt = false;
        continue;
      }
      var op = lines[idx].indexOf('<' + '!--');
      if (op >= 0 && lines[idx].indexOf('--' + '>', op) < 0) inCmt = true;
    }
  }
  function fillMasked(text, kindName, blockStartLine) {
    var masked = kindName === 'css' ? gengoWebMaskCss(text, [], 1) : gengoWebMaskJs(text).masked;
    var ml = masked.split('\n'), ol = text.split('\n');
    for (var k = 0; k < ml.length; k++) {
      var li = blockStartLine - 1 + k;
      if (li < 0 || li >= lines.length) continue;
      maskedByLine[li] = ml[k];
      if (ol[k].trim() && !ml[k].trim()) skips[li] = true;
    }
  }
  if (split.kind === 'css') fillMasked(code, 'css', 1);
  else if (split.kind === 'js') fillMasked(code, 'js', 1);
  else {
    split.cssBlocks.forEach(function (b) { fillMasked(b.code, 'css', b.startLine); });
    split.jsBlocks.forEach(function (b) { fillMasked(b.code, 'js', b.startLine); });
  }
  function countChar(s, ch) { var c = 0; for (var q = 0; q < s.length; q++) if (s.charAt(q) === ch) c++; return c; }
  var out = [];
  var htmlDepth = 0, bracketDepth = 0, prevKind = null, inPre = false, blockBase = 0;
  for (idx = 0; idx < lines.length; idx++) {
    var line = lines[idx], kind = kinds[idx];
    if ((kind === 'js' || kind === 'css') && prevKind !== kind) { bracketDepth = 0; blockBase = htmlDepth; }
    prevKind = kind;
    if (!line.trim()) { out.push(line); continue; }
    if (kind === 'html') {
      if (inPre) {
        out.push(line);
        if (/<\/(pre|textarea)\s*>/i.test(line)) inPre = false;
        continue;
      }
      if (skips[idx]) { out.push(line); continue; }
      var tags = line.match(/<\/?[a-zA-Z][a-zA-Z0-9-]*(?:\s[^>]*)?\/?>/g) || [];
      var opens = 0, closes = 0, startsClose = false, first = true;
      tags.forEach(function (tg) {
        var isClose = tg.charAt(1) === '/';
        var nm = (/^<\/?([a-zA-Z][a-zA-Z0-9-]*)/.exec(tg) || [])[1];
        nm = nm ? nm.toLowerCase() : '';
        var selfClose = /\/\s*>$/.test(tg);
        if (first) { startsClose = isClose; first = false; }
        if (isClose) closes++;
        else if (!selfClose && !GENGO_WEB_VOID_TAGS[nm]) opens++;
      });
      var hIndent = Math.max(0, htmlDepth - (startsClose ? 1 : 0));
      out.push('  '.repeat(hIndent) + line.replace(/^\s+/, ''));
      htmlDepth = Math.max(0, htmlDepth + opens - closes);
      if (/<(pre|textarea)\b[^>]*>/i.test(line) && !/<\/(pre|textarea)\s*>/i.test(line)) inPre = true;
      continue;
    }
    
    var ml = maskedByLine[idx] != null ? maskedByLine[idx] : line;
    if (skips[idx]) { out.push(line); continue; }
    
    var p = 0;
    while (p < line.length && (line.charAt(p) === ' ' || line.charAt(p) === '\t')) p++;
    var beginsMasked = p < line.length && p < ml.length && ml.charAt(p) === ' ' && line.charAt(p) !== ' ';
    var openSet = kind === 'js' ? '{[(' : '{';
    var closeSet = kind === 'js' ? '}])' : '}';
    var mlt = ml.replace(/^\s+/, '');
    var dedent = mlt && closeSet.indexOf(mlt.charAt(0)) >= 0 ? 1 : 0;
    if (beginsMasked) out.push(line);
    else out.push('  '.repeat(Math.max(0, blockBase + bracketDepth - dedent)) + line.replace(/^\s+/, ''));
    for (var ci = 0; ci < openSet.length; ci++) bracketDepth += countChar(ml, openSet.charAt(ci));
    for (var cj = 0; cj < closeSet.length; cj++) bracketDepth -= countChar(ml, closeSet.charAt(cj));
    if (bracketDepth < 0) bracketDepth = 0;
  }
  return out.join('\n');
}

function gengoWebSpaceCssText(css) {
  var masked = gengoWebMaskCss(css, [], 1);
  var n = css.length, out = '';
  var brace = 0, paren = 0, bracket = 0;
  var chunkStart = 0;      
  var needColon = false;   
  function isWs(ch) { return ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r'; }
  function lastOut() { return out.charAt(out.length - 1); }
  

  function colonIsDecl(pos) {
    var d = 0;
    for (var j = pos + 1; j < n; j++) {
      var c = masked.charAt(j);
      if (c === '(') d++;
      else if (c === ')') d = Math.max(0, d - 1);
      else if (d === 0) {
        if (c === '{') return false;
        if (c === ';' || c === '}') return true;
      }
    }
    return true;
  }
  for (var i = 0; i < n; i++) {
    var mc = masked.charAt(i), oc = css.charAt(i);
    if (paren === 0 && bracket === 0) {
      if (mc === '{') {
        if (out && !isWs(lastOut()) && lastOut() !== '{') out += ' ';
        out += oc; brace++;
        if (i + 1 < n && !isWs(masked.charAt(i + 1)) && masked.charAt(i + 1) !== '}') out += ' ';
        chunkStart = i + 1; needColon = brace >= 1;
        continue;
      }
      if (mc === '}') {
        if (out && !isWs(lastOut()) && lastOut() !== '{') out += ' ';
        out += oc; if (brace > 0) brace--;
        chunkStart = i + 1; needColon = brace >= 1;
        continue;
      }
      if (mc === ';') {
        out += oc;
        if (i + 1 < n && !isWs(masked.charAt(i + 1)) && masked.charAt(i + 1) !== '}') out += ' ';
        chunkStart = i + 1; needColon = brace >= 1;
        continue;
      }
      if (mc === ':' && needColon && brace >= 1 && colonIsDecl(i)) {
        out = out.replace(/[ \t]+$/, '');
        out += oc;
        if (i + 1 < n && !isWs(masked.charAt(i + 1))) out += ' ';
        needColon = false;
        continue;
      }
      if (mc === ',') {
        out += oc;
        if (i + 1 < n && !isWs(masked.charAt(i + 1))) out += ' ';
        continue;
      }
      if (brace === 0 && (mc === '>' || mc === '+' || mc === '~')) {
        if (out && !isWs(lastOut())) out += ' ';
        out += oc;
        if (i + 1 < n && !isWs(masked.charAt(i + 1))) out += ' ';
        continue;
      }
    }
    if (mc === '(') paren++;
    else if (mc === ')') paren = Math.max(0, paren - 1);
    else if (mc === '[') bracket++;
    else if (mc === ']') bracket = Math.max(0, bracket - 1);
    out += oc;
  }
  return out;
}

// JavaScript の空白整形（自動訂正・整形で使う）。
// 文字列・テンプレート文字列・正規表現・コメントは中身を一切変えず、
// === !== => ?. ?? ** ... などの複合演算子を1つの記号として扱う。
// 改行を含む空白はそのまま残す（自動セミコロン挿入の意味を変えないため）。
function gengoWebJsTokens(text) {
  var toks = [], i = 0, n = text.length, gap = '';
  function prevTok() { return toks.length ? toks[toks.length - 1] : null; }
  function regexAllowed() {
    var pv = prevTok();
    if (!pv) return true;
    if (pv.t === 'op') return !(pv.s === '++' || pv.s === '--');
    if (pv.t === 'punct') return pv.s !== ')' && pv.s !== ']';
    if (pv.t === 'word') return /^(return|typeof|case|delete|void|in|of|instanceof|new|yield|await|else|do|throw)$/.test(pv.s);
    return false;
  }
  function scanString(q) {
    var j = i + 1;
    while (j < n) {
      var c = text.charAt(j);
      if (c === '\\') { j += 2; continue; }
      if (c === q) return j + 1;
      if (c === '\n') return j;
      j++;
    }
    return n;
  }
  function scanTemplate() {
    // ` ... ${ ... } ... ` 全体を1トークンとして読む（中身は書き換えない）
    var j = i + 1, depth = 0;
    while (j < n) {
      var c = text.charAt(j), c2 = text.substr(j, 2);
      if (depth === 0) {
        if (c === '\\') { j += 2; continue; }
        if (c === '`') return j + 1;
        if (c2 === '${') { depth = 1; j += 2; continue; }
        j++; continue;
      }
      // ${ } の中
      if (c2 === '//') { var e1 = text.indexOf('\n', j); j = e1 < 0 ? n : e1; continue; }
      if (c2 === '/*') { var e2 = text.indexOf('*/', j + 2); j = e2 < 0 ? n : e2 + 2; continue; }
      if (c === "'" || c === '"') {
        var save = i; i = j; j = scanString(c); i = save; continue;
      }
      if (c === '`') {
        var save2 = i; i = j; j = scanTemplate(); i = save2; continue;
      }
      if (c === '{') depth++;
      else if (c === '}') depth--;
      j++;
    }
    return n;
  }
  function scanRegex() {
    var j = i + 1, inClass = false;
    while (j < n) {
      var c = text.charAt(j);
      if (c === '\n') return -1;
      if (c === '\\') { j += 2; continue; }
      if (c === '[') inClass = true;
      else if (c === ']') inClass = false;
      else if (c === '/' && !inClass) {
        j++;
        while (j < n && /[a-z]/i.test(text.charAt(j))) j++;
        return j;
      }
      j++;
    }
    return -1;
  }
  var OPS = ['>>>=', '**=', '&&=', '||=', '??=', '<<=', '>>=', '===', '!==', '>>>', '...',
    '**', '==', '!=', '>=', '<=', '&&', '||', '??', '?.', '=>', '++', '--',
    '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<', '>>'];
  while (i < n) {
    var c = text.charAt(i);
    if (/\s/.test(c)) { gap += c; i++; continue; }
    var start = i, type = null, end = -1;
    var two = text.substr(i, 2);
    if (two === '//' || text.substr(i, 4) === '<' + '!--' || (i === 0 && two === '#!')) {
      var le = text.indexOf('\n', i);
      end = le < 0 ? n : le; type = 'com';
    } else if (two === '/*') {
      var be = text.indexOf('*/', i + 2);
      end = be < 0 ? n : be + 2; type = 'com';
    } else if (c === "'" || c === '"') {
      end = scanString(c); type = 'str';
    } else if (c === '`') {
      end = scanTemplate(); type = 'tpl';
    } else if (c === '/' && regexAllowed()) {
      end = scanRegex();
      if (end > 0) type = 'regex'; else end = -1;
    }
    if (type) {
      toks.push({ t: type, s: text.slice(start, end), gap: gap });
      i = end; gap = ''; continue;
    }
    var rest = text.slice(i);
    var mNum = /^(?:0[xX][0-9a-fA-F_]+n?|0[bB][01_]+n?|0[oO][0-7_]+n?|(?:\d[\d_]*)?\.\d[\d_]*(?:[eE][+-]?\d+)?|\d[\d_]*(?:\.(?!\.)[\d_]*)?(?:[eE][+-]?\d+)?n?)/.exec(rest);
    if (mNum && /[0-9]/.test(c) || (mNum && c === '.' && /[0-9]/.test(text.charAt(i + 1)))) {
      toks.push({ t: 'num', s: mNum[0], gap: gap });
      i += mNum[0].length; gap = ''; continue;
    }
    var mWord = /^(?:#[A-Za-z_$][\w$]*|(?:[A-Za-z_$]|[^\x00-\x7F])(?:[A-Za-z0-9_$]|[^\x00-\x7F])*)/.exec(rest);
    if (mWord && (/[A-Za-z_$#]/.test(c) || c.charCodeAt(0) > 127)) {
      toks.push({ t: 'word', s: mWord[0], gap: gap });
      i += mWord[0].length; gap = ''; continue;
    }
    var op = null;
    for (var k = 0; k < OPS.length; k++) {
      if (rest.substr(0, OPS[k].length) === OPS[k]) {
        if (OPS[k] === '?.' && /[0-9]/.test(text.charAt(i + 2))) continue; // a?.5:b は三項演算子
        op = OPS[k]; break;
      }
    }
    if (op) {
      toks.push({ t: 'op', s: op, gap: gap });
      i += op.length; gap = ''; continue;
    }
    if ('=<>+-*/%&|^!~?'.indexOf(c) >= 0) {
      toks.push({ t: 'op', s: c, gap: gap });
      i++; gap = ''; continue;
    }
    toks.push({ t: 'punct', s: c, gap: gap });
    i++; gap = '';
  }
  return { toks: toks, tail: gap };
}

function gengoWebSpaceJsText(text) {
  var scanned = gengoWebJsTokens(String(text));
  var toks = scanned.toks;
  // Object.create(null) にしないと toString / constructor などがキーワード扱いになる
  var KW_PAREN = Object.assign(Object.create(null),
    { 'if': 1, 'for': 1, 'while': 1, 'switch': 1, 'catch': 1, 'with': 1, 'const': 1, 'let': 1, 'var': 1 });
  var KW_VALUE = Object.assign(Object.create(null),
    { 'return': 1, 'typeof': 1, 'delete': 1, 'void': 1, 'await': 1, 'yield': 1,
      'throw': 1, 'case': 1, 'new': 1, 'in': 1, 'of': 1, 'instanceof': 1, 'else': 1, 'do': 1 });
  function isValue(tok) {
    return tok && (tok.t === 'word' || tok.t === 'num' || tok.t === 'str' ||
      tok.t === 'tpl' || tok.t === 'regex' || tok.s === ')' || tok.s === ']');
  }
  // 各演算子が単項（前置）かどうかを決める
  toks.forEach(function (tok, idx) {
    var pv = idx > 0 ? toks[idx - 1] : null;
    tok.unary = false; tok.postfix = false;
    if (tok.t !== 'op') return;
    if (tok.s === '++' || tok.s === '--') {
      if (isValue(pv) && tok.gap.indexOf('\n') < 0 && !(pv.t === 'word' && KW_VALUE[pv.s])) tok.postfix = true;
      else tok.unary = true;
      return;
    }
    if ('!~+-'.indexOf(tok.s) >= 0 && tok.s.length === 1) {
      tok.unary = !pv || (pv.t === 'op' && !pv.postfix) ||
        (pv.t === 'punct' && '([{,;:?'.indexOf(pv.s) >= 0) ||
        (pv.t === 'word' && !!KW_VALUE[pv.s]);
    }
    if (tok.s === '...') tok.unary = true;
  });
  var out = '';
  var bracketDepth = 0, ternaryDepths = [];
  toks.forEach(function (tok, idx) {
    var depthBefore = bracketDepth;
    if ('([{'.indexOf(tok.s) >= 0 && tok.t === 'punct') bracketDepth++;
    else if (')]}'.indexOf(tok.s) >= 0 && tok.t === 'punct') bracketDepth = Math.max(0, bracketDepth - 1);
    if (idx === 0) { out += tok.gap.replace(/[^\n]/g, function (ch) { return ch; }); out += tok.s; return; }
    var pv = toks[idx - 1];
    var next = toks[idx + 1] || null;
    if (tok.gap.indexOf('\n') >= 0) { out += tok.gap + tok.s; return; } // 改行は意味を持つので残す
    var space = null; // null = 元の空白の有無を残す
    // くっつけると別の記号になってしまう組み合わせは必ず空ける
    if ((pv.s.slice(-1) === '+' && tok.s.charAt(0) === '+') ||
        (pv.s.slice(-1) === '-' && tok.s.charAt(0) === '-') ||
        (pv.s.slice(-1) === '/' && (tok.s.charAt(0) === '/' || tok.s.charAt(0) === '*'))) {
      space = true;
    } else if (tok.t === 'com' || pv.t === 'com') {
      space = true;
    } else if (tok.s === ')' || tok.s === ']' || tok.s === ',' || tok.s === ';') {
      space = false;
    } else if (tok.s === '.') {
      // 1 .toString() の空白を消すと壊れる。1..toString() はそのまま。
      space = (pv.t === 'num' && !/\.$/.test(pv.s) && !(next && next.s === '.'));
    } else if (tok.s === '?.') {
      space = false;
    } else if (pv.s === '.' || pv.s === '?.') {
      space = false;
    } else if (pv.s === '(' || pv.s === '[') {
      space = false;
    } else if (tok.s === '(' || tok.s === '[') {
      if (pv.t === 'word') space = !!(KW_PAREN[pv.s] || KW_VALUE[pv.s] || pv.s === 'function');
      else if (pv.t === 'op') space = !pv.unary;
      else if (pv.s === ')' || pv.s === ']' || pv.s === '}' || pv.t === 'str' || pv.t === 'tpl' || pv.t === 'regex' || pv.t === 'num') space = false;
      else space = true; // , ; : ? { の後
    } else if (tok.s === '{') {
      space = !(pv.s === '(' || pv.s === '[' || pv.s === '{' || (pv.t === 'op' && pv.unary));
    } else if (tok.s === '}') {
      space = pv.s !== '{';
    } else if (pv.s === '{') {
      space = tok.s !== '}';
    } else if (pv.s === ',' || pv.s === ';' || pv.s === ':') {
      space = true;
    } else if (tok.s === ':') {
      // 三項演算子の : だけ前にも空白。オブジェクト／ラベル／case の : は元のまま
      if (ternaryDepths.length && ternaryDepths[ternaryDepths.length - 1] === depthBefore) {
        ternaryDepths.pop(); space = true;
      } else space = null;
    } else if (tok.t === 'op' && (tok.s === '++' || tok.s === '--')) {
      space = !tok.postfix && pv.t !== 'op' && '([{,;:?'.indexOf(pv.s) < 0;
    } else if (pv.t === 'op' && (pv.s === '++' || pv.s === '--')) {
      space = pv.postfix ? !(tok.s === '(' || tok.s === '[') : false;
    } else if (tok.s === '*' && pv.t === 'word' && (pv.s === 'function' || pv.s === 'yield')) {
      space = null; // function* / yield* は元のまま
    } else if (pv.s === '*' && pv.t === 'op' && next && tok.t === 'word' &&
               idx >= 2 && (toks[idx - 2].s === 'function' || toks[idx - 2].s === 'yield')) {
      space = true;
    } else if (tok.t === 'op') {
      if (tok.unary) {
        space = pv.t === 'word' || pv.t === 'num' || pv.s === ')' || pv.s === ']' ||
          (pv.t === 'op' && !pv.unary);
      } else {
        space = !(pv.s === '(' || pv.s === '[' || pv.s === '{' || pv.s === ',' || pv.s === ';');
      }
    } else if (pv.t === 'op') {
      space = !pv.unary;
    } else if (pv.t === 'word' && KW_VALUE[pv.s]) {
      space = true;
    } else if (isValue(pv) && isValue(tok)) {
      space = true;
    } else if (pv.s === ')' || pv.s === ']' || pv.s === '}') {
      space = !(tok.s === '(' || tok.s === '[');
    }
    if (space === null) space = tok.gap.length > 0;
    out += (space ? ' ' : '') + tok.s;
    if (tok.t === 'op' && tok.s === '?') ternaryDepths.push(depthBefore);
  });
  out += scanned.tail;
  return out;
}

function gengoWebCorrect(code) {
  var split = gengoWebSplit(code);
  var spaced = code;
  if (split.kind === 'css') {
    spaced = gengoWebSpaceCssText(code);
  } else if (split.kind === 'js') {
    spaced = gengoWebSpaceJsText(code);
  } else {
    var all = [];
    split.cssBlocks.forEach(function (b) { all.push({ code: b.code, kind: 'css' }); });
    split.jsBlocks.forEach(function (b) { all.push({ code: b.code, kind: 'js' }); });
    var result = '', cursor = 0;
    while (all.length) {
      var bestIdx = -1, bestPos = Infinity;
      for (var i = 0; i < all.length; i++) {
        var p = spaced.indexOf(all[i].code, cursor);
        if (p >= 0 && p < bestPos) { bestPos = p; bestIdx = i; }
      }
      if (bestIdx < 0) break;
      var rec = all.splice(bestIdx, 1)[0];
      result += spaced.slice(cursor, bestPos);
      result += (rec.kind === 'css') ? gengoWebSpaceCssText(rec.code) : gengoWebSpaceJsText(rec.code);
      cursor = bestPos + rec.code.length;
    }
    result += spaced.slice(cursor);
    spaced = result;
  }
  var formatted = gengoWebFormat(spaced);
  // 安全装置：元が正しいJavaScriptなのに整形で文法エラーになるなら、元のまま返す
  if (formatted !== code && gengoWebJsParses(code) === true && gengoWebJsParses(formatted) === false) {
    return code;
  }
  return formatted;
}

var GENGO_WEB_SAMPLES = [
  { name: 'ボタンカウンター', code:
'<!DOCTYPE html>\n<html lang="ja">\n<head>\n<meta charset="utf-8">\n<title>ボタンカウンター</title>\n<style>\nbody { font-family: sans-serif; text-align: center; margin-top: 40px; }\n#num { font-size: 48px; font-weight: bold; color: #2e7d32; }\nbutton { font-size: 20px; padding: 10px 24px; }\n</style>\n</head>\n<body>\n<h1>ボタンカウンター</h1>\n<p id="num">0</p>\n<button id="btn" type="button">おしてね</button>\n<script>\nvar count = 0;\nvar num = document.getElementById(\'num\');\nvar btn = document.getElementById(\'btn\');\nbtn.addEventListener(\'click\', function () {\n  count = count + 1;\n  num.textContent = count;\n});\n</' + 'script>\n</body>\n</html>\n' },
  { name: 'デジタル時計', code:
'<!DOCTYPE html>\n<html lang="ja">\n<head>\n<meta charset="utf-8">\n<title>デジタル時計</title>\n<style>\nbody { font-family: sans-serif; text-align: center; margin-top: 60px; background-color: #263238; }\n#clock { font-size: 56px; color: #ffffff; letter-spacing: 2px; }\np { color: #b0bec5; }\n</style>\n</head>\n<body>\n<p>いまの時刻</p>\n<div id="clock">--:--:--</div>\n<script>\nfunction showTime() {\n  var now = new Date();\n  var h = String(now.getHours()).padStart(2, \'0\');\n  var m = String(now.getMinutes()).padStart(2, \'0\');\n  var s = String(now.getSeconds()).padStart(2, \'0\');\n  document.getElementById(\'clock\').textContent = h + \':\' + m + \':\' + s;\n}\nshowTime();\nsetInterval(showTime, 1000);\n</' + 'script>\n</body>\n</html>\n' },
  { name: '色変えページ', code:
'<!DOCTYPE html>\n<html lang="ja">\n<head>\n<meta charset="utf-8">\n<title>色変えページ</title>\n<style>\nbody { font-family: sans-serif; text-align: center; margin-top: 40px; }\nbutton { font-size: 16px; padding: 8px 18px; margin: 4px; }\n#msg { font-size: 20px; }\n</style>\n</head>\n<body>\n<h1>背景の色を変えてみよう</h1>\n<p id="msg">ボタンを押すと背景の色が変わります</p>\n<button type="button" data-color="#ffe0b2">オレンジ</button>\n<button type="button" data-color="#c8e6c9">みどり</button>\n<button type="button" data-color="#bbdefb">あお</button>\n<script>\nvar buttons = document.querySelectorAll(\'button\');\nbuttons.forEach(function (b) {\n  b.addEventListener(\'click\', function () {\n    document.body.style.backgroundColor = b.getAttribute(\'data-color\');\n  });\n});\n</' + 'script>\n</body>\n</html>\n' },
  { name: 'HTMLのひな形', code:
'<!DOCTYPE html>\n<html lang="ja">\n<head>\n<meta charset="utf-8">\n<title>ページの題名</title>\n<style>\nbody { font-family: sans-serif; margin: 20px; }\nh1 { color: #2e7d32; }\n</style>\n</head>\n<body>\n<h1>見出し</h1>\n<p>ここに文章を書きます。</p>\n<script>\n// ここにJavaScriptを書きます\nconsole.log(\'はじめましょう\');\n</' + 'script>\n</body>\n</html>\n' },
  { name: 'おみくじ', code:
'<!DOCTYPE html>\n<html lang="ja">\n<head>\n<meta charset="utf-8">\n<title>おみくじ</title>\n<style>\nbody { font-family: sans-serif; text-align: center; margin-top: 40px; }\n#result { font-size: 40px; font-weight: bold; color: #c62828; }\nbutton { font-size: 18px; padding: 10px 24px; }\n</style>\n</head>\n<body>\n<h1>おみくじ</h1>\n<p id="result">？</p>\n<button id="btn" type="button">ひく</button>\n<script>\nvar results = [\'大吉\', \'中吉\', \'小吉\', \'吉\', \'末吉\', \'凶\'];\nvar result = document.getElementById(\'result\');\nvar btn = document.getElementById(\'btn\');\nbtn.addEventListener(\'click\', function () {\n  var n = Math.floor(Math.random() * results.length);\n  result.textContent = results[n];\n});\n</' + 'script>\n</body>\n</html>\n' },
  { name: 'メモリスト', code:
'<!DOCTYPE html>\n<html lang="ja">\n<head>\n<meta charset="utf-8">\n<title>メモリスト</title>\n<style>\nbody { font-family: sans-serif; margin: 20px; }\nli { margin: 4px 0; }\n</style>\n</head>\n<body>\n<h1>メモリスト</h1>\n<input id="memo" type="text" placeholder="メモを書いてください">\n<button id="add" type="button">追加</button>\n<ul id="list"></ul>\n<script>\nvar memo = document.getElementById(\'memo\');\nvar add = document.getElementById(\'add\');\nvar list = document.getElementById(\'list\');\nadd.addEventListener(\'click\', function () {\n  var text = memo.value.trim();\n  if (text === \'\') { return; }\n  var li = document.createElement(\'li\');\n  li.textContent = text;\n  list.appendChild(li);\n  memo.value = \'\';\n});\n</' + 'script>\n</body>\n</html>\n' },
  { name: '動くボタン', code:
'<!DOCTYPE html>\n<html lang="ja">\n<head>\n<meta charset="utf-8">\n<title>動くボタン</title>\n<style>\nbody { font-family: sans-serif; text-align: center; margin-top: 40px; }\nbutton { font-size: 18px; padding: 12px 28px; transition: transform 0.2s; }\nbutton:hover { transform: scale(1.15); }\n#box { width: 60px; height: 60px; margin: 30px auto; background-color: #ef5350; animation: spin 3s linear infinite; }\n@keyframes spin {\n  from { transform: rotate(0deg); }\n  to { transform: rotate(360deg); }\n}\n</style>\n</head>\n<body>\n<h1>動くページ</h1>\n<div id="box"></div>\n<button type="button">マウスを乗せると大きくなります</button>\n</body>\n</html>\n' }
];

(function () {
  
  var THEMES = [
    { name: 'みどり', main: '#2e7d32', sub: '#e8f5e9', bg: '#ffffff', text: '#263238' }
  ];
  
  function page(title, css, body, js) {
    return '<!DOCTYPE html>\n<html lang="ja">\n<head>\n<meta charset="utf-8">\n' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
      '<title>' + title + '</title>\n<style>\n' + css + '\n</style>\n</head>\n<body>\n' +
      body + (js ? '\n<script>\n' + js + '\n<' + '/script>' : '') + '\n</body>\n</html>\n';
  }
  
  function base(t) {
    return 'body { font-family: sans-serif; margin: 20px; background: ' + t.bg + '; color: ' + t.text + '; }\n' +
      'h1 { color: ' + t.main + '; }\n' +
      'button { background: ' + t.main + '; color: #ffffff; border: none; border-radius: 8px; padding: 10px 20px; font-size: 16px; cursor: pointer; }\n' +
      'button:hover { opacity: 0.85; }\n' +
      'input, select, textarea { font-size: 16px; padding: 8px; border: 1.5px solid #b0bec5; border-radius: 8px; box-sizing: border-box; }\n' +
      '.card { background: ' + t.sub + '; border-radius: 12px; padding: 16px; margin: 12px 0; }\n';
  }
  var out = [];
  function add(cat, name, code) { out.push({ name: name, cat: cat, code: code }); }
  
  function sample(cat, name, make) {
    add(cat, name, make(THEMES[0], name));
  }
  
  var DATA_SETS = [
    { title: 'くだものの人気', unit: '票', items: [['りんご', 42], ['みかん', 35], ['ぶどう', 28], ['もも', 22], ['なし', 15]] },
    { title: '教科のテスト平均点', unit: '点', items: [['国語', 72], ['算数', 68], ['理科', 75], ['社会', 70], ['英語', 64]] },
    { title: '1週間の最高気温', unit: '℃', items: [['月', 24], ['火', 26], ['水', 23], ['木', 27], ['金', 29], ['土', 28], ['日', 25]] },
    { title: '部活動の人数', unit: '人', items: [['サッカー', 28], ['野球', 24], ['吹奏楽', 31], ['美術', 14], ['パソコン', 18]] },
    { title: 'おこづかいの使い道', unit: '円', items: [['お菓子', 1200], ['本', 900], ['ゲーム', 1500], ['文具', 600], ['貯金', 2000]] },
    { title: '動物園の人気動物', unit: '票', items: [['パンダ', 88], ['ライオン', 64], ['ペンギン', 73], ['キリン', 51], ['カピバラ', 69]] },
    { title: '1日のすごし方', unit: '時間', items: [['睡眠', 8], ['学校・仕事', 8], ['食事', 2], ['趣味', 3], ['その他', 3]] },
    { title: '野菜の収穫量', unit: 'kg', items: [['トマト', 46], ['きゅうり', 58], ['なす', 33], ['ピーマン', 21], ['かぼちゃ', 27]] }
  ];
  var CHART_COLORS = ['#ef5350', '#42a5f5', '#66bb6a', '#ffa726', '#ab47bc', '#26a69a', '#ec407a'];

  
  var LAYOUT = '🧱 レイアウト';
  sample(LAYOUT, 'カードを横に並べる', function (t, name) {
    var cards = ['りんご', 'みかん', 'ぶどう'].map(function (f) {
      return '<div class="card" style="flex:1;min-width:160px"><h2>' + f + '</h2><p>' + f + 'の説明文です。カードの中に文章を入れます。</p><button type="button">くわしく</button></div>';
    }).join('\n');
    return page(name, base(t) + '.wrap { display: flex; gap: 12px; flex-wrap: wrap; }',
      '<h1>カードレイアウト</h1>\n<div class="wrap">\n' + cards + '\n</div>');
  });
  [3].forEach(function (cols) {
    sample(LAYOUT, 'グリッドギャラリー' + cols + '列', function (t, name) {
      var cells = '';
      for (var i = 1; i <= cols * 3; i++) {
        cells += '<div style="background:' + CHART_COLORS[i % CHART_COLORS.length] + ';color:#fff;border-radius:10px;padding:26px 0;text-align:center;font-size:20px">' + i + '</div>';
      }
      return page(name, base(t) + '.grid { display: grid; grid-template-columns: repeat(' + cols + ', 1fr); gap: 10px; }',
        '<h1>ギャラリー（' + cols + '列）</h1>\n<div class="grid">' + cells + '</div>');
    });
  });
  sample(LAYOUT, 'サイドバー付きページ', function (t, name) {
    return page(name, base(t) +
      '.layout { display: flex; gap: 16px; } aside { width: 180px; background: ' + t.sub + '; border-radius: 12px; padding: 14px; } aside a { display: block; margin: 8px 0; color: ' + t.main + '; } main { flex: 1; }',
      '<div class="layout">\n<aside><h2>メニュー</h2><a href="#">ホーム</a><a href="#">お知らせ</a><a href="#">作品集</a><a href="#">連絡先</a></aside>\n<main><h1>本文の見出し</h1><p>左がサイドバー、右が本文です。画面が狭いときは縦に並ぶように書き換えてみましょう。</p><div class="card">お知らせカード</div></main>\n</div>');
  });
  sample(LAYOUT, 'ヘッダーとフッター', function (t, name) {
    return page(name, base(t) + 'body { margin: 0; } header { background: ' + t.main + '; color: #fff; padding: 16px 20px; } footer { background: ' + t.sub + '; padding: 14px 20px; text-align: center; } main { padding: 20px; min-height: 50vh; }',
      '<header><b>わたしのサイト</b>　<a href="#" style="color:#fff">ホーム</a>　<a href="#" style="color:#fff">紹介</a></header>\n<main><h1>ようこそ</h1><p>ヘッダー・本文・フッターの基本形です。</p></main>\n<footer>Snow Moon</footer>');
  });
  sample(LAYOUT, '2カラムの記事', function (t, name) {
    return page(name, base(t) + '.cols { display: flex; gap: 20px; } .cols div { flex: 1; }',
      '<h1>記事のタイトル</h1>\n<div class="cols"><div><h2>前半</h2><p>文章が左の列に入ります。長めの文章を書いてみましょう。段落を分けると読みやすくなります。</p><p>2つ目の段落です。</p></div><div><h2>後半</h2><p>右の列の文章です。写真の代わりに色の箱を置くこともできます。</p><div class="card">ポイントまとめ</div></div></div>');
  });
  sample(LAYOUT, 'まんなかに置く箱', function (t, name) {
    return page(name, base(t) + 'body { display: flex; align-items: center; justify-content: center; min-height: 90vh; margin: 0; } .box { background: ' + t.sub + '; border-radius: 16px; padding: 36px 44px; text-align: center; }',
      '<div class="box"><h1>まんなか</h1><p>flex で上下左右の中央に置いています。</p><button type="button">ボタン</button></div>');
  });
  sample(LAYOUT, '料金プラン表', function (t, name) {
    var plans = [['ライト', '0円', '基本機能'], ['スタンダード', '500円', '基本＋応用'], ['プロ', '1000円', '全部入り']].map(function (p) {
      return '<div class="card" style="flex:1;text-align:center"><h2>' + p[0] + '</h2><p style="font-size:28px"><b>' + p[1] + '</b>／月</p><p>' + p[2] + '</p><button type="button">えらぶ</button></div>';
    }).join('\n');
    return page(name, base(t) + '.wrap { display: flex; gap: 12px; flex-wrap: wrap; }',
      '<h1>料金プラン</h1>\n<div class="wrap">\n' + plans + '\n</div>');
  });
  var PEOPLE = [
    ['さくら', 'プログラミングと桜が好きです。'], ['たろう', 'サッカーと算数が得意です。'],
    ['はな', '絵を描くのが趣味です。'], ['けん', 'ロボット作りに夢中です。'], ['ゆき', '読書と天文が好きです。']
  ];
  PEOPLE.slice(0, 1).forEach(function (p, pi) {
    [THEMES[0]].forEach(function (t) {
      var name = 'プロフィールカード';
      add(LAYOUT, name, page(name, base(t) + '.prof { max-width: 340px; margin: 30px auto; text-align: center; } .face { font-size: 64px; }',
        '<div class="card prof"><div class="face">😊</div><h1>' + p[0] + '</h1><p>' + p[1] + '</p><button type="button">フォロー</button></div>'));
    });
  });
  sample(LAYOUT, 'ニュース一覧', function (t, name) {
    var items = [['2026-12-09', '新しいサンプルが増えました'], ['2026-12-01', 'マニュアルを更新しました'], ['2026-11-25', 'サイトを開きました']].map(function (n) {
      return '<li><span style="color:' + t.main + '">' + n[0] + '</span>　<a href="#">' + n[1] + '</a></li>';
    }).join('\n');
    return page(name, base(t) + 'ul { line-height: 2.2; }', '<h1>お知らせ</h1>\n<ul>\n' + items + '\n</ul>');
  });
  [['両端', 'space-between']].forEach(function (j, ji) {
    [THEMES[0]].forEach(function (t) {
      var name = '横並びの寄せ方';
      add(LAYOUT, name, page(name, base(t) + '.row { display: flex; justify-content: ' + j[1] + '; background: ' + t.sub + '; border-radius: 12px; padding: 14px; } .item { background: ' + t.main + '; color: #fff; border-radius: 8px; padding: 14px 18px; }',
        '<h1>justify-content: ' + j[1] + '</h1>\n<div class="row"><div class="item">A</div><div class="item">B</div><div class="item">C</div></div>\n<p>値（' + j[1] + '）を書き換えると並び方が変わります。</p>'));
    });
  });

  
  var FORM = '📝 フォーム';
  function formPage(t, name, title, fields, btnLabel) {
    var js = "document.getElementById('f').addEventListener('submit', function (e) {\n" +
      "  e.preventDefault();\n" +
      "  document.getElementById('msg').textContent = '送信しました（練習用なので、どこにも送られていません）';\n});";
    return page(name, base(t) + 'label { display: block; margin: 12px 0 4px; font-weight: bold; } input, select, textarea { width: 100%; max-width: 420px; } #msg { color: ' + t.main + '; font-weight: bold; }',
      '<h1>' + title + '</h1>\n<form id="f">\n' + fields + '\n<p><button type="submit">' + btnLabel + '</button></p>\n</form>\n<p id="msg"></p>', js);
  }
  sample(FORM, 'お問い合わせフォーム', function (t, name) {
    return formPage(t, name, 'お問い合わせ',
      '<label>お名前</label><input type="text" required placeholder="山田 太郎">\n<label>メールアドレス</label><input type="email" required placeholder="taro@example.com">\n<label>内容</label><textarea rows="4" required></textarea>', '送信する');
  });
  sample(FORM, 'ログインフォーム', function (t, name) {
    return formPage(t, name, 'ログイン',
      '<label>ユーザー名</label><input type="text" required>\n<label>パスワード</label><input type="password" required>\n<label style="font-weight:normal"><input type="checkbox" style="width:auto"> ログイン状態を保つ</label>', 'ログイン');
  });
  sample(FORM, '会員登録フォーム', function (t, name) {
    return formPage(t, name, '会員登録',
      '<label>名前</label><input type="text" required>\n<label>生年月日</label><input type="date" required>\n<label>好きな色</label><input type="color" value="' + t.main + '">\n<label>学年・区分</label><select><option>小学生</option><option>中学生</option><option>高校生</option><option>大人</option></select>', '登録する');
  });
  sample(FORM, '予約フォーム', function (t, name) {
    return formPage(t, name, '予約',
      '<label>希望日</label><input type="date" required>\n<label>時間</label><select><option>10:00</option><option>11:00</option><option>13:00</option><option>15:00</option></select>\n<label>人数</label><input type="number" min="1" max="10" value="2">', '予約する');
  });
  var SURVEYS = [
    ['好きな教科アンケート', '一番好きな教科は？', ['国語', '算数・数学', '理科', '社会', '英語', '体育']],
    ['給食アンケート', '好きな給食メニューは？', ['カレー', 'からあげ', 'ラーメン', 'ハンバーグ', 'サラダ']],
    ['休日のすごし方アンケート', '休日は何をしますか？', ['ゲーム', '読書', 'スポーツ', 'お出かけ', '昼寝']],
    ['季節アンケート', '好きな季節は？', ['春', '夏', '秋', '冬']],
    ['ペットアンケート', '飼ってみたい動物は？', ['犬', '猫', 'うさぎ', '鳥', '魚']]
  ];
  SURVEYS.slice(0, 1).forEach(function (s, si) {
    [THEMES[0]].forEach(function (t) {
      var name = s[0];
      var radios = s[2].map(function (c, i) {
        return '<label style="font-weight:normal"><input type="radio" name="q" value="' + c + '" style="width:auto"' + (i === 0 ? ' checked' : '') + '> ' + c + '</label>';
      }).join('\n');
      var js = "document.getElementById('f').addEventListener('submit', function (e) {\n  e.preventDefault();\n  var v = document.querySelector('input[name=q]:checked').value;\n  document.getElementById('msg').textContent = '「' + v + '」に投票しました。ありがとう！';\n});";
      add(FORM, name, page(name, base(t) + 'label { display: block; margin: 8px 0; } #msg { color: ' + t.main + '; font-weight: bold; }',
        '<h1>' + s[0] + '</h1>\n<p>' + s[1] + '</p>\n<form id="f">\n' + radios + '\n<p><button type="submit">投票する</button></p>\n</form>\n<p id="msg"></p>', js));
    });
  });
  var SEARCH_SETS = [
    ['くだもの検索', ['りんご', 'みかん', 'ぶどう', 'もも', 'なし', 'かき', 'いちご', 'メロン', 'すいか', 'バナナ']],
    ['動物検索', ['犬', '猫', 'うさぎ', '馬', '牛', '豚', '羊', '山羊', '鶏', 'あひる']],
    ['野菜検索', ['トマト', 'きゅうり', 'なす', 'にんじん', 'じゃがいも', 'たまねぎ', 'キャベツ', 'レタス', 'ほうれん草', 'かぼちゃ']],
    ['楽器検索', ['ピアノ', 'ギター', 'バイオリン', 'フルート', 'トランペット', '太鼓', '三味線', '琴', 'ハーモニカ', 'リコーダー']],
    ['乗り物検索', ['電車', 'バス', '飛行機', '船', '自転車', '自動車', 'バイク', 'ロケット', 'ヘリコプター', '新幹線']]
  ];
  SEARCH_SETS.slice(0, 1).forEach(function (s, si) {
    [THEMES[0]].forEach(function (t) {
      var name = s[0];
      var js = 'var items = ' + JSON.stringify(s[1]) + ';\n' +
        "var box = document.getElementById('box');\nvar list = document.getElementById('list');\n" +
        'function show(q) {\n  list.innerHTML = \'\';\n  items.forEach(function (it) {\n    if (it.indexOf(q) >= 0) { var li = document.createElement(\'li\'); li.textContent = it; list.appendChild(li); }\n  });\n}\n' +
        "box.addEventListener('input', function () { show(box.value.trim()); });\nshow('');";
      add(FORM, name, page(name, base(t) + 'li { margin: 4px 0; font-size: 18px; }',
        '<h1>' + s[0] + '</h1>\n<p>文字を打つと、その場で絞り込まれます。</p>\n<input id="box" type="text" placeholder="検索ワード">\n<ul id="list"></ul>', js));
    });
  });
  sample(FORM, '星評価（5段階）', function (t, name) {
    var stars = '';
    for (var i = 1; i <= 5; i++) stars += '<button type="button" class="star" data-v="' + i + '" style="background:none;color:#bdbdbd;font-size:44px;padding:2px">★</button>';
    var js = "var stars = document.querySelectorAll('.star');\nvar msg = document.getElementById('msg');\nstars.forEach(function (s) {\n  s.addEventListener('click', function () {\n    var v = Number(s.getAttribute('data-v'));\n    stars.forEach(function (x) { x.style.color = Number(x.getAttribute('data-v')) <= v ? '#ffb300' : '#bdbdbd'; });\n    msg.textContent = v + 'つ星ですね！';\n  });\n});";
    return page(name, base(t), '<h1>評価してください</h1>\n<div>' + stars + '</div>\n<p id="msg">星を押してみてね</p>', js);
  });
  var SLIDER_SETS = [
    ['音量と明るさの設定', [['音量', 50], ['明るさ', 70], ['文字の大きさ', 16]]],
    ['色の調整（RGB）', [['赤', 128], ['緑', 128], ['青', 128]]],
    ['ゲーム設定', [['難しさ', 3], ['音量', 60], ['速さ', 5]]],
    ['写真の調整', [['明るさ', 50], ['コントラスト', 50], ['鮮やかさ', 50]]],
    ['エアコン設定', [['温度', 26], ['風量', 3], ['タイマー（時間）', 2]]]
  ];
  SLIDER_SETS.slice(0, 1).forEach(function (s, si) {
    [THEMES[0]].forEach(function (t) {
      var name = '設定スライダー';
      var rows = s[1].map(function (r, i) {
        return '<p>' + r[0] + '：<input type="range" min="0" max="100" value="' + r[1] + '" data-i="' + i + '"> <b id="v' + i + '">' + r[1] + '</b></p>';
      }).join('\n');
      var js = "document.querySelectorAll('input[type=range]').forEach(function (r) {\n  r.addEventListener('input', function () {\n    document.getElementById('v' + r.getAttribute('data-i')).textContent = r.value;\n  });\n});";
      add(FORM, name, page(name, base(t), '<h1>' + s[0] + '</h1>\n' + rows, js));
    });
  });
  sample(FORM, 'パスワード強度チェック', function (t, name) {
    var js = "var box = document.getElementById('pw');\nvar msg = document.getElementById('msg');\nbox.addEventListener('input', function () {\n  var v = box.value;\n  var score = 0;\n  if (v.length >= 8) score++;\n  if (/[a-z]/.test(v) && /[A-Z]/.test(v)) score++;\n  if (/[0-9]/.test(v)) score++;\n  if (/[^a-zA-Z0-9]/.test(v)) score++;\n  var words = ['とても弱い', '弱い', 'ふつう', '強い', 'とても強い'];\n  msg.textContent = v === '' ? '' : '強さ：' + words[score];\n});";
    return page(name, base(t) + '#msg { font-weight: bold; color: ' + t.main + '; }',
      '<h1>パスワード強度チェック</h1>\n<p>練習用です。本物のパスワードは入れないでください。</p>\n<input id="pw" type="text" placeholder="ためしに入力">\n<p id="msg"></p>', js);
  });
  sample(FORM, '文字数カウント付き投稿欄', function (t, name) {
    var js = "var box = document.getElementById('box');\nvar cnt = document.getElementById('cnt');\nbox.addEventListener('input', function () {\n  cnt.textContent = box.value.length + ' / 140 文字';\n  cnt.style.color = box.value.length > 140 ? '#c62828' : '';\n});";
    return page(name, base(t), '<h1>投稿欄</h1>\n<textarea id="box" rows="4" style="width:100%;max-width:480px" placeholder="140文字まで"></textarea>\n<p id="cnt">0 / 140 文字</p>', js);
  });
  sample(FORM, '入力部品の見本', function (t, name) {
    return page(name, base(t) + 'label { display: block; margin: 12px 0 4px; font-weight: bold; }',
      '<h1>入力部品の見本</h1>\n<label>文字</label><input type="text" value="テキスト">\n<label>数字</label><input type="number" value="42">\n<label>日付</label><input type="date">\n<label>時刻</label><input type="time">\n<label>色</label><input type="color" value="' + t.main + '">\n<label>範囲</label><input type="range">\n<label style="font-weight:normal"><input type="checkbox" checked> チェックボックス</label>');
  });

  
  var UI = '🔘 ボタン・UI部品';
  sample(UI, 'ボタンスタイル集', function (t, name) {
    return page(name, base(t) +
      '.round { border-radius: 999px; } .outline { background: transparent; color: ' + t.main + '; border: 2px solid ' + t.main + '; } .shadow { box-shadow: 0 4px 10px rgba(0,0,0,0.3); } .big { font-size: 22px; padding: 16px 36px; } .small { font-size: 13px; padding: 6px 14px; } button { margin: 6px; }',
      '<h1>ボタンのいろいろ</h1>\n<button type="button">ふつう</button><button type="button" class="round">まるい</button><button type="button" class="outline">枠だけ</button><button type="button" class="shadow">影つき</button><button type="button" class="big">大きい</button><button type="button" class="small">小さい</button>');
  });
  sample(UI, 'トグルスイッチ', function (t, name) {
    var js = "var sw = document.getElementById('sw');\nvar msg = document.getElementById('msg');\nsw.addEventListener('change', function () {\n  msg.textContent = sw.checked ? 'ON になりました' : 'OFF になりました';\n});";
    return page(name, base(t) +
      '.switch { position: relative; display: inline-block; width: 64px; height: 34px; } .switch input { opacity: 0; width: 0; height: 0; } .slider { position: absolute; inset: 0; background: #bdbdbd; border-radius: 999px; transition: 0.2s; cursor: pointer; } .slider::before { content: ""; position: absolute; width: 26px; height: 26px; left: 4px; top: 4px; background: #fff; border-radius: 50%; transition: 0.2s; } input:checked + .slider { background: ' + t.main + '; } input:checked + .slider::before { transform: translateX(30px); }',
      '<h1>トグルスイッチ</h1>\n<label class="switch"><input type="checkbox" id="sw"><span class="slider"></span></label>\n<p id="msg">OFF です</p>', js);
  });
  var TAB_SETS = [
    ['くだものタブ', [['りんご', '赤くて甘い果物。秋が旬です。'], ['みかん', '冬の定番。ビタミンCが豊富です。'], ['ぶどう', '房になって実ります。']]],
    ['動物タブ', [['犬', '人間の友達。散歩が大好きです。'], ['猫', '気まぐれでかわいい。よく寝ます。'], ['うさぎ', '長い耳が特徴です。']]],
    ['教科タブ', [['国語', '文章の読み書きを学びます。'], ['算数', '数と図形を学びます。'], ['理科', '自然の仕組みを調べます。']]],
    ['季節タブ', [['春', '桜が咲きます。'], ['夏', '海やプールの季節。'], ['秋', '紅葉と実りの季節。'], ['冬', '雪が降ることもあります。']]],
    ['乗り物タブ', [['電車', '線路の上を走ります。'], ['飛行機', '空を飛びます。'], ['船', '海や川を進みます。']]]
  ];
  TAB_SETS.slice(0, 1).forEach(function (s, si) {
    [THEMES[0]].forEach(function (t) {
      var name = s[0] + '切り替え';
      var btns = s[1].map(function (x, i) {
        return '<button type="button" class="tab" data-i="' + i + '" style="margin-right:6px;' + (i > 0 ? 'opacity:0.55' : '') + '">' + x[0] + '</button>';
      }).join('');
      var js = 'var texts = ' + JSON.stringify(s[1].map(function (x) { return x[1]; })) + ';\n' +
        "var tabs = document.querySelectorAll('.tab');\nvar body = document.getElementById('body');\ntabs.forEach(function (b) {\n  b.addEventListener('click', function () {\n    tabs.forEach(function (x) { x.style.opacity = '0.55'; });\n    b.style.opacity = '1';\n    body.textContent = texts[Number(b.getAttribute('data-i'))];\n  });\n});";
      add(UI, name, page(name, base(t), '<h1>' + s[0] + '</h1>\n<div>' + btns + '</div>\n<div class="card" id="body">' + s[1][0][1] + '</div>', js));
    });
  });
  var ACC_SETS = [
    ['よくある質問', [['料金はいくらですか？', '無料です。'], ['対応ブラウザは？', '最新のブラウザで動きます。'], ['保存できますか？', 'HTMLファイルとして保存できます。']]],
    ['くだもの豆知識', [['りんごの旬は？', '秋から冬です。'], ['みかんの産地は？', '愛媛や和歌山が有名です。'], ['ぶどうの種類は？', '巨峰やシャインマスカットなど。']]],
    ['学校の決まり', [['登校時間は？', '8時30分までです。'], ['持ち物は？', '筆記用具とノートです。'], ['給食は？', '12時30分からです。']]],
    ['パソコン用語', [['HTMLとは？', 'ページの骨組みを作る言葉です。'], ['CSSとは？', '見た目を決める言葉です。'], ['JavaScriptとは？', '動きを付ける言葉です。']]],
    ['天気の豆知識', [['雨の仕組みは？', '雲の水滴が重くなって落ちます。'], ['虹が見える条件は？', '雨上がりに太陽と反対側です。'], ['台風の目とは？', '中心の穏やかな部分です。']]]
  ];
  ACC_SETS.slice(0, 1).forEach(function (s, si) {
    [THEMES[0]].forEach(function (t) {
      var name = 'アコーディオン（' + s[0] + '）';
      var items = s[1].map(function (x) {
        return '<details class="card"><summary style="cursor:pointer;font-weight:bold">' + x[0] + '</summary><p>' + x[1] + '</p></details>';
      }).join('\n');
      add(UI, name, page(name, base(t), '<h1>' + s[0] + '</h1>\n<p>見出しを押すと開きます（detailsタグ）。</p>\n' + items));
    });
  });
  sample(UI, 'モーダル（小窓）', function (t, name) {
    var js = "var modal = document.getElementById('modal');\ndocument.getElementById('open').addEventListener('click', function () { modal.style.display = 'flex'; });\ndocument.getElementById('close').addEventListener('click', function () { modal.style.display = 'none'; });\nmodal.addEventListener('click', function (e) { if (e.target === modal) modal.style.display = 'none'; });";
    return page(name, base(t) + '#modal { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.5); align-items: center; justify-content: center; } .win { background: ' + t.bg + '; color: ' + t.text + '; border-radius: 14px; padding: 28px 36px; text-align: center; }',
      '<h1>モーダル</h1>\n<button type="button" id="open">小窓を開く</button>\n<div id="modal"><div class="win"><h2>こんにちは</h2><p>これがモーダル（小窓）です。</p><button type="button" id="close">閉じる</button></div></div>', js);
  });
  sample(UI, 'トースト通知', function (t, name) {
    var js = "var toast = document.getElementById('toast');\nvar timer = null;\ndocument.getElementById('btn').addEventListener('click', function () {\n  toast.style.opacity = '1';\n  clearTimeout(timer);\n  timer = setTimeout(function () { toast.style.opacity = '0'; }, 2000);\n});";
    return page(name, base(t) + '#toast { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); background: ' + t.main + '; color: #fff; padding: 12px 26px; border-radius: 999px; opacity: 0; transition: opacity 0.3s; }',
      '<h1>トースト通知</h1>\n<button type="button" id="btn">保存する</button>\n<div id="toast">保存しました</div>', js);
  });
  sample(UI, 'プログレスバー', function (t, name) {
    var js = "var bar = document.getElementById('bar');\nvar msg = document.getElementById('msg');\nvar v = 0;\ndocument.getElementById('btn').addEventListener('click', function () {\n  v = 0;\n  var timer = setInterval(function () {\n    v += 2;\n    if (v >= 100) { v = 100; clearInterval(timer); msg.textContent = '完了！'; }\n    bar.style.width = v + '%';\n    if (v < 100) msg.textContent = v + '%';\n  }, 40);\n});";
    return page(name, base(t) + '.outer { background: #e0e0e0; border-radius: 999px; height: 24px; overflow: hidden; max-width: 480px; } #bar { background: ' + t.main + '; height: 100%; width: 0; }',
      '<h1>プログレスバー</h1>\n<div class="outer"><div id="bar"></div></div>\n<p id="msg">0%</p>\n<button type="button" id="btn">スタート</button>', js);
  });
  sample(UI, 'バッジとチップ', function (t, name) {
    var chips = ['HTML', 'CSS', 'JavaScript', 'Python', 'C言語'].map(function (c) {
      return '<span style="display:inline-block;background:' + t.sub + ';color:' + t.main + ';border:1.5px solid ' + t.main + ';border-radius:999px;padding:4px 14px;margin:4px">' + c + '</span>';
    }).join('');
    return page(name, base(t), '<h1>バッジとチップ</h1>\n<p>お知らせ <span style="background:#c62828;color:#fff;border-radius:999px;padding:2px 10px;font-size:13px">3</span></p>\n<div>' + chips + '</div>');
  });
  sample(UI, 'ドロップダウンメニュー', function (t, name) {
    var js = "var menu = document.getElementById('menu');\ndocument.getElementById('btn').addEventListener('click', function () {\n  menu.style.display = menu.style.display === 'block' ? 'none' : 'block';\n});";
    return page(name, base(t) + '#menu { display: none; background: ' + t.sub + '; border-radius: 10px; padding: 10px 16px; width: 200px; margin-top: 6px; } #menu a { display: block; margin: 8px 0; color: ' + t.main + '; }',
      '<h1>ドロップダウン</h1>\n<button type="button" id="btn">メニュー ▼</button>\n<div id="menu"><a href="#">ホーム</a><a href="#">作品集</a><a href="#">連絡先</a></div>', js);
  });
  sample(UI, 'ツールチップ', function (t, name) {
    return page(name, base(t) + '.tip { position: relative; border-bottom: 2px dotted ' + t.main + '; cursor: help; } .tip::after { content: attr(data-tip); position: absolute; left: 0; bottom: 130%; background: #37474f; color: #fff; padding: 6px 12px; border-radius: 8px; white-space: nowrap; opacity: 0; pointer-events: none; transition: opacity 0.2s; } .tip:hover::after { opacity: 1; }',
      '<h1>ツールチップ</h1>\n<p><span class="tip" data-tip="ページの骨組みを作る言葉">HTML</span> と <span class="tip" data-tip="見た目を決める言葉">CSS</span> にマウスを乗せてみてね。</p>');
  });
  sample(UI, 'ページネーション', function (t, name) {
    var js = "var msg = document.getElementById('msg');\ndocument.querySelectorAll('.pg').forEach(function (b) {\n  b.addEventListener('click', function () {\n    document.querySelectorAll('.pg').forEach(function (x) { x.style.opacity = '0.55'; });\n    b.style.opacity = '1';\n    msg.textContent = b.textContent + 'ページ目を表示中';\n  });\n});";
    var btns = [1, 2, 3, 4, 5].map(function (n) {
      return '<button type="button" class="pg" style="margin:3px;' + (n > 1 ? 'opacity:0.55' : '') + '">' + n + '</button>';
    }).join('');
    return page(name, base(t), '<h1>ページ切り替え</h1>\n<div>' + btns + '</div>\n<p id="msg">1ページ目を表示中</p>', js);
  });
  sample(UI, 'ステップ表示', function (t, name) {
    var js = "var step = 1;\nvar msg = document.getElementById('msg');\nfunction draw() {\n  document.querySelectorAll('.dot').forEach(function (d, i) {\n    d.style.background = i < step ? '" + t.main + "' : '#bdbdbd';\n  });\n  msg.textContent = 'ステップ ' + step + ' / 4';\n}\ndocument.getElementById('next').addEventListener('click', function () { if (step < 4) step++; draw(); });\ndocument.getElementById('prev').addEventListener('click', function () { if (step > 1) step--; draw(); });\ndraw();";
    var dots = [1, 2, 3, 4].map(function (n) {
      return '<span class="dot" style="display:inline-flex;width:38px;height:38px;border-radius:50%;background:#bdbdbd;color:#fff;align-items:center;justify-content:center;margin:0 14px;font-weight:bold">' + n + '</span>';
    }).join('');
    return page(name, base(t), '<h1>ステップ表示</h1>\n<div>' + dots + '</div>\n<p id="msg"></p>\n<button type="button" id="prev">もどる</button> <button type="button" id="next">つぎへ</button>', js);
  });

  
  var ANIM = '🎬 アニメーション';
  [['ほし型っぽく', 'clip-path:polygon(50% 0,62% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,38% 35%)']].forEach(function (sh, si) {
    [THEMES[0]].forEach(function (t) {
      var name = '回転するほし型';
      add(ANIM, name, page(name, base(t) + '.shape { width: 110px; height: 110px; margin: 40px auto; background: ' + t.main + '; ' + sh[1] + '; animation: spin 3s linear infinite; } @keyframes spin { to { transform: rotate(360deg); } }',
        '<h1 style="text-align:center">くるくる回転</h1>\n<div class="shape"></div>'));
    });
  });
  sample(ANIM, 'はずむボール', function (t, name) {
    return page(name, base(t) + '.ball { width: 60px; height: 60px; border-radius: 50%; background: ' + t.main + '; margin: 20px auto; animation: bounce 0.9s ease-in infinite alternate; } @keyframes bounce { from { transform: translateY(0); } to { transform: translateY(160px); } } .floor { height: 6px; background: ' + t.sub + '; max-width: 420px; margin: 0 auto; }',
      '<h1 style="text-align:center">はずむボール</h1>\n<div class="ball"></div>\n<div class="floor"></div>');
  });
  var FADE_TEXTS = ['ようこそ！', 'Hello, World!', 'プログラミングは楽しい', '桜の季節ですね', '今日もいい日'];
  FADE_TEXTS.slice(0, 1).forEach(function (txt, i) {
    [THEMES[0]].forEach(function (t) {
      var name = 'フェードイン文字';
      add(ANIM, name, page(name, base(t) + '.fade { font-size: 40px; font-weight: bold; text-align: center; margin-top: 80px; color: ' + t.main + '; animation: fade 2s ease both; } @keyframes fade { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: none; } }',
        '<div class="fade">' + txt + '</div>'));
    });
  });
  sample(ANIM, 'スライドインカード', function (t, name) {
    var cards = [0, 1, 2].map(function (i) {
      return '<div class="card slide" style="animation-delay:' + (i * 0.25) + 's">カード ' + (i + 1) + '（少しずつ遅れて出ます）</div>';
    }).join('\n');
    return page(name, base(t) + '.slide { animation: slide 0.7s ease both; } @keyframes slide { from { opacity: 0; transform: translateX(-60px); } to { opacity: 1; transform: none; } }',
      '<h1>スライドイン</h1>\n' + cards);
  });
  sample(ANIM, 'パルスボタン', function (t, name) {
    return page(name, base(t) + 'body { text-align: center; } .pulse { font-size: 22px; padding: 18px 44px; border-radius: 999px; animation: pulse 1.2s ease-in-out infinite; } @keyframes pulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.12); } }',
      '<h1>どきどきボタン</h1>\n<button type="button" class="pulse">おしてね</button>');
  });
  sample(ANIM, 'ふるえる箱', function (t, name) {
    var js = "var box = document.getElementById('box');\ndocument.getElementById('btn').addEventListener('click', function () {\n  box.classList.remove('shake');\n  void box.offsetWidth;\n  box.classList.add('shake');\n});";
    return page(name, base(t) + '#box { width: 140px; height: 100px; background: ' + t.main + '; color: #fff; border-radius: 12px; display: flex; align-items: center; justify-content: center; margin: 24px 0; font-size: 20px; } .shake { animation: shake 0.5s; } @keyframes shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-10px); } 40% { transform: translateX(10px); } 60% { transform: translateX(-6px); } 80% { transform: translateX(6px); } }',
      '<h1>ふるえる箱</h1>\n<div id="box">箱</div>\n<button type="button" id="btn">ふるわせる</button>', js);
  });
  [['あか→あお', '#ef5350', '#42a5f5']].forEach(function (g) {
    var name = '動くグラデーション背景';
    add(ANIM, name, page(name, 'body { font-family: sans-serif; margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; color: #fff; background: linear-gradient(120deg, ' + g[1] + ', ' + g[2] + ', ' + g[1] + '); background-size: 220% 220%; animation: move 8s ease infinite; } @keyframes move { 0%,100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } } h1 { font-size: 42px; text-shadow: 0 2px 8px rgba(0,0,0,0.35); }',
      '<h1>グラデーション</h1>'));
  });
  [['リング', '.sp { width: 64px; height: 64px; border-radius: 50%; border: 8px solid #e0e0e0; border-top-color: MAIN; animation: spin 0.9s linear infinite; } @keyframes spin { to { transform: rotate(360deg); } }'],
   ['ドット3つ', '.sp span { display: inline-block; width: 18px; height: 18px; border-radius: 50%; background: MAIN; margin: 4px; animation: hop 0.8s ease-in-out infinite alternate; } .sp span:nth-child(2) { animation-delay: 0.2s; } .sp span:nth-child(3) { animation-delay: 0.4s; } @keyframes hop { from { transform: translateY(0); opacity: 0.4; } to { transform: translateY(-16px); opacity: 1; } }'],
   ['バー', '.sp { width: 220px; height: 16px; background: #e0e0e0; border-radius: 999px; overflow: hidden; } .sp div { width: 40%; height: 100%; background: MAIN; border-radius: 999px; animation: slide 1.1s ease-in-out infinite alternate; } @keyframes slide { from { transform: translateX(-40%); } to { transform: translateX(190%); } }'],
   ['四角回転', '.sp { width: 52px; height: 52px; background: MAIN; animation: spin 1.2s ease-in-out infinite; } @keyframes spin { 0% { transform: rotate(0); } 50% { transform: rotate(180deg) scale(0.7); } 100% { transform: rotate(360deg); } }'],
   ['波紋', '.sp { width: 70px; height: 70px; border-radius: 50%; border: 4px solid MAIN; animation: ripple 1.4s ease-out infinite; } @keyframes ripple { from { transform: scale(0.3); opacity: 1; } to { transform: scale(1.3); opacity: 0; } }']
  ].forEach(function (sp, si) {
    [THEMES[0]].forEach(function (t) {
      var name = 'ローディング（' + sp[0] + '）';
      var inner = sp[0] === 'ドット3つ' ? '<span></span><span></span><span></span>' : (sp[0] === 'バー' ? '<div></div>' : '');
      add(ANIM, name, page(name, base(t) + 'body { display: flex; flex-direction: column; align-items: center; margin-top: 90px; } ' + sp[1].split('MAIN').join(t.main),
        '<div class="sp">' + inner + '</div>\n<p>読み込み中…</p>'));
    });
  });
  sample(ANIM, '雪が降るページ', function (t, name) {
    var js = "var cv = document.getElementById('cv');\nvar ctx = cv.getContext('2d');\nvar flakes = [];\nfor (var i = 0; i < 90; i++) flakes.push({ x: Math.random() * cv.width, y: Math.random() * cv.height, r: 1 + Math.random() * 3, s: 0.5 + Math.random() * 1.5 });\nfunction draw() {\n  ctx.clearRect(0, 0, cv.width, cv.height);\n  ctx.fillStyle = '#ffffff';\n  flakes.forEach(function (f) {\n    ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();\n    f.y += f.s; f.x += Math.sin(f.y / 30) * 0.5;\n    if (f.y > cv.height) { f.y = -4; f.x = Math.random() * cv.width; }\n  });\n  requestAnimationFrame(draw);\n}\ndraw();";
    return page(name, base(t) + 'body { background: #37474f; text-align: center; } h1 { color: #fff; } canvas { background: linear-gradient(#263238, #546e7a); border-radius: 14px; max-width: 100%; }',
      '<h1>雪が降る</h1>\n<canvas id="cv" width="640" height="420"></canvas>', js);
  });
  sample(ANIM, '星空きらめき', function (t, name) {
    var js = "var cv = document.getElementById('cv');\nvar ctx = cv.getContext('2d');\nvar stars = [];\nfor (var i = 0; i < 140; i++) stars.push({ x: Math.random() * cv.width, y: Math.random() * cv.height, r: Math.random() * 1.8 + 0.4, p: Math.random() * Math.PI * 2 });\nvar frame = 0;\nfunction draw() {\n  frame++;\n  ctx.fillStyle = '#0d1b2a'; ctx.fillRect(0, 0, cv.width, cv.height);\n  stars.forEach(function (s) {\n    ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(frame / 30 + s.p));\n    ctx.fillStyle = '#ffffff';\n    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();\n  });\n  ctx.globalAlpha = 1;\n  requestAnimationFrame(draw);\n}\ndraw();";
    return page(name, base(t) + 'body { text-align: center; } canvas { border-radius: 14px; max-width: 100%; }',
      '<h1>星空</h1>\n<canvas id="cv" width="640" height="420"></canvas>', js);
  });
  sample(ANIM, '泡が浮かぶページ', function (t, name) {
    var js = "var cv = document.getElementById('cv');\nvar ctx = cv.getContext('2d');\nvar bubbles = [];\nfor (var i = 0; i < 40; i++) bubbles.push({ x: Math.random() * cv.width, y: Math.random() * cv.height, r: 4 + Math.random() * 16, s: 0.4 + Math.random() });\nfunction draw() {\n  ctx.clearRect(0, 0, cv.width, cv.height);\n  bubbles.forEach(function (b) {\n    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);\n    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.stroke();\n    b.y -= b.s;\n    if (b.y < -20) { b.y = cv.height + 20; b.x = Math.random() * cv.width; }\n  });\n  requestAnimationFrame(draw);\n}\ndraw();";
    return page(name, base(t) + 'body { text-align: center; } canvas { background: linear-gradient(#4fc3f7, #0277bd); border-radius: 14px; max-width: 100%; }',
      '<h1>泡</h1>\n<canvas id="cv" width="640" height="420"></canvas>', js);
  });
  sample(ANIM, '波のアニメーション', function (t, name) {
    var js = "var cv = document.getElementById('cv');\nvar ctx = cv.getContext('2d');\nvar frame = 0;\nfunction draw() {\n  frame++;\n  ctx.clearRect(0, 0, cv.width, cv.height);\n  ctx.beginPath();\n  ctx.moveTo(0, cv.height);\n  for (var x = 0; x <= cv.width; x += 4) {\n    var y = cv.height / 2 + Math.sin(x / 60 + frame / 18) * 36;\n    ctx.lineTo(x, y);\n  }\n  ctx.lineTo(cv.width, cv.height);\n  ctx.closePath();\n  ctx.fillStyle = '" + t.main + "';\n  ctx.globalAlpha = 0.75;\n  ctx.fill();\n  ctx.globalAlpha = 1;\n  requestAnimationFrame(draw);\n}\ndraw();";
    return page(name, base(t) + 'body { text-align: center; } canvas { background: ' + t.sub + '; border-radius: 14px; max-width: 100%; }',
      '<h1>波</h1>\n<canvas id="cv" width="640" height="360"></canvas>', js);
  });
  var JUMP_WORDS = ['やったー！', 'がんばれ', 'ありがとう', 'おめでとう', 'すごい！'];
  JUMP_WORDS.slice(0, 1).forEach(function (w, i) {
    [THEMES[0]].forEach(function (t) {
      var name = '跳ねる文字';
      var spans = w.split('').map(function (ch, ci) {
        return '<span style="animation-delay:' + (ci * 0.12) + 's">' + ch + '</span>';
      }).join('');
      add(ANIM, name, page(name, base(t) + '.jump { text-align: center; margin-top: 90px; font-size: 52px; font-weight: bold; color: ' + t.main + '; } .jump span { display: inline-block; animation: jump 0.9s ease-in-out infinite alternate; } @keyframes jump { from { transform: translateY(0); } to { transform: translateY(-26px); } }',
        '<div class="jump">' + spans + '</div>'));
    });
  });
  sample(ANIM, 'くるっと裏返るカード', function (t, name) {
    return page(name, base(t) + '.scene { width: 240px; height: 160px; margin: 50px auto; perspective: 700px; } .card3d { width: 100%; height: 100%; position: relative; transform-style: preserve-3d; transition: transform 0.7s; } .scene:hover .card3d { transform: rotateY(180deg); } .face { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; border-radius: 14px; font-size: 24px; backface-visibility: hidden; } .front { background: ' + t.main + '; color: #fff; } .back { background: ' + t.sub + '; color: ' + t.text + '; transform: rotateY(180deg); }',
      '<h1 style="text-align:center">マウスを乗せてね</h1>\n<div class="scene"><div class="card3d"><div class="face front">おもて</div><div class="face back">うら！</div></div></div>');
  });

  
  var GAME = '🎮 ゲーム';
  [100].forEach(function (max, mi) {
    [THEMES[0]].forEach(function (t) {
      var name = '数当てゲーム（1〜' + max + '）';
      var js = 'var answer = Math.floor(Math.random() * ' + max + ') + 1;\nvar count = 0;\n' +
        "var box = document.getElementById('box');\nvar msg = document.getElementById('msg');\n" +
        "document.getElementById('btn').addEventListener('click', function () {\n  var v = Number(box.value);\n  count++;\n  if (v === answer) msg.textContent = '正解！ ' + count + '回で当てました';\n  else if (v < answer) msg.textContent = 'もっと大きい数です（' + count + '回目）';\n  else msg.textContent = 'もっと小さい数です（' + count + '回目）';\n});";
      add(GAME, name, page(name, base(t) + '#msg { font-size: 20px; font-weight: bold; color: ' + t.main + '; }',
        '<h1>数当てゲーム</h1>\n<p>1〜' + max + ' の数を当ててね。</p>\n<input id="box" type="number" min="1" max="' + max + '"> <button type="button" id="btn">こたえる</button>\n<p id="msg"></p>', js));
    });
  });
  sample(GAME, 'じゃんけんゲーム', function (t, name) {
    var js = "var hands = ['✊ グー', '✌️ チョキ', '✋ パー'];\nvar win = 0, lose = 0, draw = 0;\nvar msg = document.getElementById('msg');\nvar score = document.getElementById('score');\ndocument.querySelectorAll('.hand').forEach(function (b) {\n  b.addEventListener('click', function () {\n    var me = Number(b.getAttribute('data-v'));\n    var cpu = Math.floor(Math.random() * 3);\n    var result;\n    if (me === cpu) { result = 'あいこ'; draw++; }\n    else if ((me - cpu + 3) % 3 === 2) { result = 'あなたの勝ち！'; win++; }\n    else { result = 'あなたの負け'; lose++; }\n    msg.textContent = 'あなた ' + hands[me] + ' ／ 相手 ' + hands[cpu] + ' → ' + result;\n    score.textContent = win + '勝 ' + lose + '敗 ' + draw + '分';\n  });\n});";
    return page(name, base(t) + 'body { text-align: center; } .hand { font-size: 26px; margin: 6px; padding: 16px 26px; } #msg { font-size: 20px; font-weight: bold; }',
      '<h1>じゃんけん</h1>\n<button type="button" class="hand" data-v="0">✊ グー</button><button type="button" class="hand" data-v="1">✌️ チョキ</button><button type="button" class="hand" data-v="2">✋ パー</button>\n<p id="msg">手を選んでね</p>\n<p id="score">0勝 0敗 0分</p>', js);
  });
  [[4, 700]].forEach(function (cfg, ci) {
    [THEMES[0]].forEach(function (t) {
      var n = cfg[0], speed = cfg[1];
      var name = 'もぐらたたき（' + n + '×' + n + '）';
      var js = 'var n = ' + n + ';\nvar score = 0;\nvar target = -1;\nvar timer = null;\n' +
        "var board = document.getElementById('board');\nvar msg = document.getElementById('msg');\n" +
        'for (var i = 0; i < n * n; i++) {\n  (function (idx) {\n    var b = document.createElement(\'button\');\n    b.type = \'button\'; b.className = \'hole\'; b.textContent = \'・\';\n    b.addEventListener(\'click\', function () {\n      if (idx === target) { score++; msg.textContent = \'スコア：\' + score; move(); }\n    });\n    board.appendChild(b);\n  })(i);\n}\n' +
        'function move() {\n  var holes = board.children;\n  if (target >= 0) holes[target].textContent = \'・\';\n  target = Math.floor(Math.random() * n * n);\n  holes[target].textContent = \'🐹\';\n}\n' +
        "document.getElementById('start').addEventListener('click', function () {\n  score = 0; msg.textContent = 'スコア：0';\n  clearInterval(timer);\n  move();\n  timer = setInterval(move, " + speed + ');\n});';
      add(GAME, name, page(name, base(t) + 'body { text-align: center; } #board { display: grid; grid-template-columns: repeat(' + n + ', 72px); gap: 8px; justify-content: center; margin: 16px 0; } .hole { height: 72px; font-size: 34px; background: ' + t.sub + '; color: ' + t.text + '; } #msg { font-size: 20px; font-weight: bold; }',
        '<h1>もぐらたたき</h1>\n<button type="button" id="start">スタート</button>\n<div id="board"></div>\n<p id="msg">スコア：0</p>', js));
    });
  });
  sample(GAME, '反応速度テスト', function (t, name) {
    var js = "var box = document.getElementById('box');\nvar msg = document.getElementById('msg');\nvar state = 'wait';\nvar startAt = 0;\nvar timer = null;\nbox.addEventListener('click', function () {\n  if (state === 'wait') {\n    state = 'ready';\n    box.style.background = '#ef5350';\n    box.textContent = '緑になったら押して！';\n    msg.textContent = '';\n    timer = setTimeout(function () {\n      state = 'go';\n      box.style.background = '#66bb6a';\n      box.textContent = '押して！';\n      startAt = Date.now();\n    }, 1200 + Math.random() * 2500);\n  } else if (state === 'ready') {\n    clearTimeout(timer);\n    state = 'wait';\n    box.style.background = '" + t.sub + "';\n    box.textContent = '早すぎ！もう一度押してスタート';\n  } else if (state === 'go') {\n    var ms = Date.now() - startAt;\n    state = 'wait';\n    box.style.background = '" + t.sub + "';\n    box.textContent = 'もう一度押してスタート';\n    msg.textContent = '反応時間：' + ms + ' ミリ秒';\n  }\n});";
    return page(name, base(t) + '#box { max-width: 480px; height: 220px; margin: 20px auto; border-radius: 16px; background: ' + t.sub + '; display: flex; align-items: center; justify-content: center; font-size: 24px; cursor: pointer; user-select: none; } body { text-align: center; } #msg { font-size: 22px; font-weight: bold; color: ' + t.main + '; }',
      '<h1>反応速度テスト</h1>\n<div id="box">押してスタート</div>\n<p id="msg"></p>', js);
  });
  var MEMORY_SETS = [
    ['くだもの', ['🍎', '🍊', '🍇', '🍑', '🍓', '🍈']],
    ['動物', ['🐶', '🐱', '🐰', '🐼', '🦊', '🐸']],
    ['乗り物', ['🚗', '🚃', '✈️', '🚢', '🚲', '🚀']],
    ['天気', ['☀️', '🌧️', '⛄', '🌈', '⚡', '🌙']]
  ];
  MEMORY_SETS.slice(0, 1).forEach(function (s, si) {
    [6].forEach(function (pairs, pi) {
      var t = THEMES[0];
      var name = '神経衰弱';
      var js = 'var faces = ' + JSON.stringify(s[1].slice(0, pairs)) + ';\n' +
        'var cards = faces.concat(faces);\n' +
        'for (var i = cards.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var tmp = cards[i]; cards[i] = cards[j]; cards[j] = tmp; }\n' +
        "var board = document.getElementById('board');\nvar msg = document.getElementById('msg');\nvar open = [];\nvar matched = 0;\n" +
        'cards.forEach(function (face) {\n  var b = document.createElement(\'button\');\n  b.type = \'button\'; b.className = \'mc\'; b.textContent = \'？\';\n  b.setAttribute(\'data-face\', face);\n  b.addEventListener(\'click\', function () {\n    if (b.textContent !== \'？\' || open.length >= 2) return;\n    b.textContent = face;\n    open.push(b);\n    if (open.length === 2) {\n      if (open[0].getAttribute(\'data-face\') === open[1].getAttribute(\'data-face\')) {\n        matched++;\n        msg.textContent = matched + \'ペアそろいました\';\n        open = [];\n        if (matched === faces.length) msg.textContent = \'全部そろいました！おめでとう！\';\n      } else {\n        var pair = open;\n        open = [];\n        setTimeout(function () { pair[0].textContent = \'？\'; pair[1].textContent = \'？\'; }, 800);\n      }\n    }\n  });\n  board.appendChild(b);\n});';
      add(GAME, name, page(name, base(t) + 'body { text-align: center; } #board { display: grid; grid-template-columns: repeat(4, 76px); gap: 8px; justify-content: center; margin: 16px 0; } .mc { height: 76px; font-size: 34px; background: ' + t.sub + '; color: ' + t.text + '; } #msg { font-size: 20px; font-weight: bold; }',
        '<h1>神経衰弱（' + s[0] + '）</h1>\n<div id="board"></div>\n<p id="msg">同じ絵を2枚そろえてね</p>', js));
    });
    var t2 = THEMES[0];
    var name2 = '神経衰弱（' + s[0] + '・4ペア・' + t2.name + '）';
    if (!out.some(function (o) { return o.name === name2; })) {
      
    }
  });
  var QUIZ_SETS = [
    ['算数クイズ', [['7 × 8 は？', ['54', '56', '64'], 1], ['100 の半分は？', ['25', '50', '75'], 1], ['三角形の内角の和は？', ['90度', '180度', '360度'], 1]]],
    ['地理クイズ', [['日本の首都は？', ['大阪', '京都', '東京'], 2], ['一番大きい都道府県は？', ['岩手県', '北海道', '長野県'], 1], ['富士山の高さは約？', ['2776m', '3776m', '4776m'], 1]]],
    ['理科クイズ', [['水の化学式は？', ['CO2', 'H2O', 'O2'], 1], ['太陽はどっちから昇る？', ['東', '西', '南'], 0], ['磁石につくのは？', ['木', '鉄', 'プラスチック'], 1]]],
    ['国語クイズ', [['「春」の反対の季節は？', ['夏', '秋', '冬'], 2], ['「走る」の過去形は？', ['走った', '走ります', '走ろう'], 0], ['俳句は何文字？', ['12文字', '17文字', '31文字'], 1]]],
    ['動物クイズ', [['一番大きな陸の動物は？', ['ライオン', 'ゾウ', 'キリン'], 1], ['ペンギンは鳥の仲間？', ['はい', 'いいえ', '魚の仲間'], 0], ['カエルの子どもは？', ['オタマジャクシ', 'ヤゴ', '毛虫'], 0]]],
    ['パソコンクイズ', [['HTMLは何を作る言葉？', ['ページの骨組み', '絵', '音楽'], 0], ['1バイトは何ビット？', ['4ビット', '8ビット', '16ビット'], 1], ['マウスの右クリックで出るのは？', ['メニュー', '音', '光'], 0]]]
  ];
  QUIZ_SETS.forEach(function (s, si) {
    [THEMES[0]].forEach(function (t) {
      var name = s[0];
      var js = 'var quiz = ' + JSON.stringify(s[1]) + ';\nvar idx = 0;\nvar score = 0;\n' +
        "var q = document.getElementById('q');\nvar choices = document.getElementById('choices');\nvar msg = document.getElementById('msg');\n" +
        'function show() {\n  if (idx >= quiz.length) { q.textContent = \'おわり！\'; choices.innerHTML = \'\'; msg.textContent = quiz.length + \'問中 \' + score + \'問正解\'; return; }\n  q.textContent = \'第\' + (idx + 1) + \'問：\' + quiz[idx][0];\n  choices.innerHTML = \'\';\n  quiz[idx][1].forEach(function (c, i) {\n    var b = document.createElement(\'button\');\n    b.type = \'button\'; b.textContent = c; b.style.margin = \'6px\';\n    b.addEventListener(\'click\', function () {\n      if (i === quiz[idx][2]) { score++; msg.textContent = \'正解！\'; }\n      else msg.textContent = \'ざんねん。正解は「\' + quiz[idx][1][quiz[idx][2]] + \'」\';\n      idx++;\n      setTimeout(show, 900);\n    });\n    choices.appendChild(b);\n  });\n}\nshow();';
      add(GAME, name, page(name, base(t) + '#q { font-size: 22px; font-weight: bold; } #msg { font-size: 20px; color: ' + t.main + '; font-weight: bold; }',
        '<h1>' + s[0] + '</h1>\n<p id="q"></p>\n<div id="choices"></div>\n<p id="msg"></p>', js));
    });
  });
  sample(GAME, 'サイコロ', function (t, name) {
    var js = "var faces = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];\nvar die = document.getElementById('die');\nvar msg = document.getElementById('msg');\ndocument.getElementById('btn').addEventListener('click', function () {\n  var n = Math.floor(Math.random() * 6);\n  die.textContent = faces[n];\n  msg.textContent = (n + 1) + ' が出ました';\n});";
    return page(name, base(t) + 'body { text-align: center; } #die { font-size: 120px; line-height: 1.2; color: ' + t.main + '; }',
      '<h1>サイコロ</h1>\n<div id="die">⚀</div>\n<button type="button" id="btn">ふる</button>\n<p id="msg"></p>', js);
  });
  var SLOT_SETS = [
    ['くだもの', ['🍎', '🍊', '🍇', '🍓']],
    ['動物', ['🐶', '🐱', '🐰', '🐼']],
    ['星と月', ['⭐', '🌙', '☀️', '🌈']],
    ['乗り物', ['🚗', '🚃', '✈️', '🚀']]
  ];
  SLOT_SETS.slice(0, 1).forEach(function (s, si) {
    [THEMES[0]].forEach(function (t) {
      var name = 'スロット（' + s[0] + '）';
      var js = 'var faces = ' + JSON.stringify(s[1]) + ';\n' +
        "var reels = [document.getElementById('r0'), document.getElementById('r1'), document.getElementById('r2')];\nvar msg = document.getElementById('msg');\n" +
        "document.getElementById('btn').addEventListener('click', function () {\n  var count = 0;\n  msg.textContent = '回転中…';\n  var timer = setInterval(function () {\n    reels.forEach(function (r) { r.textContent = faces[Math.floor(Math.random() * faces.length)]; });\n    count++;\n    if (count >= 14) {\n      clearInterval(timer);\n      var a = reels[0].textContent, b = reels[1].textContent, c = reels[2].textContent;\n      msg.textContent = (a === b && b === c) ? '大当たり！' : (a === b || b === c || a === c) ? 'おしい！2つそろいました' : 'はずれ。もう一度！';\n    }\n  }, 90);\n});";
      add(GAME, name, page(name, base(t) + 'body { text-align: center; } .reel { display: inline-flex; width: 92px; height: 92px; margin: 6px; background: ' + t.sub + '; border-radius: 14px; font-size: 54px; align-items: center; justify-content: center; } #msg { font-size: 22px; font-weight: bold; color: ' + t.main + '; }',
        '<h1>スロット（' + s[0] + '）</h1>\n<div><span class="reel" id="r0">' + s[1][0] + '</span><span class="reel" id="r1">' + s[1][1] + '</span><span class="reel" id="r2">' + s[1][2] + '</span></div>\n<p><button type="button" id="btn">まわす</button></p>\n<p id="msg"></p>', js));
    });
  });
  [10].forEach(function (sec, si) {
    [THEMES[0]].forEach(function (t) {
      var name = '連打ゲーム（10秒）';
      var js = 'var limit = ' + sec + ';\nvar count = 0;\nvar playing = false;\n' +
        "var msg = document.getElementById('msg');\nvar btn = document.getElementById('btn');\n" +
        "btn.addEventListener('click', function () {\n  if (!playing) {\n    playing = true; count = 0;\n    msg.textContent = 'スタート！';\n    setTimeout(function () {\n      playing = false;\n      msg.textContent = limit + '秒で ' + count + '回押せました！';\n      btn.textContent = 'もう一度スタート';\n    }, limit * 1000);\n  }\n  count++;\n  btn.textContent = count + '回';\n});";
      add(GAME, name, page(name, base(t) + 'body { text-align: center; } #btn { font-size: 30px; padding: 34px 60px; border-radius: 18px; } #msg { font-size: 22px; font-weight: bold; color: ' + t.main + '; }',
        '<h1>連打ゲーム（' + sec + '秒）</h1>\n<button type="button" id="btn">スタート</button>\n<p id="msg">ボタンを連打してね</p>', js));
    });
  });
  var TYPING_SETS = [
    ['くだもの', ['りんご', 'みかん', 'ぶどう', 'いちご', 'めろん']],
    ['動物', ['いぬ', 'ねこ', 'うさぎ', 'ぱんだ', 'きりん']],
    ['色', ['あか', 'あお', 'みどり', 'きいろ', 'むらさき']],
    ['天気', ['はれ', 'あめ', 'くもり', 'ゆき', 'かぜ']],
    ['学校', ['こくご', 'さんすう', 'りか', 'しゃかい', 'おんがく']]
  ];
  TYPING_SETS.slice(0, 1).forEach(function (s, si) {
    [THEMES[0]].forEach(function (t) {
      var name = 'タイピング練習';
      var js = 'var words = ' + JSON.stringify(s[1]) + ';\nvar idx = 0;\nvar score = 0;\n' +
        "var word = document.getElementById('word');\nvar box = document.getElementById('box');\nvar msg = document.getElementById('msg');\n" +
        'function show() {\n  if (idx >= words.length) { word.textContent = \'おわり！\'; msg.textContent = words.length + \'問中 \' + score + \'問できました\'; box.disabled = true; return; }\n  word.textContent = words[idx];\n  box.value = \'\';\n  box.focus();\n}\n' +
        "box.addEventListener('input', function () {\n  if (box.value === words[idx]) { score++; idx++; msg.textContent = '正解！'; show(); }\n});\nshow();";
      add(GAME, name, page(name, base(t) + 'body { text-align: center; } #word { font-size: 48px; font-weight: bold; color: ' + t.main + '; } #msg { font-size: 20px; font-weight: bold; }',
        '<h1>タイピング練習（' + s[0] + '）</h1>\n<div id="word"></div>\n<input id="box" type="text" placeholder="ここに入力">\n<p id="msg"></p>', js));
    });
  });
  sample(GAME, '○×ゲーム', function (t, name) {
    var js = "var board = ['', '', '', '', '', '', '', '', ''];\nvar over = false;\nvar msg = document.getElementById('msg');\nvar cells = document.querySelectorAll('.cell');\nvar lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];\nfunction winner() {\n  for (var i = 0; i < lines.length; i++) {\n    var a = lines[i][0], b = lines[i][1], c = lines[i][2];\n    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];\n  }\n  return board.indexOf('') < 0 ? 'draw' : '';\n}\nfunction draw() { cells.forEach(function (c, i) { c.textContent = board[i]; }); }\ncells.forEach(function (c, i) {\n  c.addEventListener('click', function () {\n    if (over || board[i]) return;\n    board[i] = '○';\n    var w = winner();\n    if (!w) {\n      var empty = [];\n      board.forEach(function (v, j) { if (!v) empty.push(j); });\n      board[empty[Math.floor(Math.random() * empty.length)]] = '×';\n      w = winner();\n    }\n    draw();\n    if (w === '○') { msg.textContent = 'あなたの勝ち！'; over = true; }\n    else if (w === '×') { msg.textContent = '相手の勝ち'; over = true; }\n    else if (w === 'draw') { msg.textContent = '引き分け'; over = true; }\n  });\n});";
    var cells = '';
    for (var i = 0; i < 9; i++) cells += '<button type="button" class="cell"></button>';
    return page(name, base(t) + 'body { text-align: center; } #board { display: grid; grid-template-columns: repeat(3, 84px); gap: 8px; justify-content: center; margin: 16px 0; } .cell { height: 84px; font-size: 44px; background: ' + t.sub + '; color: ' + t.text + '; } #msg { font-size: 22px; font-weight: bold; color: ' + t.main + '; }',
      '<h1>○×ゲーム</h1>\n<p>あなたは○、相手（コンピュータ）は×です。</p>\n<div id="board">' + cells + '</div>\n<p id="msg"></p>', js);
  });
  sample(GAME, '色当てゲーム', function (t, name) {
    var js = "var colors = [['あか', '#ef5350'], ['あお', '#42a5f5'], ['みどり', '#66bb6a'], ['きいろ', '#ffee58'], ['むらさき', '#ab47bc'], ['オレンジ', '#ffa726']];\nvar answer = 0;\nvar score = 0;\nvar box = document.getElementById('box');\nvar msg = document.getElementById('msg');\nvar choices = document.getElementById('choices');\nfunction next() {\n  answer = Math.floor(Math.random() * colors.length);\n  box.style.background = colors[answer][1];\n  choices.innerHTML = '';\n  colors.forEach(function (c, i) {\n    var b = document.createElement('button');\n    b.type = 'button'; b.textContent = c[0]; b.style.margin = '5px';\n    b.addEventListener('click', function () {\n      if (i === answer) { score++; msg.textContent = '正解！スコア ' + score; }\n      else msg.textContent = 'ざんねん。「' + colors[answer][0] + '」でした';\n      setTimeout(next, 1000);\n    });\n    choices.appendChild(b);\n  });\n}\nnext();";
    return page(name, base(t) + 'body { text-align: center; } #box { width: 220px; height: 150px; margin: 18px auto; border-radius: 16px; } #msg { font-size: 20px; font-weight: bold; color: ' + t.main + '; }',
      '<h1>色当てゲーム</h1>\n<p>この色の名前は？</p>\n<div id="box"></div>\n<div id="choices"></div>\n<p id="msg"></p>', js);
  });

  
  var CHART = '📊 グラフ・可視化';
  function barChart(t, name, ds, horizontal) {
    var max = Math.max.apply(null, ds.items.map(function (x) { return x[1]; }));
    var rows = ds.items.map(function (x, i) {
      var pct = Math.round(x[1] / max * 100);
      if (horizontal) {
        return '<div style="display:flex;align-items:center;gap:10px;margin:8px 0"><span style="width:90px;text-align:right">' + x[0] + '</span><div style="flex:1;background:#eeeeee;border-radius:6px"><div style="width:' + pct + '%;background:' + CHART_COLORS[i % CHART_COLORS.length] + ';height:26px;border-radius:6px"></div></div><b>' + x[1] + ds.unit + '</b></div>';
      }
      return '<div style="flex:1;text-align:center"><div style="height:200px;display:flex;align-items:flex-end;justify-content:center"><div style="width:56%;height:' + pct + '%;background:' + CHART_COLORS[i % CHART_COLORS.length] + ';border-radius:6px 6px 0 0"></div></div><div>' + x[0] + '</div><b>' + x[1] + ds.unit + '</b></div>';
    }).join('\n');
    var body = horizontal ? rows : '<div style="display:flex;gap:10px;align-items:flex-end">' + rows + '</div>';
    return page(name, base(t), '<h1>' + ds.title + '</h1>\n' + body + '\n<p>数値を書き換えると棒の長さが変わります（%の計算を直してね）。</p>');
  }
  DATA_SETS.slice(0, 1).forEach(function (ds, di) {
    add(CHART, '棒グラフ（' + ds.title + '）', barChart(THEMES[0], '棒グラフ（' + ds.title + '）', ds, false));
    add(CHART, '横棒グラフ（' + ds.title + '）', barChart(THEMES[0], '横棒グラフ（' + ds.title + '）', ds, true));
    add(CHART, 'ランキング表示（' + ds.title + '）', (function () {
      var t = THEMES[0];
      var sorted = ds.items.slice().sort(function (a, b) { return b[1] - a[1]; });
      var medals = ['🥇', '🥈', '🥉'];
      var rows = sorted.map(function (x, i) {
        return '<li style="font-size:20px;margin:8px 0">' + (medals[i] || (i + 1) + '位') + ' ' + x[0] + '（' + x[1] + ds.unit + '）</li>';
      }).join('\n');
      return page('ランキング（' + ds.title + '）', base(t), '<h1>' + ds.title + 'ランキング</h1>\n<ol style="list-style:none;padding:0">\n' + rows + '\n</ol>');
    })());
  });
  function canvasChart(t, name, ds, kind) {
    var js = 'var items = ' + JSON.stringify(ds.items) + ';\n' +
      "var cv = document.getElementById('cv');\nvar ctx = cv.getContext('2d');\n" +
      'var colors = ' + JSON.stringify(CHART_COLORS) + ';\n' +
      'var max = Math.max.apply(null, items.map(function (x) { return x[1]; }));\n';
    if (kind === 'line') {
      js += "ctx.strokeStyle = '" + t.main + "'; ctx.lineWidth = 3; ctx.beginPath();\n" +
        'items.forEach(function (x, i) {\n  var px = 50 + i * (cv.width - 100) / (items.length - 1);\n  var py = cv.height - 50 - x[1] / max * (cv.height - 110);\n  if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);\n});\nctx.stroke();\n' +
        "ctx.fillStyle = '" + t.text + "'; ctx.font = '15px sans-serif'; ctx.textAlign = 'center';\n" +
        'items.forEach(function (x, i) {\n  var px = 50 + i * (cv.width - 100) / (items.length - 1);\n  var py = cv.height - 50 - x[1] / max * (cv.height - 110);\n  ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fillStyle = \'' + t.main + '\'; ctx.fill();\n  ctx.fillStyle = \'' + t.text + '\';\n  ctx.fillText(x[0], px, cv.height - 24);\n  ctx.fillText(String(x[1]), px, py - 14);\n});';
    } else if (kind === 'pie' || kind === 'donut') {
      js += 'var total = items.reduce(function (s, x) { return s + x[1]; }, 0);\nvar start = -Math.PI / 2;\n' +
        'items.forEach(function (x, i) {\n  var angle = x[1] / total * Math.PI * 2;\n  ctx.beginPath();\n  ctx.moveTo(220, 210);\n  ctx.arc(220, 210, 170, start, start + angle);\n  ctx.closePath();\n  ctx.fillStyle = colors[i % colors.length];\n  ctx.fill();\n  start += angle;\n});\n';
      if (kind === 'donut') js += "ctx.beginPath(); ctx.arc(220, 210, 92, 0, Math.PI * 2); ctx.fillStyle = '" + t.bg + "'; ctx.fill();\n";
      js += "ctx.font = '16px sans-serif';\n" +
        'items.forEach(function (x, i) {\n  ctx.fillStyle = colors[i % colors.length];\n  ctx.fillRect(430, 60 + i * 34, 18, 18);\n  ctx.fillStyle = \'' + t.text + '\';\n  ctx.fillText(x[0] + \' \' + x[1] + \'' + ds.unit + '\', 456, 75 + i * 34);\n});';
    } else if (kind === 'radar') {
      js += 'var cx = 320, cy = 220, R = 150;\nvar n = items.length;\n' +
        "ctx.strokeStyle = '#b0bec5';\nfor (var ring = 1; ring <= 4; ring++) {\n  ctx.beginPath();\n  for (var i = 0; i <= n; i++) {\n    var a = -Math.PI / 2 + i % n / n * Math.PI * 2;\n    var px = cx + Math.cos(a) * R * ring / 4;\n    var py = cy + Math.sin(a) * R * ring / 4;\n    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);\n  }\n  ctx.stroke();\n}\n" +
        "ctx.beginPath();\nitems.forEach(function (x, i) {\n  var a = -Math.PI / 2 + i / n * Math.PI * 2;\n  var px = cx + Math.cos(a) * R * x[1] / max;\n  var py = cy + Math.sin(a) * R * x[1] / max;\n  if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);\n});\nctx.closePath();\nctx.fillStyle = '" + t.main + "'; ctx.globalAlpha = 0.45; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = '" + t.main + "'; ctx.lineWidth = 2; ctx.stroke();\n" +
        "ctx.fillStyle = '" + t.text + "'; ctx.font = '16px sans-serif'; ctx.textAlign = 'center';\n" +
        'items.forEach(function (x, i) {\n  var a = -Math.PI / 2 + i / n * Math.PI * 2;\n  ctx.fillText(x[0], cx + Math.cos(a) * (R + 26), cy + Math.sin(a) * (R + 26) + 5);\n});';
    }
    return page(name, base(t) + 'body { text-align: center; } canvas { max-width: 100%; }',
      '<h1>' + ds.title + '</h1>\n<canvas id="cv" width="640" height="440"></canvas>', js);
  }
  DATA_SETS.slice(0, 1).forEach(function (ds, di) {
    add(CHART, '折れ線グラフ（' + ds.title + '）', canvasChart(THEMES[0], '折れ線グラフ（' + ds.title + '）', ds, 'line'));
    add(CHART, '円グラフ（' + ds.title + '）', canvasChart(THEMES[0], '円グラフ（' + ds.title + '）', ds, 'pie'));
    add(CHART, 'ドーナツグラフ（' + ds.title + '）', canvasChart(THEMES[0], 'ドーナツグラフ（' + ds.title + '）', ds, 'donut'));
  });
  DATA_SETS.slice(0, 1).forEach(function (ds, di) {
    add(CHART, 'レーダーチャート（' + ds.title + '）', canvasChart(THEMES[0], 'レーダーチャート（' + ds.title + '）', ds, 'radar'));
  });
  [['テストの点数', 78]].forEach(function (g, gi) {
    [THEMES[0]].forEach(function (t) {
      var name = 'ゲージ表示';
      var js = 'var value = ' + g[1] + ';\n' +
        "var cv = document.getElementById('cv');\nvar ctx = cv.getContext('2d');\n" +
        "ctx.lineWidth = 34;\nctx.strokeStyle = '#e0e0e0';\nctx.beginPath(); ctx.arc(220, 220, 150, Math.PI, Math.PI * 2); ctx.stroke();\n" +
        "ctx.strokeStyle = '" + t.main + "';\nctx.beginPath(); ctx.arc(220, 220, 150, Math.PI, Math.PI + Math.PI * value / 100); ctx.stroke();\n" +
        "ctx.fillStyle = '" + t.text + "'; ctx.font = 'bold 54px sans-serif'; ctx.textAlign = 'center';\nctx.fillText(value + '%', 220, 215);";
      add(CHART, name, page(name, base(t) + 'body { text-align: center; } canvas { max-width: 100%; }',
        '<h1>' + g[0] + '</h1>\n<canvas id="cv" width="440" height="300"></canvas>', js));
    });
  });
  sample(CHART, '散布図', function (t, name) {
    var js = "var cv = document.getElementById('cv');\nvar ctx = cv.getContext('2d');\n" +
      "ctx.strokeStyle = '#90a4ae'; ctx.beginPath(); ctx.moveTo(50, 20); ctx.lineTo(50, 390); ctx.lineTo(610, 390); ctx.stroke();\n" +
      'for (var i = 0; i < 60; i++) {\n  var x = Math.random();\n  var y = x * 0.7 + Math.random() * 0.35;\n  ctx.beginPath();\n  ctx.arc(60 + x * 530, 380 - y * 340, 5, 0, Math.PI * 2);\n  ctx.fillStyle = \'' + t.main + '\';\n  ctx.globalAlpha = 0.65;\n  ctx.fill();\n}\nctx.globalAlpha = 1;';
    return page(name, base(t) + 'body { text-align: center; } canvas { max-width: 100%; }',
      '<h1>散布図</h1>\n<p>右上がりの傾向が見えますか？</p>\n<canvas id="cv" width="640" height="420"></canvas>', js);
  });
  sample(CHART, 'ヒートマップ', function (t, name) {
    var js = "var cv = document.getElementById('cv');\nvar ctx = cv.getContext('2d');\n" +
      'for (var y = 0; y < 8; y++) {\n  for (var x = 0; x < 12; x++) {\n    var v = Math.random();\n    ctx.fillStyle = \'rgba(' + (t.name === 'よる' ? '144,202,249' : '21,101,192') + ',\' + (0.12 + v * 0.88) + \')\';\n    ctx.fillRect(20 + x * 50, 20 + y * 50, 46, 46);\n  }\n}';
    return page(name, base(t) + 'body { text-align: center; } canvas { max-width: 100%; }',
      '<h1>ヒートマップ</h1>\n<p>色の濃さで大小を表します。</p>\n<canvas id="cv" width="640" height="440"></canvas>', js);
  });
  DATA_SETS.slice(0, 1).forEach(function (ds, di) {
    [THEMES[0]].forEach(function (t) {
      var name = '積み上げ棒グラフ（' + ds.title + '）';
      var total = ds.items.reduce(function (s, x) { return s + x[1]; }, 0);
      var segs = ds.items.map(function (x, i) {
        var pct = (x[1] / total * 100).toFixed(1);
        return '<div style="width:' + pct + '%;background:' + CHART_COLORS[i % CHART_COLORS.length] + ';color:#fff;text-align:center;padding:12px 0;font-size:14px">' + x[0] + '<br>' + pct + '%</div>';
      }).join('');
      add(CHART, name, page(name, base(t), '<h1>' + ds.title + 'の内訳</h1>\n<div style="display:flex;border-radius:10px;overflow:hidden">' + segs + '</div>'));
    });
  });

  
  var CALC = '🧮 計算ツール';
  sample(CALC, '電卓', function (t, name) {
    var js = "var disp = document.getElementById('disp');\nvar expr = '';\ndocument.querySelectorAll('.key').forEach(function (b) {\n  b.addEventListener('click', function () {\n    var k = b.textContent;\n    if (k === 'C') { expr = ''; }\n    else if (k === '=') {\n      try { expr = String(Function('return (' + expr + ')')()); }\n      catch (e) { expr = 'エラー'; }\n    } else { expr += k; }\n    disp.value = expr;\n  });\n});";
    var keys = ['7', '8', '9', '/', '4', '5', '6', '*', '1', '2', '3', '-', '0', '.', '=', '+', 'C'].map(function (k) {
      return '<button type="button" class="key" style="font-size:22px;padding:16px 0">' + k + '</button>';
    }).join('');
    return page(name, base(t) + '#disp { width: 300px; font-size: 28px; text-align: right; margin-bottom: 10px; } .keys { display: grid; grid-template-columns: repeat(4, 72px); gap: 8px; }',
      '<h1>電卓</h1>\n<input id="disp" type="text" readonly placeholder="0">\n<div class="keys">' + keys + '</div>', js);
  });
  function calcPage(t, name, title, fields, btnLabel, jsBody) {
    var js = "document.getElementById('btn').addEventListener('click', function () {\n" + jsBody + "\n});";
    return page(name, base(t) + 'label { display: block; margin: 12px 0 4px; font-weight: bold; } #msg { font-size: 22px; font-weight: bold; color: ' + t.main + '; }',
      '<h1>' + title + '</h1>\n' + fields + '\n<p><button type="button" id="btn">' + btnLabel + '</button></p>\n<p id="msg"></p>', js);
  }
  function num(id) { return "Number(document.getElementById('" + id + "').value)"; }
  sample(CALC, 'BMI計算', function (t, name) {
    return calcPage(t, name, 'BMI計算',
      '<label>身長（cm）</label><input id="h" type="number" value="160">\n<label>体重（kg）</label><input id="w" type="number" value="55">', '計算する',
      '  var h = ' + num('h') + ' / 100;\n  var bmi = ' + num('w') + ' / (h * h);\n  var word = bmi < 18.5 ? \'やせ型\' : bmi < 25 ? \'標準\' : \'肥満ぎみ\';\n  document.getElementById(\'msg\').textContent = \'BMI：\' + bmi.toFixed(1) + \'（\' + word + \'）\';');
  });
  var UNIT_SETS = [
    ['長さの単位変換', [['km', 1000], ['m', 1], ['cm', 0.01], ['mm', 0.001]]],
    ['重さの単位変換', [['t', 1000], ['kg', 1], ['g', 0.001]]],
    ['面積の単位変換', [['km²', 1000000], ['ha', 10000], ['a', 100], ['m²', 1]]],
    ['体積の単位変換', [['m³', 1000], ['L', 1], ['mL', 0.001]]],
    ['速さの単位変換', [['km/時', 1], ['m/秒', 3.6]]]
  ];
  UNIT_SETS.slice(0, 1).forEach(function (s, si) {
    [THEMES[0]].forEach(function (t) {
      var name = s[0];
      var opts = s[1].map(function (u, i) { return '<option value="' + i + '">' + u[0] + '</option>'; }).join('');
      var js = 'var units = ' + JSON.stringify(s[1]) + ';\n' +
        "function conv() {\n  var v = Number(document.getElementById('v').value);\n  var from = units[Number(document.getElementById('from').value)];\n  var to = units[Number(document.getElementById('to').value)];\n  var result = v * from[1] / to[1];\n  document.getElementById('msg').textContent = v + ' ' + from[0] + ' = ' + result + ' ' + to[0];\n}\n" +
        "['v', 'from', 'to'].forEach(function (id) { document.getElementById(id).addEventListener('input', conv); });\nconv();";
      add(CALC, name, page(name, base(t) + '#msg { font-size: 22px; font-weight: bold; color: ' + t.main + '; }',
        '<h1>' + s[0] + '</h1>\n<input id="v" type="number" value="1"> <select id="from">' + opts + '</select> → <select id="to">' + opts + '</select>\n<p id="msg"></p>', js));
    });
  });
  sample(CALC, '温度変換（℃と℉）', function (t, name) {
    var js = "var c = document.getElementById('c');\nvar f = document.getElementById('f');\nc.addEventListener('input', function () { f.value = (Number(c.value) * 9 / 5 + 32).toFixed(1); });\nf.addEventListener('input', function () { c.value = ((Number(f.value) - 32) * 5 / 9).toFixed(1); });";
    return page(name, base(t), '<h1>温度変換</h1>\n<p><input id="c" type="number" value="25"> ℃ ＝ <input id="f" type="number" value="77"> ℉</p>', js);
  });
  sample(CALC, '割引計算', function (t, name) {
    return calcPage(t, name, '割引計算',
      '<label>元の値段（円）</label><input id="p" type="number" value="1000">\n<label>割引率（%）</label><input id="r" type="number" value="20">', '計算する',
      '  var result = Math.round(' + num('p') + ' * (1 - ' + num('r') + ' / 100));\n  document.getElementById(\'msg\').textContent = \'割引後は \' + result + \' 円です\';');
  });
  sample(CALC, '税込計算', function (t, name) {
    return calcPage(t, name, '税込計算（消費税10%）',
      '<label>税抜き価格（円）</label><input id="p" type="number" value="1000">', '計算する',
      '  var tax = Math.floor(' + num('p') + ' * 0.1);\n  document.getElementById(\'msg\').textContent = \'税込 \' + (' + num('p') + ' + tax) + \' 円（税 \' + tax + \' 円）\';');
  });
  sample(CALC, '割り勘計算', function (t, name) {
    return calcPage(t, name, '割り勘計算',
      '<label>合計（円）</label><input id="p" type="number" value="5000">\n<label>人数</label><input id="n" type="number" value="3">', '計算する',
      '  var each = Math.ceil(' + num('p') + ' / ' + num('n') + ' / 10) * 10;\n  document.getElementById(\'msg\').textContent = \'1人 \' + each + \' 円（10円単位で切り上げ）\';');
  });
  sample(CALC, '年齢計算', function (t, name) {
    return calcPage(t, name, '年齢計算',
      '<label>生年月日</label><input id="d" type="date" value="2010-04-01">', '計算する',
      "  var birth = new Date(document.getElementById('d').value);\n  var now = new Date();\n  var age = now.getFullYear() - birth.getFullYear();\n  var m = now.getMonth() - birth.getMonth();\n  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;\n  document.getElementById('msg').textContent = '今は ' + age + ' 歳です';");
  });
  sample(CALC, '日数計算', function (t, name) {
    return calcPage(t, name, '日数計算',
      '<label>開始日</label><input id="a" type="date">\n<label>終了日</label><input id="b" type="date">', '計算する',
      "  var a = new Date(document.getElementById('a').value);\n  var b = new Date(document.getElementById('b').value);\n  var days = Math.round((b - a) / 86400000);\n  document.getElementById('msg').textContent = '差は ' + days + ' 日です';");
  });
  sample(CALC, '利息計算（複利）', function (t, name) {
    return calcPage(t, name, '利息計算（複利）',
      '<label>元金（円）</label><input id="p" type="number" value="100000">\n<label>年利（%）</label><input id="r" type="number" value="3">\n<label>年数</label><input id="y" type="number" value="10">', '計算する',
      '  var result = Math.round(' + num('p') + ' * Math.pow(1 + ' + num('r') + ' / 100, ' + num('y') + '));\n  document.getElementById(\'msg\').textContent = ' + num('y') + ' + \'年後は約 \' + result.toLocaleString() + \' 円\';');
  });
  sample(CALC, '燃費計算', function (t, name) {
    return calcPage(t, name, '燃費計算',
      '<label>走った距離（km）</label><input id="d" type="number" value="300">\n<label>使った燃料（L）</label><input id="f" type="number" value="20">', '計算する',
      '  var result = ' + num('d') + ' / ' + num('f') + ';\n  document.getElementById(\'msg\').textContent = \'燃費は 1L あたり \' + result.toFixed(1) + \' km\';');
  });
  sample(CALC, 'ランニングペース計算', function (t, name) {
    return calcPage(t, name, 'ペース計算',
      '<label>距離（km）</label><input id="d" type="number" value="5">\n<label>時間（分）</label><input id="m" type="number" value="30">', '計算する',
      '  var pace = ' + num('m') + ' / ' + num('d') + ';\n  var min = Math.floor(pace);\n  var sec = Math.round((pace - min) * 60);\n  document.getElementById(\'msg\').textContent = \'1km あたり \' + min + \'分\' + sec + \'秒ペース\';');
  });
  sample(CALC, '2進数・16進数変換', function (t, name) {
    return calcPage(t, name, '進数変換',
      '<label>10進数の数</label><input id="v" type="number" value="42">', '変換する',
      '  var v = ' + num('v') + ';\n  document.getElementById(\'msg\').textContent = \'2進数：\' + v.toString(2) + \' ／ 16進数：\' + v.toString(16).toUpperCase();');
  });
  sample(CALC, 'パスワード生成', function (t, name) {
    return calcPage(t, name, 'パスワード生成（練習用）',
      '<label>長さ</label><input id="len" type="number" value="12" min="4" max="64">', '作る',
      "  var chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';\n  var len = " + num('len') + ";\n  var pw = '';\n  for (var i = 0; i < len; i++) pw += chars[Math.floor(Math.random() * chars.length)];\n  document.getElementById('msg').textContent = pw;");
  });
  var LOTTERY_SETS = [
    ['今日の担当決め', ['さくら', 'たろう', 'はな', 'けん', 'ゆき', 'そら']],
    ['席替え抽選', ['1番', '2番', '3番', '4番', '5番', '6番', '7番', '8番']],
    ['おやつ抽選', ['クッキー', 'プリン', 'ゼリー', 'チョコ', 'せんべい']],
    ['掃除当番抽選', ['教室', '廊下', 'トイレ', '玄関', '校庭']],
    ['発表順抽選', ['A班', 'B班', 'C班', 'D班', 'E班']]
  ];
  LOTTERY_SETS.slice(0, 1).forEach(function (s, si) {
    [THEMES[0]].forEach(function (t) {
      var name = s[0];
      var js = 'var items = ' + JSON.stringify(s[1]) + ';\n' +
        "var msg = document.getElementById('msg');\ndocument.getElementById('btn').addEventListener('click', function () {\n  var count = 0;\n  var timer = setInterval(function () {\n    msg.textContent = items[Math.floor(Math.random() * items.length)];\n    count++;\n    if (count >= 16) { clearInterval(timer); msg.textContent += ' に決まり！'; }\n  }, 80);\n});";
      add(CALC, name, page(name, base(t) + 'body { text-align: center; } #msg { font-size: 44px; font-weight: bold; color: ' + t.main + '; min-height: 60px; }',
        '<h1>' + s[0] + '</h1>\n<p id="msg">？</p>\n<button type="button" id="btn">抽選する</button>', js));
    });
  });
  sample(CALC, '平均・合計・最大最小', function (t, name) {
    return calcPage(t, name, '平均・合計・最大・最小',
      '<label>数をカンマで区切って入力</label><input id="v" type="text" value="70,85,90,65,80" style="width:100%;max-width:420px">', '計算する',
      "  var nums = document.getElementById('v').value.split(',').map(Number).filter(function (x) { return !isNaN(x); });\n  var sum = nums.reduce(function (s, x) { return s + x; }, 0);\n  document.getElementById('msg').textContent = '合計 ' + sum + ' ／ 平均 ' + (sum / nums.length).toFixed(1) + ' ／ 最大 ' + Math.max.apply(null, nums) + ' ／ 最小 ' + Math.min.apply(null, nums);");
  });
  [7].forEach(function (dan, di) {
    var t = THEMES[0];
    var name = '九九表（7の段）';
    var rows = '';
    for (var i = 1; i <= 9; i++) rows += '<tr><td>' + dan + ' × ' + i + '</td><td><b>' + (dan * i) + '</b></td></tr>';
    add(CALC, name, page(name, base(t) + 'table { border-collapse: collapse; font-size: 20px; } td { border: 1.5px solid ' + t.main + '; padding: 8px 22px; text-align: center; }',
      '<h1>' + dan + 'の段</h1>\n<table>' + rows + '</table>'));
  });
  sample(CALC, '割合計算', function (t, name) {
    return calcPage(t, name, '割合計算',
      '<label>全体の数</label><input id="a" type="number" value="200">\n<label>比べる数</label><input id="b" type="number" value="50">', '計算する',
      '  var pct = ' + num('b') + ' / ' + num('a') + ' * 100;\n  document.getElementById(\'msg\').textContent = \'割合は \' + pct.toFixed(1) + \' % です\';');
  });
  sample(CALC, 'おつり計算', function (t, name) {
    return calcPage(t, name, 'おつり計算',
      '<label>値段（円）</label><input id="p" type="number" value="780">\n<label>出したお金（円）</label><input id="m" type="number" value="1000">', '計算する',
      '  var change = ' + num('m') + ' - ' + num('p') + ';\n  document.getElementById(\'msg\').textContent = change < 0 ? \'お金が足りません\' : \'おつりは \' + change + \' 円です\';');
  });
  sample(CALC, '素数判定', function (t, name) {
    return calcPage(t, name, '素数判定',
      '<label>調べる数</label><input id="v" type="number" value="97">', '判定する',
      '  var v = ' + num('v') + ';\n  var prime = v >= 2;\n  for (var i = 2; i * i <= v; i++) { if (v % i === 0) { prime = false; break; } }\n  document.getElementById(\'msg\').textContent = v + (prime ? \' は素数です\' : \' は素数ではありません\');');
  });

  
  var CLOCK = '🕐 時計・カレンダー';
  sample(CLOCK, 'デジタル時計（日付・曜日付き）', function (t, name) {
    var js = "function tick() {\n  var now = new Date();\n  function pad(n) { return String(n).padStart(2, '0'); }\n  document.getElementById('clock').textContent = pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());\n  var days = ['日', '月', '火', '水', '木', '金', '土'];\n  document.getElementById('date').textContent = now.getFullYear() + '年' + (now.getMonth() + 1) + '月' + now.getDate() + '日（' + days[now.getDay()] + '）';\n}\ntick();\nsetInterval(tick, 1000);";
    return page(name, base(t) + 'body { text-align: center; margin-top: 70px; } #clock { font-size: 72px; font-weight: bold; color: ' + t.main + '; letter-spacing: 3px; } #date { font-size: 22px; }',
      '<p id="date"></p>\n<div id="clock">--:--:--</div>', js);
  });
  sample(CLOCK, 'アナログ時計', function (t, name) {
    var js = "var cv = document.getElementById('cv');\nvar ctx = cv.getContext('2d');\nfunction hand(angle, len, width, color) {\n  ctx.beginPath();\n  ctx.moveTo(210, 210);\n  ctx.lineTo(210 + Math.cos(angle) * len, 210 + Math.sin(angle) * len);\n  ctx.strokeStyle = color;\n  ctx.lineWidth = width;\n  ctx.lineCap = 'round';\n  ctx.stroke();\n}\nfunction draw() {\n  var now = new Date();\n  ctx.clearRect(0, 0, 420, 420);\n  ctx.beginPath(); ctx.arc(210, 210, 195, 0, Math.PI * 2);\n  ctx.fillStyle = '" + t.sub + "'; ctx.fill();\n  ctx.strokeStyle = '" + t.main + "'; ctx.lineWidth = 6; ctx.stroke();\n  ctx.fillStyle = '" + t.text + "'; ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'center';\n  for (var i = 1; i <= 12; i++) {\n    var a = i / 12 * Math.PI * 2 - Math.PI / 2;\n    ctx.fillText(String(i), 210 + Math.cos(a) * 158, 210 + Math.sin(a) * 158 + 10);\n  }\n  var s = now.getSeconds() + now.getMilliseconds() / 1000;\n  var m = now.getMinutes() + s / 60;\n  var h = now.getHours() % 12 + m / 60;\n  hand(h / 12 * Math.PI * 2 - Math.PI / 2, 100, 10, '" + t.text + "');\n  hand(m / 60 * Math.PI * 2 - Math.PI / 2, 145, 6, '" + t.text + "');\n  hand(s / 60 * Math.PI * 2 - Math.PI / 2, 165, 3, '" + t.main + "');\n  requestAnimationFrame(draw);\n}\ndraw();";
    return page(name, base(t) + 'body { text-align: center; } canvas { max-width: 100%; }',
      '<h1>アナログ時計</h1>\n<canvas id="cv" width="420" height="420"></canvas>', js);
  });
  var COUNTDOWN_SETS = [
    ['お正月まで', '01-01'], ['クリスマスまで', '12-25'], ['夏休み（8月1日）まで', '08-01'],
    ['ハロウィンまで', '10-31'], ['桜の季節（4月1日）まで', '04-01']
  ];
  COUNTDOWN_SETS.slice(0, 1).forEach(function (s, si) {
    [THEMES[0]].forEach(function (t) {
      var name = 'カウントダウン（' + s[0] + '）';
      var js = "var md = '" + s[1] + "';\nfunction tick() {\n  var now = new Date();\n  var target = new Date(now.getFullYear() + '-' + md + 'T00:00:00');\n  if (target <= now) target = new Date((now.getFullYear() + 1) + '-' + md + 'T00:00:00');\n  var diff = target - now;\n  var days = Math.floor(diff / 86400000);\n  var hours = Math.floor(diff / 3600000) % 24;\n  var mins = Math.floor(diff / 60000) % 60;\n  var secs = Math.floor(diff / 1000) % 60;\n  document.getElementById('msg').textContent = 'あと ' + days + '日 ' + hours + '時間 ' + mins + '分 ' + secs + '秒';\n}\ntick();\nsetInterval(tick, 1000);";
      add(CLOCK, name, page(name, base(t) + 'body { text-align: center; margin-top: 70px; } #msg { font-size: 38px; font-weight: bold; color: ' + t.main + '; }',
        '<h1>' + s[0] + '</h1>\n<p id="msg"></p>', js));
    });
  });
  sample(CLOCK, 'ストップウォッチ', function (t, name) {
    var js = "var startAt = 0;\nvar elapsed = 0;\nvar timer = null;\nvar disp = document.getElementById('disp');\nfunction show() {\n  var ms = elapsed + (timer ? Date.now() - startAt : 0);\n  var s = Math.floor(ms / 1000);\n  disp.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + '.' + Math.floor(ms % 1000 / 10);\n}\ndocument.getElementById('start').addEventListener('click', function () {\n  if (timer) return;\n  startAt = Date.now();\n  timer = setInterval(show, 30);\n});\ndocument.getElementById('stop').addEventListener('click', function () {\n  if (!timer) return;\n  elapsed += Date.now() - startAt;\n  clearInterval(timer);\n  timer = null;\n  show();\n});\ndocument.getElementById('reset').addEventListener('click', function () {\n  clearInterval(timer);\n  timer = null;\n  elapsed = 0;\n  show();\n});\nshow();";
    return page(name, base(t) + 'body { text-align: center; } #disp { font-size: 64px; font-weight: bold; color: ' + t.main + '; } button { margin: 5px; }',
      '<h1>ストップウォッチ</h1>\n<div id="disp">0:00.0</div>\n<button type="button" id="start">スタート</button><button type="button" id="stop">ストップ</button><button type="button" id="reset">リセット</button>', js);
  });
  [5].forEach(function (min, mi) {
    [THEMES[0]].forEach(function (t) {
      var name = 'タイマー（5分）';
      var js = 'var total = ' + min + ' * 60;\nvar left = total;\nvar timer = null;\n' +
        "var disp = document.getElementById('disp');\nvar msg = document.getElementById('msg');\n" +
        "function show() { disp.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'); }\n" +
        "document.getElementById('start').addEventListener('click', function () {\n  if (timer) return;\n  msg.textContent = '';\n  timer = setInterval(function () {\n    left--;\n    show();\n    if (left <= 0) {\n      clearInterval(timer);\n      timer = null;\n      msg.textContent = '時間です！';\n      left = total;\n    }\n  }, 1000);\n});\nshow();";
      add(CLOCK, name, page(name, base(t) + 'body { text-align: center; } #disp { font-size: 72px; font-weight: bold; color: ' + t.main + '; } #msg { font-size: 26px; font-weight: bold; }',
        '<h1>' + min + '分タイマー</h1>\n<div id="disp"></div>\n<button type="button" id="start">スタート</button>\n<p id="msg"></p>', js));
    });
  });
  sample(CLOCK, 'カレンダー（月送り付き）', function (t, name) {
    var js = "var now = new Date();\nvar year = now.getFullYear();\nvar month = now.getMonth();\nvar title = document.getElementById('title');\nvar body = document.getElementById('body');\nfunction draw() {\n  title.textContent = year + '年' + (month + 1) + '月';\n  var first = new Date(year, month, 1).getDay();\n  var last = new Date(year, month + 1, 0).getDate();\n  var html = '';\n  var day = 1;\n  for (var row = 0; row < 6 && day <= last; row++) {\n    html += '<tr>';\n    for (var col = 0; col < 7; col++) {\n      if ((row === 0 && col < first) || day > last) html += '<td></td>';\n      else {\n        var today = year === now.getFullYear() && month === now.getMonth() && day === now.getDate();\n        html += '<td' + (today ? ' class=\"today\"' : '') + '>' + day + '</td>';\n        day++;\n      }\n    }\n    html += '</tr>';\n  }\n  body.innerHTML = html;\n}\ndocument.getElementById('prev').addEventListener('click', function () { month--; if (month < 0) { month = 11; year--; } draw(); });\ndocument.getElementById('next').addEventListener('click', function () { month++; if (month > 11) { month = 0; year++; } draw(); });\ndraw();";
    return page(name, base(t) + 'body { text-align: center; } table { margin: 14px auto; border-collapse: collapse; font-size: 19px; } th, td { border: 1.5px solid ' + t.main + '; width: 52px; height: 44px; text-align: center; } th { background: ' + t.sub + '; } .today { background: ' + t.main + '; color: #fff; font-weight: bold; } button { margin: 4px; }',
      '<h1 id="title"></h1>\n<button type="button" id="prev">◀ 前の月</button><button type="button" id="next">次の月 ▶</button>\n<table><thead><tr><th>日</th><th>月</th><th>火</th><th>水</th><th>木</th><th>金</th><th>土</th></tr></thead><tbody id="body"></tbody></table>', js);
  });
  sample(CLOCK, 'ポモドーロタイマー', function (t, name) {
    var js = "var mode = 'work';\nvar left = 25 * 60;\nvar timer = null;\nvar disp = document.getElementById('disp');\nvar msg = document.getElementById('msg');\nfunction show() { disp.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'); }\ndocument.getElementById('start').addEventListener('click', function () {\n  if (timer) return;\n  timer = setInterval(function () {\n    left--;\n    show();\n    if (left <= 0) {\n      mode = mode === 'work' ? 'rest' : 'work';\n      left = mode === 'work' ? 25 * 60 : 5 * 60;\n      msg.textContent = mode === 'work' ? '集中タイム（25分）' : '休憩タイム（5分）';\n      show();\n    }\n  }, 1000);\n});\nshow();";
    return page(name, base(t) + 'body { text-align: center; } #disp { font-size: 72px; font-weight: bold; color: ' + t.main + '; } #msg { font-size: 22px; font-weight: bold; }',
      '<h1>ポモドーロタイマー</h1>\n<p>25分集中 → 5分休憩 をくり返します。</p>\n<div id="disp"></div>\n<button type="button" id="start">スタート</button>\n<p id="msg">集中タイム（25分）</p>', js);
  });
  var WORLD_SETS = [
    ['アジアの都市', [['東京', 9], ['ソウル', 9], ['北京', 8], ['バンコク', 7], ['デリー', 5.5]]],
    ['世界の都市', [['東京', 9], ['ロンドン', 0], ['パリ', 1], ['ニューヨーク', -5], ['シドニー', 10]]],
    ['アメリカの都市', [['ニューヨーク', -5], ['シカゴ', -6], ['デンバー', -7], ['ロサンゼルス', -8], ['ホノルル', -10]]]
  ];
  WORLD_SETS.slice(0, 1).forEach(function (s, si) {
    [THEMES[0]].forEach(function (t) {
      var name = '世界時計（' + s[0] + '）';
      var js = 'var cities = ' + JSON.stringify(s[1]) + ';\n' +
        "var list = document.getElementById('list');\nfunction tick() {\n  var now = new Date();\n  var utc = now.getTime() + now.getTimezoneOffset() * 60000;\n  list.innerHTML = cities.map(function (c) {\n    var d = new Date(utc + c[1] * 3600000);\n    function pad(n) { return String(n).padStart(2, '0'); }\n    return '<div class=\"card\" style=\"display:flex;justify-content:space-between\"><span>' + c[0] + '</span><b>' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()) + '</b></div>';\n  }).join('');\n}\ntick();\nsetInterval(tick, 1000);";
      add(CLOCK, name, page(name, base(t) + '#list { max-width: 440px; } .card { font-size: 20px; }',
        '<h1>世界時計（' + s[0] + '）</h1>\n<div id="list"></div>', js));
    });
  });

  
  var CANVAS = '🎨 画像・Canvas';
  sample(CANVAS, 'お絵描きキャンバス', function (t, name) {
    var js = "var cv = document.getElementById('cv');\nvar ctx = cv.getContext('2d');\nctx.fillStyle = '#ffffff';\nctx.fillRect(0, 0, cv.width, cv.height);\nctx.lineCap = 'round';\nvar drawing = false;\nfunction pos(e) {\n  var r = cv.getBoundingClientRect();\n  var src = e.touches ? e.touches[0] : e;\n  return { x: (src.clientX - r.left) * cv.width / r.width, y: (src.clientY - r.top) * cv.height / r.height };\n}\ncv.addEventListener('pointerdown', function (e) {\n  drawing = true;\n  var p = pos(e);\n  ctx.beginPath();\n  ctx.moveTo(p.x, p.y);\n});\ncv.addEventListener('pointermove', function (e) {\n  if (!drawing) return;\n  var p = pos(e);\n  ctx.strokeStyle = document.getElementById('color').value;\n  ctx.lineWidth = Number(document.getElementById('width').value);\n  ctx.lineTo(p.x, p.y);\n  ctx.stroke();\n});\nwindow.addEventListener('pointerup', function () { drawing = false; });\ndocument.getElementById('clear').addEventListener('click', function () {\n  ctx.fillStyle = '#ffffff';\n  ctx.fillRect(0, 0, cv.width, cv.height);\n});";
    return page(name, base(t) + 'canvas { border: 2px solid ' + t.main + '; border-radius: 10px; max-width: 100%; touch-action: none; background: #fff; }',
      '<h1>お絵描き</h1>\n<p>色 <input id="color" type="color" value="' + t.main + '"> 太さ <input id="width" type="range" min="1" max="24" value="4"> <button type="button" id="clear">消す</button></p>\n<canvas id="cv" width="640" height="440"></canvas>', js);
  });
  var SHAPE_SETS = [
    ['まるをたくさん', "for (var i = 0; i < 60; i++) {\n  ctx.beginPath();\n  ctx.arc(Math.random() * 640, Math.random() * 440, 6 + Math.random() * 34, 0, Math.PI * 2);\n  ctx.fillStyle = colors[i % colors.length];\n  ctx.globalAlpha = 0.65;\n  ctx.fill();\n}"],
    ['しかくをたくさん', "for (var i = 0; i < 50; i++) {\n  ctx.fillStyle = colors[i % colors.length];\n  ctx.globalAlpha = 0.7;\n  ctx.fillRect(Math.random() * 580, Math.random() * 380, 20 + Math.random() * 60, 20 + Math.random() * 60);\n}"],
    ['三角をたくさん', "for (var i = 0; i < 40; i++) {\n  var x = Math.random() * 600, y = Math.random() * 400, s = 24 + Math.random() * 50;\n  ctx.beginPath();\n  ctx.moveTo(x, y);\n  ctx.lineTo(x + s, y + s);\n  ctx.lineTo(x - s, y + s);\n  ctx.closePath();\n  ctx.fillStyle = colors[i % colors.length];\n  ctx.globalAlpha = 0.7;\n  ctx.fill();\n}"],
    ['線のアート', "for (var i = 0; i < 36; i++) {\n  ctx.beginPath();\n  ctx.moveTo(Math.random() * 640, Math.random() * 440);\n  ctx.lineTo(Math.random() * 640, Math.random() * 440);\n  ctx.strokeStyle = colors[i % colors.length];\n  ctx.lineWidth = 2;\n  ctx.stroke();\n}"],
    ['同心円', "for (var r = 200; r > 0; r -= 22) {\n  ctx.beginPath();\n  ctx.arc(320, 220, r, 0, Math.PI * 2);\n  ctx.fillStyle = colors[Math.floor(r / 22) % colors.length];\n  ctx.fill();\n}"],
    ['市松模様', "for (var y = 0; y < 11; y++) {\n  for (var x = 0; x < 16; x++) {\n    ctx.fillStyle = (x + y) % 2 === 0 ? MAIN : '#ffffff';\n    ctx.fillRect(x * 40, y * 40, 40, 40);\n  }\n}"]
  ];
  SHAPE_SETS.slice(0, 1).forEach(function (s, si) {
    [THEMES[0]].forEach(function (t) {
      var name = 'Canvas図形（' + s[0] + '）';
      var js = "var cv = document.getElementById('cv');\nvar ctx = cv.getContext('2d');\nvar colors = " + JSON.stringify(CHART_COLORS) + ';\n' +
        s[1].split('MAIN').join("'" + t.main + "'") + '\nctx.globalAlpha = 1;';
      add(CANVAS, name, page(name, base(t) + 'body { text-align: center; } canvas { border-radius: 12px; max-width: 100%; background: #fff; }',
        '<h1>' + s[0] + '</h1>\n<canvas id="cv" width="640" height="440"></canvas>\n<p>開き直すと模様が変わります。</p>', js));
    });
  });
  sample(CANVAS, 'グラデーション生成', function (t, name) {
    var js = "function draw() {\n  var a = document.getElementById('a').value;\n  var b = document.getElementById('b').value;\n  var angle = document.getElementById('angle').value;\n  var css = 'linear-gradient(' + angle + 'deg, ' + a + ', ' + b + ')';\n  document.getElementById('box').style.background = css;\n  document.getElementById('code').textContent = 'background: ' + css + ';';\n}\n['a', 'b', 'angle'].forEach(function (id) { document.getElementById(id).addEventListener('input', draw); });\ndraw();";
    return page(name, base(t) + '#box { height: 240px; border-radius: 14px; margin: 14px 0; } code { font-size: 16px; }',
      '<h1>グラデーション生成</h1>\n<p>色1 <input id="a" type="color" value="' + t.main + '"> 色2 <input id="b" type="color" value="#ffee58"> 向き <input id="angle" type="range" min="0" max="360" value="45"></p>\n<div id="box"></div>\n<code id="code"></code>', js);
  });
  sample(CANVAS, 'カラーパレット生成', function (t, name) {
    var js = "var box = document.getElementById('box');\nfunction make() {\n  box.innerHTML = '';\n  for (var i = 0; i < 5; i++) {\n    var h = Math.floor(Math.random() * 360);\n    var color = 'hsl(' + h + ', 70%, 60%)';\n    var d = document.createElement('div');\n    d.style.cssText = 'flex:1;height:200px;border-radius:12px;background:' + color + ';display:flex;align-items:flex-end;justify-content:center;color:#fff;font-weight:bold;padding-bottom:10px';\n    d.textContent = color;\n    box.appendChild(d);\n  }\n}\ndocument.getElementById('btn').addEventListener('click', make);\nmake();";
    return page(name, base(t) + '#box { display: flex; gap: 10px; margin: 14px 0; }',
      '<h1>カラーパレット</h1>\n<div id="box"></div>\n<button type="button" id="btn">作り直す</button>', js);
  });
  sample(CANVAS, 'パーティクル（クリックで爆発）', function (t, name) {
    var js = "var cv = document.getElementById('cv');\nvar ctx = cv.getContext('2d');\nvar parts = [];\nvar colors = " + JSON.stringify(CHART_COLORS) + ";\ncv.addEventListener('pointerdown', function (e) {\n  var r = cv.getBoundingClientRect();\n  var x = (e.clientX - r.left) * cv.width / r.width;\n  var y = (e.clientY - r.top) * cv.height / r.height;\n  for (var i = 0; i < 42; i++) {\n    var a = Math.random() * Math.PI * 2;\n    var sp = 1 + Math.random() * 4;\n    parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 50 + Math.random() * 30, color: colors[i % colors.length] });\n  }\n});\nfunction draw() {\n  ctx.fillStyle = 'rgba(38,50,56,0.25)';\n  ctx.fillRect(0, 0, cv.width, cv.height);\n  parts = parts.filter(function (p) { return p.life > 0; });\n  parts.forEach(function (p) {\n    p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.life--;\n    ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, Math.PI * 2);\n    ctx.fillStyle = p.color; ctx.fill();\n  });\n  requestAnimationFrame(draw);\n}\ndraw();";
    return page(name, base(t) + 'body { text-align: center; } canvas { background: #263238; border-radius: 14px; max-width: 100%; touch-action: none; }',
      '<h1>パーティクル</h1>\n<p>黒い画面をクリックしてね。</p>\n<canvas id="cv" width="640" height="440"></canvas>', js);
  });
  sample(CANVAS, 'フラクタルの木', function (t, name) {
    var js = "var cv = document.getElementById('cv');\nvar ctx = cv.getContext('2d');\nfunction branch(x, y, len, angle, depth) {\n  if (depth === 0) return;\n  var x2 = x + Math.cos(angle) * len;\n  var y2 = y + Math.sin(angle) * len;\n  ctx.beginPath();\n  ctx.moveTo(x, y);\n  ctx.lineTo(x2, y2);\n  ctx.strokeStyle = depth > 4 ? '#5d4037' : '" + t.main + "';\n  ctx.lineWidth = depth;\n  ctx.stroke();\n  branch(x2, y2, len * 0.76, angle - 0.42, depth - 1);\n  branch(x2, y2, len * 0.76, angle + 0.42, depth - 1);\n}\nbranch(320, 430, 105, -Math.PI / 2, 9);";
    return page(name, base(t) + 'body { text-align: center; } canvas { background: ' + t.sub + '; border-radius: 14px; max-width: 100%; }',
      '<h1>フラクタルの木</h1>\n<canvas id="cv" width="640" height="460"></canvas>', js);
  });
  sample(CANVAS, 'ランダムアート', function (t, name) {
    var js = "var cv = document.getElementById('cv');\nvar ctx = cv.getContext('2d');\nvar colors = " + JSON.stringify(CHART_COLORS) + ";\nfunction make() {\n  ctx.fillStyle = '#ffffff';\n  ctx.fillRect(0, 0, 640, 440);\n  for (var i = 0; i < 26; i++) {\n    ctx.globalAlpha = 0.55;\n    ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];\n    if (Math.random() < 0.5) {\n      ctx.beginPath();\n      ctx.arc(Math.random() * 640, Math.random() * 440, 14 + Math.random() * 70, 0, Math.PI * 2);\n      ctx.fill();\n    } else {\n      ctx.fillRect(Math.random() * 560, Math.random() * 360, 30 + Math.random() * 110, 30 + Math.random() * 110);\n    }\n  }\n  ctx.globalAlpha = 1;\n}\ndocument.getElementById('btn').addEventListener('click', make);\nmake();";
    return page(name, base(t) + 'body { text-align: center; } canvas { border-radius: 12px; max-width: 100%; background: #fff; }',
      '<h1>ランダムアート</h1>\n<canvas id="cv" width="640" height="440"></canvas>\n<p><button type="button" id="btn">描き直す</button></p>', js);
  });
  [16].forEach(function (n, ni) {
    [THEMES[0]].forEach(function (t) {
      var name = 'ピクセルアート（' + n + '×' + n + '）';
      var js = 'var n = ' + n + ';\n' +
        "var board = document.getElementById('board');\nvar colorBox = document.getElementById('color');\nvar painting = false;\n" +
        'for (var i = 0; i < n * n; i++) {\n  var cell = document.createElement(\'div\');\n  cell.className = \'px\';\n  (function (c) {\n    c.addEventListener(\'pointerdown\', function () { painting = true; c.style.background = colorBox.value; });\n    c.addEventListener(\'pointerenter\', function () { if (painting) c.style.background = colorBox.value; });\n  })(cell);\n  board.appendChild(cell);\n}\n' +
        "window.addEventListener('pointerup', function () { painting = false; });\n" +
        "document.getElementById('clear').addEventListener('click', function () {\n  document.querySelectorAll('.px').forEach(function (c) { c.style.background = '#ffffff'; });\n});";
      var size = Math.floor(440 / n);
      add(CANVAS, name, page(name, base(t) + '#board { display: grid; grid-template-columns: repeat(' + n + ', ' + size + 'px); gap: 1px; margin: 14px 0; } .px { width: ' + size + 'px; height: ' + size + 'px; background: #ffffff; border: 1px solid #e0e0e0; box-sizing: border-box; cursor: pointer; }',
        '<h1>ピクセルアート（' + n + '×' + n + '）</h1>\n<p>色 <input id="color" type="color" value="' + t.main + '"> <button type="button" id="clear">全部消す</button></p>\n<div id="board"></div>', js));
    });
  });
  sample(CANVAS, '花火', function (t, name) {
    var js = "var cv = document.getElementById('cv');\nvar ctx = cv.getContext('2d');\nvar colors = " + JSON.stringify(CHART_COLORS) + ";\nvar parts = [];\nfunction launch() {\n  var x = 90 + Math.random() * (cv.width - 180);\n  var y = 70 + Math.random() * 180;\n  var color = colors[Math.floor(Math.random() * colors.length)];\n  for (var i = 0; i < 70; i++) {\n    var a = i / 70 * Math.PI * 2;\n    var sp = 1.6 + Math.random() * 2.6;\n    parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 55 + Math.random() * 25, color: color });\n  }\n}\nfunction draw() {\n  ctx.fillStyle = 'rgba(13,27,42,0.28)';\n  ctx.fillRect(0, 0, cv.width, cv.height);\n  parts = parts.filter(function (p) { return p.life > 0; });\n  parts.forEach(function (p) {\n    p.x += p.vx; p.y += p.vy; p.vy += 0.035; p.life--;\n    ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2);\n    ctx.fillStyle = p.color; ctx.fill();\n  });\n  requestAnimationFrame(draw);\n}\nlaunch();\nsetInterval(launch, 1400);\ndraw();";
    return page(name, base(t) + 'body { text-align: center; } canvas { background: #0d1b2a; border-radius: 14px; max-width: 100%; }',
      '<h1>花火</h1>\n<canvas id="cv" width="640" height="440"></canvas>', js);
  });
  sample(CANVAS, '迷路生成', function (t, name) {
    var js = "var cv = document.getElementById('cv');\nvar ctx = cv.getContext('2d');\nvar cols = 21, rows = 15, cell = 28;\nvar visited = [];\nvar stack = [];\nfor (var y = 0; y < rows; y++) { visited.push([]); for (var x = 0; x < cols; x++) visited[y].push(false); }\nctx.fillStyle = '" + t.main + "';\nctx.fillRect(0, 0, cols * cell, rows * cell);\nfunction carve(x, y) {\n  visited[y][x] = true;\n  ctx.fillStyle = '#ffffff';\n  ctx.fillRect(x * cell + 2, y * cell + 2, cell - 4, cell - 4);\n  var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];\n  dirs.sort(function () { return Math.random() - 0.5; });\n  dirs.forEach(function (d) {\n    var nx = x + d[0] * 2, ny = y + d[1] * 2;\n    if (nx > 0 && ny > 0 && nx < cols && ny < rows && !visited[ny][nx]) {\n      ctx.fillRect((x + d[0]) * cell + 2, (y + d[1]) * cell + 2, cell - 4, cell - 4);\n      carve(nx, ny);\n    }\n  });\n}\ncarve(1, 1);\nctx.fillStyle = '#ef5350';\nctx.beginPath(); ctx.arc(cell * 1.5, cell * 1.5, 8, 0, Math.PI * 2); ctx.fill();\nctx.fillStyle = '#66bb6a';\nctx.beginPath(); ctx.arc(cell * (cols - 1.5), cell * (rows - 1.5), 8, 0, Math.PI * 2); ctx.fill();";
    return page(name, base(t) + 'body { text-align: center; } canvas { border-radius: 10px; max-width: 100%; }',
      '<h1>迷路</h1>\n<p>赤から緑まで行けるかな？開き直すと迷路が変わります。</p>\n<canvas id="cv" width="588" height="420"></canvas>', js);
  });

  
  var TEXT = '✏️ テキスト効果';
  var TYPE_TEXTS = [
    'プログラミングを始めよう。', '今日はいい天気ですね。', '桜の花が咲きました。',
    '一歩ずつ進めば、きっとできる。', 'Hello, World!'
  ];
  TYPE_TEXTS.slice(0, 1).forEach(function (txt, i) {
    [THEMES[0]].forEach(function (t) {
      var name = 'タイプライター';
      var js = 'var text = ' + JSON.stringify(txt) + ';\nvar i = 0;\n' +
        "var el = document.getElementById('text');\nvar timer = setInterval(function () {\n  i++;\n  el.textContent = text.slice(0, i);\n  if (i >= text.length) clearInterval(timer);\n}, 130);";
      add(TEXT, name, page(name, base(t) + '#text { font-size: 34px; font-weight: bold; color: ' + t.main + '; min-height: 50px; margin-top: 70px; } .cursor { animation: blink 0.8s steps(1) infinite; } @keyframes blink { 50% { opacity: 0; } }',
        '<div><span id="text"></span><span class="cursor" style="font-size:34px">|</span></div>', js));
    });
  });
  sample(TEXT, 'ネオン文字', function (t, name) {
    return page(name, 'body { font-family: sans-serif; background: #101418; text-align: center; margin-top: 110px; } .neon { font-size: 58px; font-weight: bold; color: #ffffff; text-shadow: 0 0 6px ' + t.main + ', 0 0 18px ' + t.main + ', 0 0 42px ' + t.main + '; }',
      '<div class="neon">NEON</div>');
  });
  sample(TEXT, 'グラデーション文字', function (t, name) {
    return page(name, base(t) + 'body { text-align: center; margin-top: 90px; } .grad { font-size: 56px; font-weight: bold; background: linear-gradient(90deg, ' + t.main + ', #ffa726, #ec407a); -webkit-background-clip: text; background-clip: text; color: transparent; }',
      '<div class="grad">グラデーション</div>');
  });
  sample(TEXT, '影つき立体文字', function (t, name) {
    return page(name, base(t) + 'body { text-align: center; margin-top: 90px; } .shadow { font-size: 58px; font-weight: bold; color: ' + t.main + '; text-shadow: 3px 3px 0 ' + t.sub + ', 6px 6px 0 rgba(0,0,0,0.25); }',
      '<div class="shadow">立体文字</div>');
  });
  var VERTICAL_TEXTS = [
    '春の小川はさらさら行くよ。岸のすみれやれんげの花に。',
    '秋の夕日に照る山もみじ。濃いも薄いも数ある中に。',
    '夏は来ぬ。卯の花の匂う垣根に、ほととぎす早も来鳴きて。',
    '冬景色。さ霧消ゆる湊江の、舟に白し朝の霜。',
    '故郷。兎追いし彼の山、小鮒釣りし彼の川。'
  ];
  VERTICAL_TEXTS.slice(0, 1).forEach(function (txt, i) {
    [THEMES[0]].forEach(function (t) {
      var name = '縦書き文章';
      add(TEXT, name, page(name, base(t) + '.vertical { writing-mode: vertical-rl; font-size: 24px; line-height: 2; height: 70vh; margin: 20px auto; }',
        '<div class="vertical">' + txt + '</div>'));
    });
  });
  var RUBY_TEXTS = [
    '<ruby>桜<rt>さくら</rt></ruby>の<ruby>花<rt>はな</rt></ruby>が<ruby>咲<rt>さ</rt></ruby>きました。',
    '<ruby>今日<rt>きょう</rt></ruby>は<ruby>晴<rt>は</rt></ruby>れです。',
    '<ruby>図書館<rt>としょかん</rt></ruby>で<ruby>本<rt>ほん</rt></ruby>を<ruby>読<rt>よ</rt></ruby>みました。',
    '<ruby>電車<rt>でんしゃ</rt></ruby>に<ruby>乗<rt>の</rt></ruby>って<ruby>学校<rt>がっこう</rt></ruby>へ<ruby>行<rt>い</rt></ruby>きます。',
    '<ruby>宇宙<rt>うちゅう</rt></ruby>には<ruby>星<rt>ほし</rt></ruby>がたくさんあります。'
  ];
  RUBY_TEXTS.slice(0, 1).forEach(function (txt, i) {
    [THEMES[0]].forEach(function (t) {
      var name = 'ルビ付き文章';
      add(TEXT, name, page(name, base(t) + 'p { font-size: 30px; line-height: 2.2; margin-top: 70px; } rt { font-size: 14px; color: ' + t.main + '; }',
        '<p>' + txt + '</p>'));
    });
  });
  sample(TEXT, 'マーカーで線を引く', function (t, name) {
    return page(name, base(t) + 'p { font-size: 24px; line-height: 2; } mark { background: linear-gradient(transparent 55%, ' + t.sub + ' 55%); padding: 0 2px; }',
      '<h1>マーカー</h1>\n<p>大事なところに<mark>マーカーで線</mark>を引くと、<mark>目立って読みやすく</mark>なります。</p>');
  });
  var QUOTE_SETS = [
    ['元気が出る言葉', ['一歩ずつ進もう。', '失敗は成功のもと。', '今日できることを、今日やろう。', '笑う門には福来る。', '継続は力なり。']],
    ['ことわざ', ['猿も木から落ちる。', '石の上にも三年。', '七転び八起き。', '急がば回れ。', '塵も積もれば山となる。']],
    ['勉強の言葉', ['分からない所が、伸びる所。', '復習が一番の近道。', '小さな「できた」を集めよう。', '質問は学びの始まり。', '毎日少しずつが強い。']],
    ['季節の言葉', ['春はあけぼの。', '夏は夜。', '秋は夕暮れ。', '冬はつとめて。', '雪月花。']]
  ];
  QUOTE_SETS.slice(0, 1).forEach(function (s, si) {
    [THEMES[0]].forEach(function (t) {
      var name = 'ランダム名言（' + s[0] + '）';
      var js = 'var quotes = ' + JSON.stringify(s[1]) + ';\n' +
        "var el = document.getElementById('quote');\nfunction show() {\n  el.textContent = quotes[Math.floor(Math.random() * quotes.length)];\n}\ndocument.getElementById('btn').addEventListener('click', show);\nshow();";
      add(TEXT, name, page(name, base(t) + 'body { text-align: center; } #quote { font-size: 34px; font-weight: bold; color: ' + t.main + '; min-height: 90px; margin-top: 60px; }',
        '<h1>' + s[0] + '</h1>\n<div id="quote"></div>\n<button type="button" id="btn">次の言葉</button>', js));
    });
  });
  sample(TEXT, '文字を逆さま・回文チェック', function (t, name) {
    var js = "var box = document.getElementById('box');\nvar msg = document.getElementById('msg');\nbox.addEventListener('input', function () {\n  var v = box.value;\n  var rev = v.split('').reverse().join('');\n  msg.textContent = v === '' ? '' : '逆さま：' + rev + (v === rev ? '（回文です！）' : '');\n});";
    return page(name, base(t) + '#msg { font-size: 24px; font-weight: bold; color: ' + t.main + '; }',
      '<h1>文字を逆さま</h1>\n<p>例：「しんぶんし」「たけやぶやけた」</p>\n<input id="box" type="text" placeholder="文字を入力" style="width:100%;max-width:420px">\n<p id="msg"></p>', js);
  });
  sample(TEXT, '文字の大きさスライダー', function (t, name) {
    var js = "var slider = document.getElementById('size');\nvar text = document.getElementById('text');\nslider.addEventListener('input', function () {\n  text.style.fontSize = slider.value + 'px';\n});";
    return page(name, base(t) + '#text { font-weight: bold; color: ' + t.main + '; font-size: 32px; }',
      '<h1>文字の大きさ</h1>\n<input id="size" type="range" min="12" max="90" value="32">\n<p id="text">大きさが変わる文字</p>', js);
  });
  sample(TEXT, '太字・斜体・下線の見本', function (t, name) {
    return page(name, base(t) + 'p { font-size: 24px; line-height: 2; }',
      '<h1>文字の飾り</h1>\n<p><b>太字</b>、<i>斜体</i>、<u>下線</u>、<s>取り消し線</s>、<small>小さい文字</small>、<span style="color:' + t.main + '">色付き文字</span>、<span style="letter-spacing:8px">字間ひろめ</span></p>');
  });

  

  function S(cat, name, css, body, js) {
    add(cat, name, page(name, base(THEMES[0]) + css, body, js));
  }
S(LAYOUT, '固定ヘッダー（スクロール追従）', `
header{position:sticky;top:0;background:#1565c0;color:#fff;padding:14px 18px;border-radius:10px;display:flex;justify-content:space-between;z-index:10}
.sec{height:260px;margin:16px 0;padding:20px;border-radius:12px;background:#e8eef7}
`, `
<header><b>🍞 パン屋サイト</b><nav>ホーム　商品　店舗</nav></header>
<p>下へスクロールしても、青いヘッダーが上部に張り付きます（position: sticky）。</p>
<div class="sec">第1章　おすすめパン</div><div class="sec">第2章　新商品</div>
<div class="sec">第3章　店舗案内</div><div class="sec">第4章　お問い合わせ</div>
`, ``);
S(LAYOUT, '聖杯レイアウト（grid-template-areas）', `
.wrap{display:grid;gap:10px;grid-template-areas:"head head head" "nav main side" "foot foot foot";grid-template-columns:110px 1fr 110px}
.wrap>*{padding:22px 10px;border-radius:10px;text-align:center}
.h{grid-area:head;background:#1565c0;color:#fff}.n{grid-area:nav;background:#ffe0b2}
.m{grid-area:main;background:#e8eef7;min-height:180px}.s{grid-area:side;background:#c8e6c9}
.f{grid-area:foot;background:#37474f;color:#fff}
`, `
<p>名前を付けたエリアを地図のように並べる配置です。</p>
<div class="wrap"><div class="h">ヘッダー</div><div class="n">メニュー</div>
<div class="m">本文<br>ここが中心の記事です。</div><div class="s">広告・関連</div>
<div class="f">フッター</div></div>
`, ``);
S(LAYOUT, '段組み（columns）', `
.cols{columns:3;column-gap:28px;column-rule:1px solid #bbb;line-height:1.9;text-align:justify}
.cols h2{column-span:all;margin-top:0}
`, `
<div class="cols"><h2>📰 新聞のような段組み</h2>
<p>文章が1段目の下まで来ると、自動で2段目へ流れます。段の数を変えるだけで新聞や雑誌のような見た目になります。</p>
<p>長い文章を短い行に分けるので、目が横に大きく動かず読みやすくなります。縦の区切り線は column-rule で引いています。</p>
<p>見出しだけは column-span: all で全段を横切って表示しています。ブラウザが段の高さをそろえてくれるのも便利な点です。</p>
<p>昔は表や浮動配置で苦労した配置が、今は数行のCSSで実現できます。</p></div>
`, ``);
S(LAYOUT, '画面幅で変わるレスポンシブ', `
.boxes{display:flex;gap:12px}.boxes div{flex:1;padding:36px 8px;text-align:center;border-radius:12px;color:#fff}
.a{background:#ef5350}.b{background:#ffa726}.c{background:#42a5f5}
@media(max-width:560px){.boxes{flex-direction:column}.boxes div{padding:18px}}
#w{font-weight:bold}
`, `
<p>ブラウザの幅を狭くしてみてください。560px以下で横並びが縦並びに変わります。現在幅：<span id="w"></span>px</p>
<div class="boxes"><div class="a">赤の箱</div><div class="b">橙の箱</div><div class="c">青の箱</div></div>
`, `
function show(){document.getElementById('w').textContent=window.innerWidth;}
window.addEventListener('resize',show);show();
`);
S(LAYOUT, '表（table）の装飾', `
table{width:100%;border-collapse:collapse}th,td{padding:10px;border:1px solid #cfd8dc;text-align:left}
th{background:#1565c0;color:#fff}tbody tr:nth-child(even){background:#eef4fb}
tbody tr:hover{background:#fff3e0}td.num{text-align:right}
`, `
<h1>🍎 果物の価格表</h1>
<table><thead><tr><th>品名</th><th>産地</th><th>価格</th></tr></thead><tbody>
<tr><td>りんご</td><td>青森</td><td class="num">180円</td></tr>
<tr><td>みかん</td><td>愛媛</td><td class="num">120円</td></tr>
<tr><td>ぶどう</td><td>山梨</td><td class="num">650円</td></tr>
<tr><td>もも</td><td>福島</td><td class="num">420円</td></tr>
<tr><td>なし</td><td>千葉</td><td class="num">260円</td></tr>
</tbody></table><p>偶数行の色分けと、マウスを乗せた行の強調です。</p>
`, ``);
S(LAYOUT, '縦のタイムライン', `
.tl{position:relative;margin-left:18px;padding-left:34px;border-left:3px solid #90caf9}
.ev{position:relative;margin:0 0 28px}.ev::before{content:"";position:absolute;left:-45px;top:2px;width:16px;height:16px;border-radius:50%;background:#1565c0;border:3px solid #fff;box-shadow:0 0 0 2px #90caf9}
.ev b{color:#1565c0}
`, `
<h1>🚀 会社の歩み</h1><div class="tl">
<div class="ev"><b>2020年</b><br>会社を設立しました。</div>
<div class="ev"><b>2022年</b><br>新製品を発売し、利用者が1万人を突破。</div>
<div class="ev"><b>2024年</b><br>海外へ進出しました。</div>
<div class="ev"><b>2026年</b><br>社員が100人になりました。</div></div>
`, ``);
S(LAYOUT, 'パンくずリスト', `
.crumb{display:flex;flex-wrap:wrap;gap:6px;align-items:center;background:#eef4fb;padding:12px 16px;border-radius:10px}
.crumb a{color:#1565c0;text-decoration:none}.crumb a:hover{text-decoration:underline}
.sep{color:#999}.now{font-weight:bold}
`, `
<nav class="crumb"><a href="#" onclick="return go(this)">ホーム</a><span class="sep">›</span>
<a href="#" onclick="return go(this)">家電</a><span class="sep">›</span>
<a href="#" onclick="return go(this)">冷蔵庫</a><span class="sep">›</span>
<span class="now">省エネモデル X100</span></nav>
<p id="msg">今いる場所までの道筋を示すナビゲーションです。リンクを押してみてください。</p>
`, `
function go(a){document.getElementById('msg').textContent='「'+a.textContent+'」のページへ移動する想定です。';return false;}
`);
S(LAYOUT, 'ヒーローセクション', `
.hero{min-height:70vh;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;color:#fff;border-radius:16px;background:linear-gradient(160deg,#0d2b52,#1565c0 55%,#29b6f6)}
.hero h1{font-size:44px;margin:8px}.hero p{font-size:18px}
.hero button{background:#ffca28;color:#333;font-size:18px;padding:14px 34px;border-radius:999px}
`, `
<section class="hero"><div style="font-size:54px">🌌</div>
<h1>星空観察アプリ</h1><p>今夜見える星を、あなたの場所から案内します。</p>
<button onclick="document.getElementById('m').textContent='ダウンロード画面へ進む想定です。'">無料ではじめる</button>
<p id="m"></p></section>
`, ``);
S(LAYOUT, '左右分割画面', `
.split{display:flex;min-height:70vh;border-radius:14px;overflow:hidden}
.left{flex:1;background:#263238;color:#fff;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:24px}
.right{flex:1;background:#fff8e1;display:flex;flex-direction:column;justify-content:center;padding:28px}
@media(max-width:560px){.split{flex-direction:column}}
`, `
<div class="split"><div class="left"><div style="font-size:70px">☕</div><h1>カフェ分割画面</h1></div>
<div class="right"><h2>ようこそ</h2><p>左は写真やロゴ、右は説明やフォームという分割です。ログイン画面などでよく使われます。</p>
<button onclick="alert('注文画面へ進む想定です')">メニューを見る</button></div></div>
`, ``);
S(LAYOUT, '多段フッター', `
footer{background:#263238;color:#cfd8dc;border-radius:14px;padding:28px}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:20px}
footer h3{color:#fff;margin-top:0}footer a{display:block;color:#b0bec5;text-decoration:none;margin:7px 0}
footer a:hover{color:#fff}.bottom{border-top:1px solid #455a64;margin-top:22px;padding-top:14px;text-align:center}
`, `
<p>ページ本文の終わりに置く、複数列のフッターです。</p>
<footer><div class="cols">
<div><h3>会社</h3><a href="#">会社概要</a><a href="#">採用情報</a><a href="#">沿革</a></div>
<div><h3>製品</h3><a href="#">新製品</a><a href="#">価格</a><a href="#">サポート</a></div>
<div><h3>支援</h3><a href="#">よくある質問</a><a href="#">問い合わせ</a><a href="#">修理受付</a></div>
<div><h3>SNS</h3><a href="#">📷 写真</a><a href="#">🐦 投稿</a><a href="#">▶ 動画</a></div>
</div><div class="bottom">© 2026 サンプル会社　プライバシー　利用規約</div></footer>
`, ``);
S(FORM, 'メール形式チェック', `
.ok{color:#2e7d32;font-weight:bold}.ng{color:#c62828;font-weight:bold}
input{width:min(420px,90%)}
`, `
<h1>✉️ メール形式チェック</h1>
<p>入力するたびに「@」やドメインの形をその場で判定します。</p>
<input id="mail" type="text" placeholder="例：taro@example.co.jp">
<p id="msg">メールアドレスを入力してください。</p>
`, `
var inp=document.getElementById('mail'),msg=document.getElementById('msg');
inp.addEventListener('input',function(){
  var v=inp.value.trim();
  if(!v){msg.textContent='メールアドレスを入力してください。';msg.className='';return;}
  var good=/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(v);
  msg.textContent=good?'✅ 正しい形式です':'❌ 形式が正しくありません（@とドメインを確認）';
  msg.className=good?'ok':'ng';
});
`);
S(FORM, 'パスワード確認一致チェック', `
.ok{color:#2e7d32;font-weight:bold}.ng{color:#c62828;font-weight:bold}
label{display:block;margin:14px 0 4px}
`, `
<h1>🔐 パスワード確認</h1>
<label>パスワード</label><input id="p1" type="password">
<label>もう一度入力</label><input id="p2" type="password">
<p id="msg">2つが一致するか、その場で確認します。</p>
<button id="btn" disabled>登録する</button>
`, `
var p1=document.getElementById('p1'),p2=document.getElementById('p2');
var msg=document.getElementById('msg'),btn=document.getElementById('btn');
function check(){
  if(!p2.value){msg.textContent='確認用も入力してください。';msg.className='';btn.disabled=true;return;}
  var same=p1.value===p2.value&&p1.value.length>=4;
  msg.textContent=p1.value.length<4?'4文字以上にしてください。':(same?'✅ 一致しました':'❌ 一致しません');
  msg.className=same?'ok':'ng';btn.disabled=!same;
}
p1.addEventListener('input',check);p2.addEventListener('input',check);
btn.addEventListener('click',function(){msg.textContent='🎉 登録しました（想定）';});
`);
S(FORM, '複数ステップフォーム', `
.step{display:none}.step.on{display:block}
.bar{height:10px;background:#e0e0e0;border-radius:99px;overflow:hidden}
.bar i{display:block;height:100%;background:#1565c0;transition:width .3s}
label{display:block;margin:12px 0 4px}
`, `
<h1>📝 申込み（3ステップ）</h1>
<div class="bar"><i id="fill" style="width:33%"></i></div><p id="now">ステップ 1 / 3</p>
<div class="step on"><label>お名前</label><input id="name" placeholder="山田 太郎"></div>
<div class="step"><label>好きな色</label><select id="color"><option>青</option><option>赤</option><option>緑</option></select></div>
<div class="step"><h2>確認</h2><p id="sum"></p></div>
<p><button id="back" disabled>戻る</button> <button id="next">次へ</button></p>
`, `
var cur=0,steps=document.querySelectorAll('.step');
function draw(){
  steps.forEach(function(s,i){s.classList.toggle('on',i===cur);});
  document.getElementById('fill').style.width=((cur+1)/3*100)+'%';
  document.getElementById('now').textContent='ステップ '+(cur+1)+' / 3';
  document.getElementById('back').disabled=cur===0;
  document.getElementById('next').textContent=cur===2?'申し込む':'次へ';
  if(cur===2)document.getElementById('sum').textContent='名前：'+(document.getElementById('name').value||'（未入力）')+'／色：'+document.getElementById('color').value;
}
document.getElementById('next').onclick=function(){
  if(cur<2){cur++;draw();}else alert('申し込み完了（想定）');
};
document.getElementById('back').onclick=function(){if(cur>0){cur--;draw();}};
draw();
`);
S(FORM, '画像ファイルのプレビュー', `
#prev{max-width:100%;max-height:360px;border-radius:12px;display:none;margin-top:14px}
.drop{border:2px dashed #90caf9;border-radius:12px;padding:26px;text-align:center}
`, `
<h1>🖼️ 画像プレビュー</h1>
<div class="drop"><p>画像を選ぶと、送信前にここで確認できます。</p>
<input id="file" type="file" accept="image/*"></div>
<img id="prev" alt="選んだ画像のプレビュー"><p id="info"></p>
`, `
document.getElementById('file').addEventListener('change',function(e){
  var f=e.target.files[0];if(!f)return;
  var img=document.getElementById('prev');
  img.src=URL.createObjectURL(f);img.style.display='block';
  document.getElementById('info').textContent=f.name+'（'+Math.round(f.size/1024)+' KB）';
});
`);
S(FORM, '都道府県→市区町村の連動セレクト', `
label{display:block;margin:14px 0 4px}select{min-width:220px;padding:8px}
`, `
<h1>🗾 住所の連動セレクト</h1>
<p>都道府県を選ぶと、市区町村の候補が切り替わります。</p>
<label>都道府県</label><select id="pref"></select>
<label>市区町村</label><select id="city"></select>
<p id="out"></p>
`, `
var data={'東京都':['千代田区','新宿区','世田谷区','八王子市'],'大阪府':['大阪市','堺市','豊中市'],'栃木県':['宇都宮市','大田原市','那須塩原市'],'北海道':['札幌市','函館市','旭川市']};
var pref=document.getElementById('pref'),city=document.getElementById('city');
Object.keys(data).forEach(function(k){var o=document.createElement('option');o.textContent=k;pref.appendChild(o);});
function fill(){
  city.innerHTML='';
  data[pref.value].forEach(function(k){var o=document.createElement('option');o.textContent=k;city.appendChild(o);});
  show();
}
function show(){document.getElementById('out').textContent='選択中：'+pref.value+' '+city.value;}
pref.addEventListener('change',fill);city.addEventListener('change',show);fill();
`);
S(FORM, '全選択チェックボックス', `
label{display:block;margin:9px 0;font-size:17px}.all{font-weight:bold;border-bottom:1px solid #ccc;padding-bottom:9px}
`, `
<h1>✅ 全選択チェックボックス</h1>
<label class="all"><input type="checkbox" id="all"> すべて選択</label>
<label><input type="checkbox" class="item" value="りんご"> 🍎 りんご</label>
<label><input type="checkbox" class="item" value="みかん"> 🍊 みかん</label>
<label><input type="checkbox" class="item" value="ぶどう"> 🍇 ぶどう</label>
<label><input type="checkbox" class="item" value="もも"> 🍑 もも</label>
<p id="out">0個選択中</p>
`, `
var all=document.getElementById('all'),items=document.querySelectorAll('.item');
function show(){
  var picked=[];
  items.forEach(function(c){if(c.checked)picked.push(c.value);});
  document.getElementById('out').textContent=picked.length+'個選択中'+(picked.length?'：'+picked.join('、'):'');
  all.checked=picked.length===items.length;
  all.indeterminate=picked.length>0&&picked.length<items.length;
}
all.addEventListener('change',function(){items.forEach(function(c){c.checked=all.checked;});show();});
items.forEach(function(c){c.addEventListener('change',show);});show();
`);
S(FORM, 'ラジオで合計金額', `
label{display:block;margin:10px 0;font-size:17px}.total{font-size:26px;font-weight:bold;color:#1565c0}
`, `
<h1>🍔 セット注文</h1><h2>サイズ</h2>
<label><input type="radio" name="size" value="600" checked> 並 600円</label>
<label><input type="radio" name="size" value="800"> 大 800円</label>
<h2>飲み物</h2>
<label><input type="radio" name="drink" value="0" checked> なし 0円</label>
<label><input type="radio" name="drink" value="200"> ジュース 200円</label>
<label><input type="radio" name="drink" value="300"> クリームソーダ 300円</label>
<p class="total" id="total"></p>
`, `
function calc(){
  var s=+document.querySelector('input[name=size]:checked').value;
  var d=+document.querySelector('input[name=drink]:checked').value;
  document.getElementById('total').textContent='合計 '+(s+d).toLocaleString()+'円';
}
document.querySelectorAll('input[type=radio]').forEach(function(r){r.addEventListener('change',calc);});
calc();
`);
S(FORM, '表への行追加', `
table{width:100%;border-collapse:collapse;margin-top:14px}th,td{border:1px solid #ccc;padding:9px}
th{background:#e8eef7}.del{background:#ef5350}
`, `
<h1>🧾 明細への行追加</h1>
<input id="name" placeholder="品名"> <input id="price" type="number" placeholder="金額" style="width:110px">
<button id="add">行を追加</button>
<table><thead><tr><th>品名</th><th>金額</th><th></th></tr></thead><tbody id="body"></tbody></table>
<p id="sum">合計 0円</p>
`, `
var body=document.getElementById('body');
function sum(){
  var t=0;body.querySelectorAll('.p').forEach(function(td){t+=+td.dataset.v;});
  document.getElementById('sum').textContent='合計 '+t.toLocaleString()+'円';
}
document.getElementById('add').onclick=function(){
  var n=document.getElementById('name').value.trim(),p=+document.getElementById('price').value;
  if(!n||!p){alert('品名と金額を入れてください');return;}
  var tr=document.createElement('tr');
  var td1=document.createElement('td');td1.textContent=n;
  var td2=document.createElement('td');td2.className='p';td2.dataset.v=p;td2.textContent=p.toLocaleString()+'円';
  var td3=document.createElement('td'),b=document.createElement('button');
  b.textContent='削除';b.className='del';b.onclick=function(){tr.remove();sum();};
  td3.appendChild(b);tr.appendChild(td1);tr.appendChild(td2);tr.appendChild(td3);
  body.appendChild(tr);sum();
};
`);
S(FORM, '表のソート', `
table{width:100%;border-collapse:collapse}th,td{border:1px solid #ccc;padding:10px}
th{background:#1565c0;color:#fff;cursor:pointer;user-select:none}
`, `
<h1>🔃 表のソート</h1><p>見出しをクリックすると並び替えます。もう一度で逆順です。</p>
<table><thead><tr><th data-k="0">名前 ↕</th><th data-k="1">年齢 ↕</th><th data-k="2">得点 ↕</th></tr></thead>
<tbody id="body">
<tr><td>さくら</td><td>24</td><td>88</td></tr><tr><td>たろう</td><td>31</td><td>72</td></tr>
<tr><td>はな</td><td>19</td><td>95</td></tr><tr><td>けん</td><td>42</td><td>64</td></tr>
</tbody></table>
`, `
var dir={};
document.querySelectorAll('th').forEach(function(th){
  th.onclick=function(){
    var k=+th.dataset.k;dir[k]=!dir[k];
    var rows=Array.from(document.querySelectorAll('#body tr'));
    rows.sort(function(a,b){
      var x=a.children[k].textContent,y=b.children[k].textContent;
      var r=isNaN(x)?x.localeCompare(y,'ja'):(+x)-(+y);
      return dir[k]?r:-r;
    });
    var body=document.getElementById('body');
    rows.forEach(function(r){body.appendChild(r);});
  };
});
`);
S(FORM, 'CSV貼り付けを表にする', `
textarea{width:100%;height:110px;box-sizing:border-box}
table{width:100%;border-collapse:collapse;margin-top:14px}th,td{border:1px solid #ccc;padding:8px}
th{background:#e8eef7}
`, `
<h1>📋 CSVを表にする</h1>
<p>カンマ区切りの文字を貼り付けて変換します（1行目が見出し）。</p>
<textarea id="csv">名前,教科,点数
さくら,数学,88
たろう,英語,72
はな,理科,95</textarea>
<p><button id="make">表にする</button></p><div id="out"></div>
`, `
document.getElementById('make').onclick=function(){
  var lines=document.getElementById('csv').value.trim().split('\\n');
  var out=document.getElementById('out');out.innerHTML='';
  var table=document.createElement('table');
  lines.forEach(function(line,i){
    var tr=document.createElement('tr');
    line.split(',').forEach(function(cell){
      var td=document.createElement(i===0?'th':'td');
      td.textContent=cell.trim();tr.appendChild(td);
    });
    table.appendChild(tr);
  });
  out.appendChild(table);
};
document.getElementById('make').click();
`);
S(UI, '画像カルーセル', `
.view{overflow:hidden;border-radius:16px}.track{display:flex;transition:transform .45s}
.slide{min-width:100%;height:260px;display:flex;flex-direction:column;justify-content:center;align-items:center;color:#fff;font-size:64px}
.slide span{font-size:20px}.dots{text-align:center;margin-top:10px}
.dot{display:inline-block;width:12px;height:12px;border-radius:50%;background:#bbb;margin:0 4px;cursor:pointer}
.dot.on{background:#1565c0}
`, `
<h1>🎠 カルーセル</h1>
<div class="view"><div class="track" id="track">
<div class="slide" style="background:#42a5f5">🌊<span>海</span></div>
<div class="slide" style="background:#66bb6a">🌲<span>森</span></div>
<div class="slide" style="background:#ffa726">🌇<span>夕焼け</span></div>
<div class="slide" style="background:#7e57c2">🌌<span>星空</span></div>
</div></div>
<p style="text-align:center"><button id="prev">◀ 前へ</button> <button id="next">次へ ▶</button></p>
<div class="dots" id="dots"></div>
`, `
var i=0,n=4,track=document.getElementById('track'),dots=document.getElementById('dots');
for(var k=0;k<n;k++){(function(k){
  var d=document.createElement('span');d.className='dot';
  d.onclick=function(){i=k;draw();};dots.appendChild(d);
})(k);}
function draw(){
  track.style.transform='translateX(-'+(i*100)+'%)';
  Array.from(dots.children).forEach(function(d,k){d.classList.toggle('on',k===i);});
}
document.getElementById('next').onclick=function(){i=(i+1)%n;draw();};
document.getElementById('prev').onclick=function(){i=(i+n-1)%n;draw();};
draw();setInterval(function(){i=(i+1)%n;draw();},4000);
`);
S(UI, 'ライトボックス', `
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:12px}
.thumb{height:110px;border-radius:12px;display:flex;justify-content:center;align-items:center;font-size:52px;cursor:zoom-in}
#box{position:fixed;inset:0;background:rgba(0,0,0,.85);display:none;justify-content:center;align-items:center;flex-direction:column;color:#fff;z-index:50}
#big{font-size:170px}#box p{font-size:20px}
`, `
<h1>🔍 ライトボックス</h1><p>絵をクリックすると大きく表示します。背景クリックで閉じます。</p>
<div class="grid">
<div class="thumb" style="background:#bbdefb" data-t="海の絵">🌊</div>
<div class="thumb" style="background:#c8e6c9" data-t="森の絵">🌲</div>
<div class="thumb" style="background:#ffe0b2" data-t="夕日の絵">🌇</div>
<div class="thumb" style="background:#d1c4e9" data-t="星空の絵">🌌</div></div>
<div id="box"><div id="big"></div><p id="cap"></p><button>閉じる ✕</button></div>
`, `
var box=document.getElementById('box');
document.querySelectorAll('.thumb').forEach(function(t){
  t.onclick=function(){
    document.getElementById('big').textContent=t.textContent;
    document.getElementById('cap').textContent=t.dataset.t;
    box.style.display='flex';
  };
});
box.onclick=function(){box.style.display='none';};
`);
S(UI, 'ドロワーメニュー', `
#drawer{position:fixed;top:0;left:0;width:250px;height:100%;background:#263238;color:#fff;padding:24px;box-sizing:border-box;transform:translateX(-100%);transition:transform .35s;z-index:60}
#drawer.open{transform:none}#drawer a{display:block;color:#eceff1;text-decoration:none;margin:18px 0;font-size:18px}
#shade{position:fixed;inset:0;background:rgba(0,0,0,.45);display:none;z-index:55}
`, `
<button id="open">☰ メニュー</button>
<h1>ドロワーメニュー</h1><p>左からスライドして出るメニューです。外側を押すと閉じます。</p>
<div id="shade"></div>
<nav id="drawer"><button id="close">✕ 閉じる</button>
<a href="#">🏠 ホーム</a><a href="#">🛒 商品</a><a href="#">⚙️ 設定</a><a href="#">✉️ 問い合わせ</a></nav>
`, `
var d=document.getElementById('drawer'),s=document.getElementById('shade');
function set(open){d.classList.toggle('open',open);s.style.display=open?'block':'none';}
document.getElementById('open').onclick=function(){set(true);};
document.getElementById('close').onclick=function(){set(false);};
s.onclick=function(){set(false);};
`);
S(UI, 'トップへ戻るボタン', `
#top{position:fixed;right:22px;bottom:22px;width:56px;height:56px;border-radius:50%;font-size:24px;opacity:0;pointer-events:none;transition:opacity .3s;z-index:40}
#top.show{opacity:1;pointer-events:auto}
.sec{height:300px;margin:16px 0;padding:20px;border-radius:12px;background:#e8eef7}
`, `
<h1>⬆️ トップへ戻るボタン</h1><p>少しスクロールすると右下にボタンが現れます。</p>
<div class="sec">第1章</div><div class="sec">第2章</div><div class="sec">第3章</div><div class="sec">第4章</div>
<button id="top" title="トップへ戻る">↑</button>
`, `
var btn=document.getElementById('top');
window.addEventListener('scroll',function(){
  btn.classList.toggle('show',window.scrollY>250);
});
btn.onclick=function(){window.scrollTo({top:0,behavior:'smooth'});};
`);
S(UI, 'スクロール進捗バー', `
#bar{position:fixed;top:0;left:0;height:6px;width:0;background:linear-gradient(90deg,#1565c0,#26c6da);z-index:99}
.sec{height:300px;margin:16px 0;padding:20px;border-radius:12px;background:#e8eef7}
`, `
<div id="bar"></div>
<h1>📖 読書の進み具合</h1><p>スクロール量に合わせて画面上部のバーが伸びます。</p>
<div class="sec">第1章　はじまり</div><div class="sec">第2章　旅立ち</div>
<div class="sec">第3章　出会い</div><div class="sec">第4章　結末</div>
`, `
window.addEventListener('scroll',function(){
  var max=document.documentElement.scrollHeight-window.innerHeight;
  var rate=max>0?window.scrollY/max:0;
  document.getElementById('bar').style.width=(rate*100)+'%';
});
`);
S(UI, 'ダークモード切替', `
body{transition:background .3s,color .3s}
body.dark{background:#121212;color:#eee}
body.dark .card{background:#1e1e1e;color:#eee;border-color:#444}
`, `
<h1>🌙 ダークモード切替</h1>
<p><button id="toggle">🌙 ダークにする</button></p>
<div class="card"><h2>記事カード</h2><p>背景・文字・カードの色がまとめて切り替わります。設定はこのページを開いている間だけ有効です。</p></div>
`, `
var btn=document.getElementById('toggle');
btn.onclick=function(){
  var dark=document.body.classList.toggle('dark');
  btn.textContent=dark?'☀️ ライトにする':'🌙 ダークにする';
};
`);
S(UI, 'ドラッグできる小窓', `
#win{position:absolute;left:60px;top:190px;width:280px;background:#fff;border:1px solid #90a4ae;border-radius:12px;box-shadow:0 12px 30px rgba(0,0,0,.25);overflow:hidden}
#head{background:#1565c0;color:#fff;padding:11px 14px;cursor:move;user-select:none;touch-action:none}
#win .body{padding:16px}
`, `
<h1>🪟 ドラッグできる小窓</h1><p>青いタイトルバーをつかんで動かせます。</p>
<div id="win"><div id="head">メモ帳　⠿ ドラッグ</div>
<div class="body">今日の予定<br>・買い物<br>・散歩<br>・読書</div></div>
`, `
var win=document.getElementById('win'),head=document.getElementById('head');
var dx=0,dy=0,drag=false;
head.addEventListener('pointerdown',function(e){
  drag=true;dx=e.clientX-win.offsetLeft;dy=e.clientY-win.offsetTop;
  head.setPointerCapture(e.pointerId);
});
head.addEventListener('pointermove',function(e){
  if(!drag)return;
  win.style.left=(e.clientX-dx)+'px';win.style.top=(e.clientY-dy)+'px';
});
head.addEventListener('pointerup',function(){drag=false;});
`);
S(UI, 'ドラッグで並べ替えリスト', `
#list{list-style:none;padding:0;max-width:420px}
#list li{background:#e8eef7;margin:9px 0;padding:15px 18px;border-radius:10px;cursor:grab;font-size:17px}
#list li.drag{opacity:.4}
`, `
<h1>↕️ ドラッグで並べ替え</h1><p>項目をつかんで上下に動かすと順番が変わります。</p>
<ul id="list">
<li draggable="true">🥇 1位候補　りんご</li><li draggable="true">🍊 みかん</li>
<li draggable="true">🍇 ぶどう</li><li draggable="true">🍑 もも</li>
<li draggable="true">🍐 なし</li></ul>
`, `
var list=document.getElementById('list'),dragEl=null;
list.querySelectorAll('li').forEach(function(li){
  li.addEventListener('dragstart',function(){dragEl=li;li.classList.add('drag');});
  li.addEventListener('dragend',function(){li.classList.remove('drag');});
  li.addEventListener('dragover',function(e){
    e.preventDefault();if(li===dragEl)return;
    var r=li.getBoundingClientRect();
    var after=e.clientY>r.top+r.height/2;
    list.insertBefore(dragEl,after?li.nextSibling:li);
  });
});
`);
S(UI, 'カンバンボード（ドラッグ移動）', `
.board{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.col{background:#eceff1;border-radius:12px;padding:12px;min-height:280px}
.col h3{margin-top:2px;text-align:center}
.task{background:#fff;border-radius:9px;padding:13px;margin:10px 0;cursor:grab;box-shadow:0 2px 6px rgba(0,0,0,.15)}
.col.over{outline:3px dashed #1565c0}
`, `
<h1>🗂️ カンバンボード</h1><p>カードを別の列へドラッグして進み具合を管理します。</p>
<div class="board">
<div class="col"><h3>📥 未着手</h3><div class="task" draggable="true">買い物リスト作成</div><div class="task" draggable="true">部屋の掃除</div></div>
<div class="col"><h3>🔨 作業中</h3><div class="task" draggable="true">旅行の計画</div></div>
<div class="col"><h3>✅ 完了</h3><div class="task" draggable="true">朝の散歩</div></div>
</div>
`, `
var dragEl=null;
document.querySelectorAll('.task').forEach(function(t){
  t.addEventListener('dragstart',function(){dragEl=t;});
});
document.querySelectorAll('.col').forEach(function(col){
  col.addEventListener('dragover',function(e){e.preventDefault();col.classList.add('over');});
  col.addEventListener('dragleave',function(){col.classList.remove('over');});
  col.addEventListener('drop',function(e){
    e.preventDefault();col.classList.remove('over');
    if(dragEl)col.appendChild(dragEl);
  });
});
`);
S(UI, '入力補完（候補表示）', `
.wrap{position:relative;max-width:420px}input{width:100%;box-sizing:border-box}
#cand{position:absolute;left:0;right:0;top:100%;background:#fff;border:1px solid #bbb;border-radius:0 0 10px 10px;overflow:hidden;display:none;z-index:20}
#cand div{padding:11px 14px;cursor:pointer}#cand div:hover{background:#e3f2fd}
`, `
<h1>🔎 入力補完</h1><p>果物の名前を途中まで打つと候補が出ます（例：「り」「み」）。</p>
<div class="wrap"><input id="q" placeholder="果物を検索" autocomplete="off"><div id="cand"></div></div>
<p id="out"></p>
`, `
var words=['りんご','りんごジュース','みかん','みかんゼリー','ぶどう','ぶどうジュース','もも','なし','いちご','すいか','めろん','ばなな'];
var q=document.getElementById('q'),cand=document.getElementById('cand');
q.addEventListener('input',function(){
  var v=q.value.trim();cand.innerHTML='';
  if(!v){cand.style.display='none';return;}
  var hits=words.filter(function(w){return w.indexOf(v)===0;});
  hits.forEach(function(w){
    var d=document.createElement('div');d.textContent=w;
    d.onclick=function(){
      q.value=w;cand.style.display='none';
      document.getElementById('out').textContent='「'+w+'」を選びました。';
    };
    cand.appendChild(d);
  });
  cand.style.display=hits.length?'block':'none';
});
`);
S(ANIM, 'スクロールで現れる要素', `
.reveal{opacity:0;transform:translateY(45px);transition:opacity .7s,transform .7s;height:220px;margin:22px 0;border-radius:14px;display:flex;justify-content:center;align-items:center;font-size:30px;color:#fff}
.reveal.on{opacity:1;transform:none}
`, `
<h1>👀 スクロールで現れる</h1><p>画面に入った要素だけがふわりと現れます（IntersectionObserver）。</p>
<div class="reveal" style="background:#42a5f5">🌊 海</div>
<div class="reveal" style="background:#66bb6a">🌲 森</div>
<div class="reveal" style="background:#ffa726">🌇 夕焼け</div>
<div class="reveal" style="background:#7e57c2">🌌 星空</div>
`, `
var io=new IntersectionObserver(function(entries){
  entries.forEach(function(en){
    if(en.isIntersecting){en.target.classList.add('on');io.unobserve(en.target);}
  });
},{threshold:0.25});
document.querySelectorAll('.reveal').forEach(function(el){io.observe(el);});
`);
S(ANIM, '流れる文字（マーキー）', `
.marquee{overflow:hidden;background:#263238;color:#ffecb3;border-radius:10px;padding:14px 0;white-space:nowrap}
.marquee span{display:inline-block;padding-left:100%;font-size:20px;animation:flow 14s linear infinite}
@keyframes flow{to{transform:translateX(-100%)}}
`, `
<h1>📢 流れる文字</h1>
<div class="marquee"><span>速報：本日は晴天です　★　新商品が入荷しました　★　週末セール開催中です　★</span></div>
<p>CSSアニメーションで文字を右から左へ流し続けます。</p>
`, ``);
S(ANIM, '紙吹雪', `
canvas{position:fixed;inset:0;pointer-events:none;z-index:99}
.big{font-size:20px;padding:16px 34px;border-radius:999px}
`, `
<h1>🎉 紙吹雪</h1><p>ボタンを押すとカラフルな紙吹雪が舞います。</p>
<button class="big" id="boom">🎊 紙吹雪を出す</button>
<canvas id="cv"></canvas>
`, `
var cv=document.getElementById('cv'),ctx=cv.getContext('2d'),parts=[],running=false;
function resize(){cv.width=window.innerWidth;cv.height=window.innerHeight;}
window.addEventListener('resize',resize);resize();
var colors=['#ef5350','#ffa726','#ffee58','#66bb6a','#42a5f5','#ab47bc'];
document.getElementById('boom').onclick=function(){
  for(var i=0;i<160;i++)parts.push({
    x:window.innerWidth/2,y:window.innerHeight*0.35,
    vx:(Math.random()-0.5)*16,vy:-Math.random()*13-4,
    s:Math.random()*9+5,c:colors[i%colors.length],r:Math.random()*Math.PI
  });
  if(!running){running=true;tick();}
};
function tick(){
  ctx.clearRect(0,0,cv.width,cv.height);
  parts=parts.filter(function(p){return p.y<cv.height+30;});
  parts.forEach(function(p){
    p.x+=p.vx;p.y+=p.vy;p.vy+=0.32;p.vx*=0.99;p.r+=0.12;
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.r);
    ctx.fillStyle=p.c;ctx.fillRect(-p.s/2,-p.s/2,p.s,p.s*0.62);ctx.restore();
  });
  if(parts.length)requestAnimationFrame(tick);
  else{running=false;ctx.clearRect(0,0,cv.width,cv.height);}
}
`);
S(ANIM, 'カーソルの軌跡', `
.dot{position:fixed;width:14px;height:14px;border-radius:50%;pointer-events:none;z-index:99;transform:translate(-50%,-50%)}
.stage{height:65vh;border:2px dashed #90caf9;border-radius:16px;display:flex;justify-content:center;align-items:center;font-size:22px}
`, `
<h1>✨ カーソルの軌跡</h1>
<div class="stage" id="stage">この中でマウス（指）を動かしてみてください</div>
`, `
var colors=['#ef5350','#ffa726','#ffee58','#66bb6a','#42a5f5','#ab47bc'],idx=0,last=0;
document.getElementById('stage').addEventListener('pointermove',function(e){
  var now=Date.now();if(now-last<28)return;last=now;
  var d=document.createElement('div');d.className='dot';
  d.style.left=e.clientX+'px';d.style.top=e.clientY+'px';
  d.style.background=colors[idx++%colors.length];
  document.body.appendChild(d);
  d.animate([
    {opacity:1,transform:'translate(-50%,-50%) scale(1)'},
    {opacity:0,transform:'translate(-50%,-160%) scale(0.2)'}
  ],{duration:750,easing:'ease-out'}).onfinish=function(){d.remove();};
});
`);
S(ANIM, '傾く3Dカード', `
.scene{perspective:800px;display:flex;justify-content:center;padding:34px}
#card3d{width:300px;height:200px;border-radius:18px;color:#fff;background:linear-gradient(135deg,#1565c0,#26c6da);display:flex;flex-direction:column;justify-content:center;align-items:center;font-size:30px;transition:transform .15s;box-shadow:0 18px 36px rgba(0,0,0,.3)}
#card3d small{font-size:16px}
`, `
<h1>🃏 傾く3Dカード</h1><p>カードの上でマウスを動かすと、向きに合わせて傾きます。</p>
<div class="scene"><div id="card3d">🌌 星空カード<small>マウスを動かしてみて</small></div></div>
`, `
var card=document.getElementById('card3d');
card.addEventListener('pointermove',function(e){
  var r=card.getBoundingClientRect();
  var x=(e.clientX-r.left)/r.width-0.5;
  var y=(e.clientY-r.top)/r.height-0.5;
  card.style.transform='rotateY('+(x*34)+'deg) rotateX('+(-y*34)+'deg)';
});
card.addEventListener('pointerleave',function(){card.style.transform='';});
`);
S(ANIM, '回る立方体（CSS 3D）', `
.scene{perspective:900px;height:340px;display:flex;justify-content:center;align-items:center}
.cube{position:relative;width:150px;height:150px;transform-style:preserve-3d;animation:spin 11s linear infinite}
.face{position:absolute;inset:0;display:flex;justify-content:center;align-items:center;font-size:58px;color:#fff;border:2px solid rgba(255,255,255,.7);opacity:.92}
.f1{background:#ef5350;transform:translateZ(75px)}
.f2{background:#ffa726;transform:rotateY(180deg) translateZ(75px)}
.f3{background:#66bb6a;transform:rotateY(90deg) translateZ(75px)}
.f4{background:#42a5f5;transform:rotateY(-90deg) translateZ(75px)}
.f5{background:#ab47bc;transform:rotateX(90deg) translateZ(75px)}
.f6{background:#26a69a;transform:rotateX(-90deg) translateZ(75px)}
@keyframes spin{from{transform:rotateX(-18deg) rotateY(0)}to{transform:rotateX(-18deg) rotateY(360deg)}}
`, `
<h1>🧊 回る立方体</h1><p>6枚の面を3D空間に配置して回しています。</p>
<div class="scene"><div class="cube">
<div class="face f1">🍎</div><div class="face f2">🍊</div><div class="face f3">🍇</div>
<div class="face f4">🍑</div><div class="face f5">🍐</div><div class="face f6">🍓</div>
</div></div>
`, ``);
S(ANIM, '振り子', `
.stage{height:380px;display:flex;justify-content:center}
.pendulum{transform-origin:top center;animation:swing 2.2s ease-in-out infinite alternate}
.rod{width:4px;height:250px;background:#78909c;margin:0 auto}
.ball{width:92px;height:92px;border-radius:50%;background:radial-gradient(circle at 32% 30%,#ffe082,#fb8c00);margin:-4px auto 0;display:flex;justify-content:center;align-items:center;font-size:40px}
@keyframes swing{from{transform:rotate(34deg)}to{transform:rotate(-34deg)}}
`, `
<h1>🕰️ 振り子</h1><p>回転の中心を上端に置くことで、時計の振り子のように揺れます。</p>
<div class="stage"><div class="pendulum"><div class="rod"></div><div class="ball">🔔</div></div></div>
`, ``);
S(ANIM, '惑星の公転', `
.space{position:relative;width:min(480px,92vw);height:min(480px,92vw);margin:10px auto;background:radial-gradient(circle,#16264d,#050a1c);border-radius:18px;overflow:hidden}
.sun{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:52px}
.orbit{position:absolute;left:50%;top:50%;border:1px solid rgba(255,255,255,.35);border-radius:50%;transform:translate(-50%,-50%)}
.planet{position:absolute;left:50%;top:0;transform:translate(-50%,-50%)}
.o1{width:46%;height:46%;animation:rev 5s linear infinite}
.o2{width:74%;height:74%;animation:rev 11s linear infinite}
.o3{width:96%;height:96%;animation:rev 19s linear infinite}
@keyframes rev{from{transform:translate(-50%,-50%) rotate(0)}to{transform:translate(-50%,-50%) rotate(360deg)}}
`, `
<h1>🪐 惑星の公転</h1><p>外側の惑星ほどゆっくり回ります。</p>
<div class="space"><div class="sun">☀️</div>
<div class="orbit o1"><span class="planet" style="font-size:24px">🌍</span></div>
<div class="orbit o2"><span class="planet" style="font-size:30px">🪐</span></div>
<div class="orbit o3"><span class="planet" style="font-size:22px">🔴</span></div></div>
`, ``);
S(ANIM, '雨（Canvas）', `
canvas{display:block;width:100%;height:65vh;border-radius:16px;background:linear-gradient(#37474f,#607d8b)}
`, `
<h1>🌧️ 雨（Canvas）</h1><p>Canvasにたくさんの雨粒を描いて落とし続けます。</p>
<canvas id="cv" width="900" height="520"></canvas>
`, `
var cv=document.getElementById('cv'),ctx=cv.getContext('2d'),drops=[];
for(var i=0;i<220;i++)drops.push({x:Math.random()*cv.width,y:Math.random()*cv.height,l:12+Math.random()*18,v:9+Math.random()*9});
function tick(){
  ctx.clearRect(0,0,cv.width,cv.height);
  ctx.strokeStyle='rgba(187,222,251,0.75)';ctx.lineWidth=2;ctx.beginPath();
  drops.forEach(function(d){
    ctx.moveTo(d.x,d.y);ctx.lineTo(d.x-3,d.y+d.l);
    d.y+=d.v;d.x-=1.2;
    if(d.y>cv.height){d.y=-30;d.x=Math.random()*(cv.width+80);}
  });
  ctx.stroke();requestAnimationFrame(tick);
}
tick();
`);
S(ANIM, 'グリッチ文字', `
.glitch{position:relative;display:inline-block;font-size:64px;font-weight:900;letter-spacing:4px}
.glitch::before,.glitch::after{content:attr(data-text);position:absolute;left:0;top:0;width:100%;overflow:hidden}
.glitch::before{color:#f44336;animation:g1 1.6s steps(2) infinite}
.glitch::after{color:#2196f3;animation:g2 1.3s steps(2) infinite}
@keyframes g1{0%,86%{transform:none;clip-path:inset(0 0 62% 0)}88%{transform:translate(-5px,2px);clip-path:inset(12% 0 38% 0)}94%{transform:translate(4px,-1px);clip-path:inset(52% 0 8% 0)}100%{transform:none}}
@keyframes g2{0%,80%{transform:none;clip-path:inset(58% 0 0 0)}84%{transform:translate(5px,-2px);clip-path:inset(30% 0 44% 0)}92%{transform:translate(-4px,1px);clip-path:inset(6% 0 72% 0)}100%{transform:none}}
`, `
<h1>📺 グリッチ文字</h1>
<p style="text-align:center;margin-top:70px"><span class="glitch" data-text="ERROR">ERROR</span></p>
<p>赤と青の文字をずらして重ね、時々切り取ることで映像の乱れを表現します。</p>
`, ``);
S(GAME, 'スネークゲーム', `#cv{background:#111;display:block;margin:auto;border-radius:8px}`, `<h1>🐍 スネークゲーム</h1><p>矢印キーで操作。赤いエサを食べよう。スコア: <b id="sc">0</b></p><canvas id="cv" width="400" height="400"></canvas><br><button onclick="start()">スタート</button>`, `
var cv=document.getElementById('cv'),x=cv.getContext('2d'),sn,dir,food,sc,tm;
function start(){sn=[{x:10,y:10}];dir={x:1,y:0};sc=0;put();clearInterval(tm);tm=setInterval(step,120);}
function put(){food={x:Math.floor(Math.random()*20),y:Math.floor(Math.random()*20)};}
document.addEventListener('keydown',function(e){if(e.key=='ArrowUp'&&dir.y!=1)dir={x:0,y:-1};if(e.key=='ArrowDown'&&dir.y!=-1)dir={x:0,y:1};if(e.key=='ArrowLeft'&&dir.x!=1)dir={x:-1,y:0};if(e.key=='ArrowRight'&&dir.x!=-1)dir={x:1,y:0};});
function step(){var h={x:sn[0].x+dir.x,y:sn[0].y+dir.y};if(h.x<0||h.y<0||h.x>19||h.y>19||sn.some(function(s){return s.x==h.x&&s.y==h.y;})){clearInterval(tm);alert('ゲームオーバー スコア '+sc);return;}sn.unshift(h);if(h.x==food.x&&h.y==food.y){sc+=10;document.getElementById('sc').textContent=sc;put();}else sn.pop();x.fillStyle='#111';x.fillRect(0,0,400,400);x.fillStyle='red';x.fillRect(food.x*20+2,food.y*20+2,16,16);x.fillStyle='#4caf50';sn.forEach(function(s){x.fillRect(s.x*20+1,s.y*20+1,18,18);});}
start();
`);
S(GAME, 'ブロック崩し', `#cv{background:#222;display:block;margin:auto}`, `<h1>🧱 ブロック崩し</h1><p>マウスでパドル移動。スコア <b id="sc">0</b></p><canvas id="cv" width="480" height="360"></canvas>`, `
var cv=document.getElementById('cv'),x=cv.getContext('2d'),px=200,bx=240,by=300,vx=3,vy=-3,sc=0,blocks=[];
for(var r=0;r<4;r++)for(var c=0;c<8;c++)blocks.push({x:c*58+8,y:r*24+20,on:true});
cv.addEventListener('mousemove',function(e){var r=cv.getBoundingClientRect();px=e.clientX-r.left-40;});
function loop(){x.fillStyle='#222';x.fillRect(0,0,480,360);x.fillStyle='#fff';x.fillRect(px,340,80,10);x.beginPath();x.arc(bx,by,8,0,7);x.fill();var cols=['#f44336','#ff9800','#ffeb3b','#4caf50'];blocks.forEach(function(b,i){if(!b.on)return;x.fillStyle=cols[Math.floor(i/8)];x.fillRect(b.x,b.y,52,18);if(bx>b.x&&bx<b.x+52&&by>b.y&&by<b.y+18){b.on=false;vy=-vy;sc+=10;document.getElementById('sc').textContent=sc;}});bx+=vx;by+=vy;if(bx<8||bx>472)vx=-vx;if(by<8)vy=-vy;if(by>332&&bx>px&&bx<px+80)vy=-Math.abs(vy);if(by>360){alert('終了 スコア '+sc);location.reload();}requestAnimationFrame(loop);}
loop();
`);
S(GAME, 'マインスイーパー', `.cell{width:32px;height:32px;font-size:16px;padding:0}.grid{display:grid;grid-template-columns:repeat(9,32px);gap:2px;justify-content:center}`, `<h1>💣 マインスイーパー</h1><p>地雷10個。クリックで開く、右クリックで旗🚩</p><div class="grid" id="g"></div><p id="msg"></p><button onclick="init()">リセット</button>`, `
var mine,open,flag;
function init(){mine={};open={};flag={};var n=0;while(n<10){var i=Math.floor(Math.random()*81);if(!mine[i]){mine[i]=1;n++;}}draw();}
function cnt(i){var r=Math.floor(i/9),c=i%9,k=0;for(var dr=-1;dr<=1;dr++)for(var dc=-1;dc<=1;dc++){var rr=r+dr,cc=c+dc;if(rr>=0&&rr<9&&cc>=0&&cc<9&&mine[rr*9+cc])k++;}return k;}
function reveal(i){if(open[i])return;open[i]=1;if(cnt(i)==0){var r=Math.floor(i/9),c=i%9;for(var dr=-1;dr<=1;dr++)for(var dc=-1;dc<=1;dc++){var rr=r+dr,cc=c+dc;if(rr>=0&&rr<9&&cc>=0&&cc<9)reveal(rr*9+cc);}}}
function draw(){var h='';for(var i=0;i<81;i++){var t=flag[i]?'🚩':(open[i]?(mine[i]?'💣':(cnt(i)||'')):'');h+='<button class="cell" onclick="tap('+i+')" oncontextmenu="flg(event,'+i+')">'+t+'</button>';}document.getElementById('g').innerHTML=h;}
function tap(i){if(mine[i]){for(var k in mine)open[k]=1;document.getElementById('msg').textContent='💥 爆発！';}else{reveal(i);if(Object.keys(open).length>=71)document.getElementById('msg').textContent='🎉 クリア！';}draw();}
function flg(e,i){e.preventDefault();flag[i]=!flag[i];draw();}
init();
`);
S(GAME, '15パズル', `.cell{width:64px;height:64px;font-size:24px}.grid{display:grid;grid-template-columns:repeat(4,64px);gap:4px;justify-content:center}`, `<h1>🧩 15パズル</h1><p>空きマスの隣をクリックして1〜15を並べよう。手数 <b id="mv">0</b></p><div class="grid" id="g"></div><br><button onclick="init()">シャッフル</button><p id="msg"></p>`, `
var a,mv;
function init(){a=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,0];for(var i=0;i<200;i++){var z=a.indexOf(0),ns=neighbors(z);var j=ns[Math.floor(Math.random()*ns.length)];a[z]=a[j];a[j]=0;}mv=0;draw();}
function neighbors(z){var r=Math.floor(z/4),c=z%4,res=[];if(r>0)res.push(z-4);if(r<3)res.push(z+4);if(c>0)res.push(z-1);if(c<3)res.push(z+1);return res;}
function draw(){var h='';a.forEach(function(v,i){h+='<button class="cell" onclick="tap('+i+')">'+(v||'')+'</button>';});document.getElementById('g').innerHTML=h;document.getElementById('mv').textContent=mv;}
function tap(i){var z=a.indexOf(0);if(neighbors(z).indexOf(i)>=0){a[z]=a[i];a[i]=0;mv++;draw();if(a.slice(0,15).every(function(v,i){return v==i+1;}))document.getElementById('msg').textContent='🎉 完成！ '+mv+'手';}}
init();
`);
S(GAME, 'ライツアウト', `.cell{width:56px;height:56px;font-size:24px;background:#333}.on{background:#ffeb3b!important}.grid{display:grid;grid-template-columns:repeat(5,56px);gap:4px;justify-content:center}`, `<h1>💡 ライツアウト</h1><p>押すと自分と上下左右が反転。全消灯を目指そう。手数 <b id="mv">0</b></p><div class="grid" id="g"></div><br><button onclick="init()">新しい問題</button><p id="msg"></p>`, `
var a,mv;
function flip(i){[i,i-5,i+5,i-1,i+1].forEach(function(j){if(j<0||j>24)return;if(Math.abs((j%5)-(i%5))>1&&j!=i-5&&j!=i+5)return;a[j]=!a[j];});}
function init(){a=new Array(25).fill(false);for(var k=0;k<8;k++)flip(Math.floor(Math.random()*25));mv=0;draw();}
function draw(){var h='';a.forEach(function(v,i){h+='<button class="cell '+(v?'on':'')+'" onclick="tap('+i+')">'+(v?'💡':'')+'</button>';});document.getElementById('g').innerHTML=h;document.getElementById('mv').textContent=mv;}
function tap(i){flip(i);mv++;draw();if(a.every(function(v){return !v;}))document.getElementById('msg').textContent='🎉 全消灯！ '+mv+'手';}
init();
`);
S(GAME, 'ブラックジャック', `.card2{display:inline-block;background:#fff;color:#111;border:1px solid #999;border-radius:8px;padding:12px 10px;margin:4px;font-size:20px;min-width:36px;text-align:center}`, `<h1>🃏 ブラックジャック</h1><p>21に近づけよう。チップ: <b id="chip">100</b></p><p>ディーラー <span id="dsum"></span></p><div id="dealer"></div><p>あなた <span id="psum"></span></p><div id="player"></div><p id="msg"></p><button onclick="deal()">配る（10ベット）</button><button onclick="hit()">ヒット</button><button onclick="stand()">スタンド</button>`, `
var deck,pl,dl,chip=100,over=true;
function mk(){deck=[];var s=['♠','♥','♦','♣'];s.forEach(function(su){for(var i=1;i<=13;i++)deck.push({s:su,n:i});});deck.sort(function(){return Math.random()-0.5;});}
function label(c){return c.s+(['A','2','3','4','5','6','7','8','9','10','J','Q','K'][c.n-1]);}
function sum(h){var t=0,ace=0;h.forEach(function(c){t+=Math.min(c.n,10);if(c.n==1)ace++;});while(ace&&t+10<=21){t+=10;ace--;}return t;}
function draw(hide){document.getElementById('player').innerHTML=pl.map(function(c){return '<span class="card2">'+label(c)+'</span>';}).join('');document.getElementById('dealer').innerHTML=dl.map(function(c,i){return '<span class="card2">'+(hide&&i==1?'？':label(c))+'</span>';}).join('');document.getElementById('psum').textContent='合計 '+sum(pl);document.getElementById('dsum').textContent=hide?'':'合計 '+sum(dl);document.getElementById('chip').textContent=chip;}
function deal(){if(chip<10){alert('チップ不足');return;}chip-=10;mk();pl=[deck.pop(),deck.pop()];dl=[deck.pop(),deck.pop()];over=false;document.getElementById('msg').textContent='';draw(true);if(sum(pl)==21)stand();}
function hit(){if(over)return;pl.push(deck.pop());draw(true);if(sum(pl)>21)end('バースト！負け');}
function stand(){if(over)return;while(sum(dl)<17)dl.push(deck.pop());var p=sum(pl),d=sum(dl);if(d>21||p>d){chip+=20;end('勝ち！ +20');}else if(p==d){chip+=10;end('引き分け');}else end('負け');}
function end(m){over=true;draw(false);document.getElementById('msg').textContent=m;}
`);
S(GAME, 'ビンゴカード', `.cell{width:52px;height:52px;font-size:18px}.hit{background:#ff9800!important;color:#fff}.grid{display:grid;grid-template-columns:repeat(5,52px);gap:4px;justify-content:center}`, `<h1>🎱 ビンゴカード</h1><p>抽選ボールを引いて、カードの数字をクリック。縦横斜め揃えばビンゴ！</p><div class="grid" id="g"></div><p>出た数字: <b id="ball">-</b> <span id="hist"></span></p><button onclick="drawBall()">ボールを引く</button><button onclick="init()">新しいカード</button><p id="msg"></p>`, `
var card,marked,pool;
function init(){card=[];marked=new Array(25).fill(false);marked[12]=true;for(var c=0;c<5;c++){var nums=[];for(var i=1;i<=15;i++)nums.push(c*15+i);nums.sort(function(){return Math.random()-0.5;});for(var r=0;r<5;r++)card[r*5+c]=nums[r];}pool=[];for(var i=1;i<=75;i++)pool.push(i);pool.sort(function(){return Math.random()-0.5;});document.getElementById('hist').textContent='';document.getElementById('msg').textContent='';render();}
function render(){var h='';card.forEach(function(v,i){h+='<button class="cell '+(marked[i]?'hit':'')+'" onclick="tap('+i+')">'+(i==12?'★':v)+'</button>';});document.getElementById('g').innerHTML=h;}
function drawBall(){if(!pool.length)return;var b=pool.pop();document.getElementById('ball').textContent=b;document.getElementById('hist').textContent+=b+' ';}
function tap(i){marked[i]=!marked[i];render();var lines=[];for(var r=0;r<5;r++)lines.push([r*5,r*5+1,r*5+2,r*5+3,r*5+4]);for(var c=0;c<5;c++)lines.push([c,c+5,c+10,c+15,c+20]);lines.push([0,6,12,18,24],[4,8,12,16,20]);if(lines.some(function(L){return L.every(function(i){return marked[i];});}))document.getElementById('msg').textContent='🎉 ビンゴ！';}
init();
`);
S(GAME, '落ちてくる果物をキャッチ', `#cv{background:#e3f2fd;display:block;margin:auto}`, `<h1>🍎 果物キャッチ</h1><p>マウスでカゴ移動。果物+10、爆弾は-20。残り <b id="time">30</b>秒 スコア <b id="sc">0</b></p><canvas id="cv" width="480" height="360"></canvas><br><button onclick="start()">スタート</button>`, `
var cv=document.getElementById('cv'),x=cv.getContext('2d'),bx=210,items=[],sc,t,playing=false;
cv.addEventListener('mousemove',function(e){var r=cv.getBoundingClientRect();bx=e.clientX-r.left-35;});
function start(){items=[];sc=0;t=30;playing=true;var iv=setInterval(function(){t--;document.getElementById('time').textContent=t;if(t<=0){clearInterval(iv);playing=false;alert('終了 スコア '+sc);}},1000);loop();}
function loop(){if(!playing)return;x.fillStyle='#e3f2fd';x.fillRect(0,0,480,360);if(Math.random()<0.04)items.push({x:Math.random()*440,y:-30,v:2+Math.random()*3,e:Math.random()<0.15?'💣':['🍎','🍊','🍇','🍓','🍌'][Math.floor(Math.random()*5)]});x.font='36px serif';items=items.filter(function(it){it.y+=it.v;x.fillText(it.e,it.x,it.y);if(it.y>320&&it.y<355&&it.x>bx-20&&it.x<bx+70){sc+=it.e=='💣'?-20:10;document.getElementById('sc').textContent=sc;return false;}return it.y<380;});x.fillText('🧺',bx,355);requestAnimationFrame(loop);}
`);
S(GAME, 'よけ続けるゲーム（落下物回避）', `#cv{background:#263238;display:block;margin:auto}`, `<h1>☄️ 落下物回避</h1><p>←→キー（またはマウス）でよけ続けよう。生存 <b id="time">0.0</b>秒</p><canvas id="cv" width="480" height="360"></canvas><br><button onclick="start()">スタート</button>`, `
var cv=document.getElementById('cv'),x=cv.getContext('2d'),px=230,rocks=[],t0,playing=false,keys={};
document.addEventListener('keydown',function(e){keys[e.key]=true;});document.addEventListener('keyup',function(e){keys[e.key]=false;});
cv.addEventListener('mousemove',function(e){var r=cv.getBoundingClientRect();px=e.clientX-r.left;});
function start(){rocks=[];px=230;t0=Date.now();playing=true;loop();}
function loop(){if(!playing)return;if(keys['ArrowLeft'])px-=5;if(keys['ArrowRight'])px+=5;px=Math.max(15,Math.min(465,px));x.fillStyle='#263238';x.fillRect(0,0,480,360);var el=(Date.now()-t0)/1000;document.getElementById('time').textContent=el.toFixed(1);if(Math.random()<0.05+el*0.002)rocks.push({x:Math.random()*460+10,y:-20,v:3+Math.random()*3+el*0.05});x.font='30px serif';for(var i=0;i<rocks.length;i++){var r=rocks[i];r.y+=r.v;x.fillText('☄️',r.x-15,r.y);if(Math.abs(r.x-px)<24&&r.y>315&&r.y<355){playing=false;alert('当たった！ 生存 '+el.toFixed(1)+'秒');return;}}rocks=rocks.filter(function(r){return r.y<390;});x.fillText('🏃',px-15,350);requestAnimationFrame(loop);}
`);
S(GAME, '迷路を矢印キーで進む', `#cv{display:block;margin:auto;background:#fff}`, `<h1>🧭 迷路</h1><p>矢印キーで🏃を🏁まで。手数 <b id="mv">0</b></p><canvas id="cv" width="420" height="420"></canvas><br><button onclick="init()">新しい迷路</button><p id="msg"></p>`, `
var N=15,wall,px,py,mv,cv=document.getElementById('cv'),x=cv.getContext('2d');
function init(){wall=[];for(var i=0;i<N;i++){wall.push(new Array(N).fill(1));}var stack=[[1,1]];wall[1][1]=0;while(stack.length){var cur=stack[stack.length-1],cx=cur[0],cy=cur[1],ns=[];[[2,0],[-2,0],[0,2],[0,-2]].forEach(function(d){var nx=cx+d[0],ny=cy+d[1];if(nx>0&&ny>0&&nx<N-1&&ny<N-1&&wall[ny][nx])ns.push([nx,ny,cx+d[0]/2,cy+d[1]/2]);});if(!ns.length){stack.pop();continue;}var n=ns[Math.floor(Math.random()*ns.length)];wall[n[1]][n[0]]=0;wall[n[3]][n[2]]=0;stack.push([n[0],n[1]]);}px=1;py=1;mv=0;document.getElementById('msg').textContent='';draw();}
function draw(){var s=28;x.clearRect(0,0,420,420);for(var r=0;r<N;r++)for(var c=0;c<N;c++){x.fillStyle=wall[r][c]?'#37474f':'#eceff1';x.fillRect(c*s,r*s,s,s);}x.font='22px serif';x.fillText('🏁',13*s+2,13*s+22);x.fillText('🏃',px*s+2,py*s+22);document.getElementById('mv').textContent=mv;}
document.addEventListener('keydown',function(e){var d={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];if(!d)return;e.preventDefault();var nx=px+d[0],ny=py+d[1];if(!wall[ny][nx]){px=nx;py=ny;mv++;draw();if(px==13&&py==13)document.getElementById('msg').textContent='🎉 ゴール！ '+mv+'手';}});
init();
`);
S(GAME, '色の順番記憶（サイモン）', `.pad{width:110px;height:110px;margin:6px;border-radius:16px;opacity:.45}.lit{opacity:1!important;box-shadow:0 0 24px #fff}`, `<h1>🎵 サイモン（色の順番記憶）</h1><p>光った順番を覚えて同じ順に押そう。レベル <b id="lv">0</b></p><div><button class="pad" id="p0" style="background:#f44336" onclick="tap(0)"></button><button class="pad" id="p1" style="background:#2196f3" onclick="tap(1)"></button></div><div><button class="pad" id="p2" style="background:#4caf50" onclick="tap(2)"></button><button class="pad" id="p3" style="background:#ffeb3b" onclick="tap(3)"></button></div><button onclick="start()">スタート</button><p id="msg"></p>`, `
var seq=[],pos=0,accept=false,ac;
function beep(i){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();var o=ac.createOscillator(),g=ac.createGain();o.frequency.value=[440,550,660,880][i];o.connect(g);g.connect(ac.destination);g.gain.value=0.15;o.start();o.stop(ac.currentTime+0.25);}catch(e){}}
function flash(i){var el=document.getElementById('p'+i);el.classList.add('lit');beep(i);setTimeout(function(){el.classList.remove('lit');},350);}
function start(){seq=[];next();}
function next(){seq.push(Math.floor(Math.random()*4));pos=0;accept=false;document.getElementById('lv').textContent=seq.length;document.getElementById('msg').textContent='見て覚えて…';seq.forEach(function(v,i){setTimeout(function(){flash(v);if(i==seq.length-1)setTimeout(function(){accept=true;document.getElementById('msg').textContent='あなたの番';},450);},600*(i+1));});}
function tap(i){if(!accept)return;flash(i);if(i!=seq[pos]){accept=false;document.getElementById('msg').textContent='❌ 間違い！ レベル '+(seq.length-1)+' まで到達';return;}pos++;if(pos==seq.length){accept=false;document.getElementById('msg').textContent='⭕ 正解！';setTimeout(next,800);}}
`);
S(GAME, 'ハングマン（単語当て）', `.kb{width:38px;height:38px;margin:2px;font-size:16px}.word{font-size:36px;letter-spacing:8px}`, `<h1>🔤 ハングマン</h1><p>英単語を当てよう。ヒント: <b id="hint"></b> 残りミス <b id="left">6</b></p><p style="font-size:40px" id="face">🙂</p><p class="word" id="word"></p><div id="kb"></div><br><button onclick="init()">新しい単語</button><p id="msg"></p>`, `
var words=[['APPLE','果物'],['BANANA','果物'],['SCHOOL','場所'],['COMPUTER','機械'],['ELEPHANT','動物'],['RAINBOW','自然'],['GUITAR','楽器'],['MOUNTAIN','自然'],['LIBRARY','場所'],['PENGUIN','動物']];
var ans,guessed,left;
function init(){var w=words[Math.floor(Math.random()*words.length)];ans=w[0];document.getElementById('hint').textContent=w[1];guessed={};left=6;document.getElementById('msg').textContent='';var h='';for(var i=65;i<=90;i++){var ch=String.fromCharCode(i);h+='<button class="kb" id="k'+ch+'" onclick="guess(\\''+ch+'\\')">'+ch+'</button>';}document.getElementById('kb').innerHTML=h;draw();}
function draw(){document.getElementById('word').textContent=ans.split('').map(function(c){return guessed[c]?c:'_';}).join('');document.getElementById('left').textContent=left;document.getElementById('face').textContent=['💀','😱','😨','😟','😐','🙂','😀'][left];}
function guess(ch){if(guessed[ch]||left<=0)return;guessed[ch]=1;document.getElementById('k'+ch).disabled=true;if(ans.indexOf(ch)<0)left--;draw();if(ans.split('').every(function(c){return guessed[c];}))document.getElementById('msg').textContent='🎉 正解！ '+ans;else if(left<=0)document.getElementById('msg').textContent='💀 ゲームオーバー 答えは '+ans;}
init();
`);
S(GAME, 'ルーレット盤', `#cv{display:block;margin:auto}`, `<h1>🎡 ルーレット盤</h1><p>回して賞品を当てよう</p><canvas id="cv" width="360" height="360"></canvas><p id="msg" style="font-size:24px"></p><button onclick="spin()">回す</button>`, `
var prizes=['🍰 ケーキ','100円','はずれ','🎁 プレゼント','50円','もう1回','🍬 あめ','はずれ'],cols=['#f44336','#ff9800','#9e9e9e','#9c27b0','#2196f3','#4caf50','#e91e63','#9e9e9e'],ang=0,vel=0,cv=document.getElementById('cv'),x=cv.getContext('2d');
function draw(){x.clearRect(0,0,360,360);for(var i=0;i<8;i++){var a0=ang+i*Math.PI/4;x.fillStyle=cols[i];x.beginPath();x.moveTo(180,180);x.arc(180,180,165,a0,a0+Math.PI/4);x.fill();x.save();x.translate(180,180);x.rotate(a0+Math.PI/8);x.fillStyle='#fff';x.font='bold 15px sans-serif';x.textAlign='right';x.fillText(prizes[i],155,5);x.restore();}x.fillStyle='#333';x.beginPath();x.moveTo(165,2);x.lineTo(195,2);x.lineTo(180,28);x.fill();}
function spin(){vel=0.25+Math.random()*0.2;document.getElementById('msg').textContent='回転中…';(function anim(){ang+=vel;vel*=0.985;draw();if(vel>0.002)requestAnimationFrame(anim);else{var idx=Math.floor(((-Math.PI/2-ang)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)/(Math.PI/4));document.getElementById('msg').textContent='結果: '+prizes[idx];}})();}
draw();
`);
S(GAME, 'リズムタップ', `#cv{background:#1a1a2e;display:block;margin:auto}`, `<h1>🥁 リズムタップ</h1><p>ノートが下のラインに来たら D F J K キー（またはクリック）！ スコア <b id="sc">0</b></p><canvas id="cv" width="400" height="420"></canvas><br><button onclick="start()">スタート</button><p id="msg"></p>`, `
var cv=document.getElementById('cv'),x=cv.getContext('2d'),notes=[],sc,playing=false,keys=['d','f','j','k'],cols=['#f44336','#ffeb3b','#4caf50','#2196f3'];
function start(){notes=[];sc=0;playing=true;document.getElementById('sc').textContent=0;var n=0;var iv=setInterval(function(){notes.push({lane:Math.floor(Math.random()*4),y:-20,hit:false});if(++n>=30)clearInterval(iv);},600);loop();}
function judge(lane){var best=null,bd=1e9;notes.forEach(function(nt){if(nt.lane==lane&&!nt.hit&&Math.abs(nt.y-370)<bd){bd=Math.abs(nt.y-370);best=nt;}});if(best&&bd<45){best.hit=true;var pts=bd<18?100:50;sc+=pts;document.getElementById('msg').textContent=(bd<18?'✨ PERFECT ':'👍 GOOD ')+'+'+pts;}else document.getElementById('msg').textContent='MISS';document.getElementById('sc').textContent=sc;}
document.addEventListener('keydown',function(e){var i=keys.indexOf(e.key.toLowerCase());if(i>=0&&playing)judge(i);});
cv.addEventListener('click',function(e){var r=cv.getBoundingClientRect();judge(Math.floor((e.clientX-r.left)/100));});
function loop(){if(!playing)return;x.fillStyle='#1a1a2e';x.fillRect(0,0,400,420);for(var i=0;i<4;i++){x.fillStyle=cols[i]+'33';x.fillRect(i*100+4,0,92,420);x.fillStyle=cols[i];x.font='bold 22px sans-serif';x.fillText(keys[i].toUpperCase(),i*100+42,408);}x.strokeStyle='#fff';x.lineWidth=3;x.beginPath();x.moveTo(0,370);x.lineTo(400,370);x.stroke();notes.forEach(function(nt){if(nt.hit)return;nt.y+=3.2;x.fillStyle=cols[nt.lane];x.beginPath();x.arc(nt.lane*100+50,nt.y,26,0,7);x.fill();});notes=notes.filter(function(nt){return nt.y<450;});if(notes.length==0&&sc>=0&&playing&&document.getElementById('msg').textContent!=''){/* keep */}requestAnimationFrame(loop);}
`);
S(CHART, 'アニメーションする棒グラフ', `#cv{display:block;margin:auto}`, `<h1>📊 アニメーション棒グラフ</h1><p>ボタンで値が変わり、棒がなめらかに伸縮します</p><canvas id="cv" width="560" height="340"></canvas><br><button onclick="shuffle()">ランダムに変更</button>`, `
var cv=document.getElementById('cv'),x=cv.getContext('2d'),labels=['1月','2月','3月','4月','5月','6月'],cur=[40,65,50,80,60,90],tgt=cur.slice(),cols=['#f44336','#ff9800','#ffeb3b','#4caf50','#2196f3','#9c27b0'];
function shuffle(){tgt=labels.map(function(){return 10+Math.floor(Math.random()*90);});}
function loop(){x.clearRect(0,0,560,340);for(var i=0;i<6;i++){cur[i]+=(tgt[i]-cur[i])*0.08;var h=cur[i]*2.7;x.fillStyle=cols[i];x.fillRect(50+i*85,300-h,55,h);x.fillStyle='#333';x.font='16px sans-serif';x.textAlign='center';x.fillText(labels[i],77+i*85,325);x.fillText(Math.round(cur[i]),77+i*85,292-h);}x.strokeStyle='#999';x.beginPath();x.moveTo(30,300);x.lineTo(540,300);x.stroke();requestAnimationFrame(loop);}
loop();
`);
S(CHART, 'マウスで値が出る折れ線グラフ', `#cv{display:block;margin:auto}#tip{font-size:20px;font-weight:bold}`, `<h1>📈 折れ線グラフ（マウスで値表示）</h1><p id="tip">グラフにマウスを乗せてみよう</p><canvas id="cv" width="560" height="320"></canvas>`, `
var cv=document.getElementById('cv'),x=cv.getContext('2d'),data=[12,19,15,25,22,30,28,35,31,40],hover=-1;
function px(i){return 50+i*54;}function py(v){return 280-v*6;}
function draw(){x.clearRect(0,0,560,320);x.strokeStyle='#ddd';for(var g=0;g<=4;g++){x.beginPath();x.moveTo(40,280-g*60);x.lineTo(540,280-g*60);x.stroke();}x.strokeStyle='#2196f3';x.lineWidth=3;x.beginPath();data.forEach(function(v,i){if(i==0)x.moveTo(px(i),py(v));else x.lineTo(px(i),py(v));});x.stroke();data.forEach(function(v,i){x.fillStyle=i==hover?'#f44336':'#2196f3';x.beginPath();x.arc(px(i),py(v),i==hover?8:5,0,7);x.fill();});}
cv.addEventListener('mousemove',function(e){var r=cv.getBoundingClientRect(),mx=e.clientX-r.left;hover=Math.max(0,Math.min(9,Math.round((mx-50)/54)));document.getElementById('tip').textContent=(hover+1)+'日目: '+data[hover]+' 個';draw();});
draw();
`);
S(CHART, '面グラフ', `#cv{display:block;margin:auto}`, `<h1>🏔️ 面グラフ</h1><p>月別売上（万円）の推移。線の下を塗りつぶして量の変化を見せます</p><canvas id="cv" width="560" height="320"></canvas>`, `
var cv=document.getElementById('cv'),x=cv.getContext('2d'),data=[30,45,38,60,72,65,85,95,80,100,90,115];
x.clearRect(0,0,560,320);var grad=x.createLinearGradient(0,0,0,300);grad.addColorStop(0,'rgba(33,150,243,0.8)');grad.addColorStop(1,'rgba(33,150,243,0.1)');
function px(i){return 45+i*44;}function py(v){return 285-v*2.2;}
x.beginPath();data.forEach(function(v,i){if(i==0)x.moveTo(px(i),py(v));else x.lineTo(px(i),py(v));});x.lineTo(px(11),285);x.lineTo(px(0),285);x.closePath();x.fillStyle=grad;x.fill();
x.strokeStyle='#1565c0';x.lineWidth=3;x.beginPath();data.forEach(function(v,i){if(i==0)x.moveTo(px(i),py(v));else x.lineTo(px(i),py(v));});x.stroke();
x.fillStyle='#333';x.font='13px sans-serif';x.textAlign='center';data.forEach(function(v,i){x.fillText((i+1)+'月',px(i),305);x.fillText(v,px(i),py(v)-8);});
`);
S(CHART, 'バブルチャート', `#cv{display:block;margin:auto}`, `<h1>🫧 バブルチャート</h1><p>横=広告費、縦=売上、円の大きさ=利益。3つの値を一度に見せます</p><canvas id="cv" width="560" height="360"></canvas><p id="tip">円にマウスを乗せると店名が出ます</p>`, `
var cv=document.getElementById('cv'),x=cv.getContext('2d'),shops=[{n:'A店',a:20,s:60,p:15,c:'#f44336'},{n:'B店',a:45,s:90,p:30,c:'#2196f3'},{n:'C店',a:70,s:75,p:10,c:'#4caf50'},{n:'D店',a:35,s:40,p:22,c:'#ff9800'},{n:'E店',a:85,s:120,p:40,c:'#9c27b0'},{n:'F店',a:55,s:55,p:8,c:'#009688'}];
function px(a){return 60+a*5;}function py(s){return 320-s*2.3;}
function draw(hov){x.clearRect(0,0,560,360);x.strokeStyle='#999';x.beginPath();x.moveTo(50,10);x.lineTo(50,320);x.lineTo(540,320);x.stroke();x.fillStyle='#333';x.font='14px sans-serif';x.fillText('広告費→',470,345);x.fillText('売上↑',8,25);shops.forEach(function(sh,i){x.globalAlpha=i==hov?0.95:0.55;x.fillStyle=sh.c;x.beginPath();x.arc(px(sh.a),py(sh.s),sh.p+8,0,7);x.fill();x.globalAlpha=1;x.fillStyle='#333';x.textAlign='center';x.fillText(sh.n,px(sh.a),py(sh.s)+4);});}
cv.addEventListener('mousemove',function(e){var r=cv.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top,hov=-1;shops.forEach(function(sh,i){if(Math.hypot(mx-px(sh.a),my-py(sh.s))<sh.p+8)hov=i;});draw(hov);if(hov>=0){var s=shops[hov];document.getElementById('tip').textContent=s.n+': 広告費'+s.a+'万 売上'+s.s+'万 利益'+s.p+'万';}});
draw(-1);
`);
S(CHART, 'ローソク足', `#cv{display:block;margin:auto}`, `<h1>🕯️ ローソク足チャート</h1><p>株価の始値・高値・安値・終値を1本で表します（緑=上昇、赤=下落）</p><canvas id="cv" width="560" height="340"></canvas><br><button onclick="gen()">新しいデータ</button>`, `
var cv=document.getElementById('cv'),x=cv.getContext('2d');
function gen(){x.clearRect(0,0,560,340);var price=100;for(var i=0;i<18;i++){var o=price,c=o+(Math.random()-0.45)*10,h=Math.max(o,c)+Math.random()*5,l=Math.min(o,c)-Math.random()*5;price=c;var cx=45+i*29;function py(v){return 300-(v-60)*3.2;}x.strokeStyle=c>=o?'#2e7d32':'#c62828';x.fillStyle=c>=o?'#4caf50':'#f44336';x.beginPath();x.moveTo(cx,py(h));x.lineTo(cx,py(l));x.stroke();x.fillRect(cx-9,py(Math.max(o,c)),18,Math.max(3,Math.abs(py(o)-py(c))));}x.fillStyle='#333';x.font='14px sans-serif';x.fillText('日→',510,330);}
gen();
`);
S(CHART, '箱ひげ図', `#cv{display:block;margin:auto}`, `<h1>📦 箱ひげ図</h1><p>3クラスのテスト点数のばらつき。箱=真ん中50%、線=中央値、ひげ=最小〜最大</p><canvas id="cv" width="560" height="340"></canvas>`, `
var cv=document.getElementById('cv'),x=cv.getContext('2d'),groups=[{n:'A組',c:'#f44336',d:[45,55,60,62,65,68,70,72,75,80,88]},{n:'B組',c:'#2196f3',d:[30,40,50,58,66,70,74,78,85,92,98]},{n:'C組',c:'#4caf50',d:[60,63,65,67,68,70,71,73,75,77,80]}];
function py(v){return 300-v*2.7;}
x.strokeStyle='#ddd';[0,25,50,75,100].forEach(function(v){x.beginPath();x.moveTo(50,py(v));x.lineTo(530,py(v));x.stroke();x.fillStyle='#666';x.font='13px sans-serif';x.fillText(v,22,py(v)+4);});
groups.forEach(function(g,i){var cx=140+i*160,d=g.d.slice().sort(function(a,b){return a-b;}),q1=d[2],med=d[5],q3=d[8];x.fillStyle=g.c+'55';x.strokeStyle=g.c;x.lineWidth=2;x.fillRect(cx-45,py(q3),90,py(q1)-py(q3));x.strokeRect(cx-45,py(q3),90,py(q1)-py(q3));x.beginPath();x.moveTo(cx-45,py(med));x.lineTo(cx+45,py(med));x.stroke();x.beginPath();x.moveTo(cx,py(d[10]));x.lineTo(cx,py(q3));x.moveTo(cx,py(q1));x.lineTo(cx,py(d[0]));x.moveTo(cx-25,py(d[10]));x.lineTo(cx+25,py(d[10]));x.moveTo(cx-25,py(d[0]));x.lineTo(cx+25,py(d[0]));x.stroke();x.fillStyle='#333';x.font='16px sans-serif';x.textAlign='center';x.fillText(g.n+' 中央値'+med,cx,328);});
`);
S(CHART, 'ヒストグラム', `#cv{display:block;margin:auto}`, `<h1>📊 ヒストグラム</h1><p>身長データの分布（5cm刻み）。ボタンで再抽選</p><canvas id="cv" width="560" height="340"></canvas><br><button onclick="gen()">データを再抽選</button>`, `
var cv=document.getElementById('cv'),x=cv.getContext('2d');
function gen(){var bins=new Array(10).fill(0);for(var i=0;i<300;i++){var h=165+(Math.random()+Math.random()+Math.random()-1.5)*16;var b=Math.floor((h-140)/5);if(b>=0&&b<10)bins[b]++;}x.clearRect(0,0,560,340);var mx=Math.max.apply(null,bins);bins.forEach(function(n,i){var bh=n/mx*240;x.fillStyle='#42a5f5';x.fillRect(45+i*51,295-bh,47,bh);x.fillStyle='#333';x.font='13px sans-serif';x.textAlign='center';x.fillText(n,68+i*51,288-bh);x.fillText((140+i*5)+'',68+i*51,315);});x.fillText('身長(cm)→',500,335);}
gen();
`);
S(CHART, 'ツリーマップ', `.tile{position:absolute;color:#fff;font-weight:bold;display:flex;align-items:center;justify-content:center;text-align:center;border:2px solid #fff;box-sizing:border-box}#map{position:relative;width:560px;height:340px;margin:auto}`, `<h1>🗺️ ツリーマップ</h1><p>家計の支出割合。面積が金額に比例します</p><div id="map"></div>`, `
var data=[{n:'家賃',v:90000,c:'#f44336'},{n:'食費',v:60000,c:'#ff9800'},{n:'光熱費',v:18000,c:'#ffca28'},{n:'通信費',v:12000,c:'#4caf50'},{n:'交通費',v:15000,c:'#2196f3'},{n:'娯楽',v:25000,c:'#9c27b0'},{n:'日用品',v:10000,c:'#009688'},{n:'貯金',v:50000,c:'#607d8b'}];
var total=data.reduce(function(s,d){return s+d.v;},0),W=560,H=340,html='';
function layout(items,x,y,w,h){if(!items.length)return;if(items.length==1){var d=items[0];html+='<div class="tile" style="left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;background:'+d.c+'">'+d.n+'<br>'+d.v.toLocaleString()+'円</div>';return;}var sum=items.reduce(function(s,d){return s+d.v;},0),acc=0,split=1;while(split<items.length&&acc+items[split-1].v<sum/2){acc+=items[split-1].v;split++;}var a=items.slice(0,split),b=items.slice(split),sa=a.reduce(function(s,d){return s+d.v;},0);if(w>=h){var w1=w*sa/sum;layout(a,x,y,w1,h);layout(b,x+w1,y,w-w1,h);}else{var h1=h*sa/sum;layout(a,x,y,w,h1);layout(b,x,y+h1,w,h-h1);}}
layout(data.slice().sort(function(a,b){return b.v-a.v;}),0,0,W,H);
document.getElementById('map').innerHTML=html;
`);
S(CHART, 'ファネル図', `.stage{margin:4px auto;color:#fff;font-weight:bold;padding:12px;border-radius:6px;transition:width .5s}`, `<h1>🔻 ファネル図</h1><p>ECサイトの購入までの流れ。どこで離脱しているか一目瞭然</p><div id="f"></div><button onclick="gen()">ランダム更新</button>`, `
var stages=['訪問','商品閲覧','カート追加','購入手続き','購入完了'],cols=['#1565c0','#1976d2','#42a5f5','#ff9800','#4caf50'];
function gen(){var v=10000,html='';stages.forEach(function(s,i){if(i>0)v=Math.floor(v*(0.35+Math.random()*0.45));var w=25+v/10000*70;html+='<div class="stage" style="width:'+w+'%;background:'+cols[i]+'">'+s+' '+v.toLocaleString()+'人</div>';});document.getElementById('f').innerHTML=html;}
gen();
`);
S(CHART, 'ウォーターフォール図', `#cv{display:block;margin:auto}`, `<h1>🌊 ウォーターフォール図</h1><p>利益がどう増減して最終値になるかを示します</p><canvas id="cv" width="560" height="340"></canvas>`, `
var cv=document.getElementById('cv'),x=cv.getContext('2d'),items=[{n:'売上',v:500},{n:'原価',v:-220},{n:'人件費',v:-130},{n:'広告費',v:-60},{n:'その他',v:30},{n:'利益',v:0,total:true}];
function py(v){return 290-v*0.5;}
var cum=0;x.strokeStyle='#999';x.beginPath();x.moveTo(30,py(0));x.lineTo(540,py(0));x.stroke();
items.forEach(function(it,i){var cx=55+i*85,start,end;if(it.total){start=0;end=cum;}else{start=cum;cum+=it.v;end=cum;}x.fillStyle=it.total?'#1565c0':(it.v>=0?'#4caf50':'#f44336');x.fillRect(cx,py(Math.max(start,end)),58,Math.abs(py(start)-py(end))||3);if(i>0){x.strokeStyle='#bbb';x.setLineDash([4,4]);x.beginPath();x.moveTo(cx-27,py(start));x.lineTo(cx,py(start));x.stroke();x.setLineDash([]);}x.fillStyle='#333';x.font='14px sans-serif';x.textAlign='center';x.fillText(it.n,cx+29,318);x.fillText(it.total?end:(it.v>0?'+'+it.v:it.v),cx+29,py(Math.max(start,end))-8);});
`);
S(CHART, '進捗リング', `#ring{transform:rotate(-90deg)}#fg{transition:stroke-dashoffset .6s}`, `<h1>⭕ 進捗リング</h1><p>スライダーで進捗を変更</p><svg width="220" height="220"><circle cx="110" cy="110" r="90" fill="none" stroke="#e0e0e0" stroke-width="22"/><circle id="fg" cx="110" cy="110" r="90" fill="none" stroke="#4caf50" stroke-width="22" stroke-linecap="round" stroke-dasharray="565" stroke-dashoffset="565" transform="rotate(-90 110 110)"/><text id="pct" x="110" y="122" text-anchor="middle" font-size="40" font-weight="bold">0%</text></svg><br><input type="range" id="r" min="0" max="100" value="65" style="width:300px" oninput="upd()"><p id="msg"></p>`, `
function upd(){var v=+document.getElementById('r').value;document.getElementById('fg').style.strokeDashoffset=565*(1-v/100);document.getElementById('fg').style.stroke=v<40?'#f44336':(v<80?'#ff9800':'#4caf50');document.getElementById('pct').textContent=v+'%';document.getElementById('msg').textContent=v==100?'🎉 完了！':(v>=80?'あと少し！':'がんばろう');}
upd();
`);
S(CHART, 'スパークライン', `.spark{vertical-align:middle}`, `<h1>〰️ スパークライン</h1><p>文章や表の中に入れる小さな折れ線グラフ</p><table border="1" cellpadding="10" style="margin:auto;border-collapse:collapse"><tr><th>銘柄</th><th>株価</th><th>推移</th></tr><tr><td>🍎 りんご株</td><td id="v0"></td><td><canvas class="spark" id="s0" width="140" height="40"></canvas></td></tr><tr><td>🍊 みかん株</td><td id="v1"></td><td><canvas class="spark" id="s1" width="140" height="40"></canvas></td></tr><tr><td>🍇 ぶどう株</td><td id="v2"></td><td><canvas class="spark" id="s2" width="140" height="40"></canvas></td></tr></table><br><button onclick="gen()">更新</button>`, `
function gen(){var cols=['#f44336','#ff9800','#9c27b0'];for(var k=0;k<3;k++){var data=[],v=100;for(var i=0;i<20;i++){v+=(Math.random()-0.48)*6;data.push(v);}var cv=document.getElementById('s'+k),x=cv.getContext('2d');x.clearRect(0,0,140,40);var mn=Math.min.apply(null,data),mx=Math.max.apply(null,data);x.strokeStyle=cols[k];x.lineWidth=2;x.beginPath();data.forEach(function(d,i){var px=4+i*7,py=36-(d-mn)/(mx-mn||1)*32;if(i==0)x.moveTo(px,py);else x.lineTo(px,py);});x.stroke();var diff=data[19]-data[0];document.getElementById('v'+k).textContent=Math.round(data[19])+'円 '+(diff>=0?'▲':'▼')+Math.abs(diff).toFixed(1);}}
gen();
`);
S(CALC, '住宅ローン返済計算', ``, `<h1>🏠 住宅ローン返済計算</h1><p>借入額 <input id="amt" type="number" value="3000"> 万円</p><p>金利（年） <input id="rate" type="number" step="0.1" value="1.5"> %</p><p>返済期間 <input id="years" type="number" value="35"> 年</p><button onclick="calc()">計算</button><div id="out"></div>`, `
function calc(){var P=+document.getElementById('amt').value*10000,r=+document.getElementById('rate').value/100/12,n=+document.getElementById('years').value*12;var m=r==0?P/n:P*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1);var total=m*n;document.getElementById('out').innerHTML='<p>毎月の返済額: <b>'+Math.round(m).toLocaleString()+'円</b></p><p>返済総額: '+Math.round(total).toLocaleString()+'円</p><p>利息合計: '+Math.round(total-P).toLocaleString()+'円</p>';}
calc();
`);
S(CALC, '図形の面積計算', ``, `<h1>📐 図形の面積計算</h1><p>図形 <select id="shape" onchange="upd()"><option value="tri">三角形</option><option value="rect">長方形</option><option value="circle">円</option><option value="trap">台形</option></select></p><p id="la">底辺 <input id="a" type="number" value="10"></p><p id="lb">高さ <input id="b" type="number" value="6"></p><p id="lc" style="display:none">高さ <input id="c" type="number" value="5"></p><button onclick="calc()">計算</button><p id="out" style="font-size:22px"></p>`, `
function upd(){var s=document.getElementById('shape').value;var labels={tri:['底辺','高さ'],rect:['横','縦'],circle:['半径',''],trap:['上底','下底']};document.getElementById('la').firstChild.textContent=labels[s][0]+' ';document.getElementById('lb').style.display=s=='circle'?'none':'block';if(labels[s][1])document.getElementById('lb').firstChild.textContent=labels[s][1]+' ';document.getElementById('lc').style.display=s=='trap'?'block':'none';}
function calc(){var s=document.getElementById('shape').value,a=+document.getElementById('a').value,b=+document.getElementById('b').value,c=+document.getElementById('c').value,area,formula;if(s=='tri'){area=a*b/2;formula='底辺×高さ÷2';}else if(s=='rect'){area=a*b;formula='横×縦';}else if(s=='circle'){area=Math.PI*a*a;formula='半径×半径×π';}else{area=(a+b)*c/2;formula='(上底+下底)×高さ÷2';}document.getElementById('out').textContent='面積 = '+area.toFixed(2)+'（'+formula+'）';}
calc();
`);
S(CALC, '三平方の定理', `#cv{display:block;margin:auto}`, `<h1>📏 三平方の定理</h1><p>a² + b² = c²。2辺を入れて残りを求めよう</p><p>a = <input id="a" type="number" value="3"> b = <input id="b" type="number" value="4"></p><button onclick="calc()">斜辺 c を計算</button><p id="out" style="font-size:22px"></p><canvas id="cv" width="320" height="240"></canvas>`, `
function calc(){var a=+document.getElementById('a').value,b=+document.getElementById('b').value,c=Math.sqrt(a*a+b*b);document.getElementById('out').textContent='c = √('+a+'²+'+b+'²) = '+c.toFixed(3);var cv=document.getElementById('cv'),x=cv.getContext('2d'),s=Math.min(200/Math.max(a,b),60);x.clearRect(0,0,320,240);x.strokeStyle='#1565c0';x.lineWidth=3;x.beginPath();x.moveTo(40,210);x.lineTo(40+a*s,210);x.lineTo(40,210-b*s);x.closePath();x.stroke();x.fillStyle='#333';x.font='18px sans-serif';x.fillText('a='+a,40+a*s/2,232);x.fillText('b='+b,8,210-b*s/2);x.fillText('c='+c.toFixed(2),60+a*s/2,200-b*s/2);}
calc();
`);
S(CALC, '2次方程式の解', ``, `<h1>🧮 2次方程式の解</h1><p><input id="a" type="number" value="1" style="width:60px"> x² + <input id="b" type="number" value="-5" style="width:60px"> x + <input id="c" type="number" value="6" style="width:60px"> = 0</p><button onclick="calc()">解く</button><div id="out" style="font-size:20px"></div>`, `
function calc(){var a=+document.getElementById('a').value,b=+document.getElementById('b').value,c=+document.getElementById('c').value,out=document.getElementById('out');if(a==0){out.textContent='aは0以外にしてください';return;}var D=b*b-4*a*c;var h='<p>判別式 D = b²-4ac = '+D+'</p>';if(D>0){h+='<p>x = '+((-b+Math.sqrt(D))/(2*a)).toFixed(4)+' , '+((-b-Math.sqrt(D))/(2*a)).toFixed(4)+'</p>';}else if(D==0){h+='<p>重解 x = '+(-b/(2*a)).toFixed(4)+'</p>';}else{h+='<p>実数解なし（虚数解: x = '+(-b/(2*a)).toFixed(3)+' ± '+(Math.sqrt(-D)/(2*a)).toFixed(3)+'i）</p>';}out.innerHTML=h;}
calc();
`);
S(CALC, '素数を列挙（エラトステネスのふるい）', `#out{word-break:break-all;line-height:1.8}`, `<h1>🔢 素数の列挙</h1><p>エラトステネスのふるいで <input id="n" type="number" value="200" style="width:90px"> までの素数を探します</p><button onclick="calc()">列挙</button><p id="cnt"></p><p id="out"></p>`, `
function calc(){var n=Math.min(100000,Math.max(2,+document.getElementById('n').value));var sieve=new Array(n+1).fill(true);sieve[0]=sieve[1]=false;for(var i=2;i*i<=n;i++)if(sieve[i])for(var j=i*i;j<=n;j+=i)sieve[j]=false;var primes=[];for(var i=2;i<=n;i++)if(sieve[i])primes.push(i);document.getElementById('cnt').textContent=n+'までに素数は '+primes.length+' 個';document.getElementById('out').textContent=primes.join(', ');}
calc();
`);
S(CALC, 'フィボナッチ数列', `#out{word-break:break-all;line-height:1.8;font-size:18px}`, `<h1>🐚 フィボナッチ数列</h1><p>前の2つを足すと次になる数列。第 <input id="n" type="number" value="20" style="width:70px"> 項まで</p><button onclick="calc()">表示</button><p id="out"></p><p id="ratio"></p>`, `
function calc(){var n=Math.min(90,Math.max(1,+document.getElementById('n').value)),a=0,b=1,arr=[];for(var i=0;i<n;i++){arr.push(a);var t=a+b;a=b;b=t;}document.getElementById('out').textContent=arr.join(', ');if(n>=3)document.getElementById('ratio').textContent='最後の比 '+arr[n-1]+'÷'+arr[n-2]+' = '+(arr[n-1]/arr[n-2]).toFixed(6)+'（黄金比 1.618034 に近づく）';}
calc();
`);
S(CALC, '最大公約数・最小公倍数', ``, `<h1>🔗 最大公約数・最小公倍数</h1><p><input id="a" type="number" value="36"> と <input id="b" type="number" value="48"></p><button onclick="calc()">計算</button><div id="out" style="font-size:20px"></div>`, `
function gcd(a,b){while(b){var t=a%b;a=b;b=t;}return a;}
function calc(){var a=Math.abs(+document.getElementById('a').value),b=Math.abs(+document.getElementById('b').value);if(!a||!b){document.getElementById('out').textContent='0以外の数を入れてください';return;}var g=gcd(a,b),l=a*b/g;document.getElementById('out').innerHTML='<p>最大公約数（GCD）= <b>'+g+'</b></p><p>最小公倍数（LCM）= <b>'+l+'</b></p><p>'+a+' = '+g+'×'+(a/g)+'、'+b+' = '+g+'×'+(b/g)+'</p>';}
calc();
`);
S(CALC, '分数の約分', `.frac{font-size:32px}`, `<h1>➗ 分数の約分</h1><p class="frac"><input id="num" type="number" value="24" style="width:90px;font-size:24px"> / <input id="den" type="number" value="36" style="width:90px;font-size:24px"></p><button onclick="calc()">約分する</button><p id="out" style="font-size:26px"></p>`, `
function gcd(a,b){a=Math.abs(a);b=Math.abs(b);while(b){var t=a%b;a=b;b=t;}return a||1;}
function calc(){var n=+document.getElementById('num').value,d=+document.getElementById('den').value;if(d==0){document.getElementById('out').textContent='分母は0以外に';return;}var g=gcd(n,d),rn=n/g,rd=d/g;if(rd<0){rn=-rn;rd=-rd;}document.getElementById('out').textContent=n+'/'+d+' = '+rn+'/'+rd+'（'+g+'で約分）= '+(n/d).toFixed(4);}
calc();
`);
S(CALC, '速さ・距離・時間', ``, `<h1>🚗 速さ・距離・時間</h1><p>求めたいものを選んで、残り2つを入力</p><p><select id="mode" onchange="upd()"><option value="dist">距離を求める</option><option value="speed">速さを求める</option><option value="time">時間を求める</option></select></p><p id="rowSpeed">速さ <input id="speed" type="number" value="60"> km/h</p><p id="rowTime">時間 <input id="time" type="number" value="2.5" step="0.1"> 時間</p><p id="rowDist" style="display:none">距離 <input id="dist" type="number" value="150"> km</p><button onclick="calc()">計算</button><p id="out" style="font-size:24px"></p>`, `
function upd(){var m=document.getElementById('mode').value;document.getElementById('rowSpeed').style.display=m=='speed'?'none':'block';document.getElementById('rowTime').style.display=m=='time'?'none':'block';document.getElementById('rowDist').style.display=m=='dist'?'none':'block';}
function calc(){var m=document.getElementById('mode').value,s=+document.getElementById('speed').value,t=+document.getElementById('time').value,d=+document.getElementById('dist').value,out='';if(m=='dist')out='距離 = '+s+'×'+t+' = '+(s*t).toFixed(2)+' km';else if(m=='speed')out='速さ = '+d+'÷'+t+' = '+(d/t).toFixed(2)+' km/h';else{var h=d/s;out='時間 = '+d+'÷'+s+' = '+h.toFixed(2)+' 時間（'+Math.floor(h)+'時間'+Math.round((h%1)*60)+'分）';}document.getElementById('out').textContent=out;}
calc();
`);
S(CALC, '電気料金の目安', ``, `<h1>💡 電気料金の目安</h1><p>家電 <select id="app" onchange="setW()"><option value="1000">エアコン 1000W</option><option value="100">冷蔵庫 100W</option><option value="1200">電子レンジ 1200W</option><option value="60">テレビ 60W</option><option value="800">洗濯乾燥機 800W</option><option value="0">その他（手入力）</option></select></p><p>消費電力 <input id="w" type="number" value="1000"> W</p><p>1日の使用 <input id="h" type="number" value="5" step="0.5"> 時間</p><p>単価 <input id="price" type="number" value="31"> 円/kWh</p><button onclick="calc()">計算</button><div id="out" style="font-size:20px"></div>`, `
function setW(){var v=+document.getElementById('app').value;if(v)document.getElementById('w').value=v;}
function calc(){var w=+document.getElementById('w').value,h=+document.getElementById('h').value,p=+document.getElementById('price').value;var day=w/1000*h*p;document.getElementById('out').innerHTML='<p>1日: 約 '+day.toFixed(1)+' 円</p><p>1か月（30日）: 約 '+Math.round(day*30).toLocaleString()+' 円</p><p>1年: 約 '+Math.round(day*365).toLocaleString()+' 円</p>';}
calc();
`);
S(CALC, 'レシピの分量換算', `input{width:80px}`, `<h1>🍳 レシピの分量換算</h1><p><input id="from" type="number" value="4"> 人分 → <input id="to" type="number" value="2"> 人分に換算</p><div id="rows"></div><button onclick="calc()">換算</button><div id="out"></div>`, `
var ings=[['小麦粉',200,'g'],['砂糖',80,'g'],['卵',4,'個'],['牛乳',300,'ml'],['バター',50,'g']];
document.getElementById('rows').innerHTML=ings.map(function(g,i){return '<p>'+g[0]+' <input id="ing'+i+'" type="number" value="'+g[1]+'"> '+g[2]+'</p>';}).join('');
function calc(){var r=+document.getElementById('to').value/+document.getElementById('from').value;var h='<h3>換算結果（×'+r.toFixed(2)+'）</h3>';ings.forEach(function(g,i){var v=+document.getElementById('ing'+i).value*r;h+='<p>'+g[0]+': <b>'+(Math.round(v*10)/10)+' '+g[2]+'</b></p>';});document.getElementById('out').innerHTML=h;}
calc();
`);
S(CALC, '単価比較', ``, `<h1>🛒 単価比較</h1><p>どっちがお得？ 100gあたりの値段で比べます</p><p>A: <input id="pa" type="number" value="398"> 円 / <input id="wa" type="number" value="300"> g</p><p>B: <input id="pb" type="number" value="598"> 円 / <input id="wb" type="number" value="500"> g</p><button onclick="calc()">比較</button><div id="out" style="font-size:20px"></div>`, `
function calc(){var pa=+document.getElementById('pa').value,wa=+document.getElementById('wa').value,pb=+document.getElementById('pb').value,wb=+document.getElementById('wb').value;var ua=pa/wa*100,ub=pb/wb*100;var win=ua<ub?'A':(ub<ua?'B':'同じ');document.getElementById('out').innerHTML='<p>A: 100gあたり '+ua.toFixed(1)+' 円</p><p>B: 100gあたり '+ub.toFixed(1)+' 円</p><p><b>'+(win=='同じ'?'同じ単価です':win+'の方がお得！')+'</b></p>';}
calc();
`);
S(CALC, '和暦変換', ``, `<h1>📅 和暦変換</h1><p>西暦 <input id="y" type="number" value="2026"> 年 <input id="m" type="number" value="12" style="width:60px"> 月 <input id="d" type="number" value="9" style="width:60px"> 日</p><button onclick="calc()">変換</button><p id="out" style="font-size:26px"></p>`, `
function calc(){var y=+document.getElementById('y').value,m=+document.getElementById('m').value,d=+document.getElementById('d').value;var date=new Date(y,m-1,d);var eras=[['令和',new Date(2019,4,1)],['平成',new Date(1989,0,8)],['昭和',new Date(1926,11,25)],['大正',new Date(1912,6,30)],['明治',new Date(1868,0,25)]];for(var i=0;i<eras.length;i++){if(date>=eras[i][1]){var ey=y-eras[i][1].getFullYear()+1;document.getElementById('out').textContent=eras[i][0]+(ey==1?'元':ey)+'年'+m+'月'+d+'日';return;}}document.getElementById('out').textContent='明治より前です';}
calc();
`);
S(CALC, '干支計算', `.eto{font-size:80px}`, `<h1>🐴 干支計算</h1><p>西暦 <input id="y" type="number" value="2026"> 年の干支は？</p><button onclick="calc()">調べる</button><p class="eto" id="emoji"></p><p id="out" style="font-size:26px"></p>`, `
function calc(){var y=+document.getElementById('y').value;var names=['子（ね）','丑（うし）','寅（とら）','卯（う）','辰（たつ）','巳（み）','午（うま）','未（ひつじ）','申（さる）','酉（とり）','戌（いぬ）','亥（い）'];var em=['🐭','🐮','🐯','🐰','🐲','🐍','🐴','🐑','🐵','🐔','🐶','🐗'];var idx=((y-4)%12+12)%12;document.getElementById('emoji').textContent=em[idx];document.getElementById('out').textContent=y+'年は '+names[idx]+' 年です';}
calc();
`);
S(CALC, 'モールス信号変換', `#out{font-size:26px;letter-spacing:3px;word-break:break-all}`, `<h1>📡 モールス信号変換</h1><p>英字を入力（例: SOS HELLO）</p><p><input id="txt" value="SOS" style="font-size:20px;width:300px" oninput="calc()"></p><p id="out"></p><button onclick="play()">🔊 音で再生</button>`, `
var table={A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..',0:'-----',1:'.----',2:'..---',3:'...--',4:'....-',5:'.....',6:'-....',7:'--...',8:'---..',9:'----.'};
function code(){return document.getElementById('txt').value.toUpperCase().split('').map(function(c){return c==' '?'/':(table[c]||'');}).filter(Boolean).join(' ');}
function calc(){document.getElementById('out').textContent=code().replace(/\\./g,'・').replace(/-/g,'－');}
function play(){var ac=new (window.AudioContext||window.webkitAudioContext)(),t=ac.currentTime+0.1;code().split('').forEach(function(c){var dur=c=='.'?0.12:(c=='-'?0.36:0);if(dur){var o=ac.createOscillator(),g=ac.createGain();o.frequency.value=700;o.connect(g);g.connect(ac.destination);g.gain.value=0.15;o.start(t);o.stop(t+dur);t+=dur+0.12;}else t+=0.25;});}
calc();
`);
S(CALC, '円周率をモンテカルロ法で求める', `#cv{display:block;margin:auto;background:#fff}`, `<h1>🎯 モンテカルロ法で円周率</h1><p>正方形にランダムに点を打ち、円の中の割合×4でπを推定します</p><canvas id="cv" width="360" height="360"></canvas><p id="out" style="font-size:20px"></p><button onclick="add(100)">100点追加</button><button onclick="add(1000)">1000点追加</button><button onclick="reset()">リセット</button>`, `
var cv=document.getElementById('cv'),x=cv.getContext('2d'),total=0,inside=0;
function reset(){total=0;inside=0;x.clearRect(0,0,360,360);x.strokeStyle='#1565c0';x.lineWidth=2;x.strokeRect(5,5,350,350);x.beginPath();x.arc(180,180,175,0,7);x.stroke();upd();}
function add(n){for(var i=0;i<n;i++){var px=Math.random()*350+5,py=Math.random()*350+5;var inn=Math.hypot(px-180,py-180)<=175;total++;if(inn)inside++;x.fillStyle=inn?'rgba(76,175,80,0.6)':'rgba(244,67,54,0.6)';x.fillRect(px,py,3,3);}upd();}
function upd(){document.getElementById('out').textContent=total?('点 '+total+' / 円内 '+inside+' → π ≒ '+(4*inside/total).toFixed(5)+'（本物 3.14159）'):'点を打ってみよう';}
reset();
`);
S(CLOCK, '2進数時計', `
.row{display:flex;align-items:center;gap:8px;margin:10px 0}
.lab{width:44px;font-weight:bold}
.bit{width:34px;height:34px;border-radius:50%;background:#ddd;border:2px solid #999;display:flex;align-items:center;justify-content:center;font-size:13px;color:#888}
.bit.on{background:#1565c0;color:#fff;border-color:#0d47a1;box-shadow:0 0 10px #64b5f6}
.val{font-size:20px;font-weight:bold;margin-left:8px}
`, `
<h1>2進数時計</h1>
<p>点灯している丸の数字を足すと、時・分・秒になります。</p>
<div class="card">
<div class="row"><span class="lab">時</span><span id="h"></span><span class="val" id="hv"></span></div>
<div class="row"><span class="lab">分</span><span id="m"></span><span class="val" id="mv"></span></div>
<div class="row"><span class="lab">秒</span><span id="s"></span><span class="val" id="sv"></span></div>
</div>
<p id="now"></p>
`, `
function row(id, v, bits) {
  var html = '';
  for (var i = bits - 1; i >= 0; i--) {
    var p = Math.pow(2, i);
    html += '<span class="bit' + ((v & p) ? ' on' : '') + '" style="display:inline-flex;margin-right:6px">' + p + '</span>';
  }
  document.getElementById(id).innerHTML = html;
}
function tick() {
  var d = new Date();
  row('h', d.getHours(), 5); row('m', d.getMinutes(), 6); row('s', d.getSeconds(), 6);
  document.getElementById('hv').textContent = d.getHours();
  document.getElementById('mv').textContent = d.getMinutes();
  document.getElementById('sv').textContent = d.getSeconds();
  document.getElementById('now').textContent = '現在時刻: ' + d.toLocaleTimeString('ja-JP');
}
tick(); setInterval(tick, 250);
`);

S(CLOCK, '言葉の時計', `
.big{font-size:34px;line-height:1.7;text-align:center;padding:28px 10px}
.sub{text-align:center;color:#666}
`, `
<h1>言葉の時計</h1>
<div class="card big" id="words">読み込み中…</div>
<p class="sub" id="sub"></p>
`, `
var K = ['零','一','二','三','四','五','六','七','八','九'];
function kanji(n) {
  if (n < 10) return K[n];
  var t = Math.floor(n / 10), o = n % 10;
  return (t > 1 ? K[t] : '') + '十' + (o ? K[o] : '');
}
function tick() {
  var d = new Date(), h = d.getHours(), m = d.getMinutes(), s = d.getSeconds();
  var ampm = h < 12 ? '午前' : '午後';
  var h12 = h % 12; if (h12 === 0) h12 = 12;
  var text = 'いまは ' + ampm + kanji(h12) + '時';
  text += (m === 0 ? 'ちょうど' : kanji(m) + '分');
  text += kanji(s) + '秒です';
  document.getElementById('words').textContent = text;
  document.getElementById('sub').textContent = d.toLocaleString('ja-JP');
}
tick(); setInterval(tick, 500);
`);

S(CLOCK, 'ラップ付きストップウォッチ', `
.time{font-size:52px;font-variant-numeric:tabular-nums;text-align:center;margin:16px 0}
table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #ccc;padding:6px;text-align:right}
`, `
<h1>ラップ付きストップウォッチ</h1>
<div class="time" id="time">00:00.00</div>
<p><button id="start">スタート</button> <button id="lap">ラップ</button> <button id="reset">リセット</button></p>
<table><thead><tr><th>周</th><th>ラップ</th><th>合計</th></tr></thead><tbody id="laps"></tbody></table>
`, `
var startAt = 0, elapsed = 0, running = false, timer = null, lapCount = 0, lastLap = 0;
function fmt(ms) {
  var cs = Math.floor(ms / 10) % 100, sec = Math.floor(ms / 1000) % 60, min = Math.floor(ms / 60000);
  function p(n) { return (n < 10 ? '0' : '') + n; }
  return p(min) + ':' + p(sec) + '.' + p(cs);
}
function now() { return elapsed + (running ? Date.now() - startAt : 0); }
function show() { document.getElementById('time').textContent = fmt(now()); }
document.getElementById('start').onclick = function () {
  if (running) { elapsed = now(); running = false; clearInterval(timer); this.textContent = '再開'; }
  else { startAt = Date.now(); running = true; timer = setInterval(show, 31); this.textContent = 'ストップ'; }
  show();
};
document.getElementById('lap').onclick = function () {
  if (!running && elapsed === 0) return;
  var total = now(); lapCount++;
  var tr = document.createElement('tr');
  tr.innerHTML = '<td>' + lapCount + '</td><td>' + fmt(total - lastLap) + '</td><td>' + fmt(total) + '</td>';
  var body = document.getElementById('laps');
  body.insertBefore(tr, body.firstChild);
  lastLap = total;
};
document.getElementById('reset').onclick = function () {
  running = false; elapsed = 0; lapCount = 0; lastLap = 0; clearInterval(timer);
  document.getElementById('laps').innerHTML = '';
  document.getElementById('start').textContent = 'スタート'; show();
};
show();
`);

S(CLOCK, 'インターバルタイマー', `
.phase{font-size:28px;text-align:center;font-weight:bold}
.time{font-size:64px;text-align:center;font-variant-numeric:tabular-nums}
.bar{height:16px;background:#e0e0e0;border-radius:8px;overflow:hidden}
.bar div{height:100%;background:#2e7d32;width:100%;transition:width .2s linear}
label{display:inline-block;margin:6px 10px 6px 0}input[type=number]{width:70px}
`, `
<h1>インターバルタイマー</h1>
<p>運動と休憩を交互に繰り返します（筋トレ・勉強に）。</p>
<p>
<label>運動(秒) <input type="number" id="work" value="30" min="1"></label>
<label>休憩(秒) <input type="number" id="rest" value="10" min="1"></label>
<label>回数 <input type="number" id="rounds" value="4" min="1"></label>
</p>
<div class="card"><div class="phase" id="phase">準備OK</div><div class="time" id="time">--</div>
<div class="bar"><div id="bar"></div></div><p id="round" style="text-align:center"></p></div>
<p><button id="start">スタート</button> <button id="stop">停止</button></p>
`, `
var timer = null, phase = 'work', round = 1, remain = 0, total = 1;
function beep(freq) {
  try {
    var ctx = new (window.AudioContext || window.webkitAudioContext)();
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = freq; o.connect(g); g.connect(ctx.destination);
    g.gain.setValueAtTime(0.2, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    o.start(); o.stop(ctx.currentTime + 0.4);
  } catch (e) {}
}
function show() {
  document.getElementById('phase').textContent = phase === 'work' ? '💪 運動中' : '☕ 休憩中';
  document.getElementById('time').textContent = remain;
  document.getElementById('bar').style.width = (remain / total * 100) + '%';
  document.getElementById('bar').style.background = phase === 'work' ? '#2e7d32' : '#ef6c00';
  document.getElementById('round').textContent = round + ' / ' + document.getElementById('rounds').value + ' 回目';
}
function next() {
  var rounds = +document.getElementById('rounds').value;
  if (phase === 'work') {
    if (round >= rounds) { finish(); return; }
    phase = 'rest'; total = remain = +document.getElementById('rest').value; beep(660);
  } else {
    round++; phase = 'work'; total = remain = +document.getElementById('work').value; beep(990);
  }
  show();
}
function finish() {
  clearInterval(timer); timer = null; beep(1320);
  document.getElementById('phase').textContent = '🎉 完了！';
  document.getElementById('time').textContent = '0';
  document.getElementById('bar').style.width = '0%';
}
document.getElementById('start').onclick = function () {
  clearInterval(timer); phase = 'work'; round = 1;
  total = remain = +document.getElementById('work').value; beep(990); show();
  timer = setInterval(function () { remain--; if (remain <= 0) next(); else show(); }, 1000);
};
document.getElementById('stop').onclick = function () {
  clearInterval(timer); timer = null;
  document.getElementById('phase').textContent = '停止中';
};
`);

S(CLOCK, 'メトロノーム', `
.dot{width:70px;height:70px;border-radius:50%;background:#cfd8dc;margin:20px auto;transition:background .05s}
.dot.hit{background:#e53935}.dot.accent{background:#1565c0}
.bpm{font-size:44px;text-align:center;font-weight:bold}
input[type=range]{width:100%}
`, `
<h1>メトロノーム</h1>
<div class="bpm"><span id="bpmVal">100</span> BPM</div>
<input type="range" id="bpm" min="40" max="208" value="100">
<p>拍子:
<select id="beats"><option value="2">2拍子</option><option value="3">3拍子</option><option value="4" selected>4拍子</option><option value="6">6拍子</option></select>
<span id="beatLabel"></span></p>
<div class="dot" id="dot"></div>
<p style="text-align:center"><button id="toggle">▶ スタート</button></p>
`, `
var timer = null, beat = 0, ctx = null;
var bpmEl = document.getElementById('bpm');
bpmEl.oninput = function () { document.getElementById('bpmVal').textContent = bpmEl.value; restart(); };
document.getElementById('beats').onchange = function () { beat = 0; };
function click(accent) {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  var o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.value = accent ? 1568 : 1046; o.connect(g); g.connect(ctx.destination);
  g.gain.setValueAtTime(0.25, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
  o.start(); o.stop(ctx.currentTime + 0.08);
}
function step() {
  var beats = +document.getElementById('beats').value;
  var accent = (beat % beats === 0);
  click(accent);
  var dot = document.getElementById('dot');
  dot.className = 'dot ' + (accent ? 'accent' : 'hit');
  setTimeout(function () { dot.className = 'dot'; }, 90);
  document.getElementById('beatLabel').textContent = ' ' + (beat % beats + 1) + ' 拍目';
  beat++;
}
function restart() {
  if (!timer) return;
  clearInterval(timer);
  timer = setInterval(step, 60000 / (+bpmEl.value));
}
document.getElementById('toggle').onclick = function () {
  if (timer) { clearInterval(timer); timer = null; this.textContent = '▶ スタート'; }
  else { beat = 0; step(); timer = setInterval(step, 60000 / (+bpmEl.value)); this.textContent = '■ ストップ'; }
};
`);

S(CLOCK, 'タイムゾーン変換', `
select,input{margin:4px 0}.result{font-size:20px;line-height:1.8}
`, `
<h1>タイムゾーン変換</h1>
<p>ある都市の日時を、別の都市の時刻に直します。</p>
<p><input type="datetime-local" id="dt"></p>
<p>変換元 <select id="from"></select></p>
<p>変換先 <select id="to"></select></p>
<p><button id="conv">変換する</button> <button id="swap">⇅ 入れ替え</button></p>
<div class="card result" id="result">日時を入れて変換してください。</div>
`, `
var ZONES = [['Asia/Tokyo','東京'],['Asia/Shanghai','上海'],['Asia/Kolkata','インド'],['Europe/London','ロンドン'],['Europe/Paris','パリ'],['America/New_York','ニューヨーク'],['America/Los_Angeles','ロサンゼルス'],['Australia/Sydney','シドニー'],['Pacific/Honolulu','ホノルル'],['UTC','UTC']];
function fill(id, sel) {
  var el = document.getElementById(id);
  ZONES.forEach(function (z) {
    var o = document.createElement('option'); o.value = z[0]; o.textContent = z[1] + ' (' + z[0] + ')';
    if (z[0] === sel) o.selected = true;
    el.appendChild(o);
  });
}
fill('from', 'Asia/Tokyo'); fill('to', 'America/New_York');
var now = new Date();
document.getElementById('dt').value = now.toISOString().slice(0, 16);
function offsetMs(date, zone) {
  var parts = new Intl.DateTimeFormat('en-US', { timeZone: zone, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(date);
  var p = {};
  parts.forEach(function (x) { p[x.type] = +x.value; });
  var asUTC = Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second);
  return asUTC - Math.floor(date.getTime() / 1000) * 1000;
}
function convert() {
  var v = document.getElementById('dt').value;
  if (!v) return;
  var from = document.getElementById('from').value, to = document.getElementById('to').value;
  var naive = new Date(v + ':00Z').getTime();
  var utc = naive - offsetMs(new Date(naive), from);
  utc = naive - offsetMs(new Date(utc), from);
  var d = new Date(utc);
  function fmt(zone) {
    return new Intl.DateTimeFormat('ja-JP', { timeZone: zone, dateStyle: 'full', timeStyle: 'medium' }).format(d);
  }
  document.getElementById('result').innerHTML =
    '変換元: ' + fmt(from) + '<br>変換先: <b>' + fmt(to) + '</b><br>UTC: ' + d.toISOString();
}
document.getElementById('conv').onclick = convert;
document.getElementById('swap').onclick = function () {
  var f = document.getElementById('from'), t = document.getElementById('to');
  var tmp = f.value; f.value = t.value; t.value = tmp; convert();
};
convert();
`);

S(CLOCK, 'UNIX時間変換', `
.result{font-size:18px;line-height:1.9;word-break:break-all}input{margin:4px 0}
`, `
<h1>UNIX時間変換</h1>
<p>1970年1月1日からの経過秒数（UNIX時間）と日時の相互変換です。</p>
<div class="card"><p>現在: <b id="nowUnix"></b> 秒<br><span id="nowDate"></span></p></div>
<p><input type="number" id="unix" placeholder="UNIX秒 例: 1735689600"> <button id="toDate">→ 日時へ</button></p>
<p><input type="datetime-local" id="dt" step="1"> <button id="toUnix">→ UNIX秒へ</button></p>
<div class="card result" id="result"></div>
`, `
function showNow() {
  var d = new Date();
  document.getElementById('nowUnix').textContent = Math.floor(d.getTime() / 1000);
  document.getElementById('nowDate').textContent = d.toLocaleString('ja-JP');
}
showNow(); setInterval(showNow, 1000);
document.getElementById('unix').value = Math.floor(Date.now() / 1000);
document.getElementById('toDate').onclick = function () {
  var v = +document.getElementById('unix').value;
  var d = new Date(v * 1000);
  document.getElementById('result').innerHTML = isNaN(d) ? '数値を入れてください。' :
    '日本時間: <b>' + d.toLocaleString('ja-JP') + '</b><br>UTC: ' + d.toUTCString() + '<br>ISO: ' + d.toISOString();
};
document.getElementById('toUnix').onclick = function () {
  var v = document.getElementById('dt').value;
  if (!v) { document.getElementById('result').textContent = '日時を選んでください。'; return; }
  var d = new Date(v);
  document.getElementById('result').innerHTML = 'UNIX秒: <b>' + Math.floor(d.getTime() / 1000) + '</b><br>ミリ秒: ' + d.getTime();
};
document.getElementById('toDate').click();
`);

S(CLOCK, '1年のカレンダーヒートマップ', `
.grid{display:grid;grid-template-columns:repeat(53,1fr);gap:2px}
.cell{aspect-ratio:1;border-radius:2px;background:#ebedf0;cursor:pointer}
.legend span{display:inline-block;width:14px;height:14px;border-radius:2px;vertical-align:middle;margin:0 2px}
`, `
<h1>1年のカレンダーヒートマップ</h1>
<p>1年分の日を色の濃さで表します（GitHubの草のような表示）。マスをクリックすると詳細が出ます。</p>
<p><input type="number" id="year" min="1970" max="2100"> 年 <button id="draw">表示</button></p>
<div class="grid" id="grid"></div>
<p class="legend">少 <span style="background:#ebedf0"></span><span style="background:#9be9a8"></span><span style="background:#40c463"></span><span style="background:#30a14e"></span><span style="background:#216e39"></span> 多</p>
<p id="detail">マスをクリックしてください。</p>
`, `
var COLORS = ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'];
document.getElementById('year').value = new Date().getFullYear();
function seeded(n) { var x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
function draw() {
  var year = +document.getElementById('year').value;
  var grid = document.getElementById('grid'); grid.innerHTML = '';
  var d = new Date(year, 0, 1);
  for (var i = 0; i < d.getDay(); i++) {
    var blank = document.createElement('div'); grid.appendChild(blank);
  }
  var total = 0;
  while (d.getFullYear() === year) {
    (function (date) {
      var key = date.getFullYear() * 1000 + Math.floor((date - new Date(year, 0, 0)) / 86400000);
      var weekend = (date.getDay() === 0 || date.getDay() === 6);
      var v = Math.floor(seeded(key) * (weekend ? 3 : 6));
      if (v > 4) v = 4;
      total += v;
      var cell = document.createElement('div');
      cell.className = 'cell'; cell.style.background = COLORS[v];
      cell.title = date.toLocaleDateString('ja-JP') + ': ' + v + ' 件';
      cell.onclick = function () {
        document.getElementById('detail').textContent = date.toLocaleDateString('ja-JP', { dateStyle: 'full' }) + ' … 活動量 ' + v + ' 件';
      };
      grid.appendChild(cell);
    })(new Date(d));
    d.setDate(d.getDate() + 1);
  }
  document.getElementById('detail').textContent = year + '年の合計活動量: ' + total + ' 件（マスをクリックで日別表示）';
}
document.getElementById('draw').onclick = draw;
draw();
`);

S(CANVAS, '左右対称お絵描き', `
canvas{border:2px solid #999;background:#fff;touch-action:none;max-width:100%}
`, `
<h1>左右対称お絵描き</h1>
<p>左半分に描くと、右半分に鏡写しで描かれます。</p>
<p><input type="color" id="color" value="#1565c0"> 太さ <input type="range" id="size" min="1" max="30" value="5">
<button id="clear">消す</button></p>
<canvas id="cv" width="640" height="420"></canvas>
`, `
var cv = document.getElementById('cv'), ctx = cv.getContext('2d');
var drawing = false, last = null;
function guide() {
  ctx.save(); ctx.strokeStyle = '#ddd'; ctx.setLineDash([6, 6]);
  ctx.beginPath(); ctx.moveTo(cv.width / 2, 0); ctx.lineTo(cv.width / 2, cv.height); ctx.stroke(); ctx.restore();
}
guide();
function pos(e) {
  var r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height };
}
function segment(a, b) {
  ctx.strokeStyle = document.getElementById('color').value;
  ctx.lineWidth = +document.getElementById('size').value;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cv.width - a.x, a.y); ctx.lineTo(cv.width - b.x, b.y); ctx.stroke();
}
cv.addEventListener('pointerdown', function (e) { drawing = true; last = pos(e); segment(last, last); });
cv.addEventListener('pointermove', function (e) { if (!drawing) return; var p = pos(e); segment(last, p); last = p; });
window.addEventListener('pointerup', function () { drawing = false; });
document.getElementById('clear').onclick = function () { ctx.clearRect(0, 0, cv.width, cv.height); guide(); };
`);

S(CANVAS, '万華鏡', `
canvas{border:2px solid #333;background:#111;touch-action:none;max-width:100%;border-radius:50%}
`, `
<h1>万華鏡</h1>
<p>円の中でドラッグすると、8方向に回転コピーされて模様になります。色は自動で変化します。</p>
<p><button id="clear">消す</button> <button id="auto">自動で描く</button></p>
<canvas id="cv" width="480" height="480"></canvas>
`, `
var cv = document.getElementById('cv'), ctx = cv.getContext('2d');
var drawing = false, last = null, hue = 0, autoTimer = null;
var CX = 240, CY = 240, SEG = 8;
function pos(e) {
  var r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) * cv.width / r.width - CX, y: (e.clientY - r.top) * cv.height / r.height - CY };
}
function drawSeg(a, b) {
  hue = (hue + 1.5) % 360;
  ctx.strokeStyle = 'hsl(' + hue + ',90%,65%)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (var i = 0; i < SEG; i++) {
    var ang = i * Math.PI * 2 / SEG, cos = Math.cos(ang), sin = Math.sin(ang);
    ctx.beginPath();
    ctx.moveTo(CX + a.x * cos - a.y * sin, CY + a.x * sin + a.y * cos);
    ctx.lineTo(CX + b.x * cos - b.y * sin, CY + b.x * sin + b.y * cos);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(CX + a.x * cos + a.y * sin, CY + a.x * sin - a.y * cos);
    ctx.lineTo(CX + b.x * cos + b.y * sin, CY + b.x * sin - b.y * cos);
    ctx.stroke();
  }
}
cv.addEventListener('pointerdown', function (e) { drawing = true; last = pos(e); });
cv.addEventListener('pointermove', function (e) { if (!drawing) return; var p = pos(e); drawSeg(last, p); last = p; });
window.addEventListener('pointerup', function () { drawing = false; });
document.getElementById('clear').onclick = function () { ctx.fillStyle = '#111'; ctx.fillRect(0, 0, 480, 480); };
document.getElementById('auto').onclick = function () {
  if (autoTimer) { clearInterval(autoTimer); autoTimer = null; this.textContent = '自動で描く'; return; }
  this.textContent = '自動を止める';
  var t = 0, prev = { x: 0, y: 0 };
  autoTimer = setInterval(function () {
    t += 0.05;
    var p = { x: Math.sin(t * 1.3) * 150, y: Math.cos(t * 2.1) * 150 };
    drawSeg(prev, p); prev = p;
  }, 30);
};
ctx.fillStyle = '#111'; ctx.fillRect(0, 0, 480, 480);
`);

S(CANVAS, 'スピログラフ', `
canvas{border:2px solid #999;background:#fff;max-width:100%}
label{display:inline-block;margin-right:14px}input[type=range]{vertical-align:middle}
`, `
<h1>スピログラフ</h1>
<p>大きな円の中で小さな円を転がしたときの、ペン先の軌跡です。</p>
<p>
<label>外円 R <input type="range" id="R" min="60" max="180" value="150"> <span id="Rv"></span></label>
<label>内円 r <input type="range" id="r" min="10" max="120" value="55"> <span id="rv"></span></label>
<label>ペン位置 d <input type="range" id="d" min="5" max="120" value="80"> <span id="dv"></span></label>
</p>
<p><input type="color" id="color" value="#c2185b"> <button id="draw">描く</button> <button id="random">ランダム</button></p>
<canvas id="cv" width="480" height="480"></canvas>
`, `
var cv = document.getElementById('cv'), ctx = cv.getContext('2d');
function gcd(a, b) { return b ? gcd(b, a % b) : a; }
function labels() {
  ['R', 'r', 'd'].forEach(function (id) { document.getElementById(id + 'v').textContent = document.getElementById(id).value; });
}
function draw() {
  labels();
  var R = +document.getElementById('R').value, r = +document.getElementById('r').value, d = +document.getElementById('d').value;
  ctx.clearRect(0, 0, 480, 480);
  ctx.strokeStyle = document.getElementById('color').value; ctx.lineWidth = 1.4;
  var turns = r / gcd(R, r), maxT = Math.PI * 2 * turns;
  ctx.beginPath();
  for (var t = 0; t <= maxT; t += 0.01) {
    var x = 240 + (R - r) * Math.cos(t) + d * Math.cos((R - r) / r * t);
    var y = 240 + (R - r) * Math.sin(t) - d * Math.sin((R - r) / r * t);
    if (t === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
}
['R', 'r', 'd', 'color'].forEach(function (id) { document.getElementById(id).oninput = draw; });
document.getElementById('draw').onclick = draw;
document.getElementById('random').onclick = function () {
  document.getElementById('R').value = 90 + Math.floor(Math.random() * 90);
  document.getElementById('r').value = 15 + Math.floor(Math.random() * 90);
  document.getElementById('d').value = 20 + Math.floor(Math.random() * 90);
  document.getElementById('color').value = '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0');
  draw();
};
draw();
`);

S(CANVAS, 'リサージュ図形', `
canvas{border:2px solid #999;background:#101820;max-width:100%}
label{display:inline-block;margin-right:14px}
`, `
<h1>リサージュ図形</h1>
<p>x = sin(a·t)、y = sin(b·t + δ) の軌跡です。a と b の比で模様が変わります。</p>
<p>
<label>a <input type="range" id="a" min="1" max="10" value="3"> <span id="av"></span></label>
<label>b <input type="range" id="b" min="1" max="10" value="2"> <span id="bv"></span></label>
<label>位相 δ <input type="range" id="delta" min="0" max="628" value="157"> <span id="deltav"></span></label>
</p>
<p><button id="toggle">アニメーション停止</button></p>
<canvas id="cv" width="480" height="420"></canvas>
`, `
var cv = document.getElementById('cv'), ctx = cv.getContext('2d');
var running = true, phase = 0;
function draw() {
  var a = +document.getElementById('a').value, b = +document.getElementById('b').value;
  var delta = +document.getElementById('delta').value / 100;
  document.getElementById('av').textContent = a;
  document.getElementById('bv').textContent = b;
  document.getElementById('deltav').textContent = delta.toFixed(2);
  ctx.fillStyle = '#101820'; ctx.fillRect(0, 0, 480, 420);
  ctx.strokeStyle = '#4dd0e1'; ctx.lineWidth = 2; ctx.beginPath();
  for (var t = 0; t <= Math.PI * 2; t += 0.005) {
    var x = 240 + Math.sin(a * t + phase) * 200;
    var y = 210 + Math.sin(b * t + delta) * 180;
    if (t === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  if (running) { phase += 0.01; requestAnimationFrame(draw); }
}
['a', 'b', 'delta'].forEach(function (id) { document.getElementById(id).oninput = function () { if (!running) draw(); }; });
document.getElementById('toggle').onclick = function () {
  running = !running; this.textContent = running ? 'アニメーション停止' : 'アニメーション開始';
  if (running) draw();
};
draw();
`);

S(CANVAS, '正弦波の実験', `
canvas{border:2px solid #999;background:#fff;max-width:100%}
label{display:inline-block;margin:4px 14px 4px 0}
`, `
<h1>正弦波の実験</h1>
<p>振幅・周波数を変えると波形がどう変わるか観察できます。2つ目の波を重ねると合成波（紫）も表示されます。</p>
<p>
<label>振幅 <input type="range" id="amp" min="10" max="120" value="70"></label>
<label>周波数 <input type="range" id="freq" min="1" max="8" value="2"></label>
<label>速さ <input type="range" id="speed" min="0" max="10" value="3"></label>
<label><input type="checkbox" id="second" checked> 2つ目の波を重ねる</label>
</p>
<canvas id="cv" width="640" height="320"></canvas>
<p id="info"></p>
`, `
var cv = document.getElementById('cv'), ctx = cv.getContext('2d');
var t = 0;
function wave(amp, freq, color, width) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath();
  for (var x = 0; x <= 640; x++) {
    var y = 160 + Math.sin(x / 640 * Math.PI * 2 * freq - t) * amp;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
}
function draw() {
  var amp = +document.getElementById('amp').value;
  var freq = +document.getElementById('freq').value;
  var useSecond = document.getElementById('second').checked;
  ctx.clearRect(0, 0, 640, 320);
  ctx.strokeStyle = '#ccc'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, 160); ctx.lineTo(640, 160); ctx.stroke();
  wave(amp, freq, '#1565c0', 2.5);
  if (useSecond) {
    wave(amp * 0.6, freq * 2, '#ef6c00', 1.8);
    ctx.strokeStyle = '#8e24aa'; ctx.lineWidth = 2.5; ctx.beginPath();
    for (var x = 0; x <= 640; x++) {
      var y = 160 + Math.sin(x / 640 * Math.PI * 2 * freq - t) * amp
                  + Math.sin(x / 640 * Math.PI * 2 * freq * 2 - t) * amp * 0.6;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  document.getElementById('info').textContent = '青: 振幅 ' + amp + ' / 周波数 ' + freq + (useSecond ? '　橙: 2倍の周波数の波　紫: 合成波' : '');
  t += (+document.getElementById('speed').value) * 0.02;
  requestAnimationFrame(draw);
}
draw();
`);

S(CANVAS, '跳ねるボールの物理', `
canvas{border:2px solid #999;background:#f5f9ff;max-width:100%}
label{display:inline-block;margin-right:14px}
`, `
<h1>跳ねるボールの物理</h1>
<p>キャンバスをクリックするとボールが増えます。重力で落ち、床で跳ね返ります。</p>
<p><label>重力 <input type="range" id="grav" min="0" max="20" value="8"></label>
<label>反発係数 <input type="range" id="bounce" min="10" max="98" value="82"></label>
<button id="clear">全部消す</button> <span id="count"></span></p>
<canvas id="cv" width="640" height="420"></canvas>
`, `
var cv = document.getElementById('cv'), ctx = cv.getContext('2d');
var balls = [];
function addBall(x, y) {
  balls.push({ x: x, y: y, vx: (Math.random() - 0.5) * 7, vy: 0, r: 10 + Math.random() * 18,
    color: 'hsl(' + Math.floor(Math.random() * 360) + ',80%,55%)' });
  document.getElementById('count').textContent = balls.length + ' 個';
}
for (var i = 0; i < 6; i++) addBall(80 + i * 90, 60 + Math.random() * 100);
cv.onclick = function (e) {
  var r = cv.getBoundingClientRect();
  addBall((e.clientX - r.left) * 640 / r.width, (e.clientY - r.top) * 420 / r.height);
};
document.getElementById('clear').onclick = function () { balls = []; document.getElementById('count').textContent = '0 個'; };
function step() {
  var g = +document.getElementById('grav').value / 20;
  var bounce = +document.getElementById('bounce').value / 100;
  ctx.clearRect(0, 0, 640, 420);
  balls.forEach(function (b) {
    b.vy += g; b.x += b.vx; b.y += b.vy;
    if (b.x < b.r) { b.x = b.r; b.vx = -b.vx * bounce; }
    if (b.x > 640 - b.r) { b.x = 640 - b.r; b.vx = -b.vx * bounce; }
    if (b.y > 420 - b.r) { b.y = 420 - b.r; b.vy = -b.vy * bounce; b.vx *= 0.98; if (Math.abs(b.vy) < 0.6) b.vy = 0; }
    if (b.y < b.r) { b.y = b.r; b.vy = -b.vy * bounce; }
    ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(b.x - b.r / 3, b.y - b.r / 3, b.r / 4, 0, Math.PI * 2); ctx.fill();
  });
  requestAnimationFrame(step);
}
step();
`);

S(CANVAS, '振り子ウェーブ', `
canvas{border:2px solid #999;background:#101820;max-width:100%}
`, `
<h1>振り子ウェーブ</h1>
<p>長さが少しずつ違う15個の振り子を同時に揺らすと、波のような模様が生まれては消えます。</p>
<p><button id="restart">最初から揺らす</button> <span id="sec"></span></p>
<canvas id="cv" width="640" height="420"></canvas>
`, `
var cv = document.getElementById('cv'), ctx = cv.getContext('2d');
var start = performance.now(), N = 15;
document.getElementById('restart').onclick = function () { start = performance.now(); };
function draw(now) {
  var t = (now - start) / 1000;
  ctx.fillStyle = '#101820'; ctx.fillRect(0, 0, 640, 420);
  for (var i = 0; i < N; i++) {
    var len = 150 + i * 14;
    var period = 2 * Math.PI * Math.sqrt(len / 980);
    var angle = 0.45 * Math.cos(2 * Math.PI * t / period);
    var x0 = 50 + i * 38, y0 = 30;
    var x = x0 + Math.sin(angle) * len, y = y0 + Math.cos(angle) * len;
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.stroke();
    ctx.fillStyle = 'hsl(' + (i * 360 / N) + ',85%,65%)';
    ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill();
  }
  document.getElementById('sec').textContent = '経過 ' + t.toFixed(1) + ' 秒';
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
`);

S(CANVAS, '太陽系の公転', `
canvas{border:2px solid #333;background:#050914;max-width:100%}
`, `
<h1>太陽系の公転</h1>
<p>惑星が太陽のまわりを回ります（大きさと距離は見やすさ優先の模式図です）。</p>
<p>速さ <input type="range" id="speed" min="0" max="20" value="5"> <button id="toggle">一時停止</button></p>
<canvas id="cv" width="640" height="560"></canvas>
`, `
var cv = document.getElementById('cv'), ctx = cv.getContext('2d');
var PLANETS = [
  ['水星', 42, 4, '#b0a89f', 4.15], ['金星', 66, 7, '#e8c87a', 1.62],
  ['地球', 92, 7.5, '#4da3ff', 1], ['火星', 118, 5.5, '#e07a4a', 0.53],
  ['木星', 152, 15, '#d8b48f', 0.084], ['土星', 192, 13, '#e6d29a', 0.034],
  ['天王星', 228, 10, '#9fe3e0', 0.012], ['海王星', 258, 10, '#6a8cff', 0.006]
];
var angles = PLANETS.map(function () { return Math.random() * Math.PI * 2; });
var running = true;
document.getElementById('toggle').onclick = function () {
  running = !running; this.textContent = running ? '一時停止' : '再開';
};
function draw() {
  var cx = 320, cy = 280;
  ctx.fillStyle = '#050914'; ctx.fillRect(0, 0, 640, 560);
  ctx.fillStyle = '#fff';
  for (var s = 0; s < 90; s++) {
    var sx = (s * 137.5) % 640, sy = (s * 89.3) % 560;
    ctx.globalAlpha = 0.35 + (s % 5) / 8; ctx.fillRect(sx, sy, 1.6, 1.6);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffd54f'; ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff8e1'; ctx.font = '12px sans-serif'; ctx.fillText('太陽', cx - 12, cy + 34);
  var speed = +document.getElementById('speed').value;
  PLANETS.forEach(function (p, i) {
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx, cy, p[1], 0, Math.PI * 2); ctx.stroke();
    if (running) angles[i] += 0.012 * p[4] * speed;
    var x = cx + Math.cos(angles[i]) * p[1], y = cy + Math.sin(angles[i]) * p[1];
    ctx.fillStyle = p[3]; ctx.beginPath(); ctx.arc(x, y, p[2], 0, Math.PI * 2); ctx.fill();
    if (p[0] === '土星') {
      ctx.strokeStyle = '#cbbd8a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x, y, p[2] * 1.9, p[2] * 0.55, -0.35, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = '#dbe7ff'; ctx.font = '12px sans-serif';
    ctx.fillText(p[0], x + p[2] + 3, y + 4);
  });
  requestAnimationFrame(draw);
}
draw();
`);

S(CANVAS, 'ライフゲーム', `
canvas{border:2px solid #999;background:#fff;max-width:100%}
`, `
<h1>ライフゲーム</h1>
<p>セルが「生きている隣が2〜3個なら生存、死んだセルは隣がちょうど3個で誕生」というルールで増減します。マスをクリックして配置できます。</p>
<p><button id="toggle">▶ 開始</button> <button id="step">1世代進める</button>
<button id="random">ランダム配置</button> <button id="clear">全消去</button> <span id="gen"></span></p>
<canvas id="cv" width="600" height="400"></canvas>
`, `
var cv = document.getElementById('cv'), ctx = cv.getContext('2d');
var COLS = 60, ROWS = 40, CELL = 10, grid = [], gen = 0, timer = null;
function empty() { grid = []; for (var y = 0; y < ROWS; y++) { grid.push(new Array(COLS).fill(0)); } gen = 0; }
function randomize() {
  empty();
  for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) grid[y][x] = Math.random() < 0.28 ? 1 : 0;
  draw();
}
function draw() {
  ctx.clearRect(0, 0, 600, 400);
  var alive = 0;
  for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) {
    if (grid[y][x]) { alive++; ctx.fillStyle = '#2e7d32'; ctx.fillRect(x * CELL + 0.5, y * CELL + 0.5, CELL - 1, CELL - 1); }
  }
  document.getElementById('gen').textContent = '第 ' + gen + ' 世代 / 生存 ' + alive;
}
function step() {
  var next = [];
  for (var y = 0; y < ROWS; y++) {
    next.push([]);
    for (var x = 0; x < COLS; x++) {
      var n = 0;
      for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        var nx = (x + dx + COLS) % COLS, ny = (y + dy + ROWS) % ROWS;
        n += grid[ny][nx];
      }
      next[y][x] = (grid[y][x] && (n === 2 || n === 3)) || (!grid[y][x] && n === 3) ? 1 : 0;
    }
  }
  grid = next; gen++; draw();
}
cv.onclick = function (e) {
  var r = cv.getBoundingClientRect();
  var x = Math.floor((e.clientX - r.left) * COLS / r.width);
  var y = Math.floor((e.clientY - r.top) * ROWS / r.height);
  if (grid[y] && grid[y][x] !== undefined) { grid[y][x] = grid[y][x] ? 0 : 1; draw(); }
};
document.getElementById('toggle').onclick = function () {
  if (timer) { clearInterval(timer); timer = null; this.textContent = '▶ 開始'; }
  else { timer = setInterval(step, 120); this.textContent = '■ 停止'; }
};
document.getElementById('step').onclick = step;
document.getElementById('random').onclick = randomize;
document.getElementById('clear').onclick = function () { empty(); draw(); };
randomize();
`);

S(CANVAS, 'ラングトンのアリ', `
canvas{border:2px solid #999;background:#fff;max-width:100%}
`, `
<h1>ラングトンのアリ</h1>
<p>アリは白いマスで右に曲がって黒く塗り、黒いマスで左に曲がって白く戻します。単純なルールから複雑な模様が生まれます。</p>
<p><button id="toggle">▶ 開始</button> <button id="reset">リセット</button>
速さ <input type="range" id="speed" min="1" max="200" value="60"> <span id="steps"></span></p>
<canvas id="cv" width="500" height="500"></canvas>
`, `
var cv = document.getElementById('cv'), ctx = cv.getContext('2d');
var N = 100, CELL = 5, grid, ax, ay, dir, steps, timer = null;
var DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
function reset() {
  grid = []; for (var y = 0; y < N; y++) grid.push(new Array(N).fill(0));
  ax = 50; ay = 50; dir = 0; steps = 0;
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 500, 500);
  showSteps();
}
function showSteps() { document.getElementById('steps').textContent = steps + ' 歩'; }
function oneStep() {
  if (grid[ay][ax] === 0) { dir = (dir + 1) % 4; grid[ay][ax] = 1; }
  else { dir = (dir + 3) % 4; grid[ay][ax] = 0; }
  ctx.fillStyle = grid[ay][ax] ? '#263238' : '#fff';
  ctx.fillRect(ax * CELL, ay * CELL, CELL, CELL);
  ax = (ax + DX[dir] + N) % N; ay = (ay + DY[dir] + N) % N; steps++;
  ctx.fillStyle = '#e53935'; ctx.fillRect(ax * CELL, ay * CELL, CELL, CELL);
}
document.getElementById('toggle').onclick = function () {
  if (timer) { clearInterval(timer); timer = null; this.textContent = '▶ 開始'; }
  else {
    this.textContent = '■ 停止';
    timer = setInterval(function () {
      var n = +document.getElementById('speed').value;
      for (var i = 0; i < n; i++) oneStep();
      showSteps();
    }, 30);
  }
};
document.getElementById('reset').onclick = reset;
reset();
`);

S(CANVAS, 'マンデルブロ集合', `
canvas{border:2px solid #333;max-width:100%;cursor:zoom-in}
`, `
<h1>マンデルブロ集合</h1>
<p>フラクタル図形です。クリックした場所を中心に拡大します。</p>
<p>繰り返し回数 <input type="range" id="iter" min="30" max="300" value="100"> <span id="iterVal"></span>
<button id="reset">全体に戻る</button> <span id="zoomLabel"></span></p>
<canvas id="cv" width="560" height="420"></canvas>
`, `
var cv = document.getElementById('cv'), ctx = cv.getContext('2d');
var cx = -0.6, cy = 0, scale = 3.2;
function render() {
  var maxIter = +document.getElementById('iter').value;
  document.getElementById('iterVal').textContent = maxIter;
  document.getElementById('zoomLabel').textContent = '拡大率 約' + (3.2 / scale).toFixed(1) + '倍';
  var img = ctx.createImageData(560, 420), data = img.data;
  for (var py = 0; py < 420; py++) {
    for (var px = 0; px < 560; px++) {
      var x0 = cx + (px / 560 - 0.5) * scale;
      var y0 = cy + (py / 420 - 0.5) * scale * 0.75;
      var x = 0, y = 0, i = 0;
      while (x * x + y * y <= 4 && i < maxIter) {
        var xt = x * x - y * y + x0; y = 2 * x * y + y0; x = xt; i++;
      }
      var idx = (py * 560 + px) * 4;
      if (i === maxIter) { data[idx] = 10; data[idx + 1] = 10; data[idx + 2] = 30; }
      else {
        var t = i / maxIter;
        data[idx] = Math.floor(255 * Math.min(1, t * 3));
        data[idx + 1] = Math.floor(200 * Math.sin(t * Math.PI));
        data[idx + 2] = Math.floor(255 * (1 - t));
      }
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}
cv.onclick = function (e) {
  var r = cv.getBoundingClientRect();
  var px = (e.clientX - r.left) * 560 / r.width, py = (e.clientY - r.top) * 420 / r.height;
  cx = cx + (px / 560 - 0.5) * scale;
  cy = cy + (py / 420 - 0.5) * scale * 0.75;
  scale *= 0.45; render();
};
document.getElementById('iter').oninput = render;
document.getElementById('reset').onclick = function () { cx = -0.6; cy = 0; scale = 3.2; render(); };
render();
`);

S(CANVAS, 'シェルピンスキーの三角形', `
canvas{border:2px solid #999;background:#fff;max-width:100%}
`, `
<h1>シェルピンスキーの三角形</h1>
<p>三角形の中に三角形を繰り返し描くフラクタルです。深さを変えてみましょう。</p>
<p>深さ <input type="range" id="depth" min="0" max="8" value="5"> <span id="depthVal"></span>
色 <input type="color" id="color" value="#6a1b9a"></p>
<canvas id="cv" width="560" height="500"></canvas>
`, `
var cv = document.getElementById('cv'), ctx = cv.getContext('2d');
function tri(x1, y1, x2, y2, x3, y3, depth) {
  if (depth === 0) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath(); ctx.fill();
    return;
  }
  var mx12 = (x1 + x2) / 2, my12 = (y1 + y2) / 2;
  var mx23 = (x2 + x3) / 2, my23 = (y2 + y3) / 2;
  var mx31 = (x3 + x1) / 2, my31 = (y3 + y1) / 2;
  tri(x1, y1, mx12, my12, mx31, my31, depth - 1);
  tri(mx12, my12, x2, y2, mx23, my23, depth - 1);
  tri(mx31, my31, mx23, my23, x3, y3, depth - 1);
}
function draw() {
  var depth = +document.getElementById('depth').value;
  document.getElementById('depthVal').textContent = depth + '（三角形 ' + Math.pow(3, depth) + ' 個）';
  ctx.clearRect(0, 0, 560, 500);
  ctx.fillStyle = document.getElementById('color').value;
  tri(280, 20, 30, 470, 530, 470, depth);
}
document.getElementById('depth').oninput = draw;
document.getElementById('color').oninput = draw;
draw();
`);

S(CANVAS, 'ソートの可視化', `
canvas{border:2px solid #999;background:#fff;max-width:100%}
`, `
<h1>ソートの可視化</h1>
<p>棒グラフを並び替える様子をアニメーションで見られます。赤い棒が比較中の要素です。</p>
<p><select id="algo">
<option value="bubble">バブルソート</option>
<option value="selection">選択ソート</option>
<option value="insertion">挿入ソート</option>
</select>
<button id="shuffle">シャッフル</button> <button id="sort">ソート開始</button> <span id="info"></span></p>
<canvas id="cv" width="640" height="360"></canvas>
`, `
var cv = document.getElementById('cv'), ctx = cv.getContext('2d');
var data = [], N = 48, sorting = false;
function shuffle() {
  data = [];
  for (var i = 0; i < N; i++) data.push(20 + Math.floor(Math.random() * 320));
  draw(-1, -1);
  document.getElementById('info').textContent = '';
}
function draw(a, b) {
  ctx.clearRect(0, 0, 640, 360);
  var w = 640 / N;
  data.forEach(function (v, i) {
    ctx.fillStyle = (i === a || i === b) ? '#e53935' : '#42a5f5';
    ctx.fillRect(i * w + 1, 360 - v, w - 2, v);
  });
}
function wait(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }
async function runSort() {
  if (sorting) return; sorting = true;
  var algo = document.getElementById('algo').value, comparisons = 0, swaps = 0;
  function swap(i, j) { var t = data[i]; data[i] = data[j]; data[j] = t; swaps++; }
  if (algo === 'bubble') {
    for (var i = 0; i < N; i++) for (var j = 0; j < N - 1 - i; j++) {
      comparisons++; draw(j, j + 1); await wait(8);
      if (data[j] > data[j + 1]) swap(j, j + 1);
    }
  } else if (algo === 'selection') {
    for (var i2 = 0; i2 < N; i2++) {
      var min = i2;
      for (var j2 = i2 + 1; j2 < N; j2++) { comparisons++; draw(min, j2); await wait(8); if (data[j2] < data[min]) min = j2; }
      if (min !== i2) swap(i2, min);
    }
  } else {
    for (var i3 = 1; i3 < N; i3++) {
      var key = data[i3], j3 = i3 - 1;
      while (j3 >= 0 && data[j3] > key) { comparisons++; data[j3 + 1] = data[j3]; swaps++; draw(j3, j3 + 1); await wait(8); j3--; }
      data[j3 + 1] = key;
    }
  }
  draw(-1, -1);
  document.getElementById('info').textContent = '完了: 比較 ' + comparisons + ' 回 / 交換 ' + swaps + ' 回';
  sorting = false;
}
document.getElementById('shuffle').onclick = shuffle;
document.getElementById('sort').onclick = runSort;
shuffle();
`);

S(CANVAS, '経路探索（A*）の可視化', `
canvas{border:2px solid #999;background:#fff;max-width:100%}
.legend span{display:inline-block;width:14px;height:14px;vertical-align:middle;margin:0 3px 0 10px;border:1px solid #999}
`, `
<h1>経路探索（A*）の可視化</h1>
<p>スタート（緑）からゴール（赤）まで、壁（黒）を避ける最短経路を探します。マスをクリックすると壁を置いたり消したりできます。</p>
<p><button id="run">探索する</button> <button id="walls">壁をランダム生成</button> <button id="clearPath">経路を消す</button>
<span id="info"></span></p>
<canvas id="cv" width="600" height="400"></canvas>
<p class="legend"><span style="background:#43a047"></span>スタート<span style="background:#e53935"></span>ゴール<span style="background:#90caf9"></span>調べたマス<span style="background:#fdd835"></span>最短経路</p>
`, `
var cv = document.getElementById('cv'), ctx = cv.getContext('2d');
var COLS = 30, ROWS = 20, CELL = 20, walls = [], state = [];
var START = { x: 1, y: 1 }, GOAL = { x: 28, y: 18 };
function resetState() { state = []; for (var y = 0; y < ROWS; y++) state.push(new Array(COLS).fill(0)); }
function genWalls() {
  walls = []; resetState();
  for (var y = 0; y < ROWS; y++) { walls.push([]); for (var x = 0; x < COLS; x++) walls[y][x] = Math.random() < 0.24 ? 1 : 0; }
  walls[START.y][START.x] = 0; walls[GOAL.y][GOAL.x] = 0;
  draw();
}
function draw() {
  ctx.clearRect(0, 0, 600, 400);
  for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) {
    var c = '#fff';
    if (walls[y][x]) c = '#37474f';
    else if (state[y][x] === 1) c = '#90caf9';
    else if (state[y][x] === 2) c = '#fdd835';
    ctx.fillStyle = c; ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
    ctx.strokeStyle = '#e0e0e0'; ctx.strokeRect(x * CELL, y * CELL, CELL, CELL);
  }
  ctx.fillStyle = '#43a047'; ctx.fillRect(START.x * CELL, START.y * CELL, CELL, CELL);
  ctx.fillStyle = '#e53935'; ctx.fillRect(GOAL.x * CELL, GOAL.y * CELL, CELL, CELL);
}
function key(x, y) { return x + ',' + y; }
async function search() {
  resetState(); draw();
  var open = [{ x: START.x, y: START.y, g: 0, f: 0 }];
  var came = {}, gScore = {}, closed = {};
  gScore[key(START.x, START.y)] = 0;
  var found = null, visited = 0;
  while (open.length) {
    open.sort(function (a, b) { return a.f - b.f; });
    var cur = open.shift(), ck = key(cur.x, cur.y);
    if (closed[ck]) continue;
    closed[ck] = true; visited++;
    if (cur.x === GOAL.x && cur.y === GOAL.y) { found = cur; break; }
    if (!(cur.x === START.x && cur.y === START.y)) state[cur.y][cur.x] = 1;
    var dirs = [[1,0],[-1,0],[0,1],[0,-1]];
    for (var i = 0; i < 4; i++) {
      var nx = cur.x + dirs[i][0], ny = cur.y + dirs[i][1];
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || walls[ny][nx]) continue;
      var nk = key(nx, ny), ng = cur.g + 1;
      if (gScore[nk] === undefined || ng < gScore[nk]) {
        gScore[nk] = ng; came[nk] = cur;
        var h = Math.abs(nx - GOAL.x) + Math.abs(ny - GOAL.y);
        open.push({ x: nx, y: ny, g: ng, f: ng + h });
      }
    }
    if (visited % 6 === 0) { draw(); await new Promise(function (r) { setTimeout(r, 10); }); }
  }
  if (!found) { document.getElementById('info').textContent = '経路が見つかりませんでした（壁を減らしてみてください）'; draw(); return; }
  var path = [], node = found;
  while (node) { path.push(node); node = came[key(node.x, node.y)]; }
  path.forEach(function (p) { state[p.y][p.x] = 2; });
  draw();
  document.getElementById('info').textContent = '最短経路 ' + (path.length - 1) + ' 歩 / 調べたマス ' + visited;
}
cv.onclick = function (e) {
  var r = cv.getBoundingClientRect();
  var x = Math.floor((e.clientX - r.left) * COLS / r.width);
  var y = Math.floor((e.clientY - r.top) * ROWS / r.height);
  if ((x === START.x && y === START.y) || (x === GOAL.x && y === GOAL.y)) return;
  walls[y][x] = walls[y][x] ? 0 : 1; resetState(); draw();
};
document.getElementById('run').onclick = search;
document.getElementById('walls').onclick = genWalls;
document.getElementById('clearPath').onclick = function () { resetState(); draw(); };
genWalls();
`);

S(TEXT, '簡易Markdownプレビュー', `
textarea{width:100%;height:180px;box-sizing:border-box}
.preview{border:1px solid #bbb;border-radius:8px;padding:4px 18px;min-height:120px}
.preview blockquote{border-left:4px solid #90caf9;margin-left:0;padding-left:12px;color:#555}
`, `
<h1>簡易Markdownプレビュー</h1>
<p>左に書くと下にプレビューが出ます（# 見出し、**太字**、*斜体*、- リスト、&gt; 引用、--- 区切り線）。</p>
<textarea id="src"># 見出し1
## 見出し2
これは **太字** と *斜体* の例です。

- りんご
- みかん
- ぶどう

&gt; 引用文です

---
おわり</textarea>
<h2>プレビュー</h2>
<div class="preview" id="preview"></div>
`, `
function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function inline(s) {
  s = s.replace(/\\*\\*([^*]+)\\*\\*/g, '<strong>$1</strong>');
  s = s.replace(/\\*([^*]+)\\*/g, '<em>$1</em>');
  return s;
}
function render() {
  var lines = document.getElementById('src').value.split('\\n');
  var html = '', inList = false;
  lines.forEach(function (raw) {
    var line = esc(raw);
    if (/^- /.test(line)) {
      if (!inList) { html += '<ul>'; inList = true; }
      html += '<li>' + inline(line.slice(2)) + '</li>';
      return;
    }
    if (inList) { html += '</ul>'; inList = false; }
    if (/^### /.test(line)) html += '<h3>' + inline(line.slice(4)) + '</h3>';
    else if (/^## /.test(line)) html += '<h2>' + inline(line.slice(3)) + '</h2>';
    else if (/^# /.test(line)) html += '<h1>' + inline(line.slice(2)) + '</h1>';
    else if (/^&gt; /.test(line)) html += '<blockquote>' + inline(line.slice(5)) + '</blockquote>';
    else if (/^---+$/.test(line.trim())) html += '<hr>';
    else if (line.trim() === '') html += '';
    else html += '<p>' + inline(line) + '</p>';
  });
  if (inList) html += '</ul>';
  document.getElementById('preview').innerHTML = html;
}
document.getElementById('src').oninput = render;
render();
`);

S(TEXT, '単語の出現回数', `
textarea{width:100%;height:150px;box-sizing:border-box}
.bar-row{display:flex;align-items:center;gap:8px;margin:4px 0}
.bar-row .w{width:130px;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bar{height:18px;background:#42a5f5;border-radius:3px;min-width:2px}
`, `
<h1>単語の出現回数</h1>
<p>文章の中で、どの単語（または文字）が何回出てくるかを数えます。</p>
<textarea id="src">the quick brown fox jumps over the lazy dog. the dog was not amused, but the fox was quick.</textarea>
<p><label><input type="radio" name="mode" value="word" checked> 英単語で数える</label>
<label><input type="radio" name="mode" value="char"> 文字で数える（日本語向け）</label>
<button id="count">数える</button></p>
<div id="result"></div>
`, `
function count() {
  var text = document.getElementById('src').value;
  var mode = document.querySelector('input[name=mode]:checked').value;
  var items;
  if (mode === 'word') items = text.toLowerCase().match(/[a-z0-9']+/g) || [];
  else items = text.replace(/\\s/g, '').split('');
  var map = {};
  items.forEach(function (w) { map[w] = (map[w] || 0) + 1; });
  var sorted = Object.keys(map).map(function (k) { return [k, map[k]]; })
    .sort(function (a, b) { return b[1] - a[1]; }).slice(0, 20);
  if (!sorted.length) { document.getElementById('result').textContent = '文章を入れてください。'; return; }
  var max = sorted[0][1];
  var html = '<p>合計 ' + items.length + ' / 種類 ' + Object.keys(map).length + '（上位20件）</p>';
  sorted.forEach(function (pair) {
    var safe = pair[0].replace(/&/g, '&amp;').replace(/</g, '&lt;');
    html += '<div class="bar-row"><span class="w">' + safe + '</span><div class="bar" style="width:' +
      Math.round(pair[1] / max * 320) + 'px"></div><span>' + pair[1] + ' 回</span></div>';
  });
  document.getElementById('result').innerHTML = html;
}
document.getElementById('count').onclick = count;
document.getElementById('src').oninput = count;
count();
`);

S(TEXT, '読了時間の目安', `
textarea{width:100%;height:180px;box-sizing:border-box}
.big{font-size:30px;font-weight:bold}
`, `
<h1>読了時間の目安</h1>
<p>文章を貼ると、読み終わるまでの時間の目安を計算します。</p>
<textarea id="src" placeholder="ここに文章を貼ってください"></textarea>
<p>読む速さ: <input type="range" id="speed" min="200" max="1500" step="50" value="600"> <span id="speedVal"></span> 文字/分</p>
<div class="card"><div class="big" id="time">約 0 分</div><p id="detail"></p></div>
`, `
function calc() {
  var text = document.getElementById('src').value;
  var speed = +document.getElementById('speed').value;
  document.getElementById('speedVal').textContent = speed;
  var chars = text.replace(/\\s/g, '').length;
  var lines = text === '' ? 0 : text.split('\\n').length;
  var minutes = chars / speed;
  var label;
  if (chars === 0) label = '約 0 分';
  else if (minutes < 1) label = '約 ' + Math.max(1, Math.round(minutes * 60)) + ' 秒';
  else label = '約 ' + minutes.toFixed(1) + ' 分';
  document.getElementById('time').textContent = label;
  document.getElementById('detail').textContent =
    '文字数（空白除く）: ' + chars + ' 字 / 行数: ' + lines + ' 行 / 400字詰め原稿用紙 約 ' + (chars / 400).toFixed(1) + ' 枚分';
}
document.getElementById('src').oninput = calc;
document.getElementById('speed').oninput = calc;
calc();
`);

S(TEXT, '文章の読み上げ', `
textarea{width:100%;height:130px;box-sizing:border-box}
label{display:inline-block;margin-right:14px}
`, `
<h1>文章の読み上げ</h1>
<p>ブラウザの音声合成（speechSynthesis）で文章を読み上げます。声の種類は環境によって異なります。</p>
<textarea id="src">こんにちは。これは音声合成のテストです。文章を書き換えて、読み上げボタンを押してみてください。</textarea>
<p><label>声 <select id="voice"></select></label></p>
<p><label>速さ <input type="range" id="rate" min="50" max="200" value="100"> <span id="rateVal"></span></label>
<label>高さ <input type="range" id="pitch" min="50" max="200" value="100"> <span id="pitchVal"></span></label></p>
<p><button id="speak">🔊 読み上げる</button> <button id="stop">■ 止める</button> <span id="status"></span></p>
`, `
var voices = [];
function loadVoices() {
  voices = speechSynthesis.getVoices();
  var sel = document.getElementById('voice');
  sel.innerHTML = '';
  voices.forEach(function (v, i) {
    var o = document.createElement('option');
    o.value = i; o.textContent = v.name + ' (' + v.lang + ')';
    if (v.lang.indexOf('ja') === 0) o.selected = true;
    sel.appendChild(o);
  });
  if (!voices.length) {
    var o = document.createElement('option'); o.textContent = '（既定の声）'; sel.appendChild(o);
  }
}
if ('speechSynthesis' in window) {
  loadVoices();
  speechSynthesis.onvoiceschanged = loadVoices;
} else {
  document.getElementById('status').textContent = 'このブラウザは音声合成に対応していません。';
}
function labels() {
  document.getElementById('rateVal').textContent = (document.getElementById('rate').value / 100).toFixed(2) + '倍';
  document.getElementById('pitchVal').textContent = (document.getElementById('pitch').value / 100).toFixed(2);
}
document.getElementById('rate').oninput = labels;
document.getElementById('pitch').oninput = labels;
labels();
document.getElementById('speak').onclick = function () {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  var u = new SpeechSynthesisUtterance(document.getElementById('src').value);
  var idx = +document.getElementById('voice').value;
  if (voices[idx]) { u.voice = voices[idx]; u.lang = voices[idx].lang; }
  u.rate = document.getElementById('rate').value / 100;
  u.pitch = document.getElementById('pitch').value / 100;
  u.onend = function () { document.getElementById('status').textContent = '読み上げ完了'; };
  document.getElementById('status').textContent = '読み上げ中…';
  speechSynthesis.speak(u);
};
document.getElementById('stop').onclick = function () {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  document.getElementById('status').textContent = '停止しました';
};
`);

S(TEXT, 'アナグラム判定', `
.result{font-size:22px;text-align:center;padding:18px}
input{margin:4px 0}
`, `
<h1>アナグラム判定</h1>
<p>2つの言葉が、文字を並べ替えただけの関係（アナグラム）かどうかを判定します。</p>
<p><input id="a" value="listen" placeholder="言葉1"></p>
<p><input id="b" value="silent" placeholder="言葉2"></p>
<p><button id="check">判定する</button></p>
<div class="card result" id="result"></div>
<p>例: listen / silent、dormitory / dirty room、日本語なら「しかい」/「いかし」などで試してみてください。</p>
`, `
function normalize(s) {
  return s.toLowerCase().replace(/[\\s　]/g, '').split('').sort().join('');
}
function check() {
  var a = document.getElementById('a').value, b = document.getElementById('b').value;
  var na = normalize(a), nb = normalize(b);
  var el = document.getElementById('result');
  if (!na || !nb) { el.textContent = '両方に言葉を入れてください。'; return; }
  if (a.replace(/\\s/g, '') === b.replace(/\\s/g, '')) el.textContent = '同じ言葉です（並べ替えになっていません）';
  else if (na === nb) el.innerHTML = '✅ アナグラムです！<br><small>並べ替えると両方とも「' + na + '」</small>';
  else el.innerHTML = '❌ アナグラムではありません<br><small>「' + na + '」と「' + nb + '」</small>';
}
document.getElementById('check').onclick = check;
document.getElementById('a').oninput = check;
document.getElementById('b').oninput = check;
check();
`);

S(TEXT, 'ダミーテキスト生成', `
textarea{width:100%;height:220px;box-sizing:border-box;line-height:1.8}
`, `
<h1>ダミーテキスト生成</h1>
<p>レイアウト確認用のダミー文章を生成します。</p>
<p>段落数 <input type="number" id="paras" value="3" min="1" max="20">
1段落の文数 <input type="number" id="sents" value="4" min="1" max="20">
<button id="gen">生成する</button></p>
<textarea id="out" readonly></textarea>
<p id="info"></p>
`, `
var SUBJECTS = ['吾輩は猫である', '山路を登りながら', '春の夜の夢のごとく', '雨ニモマケズ風ニモマケズ', '智に働けば角が立つ', '情に棹させば流される'];
var MIDDLES = ['名前はまだ無い', 'こう考えた', '儚く消えていった', '雪にも夏の暑さにも負けぬ', '意地を通せば窮屈だ', 'とかくに人の世は住みにくい'];
var ENDS = ['どこで生れたかとんと見当がつかぬ', '静かに目を閉じた', 'それでも歩き続けた', '丈夫な体を持ちたい', '住みにくさが高じると安い所へ引き越したくなる', '越す事のならぬ国へ行きたくなる'];
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function gen() {
  var paras = +document.getElementById('paras').value;
  var sents = +document.getElementById('sents').value;
  var out = [];
  for (var p = 0; p < paras; p++) {
    var para = '';
    for (var s = 0; s < sents; s++) para += pick(SUBJECTS) + '。' + pick(MIDDLES) + '、' + pick(ENDS) + '。';
    out.push(para);
  }
  var text = out.join('\\n\\n');
  document.getElementById('out').value = text;
  document.getElementById('info').textContent = '合計 ' + text.replace(/\\s/g, '').length + ' 文字';
}
document.getElementById('gen').onclick = gen;
gen();
`);

S(TEXT, '俳句生成', `
.haiku{font-size:30px;text-align:center;line-height:2;padding:24px;letter-spacing:.1em}
.history{color:#555;line-height:1.9}
`, `
<h1>俳句生成</h1>
<p>五・七・五の組み合わせで俳句を自動生成します。</p>
<div class="card haiku" id="haiku"></div>
<p style="text-align:center"><button id="gen">もう一句</button></p>
<h2>これまでの句</h2>
<div class="history" id="history"></div>
`, `
var FIVE = ['古池や', '春の海', '秋深き', '雪の朝', '夏草や', '月天心', '柿くへば', '菜の花や', '閑さや', '冬の月'];
var SEVEN = ['蛙飛び込む', 'ひねもすのたり', '隣は何を', '静けさにしみ', '兵どもが', '貧しき町を', '鐘が鳴るなり', '月は東に', '岩にしみ入る', '冴えわたりけり'];
var FIVE2 = ['水の音', 'のたりかな', 'する人ぞ', '入る蝉の声', '夢の跡', '通りけり', '法隆寺', '日は西に', '蝉の声', '星の影'];
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
var haikuHistory = [];
function gen() {
  var a = pick(FIVE), b = pick(SEVEN), c = pick(FIVE2);
  document.getElementById('haiku').innerHTML = a + '<br>' + b + '<br>' + c;
  haikuHistory.unshift(a + ' ' + b + ' ' + c);
  document.getElementById('history').innerHTML = haikuHistory.slice(1, 11).join('<br>');
}
document.getElementById('gen').onclick = gen;
gen();
`);

S(TEXT, '名前生成', `
.names{font-size:20px;line-height:2;columns:2}
`, `
<h1>名前生成</h1>
<p>種類を選ぶと、名前の候補を10個生成します（創作のキャラクター名などに）。</p>
<p><select id="type">
<option value="jp">日本人の名前</option>
<option value="fantasy">ファンタジー風</option>
<option value="shop">お店の名前</option>
<option value="cat">猫の名前</option>
</select> <button id="gen">生成する</button></p>
<div class="card names" id="names"></div>
`, `
var DATA = {
  jp: { a: ['佐藤','鈴木','高橋','田中','渡辺','山本','中村','小林','加藤','吉田','山田','佐々木'],
        b: ['健太','美咲','翔太','葵','大輝','結衣','蓮','凛','颯太','陽菜','悠真','澪'], sep: ' ' },
  fantasy: { a: ['アル','エル','ガル','セリ','ドラ','フィン','ミル','リュ','カイ','ゼノ','アス','ノア'],
        b: ['ガルド','ディア','フィス','ヴェル','ミオン','ザール','ティア','ルーン','フォン','シア'], sep: '' },
  shop: { a: ['カフェ','ベーカリー','雑貨屋','食堂','書店','工房','喫茶','花屋'],
        b: ['そら','ひだまり','つきあかり','こもれび','しずく','はなびら','ゆうぐれ','あさひ'], sep: ' ' },
  cat: { a: ['まる','むぎ','そら','はな','こてつ','もも','くろ','しろ','ちゃちゃ','ぎん'],
        b: ['すけ','まる','ちゃん','のすけ','たろう','ひめ','きち','べえ'], sep: '' }
};
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function gen() {
  var d = DATA[document.getElementById('type').value];
  var seen = {}, list = [];
  while (list.length < 10) {
    var name = pick(d.a) + d.sep + pick(d.b);
    if (!seen[name]) { seen[name] = true; list.push(name); }
  }
  document.getElementById('names').innerHTML = list.join('<br>');
}
document.getElementById('gen').onclick = gen;
document.getElementById('type').onchange = gen;
gen();
`);

S(TEXT, '物語生成（ランダム組み合わせ）', `
.story{font-size:18px;line-height:2;padding:10px 20px}
`, `
<h1>物語生成（ランダム組み合わせ）</h1>
<p>主人公・場所・道具・事件・結末をランダムに組み合わせて短い物語を作ります。</p>
<div class="card story" id="story"></div>
<p><button id="gen">別の物語を作る</button></p>
`, `
var HERO = ['パン屋の見習い', '引退した宇宙飛行士', 'しゃべる猫', '小学5年生の発明家', '深夜のコンビニ店員', '300歳の魔法使い'];
var PLACE = ['霧の港町', '地下鉄の終点の先', '雲の上の図書館', '砂漠のオアシス', '廃墟の遊園地', '月面基地'];
var ITEM = ['逆回転する懐中時計', '嘘をつくと光る指輪', '未来の新聞', '空を飛ぶ傘', '記憶を録音する貝殻', '無限に増えるクッキー'];
var TROUBLE = ['突然、時間が止まってしまった', '町中の影が消えてしまった', '空から手紙が降ってきた', '全員が昨日のことを忘れていた', '海が一晩で干上がってしまった', '鏡の中の自分が話しかけてきた'];
var ENDING = ['最後に残ったのは、温かいお茶と小さな約束だった', '誰も信じなかったが、写真が一枚だけ残っていた', 'それ以来、その町では夜に鐘が13回鳴る', '主人公は笑って、明日の朝ごはんの献立を考えた', '物語は終わったはずなのに、ポケットの中で何かが光っていた'];
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function gen() {
  var hero = pick(HERO);
  var text = 'むかし、' + pick(PLACE) + 'に、' + hero + 'が住んでいました。' +
    'ある日、' + hero + 'は' + pick(ITEM) + 'を手に入れます。' +
    'ところがその直後、' + pick(TROUBLE) + 'のです。' +
    '大騒ぎの末、なんとか事態は収まりました。' + pick(ENDING) + '。おしまい。';
  document.getElementById('story').textContent = text;
}
document.getElementById('gen').onclick = gen;
gen();
`);

S(TEXT, 'シーザー暗号', `
textarea{width:100%;height:110px;box-sizing:border-box}
.out{background:#f5f5f5;border-radius:8px;padding:12px;min-height:60px;word-break:break-all;font-size:18px}
`, `
<h1>シーザー暗号</h1>
<p>アルファベットを決まった数だけずらす古典暗号です。ずらす量を変えると暗号文が変わります。</p>
<textarea id="src">Hello, Caesar! Meet me at dawn.</textarea>
<p>ずらす量 <input type="range" id="shift" min="0" max="25" value="3"> <span id="shiftVal"></span>
<label><input type="checkbox" id="decode"> 復号する（逆向き）</label></p>
<div class="out" id="out"></div>
`, `
function caesar(text, shift) {
  return text.replace(/[a-zA-Z]/g, function (ch) {
    var base = ch <= 'Z' ? 65 : 97;
    return String.fromCharCode((ch.charCodeAt(0) - base + shift + 26) % 26 + base);
  });
}
function update() {
  var shift = +document.getElementById('shift').value;
  document.getElementById('shiftVal').textContent = shift + ' 文字';
  var effective = document.getElementById('decode').checked ? -shift : shift;
  document.getElementById('out').textContent = caesar(document.getElementById('src').value, effective);
}
document.getElementById('src').oninput = update;
document.getElementById('shift').oninput = update;
document.getElementById('decode').onchange = update;
update();
`);

S(FORM, 'localStorageに保存するメモ', `
textarea{width:100%;height:240px;box-sizing:border-box;line-height:1.8}
.status{color:#2e7d32}
`, `
<h1>localStorageに保存するメモ</h1>
<p>書いた内容はブラウザの localStorage に自動保存され、ページを閉じても残ります。</p>
<textarea id="memo" placeholder="ここにメモを書いてください（自動で保存されます）"></textarea>
<p><span class="status" id="status"></span> <span id="count"></span></p>
<p><button id="clear">メモを消去</button></p>
`, `
var KEY = 'sample-memo';
var memo = document.getElementById('memo');
try { memo.value = localStorage.getItem(KEY) || ''; } catch (e) {}
function showCount() {
  document.getElementById('count').textContent = memo.value.length + ' 文字';
}
memo.oninput = function () {
  try {
    localStorage.setItem(KEY, memo.value);
    document.getElementById('status').textContent = '保存しました（' + new Date().toLocaleTimeString('ja-JP') + '）';
  } catch (e) {
    document.getElementById('status').textContent = '保存できませんでした（ブラウザ設定を確認）';
  }
  showCount();
};
document.getElementById('clear').onclick = function () {
  if (!confirm('メモを消去しますか？')) return;
  memo.value = '';
  try { localStorage.removeItem(KEY); } catch (e) {}
  document.getElementById('status').textContent = '消去しました';
  showCount();
};
showCount();
if (memo.value) document.getElementById('status').textContent = '前回のメモを読み込みました';
`);

S(FORM, 'クリップボードにコピー', `
textarea{width:100%;height:110px;box-sizing:border-box}
.status{color:#2e7d32;font-weight:bold}
`, `
<h1>クリップボードにコピー</h1>
<p>ボタンを押すとテキストがクリップボードにコピーされ、他のアプリに貼り付けられます。</p>
<textarea id="src">コピーしたいテキストをここに書きます。</textarea>
<p><button id="copy">📋 コピーする</button> <span class="status" id="status"></span></p>
<p>確認用に貼り付けてみてください: <input id="paste" placeholder="ここに貼り付け（Ctrl+V）" style="width:60%"></p>
`, `
document.getElementById('copy').onclick = async function () {
  var text = document.getElementById('src').value;
  var status = document.getElementById('status');
  try {
    await navigator.clipboard.writeText(text);
    status.textContent = 'コピーしました（' + text.length + ' 文字）';
  } catch (e) {
    var ta = document.getElementById('src');
    ta.select();
    var ok = document.execCommand && document.execCommand('copy');
    status.textContent = ok ? 'コピーしました（' + text.length + ' 文字）' : 'コピーできませんでした。手動で選択してコピーしてください。';
  }
};
`);

S(FORM, 'テキストファイルのダウンロード', `
textarea{width:100%;height:200px;box-sizing:border-box;line-height:1.8}
`, `
<h1>テキストファイルのダウンロード</h1>
<p>入力した内容を、ファイルとしてダウンロードできます（Blob を使います）。</p>
<p>ファイル名 <input id="filename" value="memo.txt"></p>
<textarea id="src">ここに書いた内容がファイルになります。
改行もそのまま保存されます。</textarea>
<p><button id="download">⬇ ダウンロード</button> <span id="info"></span></p>
`, `
function updateInfo() {
  var text = document.getElementById('src').value;
  document.getElementById('info').textContent = text.length + ' 文字 / 約 ' + new Blob([text]).size + ' バイト';
}
document.getElementById('src').oninput = updateInfo;
updateInfo();
document.getElementById('download').onclick = function () {
  var name = document.getElementById('filename').value.trim() || 'memo.txt';
  var blob = new Blob([document.getElementById('src').value], { type: 'text/plain;charset=utf-8' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
};
`);

S(FORM, 'JSONを見やすく表示', `
textarea{width:100%;height:170px;box-sizing:border-box;font-family:monospace}
pre{background:#263238;color:#eceff1;border-radius:8px;padding:14px;overflow:auto;min-height:80px}
.error{color:#c62828;font-weight:bold}
`, `
<h1>JSONを見やすく表示</h1>
<p>詰まったJSONを貼ると、インデント付きで整形して表示します。文法エラーも教えてくれます。</p>
<textarea id="src">{"name":"Snow Moon","tools":["言語職人","天体職人","保冷職人"],"offline":true,"version":3}</textarea>
<p>インデント <select id="indent"><option value="2">2スペース</option><option value="4">4スペース</option><option value="tab">タブ</option></select>
<button id="format">整形する</button> <button id="minify">1行に圧縮</button></p>
<p class="error" id="error"></p>
<pre id="out"></pre>
`, `
function parse() {
  try {
    var obj = JSON.parse(document.getElementById('src').value);
    document.getElementById('error').textContent = '';
    return obj;
  } catch (e) {
    document.getElementById('error').textContent = 'JSONエラー: ' + e.message;
    document.getElementById('out').textContent = '';
    return undefined;
  }
}
document.getElementById('format').onclick = function () {
  var obj = parse(); if (obj === undefined) return;
  var v = document.getElementById('indent').value;
  var indent = v === 'tab' ? '\\t' : +v;
  document.getElementById('out').textContent = JSON.stringify(obj, null, indent);
};
document.getElementById('minify').onclick = function () {
  var obj = parse(); if (obj === undefined) return;
  document.getElementById('out').textContent = JSON.stringify(obj);
};
document.getElementById('format').click();
`);

S(UI, 'タグ入力', `
.tagbox{border:2px solid #90a4ae;border-radius:8px;padding:8px;display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.tag{background:#1565c0;color:#fff;border-radius:14px;padding:3px 8px 3px 12px;display:inline-flex;gap:6px;align-items:center}
.tag button{background:none;border:none;color:#fff;cursor:pointer;font-size:14px;padding:0}
.tagbox input{border:none;outline:none;flex:1;min-width:140px;font-size:16px}
`, `
<h1>タグ入力</h1>
<p>入力して Enter（またはカンマ）でタグを追加、× で削除します。Backspace で最後のタグも消せます。</p>
<div class="tagbox" id="box">
<span id="tags"></span>
<input id="input" placeholder="タグを入力して Enter">
</div>
<p id="out"></p>
`, `
var tags = ['HTML', 'CSS', 'JavaScript'];
var input = document.getElementById('input');
function render() {
  var wrap = document.getElementById('tags');
  wrap.innerHTML = '';
  tags.forEach(function (tag, i) {
    var span = document.createElement('span');
    span.className = 'tag';
    span.appendChild(document.createTextNode(tag));
    var btn = document.createElement('button');
    btn.textContent = '×'; btn.title = '削除';
    btn.onclick = function () { tags.splice(i, 1); render(); };
    span.appendChild(btn);
    wrap.appendChild(span);
    wrap.appendChild(document.createTextNode(' '));
  });
  document.getElementById('out').textContent = tags.length ? 'タグ: ' + tags.join(', ') : 'タグはまだありません';
}
function addTag(value) {
  var tag = value.trim().replace(/,$/, '');
  if (tag && tags.indexOf(tag) === -1) tags.push(tag);
  input.value = ''; render();
}
input.addEventListener('keydown', function (e) {
  if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(input.value); }
  else if (e.key === 'Backspace' && input.value === '' && tags.length) { tags.pop(); render(); }
});
document.getElementById('box').onclick = function () { input.focus(); };
render();
`);

S(UI, 'キーボードショートカット一覧', `
table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #ccc;padding:8px;text-align:left}
kbd{background:#eceff1;border:1px solid #b0bec5;border-bottom-width:3px;border-radius:5px;padding:2px 8px;font-family:monospace}
.last{font-size:20px}
`, `
<h1>キーボードショートカット一覧</h1>
<p>キーを押すと、下に押したキーが表示されます。一部のショートカットは実際に動作します。</p>
<table>
<tr><th>キー</th><th>動作</th></tr>
<tr><td><kbd>?</kbd></td><td>ヘルプの表示/非表示（実際に動きます）</td></tr>
<tr><td><kbd>S</kbd></td><td>保存したことにする（実際に動きます）</td></tr>
<tr><td><kbd>Ctrl</kbd>+<kbd>K</kbd></td><td>検索欄へ移動（実際に動きます）</td></tr>
<tr><td><kbd>Esc</kbd></td><td>ヘルプを閉じる（実際に動きます）</td></tr>
<tr><td><kbd>Ctrl</kbd>+<kbd>C</kbd> / <kbd>Ctrl</kbd>+<kbd>V</kbd></td><td>コピー / 貼り付け（ブラウザ標準）</td></tr>
<tr><td><kbd>Ctrl</kbd>+<kbd>Z</kbd></td><td>元に戻す（ブラウザ標準）</td></tr>
</table>
<p><input id="search" placeholder="検索欄（Ctrl+K でここへ）"></p>
<div class="card" id="help" style="display:none">これはヘルプです。Esc キーで閉じます。</div>
<p class="last" id="last">キーを押してみてください</p>
`, `
document.addEventListener('keydown', function (e) {
  var parts = [];
  if (e.ctrlKey || e.metaKey) parts.push('Ctrl');
  if (e.altKey) parts.push('Alt');
  if (e.shiftKey && e.key.length > 1) parts.push('Shift');
  parts.push(e.key === ' ' ? 'Space' : e.key);
  document.getElementById('last').textContent = '押したキー: ' + parts.join(' + ');
  var typing = /INPUT|TEXTAREA/.test(document.activeElement.tagName);
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault(); document.getElementById('search').focus();
  } else if (e.key === 'Escape') {
    document.getElementById('help').style.display = 'none';
  } else if (!typing && e.key === '?') {
    var help = document.getElementById('help');
    help.style.display = help.style.display === 'none' ? 'block' : 'none';
  } else if (!typing && e.key.toLowerCase() === 's' && !e.ctrlKey && !e.metaKey) {
    document.getElementById('last').textContent = '💾 保存しました（' + new Date().toLocaleTimeString('ja-JP') + '）';
  }
});
`);

S(UI, '無限スクロール', `
.item{border:1px solid #cfd8dc;border-radius:8px;padding:14px;margin:10px 0;background:#fafafa}
.sentinel{text-align:center;color:#78909c;padding:16px}
`, `
<h1>無限スクロール</h1>
<p>下までスクロールすると、続きが自動で読み込まれます（SNSのタイムライン風）。</p>
<div id="list"></div>
<div class="sentinel" id="sentinel">読み込み中…</div>
<p><button id="reset">最初から</button> <span id="count"></span></p>
`, `
var ICONS = ['🌸','🍀','⭐','🎵','📚','🍰','🚀','🌈','🐱','⚽'];
var TEXTS = ['今日の出来事を投稿しました', '新しい写真を追加しました', 'おすすめの記事をシェア', 'イベントのお知らせです', '質問に回答しました'];
var loaded = 0, MAX = 200;
function addItems(n) {
  var list = document.getElementById('list');
  for (var i = 0; i < n && loaded < MAX; i++) {
    loaded++;
    var div = document.createElement('div');
    div.className = 'item';
    div.textContent = ICONS[loaded % ICONS.length] + ' 投稿 #' + loaded + ' — ' + TEXTS[loaded % TEXTS.length];
    list.appendChild(div);
  }
  document.getElementById('count').textContent = loaded + ' 件表示中';
  document.getElementById('sentinel').textContent = loaded >= MAX ? 'これ以上ありません（全 ' + MAX + ' 件）' : '読み込み中…';
}
var observer = new IntersectionObserver(function (entries) {
  if (entries[0].isIntersecting) setTimeout(function () { addItems(10); }, 350);
});
observer.observe(document.getElementById('sentinel'));
document.getElementById('reset').onclick = function () {
  document.getElementById('list').innerHTML = ''; loaded = 0; addItems(10);
  window.scrollTo(0, 0);
};
addItems(10);
`);

S(UI, '検索ハイライト', `
mark{background:#fff176;padding:0 1px;border-radius:2px}
.article{line-height:2;font-size:17px}
`, `
<h1>検索ハイライト</h1>
<p>検索ワードを入力すると、本文中の一致箇所が黄色く光ります。</p>
<p><input id="q" placeholder="検索ワード 例: 猫" value="猫">
<label><input type="checkbox" id="caseSensitive"> 大文字小文字を区別</label>
<span id="count"></span></p>
<div class="card article" id="article"></div>
`, `
var TEXT = '吾輩は猫である。名前はまだ無い。どこで生れたかとんと見当がつかぬ。' +
  '何でも薄暗いじめじめした所でニャーニャー泣いていた事だけは記憶している。' +
  '吾輩はここで始めて人間というものを見た。しかもあとで聞くとそれは書生という人間中で一番獰悪な種族であったそうだ。' +
  'この書生というのは時々我々を捕えて煮て食うという話である。しかしその当時は何という考もなかったから別段恐しいとも思わなかった。' +
  'ただ彼の掌に載せられてスーと持ち上げられた時何だかフワフワした感じがあったばかりである。';
function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
function highlight() {
  var q = document.getElementById('q').value;
  var article = document.getElementById('article');
  if (!q) { article.textContent = TEXT; document.getElementById('count').textContent = ''; return; }
  var flags = document.getElementById('caseSensitive').checked ? 'g' : 'gi';
  var pattern = new RegExp(q.replace(/[.*+?^$()|[\\]\\\\]/g, '\\\\$&'), flags);
  var count = 0;
  article.innerHTML = esc(TEXT).replace(pattern, function (m) { count++; return '<mark>' + m + '</mark>'; });
  document.getElementById('count').textContent = count + ' 件見つかりました';
}
document.getElementById('q').oninput = highlight;
document.getElementById('caseSensitive').onchange = highlight;
highlight();
`);
S(UI, 'アラート集（成功・警告・危険・情報）', `
.al{position:relative;border:1px solid;border-radius:10px;padding:14px 44px 14px 16px;margin:12px 0;line-height:1.6}
.al b{display:block;margin-bottom:2px}
.al-ok{background:#e7f6ec;border-color:#7fc98f;color:#14532d}
.al-warn{background:#fff7e0;border-color:#e3c15c;color:#6b4e00}
.al-ng{background:#fdecec;border-color:#e58a8a;color:#7a1f1f}
.al-info{background:#e8f1fd;border-color:#8db4e8;color:#1e3a5f}
.al-x{position:absolute;top:8px;right:10px;border:none;background:transparent;font-size:18px;line-height:1;cursor:pointer;color:inherit;padding:4px 6px}
.al-x:hover{opacity:.6}
`, `
<h1>アラート集</h1>
<p>用途ごとに色分けした通知メッセージです。右上の × で閉じられます。</p>
<div id="alBox">
  <div class="al al-ok"><b>✅ 成功</b>保存が完了しました。<button class="al-x" type="button" aria-label="閉じる">×</button></div>
  <div class="al al-warn"><b>⚠️ 警告</b>入力内容にもう一度目を通してください。<button class="al-x" type="button" aria-label="閉じる">×</button></div>
  <div class="al al-ng"><b>⛔ 危険</b>この操作は取り消せません。慎重に進めてください。<button class="al-x" type="button" aria-label="閉じる">×</button></div>
  <div class="al al-info"><b>ℹ️ 情報</b>新しいお知らせが届いています。<button class="al-x" type="button" aria-label="閉じる">×</button></div>
</div>
<button id="alReset" type="button">すべて再表示</button>
`, `
var box = document.getElementById('alBox');
var saved = box.innerHTML;
box.addEventListener('click', function (e) {
  if (e.target.classList.contains('al-x')) {
    e.target.parentNode.style.display = 'none';
  }
});
document.getElementById('alReset').addEventListener('click', function () {
  box.innerHTML = saved;
});
`);

S(UI, 'アニメーション付きアラート（自動で消える）', `
.aa-wrap{min-height:96px;margin:16px 0}
.aa{border-radius:10px;padding:14px 16px;color:#fff;font-weight:bold;box-shadow:0 6px 18px rgba(0,0,0,.18);animation:aa-in .35s ease-out}
.aa-ok{background:#2e9e5b}
.aa-warn{background:#d9930d}
.aa-out{animation:aa-out .4s ease-in forwards}
.aa-bar{height:4px;background:rgba(255,255,255,.45);border-radius:2px;margin-top:10px;overflow:hidden}
.aa-bar i{display:block;height:100%;background:#fff;animation:aa-shrink 3s linear forwards}
@keyframes aa-in{from{opacity:0;transform:translateY(-14px)}to{opacity:1;transform:translateY(0)}}
@keyframes aa-out{to{opacity:0;transform:translateY(-14px)}}
@keyframes aa-shrink{from{width:100%}to{width:0}}
`, `
<h1>アニメーション付きアラート</h1>
<p>ボタンを押すと通知が滑り込んで表示され、3秒後に自動で消えます。</p>
<button id="aaOk" type="button">成功通知を出す</button>
<button id="aaWarn" type="button">注意通知を出す</button>
<div class="aa-wrap" id="aaWrap"></div>
`, `
var wrap = document.getElementById('aaWrap');
var timer = null;
function showAlert(kind, text) {
  wrap.innerHTML = '';
  if (timer) { clearTimeout(timer); }
  var div = document.createElement('div');
  div.className = 'aa ' + kind;
  div.textContent = text;
  var bar = document.createElement('div');
  bar.className = 'aa-bar';
  bar.innerHTML = '<i></i>';
  div.appendChild(bar);
  wrap.appendChild(div);
  timer = setTimeout(function () {
    div.classList.add('aa-out');
    setTimeout(function () { if (div.parentNode) { div.parentNode.removeChild(div); } }, 400);
  }, 3000);
}
document.getElementById('aaOk').addEventListener('click', function () {
  showAlert('aa-ok', '✅ 処理が正常に終わりました');
});
document.getElementById('aaWarn').addEventListener('click', function () {
  showAlert('aa-warn', '⚠️ 残り時間が少なくなっています');
});
`);

S(UI, 'グローバルメニュー（画面幅でハンバーガーに変わる）', `
.gm{display:flex;align-items:center;justify-content:space-between;background:#22304a;color:#fff;border-radius:12px;padding:10px 16px}
.gm-logo{font-weight:bold;font-size:18px}
.gm-links{display:flex;gap:4px;list-style:none;margin:0;padding:0}
.gm-links a{color:#fff;text-decoration:none;padding:8px 12px;border-radius:8px;display:block}
.gm-links a:hover{background:rgba(255,255,255,.18)}
.gm-btn{display:none;background:transparent;border:1px solid rgba(255,255,255,.6);color:#fff;border-radius:8px;font-size:18px;padding:4px 12px;cursor:pointer}
@media (max-width:600px){
  .gm{flex-wrap:wrap}
  .gm-btn{display:block}
  .gm-links{display:none;width:100%;flex-direction:column;padding-top:10px}
  .gm-links.open{display:flex}
}
`, `
<h1>グローバルメニュー</h1>
<p>ブラウザの幅を600px以下に狭めると、メニューがハンバーガーボタンに切り替わります。</p>
<nav class="gm">
  <span class="gm-logo">🌙 Snow Moon</span>
  <button class="gm-btn" id="gmBtn" type="button" aria-label="メニューを開閉">☰</button>
  <ul class="gm-links" id="gmLinks">
    <li><a href="#">ホーム</a></li>
    <li><a href="#">製品</a></li>
    <li><a href="#">料金</a></li>
    <li><a href="#">会社概要</a></li>
    <li><a href="#">お問い合わせ</a></li>
  </ul>
</nav>
<p id="gmMsg">メニュー項目をクリックすると、ここに名前が出ます。</p>
`, `
var links = document.getElementById('gmLinks');
document.getElementById('gmBtn').addEventListener('click', function () {
  links.classList.toggle('open');
});
links.addEventListener('click', function (e) {
  if (e.target.tagName === 'A') {
    e.preventDefault();
    document.getElementById('gmMsg').textContent = '「' + e.target.textContent + '」が選ばれました';
    links.classList.remove('open');
  }
});
`);

S(UI, 'ハンバーガーメニュー開閉', `
.hb-btn{width:52px;height:52px;border:none;border-radius:12px;background:#22304a;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px}
.hb-btn span{display:block;width:26px;height:3px;background:#fff;border-radius:2px;transition:transform .3s,opacity .3s}
.hb-btn.open span:nth-child(1){transform:translateY(9px) rotate(45deg)}
.hb-btn.open span:nth-child(2){opacity:0}
.hb-btn.open span:nth-child(3){transform:translateY(-9px) rotate(-45deg)}
.hb-overlay{position:fixed;inset:0;background:rgba(0,0,0,.45);opacity:0;pointer-events:none;transition:opacity .3s}
.hb-overlay.open{opacity:1;pointer-events:auto}
.hb-drawer{position:fixed;top:0;left:0;width:250px;max-width:80vw;height:100%;background:#fff;box-shadow:4px 0 20px rgba(0,0,0,.25);transform:translateX(-105%);transition:transform .3s;padding:20px;box-sizing:border-box;z-index:10}
.hb-drawer.open{transform:translateX(0)}
.hb-drawer h2{margin-top:0;font-size:18px}
.hb-drawer a{display:block;padding:12px 8px;color:#22304a;text-decoration:none;border-bottom:1px solid #e3e8f0}
.hb-drawer a:hover{background:#eef3fb}
`, `
<h1>ハンバーガーメニュー開閉</h1>
<p>左のボタンを押すと、横からメニューが滑り出します。背景をクリックしても閉じます。</p>
<button class="hb-btn" id="hbBtn" type="button" aria-label="メニューを開閉"><span></span><span></span><span></span></button>
<div class="hb-overlay" id="hbOverlay"></div>
<nav class="hb-drawer" id="hbDrawer">
  <h2>メニュー</h2>
  <a href="#">🏠 ホーム</a>
  <a href="#">📖 使い方</a>
  <a href="#">⭐ お気に入り</a>
  <a href="#">⚙️ 設定</a>
</nav>
<p id="hbMsg"></p>
`, `
var btn = document.getElementById('hbBtn');
var drawer = document.getElementById('hbDrawer');
var overlay = document.getElementById('hbOverlay');
function setOpen(open) {
  btn.classList.toggle('open', open);
  drawer.classList.toggle('open', open);
  overlay.classList.toggle('open', open);
}
btn.addEventListener('click', function () {
  setOpen(!drawer.classList.contains('open'));
});
overlay.addEventListener('click', function () { setOpen(false); });
drawer.addEventListener('click', function (e) {
  if (e.target.tagName === 'A') {
    e.preventDefault();
    document.getElementById('hbMsg').textContent = '「' + e.target.textContent.trim() + '」が選ばれました';
    setOpen(false);
  }
});
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') { setOpen(false); }
});
`);

S(UI, 'dialog要素のモーダル', `
.dlg{border:none;border-radius:16px;padding:28px;max-width:360px;width:90vw;box-shadow:0 18px 50px rgba(0,0,0,.3)}
.dlg::backdrop{background:rgba(15,23,42,.55)}
.dlg h2{margin-top:0}
.dlg-actions{display:flex;gap:10px;justify-content:flex-end;margin-top:20px}
`, `
<h1>dialog要素のモーダル</h1>
<p>HTML標準の dialog 要素と showModal() でモーダルを開きます。Escキーでも閉じられます。</p>
<button id="dlgOpen" type="button">モーダルを開く</button>
<p id="dlgResult"></p>
<dialog class="dlg" id="dlg">
  <h2>確認</h2>
  <p>この内容で進めてよろしいですか？</p>
  <div class="dlg-actions">
    <button id="dlgCancel" type="button">キャンセル</button>
    <button id="dlgOk" type="button">OK</button>
  </div>
</dialog>
`, `
var dlg = document.getElementById('dlg');
var result = document.getElementById('dlgResult');
document.getElementById('dlgOpen').addEventListener('click', function () {
  if (typeof dlg.showModal === 'function') {
    dlg.showModal();
  } else {
    result.textContent = 'このブラウザは dialog 要素に対応していません';
  }
});
document.getElementById('dlgOk').addEventListener('click', function () {
  dlg.close('ok');
});
document.getElementById('dlgCancel').addEventListener('click', function () {
  dlg.close('cancel');
});
dlg.addEventListener('close', function () {
  if (dlg.returnValue === 'ok') {
    result.textContent = '結果：OK が選ばれました';
  } else if (dlg.returnValue === 'cancel') {
    result.textContent = '結果：キャンセルされました';
  } else {
    result.textContent = '結果：Escキーなどで閉じられました';
  }
});
`);

S(UI, 'ボタンの種類見本（主・副・成功・危険・アウトライン）', `
.btn-row{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0;align-items:center}
.b{border:2px solid transparent;border-radius:10px;padding:10px 20px;font-size:15px;cursor:pointer;font-weight:bold;transition:filter .15s,transform .1s}
.b:hover{filter:brightness(1.08)}
.b:active{transform:translateY(1px)}
.b-primary{background:#2563eb;color:#fff}
.b-secondary{background:#64748b;color:#fff}
.b-success{background:#2e9e5b;color:#fff}
.b-danger{background:#d64545;color:#fff}
.b-outline{background:transparent;border-color:#2563eb;color:#2563eb}
.b-outline:hover{background:#e8f1fd}
.b-small{padding:6px 14px;font-size:13px}
.b-large{padding:14px 30px;font-size:18px}
.b:disabled{opacity:.45;cursor:not-allowed;transform:none}
`, `
<h1>ボタンの種類見本</h1>
<p>役割ごとに色を使い分ける例です。クリックすると下に名前が出ます。</p>
<div class="btn-row">
  <button class="b b-primary" type="button">主ボタン</button>
  <button class="b b-secondary" type="button">副ボタン</button>
  <button class="b b-success" type="button">成功</button>
  <button class="b b-danger" type="button">危険</button>
  <button class="b b-outline" type="button">アウトライン</button>
</div>
<div class="btn-row">
  <button class="b b-primary b-small" type="button">小さい</button>
  <button class="b b-primary" type="button">普通</button>
  <button class="b b-primary b-large" type="button">大きい</button>
  <button class="b b-primary" type="button" disabled>無効</button>
</div>
<p id="btnMsg">まだ何も押されていません</p>
`, `
var msg = document.getElementById('btnMsg');
var count = 0;
document.querySelectorAll('.b').forEach(function (el) {
  el.addEventListener('click', function () {
    count++;
    msg.textContent = '「' + el.textContent + '」を押しました（合計 ' + count + ' 回）';
  });
});
`);

S(TEXT, 'ボタンで文字を変える', `
.tc-text{font-size:26px;font-weight:bold;text-align:center;padding:28px 12px;background:#f4f7fc;border-radius:14px;margin:16px 0;min-height:40px}
.tc-row{display:flex;gap:10px;flex-wrap:wrap}
`, `
<h1>ボタンで文字を変える</h1>
<p>ボタンを押すたびに、表示される文章が切り替わります。</p>
<div class="tc-text" id="tcText">こんにちは！</div>
<div class="tc-row">
  <button id="tcNext" type="button">次の文章へ</button>
  <button id="tcRandom" type="button">ランダムに変える</button>
  <button id="tcReset" type="button">最初に戻す</button>
</div>
`, `
var phrases = [
  'こんにちは！',
  '今日もいい天気ですね ☀️',
  'プログラミングは楽しい！',
  'ボタンで文字が変わりました',
  'もう一度押してみてください',
  '最後の文章です 🎉'
];
var index = 0;
var text = document.getElementById('tcText');
function show(i) {
  index = (i + phrases.length) % phrases.length;
  text.textContent = phrases[index];
}
document.getElementById('tcNext').addEventListener('click', function () { show(index + 1); });
document.getElementById('tcRandom').addEventListener('click', function () {
  var next = index;
  while (next === index) { next = Math.floor(Math.random() * phrases.length); }
  show(next);
});
document.getElementById('tcReset').addEventListener('click', function () { show(0); });
`);

S(TEXT, '文字の色と太さを切り替える', `
.ts-text{font-size:24px;text-align:center;padding:26px 12px;background:#f4f7fc;border-radius:14px;margin:16px 0;transition:color .2s}
.ts-row{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0;align-items:center}
.ts-swatch{width:38px;height:38px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1px #cbd5e1;cursor:pointer;padding:0}
.ts-swatch.sel{box-shadow:0 0 0 3px #22304a}
`, `
<h1>文字の色と太さを切り替える</h1>
<div class="ts-text" id="tsText">色と太さを変えてみましょう</div>
<div class="ts-row">
  <span>色：</span>
  <button class="ts-swatch sel" type="button" data-color="#22304a" style="background:#22304a" aria-label="濃紺"></button>
  <button class="ts-swatch" type="button" data-color="#d64545" style="background:#d64545" aria-label="赤"></button>
  <button class="ts-swatch" type="button" data-color="#2563eb" style="background:#2563eb" aria-label="青"></button>
  <button class="ts-swatch" type="button" data-color="#2e9e5b" style="background:#2e9e5b" aria-label="緑"></button>
  <button class="ts-swatch" type="button" data-color="#9333ea" style="background:#9333ea" aria-label="紫"></button>
</div>
<div class="ts-row">
  <span>太さ：</span>
  <button type="button" data-weight="normal">普通</button>
  <button type="button" data-weight="bold">太字</button>
  <span>大きさ：</span>
  <input id="tsSize" type="range" min="14" max="44" value="24">
  <span id="tsSizeVal">24px</span>
</div>
`, `
var text = document.getElementById('tsText');
document.querySelectorAll('.ts-swatch').forEach(function (el) {
  el.addEventListener('click', function () {
    text.style.color = el.getAttribute('data-color');
    document.querySelectorAll('.ts-swatch').forEach(function (s) { s.classList.remove('sel'); });
    el.classList.add('sel');
  });
});
document.querySelectorAll('[data-weight]').forEach(function (el) {
  el.addEventListener('click', function () {
    text.style.fontWeight = el.getAttribute('data-weight');
  });
});
var size = document.getElementById('tsSize');
size.addEventListener('input', function () {
  text.style.fontSize = size.value + 'px';
  document.getElementById('tsSizeVal').textContent = size.value + 'px';
});
`);

S(TEXT, '入力した名前であいさつ', `
.gr-row{display:flex;gap:10px;flex-wrap:wrap;margin:14px 0}
.gr-result{font-size:24px;font-weight:bold;text-align:center;padding:24px 12px;background:#fff7e0;border-radius:14px;min-height:36px}
.gr-error{color:#b91c1c;font-size:14px;min-height:20px}
`, `
<h1>入力した名前であいさつ</h1>
<p>名前を入れてボタンを押すと、時間帯に合わせたあいさつを表示します。Enterキーでも送信できます。</p>
<div class="gr-row">
  <input id="grName" type="text" placeholder="お名前を入力" maxlength="30">
  <button id="grBtn" type="button">あいさつする</button>
</div>
<p class="gr-error" id="grError"></p>
<div class="gr-result" id="grResult">ここにあいさつが出ます</div>
`, `
var input = document.getElementById('grName');
function greet() {
  var name = input.value.trim();
  var error = document.getElementById('grError');
  if (!name) {
    error.textContent = '名前を入力してください';
    input.focus();
    return;
  }
  error.textContent = '';
  var hour = new Date().getHours();
  var hello = 'こんにちは';
  if (hour >= 5 && hour < 11) { hello = 'おはようございます'; }
  else if (hour >= 18 || hour < 5) { hello = 'こんばんは'; }
  document.getElementById('grResult').textContent = hello + '、' + name + 'さん！ 👋';
}
document.getElementById('grBtn').addEventListener('click', greet);
input.addEventListener('keydown', function (e) {
  if (e.key === 'Enter') { greet(); }
});
`);

S(CANVAS, '画像の切り替え（絵文字で代用）', `
.is-stage{height:260px;border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;transition:background .4s}
.is-emoji{font-size:110px;line-height:1}
.is-caption{font-size:20px;font-weight:bold;color:#22304a;background:rgba(255,255,255,.75);padding:4px 18px;border-radius:999px}
.is-thumbs{display:flex;gap:10px;margin-top:14px;flex-wrap:wrap}
.is-thumb{flex:1;min-width:70px;font-size:34px;padding:10px 0;border:3px solid transparent;border-radius:12px;cursor:pointer}
.is-thumb.sel{border-color:#22304a}
`, `
<h1>画像の切り替え</h1>
<p>下のサムネイルを押すと、大きな絵と背景が切り替わります（画像ファイルの代わりに絵文字を使っています）。</p>
<div class="is-stage" id="isStage">
  <div class="is-emoji" id="isEmoji">🌸</div>
  <div class="is-caption" id="isCaption">春・桜</div>
</div>
<div class="is-thumbs" id="isThumbs"></div>
`, `
var scenes = [
  { emoji: '🌸', caption: '春・桜', bg: 'linear-gradient(135deg,#ffe3ee,#fff5f8)' },
  { emoji: '🌻', caption: '夏・ひまわり', bg: 'linear-gradient(135deg,#fff3c4,#e8f7ff)' },
  { emoji: '🍁', caption: '秋・紅葉', bg: 'linear-gradient(135deg,#ffe0cc,#fff1e6)' },
  { emoji: '⛄', caption: '冬・雪だるま', bg: 'linear-gradient(135deg,#dceeff,#f4faff)' }
];
var stage = document.getElementById('isStage');
var thumbs = document.getElementById('isThumbs');
function select(i) {
  document.getElementById('isEmoji').textContent = scenes[i].emoji;
  document.getElementById('isCaption').textContent = scenes[i].caption;
  stage.style.background = scenes[i].bg;
  Array.prototype.forEach.call(thumbs.children, function (el, j) {
    el.classList.toggle('sel', i === j);
  });
}
scenes.forEach(function (scene, i) {
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'is-thumb';
  btn.textContent = scene.emoji;
  btn.style.background = scene.bg;
  btn.setAttribute('aria-label', scene.caption);
  btn.addEventListener('click', function () { select(i); });
  thumbs.appendChild(btn);
});
select(0);
`);

S(CANVAS, '画像の拡大・縮小', `
.iz-frame{height:300px;border-radius:16px;background:linear-gradient(135deg,#e8f1fd,#f4f7fc);display:flex;align-items:center;justify-content:center;overflow:hidden}
.iz-img{font-size:130px;line-height:1;transition:transform .25s ease}
.iz-row{display:flex;gap:10px;flex-wrap:wrap;margin:14px 0;align-items:center}
.iz-val{font-weight:bold;min-width:56px;text-align:center}
`, `
<h1>画像の拡大・縮小</h1>
<p>ボタンやスライダーで絵の大きさを変えます（画像ファイルの代わりに絵文字を使っています）。</p>
<div class="iz-frame"><div class="iz-img" id="izImg">🚀</div></div>
<div class="iz-row">
  <button id="izOut" type="button">－ 縮小</button>
  <input id="izRange" type="range" min="30" max="250" value="100">
  <button id="izIn" type="button">＋ 拡大</button>
  <span class="iz-val" id="izVal">100%</span>
  <button id="izReset" type="button">リセット</button>
</div>
`, `
var scale = 100;
var img = document.getElementById('izImg');
var range = document.getElementById('izRange');
function apply() {
  scale = Math.max(30, Math.min(250, scale));
  img.style.transform = 'scale(' + (scale / 100) + ')';
  range.value = scale;
  document.getElementById('izVal').textContent = scale + '%';
}
document.getElementById('izIn').addEventListener('click', function () { scale += 10; apply(); });
document.getElementById('izOut').addEventListener('click', function () { scale -= 10; apply(); });
document.getElementById('izReset').addEventListener('click', function () { scale = 100; apply(); });
range.addEventListener('input', function () { scale = Number(range.value); apply(); });
apply();
`);

S(CANVAS, '画像の回転', `
.ir-frame{height:300px;border-radius:16px;background:linear-gradient(135deg,#fff3c4,#ffe9f2);display:flex;align-items:center;justify-content:center;overflow:hidden}
.ir-img{font-size:130px;line-height:1;transition:transform .25s ease}
.ir-row{display:flex;gap:10px;flex-wrap:wrap;margin:14px 0;align-items:center}
.ir-val{font-weight:bold;min-width:56px;text-align:center}
`, `
<h1>画像の回転</h1>
<p>ボタンやスライダーで絵を回します。「自動回転」で回り続けます。</p>
<div class="ir-frame"><div class="ir-img" id="irImg">🎡</div></div>
<div class="ir-row">
  <button id="irLeft" type="button">↺ 左へ15°</button>
  <input id="irRange" type="range" min="0" max="360" value="0">
  <button id="irRight" type="button">↻ 右へ15°</button>
  <span class="ir-val" id="irVal">0°</span>
</div>
<div class="ir-row">
  <button id="irAuto" type="button">▶ 自動回転</button>
  <button id="irReset" type="button">リセット</button>
</div>
`, `
var angle = 0;
var timer = null;
var img = document.getElementById('irImg');
var range = document.getElementById('irRange');
function apply() {
  angle = ((angle % 360) + 360) % 360;
  img.style.transform = 'rotate(' + angle + 'deg)';
  range.value = angle;
  document.getElementById('irVal').textContent = angle + '°';
}
document.getElementById('irRight').addEventListener('click', function () { angle += 15; apply(); });
document.getElementById('irLeft').addEventListener('click', function () { angle -= 15; apply(); });
document.getElementById('irReset').addEventListener('click', function () { angle = 0; apply(); });
range.addEventListener('input', function () { angle = Number(range.value); apply(); });
var autoBtn = document.getElementById('irAuto');
autoBtn.addEventListener('click', function () {
  if (timer) {
    clearInterval(timer);
    timer = null;
    autoBtn.textContent = '▶ 自動回転';
  } else {
    timer = setInterval(function () { angle += 3; apply(); }, 50);
    autoBtn.textContent = '⏸ 止める';
  }
});
apply();
`);

S(CANVAS, 'スライドショー（前へ・次へ・自動再生）', `
.ss-stage{height:280px;border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;transition:background .5s;position:relative}
.ss-emoji{font-size:110px;line-height:1;animation:ss-fade .45s ease}
.ss-caption{font-size:20px;font-weight:bold;color:#22304a;background:rgba(255,255,255,.8);padding:4px 18px;border-radius:999px}
.ss-count{position:absolute;top:12px;right:14px;background:rgba(34,48,74,.75);color:#fff;padding:3px 12px;border-radius:999px;font-size:13px}
.ss-row{display:flex;gap:10px;justify-content:center;margin:14px 0;flex-wrap:wrap}
.ss-dots{display:flex;gap:8px;justify-content:center}
.ss-dot{width:13px;height:13px;border-radius:50%;border:none;background:#cbd5e1;cursor:pointer;padding:0}
.ss-dot.sel{background:#2563eb}
@keyframes ss-fade{from{opacity:0;transform:scale(.92)}to{opacity:1;transform:scale(1)}}
`, `
<h1>スライドショー</h1>
<p>「前へ」「次へ」で切り替え、「自動再生」で2.5秒ごとに進みます。</p>
<div class="ss-stage" id="ssStage">
  <span class="ss-count" id="ssCount">1 / 5</span>
  <div class="ss-emoji" id="ssEmoji">🏔️</div>
  <div class="ss-caption" id="ssCaption">山</div>
</div>
<div class="ss-row">
  <button id="ssPrev" type="button">◀ 前へ</button>
  <button id="ssPlay" type="button">▶ 自動再生</button>
  <button id="ssNext" type="button">次へ ▶</button>
</div>
<div class="ss-dots" id="ssDots"></div>
`, `
var slides = [
  { emoji: '🏔️', caption: '山', bg: 'linear-gradient(135deg,#dceeff,#f4faff)' },
  { emoji: '🏖️', caption: '海辺', bg: 'linear-gradient(135deg,#c9f2ff,#fff6d8)' },
  { emoji: '🌳', caption: '森', bg: 'linear-gradient(135deg,#d8f3dc,#f2fbf3)' },
  { emoji: '🌆', caption: '夕方の街', bg: 'linear-gradient(135deg,#ffd9a0,#ffb3c1)' },
  { emoji: '🌌', caption: '星空', bg: 'linear-gradient(135deg,#b8c6ff,#e6e9ff)' }
];
var index = 0;
var timer = null;
var dots = document.getElementById('ssDots');
slides.forEach(function (slide, i) {
  var dot = document.createElement('button');
  dot.type = 'button';
  dot.className = 'ss-dot';
  dot.setAttribute('aria-label', slide.caption);
  dot.addEventListener('click', function () { show(i); });
  dots.appendChild(dot);
});
function show(i) {
  index = (i + slides.length) % slides.length;
  var emoji = document.getElementById('ssEmoji');
  emoji.textContent = slides[index].emoji;
  emoji.style.animation = 'none';
  void emoji.offsetWidth;
  emoji.style.animation = '';
  document.getElementById('ssCaption').textContent = slides[index].caption;
  document.getElementById('ssStage').style.background = slides[index].bg;
  document.getElementById('ssCount').textContent = (index + 1) + ' / ' + slides.length;
  Array.prototype.forEach.call(dots.children, function (el, j) {
    el.classList.toggle('sel', index === j);
  });
}
document.getElementById('ssNext').addEventListener('click', function () { show(index + 1); });
document.getElementById('ssPrev').addEventListener('click', function () { show(index - 1); });
var playBtn = document.getElementById('ssPlay');
playBtn.addEventListener('click', function () {
  if (timer) {
    clearInterval(timer);
    timer = null;
    playBtn.textContent = '▶ 自動再生';
  } else {
    timer = setInterval(function () { show(index + 1); }, 2500);
    playBtn.textContent = '⏸ 一時停止';
  }
});
show(0);
`);

S(CLOCK, '今日の日付と曜日', `
.dt-card{text-align:center;background:linear-gradient(135deg,#22304a,#35507e);color:#fff;border-radius:18px;padding:32px 16px;margin:16px 0}
.dt-ym{font-size:18px;opacity:.85}
.dt-day{font-size:72px;font-weight:bold;line-height:1.1}
.dt-week{font-size:24px;font-weight:bold}
.dt-sub{margin-top:12px;opacity:.85;font-size:14px;line-height:1.8}
`, `
<h1>今日の日付と曜日</h1>
<div class="dt-card">
  <div class="dt-ym" id="dtYm"></div>
  <div class="dt-day" id="dtDay"></div>
  <div class="dt-week" id="dtWeek"></div>
  <div class="dt-sub" id="dtSub"></div>
</div>
<button id="dtRefresh" type="button">今の日付に更新</button>
`, `
var weekNames = ['日曜日', '月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日'];
function render() {
  var now = new Date();
  var year = now.getFullYear();
  var month = now.getMonth() + 1;
  var date = now.getDate();
  document.getElementById('dtYm').textContent = year + '年 ' + month + '月';
  document.getElementById('dtDay').textContent = date + '日';
  document.getElementById('dtWeek').textContent = weekNames[now.getDay()];
  var start = new Date(year, 0, 1);
  var dayOfYear = Math.floor((now - start) / 86400000) + 1;
  var isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  var rest = (isLeap ? 366 : 365) - dayOfYear;
  document.getElementById('dtSub').textContent =
    year + '/' + month + '/' + date + '（' + weekNames[now.getDay()].charAt(0) + '）' +
    ' ／ 今年の ' + dayOfYear + ' 日目 ／ 年末まであと ' + rest + ' 日';
}
document.getElementById('dtRefresh').addEventListener('click', render);
render();
setInterval(render, 60000);
`);

S(FORM, 'パスワード表示切り替え', `
.pw-row{display:flex;gap:8px;margin:14px 0;max-width:420px}
.pw-row input{flex:1}
.pw-meter{height:10px;background:#e3e8f0;border-radius:5px;overflow:hidden;max-width:420px}
.pw-meter i{display:block;height:100%;width:0;background:#d64545;transition:width .25s,background .25s}
.pw-label{font-size:14px;margin-top:8px;color:#475569}
`, `
<h1>パスワード表示切り替え</h1>
<p>目のボタンで、入力した文字の表示・非表示を切り替えます。下のバーは強さの目安です。</p>
<div class="pw-row">
  <input id="pwInput" type="password" placeholder="パスワードを入力" autocomplete="new-password">
  <button id="pwToggle" type="button" aria-label="パスワードを表示">👁 表示</button>
</div>
<div class="pw-meter"><i id="pwBar"></i></div>
<p class="pw-label" id="pwLabel">未入力</p>
`, `
var input = document.getElementById('pwInput');
var toggle = document.getElementById('pwToggle');
toggle.addEventListener('click', function () {
  if (input.type === 'password') {
    input.type = 'text';
    toggle.textContent = '🙈 隠す';
    toggle.setAttribute('aria-label', 'パスワードを隠す');
  } else {
    input.type = 'password';
    toggle.textContent = '👁 表示';
    toggle.setAttribute('aria-label', 'パスワードを表示');
  }
  input.focus();
});
input.addEventListener('input', function () {
  var value = input.value;
  var score = 0;
  if (value.length >= 8) { score++; }
  if (value.length >= 12) { score++; }
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) { score++; }
  if (/[0-9]/.test(value)) { score++; }
  if (/[^A-Za-z0-9]/.test(value)) { score++; }
  var labels = ['未入力', '弱い', 'やや弱い', '普通', '強い', 'とても強い'];
  var colors = ['#d64545', '#d64545', '#e08a00', '#d9b400', '#57a773', '#2e9e5b'];
  var bar = document.getElementById('pwBar');
  bar.style.width = (value ? Math.max(12, score * 20) : 0) + '%';
  bar.style.background = colors[value ? Math.max(1, score) : 0];
  document.getElementById('pwLabel').textContent =
    value ? '強さ：' + labels[Math.max(1, score)] + '（' + value.length + '文字）' : '未入力';
});
`);

S(FORM, 'ToDoリスト（localStorage保存）', `
.td-row{display:flex;gap:8px;margin:14px 0}
.td-row input{flex:1}
.td-list{list-style:none;margin:0;padding:0}
.td-item{display:flex;align-items:center;gap:10px;background:#f4f7fc;border-radius:10px;padding:10px 14px;margin:8px 0}
.td-item span{flex:1;word-break:break-all}
.td-item.done span{text-decoration:line-through;color:#94a3b8}
.td-del{border:none;background:transparent;font-size:17px;cursor:pointer;color:#b91c1c;padding:2px 6px}
.td-foot{display:flex;justify-content:space-between;align-items:center;margin-top:14px;flex-wrap:wrap;gap:10px;color:#475569;font-size:14px}
.td-empty{text-align:center;color:#94a3b8;padding:20px 0}
`, `
<h1>ToDoリスト</h1>
<p>やることを追加して、終わったらチェック。内容はブラウザに保存され、再読み込みしても残ります。</p>
<div class="td-row">
  <input id="tdInput" type="text" placeholder="やることを入力" maxlength="100">
  <button id="tdAdd" type="button">追加</button>
</div>
<ul class="td-list" id="tdList"></ul>
<div class="td-foot">
  <span id="tdCount"></span>
  <button id="tdClear" type="button">完了したものを削除</button>
</div>
`, `
var KEY = 'todo-sample-list';
var items = [];
try {
  items = JSON.parse(localStorage.getItem(KEY) || '[]');
  if (!Array.isArray(items)) { items = []; }
} catch (e) {
  items = [];
}
var list = document.getElementById('tdList');
var input = document.getElementById('tdInput');
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {}
}
function render() {
  list.innerHTML = '';
  if (items.length === 0) {
    var empty = document.createElement('li');
    empty.className = 'td-empty';
    empty.textContent = 'まだ何もありません。上から追加してみましょう。';
    list.appendChild(empty);
  }
  items.forEach(function (item, i) {
    var li = document.createElement('li');
    li.className = 'td-item' + (item.done ? ' done' : '');
    var check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = item.done;
    check.addEventListener('change', function () {
      items[i].done = check.checked;
      save();
      render();
    });
    var label = document.createElement('span');
    label.textContent = item.text;
    var del = document.createElement('button');
    del.type = 'button';
    del.className = 'td-del';
    del.textContent = '🗑';
    del.setAttribute('aria-label', '削除');
    del.addEventListener('click', function () {
      items.splice(i, 1);
      save();
      render();
    });
    li.appendChild(check);
    li.appendChild(label);
    li.appendChild(del);
    list.appendChild(li);
  });
  var rest = items.filter(function (item) { return !item.done; }).length;
  document.getElementById('tdCount').textContent =
    '全 ' + items.length + ' 件 ／ 未完了 ' + rest + ' 件';
}
function add() {
  var text = input.value.trim();
  if (!text) { input.focus(); return; }
  items.push({ text: text, done: false });
  input.value = '';
  save();
  render();
  input.focus();
}
document.getElementById('tdAdd').addEventListener('click', add);
input.addEventListener('keydown', function (e) {
  if (e.key === 'Enter') { add(); }
});
document.getElementById('tdClear').addEventListener('click', function () {
  items = items.filter(function (item) { return !item.done; });
  save();
  render();
});
render();
`);

S(UI, 'ページ移動ボタン集（戻る・再読み込み・新しいタブ）', `
.pg-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:16px 0}
.pg-btn{padding:18px 10px;border-radius:14px;border:2px solid #dbe4f0;background:#f4f7fc;cursor:pointer;font-size:15px;font-weight:bold;color:#22304a;transition:background .15s,transform .1s}
.pg-btn:hover{background:#e8f1fd}
.pg-btn:active{transform:translateY(1px)}
.pg-btn small{display:block;font-weight:normal;color:#64748b;margin-top:6px;font-size:12px;line-height:1.5}
`, `
<h1>ページ移動ボタン集</h1>
<p>ブラウザの移動機能をJavaScriptから呼ぶ例です。「戻る」「進む」は履歴がないと何も起きません。</p>
<div class="pg-grid">
  <button class="pg-btn" id="pgBack" type="button">◀ 戻る<small>history.back()</small></button>
  <button class="pg-btn" id="pgForward" type="button">進む ▶<small>history.forward()</small></button>
  <button class="pg-btn" id="pgReload" type="button">↻ 再読み込み<small>location.reload()</small></button>
  <button class="pg-btn" id="pgNewTab" type="button">🗔 新しいタブ<small>window.open()</small></button>
  <button class="pg-btn" id="pgTop" type="button">▲ ページ先頭へ<small>scrollTo()</small></button>
</div>
<p id="pgMsg"></p>
`, `
document.getElementById('pgBack').addEventListener('click', function () {
  history.back();
});
document.getElementById('pgForward').addEventListener('click', function () {
  history.forward();
});
document.getElementById('pgReload').addEventListener('click', function () {
  location.reload();
});
document.getElementById('pgNewTab').addEventListener('click', function () {
  var opened = window.open('about:blank', '_blank');
  document.getElementById('pgMsg').textContent = opened
    ? '新しいタブ（空白ページ）を開きました'
    : 'ポップアップがブロックされたようです';
});
document.getElementById('pgTop').addEventListener('click', function () {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});
`);

S(LAYOUT, '等間隔メニュー（ホバー効果付き）', `
.em{display:flex;gap:6px;background:#22304a;border-radius:14px;padding:6px;flex-wrap:wrap}
.em a{flex:1;min-width:90px;text-align:center;color:#dbe4f0;text-decoration:none;padding:14px 6px;border-radius:10px;font-weight:bold;transition:background .2s,color .2s,transform .15s}
.em a:hover{background:rgba(255,255,255,.16);color:#fff;transform:translateY(-2px)}
.em a.active{background:#2563eb;color:#fff}
.em-note{color:#64748b;font-size:14px}
`, `
<h1>等間隔メニュー</h1>
<p>flex: 1 で各項目が同じ幅に広がります。マウスを乗せると浮き上がり、クリックで選択状態になります。</p>
<nav class="em" id="emMenu">
  <a href="#" class="active">ホーム</a>
  <a href="#">ニュース</a>
  <a href="#">製品</a>
  <a href="#">サポート</a>
  <a href="#">会社情報</a>
</nav>
<p class="em-note" id="emMsg">「ホーム」を表示中です</p>
`, `
var menu = document.getElementById('emMenu');
menu.addEventListener('click', function (e) {
  if (e.target.tagName !== 'A') { return; }
  e.preventDefault();
  Array.prototype.forEach.call(menu.children, function (el) {
    el.classList.remove('active');
  });
  e.target.classList.add('active');
  document.getElementById('emMsg').textContent = '「' + e.target.textContent + '」を表示中です';
});
`);
S(CANVAS, '日本の伝統色一覧', `
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px}
.swatch{border:1px solid #ddd;border-radius:10px;overflow:hidden;cursor:pointer;background:#fff}
.swatch:hover{box-shadow:0 4px 14px rgba(0,0,0,.15)}
.chip{height:64px}
.meta{padding:8px 10px;font-size:13px;line-height:1.5}
.code{color:#666;font-family:monospace}
#toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#222;color:#fff;padding:10px 18px;border-radius:999px;opacity:0;transition:opacity .25s;pointer-events:none}
`, `
<h1>日本の伝統色一覧</h1>
<p>色見本をクリックするとカラーコードをコピーします。全48色。</p>
<div class="grid" id="grid"></div>
<div id="toast"></div>
`, `
var DATA='桜色|さくらいろ|#FDEFF2;桃色|ももいろ|#EF8FA2;紅梅色|こうばいいろ|#E3879E;薄紅|うすべに|#F0908D;珊瑚色|さんごいろ|#F5B1AA;朱色|しゅいろ|#EE401E;緋色|ひいろ|#D3381C;茜色|あかねいろ|#B7282E;紅色|べにいろ|#D7003A;蘇芳|すおう|#9E3D3F;臙脂|えんじ|#9B003F;紫|むらさき|#884898;藤色|ふじいろ|#B5BCE0;菫色|すみれいろ|#7058A3;桔梗色|ききょういろ|#5654A2;群青色|ぐんじょういろ|#4C6CB3;瑠璃色|るりいろ|#1E50A2;紺色|こんいろ|#223A70;藍色|あいいろ|#165E83;浅葱色|あさぎいろ|#00A3AF;水色|みずいろ|#BCE2E8;空色|そらいろ|#A0D8EF;翡翠色|ひすいいろ|#38B48B;常盤色|ときわいろ|#007B43;萌黄色|もえぎいろ|#AACF53;若草色|わかくさいろ|#C3D825;黄緑|きみどり|#B8D200;山吹色|やまぶきいろ|#F8B500;黄金|こがね|#E6B422;菜の花色|なのはないろ|#FFEC47;蜜柑色|みかんいろ|#F08300;橙色|だいだいいろ|#EE7800;柿色|かきいろ|#ED6D3D;茶色|ちゃいろ|#8F5A3C;栗色|くりいろ|#8A4B2A;胡桃色|くるみいろ|#A86F4C;象牙色|ぞうげいろ|#F8F4E6;生成り色|きなりいろ|#FBFAF5;銀鼠|ぎんねず|#91989F;鼠色|ねずみいろ|#949495;墨色|すみいろ|#595857;黒|くろ|#2B2B2B;鉄紺|てつこん|#17184B;若竹色|わかたけいろ|#68BE8D;苔色|こけいろ|#69821B;抹茶色|まっちゃいろ|#B2C248;利休茶|りきゅうちゃ|#A59564;飴色|あめいろ|#DEB068';
var grid=document.getElementById('grid');
var toast=document.getElementById('toast');
function copyText(t){
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t);}
  toast.textContent=t+' をコピーしました';
  toast.style.opacity='1';
  setTimeout(function(){toast.style.opacity='0';},1400);
}
DATA.split(';').forEach(function(row){
  var p=row.split('|');
  var d=document.createElement('div');
  d.className='swatch';
  d.innerHTML='<div class="chip" style="background:'+p[2]+'"></div><div class="meta"><b>'+p[0]+'</b>（'+p[1]+'）<br><span class="code">'+p[2]+'</span></div>';
  d.onclick=function(){copyText(p[2]);};
  grid.appendChild(d);
});
`);

S(CANVAS, '伝統色の名前検索', `
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-top:14px}
.swatch{border:1px solid #ddd;border-radius:10px;overflow:hidden;background:#fff}
.chip{height:52px}
.meta{padding:8px 10px;font-size:13px;line-height:1.5}
#q{width:min(420px,90%);padding:10px 14px;font-size:16px}
`, `
<h1>伝統色の名前検索</h1>
<p>漢字・読み（ひらがな）・カラーコードの一部で絞り込めます。例：さくら／藤／#B5</p>
<input id="q" type="search" placeholder="色の名前を入力">
<p id="count"></p>
<div class="grid" id="grid"></div>
`, `
var DATA='桜色|さくらいろ|#FDEFF2;桃色|ももいろ|#EF8FA2;紅梅色|こうばいいろ|#E3879E;薄紅|うすべに|#F0908D;珊瑚色|さんごいろ|#F5B1AA;朱色|しゅいろ|#EE401E;緋色|ひいろ|#D3381C;茜色|あかねいろ|#B7282E;紅色|べにいろ|#D7003A;蘇芳|すおう|#9E3D3F;臙脂|えんじ|#9B003F;紫|むらさき|#884898;藤色|ふじいろ|#B5BCE0;菫色|すみれいろ|#7058A3;桔梗色|ききょういろ|#5654A2;群青色|ぐんじょういろ|#4C6CB3;瑠璃色|るりいろ|#1E50A2;紺色|こんいろ|#223A70;藍色|あいいろ|#165E83;浅葱色|あさぎいろ|#00A3AF;水色|みずいろ|#BCE2E8;空色|そらいろ|#A0D8EF;翡翠色|ひすいいろ|#38B48B;常盤色|ときわいろ|#007B43;萌黄色|もえぎいろ|#AACF53;若草色|わかくさいろ|#C3D825;黄緑|きみどり|#B8D200;山吹色|やまぶきいろ|#F8B500;黄金|こがね|#E6B422;菜の花色|なのはないろ|#FFEC47;蜜柑色|みかんいろ|#F08300;橙色|だいだいいろ|#EE7800;柿色|かきいろ|#ED6D3D;茶色|ちゃいろ|#8F5A3C;栗色|くりいろ|#8A4B2A;胡桃色|くるみいろ|#A86F4C;象牙色|ぞうげいろ|#F8F4E6;生成り色|きなりいろ|#FBFAF5;銀鼠|ぎんねず|#91989F;鼠色|ねずみいろ|#949495;墨色|すみいろ|#595857;黒|くろ|#2B2B2B;鉄紺|てつこん|#17184B;若竹色|わかたけいろ|#68BE8D;苔色|こけいろ|#69821B;抹茶色|まっちゃいろ|#B2C248;利休茶|りきゅうちゃ|#A59564;飴色|あめいろ|#DEB068';
var colors=DATA.split(';').map(function(r){var p=r.split('|');return{name:p[0],kana:p[1],hex:p[2]};});
var grid=document.getElementById('grid');
var q=document.getElementById('q');
var count=document.getElementById('count');
function render(){
  var key=q.value.trim().toLowerCase();
  var hit=colors.filter(function(c){
    return key===''||c.name.indexOf(key)>=0||c.kana.indexOf(key)>=0||c.hex.toLowerCase().indexOf(key)>=0;
  });
  count.textContent=hit.length+'色が見つかりました';
  grid.innerHTML='';
  if(hit.length===0){grid.innerHTML='<p>該当する色がありません。</p>';return;}
  hit.forEach(function(c){
    var d=document.createElement('div');
    d.className='swatch';
    d.innerHTML='<div class="chip" style="background:'+c.hex+'"></div><div class="meta"><b>'+c.name+'</b>（'+c.kana+'）<br>'+c.hex+'</div>';
    grid.appendChild(d);
  });
}
q.addEventListener('input',render);
render();
`);

S(CANVAS, '色名辞典', `
.layout{display:grid;grid-template-columns:1fr 320px;gap:18px;align-items:start}
@media(max-width:700px){.layout{grid-template-columns:1fr}}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(44px,1fr));gap:6px}
.cell{height:44px;border-radius:8px;border:1px solid #ddd;cursor:pointer}
.cell.sel{outline:3px solid #222;outline-offset:1px}
#big{height:170px;border-radius:12px;border:1px solid #ddd}
table{width:100%;border-collapse:collapse;margin-top:10px}
td{padding:7px 8px;border-bottom:1px solid #eee;font-size:14px}
td:first-child{color:#666;width:92px}
`, `
<h1>色名辞典</h1>
<p>左の色をクリックすると、名前と各形式の値を表示します。</p>
<div class="layout">
  <div class="grid" id="grid"></div>
  <div class="card">
    <div id="big"></div>
    <h2 id="name"></h2>
    <table>
      <tr><td>読み</td><td id="kana"></td></tr>
      <tr><td>HEX</td><td id="hex"></td></tr>
      <tr><td>RGB</td><td id="rgb"></td></tr>
      <tr><td>HSL</td><td id="hsl"></td></tr>
    </table>
    <p><button id="copyBtn">HEXをコピー</button></p>
    <p id="msg"></p>
  </div>
</div>
`, `
var DATA='桜色|さくらいろ|#FDEFF2;桃色|ももいろ|#EF8FA2;紅梅色|こうばいいろ|#E3879E;薄紅|うすべに|#F0908D;珊瑚色|さんごいろ|#F5B1AA;朱色|しゅいろ|#EE401E;緋色|ひいろ|#D3381C;茜色|あかねいろ|#B7282E;紅色|べにいろ|#D7003A;蘇芳|すおう|#9E3D3F;臙脂|えんじ|#9B003F;紫|むらさき|#884898;藤色|ふじいろ|#B5BCE0;菫色|すみれいろ|#7058A3;桔梗色|ききょういろ|#5654A2;群青色|ぐんじょういろ|#4C6CB3;瑠璃色|るりいろ|#1E50A2;紺色|こんいろ|#223A70;藍色|あいいろ|#165E83;浅葱色|あさぎいろ|#00A3AF;水色|みずいろ|#BCE2E8;空色|そらいろ|#A0D8EF;翡翠色|ひすいいろ|#38B48B;常盤色|ときわいろ|#007B43;萌黄色|もえぎいろ|#AACF53;若草色|わかくさいろ|#C3D825;黄緑|きみどり|#B8D200;山吹色|やまぶきいろ|#F8B500;黄金|こがね|#E6B422;菜の花色|なのはないろ|#FFEC47;蜜柑色|みかんいろ|#F08300;橙色|だいだいいろ|#EE7800;柿色|かきいろ|#ED6D3D;茶色|ちゃいろ|#8F5A3C;栗色|くりいろ|#8A4B2A;胡桃色|くるみいろ|#A86F4C;象牙色|ぞうげいろ|#F8F4E6;生成り色|きなりいろ|#FBFAF5;銀鼠|ぎんねず|#91989F;鼠色|ねずみいろ|#949495;墨色|すみいろ|#595857;黒|くろ|#2B2B2B;鉄紺|てつこん|#17184B;若竹色|わかたけいろ|#68BE8D;苔色|こけいろ|#69821B;抹茶色|まっちゃいろ|#B2C248;利休茶|りきゅうちゃ|#A59564;飴色|あめいろ|#DEB068';
var colors=DATA.split(';').map(function(r){var p=r.split('|');return{name:p[0],kana:p[1],hex:p[2]};});
var current=colors[7];
function hexToRgb(hex){
  return{r:parseInt(hex.slice(1,3),16),g:parseInt(hex.slice(3,5),16),b:parseInt(hex.slice(5,7),16)};
}
function rgbToHsl(r,g,b){
  r/=255;g/=255;b/=255;
  var max=Math.max(r,g,b),min=Math.min(r,g,b),h=0,s=0,l=(max+min)/2;
  if(max!==min){
    var d=max-min;
    s=l>0.5?d/(2-max-min):d/(max+min);
    if(max===r){h=(g-b)/d+(g<b?6:0);}
    else if(max===g){h=(b-r)/d+2;}
    else{h=(r-g)/d+4;}
    h*=60;
  }
  return{h:Math.round(h),s:Math.round(s*100),l:Math.round(l*100)};
}
var grid=document.getElementById('grid');
function show(c,el){
  current=c;
  var rgb=hexToRgb(c.hex);
  var hsl=rgbToHsl(rgb.r,rgb.g,rgb.b);
  document.getElementById('big').style.background=c.hex;
  document.getElementById('name').textContent=c.name;
  document.getElementById('kana').textContent=c.kana;
  document.getElementById('hex').textContent=c.hex;
  document.getElementById('rgb').textContent='rgb('+rgb.r+', '+rgb.g+', '+rgb.b+')';
  document.getElementById('hsl').textContent='hsl('+hsl.h+', '+hsl.s+'%, '+hsl.l+'%)';
  document.getElementById('msg').textContent='';
  var cells=grid.children;
  for(var i=0;i<cells.length;i++){cells[i].classList.remove('sel');}
  if(el){el.classList.add('sel');}
}
colors.forEach(function(c){
  var d=document.createElement('div');
  d.className='cell';
  d.title=c.name+' '+c.hex;
  d.style.background=c.hex;
  d.onclick=function(){show(c,d);};
  grid.appendChild(d);
});
document.getElementById('copyBtn').onclick=function(){
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(current.hex);}
  document.getElementById('msg').textContent=current.hex+' をコピーしました';
};
show(current,grid.children[7]);
`);

S(CANVAS, '配色ツール', `
.controls{display:flex;gap:12px;align-items:center;flex-wrap:wrap}
#picker{width:72px;height:44px;padding:2px}
#hexIn{width:110px;padding:9px;font-family:monospace}
.group{margin:22px 0}
.row{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px}
.swatch{border:1px solid #ddd;border-radius:10px;overflow:hidden;cursor:pointer;background:#fff}
.chip{height:76px}
.meta{padding:8px;font-size:13px}
`, `
<h1>配色ツール</h1>
<p>基準色を選ぶと、補色・類似色・三色配色などを生成します。色をクリックでコピー。</p>
<div class="controls">
  <input type="color" id="picker" value="#165E83">
  <input id="hexIn" value="#165E83" maxlength="7">
  <span id="msg"></span>
</div>
<div id="out"></div>
`, `
function hexToHsl(hex){
  var r=parseInt(hex.slice(1,3),16)/255,g=parseInt(hex.slice(3,5),16)/255,b=parseInt(hex.slice(5,7),16)/255;
  var max=Math.max(r,g,b),min=Math.min(r,g,b),h=0,s=0,l=(max+min)/2;
  if(max!==min){
    var d=max-min;
    s=l>0.5?d/(2-max-min):d/(max+min);
    if(max===r){h=(g-b)/d+(g<b?6:0);}
    else if(max===g){h=(b-r)/d+2;}
    else{h=(r-g)/d+4;}
    h*=60;
  }
  return{h:h,s:s*100,l:l*100};
}
function hslToHex(h,s,l){
  h=((h%360)+360)%360;s/=100;l/=100;
  var c=(1-Math.abs(2*l-1))*s;
  var x=c*(1-Math.abs((h/60)%2-1));
  var m=l-c/2,r=0,g=0,b=0;
  if(h<60){r=c;g=x;}
  else if(h<120){r=x;g=c;}
  else if(h<180){g=c;b=x;}
  else if(h<240){g=x;b=c;}
  else if(h<300){r=x;b=c;}
  else{r=c;b=x;}
  function p(v){var t=Math.round((v+m)*255).toString(16);return t.length<2?'0'+t:t;}
  return ('#'+p(r)+p(g)+p(b)).toUpperCase();
}
var picker=document.getElementById('picker');
var hexIn=document.getElementById('hexIn');
var out=document.getElementById('out');
var msg=document.getElementById('msg');
function makeGroup(title,offsets,base){
  var html='<div class="group"><h2>'+title+'</h2><div class="row">';
  offsets.forEach(function(o){
    var hex=hslToHex(base.h+o,base.s,base.l);
    html+='<div class="swatch" data-hex="'+hex+'"><div class="chip" style="background:'+hex+'"></div><div class="meta">'+hex+'<br>色相 '+(o>=0?'+':'')+o+'°</div></div>';
  });
  html+='</div></div>';
  return html;
}
function render(){
  var hex=picker.value.toUpperCase();
  hexIn.value=hex;
  var base=hexToHsl(hex);
  out.innerHTML=
    makeGroup('補色（反対の色相）',[0,180],base)+
    makeGroup('類似色（近い色相）',[-30,0,30],base)+
    makeGroup('三色配色（120°ずつ）',[0,120,240],base)+
    makeGroup('分割補色',[0,150,210],base)+
    makeGroup('四色配色（90°ずつ）',[0,90,180,270],base);
  var sw=out.querySelectorAll('.swatch');
  sw.forEach(function(el){
    el.onclick=function(){
      var h=el.getAttribute('data-hex');
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(h);}
      msg.textContent=h+' をコピーしました';
    };
  });
}
picker.addEventListener('input',render);
hexIn.addEventListener('change',function(){
  var v=hexIn.value.trim();
  if(/^#[0-9A-Fa-f]{6}$/.test(v)){picker.value=v;render();}
  else{msg.textContent='#RRGGBB の形式で入力してください';}
});
render();
`);

S(CANVAS, '明度・彩度の段階表', `
.controls{display:flex;gap:12px;align-items:center;flex-wrap:wrap}
#picker{width:72px;height:44px;padding:2px}
.strip{display:grid;grid-template-columns:repeat(10,1fr);gap:4px;margin:8px 0 20px}
.cell{height:72px;border-radius:8px;cursor:pointer;position:relative;border:1px solid rgba(0,0,0,.08)}
.cell span{position:absolute;left:0;right:0;bottom:4px;text-align:center;font-size:10px;font-family:monospace}
@media(max-width:700px){.strip{grid-template-columns:repeat(5,1fr)}}
`, `
<h1>明度・彩度の段階表</h1>
<p>1つの色から、明るさと鮮やかさの段階を作ります。セルをクリックでコピー。</p>
<div class="controls">
  <input type="color" id="picker" value="#B7282E">
  <span id="baseHex"></span><span id="msg"></span>
</div>
<h2>明度の段階（暗い → 明るい）</h2>
<div class="strip" id="lightStrip"></div>
<h2>彩度の段階（くすんだ → 鮮やか）</h2>
<div class="strip" id="satStrip"></div>
<h2>白を混ぜる / 黒を混ぜる</h2>
<div class="strip" id="tintStrip"></div>
<div class="strip" id="shadeStrip"></div>
`, `
function hexToHsl(hex){
  var r=parseInt(hex.slice(1,3),16)/255,g=parseInt(hex.slice(3,5),16)/255,b=parseInt(hex.slice(5,7),16)/255;
  var max=Math.max(r,g,b),min=Math.min(r,g,b),h=0,s=0,l=(max+min)/2;
  if(max!==min){
    var d=max-min;
    s=l>0.5?d/(2-max-min):d/(max+min);
    if(max===r){h=(g-b)/d+(g<b?6:0);}
    else if(max===g){h=(b-r)/d+2;}
    else{h=(r-g)/d+4;}
    h*=60;
  }
  return{h:h,s:s*100,l:l*100};
}
function hslToHex(h,s,l){
  h=((h%360)+360)%360;s=Math.max(0,Math.min(100,s))/100;l=Math.max(0,Math.min(100,l))/100;
  var c=(1-Math.abs(2*l-1))*s;
  var x=c*(1-Math.abs((h/60)%2-1));
  var m=l-c/2,r=0,g=0,b=0;
  if(h<60){r=c;g=x;}
  else if(h<120){r=x;g=c;}
  else if(h<180){g=c;b=x;}
  else if(h<240){g=x;b=c;}
  else if(h<300){r=x;b=c;}
  else{r=c;b=x;}
  function p(v){var t=Math.round((v+m)*255).toString(16);return t.length<2?'0'+t:t;}
  return ('#'+p(r)+p(g)+p(b)).toUpperCase();
}
var picker=document.getElementById('picker');
var msg=document.getElementById('msg');
function fillStrip(id,hexes){
  var box=document.getElementById(id);
  box.innerHTML='';
  hexes.forEach(function(hex){
    var d=document.createElement('div');
    d.className='cell';
    d.style.background=hex;
    var hsl=hexToHsl(hex);
    d.innerHTML='<span style="color:'+(hsl.l>60?'#333':'#fff')+'">'+hex+'</span>';
    d.onclick=function(){
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(hex);}
      msg.textContent=hex+' をコピーしました';
    };
    box.appendChild(d);
  });
}
function render(){
  var base=hexToHsl(picker.value);
  document.getElementById('baseHex').textContent=picker.value.toUpperCase();
  var light=[],sat=[],tint=[],shade=[],i;
  for(i=0;i<10;i++){light.push(hslToHex(base.h,base.s,8+i*9));}
  for(i=0;i<10;i++){sat.push(hslToHex(base.h,i*11,base.l));}
  for(i=0;i<10;i++){tint.push(hslToHex(base.h,base.s,base.l+(96-base.l)*i/9));}
  for(i=0;i<10;i++){shade.push(hslToHex(base.h,base.s,base.l*(1-i/10)));}
  fillStrip('lightStrip',light);
  fillStrip('satStrip',sat);
  fillStrip('tintStrip',tint);
  fillStrip('shadeStrip',shade);
}
picker.addEventListener('input',render);
render();
`);

S(CALC, 'HEX・RGB・HSL変換ツール', `
.layout{display:grid;grid-template-columns:220px 1fr;gap:18px;align-items:start}
@media(max-width:700px){.layout{grid-template-columns:1fr}}
#preview{height:200px;border-radius:14px;border:1px solid #ddd}
.field{margin:14px 0}
.field label{display:block;font-weight:bold;margin-bottom:6px}
.field input{width:min(360px,90%);padding:10px;font-family:monospace;font-size:16px}
.sliders label{display:flex;align-items:center;gap:10px;margin:8px 0}
.sliders input{flex:1}
`, `
<h1>HEX・RGB・HSL変換ツール</h1>
<p>どれか1つを変更すると、他の形式も自動で変換されます。</p>
<div class="layout">
  <div>
    <div id="preview"></div>
    <p><input type="color" id="picker" value="#165E83" style="width:100%;height:44px"></p>
  </div>
  <div>
    <div class="field"><label>HEX</label><input id="hex" value="#165E83"></div>
    <div class="field"><label>RGB（0〜255）</label><input id="rgb" value="rgb(22, 94, 131)"></div>
    <div class="field"><label>HSL（色相0〜360、彩度・明度0〜100%）</label><input id="hsl" value="hsl(201, 71%, 30%)"></div>
    <div class="sliders">
      <label>R <input type="range" id="r" min="0" max="255" value="22"><span id="rv">22</span></label>
      <label>G <input type="range" id="g" min="0" max="255" value="94"><span id="gv">94</span></label>
      <label>B <input type="range" id="b" min="0" max="255" value="131"><span id="bv">131</span></label>
    </div>
    <p id="msg"></p>
  </div>
</div>
`, `
var els={};
['preview','picker','hex','rgb','hsl','r','g','b','rv','gv','bv','msg'].forEach(function(id){els[id]=document.getElementById(id);});
function pad(v){var t=v.toString(16);return t.length<2?'0'+t:t;}
function rgbToHex(r,g,b){return ('#'+pad(r)+pad(g)+pad(b)).toUpperCase();}
function rgbToHsl(r,g,b){
  r/=255;g/=255;b/=255;
  var max=Math.max(r,g,b),min=Math.min(r,g,b),h=0,s=0,l=(max+min)/2;
  if(max!==min){
    var d=max-min;
    s=l>0.5?d/(2-max-min):d/(max+min);
    if(max===r){h=(g-b)/d+(g<b?6:0);}
    else if(max===g){h=(b-r)/d+2;}
    else{h=(r-g)/d+4;}
    h*=60;
  }
  return{h:Math.round(h),s:Math.round(s*100),l:Math.round(l*100)};
}
function hslToRgb(h,s,l){
  h=((h%360)+360)%360;s/=100;l/=100;
  var c=(1-Math.abs(2*l-1))*s;
  var x=c*(1-Math.abs((h/60)%2-1));
  var m=l-c/2,r=0,g=0,b=0;
  if(h<60){r=c;g=x;}
  else if(h<120){r=x;g=c;}
  else if(h<180){g=c;b=x;}
  else if(h<240){g=x;b=c;}
  else if(h<300){r=x;b=c;}
  else{r=c;b=x;}
  return{r:Math.round((r+m)*255),g:Math.round((g+m)*255),b:Math.round((b+m)*255)};
}
function show(r,g,b,skip){
  r=Math.max(0,Math.min(255,Math.round(r)));
  g=Math.max(0,Math.min(255,Math.round(g)));
  b=Math.max(0,Math.min(255,Math.round(b)));
  var hex=rgbToHex(r,g,b);
  var hsl=rgbToHsl(r,g,b);
  els.preview.style.background=hex;
  els.picker.value=hex;
  if(skip!=='hex'){els.hex.value=hex;}
  if(skip!=='rgb'){els.rgb.value='rgb('+r+', '+g+', '+b+')';}
  if(skip!=='hsl'){els.hsl.value='hsl('+hsl.h+', '+hsl.s+'%, '+hsl.l+'%)';}
  els.r.value=r;els.g.value=g;els.b.value=b;
  els.rv.textContent=r;els.gv.textContent=g;els.bv.textContent=b;
  els.msg.textContent='';
}
els.picker.addEventListener('input',function(){
  var v=els.picker.value;
  show(parseInt(v.slice(1,3),16),parseInt(v.slice(3,5),16),parseInt(v.slice(5,7),16));
});
els.hex.addEventListener('change',function(){
  var v=els.hex.value.trim();
  if(v.charAt(0)!=='#'){v='#'+v;}
  if(/^#[0-9A-Fa-f]{6}$/.test(v)){
    show(parseInt(v.slice(1,3),16),parseInt(v.slice(3,5),16),parseInt(v.slice(5,7),16));
  }else{els.msg.textContent='HEXは #165E83 のような6桁で入力してください';}
});
els.rgb.addEventListener('change',function(){
  var m=els.rgb.value.match(/([0-9]+)[^0-9]+([0-9]+)[^0-9]+([0-9]+)/);
  if(m){show(+m[1],+m[2],+m[3]);}
  else{els.msg.textContent='RGBは rgb(22, 94, 131) の形式で入力してください';}
});
els.hsl.addEventListener('change',function(){
  var m=els.hsl.value.match(/([0-9.]+)[^0-9.]+([0-9.]+)[^0-9.]+([0-9.]+)/);
  if(m){var c=hslToRgb(+m[1],+m[2],+m[3]);show(c.r,c.g,c.b);}
  else{els.msg.textContent='HSLは hsl(201, 71%, 30%) の形式で入力してください';}
});
['r','g','b'].forEach(function(id){
  els[id].addEventListener('input',function(){show(+els.r.value,+els.g.value,+els.b.value);});
});
show(22,94,131);
`);

S(CALC, 'コントラスト比チェック', `
.controls{display:grid;grid-template-columns:1fr auto 1fr;gap:14px;align-items:end}
@media(max-width:700px){.controls{grid-template-columns:1fr}}
.controls input[type=color]{width:100%;height:52px}
#sample{margin:20px 0;padding:34px 24px;border-radius:14px;text-align:center}
#sample .big{font-size:32px;font-weight:bold}
#ratio{font-size:44px;font-weight:bold}
.badge{display:inline-block;padding:6px 14px;border-radius:999px;margin:4px;font-weight:bold}
.ok{background:#dff5e3;color:#116b2c}
.ng{background:#fde3e3;color:#9b1c1c}
`, `
<h1>コントラスト比チェック</h1>
<p>文字色と背景色の組み合わせが読みやすいか、WCAGの基準で判定します。</p>
<div class="controls">
  <label>文字色<br><input type="color" id="fg" value="#223A70"><br><span id="fgHex"></span></label>
  <button id="swap">⇄ 入れ替え</button>
  <label>背景色<br><input type="color" id="bg" value="#F8F4E6"><br><span id="bgHex"></span></label>
</div>
<div id="sample">
  <div class="big">読みやすい文字の見本</div>
  <p>通常サイズの本文です。色の組み合わせで読みやすさが変わります。</p>
</div>
<p>コントラスト比：<span id="ratio"></span></p>
<p id="badges"></p>
<p>目安：通常文字は4.5以上（AA）、大きな文字は3以上（AA）、より厳しいAAAは通常7以上です。</p>
`, `
var fg=document.getElementById('fg');
var bg=document.getElementById('bg');
function luminance(hex){
  var vals=[1,3,5].map(function(i){
    var v=parseInt(hex.slice(i,i+2),16)/255;
    return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);
  });
  return 0.2126*vals[0]+0.7152*vals[1]+0.0722*vals[2];
}
function badge(label,ok){
  return '<span class="badge '+(ok?'ok':'ng')+'">'+label+'：'+(ok?'合格':'不合格')+'</span>';
}
function render(){
  var f=fg.value.toUpperCase(),b=bg.value.toUpperCase();
  document.getElementById('fgHex').textContent=f;
  document.getElementById('bgHex').textContent=b;
  var sample=document.getElementById('sample');
  sample.style.color=f;
  sample.style.background=b;
  var l1=luminance(f),l2=luminance(b);
  var ratio=(Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05);
  document.getElementById('ratio').textContent=ratio.toFixed(2)+' : 1';
  document.getElementById('badges').innerHTML=
    badge('AA 通常文字',ratio>=4.5)+
    badge('AA 大きな文字',ratio>=3)+
    badge('AAA 通常文字',ratio>=7)+
    badge('AAA 大きな文字',ratio>=4.5);
}
fg.addEventListener('input',render);
bg.addEventListener('input',render);
document.getElementById('swap').onclick=function(){
  var t=fg.value;fg.value=bg.value;bg.value=t;render();
};
render();
`);

S(CANVAS, '季節の色パレット', `
.tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px}
.tabs button{padding:10px 22px;font-size:16px}
.tabs button.active{background:#223A70;color:#fff}
.strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px}
.swatch{border:1px solid #ddd;border-radius:12px;overflow:hidden;cursor:pointer;background:#fff}
.chip{height:120px}
.meta{padding:10px;font-size:14px;line-height:1.6}
#desc{font-size:16px}
`, `
<h1>季節の色パレット</h1>
<p>春・夏・秋・冬の配色見本です。色をクリックするとコードをコピーします。</p>
<div class="tabs" id="tabs"></div>
<p id="desc"></p>
<div class="strip" id="strip"></div>
<p id="msg"></p>
`, `
var SEASONS=[
  {key:'春',desc:'桜や若草など、やわらかく明るい色の組み合わせです。',colors:[['桜色','#FDEFF2'],['桃色','#EF8FA2'],['若草色','#C3D825'],['菜の花色','#FFEC47'],['藤色','#B5BCE0']]},
  {key:'夏',desc:'空・海・深緑など、鮮やかで涼しげな色の組み合わせです。',colors:[['空色','#A0D8EF'],['浅葱色','#00A3AF'],['瑠璃色','#1E50A2'],['常盤色','#007B43'],['山吹色','#F8B500']]},
  {key:'秋',desc:'紅葉や実りなど、あたたかく深みのある色の組み合わせです。',colors:[['柿色','#ED6D3D'],['茜色','#B7282E'],['黄金','#E6B422'],['栗色','#8A4B2A'],['苔色','#69821B']]},
  {key:'冬',desc:'雪・夜空・常緑樹など、静かで引き締まった色の組み合わせです。',colors:[['生成り色','#FBFAF5'],['銀鼠','#91989F'],['鉄紺','#17184B'],['常盤色','#007B43'],['臙脂','#9B003F']]}
];
var tabs=document.getElementById('tabs');
var strip=document.getElementById('strip');
var msg=document.getElementById('msg');
function show(index){
  var s=SEASONS[index];
  document.getElementById('desc').textContent=s.desc;
  var btns=tabs.children;
  for(var i=0;i<btns.length;i++){btns[i].classList.toggle('active',i===index);}
  strip.innerHTML='';
  s.colors.forEach(function(c){
    var d=document.createElement('div');
    d.className='swatch';
    d.innerHTML='<div class="chip" style="background:'+c[1]+'"></div><div class="meta"><b>'+c[0]+'</b><br>'+c[1]+'</div>';
    d.onclick=function(){
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(c[1]);}
      msg.textContent=c[0]+' '+c[1]+' をコピーしました';
    };
    strip.appendChild(d);
  });
}
SEASONS.forEach(function(s,i){
  var b=document.createElement('button');
  b.textContent=s.key;
  b.onclick=function(){show(i);};
  tabs.appendChild(b);
});
show(0);
`);

S(CANVAS, '和色グラデーション見本', `
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px}
.item{border:1px solid #ddd;border-radius:12px;overflow:hidden;cursor:pointer;background:#fff}
.bar{height:96px}
.meta{padding:10px 12px;font-size:13px;line-height:1.6}
.css{font-family:monospace;font-size:11px;color:#555;word-break:break-all}
`, `
<h1>和色グラデーション見本</h1>
<p>日本の伝統色同士を組み合わせたグラデーションです。クリックでCSSをコピーします。</p>
<p id="msg"></p>
<div class="grid" id="grid"></div>
`, `
var PAIRS=[
  ['桜色','#FDEFF2','桃色','#EF8FA2'],
  ['桃色','#EF8FA2','臙脂','#9B003F'],
  ['朱色','#EE401E','山吹色','#F8B500'],
  ['茜色','#B7282E','柿色','#ED6D3D'],
  ['藤色','#B5BCE0','紫','#884898'],
  ['菫色','#7058A3','鉄紺','#17184B'],
  ['空色','#A0D8EF','瑠璃色','#1E50A2'],
  ['浅葱色','#00A3AF','藍色','#165E83'],
  ['水色','#BCE2E8','翡翠色','#38B48B'],
  ['若草色','#C3D825','常盤色','#007B43'],
  ['萌黄色','#AACF53','苔色','#69821B'],
  ['菜の花色','#FFEC47','蜜柑色','#F08300'],
  ['黄金','#E6B422','栗色','#8A4B2A'],
  ['飴色','#DEB068','茶色','#8F5A3C'],
  ['象牙色','#F8F4E6','銀鼠','#91989F'],
  ['銀鼠','#91989F','墨色','#595857'],
  ['群青色','#4C6CB3','桔梗色','#5654A2'],
  ['珊瑚色','#F5B1AA','紅梅色','#E3879E'],
  ['抹茶色','#B2C248','利休茶','#A59564'],
  ['紺色','#223A70','浅葱色','#00A3AF']
];
var grid=document.getElementById('grid');
var msg=document.getElementById('msg');
PAIRS.forEach(function(p){
  var css='background: linear-gradient(90deg, '+p[1]+', '+p[3]+');';
  var d=document.createElement('div');
  d.className='item';
  d.innerHTML='<div class="bar" style="background:linear-gradient(90deg,'+p[1]+','+p[3]+')"></div>'+
    '<div class="meta"><b>'+p[0]+'</b> '+p[1]+' → <b>'+p[2]+'</b> '+p[3]+'<br><span class="css">'+css+'</span></div>';
  d.onclick=function(){
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(css);}
    msg.textContent='CSSをコピーしました：'+css;
  };
  grid.appendChild(d);
});
`);

S(GAME, '色の名前当てクイズ', `
#swatch{height:190px;border-radius:16px;border:1px solid #ddd;margin:16px 0}
.choices{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.choices button{padding:16px;font-size:18px}
.choices button.correct{background:#dff5e3;border-color:#2e9e52}
.choices button.wrong{background:#fde3e3;border-color:#d64545}
#result{font-size:18px;min-height:28px}
`, `
<h1>色の名前当てクイズ</h1>
<p>表示された色の伝統色名を選んでください。全10問。</p>
<p>第 <span id="qnum">1</span> 問　スコア：<span id="score">0</span> 点</p>
<div id="swatch"></div>
<div class="choices" id="choices"></div>
<p id="result"></p>
<button id="next" style="display:none">次の問題へ</button>
<button id="restart" style="display:none">もう一度遊ぶ</button>
`, `
var DATA='桜色|さくらいろ|#FDEFF2;桃色|ももいろ|#EF8FA2;紅梅色|こうばいいろ|#E3879E;薄紅|うすべに|#F0908D;珊瑚色|さんごいろ|#F5B1AA;朱色|しゅいろ|#EE401E;緋色|ひいろ|#D3381C;茜色|あかねいろ|#B7282E;紅色|べにいろ|#D7003A;蘇芳|すおう|#9E3D3F;臙脂|えんじ|#9B003F;紫|むらさき|#884898;藤色|ふじいろ|#B5BCE0;菫色|すみれいろ|#7058A3;桔梗色|ききょういろ|#5654A2;群青色|ぐんじょういろ|#4C6CB3;瑠璃色|るりいろ|#1E50A2;紺色|こんいろ|#223A70;藍色|あいいろ|#165E83;浅葱色|あさぎいろ|#00A3AF;水色|みずいろ|#BCE2E8;空色|そらいろ|#A0D8EF;翡翠色|ひすいいろ|#38B48B;常盤色|ときわいろ|#007B43;萌黄色|もえぎいろ|#AACF53;若草色|わかくさいろ|#C3D825;黄緑|きみどり|#B8D200;山吹色|やまぶきいろ|#F8B500;黄金|こがね|#E6B422;菜の花色|なのはないろ|#FFEC47;蜜柑色|みかんいろ|#F08300;橙色|だいだいいろ|#EE7800;柿色|かきいろ|#ED6D3D;茶色|ちゃいろ|#8F5A3C;栗色|くりいろ|#8A4B2A;胡桃色|くるみいろ|#A86F4C;象牙色|ぞうげいろ|#F8F4E6;生成り色|きなりいろ|#FBFAF5;銀鼠|ぎんねず|#91989F;鼠色|ねずみいろ|#949495;墨色|すみいろ|#595857;黒|くろ|#2B2B2B;鉄紺|てつこん|#17184B;若竹色|わかたけいろ|#68BE8D;苔色|こけいろ|#69821B;抹茶色|まっちゃいろ|#B2C248;利休茶|りきゅうちゃ|#A59564;飴色|あめいろ|#DEB068';
var colors=DATA.split(';').map(function(r){var p=r.split('|');return{name:p[0],kana:p[1],hex:p[2]};});
var qnum=0,score=0,answer=null,answered=false;
var swatch=document.getElementById('swatch');
var choices=document.getElementById('choices');
var result=document.getElementById('result');
var nextBtn=document.getElementById('next');
var restartBtn=document.getElementById('restart');
function shuffle(a){
  for(var i=a.length-1;i>0;i--){
    var j=Math.floor(Math.random()*(i+1));
    var t=a[i];a[i]=a[j];a[j]=t;
  }
  return a;
}
function newQuestion(){
  qnum++;
  answered=false;
  document.getElementById('qnum').textContent=Math.min(qnum,10);
  document.getElementById('score').textContent=score;
  result.textContent='';
  nextBtn.style.display='none';
  restartBtn.style.display='none';
  var pool=shuffle(colors.slice());
  answer=pool[0];
  var options=shuffle(pool.slice(0,4));
  swatch.style.background=answer.hex;
  choices.innerHTML='';
  options.forEach(function(c){
    var b=document.createElement('button');
    b.textContent=c.name;
    b.onclick=function(){
      if(answered){return;}
      answered=true;
      var btns=choices.children;
      for(var i=0;i<btns.length;i++){
        if(btns[i].textContent===answer.name){btns[i].classList.add('correct');}
      }
      if(c.name===answer.name){
        score+=10;
        result.textContent='正解！ '+answer.name+'（'+answer.kana+'） '+answer.hex;
      }else{
        b.classList.add('wrong');
        result.textContent='残念。正解は '+answer.name+'（'+answer.kana+'） '+answer.hex+' です。';
      }
      document.getElementById('score').textContent=score;
      if(qnum>=10){
        result.textContent+='　ゲーム終了！ スコアは '+score+' 点でした。';
        restartBtn.style.display='';
      }else{
        nextBtn.style.display='';
      }
    };
    choices.appendChild(b);
  });
}
nextBtn.onclick=newQuestion;
restartBtn.onclick=function(){qnum=0;score=0;newQuestion();};
newQuestion();
`);

S(CANVAS, 'ランダム配色ジェネレーター', `
.palette{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin:16px 0}
.col{height:300px;border-radius:14px;position:relative;cursor:pointer;border:1px solid rgba(0,0,0,.08)}
.col .hex{position:absolute;left:0;right:0;bottom:44px;text-align:center;font-family:monospace;font-weight:bold}
.col .lock{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);padding:5px 12px;font-size:13px}
.col.locked{outline:3px solid #222}
@media(max-width:700px){.palette{grid-template-columns:repeat(5,1fr)}.col{height:220px}.col .hex{font-size:11px}}
`, `
<h1>ランダム配色ジェネレーター</h1>
<p>スペースキーを押す（またはボタン）たびに新しい配色を作ります。気に入った色は「固定」すると残ります。色をクリックでコピー。</p>
<button id="gen">新しい配色を作る（スペースキー）</button>
<span id="msg"></span>
<div class="palette" id="palette"></div>
`, `
var state=[];
for(var i=0;i<5;i++){state.push({hex:'#888888',locked:false});}
var palette=document.getElementById('palette');
var msg=document.getElementById('msg');
function randomHex(){
  var h=Math.floor(Math.random()*360);
  var s=45+Math.floor(Math.random()*45);
  var l=35+Math.floor(Math.random()*40);
  return hslToHex(h,s,l);
}
function hslToHex(h,s,l){
  s/=100;l/=100;
  var c=(1-Math.abs(2*l-1))*s;
  var x=c*(1-Math.abs((h/60)%2-1));
  var m=l-c/2,r=0,g=0,b=0;
  if(h<60){r=c;g=x;}
  else if(h<120){r=x;g=c;}
  else if(h<180){g=c;b=x;}
  else if(h<240){g=x;b=c;}
  else if(h<300){r=x;b=c;}
  else{r=c;b=x;}
  function p(v){var t=Math.round((v+m)*255).toString(16);return t.length<2?'0'+t:t;}
  return ('#'+p(r)+p(g)+p(b)).toUpperCase();
}
function textColor(hex){
  var r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);
  return (r*0.299+g*0.587+b*0.114)>150?'#222':'#fff';
}
function render(){
  palette.innerHTML='';
  state.forEach(function(c,index){
    var d=document.createElement('div');
    d.className='col'+(c.locked?' locked':'');
    d.style.background=c.hex;
    d.innerHTML='<div class="hex" style="color:'+textColor(c.hex)+'">'+c.hex+'</div>';
    var btn=document.createElement('button');
    btn.className='lock';
    btn.textContent=c.locked?'固定中':'固定する';
    btn.onclick=function(ev){
      ev.stopPropagation();
      state[index].locked=!state[index].locked;
      render();
    };
    d.appendChild(btn);
    d.onclick=function(){
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(c.hex);}
      msg.textContent=c.hex+' をコピーしました';
    };
    palette.appendChild(d);
  });
}
function generate(){
  state.forEach(function(c){
    if(!c.locked){c.hex=randomHex();}
  });
  render();
}
document.getElementById('gen').onclick=generate;
document.addEventListener('keydown',function(ev){
  if(ev.code==='Space'||ev.key===' '){
    ev.preventDefault();
    generate();
  }
});
generate();
`);

S(CANVAS, '色見本カード', `
.controls{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:18px}
#sel{padding:9px;font-size:15px}
#picker{width:64px;height:42px;padding:2px}
.card-print{max-width:560px;margin:0 auto;border:2px solid #333;border-radius:16px;overflow:hidden;background:#fff}
#big{height:300px}
.info{padding:22px 26px}
.info h2{font-size:34px;margin:0 0 4px}
.info table{width:100%;border-collapse:collapse;margin-top:14px}
.info td{padding:8px;border-bottom:1px solid #eee}
.info td:first-child{color:#666;width:100px}
@media print{
  .controls,h1,.noprint{display:none}
  body{background:#fff}
  .card-print{border:1px solid #999;box-shadow:none}
}
`, `
<h1>色見本カード</h1>
<p class="noprint">伝統色から選ぶか、自由な色を指定して、大きな見本カードを作ります。印刷にも対応しています。</p>
<div class="controls">
  <select id="sel"></select>
  <input type="color" id="picker" value="#165E83">
  <button id="printBtn">印刷する</button>
</div>
<div class="card-print">
  <div id="big"></div>
  <div class="info">
    <h2 id="name"></h2>
    <div id="kana"></div>
    <table>
      <tr><td>HEX</td><td id="hex"></td></tr>
      <tr><td>RGB</td><td id="rgb"></td></tr>
      <tr><td>HSL</td><td id="hsl"></td></tr>
      <tr><td>CSS</td><td id="css"></td></tr>
    </table>
  </div>
</div>
`, `
var DATA='桜色|さくらいろ|#FDEFF2;桃色|ももいろ|#EF8FA2;紅梅色|こうばいいろ|#E3879E;薄紅|うすべに|#F0908D;珊瑚色|さんごいろ|#F5B1AA;朱色|しゅいろ|#EE401E;緋色|ひいろ|#D3381C;茜色|あかねいろ|#B7282E;紅色|べにいろ|#D7003A;蘇芳|すおう|#9E3D3F;臙脂|えんじ|#9B003F;紫|むらさき|#884898;藤色|ふじいろ|#B5BCE0;菫色|すみれいろ|#7058A3;桔梗色|ききょういろ|#5654A2;群青色|ぐんじょういろ|#4C6CB3;瑠璃色|るりいろ|#1E50A2;紺色|こんいろ|#223A70;藍色|あいいろ|#165E83;浅葱色|あさぎいろ|#00A3AF;水色|みずいろ|#BCE2E8;空色|そらいろ|#A0D8EF;翡翠色|ひすいいろ|#38B48B;常盤色|ときわいろ|#007B43;萌黄色|もえぎいろ|#AACF53;若草色|わかくさいろ|#C3D825;黄緑|きみどり|#B8D200;山吹色|やまぶきいろ|#F8B500;黄金|こがね|#E6B422;菜の花色|なのはないろ|#FFEC47;蜜柑色|みかんいろ|#F08300;橙色|だいだいいろ|#EE7800;柿色|かきいろ|#ED6D3D;茶色|ちゃいろ|#8F5A3C;栗色|くりいろ|#8A4B2A;胡桃色|くるみいろ|#A86F4C;象牙色|ぞうげいろ|#F8F4E6;生成り色|きなりいろ|#FBFAF5;銀鼠|ぎんねず|#91989F;鼠色|ねずみいろ|#949495;墨色|すみいろ|#595857;黒|くろ|#2B2B2B;鉄紺|てつこん|#17184B;若竹色|わかたけいろ|#68BE8D;苔色|こけいろ|#69821B;抹茶色|まっちゃいろ|#B2C248;利休茶|りきゅうちゃ|#A59564;飴色|あめいろ|#DEB068';
var colors=DATA.split(';').map(function(r){var p=r.split('|');return{name:p[0],kana:p[1],hex:p[2]};});
var sel=document.getElementById('sel');
var picker=document.getElementById('picker');
colors.forEach(function(c,i){
  var o=document.createElement('option');
  o.value=i;
  o.textContent=c.name+'（'+c.kana+'） '+c.hex;
  sel.appendChild(o);
});
function show(name,kana,hex){
  hex=hex.toUpperCase();
  var r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);
  var rn=r/255,gn=g/255,bn=b/255;
  var max=Math.max(rn,gn,bn),min=Math.min(rn,gn,bn),h=0,s=0,l=(max+min)/2;
  if(max!==min){
    var d=max-min;
    s=l>0.5?d/(2-max-min):d/(max+min);
    if(max===rn){h=(gn-bn)/d+(gn<bn?6:0);}
    else if(max===gn){h=(bn-rn)/d+2;}
    else{h=(rn-gn)/d+4;}
    h*=60;
  }
  document.getElementById('big').style.background=hex;
  document.getElementById('name').textContent=name;
  document.getElementById('kana').textContent=kana;
  document.getElementById('hex').textContent=hex;
  document.getElementById('rgb').textContent='rgb('+r+', '+g+', '+b+')';
  document.getElementById('hsl').textContent='hsl('+Math.round(h)+', '+Math.round(s*100)+'%, '+Math.round(l*100)+'%)';
  document.getElementById('css').textContent='background: '+hex+';';
  picker.value=hex;
}
sel.addEventListener('change',function(){
  var c=colors[+sel.value];
  show(c.name,c.kana,c.hex);
});
picker.addEventListener('input',function(){
  show('カスタムカラー','',picker.value);
});
document.getElementById('printBtn').onclick=function(){window.print();};
sel.value='18';
show(colors[18].name,colors[18].kana,colors[18].hex);
`);
S(LAYOUT, '会社サイトテンプレート', `
.co-head{background:#12365d;color:#fff;padding:14px 22px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px}
.co-logo{font-size:22px;font-weight:bold;letter-spacing:2px}.co-logo small{display:block;font-size:10px;letter-spacing:4px;opacity:.8}
.co-nav a{color:#fff;text-decoration:none;margin-left:16px;font-size:14px}
.co-hero{background:linear-gradient(120deg,#12365d,#2b7bbb);color:#fff;padding:56px 24px;text-align:center}
.co-hero h1{font-size:34px;margin:0 0 12px}.co-hero p{max-width:640px;margin:0 auto 20px;line-height:1.8}
.co-btn{background:#ffb020;color:#222;border:none;padding:12px 28px;border-radius:24px;font-weight:bold;cursor:pointer}
.co-wrap{max-width:960px;margin:0 auto;padding:28px 18px}
.co-sec{margin-bottom:42px}.co-sec h2{border-left:6px solid #2b7bbb;padding-left:10px;color:#12365d}
.co-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}
.co-card{border:1px solid #d7e3ee;border-radius:12px;padding:20px;background:#fff}
.co-icon{font-size:36px}.co-card h3{margin:10px 0 6px;color:#12365d}.co-card p{color:#555;line-height:1.7;font-size:14px}
.co-table{width:100%;border-collapse:collapse}.co-table th,.co-table td{border:1px solid #d7e3ee;padding:11px;text-align:left;font-size:14px}
.co-table th{background:#eaf2f9;width:28%;color:#12365d}
.co-news{list-style:none;padding:0}.co-news li{padding:12px 4px;border-bottom:1px dashed #bbb;display:flex;gap:14px;font-size:14px}
.co-news time{color:#2b7bbb;font-weight:bold;white-space:nowrap}
.co-cta{background:#eaf2f9;border-radius:14px;padding:28px;text-align:center}
.co-foot{background:#0d2742;color:#cfe0ef;text-align:center;padding:26px;font-size:13px;line-height:2}
`, `
<header class="co-head"><div class="co-logo">あおぞら技研<small>AOZORA GIKEN</small></div>
<nav class="co-nav"><a href="#biz">事業内容</a><a href="#about">会社概要</a><a href="#news">お知らせ</a><a href="#contact">お問い合わせ</a></nav></header>
<section class="co-hero"><h1>現場の「困った」を、仕組みで解決する。</h1>
<p>あおぞら技研は、中小企業の業務改善とシステム導入を支援する会社です。まずは現状を一緒に整理することから始めます。</p>
<button class="co-btn" onclick="document.getElementById('contact').scrollIntoView({behavior:'smooth'})">無料相談はこちら</button></section>
<main class="co-wrap">
<section class="co-sec" id="biz"><h2>事業内容</h2><div class="co-grid">
<div class="co-card"><div class="co-icon">🗂️</div><h3>業務整理コンサルティング</h3><p>紙と表計算に散らばった業務を棚卸しし、無駄な転記や二重入力を減らす手順を設計します。</p></div>
<div class="co-card"><div class="co-icon">💻</div><h3>社内システム開発</h3><p>受発注・在庫・勤怠など、現場の言葉で使える小さなシステムを短期間で構築します。</p></div>
<div class="co-card"><div class="co-icon">🎓</div><h3>研修・定着支援</h3><p>導入して終わりにせず、操作研修とマニュアル整備で、担当者が変わっても回る状態を作ります。</p></div>
</div></section>
<section class="co-sec" id="about"><h2>会社概要</h2><table class="co-table">
<tr><th>会社名</th><td>株式会社あおぞら技研</td></tr>
<tr><th>設立</th><td>2012年4月</td></tr>
<tr><th>所在地</th><td>〒000-0000 青空県みどり市中央1-2-3 あおぞらビル4F</td></tr>
<tr><th>代表者</th><td>代表取締役 青山 空太</td></tr>
<tr><th>従業員数</th><td>28名</td></tr>
<tr><th>事業内容</th><td>業務改善支援、社内システム開発、研修事業</td></tr>
</table></section>
<section class="co-sec" id="news"><h2>お知らせ</h2><ul class="co-news">
<li><time>2026.12.01</time><span>年末年始の営業について（12月29日〜1月3日は休業いたします）</span></li>
<li><time>2026.11.18</time><span>業務整理セミナーをオンラインで開催しました</span></li>
<li><time>2026.10.05</time><span>新しい支援事例「在庫管理の見直し」を公開しました</span></li>
<li><time>2026.09.12</time><span>採用情報を更新しました</span></li>
</ul></section>
<section class="co-sec co-cta" id="contact"><h2 style="border:none;padding:0">お問い合わせ</h2>
<p>「何から手をつければよいか分からない」という段階でも大丈夫です。お気軽にご相談ください。</p>
<p><strong>☎ 000-000-0000</strong>（平日 9:00〜18:00）</p>
<button class="co-btn" onclick="alert('お問い合わせフォームへ移動します（見本）')">フォームから相談する</button></section>
</main>
<footer class="co-foot">株式会社あおぞら技研<br>プライバシーポリシー ｜ 採用情報 ｜ アクセス<br>© Aozora Giken Co., Ltd.</footer>
`, ``);

S(LAYOUT, '飲食店テンプレート', `
.rs-head{background:#3b2314;color:#f7e8d5;padding:16px 22px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap}
.rs-logo{font-size:24px;font-weight:bold}.rs-nav a{color:#f7e8d5;text-decoration:none;margin-left:14px;font-size:14px}
.rs-hero{background:linear-gradient(160deg,#7a3b16,#c46a24);color:#fff;text-align:center;padding:54px 20px}
.rs-hero .big{font-size:64px}.rs-hero h1{margin:8px 0;font-size:32px}.rs-hero p{line-height:1.8}
.rs-wrap{max-width:880px;margin:0 auto;padding:26px 18px}
.rs-sec{margin-bottom:40px}.rs-sec h2{text-align:center;color:#7a3b16}.rs-sec h2::after{content:"";display:block;width:56px;height:3px;background:#c46a24;margin:8px auto 0}
.rs-menu{display:grid;grid-template-columns:1fr 1fr;gap:8px 36px}
@media(max-width:640px){.rs-menu{grid-template-columns:1fr}}
.rs-item{display:flex;justify-content:space-between;gap:12px;padding:11px 2px;border-bottom:1px dotted #c9a87c;font-size:15px}
.rs-item small{display:block;color:#888;font-size:12px;margin-top:3px}.rs-price{font-weight:bold;color:#7a3b16;white-space:nowrap}
.rs-tabs{text-align:center;margin-bottom:14px}.rs-tabs button{margin:0 4px;padding:8px 18px;border-radius:18px;border:1px solid #c46a24;background:#fff;color:#7a3b16;cursor:pointer}
.rs-tabs button.on{background:#c46a24;color:#fff}
.rs-info{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:16px}
.rs-box{background:#fdf6ec;border:1px solid #ecd9bd;border-radius:12px;padding:18px;line-height:1.9;font-size:14px}
.rs-map{background:linear-gradient(45deg,#dfeccf 25%,#eef6e2 25%,#eef6e2 50%,#dfeccf 50%,#dfeccf 75%,#eef6e2 75%);background-size:36px 36px;border-radius:12px;height:180px;display:flex;align-items:center;justify-content:center;font-size:18px;color:#4a6b2f}
.rs-foot{background:#3b2314;color:#e8d5bd;text-align:center;padding:24px;font-size:13px}
`, `
<header class="rs-head"><div class="rs-logo">🍜 麺処 ひなた</div>
<nav class="rs-nav"><a href="#menu">メニュー</a><a href="#info">店舗情報</a><a href="#access">アクセス</a></nav></header>
<section class="rs-hero"><div class="big">🍜</div><h1>一杯に、まごころを。</h1>
<p>国産小麦の自家製麺と、毎日仕込む澄んだスープ。<br>駅から徒歩3分、昼も夜もほっとできる一杯をお届けします。</p></section>
<main class="rs-wrap">
<section class="rs-sec" id="menu"><h2>メニュー</h2>
<div class="rs-tabs"><button class="on" onclick="rsTab(this,'rs-men')">麺類</button><button onclick="rsTab(this,'rs-side')">一品・ご飯</button></div>
<div class="rs-menu" id="rs-men">
<div class="rs-item"><span>ひなた醤油らーめん<small>看板メニュー。鶏と魚介の合わせスープ</small></span><span class="rs-price">880円</span></div>
<div class="rs-item"><span>味噌らーめん<small>北海道味噌に香味野菜を合わせました</small></span><span class="rs-price">950円</span></div>
<div class="rs-item"><span>塩らーめん<small>柚子の香りがほのかに広がります</small></span><span class="rs-price">900円</span></div>
<div class="rs-item"><span>辛みそらーめん<small>辛さは1〜3段階から選べます</small></span><span class="rs-price">1,000円</span></div>
<div class="rs-item"><span>つけ麺<small>太麺と濃厚魚介スープ</small></span><span class="rs-price">980円</span></div>
<div class="rs-item"><span>お子様らーめん<small>小学生以下・ジュース付き</small></span><span class="rs-price">480円</span></div>
</div>
<div class="rs-menu" id="rs-side" style="display:none">
<div class="rs-item"><span>手作り餃子（6個）<small>皮から手作り、野菜たっぷり</small></span><span class="rs-price">420円</span></div>
<div class="rs-item"><span>唐揚げ（4個）<small>生姜醤油の下味</small></span><span class="rs-price">480円</span></div>
<div class="rs-item"><span>チャーシュー丼<small>炙りチャーシューと温泉卵</small></span><span class="rs-price">550円</span></div>
<div class="rs-item"><span>白ごはん<small>地元農家のお米</small></span><span class="rs-price">180円</span></div>
</div>
<p style="text-align:center;color:#888;font-size:13px">※価格はすべて税込みです。麺の大盛りは＋120円。</p></section>
<section class="rs-sec" id="info"><h2>店舗情報</h2><div class="rs-info">
<div class="rs-box"><strong>🕐 営業時間</strong><br>昼 11:00〜15:00（L.O. 14:30）<br>夜 17:30〜22:00（L.O. 21:30）<br>定休日：火曜日</div>
<div class="rs-box"><strong>🪑 席数・設備</strong><br>カウンター8席／テーブル12席<br>お子様椅子あり・ベビーカー入店可<br>現金／各種キャッシュレス対応</div>
</div></section>
<section class="rs-sec" id="access"><h2>アクセス</h2>
<div class="rs-map">📍 ここに地図が入ります（見本）</div>
<p style="line-height:1.9">〒000-0000 青空県みどり市駅前2-4-6<br>みどり駅 東口から徒歩3分 ／ 駐車場3台（店舗裏）<br>☎ 000-000-0000（ご予約はお電話で）</p></section>
</main>
<footer class="rs-foot">麺処 ひなた ｜ 営業時間 11:00〜15:00・17:30〜22:00 ｜ 火曜定休</footer>
`, `
function rsTab(btn,id){
  var btns=btn.parentNode.querySelectorAll('button');
  for(var i=0;i<btns.length;i++){btns[i].classList.remove('on');}
  btn.classList.add('on');
  document.getElementById('rs-men').style.display=(id==='rs-men')?'grid':'none';
  document.getElementById('rs-side').style.display=(id==='rs-side')?'grid':'none';
}
`);

S(LAYOUT, 'ポートフォリオテンプレート', `
.pf-head{display:flex;justify-content:space-between;align-items:center;padding:16px 24px;background:#111827;color:#fff;flex-wrap:wrap;gap:8px}
.pf-logo{font-weight:bold;letter-spacing:2px}.pf-nav a{color:#d1d5db;text-decoration:none;margin-left:16px;font-size:14px}
.pf-hero{background:linear-gradient(135deg,#111827,#374151);color:#fff;text-align:center;padding:58px 20px}
.pf-avatar{width:110px;height:110px;border-radius:50%;background:linear-gradient(135deg,#f59e0b,#ef4444);margin:0 auto 16px;display:flex;align-items:center;justify-content:center;font-size:52px}
.pf-hero h1{margin:0 0 8px}.pf-hero p{color:#d1d5db;line-height:1.8}
.pf-wrap{max-width:980px;margin:0 auto;padding:28px 18px}
.pf-sec{margin-bottom:44px}.pf-sec h2{color:#111827;border-bottom:3px solid #f59e0b;display:inline-block;padding-bottom:4px}
.pf-works{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:18px}
.pf-work{border-radius:14px;overflow:hidden;border:1px solid #e5e7eb;background:#fff}
.pf-thumb{height:160px;display:flex;align-items:center;justify-content:center;font-size:60px;color:#fff}
.pf-work .in{padding:16px}.pf-work h3{margin:0 0 6px}.pf-work p{color:#6b7280;font-size:14px;line-height:1.7;margin:0}
.pf-tag{display:inline-block;background:#fef3c7;color:#92400e;border-radius:12px;padding:2px 10px;font-size:12px;margin:8px 4px 0 0}
.pf-skill{margin-bottom:16px}.pf-skill .lab{display:flex;justify-content:space-between;font-size:14px;margin-bottom:5px}
.pf-bar{height:12px;background:#e5e7eb;border-radius:6px;overflow:hidden}.pf-fill{height:100%;background:linear-gradient(90deg,#f59e0b,#ef4444);border-radius:6px}
.pf-about{line-height:1.9;color:#374151}
.pf-contact{background:#111827;color:#fff;border-radius:14px;padding:30px;text-align:center}
.pf-contact button{background:#f59e0b;border:none;padding:12px 30px;border-radius:24px;font-weight:bold;cursor:pointer}
.pf-foot{text-align:center;color:#9ca3af;padding:22px;font-size:13px}
`, `
<header class="pf-head"><div class="pf-logo">YUKI TANAKA</div>
<nav class="pf-nav"><a href="#works">作品</a><a href="#about">自己紹介</a><a href="#skills">スキル</a><a href="#contact">連絡先</a></nav></header>
<section class="pf-hero"><div class="pf-avatar">🎨</div><h1>田中 ゆき</h1>
<p>Webデザイナー／イラストレーター<br>「伝わる・使いやすい」を大切に、Webサイトと紙もののデザインをしています。</p></section>
<main class="pf-wrap">
<section class="pf-sec" id="works"><h2>作品</h2><div class="pf-works">
<div class="pf-work"><div class="pf-thumb" style="background:linear-gradient(135deg,#38bdf8,#2563eb)">🌊</div><div class="in"><h3>海辺のカフェ サイト</h3><p>予約導線を整理し、スマホからの予約数が増えた店舗サイトのリニューアル。</p><span class="pf-tag">Webデザイン</span><span class="pf-tag">HTML/CSS</span></div></div>
<div class="pf-work"><div class="pf-thumb" style="background:linear-gradient(135deg,#a78bfa,#7c3aed)">🎵</div><div class="in"><h3>音楽教室 パンフレット</h3><p>子ども向け教室の明るい雰囲気を伝える三つ折りパンフレットとロゴ。</p><span class="pf-tag">印刷物</span><span class="pf-tag">ロゴ</span></div></div>
<div class="pf-work"><div class="pf-thumb" style="background:linear-gradient(135deg,#34d399,#059669)">🌿</div><div class="in"><h3>植物図鑑アプリ UI</h3><p>散歩中に片手で検索できるよう、大きなボタンと写真中心の画面に設計。</p><span class="pf-tag">UIデザイン</span><span class="pf-tag">イラスト</span></div></div>
<div class="pf-work"><div class="pf-thumb" style="background:linear-gradient(135deg,#fbbf24,#f97316)">🍞</div><div class="in"><h3>パン屋さんの包装紙</h3><p>季節ごとに柄を変えられる、繰り返しパターンの包装紙デザイン。</p><span class="pf-tag">パターン</span><span class="pf-tag">イラスト</span></div></div>
<div class="pf-work"><div class="pf-thumb" style="background:linear-gradient(135deg,#f472b6,#db2777)">📚</div><div class="in"><h3>絵本「ほしのたび」</h3><p>自主制作の絵本。全24ページの作画と装丁を担当しました。</p><span class="pf-tag">絵本</span><span class="pf-tag">装丁</span></div></div>
<div class="pf-work"><div class="pf-thumb" style="background:linear-gradient(135deg,#94a3b8,#475569)">🏢</div><div class="in"><h3>工務店 会社案内</h3><p>施工事例を大きく見せる構成で、問い合わせにつながる会社案内に。</p><span class="pf-tag">Webデザイン</span><span class="pf-tag">写真選定</span></div></div>
</div></section>
<section class="pf-sec" id="about"><h2>自己紹介</h2>
<p class="pf-about">デザイン事務所で6年、Webと印刷物の両方を担当したのち独立しました。得意なのは、小さなお店や教室など「想いはあるけれど伝え方が分からない」方のお手伝いです。ヒアリングで言葉を引き出し、色とレイアウトで形にします。趣味は水彩スケッチと、週末のパン屋めぐり。</p></section>
<section class="pf-sec" id="skills"><h2>スキル</h2>
<div class="pf-skill"><div class="lab"><span>Webデザイン（HTML / CSS）</span><span>90%</span></div><div class="pf-bar"><div class="pf-fill" style="width:90%"></div></div></div>
<div class="pf-skill"><div class="lab"><span>イラスト・水彩</span><span>85%</span></div><div class="pf-bar"><div class="pf-fill" style="width:85%"></div></div></div>
<div class="pf-skill"><div class="lab"><span>印刷物・DTP</span><span>75%</span></div><div class="pf-bar"><div class="pf-fill" style="width:75%"></div></div></div>
<div class="pf-skill"><div class="lab"><span>JavaScript</span><span>60%</span></div><div class="pf-bar"><div class="pf-fill" style="width:60%"></div></div></div>
</section>
<section class="pf-sec pf-contact" id="contact"><h2 style="color:#fff;border:none">お仕事のご相談</h2>
<p>サイト制作・イラストのご依頼を受け付けています。<br>まずはお気軽にメッセージください。</p>
<button onclick="alert('メールフォームへ移動します（見本）')">✉️ メッセージを送る</button></section>
</main>
<footer class="pf-foot">© Yuki Tanaka — Portfolio</footer>
`, ``);

S(LAYOUT, 'ランディングページテンプレート', `
.lp-top{background:#fff3e0;text-align:center;padding:10px;font-weight:bold;color:#b45309;font-size:14px}
.lp-hero{background:linear-gradient(135deg,#f97316,#dc2626);color:#fff;text-align:center;padding:60px 20px}
.lp-hero .sub{display:inline-block;background:rgba(255,255,255,.22);padding:5px 16px;border-radius:16px;font-size:13px}
.lp-hero h1{font-size:36px;line-height:1.45;margin:16px 0 12px}
.lp-hero p{line-height:1.9;max-width:620px;margin:0 auto 24px}
.lp-cta{background:#fff;color:#dc2626;border:none;font-size:18px;font-weight:bold;padding:16px 42px;border-radius:32px;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.25)}
.lp-note{font-size:12px;opacity:.9;margin-top:10px}
.lp-wrap{max-width:920px;margin:0 auto;padding:30px 18px}
.lp-sec{margin-bottom:46px;text-align:center}.lp-sec h2{color:#7c2d12;font-size:26px}
.lp-pain{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;text-align:left}
.lp-pain div{background:#fff7ed;border:1px solid #fed7aa;border-radius:12px;padding:18px;line-height:1.8;font-size:14px}
.lp-feat{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:16px;text-align:left}
.lp-feat .f{border:2px solid #ffedd5;border-radius:14px;padding:22px;background:#fff}
.lp-feat .no{font-size:13px;font-weight:bold;color:#f97316}.lp-feat .ic{font-size:40px}
.lp-feat h3{margin:8px 0 6px}.lp-feat p{color:#555;line-height:1.8;font-size:14px;margin:0}
.lp-voice{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;text-align:left}
.lp-voice .v{background:#fffbeb;border-radius:14px;padding:20px;line-height:1.8;font-size:14px}
.lp-star{color:#f59e0b;letter-spacing:2px}.lp-who{color:#92400e;font-weight:bold;margin-top:10px;font-size:13px}
.lp-price{background:linear-gradient(135deg,#fff7ed,#ffedd5);border-radius:16px;padding:32px}
.lp-price .amt{font-size:40px;font-weight:bold;color:#dc2626}.lp-price .old{text-decoration:line-through;color:#999}
.lp-foot{background:#431407;color:#fed7aa;text-align:center;padding:24px;font-size:12px;line-height:2}
`, `
<div class="lp-top">🎉 今月末まで 初月半額キャンペーン実施中</div>
<section class="lp-hero"><span class="sub">忙しい人のための家計簿アプリ</span>
<h1>レシートを撮るだけ。<br>家計簿が、勝手につく。</h1>
<p>「かけいぼポケット」は、買い物のレシートを撮影するだけで支出を自動で仕分けるアプリです。手入力ゼロで、月末には家計の見直しポイントまで教えてくれます。</p>
<button class="lp-cta" onclick="document.getElementById('lp-apply').scrollIntoView({behavior:'smooth'})">無料で試してみる</button>
<div class="lp-note">クレジットカード登録不要 ／ 30日間無料</div></section>
<main class="lp-wrap">
<section class="lp-sec"><h2>こんなお悩み、ありませんか？</h2><div class="lp-pain">
<div>😩 家計簿アプリを入れたけれど、入力が面倒で三日坊主になった</div>
<div>🧾 財布にレシートがたまるばかりで、結局いくら使ったか分からない</div>
<div>💸 節約したいのに、どこを削ればよいのか見当がつかない</div>
</div></section>
<section class="lp-sec"><h2>選ばれる3つの理由</h2><div class="lp-feat">
<div class="f"><div class="no">POINT 01</div><div class="ic">📸</div><h3>撮るだけで自動仕分け</h3><p>レシートの店名・金額・品目を読み取り、食費や日用品などに自動で分類します。修正もワンタップ。</p></div>
<div class="f"><div class="no">POINT 02</div><div class="ic">📊</div><h3>月末レポートで見える化</h3><p>カテゴリ別の支出をグラフで表示。先月との差や、増えた項目をひと目で確認できます。</p></div>
<div class="f"><div class="no">POINT 03</div><div class="ic">👨‍👩‍👧</div><h3>家族で共有できる</h3><p>夫婦・家族で家計を共有。誰が何に使ったかが見えるので、話し合いがしやすくなります。</p></div>
</div></section>
<section class="lp-sec"><h2>お客様の声</h2><div class="lp-voice">
<div class="v"><div class="lp-star">★★★★★</div>「入力が続かなかった私でも半年続いています。レシートを撮る習慣がつきました。」<div class="lp-who">30代・会社員 Aさん</div></div>
<div class="v"><div class="lp-star">★★★★★</div>「月末レポートで外食費の多さに気づき、夫婦で見直すきっかけになりました。」<div class="lp-who">40代・共働き夫婦 Bさん</div></div>
<div class="v"><div class="lp-star">★★★★☆</div>「自動仕分けの精度が高く、ほとんど修正いらず。確定申告の経費整理にも使っています。」<div class="lp-who">50代・個人事業主 Cさん</div></div>
</div></section>
<section class="lp-sec lp-price" id="lp-apply"><h2>料金</h2>
<p><span class="old">月額 980円</span> → <span class="amt">初月 490円</span></p>
<p style="line-height:1.9">まずは30日間無料でお試しください。<br>合わなければ、期間内の解約で料金はかかりません。</p>
<button class="lp-cta" onclick="alert('申込フォームへ移動します（見本）')">今すぐ無料で始める</button>
<div class="lp-note" style="color:#92400e">※見本ページのため、実際の申込は行われません。</div></section>
</main>
<footer class="lp-foot">かけいぼポケット運営事務局<br>利用規約 ｜ プライバシーポリシー ｜ 特定商取引法に基づく表記</footer>
`, ``);

S(LAYOUT, 'ブログテンプレート', `
.bl-head{background:#065f46;color:#fff;padding:22px;text-align:center}
.bl-head h1{margin:0;font-size:28px}.bl-head p{margin:6px 0 0;opacity:.85;font-size:14px}
.bl-nav{background:#064e3b;text-align:center;padding:10px}
.bl-nav a{color:#d1fae5;text-decoration:none;margin:0 14px;font-size:14px}
.bl-layout{max-width:1020px;margin:0 auto;padding:26px 18px;display:grid;grid-template-columns:1fr 290px;gap:28px}
@media(max-width:760px){.bl-layout{grid-template-columns:1fr}}
.bl-post{display:flex;gap:16px;padding:20px 0;border-bottom:1px solid #e5e7eb}
.bl-thumb{width:150px;height:110px;border-radius:10px;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:46px;color:#fff}
@media(max-width:560px){.bl-thumb{width:100px;height:90px}}
.bl-post h2{margin:0 0 6px;font-size:19px;color:#064e3b}
.bl-meta{font-size:12px;color:#9ca3af;margin-bottom:6px}
.bl-cat{display:inline-block;background:#d1fae5;color:#065f46;border-radius:10px;padding:1px 9px;font-size:12px;margin-right:8px}
.bl-post p{margin:0;color:#4b5563;font-size:14px;line-height:1.75}
.bl-side h3{background:#065f46;color:#fff;padding:9px 14px;border-radius:8px;font-size:15px;margin:0 0 12px}
.bl-side .box{margin-bottom:28px}
.bl-prof{text-align:center;line-height:1.8;font-size:14px;color:#4b5563}
.bl-prof .face{font-size:54px}
.bl-cats{list-style:none;padding:0;margin:0}.bl-cats li{padding:9px 4px;border-bottom:1px dashed #d1d5db;font-size:14px;display:flex;justify-content:space-between}
.bl-rank{list-style:none;padding:0;margin:0;counter-reset:rk}
.bl-rank li{padding:10px 0;border-bottom:1px dashed #d1d5db;font-size:14px;line-height:1.6}
.bl-rank li::before{counter-increment:rk;content:counter(rk);display:inline-block;background:#f59e0b;color:#fff;width:22px;height:22px;border-radius:50%;text-align:center;line-height:22px;font-weight:bold;margin-right:8px;font-size:13px}
.bl-pager{text-align:center;margin-top:24px}.bl-pager button{margin:0 3px;padding:8px 14px;border:1px solid #a7f3d0;background:#fff;border-radius:8px;cursor:pointer}
.bl-pager button.on{background:#065f46;color:#fff}
.bl-foot{background:#064e3b;color:#a7f3d0;text-align:center;padding:24px;font-size:13px}
`, `
<header class="bl-head"><h1>🌿 みどりの暮らし日記</h1><p>ベランダ菜園と、季節の手仕事の記録</p></header>
<nav class="bl-nav"><a href="#">トップ</a><a href="#">菜園</a><a href="#">料理</a><a href="#">手仕事</a><a href="#">プロフィール</a></nav>
<div class="bl-layout">
<main>
<article class="bl-post"><div class="bl-thumb" style="background:linear-gradient(135deg,#34d399,#059669)">🍅</div><div>
<h2>ミニトマト、今年は脇芽かきをさぼったらどうなった？</h2>
<div class="bl-meta"><span class="bl-cat">菜園</span>2026.12.05 ｜ 💬 12件</div>
<p>忙しくて脇芽かきを2週間放置した結果を正直に報告します。収穫量は意外にも…続きを読む</p></div></article>
<article class="bl-post"><div class="bl-thumb" style="background:linear-gradient(135deg,#fbbf24,#d97706)">🍋</div><div>
<h2>柚子仕事2026：ジャムとポン酢と、皮の冷凍保存</h2>
<div class="bl-meta"><span class="bl-cat">手仕事</span>2026.11.28 ｜ 💬 8件</div>
<p>実家から柚子が3キロ届きました。余すところなく使い切る段取りをまとめました。</p></div></article>
<article class="bl-post"><div class="bl-thumb" style="background:linear-gradient(135deg,#f472b6,#be185d)">🍲</div><div>
<h2>畑の大根で作る、ほったらかし煮物のコツ</h2>
<div class="bl-meta"><span class="bl-cat">料理</span>2026.11.20 ｜ 💬 15件</div>
<p>弱火で置いておくだけ。味がしみて崩れない、下茹でのひと工夫を紹介します。</p></div></article>
<article class="bl-post"><div class="bl-thumb" style="background:linear-gradient(135deg,#60a5fa,#1d4ed8)">❄️</div><div>
<h2>冬越し準備：プランターの置き場所を見直しました</h2>
<div class="bl-meta"><span class="bl-cat">菜園</span>2026.11.12 ｜ 💬 6件</div>
<p>北風が当たる場所から軒下へ。温度計を置いて1週間測った記録つきです。</p></div></article>
<article class="bl-post"><div class="bl-thumb" style="background:linear-gradient(135deg,#a78bfa,#6d28d9)">🧶</div><div>
<h2>余り毛糸で編む、鍋つかみ（編み図つき）</h2>
<div class="bl-meta"><span class="bl-cat">手仕事</span>2026.11.03 ｜ 💬 21件</div>
<p>半端に残った毛糸がちょうど使い切れるサイズ。初心者向けに写真多めで解説します。</p></div></article>
<div class="bl-pager"><button class="on">1</button><button>2</button><button>3</button><button>次へ →</button></div>
</main>
<aside class="bl-side">
<div class="box"><h3>プロフィール</h3><div class="bl-prof"><div class="face">👩‍🌾</div><strong>みどり</strong><br>ベランダと小さな畑で野菜を育てて8年。季節の手仕事が好きな主婦ブロガーです。</div></div>
<div class="box"><h3>カテゴリ</h3><ul class="bl-cats">
<li><span>🍅 菜園</span><span>42件</span></li>
<li><span>🍳 料理</span><span>35件</span></li>
<li><span>🧶 手仕事</span><span>27件</span></li>
<li><span>🏡 暮らし</span><span>18件</span></li>
</ul></div>
<div class="box"><h3>人気記事</h3><ol class="bl-rank">
<li>失敗しないプランター土の再利用方法</li>
<li>梅干しをカビさせない3つの約束</li>
<li>100円ショップの園芸グッズ、正直レビュー</li>
<li>種まきカレンダー（月別まとめ）</li>
<li>収穫した野菜の保存期間一覧</li>
</ol></div>
</aside>
</div>
<footer class="bl-foot">🌿 みどりの暮らし日記 ｜ 記事の無断転載はご遠慮ください</footer>
`, ``);

S(LAYOUT, 'イベント告知テンプレート', `
.ev-hero{background:linear-gradient(140deg,#6d28d9,#db2777);color:#fff;text-align:center;padding:58px 20px}
.ev-hero .tag{display:inline-block;border:2px solid #fff;border-radius:20px;padding:4px 18px;font-size:13px;letter-spacing:2px}
.ev-hero h1{font-size:36px;margin:16px 0 10px;line-height:1.4}
.ev-hero .date{font-size:20px;font-weight:bold;background:rgba(0,0,0,.22);display:inline-block;padding:8px 24px;border-radius:10px}
.ev-wrap{max-width:860px;margin:0 auto;padding:28px 18px}
.ev-sec{margin-bottom:42px}.ev-sec h2{color:#6d28d9;text-align:center}
.ev-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px}
.ev-card{background:#faf5ff;border:1px solid #e9d5ff;border-radius:12px;padding:18px;text-align:center;line-height:1.8;font-size:14px}
.ev-card .ic{font-size:34px}.ev-card strong{display:block;color:#6d28d9;font-size:16px}
.ev-tt{width:100%;border-collapse:collapse}
.ev-tt th,.ev-tt td{border-bottom:1px solid #e9d5ff;padding:13px 10px;text-align:left;font-size:15px}
.ev-tt th{width:150px;color:#db2777;white-space:nowrap}
.ev-tt .who{color:#888;font-size:13px}
.ev-form{background:#fdf2f8;border:2px solid #fbcfe8;border-radius:16px;padding:28px}
.ev-form label{display:block;font-size:14px;font-weight:bold;margin:14px 0 5px;color:#831843}
.ev-form input,.ev-form select{width:100%;padding:11px;border:1px solid #f9a8d4;border-radius:8px;box-sizing:border-box;font-size:15px}
.ev-submit{width:100%;margin-top:22px;background:linear-gradient(90deg,#6d28d9,#db2777);color:#fff;border:none;padding:16px;font-size:17px;font-weight:bold;border-radius:30px;cursor:pointer}
.ev-left{text-align:center;font-weight:bold;color:#db2777}
.ev-foot{background:#2e1065;color:#ddd6fe;text-align:center;padding:24px;font-size:13px;line-height:2}
`, `
<section class="ev-hero"><span class="tag">第5回 みどり市</span>
<h1>🎪 手づくりマルシェ＆<br>ワークショップ大会</h1>
<div class="date">2027年3月14日（日） 10:00〜16:00</div>
<p style="line-height:1.9">作家さんの手づくり品が60ブース集結。作って、食べて、楽しむ一日です。<br>入場無料・雨天決行（屋内会場）</p></section>
<main class="ev-wrap">
<section class="ev-sec"><h2>開催概要</h2><div class="ev-cards">
<div class="ev-card"><div class="ic">📅</div><strong>日時</strong>2027年3月14日（日）<br>10:00〜16:00</div>
<div class="ev-card"><div class="ic">📍</div><strong>会場</strong>みどり市民ホール<br>みどり駅から徒歩5分</div>
<div class="ev-card"><div class="ic">🎟️</div><strong>入場料</strong>無料<br>ワークショップは材料費のみ</div>
<div class="ev-card"><div class="ic">👨‍👩‍👧</div><strong>対象</strong>どなたでも<br>お子様連れ歓迎</div>
</div></section>
<section class="ev-sec"><h2>タイムテーブル</h2><table class="ev-tt">
<tr><th>10:00</th><td>開場・オープニング演奏 <span class="who">／ みどり中学校吹奏楽部</span></td></tr>
<tr><th>10:30</th><td>ワークショップ第1部（革小物・木工・陶芸）</td></tr>
<tr><th>12:00</th><td>キッチンカー＆地元グルメコーナー</td></tr>
<tr><th>13:30</th><td>ワークショップ第2部（布小物・フラワー・金工）</td></tr>
<tr><th>15:00</th><td>作家さんトーク「手づくりを仕事にする」</td></tr>
<tr><th>15:45</th><td>抽選会・閉会</td></tr>
</table>
<p style="color:#888;font-size:13px;text-align:center">※ワークショップは各回先着20名。事前申込がおすすめです。</p></section>
<section class="ev-sec ev-form"><h2 style="margin-top:0">ワークショップ事前申込</h2>
<p class="ev-left" id="ev-left">残り席数：あと 37 席</p>
<label>お名前</label><input id="ev-name" type="text" placeholder="例：青山 はな">
<label>参加したいワークショップ</label>
<select id="ev-ws"><option>革小物づくり（10:30〜）</option><option>木工スプーンづくり（10:30〜）</option><option>布小物づくり（13:30〜）</option><option>フラワーアレンジ（13:30〜）</option></select>
<label>参加人数</label>
<select id="ev-num"><option value="1">1名</option><option value="2">2名</option><option value="3">3名</option><option value="4">4名</option></select>
<button class="ev-submit" onclick="evApply()">この内容で申し込む</button>
<p id="ev-msg" style="text-align:center;font-weight:bold;color:#6d28d9"></p></section>
<section class="ev-sec"><h2>ご来場の皆さまへ</h2>
<p style="line-height:1.9;color:#444">駐車場には限りがありますので、公共交通機関のご利用にご協力ください。会場内はバリアフリー対応で、授乳室・おむつ替えスペースもございます。エコバッグのご持参をお願いいたします。</p></section>
</main>
<footer class="ev-foot">主催：みどり市手づくりマルシェ実行委員会<br>お問い合わせ：000-000-0000（平日9:00〜17:00）</footer>
`, `
var evSeats=37;
function evApply(){
  var name=document.getElementById('ev-name').value.trim();
  var num=parseInt(document.getElementById('ev-num').value,10);
  var ws=document.getElementById('ev-ws').value;
  var msg=document.getElementById('ev-msg');
  if(!name){msg.textContent='お名前を入力してください。';return;}
  if(num>evSeats){msg.textContent='残り席数が足りません。人数を減らしてください。';return;}
  evSeats-=num;
  document.getElementById('ev-left').textContent='残り席数：あと '+evSeats+' 席';
  msg.textContent=name+' さん、「'+ws+'」に '+num+' 名で申し込みを受け付けました（見本）。';
}
`);

S(LAYOUT, 'サークル・部活動テンプレート', `
.cl-head{background:#0e7490;color:#fff;padding:14px 22px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap}
.cl-logo{font-size:20px;font-weight:bold}.cl-nav a{color:#cffafe;text-decoration:none;margin-left:14px;font-size:14px}
.cl-hero{background:linear-gradient(150deg,#0e7490,#22d3ee);color:#fff;text-align:center;padding:52px 20px}
.cl-hero .big{font-size:66px}.cl-hero h1{margin:10px 0;font-size:32px}.cl-hero p{line-height:1.9}
.cl-wrap{max-width:920px;margin:0 auto;padding:28px 18px}
.cl-sec{margin-bottom:42px}.cl-sec h2{color:#155e75;border-bottom:3px dashed #22d3ee;padding-bottom:6px}
.cl-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:16px}
.cl-card{background:#ecfeff;border-radius:14px;padding:20px;line-height:1.8;font-size:14px}
.cl-card .ic{font-size:38px}.cl-card h3{margin:8px 0 4px;color:#155e75}
.cl-sched{width:100%;border-collapse:collapse}
.cl-sched th,.cl-sched td{border:1px solid #a5f3fc;padding:11px;text-align:left;font-size:14px}
.cl-sched th{background:#ecfeff;color:#155e75}
.cl-voices{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px}
.cl-voice{background:#fff;border:2px solid #cffafe;border-radius:14px;padding:18px;line-height:1.8;font-size:14px}
.cl-voice .who{font-weight:bold;color:#0e7490;margin-top:8px}
.cl-join{background:linear-gradient(135deg,#0e7490,#0891b2);color:#fff;border-radius:16px;padding:32px;text-align:center}
.cl-join button{background:#fde047;border:none;padding:14px 36px;border-radius:28px;font-size:16px;font-weight:bold;cursor:pointer;color:#713f12}
.cl-foot{background:#164e63;color:#a5f3fc;text-align:center;padding:22px;font-size:13px}
`, `
<header class="cl-head"><div class="cl-logo">🎸 青空大学 軽音楽部</div>
<nav class="cl-nav"><a href="#act">活動紹介</a><a href="#sched">活動日程</a><a href="#voice">部員の声</a><a href="#join">入部案内</a></nav></header>
<section class="cl-hero"><div class="big">🎸🥁🎤</div><h1>音楽が好きなら、それで十分。</h1>
<p>初心者も経験者も大歓迎。学祭ライブと定期演奏会に向けて、<br>みんなで音を合わせる楽しさを味わいましょう。</p></section>
<main class="cl-wrap">
<section class="cl-sec" id="act"><h2>活動紹介</h2><div class="cl-grid">
<div class="cl-card"><div class="ic">🎤</div><h3>バンド練習</h3>好きな曲を持ち寄ってバンドを組み、部室のスタジオで練習します。楽器は部で貸し出し可能なので、手ぶらで始められます。</div>
<div class="cl-card"><div class="ic">🎪</div><h3>ライブ出演</h3>学園祭の野外ステージ、夏と冬の定期ライブ、地域イベントへの出演など、発表の場が年に6回ほどあります。</div>
<div class="cl-card"><div class="ic">🏕️</div><h3>合宿・交流</h3>夏合宿では集中練習とバーベキュー。卒業生との合同ライブもあり、世代を超えたつながりができます。</div>
</div>
<p style="line-height:1.9;color:#444">現在の部員は42名（1年生15名・2年生14名・3年生13名）。ジャンルはロック、ポップス、ジャズ、アコースティックとさまざまです。マネージャー希望の方も募集しています。</p></section>
<section class="cl-sec" id="sched"><h2>活動日程</h2><table class="cl-sched">
<tr><th>曜日</th><th>時間</th><th>内容</th><th>場所</th></tr>
<tr><td>月・水・金</td><td>17:00〜20:00</td><td>バンド練習（予約制）</td><td>部室棟スタジオ</td></tr>
<tr><td>土</td><td>13:00〜17:00</td><td>全体練習・セッション会</td><td>学生会館ホール</td></tr>
<tr><td>不定期</td><td>―</td><td>ライブ・イベント出演</td><td>学内外</td></tr>
</table>
<p style="font-size:13px;color:#888">※試験期間中は活動を休止します。兼部・アルバイトとの両立も相談可能です。</p></section>
<section class="cl-sec" id="voice"><h2>部員の声</h2><div class="cl-voices">
<div class="cl-voice">「大学からギターを始めました。先輩が丁寧に教えてくれて、半年で学祭ステージに立てました。」<div class="who">2年生・ギター担当</div></div>
<div class="cl-voice">「高校まで吹奏楽でしたが、バンドの自由さに驚きました。作曲にも挑戦しています。」<div class="who">3年生・キーボード担当</div></div>
<div class="cl-voice">「演奏はしませんが、音響と照明を担当しています。裏方の達成感がたまりません。」<div class="who">1年生・マネージャー</div></div>
</div></section>
<section class="cl-sec cl-join" id="join"><h2 style="color:#fff;border:none">メンバー募集中！</h2>
<p style="line-height:1.9">見学・体験練習は随時受付中。楽器ができなくても大丈夫です。<br>部費は月1,000円（スタジオ使用料・機材維持費込み）。</p>
<button onclick="alert('見学申込フォームへ移動します（見本）')">見学を申し込む</button>
<p style="font-size:13px">質問は部室棟2階の部室、または放課後に直接どうぞ。</p></section>
</main>
<footer class="cl-foot">青空大学 軽音楽部 ｜ 部室棟2階 ｜ 活動日：月・水・金・土</footer>
`, ``);

S(LAYOUT, '写真ギャラリーテンプレート', `
.ga-head{background:#1c1917;color:#fafaf9;padding:20px 24px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px}
.ga-logo{font-size:22px;letter-spacing:3px;font-weight:bold}.ga-sub{font-size:12px;color:#a8a29e}
.ga-filter{text-align:center;padding:22px 12px 6px}
.ga-filter button{margin:4px;padding:9px 20px;border-radius:20px;border:1px solid #44403c;background:#fff;cursor:pointer;font-size:14px}
.ga-filter button.on{background:#1c1917;color:#fff}
.ga-grid{max-width:1060px;margin:0 auto;padding:18px;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px}
.ga-item{border-radius:14px;overflow:hidden;position:relative;height:230px;display:flex;align-items:center;justify-content:center;font-size:84px;color:#fff;cursor:pointer}
.ga-item .cap{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(transparent,rgba(0,0,0,.72));padding:26px 16px 12px;font-size:15px;font-weight:bold}
.ga-item .cap small{display:block;font-weight:normal;font-size:12px;opacity:.85}
.ga-item:hover{filter:brightness(1.08)}
.ga-count{text-align:center;color:#78716c;font-size:14px}
.ga-about{max-width:760px;margin:10px auto 40px;padding:0 18px;line-height:1.9;color:#44403c;text-align:center}
.ga-foot{background:#1c1917;color:#a8a29e;text-align:center;padding:24px;font-size:13px}
`, `
<header class="ga-head"><div><div class="ga-logo">📷 SORA PHOTO</div><div class="ga-sub">風景写真ギャラリー ― 青山そら</div></div>
<div class="ga-sub">撮影地：全国各地 ／ 更新：毎週日曜</div></header>
<div class="ga-filter">
<button class="on" onclick="gaFilter(this,'all')">すべて</button>
<button onclick="gaFilter(this,'mountain')">⛰️ 山</button>
<button onclick="gaFilter(this,'sea')">🌊 海</button>
<button onclick="gaFilter(this,'town')">🏘️ 街</button>
<button onclick="gaFilter(this,'flower')">🌸 花</button>
</div>
<p class="ga-count" id="ga-count"></p>
<main class="ga-grid" id="ga-grid">
<div class="ga-item" data-cat="mountain" style="background:linear-gradient(160deg,#7dd3fc,#1e40af)" onclick="gaOpen('朝霧の稜線')">⛰️<div class="cap">朝霧の稜線<small>北アルプス・2026年10月</small></div></div>
<div class="ga-item" data-cat="sea" style="background:linear-gradient(160deg,#fda4af,#0369a1)" onclick="gaOpen('夕凪の港')">🌅<div class="cap">夕凪の港<small>瀬戸内海・2026年9月</small></div></div>
<div class="ga-item" data-cat="flower" style="background:linear-gradient(160deg,#fbcfe8,#be185d)" onclick="gaOpen('桜並木の朝')">🌸<div class="cap">桜並木の朝<small>川沿いの遊歩道・2026年4月</small></div></div>
<div class="ga-item" data-cat="town" style="background:linear-gradient(160deg,#fde68a,#92400e)" onclick="gaOpen('路地の灯り')">🏮<div class="cap">路地の灯り<small>下町の商店街・2026年8月</small></div></div>
<div class="ga-item" data-cat="sea" style="background:linear-gradient(160deg,#67e8f9,#155e75)" onclick="gaOpen('波打ち際')">🌊<div class="cap">波打ち際<small>太平洋の浜辺・2026年7月</small></div></div>
<div class="ga-item" data-cat="mountain" style="background:linear-gradient(160deg,#c7d2fe,#3730a3)" onclick="gaOpen('星降る峠')">🌌<div class="cap">星降る峠<small>高原の峠道・2026年8月</small></div></div>
<div class="ga-item" data-cat="flower" style="background:linear-gradient(160deg,#fef08a,#ca8a04)" onclick="gaOpen('ひまわり畑')">🌻<div class="cap">ひまわり畑<small>郊外の農園・2026年8月</small></div></div>
<div class="ga-item" data-cat="town" style="background:linear-gradient(160deg,#a5b4fc,#312e81)" onclick="gaOpen('雨上がりの駅前')">🌃<div class="cap">雨上がりの駅前<small>地方都市・2026年11月</small></div></div>
<div class="ga-item" data-cat="mountain" style="background:linear-gradient(160deg,#bbf7d0,#166534)" onclick="gaOpen('新緑の渓谷')">🏞️<div class="cap">新緑の渓谷<small>清流のほとり・2026年5月</small></div></div>
</main>
<p class="ga-about">旅先で出会った風景を、季節ごとにまとめています。写真をクリックするとタイトルが表示されます（見本では拡大表示の代わりにメッセージが出ます）。プリント販売のご相談はお問い合わせからどうぞ。</p>
<footer class="ga-foot">📷 SORA PHOTO ― 青山そら 写真ギャラリー</footer>
`, `
function gaCount(){
  var items=document.querySelectorAll('#ga-grid .ga-item');
  var n=0;
  for(var i=0;i<items.length;i++){if(items[i].style.display!=='none'){n++;}}
  document.getElementById('ga-count').textContent=n+' 点の写真を表示中';
}
function gaFilter(btn,cat){
  var btns=btn.parentNode.querySelectorAll('button');
  for(var i=0;i<btns.length;i++){btns[i].classList.remove('on');}
  btn.classList.add('on');
  var items=document.querySelectorAll('#ga-grid .ga-item');
  for(var j=0;j<items.length;j++){
    items[j].style.display=(cat==='all'||items[j].getAttribute('data-cat')===cat)?'flex':'none';
  }
  gaCount();
}
function gaOpen(title){alert('「'+title+'」を拡大表示します（見本）');}
gaCount();
`);

S(LAYOUT, 'ECショップテンプレート', `
.ec-head{background:#7c3aed;color:#fff;padding:14px 22px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;position:sticky;top:0}
.ec-logo{font-size:21px;font-weight:bold}
.ec-cartbtn{background:#fff;color:#7c3aed;border:none;padding:9px 18px;border-radius:20px;font-weight:bold;cursor:pointer}
.ec-hero{background:linear-gradient(120deg,#ede9fe,#fce7f3);text-align:center;padding:42px 20px}
.ec-hero h1{color:#5b21b6;margin:0 0 8px}.ec-hero p{color:#6b7280;line-height:1.8}
.ec-wrap{max-width:1020px;margin:0 auto;padding:24px 18px}
.ec-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:18px}
.ec-item{border:1px solid #e9d5ff;border-radius:14px;overflow:hidden;background:#fff}
.ec-thumb{height:150px;display:flex;align-items:center;justify-content:center;font-size:68px}
.ec-item .in{padding:14px}.ec-item h3{margin:0 0 4px;font-size:16px}
.ec-item p{color:#6b7280;font-size:13px;line-height:1.65;margin:0 0 10px}
.ec-price{font-size:19px;font-weight:bold;color:#7c3aed}
.ec-add{width:100%;margin-top:10px;background:#7c3aed;color:#fff;border:none;padding:11px;border-radius:22px;font-weight:bold;cursor:pointer}
.ec-add:active{background:#5b21b6}
.ec-badge{display:inline-block;background:#db2777;color:#fff;font-size:11px;border-radius:10px;padding:2px 9px;margin-bottom:6px}
.ec-info{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;margin-top:36px}
.ec-info div{background:#faf5ff;border-radius:12px;padding:18px;line-height:1.8;font-size:14px}
.ec-foot{background:#2e1065;color:#ddd6fe;text-align:center;padding:24px;font-size:13px;line-height:2}
`, `
<header class="ec-head"><div class="ec-logo">🛍️ そらまめ雑貨店</div>
<button class="ec-cartbtn" onclick="ecShowCart()">🛒 カート <span id="ec-count">0</span> 点</button></header>
<section class="ec-hero"><h1>暮らしに、ちいさな楽しみを。</h1>
<p>手づくり雑貨と日用品のお店です。5,000円以上のご注文で送料無料。</p></section>
<main class="ec-wrap"><div class="ec-grid">
<div class="ec-item"><div class="ec-thumb" style="background:#fef3c7">🕯️</div><div class="in"><span class="ec-badge">人気</span><h3>蜜蝋キャンドル</h3><p>ほのかに甘い香り。燃焼時間は約20時間です。</p><span class="ec-price">1,480円</span><button class="ec-add" onclick="ecAdd('蜜蝋キャンドル',1480)">カートに入れる</button></div></div>
<div class="ec-item"><div class="ec-thumb" style="background:#dbeafe">☕</div><div class="in"><h3>手焼きマグカップ</h3><p>一点ずつ手作り。電子レンジ・食洗機対応。</p><span class="ec-price">2,200円</span><button class="ec-add" onclick="ecAdd('手焼きマグカップ',2200)">カートに入れる</button></div></div>
<div class="ec-item"><div class="ec-thumb" style="background:#dcfce7">🧺</div><div class="in"><h3>編みかご（中）</h3><p>野菜や毛糸の収納に。持ち手付きで移動も楽々。</p><span class="ec-price">3,850円</span><button class="ec-add" onclick="ecAdd('編みかご（中）',3850)">カートに入れる</button></div></div>
<div class="ec-item"><div class="ec-thumb" style="background:#fce7f3">🧣</div><div class="in"><span class="ec-badge">新着</span><h3>手織りマフラー</h3><p>ウール100％。軽くて首元がちくちくしません。</p><span class="ec-price">4,980円</span><button class="ec-add" onclick="ecAdd('手織りマフラー',4980)">カートに入れる</button></div></div>
<div class="ec-item"><div class="ec-thumb" style="background:#ffedd5">🍯</div><div class="in"><h3>山のはちみつ 300g</h3><p>養蜂家から直送。パンにもヨーグルトにも。</p><span class="ec-price">1,890円</span><button class="ec-add" onclick="ecAdd('山のはちみつ',1890)">カートに入れる</button></div></div>
<div class="ec-item"><div class="ec-thumb" style="background:#e0e7ff">📓</div><div class="in"><h3>布張りノート</h3><p>万年筆でも裏抜けしにくい紙を使っています。</p><span class="ec-price">1,320円</span><button class="ec-add" onclick="ecAdd('布張りノート',1320)">カートに入れる</button></div></div>
<div class="ec-item"><div class="ec-thumb" style="background:#fef9c3">🪴</div><div class="in"><h3>小さな植木鉢セット</h3><p>多肉植物にちょうどよい3個セット（植物は別売）。</p><span class="ec-price">1,650円</span><button class="ec-add" onclick="ecAdd('小さな植木鉢セット',1650)">カートに入れる</button></div></div>
<div class="ec-item"><div class="ec-thumb" style="background:#fae8ff">🧼</div><div class="in"><span class="ec-badge">人気</span><h3>手作り石けん 3種</h3><p>ラベンダー・ゆず・はちみつの香り詰め合わせ。</p><span class="ec-price">1,980円</span><button class="ec-add" onclick="ecAdd('手作り石けん',1980)">カートに入れる</button></div></div>
</div>
<div class="ec-info">
<div>🚚 <strong>配送について</strong><br>ご注文から2〜4営業日で発送。5,000円以上で送料無料（通常550円）。</div>
<div>💳 <strong>お支払い</strong><br>クレジットカード／コンビニ払い／代金引換に対応しています。</div>
<div>🎁 <strong>ギフト対応</strong><br>無料のラッピングとメッセージカードをご用意しています。</div>
</div></main>
<footer class="ec-foot">そらまめ雑貨店 ｜ 特定商取引法に基づく表記 ｜ 返品・交換について</footer>
`, `
var ecCart=[];
function ecAdd(name,price){
  ecCart.push({name:name,price:price});
  document.getElementById('ec-count').textContent=ecCart.length;
}
function ecShowCart(){
  if(ecCart.length===0){alert('カートは空です。商品の「カートに入れる」を押してみてください。');return;}
  var total=0;var lines=[];
  for(var i=0;i<ecCart.length;i++){total+=ecCart[i].price;lines.push('・'+ecCart[i].name+' '+ecCart[i].price.toLocaleString()+'円');}
  var ship=(total>=5000)?0:550;
  alert('カートの中身\\n'+lines.join('\\n')+'\\n合計 '+total.toLocaleString()+'円（送料 '+(ship===0?'無料':ship+'円')+'）\\n※見本のため購入手続きは行われません。');
}
`);

S(LAYOUT, '美容室・サロンテンプレート', `
.sa-head{background:#fff;border-bottom:1px solid #f5d0d8;padding:16px 24px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap}
.sa-logo{font-size:22px;color:#9d3b54;letter-spacing:2px;font-weight:bold}
.sa-nav a{color:#9d3b54;text-decoration:none;margin-left:16px;font-size:14px}
.sa-hero{background:linear-gradient(140deg,#fdf2f4,#fbcfe8);text-align:center;padding:54px 20px}
.sa-hero .big{font-size:60px}.sa-hero h1{color:#831843;margin:10px 0;font-size:30px}
.sa-hero p{color:#9d3b54;line-height:1.9}
.sa-wrap{max-width:900px;margin:0 auto;padding:28px 18px}
.sa-sec{margin-bottom:44px}.sa-sec h2{text-align:center;color:#831843}
.sa-sec h2::after{content:"✂";display:block;color:#e8a2b8;font-size:16px;margin-top:4px}
.sa-menu{width:100%;border-collapse:collapse}
.sa-menu th,.sa-menu td{padding:14px 10px;border-bottom:1px solid #f5d0d8;text-align:left;font-size:15px}
.sa-menu th{color:#831843}.sa-menu .pr{text-align:right;font-weight:bold;color:#9d3b54;white-space:nowrap}
.sa-menu small{display:block;color:#b08a94;font-weight:normal;font-size:12px;margin-top:3px}
.sa-staff{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}
.sa-person{text-align:center;background:#fdf2f4;border-radius:16px;padding:24px 18px;line-height:1.8;font-size:14px;color:#6b4a53}
.sa-face{width:96px;height:96px;border-radius:50%;margin:0 auto 12px;display:flex;align-items:center;justify-content:center;font-size:48px}
.sa-person h3{margin:0;color:#831843}.sa-role{color:#c26d85;font-size:13px;font-weight:bold}
.sa-reserve{background:linear-gradient(135deg,#9d3b54,#db2777);color:#fff;border-radius:16px;padding:34px;text-align:center}
.sa-reserve button{background:#fff;color:#9d3b54;border:none;padding:15px 40px;border-radius:28px;font-size:16px;font-weight:bold;cursor:pointer}
.sa-foot{background:#4a1020;color:#f5c6d4;text-align:center;padding:24px;font-size:13px;line-height:2}
`, `
<header class="sa-head"><div class="sa-logo">✂️ hair salon Lumière</div>
<nav class="sa-nav"><a href="#menu">メニュー</a><a href="#staff">スタッフ</a><a href="#reserve">ご予約</a></nav></header>
<section class="sa-hero"><div class="big">💇‍♀️</div><h1>髪が変わると、毎日が少し楽しくなる。</h1>
<p>骨格と髪質に合わせたカットで、朝のスタイリングが楽になる髪へ。<br>完全予約制・マンツーマンでゆったり過ごせる小さなサロンです。</p></section>
<main class="sa-wrap">
<section class="sa-sec" id="menu"><h2>メニュー・料金</h2><table class="sa-menu">
<tr><th>カット<small>シャンプー・ブロー込み</small></th><td class="pr">5,500円</td></tr>
<tr><th>カット＋カラー<small>リタッチは4,400円〜</small></th><td class="pr">11,000円〜</td></tr>
<tr><th>カット＋パーマ<small>デジタルパーマもご相談ください</small></th><td class="pr">12,100円〜</td></tr>
<tr><th>縮毛矯正<small>カット込み・髪質診断付き</small></th><td class="pr">16,500円〜</td></tr>
<tr><th>ヘッドスパ（30分）<small>頭皮ケアとマッサージ</small></th><td class="pr">3,850円</td></tr>
<tr><th>トリートメント<small>髪の状態に合わせて選べます</small></th><td class="pr">3,300円〜</td></tr>
<tr><th>前髪カット<small>既存のお客様は無料</small></th><td class="pr">1,100円</td></tr>
</table>
<p style="text-align:center;color:#b08a94;font-size:13px">※価格は税込みです。ロング料金はかかりません。</p></section>
<section class="sa-sec" id="staff"><h2>スタッフ紹介</h2><div class="sa-staff">
<div class="sa-person"><div class="sa-face" style="background:linear-gradient(135deg,#fbcfe8,#f472b6)">👩</div><h3>佐藤 美咲</h3><div class="sa-role">店長・トップスタイリスト</div>歴15年。ショートとボブが得意で、「似合う」を一緒に見つけるカウンセリングを大切にしています。</div>
<div class="sa-person"><div class="sa-face" style="background:linear-gradient(135deg,#bfdbfe,#60a5fa)">👨</div><h3>高橋 健</h3><div class="sa-role">スタイリスト</div>メンズカットとパーマ担当。髪の悩みを気軽に相談できる雰囲気づくりを心がけています。</div>
<div class="sa-person"><div class="sa-face" style="background:linear-gradient(135deg,#fde68a,#f59e0b)">👩‍🦰</div><h3>鈴木 葵</h3><div class="sa-role">カラーリスト</div>透明感カラーとハイライトが得意。ブリーチケアのアドバイスもお任せください。</div>
</div></section>
<section class="sa-sec sa-reserve" id="reserve"><h2 style="color:#fff">ご予約</h2>
<p style="line-height:1.9">営業時間 10:00〜19:00（最終受付 18:00）／ 定休日：月曜・第3火曜<br>みどり駅から徒歩4分・駐車場2台</p>
<button onclick="alert('予約フォームへ移動します（見本）')">📅 ネットで予約する</button>
<p>お電話でのご予約：☎ 000-000-0000</p></section>
</main>
<footer class="sa-foot">hair salon Lumière（ルミエール）<br>青空県みどり市中央3-5-7 ｜ 営業時間 10:00〜19:00</footer>
`, ``);

S(LAYOUT, '不動産物件テンプレート', `
.re-head{background:#14532d;color:#fff;padding:15px 22px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap}
.re-logo{font-size:21px;font-weight:bold}.re-tel{font-size:14px}
.re-hero{background:linear-gradient(120deg,#14532d,#16a34a);color:#fff;text-align:center;padding:42px 20px}
.re-hero h1{margin:0 0 8px;font-size:30px}.re-hero p{opacity:.92;line-height:1.8}
.re-filter{max-width:1020px;margin:22px auto 0;padding:0 18px;display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.re-filter label{font-size:14px;font-weight:bold;color:#14532d}
.re-filter select{padding:10px;border:1px solid #86efac;border-radius:8px;font-size:14px;background:#fff}
.re-count{margin-left:auto;color:#16a34a;font-weight:bold;font-size:14px}
.re-grid{max-width:1020px;margin:0 auto;padding:18px;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:18px}
.re-item{border:1px solid #bbf7d0;border-radius:14px;overflow:hidden;background:#fff}
.re-thumb{height:170px;display:flex;align-items:center;justify-content:center;font-size:76px;position:relative}
.re-kind{position:absolute;top:10px;left:10px;background:#14532d;color:#fff;font-size:12px;padding:3px 12px;border-radius:12px}
.re-item .in{padding:16px}.re-item h3{margin:0 0 6px;font-size:17px}
.re-rent{font-size:22px;font-weight:bold;color:#dc2626}.re-rent small{font-size:13px;color:#888;font-weight:normal}
.re-spec{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}
.re-spec span{background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:3px 10px;font-size:13px}
.re-item p{color:#6b7280;font-size:13px;line-height:1.7;margin:0}
.re-btn{width:100%;margin-top:12px;background:#16a34a;color:#fff;border:none;padding:11px;border-radius:22px;font-weight:bold;cursor:pointer}
.re-empty{grid-column:1/-1;text-align:center;color:#888;padding:40px}
.re-foot{background:#052e16;color:#bbf7d0;text-align:center;padding:24px;font-size:13px;line-height:2}
`, `
<header class="re-head"><div class="re-logo">🏠 みどり不動産</div><div class="re-tel">☎ 000-000-0000（9:00〜18:00・水曜定休）</div></header>
<section class="re-hero"><h1>みどり市の賃貸物件</h1>
<p>地元密着30年。駅近から一戸建てまで、暮らしに合うお部屋探しをお手伝いします。</p></section>
<div class="re-filter">
<label>間取り</label>
<select id="re-layout" onchange="reFilter()"><option value="all">すべて</option><option value="1K">1K</option><option value="2LDK">2LDK</option><option value="3LDK">3LDK</option></select>
<label>家賃上限</label>
<select id="re-rent" onchange="reFilter()"><option value="999999">上限なし</option><option value="60000">6万円以下</option><option value="90000">9万円以下</option><option value="120000">12万円以下</option></select>
<span class="re-count" id="re-count"></span>
</div>
<main class="re-grid" id="re-grid">
<div class="re-item" data-layout="1K" data-rent="52000"><div class="re-thumb" style="background:linear-gradient(160deg,#bae6fd,#0369a1)">🏢<span class="re-kind">マンション</span></div><div class="in"><h3>サンライズみどり 302</h3><span class="re-rent">5.2万円<small>／月・管理費込</small></span><div class="re-spec"><span>1K</span><span>25㎡</span><span>駅徒歩6分</span><span>築8年</span></div><p>南向きで日当たり良好。独立洗面台と宅配ボックス付き。一人暮らしにちょうどよい一室です。</p><button class="re-btn" onclick="alert('内見予約へ進みます（見本）')">内見を予約する</button></div></div>
<div class="re-item" data-layout="2LDK" data-rent="85000"><div class="re-thumb" style="background:linear-gradient(160deg,#bbf7d0,#15803d)">🏘️<span class="re-kind">アパート</span></div><div class="in"><h3>グリーンテラス中央 101</h3><span class="re-rent">8.5万円<small>／月</small></span><div class="re-spec"><span>2LDK</span><span>58㎡</span><span>駅徒歩11分</span><span>築5年</span></div><p>1階角部屋で専用庭付き。ペット相談可。対面キッチンで料理好きの方にもおすすめです。</p><button class="re-btn" onclick="alert('内見予約へ進みます（見本）')">内見を予約する</button></div></div>
<div class="re-item" data-layout="3LDK" data-rent="118000"><div class="re-thumb" style="background:linear-gradient(160deg,#fde68a,#b45309)">🏡<span class="re-kind">一戸建て</span></div><div class="in"><h3>丘の上の家・桜台</h3><span class="re-rent">11.8万円<small>／月</small></span><div class="re-spec"><span>3LDK</span><span>92㎡</span><span>バス12分</span><span>駐車2台</span></div><p>庭付き一戸建て。子ども部屋に使える和室あり。静かな住宅街で子育て世代に人気です。</p><button class="re-btn" onclick="alert('内見予約へ進みます（見本）')">内見を予約する</button></div></div>
<div class="re-item" data-layout="1K" data-rent="45000"><div class="re-thumb" style="background:linear-gradient(160deg,#e9d5ff,#7e22ce)">🏢<span class="re-kind">アパート</span></div><div class="in"><h3>コーポあおぞら 205</h3><span class="re-rent">4.5万円<small>／月</small></span><div class="re-spec"><span>1K</span><span>21㎡</span><span>駅徒歩14分</span><span>築15年</span></div><p>家具家電付きで初期費用をおさえたい方に。大学まで自転車で8分、学生さん歓迎。</p><button class="re-btn" onclick="alert('内見予約へ進みます（見本）')">内見を予約する</button></div></div>
<div class="re-item" data-layout="2LDK" data-rent="98000"><div class="re-thumb" style="background:linear-gradient(160deg,#fecdd3,#be123c)">🌆<span class="re-kind">マンション</span></div><div class="in"><h3>タワーみどり駅前 1204</h3><span class="re-rent">9.8万円<small>／月・管理費込</small></span><div class="re-spec"><span>2LDK</span><span>64㎡</span><span>駅徒歩2分</span><span>築3年</span></div><p>12階からの眺望が自慢。オートロック・浴室乾燥機・床暖房と設備も充実しています。</p><button class="re-btn" onclick="alert('内見予約へ進みます（見本）')">内見を予約する</button></div></div>
<div class="re-item" data-layout="3LDK" data-rent="89000"><div class="re-thumb" style="background:linear-gradient(160deg,#a5f3fc,#0e7490)">🏠<span class="re-kind">マンション</span></div><div class="in"><h3>リバーサイドみどり 503</h3><span class="re-rent">8.9万円<small>／月</small></span><div class="re-spec"><span>3LDK</span><span>76㎡</span><span>駅徒歩9分</span><span>築18年</span></div><p>川沿いの遊歩道が目の前。リフォーム済みで水回りは新品。広いバルコニーで家庭菜園も。</p><button class="re-btn" onclick="alert('内見予約へ進みます（見本）')">内見を予約する</button></div></div>
<p class="re-empty" id="re-empty" style="display:none">条件に合う物件がありません。条件をゆるめてみてください。</p>
</main>
<footer class="re-foot">みどり不動産 株式会社 ｜ 青空県みどり市駅前1-1-1<br>宅地建物取引業免許（見本）第00000号</footer>
`, `
function reFilter(){
  var layout=document.getElementById('re-layout').value;
  var rent=parseInt(document.getElementById('re-rent').value,10);
  var items=document.querySelectorAll('#re-grid .re-item');
  var n=0;
  for(var i=0;i<items.length;i++){
    var ok=(layout==='all'||items[i].getAttribute('data-layout')===layout)
      && parseInt(items[i].getAttribute('data-rent'),10)<=rent;
    items[i].style.display=ok?'block':'none';
    if(ok){n++;}
  }
  document.getElementById('re-count').textContent=n+' 件が見つかりました';
  document.getElementById('re-empty').style.display=(n===0)?'block':'none';
}
reFilter();
`);

S(LAYOUT, 'レシピサイトテンプレート', `
.rc-head{background:#b91c1c;color:#fff;padding:15px 22px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap}
.rc-logo{font-size:21px;font-weight:bold}.rc-nav a{color:#fecaca;text-decoration:none;margin-left:14px;font-size:14px}
.rc-hero{background:linear-gradient(150deg,#fff7ed,#ffedd5);text-align:center;padding:44px 20px}
.rc-hero .big{font-size:76px}.rc-hero h1{color:#7f1d1d;margin:10px 0 6px;font-size:30px}
.rc-hero p{color:#9a3412;line-height:1.8}
.rc-meta{display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin-top:16px}
.rc-meta span{background:#fff;border:1px solid #fed7aa;border-radius:18px;padding:6px 16px;font-size:14px;color:#7f1d1d}
.rc-wrap{max-width:860px;margin:0 auto;padding:26px 18px}
.rc-sec{margin-bottom:40px}.rc-sec h2{color:#b91c1c;border-left:6px solid #f97316;padding-left:10px}
.rc-serv{display:flex;align-items:center;gap:8px;margin-bottom:14px;flex-wrap:wrap}
.rc-serv button{padding:8px 18px;border-radius:18px;border:1px solid #f97316;background:#fff;color:#9a3412;cursor:pointer}
.rc-serv button.on{background:#f97316;color:#fff;font-weight:bold}
.rc-ing{list-style:none;padding:0;margin:0}
.rc-ing li{display:flex;justify-content:space-between;padding:11px 4px;border-bottom:1px dashed #fdba74;font-size:15px}
.rc-ing .amt{font-weight:bold;color:#b91c1c}
.rc-steps{list-style:none;padding:0;counter-reset:st}
.rc-steps li{display:flex;gap:16px;margin-bottom:20px;line-height:1.85;color:#444}
.rc-steps li::before{counter-increment:st;content:counter(st);flex-shrink:0;width:36px;height:36px;border-radius:50%;background:#f97316;color:#fff;font-weight:bold;display:flex;align-items:center;justify-content:center;font-size:17px}
.rc-tip{background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:18px;line-height:1.85;font-size:14px}
.rc-related{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px}
.rc-related div{background:#fff7ed;border-radius:12px;padding:18px;text-align:center;line-height:1.7;font-size:14px}
.rc-related .ic{font-size:42px}
.rc-foot{background:#450a0a;color:#fecaca;text-align:center;padding:24px;font-size:13px}
`, `
<header class="rc-head"><div class="rc-logo">🍳 そらの台所</div>
<nav class="rc-nav"><a href="#ing">材料</a><a href="#steps">作り方</a><a href="#related">関連レシピ</a></nav></header>
<section class="rc-hero"><div class="big">🍛</div><h1>野菜たっぷり、鶏肉のトマト煮込み</h1>
<p>フライパンひとつで30分。ごはんにもパンにも合う、わが家の定番です。</p>
<div class="rc-meta"><span>⏱️ 調理時間 30分</span><span>👥 <span id="rc-serv-label">2</span>人分</span><span>🔥 1人分 約420kcal</span><span>⭐ つくれぽ 128件</span></div></section>
<main class="rc-wrap">
<section class="rc-sec" id="ing"><h2>材料</h2>
<div class="rc-serv"><strong>分量を切り替える：</strong>
<button onclick="rcServ(this,1)">1人分</button>
<button class="on" onclick="rcServ(this,2)">2人分</button>
<button onclick="rcServ(this,4)">4人分</button></div>
<ul class="rc-ing" id="rc-ing">
<li><span>鶏もも肉</span><span class="amt" data-base="150">300g</span></li>
<li><span>玉ねぎ</span><span class="amt" data-base="0.5">1個</span></li>
<li><span>にんじん</span><span class="amt" data-base="0.5">1本</span></li>
<li><span>じゃがいも</span><span class="amt" data-base="1">2個</span></li>
<li><span>トマト缶（カット）</span><span class="amt" data-base="200">400g</span></li>
<li><span>水</span><span class="amt" data-base="100">200ml</span></li>
<li><span>コンソメ（顆粒）</span><span class="amt" data-base="1">小さじ2</span></li>
<li><span>塩・こしょう</span><span class="amt" data-fixed="少々">少々</span></li>
<li><span>オリーブオイル</span><span class="amt" data-base="0.5">大さじ1</span></li>
</ul>
<p style="font-size:13px;color:#999">※分量ボタンを押すと、材料の量が自動で計算されます。</p></section>
<section class="rc-sec" id="steps"><h2>作り方</h2><ol class="rc-steps">
<li>鶏もも肉は一口大に切り、塩・こしょうをふります。玉ねぎはくし切り、にんじんとじゃがいもは乱切りにします。</li>
<li>フライパンにオリーブオイルを熱し、鶏肉の皮目から焼いて焼き色をつけます。</li>
<li>野菜を加えて全体に油が回るまで炒め、トマト缶・水・コンソメを加えます。</li>
<li>沸騰したら弱火にし、ふたをして15分煮込みます。途中で一度混ぜてください。</li>
<li>じゃがいもに竹串がすっと通ったら、塩で味を整えて完成です。</li>
</ol>
<div class="rc-tip">💡 <strong>コツ：</strong>鶏肉は動かさずに焼くと皮が香ばしく仕上がります。仕上げに粉チーズやパセリをふると、見た目も味も格上げされます。余ったら翌日、パスタソースにしてもおいしいですよ。</div></section>
<section class="rc-sec" id="related"><h2>関連レシピ</h2><div class="rc-related">
<div><div class="ic">🍲</div><strong>根菜のほっこり味噌汁</strong><br>冬の定番・15分</div>
<div><div class="ic">🥗</div><strong>鶏むね肉のサラダ</strong><br>しっとり仕上げ・20分</div>
<div><div class="ic">🍝</div><strong>余り煮込みのパスタ</strong><br>リメイク・10分</div>
</div></section>
</main>
<footer class="rc-foot">🍳 そらの台所 ― 毎日のごはんを、無理なくおいしく</footer>
`, `
function rcFmt(v){
  if(Math.abs(v-Math.round(v))<0.01){return String(Math.round(v));}
  return String(Math.round(v*10)/10);
}
function rcServ(btn,n){
  var btns=btn.parentNode.querySelectorAll('button');
  for(var i=0;i<btns.length;i++){btns[i].classList.remove('on');}
  btn.classList.add('on');
  document.getElementById('rc-serv-label').textContent=n;
  var units=['g','個','本','個','g','ml','小さじ','大さじ'];
  var prefixes=['','','','','','','小さじ','大さじ'];
  var items=document.querySelectorAll('#rc-ing .amt');
  var k=0;
  for(var j=0;j<items.length;j++){
    if(items[j].getAttribute('data-fixed')){continue;}
    var base=parseFloat(items[j].getAttribute('data-base'));
    var v=base*n;
    if(prefixes[k]){items[j].textContent=prefixes[k]+rcFmt(v);}
    else{items[j].textContent=rcFmt(v)+units[k];}
    k++;
  }
}
`);

  
  GENGO_WEB_SAMPLES.forEach(function (s) { s.cat = '⭐ 定番'; });
  Array.prototype.push.apply(GENGO_WEB_SAMPLES, out);
  if (window.GENGO_WEB_SAMPLES_EXTRA) Array.prototype.push.apply(GENGO_WEB_SAMPLES, window.GENGO_WEB_SAMPLES_EXTRA);
})();

function gengoWebBuildPreviewDoc() {
  var code = editor.value;
  var split = gengoWebSplit(code);
  var doc = code;
  if (split.kind === 'css') {
    doc = '<!DOCTYPE html>\n<html lang="ja">\n<head>\n<meta charset="utf-8">\n<title>CSSプレビュー</title>\n<style>\n' + code +
      '\n</style>\n</head>\n<body>\n<h1>見出し h1</h1>\n<p>段落の文字です。<a href="#">リンク</a>もあります。</p>\n<div>箱（div）です</div>\n<button type="button">ボタン</button>\n<ul><li>項目1</li><li>項目2</li></ul>\n</body>\n</html>';
  } else if (split.kind === 'js') {
    doc = '<!DOCTYPE html>\n<html lang="ja">\n<head>\n<meta charset="utf-8">\n<title>JSプレビュー</title>\n</head>\n<body>\n<p>JavaScriptのプレビューです。console.log の出力は「JSだけ実行」で見られます。</p>\n<script>\n' + code + '\n</' + 'script>\n</body>\n</html>';
  }
  return doc;
}

function gengoWebUpdatePreview() {
  var frame = document.getElementById('webPreviewFrame');
  if (!frame) return;
  frame.srcdoc = gengoWebBuildPreviewDoc();
}

function gengoWebOpenPreviewTab() {
  var doc = gengoWebBuildPreviewDoc();
  var blob = new Blob([doc], { type: 'text/html' });
  var url = URL.createObjectURL(blob);
  window.open(url, '_blank');
  setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 10000);
}

function gengoWebExportHtml() {
  var info = document.getElementById('webExportInfo');
  if (!editor.value || !editor.value.trim()) {
    if (info) info.textContent = '出力する内容がありません。';
    return;
  }
  var doc = gengoWebBuildPreviewDoc();
  var name = (titleInput.value || 'web_page').replace(/[\\/:*?"<>|]/g, '_');
  if (!/\.html?$/i.test(name)) name += '.html';
  var blob = new Blob([doc], { type: 'text/html' });
  if (typeof window.__saveBlob === 'function') {
    window.__saveBlob(name, blob);
  } else {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 2000);
  }
  if (info) info.textContent = '📄 「' + name + '」を出力しました（プレビューと同じ完成形です）。';
}

var GENGO_WEB_AUTO_PREVIEW_KEY = 'pychecker_web_auto_preview';
function gengoWebAutoPreviewEnabled() {
  try { return localStorage.getItem(GENGO_WEB_AUTO_PREVIEW_KEY) === 'on'; } catch (e) { return false; }
}
function gengoWebRenderAutoPreviewBtn() {
  var b = document.getElementById('btnWebAutoPreview');
  if (b) b.textContent = '🔄 自動更新：' + (gengoWebAutoPreviewEnabled() ? 'ON' : 'OFF');
}

// 「JSだけ実行」の Worker 本体。関数を文字列化して Worker に渡す。
// setTimeout / setInterval / Promise / fetch の後始末が終わるまで待ってから
// 完了を通知するので、非同期の console.log が消えない。
function gengoWebWorkerMain() {
  var __post = function (msg) { postMessage(msg); };
  var __setTimeout = setTimeout, __clearTimeout = clearTimeout;
  var __setInterval = setInterval, __clearInterval = clearInterval;
  var __pending = {}, __pendingCount = 0;
  function __track(id) { if (!__pending[id]) { __pending[id] = 1; __pendingCount++; } }
  function __untrack(id) { if (__pending[id]) { delete __pending[id]; __pendingCount--; } }
  function __fmt(v) {
    if (typeof v === 'string') return v;
    if (v === undefined) return 'undefined';
    if (typeof v === 'function') return '[関数 ' + (v.name || '無名') + ']';
    if (typeof v === 'symbol' || typeof v === 'bigint') return String(v);
    if (v instanceof Error) return v.name + ': ' + v.message;
    try {
      var out = JSON.stringify(v);
      return out === undefined ? String(v) : out;
    } catch (e) { return String(v); }
  }
  function __send(level, args) {
    var text;
    if (args.length > 1 && typeof args[0] === 'string' && /%[sdifoO%]/.test(args[0])) {
      var ai = 1;
      text = args[0].replace(/%([sdifoO%])/g, function (m, t) {
        if (t === '%') return '%';
        var v = args[ai++];
        if (t === 'd' || t === 'i') return String(Math.trunc(Number(v)));
        if (t === 'f') return String(Number(v));
        return __fmt(v);
      });
      var rest = [];
      for (; ai < args.length; ai++) rest.push(__fmt(args[ai]));
      if (rest.length) text += ' ' + rest.join(' ');
    } else {
      var parts = [];
      for (var i = 0; i < args.length; i++) parts.push(__fmt(args[i]));
      text = parts.join(' ');
    }
    __post({ type: 'log', level: level, text: text });
  }
  var __counts = {}, __times = {};
  var console = {
    log: function () { __send('log', arguments); },
    info: function () { __send('info', arguments); },
    warn: function () { __send('warn', arguments); },
    error: function () { __send('error', arguments); },
    debug: function () { __send('log', arguments); },
    dir: function () { __send('log', arguments); },
    table: function () { __send('log', arguments); },
    count: function (label) {
      var k = String(label || 'default');
      __counts[k] = (__counts[k] || 0) + 1;
      __send('log', [k + ': ' + __counts[k]]);
    },
    countReset: function (label) { __counts[String(label || 'default')] = 0; },
    time: function (label) { __times[String(label || 'default')] = Date.now(); },
    timeEnd: function (label) {
      var k = String(label || 'default');
      var t = __times[k];
      __send('log', [k + ': ' + (t == null ? '?' : (Date.now() - t) + 'ms')]);
      delete __times[k];
    },
    assert: function (cond) {
      if (!cond) __send('error', ['Assertion failed'].concat(Array.prototype.slice.call(arguments, 1)));
    },
    group: function () { if (arguments.length) __send('log', arguments); },
    groupEnd: function () {},
    clear: function () {}
  };
  self.console = console;
  function __wrapTimer(orig, isInterval) {
    return function (fn, delay) {
      var args = Array.prototype.slice.call(arguments, 2);
      if (typeof fn !== 'function') return orig.apply(self, arguments);
      var id = orig(function () {
        if (!isInterval) __untrack(id);
        try { fn.apply(self, args); }
        catch (err) { __post({ type: 'error', fatal: false, text: String((err && err.message) || err) }); }
      }, delay);
      __track(id);
      return id;
    };
  }
  self.setTimeout = __wrapTimer(__setTimeout, false);
  self.setInterval = __wrapTimer(__setInterval, true);
  self.clearTimeout = function (id) { __untrack(id); return __clearTimeout(id); };
  self.clearInterval = function (id) { __untrack(id); return __clearInterval(id); };
  if (typeof fetch === 'function') {
    var __fetch = fetch;
    self.fetch = function () {
      var token = 'fetch' + Math.random();
      __track(token);
      var pr;
      try { pr = __fetch.apply(self, arguments); }
      catch (e) { __untrack(token); throw e; }
      return Promise.resolve(pr).then(
        function (v) { __untrack(token); return v; },
        function (e) { __untrack(token); throw e; });
    };
  }
  self.addEventListener('unhandledrejection', function (e) {
    var reason = e && e.reason;
    __post({ type: 'error', fatal: false, text: String((reason && reason.message) || reason) });
    if (e && e.preventDefault) e.preventDefault();
  });
  self.addEventListener('error', function (e) {
    __post({ type: 'error', fatal: false, text: String((e && e.message) || '実行時エラー') });
  });
  onmessage = function (e) {
    var syncDoneAt = 0;
    function checkDone() {
      if (__pendingCount > 0) { __setTimeout(checkDone, 25); return; }
      // Promise の続き（マイクロタスク）や短い非同期処理を取りこぼさないよう少し待つ
      if (Date.now() - syncDoneAt < 200) { __setTimeout(checkDone, 25); return; }
      __post({ type: 'done' });
    }
    try {
      (0, eval)(e.data);
      syncDoneAt = Date.now();
      __post({ type: 'sync-done' });
      __setTimeout(checkDone, 25);
    } catch (err) {
      __post({ type: 'error', fatal: true, text: String((err && err.message) || err) });
    }
  };
}
var GENGO_WEB_WORKER_SRC = '(' + gengoWebWorkerMain.toString() + ')();';
var gengoWebRunCurrent = null;

function gengoWebRunJs() {
  var out = document.getElementById('webRunOutput');
  if (!out) return;
  var split = gengoWebSplit(editor.value);
  var js = '';
  if (split.kind === 'css') {
    out.textContent = 'CSSだけでは実行できません。「プレビュー」で見た目を確認してください。';
    return;
  }
  if (split.kind === 'html') {
    js = split.jsBlocks.map(function (b) { return b.code; }).join('\n');
    if (!js.trim()) {
      out.textContent = '実行できるJavaScript（scriptタグの中身）が見つかりませんでした。';
      return;
    }
  } else {
    js = editor.value;
  }
  if (typeof Worker === 'undefined' || typeof Blob === 'undefined' || !URL.createObjectURL) {
    out.textContent = 'この環境では Worker が使えないため、JSの実行はできません。';
    return;
  }
  if (gengoWebRunCurrent) gengoWebRunCurrent.stop();
  out.textContent = '実行中…';
  var worker, url;
  try {
    var blob = new Blob([GENGO_WEB_WORKER_SRC], { type: 'text/javascript' });
    url = URL.createObjectURL(blob);
    worker = new Worker(url);
  } catch (e) {
    out.textContent = 'この環境では Worker が使えないため、JSの実行はできません。';
    return;
  }
  var lines = [];
  var finished = false;
  var mine = { stop: null };
  function render() {
    out.textContent = lines.length ? lines.join('\n') : '実行中…';
  }
  function finish(msg) {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    if (gengoWebRunCurrent === mine) gengoWebRunCurrent = null;
    try { worker.terminate(); } catch (e) {}
    try { URL.revokeObjectURL(url); } catch (e) {}
    out.textContent = msg;
  }
  mine.stop = function () { finish(lines.length ? lines.join('\n') : '（停止しました）'); };
  gengoWebRunCurrent = mine;
  // 同期実行が3秒を超えたら無限ループとして止める。
  // 同期実行が終わった後は、非同期の続きを最大5秒待つ。
  var timer = setTimeout(function () {
    finish((lines.length ? lines.join('\n') + '\n' : '') +
      '⏱ タイムアウトしました（3秒で止めました）。無限ループになっているかもしれません。');
  }, 3000);
  worker.onmessage = function (e) {
    if (finished || gengoWebRunCurrent !== mine) return;
    var d = e.data || {};
    if (d.type === 'log') {
      lines.push((d.level === 'error' ? '🔴 ' : (d.level === 'warn' ? '🟡 ' : '')) + d.text);
      render();
    } else if (d.type === 'sync-done') {
      clearTimeout(timer);
      timer = setTimeout(function () {
        finish((lines.length ? lines.join('\n') + '\n' : '') +
          '⏱ 5秒たったので止めました（setInterval などが動き続けている場合はここまでです）。');
      }, 5000);
    } else if (d.type === 'error') {
      var hint = /\b(document|window) is not defined/.test(d.text)
        ? '\n（document や window は「JSだけ実行」では使えません。画面を動かすコードは「プレビュー」で確認してください）' : '';
      if (d.fatal) {
        finish((lines.length ? lines.join('\n') + '\n' : '') + '🔴 エラー：' + d.text + hint);
      } else {
        lines.push('🔴 エラー：' + d.text + hint);
        render();
      }
    } else if (d.type === 'done') {
      finish(lines.length ? lines.join('\n') : '（出力はありませんでした）');
    }
  };
  worker.onerror = function (e) {
    if (gengoWebRunCurrent !== mine) return;
    finish((lines.length ? lines.join('\n') + '\n' : '') + '🔴 エラー：' + (e.message || '実行できませんでした'));
  };
  worker.postMessage(js);
}

(function () {
  var listEl = document.getElementById('completionList');
  var btn = document.getElementById('btnWebCompletion');
  if (!listEl || !btn) return;
  var current = [], sel = 0, suppress = false;
  function enabledNow() {
    try { return localStorage.getItem('pychecker_completion') !== 'off'; } catch (e) { return true; }
  }
  function renderBtn() { btn.textContent = '補助表示：' + (enabledNow() ? 'ON' : 'OFF'); }
  function hide() { current = []; if (window.__gengoMode === 'web') { listEl.style.display = 'none'; listEl.innerHTML = ''; } }
  function isShown() { return listEl.style.display !== 'none' && current.length > 0; }
  function currentWord() {
    var pos = editor.selectionStart;
    if (pos == null) return null;
    var v = editor.value, s = pos;
    while (s > 0 && /[A-Za-z0-9_-]/.test(v.charAt(s - 1))) s--;
    var w = v.slice(s, pos);
    if (!w || !/[A-Za-z_-]/.test(w.charAt(0))) return null;
    return { word: w, start: s, end: pos };
  }
  function matches(prefix) {
    var p = prefix.toLowerCase(), out = [], seen = {};
    for (var i = 0; i < GENGO_WEB_COMPLETION_DATA.length; i++) {
      var w = GENGO_WEB_COMPLETION_DATA[i][0];
      if (w.toLowerCase().indexOf(p) === 0 && w.toLowerCase() !== p && !seen[w]) { seen[w] = 1; out.push(GENGO_WEB_COMPLETION_DATA[i]); }
    }
    out.sort(window.gengoCompletionSort);
    // 最近使った単語を先頭に（1文字目から出る）
    var recent = (typeof window.gengoRecentWordItems === 'function') ? window.gengoRecentWordItems(prefix) : [];
    var seenW = {};
    recent.forEach(function (it) { seenW[it[0]] = 1; });
    out = recent.concat(out.filter(function (it) { return !seenW[it[0]]; }));
    return out.slice(0, 30);
  }
  function markSel() {
    var rows = listEl.children;
    for (var i = 0; i < rows.length; i++) rows[i].classList.toggle('sel', i === sel);
  }
  function render() {
    listEl.innerHTML = '';
    current.forEach(function (item, idx) {
      var row = document.createElement('div');
      row.className = 'cmp-item' + (idx === sel ? ' sel' : '');
      row.setAttribute('role', 'option');
      var w = document.createElement('span'); w.className = 'cmp-word'; w.textContent = item[0];
      var c = document.createElement('span'); c.className = 'cmp-cat'; c.textContent = item[1];
      var d = document.createElement('span'); d.className = 'cmp-desc'; d.textContent = item[2];
      row.appendChild(w); row.appendChild(c); row.appendChild(d);
      row.addEventListener('mousedown', function (ev) { ev.preventDefault(); confirm(item); });
      row.addEventListener('mousemove', function () { if (sel !== idx) { sel = idx; markSel(); } });
      listEl.appendChild(row);
    });
    listEl.style.display = current.length ? 'block' : 'none';
  }

  // 文字列・コメント・本文テキストの中では候補を出さない
  // （Enter/Tabで中身を書き換えないため）。タグの中・<script>・<style> では出す。
  function inStringOrComment(pos) {
    var v = editor.value.slice(0, pos);
    var lower = v.toLowerCase();
    var scriptAt = Math.max(lower.lastIndexOf('<script'), lower.lastIndexOf('<style'));
    var scriptEnd = Math.max(lower.lastIndexOf('</script'), lower.lastIndexOf('</style'));
    if (scriptAt > scriptEnd) {
      var seg = v.slice(scriptAt), state = null;
      var isStyle = lower.slice(scriptAt, scriptAt + 6) === '<style';
      for (var i = 0; i < seg.length; i++) {
        var c = seg[i], n = seg[i + 1] || '';
        if (state === 'line') { if (c === '\n') state = null; continue; }
        if (state === 'block') { if (c === '*' && n === '/') { state = null; i++; } continue; }
        if (state) {
          if (c === '\\') { i++; continue; }
          if (c === state || (c === '\n' && state !== '`')) state = null;
          continue;
        }
        if (!isStyle && c === '/' && n === '/') { state = 'line'; i++; }
        else if (c === '/' && n === '*') { state = 'block'; i++; }
        else if (c === '"' || c === "'" || c === '`') state = c;
      }
      return state !== null;
    }
    if (v.lastIndexOf('<!--') > v.lastIndexOf('-->')) return true;
    var lt = v.lastIndexOf('<'), gt = v.lastIndexOf('>');
    if (lt < gt) return true; // タグの外＝本文テキスト
    var tag = v.slice(lt), q = null;
    for (var j = 0; j < tag.length; j++) {
      var ch = tag[j];
      if (q) { if (ch === q) q = null; }
      else if (ch === '"' || ch === "'") q = ch;
    }
    return q !== null; // 属性値の中
  }
  function memberMatches(prefix, receiver) {
    var p = prefix.toLowerCase(), out = [], seen = {};
    var generic = ['getElementById', 'querySelector', 'querySelectorAll', 'createElement',
      'addEventListener', 'textContent', 'innerHTML', 'setAttribute', 'getAttribute', 'appendChild'];
    GENGO_WEB_COMPLETION_DATA.forEach(function (it) {
      var w = it[0], dot = w.lastIndexOf('.');
      if (dot > 0) {
        if (receiver && w.slice(0, dot) === receiver) {
          var suf = w.slice(dot + 1);
          if (suf.toLowerCase().indexOf(p) === 0 && suf.toLowerCase() !== p && !seen[suf]) {
            seen[suf] = 1; out.push([suf, it[1], it[2]]);
          }
        }
      } else if (generic.indexOf(w) >= 0) {
        if (w.toLowerCase().indexOf(p) === 0 && w.toLowerCase() !== p && !seen[w]) {
          seen[w] = 1; out.push(it);
        }
      }
    });
    out.sort(window.gengoCompletionSort);
    return out.slice(0, 30);
  }
  function refresh() {
    if (window.__gengoMode !== 'web') return;
    if (editor.selectionStart != null && inStringOrComment(editor.selectionStart)) { hide(); return; }
    renderBtn();
    if (!enabledNow()) { hide(); return; }
    if (suppress) { suppress = false; hide(); return; }
    var cw = currentWord();
    if (!cw) { hide(); return; }
    if (editor.value[cw.start - 1] === '.') {
      var recv = (editor.value.slice(0, cw.start - 1).match(/[A-Za-z_$][A-Za-z0-9_$.]*$/) || [''])[0];
      current = memberMatches(cw.word, recv);
    } else if (editor.value[cw.start - 1] === '<' ||
               (editor.value[cw.start - 1] === '/' && editor.value[cw.start - 2] === '<')) {
      // 「<」の後ろはタグ名だけを出す
      current = matches(cw.word).filter(function (it) { return it[1] === 'タグ' || it[1] === '最近'; });
    } else {
      current = matches(cw.word);
    }
    if (!current.length) { hide(); return; }
    sel = 0;
    render();
  }
  function confirm(item) {
    var cw = currentWord();
    if (!cw) { hide(); return; }
    var v = editor.value;
    editor.value = v.slice(0, cw.start) + item[0] + v.slice(cw.end);
    var np = cw.start + item[0].length;
    editor.selectionStart = editor.selectionEnd = np;
    suppress = true;
    hide();
    editor.focus();
    editor.dispatchEvent(new Event('input', { bubbles: true }));
  }
  editor.addEventListener('input', refresh);
  editor.addEventListener('click', refresh);
  editor.addEventListener('blur', function () { setTimeout(function () { if (window.__gengoMode === 'web') hide(); }, 150); });
  editor.addEventListener('keydown', function (e) {
    if (window.__gengoMode !== 'web' || !enabledNow() || !isShown()) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, current.length - 1); markSel(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); markSel(); }
    else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); confirm(current[sel]); }
    else if (e.key === 'Escape') { e.preventDefault(); hide(); }
  });
  btn.addEventListener('click', function () {
    try { localStorage.setItem('pychecker_completion', enabledNow() ? 'off' : 'on'); } catch (e) {}
    renderBtn();
    if (!enabledNow()) hide(); else refresh();
  });
  renderBtn();
})();

function gengoWebLoadState() {
  try {
    var raw = localStorage.getItem(GENGO_WEBFILES_KEY);
    if (raw) {
      var data = JSON.parse(raw);
      if (data && Array.isArray(data.tabs) && data.tabs.length) {
        var list = data.tabs.filter(function (t) { return t && typeof t.name === 'string'; })
          .map(function (t) { return { name: t.name, code: String(t.code || ''), hid: (typeof t.hid === 'string' && t.hid) ? t.hid : undefined }; });
        if (list.length) return { tabs: list, active: Math.min(Math.max(0, data.active | 0), list.length - 1) };
      }
    }
  } catch (e) {}
  return { tabs: [{ name: 'web_page', code: '' }], active: 0 };
}

function gengoWebApplyRibbon() {
  GENGO_WEB_PANELS.forEach(function (name) {
    var body = document.getElementById('panelBody-' + name);
    var head = document.querySelector('[data-webpanel-head="' + name + '"]');
    var open = (gengoMode === 'web' && name === gengoWebOpen);
    if (body) body.style.display = open ? '' : 'none';
    if (head) { head.setAttribute('aria-expanded', open ? 'true' : 'false'); head.classList.toggle('active', open); }
  });
}

var gengoWebPrevSaveTabs = saveTabs;
saveTabs = function () {
  if (gengoMode === 'web') {
    try {
      fileTabs[activeTab].code = editor.value;
      localStorage.setItem(GENGO_WEBFILES_KEY, JSON.stringify({ tabs: fileTabs, active: activeTab }));
    } catch (e) {}
  } else {
    gengoWebPrevSaveTabs();
  }
};
var gengoWebPrevRunFullCheck = runFullCheck;
runFullCheck = async function () {
  if (gengoMode === 'web') return gengoWebRunCheck();
  return gengoWebPrevRunFullCheck();
};

gengoApplyModeUI = function () {
  var isPy = gengoMode === 'python', isC = gengoMode === 'c', isWeb = gengoMode === 'web';
  document.getElementById('modeBtnPy').classList.toggle('active', isPy);
  document.getElementById('modeBtnC').classList.toggle('active', isC);
  document.getElementById('modeBtnWeb').classList.toggle('active', isWeb);
  document.querySelectorAll('[data-panel-head]').forEach(function (h) { h.style.display = isPy ? '' : 'none'; });
  document.querySelectorAll('[data-cpanel-head]').forEach(function (h) { h.style.display = isC ? '' : 'none'; });
  document.querySelectorAll('[data-webpanel-head]').forEach(function (h) { h.style.display = isWeb ? '' : 'none'; });
  var h1 = document.querySelector('header h1');
  if (h1) h1.textContent = '言語職人';
  document.title = '言語職人';
  editor.placeholder = isC
    ? 'ここにCのプログラムを貼り付けるか、書き込んでください'
    : isWeb
      ? 'ここにHTML（CSS・JavaScript）を貼り付けるか、書き込んでください'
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
  gengoRunEls.forEach(function (rec) { if (rec.el) rec.el.style.display = isPy ? rec.disp : 'none'; });
  fileOpenEl.accept = isC ? '.txt,.c,.h,text/plain' : (isWeb ? '.txt,.html,.htm,.css,.js,text/plain' : '.txt,.py,text/plain');
  var cl = document.getElementById('completionList');
  if (cl) cl.style.display = 'none';
  if (isC) {
    GENGO_PY_PANELS.forEach(function (name) {
      var b = document.getElementById('panelBody-' + name);
      if (b) b.style.display = 'none';
    });
    GENGO_WEB_PANELS.forEach(function (name) {
      var b = document.getElementById('panelBody-' + name);
      if (b) b.style.display = 'none';
    });
    gengoCApplyRibbon();
    document.getElementById('btnCWrap').textContent = document.getElementById('btnWrap').textContent;
  } else if (isWeb) {
    GENGO_PY_PANELS.forEach(function (name) {
      var b = document.getElementById('panelBody-' + name);
      if (b) b.style.display = 'none';
    });
    GENGO_C_PANELS.forEach(function (name) {
      var b = document.getElementById('panelBody-' + name);
      if (b) b.style.display = 'none';
    });
    gengoWebApplyRibbon();
    document.getElementById('btnWebWrap').textContent = document.getElementById('btnWrap').textContent;
  } else {
    GENGO_C_PANELS.forEach(function (name) {
      var b = document.getElementById('panelBody-' + name);
      if (b) b.style.display = 'none';
    });
    GENGO_WEB_PANELS.forEach(function (name) {
      var b = document.getElementById('panelBody-' + name);
      if (b) b.style.display = 'none';
    });
    gengoPyApplyRibbon(gengoPyRibbon);
    gengoSyncPyCompletionBtn();
  }
};

gengoSetMode = function (m) {
  if (m === gengoMode) return;
  if (m !== 'python' && m !== 'c' && m !== 'web') return;
  fileTabs[activeTab].code = editor.value;
  if (gengoMode === 'python') {
    gengoOrigSaveTabs();
    gengoPyTabs = fileTabs; gengoPyActive = activeTab;
    gengoPyRibbon = gengoCurrentPyRibbon();
  } else {
    saveTabs(); 
  }
  if (m === 'python') {
    fileTabs = gengoPyTabs || [{ name: 'python_program', code: '' }];
    activeTab = Math.min(gengoPyActive || 0, fileTabs.length - 1);
  } else if (m === 'c') {
    var cs = gengoCLoadState();
    fileTabs = cs.tabs; activeTab = cs.active;
  } else {
    var ws = gengoWebLoadState();
    fileTabs = ws.tabs; activeTab = ws.active;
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
  else if (m === 'c') { gengoCRunCheck(); }
  else { gengoWebRunCheck(); }
};

function gengoRenderWebSampleList() {
  var box = document.getElementById('webSampleList');
  if (!box) return;
  var samplePanel = document.getElementById('panelBody-websample');
  var sampleNote = samplePanel ? samplePanel.querySelector('.note') : null;
  if (sampleNote) {
    var catCount = {};
    var teiban = 0;
    GENGO_WEB_SAMPLES.forEach(function (sm) {
      catCount[sm.cat] = 1;
      if (sm.cat.indexOf('定番') >= 0) teiban++;
    });
    var noteText = 'ボタンを押すと新しいタブに入ります。定番' + teiban + '個＋生成サンプル' +
      (GENGO_WEB_SAMPLES.length - teiban) + '個（全' + GENGO_WEB_SAMPLES.length + '個、カテゴリ' +
      Object.keys(catCount).length + '種）があります。そのまま「▶ プレビューと実行」で動かして見ることもできます。';
    if (sampleNote.textContent !== noteText) sampleNote.textContent = noteText;
  }
  var catSel = document.getElementById('webSampleCat');
  var searchBox = document.getElementById('webSampleSearch');
  var countEl = document.getElementById('webSampleCount');
  if (catSel && !catSel.options.length) {
    var cats = [];
    GENGO_WEB_SAMPLES.forEach(function (s) {
      if (cats.indexOf(s.cat) < 0) cats.push(s.cat);
    });
    var all = document.createElement('option');
    all.value = '';
    all.textContent = 'すべてのカテゴリ（全' + GENGO_WEB_SAMPLES.length + '個）';
    catSel.appendChild(all);
    cats.forEach(function (c) {
      var n = GENGO_WEB_SAMPLES.filter(function (s) { return s.cat === c; }).length;
      var op = document.createElement('option');
      op.value = c;
      op.textContent = c + '（' + n + '個）';
      catSel.appendChild(op);
    });
    catSel.addEventListener('change', function () {
      if (searchBox) searchBox.value = '';
      gengoRenderWebSampleList();
    });
    if (searchBox) searchBox.addEventListener('input', function () {
      gengoWebSampleShown = window.GengoSampleSearch.PAGE_SIZE;
      gengoRenderWebSampleList();
    });
  }
  var cat = catSel ? catSel.value : '';
  var q = searchBox ? searchBox.value.trim() : '';
  box.innerHTML = '';
  if (q) {
    /* 名前・カテゴリだけでなく、コードの中の文字でも探す（全カテゴリ・関連度順） */
    var pool = GENGO_WEB_SAMPLES.map(function (sm) {
      return { name: sm.name, category: sm.cat, code: sm.code, ref: sm };
    });
    var results = window.GengoSampleSearch.searchSamples(q, pool);
    if (countEl) {
      countEl.textContent = '「' + q + '」：' + results.length + '個見つかりました（関連度順）' +
        (results.length > gengoWebSampleShown
          ? '／' + Math.min(gengoWebSampleShown, results.length) + '個を表示中' : '');
    }
    if (!results.length) {
      box.innerHTML = '<span class="note">「' + esc(q) + '」に合うサンプルはありませんでした。' +
        '別の言葉（例：時計、canvas、ゲーム）で探すか、検索欄を空にするとカテゴリごとに選べます。</span>';
      return;
    }
    results.slice(0, gengoWebSampleShown).forEach(function (result) {
      box.appendChild(window.GengoSampleSearch.resultElement(result, function () {
        addTab(result.ref.name, result.ref.code);
        if (gengoMode === 'web') gengoWebRunCheck();
        editor.focus();
      }));
    });
    var more = window.GengoSampleSearch.moreButton(
      Math.min(gengoWebSampleShown, results.length), results.length, function () {
        gengoWebSampleShown += window.GengoSampleSearch.PAGE_SIZE;
        gengoRenderWebSampleList();
      });
    if (more) box.appendChild(more);
    return;
  }
  var hits = GENGO_WEB_SAMPLES.filter(function (s) {
    if (cat && s.cat !== cat) return false;
    return true;
  });
  hits.slice(0, 300).forEach(function (s) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = '📄 ' + s.name;
    b.title = s.cat;
    b.style.background = 'var(--btn-bg)';
    b.addEventListener('click', function () {
      addTab(s.name, s.code);
      if (gengoMode === 'web') gengoWebRunCheck();
      editor.focus();
    });
    box.appendChild(b);
  });
  if (countEl) {
    countEl.textContent = hits.length + '個見つかりました' +
      (hits.length > 300 ? '（最初の300個を表示中。カテゴリや検索で絞ってください）' : '');
  }
}
var gengoWebSampleShown = 50;

document.getElementById('modeBtnWeb').addEventListener('click', function () { gengoSetMode('web'); });
document.querySelectorAll('[data-webpanel-head]').forEach(function (head) {
  head.addEventListener('click', function () {
    var name = head.getAttribute('data-webpanel-head');
    gengoWebOpen = (gengoWebOpen === name) ? '' : name;
    try { localStorage.setItem(GENGO_WEBRIBBON_KEY, gengoWebOpen); } catch (e) {}
    gengoWebApplyRibbon();
  });
});
document.getElementById('btnWebCheck').addEventListener('click', function () { gengoWebRunCheck(); });
document.getElementById('btnWebFix').addEventListener('click', function () {
  var before = editor.value;
  var r = gengoWithFormat(gengoWebFix(before), 'web');
  if (r.code !== before) {
    pushHistory(before);
    editor.value = r.code;
    pushHistory(r.code);
  }
  fixLogBox.style.display = 'block';
  fixLogBox.innerHTML = r.log.length
    ? '<b>🪄 訂正した内容</b><br>' + r.log.map(esc).join('<br>')
    : '自動で直せる所は見つかりませんでした。ヒントを見て手で直してみましょう。';
  editor.dispatchEvent(new Event('input', { bubbles: true }));
  gengoWebRunCheck();
});
document.getElementById('btnWebExplain').addEventListener('click', function () {
  var before = editor.value;
  if (!before.trim()) return;
  var after = gengoWebBuildExplained(before);
  if (after === before) return;
  pushHistory(before);
  editor.value = after;
  pushHistory(after);
  editor.dispatchEvent(new Event('input', { bubbles: true }));
  gengoWebRunCheck();
  editor.focus();
});
document.getElementById('btnWebFormat').addEventListener('click', function () {
  var before = editor.value;
  if (!before.trim()) return;
  var after = gengoWebFormat(before);
  if (after === before) return;
  pushHistory(before);
  editor.value = after;
  pushHistory(after);
  editor.dispatchEvent(new Event('input', { bubbles: true }));
  gengoWebRunCheck();
  editor.focus();
});

function gengoWebSaveHtml() {
  var name = (titleInput.value || 'web_page').replace(/[\\/:*?"<>|]/g, '_');
  if (!/\.html?$/i.test(name)) name += '.html';
  var blob = new Blob([editor.value], { type: 'text/html' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 2000);
}
document.getElementById('btnWebSaveHtml').addEventListener('click', function () { gengoWebSaveHtml(); });
document.getElementById('btnWebSave').addEventListener('click', function () { document.getElementById('btnSave').click(); });
document.getElementById('btnWebOpen').addEventListener('click', function () { document.getElementById('btnOpen').click(); });
document.getElementById('btnWebWrap').addEventListener('click', function () {
  document.getElementById('btnWrap').click();
  document.getElementById('btnWebWrap').textContent = document.getElementById('btnWrap').textContent;
});
document.getElementById('btnWebUndo').addEventListener('click', function () { document.getElementById('btnUndo').click(); });
document.getElementById('btnWebRedo').addEventListener('click', function () { document.getElementById('btnRedo').click(); });
document.getElementById('btnWebReset').addEventListener('click', function () { document.getElementById('btnReset').click(); });
document.getElementById('btnWebPreview').addEventListener('click', function () { gengoWebUpdatePreview(); });
document.getElementById('btnWebPreviewOpen').addEventListener('click', function () { gengoWebOpenPreviewTab(); });
document.getElementById('btnWebExportHtml').addEventListener('click', function () { gengoWebExportHtml(); });
document.getElementById('btnWebAutoPreview').addEventListener('click', function () {
  var next = gengoWebAutoPreviewEnabled() ? 'off' : 'on';
  try { localStorage.setItem(GENGO_WEB_AUTO_PREVIEW_KEY, next); } catch (e) {}
  gengoWebRenderAutoPreviewBtn();
  if (next === 'on') gengoWebUpdatePreview();
});
document.getElementById('btnWebRunJs').addEventListener('click', function () { gengoWebRunJs(); });

var gengoWebPreviewTimer = null;
editor.addEventListener('input', function () {
  if (window.__gengoMode !== 'web' || !gengoWebAutoPreviewEnabled()) return;
  if (gengoWebPreviewTimer) clearTimeout(gengoWebPreviewTimer);
  gengoWebPreviewTimer = setTimeout(function () { gengoWebUpdatePreview(); }, 800);
});
gengoWebRenderAutoPreviewBtn();

document.getElementById('btnManual').addEventListener('click', function () {
  var body = document.getElementById('manualBody');
  if (!body) return;
  var cur = document.getElementById(gengoMode === 'c' ? 'manualC' : (gengoMode === 'web' ? 'manualWeb' : 'manualPy'));
  var firstSec = body.querySelector('section');
  if (cur && firstSec && cur !== firstSec) body.insertBefore(cur, firstSec);
});
gengoRenderWebSampleList();

(function () {
  var saved = 'python';
  try { saved = localStorage.getItem(GENGO_MODE_KEY) || 'python'; } catch (e) {}
  if (saved === 'web' && gengoMode !== 'web') {
    gengoSetMode('web');
  } else if (gengoMode === 'web') {
    gengoApplyModeUI();
  }
})();
