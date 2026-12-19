#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
地域チラシ価格ランキング 収集プログラム Ver.20261210.1.04
Snow Moon

大田原市・那須塩原市・那須町の店舗チラシのうち、公式サイトで公開され
自動収集が可能なものを集め、商品名と価格を抽出して chirashi-data.json
を生成します。

収集対象（公式サイト自社掲載のみ）:
  - 薬王堂      : 店舗ページ掲載のチラシPDF
  - 業務スーパー : 公式サイトの月間特売PDF（東日本エリア）
  - コメリ      : 公式サイトの店舗別チラシ画像
  - トライアル  : 公式店舗ページ掲載のチラシPDF
  - クスリのアオキ: 公式店舗・チラシ検索掲載のチラシPDF

トクバイ／シュフー／クラシルチラシ等の配信プラットフォーム経由の店は、
各プラットフォームの規約・仕組み上、自動収集の対象にしていません。
収集できない店の一覧と理由は、生成JSONとマニュアルに明記します。

価格抽出（OCR）に使うツール:
  - Windowsでは同梱ツール（tools/tesseract、tools/poppler）を優先して使います。
    tesseract（日本語データ jpn / jpn_vert 同梱）と pdftoppm（poppler）です。
    別途インストールは不要です。
  - 同梱ツールが無い／起動できない場合は、システムにインストールされた
    tesseract / pdftoppm にフォールバックします（Mac・Linuxはこちら）。
  - どちらも無い場合は、チラシのメタ情報（店名・期間・URL）だけを収集します。

アクセス間隔は3秒以上あけ、公開情報のみを取得します。

チェーン単位で収集が完了するたびに chirashi-data.json へ逐次保存します。
既存データを読み込んでから更新するため、途中で止めても（Ctrl+C・窓を閉じる等）
完了したチェーン分は保存され、未収集のチェーンは前回データが残ります。

使い方: python3 chirashi-collect.py [--quick]
  --quick: 最新チラシ中心＋低解像度OCRで高速化（価格項目は少なめ）
