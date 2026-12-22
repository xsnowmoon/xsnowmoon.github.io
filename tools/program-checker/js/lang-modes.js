/* Java／JavaScript／SQL／CSS モード（Ver.20261218-01）
   画面構成は Python モードと同じ（サンプル／チェックと編集／実行・プレビュー）。
   チェック・自動訂正・解説・入力補助（補完）は各言語に合わせて用意する。
   Java と SQL はブラウザ内に実行エンジンがないため、その旨と代替手順を表示する。
   JavaScript は sandbox 付きプレビューで実行し、CSS は見本ページへ適用して表示する。 */
'use strict';

var GENGO_LANGS = {
  java: {
    label: 'Java', icon: '☕', tabName: 'java_program', accept: '.txt,.java,text/plain',
    samples: function () { return GENGO_JAVA_SAMPLES; },
    runLabel: '▶ 実行のしかた',
    note: 'Javaのプログラムを貼り付けると、不具合の場所を色で知らせて、直し方のヒントを出します。チェックは入力するたびに自動でも行われます。<b>Javaの実行はブラウザの中ではできません</b>（動かすにはJDK／JVMという仕組みが必要です）。「▶ 実行のしかた」パネルに、自分のパソコンで動かす手順を表示します。',
    checkNote: '📌 チェックの内容：🔴 全角文字／カッコの対応／文字列・コメントの閉じ忘れ／条件の中の「=」。🟡 mainメソッドやクラスが見当たらない／文字列どうしの ==（equalsを使います）／文末のセミコロン忘れの疑い。',
    placeholder: 'ここにJavaのプログラムを貼り付けるか、書き込んでください'
  },
  javascript: {
    label: 'JavaScript', icon: '🟨', tabName: 'javascript_program', accept: '.txt,.js,.mjs,text/plain',
    samples: function () { return GENGO_JS_SAMPLES; },
    runLabel: '▶ 実行',
    note: 'JavaScriptのプログラムを貼り付けると、不具合の場所を色で知らせて、直し方のヒントを出します。チェックは入力するたびに自動でも行われます。「▶ 実行」パネルでは、console.logの出力と、documentで作った要素をsandbox付きの枠でそのまま動かして確認できます。',
    checkNote: '📌 チェックの内容：🔴 文法エラー（構文解析）／全角文字／カッコの対応／文字列・コメントの閉じ忘れ。🟡 varの使用（let／constがおすすめ）／== での比較（===がおすすめ）／条件の中の「=」。',
    placeholder: 'ここにJavaScriptのプログラムを貼り付けるか、書き込んでください'
  },
  sql: {
    label: 'SQL', icon: '🗄', tabName: 'sql_program', accept: '.txt,.sql,text/plain',
    samples: function () { return GENGO_SQL_SAMPLES; },
    runLabel: '▶ 実行のしかた',
    note: 'SQLを貼り付けると、不具合の場所を色で知らせて、直し方のヒントを出します。チェックは入力するたびに自動でも行われます。<b>SQLの実行はブラウザの中ではできません</b>（動かすにはデータベースの仕組みが必要です）。「▶ 実行のしかた」パネルに、自分のパソコンで試す手順を表示します。',
    checkNote: '📌 チェックの内容：🔴 全角文字／カッコの対応／文字列・コメントの閉じ忘れ。🟡 WHEREのないUPDATE／DELETE（全行が対象になります）／SELECTにFROMがない／文末のセミコロン忘れ／見慣れない文の始まり。',
    placeholder: 'ここにSQLを貼り付けるか、書き込んでください'
  },
  css: {
    label: 'CSS', icon: '🎨', tabName: 'css_style', accept: '.txt,.css,text/plain',
    samples: function () { return GENGO_CSS_SAMPLES; },
    runLabel: '▶ プレビュー',
    note: 'CSSを貼り付けると、不具合の場所を色で知らせて、直し方のヒントを出します。チェックは入力するたびに自動でも行われます。「▶ プレビュー」パネルでは、見本ページに今のCSSを適用して見た目を確認できます。',
    checkNote: '📌 チェックの内容：🔴 全角文字／波括弧の対応／コメントの閉じ忘れ／宣言のコロン忘れ・値の空欄。🟡 見慣れないプロパティ名（つづり間違いの疑い）／宣言末尾のセミコロン忘れ。',
    placeholder: 'ここにCSSを貼り付けるか、書き込んでください'
  }
};
var GENGO_LANG_KEYS = ['java', 'javascript', 'sql', 'css'];
function gengoIsLangMode(m) { return GENGO_LANG_KEYS.indexOf(m) >= 0; }

