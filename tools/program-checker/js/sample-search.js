/* サンプルコード内検索（共通）
   サンプル名・分類だけでなく、コードの中身も検索対象にする。
   例：「print」と入れると print を使っているサンプルが出る。
       「p」のような1文字でも、関連度の高い順に出る。
   全角英数字（ｐｒｉｎｔ など）で入れても半角として探す。
   スペースで区切ると、すべての言葉を含むものだけに絞る（AND検索）。 */
(function () {
  'use strict';

  /* 全角英数字・全角スペースを半角にし、小文字化する */
  function normalize(text) {
    return String(text == null ? '' : text).replace(/[Ａ-Ｚａ-ｚ０-９　]/g, function (ch) {
      if (ch === '　') return ' ';
      return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0);
    }).toLowerCase();
  }

  function countOccurrences(haystack, needle) {
    var count = 0;
    var pos = 0;
    while (true) {
      var found = haystack.indexOf(needle, pos);
      if (found === -1) break;
      count++;
      pos = found + Math.max(1, needle.length);
      if (count >= 999) break;
    }
    return count;
  }

  function escapeRegExp(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /* 1つの言葉に対する点数。見つからなければ -1。
     名前に含むもの、単語として使っているもの（print( など）、
     その文字で始まる名前（p → print / printf）を上位にする。 */
  function termScore(term, nameNorm, catNorm, codeNorm) {
    var score = 0;
    var hit = false;

    var namePos = nameNorm.indexOf(term);
    if (namePos !== -1) {
      hit = true;
      score += 1000;
      if (namePos === 0) score += 300;
      score += Math.max(0, 100 - nameNorm.length);
    }
    if (catNorm.indexOf(term) !== -1) {
      hit = true;
      score += 400;
    }

    var codeHits = countOccurrences(codeNorm, term);
    if (codeHits > 0) {
      hit = true;
      /* 出現回数は多いほどよいが、際限なく効かせない */
      score += Math.min(codeHits, 10) * 5;
      /* 短いコードで使われているもの（＝その言葉が主役）を上位に */
      score += Math.max(0, 200 - Math.floor(codeNorm.length / 40));
    }

    if (/^[a-z0-9_$]+$/.test(term)) {
      /* 単語そのものとして使われているか（print( / printf( など） */
      var wordRe = new RegExp('(^|[^a-z0-9_$])' + escapeRegExp(term) + '([^a-z0-9_$]|$)', 'g');
      var wordHits = (codeNorm.match(wordRe) || []).length;
      if (wordHits > 0) score += 500 + Math.min(wordHits, 5) * 10;
      /* その文字・言葉で始まる名前が使われているか（p → print） */
      var headRe = new RegExp('(^|[^a-z0-9_$])' + escapeRegExp(term) + '[a-z0-9_$]', 'g');
      var headHits = (codeNorm.match(headRe) || []).length;
      if (headHits > 0) score += 250 + Math.min(headHits, 5) * 10;
      /* 名前の中でも、その言葉で始まる単語があるか */
      var nameHeadRe = new RegExp('(^|[^a-z0-9_$])' + escapeRegExp(term));
      if (nameHeadRe.test(nameNorm)) score += 200;
    }

    return hit ? { score: score, codeHits: codeHits } : null;
  }

  /* query で sample {name, category, code} を採点する。
     合わなければ null。合えば {score, codeHits, snippet} を返す。
     snippet は、最初に言葉が現れたコードの1行（なぜ出たか分かるように）。 */
  function scoreSample(query, sample) {
    var terms = normalize(query).split(/\s+/).filter(function (t) { return t.length > 0; });
    if (!terms.length) return null;
    var nameNorm = normalize(sample.name);
    var catNorm = normalize(sample.category || '');
    var code = String(sample.code || '');
    var codeNorm = normalize(code);

    var total = 0;
    var codeHits = 0;
    for (var i = 0; i < terms.length; i++) {
      var r = termScore(terms[i], nameNorm, catNorm, codeNorm);
      if (!r) return null;
      total += r.score;
      codeHits += r.codeHits;
    }

    var snippet = '';
    var lines = code.split('\n');
    for (var j = 0; j < lines.length && !snippet; j++) {
      var lineNorm = normalize(lines[j]);
      for (var k = 0; k < terms.length; k++) {
        if (lineNorm.indexOf(terms[k]) !== -1) {
          snippet = lines[j].trim();
          break;
        }
      }
    }
    if (snippet.length > 90) snippet = snippet.slice(0, 90) + '…';
    return { score: total, codeHits: codeHits, snippet: snippet };
  }

  /* samples（{name, category, code, ref} の配列）を検索し、
     関連度順に {ref, name, category, score, codeHits, snippet} を返す */
  function searchSamples(query, samples) {
    var results = [];
    samples.forEach(function (sample, index) {
      var r = scoreSample(query, sample);
      if (r) {
        results.push({
          ref: sample.ref,
          name: sample.name,
          category: sample.category || '',
          score: r.score,
          codeHits: r.codeHits,
          snippet: r.snippet,
          index: index
        });
      }
    });
    results.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return a.index - b.index;
    });
    return results;
  }

  /* 検索結果1件分の表示要素（ボタン＋分類・出現数・該当行）を作る。
     onOpen はボタンを押したときの処理。 */
  function resultElement(result, onOpen) {
    var row = document.createElement('div');
    row.className = 'sample-search-result';
    row.style.cssText = 'display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;' +
      'width:100%;padding:3px 0;border-bottom:1px dotted var(--border);';

    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn-sub';
    button.textContent = '📄 ' + result.name;
    button.addEventListener('click', onOpen);
    row.appendChild(button);

    var meta = document.createElement('span');
    meta.className = 'note';
    var metaText = result.category ? '［' + result.category + '］' : '';
    if (result.codeHits > 0) metaText += ' コード内 ' + result.codeHits + 'か所';
    meta.textContent = metaText;
    row.appendChild(meta);

    if (result.snippet) {
      var snip = document.createElement('code');
      snip.textContent = result.snippet;
      snip.style.cssText = 'font-size:12px;color:var(--text-sub);word-break:break-all;';
      row.appendChild(snip);
    }
    return row;
  }

  /* 「さらに表示」ボタン。shown 件表示済み・全 total 件のとき、
     残りがあればボタンを返し、なければ null。 */
  function moreButton(shown, total, onMore) {
    if (shown >= total) return null;
    var wrap = document.createElement('div');
    wrap.className = 'sample-search-more';
    wrap.style.cssText = 'width:100%;padding:6px 0;';
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn-sub';
    button.textContent = 'さらに表示（残り ' + (total - shown) + '件）';
    button.addEventListener('click', onMore);
    wrap.appendChild(button);
    return wrap;
  }

  window.GengoSampleSearch = {
    normalize: normalize,
    scoreSample: scoreSample,
    searchSamples: searchSamples,
    resultElement: resultElement,
    moreButton: moreButton,
    PAGE_SIZE: 50
  };
})();