"""

import json
import os
import re
import subprocess
import sys
import time
import unicodedata
import concurrent.futures
import gzip
import http.client
import urllib.parse
import urllib.request
import urllib.error
from datetime import datetime, timezone, timedelta

VERSION = "Ver.20261210.1.04"
JST = timezone(timedelta(hours=9))
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) chirashi-ranking-collector/1.0"
INTERVAL = 3.0  # 秒（アクセス間隔）
QUICK = "--quick" in sys.argv
PDF_DPI = 120 if QUICK else 150

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
APP_DIR = os.path.dirname(BASE_DIR)
OUT_JSON = os.path.join(BASE_DIR, "..", "chirashi-data.json")
CACHE_DIR = os.path.join(BASE_DIR, "cache")

# 同梱OCRツール（Windows用バイナリ）。アプリフォルダ相対で解決し、
# Windowsで実在する場合のみ優先する。Mac・Linuxではシステムの
# tesseract / pdftoppm を使う（同梱バイナリはWindows用）。
def _bundled_path(*parts):
    # 単体配布時は chirashi-ranking/tools、統合配布時はルートの tools を使う
    for base in (APP_DIR, os.path.dirname(APP_DIR)):
        cand = os.path.join(base, *parts)
        if os.path.exists(cand):
            return cand
    return os.path.join(os.path.dirname(APP_DIR), *parts)


_BUNDLED = {
    "tesseract": _bundled_path("tools", "tesseract", "tesseract.exe"),
    "pdftoppm": _bundled_path("tools", "poppler", "Library", "bin",
                              "pdftoppm.exe"),
}
TESSDATA_DIR = _bundled_path("tools", "tesseract", "tessdata")
_tool_cache = {}


def tool_cmd(name):
    """実行するコマンドを返す。同梱（Windows）→システムの順。
    どちらも使えない場合はNone。"""
    if name in _tool_cache:
        return _tool_cache[name]
    cmd = None
    bundled = _BUNDLED.get(name)
    if os.name == "nt" and bundled and os.path.isfile(bundled) \
            and _tool_runs(bundled):
        cmd = bundled
    elif _tool_runs(name):
        cmd = name
    _tool_cache[name] = cmd
    return cmd


def _tool_runs(cmd):
    try:
        subprocess.run([cmd, "--version"], capture_output=True, timeout=10)
        return True
    except Exception:
        return False


def ocr_env():
    """OCR実行時の環境変数。同梱tesseract使用時は同梱tessdataを指す。"""
    env = dict(os.environ, OMP_THREAD_LIMIT="1")
    if tool_cmd("tesseract") == _BUNDLED["tesseract"] \
            and os.path.isdir(TESSDATA_DIR):
        env["TESSDATA_PREFIX"] = TESSDATA_DIR
    return env

_last_fetch = 0.0


def fetch(url, binary=False, timeout=40):
    """3秒間隔を守ってURLを取得する。失敗時はリトライし、最終的にNone。"""
    global _last_fetch
    safe_url = urllib.parse.quote(
        url, safe=":/?&=#%+@!$'()*+,;~[]")
    last_err = None
    partial = b""
    resume_from = 0
    for attempt in range(8):
        wait = INTERVAL - (time.time() - _last_fetch)
        if wait > 0:
            time.sleep(wait)
        headers = {"User-Agent": UA, "Accept-Encoding": "gzip"}
        if binary and resume_from:
            headers["Range"] = f"bytes={resume_from}-"
            headers.pop("Accept-Encoding")
        req = urllib.request.Request(safe_url, headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                data = r.read()
                if r.headers.get("Content-Encoding") == "gzip":
                    data = gzip.decompress(data)
            _last_fetch = time.time()
            if binary and resume_from:
                data = partial + data
            return data if binary else data.decode("utf-8", errors="ignore")
        except http.client.IncompleteRead as e:
            _last_fetch = time.time()
            last_err = e
            if binary and e.partial:
                partial = (partial + e.partial) if resume_from else e.partial
                resume_from = len(partial)
                continue
            break
        except Exception as e:
            _last_fetch = time.time()
            last_err = e
            if isinstance(e, urllib.error.HTTPError) and e.code in (403, 404):
                break
            if attempt >= 2:
                break
    print(f"  ! 取得失敗 {url} : {last_err}", file=sys.stderr)
    return None


def have_tool(name):
    return tool_cmd(name) is not None


# ---------------------------------------------------------------- 店舗マスタ
# 大田原市・那須塩原市・那須町の店舗（2026-12-10 調査時点）
# source: yakuodo / gyomu / komeri = 自動収集対象、それ以外は link_only
STORES = [
    # --- 薬王堂（ドラッグストア）公式PDF
    {"id": "yakuodo-otawara-kamiokusawa", "chain": "薬王堂", "name": "薬王堂 大田原上奥沢店", "city": "大田原市", "category": "ドラッグストア", "source": "yakuodo", "shop_id": 604},
    {"id": "yakuodo-otawara-wakakusa", "chain": "薬王堂", "name": "薬王堂 大田原若草店", "city": "大田原市", "category": "ドラッグストア", "source": "yakuodo", "shop_id": 533},
    {"id": "yakuodo-otawara-nakadawara", "chain": "薬王堂", "name": "薬王堂 大田原中田原店", "city": "大田原市", "category": "ドラッグストア", "source": "yakuodo", "shop_id": 495},
    {"id": "yakuodo-otawara-kurobane", "chain": "薬王堂", "name": "薬王堂 大田原黒羽店", "city": "大田原市", "category": "ドラッグストア", "source": "yakuodo", "shop_id": 547},
    {"id": "yakuodo-kuroiso-nabekake", "chain": "薬王堂", "name": "薬王堂 黒磯鍋掛店", "city": "那須塩原市", "category": "ドラッグストア", "source": "yakuodo", "shop_id": 473},
    {"id": "yakuodo-kuroiso-saitama", "chain": "薬王堂", "name": "薬王堂 黒磯埼玉店", "city": "那須塩原市", "category": "ドラッグストア", "source": "yakuodo", "shop_id": 475},
    {"id": "yakuodo-kuroiso-toyouraminami", "chain": "薬王堂", "name": "薬王堂 黒磯豊浦南店", "city": "那須塩原市", "category": "ドラッグストア", "source": "yakuodo", "shop_id": 476},
    {"id": "yakuodo-kuroiso-toyosumi", "chain": "薬王堂", "name": "薬王堂 黒磯豊住店", "city": "那須塩原市", "category": "ドラッグストア", "source": "yakuodo", "shop_id": 500},
    {"id": "yakuodo-kuroiso-saitamainamura", "chain": "薬王堂", "name": "薬王堂 黒磯埼玉稲村店", "city": "那須塩原市", "category": "ドラッグストア", "source": "yakuodo", "shop_id": 472},
    {"id": "yakuodo-nishinasuno-iguchi", "chain": "薬王堂", "name": "薬王堂 西那須野井口店", "city": "那須塩原市", "category": "ドラッグストア", "source": "yakuodo", "shop_id": 496},
    # --- 業務スーパー（スーパー）公式PDF（東日本エリア共通）
    {"id": "gyomu-otawara-minami", "chain": "業務スーパー", "name": "業務スーパー 大田原南店", "city": "大田原市", "category": "スーパー", "source": "gyomu"},
    {"id": "gyomu-kuroiso", "chain": "業務スーパー", "name": "業務スーパー 黒磯店", "city": "那須塩原市", "category": "スーパー", "source": "gyomu"},
    {"id": "gyomu-nishinasuno", "chain": "業務スーパー", "name": "業務スーパー 西那須野店", "city": "那須塩原市", "category": "スーパー", "source": "gyomu"},
    # --- コメリ（ホームセンター）公式チラシ画像
    {"id": "komeri-nabekake", "chain": "コメリ", "name": "コメリハード＆グリーン鍋掛店", "city": "那須塩原市", "category": "ホームセンター", "source": "komeri", "shop_code": "0325"},
    {"id": "komeri-power-nasushiobara", "chain": "コメリ", "name": "コメリパワー那須塩原店", "city": "那須塩原市", "category": "ホームセンター", "source": "komeri", "shop_code": "1141"},
    {"id": "komeri-shiobara-sekiya", "chain": "コメリ", "name": "コメリハード＆グリーン塩原関谷店", "city": "那須塩原市", "category": "ホームセンター", "source": "komeri", "shop_code": "0321"},
    {"id": "komeri-nasushiobara", "chain": "コメリ", "name": "コメリハード＆グリーン那須塩原店", "city": "那須塩原市", "category": "ホームセンター", "source": "komeri", "shop_code": "1402"},
    {"id": "komeri-otaki", "chain": "コメリ", "name": "コメリハード＆グリーン小滝店", "city": "大田原市", "category": "ホームセンター", "source": "komeri", "shop_code": "1496"},
    {"id": "komeri-kurobane", "chain": "コメリ", "name": "コメリハード＆グリーン黒羽店", "city": "大田原市", "category": "ホームセンター", "source": "komeri", "shop_code": "1836"},
    {"id": "komeri-nasu-atago", "chain": "コメリ", "name": "コメリハード＆グリーン那須愛宕店", "city": "那須町", "category": "ホームセンター", "source": "komeri", "shop_code": "1157"},
    {"id": "komeri-nasukogen", "chain": "コメリ", "name": "コメリハード＆グリーン那須高原店", "city": "那須町", "category": "ホームセンター", "source": "komeri", "shop_code": "1653"},
    {"id": "komeri-nasu", "chain": "コメリ", "name": "コメリハード＆グリーン那須店", "city": "那須町", "category": "ホームセンター", "source": "komeri", "shop_code": "0304"},
    {"id": "komeri-iono", "chain": "コメリ", "name": "コメリハード＆グリーン伊王野店", "city": "那須町", "category": "ホームセンター", "source": "komeri", "shop_code": "1398"},
    # --- スーパーセンタートライアル（スーパー）公式店舗ページチラシPDF
    {"id": "trial-otawara", "chain": "トライアル", "name": "スーパーセンタートライアル大田原店", "city": "大田原市", "category": "スーパー", "source": "trial", "shop_id": 397},
    {"id": "trial-nasushiobara", "chain": "トライアル", "name": "スーパーセンタートライアル那須塩原店", "city": "那須塩原市", "category": "スーパー", "source": "trial", "shop_id": 160},
    {"id": "trial-mart-nishinasuno", "chain": "トライアル", "name": "トライアルマート西那須野店", "city": "那須塩原市", "category": "スーパー", "source": "trial", "shop_id": 132},
    # --- クスリのアオキ（ドラッグストア）公式チラシPDF
    {"id": "aoki-suehiro", "chain": "クスリのアオキ", "name": "クスリのアオキ 末広店", "city": "大田原市", "category": "ドラッグストア", "source": "aoki", "shop_code": "571"},
    {"id": "aoki-yamanote", "chain": "クスリのアオキ", "name": "クスリのアオキ 山の手店", "city": "大田原市", "category": "ドラッグストア", "source": "aoki", "shop_code": "563"},
    {"id": "aoki-ikkumachi", "chain": "クスリのアオキ", "name": "クスリのアオキ 一区町店", "city": "那須塩原市", "category": "ドラッグストア", "source": "aoki", "shop_code": "1010"},
    {"id": "aoki-mishima", "chain": "クスリのアオキ", "name": "クスリのアオキ 三島店", "city": "那須塩原市", "category": "ドラッグストア", "source": "aoki", "shop_code": "451"},
    {"id": "aoki-nishinasuno-minamimachi", "chain": "クスリのアオキ", "name": "クスリのアオキ 西那須野南町店", "city": "那須塩原市", "category": "ドラッグストア", "source": "aoki", "shop_code": "465"},
    {"id": "aoki-toyosumicho", "chain": "クスリのアオキ", "name": "クスリのアオキ 豊住町店", "city": "那須塩原市", "category": "ドラッグストア", "source": "aoki", "shop_code": "471"},
    {"id": "aoki-kamiatsusaki", "chain": "クスリのアオキ", "name": "クスリのアオキ 上厚崎店", "city": "那須塩原市", "category": "ドラッグストア", "source": "aoki", "shop_code": "514"},
    {"id": "aoki-tayuzuka", "chain": "クスリのアオキ", "name": "クスリのアオキ 太夫塚店", "city": "那須塩原市", "category": "ドラッグストア", "source": "aoki", "shop_code": "569"},
]

# ------------------------------------------------------------ OCRと価格抽出
PRICE_RE = re.compile(
    r"(税込|税別|本体)?\s*([0-9][0-9,]{0,8}(?:\.[0-9]{1,2})?)\s*円"
)
JP_RE = re.compile(r"[ぁ-んァ-ヶ一-龠々ー]")


def ocr_lines(image_path):
    """tesseract TSVから行単位のテキストを復元して返す（行リスト）。"""
    try:
        out = subprocess.run(
            [tool_cmd("tesseract"), image_path, "stdout", "-l", "jpn",
             "--psm", "11", "tsv"],
            capture_output=True, timeout=300, env=ocr_env(),
        ).stdout.decode("utf-8", errors="ignore")
    except Exception as e:
        print(f"  ! OCR失敗 {image_path}: {e}", file=sys.stderr)
        return []
    lines = {}
    rows = out.splitlines()
    if not rows:
        return []
    header = rows[0].split("\t")
    try:
        idx = {name: header.index(name) for name in
               ("block_num", "par_num", "line_num", "left", "top", "conf", "text")}
    except ValueError:
        return []
    for row in rows[1:]:
        cols = row.split("\t")
        if len(cols) <= max(idx.values()):
            continue
        text = cols[idx["text"]].strip()
        if not text:
            continue
        try:
            conf = float(cols[idx["conf"]])
            left = int(float(cols[idx["left"]]))
            top = int(float(cols[idx["top"]]))
        except ValueError:
            continue
        if conf < 20:
            continue
        key = (cols[idx["block_num"]], cols[idx["par_num"]], cols[idx["line_num"]])
        lines.setdefault(key, []).append((left, top, text))
    result = []
    for key in sorted(lines, key=lambda k: min(w[1] for w in lines[k])):
        words = sorted(lines[key])
        result.append({
            "text": "".join(w[2] for w in words),
            "left": min(w[0] for w in words),
            "top": min(w[1] for w in words),
        })
    return result


def clean_name(s):
    s = unicodedata.normalize("NFKC", s)
    s = re.sub(r"[|｜\[\]【】()（）<>＜＞*＊#＃@＠~〜^＾_=＝+＋/／\\＼:：;；\"'’‘]", " ", s)
    s = re.sub(r"\s+", " ", s).strip(" ・、。,.!！?？-―")
    return s


def extract_items_from_lines(lines):
    """OCR行リストから (商品名候補, 価格, 税込区分, 原文行) を抽出する。"""
    items = []
    for i, line in enumerate(lines):
        text = unicodedata.normalize("NFKC", line["text"])
        # OCRが桁区切りカンマをピリオドと誤読するケース（1.054円→1054円）
        text = re.sub(r"(\d)\.(\d{3})(?!\d)", r"\1\2", text)
        text = re.sub(r"(\d)\.(\d{3})(?!\d)", r"\1\2", text)
        for m in PRICE_RE.finditer(text):
            price_s = m.group(2).replace(",", "")
            try:
                price = float(price_s)
            except ValueError:
                continue
            if price < 10 or price > 999999:
                continue
            tax = m.group(1)
            def strip_tax(x):
                x = re.sub(r"(税込参考価格|参考価格|税込価格|税込|税別|本体価格|本体|価格)", " ", x)
                return re.sub(r"\s+", " ", x).strip(" ・、。,.!！?？-―0123456789%()")
            before = strip_tax(clean_name(text[: m.start()]))
            cands = []
            for j in (i - 1, i - 2):
                if j >= 0:
                    c = strip_tax(PRICE_RE.sub(
                        "", clean_name(unicodedata.normalize("NFKC", lines[j]["text"]))))
                    if len(JP_RE.findall(c)) >= 2:
                        cands.append(c)
            prev = cands[0] if cands else ""
            name = before if len(JP_RE.findall(before)) >= 3 else prev
            if len(JP_RE.findall(name)) < 2:
                name = (prev + " " + before).strip()
            if len(JP_RE.findall(name)) < 2 or len(name) < 3:
                continue
            if len(name) > 60:
                name = name[-60:]
            conf = "中" if (tax == "税込" and len(JP_RE.findall(name)) >= 3) else "低"
            items.append({
                "product": name,
                "price": int(price) if price == int(price) else price,
                "tax": tax or "不明",
                "confidence": conf,
                "ocr_line": text.strip(),
            })
    seen = set()
    uniq = []
    for it in items:
        key = (it["product"], it["price"])
        if key in seen:
            continue
        seen.add(key)
        uniq.append(it)
    return uniq


def ocr_image_items(image_path):
    """大きい画像は分割してOCRし、価格項目を集める。"""
    try:
        from PIL import Image
    except ImportError:
        return extract_items_from_lines(ocr_lines(image_path))
    try:
        im = Image.open(image_path)
    except Exception:
        return []
    w, h = im.size
    if max(w, h) < 1600:
        im = im.resize((w * 2, h * 2), Image.LANCZOS)
        tmp = image_path + ".big.png"
        im.save(tmp)
        return extract_items_from_lines(ocr_lines(tmp))
    if h > 6000:
        items = []
        step = h // 2
        overlap = int(step * 0.12)
        for k in range(2):
            y0 = max(0, k * step - (overlap if k else 0))
            y1 = min(h, (k + 1) * step + overlap)
            tmp = f"{image_path}.tile{k}.png"
            im.crop((0, y0, w, y1)).save(tmp)
            items.extend(extract_items_from_lines(ocr_lines(tmp)))
        seen = set()
        uniq = []
        for it in items:
            key = (it["product"], it["price"])
            if key not in seen:
                seen.add(key)
                uniq.append(it)
        return uniq
    return extract_items_from_lines(ocr_lines(image_path))


def pdf_items(pdf_path, dpi=None):
    dpi = dpi or PDF_DPI
    """PDFを画像化してOCRし、価格項目を集める。"""
    prefix = pdf_path + ".page"
    try:
        subprocess.run(
            [tool_cmd("pdftoppm"), "-png", "-r", str(dpi), pdf_path, prefix],
            capture_output=True, timeout=300, check=True,
        )
    except Exception as e:
        print(f"  ! PDF画像化失敗 {pdf_path}: {e}", file=sys.stderr)
        return []
    pages = []
    page = 1
    while page <= 8:
        cand = [f"{prefix}-{page}.png", f"{prefix}-{page:02d}.png"]
        path = next((c for c in cand if os.path.exists(c)), None)
        if not path:
            break
        pages.append((page, path))
        page += 1
    items = []
    ex = concurrent.futures.ThreadPoolExecutor(max_workers=3)
    try:
        futs = {ex.submit(ocr_image_items, path): pg for pg, path in pages}
        for fut in concurrent.futures.as_completed(futs):
            pg = futs[fut]
            print(f"    OCR完了 page {pg}")
            for it in fut.result():
                it["page"] = pg
                items.append(it)
    except KeyboardInterrupt:
        ex.shutdown(wait=False, cancel_futures=True)
        raise
    ex.shutdown(wait=True)
    return items

# ---------------------------------------------------------------- アダプタ
def save_cache(name, data):
    os.makedirs(CACHE_DIR, exist_ok=True)
    path = os.path.join(CACHE_DIR, name)
    with open(path, "wb") as f:
        f.write(data)
    return path


def collect_yakuodo(stores, do_ocr):
    """薬王堂：店舗ページのチラシPDFを収集（店舗共通PDFは重複排除）。"""
    print("■ 薬王堂")
    pdf_to_stores = {}
    for st in stores:
        url = f"https://www.yakuodo.co.jp/shop/{st['shop_id']}/"
        html = fetch(url)
        if not html:
            continue
        pdfs = sorted(set(re.findall(
            r'href="(https://www\.yakuodo\.co\.jp/wp-content/uploads/[^"]+\.pdf)"', html)))
        print(f"  {st['name']}: PDF {len(pdfs)}件")
        for p in pdfs:
            pdf_to_stores.setdefault(p, []).append(st["id"])
    flyers, items = [], []

    def pdf_date(u):
        m = re.search(r"/(\d{4})/(\d{2})/(\d{6})", u)
        return m.group(0) if m else ""

    for pdf_url in sorted(pdf_to_stores, key=pdf_date, reverse=True)[:(2 if QUICK else 3)]:
        fname = "yakuodo_" + os.path.basename(pdf_url)
        flyer = {
            "chain": "薬王堂", "category": "ドラッグストア",
            "title": "薬王堂チラシ（" + os.path.basename(pdf_url) + "）",
            "url": pdf_url, "store_ids": pdf_to_stores[pdf_url],
            "period": "チラシPDF参照", "source": "公式サイトPDF",
        }
        flyers.append(flyer)
        if not do_ocr:
            continue
        data = fetch(pdf_url, binary=True)
        if not data:
            continue
        path = save_cache(fname, data)
        print(f"  OCR中 {fname}（{len(data):,}バイト）")
        for it in pdf_items(path):
            it.update({"chain": "薬王堂", "category": "ドラッグストア",
                       "store_ids": pdf_to_stores[pdf_url],
                       "flyer_title": flyer["title"], "flyer_url": pdf_url,
                       "period": flyer["period"]})
            items.append(it)
    return flyers, items


def collect_gyomu(stores, do_ocr):
    """業務スーパー：公式サイト月間特売PDF（東日本エリア）。"""
    print("■ 業務スーパー")
    page_url = "https://www.gyomusuper.jp/bargain/index.php"
    html = fetch(page_url)
    flyers, items = [], []
    if not html:
        return flyers, items
    targets = []
    for href in re.findall(r'href="(\./pdf/[^"]+\.pdf)[^"]*"', html):
        name = os.path.basename(href)
        if name in ("bargain_east_01.pdf", "bakudan_01.pdf"):
            targets.append("https://www.gyomusuper.jp/bargain/pdf/" + name)
    now = datetime.now(JST)
    period = f"{now.year}年{now.month}月 月間特売（公式サイト掲載）"
    for pdf_url in sorted(set(targets)):
        title = "業務スーパー 月間特売チラシ（東日本）" if "bargain" in pdf_url \
            else "業務スーパー 爆弾価格チラシ（東日本）"
        flyer = {
            "chain": "業務スーパー", "category": "スーパー", "title": title,
            "url": pdf_url, "store_ids": [s["id"] for s in stores],
            "period": period, "source": "公式サイトPDF",
        }
        flyers.append(flyer)
        if not do_ocr:
            continue
        data = fetch(pdf_url, binary=True)
        if not data:
            continue
        path = save_cache("gyomu_" + os.path.basename(pdf_url), data)
        print(f"  OCR中 {os.path.basename(pdf_url)}（{len(data):,}バイト）")
        for it in pdf_items(path):
            it.update({"chain": "業務スーパー", "category": "スーパー",
                       "store_ids": flyer["store_ids"],
                       "flyer_title": title, "flyer_url": pdf_url,
                       "period": period})
            items.append(it)
    return flyers, items


def period_expired(period_text):
    """「12/9〜12/31」形式の終了日が今日より前ならTrue。判定不能はFalse。"""
    m = re.search(r"(\d{1,2})/(\d{1,2})\s*[〜~\-]\s*(\d{1,2})/(\d{1,2})", period_text or "")
    if not m:
        return False
    now = datetime.now(JST)
    end_m, end_d = int(m.group(3)), int(m.group(4))
    year = now.year + (1 if end_m < int(m.group(1)) else 0)
    try:
        end = datetime(year, end_m, end_d, tzinfo=JST)
    except ValueError:
        return False
    return end.date() < now.date()


def collect_komeri(stores, do_ocr):
    """コメリ：店舗別チラシデータ（sp_<code>.txt）→ チラシ画像OCR。
    同じチラシ（フォルダ名同一）は店舗間で重複排除し、対象店舗をまとめる。"""
    print("■ コメリ")
    flyer_map = {}
    for st in stores:
        code = st["shop_code"]
        url = f"https://www.komeri.com/contents/dc/circular/schedule/option/sp_{code}.txt"
        raw = fetch(url, binary=True)
        if not raw:
            continue
        text = raw.decode("shift_jis", errors="ignore")
        count = 0
        for m in re.finditer(
                r'master_add="([^"]*)"\s+sub_route="([^"]*)"[^>]*param="([^"]*)"', text):
            master, sub, param = m.group(1), m.group(2), m.group(3)
            parts = param.split(",")
            if len(parts) < 6:
                continue
            folder, omote, ura = parts[1], parts[2], parts[3]
            title = urllib.parse.unquote(parts[4])
            period = urllib.parse.unquote(parts[5]).strip("[] ").replace("対象期間：", "").strip()
            if period_expired(period):
                continue
            entry = flyer_map.setdefault(folder, {
                "title": "コメリ " + title, "period": period,
                "images": [], "store_ids": []})
            base = "https://www.komeri.com/contents/dc/" + master.replace("../", "")
            for route in (omote, ura):
                for n in range(1, 7):
                    img = f"{base}{folder}{sub}{route}_{n:02d}.jpg"
                    if img not in entry["images"]:
                        entry["images"].append(img)
            if st["id"] not in entry["store_ids"]:
                entry["store_ids"].append(st["id"])
            count += 1
        print(f"  {st['name']}: 有効チラシ {count}件")
    flyers, items = [], []
    ocr_budget = [0]  # コメリ画像は427x600でOCR不可
    for folder, e in sorted(flyer_map.items(), reverse=True):
        flyers.append({
            "chain": "コメリ", "category": "ホームセンター",
            "title": e["title"], "url": e["images"][0] if e["images"] else "",
            "store_ids": e["store_ids"], "period": e["period"],
            "source": "公式サイトチラシ画像",
            "note": "公式チラシ画像が小さく（427×600）価格をOCR抽出できないため、チラシへのリンク表示のみ",
        })
        if not do_ocr or ocr_budget[0] <= 0:
            continue
        ocr_budget[0] -= 1
        got = []
        for img_url in e["images"]:
            if len(got) >= 4:
                break
            data = fetch(img_url, binary=True)
            if not data or len(data) < 5000:
                continue
            path = save_cache("komeri_" + folder + "_" +
                              os.path.basename(img_url), data)
            got.append((img_url, path))
        print(f"  OCR中 {e['title']}（{len(got)}枚）")
        ex = concurrent.futures.ThreadPoolExecutor(max_workers=3)
        try:
            futs = {ex.submit(ocr_image_items, path): url for url, path in got}
            for fut in concurrent.futures.as_completed(futs):
                for it in fut.result():
                    it.update({"chain": "コメリ", "category": "ホームセンター",
                               "store_ids": e["store_ids"],
                               "flyer_title": e["title"], "flyer_url": futs[fut],
                               "period": e["period"]})
                    items.append(it)
        except KeyboardInterrupt:
            ex.shutdown(wait=False, cancel_futures=True)
            raise
        ex.shutdown(wait=True)
    return flyers, items

def collect_trial(stores, do_ocr):
    """トライアル：公式店舗ページ掲載のチラシPDFを収集。"""
    print("■ トライアル")
    flyers, items = [], []
    for st in stores:
        url = f"https://www.trial-net.co.jp/shops/{st['shop_id']}/"
        html = fetch(url)
        if not html:
            continue
        pdfs = sorted(set(re.findall(
            r'https://storage\.googleapis\.com/chirashi-pdf-updated/[^"]+\.pdf', html)),
            reverse=True)
        print(f"  {st['name']}: PDF {len(pdfs)}件")
        for pdf_url in pdfs[:(2 if QUICK else 3)]:
            flyer = {
                "chain": "トライアル", "category": "スーパー",
                "title": f"トライアルチラシ（{st['name']}）",
                "url": pdf_url, "store_ids": [st["id"]],
                "period": "チラシPDF参照", "source": "公式サイトPDF",
            }
            flyers.append(flyer)
            if not do_ocr:
                continue
            data = fetch(pdf_url, binary=True)
            if not data:
                continue
            path = save_cache("trial_" + os.path.basename(pdf_url), data)
            print(f"  OCR中 {os.path.basename(pdf_url)}（{len(data):,}バイト）")
            for it in pdf_items(path):
                it.update({"chain": "トライアル", "category": "スーパー",
                           "store_ids": [st["id"]],
                           "flyer_title": flyer["title"], "flyer_url": pdf_url,
                           "period": flyer["period"]})
                items.append(it)
    return flyers, items


def collect_aoki(stores, do_ocr):
    """クスリのアオキ：公式店舗・チラシ検索の埋め込みデータからチラシPDFを収集。"""
    print("■ クスリのアオキ")
    import urllib.parse
    code_to_store = {s["shop_code"]: s for s in stores}
    pdf_to_stores = {}
    for word in ("大田原", "那須塩原"):
        url = ("https://kusuri-aoki-shop-info.com/result?searchword="
               + urllib.parse.quote(word))
        html = fetch(url)
        if not html:
            continue
        for m in re.finditer(
                r'"code":"(\d+)","dayOffPharmacy".*?"fileUrl":"((?:[^"\\]|\\.)*)"',
                html):
            code = m.group(1)
            if code not in code_to_store:
                continue
            pdf_url = m.group(2).replace("\\/", "/")
            if pdf_url.endswith(".pdf"):
                pdf_to_stores.setdefault(pdf_url, []).append(
                    code_to_store[code]["id"])
    flyers, items = [], []
    for pdf_url, store_ids in pdf_to_stores.items():
        flyer = {
            "chain": "クスリのアオキ", "category": "ドラッグストア",
            "title": "クスリのアオキチラシ",
            "url": pdf_url, "store_ids": sorted(set(store_ids)),
            "period": "チラシPDF参照", "source": "公式サイトPDF",
        }
        flyers.append(flyer)
        print(f"  チラシPDF {os.path.basename(pdf_url)}（対象{len(flyer['store_ids'])}店）")
        if not do_ocr:
            continue
        data = fetch(pdf_url, binary=True)
        if not data:
            continue
        path = save_cache("aoki_" + re.sub(r"[^0-9A-Za-z_.-]", "_",
                                           os.path.basename(pdf_url)), data)
        print(f"  OCR中 {os.path.basename(pdf_url)}（{len(data):,}バイト）")
        for it in pdf_items(path):
            it.update({"chain": "クスリのアオキ", "category": "ドラッグストア",
                       "store_ids": flyer["store_ids"],
                       "flyer_title": flyer["title"], "flyer_url": pdf_url,
                       "period": flyer["period"]})
            items.append(it)
    return flyers, items


# ------------------------------------------------- 自動収集できない店の一覧
# 理由つきで1件ずつ明記する（2026-12-10 調査時点）
UNAVAILABLE = [
    {"chain": "ヨークベニマル", "category": "スーパー",
     "stores": "大田原店・大田原住吉店・那須塩原店・黒磯店・西那須野店・上厚崎店・西富山店",
     "reason": "公式チラシサイト（chirashi.yorkbenimaru.com）が自動アクセスを403でブロックするため。他はトクバイ掲載"},
    {"chain": "たいらや", "category": "スーパー", "stores": "大田原本町店・中田原店",
     "reason": "チラシはトクバイ／クラシル／チラシプラス掲載で、公式サイトから静的取得できないため"},
    {"chain": "リオン・ドール／ダイユー", "category": "スーパー",
     "stores": "リオン・ドール黒羽店・元町店・西那須野店、ダイユー各店（黒羽・野崎・中央・鍋掛・若松・東那須・那須高原・黒田原）",
     "reason": "公式サイトのチラシはクラシルチラシへのリンクで配信プラットフォーム経由のため（ダイユー旧公式のチラシPDFはリンク切れ）"},
    {"chain": "ベイシア", "category": "スーパー", "stores": "大田原店・那須塩原店",
     "reason": "チラシはシュフー（公式連携）／トクバイ／クラシル掲載のため"},
    {"chain": "スーパーオータニ／フードオアシスオータニ", "category": "スーパー",
     "stores": "フードマーケットオータニ黒磯店・西那須野店、フードオアシスオータニ永田店",
     "reason": "公式チラシはアークスグループAPI経由のJS表示で、公開ページから静的に取得できないため"},
    {"chain": "生鮮市場TOP", "category": "スーパー", "stores": "アクロスプラザ大田原店",
     "reason": "公式サイトのチラシ導線はシュフー／トクバイへのリンクのため"},
    {"chain": "カワチ薬品", "category": "ドラッグストア",
     "stores": "大田原南店・黒羽店・那須塩原店・黒磯店・西那須野店・下永田店・大田原西店・塩原関谷店・黒田原店・那須高原店",
     "reason": "チラシはシュフー／トクバイ掲載で、公式サイトにチラシ掲載がないため"},
    {"chain": "ウエルシア", "category": "ドラッグストア",
     "stores": "大田原本町店・アクロスプラザ大田原店・那須塩原黒磯店・那須塩原黒磯幸町店・西那須野南郷屋店",
     "reason": "公式店舗ページのデジタルチラシはLINEチラシ埋め込みで、他はシュフー／トクバイ掲載のため"},
    {"chain": "サンドラッグ", "category": "ドラッグストア", "stores": "大田原住吉店・西那須野店",
     "reason": "チラシはシュフー／トクバイ／チラシプラス掲載のため"},
    {"chain": "ツルハドラッグ", "category": "ドラッグストア",
     "stores": "大田原薄葉店・黒磯豊浦北町店・那須塩原島方店・那須高原店",
     "reason": "公式店舗ページからシュフーへのリンクで、配信プラットフォーム経由のため"},
    {"chain": "クスリのコスモス", "category": "ドラッグストア",
     "stores": "大田原住吉店・黒磯店・西三島店・下永田店",
     "reason": "チラシはシュフー掲載のみで、公式サイトにチラシ掲載がないため"},
    {"chain": "マツモトキヨシ", "category": "ドラッグストア",
     "stores": "大田原店・エイトタウン那須塩原店・黒磯店・那須塩原上厚崎店・那須塩原東三島店・西那須野東町店",
     "reason": "公式オンラインストアのチラシページが自動アクセスを403でブロックするため"},
    {"chain": "カインズ", "category": "ホームセンター", "stores": "大田原店・西那須野店・黒磯店",
     "reason": "チラシはシュフー掲載が中心で、公式店舗ページにチラシ掲載がないため"},
    {"chain": "スーパービバホーム", "category": "ホームセンター", "stores": "那須塩原店",
     "reason": "公式チラシページはクラシルチラシへのリンクのため"},
    {"chain": "ダイユーエイト", "category": "ホームセンター", "stores": "那須塩原店・那須塩原上厚崎店",
     "reason": "チラシはトクバイ／クラシル掲載で、公式チラシページを特定できなかったため"},
    {"chain": "しまむら／アベイル／バースデイ", "category": "衣料",
     "stores": "しまむら大田原店・西那須野店・黒磯店、アベイル大田原店・黒磯店、バースデイ大田原店・黒磯店",
     "reason": "公式サイトにチラシPDFはあるが、サイトが自動アクセスを403でブロックするため"},
    {"chain": "西松屋", "category": "衣料", "stores": "エイトタウン那須塩原店・西那須野店・イオンタウン那須塩原店",
     "reason": "デジタルチラシがJS描画で静的取得できないため（全国共通チラシ）"},
    {"chain": "ユニクロ", "category": "衣料", "stores": "大田原店",
     "reason": "デジタルチラシがJS描画で静的取得できないため（全国共通）"},
    {"chain": "GU", "category": "衣料", "stores": "大田原店",
     "reason": "チラシの公開を確認できなかったため（オンライン価格中心）"},
    {"chain": "ケーズデンキ", "category": "家電", "stores": "西那須野店・那須塩原店",
     "reason": "公式サイトに検証環境から接続できず、チラシはシュフー／トクバイにも掲載のため"},
    {"chain": "ヤマダデンキ", "category": "家電", "stores": "テックランド大田原店・テックランド那須塩原店",
     "reason": "チラシはトクバイ掲載が中心のため"},
    {"chain": "ドン・キホーテ", "category": "その他", "stores": "大田原店・MEGAドン・キホーテ黒磯店",
     "reason": "公式店舗ページのWEBチラシはシュフーの埋め込み表示のため"},
    {"chain": "ダイソー／セリア", "category": "その他", "stores": "対象地域の各店",
     "reason": "チラシが公開されていないため"},
    {"chain": "カスミ／スギ薬局／DCM／ジョイフル本田／エディオン／ノジマ／パシオス",
     "category": "その他", "stores": "―",
     "reason": "対象3市町に店舗がないため（調査で確認）"},
]


# ------------------------------------------------- 逐次保存・部分更新
# チェーン単位で完了するたびに保存し、途中で止めても完了分が使えるようにする。
# 未収集チェーンは既存データを保持する（部分更新でもランキングが痩せない）。
SOURCE_CHAIN = {
    "yakuodo": "薬王堂",
    "gyomu": "業務スーパー",
    "komeri": "コメリ",
    "trial": "トライアル",
    "aoki": "クスリのアオキ",
}
SOURCE_ORDER = ["yakuodo", "gyomu", "komeri", "trial", "aoki"]


def _now_str():
    return datetime.now(JST).strftime("%Y-%m-%d %H:%M:%S")


def load_existing():
    """既存の chirashi-data.json を読む。無い／壊れている場合は空を返す。
    壊れている場合は上書き前に .bak へ退避する。"""
    if not os.path.isfile(OUT_JSON):
        return {}
    try:
        with open(OUT_JSON, encoding="utf-8") as f:
            data = json.load(f)
        if isinstance(data, dict):
            return data
        raise ValueError("JSONの形式が想定と違います")
    except Exception as e:
        bak = OUT_JSON + ".bak"
        try:
            os.replace(OUT_JSON, bak)
            print(f"※ 既存データを読めなかったため {bak} に退避しました: {e}",
                  file=sys.stderr)
        except OSError:
            print(f"※ 既存データを読めませんでした: {e}", file=sys.stderr)
        return {}


def atomic_write_json(data):
    """一時ファイルに書いてから置換する。書き込み途中で強制終了しても
    chirashi-data.json 本体は壊れない。"""
    tmp = OUT_JSON + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.flush()
        os.fsync(f.fileno())
    os.replace(tmp, OUT_JSON)


def main():
    print("地域チラシ価格ランキング 収集開始" +
          ("（クイックモード：最新チラシ中心・低解像度OCR）" if QUICK else ""))
    print("チェーンごとに完了次第保存します。途中で止めても（Ctrl+C）"
          "完了したチェーン分は使えます。")
    do_ocr = have_tool("tesseract") and have_tool("pdftoppm")
    if do_ocr:
        src = "同梱OCRツール" if tool_cmd("tesseract") == _BUNDLED["tesseract"] \
            else "システムのOCRツール"
        print(f"価格抽出（OCR）: {src}を使用します。")
    else:
        print("※ tesseract / pdftoppm が使えないため、価格抽出（OCR）を省略し"
              "チラシ情報のみ収集します。", file=sys.stderr)

    existing = load_existing()
    old_generated = existing.get("generated_at") or ""
    # チェーン別の既存データ（未収集チェーンはこれを保持する）
    chain_flyers = {c: [f for f in existing.get("flyers", [])
                        if f.get("chain") == c]
                    for c in SOURCE_CHAIN.values()}
    chain_items = {c: [i for i in existing.get("items", [])
                       if i.get("chain") == c]
                   for c in SOURCE_CHAIN.values()}
    # チェーン別・店舗別の収集日時（旧データは前回生成日時で補う）
    chain_updated = dict(existing.get("chain_updated_at") or {})
    for c in SOURCE_CHAIN.values():
        if (chain_flyers[c] or chain_items[c]) and c not in chain_updated:
            chain_updated[c] = old_generated
    old_store_at = {s.get("id"): s.get("collected_at")
                    for s in existing.get("stores", [])}
    store_at = {s["id"]: (old_store_at.get(s["id"]) or
                          chain_updated.get(s["chain"]) or "")
                for s in STORES}

    started_at = _now_str()
    completed, failed = [], []  # 今回完了／失敗したチェーン名

    def build_data(status, interrupted=False):
        pending = [SOURCE_CHAIN[s] for s in SOURCE_ORDER
                   if SOURCE_CHAIN[s] not in completed
                   and SOURCE_CHAIN[s] not in failed]
        flyers, items = [], []
        for sname in SOURCE_ORDER:
            c = SOURCE_CHAIN[sname]
            flyers.extend(chain_flyers[c])
            items.extend(chain_items[c])
        return {
            "tool": "地域チラシ価格ランキング",
            "version": VERSION,
            "area": "栃木県 大田原市・那須塩原市・那須町",
            "generated_at": datetime.now(JST).strftime("%Y-%m-%d %H:%M"),
            "ocr_used": do_ocr,
            # 部分更新かどうか（途中停止・失敗・収集中は True）
            "partial": status != "complete",
            "collection": {
                "status": status,  # in_progress / partial / complete
                "started_at": started_at,
                "updated_at": _now_str(),
                "completed_chains": list(completed),
                "failed_chains": list(failed),
                "pending_chains": pending,
                "interrupted": interrupted,
            },
            "chain_updated_at": {c: chain_updated.get(c, "")
                                 for c in SOURCE_CHAIN.values()},
            "stores": [{**{k: s[k] for k in
                           ("id", "chain", "name", "city", "category")},
                        "collected_at": store_at.get(s["id"], "")}
                       for s in STORES],
            "flyers": flyers,
            "items": items,
            "unavailable": UNAVAILABLE,
            "notes": [
                "価格は公式サイト掲載チラシをOCRで読み取ったもので、誤読の可能性があります。購入前に必ずチラシ原文をご確認ください。",
                "トクバイ／シュフー／クラシルチラシ等の配信プラットフォーム経由の店は、規約・仕組み上の理由で自動収集の対象外です。",
                "商品名はOCR結果のまま表示しています。同じ商品でも店により表記が異なる場合があります。",
                "収集はチェーンごとに逐次保存されます。途中で止めた場合は、完了したチェーンは最新、未収集のチェーンは前回データが表示されます（店ごとの収集日時を参照）。",
            ],
        }

    def save(status, interrupted=False):
        atomic_write_json(build_data(status, interrupted))

    by_source = {}
    for st in STORES:
        by_source.setdefault(st["source"], []).append(st)
    collectors = {"yakuodo": collect_yakuodo, "gyomu": collect_gyomu,
                  "komeri": collect_komeri, "trial": collect_trial,
                  "aoki": collect_aoki}

    # 開始直後に現状（既存データ）を保存しておく。最初のチェーンの途中で
    # 強制終了しても、既存データ＋部分更新表示の状態でHTMLが開ける。
    try:
        save("in_progress")
    except OSError as e:
        print(f"※ データを保存できません: {e}", file=sys.stderr)
        return 1

    interrupted = False
    try:
        for src in SOURCE_ORDER:
            chain = SOURCE_CHAIN[src]
            try:
                f, i = collectors[src](by_source.get(src, []), do_ocr)
            except KeyboardInterrupt:
                raise
            except Exception as e:
                # 1チェーンの失敗で全体を止めない。前回データを保持する。
                import traceback
                traceback.print_exc()
                failed.append(chain)
                print(f"  ! {chain} の収集に失敗しました（前回データを保持）: {e}",
                      file=sys.stderr)
                save("in_progress")
                continue
            if not f and (chain_flyers[chain] or chain_items[chain]):
                # チラシが1件も取れなかった場合は取得失敗とみなし、
                # 前回データを消さない。
                failed.append(chain)
                print(f"  ! {chain}: チラシを取得できなかったため"
                      "前回データを保持します", file=sys.stderr)
                save("in_progress")
                continue
            now = _now_str()
            for entry in f + i:
                entry["collected_at"] = now
            chain_flyers[chain] = f
            chain_items[chain] = i
            chain_updated[chain] = now
            for st in by_source.get(src, []):
                store_at[st["id"]] = now
            completed.append(chain)
            save("in_progress")
            print(f"  → {chain}: チラシ{len(f)}件 / 価格項目{len(i)}件"
                  "（保存済み）")
    except KeyboardInterrupt:
        interrupted = True

    if interrupted:
        save("partial", interrupted=True)
        done = "・".join(completed) if completed else "なし"
        rest = [SOURCE_CHAIN[s] for s in SOURCE_ORDER
                if SOURCE_CHAIN[s] not in completed]
        print("\n途中まで保存しました。")
        print(f"  今回更新できたチェーン: {done}")
        print(f"  未収集（前回データを表示）: {'・'.join(rest)}")
        print("chirashi-ranking.html を開くと、途中までの情報で"
              "ランキングが表示されます。")
        return 0

    status = "complete" if not failed else "partial"
    save(status)
    data = build_data(status)
    print(f"完了: {OUT_JSON}")
    print(f"店舗{len(STORES)} / チラシ{len(data['flyers'])}件 / "
          f"価格項目{len(data['items'])}件 / "
          f"収集不可{len(UNAVAILABLE)}チェーン")
    if failed:
        print(f"※ 更新できず前回データを保持したチェーン: {'・'.join(failed)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
