#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
予想職人 〜競艇予想〜 データ収集スクリプト (yosou-kyoutei-collect.py)
=====================================================
BOAT RACEオフィシャルウェブサイト（www.boatrace.jp）で無料公開されている
出走表・結果一覧・ボートレーサー検索の情報を取得し、予想HTML
（yosou-kyoutei.html）が読めるJSONファイルに蓄積します。
Python標準ライブラリのみで動作します（pip不要・完全無料）。
Windows版ZIPには公式の埋め込み用Pythonが同梱されているため、Pythonを
インストールしていなくても更新ランチャーから実行できます。

流れ（競馬版と同じ）:
  ①最新レース情報更新 … 本日・明日（掲載済みの場合）の出走表と直近結果
  ②出場選手の情報のみ収集 … 出場選手の過去3節・期別・コース別成績だけ追加

使い方の例:
  python3 yosou-kyoutei-collect.py --update-all
  python3 yosou-kyoutei-collect.py --upcoming --results
  python3 yosou-kyoutei-collect.py --missing
  python3 yosou-kyoutei-collect.py 4757 4713
  python3 yosou-kyoutei-collect.py --upcoming --venue 18 --races 10,11,12

注意（必ずお読みください）:
  - 取得間隔はデフォルト3秒です。間隔は1秒未満にはできません。
  - 取得したデータは個人利用の範囲で使ってください。再配布・商用利用は
    BOAT RACEオフィシャルウェブサイトのサイトポリシーを確認してください。
  - 翌日の出走表は、前日のレース終了後に順次掲載されるため、掲載前は
    取得できません。その場合は本日分だけ更新して正常終了します。
  - サイトの構造が変わると取得できなくなる場合があります。
