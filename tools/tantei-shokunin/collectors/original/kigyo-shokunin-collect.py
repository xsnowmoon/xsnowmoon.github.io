#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
企業職人 ― 収集スクリプト（kigyo-shokunin-collect.py）

Snow Moon Ver.20261211.1.3

====================================================================
■ このプログラムは何をするものか
====================================================================
金融庁EDINET（電子開示システム）のAPI v2を使って、
上場企業の「有価証券報告書」のXBRLデータ（zipファイル）を
まとめてダウンロードし、自分のPCに保存する道具です。

集めたデータは、相方の kigyo-shokunin-convert.py で
CSVに変換して、地図表示や財務分析に使います。

  収集（このファイル）→ 変換（convert）→ 表示（HTML）

という流れの、いちばん最初の工程です。

====================================================================
■ 使い方
====================================================================
  python kigyo-shokunin-collect.py

これだけで「直近370日分」を集めます。
370日にしているのは、決算期が会社ごとにバラバラでも、
1年分の有価証券報告書をほぼ全社分そろえられるからです。

集める順番には優先順位が付いています。
  ①日経225の構成銘柄
  ②東証プライム市場の銘柄
  ③その他
途中で止めても、大事な会社から先にそろいます。
優先順位の元リストは、JPX（日本取引所グループ）の
東証上場銘柄一覧と、日経平均プロフィルの構成銘柄一覧から
自動で取得し、30日間キャッシュします。
取得に失敗した時は、優先順位なしで収集を続けます。

途中で止めても大丈夫です。もう一度実行すれば、
集め終わった分を飛ばして、続きから再開します。

主なオプション（詳しくは --help）:
  --days 30            直近30日分だけ集める
  --from-date 2026-01-01 --to-date 2026-01-31
                       期間を指定して集める
  --interval 3         EDINETへのアクセス間隔（秒）。既定3秒
  --limit 100          ダウンロード件数の上限（試し運転用）
  --data-dir フォルダ  保存先を変える
  --force              集め終わった書類も取り直す
  --rescan             完了済みの日も書類一覧を取り直す
  --skip-code-list     EDINETコード一覧を取らない
  --no-priority        優先順位を付けずに集める
  --refresh-priority   優先順位リストを取り直す

====================================================================
■ 事前準備：EDINET APIキー（Subscription-Key）
====================================================================
EDINET APIを使うには、無料のAPIキーが必要です。

  1. 金融庁EDINETサイトを開く
     https://disclosure2.edinet-fsa.go.jp/
  2. アカウントを作成する（無料）
  3. ログインしてAPIキー（Subscription-Key）を発行する
  4. このスクリプトと同じフォルダに config.txt を作り、
     次の1行を書く

       EDINET_API_KEY=ここに発行されたキー

     ※環境変数 EDINET_API_KEY に設定しても構いません。

キーは鍵と同じです。他人に見せたり、配布ZIPに入れたり
しないでください。このスクリプトもキーを画面やログに
一切表示しません。

====================================================================
■ 保存されるもの（既定：スクリプトと同じ場所の
   kigyo-shokunin-data/ フォルダ）
====================================================================
  xbrl/<EDINETコード>_<証券コード>_<書類管理番号>.zip
      有価証券報告書のXBRL一式（1社1ファイル）
  collected.csv
      何を集めたかの台帳。収集済み判定と失敗の記録に使う
  state.json
      「この日は一覧を見終わった」という完了記録
  data/Edinetcode.zip
      EDINETコード一覧（業種・所在地・証券コードの元データ）
  data/priority-list.csv
      優先順位リストのキャッシュ（証券コードと区分）。
      手で書き換えても構いませんが、30日経つと
      自動取得で上書きされます

====================================================================
■ 設計方針（あとで手直しする人へ）
====================================================================
・標準ライブラリだけを使います。pip install は不要です。
・1社の失敗で全体を止めません。失敗は台帳に記録して次へ進み、
  次回実行時に自動で再試行します。
・zipは「.part」という一時ファイルに書いてから正式名に
  付け替えます（原子的保存）。途中で電源が落ちても、
  壊れたzipが正式名で残ることはありません。
・EDINETへのアクセスは間隔を空けます（既定3秒）。
  相手は公的機関のサーバーです。礼儀として短くしすぎない
  でください。
