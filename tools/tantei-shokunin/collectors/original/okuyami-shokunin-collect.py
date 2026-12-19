#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
お悔やみ職人 〜栃木県〜 Ver.20261210.1.02
栃木お悔やみ情報（とちおく）の公開一覧から、個人利用目的で
お悔やみ情報を少しずつ蓄積する収集プログラムです。

- Python標準ライブラリのみ（pip不要）
- robots.txtを確認し、禁止パスにはアクセスしません
- 既定の取得間隔は3秒（2秒未満は指定できません）
- 既存データは消さず、新規・変更分だけを積み上げます
- 一覧ページ／詳細1件ごとに途中保存します。Ctrl+Cで止めても、
  その時点までに集まった分は蓄積に残ります
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import html
import io
import json
import os
import re
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

VERSION = "Ver.20261210.1.02"
BASE = "https://tochigiokuyami.com"
SOURCE_NAME = "栃木お悔やみ情報（とちおく）"
USER_AGENT = "SnowMoonOkuyamiCollector/1.02 (personal use; +https://xsnowmoon.github.io/)"
JST = timezone(timedelta(hours=9))
ROOT = Path(__file__).resolve().parent
DATA_DIR = ROOT / "data"
JSON_PATH = DATA_DIR / "okuyami-data.json"
JS_PATH = DATA_DIR / "okuyami-data.js"
CSV_PATH = DATA_DIR / "okuyami-data.csv"
STATE_PATH = DATA_DIR / "collector-state.json"

MUNICIPALITIES = [
    "宇都宮市", "足利市", "栃木市", "佐野市", "鹿沼市", "日光市", "小山市",
    "真岡市", "大田原市", "矢板市", "那須塩原市", "さくら市", "那須烏山市",
    "下野市", "上三川町", "益子町", "茂木町", "市貝町", "芳賀町", "壬生町",
    "野木町", "塩谷町", "高根沢町", "那須町", "那珂川町",
]
# 住所表記に郡名が付く場合の対応
AREA_PREFIXES = {
    "河内郡上三川町": "上三川町", "芳賀郡益子町": "益子町", "芳賀郡茂木町": "茂木町",
    "芳賀郡市貝町": "市貝町", "芳賀郡芳賀町": "芳賀町", "下都賀郡壬生町": "壬生町",
    "下都賀郡野木町": "野木町", "塩谷郡塩谷町": "塩谷町", "塩谷郡高根沢町": "高根沢町",
    "那須郡那須町": "那須町", "那須郡那珂川町": "那珂川町",
}


def now_iso() -> str:
    return datetime.now(JST).isoformat(timespec="seconds")


def clean_text(fragment: str) -> str:
    fragment = re.sub(r"<script.*?</script>|<style.*?</style>", " ", fragment, flags=re.S | re.I)
    fragment = re.sub(r"<br\s*/?>", "\n", fragment, flags=re.I)
    fragment = re.sub(r"<[^>]+>", " ", fragment)
    fragment = html.unescape(fragment).replace("\u3000", " ").replace("\xa0", " ")
    lines = [" ".join(line.split()) for line in fragment.splitlines()]
    return "\n".join(line for line in lines if line)


