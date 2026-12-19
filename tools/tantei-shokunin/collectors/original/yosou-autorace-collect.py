#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
予想職人 〜オートレース予想〜 データ収集スクリプト (yosou-autorace-collect.py)
=====================================================
オートレース公式サイト AUTORACE.JP（autorace.jp）で無料公開されている
開催情報・出走表・選手プロフィール・過去成績を取得し、予想HTML
（yosou-autorace.html）が読めるJSONファイルに蓄積します。
Python標準ライブラリのみで動作します（pip不要・完全無料）。
Windows版ZIPには公式の埋め込み用Pythonが同梱されているため、Pythonを
インストールしていなくても更新ランチャーから実行できます。

使い方の例:
  python3 yosou-autorace-collect.py --update-all   # ワンクリック更新（最新+今後+出場選手）
  python3 yosou-autorace-collect.py --upcoming --results
  python3 yosou-autorace-collect.py --missing      # 出走表にある未収集選手だけ追加収集
  python3 yosou-autorace-collect.py 2529           # 選手コードで収集
  python3 yosou-autorace-collect.py モリカツユキ    # カナ名で検索して収集

注意（必ずお読みください）:
  - 取得間隔はデフォルト3秒です。短くしすぎるとサイトに負荷がかかります。
    間隔は1秒未満にはできません。
  - 収集するのは「レースに関係する選手」だけです。全選手は集めません。
  - 取得したデータは個人利用の範囲で使ってください。再配布・商用利用は
    公式サイトの利用条件を確認してください。
  - サイトの構造が変わると取得できなくなる場合があります。
  - 出走表は公式サイトに掲載された範囲のみ取得できます。検証時点では
    当日分が掲載され、翌日分は未掲載でした（開催日程自体は先まで取得可）。