/* ---------- 入力補助（補完）データ：各言語用 ---------- */
var GENGO_LANG_COMPLETION = {
  java: [
    ['public', 'キーワード', 'どこからでも使える'], ['private', 'キーワード', 'クラスの中だけ'],
    ['protected', 'キーワード', '子クラスまで'], ['static', 'キーワード', 'クラスに属する'],
    ['final', 'キーワード', '変更できない'], ['class', 'キーワード', 'クラスを定義する'],
    ['interface', 'キーワード', '約束ごとを定義する'], ['extends', 'キーワード', '継承する'],
    ['implements', 'キーワード', 'インターフェースを実装する'], ['new', 'キーワード', 'インスタンスを作る'],
    ['return', 'キーワード', '結果を返す'], ['if', 'キーワード', '条件分岐'],
    ['else', 'キーワード', 'そうでない場合'], ['for', 'キーワード', '繰り返し'],
    ['while', 'キーワード', '条件が成り立つ間繰り返す'], ['switch', 'キーワード', '値で分ける'],
    ['case', 'キーワード', 'switchの候補'], ['break', 'キーワード', '抜ける'],
    ['continue', 'キーワード', '次の繰り返しへ'], ['try', 'キーワード', '例外に備える'],
    ['catch', 'キーワード', '例外を捕まえる'], ['finally', 'キーワード', '最後に必ず実行'],
    ['throw', 'キーワード', '例外を投げる'], ['throws', 'キーワード', '例外を宣言する'],
    ['void', '型', '戻り値なし'], ['int', '型', '整数'], ['long', '型', '大きい整数'],
    ['double', '型', '小数（倍精度）'], ['float', '型', '小数'], ['boolean', '型', '真偽値'],
    ['char', '型', '1文字'], ['String', '型', '文字列'], ['var', 'キーワード', '型を推測させる'],
    ['System.out.println', 'メソッド', '表示して改行する'], ['System.out.print', 'メソッド', '表示する'],
    ['System.out.printf', 'メソッド', '書式付きで表示する'],
    ['length', 'メンバー', '配列の要素数'], ['length()', 'メソッド', '文字列の長さ'],
    ['equals', 'メソッド', '中身が同じか比べる'], ['toString', 'メソッド', '文字列にする'],
    ['ArrayList', 'クラス', '大きさが変わるリスト'], ['HashMap', 'クラス', 'キーと値の対応表'],
    ['HashSet', 'クラス', '重複のない集合'], ['List', '型', 'リストの型'],
    ['Map', '型', '対応表の型'], ['Arrays', 'クラス', '配列の道具'],
    ['Math.max', 'メソッド', '大きい方'], ['Math.min', 'メソッド', '小さい方'],
    ['Math.random', 'メソッド', '0以上1未満の乱数'], ['Integer.parseInt', 'メソッド', '文字列を整数に'],
    ['Double.parseDouble', 'メソッド', '文字列を小数に'], ['String.valueOf', 'メソッド', '文字列に変換'],
    ['main', 'メソッド', 'プログラムの始まり'], ['args', '引数', 'コマンドライン引数'],
    ['this', 'キーワード', '自分自身'], ['super', 'キーワード', '親クラス'],
    ['null', 'キーワード', '何も指していない'], ['true', 'キーワード', '真'],
    ['false', 'キーワード', '偽'], ['instanceof', 'キーワード', '型を調べる'],
    ['enum', 'キーワード', '列挙型'], ['record', 'キーワード', 'データ保持クラス'],
    ['import', 'キーワード', 'ライブラリを読み込む'], ['package', 'キーワード', '所属グループ'],
    ['System.err.println', 'メソッド', 'エラー出力に表示して改行する'],
    ['System.err.print', 'メソッド', 'エラー出力に表示する（改行なし）'],
    ['String.format', 'メソッド', '書式付き文字列を作る（%5.2f など）'],
    ['String.join', 'メソッド', '区切り文字でつなげる'],
    ['substring', 'メソッド', '部分文字列を取り出す（開始・終了位置）'],
    ['indexOf', 'メソッド', '文字がある位置を調べる（開始位置指定可）'],
    ['split', 'メソッド', '区切って配列にする（回数指定可）'],
    ['replace', 'メソッド', '文字列を置き換える'],
    ['trim', 'メソッド', '前後の空白を除く'],
    ['startsWith', 'メソッド', '指定した文字で始まるか'],
    ['endsWith', 'メソッド', '指定した文字で終わるか'],
    ['contains', 'メソッド', '含まれているか'],
    ['Collections.sort', 'メソッド', 'リストを並び替える（逆順指定可）'],
    ['Collections.reverse', 'メソッド', 'リストを逆順にする'],
    ['Arrays.sort', 'メソッド', '配列を並び替える'],
    ['Math.pow', 'メソッド', 'べき乗'],
    ['Math.sqrt', 'メソッド', '平方根'],
    ['Math.floor', 'メソッド', '切り下げ'],
    ['Math.ceil', 'メソッド', '切り上げ'],
    ['Math.round', 'メソッド', '四捨五入'],
    ['Scanner', 'クラス', 'キーボード入力を読む'],
    ['nextInt', 'メソッド', '整数を読む（基数指定可）'],
    ['nextLine', 'メソッド', '1行読む'],
    ['nextDouble', 'メソッド', '小数を読む']
  ],
  javascript: [
    ['const', 'キーワード', '変更できない変数'], ['let', 'キーワード', '変更できる変数'],
    ['var', 'キーワード', '古い変数宣言（let／const推奨）'], ['function', 'キーワード', '関数を定義する'],
    ['return', 'キーワード', '結果を返す'], ['if', 'キーワード', '条件分岐'],
    ['else', 'キーワード', 'そうでない場合'], ['for', 'キーワード', '繰り返し'],
    ['while', 'キーワード', '条件が成り立つ間繰り返す'], ['switch', 'キーワード', '値で分ける'],
    ['case', 'キーワード', 'switchの候補'], ['break', 'キーワード', '抜ける'],
    ['continue', 'キーワード', '次の繰り返しへ'], ['class', 'キーワード', 'クラスを定義する'],
    ['extends', 'キーワード', '継承する'], ['new', 'キーワード', 'インスタンスを作る'],
    ['try', 'キーワード', '例外に備える'], ['catch', 'キーワード', '例外を捕まえる'],
    ['finally', 'キーワード', '最後に必ず実行'], ['throw', 'キーワード', '例外を投げる'],
    ['async', 'キーワード', '非同期関数'], ['await', 'キーワード', 'Promiseを待つ'],
    ['typeof', 'キーワード', '型を調べる'], ['instanceof', 'キーワード', '種類を調べる'],
    ['console.log', 'メソッド', 'コンソールに表示する'], ['console.error', 'メソッド', 'エラーを表示する'],
    ['document.querySelector', 'メソッド', '要素を1つ探す'],
    ['document.querySelectorAll', 'メソッド', '要素を全部探す'],
    ['document.getElementById', 'メソッド', 'idで要素を探す'],
    ['document.createElement', 'メソッド', '要素を作る'],
    ['addEventListener', 'メソッド', 'イベントに反応する'],
    ['appendChild', 'メソッド', '子要素を追加する'], ['textContent', 'プロパティ', '文字の中身'],
    ['innerHTML', 'プロパティ', 'HTMLの中身'], ['classList', 'プロパティ', 'クラスの操作'],
    ['length', 'プロパティ', '長さ・要素数'], ['push', 'メソッド', '配列の末尾に追加'],
    ['pop', 'メソッド', '配列の末尾を取り出す'], ['map', 'メソッド', '各要素を変換する'],
    ['filter', 'メソッド', '条件に合う要素を残す'], ['reduce', 'メソッド', '1つの値にまとめる'],
    ['forEach', 'メソッド', '各要素に処理をする'], ['find', 'メソッド', '条件に合う要素を探す'],
    ['includes', 'メソッド', '含まれているか'], ['join', 'メソッド', '文字列につなげる'],
    ['split', 'メソッド', '区切って配列にする'], ['trim', 'メソッド', '前後の空白を除く'],
    ['toFixed', 'メソッド', '小数点以下の桁数をそろえる'],
    ['Math.floor', 'メソッド', '切り捨て'], ['Math.ceil', 'メソッド', '切り上げ'],
    ['Math.round', 'メソッド', '四捨五入'], ['Math.random', 'メソッド', '0以上1未満の乱数'],
    ['Math.max', 'メソッド', '最大値'], ['Math.min', 'メソッド', '最小値'],
    ['JSON.stringify', 'メソッド', 'JSON文字列にする'], ['JSON.parse', 'メソッド', 'JSONを読み取る'],
    ['Number', '関数', '数値に変換する'], ['String', '関数', '文字列に変換する'],
    ['Boolean', '関数', '真偽値に変換する'], ['Array.isArray', 'メソッド', '配列かどうか'],
    ['Object.keys', 'メソッド', 'キーの一覧'], ['Object.values', 'メソッド', '値の一覧'],
    ['Promise', 'クラス', '非同期処理の約束'], ['setTimeout', '関数', '遅らせて実行する'],
    ['setInterval', '関数', '繰り返し実行する'], ['localStorage', 'オブジェクト', 'ブラウザに保存する'],
    ['fetch', '関数', 'ネットワークから取得する'], ['alert', '関数', 'ダイアログを出す'],
    ['true', 'キーワード', '真'], ['false', 'キーワード', '偽'],
    ['null', 'キーワード', '値がない'], ['undefined', 'キーワード', '未定義'],
    ['this', 'キーワード', '自分自身'], ['import', 'キーワード', '読み込む'],
    ['export', 'キーワード', '外へ出す'],
    ['console.warn', 'メソッド', '注意を表示する'],
    ['console.info', 'メソッド', '情報を表示する'],
    ['console.debug', 'メソッド', 'デバッグ情報を表示する'],
    ['console.table', 'メソッド', '表の形で表示する'],
    ['parseInt', '関数', '文字列を整数に（基数指定可：parseInt("ff",16)）'],
    ['parseFloat', '関数', '文字列を小数に'],
    ['slice', 'メソッド', '一部を取り出す（開始・終了位置）'],
    ['splice', 'メソッド', '要素を消す・入れる（位置・個数指定）'],
    ['sort', 'メソッド', '並び替える（比べ方を指定可）'],
    ['reverse', 'メソッド', '逆順にする'],
    ['indexOf', 'メソッド', '値がある位置を調べる（開始位置指定可）'],
    ['lastIndexOf', 'メソッド', '値がある最後の位置を調べる'],
    ['padStart', 'メソッド', '左を埋めて桁数をそろえる'],
    ['padEnd', 'メソッド', '右を埋めて桁数をそろえる'],
    ['replace', 'メソッド', '文字列を置き換える'],
    ['replaceAll', 'メソッド', '文字列を全部置き換える'],
    ['startsWith', 'メソッド', '指定した文字で始まるか'],
    ['endsWith', 'メソッド', '指定した文字で終わるか'],
    ['toUpperCase', 'メソッド', '大文字にする'],
    ['toLowerCase', 'メソッド', '小文字にする'],
    ['Object.entries', 'メソッド', 'キーと値の組一覧'],
    ['Object.assign', 'メソッド', 'オブジェクトをまとめる'],
    ['Array.from', 'メソッド', '配列に変換する'],
    ['once', 'オプション', 'addEventListenerで1回だけ反応させる'],
    ['passive', 'オプション', 'addEventListenerでスクロールを止めない指定'],
    ['capture', 'オプション', 'addEventListenerで捕捉段階に反応させる'],
    ['method', 'オプション', 'fetchの送信方法（GET／POSTなど）'],
    ['headers', 'オプション', 'fetchのヘッダー指定'],
    ['body', 'オプション', 'fetchで送る中身']
  ],
  sql: [
    ['SELECT', 'キーワード', '行を取り出す'], ['FROM', 'キーワード', '対象の表'],
    ['WHERE', 'キーワード', '条件で絞る'], ['ORDER BY', 'キーワード', '並べ替える'],
    ['GROUP BY', 'キーワード', 'グループごとに集計'], ['HAVING', 'キーワード', '集計後に絞る'],
    ['LIMIT', 'キーワード', '件数を制限する'], ['OFFSET', 'キーワード', '読み飛ばす件数'],
    ['INSERT INTO', 'キーワード', '行を追加する'], ['VALUES', 'キーワード', '追加する値'],
    ['UPDATE', 'キーワード', '行を更新する'], ['SET', 'キーワード', '更新する値'],
    ['DELETE FROM', 'キーワード', '行を削除する'], ['CREATE TABLE', 'キーワード', '表を作る'],
    ['ALTER TABLE', 'キーワード', '表を変更する'], ['DROP TABLE', 'キーワード', '表を削除する'],
    ['CREATE INDEX', 'キーワード', '索引を作る'], ['CREATE VIEW', 'キーワード', 'ビューを作る'],
    ['PRIMARY KEY', 'キーワード', '主キー'], ['FOREIGN KEY', 'キーワード', '外部キー'],
    ['REFERENCES', 'キーワード', '参照先'], ['NOT NULL', 'キーワード', '空欄を禁止'],
    ['DEFAULT', 'キーワード', '既定値'], ['UNIQUE', 'キーワード', '重複を禁止'],
    ['JOIN', 'キーワード', '表を結合する'], ['LEFT JOIN', 'キーワード', '左の表を全部出す'],
    ['INNER JOIN', 'キーワード', '両方にある行だけ'], ['ON', 'キーワード', '結合の条件'],
    ['AS', 'キーワード', '別名を付ける'], ['DISTINCT', 'キーワード', '重複を除く'],
    ['CASE', 'キーワード', '条件で分ける'], ['WHEN', 'キーワード', 'CASEの条件'],
    ['THEN', 'キーワード', 'CASEの結果'], ['ELSE', 'キーワード', 'CASEのその他'],
    ['END', 'キーワード', 'CASEの終わり'], ['AND', 'キーワード', '両方成り立つ'],
    ['OR', 'キーワード', 'どちらか成り立つ'], ['NOT', 'キーワード', '否定'],
    ['IN', 'キーワード', '候補のどれか'], ['BETWEEN', 'キーワード', '範囲の中'],
    ['LIKE', 'キーワード', 'あいまい検索'], ['IS NULL', 'キーワード', '空欄かどうか'],
    ['IS NOT NULL', 'キーワード', '空欄でないか'], ['ASC', 'キーワード', '小さい順'],
    ['DESC', 'キーワード', '大きい順'], ['COUNT', '関数', '件数を数える'],
    ['SUM', '関数', '合計'], ['AVG', '関数', '平均'], ['MAX', '関数', '最大値'],
    ['MIN', '関数', '最小値'], ['COALESCE', '関数', '空欄なら代わりの値'],
    ['UNION', 'キーワード', '結果を合わせる'], ['UNION ALL', 'キーワード', '重複も含めて合わせる'],
    ['BEGIN TRANSACTION', 'キーワード', '一括処理の開始'], ['COMMIT', 'キーワード', '確定する'],
    ['ROLLBACK', 'キーワード', '取り消す'], ['INTEGER', '型', '整数'],
    ['TEXT', '型', '文字列'], ['REAL', '型', '小数'], ['BLOB', '型', 'バイナリ'],
    ['ADD COLUMN', 'キーワード', '列を追加する'],
    ['ROUND', '関数', '四捨五入する（桁数指定可）'],
    ['LENGTH', '関数', '文字列の長さ'],
    ['SUBSTR', '関数', '部分文字列を取り出す（開始・長さ）'],
    ['REPLACE', '関数', '文字列を置き換える'],
    ['TRIM', '関数', '前後の空白を除く'],
    ['UPPER', '関数', '大文字にする'],
    ['LOWER', '関数', '小文字にする'],
    ['ABS', '関数', '絶対値'],
    ['CAST', '関数', '型を変換する'],
    ['DATE', '関数', '日付を取り出す'],
    ['CURRENT_TIMESTAMP', '関数', '現在の日時'],
    ['EXISTS', 'キーワード', '行があるかどうか'],
    ['ALL', 'キーワード', '全部に当てはまるか'],
    ['ANY', 'キーワード', 'どれかに当てはまるか'],
    ['CHECK', 'キーワード', '値の条件を決める'],
    ['AUTOINCREMENT', 'キーワード', '番号を自動で増やす']
  ],
  css: [
    ['color', 'プロパティ', '文字の色'], ['background', 'プロパティ', '背景'],
    ['background-color', 'プロパティ', '背景色'], ['font-size', 'プロパティ', '文字の大きさ'],
    ['font-family', 'プロパティ', '書体'], ['font-weight', 'プロパティ', '文字の太さ'],
    ['line-height', 'プロパティ', '行の高さ'], ['text-align', 'プロパティ', '文字の寄せ'],
    ['text-decoration', 'プロパティ', '下線など'], ['letter-spacing', 'プロパティ', '文字の間隔'],
    ['margin', 'プロパティ', '外側の余白'], ['padding', 'プロパティ', '内側の余白'],
    ['border', 'プロパティ', '枠線'], ['border-radius', 'プロパティ', '角の丸み'],
    ['width', 'プロパティ', '幅'], ['height', 'プロパティ', '高さ'],
    ['max-width', 'プロパティ', '最大の幅'], ['min-height', 'プロパティ', '最小の高さ'],
    ['display', 'プロパティ', '表示のしかた'], ['flex', '値', '横並びの配置'],
    ['grid', '値', '格子の配置'], ['block', '値', 'ブロック表示'],
    ['inline-block', '値', '横に並ぶ箱'], ['none', '値', '表示しない'],
    ['justify-content', 'プロパティ', '主軸方向の寄せ'], ['align-items', 'プロパティ', '交差軸方向の寄せ'],
    ['gap', 'プロパティ', 'すき間'], ['flex-wrap', 'プロパティ', '折り返し'],
    ['grid-template-columns', 'プロパティ', '列の幅'], ['grid-template-rows', 'プロパティ', '行の高さ'],
    ['position', 'プロパティ', '配置の基準'], ['relative', '値', '元の位置が基準'],
    ['absolute', '値', '親を基準に置く'], ['fixed', '値', '画面に固定'],
    ['sticky', '値', 'スクロールで貼り付く'], ['top', 'プロパティ', '上からの位置'],
    ['left', 'プロパティ', '左からの位置'], ['right', 'プロパティ', '右からの位置'],
    ['bottom', 'プロパティ', '下からの位置'], ['z-index', 'プロパティ', '重なりの順'],
    ['overflow', 'プロパティ', 'あふれたとき'], ['box-sizing', 'プロパティ', '大きさの計算方法'],
    ['box-shadow', 'プロパティ', '箱の影'], ['opacity', 'プロパティ', '不透明度'],
    ['cursor', 'プロパティ', 'マウスの形'], ['transition', 'プロパティ', '変化のアニメーション'],
    ['transform', 'プロパティ', '回転・拡大・移動'], ['animation', 'プロパティ', 'アニメーション'],
    ['object-fit', 'プロパティ', '画像の収め方'], ['aspect-ratio', 'プロパティ', '縦横比'],
    ['list-style', 'プロパティ', '箇条書きの印'], ['border-collapse', 'プロパティ', '表の枠線の重ね方'],
    ['vertical-align', 'プロパティ', '縦の寄せ'], ['white-space', 'プロパティ', '空白と折り返し'],
    ['word-break', 'プロパティ', '単語の途中での改行'], ['outline', 'プロパティ', '外側の輪郭'],
    ['@media', 'ルール', '画面幅などで切り替える'], ['@keyframes', 'ルール', 'アニメーションの動き'],
    ['@container', 'ルール', '親の幅で切り替える'], [':hover', '疑似クラス', 'マウスを乗せたとき'],
    [':focus', '疑似クラス', 'フォーカスしたとき'], [':focus-visible', '疑似クラス', 'キーボード操作のとき'],
    [':nth-child', '疑似クラス', '何番目の要素か'], ['::before', '疑似要素', '要素の前に飾る'],
    ['::after', '疑似要素', '要素の後に飾る'], [':root', '疑似クラス', '文書全体の基準'],
    ['var', '関数', 'CSS変数を使う'], ['calc', '関数', '計算する'],
    ['min', '関数', '小さい方'], ['max', '関数', '大きい方'],
    ['clamp', '関数', '範囲内に収める'], ['linear-gradient', '関数', '直線のグラデーション'],
    ['rgba', '関数', '透明度付きの色'],
    ['hsl', '関数', '色相・彩度・明度で色を指定'],
    ['repeat', '関数', 'gridの列・行を繰り返す'],
    ['minmax', '関数', 'gridの最小・最大の大きさ'],
    ['translate', '関数', '位置をずらす'],
    ['rotate', '関数', '回転させる'],
    ['scale', '関数', '拡大・縮小する'],
    ['flex-direction', 'プロパティ', '並ぶ向き'],
    ['flex-grow', 'プロパティ', '伸びる割合'],
    ['order', 'プロパティ', '表示順'],
    ['text-overflow', 'プロパティ', 'あふれた文字の表示'],
    ['overflow-x', 'プロパティ', '横にはみ出したとき'],
    ['overflow-y', 'プロパティ', '縦にはみ出したとき'],
    ['max-height', 'プロパティ', '最大の高さ'],
    ['min-width', 'プロパティ', '最小の幅'],
    ['font-style', 'プロパティ', '斜体など'],
    ['background-size', 'プロパティ', '背景画像の大きさ'],
    ['background-position', 'プロパティ', '背景画像の位置'],
    ['border-color', 'プロパティ', '枠線の色'],
    ['border-width', 'プロパティ', '枠線の太さ'],
    ['outline-offset', 'プロパティ', '輪郭の離れ具合'],
    ['pointer-events', 'プロパティ', 'マウス反応の有無'],
    ['user-select', 'プロパティ', '文字選択の可否'],
    ['scroll-behavior', 'プロパティ', 'スクロールの動き'],
    ['@import', 'ルール', '別のCSSを読み込む'],
    ['@font-face', 'ルール', '書体を読み込む'],
    [':first-child', '疑似クラス', '最初の要素'],
    [':last-child', '疑似クラス', '最後の要素'],
    [':not', '疑似クラス', '当てはまらない要素'],
    [':disabled', '疑似クラス', '使えない状態'],
    [':checked', '疑似クラス', 'チェックされた状態']
  ]
};