class Fetcher:
    def __init__(self, interval: float):
        self.interval = max(2.0, interval)
        self.last_at = 0.0
        self.count = 0
        self.robots = urllib.robotparser.RobotFileParser()
        self.robots.set_url(BASE + "/robots.txt")
        self._load_robots()

    def _load_robots(self) -> None:
        try:
            req = urllib.request.Request(BASE + "/robots.txt", headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(req, timeout=30) as res:
                text = res.read().decode("utf-8", "replace")
            self.robots.parse(text.splitlines())
            self.last_at = time.monotonic()
            self.count += 1
        except Exception as exc:  # robotsが読めない場合は安全側に倒して中止
            raise SystemExit(f"robots.txtを確認できないため収集を中止しました: {exc}") from exc

    def get(self, url: str) -> str:
        if not self.robots.can_fetch(USER_AGENT, url):
            raise RuntimeError(f"robots.txtで禁止されているため取得しません: {url}")
        wait = self.interval - (time.monotonic() - self.last_at)
        if wait > 0:
            time.sleep(wait)
        req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept-Language": "ja"})
        try:
            with urllib.request.urlopen(req, timeout=30) as res:
                raw = res.read()
                charset = res.headers.get_content_charset() or "utf-8"
        finally:
            self.last_at = time.monotonic()
            self.count += 1
        return raw.decode(charset, "replace")


def infer_year(month: int, day: int, reference: date) -> int:
    """一覧の月日から年を推定する。年末年始の前後だけ年を補正する。"""
    year = reference.year
    try:
        candidate = date(year, month, day)
    except ValueError:
        return year
    if (candidate - reference).days > 180:
        return year - 1
    if (reference - candidate).days > 180:
        return year + 1
    return year


def parse_japanese_datetime(text: str, reference: date) -> str:
    """『12月16日(水) 午後6時00分』等をISO形式にする。非告示等は空文字。"""
    if not text or "非告示" in text:
        return ""
    m = re.search(r"(?:(\d{4})年)?(\d{1,2})月(\d{1,2})日(?:\([^)]*\))?\s*(午前|午後)?\s*(\d{1,2})時(?:(\d{1,2})分)?", text)
    if not m:
        m2 = re.search(r"(?:(\d{4})年)?(\d{1,2})月(\d{1,2})日", text)
        if not m2:
            return ""
        year = int(m2.group(1)) if m2.group(1) else infer_year(int(m2.group(2)), int(m2.group(3)), reference)
        return f"{year:04d}-{int(m2.group(2)):02d}-{int(m2.group(3)):02d}"
    year = int(m.group(1)) if m.group(1) else infer_year(int(m.group(2)), int(m.group(3)), reference)
    hour = int(m.group(5))
    minute = int(m.group(6) or 0)
    ampm = m.group(4)
    if ampm == "午後" and hour < 12:
        hour += 12
    if ampm == "午前" and hour == 12:
        hour = 0
    return f"{year:04d}-{int(m.group(2)):02d}-{int(m.group(3)):02d}T{hour:02d}:{minute:02d}:00+09:00"


def municipality_from_area(area: str) -> str:
    for prefix, name in AREA_PREFIXES.items():
        if area.startswith(prefix):
            return name
    for name in MUNICIPALITIES:
        if area.startswith(name):
            return name
    return ""


def normalize_area(area: str) -> str:
    area = " ".join(area.split())
    # 肩書等の括弧書きは蓄積しない（住所地だけに絞る）
    area = re.sub(r"[（(].*$", "", area).strip()
    return area[:80]


def parse_listing(page_html: str, reference: date) -> list[dict]:
    """公開一覧ページからカード単位で抽出する。PC/スマホ二重表示はIDで重複排除。"""
    records: dict[str, dict] = {}
    # 詳細リンクを持つ名前見出しを起点に、次の見出しまでを1件として読む
    pattern = re.compile(
        r"故\s*<font[^>]*>\s*<b>\s*<a\s+href=\"(?P<href>[^\"]*ObituaryInformation/(?P<id>\d+)[^\"]*)\"[^>]*>(?P<name>.*?)</a>\s*</b>\s*</font>\s*様\s*\((?P<age>\d+)歳\)",
        re.S | re.I,
    )
    matches = list(pattern.finditer(page_html))
    for i, match in enumerate(matches):
        source_id = match.group("id")
        if source_id in records:
            continue
        end = matches[i + 1].start() if i + 1 < len(matches) else min(len(page_html), match.end() + 6000)
        block = page_html[match.start():end]
        # 「謹告」(kinkoku.png)=パートナー葬儀社・ご遺族入稿で非会員も詳細閲覧可。
        # 「詳報」(shouhou.png)=利用者口コミで詳細は会員限定のため、蓄積対象にしない。
        if "kinkoku.png" not in block:
            continue
        text = clean_text(block)
        lines = [line for line in text.splitlines() if line]
        name = clean_text(match.group("name")).replace("\n", " ").strip()
        age = int(match.group("age"))

        death_date = ""
        m = re.search(r"(\d{1,2})月(\d{1,2})日ご逝去", text)
        if m:
            year = infer_year(int(m.group(1)), int(m.group(2)), reference)
            death_date = f"{year:04d}-{int(m.group(1)):02d}-{int(m.group(2)):02d}"

        area = ""
        chief_relation = ""
        chief_name = ""
        wake_text = ""
        funeral_text = ""
        funeral_label = ""
        for line in lines:
            if line.startswith("喪主") or line.startswith("施主"):
                cm = re.match(r"(?:喪主|施主)\s*[（(]([^）)]+)[）)]\s*(.+?)\s*様$", line)
                if cm:
                    chief_relation = cm.group(1).strip()
                    chief_name = cm.group(2).strip()
                continue
            if re.match(r"通夜\s*[：:]", line):
                wake_text = re.sub(r"^通夜\s*[：:]\s*", "", line)
                continue
            fm = re.match(r"(告別式|葬儀|葬儀式|葬場祭|神葬祭|葬儀ミサ)\s*[：:]\s*(.*)$", line)
            if fm:
                funeral_label = fm.group(1)
                funeral_text = fm.group(2)
                continue
            # 故人名の行・逝去行・日程行以外で、最初に現れる住所らしい行
            if not area and name not in line and "ご逝去" not in line and "様" not in line:
                if any(line.startswith(p) for p in list(AREA_PREFIXES) + MUNICIPALITIES):
                    area = normalize_area(line)

        href = html.unescape(match.group("href"))
        source_url = urllib.parse.urljoin(BASE + "/", href)
        wake_at = parse_japanese_datetime(wake_text, reference)
        funeral_at = parse_japanese_datetime(funeral_text, reference)
        key_material = "|".join([name.replace(" ", ""), death_date, funeral_at or funeral_text])
        record = {
            "id": f"tochigiokuyami:{source_id}",
            "source_id": source_id,
            "dedupe_key": hashlib.sha256(key_material.encode("utf-8")).hexdigest()[:20],
            "name": name,
            "age": age,
            "municipality": municipality_from_area(area),
            "area": area,
            "death_date": death_date,
            "wake_at": wake_at,
            "wake_text": wake_text,
            "funeral_at": funeral_at,
            "funeral_label": funeral_label,
            "funeral_text": funeral_text,
            "venue": "",
            "chief_relation": chief_relation,
            "chief_name": chief_name,
            "source_name": SOURCE_NAME,
            "source_url": source_url,
            "first_seen": "",
            "last_seen": "",
            "detail_checked_at": "",
        }
        records[source_id] = record
    return list(records.values())


def next_page_url(page_html: str, current_url: str) -> str:
    for href, label in re.findall(r"<a[^>]+href=\"([^\"]+)\"[^>]*>(.*?)</a>", page_html, re.S | re.I):
        if "次ページ" in clean_text(label):
            return urllib.parse.urljoin(current_url, html.unescape(href))
    return ""


def parse_detail(page_html: str, reference: date) -> dict:
    """詳細ページから会場名と正確な日時だけを取り出す。
    会場住所・電話番号・死因・肩書は蓄積しない。"""
    text = clean_text(page_html)
    lines = [line for line in text.splitlines() if line]
    result = {"venue": "", "wake_at": "", "funeral_at": "", "funeral_label": ""}
    section = ""
    for i, line in enumerate(lines):
        if line.startswith("■"):
            section = line.replace("■", "").strip()
            continue
        if line.startswith("日時"):
            value = line.split(":", 1)[-1].strip() if ":" in line else ""
            if not value and i + 1 < len(lines):
                value = lines[i + 1]
            parsed = parse_japanese_datetime(value, reference)
            if "通夜" in section:
                result["wake_at"] = parsed
            elif any(k in section for k in ["告別式", "葬儀", "葬場祭", "神葬祭", "ミサ"]):
                result["funeral_at"] = parsed
                result["funeral_label"] = section
        if line.startswith("場所"):
            value = line.split(":", 1)[-1].strip() if ":" in line else ""
            if not value and i + 1 < len(lines):
                value = lines[i + 1]
            # 通夜と告別式で会場が違う場合は告別式側を優先し、違えば併記する
            if value and value not in result["venue"]:
                result["venue"] = f"{result['venue']}／{value}" if result["venue"] else value
    return result


def load_store() -> dict:
    if JSON_PATH.exists():
        try:
            data = json.loads(JSON_PATH.read_text(encoding="utf-8"))
            if isinstance(data, dict) and isinstance(data.get("records"), list):
                return data
        except Exception as exc:
            backup = JSON_PATH.with_suffix(".broken.json")
            JSON_PATH.replace(backup)
            print(f"既存データを読めなかったため {backup.name} に退避しました: {exc}", file=sys.stderr)
    return {
        "format": "okuyami-shokunin-data/1",
        "version": VERSION,
        "created_at": now_iso(),
        "updated_at": "",
        "records": [],
        "source_status": [],
    }


def _write_temp(path: Path, data: bytes) -> Path:
    """対象ファイルと同じフォルダに一時ファイルを作って書き切る（置換はまだしない）。"""
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(prefix=path.name + ".", suffix=".tmp", dir=path.parent)
    tmp = Path(tmp_name)
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
        # mkstempの既定（所有者のみ読み書き）から通常の権限に戻す
        try:
            os.chmod(tmp, 0o644)
        except OSError:
            pass
    except BaseException:
        tmp.unlink(missing_ok=True)
        raise
    return tmp


def atomic_write(path: Path, data: bytes) -> None:
    """一時ファイルに書き切ってから置換する。書き込み途中で終了しても
    元のファイルが壊れた中身に置き換わることはありません。"""
    tmp = _write_temp(path, data)
    try:
        tmp.replace(path)
    finally:
        tmp.unlink(missing_ok=True)


def save_store(store: dict) -> None:
    """蓄積データをJSON／JS／CSVへ途中保存する。

    3ファイル分の一時ファイルを先にすべて書き切ってから、JSON→JS→CSVの順に
    置換します。途中で強制終了しても各ファイルは壊れず、少なくとも
    直近の逐次保存分までは残ります（JSONが最も新しい状態になります）。
    """
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    records = sorted(
        store["records"],
        key=lambda r: (r.get("funeral_at") or r.get("death_date") or "", r.get("name") or ""),
        reverse=True,
    )
    store["records"] = records
    store["version"] = VERSION
    store["updated_at"] = now_iso()
    store["record_count"] = len(records)

    fields = [
        "id", "name", "age", "municipality", "area", "death_date", "wake_at",
        "funeral_at", "funeral_label", "venue", "chief_relation", "chief_name",
        "source_name", "source_url", "first_seen", "last_seen",
    ]
    csv_buffer = io.StringIO(newline="")
    writer = csv.DictWriter(csv_buffer, fieldnames=fields, extrasaction="ignore")
    writer.writeheader()
    writer.writerows(records)

    payloads = [
        (JSON_PATH, json.dumps(store, ensure_ascii=False, indent=2).encode("utf-8")),
        (JS_PATH, ("window.OKUYAMI_DATA = " + json.dumps(store, ensure_ascii=False) + ";\n").encode("utf-8")),
        (CSV_PATH, csv_buffer.getvalue().encode("utf-8-sig")),
    ]
    temps: list[tuple[Path, Path]] = []
    try:
        for path, data in payloads:
            temps.append((_write_temp(path, data), path))
        for tmp, path in temps:
            tmp.replace(path)
    finally:
        for tmp, _path in temps:
            tmp.unlink(missing_ok=True)


def save_state(state: dict) -> None:
    atomic_write(
        STATE_PATH,
        json.dumps(state, ensure_ascii=False, indent=2).encode("utf-8"),
    )


def merge_record(existing: dict, incoming: dict, seen_at: str) -> bool:
    changed = False
    for key, value in incoming.items():
        if key in {"first_seen", "last_seen"}:
            continue
        if value not in ("", None) and existing.get(key) != value:
            existing[key] = value
            changed = True
    if not existing.get("first_seen"):
        existing["first_seen"] = seen_at
        changed = True
    # last_seenの更新だけでは「更新件数」に数えない
    existing["last_seen"] = seen_at
    return changed


def collect(args: argparse.Namespace) -> int:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    store = load_store()
    by_id = {r["id"]: r for r in store["records"] if r.get("id")}
    by_key = {r["dedupe_key"]: r for r in store["records"] if r.get("dedupe_key")}
    reference = datetime.now(JST).date()
    seen_at = now_iso()
    fetcher: Fetcher | None = None

    # 途中保存の時点でも出典情報が欠けないよう、収集前に用意しておく
    store["source_status"] = [
        {
            "name": SOURCE_NAME,
            "url": BASE + "/",
            "status": "収集対象（公開一覧・公開詳細）",
            "checked_at": seen_at,
            "note": "パートナー葬儀社・ご遺族からの入稿を公開するサイト。会員限定の詳細検索・口コミ情報は取得しません。",
        },
        {
            "name": "下野新聞デジタル おくやみ",
            "url": "https://smart.shimotsuke.co.jp/category/news-okuyami",
            "status": "収集不可",
            "checked_at": seen_at,
            "note": "詳細はフル・愛読者プラン等の有料会員向けのため、自動収集しません。",
        },
        {
            "name": "JA栃木ライフ（JAアトラス）等の葬儀社公式サイト",
            "url": "https://www.ja-tochigi-life.jp/",
            "status": "収集対象なし",
            "checked_at": seen_at,
            "note": "調査範囲では個別のお悔やみ一覧の公開を確認できませんでした。",
        },
    ]

    list_pages = 0
    seen_listing_ids: set[str] = set()
    counted_new_ids: set[str] = set()
    counted_updated_ids: set[str] = set()
    detail_targets: dict[str, dict] = {}
    detail_ok = 0
    detail_failed = 0

    def current_state(status: str, interrupted: bool = False) -> dict:
        return {
            "version": VERSION,
            "last_run_at": now_iso(),
            "status": status,
            "interrupted": interrupted,
            "list_pages": list_pages,
            "listed_records": len(seen_listing_ids),
            "new_records": len(counted_new_ids),
            "updated_records": len(counted_updated_ids),
            "detail_ok": detail_ok,
            "detail_failed": detail_failed,
            "requests": fetcher.count if fetcher is not None else 0,
            "total_records": len(store["records"]),
        }

    def save_progress(status: str = "収集中（途中保存）", interrupted: bool = False) -> None:
        """蓄積データと収集状態を、その時点までの分で保存する。"""
        save_store(store)
        save_state(current_state(status, interrupted))

    def merge_listing_record(incoming: dict) -> None:
        """一覧1件を蓄積へ統合する。掲載ID／補助キーによる重複防止は従来どおり。"""
        seen_listing_ids.add(incoming["id"])
        existing = by_id.get(incoming["id"]) or by_key.get(incoming["dedupe_key"])
        if existing is None:
            incoming["first_seen"] = seen_at
            incoming["last_seen"] = seen_at
            store["records"].append(incoming)
            existing = incoming
            counted_new_ids.add(existing["id"])
        else:
            if merge_record(existing, incoming, seen_at):
                if existing["id"] not in counted_new_ids:
                    counted_updated_ids.add(existing["id"])
        # 同じ掲載が別ページ・別一覧種別で再び現れても二重に数えず、
        # 詳細取得の対象にも重複して入れない
        by_id[incoming["id"]] = existing
        by_id[existing["id"]] = existing
        if incoming.get("dedupe_key"):
            by_key[incoming["dedupe_key"]] = existing
        if existing.get("dedupe_key"):
            by_key[existing["dedupe_key"]] = existing
        if args.refresh_details or not existing.get("venue") or not existing.get("detail_checked_at"):
            detail_targets.setdefault(existing["id"], existing)

    try:
        fetcher = Fetcher(args.interval)

        # 0=最新掲載、1=本日以降の葬儀予定。両方を見ることで取りこぼしを減らす。
        # 一覧はページごとに統合して途中保存するので、途中で止めても
        # 取得済みページの分は蓄積に残ります。
        for page_type in (0, 1):
            url = f"{BASE}/Home/PageChange?myPageType={page_type}"
            for _ in range(args.max_pages):
                print(f"一覧を取得中: {url}")
                page = fetcher.get(url)
                list_pages += 1
                page_records = parse_listing(page, reference)
                for record in page_records:
                    merge_listing_record(record)
                save_progress()
                print(
                    f"  途中保存しました（このページ {len(page_records)} 件 / "
                    f"蓄積合計 {len(store['records'])} 件）"
                )
                url = next_page_url(page, url)
                if not url:
                    break

        print(f"公開一覧から {len(seen_listing_ids)} 件を確認しました。")

        targets = list(detail_targets.values())
        if args.limit_details > 0:
            targets = targets[: args.limit_details]

        # 詳細は1件取得するごとに途中保存する
        for index, record in enumerate(targets, 1):
            print(f"詳細 {index}/{len(targets)}: {record.get('name', '')}")
            try:
                detail_html = fetcher.get(record["source_url"])
                detail = parse_detail(detail_html, reference)
                for key, value in detail.items():
                    if value:
                        record[key] = value
                record["detail_checked_at"] = now_iso()
                detail_ok += 1
            except Exception as exc:
                detail_failed += 1
                print(f"  詳細取得に失敗（次回再試行）: {exc}", file=sys.stderr)
            save_progress()
            print(
                f"  途中保存しました（詳細 {index}/{len(targets)} / "
                f"蓄積合計 {len(store['records'])} 件）"
            )
    except KeyboardInterrupt:
        # Ctrl+Cで止めた場合も、その時点までに集まった分を保存してから終わる。
        # 一覧ページ／詳細1件ごとの逐次保存に加え、統合途中の分もここで拾う。
        save_progress(status="中断（途中まで保存）", interrupted=True)
        print(
            f"\n中断しました。途中までの分を保存しました"
            f"（新規 {len(counted_new_ids)} 件 / 更新 {len(counted_updated_ids)} 件 / "
            f"詳細取得 {detail_ok} 件（失敗 {detail_failed} 件）/ "
            f"蓄積合計 {len(store['records'])} 件）。"
        )
        print(f"データ: {JSON_PATH}")
        print("閲覧は okuyami-shokunin.html を開いてください。再実行すると続きの新規分から取得します。")
        return 0

    save_progress(status="完了")
    print(
        f"完了: 新規 {len(counted_new_ids)} 件 / 更新 {len(counted_updated_ids)} 件 / "
        f"詳細取得 {detail_ok} 件（失敗 {detail_failed} 件）/ 蓄積合計 {len(store['records'])} 件"
    )
    print(f"データ: {JSON_PATH}")
    print("閲覧は okuyami-shokunin.html を開いてください。")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="栃木県のお悔やみ情報を蓄積収集します（個人利用）")
    parser.add_argument("--interval", type=float, default=3.0, help="取得間隔（秒、既定3秒、最小2秒）")
    parser.add_argument("--max-pages", type=int, default=12, help="一覧の最大取得ページ数（種類ごと）")
    parser.add_argument("--limit-details", type=int, default=0, help="詳細取得の上限件数（0=制限なし、動作確認用）")
    parser.add_argument("--refresh-details", action="store_true", help="既存分も詳細を再取得して会場等を更新する")
    args = parser.parse_args()
    if args.interval < 2:
        print("取得間隔は2秒未満にできません。2秒に補正します。", file=sys.stderr)
        args.interval = 2
    try:
        return collect(args)
    except KeyboardInterrupt:
        # 保存処理の最中など、collect側で受け止めきれなかった中断。
        # 一覧ページ／詳細1件ごとの逐次保存分までは残っています。
        print("\n中断しました。直近の途中保存分までは蓄積に残っています。", file=sys.stderr)
        return 130


if __name__ == "__main__":
    raise SystemExit(main())