"""
import argparse, http.cookiejar, json, os, re, sys, time
import urllib.parse, urllib.request
from datetime import date, datetime, timedelta

BASE = "https://autorace.jp"
UA = {"User-Agent": "Mozilla/5.0 (compatible; YosouShokunin/1.0; personal use)",
      "X-Requested-With": "XMLHttpRequest"}
VERSION = "Ver.20261208-01"
PLACE_NAMES = {1: "船橋", 2: "川口", 3: "伊勢崎", 4: "浜松", 5: "飯塚", 6: "山陽", 12: "川口"}
SITUATIONS = {0: "良走路", 1: "湿走路", 2: "斑走路", 3: "風走路", 4: "油走路", 5: "荒走路"}

# ---------------------------------------------------------------- fetcher
class Fetcher:
    """公式サイトの公開API（画面表示用JSON）を間隔を空けて取得する。"""
    def __init__(self, interval=3.0):
        self.interval = max(1.0, float(interval))
        self.last = 0.0
        self.count = 0
        self.cj = http.cookiejar.CookieJar()
        self.opener = urllib.request.build_opener(
            urllib.request.HTTPCookieProcessor(self.cj))
        self.token = None

    def _wait(self):
        dt = time.time() - self.last
        if self.last and dt < self.interval:
            time.sleep(self.interval - dt)

    def _token(self):
        for c in self.cj:
            if c.name == "XSRF-TOKEN":
                return urllib.parse.unquote(c.value)
        return self.token

    def call(self, path, params=None):
        """GET（paramsなし）またはPOST JSON。失敗（Failure）はNoneを返す。"""
        self._wait()
        headers = dict(UA)
        data = None
        if params is not None:
            headers["Content-Type"] = "application/json"
            if self._token():
                headers["X-XSRF-TOKEN"] = self._token()
            data = json.dumps(params).encode("utf-8")
        req = urllib.request.Request(BASE + path, data=data, headers=headers)
        last_err = None
        for attempt in range(3):
            try:
                with self.opener.open(req, timeout=30) as r:
                    raw = r.read()
                self.last = time.time(); self.count += 1
                d = json.loads(raw.decode("utf-8", "replace"))
                if d.get("result") == "Failure":
                    return None
                return d.get("body")
            except Exception as e:  # noqa
                last_err = e
                self.last = time.time()
                if attempt < 2:
                    time.sleep(self.interval * (attempt + 1))
        raise RuntimeError(f"取得失敗 {path}: {last_err}")

    def ensure_session(self):
        """最初に開催情報を取得し、セッション（トークン）も得る。"""
        return self.call("/race_info/XML/Hold/Today")

# ---------------------------------------------------------------- helpers
def clean(s):
    return re.sub(r"\s+", " ", str(s or "")).replace("　", " ").strip()

def to_float(s):
    try:
        return float(str(s))
    except Exception:
        return None

def to_int(s):
    try:
        return int(float(str(s)))
    except Exception:
        return None

def situation_name(code):
    return SITUATIONS.get(to_int(code), "")

def norm_past(rows):
    out = []
    for r in rows or []:
        out.append({
            "date": r.get("raceDate", ""), "venue": clean(r.get("placeName")),
            "place_code": r.get("placeCode"), "race_no": r.get("raceNo"),
            "order": to_int(r.get("order")), "race_time": to_float(r.get("raceTime")),
            "trial_time": to_float(r.get("trialTime") or r.get("traialTime")),
            "st": to_float(r.get("stTime") or r.get("st")),
            "situation": situation_name(r.get("situationCode")),
            "accident": clean(r.get("accidentName") or r.get("materializedName")),
        })
    return out

# ---------------------------------------------------------------- data store
def load_data(path):
    if os.path.exists(path):
        with open(path, encoding="utf-8") as f:
            d = json.load(f)
    else:
        d = {}
    d.setdefault("format", "autorace-yoso-data/1")
    d.setdefault("players", {})    # playerCode -> player
    d.setdefault("upcoming", [])   # race dicts with entries
    d.setdefault("results", [])    # recent race results
    d.setdefault("holds", [])      # 開催日程（今日・明日・次の開催）
    return d

def save_data(path, d):
    d["saved"] = datetime.now().strftime("%Y-%m-%d")
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=1)
    os.replace(tmp, path)

def merge_races(existing, new_races):
    by_key = {(r.get("date"), r.get("place_code"), r.get("race_no")): r for r in existing}
    for r in new_races:
        by_key[(r.get("date"), r.get("place_code"), r.get("race_no"))] = r
    return sorted(by_key.values(),
                  key=lambda r: (r.get("date", ""), r.get("place_code") or 0, r.get("race_no") or 0))

# ---------------------------------------------------------------- players
def upsert_player_from_program(d, p, body):
    code = str(p.get("playerCode"))
    pl = d["players"].get(code, {"code": code})
    pl.update({
        "name": clean(p.get("playerName")), "home": clean(p.get("placeName")),
        "home_code": p.get("placeCode"), "graduation": clean(p.get("graduationCode")),
        "age": p.get("age"), "bike_class": p.get("bikeClass"),
        "bike_name": clean(p.get("bikeName")), "rank": clean(p.get("rank")),
        "rate2": to_float(p.get("rate2")), "rate3": to_float(p.get("rate3")),
        "race_dev": clean(p.get("raceDev")),
    })
    latest10 = norm_past((body.get("latest10List") or {}).get(code))
    if latest10:
        seen = {(r["date"], r["venue"], r["race_no"]) for r in latest10}
        for r in pl.get("past", []):
            if (r["date"], r["venue"], r["race_no"]) not in seen:
                latest10.append(r)
        pl["past"] = sorted(latest10, key=lambda r: r["date"], reverse=True)[:30]
    for src, dst in [("latest90List", "latest90"), ("latest180List", "latest180"),
                     ("winList", "win")]:
        v = (body.get(src) or {}).get(code)
        if v:
            pl[dst] = v
    for src, dst in [("latest5GoodTrackList", "good5"), ("latest5WetTrackList", "wet5"),
                     ("latest5SpotsTrackList", "spots5")]:
        v = (body.get(src) or {}).get(code)
        if v:
            pl[dst] = {"ave_order": v.get("aveOrder"), "rate2": v.get("rate2"),
                       "races": norm_past(v.get("raceList"))}
    pl["updated"] = datetime.now().strftime("%Y-%m-%d")
    d["players"][code] = pl
    return pl

def collect_profile(fetcher, d, code):
    body = fetcher.call("/race_info/Profile", {"playerCode": str(code)})
    if not body:
        print(f"  ! プロフィール取得不可: {code}")
        return None
    prof = body.get("profile") or {}
    pl = d["players"].get(str(code), {"code": str(code)})
    pl.update({
        "name": clean(prof.get("playerName")) or pl.get("name", ""),
        "name_kana": clean(prof.get("playerNameKana")),
        "name_en": clean(prof.get("playerNameEn")),
        "hometown": clean(prof.get("hometown")), "age": prof.get("age"),
        "birthday": prof.get("birthday", ""), "regist_date": prof.get("registDate", ""),
        "regist_no": prof.get("registNo"), "graduation": clean(prof.get("graduationCode")),
        "home": clean(prof.get("placeName")), "home_code": prof.get("placeCode"),
        "motorcycles": prof.get("motorcycleList") or [],
        "height": to_float(prof.get("height")), "weight": to_float(prof.get("weight")),
        "blood": clean(prof.get("blood")), "constellation": clean(prof.get("constellation")),
        "hobby": prof.get("hobbyList") or [],
        "rank": clean(prof.get("currentRank")) or pl.get("rank", ""),
        "last_rank": clean(prof.get("lastRank")), "point": to_float(prof.get("point")),
        "total": body.get("totalResult") or pl.get("total"),
        "characteristics": body.get("characteristics") or {},
        "titles": body.get("winTitleList") or [],
        "schedule": body.get("attendScheduleList") or [],
        "profile_latest90": body.get("latest90Result"),
        "profile_latest180": body.get("latest180Result"),
        "profile_updated": datetime.now().strftime("%Y-%m-%d"),
        "updated": datetime.now().strftime("%Y-%m-%d"),
    })
    d["players"][str(code)] = pl
    print(f"  収集: {pl['name']}（{pl.get('home','')} {pl.get('graduation','')}期 {pl.get('rank','')}）")
    return pl

def collect_past(fetcher, d, code, days=180):
    """個人成績検索（直近days日、1ページ分）で過去成績を補う。"""
    today = date.today()
    body = fetcher.call("/race_info/SearchPlayerResult", {
        "playerCode": str(code),
        "startDate": (today - timedelta(days=days)).isoformat(),
        "endDate": today.isoformat(),
        "placeCodeList": ["2", "3", "4", "5", "6"],
        "gradeList": [], "handicapList": [], "raceClassList": [],
        "bikeClassList": [], "orderList": [], "holdTypeList": [],
        "openraceList": [], "situationList": [], "carNoList": [], "page": 1})
    if not body:
        return
    rows = []
    for r in body.get("resultList") or []:
        rows.append({
            "date": r.get("raceDate", ""), "venue": clean(r.get("placeName")),
            "place_code": r.get("placeCode"), "race_no": r.get("raceNo"),
            "grade": clean(r.get("gradeName")), "race_type": clean(r.get("raceType")),
            "order": to_int(r.get("order")), "race_time": to_float(r.get("raceTime")),
            "trial_time": to_float(r.get("traialTime")), "st": to_float(r.get("st")),
            "situation": "", "accident": clean(r.get("accidentName") or r.get("materializedName")),
        })
    pl = d["players"].setdefault(str(code), {"code": str(code)})
    seen = {(r["date"], r["venue"], r["race_no"]) for r in rows}
    for r in pl.get("past", []):
        if (r["date"], r["venue"], r["race_no"]) not in seen:
            rows.append(r)
    pl["past"] = sorted(rows, key=lambda r: r["date"], reverse=True)[:40]

def search_player(fetcher, kana):
    body = fetcher.call("/race_info/SearchPlayer/Name", {
        "placeCode": "", "titleCode": "", "vCount": "", "playerName": kana,
        "minAge": "", "maxAge": "", "genderCode": ""})
    out = []
    for group in body or []:
        for p in group.get("playerList") or []:
            out.append({"code": str(p.get("playerCode")), "name": clean(p.get("playerName"))})
    return out

# ---------------------------------------------------------------- races
def collect_race(fetcher, d, hold, race_date, race_no):
    """1レース分の出走表を取得。未掲載ならNone。"""
    info = fetcher.call("/race_info/OtherRaceInfo", {
        "placeCode": hold["placeCode"], "raceDate": race_date, "raceNo": race_no})
    if not info:
        return None, None
    body = fetcher.call("/race_info/Program", {
        "placeCode": hold["placeCode"], "raceDate": race_date, "raceNo": race_no})
    if not body:
        return None, info
    entries = []
    for p in body.get("playerList") or []:
        upsert_player_from_program(d, p, body)
        entries.append({
            "car_no": p.get("carNo"), "player_code": str(p.get("playerCode")),
            "name": clean(p.get("playerName")), "bike_name": clean(p.get("bikeName")),
            "home": clean(p.get("placeName")), "graduation": clean(p.get("graduationCode")),
            "age": p.get("age"), "bike_class": p.get("bikeClass"),
            "rank": clean(p.get("rank")), "handicap": p.get("handicap"),
            "trial_time": to_float(p.get("trialRunTime")),
            "trial_retry": bool(p.get("trialRetryCode")),
            "absent": bool(p.get("absent")), "race_dev": clean(p.get("raceDev")),
            "rate2": to_float(p.get("rate2")), "rate3": to_float(p.get("rate3")),
        })
    race = {
        "date": race_date, "venue": clean(info.get("placeName") or hold.get("placeName")),
        "venue_key": info.get("placeKey") or hold.get("placeKey"),
        "place_code": hold["placeCode"], "race_no": race_no,
        "name": clean(info.get("raceName")), "title": clean(hold.get("titleCsv1") or hold.get("title")),
        "grade": clean(info.get("gradeName")), "distance": info.get("distance"),
        "time": clean(info.get("raceStartTime")), "weather": clean(info.get("weather")),
        "situation": situation_name(info.get("situationCode")),
        "temp": to_float(info.get("temp")), "entries": entries,
        "updated": datetime.now().strftime("%Y-%m-%d"),
    }
    return race, info

def collect_result(fetcher, hold, race_date, race_no):
    body = fetcher.call("/race_info/RaceResult", {
        "placeCode": hold["placeCode"], "raceDate": race_date, "raceNo": race_no})
    if not body:
        return None
    rows = []
    for r in body.get("raceResult") or []:
        if not isinstance(r, dict):
            continue
        rows.append({
            "order": to_int(r.get("order")), "car_no": r.get("carNo"),
            "player_code": str(r.get("playerCode") or ""),
            "name": clean(r.get("playerName")), "handicap": r.get("handicap"),
            "trial_time": to_float(r.get("trialTime") or r.get("traialTime")),
            "race_time": to_float(r.get("raceTime")), "st": to_float(r.get("stTime") or r.get("st")),
        })
    rows = [r for r in rows if r["name"]]
    if not rows:
        return None
    return {"date": race_date, "venue": clean(hold.get("placeName")),
            "place_code": hold["placeCode"], "race_no": race_no,
            "title": clean(hold.get("titleCsv1") or hold.get("title")),
            "results": sorted(rows, key=lambda x: x["order"] or 99),
            "updated": datetime.now().strftime("%Y-%m-%d")}

def collect_upcoming(fetcher, d, hold_body, limit_races=None, with_results=False):
    today_s = (hold_body.get("date") or "")[:10] or date.today().isoformat()
    holds = []
    for key in ("today", "tomorrow", "next"):
        for h in hold_body.get(key) or []:
            holds.append({"when": key, "place_code": h.get("placeCode"),
                          "venue": clean(h.get("placeName")), "venue_key": h.get("placeKey"),
                          "grade": clean(h.get("gradeName")),
                          "period_start": h.get("periodStartDate"),
                          "period_end": h.get("periodEndDate"),
                          "title": clean(h.get("titleCsv1") or h.get("title")),
                          "nighter": clean(h.get("nighterName"))})
    d["holds"] = holds
    print(f"開催日程: 今日{len(hold_body.get('today') or [])}場 / "
          f"明日{len(hold_body.get('tomorrow') or [])}場 / 次{len(hold_body.get('next') or [])}開催")

    races, results, count = [], [], 0
    # 当日分（掲載済み）と、翌日分（掲載されていれば）を収集する
    targets = [("today", today_s)]
    tomorrow_s = (date.fromisoformat(today_s) + timedelta(days=1)).isoformat()
    targets.append(("tomorrow", tomorrow_s))
    for key, race_date in targets:
        for hold in hold_body.get(key) or []:
            if limit_races and count >= limit_races:
                break
            race_no = 1
            final_no = None
            while True:
                if limit_races and count >= limit_races:
                    break
                if final_no and race_no > final_no:
                    break
                race, info = collect_race(fetcher, d, hold, race_date, race_no)
                if info:
                    final_no = info.get("finalRaceNo") or final_no
                if not race:
                    if race_no == 1:
                        print(f"  {race_date} {clean(hold.get('placeName'))}: 出走表は未掲載")
                    break
                races.append(race); count += 1
                print(f"  出走表: {race_date} {race['venue']}{race_no}R {race['name']}"
                      f"（{len(race['entries'])}車）")
                race_no += 1
                if final_no and race_no > final_no:
                    break
                if race_no > 12:
                    break
    if races:
        d["upcoming"] = merge_races(d["upcoming"], races)

    if with_results:
        # 当日の確定済みレース＋前日開催の最終レースを直近結果として取り込む
        done = []
        for hold in hold_body.get("today") or []:
            for race_no in range(1, (hold.get("resultRaceNo") or 0) + 1):
                done.append((hold, today_s, race_no))
        yesterday_s = (date.fromisoformat(today_s) - timedelta(days=1)).isoformat()
        for hold in hold_body.get("yesterday") or []:
            info = fetcher.call("/race_info/OtherRaceInfo", {
                "placeCode": hold["placeCode"], "raceDate": yesterday_s, "raceNo": 1})
            if info and info.get("finalRaceNo"):
                done.append((hold, yesterday_s, info["finalRaceNo"]))
        for hold, race_date, race_no in done:
            res = collect_result(fetcher, hold, race_date, race_no)
            if res:
                results.append(res)
                top = res["results"][0] if res["results"] else {}
                print(f"  結果: {race_date} {res['venue']}{race_no}R 1着 {top.get('name','')}")
        if results:
            d["results"] = merge_races(d["results"], results)
    return races

def missing_players(d):
    out = {}
    for race in d.get("upcoming", []):
        for e in race.get("entries", []):
            pl = d["players"].get(e["player_code"])
            if not pl or not pl.get("profile_updated"):
                out[e["player_code"]] = e
    return list(out.values())

# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser(description="予想職人 〜オートレース予想〜 データ収集（AUTORACE.JP無料公開ページから取得）")
    ap.add_argument("names", nargs="*", help="収集する選手コード、またはカナ名")
    ap.add_argument("--list", help="選手リストファイル（1行1名、コードまたはカナ名）")
    ap.add_argument("--data", default="yosou-autorace-data.json", help="データJSON（既定 yosou-autorace-data.json）")
    ap.add_argument("--interval", type=float, default=3.0, help="取得間隔 秒（既定3、最小1）")
    ap.add_argument("--upcoming", action="store_true", help="今後のレース（出走表）を収集")
    ap.add_argument("--results", action="store_true", help="直近レース結果も収集（--upcomingと併用）")
    ap.add_argument("--limit-races", type=int, default=None, help="収集するレース数の上限")
    ap.add_argument("--limit-players", type=int, default=None, help="プロフィール収集人数の上限")
    ap.add_argument("--missing", action="store_true", help="出走表にある未収集選手を追加収集")
    ap.add_argument("--update-all", action="store_true", help="最新情報＋今後のレース＋出場選手をまとめて更新")
    args = ap.parse_args()

    if args.interval < 1:
        print("取得間隔は1秒以上にしてください（サイト負荷配慮）。")
        return 2
    fetcher = Fetcher(args.interval)
    d = load_data(args.data)
    names = list(args.names)
    if args.list:
        with open(args.list, encoding="utf-8") as f:
            names += [ln.strip() for ln in f if ln.strip() and not ln.startswith("#")]
    try:
        hold_body = fetcher.ensure_session()
        if hold_body is None:
            print("開催情報を取得できませんでした。時間をおいて再実行してください。")
            return 1
        if args.update_all:
            args.upcoming = True; args.results = True; args.missing = True
        if args.upcoming:
            collect_upcoming(fetcher, d, hold_body, args.limit_races, args.results)
            save_data(args.data, d)
        for name in names:
            if re.fullmatch(r"\d+", name):
                collect_profile(fetcher, d, name)
                collect_past(fetcher, d, name)
            else:
                hits = search_player(fetcher, name)
                if not hits:
                    print(f"  ! 見つかりません: {name}（カナ名で指定してください）")
                    continue
                for hit in hits[:3]:
                    collect_profile(fetcher, d, hit["code"])
                    collect_past(fetcher, d, hit["code"])
            save_data(args.data, d)  # 途中中断してもここまで残る
        if args.missing:
            miss = missing_players(d)
            print(f"未収集選手: {len(miss)}名")
            if args.limit_players:
                miss = miss[:args.limit_players]
            for e in miss:
                collect_profile(fetcher, d, e["player_code"])
                save_data(args.data, d)
    except KeyboardInterrupt:
        print("\n中断しました。収集済み分は保存されています。再実行で続きから収集できます。")
        save_data(args.data, d)
        return 130
    save_data(args.data, d)
    print(f"完了: 選手{len(d['players'])}名 / 今後のレース{len(d['upcoming'])}件 / "
          f"結果{len(d['results'])}件（リクエスト{fetcher.count}回）→ {args.data}")
    return 0

if __name__ == "__main__":
    sys.exit(main())