/* ---------- パネル（Pythonと同じ構成）を組み立てる ---------- */
var gengoLangOpen = {};
GENGO_LANG_KEYS.forEach(function (key) {
  var saved = '';
  try { saved = localStorage.getItem('pychecker_ribbon_' + key) || ''; } catch (e) {}
  gengoLangOpen[key] = (['sample', 'edit', 'run'].indexOf(saved) >= 0) ? saved : '';
});

function gengoLangEl(tag, cls, text) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

(function buildLangPanels() {
  var tabsNav = document.querySelector('.ribbon-tabs');
  var band = document.querySelector('.ribbon-band');
  if (!tabsNav || !band) return;
  var txtHead = tabsNav.querySelector('[data-txtpanel-head="txthelp"]');
  var emojiBody = document.getElementById('panelBody-emoji');

  GENGO_LANG_KEYS.forEach(function (key) {
    var conf = GENGO_LANGS[key];
    [['sample', '📚 サンプル'], ['edit', '✔ チェックと編集'], ['run', conf.runLabel]].forEach(function (pair) {
      var head = gengoLangEl('button', 'panel-head');
      head.type = 'button';
      head.setAttribute('data-langpanel-head', key + '-' + pair[0]);
      head.setAttribute('aria-expanded', 'false');
      head.setAttribute('aria-controls', 'panelBody-' + key + pair[0]);
      head.style.display = 'none';
      head.appendChild(gengoLangEl('span', '', pair[1]));
      if (txtHead) tabsNav.insertBefore(head, txtHead);
      else tabsNav.appendChild(head);
      head.addEventListener('click', function () {
        gengoLangOpen[key] = (gengoLangOpen[key] === pair[0]) ? '' : pair[0];
        try { localStorage.setItem('pychecker_ribbon_' + key, gengoLangOpen[key]); } catch (e) {}
        gengoLangApplyRibbon();
      });
    });

    /* サンプルパネル */
    var sampleBody = gengoLangEl('div', 'panel-body');
    sampleBody.id = 'panelBody-' + key + 'sample';
    sampleBody.style.display = 'none';
    var sRow = gengoLangEl('div', 'row');
    var sLabel = gengoLangEl('span', '', '📚 サンプル集：');
    sLabel.style.cssText = 'font-size:13.5px;font-weight:700;color:var(--text);';
    var sNote = gengoLangEl('span', 'note',
      'ボタンを押すと新しいタブに入ります。サンプルはこのツール用に新しく書いた短いコードで、基礎から順に並んでいます。名前・コードの中の文字でも探せます。');
    sRow.appendChild(sLabel);
    sRow.appendChild(sNote);
    var sRow2 = gengoLangEl('div', 'row');
    var search = document.createElement('input');
    search.id = key + 'SampleSearch';
    search.type = 'search';
    search.placeholder = '名前・コードで探す';
    search.style.cssText = 'padding:6px 10px;border:1.5px solid var(--border);border-radius:6px;font-size:14px;background:var(--surface);color:var(--text);';
    var count = gengoLangEl('span', 'note');
    count.id = key + 'SampleCount';
    sRow2.appendChild(search);
    sRow2.appendChild(count);
    var list = gengoLangEl('div', 'row');
    list.id = key + 'SampleList';
    sampleBody.appendChild(sRow);
    sampleBody.appendChild(sRow2);
    sampleBody.appendChild(list);

    /* チェックと編集パネル */
    var editBody = gengoLangEl('div', 'panel-body');
    editBody.id = 'panelBody-' + key + 'edit';
    editBody.style.display = 'none';
    var eNote = gengoLangEl('p', 'note');
    eNote.style.marginTop = '0';
    eNote.innerHTML = conf.note;
    editBody.appendChild(eNote);
    var eRow = gengoLangEl('div', 'row');
    function mkBtn(id, label, bg) {
      var b = gengoLangEl('button', '', label);
      b.type = 'button';
      b.id = id;
      if (bg) b.style.background = 'var(--btn-bg)';
      eRow.appendChild(b);
      return b;
    }
    mkBtn('btn' + key + 'Check', '🔍 チェックする');
    mkBtn('btn' + key + 'Fix', '🪄 自動訂正');
    mkBtn('btn' + key + 'Explain', '📖 解説');
    mkBtn('btn' + key + 'Save', '💾 内容をtxt保存');
    mkBtn('btn' + key + 'Open', '📂 ファイルを開く', true);
    var share = mkBtn('', '🔗 共有リンク', true);
    share.className = 'btnShareMode';
    share.title = '今のタブの内容とモードを埋め込んだ共有リンクをコピーします';
    mkBtn('btn' + key + 'Wrap', '↩ 折り返し：OFF', true);
    mkBtn('btn' + key + 'Undo', '⏪ 戻る');
    mkBtn('btn' + key + 'Redo', '⏩ 進む');
    mkBtn('btn' + key + 'Reset', '🗑 リセット');
    var status = gengoLangEl('span', '');
    status.id = key + 'CheckStatus';
    eRow.appendChild(status);
    editBody.appendChild(eRow);
    var eRow2 = gengoLangEl('div', '');
    eRow2.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 6px;';
    eRow2.appendChild(gengoLangEl('span', 'note',
      '📏 表示行数はタイトルバーの「⚙ 設定」から変更できます（全モード共通）。'));
    var compBtn = gengoLangEl('button', '', '補助表示：ON');
    compBtn.type = 'button';
    compBtn.id = 'btn' + key + 'Completion';
    compBtn.title = 'コード入力中の候補表示（入力補助）の ON／OFF を切り替えます（他のモードと共通の設定です）';
    eRow2.appendChild(compBtn);
    editBody.appendChild(eRow2);
    editBody.appendChild(gengoLangEl('p', 'note', conf.checkNote));

    /* 実行／プレビューパネル */
    var runBody = gengoLangEl('div', 'panel-body');
    runBody.id = 'panelBody-' + key + 'run';
    runBody.style.display = 'none';
    var rRow = gengoLangEl('div', 'row');
    var runBtn = gengoLangEl('button', '',
      key === 'javascript' ? '▶ 実行する' : key === 'css' ? '🖥 プレビュー' : '▶ 実行のしかたを表示');
    runBtn.type = 'button';
    runBtn.id = 'btn' + key + 'Run';
    rRow.appendChild(runBtn);
    var rNote = gengoLangEl('span', 'note',
      key === 'javascript'
        ? 'console.logの出力と、documentで作った要素を、下の枠でそのまま動かして確認できます（sandbox付き）。'
        : key === 'css'
          ? '見本ページに今のCSSを適用して表示します。クラス名が合う部分に効きます（.card、.button、.toolbar、.cards、.hero、.notice、.steps、.log、.quote、.profile-card、.gallery、.center-box など）。'
          : key === 'java'
            ? 'Javaはブラウザの中では実行できません。自分のパソコンで動かす手順を表示します。'
            : 'SQLはブラウザの中では実行できません。自分のパソコンで試す手順を表示します。');
    rRow.appendChild(rNote);
    runBody.appendChild(rRow);
    if (key === 'javascript' || key === 'css') {
      var frame = document.createElement('iframe');
      frame.id = key + 'PreviewFrame';
      frame.title = conf.label + 'プレビュー';
      frame.setAttribute('sandbox', key === 'javascript' ? 'allow-scripts' : '');
      frame.style.cssText = 'width:100%;height:340px;border:1.5px solid var(--border);border-radius:8px;background:#fff;';
      runBody.appendChild(frame);
    }
    var out = gengoLangEl('pre', '');
    out.id = key + 'RunOutput';
    out.style.cssText = 'white-space:pre-wrap;word-break:break-word;';
    out.textContent = key === 'javascript'
      ? '「▶ 実行する」を押すと、ここに案内が出て、下の枠で動きます。'
      : key === 'css'
        ? '「🖥 プレビュー」を押すと、見本ページにCSSが適用されます。'
        : '「▶ 実行のしかたを表示」を押すと、手順が出ます。';
    runBody.appendChild(out);

    [sampleBody, editBody, runBody].forEach(function (body) {
      if (emojiBody) band.insertBefore(body, emojiBody);
      else band.appendChild(body);
    });
  });
})();

