#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
予想職人 〜競輪予想〜 データ収集スクリプト (yosou-keirin-collect.py)
=====================================================
KEIRIN.JP（keirin.jp）で無料公開されている開催情報・出走表・出場予定選手・
選手プロフィール・レース結果を取得し、予想HTML（yosou-keirin.html）が読める
JSONファイルに蓄積します。Python標準ライブラリのみで動作します
（pip不要・完全無料）。Windows版ZIPには公式の埋め込み用Pythonが同梱されて
いるため、Pythonをインストールしていなくても更新ランチャーから実行できます。

使い方の例:
  python3 yosou-keirin-collect.py --update-all        # ワンクリック更新（最新+今後+出場選手）
  python3 yosou-keirin-collect.py --upcoming --results
  python3 yosou-keirin-collect.py 014838              # 登録番号で選手プロフィール収集
  python3 yosou-keirin-collect.py "古性 優作"          # 姓 名（空白区切り）で検索して収集
  python3 yosou-keirin-collect.py --list riders.txt --interval 3
  python3 yosou-keirin-collect.py --missing           # 出走表にある詳細未収集選手を追加収集

注意（必ずお読みください）:
  - 取得間隔はデフォルト3秒です。短くしすぎるとサイトに負荷がかかります。
    間隔は1秒未満にはできません。
  - 取得したデータは個人利用の範囲で使ってください。再配布・商用利用は
    KEIRIN.JP／JKAの利用条件を確認してください。
  - サイトの構造が変わると取得できなくなる場合があります。
  - 取得できるのは無料公開ページの範囲のみです。出走表（車番・並び）は
    開催前日〜当日に公開される範囲で、それより先の開催は選手一覧までです。