"""

import argparse
import csv
import datetime
import io
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path

# --------------------------------------------------------------------
# 定数
# --------------------------------------------------------------------

# EDINET API v2 の入口。書類一覧と書類取得で使う。
API_BASE = "https://api.edinet-fsa.go.jp/api/v2"

# EDINETコード一覧（業種・所在地などが入ったzip）の配布場所。
# こちらはAPIキー不要の公開ダウンロード。
CODE_LIST_URL = (
    "https://disclosure2dl.edinet-fsa.go.jp"
    "/searchdocument/codelist/Edinetcode.zip"
)

# 有価証券報告書の書類種別コード。EDINETの仕様で決まっている。
DOC_TYPE_YUKASHOKEN = "120"

# 優先順位リストの取得元。
# JPX公式の東証上場銘柄一覧（Excel形式、市場区分入り）と、
# 日経平均プロフィル公式の日経225構成銘柄一覧（HTML）。
JPX_LIST_URL = (
    "https://www.jpx.co.jp/markets/statistics-equities/misc"
    "/tvdivq0000001vg2-att/data_j.xlsx"
)
NIKKEI225_URL = "https://indexes.nikkei.co.jp/nkave/index/component?idx=nk225"

# 優先順位リストのキャッシュを何日で取り直すか。
# 構成銘柄の入れ替えは年2回程度なので、30日で十分。
PRIORITY_CACHE_DAYS = 30

# 何日分ずつ書類一覧を見て、優先順にダウンロードするか。
# 全期間の一覧を先に全部見ると、ダウンロード開始まで
# 長く待つことになるため、約1か月分ずつ区切って進める。
CHUNK_DAYS = 31

# 台帳 collected.csv の列。convert側もこの並びを前提に読むので、
# 列名を変える時は convert 側も一緒に直すこと。
COLLECTED_COLUMNS = [
    "docID", "EDINETコード", "証券コード", "会社名", "提出日時",
    "対象期間開始", "対象期間終了", "ファイル名", "状態",
    "収集日時", "エラー",
]

# ネットワーク失敗時の再試行回数（初回＋リトライで最大3回試す）。
MAX_ATTEMPTS = 3

# 1回の通信の待ち時間上限（秒）。XBRL zipは数MBあるので長め。
HTTP_TIMEOUT = 120

# サーバーに名乗る名前。素性が分かる形にしておく。
USER_AGENT = "kigyo-shokunin-collect/1.0 (Snow Moon)"


# --------------------------------------------------------------------
# APIキーの読み込み
# --------------------------------------------------------------------

def load_api_key(script_dir):
    """APIキーを環境変数→config.txt の順で探す。無ければ None。

    キーの値を返すだけで、表示は一切しない。
    """
    key = os.environ.get("EDINET_API_KEY", "").strip()
    if key:
        return key

    config_path = script_dir / "config.txt"
    if config_path.is_file():
        # config.txt は「EDINET_API_KEY=キー」の行を探す。
        # 「#」で始まる行はメモとして読み飛ばす。
        # 文字コードはUTF-8前提だが、メモ帳保存のBOMにも耐えるよう
        # utf-8-sig で読む。
        text = config_path.read_text(encoding="utf-8-sig", errors="replace")
        for line in text.splitlines():
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            if "=" in line:
                name, _, value = line.partition("=")
                if name.strip() == "EDINET_API_KEY":
                    value = value.strip().strip('"').strip("'")
                    if value:
                        return value
    return None


def print_key_instructions(script_dir):
    """APIキーが無い時に、無料取得の手順を表示する。"""
    print("EDINET APIキー（Subscription-Key）が見つかりません。")
    print()
    print("APIキーは無料で取得できます。手順は次の通りです。")
    print()
    print("  1. 金融庁EDINETサイトを開きます。")
    print("     https://disclosure2.edinet-fsa.go.jp/")
    print("  2. サイトでアカウントを作成します（無料）。")
    print("  3. ログインして、APIキー（Subscription-Key）を")
    print("     発行します。発行されたキーを控えてください。")
    print("  4. このスクリプトと同じフォルダに config.txt を")
    print("     作り、次の1行を書きます。")
    print()
    print("       EDINET_API_KEY=ここに発行されたキー")
    print()
    print("     「ここに発行されたキー」の部分を、自分のキーに")
    print("     置き換えてください。")
    print(f"     config.txt の置き場所: {script_dir / 'config.txt'}")
    print()
    print("  ※環境変数 EDINET_API_KEY に設定しても構いません。")
    print("  ※キーは他人に見せないでください。")
    print("    配布ZIPにも入れないでください。")


# --------------------------------------------------------------------
# HTTP取得（リトライ付き）
# --------------------------------------------------------------------

class FetchError(Exception):
    """取得に失敗したことを表す例外。メッセージにキーは含めない。"""


def fetch_bytes(url, interval, label):
    """URLからバイト列を取得する。失敗したら最大3回まで再試行。

    interval はアクセス間隔（秒）。呼び出し側で前回アクセスからの
    経過を見て待つため、ここでは「取得後に interval 秒休む」方式に
    している。こうすると、どこから呼んでも間隔が守られる。

    注意：url にはAPIキーが含まれることがあるので、
    エラーメッセージに url をそのまま入れないこと。
    """
    last_error = None
    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            request = urllib.request.Request(
                url, headers={"User-Agent": USER_AGENT}
            )
            with urllib.request.urlopen(request, timeout=HTTP_TIMEOUT) as resp:
                data = resp.read()
            # 次のアクセスまで間隔を空ける（相手サーバーへの礼儀）。
            if interval > 0:
                time.sleep(interval)
            return data
        except urllib.error.HTTPError as e:
            # 4xx は「その書類が無い」等、待っても直らないものが多い。
            # ただし 429（アクセス過多）と 5xx（サーバー側の不調）は
            # 時間を置けば直るので再試行する。
            last_error = f"HTTP {e.code} {e.reason}"
            if e.code != 429 and e.code < 500:
                break
        except (urllib.error.URLError, TimeoutError, OSError) as e:
            last_error = f"通信エラー: {e}"
        # 再試行の前に少し待つ（回を重ねるほど長く）。
        if attempt < MAX_ATTEMPTS:
            time.sleep(max(interval, 1) * attempt)
    raise FetchError(f"{label}の取得に失敗しました（{last_error}）")


# --------------------------------------------------------------------
# 台帳 collected.csv の読み書き
# --------------------------------------------------------------------

def load_collected(path):
    """collected.csv を読み、docID→行dict の辞書で返す。

    ファイルが無ければ空の辞書。Excelでも開けるよう
    UTF-8 BOM付きで書いているので、読む時も utf-8-sig。
    """
    rows = {}
    if not path.is_file():
        return rows
    with path.open(encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            doc_id = (row.get("docID") or "").strip()
            if doc_id:
                rows[doc_id] = {col: (row.get(col) or "") for col in COLLECTED_COLUMNS}
    return rows


def save_collected(path, rows):
    """台帳を書き出す。途中で落ちても壊れないよう一時ファイル経由。

    並び順は提出日時の新しい順（人が見て分かりやすい順）。
    """
    ordered = sorted(
        rows.values(),
        key=lambda r: (r.get("提出日時") or "", r.get("docID") or ""),
        reverse=True,
    )
    tmp_path = path.with_suffix(".csv.part")
    with tmp_path.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=COLLECTED_COLUMNS)
        writer.writeheader()
        writer.writerows(ordered)
    # 書き終わってから正式名へ付け替え（原子的保存）。
    os.replace(tmp_path, path)


# --------------------------------------------------------------------
# state.json（日付ごとの完了記録）
# --------------------------------------------------------------------

def load_state(path):
    """state.json を読む。壊れていたら空からやり直す。

    中身は {"completed_dates": ["2026-12-10", ...]} の形。
    「この日は書類一覧を見終わり、失敗も無かった」日だけが入る。
    """
    if path.is_file():
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
            dates = data.get("completed_dates", [])
            return {"completed_dates": sorted(set(dates))}
        except (ValueError, OSError):
            print("注意: state.json が読めないため、最初から記録し直します。")
    return {"completed_dates": []}


def save_state(path, state):
    """state.json を一時ファイル経由で書き出す。"""
    tmp_path = path.with_suffix(".json.part")
    tmp_path.write_text(
        json.dumps(state, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    os.replace(tmp_path, path)


# --------------------------------------------------------------------
# EDINETコード一覧の取得（ついで仕事。失敗しても収集は続ける）
# --------------------------------------------------------------------

def download_code_list(data_dir, interval):
    """EDINETコード一覧zipを data/Edinetcode.zip に保存する。

    業種・所在地・証券コードの元データで、convert側が使う。
    失敗しても収集本体は止めない（呼び出し側で握りつぶす）。
    """
    dest = data_dir / "data" / "Edinetcode.zip"
    dest.parent.mkdir(parents=True, exist_ok=True)
    data = fetch_bytes(CODE_LIST_URL, interval, "EDINETコード一覧")
    if not zipfile.is_zipfile(io.BytesIO(data)):
        raise FetchError("EDINETコード一覧がzip形式ではありませんでした")
    tmp_path = dest.with_suffix(".zip.part")
    tmp_path.write_bytes(data)
    os.replace(tmp_path, dest)
    print(f"EDINETコード一覧を保存しました: {dest}")


# --------------------------------------------------------------------
# 優先順位リスト（日経225 → 東証プライム → その他）
# --------------------------------------------------------------------
#
# 収集の順番を決めるための証券コードの集合を2つ用意する。
#   日経225構成銘柄 … 日経平均プロフィルの公式ページから
#   東証プライム銘柄 … JPX公式の東証上場銘柄一覧（Excel）から
# どちらも取得に失敗したら、その区分だけ空にして続行する。
# 優先順位は「あると便利」なもので、収集自体を止める理由には
# しない、という方針。

def normalize_sec_code(raw):
    """証券コードを照合用の4文字形式にそろえる。

    EDINETの証券コードは「72030」のように末尾に0が付いた
    5桁で来ることがある。JPXや日経のリストは「7203」の
    4文字（英字入りコードは「285A」など）。
    そろわない形は空文字を返し、優先順位なしとして扱う。
    """
    code = str(raw or "").strip().upper()
    # Excelの数値セルは「1301.0」のような形で読めることがある。
    if re.fullmatch(r"[0-9]+\.0", code):
        code = code[:-2]
    # EDINET形式（4文字＋末尾0）を4文字に戻す。
    if len(code) == 5 and code.endswith("0"):
        code = code[:4]
    if re.fullmatch(r"[0-9][0-9A-Z]{3}", code):
        return code
    return ""


def _xlsx_cell_text(cell, shared_strings):
    """Excel（xlsx）のセル1個から文字列を取り出す。"""
    cell_type = cell.get("t")
    if cell_type == "inlineStr":
        # 文字列がセル内に直接書かれている形式。
        texts = [node.text or "" for node in cell.iter()
                 if node.tag.endswith("}t")]
        return "".join(texts)
    value = None
    for node in cell:
        if node.tag.endswith("}v"):
            value = node.text
            break
    if value is None:
        return ""
    if cell_type == "s":
        # 共有文字列テーブルへの番号で書かれている形式。
        try:
            return shared_strings[int(value)]
        except (ValueError, IndexError):
            return ""
    return value


def _xlsx_column_index(cell_ref):
    """セル番地「AB12」から列番号（0始まり）を求める。"""
    letters = re.match(r"[A-Z]+", cell_ref or "")
    if not letters:
        return 0
    index = 0
    for ch in letters.group(0):
        index = index * 26 + (ord(ch) - ord("A") + 1)
    return index - 1


def parse_jpx_xlsx(data):
    """JPX東証上場銘柄一覧（xlsx）からプライム銘柄のコード集合を作る。

    xlsxはzip＋XMLなので、標準ライブラリだけで読める。
    「コード」と「市場・商品区分」の列を見出し行から探し、
    区分が「プライム」で始まる行のコードを集める。
    """
    try:
        archive = zipfile.ZipFile(io.BytesIO(data))
    except zipfile.BadZipFile as e:
        raise FetchError("JPX銘柄一覧がExcel形式ではありませんでした") from e

    names = archive.namelist()
    # 共有文字列テーブル（文字列セルの実体が入っている）。
    shared_strings = []
    if "xl/sharedStrings.xml" in names:
        root = ET.fromstring(archive.read("xl/sharedStrings.xml"))
        for item in root:
            if item.tag.endswith("}si"):
                shared_strings.append("".join(
                    node.text or "" for node in item.iter()
                    if node.tag.endswith("}t")
                ))
    # シート本体。ふつう sheet1.xml が銘柄一覧。
    sheet_names = sorted(
        name for name in names
        if name.startswith("xl/worksheets/") and name.endswith(".xml")
    )
    if not sheet_names:
        raise FetchError("JPX銘柄一覧にシートが見つかりませんでした")
    sheet = ET.fromstring(archive.read(sheet_names[0]))

    rows = []
    for row in sheet.iter():
        if not row.tag.endswith("}row"):
            continue
        cells = {}
        for cell in row:
            if cell.tag.endswith("}c"):
                cells[_xlsx_column_index(cell.get("r"))] = \
                    _xlsx_cell_text(cell, shared_strings).strip()
        if cells:
            rows.append(cells)

    # 見出し行を探す（「コード」と「市場・商品区分」の両方がある行）。
    code_col = market_col = header_row = None
    for i, cells in enumerate(rows):
        values = {text: col for col, text in cells.items()}
        if "コード" in values and "市場・商品区分" in values:
            code_col = values["コード"]
            market_col = values["市場・商品区分"]
            header_row = i
            break
    if header_row is None:
        raise FetchError("JPX銘柄一覧の見出し行が見つかりませんでした")

    prime_codes = set()
    for cells in rows[header_row + 1:]:
        market = cells.get(market_col, "")
        if market.startswith("プライム"):
            code = normalize_sec_code(cells.get(code_col, ""))
            if code:
                prime_codes.add(code)
    if not prime_codes:
        raise FetchError("JPX銘柄一覧からプライム銘柄が取れませんでした")
    return prime_codes


class _TableCellParser(HTMLParser):
    """HTMLの表のセル（td）の中身だけを集める小さな部品。"""

    def __init__(self):
        super().__init__()
        self.cells = []
        self._in_cell = False
        self._buffer = []

    def handle_starttag(self, tag, attrs):
        if tag == "td":
            self._in_cell = True
            self._buffer = []

    def handle_endtag(self, tag):
        if tag == "td" and self._in_cell:
            self.cells.append("".join(self._buffer).strip())
            self._in_cell = False

    def handle_data(self, data):
        if self._in_cell:
            self._buffer.append(data)


def parse_nikkei225_html(data):
    """日経平均プロフィルの構成銘柄ページからコード集合を作る。

    表のセルに単独で書かれた証券コードだけを拾う。
    件数が225前後でなければ、ページ構成が変わったと判断して
    失敗扱いにし、優先順位なしで続行させる。
    """
    parser = _TableCellParser()
    parser.feed(data.decode("utf-8", errors="replace"))
    codes = set()
    for text in parser.cells:
        code = normalize_sec_code(text)
        # セルの中身がコードそのものの場合だけ採用する。
        if code and text.strip().upper() == code:
            codes.add(code)
    if not 200 <= len(codes) <= 250:
        raise FetchError(
            f"日経225構成銘柄の件数が想定と違います（{len(codes)}件）"
        )
    return codes


def load_priority_cache(path):
    """priority-list.csv を読み、(日経225集合, プライム集合) を返す。

    ファイルが無い・読めない時は None。
    """
    if not path.is_file():
        return None
    nikkei_codes = set()
    prime_codes = set()
    try:
        with path.open(encoding="utf-8-sig", newline="") as f:
            for row in csv.DictReader(f):
                code = normalize_sec_code(row.get("証券コード"))
                kind = (row.get("区分") or "").strip()
                if not code:
                    continue
                if kind == "日経225":
                    nikkei_codes.add(code)
                elif kind == "プライム":
                    prime_codes.add(code)
    except OSError:
        return None
    if not nikkei_codes and not prime_codes:
        return None
    return nikkei_codes, prime_codes


def save_priority_cache(path, nikkei_codes, prime_codes):
    """優先順位リストを priority-list.csv に保存する。

    日経225の銘柄はプライムでもあるが、区分は上の方だけ書く。
    """
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = path.with_suffix(".csv.part")
    with tmp_path.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["証券コード", "区分"])
        for code in sorted(nikkei_codes):
            writer.writerow([code, "日経225"])
        for code in sorted(prime_codes - nikkei_codes):
            writer.writerow([code, "プライム"])
    os.replace(tmp_path, path)


def load_priority(data_dir, interval, refresh=False):
    """優先順位リストを用意する。戻り値は (日経225集合, プライム集合)。

    キャッシュが新しければそれを使い、古ければ公式サイトから
    取り直す。取得に失敗した区分は、古いキャッシュがあれば
    それを使い、無ければ空集合（優先順位なし）で続行する。
    """
    cache_path = data_dir / "data" / "priority-list.csv"
    cached = load_priority_cache(cache_path)

    cache_fresh = False
    if cached and cache_path.is_file():
        age_days = (time.time() - cache_path.stat().st_mtime) / 86400
        cache_fresh = age_days < PRIORITY_CACHE_DAYS
    if cached and cache_fresh and not refresh:
        nikkei_codes, prime_codes = cached
        print(f"優先順位リスト（キャッシュ）: "
              f"日経225 {len(nikkei_codes)}銘柄 / "
              f"プライム {len(prime_codes)}銘柄")
        return nikkei_codes, prime_codes

    print("優先順位リストを取得しています"
          "（日経225構成銘柄とJPX東証上場銘柄一覧）…")
    nikkei_codes = prime_codes = None
    try:
        raw = fetch_bytes(NIKKEI225_URL, interval, "日経225構成銘柄一覧")
        nikkei_codes = parse_nikkei225_html(raw)
    except (FetchError, OSError) as e:
        print(f"注意: 日経225構成銘柄の取得に失敗しました（{e}）。")
    try:
        raw = fetch_bytes(JPX_LIST_URL, interval, "JPX東証上場銘柄一覧")
        prime_codes = parse_jpx_xlsx(raw)
    except (FetchError, OSError) as e:
        print(f"注意: JPX東証上場銘柄一覧の取得に失敗しました（{e}）。")

    # 取れなかった区分は古いキャッシュで補う。
    if cached:
        if nikkei_codes is None:
            nikkei_codes = cached[0]
        if prime_codes is None:
            prime_codes = cached[1]
    nikkei_codes = nikkei_codes or set()
    prime_codes = prime_codes or set()

    if nikkei_codes or prime_codes:
        try:
            save_priority_cache(cache_path, nikkei_codes, prime_codes)
        except OSError as e:
            print(f"注意: 優先順位リストを保存できませんでした（{e}）。")
        print(f"優先順位リスト: 日経225 {len(nikkei_codes)}銘柄 / "
              f"プライム {len(prime_codes)}銘柄")
    else:
        print("注意: 優先順位リストが取れなかったため、"
              "優先順位なしで収集を続けます。")
    return nikkei_codes, prime_codes


def priority_rank(sec_code, nikkei_codes, prime_codes):
    """証券コードの優先順位を返す。小さいほど先に集める。

    0=日経225、1=東証プライム、2=その他。
    """
    code = normalize_sec_code(sec_code)
    if code and code in nikkei_codes:
        return 0
    if code and code in prime_codes:
        return 1
    return 2


def sort_targets(targets, nikkei_codes, prime_codes):
    """書類リストを優先順に並べ替える。

    同じ優先順位の中では、提出日時の新しい順。
    """
    # まず提出日時の新しい順にし、次に優先順位で安定ソートする。
    ordered = sorted(
        targets,
        key=lambda item: str(item.get("submitDateTime") or ""),
        reverse=True,
    )
    ordered.sort(
        key=lambda item: priority_rank(
            item.get("secCode"), nikkei_codes, prime_codes
        )
    )
    return ordered


# --------------------------------------------------------------------
# 収集の本体（書類一覧の取得と、1件ずつのダウンロード）
# --------------------------------------------------------------------

def safe_filename_part(text, fallback):
    """ファイル名に使えない文字を除く。空になったら fallback。"""
    cleaned = "".join(
        ch for ch in (text or "").strip() if ch.isalnum() or ch in "-_"
    )
    return cleaned or fallback


def fetch_day_targets(date, api_key, interval, counters):
    """指定日の書類一覧から、有価証券報告書だけを抜き出す。

    戻り値は対象書類のリスト。一覧取得に失敗したら None。
    """
    date_str = date.isoformat()

    # type=2 は「提出書類の一覧＋メタデータ」を意味する（API仕様）。
    query = urllib.parse.urlencode({
        "date": date_str,
        "type": "2",
        "Subscription-Key": api_key,
    })
    list_url = f"{API_BASE}/documents.json?{query}"
    try:
        raw = fetch_bytes(list_url, interval, f"{date_str}の書類一覧")
        payload = json.loads(raw.decode("utf-8"))
    except (FetchError, ValueError, UnicodeDecodeError) as e:
        print(f"[{date_str}] 書類一覧の取得に失敗: {e}")
        counters["失敗"] += 1
        return None

    results = payload.get("results") or []

    # 有価証券報告書（docTypeCode=120）で、XBRLがあるものだけ。
    targets = []
    for item in results:
        if str(item.get("docTypeCode") or "") != DOC_TYPE_YUKASHOKEN:
            continue
        # xbrlFlag=1 の書類だけXBRL zipが取れる。
        if str(item.get("xbrlFlag") or "") != "1":
            continue
        if not item.get("docID"):
            continue
        targets.append(item)

    print(f"[{date_str}] 書類 {len(results)}件中、"
          f"有価証券報告書(XBRL有り) {len(targets)}件")
    return targets


def target_filename(item):
    """書類の保存ファイル名を決める。

    「EDINETコード_証券コード_書類管理番号.zip」の形。
    証券コードが無い提出者（非上場等）は unknown にする。
    """
    return (
        f"{safe_filename_part(str(item.get('edinetCode') or ''), 'unknown')}_"
        f"{safe_filename_part(str(item.get('secCode') or ''), 'unknown')}_"
        f"{safe_filename_part(str(item.get('docID') or ''), 'unknown')}.zip"
    )


def is_already_collected(item, collected, xbrl_dir, force):
    """その書類が収集済みかどうか（再開可能にする要）。"""
    if force:
        return False
    existing = collected.get(str(item["docID"]))
    return bool(
        existing
        and existing.get("状態") == "完了"
        and (xbrl_dir / target_filename(item)).is_file()
    )


def download_one(item, api_key, interval, xbrl_dir, collected, counters):
    """有価証券報告書を1件ダウンロードし、台帳に記録する。

    戻り値は True（取得成功）/ False（失敗）。
    1社の失敗で全体を止めない。失敗は台帳に「失敗」と記録し、
    次回実行時に再試行する。
    """
    doc_id = str(item["docID"])
    sec_code = str(item.get("secCode") or "")
    filer_name = str(item.get("filerName") or "")
    filename = target_filename(item)
    dest = xbrl_dir / filename

    # type=1 は「提出本文書及び監査報告書（XBRL一式zip）」。
    doc_query = urllib.parse.urlencode({
        "type": "1",
        "Subscription-Key": api_key,
    })
    doc_url = (
        f"{API_BASE}/documents/"
        f"{urllib.parse.quote(doc_id, safe='')}?{doc_query}"
    )

    row = {
        "docID": doc_id,
        "EDINETコード": str(item.get("edinetCode") or ""),
        "証券コード": sec_code,
        "会社名": filer_name,
        "提出日時": str(item.get("submitDateTime") or ""),
        "対象期間開始": str(item.get("periodStart") or ""),
        "対象期間終了": str(item.get("periodEnd") or ""),
        "ファイル名": filename,
        "状態": "",
        "収集日時": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "エラー": "",
    }

    try:
        data = fetch_bytes(
            doc_url, interval, f"{filer_name}（{doc_id}）のXBRL"
        )
        # 中身が本当にzipか確かめる。エラー時はJSONやHTMLが
        # 返ってくることがあるため、ここで弾く。
        if not zipfile.is_zipfile(io.BytesIO(data)):
            raise FetchError("取得したデータがzip形式ではありませんでした")
        # .part に書いてから正式名へ（原子的保存）。
        tmp_path = dest.with_suffix(".zip.part")
        tmp_path.write_bytes(data)
        os.replace(tmp_path, dest)
        row["状態"] = "完了"
        counters["取得"] += 1
        print(f"  取得: {filer_name}（{sec_code or '-'}） {filename}")
        collected[doc_id] = row
        return True
    except (FetchError, OSError) as e:
        row["状態"] = "失敗"
        row["エラー"] = str(e)
        counters["失敗"] += 1
        print(f"  失敗: {filer_name}（{doc_id}） {e}")
        collected[doc_id] = row
        return False


# --------------------------------------------------------------------
# メイン
# --------------------------------------------------------------------

def parse_date(text):
    """YYYY-MM-DD 形式の日付を読む。argparse用の変換関数。"""
    return datetime.date.fromisoformat(text)


def build_arg_parser():
    parser = argparse.ArgumentParser(
        description="EDINETから有価証券報告書のXBRLを収集します。"
    )
    parser.add_argument("--from-date", type=parse_date, default=None,
                        help="収集開始日（YYYY-MM-DD）")
    parser.add_argument("--to-date", type=parse_date, default=None,
                        help="収集終了日（YYYY-MM-DD）。既定は今日")
    parser.add_argument("--days", type=int, default=370,
                        help="何日分さかのぼるか（既定370日）。"
                             "--from-date指定時はそちらが優先")
    parser.add_argument("--interval", type=float, default=3.0,
                        help="EDINETへのアクセス間隔・秒（既定3秒）")
    parser.add_argument("--limit", type=int, default=None,
                        help="ダウンロード件数の上限（試し運転用）")
    parser.add_argument("--data-dir", default=None,
                        help="保存先フォルダ（既定: スクリプトと同じ場所の"
                             " kigyo-shokunin-data）")
    parser.add_argument("--force", action="store_true",
                        help="収集済みの書類も取り直す")
    parser.add_argument("--rescan", action="store_true",
                        help="完了済みの日も書類一覧を取り直す")
    parser.add_argument("--skip-code-list", action="store_true",
                        help="EDINETコード一覧を取得しない")
    parser.add_argument("--no-priority", action="store_true",
                        help="優先順位（日経225→プライム→その他）を"
                             "付けずに集める")
    parser.add_argument("--refresh-priority", action="store_true",
                        help="優先順位リストを公式サイトから取り直す")
    return parser


def main(argv=None):
    args = build_arg_parser().parse_args(argv)
    script_dir = Path(__file__).resolve().parent

    # --- APIキー確認。無ければ手順を表示して終了コード2 ---
    api_key = load_api_key(script_dir)
    if not api_key:
        print_key_instructions(script_dir)
        return 2

    # --- 保存先の用意 ---
    if args.data_dir:
        data_dir = Path(args.data_dir).expanduser().resolve()
    else:
        data_dir = script_dir / "kigyo-shokunin-data"
    xbrl_dir = data_dir / "xbrl"
    xbrl_dir.mkdir(parents=True, exist_ok=True)
    collected_path = data_dir / "collected.csv"
    state_path = data_dir / "state.json"

    collected = load_collected(collected_path)
    state = load_state(state_path)
    completed_dates = set(state["completed_dates"])

    # --- 対象期間を決める ---
    to_date = args.to_date or datetime.date.today()
    if args.from_date:
        from_date = args.from_date
    else:
        # 「直近370日」は今日を含めて370日分。
        from_date = to_date - datetime.timedelta(days=max(args.days, 1) - 1)
    if from_date > to_date:
        print("エラー: --from-date が --to-date より後になっています。")
        return 1

    # 新しい日からさかのぼる。直近の決算から先にそろうので、
    # 途中で止めても「最新の姿」から使える。
    dates = []
    day = to_date
    while day >= from_date:
        dates.append(day)
        day -= datetime.timedelta(days=1)

    print(f"収集期間: {from_date} ～ {to_date}（{len(dates)}日分）")
    print(f"保存先: {data_dir}")
    print(f"台帳の既存記録: {len(collected)}件 / "
          f"完了済みの日: {len(completed_dates)}日")
    print()

    # --- 優先順位リスト（失敗しても収集は続ける） ---
    if args.no_priority:
        nikkei_codes = prime_codes = set()
        print("優先順位なしで集めます（--no-priority）。")
    else:
        nikkei_codes, prime_codes = load_priority(
            data_dir, args.interval, refresh=args.refresh_priority
        )
    print()

    # --- ついでにEDINETコード一覧（失敗しても続行） ---
    if not args.skip_code_list:
        try:
            download_code_list(data_dir, args.interval)
        except (FetchError, OSError) as e:
            print(f"注意: EDINETコード一覧の取得に失敗しました（{e}）。")
            print("収集はそのまま続けます。")
        print()

    counters = {"取得": 0, "スキップ": 0, "失敗": 0}
    limit_left = args.limit

    def save_progress():
        """台帳と完了記録を保存する（途中で止まっても残るように）。"""
        save_collected(collected_path, collected)
        state["completed_dates"] = sorted(completed_dates)
        save_state(state_path, state)

    try:
        # 約1か月分ずつ区切って進める。
        # 区切りの中で書類一覧を見て、優先順
        # （日経225→プライム→その他）にダウンロードする。
        # 全期間の一覧を先に全部見ると開始まで長く待つため、
        # この区切り方にしている。
        for chunk_start in range(0, len(dates), CHUNK_DAYS):
            chunk_dates = dates[chunk_start:chunk_start + CHUNK_DAYS]

            # --- 区切り内の書類一覧を集める ---
            # day_info[日付] = {"残り": 未処理件数, "失敗": bool}
            # その日の対象が全部終わり、失敗が無ければ完了扱い。
            day_info = {}
            chunk_targets = []
            seen_doc_ids = set()
            for date in chunk_dates:
                date_str = date.isoformat()

                # 完了済みの日は一覧取得自体を飛ばす（--rescanで無視）。
                # ただし --force の時は取り直しが目的なので飛ばさない。
                if (not args.rescan and not args.force
                        and date_str in completed_dates):
                    print(f"[{date_str}] 完了済みのためスキップ")
                    continue

                targets = fetch_day_targets(
                    date, api_key, args.interval, counters
                )
                if targets is None:
                    # 一覧が取れなかった日は完了にしない（次回また見る）。
                    completed_dates.discard(date_str)
                    day_info[date_str] = {"残り": 0, "失敗": True}
                    continue

                # 同じ書類が複数日に出てきても1回だけ処理する。
                fresh = []
                for item in targets:
                    doc_id = str(item["docID"])
                    if doc_id in seen_doc_ids:
                        continue
                    seen_doc_ids.add(doc_id)
                    item["_date"] = date_str
                    fresh.append(item)
                day_info[date_str] = {"残り": len(fresh), "失敗": False}
                chunk_targets.extend(fresh)
                if not fresh:
                    # 対象が無い日は、その場で完了扱い。
                    completed_dates.add(date_str)

            save_progress()

            # --- 優先順にダウンロードする ---
            ordered = sort_targets(chunk_targets, nikkei_codes, prime_codes)
            if ordered and (nikkei_codes or prime_codes):
                rank_counts = [0, 0, 0]
                for item in ordered:
                    rank_counts[priority_rank(
                        item.get("secCode"), nikkei_codes, prime_codes
                    )] += 1
                print(f"この区切りの対象 {len(ordered)}件"
                      f"（日経225 {rank_counts[0]}件 / "
                      f"プライム {rank_counts[1]}件 / "
                      f"その他 {rank_counts[2]}件）を優先順に集めます。")

            limit_hit = False
            for item in ordered:
                date_str = item["_date"]
                info = day_info[date_str]

                if is_already_collected(item, collected, xbrl_dir,
                                        args.force):
                    counters["スキップ"] += 1
                elif limit_left is not None and limit_left <= 0:
                    # 件数上限。残りは次回実行で続きから集める。
                    limit_hit = True
                    break
                else:
                    ok = download_one(
                        item, api_key, args.interval,
                        xbrl_dir, collected, counters,
                    )
                    if limit_left is not None:
                        limit_left -= 1
                    if not ok:
                        info["失敗"] = True
                    # 1件ごとに台帳を保存する。電源が落ちても、
                    # 集め終わった分は再開時にスキップできる。
                    save_collected(collected_path, collected)

                info["残り"] -= 1
                if info["残り"] <= 0:
                    if info["失敗"]:
                        # 失敗があった日は完了にしない（次回また見る）。
                        completed_dates.discard(date_str)
                    else:
                        completed_dates.add(date_str)
                    save_progress()

            save_progress()
            print(f"累計 取得{counters['取得']} / "
                  f"スキップ{counters['スキップ']} / "
                  f"失敗{counters['失敗']}")

            if limit_hit:
                print("件数上限に達しました。続きは次回実行で集めます。")
                break
    except KeyboardInterrupt:
        # Ctrl+C で止めた時も、そこまでの記録は残す。
        print()
        print("中断されました。ここまでの記録を保存します。")
        save_collected(collected_path, collected)
        state["completed_dates"] = sorted(completed_dates)
        save_state(state_path, state)
        print(f"累計 取得{counters['取得']} / "
              f"スキップ{counters['スキップ']} / 失敗{counters['失敗']}")
        print("もう一度実行すれば、続きから再開します。")
        return 130

    print()
    print("収集が終わりました。")
    print(f"取得 {counters['取得']}件 / スキップ {counters['スキップ']}件 / "
          f"失敗 {counters['失敗']}件")
    if counters["失敗"]:
        print("失敗した書類は台帳に記録済みです。"
              "もう一度実行すると再試行します。")
    print(f"台帳: {collected_path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
