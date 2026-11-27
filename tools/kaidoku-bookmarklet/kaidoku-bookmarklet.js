/* ============================================================
   解読職人 ブックマークレット版  Ver.20261127.1.1
   Snow Moon
   開いているページの文字を、その場で訳します。
   表示はブラウザ自身が行うので、プロキシは使いません。
   ============================================================ */

/* ============================================================
   【ソース解説】このファイルの地図
   ------------------------------------------------------------
   ブックマークレットから読み込まれ、今開いているページの
   文字を集めて翻訳し、結果パネルを画面に出す本体。

   ■ 流れ
     起動 → 既にパネルがあれば閉じて終わる（二重起動防止）→
     ページの文章を集める → 言語判定（detectLang）→
     適当な長さに分割（splitChunks）→ 翻訳（translateChunk：
     Google gtx を試し、失敗したら MyMemory）→ パネル表示。
     通信は fetchWithTimeout でタイムアウトつき。
     CORS を避けるため中継（リレー）経由の取得も行う。

   ■ 変更ポイント
     ・翻訳の分割サイズ … splitChunks の limit。
     ・待ち時間 ………… fetchWithTimeout の ms（各所 20000）。
     ・パネルの見た目 … 後半の文字列で組み立てている HTML/CSS。
   ============================================================ */