"""
import argparse, http.cookiejar, json, os, re, sys, time
import urllib.error, urllib.parse, urllib.request
from datetime import datetime, timedelta

BASE = "https://keirin.jp"
UA = {"User-Agent": "Mozilla/5.0 (compatible; YosouShokunin/1.0; personal use)"}
VERSION = "Ver.20261208-01"


# ---------------------------------------------------------------- fetcher
class Fetcher:
    """間隔を守って取得する。セッションCookieを保持する。"""
    def __init__(self, interval=3.0):
        self.interval = max(1.0, float(interval))
        self.last = 0.0
        self.count = 0
        self.cj = http.cookiejar.CookieJar()
        self.opener = urllib.request.build_opener(
            urllib.request.HTTPCookieProcessor(self.cj))
        self._session_ready = False

    def _wait(self):
        dt = time.time() - self.last
        if self.last and dt < self.interval:
            time.sleep(self.interval - dt)

    def _open(self, url, data=None, extra=None):
        self._wait()
        headers = dict(UA)
        if extra:
            headers.update(extra)
        req = urllib.request.Request(url, data=data, headers=headers)
        last_err = None
        for attempt in range(3):
            try:
                with self.opener.open(req, timeout=30) as r:
                    raw = r.read()
                self.last = time.time()
                self.count += 1
                return raw.decode("utf-8", errors="replace")
            except urllib.error.HTTPError as e:
                last_err = e
                self.last = time.time()
                if e.code < 500:
                    break
                time.sleep(self.interval * (attempt + 1))
            except Exception as e:  # noqa
                last_err = e
                self.last = time.time()
                time.sleep(self.interval * (attempt + 1))
        raise RuntimeError("取得失敗 %s: %s" % (url, last_err))

    def ensure_session(self):
        if not self._session_ready:
            self._open(BASE + "/pc/top")
            self._session_ready = True

    def get(self, url, extra=None):
        return self._open(url, extra=extra)

    def post_form(self, path, params):
        self.ensure_session()
        data = urllib.parse.urlencode(params).encode()
        return self._open(BASE + path, data=data)


def strip_tags(s):
    s = re.sub(r"<[^>]+>", " ", s or "")
    s = (s.replace("&nbsp;", " ").replace("&amp;", "&")
           .replace("&gt;", ">").replace("&lt;", "<"))
    return re.sub(r"\s+", " ", s).strip()


def clean_name(s):
    return re.sub(r"\s+", " ", (s or "").replace("　", " ")).strip()


def to_int(s):
    try:
        return int(re.sub(r"[^0-9-]", "", str(s)))
    except Exception:
        return None


def to_float(s):
    try:
        return float(re.sub(r"[^0-9.\-]", "", str(s)))
    except Exception:
        return None


def extract_json_data(html, key):
    m = re.search(r"jsonData\['%s'\] = (\{.*?\});\s*\n" % key, html, re.S)
    if not m:
        return None
    try:
        return json.loads(m.group(1))
    except Exception:
        return None


# ---------------------------------------------------------------- parsers
def fetch_venues(fetcher, kday):
    """開催一覧（その日の競輪場）-> [{venue, grade, day_label, code, enc}]"""
    txt = fetcher.get(
        "%s/pc/json?type=JSJ057&kday=%s" % (BASE, kday),
        extra={"X-Requested-With": "XMLHttpRequest"})
    j = json.loads(txt)
    venues = []
    for k in j.get("kInfo", []):
        venues.append({
            "venue": clean_name(k.get("jyoName", "")),
            "grade": k.get("gradeIconChar", ""),
            "day_label": k.get("nitijiIconChar", ""),
            "code": k.get("KeirinCd", ""),
            "enc": k.get("encPrm", ""),
        })
    return venues


def parse_race_list(html, date_s, venue_info):
    """出走表一覧 (PJ0305) -> races。未公開なら空リスト。"""
    j = extract_json_data(html, "PJ0305")
    if not j or not j.get("syusouDispFlag"):
        return []
    races = []
    for r in j.get("rInfo", []):
        narabi = {n.get("syaban"): n.get("narabiX") for n in r.get("nInfo", [])}
        entries = []
        for e in r.get("sInfo", []):
            entries.append({
                "num": e.get("syaban"),
                "id": e.get("senNo", ""),
                "name": clean_name(e.get("senName", "")),
                "pref": clean_name(e.get("huken", "")),
                "kyaku": e.get("kyaku", ""),
                "line_pos": narabi.get(e.get("syaban")),
            })
        # 並び位置の欠番でラインを区切る
        ordered = sorted([e for e in entries if e["line_pos"]],
                         key=lambda e: e["line_pos"])
        group = 0
        prev = None
        for e in ordered:
            if prev is not None and e["line_pos"] > prev + 1:
                group += 1
            e["line_group"] = group
            prev = e["line_pos"]
        for e in entries:
            e.setdefault("line_group", None)
        races.append({
            "date": date_s,
            "venue": venue_info["venue"],
            "venue_code": venue_info["code"],
            "grade": venue_info["grade"],
            "day_label": venue_info["day_label"],
            "race_no": r.get("raceNo"),
            "syumoku": clean_name(r.get("syumoku", "")),
            "time": r.get("stTime", ""),
            "deadline": r.get("denTime", ""),
            "line_type": r.get("line", "") if r.get("narabiFlg") else "",
            "entries": sorted(entries, key=lambda e: e["num"] or 99),
            "updated": datetime.now().strftime("%Y-%m-%d"),
        })
    return races


def parse_sensyu_list(html):
    """出場予定選手一覧 (PJ0302) -> rider stats dicts（出場選手の統計を一括）"""
    j = extract_json_data(html, "PJ0302")
    if not j:
        return []
    out = []
    for g in j.get("J0302data", {}).get("J0302gaitei", []):
        for s in g.get("J0302sensyu", []):
            out.append({
                "id": s.get("playerNo", ""),
                "name": clean_name(s.get("playerNm", "")),
                "pref": clean_name(s.get("hukenName", "")),
                "region": clean_name(s.get("tikuName", "")),
                "class_code": s.get("nowKyuhan", ""),
                "prev_class_code": s.get("prevKyuhan", ""),
                "kyaku": s.get("kyakushitsu", ""),
                "period": to_int(s.get("kibetsu")),
                "age": to_int(s.get("playerAge")),
                "stats": {
                    "race_point": to_float(s.get("racePoint")),
                    "win_rate": to_float(s.get("perWin1")),
                    "rentai2_rate": to_float(s.get("perWin2")),
                    "rentai3_rate": to_float(s.get("perWin3")),
                    "cnt_nige": s.get("cntNige"), "cnt_maki": s.get("cntMaki"),
                    "cnt_sashi": s.get("cntSa"), "cnt_mark": s.get("cntMark"),
                    "cnt_back": s.get("cntBack"), "cnt_home": s.get("cntHome"),
                    "cnt_win": s.get("cntWin"),
                    "condition": s.get("kbnCondition", ""),
                    "bangumi": clean_name(g.get("bangumiName", "")),
                },
            })
    return out


def parse_result_list(html, date_s, venue_info):
    """結果一覧 (PJ0306) -> races（3着まで）"""
    j = extract_json_data(html, "PJ0306")
    if not j:
        return []
    out = []
    for r in j.get("resultList", []):
        top3 = []
        for key in ("tyakui1List", "tyakui2List", "tyakui3List"):
            for t in r.get(key, []):
                top3.append({
                    "place": t.get("rclblTyakui"),
                    "name": clean_name(t.get("rclblSensyuName", "")),
                    "kimari": t.get("rclblKimari", ""),
                    "num": t.get("rclblSyaban"),
                })
        if not top3:
            continue
        out.append({
            "date": date_s,
            "venue": venue_info["venue"],
            "venue_code": venue_info["code"],
            "grade": venue_info["grade"],
            "day_label": venue_info["day_label"],
            "race_no": to_int(r.get("rclblRaceNo")),
            "syumoku": clean_name(r.get("rclblSyumokuName", "")),
            "top3": sorted(top3, key=lambda t: t["place"] or 99),
            "updated": datetime.now().strftime("%Y-%m-%d"),
        })
    return out


def _cells(html):
    body = re.sub(r"<script.*?</script>", " ", html, flags=re.S)
    cells = [strip_tags(c) for c in
             re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", body, re.S)]
    return [c for c in cells if c]


def parse_profile(html, snum):
    """選手プロフィール -> rider dict"""
    cells = _cells(html)
    r = {"id": snum, "profile": True}
    try:
        i = cells.index("氏名")
        vals = cells[i + 7:i + 14]
        if len(vals) >= 7:
            r["name"] = clean_name(vals[0])
            r["kana"] = clean_name(vals[1])
            r["pref"] = vals[2]
            r["birth"] = vals[3]
            r["age"] = to_int(vals[4])
            r["sex"] = vals[5]
    except ValueError:
        pass
    try:
        i = cells.index("期別")
        vals = cells[i + 6:i + 12]
        if len(vals) >= 6:
            r["period"] = to_int(vals[0])
            r["class_name"] = vals[1]
            r["next_class_name"] = vals[3]
            r["kyaku"] = vals[4]
            r["point_term"] = to_float(vals[5])
    except ValueError:
        pass
    try:
        i = cells.index("身長")
        r["height"] = to_float(cells[i + 5])
        r["weight"] = to_float(cells[i + 6])
    except (ValueError, IndexError):
        pass
    try:
        i = cells.index("ホームバンク")
        vals = cells[i + 5:i + 10]
        if vals:
            r["home_bank"] = "" if vals[0] == "-" else vals[0]
    except ValueError:
        pass
    try:
        i = cells.index("総出走回数")
        vals = cells[i + 7:i + 20]
        if len(vals) >= 13:
            r["recent4"] = {
                "win1": to_int(vals[0]), "win2": to_int(vals[1]),
                "win3": to_int(vals[2]), "out": to_int(vals[3]),
                "starts": to_int(vals[6]),
                "win_rate": to_float(vals[7]),
                "rentai2_rate": to_float(vals[8]),
                "rentai3_rate": to_float(vals[9]),
                "home": to_int(vals[10]), "back": to_int(vals[11]),
                "point": to_float(vals[12]),
            }
    except ValueError:
        pass
    for i, c in enumerate(cells):
        if c == "逃げ" and cells[i + 1:i + 4] == ["捲り", "差し", "マーク"]:
            pct = [to_float(x) for x in cells[i - 4:i]]
            if all(p is not None for p in pct):
                r["kimarite"] = {"nige": pct[0], "maki": pct[1],
                                 "sashi": pct[2], "mark": pct[3]}
            break
    schedule = []
    try:
        i = cells.index("開催場 グレード")
        j = i + 2
        while j + 1 < len(cells) and re.match(r"\d{2}/\d{2}～", cells[j + 1]):
            m = re.match(r"(.+?)\s+([A-ZＡ-Ｚ]{1,2}[0-9０-９]?)$", cells[j])
            schedule.append({
                "venue": clean_name(m.group(1)) if m else cells[j],
                "grade": m.group(2) if m else "",
                "dates": cells[j + 1],
            })
            j += 2
    except ValueError:
        pass
    if schedule:
        r["schedule"] = schedule
    meetings = []
    for m in re.finditer(r'<table class="seiseki_kobetsu">(.*?)</table>',
                         html, re.S):
        block = m.group(1)
        dm = re.search(r'class="nb-a al-l">([^<]+)<', block)
        vm = re.search(r'class="txt_underline">([^<]+)</a>', block)
        places = [to_int(t) for t in
                  re.findall(r'setP-[A-Za-z]+-(\d+)\.png', block)]
        if dm and vm:
            meetings.append({
                "date_label": strip_tags(dm.group(1)),
                "venue_grade": strip_tags(vm.group(1)),
                "places": places,
            })
    if meetings:
        r["meetings"] = meetings[:20]
    for i, c in enumerate(cells):
        if c == "通算" and i + 12 < len(cells) and cells[i + 1] == "合計":
            v = cells[i + 2:i + 13]
            r["career"] = {
                "starts": to_int(v[0]), "titles": to_int(v[1]),
                "win1": to_int(v[2]), "win2": to_int(v[3]),
                "win3": to_int(v[4]), "out": to_int(v[5]),
                "win_rate": to_float(v[8]),
                "rentai2_rate": to_float(v[9]),
                "rentai3_rate": to_float(v[10]),
            }
            break
    r["updated"] = datetime.now().strftime("%Y-%m-%d")
    return r


def parse_search(html):
    """選手検索結果 -> [{id, name, kana, class_name, ...}]"""
    text = strip_tags(re.sub(r"<script.*?</script>", " ", html, flags=re.S))
    out = []
    pat = re.compile(
        r"([ァ-ヶー]+ [ァ-ヶー]+) (\S+ \S+) ・ (\d{6}) ・ (\S+) ・ (\S+) ・ "
        r"(\S+?) ・ (\d+)期 ・ (\d+) 歳 ・ (\S+) ・ (\S)")
    for m in pat.finditer(text):
        out.append({
            "kana": m.group(1), "name": clean_name(m.group(2)),
            "id": m.group(3), "class_name": m.group(4),
            "region": m.group(5), "pref": m.group(6),
            "period": to_int(m.group(7)), "age": to_int(m.group(8)),
            "home_bank": "" if m.group(9) == "－" else m.group(9),
            "kyaku": m.group(10),
        })
    return out


# ---------------------------------------------------------------- data store
def load_data(path):
    if os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            d = json.load(f)
    else:
        d = {}
    d.setdefault("format", "keirin-yoso-data/1")
    d.setdefault("riders", {})
    d.setdefault("upcoming", [])
    d.setdefault("results", [])
    d.setdefault("venues", [])
    return d


def save_data(path, d):
    d["saved"] = datetime.now().strftime("%Y-%m-%d")
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=1)
    os.replace(tmp, path)


def merge_rider(d, rider):
    old = d["riders"].get(rider["id"], {})
    merged = dict(old)
    for k, v in rider.items():
        if v not in (None, "", [], {}):
            merged[k] = v
    d["riders"][rider["id"]] = merged


def merge_races(existing, new_races):
    by_key = {(r.get("date"), r.get("venue"), r.get("race_no")): r
              for r in existing}
    for r in new_races:
        by_key[(r.get("date"), r.get("venue"), r.get("race_no"))] = r
    return sorted(by_key.values(),
                  key=lambda r: (r.get("date", ""), r.get("venue", ""),
                                 r.get("race_no") or 0))


def merge_venues(existing, new_venues):
    by_key = {(v.get("date"), v.get("venue")): v for v in existing}
    for v in new_venues:
        by_key[(v.get("date"), v.get("venue"))] = v
    return sorted(by_key.values(),
                  key=lambda v: (v.get("date", ""), v.get("venue", "")))


# ---------------------------------------------------------------- actions
DATA_PATH = "yosou-keirin-data.json"


def save_data_current(d):
    save_data(DATA_PATH, d)


def collect_upcoming(fetcher, d, days=2, limit_venues=None,
                     limit_races=None, with_results=False):
    today = datetime.now().date()
    total_races = 0
    for offset in range(days):
        day = today + timedelta(days=offset)
        kday = day.strftime("%Y%m%d")
        date_s = day.strftime("%Y-%m-%d")
        venues = fetch_venues(fetcher, kday)
        print("%s 開催: %d場" % (date_s, len(venues)))
        if limit_venues:
            venues = venues[:limit_venues]
        for v in venues:
            html = fetcher.post_form("/pc/racelist",
                                     {"encp": v["enc"], "disp": "PJ0305"})
            races = parse_race_list(html, date_s, v)
            d["venues"] = merge_venues(d["venues"], [{
                "date": date_s, "venue": v["venue"], "grade": v["grade"],
                "day_label": v["day_label"], "venue_code": v["code"],
                "entries_published": bool(races),
            }])
            if races:
                if limit_races:
                    races = races[:max(0, limit_races - total_races)]
                total_races += len(races)
                d["upcoming"] = merge_races(d["upcoming"], races)
                print("  %s %s %s: %dレース（出走表）" %
                      (v["venue"], v["grade"], v["day_label"], len(races)))
            else:
                print("  %s %s %s: 出走表はまだ公開されていません" %
                      (v["venue"], v["grade"], v["day_label"]))
            # 出場選手の統計を一括収集（②出場選手の情報）
            # 開催によっては選手一覧ページが無い場合があるため、失敗しても続行
            try:
                html2 = fetcher.post_form("/pc/racelist",
                                          {"encp": v["enc"], "disp": "PJ0302"})
                riders = parse_sensyu_list(html2)
            except RuntimeError:
                riders = []
                print("    出場選手一覧は取得できませんでした（出走表のみ）")
            for rider in riders:
                merge_rider(d, rider)
            if riders:
                print("    出場選手 %d人の情報を収集" % len(riders))
            save_data_current(d)
            if limit_races and total_races >= limit_races:
                break
        if limit_races and total_races >= limit_races:
            break
    if with_results:
        collect_results(fetcher, d, limit_venues=limit_venues)


def collect_results(fetcher, d, limit_venues=None):
    yesterday = datetime.now().date() - timedelta(days=1)
    kday = yesterday.strftime("%Y%m%d")
    date_s = yesterday.strftime("%Y-%m-%d")
    venues = fetch_venues(fetcher, kday)
    print("%s 結果: %d場" % (date_s, len(venues)))
    if limit_venues:
        venues = venues[:limit_venues]
    for v in venues:
        html = fetcher.post_form("/pc/racelist",
                                 {"encp": v["enc"], "disp": "PJ0306"})
        results = parse_result_list(html, date_s, v)
        if results:
            d["results"] = merge_races(d["results"], results)
            print("  %s: %dレースの結果" % (v["venue"], len(results)))
        save_data_current(d)


def search_rider(fetcher, sei, mei=""):
    q = urllib.parse.urlencode({
        "dppg": 1, "nameSeiKana": "", "nameMeiKana": "",
        "nameSei": sei, "nameMei": mei, "snum": "", "hukenCD": "",
        "sotugyouki": "", "kuniCD": "", "seibetuCD": "", "kyuhanCD": "",
        "tikuCD": "", "age": "", "bHomebankCD": "", "homekyogiCD": "",
        "kyakusituCD": "", "ckbn": "", "stgt": 1})
    html = fetcher.get(BASE + "/sp/racersearchresult?" + q)
    return parse_search(html)


def collect_profile(fetcher, d, snum):
    html = fetcher.get("%s/pc/racerprofile?snum=%s" % (BASE, snum))
    rider = parse_profile(html, snum)
    if not rider.get("name"):
        print("  ! 解析できませんでした: %s" % snum)
        return None
    merge_rider(d, rider)
    print("  収集: %s（%s・%s・脚質%s）" %
          (rider["name"], rider.get("class_name", ""),
           rider.get("pref", ""), rider.get("kyaku", "")))
    return rider


def collect_by_name(fetcher, d, name):
    parts = name.replace("　", " ").split()
    if len(parts) >= 2:
        results = search_rider(fetcher, parts[0], parts[1])
    else:
        results = search_rider(fetcher, parts[0])
        if not results:
            results = search_rider(fetcher, "", parts[0])
    if not results:
        print("  ! 見つかりません: %s（姓 名 のように空白で区切ると確実です）" % name)
        return
    target_name = clean_name(name)
    exact = [r for r in results if r["name"] == target_name]
    targets = exact if exact else results[:1]
    if not exact and len(results) > 1:
        print("  （完全一致なし。候補%d人から %s を収集）" %
              (len(results), targets[0]["name"]))
    for t in targets:
        collect_profile(fetcher, d, t["id"])


def missing_profiles(d):
    out = {}
    for race in d.get("upcoming", []):
        for e in race.get("entries", []):
            rider = d["riders"].get(e["id"])
            if not rider or not rider.get("profile"):
                out[e["id"]] = e
    return list(out.values())


def main():
    global DATA_PATH
    ap = argparse.ArgumentParser(
        description="予想職人 〜競輪予想〜 データ収集（KEIRIN.JP無料公開ページから取得）")
    ap.add_argument("names", nargs="*",
                    help="収集する選手（登録番号6桁、または「姓 名」）")
    ap.add_argument("--list", help="選手リストファイル（1行1人）")
    ap.add_argument("--data", default="yosou-keirin-data.json",
                    help="データJSON（既定 yosou-keirin-data.json）")
    ap.add_argument("--interval", type=float, default=3.0,
                    help="取得間隔 秒（既定3、最小1）")
    ap.add_argument("--days", type=int, default=2,
                    help="何日先まで開催を収集するか（既定2＝今日と明日）")
    ap.add_argument("--upcoming", action="store_true",
                    help="今後のレース（出走表＋出場選手情報）を収集")
    ap.add_argument("--results", action="store_true",
                    help="直近レース結果も収集（--upcomingと併用）")
    ap.add_argument("--limit-venues", type=int, default=None,
                    help="収集する競輪場数の上限（1日あたり）")
    ap.add_argument("--limit-races", type=int, default=None,
                    help="収集するレース数の上限")
    ap.add_argument("--missing", action="store_true",
                    help="出走表にある詳細未収集選手のプロフィールを追加収集")
    ap.add_argument("--update-all", action="store_true",
                    help="最新情報＋今後のレース＋出場選手情報をまとめて更新")
    args = ap.parse_args()

    if args.interval < 1:
        print("取得間隔は1秒以上にしてください（サイト負荷配慮）。")
        return 2
    DATA_PATH = args.data
    fetcher = Fetcher(args.interval)
    d = load_data(args.data)
    names = list(args.names)
    if args.list:
        with open(args.list, encoding="utf-8") as f:
            names += [ln.strip() for ln in f
                      if ln.strip() and not ln.startswith("#")]
    try:
        if args.update_all:
            args.upcoming = True
            args.results = True
        if args.upcoming:
            collect_upcoming(fetcher, d, days=max(1, args.days),
                             limit_venues=args.limit_venues,
                             limit_races=args.limit_races,
                             with_results=args.results)
            save_data(args.data, d)
        for name in names:
            if re.fullmatch(r"\d{6}", name):
                print("プロフィール収集: %s" % name)
                collect_profile(fetcher, d, name)
            else:
                print("検索: %s" % name)
                collect_by_name(fetcher, d, name)
            save_data(args.data, d)
        if args.missing:
            miss = missing_profiles(d)
            print("詳細未収集の出場選手: %d人" % len(miss))
            for e in miss:
                collect_profile(fetcher, d, e["id"])
                save_data(args.data, d)
    except KeyboardInterrupt:
        print("\n中断しました。収集済み分は保存されています。"
              "再実行で続きから収集できます。")
        save_data(args.data, d)
        return 130
    save_data(args.data, d)
    print("完了: 選手%d人 / 今後のレース%d件 / 結果%d件 "
          "（リクエスト%d回）→ %s" %
          (len(d["riders"]), len(d["upcoming"]), len(d["results"]),
           fetcher.count, args.data))
    return 0


if __name__ == "__main__":
    sys.exit(main())
