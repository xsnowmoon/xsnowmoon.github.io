#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
官報破産情報コレクター 収集スクリプト (kanpo-hasan-collect.py)
================================================================
内閣府「官報発行サイト」(https://www.kanpo.go.jp/) で無料公開されている
直近90日分の官報から、裁判所公告のうち破産関係の公告（破産手続開始決定、
免責、債権者集会・財産状況報告集会、配当、終結・廃止など）を収集し、
蓄積データ（data/notices.jsonl）に積み上げます。表示は kanpo-hasan.html。

仕組み:
  1. 日付ごとの全体目次 (YYYYMMDD.fullcontents.html) を取得し、
     「破産」を含む裁判所公告の掲載ページ範囲を特定します。
  2. 該当ページのPDFだけを取得します（官報全体は取得しません）。
  3. 公告ページのPDFは画像形式（テキストが埋め込まれていません）のため、
     ページ画像を取り出してOCRで文字化し、公告ごとに分割・項目抽出します。
  4. 収集した公告は data/notices.jsonl に追記のみで蓄積します。
     既存データは上書き・削除しません。重複は
     「発行日＋号＋事件番号＋裁判所＋分類＋本文ハッシュ」で一意化します。
  5. 取得済みの号・ページは再取得しません（キャッチアップ方式）。
     毎日1回の実行で、未取得分だけが追加されます。
  6. 保存はページ単位で逐次行います。途中で止めても（Ctrl+C・窓を閉じる等）、
     そこまでに処理が終わったページの公告は蓄積に残り、次回実行で
     未取得分から再開します。

OCRエンジン（どちらかが必要）:
  - Tesseract OCR（日本語データ jpn が必要）: PATH、ocr/ フォルダ、
    C:\\Program Files\\Tesseract-OCR の順に探します。
  - Windows標準OCR（Windows 10/11、実験的）: Tesseractが無い場合に試します。
  どちらも使えない場合は、PDFを data/pending/ に保存して未抽出として記録し、
  OCRを用意したあと --reocr で後から抽出できます（データは消えません）。

使い方の例:
  python3 kanpo-hasan-collect.py                 # キャッチアップ収集（通常はこれ）
  python3 kanpo-hasan-collect.py --days 30       # 直近30日分を対象に未取得分を収集
  python3 kanpo-hasan-collect.py --from 2026-12-01 --to 2026-12-10
  python3 kanpo-hasan-collect.py --dry-run       # 取得対象の確認だけ（PDFは取らない）
  python3 kanpo-hasan-collect.py --reocr         # 未抽出PDFをOCRし直す
  python3 kanpo-hasan-collect.py --reparse       # 保存済みOCRテキストから再抽出（追加のみ）

注意（必ずお読みください）:
  - 取得間隔はデフォルト3秒です。官報発行サイトの利用条件では、サイトに
    負荷をかけるクローラ等の行為が禁止されています。本ツールは1日1回、
    必要な公告ページだけを間隔を空けて取得する設計ですが、利用条件を
    確認のうえ、個人利用の範囲で、負荷をかけない使い方をしてください。
  - 無料公開は原則として発行から90日間です。90日を過ぎるとプライバシーに
    配慮が必要な記事（破産公告を含む）は閲覧できなくなります。
    遡って収集できるのは直近90日分までです。
  - OCRには誤読・欠落があります。氏名・住所・事件番号・日付などの
    正確性が必要な場合は、必ず官報の原文（PDF）で確認してください。
  - 破産公告には個人の氏名・住所が含まれます。蓄積データは個人利用に
    とどめ、一般公開・再配布しないでください。
"""
import argparse, hashlib, json, os, re, shutil, struct, subprocess, sys, time
import urllib.error, urllib.request, zlib
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta

BASE = "https://www.kanpo.go.jp"
UA = {"User-Agent": "Mozilla/5.0 (compatible; KanpoHasanCollector/1.0; personal use)"}
VERSION = "Ver.20261210.1.01"
DATA_FORMAT = "kanpo-hasan-data/1"

# ---------------------------------------------------------------- fetcher
class Fetcher:
    def __init__(self, interval=3.0):
        self.interval = max(2.0, float(interval))
        self.last = 0.0
        self.count = 0
    def get(self, url, binary=False):
        wait = self.interval - (time.time() - self.last)
        if wait > 0:
            time.sleep(wait)
        self.last = time.time()
        self.count += 1
        req = urllib.request.Request(url, headers=UA)
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                data = r.read()
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            raise
        return data if binary else data.decode("utf-8", "replace")

# ---------------------------------------------------------------- 目次解析
ISSUE_TYPES = {"h": "本紙", "g": "号外", "t": "特別号外", "c": "政府調達"}

def parse_fullcontents(html, ymd):
    """全体目次から号の一覧と、破産関係公告のページ範囲を取り出す。"""
    # 号の見出し（本紙 第1846号 など）の位置
    issue_heads = []
    for m in re.finditer(r"<dt>\s*<a[^>]*>([^<]+)</a>", html):
        label = re.sub(r"\s+", " ", m.group(1)).strip()
        if "号" in label:
            issue_heads.append((m.start(), label))
    entries = []  # (pos, issue_id, page, title)
    for m in re.finditer(
            r'href="(\d{8}[a-z]\d{5})/\1(\d{4})f\.html"[^>]*>(.*?)</a>', html, re.S):
        issue_id, page = m.group(1), int(m.group(2))
        title = re.sub(r"<[^>]+>", " ", m.group(3))
        title = re.sub(r"\s+", " ", title).strip()
        title = re.sub(r"\s*\d+\s*$", "", title).strip()
        entries.append((m.start(), issue_id, page, title))
    issues = {}
    for idx, (pos, issue_id, page, title) in enumerate(entries):
        label = ""
        for hpos, hlabel in issue_heads:
            if hpos < pos:
                label = hlabel
        typ = ISSUE_TYPES.get(issue_id[8], issue_id[8])
        if not label:
            label = typ
        iss = issues.setdefault(issue_id, {
            "issue_id": issue_id, "label": label, "type": typ,
            "date": ymd, "entries": [], "target_pages": []})
        iss["entries"].append({"page": page, "title": title})
    # 破産を含む目次項目のページ範囲（次の項目の直前まで）
    for iss in issues.values():
        if iss["type"] == "政府調達":
            continue
        ents = iss["entries"]
        pages = set()
        for i, e in enumerate(ents):
            if "破産" in e["title"]:
                start = e["page"]
                end = start
                for nxt in ents[i + 1:]:
                    if nxt["page"] > start:
                        end = nxt["page"] - 1
                        break
                else:
                    end = start + 39  # 次項目が無い場合は最大40ページまで探る
                if end - start > 79:
                    end = start + 79
                pages.update(range(start, end + 1))
        iss["target_pages"] = sorted(pages)
    return [i for i in issues.values() if i["target_pages"]]

def pdf_url(ymd, issue_id, page):
    return f"{BASE}/{ymd}/{issue_id}/pdf/{issue_id}{page:04d}.pdf"

def viewer_url(ymd, issue_id, page):
    return f"{BASE}/{ymd}/{issue_id}/{issue_id}{page:04d}f.html"

# ---------------------------------------------------------------- AES / PDF復号
# 官報の公告ページPDFは AES-256（V5/R6、ユーザーパスワード空）で暗号化
# されている。標準ライブラリにAESが無いため、ここに最小限の実装を持つ。
def _gf_mul(a, b):
    r = 0
    while b:
        if b & 1:
            r ^= a
        a = ((a << 1) ^ 0x11B) & 0xFF if a & 0x80 else a << 1
        b >>= 1
    return r

def _make_aes_tables():
    exp = [0] * 512
    log = [0] * 256
    x = 1
    for i in range(255):
        exp[i] = x
        log[x] = i
        x = _gf_mul(x, 3)
    for i in range(255, 512):
        exp[i] = exp[i - 255]
    sbox = [0] * 256
    isbox = [0] * 256
    for i in range(256):
        inv = 0 if i == 0 else exp[255 - log[i]]
        s = inv
        for shift in (1, 2, 3, 4):
            s ^= ((inv << shift) | (inv >> (8 - shift))) & 0xFF
        s = (s ^ 0x63) & 0xFF
        sbox[i] = s
        isbox[s] = i
    def mul(c, v):
        return 0 if v == 0 else exp[log[c] + log[v]]
    te = [[0] * 256 for _ in range(4)]
    td = [[0] * 256 for _ in range(4)]
    for i in range(256):
        s = sbox[i]
        s2, s3 = mul(2, s), mul(3, s)
        te[0][i] = (s2 << 24) | (s << 16) | (s << 8) | s3
        te[1][i] = (s3 << 24) | (s2 << 16) | (s << 8) | s
        te[2][i] = (s << 24) | (s3 << 16) | (s2 << 8) | s
        te[3][i] = (s << 24) | (s << 16) | (s3 << 8) | s2
        si = isbox[i]
        m9, m11, m13, m14 = mul(9, si), mul(11, si), mul(13, si), mul(14, si)
        td[0][i] = (m14 << 24) | (m9 << 16) | (m13 << 8) | m11
        td[1][i] = (m11 << 24) | (m14 << 16) | (m9 << 8) | m13
        td[2][i] = (m13 << 24) | (m11 << 16) | (m14 << 8) | m9
        td[3][i] = (m9 << 24) | (m13 << 16) | (m11 << 8) | m14
    return sbox, isbox, te, td, mul

_SBOX, _ISBOX, _TE, _TD, _GF_MUL = _make_aes_tables()
_RCON = [0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1B, 0x36]

def _aes_expand_key(key):
    nk = len(key) // 4
    nr = nk + 6
    w = [int.from_bytes(key[i * 4:i * 4 + 4], "big") for i in range(nk)]
    for i in range(nk, 4 * (nr + 1)):
        t = w[i - 1]
        if i % nk == 0:
            t = ((_SBOX[(t >> 16) & 0xFF] << 24) | (_SBOX[(t >> 8) & 0xFF] << 16)
                 | (_SBOX[t & 0xFF] << 8) | _SBOX[(t >> 24) & 0xFF])
            t ^= _RCON[i // nk - 1] << 24
        elif nk > 6 and i % nk == 4:
            t = ((_SBOX[(t >> 24) & 0xFF] << 24) | (_SBOX[(t >> 16) & 0xFF] << 16)
                 | (_SBOX[(t >> 8) & 0xFF] << 8) | _SBOX[t & 0xFF])
        w.append(w[i - nk] ^ t)
    return w, nr

def _inv_mix_word(x):
    b = [(x >> 24) & 0xFF, (x >> 16) & 0xFF, (x >> 8) & 0xFF, x & 0xFF]
    m = _GF_MUL
    return ((m(14, b[0]) ^ m(11, b[1]) ^ m(13, b[2]) ^ m(9, b[3])) << 24
            | (m(9, b[0]) ^ m(14, b[1]) ^ m(11, b[2]) ^ m(13, b[3])) << 16
            | (m(13, b[0]) ^ m(9, b[1]) ^ m(14, b[2]) ^ m(11, b[3])) << 8
            | (m(11, b[0]) ^ m(13, b[1]) ^ m(9, b[2]) ^ m(14, b[3])))

def aes_cbc(key, iv, data, encrypt=True):
    """AES-CBC。data は16の倍数であること。"""
    w, nr = _aes_expand_key(key)
    te0, te1, te2, te3 = _TE
    td0, td1, td2, td3 = _TD
    sb, isb = _SBOX, _ISBOX
    out = bytearray()
    prev = [int.from_bytes(iv[i * 4:i * 4 + 4], "big") for i in range(4)]
    if not encrypt:
        dw = w[:4] + [_inv_mix_word(x) for x in w[4:4 * nr]] + w[4 * nr:]
    for off in range(0, len(data), 16):
        s = [int.from_bytes(data[off + i * 4:off + i * 4 + 4], "big")
             for i in range(4)]
        if encrypt:
            s = [s[i] ^ prev[i] ^ w[i] for i in range(4)]
            for rnd in range(1, nr):
                rk = w[rnd * 4:rnd * 4 + 4]
                s = [te0[s[0] >> 24] ^ te1[(s[1] >> 16) & 0xFF]
                     ^ te2[(s[2] >> 8) & 0xFF] ^ te3[s[3] & 0xFF] ^ rk[0],
                     te0[s[1] >> 24] ^ te1[(s[2] >> 16) & 0xFF]
                     ^ te2[(s[3] >> 8) & 0xFF] ^ te3[s[0] & 0xFF] ^ rk[1],
                     te0[s[2] >> 24] ^ te1[(s[3] >> 16) & 0xFF]
                     ^ te2[(s[0] >> 8) & 0xFF] ^ te3[s[1] & 0xFF] ^ rk[2],
                     te0[s[3] >> 24] ^ te1[(s[0] >> 16) & 0xFF]
                     ^ te2[(s[1] >> 8) & 0xFF] ^ te3[s[2] & 0xFF] ^ rk[3]]
            rk = w[nr * 4:nr * 4 + 4]
            s = [((sb[s[0] >> 24] << 24) | (sb[(s[1] >> 16) & 0xFF] << 16)
                  | (sb[(s[2] >> 8) & 0xFF] << 8) | sb[s[3] & 0xFF]) ^ rk[0],
                 ((sb[s[1] >> 24] << 24) | (sb[(s[2] >> 16) & 0xFF] << 16)
                  | (sb[(s[3] >> 8) & 0xFF] << 8) | sb[s[0] & 0xFF]) ^ rk[1],
                 ((sb[s[2] >> 24] << 24) | (sb[(s[3] >> 16) & 0xFF] << 16)
                  | (sb[(s[0] >> 8) & 0xFF] << 8) | sb[s[1] & 0xFF]) ^ rk[2],
                 ((sb[s[3] >> 24] << 24) | (sb[(s[0] >> 16) & 0xFF] << 16)
                  | (sb[(s[1] >> 8) & 0xFF] << 8) | sb[s[2] & 0xFF]) ^ rk[3]]
            prev = s
        else:
            cipher = s[:]
            s = [s[i] ^ w[nr * 4 + i] for i in range(4)]
            for rnd in range(nr - 1, 0, -1):
                rk = dw[rnd * 4:rnd * 4 + 4]
                s = [td0[s[0] >> 24] ^ td1[(s[3] >> 16) & 0xFF]
                     ^ td2[(s[2] >> 8) & 0xFF] ^ td3[s[1] & 0xFF] ^ rk[0],
                     td0[s[1] >> 24] ^ td1[(s[0] >> 16) & 0xFF]
                     ^ td2[(s[3] >> 8) & 0xFF] ^ td3[s[2] & 0xFF] ^ rk[1],
                     td0[s[2] >> 24] ^ td1[(s[1] >> 16) & 0xFF]
                     ^ td2[(s[0] >> 8) & 0xFF] ^ td3[s[3] & 0xFF] ^ rk[2],
                     td0[s[3] >> 24] ^ td1[(s[2] >> 16) & 0xFF]
                     ^ td2[(s[1] >> 8) & 0xFF] ^ td3[s[0] & 0xFF] ^ rk[3]]
            rk = w[0:4]
            s = [(((isb[s[0] >> 24] << 24) | (isb[(s[3] >> 16) & 0xFF] << 16)
                   | (isb[(s[2] >> 8) & 0xFF] << 8) | isb[s[1] & 0xFF])
                  ^ rk[0] ^ prev[0]),
                 (((isb[s[1] >> 24] << 24) | (isb[(s[0] >> 16) & 0xFF] << 16)
                   | (isb[(s[3] >> 8) & 0xFF] << 8) | isb[s[2] & 0xFF])
                  ^ rk[1] ^ prev[1]),
                 (((isb[s[2] >> 24] << 24) | (isb[(s[1] >> 16) & 0xFF] << 16)
                   | (isb[(s[0] >> 8) & 0xFF] << 8) | isb[s[3] & 0xFF])
                  ^ rk[2] ^ prev[2]),
                 (((isb[s[3] >> 24] << 24) | (isb[(s[2] >> 16) & 0xFF] << 16)
                   | (isb[(s[1] >> 8) & 0xFF] << 8) | isb[s[0] & 0xFF])
                  ^ rk[3] ^ prev[3])]
            prev = cipher
        for x in s:
            out += x.to_bytes(4, "big")
    return bytes(out)

def _pdf_literal_string(pdf, key):
    """暗号化辞書の /U(...) のようなリテラル文字列を取り出す。"""
    m = re.search(rb"/" + key + rb"\s*\(", pdf)
    if not m:
        return None
    i = m.end()
    out = bytearray()
    depth = 1
    while i < len(pdf) and depth:
        c = pdf[i]
        if c == 0x5C:  # backslash
            n = pdf[i + 1:i + 2]
            mp = {b"n": 10, b"r": 13, b"t": 9, b"b": 8, b"f": 12,
                  b"(": 40, b")": 41, b"\\": 92}
            if n in mp:
                out.append(mp[n]); i += 2
            elif n.isdigit():
                j = i + 1
                oct_digits = b""
                while j < len(pdf) and len(oct_digits) < 3 and pdf[j:j + 1].isdigit():
                    oct_digits += pdf[j:j + 1]; j += 1
                out.append(int(oct_digits, 8) & 0xFF); i = j
            elif n in (b"\r", b"\n"):
                i += 2
                if n == b"\r" and pdf[i:i + 1] == b"\n":
                    i += 1
            else:
                out += n; i += 2
        elif c == 0x28:
            depth += 1; out.append(c); i += 1
        elif c == 0x29:
            depth -= 1
            if depth:
                out.append(c)
            i += 1
        else:
            out.append(c); i += 1
    return bytes(out)

def _hash_r6(password, salt, udata):
    import hashlib
    k = hashlib.sha256(password + salt + udata).digest()
    rnd = 0
    while True:
        rnd += 1
        k1 = (password + k + udata) * 64
        e = aes_cbc(k[:16], k[16:32], k1, encrypt=True)
        h = (hashlib.sha256, hashlib.sha384, hashlib.sha512)[sum(e[:16]) % 3]
        k = h(e).digest()  # ラウンド中は切り捨てない（最終結果のみ32バイト）
        if rnd >= 64 and e[-1] <= rnd - 32:
            return k[:32]

def pdf_file_key(pdf, password=b""):
    """AES-256 (V5/R6) PDFのファイル暗号化キーを空パスワードで取り出す。"""
    if b"/Encrypt" not in pdf:
        return None
    u = _pdf_literal_string(pdf, b"U")
    ue = _pdf_literal_string(pdf, b"UE")
    if not u or not ue or len(u) < 48:
        return None
    if _hash_r6(password, u[32:40], b"") != u[:32]:
        return None
    intermediate = _hash_r6(password, u[40:48], b"")
    return aes_cbc(intermediate, b"\x00" * 16, ue, encrypt=False)

def pdf_decrypt_stream(file_key, raw):
    if not file_key or len(raw) < 32 or len(raw) % 16:
        return raw
    pt = aes_cbc(file_key, raw[:16], raw[16:], encrypt=False)
    pad = pt[-1]
    if 1 <= pad <= 16:
        pt = pt[:-pad]
    return pt

# ---------------------------------------------------------------- PDF画像抽出
def extract_page_image(pdf):
    """公告ページPDFからページ画像を取り出す。
    戻り値: (kind, width, height, data) kind='gray'|'jpeg' または None。
    gray の data は行優先のグレースケール画素列（保存時の向きのまま）。"""
    file_key = pdf_file_key(pdf)
    best = None
    for m in re.finditer(rb"(?<![A-Za-z])stream\r?\n", pdf):
        head = pdf[max(0, m.start() - 1200):m.start()]
        # 直近のオブジェクト辞書だけを見る（前のオブジェクトの値を拾わない）
        obj_at = head.rfind(b"obj")
        if obj_at >= 0:
            head = head[obj_at:]
        if b"/Subtype" not in head or b"/Image" not in head:
            continue
        wm = re.search(rb"/Width\s+(\d+)", head)
        hm = re.search(rb"/Height\s+(\d+)", head)
        if not wm or not hm:
            continue
        w, h = int(wm.group(1)), int(hm.group(1))
        if best and w * h <= best[1] * best[2]:
            continue
        lm = re.search(rb"/Length\s+(\d+)", head)
        if lm:
            raw = pdf[m.end():m.end() + int(lm.group(1))]
        else:
            end = pdf.find(b"endstream", m.end())
            if end < 0:
                continue
            raw = pdf[m.end():end].rstrip(b"\r\n")
        if file_key:
            raw = pdf_decrypt_stream(file_key, raw)
        filt = re.search(rb"/Filter\s*/(\w+)", head)
        filt = filt.group(1).decode() if filt else ""
        if filt == "DCTDecode":
            best = ("jpeg", w, h, raw)
        elif filt == "FlateDecode":
            try:
                dec = zlib.decompress(raw)
            except zlib.error:
                continue
            if len(dec) == w * h:
                best = ("gray", w, h, dec)
            elif len(dec) == h * (w + 1):  # PNG予測子つき
                best = ("gray", w, h, _unpredict(dec, w, h))
            elif len(dec) == w * h * 3:  # RGB -> グレー化
                g = bytearray(w * h)
                for i in range(w * h):
                    g[i] = dec[i * 3]
                best = ("gray", w, h, bytes(g))
    return best

def _unpredict(dec, w, h):
    out = bytearray(w * h)
    prev = bytearray(w)
    pos = 0
    for y in range(h):
        f = dec[pos]; pos += 1
        row = bytearray(dec[pos:pos + w]); pos += w
        if f == 1:
            for i in range(1, w):
                row[i] = (row[i] + row[i - 1]) & 0xFF
        elif f == 2:
            for i in range(w):
                row[i] = (row[i] + prev[i]) & 0xFF
        elif f == 3:
            for i in range(w):
                left = row[i - 1] if i else 0
                row[i] = (row[i] + ((left + prev[i]) >> 1)) & 0xFF
        elif f == 4:
            for i in range(w):
                a = row[i - 1] if i else 0
                b = prev[i]
                c = prev[i - 1] if i else 0
                p = a + b - c
                pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                pr = a if (pa <= pb and pa <= pc) else (b if pb <= pc else c)
                row[i] = (row[i] + pr) & 0xFF
        out[y * w:(y + 1) * w] = row
        prev = row
    return bytes(out)

def rotate_cw_gray(w, h, data):
    """保存時の向き（縦長・横倒し）を時計回り90度回して正立させる。"""
    # 出力は h x w。出力行 y = 入力列 y を下から上へ
    rows = [data[y::w][::-1] for y in range(w)]
    return h, w, b"".join(rows)

def write_png_gray(path, w, h, data):
    def chunk(tag, payload):
        c = struct.pack(">I", len(payload)) + tag + payload
        return c + struct.pack(">I", zlib.crc32(tag + payload) & 0xFFFFFFFF)
    raw = b"".join(b"\x00" + data[y * w:(y + 1) * w] for y in range(h))
    png = (b"\x89PNG\r\n\x1a\n"
           + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 0, 0, 0, 0))
           + chunk(b"IDAT", zlib.compress(raw, 6))
           + chunk(b"IEND", b""))
    with open(path, "wb") as f:
        f.write(png)
    return png

# ---------------------------------------------------------------- OCR
def find_tesseract(explicit=None):
    cands = []
    if explicit:
        cands.append(explicit)
    here = os.path.dirname(os.path.abspath(__file__))
    root = os.path.dirname(os.path.dirname(here))
    cands += [os.path.join(root, "tools", "tesseract", "tesseract.exe"),
              os.path.join(root, "tools", "tesseract", "tesseract"),
              os.path.join(here, "ocr", "tesseract.exe"),
              os.path.join(here, "ocr", "tesseract"),
              shutil.which("tesseract") or "",
              r"C:\Program Files\Tesseract-OCR\tesseract.exe",
              r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe"]
    for c in cands:
        if c and os.path.isfile(c):
            return c
    return None

def ocr_tesseract(tess, png_bytes):
    env = dict(os.environ)
    env.setdefault("OMP_THREAD_LIMIT", "2")  # 並列実行時の競合を抑える
    tessdata = os.path.join(os.path.dirname(os.path.abspath(tess)), "tessdata")
    if os.path.isdir(tessdata):
        env.setdefault("TESSDATA_PREFIX", tessdata)
    p = subprocess.run([tess, "stdin", "stdout", "-l", "jpn", "--psm", "1"],
                       input=png_bytes, capture_output=True, timeout=600, env=env)
    if p.returncode != 0:
        raise RuntimeError("tesseract失敗: " +
                           p.stderr.decode("utf-8", "replace")[:300])
    return p.stdout.decode("utf-8", "replace")

WIN_OCR_PS1 = r'''
param([string]$ImagePath, [string]$OutPath)
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics.Imaging, ContentType = WindowsRuntime]
$null = [Windows.Media.Ocr.OcrEngine, Windows.Media.Ocr, ContentType = WindowsRuntime]
$null = [Windows.Globalization.Language, Windows.Globalization, ContentType = WindowsRuntime]
function Await($op, $type) {
  $m = [System.WindowsRuntimeSystemExtensions].GetMethods() |
    Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and
      $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } |
    Select-Object -First 1
  $t = $m.MakeGenericMethod($type).Invoke($null, @($op))
  $t.Wait()
  return $t.Result
}
$file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($ImagePath)) ([Windows.Storage.StorageFile])
$stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
$decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
$bitmap = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
$lang = New-Object Windows.Globalization.Language("ja")
$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($lang)
if (-not $engine) { throw "Japanese OCR language is not available" }
$result = Await ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
[System.IO.File]::WriteAllText($OutPath, $result.Text, [System.Text.Encoding]::UTF8)
'''

def ocr_windows(png_path, workdir):
    ps1 = os.path.join(workdir, "kanpo-ocr-win.ps1")
    if not os.path.isfile(ps1):
        with open(ps1, "w", encoding="utf-8") as f:
            f.write(WIN_OCR_PS1)
    out = png_path + ".txt"
    p = subprocess.run(
        ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass",
         "-File", ps1, "-ImagePath", os.path.abspath(png_path),
         "-OutPath", os.path.abspath(out)],
        capture_output=True, timeout=600)
    if p.returncode != 0 or not os.path.isfile(out):
        raise RuntimeError("Windows OCR失敗: " +
                           (p.stderr or p.stdout).decode("utf-8", "replace")[:300])
    with open(out, encoding="utf-8") as f:
        return f.read()

# ---------------------------------------------------------------- 公告の分割・抽出
CASE_RE = re.compile(r"(令和|平成)(\d{1,2})年[（(]([フモ再ヒミク7つ])[）)]第(\d+)号")
COURT_RE = re.compile(r"([^\s、。]{2,24}?(?:地方裁判所|簡易裁判所|高等裁判所|家庭裁判所)"
                      r"(?:[^\s、。]{0,10}?(?:支部|民事部|第\d+部))?)")

def normalize_lines(text):
    lines = []
    for ln in text.splitlines():
        ln = ln.replace("　", " ").strip()
        ln = re.sub(r"(?<=[\d一二三四五六七八九十])\s+(?=[\d年月日時分号])", "", ln)
        ln = re.sub(r"\s+", " ", ln)
        lines.append(ln)
    return lines

def fix_reiwa_year(y):
    """OCRで令和8年→令和38年のような誤読を、あり得る範囲へ寄せる。"""
    cur = date.today().year - 2018
    if y > cur + 2 and str(y).startswith("3") and int(str(y)[1:]) <= cur + 2:
        return int(str(y)[1:])
    return y

def classify(t):
    if "免責" in t and ("許可" in t and "意見申述" not in t.split("許可")[0][-20:]):
        if re.search(r"免責を許可|免責許可決定|免責許可の決定", t):
            return "免責許可"
    if "配当" in t and re.search(r"配当公告|配当を実施|配当表|最後配当|中間配当|簡易配当", t):
        return "配当公告"
    if re.search(r"財産状況報告集会|債権者集会", t) and "期日" in t:
        if "破産手続を開始" in t:
            return "開始決定・集会期日"
        return "集会期日"
    if "破産手続終結" in t or "破産手続を終結" in t:
        return "終結"
    if "破産手続を開始" in t and "破産手続を廃止" in t:
        return "開始・同時廃止"
    if "破産手続を開始" in t:
        return "開始決定"
    if re.search(r"破産手続廃止|破産手続を廃止", t):
        return "廃止"
    if re.search(r"計算報告|任務終了", t):
        return "管財人計算報告"
    if re.search(r"免責意見申[述玉直]期間", t):
        return "免責意見申述期間"
    if "債権届出" in t:
        return "債権届出期間等"
    if "免責" in t:
        return "免責関係"
    return "その他破産関係"

def extract_fields(chunk_lines, header_match):
    t = "\n".join(chunk_lines)
    flat = t.replace("\n", "")
    f = {}
    if header_match:
        era, y, sym, num = header_match.groups()
        if era == "令和":
            y = fix_reiwa_year(int(y))
        if sym in "7つ":
            sym = "フ"
        f["case_no"] = f"{era}{y}年（{sym}）第{int(num)}号"
    courts = COURT_RE.findall(flat)
    if courts:
        f["court"] = courts[-1]
    m = re.search(r"(?:債務者|破産者)\s*([^\n]{1,40})", t)
    if m:
        name = m.group(1).strip()
        name = re.split(r"\s*\d\s*決定年月日", name)[0].strip()
        if name and "について" not in name:
            f["debtor"] = name
        # 住所: 事件番号の行から債務者の行の手前まで
        if header_match:
            addr_lines = []
            for ln in chunk_lines[1:]:
                if re.match(r"(債務者|破産者)", ln):
                    break
                if ln:
                    addr_lines.append(ln)
            if addr_lines:
                f["address"] = "".join(addr_lines)[:120]
    m = re.search(r"破産管財人\s*([^\n、。]{2,20})", t)
    if m and not re.search(r"任務|選任|の|は|が", m.group(1)[:4]):
        f["trustee"] = m.group(1).strip()
    m = re.search(r"決定年月日時?\s*([^\n]{4,30})", t)
    if m:
        f["decision"] = m.group(1).strip()
    m = re.search(r"免責意見申[述玉直]期間\s*([^\n]{4,30})", t)
    if m:
        f["discharge_deadline"] = m.group(1).strip()
    m = re.search(r"債権届出期間\s*([^\n]{4,40})", t)
    if m:
        f["claim_deadline"] = m.group(1).strip()
    m = re.search(r"((?:財産状況報告集会|債権者集会)[^\n]{0,40}?(?:令和|平成)\d+年\d+月\d+日[^\n]{0,20})", flat)
    if m:
        f["meeting"] = m.group(1).strip()
    return f

def split_notices(page_texts):
    """号全体のOCRテキスト（ページ順）から破産関係公告を切り出す。
    page_texts: [(page, text), ...] 戻り値: [(page, header_match, lines), ...]"""
    joined_lines = []  # (page, line)
    for page, text in page_texts:
        for ln in normalize_lines(text):
            joined_lines.append((page, ln))
    # 事件番号ヘッダの位置を探す
    starts = []
    for i, (page, ln) in enumerate(joined_lines):
        m = CASE_RE.search(ln.replace(" ", ""))
        if m and ln.replace(" ", "").startswith(m.group(0)[:4]):
            starts.append((i, page, m))
    chunks = []
    if starts and starts[0][0] > 0:
        head = joined_lines[:starts[0][0]]
        if any("破産" in ln or "免責" in ln for _, ln in head):
            chunks.append((head[0][0], None, [ln for _, ln in head]))
    for j, (i, page, m) in enumerate(starts):
        end = starts[j + 1][0] if j + 1 < len(starts) else len(joined_lines)
        lines = [ln for _, ln in joined_lines[i:end]]
        chunks.append((page, m, lines))
    out = []
    for page, m, lines in chunks:
        t = "\n".join(lines)
        if "破産" not in t and "免責" not in t:
            continue  # 相続・再生・更生など破産以外は対象外
        if len(t.strip()) < 20:
            continue
        out.append((page, m, lines))
    return out

def notice_record(ymd, iss, page, header_match, lines):
    text = "\n".join([ln for ln in lines if ln.strip()]).strip()
    fields = extract_fields(lines, header_match)
    cat = classify(text.replace("\n", ""))
    texthash = hashlib.sha1(re.sub(r"\s+", "", text).encode("utf-8")).hexdigest()[:12]
    key = "|".join([ymd, iss["issue_id"], fields.get("case_no", ""),
                    fields.get("court", ""), cat, texthash])
    rec = {
        "id": hashlib.sha1(key.encode("utf-8")).hexdigest()[:16],
        "date": ymd,
        "issue": iss["label"],
        "issue_id": iss["issue_id"],
        "page": page,
        "category": cat,
        "source_url": viewer_url(ymd, iss["issue_id"], page),
        "pdf_url": pdf_url(ymd, iss["issue_id"], page),
        "text": text,
        "collected_at": datetime.now().isoformat(timespec="seconds"),
    }
    rec.update(fields)
    return rec

# ---------------------------------------------------------------- 蓄積データ
def atomic_write_bytes(path, data):
    """一時ファイルに書いてから置換する（書き込み途中で終了しても壊れない）。"""
    tmp = path + ".tmp"
    with open(tmp, "wb") as f:
        f.write(data)
        f.flush()
        os.fsync(f.fileno())
    os.replace(tmp, path)

def atomic_write_text(path, text):
    atomic_write_bytes(path, text.encode("utf-8"))

class Store:
    def __init__(self, data_dir):
        self.dir = data_dir
        os.makedirs(os.path.join(data_dir, "text"), exist_ok=True)
        os.makedirs(os.path.join(data_dir, "pending"), exist_ok=True)
        self.notices_path = os.path.join(data_dir, "notices.jsonl")
        self.state_path = os.path.join(data_dir, "issues.json")
        self.state = {"format": DATA_FORMAT, "version": VERSION,
                      "updated_at": None, "dates": {}, "issues": {}}
        if os.path.isfile(self.state_path):
            with open(self.state_path, encoding="utf-8") as f:
                self.state.update(json.load(f))
        self.known_ids = set()
        self.notice_count = 0
        self._repair_notices_tail()
        if os.path.isfile(self.notices_path):
            with open(self.notices_path, encoding="utf-8") as f:
                for ln in f:
                    ln = ln.strip()
                    if not ln:
                        continue
                    self.notice_count += 1
                    try:
                        self.known_ids.add(json.loads(ln)["id"])
                    except Exception:
                        pass
    def _repair_notices_tail(self):
        """追記の途中で強制終了した場合の、末尾の書きかけ行を取り除く。
        書きかけの1件は未確定として捨て、次回収集で取り直す（既存分は消さない）。"""
        if not os.path.isfile(self.notices_path):
            return
        with open(self.notices_path, "rb") as f:
            data = f.read()
        if not data or data.endswith(b"\n"):
            return
        cut = data.rfind(b"\n") + 1
        tail = data[cut:]
        try:
            json.loads(tail.decode("utf-8"))
        except Exception:
            with open(self.notices_path, "r+b") as f:
                f.truncate(cut)
        else:
            with open(self.notices_path, "ab") as f:
                f.write(b"\n")
    def append_notices(self, records):
        """追記のみ。既存IDは追加しない。追加件数を返す。"""
        new = [r for r in records if r["id"] not in self.known_ids]
        if new:
            with open(self.notices_path, "a", encoding="utf-8") as f:
                for r in new:
                    f.write(json.dumps(r, ensure_ascii=False) + "\n")
                    self.known_ids.add(r["id"])
                f.flush()
                os.fsync(f.fileno())
            self.notice_count += len(new)
        return len(new), len(records) - len(new)
    def save_state(self):
        self.state["updated_at"] = datetime.now().isoformat(timespec="seconds")
        self.state["version"] = VERSION
        self.state["notice_count"] = self.notice_count
        if os.path.isfile(self.state_path):
            with open(self.state_path, "rb") as f:
                atomic_write_bytes(self.state_path + ".bak", f.read())
        atomic_write_text(self.state_path,
                          json.dumps(self.state, ensure_ascii=False, indent=1))
    def text_path(self, ymd, issue_id, page):
        d = os.path.join(self.dir, "text", ymd)
        os.makedirs(d, exist_ok=True)
        return os.path.join(d, f"{issue_id}_{page:04d}.txt")
    def pending_path(self, ymd, issue_id, page):
        return os.path.join(self.dir, "pending", f"{ymd}_{issue_id}_{page:04d}.pdf")

# ---------------------------------------------------------------- 収集本体
def ocr_page_image(img, ocr_mode, tess, workdir, tag):
    kind, w, h, data = img
    if kind == "gray":
        # 保存時の向きが縦長なら横倒しなので正立させる
        if h > w:
            w, h, data = rotate_cw_gray(w, h, data)
        png_path = os.path.join(workdir, tag + ".png")
        png = write_png_gray(png_path, w, h, data)
    else:  # jpeg はそのまま渡し、向きはOCR側の自動判定に任せる
        png_path = os.path.join(workdir, tag + ".jpg")
        with open(png_path, "wb") as f:
            f.write(data)
        png = data
    try:
        if ocr_mode in ("auto", "tesseract") and tess:
            return ocr_tesseract(tess, png), "tesseract"
        if ocr_mode in ("auto", "windows") and sys.platform.startswith("win"):
            return ocr_windows(png_path, workdir), "windows-ocr"
        if ocr_mode == "tesseract" and not tess:
            raise RuntimeError("Tesseractが見つかりません")
        raise RuntimeError("利用できるOCRエンジンがありません")
    finally:
        try:
            os.remove(png_path)
        except OSError:
            pass

def commit_notices(store, ymd, iss, st, page_texts, final, seen):
    """ここまでのページ分を公告に分割して蓄積し、取得済み管理も保存する。
    final=False のときは、次ページへ続く可能性がある最後の公告を保留する
    （途中で切れた公告が別レコードとして残るのを防ぐため。保留分は
    次ページ処理時、または号の最後に確定する）。
    seen: この実行で処理済みのレコードID（重複件数を二重に数えないため）"""
    ordered = [(p, page_texts[p]) for p in sorted(page_texts)]
    chunks = split_notices(ordered) if ordered else []
    if not final and chunks:
        chunks = chunks[:-1]
    records = [notice_record(ymd, iss, page, m, lines)
               for page, m, lines in chunks]
    fresh = [r for r in records if r["id"] not in seen]
    seen.update(r["id"] for r in records)
    new, dup = store.append_notices(fresh)
    st["notices"] = st.get("notices", 0) + new
    store.save_state()
    return new, dup

def collect_issue(fetcher, store, ymd, iss, args, tess, workdir):
    """1つの号の未取得ページを、ページ単位で逐次保存しながら収集する。
    途中で中断しても、処理済みページ分は蓄積に残る。戻り値: 統計dict"""
    st = store.state["issues"].setdefault(iss["issue_id"], {
        "date": ymd, "label": iss["label"], "type": iss["type"],
        "pages_done": [], "pages_pending": [], "notices": 0})
    done = set(st["pages_done"])
    todo = [p for p in iss["target_pages"] if p not in done]
    if args.max_pages:
        todo = todo[:args.max_pages]
    stats = {"pages": 0, "notices_new": 0, "notices_dup": 0,
             "pending": 0, "missing": 0}
    page_texts = {}
    # 既存テキスト（再解析・続きの公告用）
    for p in iss["target_pages"]:
        tp = store.text_path(ymd, iss["issue_id"], p)
        if os.path.isfile(tp):
            with open(tp, encoding="utf-8") as f:
                page_texts[p] = f.read()
    seen = set()
    if not todo:
        # 前回、最終ページ処理の直後に中断した場合の未反映分を確定する
        if page_texts:
            new, dup = commit_notices(store, ymd, iss, st, page_texts,
                                      final=True, seen=seen)
            stats["notices_new"] += new
            stats["notices_dup"] += dup
        return stats
    # OCR（並列）。取得と並行して進め、終わったページから順に保存する
    def do_ocr(item):
        p, pdf = item
        try:
            img = extract_page_image(pdf)
        except Exception as e:
            return p, None, f"ページ画像を取り出せませんでした（{e}）"
        if img is None:
            return p, None, "ページ画像を取り出せませんでした"
        try:
            text, engine = ocr_page_image(
                img, args.ocr, tess, workdir, f"{iss['issue_id']}_{p:04d}")
            return p, text, engine
        except Exception as e:
            return p, None, str(e)
    def commit_page(p, pdf, text, info):
        if text is None:
            atomic_write_bytes(store.pending_path(ymd, iss["issue_id"], p), pdf)
            if p not in st["pages_pending"]:
                st["pages_pending"].append(p)
                st["pages_pending"].sort()
            stats["pending"] += 1
            print(f"    p.{p} 未抽出（{info}）→ pendingに保存")
            store.save_state()
            return
        atomic_write_text(store.text_path(ymd, iss["issue_id"], p), text)
        page_texts[p] = text
        if p not in st["pages_done"]:
            st["pages_done"].append(p)
            st["pages_done"].sort()
        if p in st["pages_pending"]:
            st["pages_pending"].remove(p)
        if args.keep_pdf:
            atomic_write_bytes(store.pending_path(ymd, iss["issue_id"], p), pdf)
        else:
            try:
                os.remove(store.pending_path(ymd, iss["issue_id"], p))
            except OSError:
                pass
        new, dup = commit_notices(store, ymd, iss, st, page_texts,
                                  final=False, seen=seen)
        stats["notices_new"] += new
        stats["notices_dup"] += dup
        print(f"    p.{p} 保存済み（公告 新規{new}件、蓄積合計"
              f" {store.notice_count}件）", flush=True)
    workers = max(1, args.workers)
    queue = []  # 取得済みでOCR完了待ちの (page, pdf, future)
    ex = ThreadPoolExecutor(max_workers=workers)
    try:
        for p in todo:
            url = pdf_url(ymd, iss["issue_id"], p)
            print(f"  取得 {iss['label']} p.{p} ...", flush=True)
            pdf = fetcher.get(url, binary=True)
            if pdf is None:
                stats["missing"] += 1
                print("    PDFがありません（90日経過で削除された可能性）")
                continue
            stats["pages"] += 1
            queue.append((p, pdf, ex.submit(do_ocr, (p, pdf))))
            if len(queue) >= workers:
                p0, pdf0, fut0 = queue[0]
                _, text, info = fut0.result()
                queue.pop(0)
                commit_page(p0, pdf0, text, info)
        while queue:
            p0, pdf0, fut0 = queue[0]
            _, text, info = fut0.result()
            queue.pop(0)
            commit_page(p0, pdf0, text, info)
    except KeyboardInterrupt:
        # 取得済みで未処理のページはPDFをpendingに残し、次回に回す
        for p, pdf, fut in queue:
            fut.cancel()
            atomic_write_bytes(store.pending_path(ymd, iss["issue_id"], p), pdf)
            if p not in st["pages_pending"]:
                st["pages_pending"].append(p)
        st["pages_pending"].sort()
        store.save_state()
        ex.shutdown(wait=False, cancel_futures=True)
        raise
    ex.shutdown(wait=True)
    # 号の最後に、保留していた最後の公告も確定する。ただし未取得ページが
    # 残る場合（--max-pages や未抽出・取得不可）は、続きがある可能性が
    # あるため保留したままにし、次回実行で確定する
    complete = set(iss["target_pages"]) <= set(st["pages_done"])
    new, dup = commit_notices(store, ymd, iss, st, page_texts,
                              final=complete, seen=seen)
    stats["notices_new"] += new
    stats["notices_dup"] += dup
    return stats

def collect_date(fetcher, store, d, args, tess, workdir):
    ymd = d.strftime("%Y%m%d")
    html = fetcher.get(f"{BASE}/{ymd}/{ymd}.fullcontents.html")
    if html is None:
        if d < date.today():
            store.state["dates"][ymd] = {"status": "no_issue", "issues": []}
            store.save_state()
            if d < date.today() - timedelta(days=85):
                print(f"{d} 目次がありません（休日、または無料公開期間"
                      "90日を過ぎた可能性があります）")
            else:
                print(f"{d} 官報なし（休日等）")
        else:
            print(f"{d} まだ発行されていません（午前8時30分発行）")
        return {"pages": 0, "notices_new": 0, "notices_dup": 0,
                "pending": 0, "missing": 0}
    issues = parse_fullcontents(html, ymd)
    total = {"pages": 0, "notices_new": 0, "notices_dup": 0,
             "pending": 0, "missing": 0}
    print(f"{d} 対象の号: " +
          (", ".join(f"{i['label']}（公告{len(i['target_pages'])}ページ）"
                     for i in issues) or "なし"))
    if args.dry_run:
        for i in issues:
            print(f"  {i['label']} {i['issue_id']} pages={i['target_pages']}")
        return total
    for iss in issues:
        s = collect_issue(fetcher, store, ymd, iss, args, tess, workdir)
        for k in total:
            total[k] += s[k]
    store.state["dates"][ymd] = {
        "status": "collected",
        "issues": [i["issue_id"] for i in issues]}
    store.save_state()
    return total

def reocr_pending(store, args, tess, workdir):
    pend_dir = os.path.join(store.dir, "pending")
    files = sorted(f for f in os.listdir(pend_dir) if f.endswith(".pdf"))
    print(f"未抽出PDF: {len(files)}件")
    by_issue = {}
    for fn in files:
        m = re.match(r"(\d{8})_(\d{8}[a-z]\d{5})_(\d{4})\.pdf", fn)
        if m:
            by_issue.setdefault((m.group(1), m.group(2)), []).append(
                (int(m.group(3)), os.path.join(pend_dir, fn)))
    total_new = 0
    for (ymd, issue_id), items in sorted(by_issue.items()):
        st = store.state["issues"].get(issue_id, {})
        iss = {"issue_id": issue_id, "label": st.get("label", issue_id),
               "type": st.get("type", ""), "date": ymd,
               "target_pages": sorted(p for p, _ in items)}
        stt = store.state["issues"].setdefault(issue_id, {
            "date": ymd, "label": iss["label"], "type": iss["type"],
            "pages_done": [], "pages_pending": [], "notices": 0})
        page_texts = {}
        for p in range(1, 400):
            tp = store.text_path(ymd, issue_id, p)
            if os.path.isfile(tp):
                with open(tp, encoding="utf-8") as f:
                    page_texts[p] = f.read()
        seen = set()
        issue_new = 0
        issue_dup = 0
        for p, path in sorted(items):
            with open(path, "rb") as f:
                pdf = f.read()
            try:
                img = extract_page_image(pdf)
            except Exception:
                img = None
            if img is None:
                print(f"  {issue_id} p.{p} 画像を取り出せません")
                continue
            try:
                text, engine = ocr_page_image(
                    img, args.ocr, tess, workdir, f"{issue_id}_{p:04d}")
            except Exception as e:
                print(f"  {issue_id} p.{p} OCR失敗: {e}")
                continue
            atomic_write_text(store.text_path(ymd, issue_id, p), text)
            page_texts[p] = text
            if p not in stt["pages_done"]:
                stt["pages_done"].append(p)
                stt["pages_done"].sort()
            if p in stt["pages_pending"]:
                stt["pages_pending"].remove(p)
            # ページ単位で逐次保存（途中で止めてもここまで残る）
            new, dup = commit_notices(store, ymd, iss, stt, page_texts,
                                      final=False, seen=seen)
            issue_new += new
            issue_dup += dup
            if not args.keep_pdf:
                os.remove(path)
            print(f"  {issue_id} p.{p} 抽出・保存完了（{engine}、"
                  f"公告 新規{new}件、蓄積合計 {store.notice_count}件）",
                  flush=True)
        # 未抽出ページが残っていなければ、保留していた最後の公告も確定する
        new, dup = commit_notices(store, ymd, iss, stt, page_texts,
                                  final=not stt["pages_pending"], seen=seen)
        issue_new += new
        issue_dup += dup
        total_new += issue_new
        print(f"  {iss['label']}: 公告 新規{issue_new}件 / 重複{issue_dup}件")
    store.save_state()
    print(f"再抽出で追加された公告: {total_new}件（蓄積合計 {store.notice_count}件）")

def main():
    ap = argparse.ArgumentParser(description="官報破産情報コレクター " + VERSION)
    ap.add_argument("--data", default=os.path.join(
        os.path.dirname(os.path.abspath(__file__)), "data"),
        help="蓄積データフォルダ（既定: data）")
    ap.add_argument("--from", dest="date_from", help="開始日 YYYY-MM-DD")
    ap.add_argument("--to", dest="date_to", help="終了日 YYYY-MM-DD（既定: 今日）")
    ap.add_argument("--days", type=int, help="直近N日分を対象にする")
    ap.add_argument("--interval", type=float, default=3.0,
                    help="取得間隔（秒、最小2秒、既定3秒）")
    ap.add_argument("--workers", type=int, default=min(4, os.cpu_count() or 1),
                    help="OCR並列数")
    ap.add_argument("--ocr", choices=["auto", "tesseract", "windows", "none"],
                    default="auto", help="OCRエンジン")
    ap.add_argument("--tesseract", help="tesseract実行ファイルのパス")
    ap.add_argument("--keep-pdf", action="store_true",
                    help="抽出後もPDFをpendingフォルダに残す")
    ap.add_argument("--max-pages", type=int, default=0,
                    help="1つの号あたりの取得ページ上限（動作確認用）")
    ap.add_argument("--dry-run", action="store_true",
                    help="目次だけ取得して対象ページを表示する")
    ap.add_argument("--reocr", action="store_true",
                    help="未抽出PDF（pending）をOCRし直す")
    ap.add_argument("--reparse", action="store_true",
                    help="保存済みOCRテキストから公告を再抽出する（追加のみ）")
    args = ap.parse_args()

    store = Store(args.data)
    tess = find_tesseract(args.tesseract)
    print(f"官報破産情報コレクター {VERSION}")
    print(f"蓄積データ: {args.data}（公告 {store.notice_count}件）")
    if args.ocr == "none":
        print("OCR: 使わない（PDFをpendingに保存）")
    elif tess:
        print(f"OCR: Tesseract ({tess})")
    elif sys.platform.startswith("win") and args.ocr in ("auto", "windows"):
        print("OCR: Windows標準OCR（実験的。失敗時はpendingに保存）")
    else:
        print("OCR: 利用できるエンジンがありません。"
              "PDFをpendingに保存します（Tesseract導入後に --reocr）")
    workdir = os.path.join(args.data, ".work")
    os.makedirs(workdir, exist_ok=True)

    try:
        run(store, args, tess, workdir)
    except KeyboardInterrupt:
        print()
        print("中断しました。そこまでに処理が終わったページの公告は、"
              "蓄積に保存済みです。")
        print(f"蓄積合計: 公告 {store.notice_count}件（{store.notices_path}）")
        print("もう一度実行すると、未取得分から再開します。")

def run(store, args, tess, workdir):
    if args.reocr:
        reocr_pending(store, args, tess, workdir)
        return

    today = date.today()
    end = date.fromisoformat(args.date_to) if args.date_to else today
    if args.date_from:
        start = date.fromisoformat(args.date_from)
    elif args.days:
        start = end - timedelta(days=args.days - 1)
    else:
        collected = [d for d, v in store.state["dates"].items()
                     if v.get("status") == "collected"]
        if collected:
            last = datetime.strptime(max(collected), "%Y%m%d").date()
            start = last - timedelta(days=2)  # 特別号外の遅れに備え直近を再確認
        else:
            start = end - timedelta(days=6)  # 初回は直近7日分
        # 途中で止めて未抽出ページが残っている号があれば、その日から再開する
        pending_dates = [v["date"] for v in store.state["issues"].values()
                         if v.get("pages_pending") and v.get("date")]
        if pending_dates:
            start = min(start, datetime.strptime(
                min(pending_dates), "%Y%m%d").date())
    if start < end - timedelta(days=89):
        print("注意: 無料公開は直近90日分までです。"
              "それより古い分は取得できない場合があります。")
    fetcher = Fetcher(args.interval)
    total = {"pages": 0, "notices_new": 0, "notices_dup": 0,
             "pending": 0, "missing": 0}
    d = start
    while d <= end:
        if d.weekday() < 5 or args.date_from or args.days:
            s = collect_date(fetcher, store, d, args, tess, workdir)
            for k in total:
                total[k] += s[k]
        d += timedelta(days=1)
    print(f"完了: 取得ページ{total['pages']} / 公告 新規{total['notices_new']}件"
          f" / 重複{total['notices_dup']}件 / 未抽出{total['pending']}ページ"
          f" / 取得不可{total['missing']}ページ")
    print(f"蓄積合計: 公告 {store.notice_count}件（{store.notices_path}）")
    print("kanpo-hasan.html を開いて、dataフォルダを読み込んでください。")

if __name__ == "__main__":
    main()