(function () {
  "use strict";
  var PANEL_ID = "kd-bm-panel";
  var oldPanel = document.getElementById(PANEL_ID);
  if (oldPanel) { oldPanel.remove(); return; }

function fetchWithTimeout(url, ms) {
  var ctl = new AbortController();
  var timer = setTimeout(function () { ctl.abort(); }, ms);
  return fetch(url, { signal: ctl.signal }).then(function (r) {
    clearTimeout(timer);
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r;
  }, function (e) { clearTimeout(timer); throw e; });
}

function detectLang(text) {
  if (/[ぁ-んァ-ヶ]/.test(text)) return "ja";
  if (/[가-힣]/.test(text)) return "ko";
  if (/[а-яА-Я]/.test(text)) return "ru";
  if (/[؀-ۿ]/.test(text)) return "ar";
  if (/[ก-๙]/.test(text)) return "th";
  if (/[ऀ-ॿ]/.test(text)) return "hi";
  if (/[一-鿿]/.test(text)) return "zh-CN";
  return "en";
}

function splitChunks(text, limit) {
  var parts = text.match(/[^.!?。！？\n]+[.!?。！？]*[ 　]*/g) || [text];
  var out = [], cur = "";
  parts.forEach(function (p) {
    if (p.length > limit) {
      if (cur) { out.push(cur); cur = ""; }
      for (var i = 0; i < p.length; i += limit) out.push(p.slice(i, i + limit));
      return;
    }
    if (cur.length + p.length > limit && cur) { out.push(cur); cur = ""; }
    cur += p;
  });
  if (cur) out.push(cur);
  return out.filter(function (c) { return c.trim().length > 0; });
}

function esc(t) {
  return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function translateChunkGtx(text, tl) {
  var url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=" + encodeURIComponent(tl) + "&dt=t&q=" + encodeURIComponent(text);
  return fetchWithTimeout(url, 20000).then(function (r) { return r.json(); }).then(function (j) {
    if (!j || !j[0]) throw new Error("gtx empty");
    var out = "";
    j[0].forEach(function (seg) { if (seg && seg[0]) out += seg[0]; });
    if (!out) throw new Error("gtx empty");
    return out;
  });
}
function translateChunkMyMemory(text, tl) {
  var src = detectLang(text);
  var url = "https://api.mymemory.translated.net/get?q=" + encodeURIComponent(text) + "&langpair=" + encodeURIComponent(src + "|" + tl);
  return fetchWithTimeout(url, 20000).then(function (r) { return r.json(); }).then(function (j) {
    var t = j && j.responseData && j.responseData.translatedText;
    if (!t || /MYMEMORY WARNING|INVALID|QUOTA/i.test(t)) throw new Error("mymemory quota");
    return t;
  });
}
function translateChunk(text, tl) {
  return translateChunkGtx(text, tl).catch(function () { return translateChunkMyMemory(text, tl); });
}
function translateBlock(text, tl) {
  var chunks = splitChunks(text, 400);
  var out = [];
  var chain = Promise.resolve();
  chunks.forEach(function (c) {
    chain = chain.then(function () { return translateChunk(c, tl); }).then(function (t) { out.push(t); });
  });
  return chain.then(function () { return out.join(""); });
}

var kuromojiPromise = null, tokenizer = null;
function loadKuromoji() {
  if (kuromojiPromise) return kuromojiPromise;
  kuromojiPromise = new Promise(function (resolve, reject) {
    var sc = document.createElement("script");
    sc.src = "https://cdn.jsdelivr.net/npm/kuromoji@0.1.2/build/kuromoji.js";
    sc.onload = function () {
      try {
        kuromoji.builder({ dicPath: "https://cdn.jsdelivr.net/npm/kuromoji@0.1.2/dict/" }).build(function (err, tk) {
          if (err) reject(err); else { tokenizer = tk; resolve(tk); }
        });
      } catch (e) { reject(e); }
    };
    sc.onerror = function () { reject(new Error("kuromoji load failed")); };
    document.head.appendChild(sc);
  });
  return kuromojiPromise;
}
function kataToHira(str) {
  return String(str).replace(/[ァ-ヶ]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x60); });
}
function hasKanji(str) { return /[㐀-鿿々]/.test(str); }

/* ===== ルビ ===== */
function rubyToken(surface, readingHira) {
  if (!readingHira || !hasKanji(surface)) return esc(surface);
  var surfHira = kataToHira(surface);
  var pre = 0;
  while (pre < surface.length && pre < readingHira.length && surfHira.charAt(pre) === readingHira.charAt(pre) && !hasKanji(surface.charAt(pre))) pre++;
  var suf = 0;
  while (suf < (surface.length - pre) && suf < (readingHira.length - pre) &&
         surfHira.charAt(surface.length - 1 - suf) === readingHira.charAt(readingHira.length - 1 - suf) &&
         !hasKanji(surface.charAt(surface.length - 1 - suf))) suf++;
  var coreS = surface.slice(pre, surface.length - suf);
  var coreR = readingHira.slice(pre, readingHira.length - suf);
  if (!coreS || !coreR) return esc(surface);
  return esc(surface.slice(0, pre)) + "<ruby>" + esc(coreS) + "<rt>" + esc(coreR) + "</rt></ruby>" + esc(surface.slice(surface.length - suf));
}
function rubyBlock(text) {
  return tokenizer.tokenize(text).map(function (t) {
    return rubyToken(t.surface_form, t.reading ? kataToHira(t.reading) : null);
  }).join("");
}

/* ===== ローマ字（ヘボン式） ===== */
var MORA = {"あ":"a","い":"i","う":"u","え":"e","お":"o","か":"ka","き":"ki","く":"ku","け":"ke","こ":"ko","さ":"sa","し":"shi","す":"su","せ":"se","そ":"so","た":"ta","ち":"chi","つ":"tsu","て":"te","と":"to","な":"na","に":"ni","ぬ":"nu","ね":"ne","の":"no","は":"ha","ひ":"hi","ふ":"fu","へ":"he","ほ":"ho","ま":"ma","み":"mi","む":"mu","め":"me","も":"mo","や":"ya","ゆ":"yu","よ":"yo","ら":"ra","り":"ri","る":"ru","れ":"re","ろ":"ro","わ":"wa","ゐ":"wi","ゑ":"we","を":"wo","が":"ga","ぎ":"gi","ぐ":"gu","げ":"ge","ご":"go","ざ":"za","じ":"ji","ず":"zu","ぜ":"ze","ぞ":"zo","だ":"da","ぢ":"ji","づ":"zu","で":"de","ど":"do","ば":"ba","び":"bi","ぶ":"bu","べ":"be","ぼ":"bo","ぱ":"pa","ぴ":"pi","ぷ":"pu","ぺ":"pe","ぽ":"po","ぁ":"a","ぃ":"i","ぅ":"u","ぇ":"e","ぉ":"o","ゃ":"ya","ゅ":"yu","ょ":"yo","ゎ":"wa","ゔ":"vu"};
var YOON = {"きゃ":"kya","きゅ":"kyu","きょ":"kyo","しゃ":"sha","しゅ":"shu","しょ":"sho","ちゃ":"cha","ちゅ":"chu","ちょ":"cho","にゃ":"nya","にゅ":"nyu","にょ":"nyo","ひゃ":"hya","ひゅ":"hyu","ひょ":"hyo","みゃ":"mya","みゅ":"myu","みょ":"myo","りゃ":"rya","りゅ":"ryu","りょ":"ryo","ぎゃ":"gya","ぎゅ":"gyu","ぎょ":"gyo","じゃ":"ja","じゅ":"ju","じょ":"jo","ぢゃ":"ja","ぢゅ":"ju","ぢょ":"jo","びゃ":"bya","びゅ":"byu","びょ":"byo","ぴゃ":"pya","ぴゅ":"pyu","ぴょ":"pyo","しぇ":"she","ちぇ":"che","じぇ":"je","てぃ":"ti","でぃ":"di","とぅ":"tu","どぅ":"du","ふぁ":"fa","ふぃ":"fi","ふぇ":"fe","ふぉ":"fo","うぃ":"wi","うぇ":"we","うぉ":"wo","ゔぁ":"va","ゔぃ":"vi","ゔぇ":"ve","ゔぉ":"vo","てゅ":"tyu","でゅ":"dyu","ふゅ":"fyu","ふょ":"fyo"};
var MACRON = {"a":"ā","i":"ī","u":"ū","e":"ē","o":"ō"};
function moraAt(str, i) {
  var two = str.substr(i, 2);
  if (YOON[two]) return { r: YOON[two], len: 2 };
  var one = str.charAt(i);
  if (MORA[one]) return { r: MORA[one], len: 1 };
  return null;
}
function romaji(hira) {
  var out = "", i = 0;
  while (i < hira.length) {
    var c = hira.charAt(i);
    if (c === "っ") {
      var nxt = moraAt(hira, i + 1);
      if (nxt) out += (nxt.r.indexOf("ch") === 0 ? "t" : nxt.r.charAt(0));
      else out += "t";
      i++; continue;
    }
    if (c === "ー") {
      var last = out.charAt(out.length - 1);
      if (MACRON[last]) out = out.slice(0, -1) + MACRON[last];
      i++; continue;
    }
    if (c === "ん") {
      var nc = hira.charAt(i + 1);
      out += (nc && "あいうえおやゆよ".indexOf(nc) >= 0 ? "n'" : "n");
      i++; continue;
    }
    var m = moraAt(hira, i);
    if (!m) { out += c; i++; continue; }
    var r = m.r, lastCh = r.charAt(r.length - 1), nextC = hira.charAt(i + m.len);
    var soloVowel = m.len === 1 && "あいうえお".indexOf(c) >= 0;
    if ((lastCh === "o" && (nextC === "う" || nextC === "お")) ||
        (lastCh === "a" && nextC === "あ") ||
        (lastCh === "e" && nextC === "え") ||
        (soloVowel && lastCh === "u" && nextC === "う") ||
        (soloVowel && lastCh === "i" && nextC === "い")) {
      out += r.slice(0, -1) + MACRON[lastCh];
      i += m.len + 1; continue;
    }
    out += r; i += m.len;
  }
  return out;
}
var ROMAJI_PUNCT = {"。":". ","、":", ","！":"! ","？":"? ","・":" ","「":"","」":"","『":"","』":""};
function tokenRomaji(t) {
  var surf = t.surface_form;
  if (t.pos === "助詞") {
    if (surf === "は") return "wa";
    if (surf === "へ") return "e";
    if (surf === "を") return "o";
  }
  if (!t.reading) return surf;
  return romaji(kataToHira(t.reading));
}
function romajiBlock(text) {
  var out = "", capNext = true;
  tokenizer.tokenize(text).forEach(function (t) {
    var surf = t.surface_form;
    if (Object.prototype.hasOwnProperty.call(ROMAJI_PUNCT, surf)) {
      out += ROMAJI_PUNCT[surf];
      if (surf === "。" || surf === "！" || surf === "？") capNext = true;
      return;
    }
    var r = tokenRomaji(t);
    if (!r) return;
    if (out && !/\s$/.test(out)) out += " ";
    if (capNext) { r = r.charAt(0).toUpperCase() + r.slice(1); capNext = false; }
    out += r;
  });
  return out.trim();
}

function collectTextNodes(doc) {
  if (!doc.body) return [];
  var walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT, {
    acceptNode: function (n) {
      var el = n.parentElement;
      if (!el || el.closest("script,style,noscript,code,pre,textarea,select,svg,iframe")) return NodeFilter.FILTER_REJECT;
      if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  var nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  return nodes;
}
function translateNodes(nodes, target, onProgress) {
  var cache = {}, uniq = [], total = 0, truncated = false;
  nodes.forEach(function (n) {
    var core = n.nodeValue.trim();
    if (!core) return;
    if (!(core in cache)) { cache[core] = null; uniq.push(core); }
  });
  var limited = [];
  uniq.forEach(function (t) {
    if (total + t.length <= 12000) { limited.push(t); total += t.length; }
    else { cache[t] = t; truncated = true; }
  });
  var batches = [], cur = [], curLen = 0;
  limited.forEach(function (t) {
    if (t.length > 350) { batches.push([t]); return; }
    if (cur.length && curLen + t.length + 1 > 350) { batches.push(cur); cur = []; curLen = 0; }
    cur.push(t); curLen += t.length + 1;
  });
  if (cur.length) batches.push(cur);
  var done = 0;
  var chain = Promise.resolve();
  batches.forEach(function (batch) {
    chain = chain.then(function () {
      if (onProgress) onProgress(done, batches.length);
      function fail() { batch.forEach(function (t) { if (cache[t] === null) cache[t] = t; }); done++; }
      if (batch.length === 1) {
        return translateBlock(batch[0], target).then(function (r) { cache[batch[0]] = r; done++; }, fail);
      }
      return translateChunk(batch.join("\n"), target).then(function (r) {
        var parts = r.split("\n");
        if (parts.length === batch.length) {
          batch.forEach(function (t, i) { cache[t] = parts[i]; });
          done++;
          return;
        }
        var c2 = Promise.resolve();
        batch.forEach(function (t) {
          c2 = c2.then(function () { return translateBlock(t, target); }).then(function (rr) { cache[t] = rr; }, function () { cache[t] = t; });
        });
        return c2.then(function () { done++; });
      }, fail);
    });
  });
  return chain.then(function () { return { cache: cache, truncated: truncated }; });
}

function collectPageTextNodes() {
  if (!document.body) return [];
  var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: function (n) {
      var el = n.parentElement;
      if (!el || el.closest("script,style,noscript,code,pre,textarea,select,svg,iframe,#kd-bm-panel")) return NodeFilter.FILTER_REJECT;
      if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  var nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  return nodes;
}

/* ===== パネル ===== */
var TARGETS = [["ja", "日本語"], ["en", "英語"], ["zh-CN", "中国語（簡体字）"], ["zh-TW", "中国語（繁体字）"], ["ko", "韓国語"], ["tl", "タガログ語（フィリピン語）"], ["aa", "アファル語"], ["ab", "アブハズ語"], ["ace", "アチェ語"], ["ach", "アチョリ語"], ["af", "アフリカーンス語"], ["ak", "トウィ語"], ["alz", "アルル語"], ["am", "アムハラ語"], ["ar", "アラビア語"], ["as", "アッサム語"], ["ava", "Avar語"], ["awa", "アワディー語"], ["ay", "アイマラ語"], ["az", "アゼルバイジャン語"], ["bak", "Bashkir語"], ["bal", "バローチ語"], ["ban", "バリ語"], ["bbc", "バタク・トバ語"], ["bci", "バウレ語"], ["be", "ベラルーシ語"], ["bem", "ベンバ語"], ["ber", "ベルベル語"], ["ber-latn", "Tamazight語"], ["bew", "ベタウィ語"], ["bg", "ブルガリア語"], ["bho", "ボージュプリー語"], ["bik", "ビコル語"], ["bm", "バンバラ語"], ["bn", "ベンガル語"], ["bod", "Tibetan語"], ["bre", "Breton語"], ["bs", "ボスニア語"], ["bts", "Batak Simalungun語"], ["btx", "Batak Karo語"], ["bua", "ブリヤート語"], ["ca", "カタルーニャ語"], ["ceb", "セブアノ語"], ["cgg", "キガ語"], ["cha", "Chamorro語"], ["che", "Chechen語"], ["chk", "チューク語"], ["chv", "チュヴァシ語"], ["ckb", "クルド語（ソラニ）"], ["cnh", "Hakha Chin語"], ["co", "コルシカ語"], ["crh", "クリミア・タタール語"], ["crs", "Seychellois Creole語"], ["cs", "チェコ語"], ["cy", "ウェールズ語"], ["da", "デンマーク語"], ["de", "ドイツ語"], ["din", "ディンカ語"], ["doi", "ドグリ語"], ["dom", "Dombe語"], ["dv", "ディベヒ語"], ["dyu", "Dyula語"], ["dzo", "Dzongkha語"], ["el", "ギリシャ語"], ["eo", "エスペラント語"], ["es", "スペイン語"], ["et", "エストニア語"], ["eu", "バスク語"], ["fa", "ペルシャ語"], ["fa-af", "Dari語"], ["fao", "Faroese語"], ["fi", "フィンランド語"], ["fij", "Fijian語"], ["fon", "フォン語"], ["fr", "フランス語"], ["ful", "Fulani語"], ["fur", "Friulian語"], ["fy", "フリジア語"], ["ga", "アイルランド語"], ["gaa", "Ga語"], ["gd", "スコットランド・ゲール語"], ["gl", "ガリシア語"], ["glv", "Manx語"], ["gn", "グアラニー語"], ["gom", "コンカニ語"], ["gu", "グジャラート語"], ["ha", "ハウサ語"], ["haw", "ハワイ語"], ["hi", "ヒンディー語"], ["hil", "Hiligaynon語"], ["hmn", "モン語"], ["hr", "クロアチア語"], ["hrx", "Hunsrik語"], ["ht", "ハイチ・クレオール語"], ["hu", "ハンガリー語"], ["hy", "アルメニア語"], ["iba", "イバン語"], ["id", "インドネシア語"], ["ig", "イボ語"], ["ilo", "イロカノ語"], ["is", "アイスランド語"], ["it", "イタリア語"], ["iw", "ヘブライ語"], ["jam", "ジャマイカ・パトア語"], ["jw", "ジャワ語"], ["ka", "ジョージア語"], ["kac", "カチン語"], ["kal", "Kalaallisut語"], ["kau", "Kanuri語"], ["kek", "Q'Eqchi'語"], ["kha", "カシ語"], ["kik", "Kikongo語"], ["kk", "カザフ語"], ["km", "クメール語"], ["kn", "カンナダ語"], ["kom", "Komi語"], ["kri", "クリオ語"], ["ktu", "キトゥバ語"], ["ku", "クルド語"], ["ky", "キルギス語"], ["la", "ラテン語"], ["lb", "ルクセンブルク語"], ["lg", "ルガンダ語"], ["lij", "リグリア語"], ["lim", "Limburgish語"], ["lmo", "ロンバルド語"], ["ln", "リンガラ語"], ["lo", "ラオス語"], ["lt", "リトアニア語"], ["ltg", "ラトガレ語"], ["luo", "ルオ語"], ["lus", "ミゾ語"], ["lv", "ラトビア語"], ["mad", "マドゥラ語"], ["mah", "Marshallese語"], ["mai", "マイティリー語"], ["mak", "マカッサル語"], ["mam", "マム語"], ["mfe", "Mauritian Creole語"], ["mg", "マダガスカル語"], ["mhr", "Meadow Mari語"], ["mi", "マオリ語"], ["min", "ミナンカバウ語"], ["mk", "マケドニア語"], ["ml", "マラヤーラム語"], ["mn", "モンゴル語"], ["mni-Mtei", "マニプリ語"], ["mr", "マラーティー語"], ["ms", "マレー語"], ["ms-arab", "Malay (Jawi)語"], ["mt", "マルタ語"], ["mwr", "マルワーリー語"], ["my", "ビルマ語"], ["ndc-zw", "Ndau語"], ["nde", "Ndebele (South)語"], ["ne", "ネパール語"], ["new", "ネワール語"], ["nhe", "Nahuatl (Eastern Huasteca)語"], ["nl", "オランダ語"], ["no", "ノルウェー語"], ["nso", "セペディ語"], ["nus", "ヌエル語"], ["ny", "チェワ語"], ["oci", "Occitan語"], ["om", "オロモ語"], ["or", "オディア語"], ["oss", "Ossetian語"], ["pa", "パンジャーブ語"], ["pa-arab", "Punjabi (Shahmukhi)語"], ["pag", "パンガシナン語"], ["pam", "カパンパンガン語"], ["pap", "パピアメント語"], ["pl", "ポーランド語"], ["por", "Portuguese (Portugal)語"], ["ps", "パシュトー語"], ["pt", "ポルトガル語"], ["qu", "ケチュア語"], ["ro", "ルーマニア語"], ["rom", "ロマ語"], ["ru", "ロシア語"], ["run", "Rundi語"], ["rw", "キニヤルワンダ語"], ["sa", "サンスクリット語"], ["sag", "Sango語"], ["sah", "サハ語"], ["sat", "サンタル語"], ["scn", "シチリア語"], ["sd", "シンド語"], ["shn", "シャン語"], ["si", "シンハラ語"], ["sk", "スロバキア語"], ["sl", "スロベニア語"], ["sm", "サモア語"], ["sme", "Sami (North)語"], ["sn", "ショナ語"], ["so", "ソマリ語"], ["sq", "アルバニア語"], ["sr", "セルビア語"], ["ssw", "Swati語"], ["st", "セソト語"], ["su", "スンダ語"], ["sus", "スス語"], ["sv", "スウェーデン語"], ["sw", "スワヒリ語"], ["szl", "シレジア語"], ["ta", "タミル語"], ["tah", "Tahitian語"], ["tcy", "Tulu語"], ["te", "テルグ語"], ["tet", "テトゥン語"], ["tg", "タジク語"], ["th", "タイ語"], ["ti", "ティグリニア語"], ["tiv", "ティヴ語"], ["tk", "トルクメン語"], ["ton", "Tongan語"], ["tpi", "トク・ピシン語"], ["tr", "トルコ語"], ["trp", "Kokborok語"], ["ts", "ツォンガ語"], ["tsn", "Tswana語"], ["tt", "タタール語"], ["tuk", "Tuvan語"], ["tum", "トゥンブカ語"], ["udm", "ウドムルト語"], ["ug", "ウイグル語"], ["uk", "ウクライナ語"], ["ur", "ウルドゥー語"], ["uz", "ウズベク語"], ["vec", "ヴェネト語"], ["ven", "Venda語"], ["vi", "ベトナム語"], ["war", "ワライ語"], ["wol", "Wolof語"], ["xh", "コーサ語"], ["yi", "イディッシュ語"], ["yo", "ヨルバ語"], ["yua", "ユカテコ語"], ["yue", "広東語"], ["zap", "Zapotec語"], ["zu", "ズールー語"]];
var state = { busy: false, translated: false, undo: [], origTitle: null };

var style = document.createElement("style");
style.textContent = [
  "#kd-bm-panel{position:fixed;top:10px;right:10px;z-index:2147483647;width:302px;max-width:92vw;background:#20242e;color:#f2f4f8;border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.45);padding:12px 14px;font-family:sans-serif;font-size:14px;line-height:1.5;}",
  "#kd-bm-panel *{box-sizing:border-box;}",
  "#kd-bm-panel .kd-title{font-weight:bold;font-size:15px;margin:0 28px 8px 0;}",
  "#kd-bm-panel .kd-ver{font-weight:normal;font-size:11px;color:#9aa3b2;}",
  "#kd-bm-panel label{margin-right:10px;white-space:nowrap;}",
  "#kd-bm-panel select{width:100%;margin:6px 0 8px;padding:7px;border-radius:8px;border:1px solid #4a5160;background:#2b303c;color:#f2f4f8;font-size:14px;}",
  "#kd-bm-panel .kd-row{margin:6px 0;}",
  "#kd-bm-panel button{border:0;border-radius:9px;padding:9px 12px;font-size:14px;cursor:pointer;background:#3a4152;color:#f2f4f8;}",
  "#kd-bm-panel button.kd-main{background:#d95763;color:#fff;font-weight:bold;}",
  "#kd-bm-panel button:disabled{opacity:.45;cursor:default;}",
  "#kd-bm-panel .kd-close{position:absolute;top:8px;right:8px;padding:4px 10px;}",
  "#kd-bm-panel .kd-stat{font-size:12px;color:#c8cfdb;min-height:18px;margin-top:6px;}",
  "#kd-bm-panel .kd-note{font-size:11px;color:#9aa3b2;margin-top:4px;}"
].join("\n");
document.head.appendChild(style);

var panel = document.createElement("div");
panel.id = PANEL_ID;
panel.innerHTML =
  '<p class="kd-title">解読職人 <span class="kd-ver">ブックマークレット版 Ver.20261127.1.1</span></p>' +
  '<button type="button" class="kd-close" id="kd-close">×</button>' +
  '<div class="kd-row" id="kd-modes">' +
  '<label><input type="radio" name="kd-mode" value="normal" checked> 普通</label>' +
  '<label><input type="radio" name="kd-mode" value="ruby"> ルビ</label>' +
  '<label><input type="radio" name="kd-mode" value="romaji"> ローマ字</label>' +
  '</div>' +
  '<label for="kd-target">翻訳先の言語</label>' +
  '<select id="kd-target"></select>' +
  '<div class="kd-row">' +
  '<button type="button" class="kd-main" id="kd-go">🌐 このページを訳す</button> ' +
  '<button type="button" id="kd-undo" disabled>元に戻す</button>' +
  '</div>' +
  '<div class="kd-stat" id="kd-stat">ボタンを押すと、このページの文字を訳します。</div>' +
  '<div class="kd-note">銀行など、作りの厳しいサイトでは動かないことがあります。</div>';
document.body.appendChild(panel);

var targetSel = panel.querySelector("#kd-target");
TARGETS.forEach(function (t) {
  var o = document.createElement("option");
  o.value = t[0];
  o.textContent = t[1];
  targetSel.appendChild(o);
});
targetSel.value = "ja";

function setStat(t) { panel.querySelector("#kd-stat").textContent = t; }
function currentMode() {
  var sel = panel.querySelector('input[name="kd-mode"]:checked');
  return sel ? sel.value : "normal";
}

function applyTranslatedUndoable(nodes, cache) {
  nodes.forEach(function (n) {
    var raw = n.nodeValue, core = raw.trim();
    if (!core) return;
    var tr = cache[core];
    if (tr == null || tr === core) return;
    state.undo.push({ node: n, val: raw });
    n.nodeValue = /^\s*/.exec(raw)[0] + tr + /\s*$/.exec(raw)[0];
  });
}
function applyReadingUndoable(nodes, mode) {
  nodes.forEach(function (n) {
    if (!n.parentNode) return;
    var raw = n.nodeValue, core = raw.trim();
    if (!core) return;
    var lead = /^\s*/.exec(raw)[0], tail = /\s*$/.exec(raw)[0];
    if (mode === "romaji") {
      state.undo.push({ node: n, val: raw });
      n.nodeValue = lead + romajiBlock(core) + tail;
      return;
    }
    if (!hasKanji(core)) return;
    var span = document.createElement("span");
    span.innerHTML = rubyBlock(core);
    var frag = document.createDocumentFragment();
    if (lead) frag.appendChild(document.createTextNode(lead));
    frag.appendChild(span);
    if (tail) frag.appendChild(document.createTextNode(tail));
    state.undo.push({ span: span, text: raw });
    n.parentNode.replaceChild(frag, n);
  });
}
function doUndo() {
  for (var i = state.undo.length - 1; i >= 0; i--) {
    var e = state.undo[i];
    if (e.node) {
      if (e.node.isConnected) e.node.nodeValue = e.val;
    } else if (e.span && e.span.parentNode) {
      e.span.parentNode.replaceChild(document.createTextNode(e.text), e.span);
    }
  }
  state.undo = [];
  if (state.origTitle != null) { document.title = state.origTitle; state.origTitle = null; }
  state.translated = false;
  panel.querySelector("#kd-undo").disabled = true;
}

panel.querySelector("#kd-close").addEventListener("click", function () {
  style.remove();
  panel.remove();
});
panel.querySelector("#kd-undo").addEventListener("click", function () {
  doUndo();
  setStat("元に戻しました。");
});
panel.querySelector("#kd-go").addEventListener("click", function () {
  if (state.busy) return;
  if (state.translated) doUndo();
  var mode = currentMode();
  var target = targetSel.value || "ja";
  if (target !== "ja" && mode !== "normal") {
    mode = "normal";
    setStat("ルビとローマ字は日本語への翻訳の時だけ使えます。普通に訳します。");
  }
  var goBtn = panel.querySelector("#kd-go");
  state.busy = true;
  goBtn.disabled = true;
  var nodes = collectPageTextNodes();
  if (!nodes.length) {
    setStat("訳せる文字が見つかりませんでした。");
    state.busy = false;
    goBtn.disabled = false;
    return;
  }
  setStat("翻訳中… 0 / " + nodes.length);
  state.origTitle = document.title;
  var titleP = document.title
    ? translateChunk(document.title, target).then(function (t) { document.title = t; }, function () {})
    : Promise.resolve();
  titleP.then(function () {
    return translateNodes(nodes, target, function (d, t) {
      setStat("翻訳中… " + d + " / " + t + " バッチ");
    });
  }).then(function (tr) {
    applyTranslatedUndoable(nodes, tr.cache);
    function finish() {
      state.translated = true;
      state.busy = false;
      goBtn.disabled = false;
      panel.querySelector("#kd-undo").disabled = false;
      setStat(tr.truncated ? "訳しました（長いページなので一部だけです）。" : "訳しました。");
    }
    if ((mode === "ruby" || mode === "romaji") && target === "ja") {
      setStat("辞書を読み込み中…（ルビ・ローマ字用）");
      loadKuromoji().then(function () {
        applyReadingUndoable(nodes, mode);
        finish();
      }).catch(function () {
        setStat("辞書を読み込めなかったので、普通の翻訳で表示します。");
        finish();
      });
      return;
    }
    finish();
  }).catch(function () {
    state.busy = false;
    goBtn.disabled = false;
    setStat("訳せませんでした。ネット接続を確認してください。");
  });
});
})();