function gengoLangApplyRibbon() {
  GENGO_LANG_KEYS.forEach(function (key) {
    ['sample', 'edit', 'run'].forEach(function (name) {
      var body = document.getElementById('panelBody-' + key + name);
      var head = document.querySelector('[data-langpanel-head="' + key + '-' + name + '"]');
      var open = (gengoMode === key && gengoLangOpen[key] === name);
      if (body) body.style.display = open ? '' : 'none';
      if (head) {
        head.style.display = (gengoMode === key) ? '' : 'none';
        head.setAttribute('aria-expanded', open ? 'true' : 'false');
        head.classList.toggle('active', open);
      }
    });
  });
}

/* ---------- タブの保存・読み込み ---------- */
function gengoLangLoadState(key) {
  try {
    var raw = localStorage.getItem('pychecker_' + key + 'files');
    if (raw) {
      var data = JSON.parse(raw);
      if (data && Array.isArray(data.tabs) && data.tabs.length) {
        var list = data.tabs.filter(function (t) { return t && typeof t.name === 'string'; })
          .map(function (t) {
            return { name: t.name, code: String(t.code || ''),
              hid: (typeof t.hid === 'string' && t.hid) ? t.hid : undefined };
          });
        if (list.length) {
          return { tabs: list, active: Math.min(Math.max(0, data.active | 0), list.length - 1) };
        }
      }
    }
  } catch (e) {}
  return { tabs: [{ name: GENGO_LANGS[key].tabName, code: '' }], active: 0 };
}

var gengoLangPrevSaveTabs = saveTabs;
saveTabs = function () {
  if (gengoIsLangMode(gengoMode)) {
    try {
      fileTabs[activeTab].code = editor.value;
      localStorage.setItem('pychecker_' + gengoMode + 'files',
        JSON.stringify({ tabs: fileTabs, active: activeTab }));
    } catch (e) {}
  } else {
    gengoLangPrevSaveTabs();
  }
};
var gengoLangPrevRunFullCheck = runFullCheck;
runFullCheck = async function () {
  if (gengoIsLangMode(gengoMode)) return gengoLangRunCheck(gengoMode);
  return gengoLangPrevRunFullCheck();
};

var gengoLangPrevApplyModeUI = gengoApplyModeUI;
gengoApplyModeUI = function () {
  gengoLangPrevApplyModeUI();
  var isLang = gengoIsLangMode(gengoMode);
  /* モードボタン（既存＋新規）の選択状態をそろえる */
  var btnMap = { python: 'modeBtnPy', c: 'modeBtnC', web: 'modeBtnWeb', kotlin: 'modeBtnKt',
    java: 'modeBtnJava', javascript: 'modeBtnJs', sql: 'modeBtnSql', css: 'modeBtnCss',
    text: 'modeBtnTxt', binary: 'modeBtnBin' };
  Object.keys(btnMap).forEach(function (m) {
    var b = document.getElementById(btnMap[m]);
    if (b) b.classList.toggle('active', gengoMode === m);
  });
  if (isLang) {
    var conf = GENGO_LANGS[gengoMode];
    /* 他モードのパネル見出し・本体を隠す */
    ['[data-panel-head]', '[data-cpanel-head]', '[data-webpanel-head]',
     '[data-ktpanel-head]', '[data-txtpanel-head]', '[data-binpanel-head]'].forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (h) { h.style.display = 'none'; });
    });
    document.querySelectorAll('.ribbon-band > .panel-body').forEach(function (body) {
      if (body.id.indexOf('panelBody-' + gengoMode) !== 0 && body.id !== 'panelBody-emoji') {
        body.style.display = 'none';
      }
    });
    editor.placeholder = conf.placeholder;
    try { fileOpenEl.accept = conf.accept; } catch (e) {}
    var wrapBtn = document.getElementById('btn' + gengoMode + 'Wrap');
    var baseWrap = document.getElementById('btnWrap');
    if (wrapBtn && baseWrap) wrapBtn.textContent = baseWrap.textContent;
    gengoLangSyncCompletionBtns();
  }
  gengoLangApplyRibbon();
};

var gengoLangPrevSetMode = gengoSetMode;
gengoSetMode = function (m) {
  if (m === gengoMode) return;
  var curIsFile = (gengoMode === 'text' || gengoMode === 'binary');
  var nextIsFile = (m === 'text' || m === 'binary');
  if (!gengoIsLangMode(m) && !gengoIsLangMode(gengoMode)) {
    gengoLangPrevSetMode(m);
    return;
  }
  if (curIsFile) {
    /* テキスト／バイナリからは、いったん戻り先モードへ戻ってから切り替える。
       既存の切替は新モードを知らないため、ここで戻り先を復元する */
    var back = (typeof gengoFileBackMode !== 'undefined' && gengoFileBackMode) || 'python';
    gengoMode = back;
    window.__gengoMode = back;
    if (m === back) {
      try { localStorage.setItem(GENGO_MODE_KEY, m); } catch (e) {}
      gengoApplyModeUI();
      runFullCheck();
      return;
    }
    gengoSetMode(m);
    return;
  }
  if (nextIsFile) {
    gengoLangPrevSetMode(m);
    return;
  }
  /* コード系どうしの切り替え */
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
    var cs = gengoCLoadState(); fileTabs = cs.tabs; activeTab = cs.active;
  } else if (m === 'web') {
    var ws = gengoWebLoadState(); fileTabs = ws.tabs; activeTab = ws.active;
  } else if (m === 'kotlin') {
    var ks = gengoKtLoadState(); fileTabs = ks.tabs; activeTab = ks.active;
  } else {
    var ls = gengoLangLoadState(m); fileTabs = ls.tabs; activeTab = ls.active;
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
  runFullCheck();
};

/* ---------- 文字列・コメントを伏せた骨格 ---------- */
function gengoLangMask(code, key) {
  var src = String(code || '');
  var out = src.split('');
  var errors = [];
  var i = 0, line = 1;
  function blank(j) { if (j < out.length && out[j] !== '\n') out[j] = ' '; }
  while (i < src.length) {
    var c = src[i], n = src[i + 1] || '';
    if (c === '\n') { line++; i++; continue; }
    if ((key === 'java' || key === 'javascript') && c === '/' && n === '/') {
      while (i < src.length && src[i] !== '\n') { blank(i); i++; }
      continue;
    }
    if (key === 'sql' && c === '-' && n === '-') {
      while (i < src.length && src[i] !== '\n') { blank(i); i++; }
      continue;
    }
    if (key !== 'sql' && c === '/' && n === '*') {
      var startLine = line;
      blank(i); blank(i + 1); i += 2;
      var closed = false;
      while (i < src.length) {
        if (src[i] === '*' && src[i + 1] === '/') {
          blank(i); blank(i + 1); i += 2; closed = true; break;
        }
        if (src[i] === '\n') line++; else blank(i);
        i++;
      }
      if (!closed) errors.push({ line: startLine, title: 'コメント（/* 〜 */）が閉じていません',
        hint: '/* で始めたコメントは */ で閉じます。' });
      continue;
    }
    if (key === 'sql' && c === '/' && n === '*') {
      var sLine = line;
      blank(i); blank(i + 1); i += 2;
      var closed2 = false;
      while (i < src.length) {
        if (src[i] === '*' && src[i + 1] === '/') {
          blank(i); blank(i + 1); i += 2; closed2 = true; break;
        }
        if (src[i] === '\n') line++; else blank(i);
        i++;
      }
      if (!closed2) errors.push({ line: sLine, title: 'コメント（/* 〜 */）が閉じていません',
        hint: '/* で始めたコメントは */ で閉じます。' });
      continue;
    }
    if (key === 'java' && src.substr(i, 3) === '"""') {
      var rawStart = line;
      var rawEnd = src.indexOf('"""', i + 3);
      var stop = (rawEnd < 0) ? src.length : rawEnd + 3;
      for (var r = i; r < stop; r++) {
        if (src[r] === '\n') line++; else blank(r);
      }
      if (rawEnd < 0) errors.push({ line: rawStart, title: 'テキストブロック（"""）が閉じていません',
        hint: '""" で始めたら、もう一度 """ を書いて閉じます。' });
      i = stop;
      continue;
    }
    if (c === '"' || c === "'" || (key === 'javascript' && c === '`')) {
      /* SQLでは ' が文字列、" は名前の引用。Javaでは ' が文字、" が文字列 */
      var quote = c, qLine = line;
      blank(i); i++;
      var qClosed = false;
      while (i < src.length) {
        var ch = src[i];
        if (ch === '\\' && key !== 'sql') { blank(i); if (i + 1 < src.length) blank(i + 1); i += 2; continue; }
        if (ch === quote) {
          if (key === 'sql' && src[i + 1] === quote) { blank(i); blank(i + 1); i += 2; continue; }
          blank(i); i++; qClosed = true; break;
        }
        if (ch === '\n') {
          if (key === 'javascript' && quote === '`') { line++; i++; continue; }
          break;
        }
        blank(i); i++;
      }
      if (!qClosed) {
        errors.push({ line: qLine,
          title: (key === 'sql' ? '文字列' : quote === "'" && key === 'java' ? '文字リテラル' : '文字列') +
            'が閉じていません',
          hint: '行の終わりまでに ' + quote + ' がもう1つ必要です。同じ記号で囲みましょう。' });
      }
      continue;
    }
    i++;
  }
  return { masked: out.join(''), errors: errors };
}

