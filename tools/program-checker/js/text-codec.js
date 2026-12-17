/* 言語職人 テキスト文字コード変換（入力・保存の両方）
   表示名と実際のバイト列が一致するよう、形式ごとに本当にその形式で読み書きする。
   対応: UTF-8 / Shift_JIS(CP932) / EUC-JP / ISO-2022-JP(JIS) / UTF-16LE・BE /
         UTF-32LE・BE / Latin-1(ISO-8859-1) / Windows-1252 / ASCII / CESU-8 / UTF-7
   注意: ブラウザ標準の TextDecoder で "iso-8859-1" と指定すると実際は
   Windows-1252 として読まれるため、Latin-1 は自前で変換する。 */
(function () {
  'use strict';

  var LIST = [
    { value: 'utf8',    label: 'UTF-8',            bom: [0xEF, 0xBB, 0xBF] },
    { value: 'sjis',    label: 'Shift_JIS',        bom: null },
    { value: 'eucjp',   label: 'EUC-JP',           bom: null },
    { value: 'jis',     label: 'ISO-2022-JP (JIS)', bom: null },
    { value: 'utf16le', label: 'UTF-16LE',         bom: [0xFF, 0xFE] },
    { value: 'utf16be', label: 'UTF-16BE',         bom: [0xFE, 0xFF] },
    { value: 'utf32le', label: 'UTF-32LE',         bom: [0xFF, 0xFE, 0x00, 0x00] },
    { value: 'utf32be', label: 'UTF-32BE',         bom: [0x00, 0x00, 0xFE, 0xFF] },
    { value: 'latin1',  label: 'Latin-1 (ISO-8859-1)', bom: null },
    { value: 'cp1252',  label: 'Windows-1252',     bom: null },
    { value: 'ascii',   label: 'ASCII',            bom: null },
    { value: 'cesu8',   label: 'CESU-8',           bom: null },
    { value: 'utf7',    label: 'UTF-7',            bom: null }
  ];

  function entry(enc) {
    for (var i = 0; i < LIST.length; i++) if (LIST[i].value === enc) return LIST[i];
    return LIST[0];
  }
  function label(enc) { return entry(enc).label; }
  function bomBytes(enc) { var b = entry(enc).bom; return b ? b.slice() : null; }
  function hasBom(bytes, enc) {
    var b = entry(enc).bom;
    if (!b || !bytes || bytes.length < b.length) return false;
    for (var i = 0; i < b.length; i++) if (bytes[i] !== b[i]) return false;
    return true;
  }
  function stripBom(bytes, enc) {
    return hasBom(bytes, enc) ? bytes.subarray(entry(enc).bom.length) : bytes;
  }

  /* ---------- 復号（読み込み） ---------- */
  function decodeUtf32(bytes, le) {
    var out = '';
    for (var i = 0; i + 3 < bytes.length + 1 && i + 4 <= bytes.length; i += 4) {
      var cp = le
        ? (bytes[i] | (bytes[i + 1] << 8) | (bytes[i + 2] << 16) | (bytes[i + 3] << 24)) >>> 0
        : ((bytes[i] << 24) | (bytes[i + 1] << 16) | (bytes[i + 2] << 8) | bytes[i + 3]) >>> 0;
      if (cp > 0x10FFFF || (cp >= 0xD800 && cp <= 0xDFFF)) out += '\uFFFD';
      else out += String.fromCodePoint(cp);
    }
    if (bytes.length % 4) out += '\uFFFD';
    return out;
  }
  function decodeCesu8(bytes) {
    var out = '', i = 0;
    while (i < bytes.length) {
      var b = bytes[i];
      if (b < 0x80) { out += String.fromCharCode(b); i++; }
      else if (b >= 0xC0 && b < 0xE0 && i + 1 < bytes.length) {
        out += String.fromCharCode(((b & 0x1F) << 6) | (bytes[i + 1] & 0x3F)); i += 2;
      } else if (b >= 0xE0 && b < 0xF0 && i + 2 < bytes.length) {
        out += String.fromCharCode(((b & 0x0F) << 12) | ((bytes[i + 1] & 0x3F) << 6) | (bytes[i + 2] & 0x3F)); i += 3;
      } else { out += '\uFFFD'; i++; }
    }
    return out;
  }
  var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function decodeUtf7(bytes) {
    var s = '', i;
    for (i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i] & 0x7F);
    var out = '', pos = 0;
    while (pos < s.length) {
      var plus = s.indexOf('+', pos);
      if (plus < 0) { out += s.slice(pos); break; }
      out += s.slice(pos, plus);
      if (s[plus + 1] === '-') { out += '+'; pos = plus + 2; continue; }
      var end = plus + 1;
      while (end < s.length && B64.indexOf(s[end]) >= 0) end++;
      var chunk = s.slice(plus + 1, end);
      var bits = 0, nbits = 0, bytes16 = [];
      for (i = 0; i < chunk.length; i++) {
        bits = (bits << 6) | B64.indexOf(chunk[i]); nbits += 6;
        if (nbits >= 8) { nbits -= 8; bytes16.push((bits >> nbits) & 0xFF); }
      }
      for (i = 0; i + 1 < bytes16.length; i += 2) {
        out += String.fromCharCode((bytes16[i] << 8) | bytes16[i + 1]);
      }
      pos = end;
      if (s[pos] === '-') pos++; /* 終端の - は読み飛ばす */
    }
    return out;
  }
  function decode(bytes, enc) {
    bytes = stripBom(bytes, enc);
    try {
      switch (enc) {
        case 'sjis': return new TextDecoder('shift_jis').decode(bytes);
        case 'eucjp': return new TextDecoder('euc-jp').decode(bytes);
        case 'jis': return new TextDecoder('iso-2022-jp').decode(bytes);
        case 'utf16le': return new TextDecoder('utf-16le').decode(bytes);
        case 'utf16be': return new TextDecoder('utf-16be').decode(bytes);
        case 'utf32le': return decodeUtf32(bytes, true);
        case 'utf32be': return decodeUtf32(bytes, false);
        case 'latin1': {
          var o = '';
          for (var i = 0; i < bytes.length; i += 32768) {
            o += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
          }
          return o;
        }
        case 'cp1252': return new TextDecoder('windows-1252').decode(bytes);
        case 'ascii': {
          var a = '';
          for (var j = 0; j < bytes.length; j++) a += bytes[j] < 0x80 ? String.fromCharCode(bytes[j]) : '\uFFFD';
          return a;
        }
        case 'cesu8': return decodeCesu8(bytes);
        case 'utf7': return decodeUtf7(bytes);
        default: return new TextDecoder('utf-8').decode(bytes);
      }
    } catch (e) {
      return new TextDecoder('utf-8').decode(bytes);
    }
  }

  /* ---------- 符号化（保存） ---------- */
  var maps = {};
  function buildMap(enc) {
    if (maps[enc]) return maps[enc];
    var map = {}, dec, lead, trail, ch;
    if (enc === 'sjis') {
      dec = new TextDecoder('shift_jis');
      for (lead = 0x81; lead <= 0xFC; lead++) {
        if (lead > 0x9F && lead < 0xE0) continue;
        for (trail = 0x40; trail <= 0xFC; trail++) {
          if (trail === 0x7F) continue;
          ch = dec.decode(new Uint8Array([lead, trail]));
          if (ch.length === 1 && ch !== '\uFFFD' && !(ch in map)) map[ch] = [lead, trail];
        }
      }
      for (var b = 0x00; b <= 0xFF; b++) {
        ch = dec.decode(new Uint8Array([b]));
        if (ch.length === 1 && ch !== '\uFFFD' && !(ch in map)) map[ch] = [b];
      }
    } else if (enc === 'eucjp' || enc === 'jis') {
      dec = new TextDecoder('euc-jp');
      for (lead = 0xA1; lead <= 0xFE; lead++) {
        for (trail = 0xA1; trail <= 0xFE; trail++) {
          ch = dec.decode(new Uint8Array([lead, trail]));
          if (ch.length === 1 && ch !== '\uFFFD' && !(ch in map)) map[ch] = [lead, trail];
        }
      }
      /* 半角カタカナ（0x8E + 0xA1-0xDF） */
      for (trail = 0xA1; trail <= 0xDF; trail++) {
        ch = dec.decode(new Uint8Array([0x8E, trail]));
        if (ch.length === 1 && ch !== '\uFFFD' && !(ch in map)) map[ch] = [0x8E, trail];
      }
    } else if (enc === 'cp1252') {
      dec = new TextDecoder('windows-1252');
      for (var c = 0x00; c <= 0xFF; c++) {
        ch = dec.decode(new Uint8Array([c]));
        if (ch.length === 1 && !(ch in map)) map[ch] = [c];
      }
    }
    maps[enc] = map;
    return map;
  }

  function encodeMapped(text, enc) {
    var map = buildMap(enc), out = [], unmappable = [];
    for (var i = 0; i < text.length; i++) {
      var ch = text[i], code = ch.charCodeAt(0);
      if (code < 0x80) { out.push(code); continue; }
      var bs = map[ch];
      if (bs) { for (var j = 0; j < bs.length; j++) out.push(bs[j]); }
      else {
        if (unmappable.indexOf(ch) < 0) unmappable.push(ch);
        out.push(0x3F);
      }
    }
    return { bytes: new Uint8Array(out), unmappable: unmappable };
  }

  function encodeJis(text) {
    /* EUC-JP表からJIS X 0208コード（各バイトの上位ビットを落としたもの）を得る */
    var map = buildMap('jis'), out = [], unmappable = [], mode = 'ascii';
    function esc(seq) { for (var k = 0; k < seq.length; k++) out.push(seq[k]); }
    for (var i = 0; i < text.length; i++) {
      var ch = text[i], code = ch.charCodeAt(0);
      if (code < 0x80) {
        if (mode !== 'ascii') { esc([0x1B, 0x28, 0x42]); mode = 'ascii'; }
        out.push(code);
        continue;
      }
      var bs = map[ch];
      if (!bs) {
        if (unmappable.indexOf(ch) < 0) unmappable.push(ch);
        if (mode !== 'ascii') { esc([0x1B, 0x28, 0x42]); mode = 'ascii'; }
        out.push(0x3F);
      } else if (bs.length === 2 && bs[0] === 0x8E) {
        if (mode !== 'kana') { esc([0x1B, 0x28, 0x49]); mode = 'kana'; }
        out.push(bs[1] & 0x7F);
      } else {
        if (mode !== 'kanji') { esc([0x1B, 0x24, 0x42]); mode = 'kanji'; }
        out.push(bs[0] & 0x7F, bs[1] & 0x7F);
      }
    }
    if (mode !== 'ascii') esc([0x1B, 0x28, 0x42]);
    return { bytes: new Uint8Array(out), unmappable: unmappable };
  }

  function encodeUtf16(text, le) {
    var out = new Uint8Array(text.length * 2);
    for (var i = 0; i < text.length; i++) {
      var c = text.charCodeAt(i);
      if (le) { out[i * 2] = c & 0xFF; out[i * 2 + 1] = c >> 8; }
      else { out[i * 2] = c >> 8; out[i * 2 + 1] = c & 0xFF; }
    }
    return { bytes: out, unmappable: [] };
  }
  function encodeUtf32(text, le) {
    var cps = [];
    for (var ch of text) cps.push(ch.codePointAt(0));
    var out = new Uint8Array(cps.length * 4);
    cps.forEach(function (cp, i) {
      if (le) { out[i * 4] = cp & 0xFF; out[i * 4 + 1] = (cp >> 8) & 0xFF; out[i * 4 + 2] = (cp >> 16) & 0xFF; out[i * 4 + 3] = (cp >> 24) & 0xFF; }
      else { out[i * 4] = (cp >> 24) & 0xFF; out[i * 4 + 1] = (cp >> 16) & 0xFF; out[i * 4 + 2] = (cp >> 8) & 0xFF; out[i * 4 + 3] = cp & 0xFF; }
    });
    return { bytes: out, unmappable: [] };
  }
  function encodeCesu8(text) {
    var out = [];
    for (var i = 0; i < text.length; i++) {
      var c = text.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xC0 | (c >> 6), 0x80 | (c & 0x3F));
      else out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 0x3F), 0x80 | (c & 0x3F));
    }
    return { bytes: new Uint8Array(out), unmappable: [] };
  }
  var UTF7_DIRECT = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'(),-./:? \t\r\n";
  function encodeUtf7(text) {
    var out = '', i = 0;
    while (i < text.length) {
      var ch = text[i];
      if (ch === '+') { out += '+-'; i++; continue; }
      if (UTF7_DIRECT.indexOf(ch) >= 0) { out += ch; i++; continue; }
      var run = [];
      while (i < text.length && text[i] !== '+' && UTF7_DIRECT.indexOf(text[i]) < 0) {
        var c = text.charCodeAt(i);
        run.push(c >> 8, c & 0xFF);
        i++;
      }
      var bits = 0, nbits = 0, b64 = '';
      run.forEach(function (b) {
        bits = (bits << 8) | b; nbits += 8;
        while (nbits >= 6) { nbits -= 6; b64 += B64[(bits >> nbits) & 0x3F]; }
      });
      if (nbits > 0) b64 += B64[(bits << (6 - nbits)) & 0x3F];
      out += '+' + b64 + '-';
    }
    var bytes = new Uint8Array(out.length);
    for (i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 0x7F;
    return { bytes: bytes, unmappable: [] };
  }

  function encode(text, enc) {
    switch (enc) {
      case 'sjis': case 'eucjp': case 'cp1252': return encodeMapped(text, enc);
      case 'jis': return encodeJis(text);
      case 'utf16le': return encodeUtf16(text, true);
      case 'utf16be': return encodeUtf16(text, false);
      case 'utf32le': return encodeUtf32(text, true);
      case 'utf32be': return encodeUtf32(text, false);
      case 'cesu8': return encodeCesu8(text);
      case 'utf7': return encodeUtf7(text);
      case 'latin1': case 'ascii': {
        var limit = enc === 'latin1' ? 0xFF : 0x7F;
        var out = [], unmappable = [];
        for (var i = 0; i < text.length; i++) {
          var c = text.charCodeAt(i);
          if (c <= limit) out.push(c);
          else {
            if (unmappable.indexOf(text[i]) < 0) unmappable.push(text[i]);
            out.push(0x3F);
          }
        }
        return { bytes: new Uint8Array(out), unmappable: unmappable };
      }
      default: return { bytes: new TextEncoder().encode(text), unmappable: [] };
    }
  }

  /* ---------- 自動判定 ---------- */
  function detect(bytes) {
    if (!bytes || !bytes.length) return 'utf8';
    if (hasBom(bytes, 'utf32le')) return 'utf32le';
    if (hasBom(bytes, 'utf32be')) return 'utf32be';
    if (hasBom(bytes, 'utf8')) return 'utf8';
    if (hasBom(bytes, 'utf16le')) return 'utf16le';
    if (hasBom(bytes, 'utf16be')) return 'utf16be';
    var i, nulEven = 0, nulOdd = 0, n = Math.min(bytes.length, 4000);
    for (i = 0; i < n; i++) {
      if (bytes[i] === 0x1B && i + 1 < bytes.length &&
          (bytes[i + 1] === 0x24 || bytes[i + 1] === 0x28)) return 'jis';
      if (bytes[i] === 0) { if (i % 2 === 0) nulEven++; else nulOdd++; }
    }
    if (nulOdd > n / 8 && nulEven === 0) return 'utf16le';
    if (nulEven > n / 8 && nulOdd === 0) return 'utf16be';
    try {
      new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      return 'utf8';
    } catch (e) { /* UTF-8ではない */ }
    function score(enc) {
      var t = decode(bytes, enc);
      var bad = (t.match(/\uFFFD/g) || []).length;
      var kana = (t.match(/[\u3040-\u30FF\u4E00-\u9FFF]/g) || []).length;
      var half = (t.match(/[\uFF61-\uFF9F]/g) || []).length;
      return kana * 2 - bad * 10 - half;
    }
    return score('eucjp') > score('sjis') ? 'eucjp' : 'sjis';
  }

  window.GengoTextCodec = {
    list: LIST, label: label, bomBytes: bomBytes, hasBom: hasBom,
    decode: decode, encode: encode, detect: detect
  };
})();