"""
import argparse
import html as html_lib
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta

BASE = "https://www.boatrace.jp"
UA = {"User-Agent": "Mozilla/5.0 (compatible; YosouShokunin/1.0; personal use)"}
VERSION = "Ver.20261208-01"

VENUES = {
    "01": "桐生", "02": "戸田", "03": "江戸川", "04": "平和島",
    "05": "多摩川", "06": "浜名湖", "07": "蒲郡", "08": "常滑",
    "09": "津", "10": "三国", "11": "びわこ", "12": "住之江",
    "13": "尼崎", "14": "鳴門", "15": "丸亀", "16": "児島",
    "17": "宮島", "18": "徳山", "19": "下関", "20": "若松",
    "21": "芦屋", "22": "福岡", "23": "唐津", "24": "大村",
}
VENUE_CODES = {v: k for k, v in VENUES.items()}


class FetchError(RuntimeError):
    def __init__(self, path, status, message):
        super().__init__("取得失敗 %s: %s" % (path, message))
        self.path = path
        self.status = status


# ---------------------------------------------------------------- fetcher
class Fetcher:
    """取得間隔を守る取得器。403/404は再試行しない。"""

    def __init__(self, interval=3.0):
        self.interval = max(1.0, float(interval))
        self.last_start = 0.0
        self.count = 0

    def _wait(self):
        dt = time.time() - self.last_start
        if self.last_start and dt < self.interval:
            time.sleep(self.interval - dt)

    def get(self, path):
        last_err = None
        for attempt in range(2):
            self._wait()
            self.last_start = time.time()
            req = urllib.request.Request(BASE + path, headers=UA)
            try:
                with urllib.request.urlopen(req, timeout=30) as r:
                    raw = r.read()
                    charset = r.headers.get_content_charset() or "utf-8"
                self.count += 1
                return raw.decode(charset, errors="replace")
            except urllib.error.HTTPError as e:
                self.count += 1
                if e.code in (403, 404):
                    raise FetchError(path, e.code, "HTTP %s" % e.code)
                last_err = e
            except Exception as e:  # noqa: BLE001 - 利用者向けにまとめて報告
                self.count += 1
                last_err = e
            if attempt == 0:
                time.sleep(self.interval)
        raise FetchError(path, None, str(last_err))


# ---------------------------------------------------------------- helpers
def strip_tags(s, keep_lines=False):
    s = s or ""
    s = re.sub(r"<img[^>]*\balt=\"([^\"]*)\"[^>]*>", r" \1 ", s, flags=re.I)
    s = re.sub(r"<br\s*/?>", "\n", s, flags=re.I)
    s = re.sub(r"<[^>]+>", " ", s)
    s = html_lib.unescape(s).replace("\xa0", " ")
    if keep_lines:
        lines = [re.sub(r"[ \t　]+", " ", x).strip() for x in s.splitlines()]
        return "\n".join(x for x in lines if x)
    return re.sub(r"\s+", " ", s).strip()


def normalize_name(s):
    return re.sub(r"[\s　]+", " ", s or "").strip()


def to_int(s):
    if s is None:
        return None
    m = re.search(r"-?\d+", str(s).replace(",", ""))
    return int(m.group(0)) if m else None


def to_float(s):
    if s is None:
        return None
    text = str(s).strip()
    if text in ("", "-", "－"):
        return None
    m = re.search(r"-?(?:\d+\.\d+|\.\d+|\d+)", text.replace(",", ""))
    return float(m.group(0)) if m else None


def rows_of(html_text):
    return re.findall(r"<tr\b[^>]*>(.*?)</tr>", html_text or "", re.S | re.I)


def cells_of(row_html):
    return re.findall(r"<t[dh]\b[^>]*>(.*?)</t[dh]>", row_html or "", re.S | re.I)


def cell_texts(row_html, keep_lines=False):
    return [strip_tags(c, keep_lines=keep_lines) for c in cells_of(row_html)]


def heading(html_text, tag):
    m = re.search(r"<%s\b[^>]*>(.*?)</%s>" % (tag, tag), html_text or "", re.S | re.I)
    return strip_tags(m.group(1)) if m else ""


def query_params(url):
    return dict(urllib.parse.parse_qsl(urllib.parse.urlparse(html_lib.unescape(url)).query))


def iso_date(yyyymmdd):
    return "%s-%s-%s" % (yyyymmdd[:4], yyyymmdd[4:6], yyyymmdd[6:8])


def compact_date(d):
    return d.strftime("%Y%m%d")


# ---------------------------------------------------------------- parsers
def parse_index(html_text, race_date):
    """本日のレース -> 開催一覧。"""
    meetings = []
    seen = set()
    pattern = re.compile(
        r"<a href=\"/owpc/pc/race/raceindex\?jcd=(\d+)&amp;hd=(\d+)\">([^<]+)</a></td>\s*"
        r"<td rowspan=\"2\">([^<]+)<br\s*/?>([^<]+)</td>",
        re.I,
    )
    for m in pattern.finditer(html_text or ""):
        code, hd, title, period, day_label = m.groups()
        code = code.zfill(2)
        if code in seen or hd != compact_date(race_date):
            continue
        seen.add(code)
        start = (html_text or "").rfind("<tr", 0, m.start())
        row = (html_text or "")[start:m.end() + 500] if start >= 0 else ""
        grade = ""
        gm = re.search(r"class=\"(is-(?:SG|PG1|G1|G2|G3|ippan)[^\"]*)\"", row)
        if gm:
            grade = gm.group(1).replace("is-", "").replace("ippan", "一般").replace("G1b", "G1").replace(" venus", "").strip()
        time_band = ""
        for cls, label in (("is-morning", "モーニング"), ("is-summer", "サマータイム"),
                           ("is-nighter", "ナイター"), ("is-midnight", "ミッドナイト")):
            if cls in row:
                time_band = label
                break
        meetings.append({
            "date": race_date.isoformat(),
            "venue_code": code,
            "venue": VENUES.get(code, code),
            "title": strip_tags(title),
            "period": strip_tags(period),
            "day_label": strip_tags(day_label),
            "grade": grade,
            "time_band": time_band,
        })
    return meetings


def _stat_triple(text):
    lines = [x.strip() for x in (text or "").splitlines() if x.strip()]
    vals = [to_float(x) for x in lines[:3]]
    while len(vals) < 3:
        vals.append(None)
    return vals


def _equipment(text):
    lines = [x.strip() for x in (text or "").splitlines() if x.strip()]
    return {
        "no": to_int(lines[0]) if lines else None,
        "quinella_rate": to_float(lines[1]) if len(lines) > 1 else None,
        "trio_rate": to_float(lines[2]) if len(lines) > 2 else None,
    }


def parse_racelist(html_text, meeting, race_no):
    """出走表1レース分。掲載前・中止等で選手がいなければ entries=[]。"""
    race = dict(meeting)
    race.update({
        "race_no": race_no,
        "name": "",
        "distance": None,
        "deadline": "",
        "entries": [],
        "updated": date.today().isoformat(),
    })
    title = heading(html_text, "h2")
    if title:
        race["title"] = title
    h3 = heading(html_text, "h3")
    if h3:
        dm = re.search(r"(\d+)\s*m", h3)
        race["distance"] = to_int(dm.group(1)) if dm else None
        race["name"] = re.sub(r"\s*\d+\s*m\s*$", "", h3).strip()
    for row in rows_of(html_text):
        cells = cell_texts(row)
        if cells and "締切予定時刻" in cells[0]:
            times = [c for c in cells[1:] if re.fullmatch(r"\d{1,2}:\d{2}", c)]
            if len(times) >= race_no:
                race["deadline"] = times[race_no - 1]
            break

    # 選手ごとに tbody が分かれている。取れない場合は全体から tr 群を探す。
    chunks = re.findall(r"<tbody\b[^>]*>(.*?)</tbody>", html_text or "", re.S | re.I)
    if not any("racersearch/profile?toban=" in c for c in chunks):
        chunks = [html_text or ""]
    entries = []
    for chunk in chunks:
        if "racersearch/profile?toban=" not in chunk:
            continue
        rows = rows_of(chunk)
        # chunkが全体の場合は、選手行を起点に4行ずつ拾う
        starts = []
        for i, row in enumerate(rows):
            if "racersearch/profile?toban=" in row and "is-boatColor" in row:
                starts.append(i)
        for start in starts:
            group = rows[start:start + 4]
            if not group:
                continue
            main_cells = cells_of(group[0])
            if len(main_cells) < 8:
                continue
            profile_html = main_cells[2]
            pm = re.search(r"racersearch/profile\?toban=(\d+)[^>]*>([^<]+)</a>", profile_html)
            if not pm:
                continue
            toban, name = pm.group(1), normalize_name(strip_tags(pm.group(2)))
            profile_lines = [x.strip() for x in strip_tags(profile_html, True).splitlines() if x.strip()]
            class_match = re.search(r"\b(A1|A2|B1|B2)\b", " ".join(profile_lines))
            branch = origin = ""
            age = weight = None
            for line in profile_lines:
                if "/" in line and "歳" not in line and toban not in line:
                    parts = [x.strip() for x in line.split("/", 1)]
                    if len(parts) == 2:
                        branch, origin = parts
                am = re.search(r"(\d+)歳\s*/\s*([\d.]+)kg", line)
                if am:
                    age, weight = to_int(am.group(1)), to_float(am.group(2))
            lane_text = strip_tags(main_cells[0])
            lane = to_int(lane_text.translate(str.maketrans("１２３４５６", "123456")))
            fl_lines = [x.strip() for x in strip_tags(main_cells[3], True).splitlines() if x.strip()]
            f_count = l_count = None
            avg_st = None
            for line in fl_lines:
                if line.startswith("F"):
                    f_count = to_int(line[1:])
                elif line.startswith("L"):
                    l_count = to_int(line[1:])
                elif re.fullmatch(r"0?\.\d+", line):
                    avg_st = to_float(line)
            national = _stat_triple(strip_tags(main_cells[4], True))
            local = _stat_triple(strip_tags(main_cells[5], True))
            series_slots = []
            main_series = [strip_tags(c) for c in main_cells[9:23]]
            sub_series = []
            for sub in group[1:4]:
                vals = [strip_tags(c) for c in cells_of(sub)]
                sub_series.append((vals + [""] * 14)[:14])
            while len(sub_series) < 3:
                sub_series.append([""] * 14)
            for i in range(min(14, len(main_series))):
                race_no_series = to_int(main_series[i])
                course = to_int(sub_series[0][i])
                st_text = sub_series[1][i]
                place = sub_series[2][i]
                if race_no_series is None and not place:
                    continue
                series_slots.append({
                    "race_no": race_no_series,
                    "course": course,
                    "st": to_float(st_text),
                    "st_raw": st_text,
                    "place": place,
                })
            next_race = ""
            if len(main_cells) > 23:
                next_race = strip_tags(main_cells[23])
            entries.append({
                "lane": lane,
                "id": toban,
                "name": name,
                "class": class_match.group(1) if class_match else "",
                "branch": branch,
                "origin": origin,
                "age": age,
                "weight": weight,
                "f_count": f_count,
                "l_count": l_count,
                "avg_st": avg_st,
                "national": {"win_rate": national[0], "quinella_rate": national[1], "trio_rate": national[2]},
                "local": {"win_rate": local[0], "quinella_rate": local[1], "trio_rate": local[2]},
                "motor": _equipment(strip_tags(main_cells[6], True)),
                "boat": _equipment(strip_tags(main_cells[7], True)),
                "series": series_slots,
                "next_race": next_race,
            })
    # 同じ選手が重複したら最初の1件だけ残す
    seen, unique = set(), []
    for e in sorted(entries, key=lambda x: x.get("lane") or 99):
        if e["id"] not in seen:
            seen.add(e["id"])
            unique.append(e)
    race["entries"] = unique
    return race


def parse_resultlist(html_text, meeting):
    """結果一覧の着順セクション -> 完了レース一覧。"""
    title = heading(html_text, "h2")
    section = html_text or ""
    pos = section.find('id="section2"')
    if pos >= 0:
        section = section[pos:]
    rows = rows_of(section)
    results = []
    i = 0
    while i < len(rows):
        row = rows[i]
        m = re.search(r"raceresult\?rno=(\d+)&amp;jcd=(\d+)&amp;hd=(\d+)", row)
        if not m or i + 1 >= len(rows):
            i += 1
            continue
        race_no = to_int(m.group(1))
        cells = cells_of(row)
        texts = [strip_tags(c) for c in cells]
        race_type = texts[1] if len(texts) > 1 else ""
        kimarite = texts[-2] if len(texts) >= 2 else ""
        note = texts[-1] if texts else ""
        next_cells = cells_of(rows[i + 1])
        finishers = []
        for place, cell in enumerate(next_cells[:6], 1):
            text = strip_tags(cell)
            nm = re.match(r"([1-6])\s+(.+)$", text)
            if nm:
                finishers.append({
                    "place": place,
                    "lane": to_int(nm.group(1)),
                    "name": normalize_name(nm.group(2)),
                })
            elif text:
                finishers.append({"place": place, "lane": None, "name": normalize_name(text)})
        if finishers and any(f.get("lane") for f in finishers):
            item = dict(meeting)
            if title:
                item["title"] = title
            item.update({
                "race_no": race_no,
                "name": race_type,
                "kimarite": kimarite,
                "note": "" if note == " " else note,
                "results": finishers,
                "updated": date.today().isoformat(),
            })
            results.append(item)
        i += 2
    return results


def parse_profile_common(html_text, toban):
    racer = {"id": str(toban)}
    h2 = heading(html_text, "h2")
    name = re.sub(r"（[^）]*）.*$", "", h2).strip()
    if name:
        racer["name"] = normalize_name(name)
    km = re.search(r"class=\"racer1_bodyKana\"[^>]*>([^<]+)<", html_text or "")
    if km:
        racer["name_kana"] = normalize_name(strip_tags(km.group(1)))
    pairs = {}
    for dm in re.finditer(r"<dt>([^<]+)</dt>\s*<dd>(.*?)</dd>", html_text or "", re.S):
        pairs[strip_tags(dm.group(1))] = strip_tags(dm.group(2))
    mapping = {
        "生年月日": "birth", "身長": "height", "体重": "weight", "血液型": "blood",
        "支部": "branch", "出身地": "origin", "登録期": "term", "級別": "class",
    }
    for jp, field in mapping.items():
        if pairs.get(jp):
            racer[field] = pairs[jp]
    if racer.get("class"):
        racer["class"] = racer["class"].replace("級", "")
    return racer


def parse_season(html_text):
    season = {}
    pm = re.search(r"集計期間：\s*([0-9/]+-[0-9/]+)", strip_tags(html_text))
    if pm:
        season["period"] = pm.group(1)
    pairs = {}
    for row in rows_of(html_text):
        cells = cell_texts(row)
        for i in range(0, len(cells) - 1, 2):
            if cells[i]:
                pairs[cells[i]] = cells[i + 1]
    fields = {
        "勝率": "win_rate", "2連対率": "quinella_rate", "3連対率": "trio_rate",
        "出走回数": "starts", "優出回数": "finals", "優勝回数": "wins",
        "平均スタートタイミング": "avg_st", "フライング回数": "f_count",
        "出遅れ回数（選手責任）": "l_count", "能力指数": "ability",
    }
    for jp, field in fields.items():
        if jp in pairs:
            season[field] = to_float(pairs[jp]) if field in (
                "win_rate", "quinella_rate", "trio_rate", "avg_st") else to_int(pairs[jp])
    place_rates = {}
    for place in range(1, 7):
        key = "%d着" % place
        if key in pairs:
            m = re.search(r"([\d.]+)%（(\d+)回）", pairs[key])
            if m:
                place_rates[str(place)] = {"rate": to_float(m.group(1)), "count": to_int(m.group(2))}
    if place_rates:
        season["place_rates"] = place_rates
    return season


def parse_course(html_text):
    headings = [
        ("コース別進入率", "entry_rate"),
        ("コース別3連対率", "trio_rate"),
        ("コース別平均スタートタイミング", "avg_st"),
        ("コース別スタート順", "start_order"),
    ]
    course = {str(i): {} for i in range(1, 7)}
    text = html_text or ""
    positions = []
    for label, field in headings:
        pos = text.find(label)
        if pos >= 0:
            positions.append((pos, label, field))
    positions.sort()
    for idx, (pos, _label, field) in enumerate(positions):
        end = positions[idx + 1][0] if idx + 1 < len(positions) else len(text)
        chunk = text[pos:end]
        for row in rows_of(chunk):
            cells = cell_texts(row)
            if len(cells) >= 2 and cells[0] in [str(i) for i in range(1, 7)]:
                # 進捗バー内の%とラベル%が重なる場合があるため最後の数値を採用
                nums = re.findall(r"-?\d+(?:\.\d+)?", cells[1])
                course[cells[0]][field] = to_float(nums[-1]) if nums else None
    return {k: v for k, v in course.items() if v}


def parse_back3(html_text):
    back3 = []
    latest_win = None
    # 過去3節の表と直近優勝の表を、行内の日付・タイトルリンクで拾う
    for row in rows_of(html_text):
        cells = cells_of(row)
        if len(cells) < 5:
            continue
        texts = [strip_tags(c) for c in cells]
        period_m = re.search(r"(\d{4}/\d{2}/\d{2})\s*～\s*(\d{4}/\d{2}/\d{2})", texts[0])
        title_link = None
        title = ""
        for cell in cells:
            lm = re.search(r"<a href=\"(/owpc/pc/race/(?:raceindex|raceresult)\?[^\"]+)\"[^>]*>([^<]+)</a>", cell)
            if lm and strip_tags(lm.group(2)):
                title_link, title = html_lib.unescape(lm.group(1)), strip_tags(lm.group(2))
                break
        if period_m and title:
            venue = ""
            vm = re.search(r"text_place1_(\d+)\.png\"[^>]*alt=\"([^\"]*)\"", row)
            if vm:
                venue = vm.group(2) or VENUES.get(vm.group(1).zfill(2), "")
            places = []
            for lm in re.finditer(
                    r"<a href=\"/owpc/pc/race/raceresult\?rno=(\d+)&(?:amp;)?jcd=(\d+)&(?:amp;)?hd=(\d+)\"[^>]*>([^<]+)</a>",
                    row):
                places.append({
                    "date": iso_date(lm.group(3)),
                    "venue_code": lm.group(2).zfill(2),
                    "venue": VENUES.get(lm.group(2).zfill(2), ""),
                    "race_no": to_int(lm.group(1)),
                    "place": strip_tags(lm.group(4)),
                })
            back3.append({
                "period": "%s～%s" % (period_m.group(1), period_m.group(2)),
                "venue": venue,
                "title": title,
                "places": places,
            })
            continue
        date_m = re.fullmatch(r"\d{4}/\d{2}/\d{2}", texts[0])
        if date_m and title and latest_win is None:
            venue = ""
            vm = re.search(r"text_place1_(\d+)\.png\"[^>]*alt=\"([^\"]*)\"", row)
            if vm:
                venue = vm.group(2) or VENUES.get(vm.group(1).zfill(2), "")
            latest_win = {"date": texts[0].replace("/", "-"), "venue": venue, "title": title}
    return back3[:3], latest_win


def parse_schedule(html_text):
    schedule = []
    for row in rows_of(html_text):
        cells = cells_of(row)
        if len(cells) < 5:
            continue
        texts = [strip_tags(c) for c in cells]
        period_m = re.search(r"(\d{4}/\d{2}/\d{2})\s*～\s*(\d{4}/\d{2}/\d{2})", texts[0])
        if not period_m:
            continue
        title = ""
        venue = ""
        vm = re.search(r"text_place1_(\d+)\.png\"[^>]*alt=\"([^\"]*)\"", row)
        if vm:
            venue = vm.group(2) or VENUES.get(vm.group(1).zfill(2), "")
        for cell in cells:
            lm = re.search(r"<a href=\"/owpc/pc/race/raceindex\?[^\"]+\"[^>]*>([^<]+)</a>", cell)
            if lm:
                title = strip_tags(lm.group(1))
                break
        if title:
            schedule.append({
                "period": "%s～%s" % (period_m.group(1), period_m.group(2)),
                "venue": venue,
                "title": title,
            })
    return schedule


# ---------------------------------------------------------------- data store
def load_data(path):
    if os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            d = json.load(f)
    else:
        d = {}
    d.setdefault("format", "kyoutei-yoso-data/1")
    d.setdefault("racers", {})
    d.setdefault("upcoming", [])
    d.setdefault("results", [])
    return d


def save_data(path, d):
    d["saved"] = date.today().isoformat()
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=1)
    os.replace(tmp, path)


def race_key(r):
    return (r.get("date"), r.get("venue_code"), r.get("race_no"))


def merge_races(existing, new_races):
    by_key = {race_key(r): r for r in existing}
    for r in new_races:
        by_key[race_key(r)] = r
    return sorted(by_key.values(), key=lambda r: (
        r.get("date", ""), r.get("deadline", ""), r.get("venue_code", ""), r.get("race_no") or 0))


def merge_racer(d, racer):
    old = d["racers"].get(racer["id"], {})
    merged = dict(old)
    for key, value in racer.items():
        if value not in (None, "", [], {}):
            merged[key] = value
    d["racers"][racer["id"]] = merged
    return merged


# ---------------------------------------------------------------- actions
def fetch_meetings(fetcher, race_date):
    html_text = fetcher.get("/owpc/pc/race/index?hd=%s" % compact_date(race_date))
    return parse_index(html_text, race_date)


def venue_filter(meetings, venue):
    if not venue:
        return meetings
    code = venue.zfill(2) if str(venue).isdigit() else VENUE_CODES.get(venue)
    if not code:
        raise ValueError("ボートレース場が分かりません: %s（場コード01〜24か場名）" % venue)
    return [m for m in meetings if m["venue_code"] == code]


def collect_upcoming(fetcher, d, args, meetings_by_date=None):
    start = args.start_date
    collected = 0
    meetings_by_date = meetings_by_date if meetings_by_date is not None else {}
    race_numbers = args.race_numbers or list(range(1, 13))
    for offset in range(args.days):
        race_date = start + timedelta(days=offset)
        try:
            meetings = fetch_meetings(fetcher, race_date)
        except FetchError as e:
            if race_date > date.today() and e.status in (403, 404):
                print("%s: 出走表はまだ掲載されていません（前日レース終了後に掲載）。" % race_date)
                meetings_by_date[race_date.isoformat()] = []
                continue
            raise
        meetings = venue_filter(meetings, args.venue)
        if args.limit_venues:
            meetings = meetings[:args.limit_venues]
        meetings_by_date[race_date.isoformat()] = meetings
        print("%s 開催: %d場" % (race_date, len(meetings)))
        for meeting in meetings:
            if args.limit_races and collected >= args.limit_races:
                break
            venue_races = []
            for race_no in race_numbers:
                if args.limit_races and collected >= args.limit_races:
                    break
                path = "/owpc/pc/race/racelist?rno=%d&jcd=%s&hd=%s" % (
                    race_no, meeting["venue_code"], compact_date(race_date))
                race = parse_racelist(fetcher.get(path), meeting, race_no)
                if not race["entries"]:
                    print("  %s %dR: 出走選手がまだ掲載されていません。" % (meeting["venue"], race_no))
                    if race_no == race_numbers[0]:
                        break
                    continue
                venue_races.append(race)
                collected += 1
                print("  出走表: %s %s %dR %s（%d名）" % (
                    race_date, meeting["venue"], race_no, race.get("name", ""), len(race["entries"])))
                # 途中中断してもここまで残るよう、1レースごとに保存
                d["upcoming"] = merge_races(
                    [r for r in d["upcoming"] if r.get("date", "") >= start.isoformat()], [race])
                save_data(args.data, d)
            if venue_races:
                d["upcoming"] = merge_races(
                    [r for r in d["upcoming"] if r.get("date", "") >= start.isoformat()], venue_races)
                save_data(args.data, d)
    # 過去日の出走表は結果側に残し、今後のレース一覧からは外す
    d["upcoming"] = [r for r in d["upcoming"] if r.get("date", "") >= start.isoformat()]
    save_data(args.data, d)
    return meetings_by_date


def collect_results(fetcher, d, args, meetings_by_date=None):
    if args.date_explicit:
        dates = [args.start_date]
    else:
        dates = [date.today() - timedelta(days=1), date.today()]
    meetings_by_date = meetings_by_date or {}
    for race_date in dates:
        meetings = meetings_by_date.get(race_date.isoformat())
        if meetings is None:
            try:
                meetings = fetch_meetings(fetcher, race_date)
            except FetchError as e:
                if e.status in (403, 404):
                    print("%s: 結果一覧は取得できませんでした。" % race_date)
                    continue
                raise
            meetings = venue_filter(meetings, args.venue)
            if args.limit_venues:
                meetings = meetings[:args.limit_venues]
        print("%s 結果: %d場" % (race_date, len(meetings)))
        for meeting in meetings:
            path = "/owpc/pc/race/resultlist?jcd=%s&hd=%s" % (
                meeting["venue_code"], compact_date(race_date))
            try:
                races = parse_resultlist(fetcher.get(path), meeting)
            except FetchError as e:
                if e.status in (403, 404):
                    print("  %s: 結果一覧はまだありません。" % meeting["venue"])
                    continue
                raise
            if races:
                d["results"] = merge_races(d["results"], races)
                save_data(args.data, d)
                print("  結果一覧: %s %s（%dレース）" % (race_date, meeting["venue"], len(races)))
    return meetings_by_date


def collect_racer(fetcher, d, toban, full_profile=False):
    toban = str(toban)
    racer = {"id": toban}
    pages = ["back3", "season", "course"]
    if full_profile:
        pages = ["profile"] + pages
    for page in pages:
        html_text = fetcher.get("/owpc/pc/data/racersearch/%s?toban=%s" % (page, toban))
        common = parse_profile_common(html_text, toban)
        for key, value in common.items():
            if value:
                racer[key] = value
        if page == "profile":
            racer["schedule"] = parse_schedule(html_text)
        elif page == "back3":
            back3, latest_win = parse_back3(html_text)
            racer["back3"] = back3
            if latest_win:
                racer["latest_win"] = latest_win
        elif page == "season":
            racer["season"] = parse_season(html_text)
        elif page == "course":
            racer["course"] = parse_course(html_text)
    if not racer.get("name"):
        raise RuntimeError("選手情報を解析できませんでした: %s" % toban)
    racer["updated"] = date.today().isoformat()
    merged = merge_racer(d, racer)
    print("  収集: %s %s（%s級）" % (toban, merged.get("name", ""), merged.get("class", "")))
    return merged


def missing_entries(d, skip_fresh_days):
    today = date.today()
    out = {}
    races = sorted(d.get("upcoming", []), key=lambda r: (
        r.get("date", ""), r.get("deadline", ""), r.get("venue_code", ""), r.get("race_no") or 0))
    for race in races:
        for entry in race.get("entries", []):
            toban = entry.get("id")
            if not toban or toban in out:
                continue
            old = d["racers"].get(toban)
            if not old:
                out[toban] = entry
                continue
            if skip_fresh_days == 0:
                out[toban] = entry
                continue
            try:
                updated = datetime.strptime(old.get("updated", ""), "%Y-%m-%d").date()
            except ValueError:
                out[toban] = entry
                continue
            if (today - updated).days >= skip_fresh_days:
                out[toban] = entry
    return list(out.values())


def resolve_toban(d, token):
    if re.fullmatch(r"\d{4}", token):
        return token
    wanted = normalize_name(token).replace(" ", "")
    matches = []
    for toban, racer in d["racers"].items():
        if normalize_name(racer.get("name", "")).replace(" ", "") == wanted:
            matches.append(toban)
    for race in d.get("upcoming", []):
        for entry in race.get("entries", []):
            if normalize_name(entry.get("name", "")).replace(" ", "") == wanted:
                matches.append(entry["id"])
    matches = sorted(set(matches))
    if len(matches) == 1:
        return matches[0]
    if len(matches) > 1:
        raise ValueError("同名選手が複数います。登録番号で指定してください: %s" % token)
    raise ValueError("選手が見つかりません。登録番号（4桁）で指定してください: %s" % token)


def main(argv=None):
    ap = argparse.ArgumentParser(
        description="予想職人 〜競艇予想〜 データ収集（BOAT RACE公式無料公開ページから取得）")
    ap.add_argument("racers", nargs="*", help="収集する選手の登録番号（4桁）または収集済み選手名")
    ap.add_argument("--list", help="登録番号リストファイル（1行1名）")
    ap.add_argument("--data", default="yosou-kyoutei-data.json",
                    help="データJSON（既定 yosou-kyoutei-data.json）")
    ap.add_argument("--interval", type=float, default=3.0, help="取得間隔 秒（既定3、最小1）")
    ap.add_argument("--date", help="収集開始日 YYYY-MM-DD（既定は本日）")
    ap.add_argument("--days", type=int, default=2, help="出走表を集める日数（既定2＝本日・明日）")
    ap.add_argument("--venue", help="場コード01〜24または場名で絞る")
    ap.add_argument("--races", help="レース番号を絞る（例 10,11,12）")
    ap.add_argument("--limit-races", type=int, default=None, help="収集する出走表レース数の上限")
    ap.add_argument("--limit-venues", type=int, default=None, help="収集する開催場数の上限")
    ap.add_argument("--upcoming", action="store_true", help="今後のレース（出走表）を収集")
    ap.add_argument("--results", action="store_true", help="直近レース結果を収集")
    ap.add_argument("--missing", action="store_true", help="出走表にある未収集・更新期限切れ選手を追加収集")
    ap.add_argument("--update-all", action="store_true",
                    help="最新情報＋今後のレース＋直近結果＋出場選手をまとめて更新")
    ap.add_argument("--skip-fresh-days", type=int, default=30,
                    help="この日数以内に収集済みの選手はスキップ（既定30、0で全員再収集）")
    ap.add_argument("--full-profile", action="store_true",
                    help="出場予定ページも含めて収集（通常は過去3節・期別・コース別）")
    args = ap.parse_args(argv)

    if args.interval < 1:
        print("取得間隔は1秒以上にしてください（サイト負荷配慮）。")
        return 2
    if args.days < 1 or args.days > 7:
        print("--days は1〜7で指定してください。")
        return 2
    args.date_explicit = bool(args.date)
    try:
        args.start_date = datetime.strptime(args.date, "%Y-%m-%d").date() if args.date else date.today()
    except ValueError:
        print("--date は YYYY-MM-DD 形式で指定してください。")
        return 2
    args.race_numbers = None
    if args.races:
        try:
            args.race_numbers = [int(x) for x in args.races.split(",") if x.strip()]
        except ValueError:
            print("--races は 10,11,12 の形式で指定してください。")
            return 2
        if not args.race_numbers or any(x < 1 or x > 12 for x in args.race_numbers):
            print("--races は1〜12で指定してください。")
            return 2

    fetcher = Fetcher(args.interval)
    d = load_data(args.data)
    tokens = list(args.racers)
    if args.list:
        with open(args.list, encoding="utf-8") as f:
            tokens += [ln.strip() for ln in f if ln.strip() and not ln.startswith("#")]
    try:
        if args.update_all:
            args.upcoming = True
            args.results = True
            args.missing = True
        meetings_by_date = {}
        if args.upcoming:
            meetings_by_date = collect_upcoming(fetcher, d, args, meetings_by_date)
        if args.results:
            meetings_by_date = collect_results(fetcher, d, args, meetings_by_date)
        for token in tokens:
            toban = resolve_toban(d, token)
            print("選手収集: %s" % toban)
            collect_racer(fetcher, d, toban, args.full_profile)
            save_data(args.data, d)
        if args.missing:
            miss = missing_entries(d, args.skip_fresh_days)
            print("未収集・更新対象選手: %d名" % len(miss))
            for entry in miss:
                try:
                    collect_racer(fetcher, d, entry["id"], args.full_profile)
                except FetchError as e:
                    print("  ! %s %s: %s（次回再実行で再試行）" % (
                        entry.get("id"), entry.get("name", ""), e))
                save_data(args.data, d)
    except KeyboardInterrupt:
        print("\n中断しました。収集済み分は保存されています。再実行で続きから収集できます。")
        save_data(args.data, d)
        return 130
    except (FetchError, ValueError, RuntimeError) as e:
        print("エラー: %s" % e)
        save_data(args.data, d)
        return 1
    save_data(args.data, d)
    print("完了: 選手%d名 / 今後のレース%d件 / 結果%d件（リクエスト%d回）→ %s" % (
        len(d["racers"]), len(d["upcoming"]), len(d["results"]), fetcher.count, args.data))
    return 0


if __name__ == "__main__":
    sys.exit(main())