function gengoLangLineOf(text, idx) {
  return text.slice(0, idx).split('\n').length;
}

/* ---------- チェック ---------- */
var GENGO_CSS_PROPS = {};
('color background background-color background-image background-size background-position ' +
 'font font-size font-family font-weight font-style line-height letter-spacing text-align ' +
 'text-decoration text-transform text-indent text-shadow white-space word-break overflow-wrap ' +
 'margin margin-top margin-right margin-bottom margin-left padding padding-top padding-right ' +
 'padding-bottom padding-left border border-top border-right border-bottom border-left ' +
 'border-color border-width border-style border-radius outline outline-offset width height ' +
 'max-width max-height min-width min-height display visibility opacity position top left right ' +
 'bottom z-index float clear overflow overflow-x overflow-y box-sizing box-shadow cursor ' +
 'flex flex-direction flex-wrap flex-grow flex-shrink flex-basis justify-content align-items ' +
 'align-content align-self gap row-gap column-gap grid grid-template-columns grid-template-rows ' +
 'grid-column grid-row grid-area place-items place-content order transition transform ' +
 'transform-origin animation animation-name animation-duration animation-delay ' +
 'animation-iteration-count object-fit object-position aspect-ratio list-style list-style-type ' +
 'border-collapse border-spacing vertical-align content pointer-events user-select resize ' +
 'container-type backdrop-filter filter clip-path src unicode-range').split(/\s+/)
 .forEach(function (w) { GENGO_CSS_PROPS[w] = true; });
/* CSSモードの候補もWebモードのCSS辞書（438件）にそろえる */
if (typeof GENGO_WEB_CSS_PROPS !== 'undefined' && GENGO_LANG_COMPLETION.css) {
  var __cssKnown = {};
  GENGO_LANG_COMPLETION.css.forEach(function (e) { __cssKnown[e[0]] = true; });
  Object.keys(GENGO_WEB_CSS_PROPS).forEach(function (prop) {
    if (!__cssKnown[prop]) GENGO_LANG_COMPLETION.css.push([prop, 'プロパティ', GENGO_WEB_CSS_PROPS[prop]]);
    GENGO_CSS_PROPS[prop] = true;
  });
}

function gengoLangCheck(code, key) {
  var issues = [], infos = [];
  var conf = GENGO_LANGS[key];
  if (!code.trim()) return { issues: issues, infos: infos };
  var maskedRes = gengoLangMask(code, key);
  var masked = maskedRes.masked;
  maskedRes.errors.forEach(function (e) {
    issues.push({ line: e.line, level: 'err', kind: key + '-lex', title: e.title, hint: e.hint });
  });
  var lines = code.split('\n');
  var maskedLines = masked.split('\n');

  /* 全角文字（文字列・コメントの外） */
  maskedLines.forEach(function (ml, idx) {
    var m = ml.match(/[！-～　、。]/);
    if (m) {
      issues.push({ line: idx + 1, level: 'err', kind: key + '-fullwidth',
        title: '全角の記号・空白が入っています',
        hint: conf.label + 'の記号は半角で書きます。「🪄 自動訂正」で半角に直せます（文字列・コメントの中は直しません）。' });
    }
  });

  /* カッコの対応 */
  var pairs = { '(': ')', '{': '}', '[': ']' };
  var closers = { ')': '(', '}': '{', ']': '[' };
  var stack = [];
  for (var i = 0; i < masked.length; i++) {
    var ch = masked[i];
    if (pairs[ch]) stack.push({ ch: ch, idx: i });
    else if (closers[ch]) {
      if (!stack.length || stack[stack.length - 1].ch !== closers[ch]) {
        issues.push({ line: gengoLangLineOf(masked, i), level: 'err', kind: key + '-bracket',
          title: '閉じカッコ「' + ch + '」に対応する開きカッコがありません',
          hint: 'カッコは開いた順と逆に閉じます。余分な「' + ch + '」がないか確認しましょう。' });
        break;
      }
      stack.pop();
    }
  }
  if (stack.length && !issues.some(function (x) { return x.kind === key + '-bracket'; })) {
    var first = stack[0];
    issues.push({ line: gengoLangLineOf(masked, first.idx), level: 'err', kind: key + '-bracket',
      title: '開きカッコ「' + first.ch + '」が閉じていません',
      hint: '対応する「' + pairs[first.ch] + '」を書き足しましょう（閉じていないカッコが' +
        stack.length + '個あります）。' });
  }

  /* 記号の取り違え（既存の記号チェックを言語に合わせて使う） */
  if (typeof gengoPunctIssues === 'function') {
    var punctLang = key === 'javascript' ? 'web' : key === 'css' ? 'css' : key === 'java' ? 'java' : key === 'sql' ? 'sql' : null;
    if (punctLang) {
      try {
        gengoPunctIssues(code, punctLang).forEach(function (pi) {
          if (pi.kind === 'punct-fullwidth' &&
              issues.some(function (x) { return x.line === pi.line && x.kind === key + '-fullwidth'; })) return;
          if (!issues.some(function (x) { return x.line === pi.line && x.kind === pi.kind; })) {
            issues.push(pi);
          }
        });
      } catch (e) {}
    }
  }

  if (key === 'java') {
    if (!/\bclass\s+[A-Za-z_]/.test(masked) && !/\brecord\s+[A-Za-z_]/.test(masked) &&
        !/\benum\s+[A-Za-z_]/.test(masked) && !/\binterface\s+[A-Za-z_]/.test(masked)) {
      issues.push({ line: 1, level: 'warn', kind: 'java-noclass',
        title: 'クラス（class）が見当たりません',
        hint: 'Javaのプログラムは class の中に書きます。例：public class Main { … }' });
    }
    if (!/\bmain\s*\(/.test(masked)) {
      infos.push({ line: 1, title: 'mainメソッドが見当たりません',
        hint: '実行の始まりは public static void main(String[] args) です。部品だけのクラスなら無くても大丈夫です。' });
    }
    maskedLines.forEach(function (ml, idx) {
      var t = ml.trim();
      if (/\b(if|while)\s*\([^)]*[^=!<>+\-*\/%&|]=[^=]/.test(ml) &&
          !/\(\s*\([^;]*=[^=][^;]*\)\s*(!=|==)/.test(ml)) {
        issues.push({ line: idx + 1, level: 'err', kind: 'java-cond-assign',
          title: '条件の中に「=」があります',
          hint: '比べたいときは「==」と書きます。「=」は値を入れる記号です。' });
      }
      if ((/""\s*==|==\s*""/.test(ml) || /\bString\b/.test(ml) && /==/.test(ml)) &&
          !/==\s*null\b/.test(ml) && !/\bnull\s*==/.test(ml)) {
        issues.push({ line: idx + 1, level: 'warn', kind: 'java-string-eq',
          title: '文字列を == で比べているかもしれません',
          hint: 'Javaで文字列の中身を比べるときは equals を使います。例：name.equals("さくら")' });
      }
      if (/^(System\.out\.println|System\.out\.print|return\b.+|break|continue|[A-Za-z_][\w.]*\s*(\+\+|--|[-+*\/%]?=).+)$/.test(t) &&
          !/[;{}]$/.test(t)) {
        issues.push({ line: idx + 1, level: 'warn', kind: 'java-semicolon',
          title: '文末のセミコロン「;」を忘れているかもしれません',
          hint: 'Javaでは文の終わりにセミコロン「;」を書きます。' });
      }
      if (/\bprintln\s*\(/.test(ml) && !/System\.out\.println/.test(ml)) {
        issues.push({ line: idx + 1, level: 'warn', kind: 'java-println',
          title: 'println の前に System.out. が必要です',
          hint: 'Javaでは System.out.println(…) と書きます。' });
      }
    });
  }

  if (key === 'javascript') {
    var ac = (typeof acorn !== 'undefined' && acorn) || window.acorn || null;
    if (ac) {
      var parseErr = null;
      try { ac.parse(code, { ecmaVersion: 'latest', sourceType: 'script' }); }
      catch (e1) {
        try { ac.parse(code, { ecmaVersion: 'latest', sourceType: 'module' }); }
        catch (e2) { parseErr = e2; }
      }
      if (parseErr) {
        var lineNo = (parseErr.loc && parseErr.loc.line) || 1;
        issues.push({ line: lineNo, level: 'err', kind: 'js-syntax',
          title: '文法エラーがあります',
          hint: 'この行の近くで、カッコ・引用符・カンマの付け忘れや付け過ぎがないか確認しましょう。' });
      } else if (typeof gengoWebUndefinedIssues === 'function' &&
                 !/\b(with|eval)\s*\(/.test(masked)) {
        try {
          var jsAst = null;
          try { jsAst = ac.parse(code, { ecmaVersion: 'latest', sourceType: 'script', locations: true }); } catch (e3) {}
          if (!jsAst) {
            try { jsAst = ac.parse(code, { ecmaVersion: 'latest', sourceType: 'module', locations: true }); } catch (e4) {}
          }
          if (jsAst) {
            gengoWebUndefinedIssues(jsAst, 1, []).forEach(function (ui) {
              if (!issues.some(function (x) { return x.line === ui.line && x.title === ui.title; }))
                issues.push(ui);
            });
          }
        } catch (e5) {}
      }
    }
    maskedLines.forEach(function (ml, idx) {
      if (/^\s*var\s+[A-Za-z_$]/.test(ml)) {
        issues.push({ line: idx + 1, level: 'warn', kind: 'js-var',
          title: 'var が使われています',
          hint: '今のJavaScriptでは、変更しない値は const、変更する値は let を使うのがおすすめです。' });
      }
      if (/[^=!<>]==[^=]/.test(ml)) {
        issues.push({ line: idx + 1, level: 'warn', kind: 'js-eqeq',
          title: '== で比べています',
          hint: '== は型を変換して比べるため、思わぬ結果になることがあります。=== がおすすめです。' });
      }
      if (/\b(if|while)\s*\([^)]*[^=!<>+\-*\/%&|]=[^=>]/.test(ml) &&
          !/\(\s*\([^;]*=[^=>][^;]*\)\s*(!==|===|!=|==)/.test(ml)) {
        issues.push({ line: idx + 1, level: 'warn', kind: 'js-cond-assign',
          title: '条件の中に「=」があります',
          hint: '比べたいときは「===」と書きます。「=」は値を入れる記号です。' });
      }
    });
  }

  if (key === 'sql') {
    var statements = [];
    var buf = '', bufLine = 1;
    maskedLines.forEach(function (ml, idx) {
      if (!buf.trim() && ml.trim()) bufLine = idx + 1;
      buf += ml + '\n';
      if (/;/.test(ml)) {
        buf.split(';').forEach(function (part, pi, arr) {
          if (pi < arr.length - 1 && part.trim()) {
            statements.push({ text: part, line: bufLine, terminated: true });
          }
        });
        buf = '';
      }
    });
    if (buf.trim()) statements.push({ text: buf, line: bufLine, terminated: false });
    var knownStart = /^(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|BEGIN|COMMIT|ROLLBACK|WITH|PRAGMA|REPLACE|VACUUM|ANALYZE|EXPLAIN)\b/i;
    statements.forEach(function (st) {
      var t = st.text.trim();
      if (!knownStart.test(t)) {
        issues.push({ line: st.line, level: 'warn', kind: 'sql-unknown',
          title: '文の始まりが見慣れない言葉です',
          hint: 'SQLの文は SELECT／INSERT／UPDATE／DELETE／CREATE などで始まります。つづりを確認しましょう。' });
      }
      if (/^DELETE\b/i.test(t) && !/\bWHERE\b/i.test(t)) {
        issues.push({ line: st.line, level: 'warn', kind: 'sql-delete-all',
          title: 'WHEREのないDELETEです（全行が消えます）',
          hint: '消す行を絞りたいときは WHERE 条件 を付けます。本当に全部消す場合だけ、このまま実行します。' });
      }
      if (/^UPDATE\b/i.test(t) && !/\bWHERE\b/i.test(t)) {
        issues.push({ line: st.line, level: 'warn', kind: 'sql-update-all',
          title: 'WHEREのないUPDATEです（全行が変わります）',
          hint: '変える行を絞りたいときは WHERE 条件 を付けます。' });
      }
      if (/^SELECT\b/i.test(t) && !/\bFROM\b/i.test(t) && !/^SELECT\s+[\d'"]/i.test(t)) {
        infos.push({ line: st.line, title: 'SELECTにFROMが見当たりません',
          hint: '表から取り出すときは SELECT 列 FROM 表 と書きます。計算だけのSELECTならFROMは不要です。' });
      }
      if (!st.terminated) {
        infos.push({ line: st.line, title: '文末のセミコロン「;」がありません',
          hint: 'SQLの文の終わりにはセミコロン「;」を書くのが基本です。「🪄 自動訂正」で付けられます。' });
      }
    });
  }

  if (key === 'css') {
    var depth = 0;
    maskedLines.forEach(function (ml, idx) {
      var t = ml.trim();
      var opens = (ml.match(/\{/g) || []).length;
      var closes = (ml.match(/\}/g) || []).length;
      if (depth > 0 && t && !/^[{}]/.test(t) && opens === 0) {
        var decl = t.match(/^(--[\w-]+|[a-z-]+)\s*:\s*(.*?);?$/i);
        if (!decl) {
          if (/^[a-z-]+\s+\S/.test(t) && !/^@/.test(t)) {
            issues.push({ line: idx + 1, level: 'err', kind: 'css-colon',
              title: '宣言にコロン「:」が見当たりません',
              hint: 'CSSの宣言は「プロパティ名: 値;」の形です。例：color: red;' });
          }
        } else {
          var prop = decl[1].toLowerCase();
          if (prop.indexOf('--') !== 0 && !GENGO_CSS_PROPS[prop] &&
              !(typeof GENGO_WEB_CSS_PROPS !== 'undefined' && GENGO_WEB_CSS_PROPS[prop]) &&
              !/^-(webkit|moz|ms|o)-/.test(prop)) {
            issues.push({ line: idx + 1, level: 'warn', kind: 'css-unknown-prop',
              title: '見慣れないプロパティ名「' + decl[1] + '」です',
              hint: 'つづり間違いかもしれません（例：colour ではなく color）。カスタムプロパティは --名前 の形です。' });
          }
          if (!decl[2]) {
            issues.push({ line: idx + 1, level: 'err', kind: 'css-empty-value',
              title: '値が空です',
              hint: 'コロンの後に値を書きます。例：color: #1565c0;' });
          } else if (!/;$/.test(t) && !/\}$/.test(t)) {
            infos.push({ line: idx + 1, title: '宣言末尾のセミコロン「;」がありません',
              hint: '最後の宣言では省略できますが、付け忘れを防ぐため書くのがおすすめです。' });
          }
        }
      }
      depth += opens - closes;
      if (depth < 0) depth = 0;
    });
  }

  if ((key === 'java' || key === 'sql' || key === 'css') && typeof gengoNameMixupIssues === 'function') {
    try {
      gengoNameMixupIssues(code, key).forEach(function (mi) {
        if (!issues.some(function (x) { return x.line === mi.line && x.kind === mi.kind && x.title === mi.title; })) issues.push(mi);
      });
    } catch (e) {}
  }
  if (typeof gengoBuiltinShadowIssues === 'function') {
    gengoBuiltinShadowIssues(code, key).forEach(function (bi) {
      if (!issues.some(function (x) { return x.line === bi.line && x.kind === bi.kind && x.title === bi.title; })) issues.push(bi);
    });
  }
  if (typeof gengoFuncConstraintIssues === 'function') {
    gengoFuncConstraintIssues(code, key).forEach(function (fi) {
      if (!issues.some(function (x) { return x.line === fi.line && x.kind === fi.kind && x.title === fi.title; })) issues.push(fi);
    });
  }
  issues.sort(function (a, b) { return a.line - b.line; });
  return { issues: issues, infos: infos };
}

async function gengoLangRunCheck(key) {
  var res = gengoLangCheck(editor.value, key);
  renderIssues(res.issues);
  if (res.infos.length) {
    var html = res.infos.map(function (inf) {
      return '<div class="issue info"><span class="where">ℹ ' + inf.line + '行目：' +
        esc(inf.title) + '</span><br><span class="hint">💡 ' + esc(inf.hint) + '</span></div>';
    }).join('');
    issuesBox.insertAdjacentHTML('beforeend', html);
  }
  var shown = res.issues.length;
  if (!shown && editor.value.trim()) {
    var okEl = issuesBox.querySelector('.issue.ok');
    if (okEl) {
      okEl.textContent = '✅ このチェックでは問題が見つかりませんでした。ただし完全な確認ではないため、' +
        '見つけられない誤りが残っている場合があります。';
    }
  }
  var now = new Date();
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var st = document.getElementById(key + 'CheckStatus');
  if (st) {
    st.textContent = '（最終チェック ' + pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' +
      pad(now.getSeconds()) + '：' +
      (shown ? shown + '件の指摘' : '問題は見つかりませんでした（完全な確認ではありません）') + '）';
  }
  return res.issues;
}

/* ---------- 自動訂正（意味を変えない範囲だけ） ---------- */
function gengoLangFix(code, key) {
  var log = [];
  var masked = gengoLangMask(code, key).masked;
  var chars = code.split('');
  var fwCount = 0;
  for (var i = 0; i < chars.length; i++) {
    if (masked[i] === ' ' && code[i] !== ' ' && code[i] !== '\n') continue;
    var cc = chars[i].charCodeAt(0);
    if (cc >= 0xFF01 && cc <= 0xFF5E) { chars[i] = String.fromCharCode(cc - 0xFEE0); fwCount++; }
    else if (cc === 0x3000) { chars[i] = ' '; fwCount++; }
  }
  var out = chars.join('');
  if (fwCount) log.push('全角の記号・空白を半角に直しました（' + fwCount + 'か所）');

  if (typeof gengoPunctFix === 'function') {
    var punctLang = key === 'javascript' ? 'web' : key === 'css' ? 'css' : key === 'java' ? 'java' : key === 'sql' ? 'sql' : null;
    if (punctLang) {
      try {
        var pr = gengoPunctFix(out, punctLang);
        if (pr.code !== out) { out = pr.code; log = log.concat(pr.log); }
      } catch (e) {}
    }
  }

  if (typeof gengoBuiltinShadowFix === 'function') {
    var br = gengoBuiltinShadowFix(out, key);
    if (br.code !== out) { out = br.code; log = log.concat(br.log); }
  }
  if (typeof gengoFuncConstraintFix === 'function') {
    var fr = gengoFuncConstraintFix(out, key);
    if (fr.code !== out) { out = fr.code; log = log.concat(fr.log); }
  }
  if ((key === 'java' || key === 'sql' || key === 'css') && typeof gengoNameMixupFix === 'function') {
    try {
      var mf3 = gengoNameMixupFix(out, key);
      if (mf3.code !== out) { out = mf3.code; log = log.concat(mf3.log); }
    } catch (e) {}
  }
  if (key === 'javascript' && typeof gengoJsMixupFix === 'function') {
    try {
      var mf2 = gengoJsMixupFix(out);
      if (mf2.code !== out) { out = mf2.code; log = log.concat(mf2.log); }
    } catch (e) {}
  }
  if (key === 'sql' && out.trim() && !/;\s*$/.test(out.trim())) {
    out = out.replace(/\s*$/, '') + ';\n';
    log.push('文末にセミコロン「;」を付けました');
  }
  if (key === 'css') {
    var beforeCss = out;
    out = out.replace(/([a-z-]+)(\s*:\s*[^;{}]+?)(\s*\})/gi, function (m, prop, rest, close) {
      return prop + rest.replace(/\s+$/, '') + ';' + close;
    });
    if (out !== beforeCss) log.push('宣言の終わりにセミコロン「;」を付けました');
  }
  return { code: out, log: log };
}

/* ---------- 解説（行の上に説明コメントを差し込む） ---------- */
function gengoLangExplainLine(t, key) {
  var m;
  if (!t || t === '{' || t === '}' || t === '};') return null;
  if (key === 'java') {
    if (/^package\b/.test(t)) return 'このファイルが属するパッケージ（グループ）の宣言です';
    if (m = t.match(/^import\s+([\w.]+)/)) return 'ライブラリ「' + m[1] + '」を使えるように読み込んでいます';
    if (m = t.match(/\bclass\s+([A-Za-z_]\w*)/)) return 'クラス ' + m[1] + ' を定義しています';
    if (m = t.match(/\binterface\s+([A-Za-z_]\w*)/)) return 'インターフェース ' + m[1] + ' を定義しています（処理の約束ごとです）';
    if (/\bmain\s*\(/.test(t)) return 'mainメソッドです（プログラムはここから始まります）';
    if (/System\.out\.println/.test(t)) return '画面に表示して改行します';
    if (/^if\s*\(/.test(t)) return '条件が成り立つかどうかを判定しています';
    if (/^else\b/.test(t)) return 'そうでない場合の処理です';
    if (/^for\s*\(/.test(t)) return '繰り返しです';
    if (/^while\s*\(/.test(t)) return '条件が成り立つ間、繰り返しています';
    if (/^switch\s*\(/.test(t)) return '値によって処理を分けています';
    if (/^return\b/.test(t)) return '結果を返しています';
    if (/^try\b/.test(t)) return '例外（エラー）が起きるかもしれない処理を試しています';
    if (/^catch\b/.test(t)) return '例外が起きたときの処理です';
    if (/\bnew\s+[A-Za-z_]/.test(t)) return '新しいインスタンス（実体）を作っています';
    return null;
  }
  if (key === 'javascript') {
    if (/^const\b/.test(t)) return '変更できない変数を宣言しています';
    if (/^let\b/.test(t)) return '変更できる変数を宣言しています';
    if (/^function\b/.test(t) || /=>/.test(t)) return '関数を定義しています';
    if (/^class\b/.test(t)) return 'クラスを定義しています';
    if (/console\.log/.test(t)) return 'コンソールに表示します';
    if (/^if\s*\(/.test(t)) return '条件が成り立つかどうかを判定しています';
    if (/^else\b/.test(t)) return 'そうでない場合の処理です';
    if (/^for\b/.test(t)) return '繰り返しです';
    if (/^while\s*\(/.test(t)) return '条件が成り立つ間、繰り返しています';
    if (/addEventListener/.test(t)) return 'クリックなどの出来事に反応する処理を登録しています';
    if (/document\./.test(t)) return '画面の要素（DOM）を扱っています';
    if (/^return\b/.test(t)) return '結果を返しています';
    if (/await\b/.test(t)) return '非同期処理の完了を待っています';
    return null;
  }
  if (key === 'sql') {
    if (/^SELECT\b/i.test(t)) return '表から行を取り出します';
    if (/^FROM\b/i.test(t)) return '取り出す対象の表を指定しています';
    if (/^WHERE\b/i.test(t)) return '条件に合う行だけに絞ります';
    if (/^ORDER BY\b/i.test(t)) return '並べ替えの順を指定しています';
    if (/^GROUP BY\b/i.test(t)) return 'グループごとにまとめて集計します';
    if (/^HAVING\b/i.test(t)) return '集計した後の条件で絞ります';
    if (/^INSERT INTO\b/i.test(t)) return '表に行を追加します';
    if (/^UPDATE\b/i.test(t)) return '行の値を更新します';
    if (/^DELETE FROM\b/i.test(t)) return '行を削除します';
    if (/^CREATE TABLE\b/i.test(t)) return '新しい表を作ります';
    if (/JOIN\b/i.test(t)) return '表どうしを結合しています';
    if (/^LIMIT\b/i.test(t)) return '取り出す件数を制限しています';
    return null;
  }
  if (key === 'css') {
    if (/^@media\b/.test(t)) return '画面幅などの条件で、見た目を切り替えます';
    if (/^@keyframes\b/.test(t)) return 'アニメーションの動きを定義しています';
    if (/\{\s*$/.test(t)) return 'このセレクタに当たる要素への指定です';
    if (m = t.match(/^([a-z-]+)\s*:/i)) return '「' + m[1] + '」の指定です';
    return null;
  }
  return null;
}
function gengoLangBuildExplained(code, key) {
  var comment = key === 'sql' ? '-- 📖 ' : key === 'css' ? '/* 📖 ' : '// 📖 ';
  var suffix = key === 'css' ? ' */' : '';
  var out = [];
  code.split('\n').forEach(function (line) {
    var t = line.trim();
    if (t && t.indexOf('📖') < 0) {
      var ex = gengoLangExplainLine(t, key);
      if (ex) {
        var indent = (line.match(/^[ \t]*/) || [''])[0];
        out.push(indent + comment + ex + suffix);
      }
    }
    out.push(line);
  });
  return out.join('\n');
}

/* ---------- 実行／プレビュー ---------- */
function gengoLangRun(key) {
  var out = document.getElementById(key + 'RunOutput');
  var code = editor.value;
  if (key === 'javascript') {
    var frame = document.getElementById('javascriptPreviewFrame');
    var safe = code.replace(/<\/script/gi, '<\\/script');
    var html = '<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8">' +
      '<style>body{font-family:sans-serif;margin:16px;color:#243447}' +
      '#out{background:#10233b;color:#d9ecff;padding:12px;border-radius:8px;' +
      'white-space:pre-wrap;min-height:40px}</style></head><body>' +
      '<div id="out"></div><div id="stage"></div><script>' +
      'var outEl=document.getElementById("out");' +
      'function fmtArg(a){try{return typeof a==="object"&&a!==null?JSON.stringify(a):String(a);}catch(e){return String(a);}}' +
      'function show(args){var text;' +
      'if(args.length>1&&typeof args[0]==="string"&&/%[sdifoO%]/.test(args[0])){var ai=1;' +
      'text=args[0].replace(/%([sdifoO%])/g,function(m,t){if(t==="%")return "%";var v=args[ai++];' +
      'if(t==="d"||t==="i")return String(Math.trunc(Number(v)));' +
      'if(t==="f")return String(Number(v));return fmtArg(v);});' +
      'if(ai<args.length)text+=" "+args.slice(ai).map(fmtArg).join(" ");}' +
      'else text=args.map(fmtArg).join(" ");' +
      'outEl.textContent+=text+"\\n";}' +
      'console.log=function(){show([].slice.call(arguments));};' +
      'console.error=function(){show(["エラー:"].concat([].slice.call(arguments)));};' +
      'console.warn=function(){show(["注意:"].concat([].slice.call(arguments)));};' +
      'console.info=console.debug=console.table=console.dir=function(){show([].slice.call(arguments));};' +
      'var __counts={};console.count=function(l){var k=String(l||"default");__counts[k]=(__counts[k]||0)+1;show([k+": "+__counts[k]]);};' +
      'var __times={};console.time=function(l){__times[String(l||"default")]=Date.now();};' +
      'console.timeEnd=function(l){var k=String(l||"default");show([k+": "+(__times[k]==null?"?":(Date.now()-__times[k])+"ms")]);};' +
      'window.addEventListener("error",function(e){show(["エラー:",e.message]);});' +
      'document.body.appendChild=document.body.appendChild.bind(document.body);' +
      '<\/script><script>\n' + safe + '\n<\/script></body></html>';
    if (frame) frame.srcdoc = html;
    if (out) out.textContent = '実行しました。console.logの出力は枠の中の濃い部分に、' +
      'documentで作った要素はその下に出ます。';
    return;
  }
  if (key === 'css') {
    var cssFrame = document.getElementById('cssPreviewFrame');
    var safeCss = code.replace(/<\/style/gi, '<\\/style');
    var demo = '<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><style>' +
      safeCss + '</style></head><body>' +
      '<header class="page-header toolbar"><strong>見本ページ</strong><nav><a href="#">案内</a> ' +
      '<a href="#">記録</a></nav></header>' +
      '<section class="hero"><h1>桜の季節</h1><p>見出しと文章の見本です。</p>' +
      '<a class="button" href="#">ボタン</a></section>' +
      '<p class="notice">お知らせの箱です。余白や枠の見た目を確認できます。</p>' +
      '<blockquote class="quote">引用文の見本です。</blockquote>' +
      '<div class="cards"><article class="card profile-card"><h2>カード1</h2><p>説明文です。</p></article>' +
      '<article class="card"><h2>カード2</h2><p>説明文です。</p></article>' +
      '<article class="card"><h2>カード3</h2><p>説明文です。</p></article></div>' +
      '<ol class="steps"><li>最初の手順</li><li>次の手順</li><li>最後の手順</li></ol>' +
      '<table><thead><tr><th>名前</th><th>点数</th></tr></thead>' +
      '<tbody><tr><td>葵</td><td>88</td></tr><tr><td>蓮</td><td>92</td></tr></tbody></table>' +
      '<p><label>名前 <input type="text" placeholder="入力欄の見本"></label></p>' +
      '<pre class="log">ログの見本です。\n2行目です。</pre>' +
      '<div class="center-box"><p>中央に置く箱の見本</p></div>' +
      '</body></html>';
    if (cssFrame) cssFrame.srcdoc = demo;
    if (out) out.textContent = '見本ページにCSSを適用しました。クラス名が合う部分に効いています。';
    return;
  }
  if (!out) return;
  if (key === 'java') {
    var classMatch = code.match(/public\s+class\s+([A-Za-z_]\w*)/) ||
      code.match(/\bclass\s+([A-Za-z_]\w*)/);
    var className = classMatch ? classMatch[1] : 'Main';
    out.textContent =
      'Javaはブラウザの中では実行できません（JDK／JVMが必要です）。\n' +
      '自分のパソコンで動かす手順：\n' +
      '1. JDKをインストールします（入っているかは java -version で確認できます）。\n' +
      '2. このコードを ' + className + '.java という名前で保存します' +
      '（public classの名前とファイル名をそろえます）。\n' +
      '3. コマンドで  javac ' + className + '.java  を実行してコンパイルします。\n' +
      '4. 続けて  java ' + className + '  を実行すると結果が出ます。\n' +
      '※ 新しいJDKでは  java ' + className + '.java  だけでも実行できる場合があります。';
    return;
  }
  out.textContent =
    'SQLはブラウザの中では実行できません（データベースの仕組みが必要です）。\n' +
    '自分のパソコンで試す手順（SQLiteの例）：\n' +
    '1. SQLiteをインストールします（入っているかは sqlite3 --version で確認できます）。\n' +
    '2. このコードを practice.sql という名前で保存します。\n' +
    '3. コマンドで  sqlite3 practice.db < practice.sql  を実行します。\n' +
    '4. 対話で試すときは  sqlite3 practice.db  を開き、SQLを貼り付けて実行します' +
    '（.tables で表の一覧、.quit で終了）。\n' +
    '※ 表を作る文（CREATE TABLE）から順に実行してください。';
}

/* ---------- サンプル一覧 ---------- */
var gengoLangSampleShown = {};
function gengoRenderLangSampleList(key) {
  var box = document.getElementById(key + 'SampleList');
  if (!box) return;
  var conf = GENGO_LANGS[key];
  var samples = conf.samples();
  var search = document.getElementById(key + 'SampleSearch');
  var count = document.getElementById(key + 'SampleCount');
  var word = search ? search.value.trim() : '';
  if (!gengoLangSampleShown[key]) {
    gengoLangSampleShown[key] = window.GengoSampleSearch ? window.GengoSampleSearch.PAGE_SIZE : 50;
  }
  box.innerHTML = '';
  if (word && window.GengoSampleSearch) {
    var pool = samples.map(function (sm) {
      return { name: sm.name, category: conf.label, code: sm.code, ref: sm };
    });
    var results = window.GengoSampleSearch.searchSamples(word, pool);
    if (count) {
      count.textContent = '「' + word + '」：' + results.length + '件（関連度順）' +
        (results.length > gengoLangSampleShown[key]
          ? '／' + Math.min(gengoLangSampleShown[key], results.length) + '件を表示中' : '');
    }
    if (!results.length) {
      box.innerHTML = '<span class="note">「' + esc(word) +
        '」に合うサンプルはありませんでした。別の言葉で探すか、検索欄を空にすると全部出ます。</span>';
      return;
    }
    results.slice(0, gengoLangSampleShown[key]).forEach(function (result) {
      box.appendChild(window.GengoSampleSearch.resultElement(result, function () {
        addTab(result.ref.name, result.ref.code);
        if (gengoMode === key) gengoLangRunCheck(key);
        editor.focus();
      }));
    });
    var more = window.GengoSampleSearch.moreButton(
      Math.min(gengoLangSampleShown[key], results.length), results.length, function () {
        gengoLangSampleShown[key] += window.GengoSampleSearch.PAGE_SIZE;
        gengoRenderLangSampleList(key);
      });
    if (more) box.appendChild(more);
    return;
  }
  if (count) count.textContent = samples.length + '件';
  samples.forEach(function (s) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = '📄 ' + s.name;
    b.style.background = 'var(--btn-bg)';
    b.addEventListener('click', function () {
      addTab(s.name, s.code);
      if (gengoMode === key) gengoLangRunCheck(key);
      editor.focus();
    });
    box.appendChild(b);
  });
}

/* ---------- 入力補助（補完）：各言語の候補 ---------- */
function gengoLangSyncCompletionBtns() {
  var on = true;
  try { on = localStorage.getItem('pychecker_completion') !== 'off'; } catch (e) {}
  GENGO_LANG_KEYS.forEach(function (key) {
    var btn = document.getElementById('btn' + key + 'Completion');
    if (btn) btn.textContent = '補助表示：' + (on ? 'ON' : 'OFF');
  });
}
(function langCompletion() {
  var listEl = document.getElementById('completionList');
  if (!listEl) return;
  var current = [], sel = 0, suppress = false;
  function enabledNow() {
    try { return localStorage.getItem('pychecker_completion') !== 'off'; } catch (e) { return true; }
  }
  function hide() {
    current = [];
    if (gengoIsLangMode(window.__gengoMode)) {
      listEl.style.display = 'none';
      listEl.innerHTML = '';
    }
  }
  function isShown() { return listEl.style.display !== 'none' && current.length > 0; }
  function currentWord() {
    var pos = editor.selectionStart;
    if (pos == null) return null;
    var key = window.__gengoMode;
    var re = key === 'css' ? /[A-Za-z0-9_-]/ : /[A-Za-z0-9_$]/;
    var v = editor.value, s = pos;
    while (s > 0 && re.test(v.charAt(s - 1))) s--;
    if (key === 'css') {
      while (s > 0 && (v.charAt(s - 1) === ':' || v.charAt(s - 1) === '@')) s--;
    }
    var w = v.slice(s, pos);
    if (!w || !/[A-Za-z_:@]/.test(w.charAt(0))) return null;
    return { word: w, start: s, end: pos };
  }
  function matches(prefix, key) {
    var p = prefix.toLowerCase(), out = [];
    var data = GENGO_LANG_COMPLETION[key] || [];
    for (var i = 0; i < data.length; i++) {
      var w = data[i][0];
      if (w.toLowerCase().indexOf(p) === 0 && w.toLowerCase() !== p) out.push(data[i]);
    }
    out.sort(window.gengoCompletionSort);
    var recent = (typeof window.gengoRecentWordItems === 'function')
      ? window.gengoRecentWordItems(prefix) : [];
    var seen = {};
    recent.forEach(function (it) { seen[it[0]] = 1; });
    out = recent.concat(out.filter(function (it) { return !seen[it[0]]; }));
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
      row.addEventListener('mousemove', function () {
        if (sel !== idx) { sel = idx; markSel(); }
      });
      listEl.appendChild(row);
    });
    listEl.style.display = current.length ? 'block' : 'none';
  }

  // 文字列・コメントの中では候補を出さない（Enter/Tabで中身を書き換えないため）
  function inStringOrComment(pos, key) {
    var v = editor.value, state = null;
    for (var i = 0; i < pos; i++) {
      var c = v[i], n = v[i + 1] || '';
      if (state === 'line') { if (c === '\n') state = null; continue; }
      if (state === 'block') { if (c === '*' && n === '/') { state = null; i++; } continue; }
      if (state === 'raw') { if (v.substr(i, 3) === '"""') { state = null; i += 2; } continue; }
      if (state) {
        if (key === 'sql' && state === "'" && c === "'" && n === "'") { i++; continue; }
        if (c === '\\' && key !== 'sql') { i++; continue; }
        if (c === state || (c === '\n' && state !== '`')) state = null;
        continue;
      }
      if (key !== 'css' && key !== 'sql' && c === '/' && n === '/') { state = 'line'; i++; }
      else if (key === 'sql' && c === '-' && n === '-') { state = 'line'; i++; }
      else if (c === '/' && n === '*') { state = 'block'; i++; }
      else if (key === 'java' && v.substr(i, 3) === '"""') { state = 'raw'; i += 2; }
      else if (c === '"' || c === "'" || (key === 'javascript' && c === '`')) state = c;
    }
    return state !== null;
  }
  // . の後の候補：既知の受け手（System.out 等）はそのメンバー、
  // それ以外はメソッド／メンバー／プロパティだけ（キーワード等を出さない）
  function memberMatches(prefix, key, receiver) {
    var p = prefix.toLowerCase(), out = [], seen = {};
    var data = GENGO_LANG_COMPLETION[key] || [];
    data.forEach(function (it) {
      var w = it[0], dot = w.lastIndexOf('.');
      if (dot > 0) {
        if (receiver && w.slice(0, dot) === receiver) {
          var suf = w.slice(dot + 1);
          if (suf.toLowerCase().indexOf(p) === 0 && suf.toLowerCase() !== p && !seen[suf]) {
            seen[suf] = 1; out.push([suf, it[1], it[2]]);
          }
        }
      } else if (it[1] === 'メソッド' || it[1] === 'メンバー' || it[1] === 'プロパティ') {
        if (w.toLowerCase().indexOf(p) === 0 && w.toLowerCase() !== p && !seen[w]) {
          seen[w] = 1; out.push(it);
        }
      }
    });
    out.sort(window.gengoCompletionSort);
    return out.slice(0, 30);
  }
  function refresh() {
    var key = window.__gengoMode;
    if (!gengoIsLangMode(key)) return;
    if (editor.selectionStart != null && inStringOrComment(editor.selectionStart, key)) { hide(); return; }
    if (!enabledNow()) { hide(); return; }
    if (suppress) { suppress = false; hide(); return; }
    var cw = currentWord();
    if (!cw) { hide(); return; }
    if (editor.value[cw.start - 1] === '.') {
      // SQLの表.列、CSSのクラス名は分からないので出さない
      if (key === 'sql' || key === 'css') { hide(); return; }
      var recv = (editor.value.slice(0, cw.start - 1).match(/[A-Za-z_$][A-Za-z0-9_$.]*$/) || [''])[0];
      current = memberMatches(cw.word, key, recv);
    } else {
      current = matches(cw.word, key);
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
  editor.addEventListener('blur', function () {
    setTimeout(function () { if (gengoIsLangMode(window.__gengoMode)) hide(); }, 150);
  });
  editor.addEventListener('keydown', function (e) {
    if (!gengoIsLangMode(window.__gengoMode) || !enabledNow() || !isShown()) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, current.length - 1); markSel(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); markSel(); }
    else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); confirm(current[sel]); }
    else if (e.key === 'Escape') { e.preventDefault(); hide(); }
  });
  GENGO_LANG_KEYS.forEach(function (key) {
    var btn = document.getElementById('btn' + key + 'Completion');
    if (!btn) return;
    btn.addEventListener('click', function () {
      try { localStorage.setItem('pychecker_completion', enabledNow() ? 'off' : 'on'); } catch (e) {}
      gengoLangSyncCompletionBtns();
      if (!enabledNow()) hide(); else refresh();
    });
  });
  gengoLangSyncCompletionBtns();
})();

/* ---------- ボタン配線 ---------- */
GENGO_LANG_KEYS.forEach(function (key) {
  var btnId = { java: 'modeBtnJava', javascript: 'modeBtnJs', sql: 'modeBtnSql', css: 'modeBtnCss' }[key];
  var modeBtn = document.getElementById(btnId);
  if (modeBtn) modeBtn.addEventListener('click', function () { gengoSetMode(key); });

  var search = document.getElementById(key + 'SampleSearch');
  if (search) search.addEventListener('input', function () {
    gengoLangSampleShown[key] = window.GengoSampleSearch ? window.GengoSampleSearch.PAGE_SIZE : 50;
    gengoRenderLangSampleList(key);
  });
  gengoRenderLangSampleList(key);

  document.getElementById('btn' + key + 'Check').addEventListener('click', function () {
    gengoLangRunCheck(key);
  });
  document.getElementById('btn' + key + 'Fix').addEventListener('click', function () {
    var before = editor.value;
    var fixed = gengoLangFix(before, key);
    if (fixed.code !== before) {
      pushHistory(before);
      editor.value = fixed.code;
      pushHistory(fixed.code);
    }
    fixLogBox.style.display = 'block';
    fixLogBox.innerHTML = fixed.log.length
      ? '<b>🪄 訂正した内容</b><br>' + fixed.log.map(esc).join('<br>')
      : '自動で直せる所は見つかりませんでした。ヒントを見て手で直してみましょう。';
    editor.dispatchEvent(new Event('input', { bubbles: true }));
    gengoLangRunCheck(key);
  });
  document.getElementById('btn' + key + 'Explain').addEventListener('click', function () {
    var before = editor.value;
    if (!before.trim()) return;
    var after = gengoLangBuildExplained(before, key);
    if (after === before) return;
    pushHistory(before);
    editor.value = after;
    pushHistory(after);
    editor.dispatchEvent(new Event('input', { bubbles: true }));
    gengoLangRunCheck(key);
    editor.focus();
  });
  document.getElementById('btn' + key + 'Save').addEventListener('click', function () {
    document.getElementById('btnSave').click();
  });
  document.getElementById('btn' + key + 'Open').addEventListener('click', function () {
    document.getElementById('btnOpen').click();
  });
  document.getElementById('btn' + key + 'Wrap').addEventListener('click', function () {
    document.getElementById('btnWrap').click();
    this.textContent = document.getElementById('btnWrap').textContent;
  });
  document.getElementById('btn' + key + 'Undo').addEventListener('click', function () {
    document.getElementById('btnUndo').click();
  });
  document.getElementById('btn' + key + 'Redo').addEventListener('click', function () {
    document.getElementById('btnRedo').click();
  });
  document.getElementById('btn' + key + 'Reset').addEventListener('click', function () {
    document.getElementById('btnReset').click();
  });
  document.getElementById('btn' + key + 'Run').addEventListener('click', function () {
    gengoLangRun(key);
  });
});

/* マニュアルを開いたとき、新モードの節を先頭へ */
document.getElementById('btnManual').addEventListener('click', function () {
  var body = document.getElementById('manualBody');
  if (!body || !gengoIsLangMode(gengoMode)) return;
  var id = { java: 'manualJava', javascript: 'manualJs', sql: 'manualSql', css: 'manualCss' }[gengoMode];
  var cur = document.getElementById(id);
  var firstSec = body.querySelector('section');
  if (cur && firstSec && cur !== firstSec) body.insertBefore(cur, firstSec);
});

/* 保存されていたモードが新モードなら復元する */
(function restoreLangMode() {
  var saved = '';
  try { saved = localStorage.getItem(GENGO_MODE_KEY) || ''; } catch (e) {}
  if (gengoIsLangMode(saved) && gengoMode !== saved) {
    gengoSetMode(saved);
  }
})();
