#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
予想職人 〜競馬予想〜 データ収集スクリプト (yosou-shokunin-collect.py)
=====================================================
JRA公式サイト（www.jra.go.jp）で無料公開されている競走馬情報・出馬表・
レース結果を取得し、予想HTML（yosou-shokunin.html）が読めるCSVファイル群に
蓄積します。Python標準ライブラリのみで動作します（pip不要・完全無料）。
Windows版ZIPには公式の埋め込み用Pythonが同梱されているため、Pythonを
インストールしていなくても更新ランチャーから実行できます。

使い方の例:
  python3 yosou-shokunin-collect.py ドウデュース イクイノックス
  python3 yosou-shokunin-collect.py --list horses.txt --interval 3
  python3 yosou-shokunin-collect.py --upcoming --results
  python3 yosou-shokunin-collect.py --update-all        # ワンクリック更新（最新+今後+未収集馬）
  python3 yosou-shokunin-collect.py --missing           # データ内の未収集馬だけ追加収集
  python3 yosou-shokunin-collect.py --past-weeks 4      # 過去4週分のレース結果＋未収集馬を収集
  python3 yosou-shokunin-collect.py --past-weeks 4 --past-results-only  # 結果だけ（馬は集めない）
  python3 yosou-shokunin-collect.py --past-month 2025-12  # 2025年12月のレース結果＋未収集馬を収集
  python3 yosou-shokunin-collect.py --past-month 2025-10:2025-12  # 年月範囲（2025年10〜12月）
  python3 yosou-shokunin-collect.py --past-month 2025-12 --past-results-only  # 結果だけ（速い）

データ形式（Ver.20261208-15〜、keiba-yoso-data/3）:
  データはCSVフォルダ方式です。--data で指定したフォルダ（既定
  yosou-shokunin-data）の中に、テーブルごとのCSVを保存します
  （meta.csv／horses.csv／horse_races.csv／results.csv／
  result_entries.csv／upcoming.csv／upcoming_entries.csv／
  jockeys.csv／sunspots.csv）。文字コードはUTF-8（BOM付き）で、
  Excelでそのまま開いて確認・編集できます。
  結果詳細から着差・コーナー通過順位・推定上り（上がり3F）・馬体重（増減）も
  保存します。払戻金は Ver.20261208-14 から収集しません（読み取りエラーが
  多発して収集が大幅に遅くなるため廃止しました）。
  旧形式のJSONデータ（keiba-yoso-data/2）を --data に指定した場合は
  読み込みだけ行い、保存はCSVフォルダ方式になります（移行用）。

天気（Ver.20261208-14〜）:
  無料の天気API（Open-Meteo、APIキー不要）で、競馬場所在地の天気も
  あわせて取得します。過去のレースには実績天気（アーカイブAPI）、
  今後のレースには予報を付け、今後のレースは直前7日間（当日含む）の
  降水量合計から馬場状態（良／稍重／重／不良）を推定して保存します。
  天気が取得できない場合は、そのレースだけ天気なしで処理を続けます
  （収集全体は止めません）。天気取得を止める場合は --no-weather を指定。

太陽活動・騎手マスター（Ver.20261208-15〜）:
  レース日の黒点数を、ベルギー王立天文台SILSOの無料公開データ
  （日次黒点数）から取得して sunspots.csv に保存します。予想HTMLの
  「太陽活動」要素（占い枠）で使います。取得に失敗した場合は、その要素が
  無効になるだけで収集全体は止めません（--no-sunspot で無効化も可能）。
  騎手マスター jockeys.csv には、データ内に登場する騎手名が自動で
  そろいます。列は name と birth の
  2列だけです。生年月日（birth列）は、予想HTMLの「騎手バイオリズム」
  要素（占い枠）で使う任意項目です。分かる騎手だけ、CSVをExcel等で
  開いて YYYY-MM-DD 形式で入力してください（空欄の騎手はその要素だけ
  無効になり、エラーにはなりません）。

注意（必ずお読みください）:
  - 取得間隔はデフォルト3秒です。短くしすぎるとサイトに負荷がかかります。
    間隔は1秒未満にはできません。
  - 取得したデータは個人利用の範囲で使ってください。再配布・商用利用は
    JRAの利用条件を確認してください。
  - サイトの構造が変わると取得できなくなる場合があります。
  - 公式の有料データサービス（JRA-VAN等）とは異なり、取得できるのは
    無料公開ページの範囲のみで、更新タイミングもサイト側に依存します。
"""
import argparse, csv, json, os, re, sys, time, urllib.request, urllib.parse
from datetime import datetime, date, timedelta

BASE = "https://www.jra.go.jp"
UA = {"User-Agent": "Mozilla/5.0 (compatible; YosouShokunin/1.0; personal use)"}
VERSION = "Ver.20261210-02"

# ---------------------------------------------------------------- fetcher
class Fetcher:
    def __init__(self, interval=3.0):
        self.interval = max(1.0, float(interval))
        self.last = 0.0
        self.count = 0
    def _wait(self):
        dt = time.time() - self.last
        if self.last and dt < self.interval:
            time.sleep(self.interval - dt)
    def post(self, path, cname):
        self._wait()
        data = urllib.parse.urlencode({"cname": cname}, encoding="shift_jis").encode()
        req = urllib.request.Request(BASE + path, data=data, headers=UA)
        last_err = None
        for attempt in range(3):
            try:
                with urllib.request.urlopen(req, timeout=30) as r:
                    raw = r.read()
                self.last = time.time(); self.count += 1
                return raw.decode("shift_jis", errors="replace")
            except Exception as e:  # noqa
                last_err = e; time.sleep(self.interval * (attempt + 1))
        raise RuntimeError(f"取得失敗 {path} {cname}: {last_err}")
    def post_params(self, path, params):
        """cname以外のフォーム項目（開催年月など）も含めてPOSTする"""
        self._wait()
        data = urllib.parse.urlencode(params, encoding="shift_jis").encode()
        req = urllib.request.Request(BASE + path, data=data, headers=UA)
        last_err = None
        for attempt in range(3):
            try:
                with urllib.request.urlopen(req, timeout=30) as r:
                    raw = r.read()
                self.last = time.time(); self.count += 1
                return raw.decode("shift_jis", errors="replace")
            except Exception as e:  # noqa
                last_err = e; time.sleep(self.interval * (attempt + 1))
        raise RuntimeError(f"取得失敗 {path} {params}: {last_err}")
    def get(self, url):
        self._wait()
        req = urllib.request.Request(url, headers=UA)
        with urllib.request.urlopen(req, timeout=30) as r:
            raw = r.read()
        self.last = time.time(); self.count += 1
        return raw.decode("shift_jis", errors="replace")

def strip_tags(s):
    s = re.sub(r"<[^>]+>", " ", s or "")
    s = s.replace("&nbsp;", " ").replace("&amp;", "&")
    return re.sub(r"\s+", " ", s).strip()

def clean_name(s):
    """馬名先頭の印（(外)など）と空白を取り除く"""
    s = strip_tags(s).replace(" ", "")
    return re.sub(r"^[\(（][^)）]*[\)）]", "", s)

def to_int(s):
    try: return int(re.sub(r"[^0-9-]", "", str(s)))
    except Exception: return None

def to_float(s):
    try: return float(re.sub(r"[^0-9.\-]", "", str(s)))
    except Exception: return None

def _zen_to_han(s):
    return str(s or "").translate(str.maketrans("０１２３４５６７８９／．", "0123456789/."))

def parse_margin(s):
    """着差表記 -> 馬身換算の概数（ハナ/アタマ/クビ/分数/大差など）"""
    t = _zen_to_han(strip_tags(s)).strip()
    if not t:
        return None
    if t in ("同着",):
        return 0.0
    if t in ("ハナ", "アタマ"):
        return 0.05
    if t == "クビ":
        return 0.1
    if t == "大差":
        return 10.0
    m = re.fullmatch(r"(\d+)\s+(\d+)/(\d+)", t)
    if m:
        return int(m.group(1)) + int(m.group(2)) / int(m.group(3))
    m = re.fullmatch(r"(\d+)/(\d+)", t)
    if m:
        return int(m.group(1)) / int(m.group(2))
    return to_float(t)

def parse_passing(cell_html, field=None):
    """コーナー通過順位セル -> [順位,...]。
    HTML内で順位ごとにタグが分かれている場合はそれを使い、
    連結された数字だけの場合は頭数を上限に貪欲分割する（曖昧な場合は近似）。"""
    chunks = [strip_tags(x) for x in re.findall(r">\s*(\d+)\s*<", cell_html or "")]
    chunks = [c for c in chunks if c]
    if len(chunks) >= 2:
        return [int(c) for c in chunks]
    t = re.sub(r"[^0-9]", "", strip_tags(cell_html))
    if not t:
        return []
    maxv = field if field and field > 0 else 18
    if maxv <= 9:
        return [int(c) for c in t]
    out, i = [], 0
    while i < len(t):
        two = int(t[i:i+2]) if i + 1 < len(t) else None
        # 残りが1桁で終わる形を避けるため、2桁が頭数以内なら優先する
        if two is not None and 10 <= two <= maxv and not (len(t) - i == 3 and int(t[i]) <= maxv and int(t[i+1:]) > maxv):
            out.append(two); i += 2
        else:
            out.append(int(t[i])); i += 1
    return out

def parse_horse_weight(s):
    """'468(-4)' / '418(初出走)' -> (馬体重, 増減 or None)"""
    t = _zen_to_han(strip_tags(s))
    m = re.search(r"(\d{3})\s*\(\s*([+-]?\d+|初出走|前計不)?\s*\)", t)
    if m:
        diff = to_int(m.group(2)) if m.group(2) and re.fullmatch(r"[+-]?\d+", m.group(2)) else None
        return to_int(m.group(1)), diff
    return to_int(t), None

# ---------------------------------------------------------------- parsers
def parse_search(html):
    """馬名検索結果 -> [{name,cname,id,sex_age,trainer}]"""
    out = []
    for m in re.finditer(r'href="/JRADB/accessU\.html\?CNAME=(pw01dud[01]0(\d{10})/[0-9A-Fa-f]+)"[^>]*>(.*?)</a>', html, re.S):
        cname, hid, name = m.group(1), m.group(2), strip_tags(m.group(3))
        tail = html[m.end():m.end()+600]
        age = re.search(r'class="age">([^<]+)<', tail)
        tr = re.search(r"accessC\.html',\s*'[^']+'\);\">([^<]+)</a>", tail)
        out.append({"name": name, "cname": cname, "id": hid,
                    "sex_age": strip_tags(age.group(1)) if age else "",
                    "trainer": strip_tags(tr.group(1)) if tr else ""})
    return out

def parse_horse(html, cname):
    """競走馬情報ページ -> horse dict"""
    h = {"cname": cname, "id": (re.search(r"pw01dud[01]0(\d{10})", cname) or [None, ""])[1]}
    # 馬名：見出しの形式が馬によって少し違う場合があるため、タグを除去して取り出す
    h["name"] = ""; h["name_en"] = ""
    m = re.search(r'競走馬情報</span>(.*?)</h1>', html, re.S)
    if m:
        chunk = m.group(1)
        en = re.search(r'<span class="name_en">(.*?)</span>', chunk, re.S)
        if en:
            h["name_en"] = strip_tags(en.group(1))
            chunk = chunk[:en.start()]
        h["name"] = clean_name(chunk)
    if not h["name"]:
        m = re.search(r'<span class="txt">(.*?)</span>\s*</span>\s*</h1>', html, re.S)
        if m:
            h["name"] = clean_name(re.sub(r'競走馬情報', '', m.group(1)))
    m = re.search(r"抹消年月日\s*([0-9]+年[0-9]+月[0-9]+日)", html)
    h["retired"] = m.group(1) if m else ""
    # profile dl pairs
    prof = {}
    for dm in re.finditer(r"<dt>([^<]+)</dt>\s*<dd>(.*?)</dd>", html, re.S):
        key = strip_tags(dm.group(1)); val_html = dm.group(2)
        if key not in prof:
            prof[key] = val_html
    def pv(key):
        return strip_tags(prof.get(key, ""))
    def plink(key):
        mm = re.search(r'CNAME=(pw01dud[01]0\d{10}/[0-9A-Fa-f]+)', prof.get(key, ""))
        return mm.group(1) if mm else ""
    h["sire"] = pv("父"); h["sire_cname"] = plink("父")
    dam = pv("母"); h["dam"] = re.sub(r"産駒$", "", dam)
    h["dam_sire"] = pv("母の父"); h["dam_dam"] = pv("母の母")
    h["sex"] = pv("性別"); h["age_label"] = pv("馬齢")
    h["birth"] = pv("生年月日"); h["color"] = pv("毛色")
    h["owner"] = pv("馬主名"); h["trainer"] = pv("調教師名")
    h["breeder"] = pv("生産牧場"); h["origin"] = pv("産地")
    h["name_meaning"] = pv("馬名意味")
    for key, field in [("総賞金", "prize_total"), ("収得賞金（平地）", "prize_flat")]:
        h[field] = to_int(pv(key))
    # races table
    races = []
    tbl = re.search(r'<caption class="h3">\s*<div class="inner">\s*<div class="main">出走レース</div>.*?</table>', html, re.S)
    if tbl:
        for rm in re.finditer(r"<tr\b[^>]*>(.*?)</tr>", tbl.group(0), re.S):
            cells = re.findall(r"<td[^>]*>(.*?)</td>", rm.group(1), re.S)
            if len(cells) < 14:
                continue
            c = [strip_tags(x) for x in cells]
            dm = re.match(r"(\d{4})年(\d{1,2})月(\d{1,2})日", c[0])
            dist = re.match(r"(芝|ダ|障)(\d+)", c[3])
            races.append({
                "date": f"{dm.group(1)}-{int(dm.group(2)):02d}-{int(dm.group(3)):02d}" if dm else c[0],
                "venue": c[1], "race": c[2],
                "surface": {"芝": "芝", "ダ": "ダート", "障": "障害"}.get(dist.group(1), c[3]) if dist else c[3],
                "distance": to_int(dist.group(2)) if dist else None,
                "condition": c[4], "field": to_int(c[5]), "popularity": to_int(c[6]),
                "place": to_int(c[7]), "jockey": c[8], "weight": to_float(c[9]),
                "horse_weight": parse_horse_weight(c[10])[0],
                "horse_weight_diff": parse_horse_weight(c[10])[1],
                "margin": None, "margin_lengths": None, "passing": [], "last3f": None,
                "time": c[11],
                "rating": to_float(c[12]), "winner": c[13],
            })
    h["races"] = races
    h["updated"] = datetime.now().strftime("%Y-%m-%d")
    return h

def parse_denma_list(html):
    """今週の出馬表トップ -> venue-days + grade races"""
    venues = []
    for m in re.finditer(r"doAction\('/JRADB/accessD\.html',\s*'(pw01drl[^']+)'\);\">(?:<i[^>]*></i>)*([^<]+)", html):
        label = strip_tags(m.group(2))
        if label and all(v["cname"] != m.group(1) for v in venues):
            venues.append({"label": label, "cname": m.group(1)})
    # dates from headings in order
    dates = re.findall(r'<h3 class="sub_header">(\d+)月(\d+)日', html)
    return venues, dates

def parse_venue_races(html):
    """開催ページ -> races list"""
    races = []
    cap = re.search(r"<h2>(\d{4})年(\d{1,2})月(\d{1,2})日(?:（[^）]*）)?\s*([^<]*?)</h2>", html)
    date_s = f"{cap.group(1)}-{int(cap.group(2)):02d}-{int(cap.group(3)):02d}" if cap else ""
    venue_label = strip_tags(cap.group(4)) if cap else ""
    venue = re.sub(r"^\d+回", "", venue_label); venue = re.sub(r"\d+日$", "", venue)
    for rm in re.finditer(r"<tr\b[^>]*>(.*?)</tr>", html, re.S):
        row = rm.group(1)
        link = re.search(r'href="/JRADB/access[DS]\.html\?CNAME=(pw01[ds]de[^"]+)"', row)
        if not link:
            link = re.search(r"doAction\('/JRADB/access[DS]\.html',\s*'(pw01[ds]de[^']+)'\)", row)
        if not link:
            continue
        name_m = re.search(r'class="race_name">\s*<div>\s*<div>\s*([^<]+)</div>', row)
        time_m = re.search(r'class="time">([^<]+)<', row)
        course_m = re.search(r'class="course">([^<]+)<', row)
        dist_m = re.search(r'class="dist">([\d,]+)<', row)
        num_m = re.search(r'class="num">(\d+)<', row)
        alt_m = re.search(r'alt="(\d+)レース"', row)
        cname_rno = re.search(r"de\d{4}\d{4}\d{2}\d{2}(\d{2})\d{8}/", link.group(1))
        races.append({
            "date": date_s, "venue": venue, "venue_label": venue_label,
            "race_no": to_int(alt_m.group(1)) if alt_m else (to_int(cname_rno.group(1)) if cname_rno else None),
            "name": strip_tags(name_m.group(1)) if name_m else "",
            "time": strip_tags(time_m.group(1)) if time_m else "",
            "surface": strip_tags(course_m.group(1)) if course_m else "",
            "distance": to_int(dist_m.group(1)) if dist_m else None,
            "field": to_int(num_m.group(1)) if num_m else None,
            "cname": link.group(1),
        })
    # dedupe by cname
    seen, out = set(), []
    for r in races:
        if r["cname"] not in seen:
            seen.add(r["cname"]); out.append(r)
    return out

def parse_race_detail(html, base):
    """出馬表詳細 -> entries"""
    race = dict(base)
    m = re.search(r"コース：\s*([\d,]+)\s*メートル\s*（([^）]+)）", html)
    if m:
        race["distance"] = to_int(m.group(1)); race["course_note"] = strip_tags(m.group(2))
        race["surface"] = "芝" if "芝" in m.group(2) else ("ダート" if "ダート" in m.group(2) else race.get("surface", ""))
    m = re.search(r"発走時刻：\s*([0-9]+時[0-9]+分)", html)
    if m: race["time"] = m.group(1)
    horse_link = r'href="/JRADB/accessU\.html\?CNAME=(pw01dud[01]0(\d{10})/[0-9A-Fa-f]+)"[^>]*>(.*?)</a>'
    def entry_from(chunk, num, hm):
        sire_m = re.search(r'class="sire"><span>父：</span>(.*?)</li>', chunk, re.S)
        mare_m = re.search(r'class="mare"><span>母：</span>(.*?)<span class="bloodmare">\(母の父：([^)]+)\)</span>', chunk, re.S)
        jk = re.search(r'class="jockey">(.*?)</td>', chunk, re.S)
        jk_txt = strip_tags(jk.group(1)) if jk else ""
        sex_age = re.search(r"(牡|牝|せん)(\d+)", jk_txt)
        weight = re.search(r"(\d+\.\d+)\s*kg", jk_txt)
        # 当日の馬体重（増減）が載る形式・載らない形式の両方に対応する。
        # 載っていない場合は None のまま（当日に更新実行しても出馬表に無ければ入らない）。
        hw, hw_diff = (None, None)
        hw_m = re.search(r"(\d{3})\s*\(\s*([+-]\d+|0|初出走|前計不)\s*\)", strip_tags(chunk))
        if hw_m:
            hw, hw_diff = parse_horse_weight(hw_m.group(0))
        frame_m = re.search(r'class="(?:frame|waku)[^"]*"[^>]*>(.*?)</td>', chunk, re.S)
        frame = to_int(strip_tags(frame_m.group(1))) if frame_m else None
        if frame is None:
            fm = re.search(r'alt="(\d)枠"', chunk)
            frame = to_int(fm.group(1)) if fm else None
        odds_m = re.search(r"単勝オッズ[^0-9]*([0-9]+\.[0-9]+)", strip_tags(chunk))
        return {
            "num": num,
            "name": clean_name(hm.group(3)), "id": hm.group(2), "cname": hm.group(1),
            "sire": strip_tags(sire_m.group(1)) if sire_m else "",
            "dam": strip_tags(mare_m.group(1)) if mare_m else "",
            "dam_sire": strip_tags(mare_m.group(2)) if mare_m else "",
            "sex": sex_age.group(1) if sex_age else "",
            "age": to_int(sex_age.group(2)) if sex_age else None,
            "weight": to_float(weight.group(1)) if weight else None,
            "jockey": (re.search(r"kg\s*(.+)$", jk_txt).group(1).strip() if re.search(r"kg\s*(.+)$", jk_txt) else ""),
            "frame": frame, "horse_weight": hw, "horse_weight_diff": hw_diff,
            "odds_win": to_float(odds_m.group(1)) if odds_m else None,
        }
    def num_of(cell_html):
        m = re.search(r"\d+", strip_tags(cell_html))
        return to_int(m.group(0)) if m else None
    entries = []
    # 1) 行単位の解析（trに属性が付く場合や、馬名リンク内にタグがある場合にも対応）
    for rm in re.finditer(r"<tr\b[^>]*>(.*?)</tr>", html, re.S):
        row = rm.group(1)
        hm = re.search(horse_link, row, re.S)
        num_m = re.search(r'<td class="num"[^>]*>(.*?)</td>', row, re.S)
        if not hm or not num_m:
            continue
        num = num_of(num_m.group(1))
        if num is None:
            continue
        entries.append(entry_from(row, num, hm))
    # 2) 馬番セルを起点にした補完解析（行の切り分けで落ちた馬を拾う）
    have_nums = {e["num"] for e in entries}
    num_cells = list(re.finditer(r'<td class="num"[^>]*>(.*?)</td>', html, re.S))
    for i, nm in enumerate(num_cells):
        num = num_of(nm.group(1))
        if num is None or num in have_nums:
            continue
        end = num_cells[i + 1].start() if i + 1 < len(num_cells) else len(html)
        chunk = html[nm.end():end]
        hm = re.search(horse_link, chunk, re.S)
        if hm:
            entries.append(entry_from(chunk, num, hm))
            have_nums.add(num)
    # entries may duplicate (past-race winner links are in same rows? horse cell only first link)
    seen, out = set(), []
    for e in sorted(entries, key=lambda x: x["num"] or 99):
        if e["id"] not in seen:
            seen.add(e["id"]); out.append(e)
    race["entries"] = out
    race["updated"] = datetime.now().strftime("%Y-%m-%d")
    return race

def parse_result_detail(html, base):
    race = dict(base)
    # 詳細ページの見出しから不足項目を補完（過去結果を一覧経由で集める場合用）
    hm = re.search(r"レース結果\s*(\d{4})年(\d{1,2})月(\d{1,2})日(?:（[^）]*）)?\s*(\d+)回(\S+?)(\d+)日\s*(\d+)レース", strip_tags(html))
    if hm:
        race.setdefault("date", f"{hm.group(1)}-{int(hm.group(2)):02d}-{int(hm.group(3)):02d}")
        if not race.get("venue"):
            race["venue"] = hm.group(5)
        race.setdefault("venue_label", f"{hm.group(4)}回{hm.group(5)}{hm.group(6)}日")
        if not race.get("race_no"):
            race["race_no"] = to_int(hm.group(7))
    cm = re.search(r"コース：\s*([\d,]+)\s*メートル\s*（([^）]+)）", html)
    if cm:
        # 詳細ページのコース表記を正とする（一覧側の表記ゆれに引きずられない）
        race["distance"] = to_int(cm.group(1))
        race["course_note"] = strip_tags(cm.group(2))
        race["surface"] = "芝" if "芝" in cm.group(2) else ("ダート" if "ダート" in cm.group(2) else race.get("surface", ""))
    if not race.get("name"):
        nm = re.search(r'<h2[^>]*>\s*([^<]{2,40})\s*</h2>', html)
        if nm and "レース結果" not in nm.group(1):
            race["name"] = strip_tags(nm.group(1))
    m = re.search(r"天候\s*(\S+)\s*(芝|ダート)\s*(\S+)", strip_tags(html))
    if m:
        race["weather"] = m.group(1); race["condition"] = m.group(3)
    results = []
    for rm in re.finditer(r"<tr\b[^>]*>(.*?)</tr>", html, re.S):
        row = rm.group(1)
        hm = re.search(r'href="/JRADB/accessU\.html\?CNAME=(pw01dud[01]0(\d{10})/[0-9A-Fa-f]+)"[^>]*>(.*?)</a>', row, re.S)
        raw_cells = re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)
        cells = [strip_tags(x) for x in raw_cells]
        if hm and cells and re.fullmatch(r"\d+", cells[0] or ""):
            # 結果表の列：着順・枠・馬番・馬名・性齢・負担重量・騎手名・タイム・
            # 着差・コーナー通過順位・推定上り・馬体重（増減）・調教師名・単勝人気
            # （古い年は人気・推定上り等が空欄の場合あり）
            def cell(i):
                return cells[i] if len(cells) > i else ""
            pop = to_int(cells[-1]) if len(cells) >= 14 else None
            hw, hw_diff = parse_horse_weight(cell(11)) if len(cells) >= 12 else (None, None)
            frame = to_int(cell(1))
            if frame is None:
                fm = re.search(r'alt="(\d)枠"', raw_cells[1] if len(raw_cells) > 1 else "")
                frame = to_int(fm.group(1)) if fm else None
            results.append({
                "place": to_int(cells[0]), "frame": frame,
                "num": to_int(cell(2)), "name": clean_name(hm.group(3)),
                "id": hm.group(2), "cname": hm.group(1),
                "sex_age": cell(4), "weight": to_float(cell(5)),
                "jockey": cell(6),
                "time": cell(7) if re.fullmatch(r"\d+:\d+\.\d", cell(7) or "") else
                        next((c for c in cells if re.fullmatch(r"\d+:\d+\.\d", c)), ""),
                "margin": cell(8) or None, "margin_lengths": parse_margin(cell(8)),
                "passing": parse_passing(raw_cells[9], race.get("field")) if len(raw_cells) > 9 else [],
                "last3f": to_float(cell(10)) if len(cells) > 10 else None,
                "horse_weight": hw, "horse_weight_diff": hw_diff,
                "trainer": cell(12),
                "popularity": pop if pop and 1 <= pop <= 18 else None,
            })
    seen, out = set(), []
    for r in results:
        if r["id"] not in seen:
            seen.add(r["id"]); out.append(r)
    out = sorted(out, key=lambda x: x["place"] or 99)
    # 上がり順位（推定上りの速い順）を付ける。末脚評価に使う。
    timed = sorted([r for r in out if r.get("last3f")], key=lambda x: x["last3f"])
    for i, r in enumerate(timed):
        r["last3f_rank"] = i + 1
    for r in out:
        r.setdefault("last3f_rank", None)
    race["results"] = out
    race["updated"] = datetime.now().strftime("%Y-%m-%d")
    return race

# ---------------------------------------------------------------- data store (CSV)
# Ver.20261208-15 から、データはCSVフォルダ方式（keiba-yoso-data/3）。
# --data で指定したフォルダに、テーブルごとのCSVを保存する。
# 文字コードはUTF-8（BOM付き）で、Excelでそのまま開ける。
# 内部のデータ構造（辞書・リスト）はJSON時代と同一に保ち、保存層だけを差し替える。
DATA_FORMAT = "keiba-yoso-data/3"

HORSE_COLS = ["id", "cname", "name", "name_en", "retired", "sire", "sire_cname",
              "dam", "dam_sire", "dam_dam", "sex", "age_label", "birth", "color",
              "owner", "trainer", "breeder", "origin", "name_meaning",
              "prize_total", "prize_flat", "updated"]
HORSE_RACE_COLS = ["horse_id", "date", "venue", "race", "surface", "distance",
                   "condition", "field", "popularity", "place", "jockey", "weight",
                   "horse_weight", "horse_weight_diff", "time", "rating", "winner",
                   "margin", "margin_lengths", "passing", "last3f", "last3f_rank"]
RESULT_COLS = ["date", "venue", "venue_label", "race_no", "name", "time",
               "surface", "distance", "field", "cname", "weather", "condition",
               "precip_mm", "course_note", "updated"]
RESULT_ENTRY_COLS = ["date", "venue", "race_no", "place", "frame", "num", "name",
                     "id", "cname", "sex_age", "weight", "jockey", "time", "margin",
                     "margin_lengths", "passing", "last3f", "last3f_rank",
                     "horse_weight", "horse_weight_diff", "trainer", "popularity"]
UPCOMING_COLS = ["date", "venue", "venue_label", "race_no", "name", "time",
                 "surface", "distance", "field", "cname", "weather", "condition",
                 "precip_mm", "precip_7d_mm", "condition_est", "course_note", "updated"]
UPCOMING_ENTRY_COLS = ["date", "venue", "race_no", "num", "name", "id", "cname",
                       "sire", "dam", "dam_sire", "sex", "age", "weight", "jockey",
                       "frame", "horse_weight", "horse_weight_diff", "odds_win"]
JOCKEY_COLS = ["name", "birth"]
SUNSPOT_COLS = ["date", "ssn"]

def _csv_cell(v):
    if v is None:
        return ""
    if isinstance(v, (list, tuple)):
        return "-".join(str(x) for x in v)
    if isinstance(v, float) and v == int(v) and abs(v) < 1e15:
        return str(int(v))
    return str(v)

def _csv_write(path, cols, rows):
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(cols)
        for row in rows:
            w.writerow([_csv_cell(row.get(c)) for c in cols])
    os.replace(tmp, path)

def _csv_read(path):
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))

def _s(v):
    return "" if v is None else str(v)

def _i(v):
    try:
        return int(float(str(v))) if str(v).strip() != "" else None
    except Exception:
        return None

def _f(v):
    try:
        return float(str(v)) if str(v).strip() != "" else None
    except Exception:
        return None

def _passing(v):
    v = (v or "").strip()
    if not v:
        return []
    out = []
    for x in v.split("-"):
        n = _i(x)
        if n is not None:
            out.append(n)
    return out

def _race_key(r):
    return (r.get("date") or "", r.get("venue") or "", _i(r.get("race_no")))

def _row_to_horse(r):
    return {"id": _s(r.get("id")), "cname": _s(r.get("cname")), "name": _s(r.get("name")),
            "name_en": _s(r.get("name_en")), "retired": _s(r.get("retired")),
            "sire": _s(r.get("sire")), "sire_cname": _s(r.get("sire_cname")),
            "dam": _s(r.get("dam")), "dam_sire": _s(r.get("dam_sire")),
            "dam_dam": _s(r.get("dam_dam")), "sex": _s(r.get("sex")),
            "age_label": _s(r.get("age_label")), "birth": _s(r.get("birth")),
            "color": _s(r.get("color")), "owner": _s(r.get("owner")),
            "trainer": _s(r.get("trainer")), "breeder": _s(r.get("breeder")),
            "origin": _s(r.get("origin")), "name_meaning": _s(r.get("name_meaning")),
            "prize_total": _i(r.get("prize_total")), "prize_flat": _i(r.get("prize_flat")),
            "updated": _s(r.get("updated")), "races": []}

def _row_to_horse_race(r):
    return {"date": _s(r.get("date")), "venue": _s(r.get("venue")), "race": _s(r.get("race")),
            "surface": _s(r.get("surface")), "distance": _i(r.get("distance")),
            "condition": _s(r.get("condition")), "field": _i(r.get("field")),
            "popularity": _i(r.get("popularity")), "place": _i(r.get("place")),
            "jockey": _s(r.get("jockey")), "weight": _f(r.get("weight")),
            "horse_weight": _i(r.get("horse_weight")),
            "horse_weight_diff": _i(r.get("horse_weight_diff")),
            "time": _s(r.get("time")), "rating": _f(r.get("rating")),
            "winner": _s(r.get("winner")),
            "margin": _s(r.get("margin")) or None,
            "margin_lengths": _f(r.get("margin_lengths")),
            "passing": _passing(r.get("passing")),
            "last3f": _f(r.get("last3f")), "last3f_rank": _i(r.get("last3f_rank"))}

def _row_to_result_race(r):
    return {"date": _s(r.get("date")), "venue": _s(r.get("venue")),
            "venue_label": _s(r.get("venue_label")), "race_no": _i(r.get("race_no")),
            "name": _s(r.get("name")), "time": _s(r.get("time")),
            "surface": _s(r.get("surface")), "distance": _i(r.get("distance")),
            "field": _i(r.get("field")), "cname": _s(r.get("cname")),
            "weather": _s(r.get("weather")), "condition": _s(r.get("condition")),
            "precip_mm": _f(r.get("precip_mm")), "course_note": _s(r.get("course_note")),
            "updated": _s(r.get("updated")), "results": []}

def _row_to_result_entry(r):
    return {"place": _i(r.get("place")), "frame": _i(r.get("frame")),
            "num": _i(r.get("num")), "name": _s(r.get("name")), "id": _s(r.get("id")),
            "cname": _s(r.get("cname")), "sex_age": _s(r.get("sex_age")),
            "weight": _f(r.get("weight")), "jockey": _s(r.get("jockey")),
            "time": _s(r.get("time")),
            "margin": _s(r.get("margin")) or None,
            "margin_lengths": _f(r.get("margin_lengths")),
            "passing": _passing(r.get("passing")),
            "last3f": _f(r.get("last3f")), "last3f_rank": _i(r.get("last3f_rank")),
            "horse_weight": _i(r.get("horse_weight")),
            "horse_weight_diff": _i(r.get("horse_weight_diff")),
            "trainer": _s(r.get("trainer")), "popularity": _i(r.get("popularity"))}

def _row_to_upcoming_race(r):
    return {"date": _s(r.get("date")), "venue": _s(r.get("venue")),
            "venue_label": _s(r.get("venue_label")), "race_no": _i(r.get("race_no")),
            "name": _s(r.get("name")), "time": _s(r.get("time")),
            "surface": _s(r.get("surface")), "distance": _i(r.get("distance")),
            "field": _i(r.get("field")), "cname": _s(r.get("cname")),
            "weather": _s(r.get("weather")), "condition": _s(r.get("condition")),
            "precip_mm": _f(r.get("precip_mm")),
            "precip_7d_mm": _f(r.get("precip_7d_mm")),
            "condition_est": _s(r.get("condition_est")),
            "course_note": _s(r.get("course_note")),
            "updated": _s(r.get("updated")), "entries": []}

def _row_to_upcoming_entry(r):
    return {"num": _i(r.get("num")), "name": _s(r.get("name")), "id": _s(r.get("id")),
            "cname": _s(r.get("cname")), "sire": _s(r.get("sire")),
            "dam": _s(r.get("dam")), "dam_sire": _s(r.get("dam_sire")),
            "sex": _s(r.get("sex")), "age": _i(r.get("age")),
            "weight": _f(r.get("weight")), "jockey": _s(r.get("jockey")),
            "frame": _i(r.get("frame")),
            "horse_weight": _i(r.get("horse_weight")),
            "horse_weight_diff": _i(r.get("horse_weight_diff")),
            "odds_win": _f(r.get("odds_win"))}

def load_data(dirpath, legacy_json=None):
    d = {"format": DATA_FORMAT, "horses": {}, "upcoming": [], "results": [],
         "jockeys": {}, "sunspots": {}, "saved": ""}
    meta = {}
    for row in _csv_read(os.path.join(dirpath, "meta.csv")):
        meta[row.get("key", "")] = row.get("value", "")
    if meta:
        d["saved"] = meta.get("saved", "")
        races_by_horse = {}
        for r in _csv_read(os.path.join(dirpath, "horse_races.csv")):
            races_by_horse.setdefault(r.get("horse_id", ""), []).append(_row_to_horse_race(r))
        for r in _csv_read(os.path.join(dirpath, "horses.csv")):
            h = _row_to_horse(r)
            h["races"] = sorted(races_by_horse.get(h["id"], []),
                                key=lambda x: x["date"] or "", reverse=True)
            if h["id"]:
                d["horses"][h["id"]] = h
        entries_by_race = {}
        for r in _csv_read(os.path.join(dirpath, "result_entries.csv")):
            entries_by_race.setdefault(_race_key(r), []).append(_row_to_result_entry(r))
        for r in _csv_read(os.path.join(dirpath, "results.csv")):
            race = _row_to_result_race(r)
            race["results"] = entries_by_race.get(_race_key(race), [])
            d["results"].append(race)
        uentries_by_race = {}
        for r in _csv_read(os.path.join(dirpath, "upcoming_entries.csv")):
            uentries_by_race.setdefault(_race_key(r), []).append(_row_to_upcoming_entry(r))
        for r in _csv_read(os.path.join(dirpath, "upcoming.csv")):
            race = _row_to_upcoming_race(r)
            race["entries"] = uentries_by_race.get(_race_key(race), [])
            d["upcoming"].append(race)
        for r in _csv_read(os.path.join(dirpath, "jockeys.csv")):
            if r.get("name"):
                d["jockeys"][r["name"]] = {"birth": r.get("birth", "") or ""}
        for r in _csv_read(os.path.join(dirpath, "sunspots.csv")):
            v = _i(r.get("ssn"))
            if r.get("date") and v is not None:
                d["sunspots"][r["date"]] = v
        return d
    if legacy_json and os.path.exists(legacy_json):
        # 旧形式JSON（keiba-yoso-data/2）からの移行読み込み（保存はCSV方式になる）
        with open(legacy_json, encoding="utf-8") as f:
            old = json.load(f)
        d["horses"] = old.get("horses", {}) or {}
        d["upcoming"] = old.get("upcoming", []) or []
        d["results"] = old.get("results", []) or []
        d["saved"] = old.get("saved", "") or ""
        print("※ 旧形式のJSONデータを読み込みました。保存はCSVフォルダ方式になります。")
    return d

def refresh_jockeys(d):
    """データ内に登場する騎手名を騎手マスターへそろえる（生年月日は保持する）。
    生年月日はCSVを直接編集して入れられる（予想HTMLのバイオリズム要素で使う）。"""
    d.setdefault("jockeys", {})
    names = set()
    for race in d.get("upcoming", []):
        for e in race.get("entries", []):
            if e.get("jockey"):
                names.add(e["jockey"])
    for race in d.get("results", []):
        for e in race.get("results", []):
            if e.get("jockey"):
                names.add(e["jockey"])
    for h in d.get("horses", {}).values():
        for r in h.get("races", []):
            if r.get("jockey"):
                names.add(r["jockey"])
    for n in names:
        d["jockeys"].setdefault(n, {"birth": ""})

def save_data(dirpath, d):
    os.makedirs(dirpath, exist_ok=True)
    refresh_jockeys(d)
    d["saved"] = datetime.now().strftime("%Y-%m-%d")
    _csv_write(os.path.join(dirpath, "meta.csv"), ["key", "value"], [
        {"key": "format", "value": DATA_FORMAT},
        {"key": "version", "value": VERSION},
        {"key": "saved", "value": d["saved"]}])
    horses = sorted(d.get("horses", {}).values(), key=lambda h: h.get("id", ""))
    _csv_write(os.path.join(dirpath, "horses.csv"), HORSE_COLS, horses)
    hr = []
    for h in horses:
        for r in h.get("races", []):
            row = dict(r); row["horse_id"] = h["id"]; hr.append(row)
    _csv_write(os.path.join(dirpath, "horse_races.csv"), HORSE_RACE_COLS, hr)
    results = sorted(d.get("results", []),
                     key=lambda r: (r.get("date", ""), r.get("venue", ""), r.get("race_no") or 0))
    _csv_write(os.path.join(dirpath, "results.csv"), RESULT_COLS, results)
    re_rows = []
    for race in results:
        for e in race.get("results", []):
            row = dict(e)
            row.update({"date": race.get("date"), "venue": race.get("venue"),
                        "race_no": race.get("race_no")})
            re_rows.append(row)
    _csv_write(os.path.join(dirpath, "result_entries.csv"), RESULT_ENTRY_COLS, re_rows)
    upcoming = sorted(d.get("upcoming", []),
                      key=lambda r: (r.get("date", ""), r.get("venue", ""), r.get("race_no") or 0))
    _csv_write(os.path.join(dirpath, "upcoming.csv"), UPCOMING_COLS, upcoming)
    ue_rows = []
    for race in upcoming:
        for e in race.get("entries", []):
            row = dict(e)
            row.update({"date": race.get("date"), "venue": race.get("venue"),
                        "race_no": race.get("race_no")})
            ue_rows.append(row)
    _csv_write(os.path.join(dirpath, "upcoming_entries.csv"), UPCOMING_ENTRY_COLS, ue_rows)
    jockeys = [{"name": n, "birth": (v or {}).get("birth", "")}
               for n, v in sorted(d.get("jockeys", {}).items())]
    _csv_write(os.path.join(dirpath, "jockeys.csv"), JOCKEY_COLS, jockeys)
    sunspots = [{"date": dt, "ssn": v} for dt, v in sorted(d.get("sunspots", {}).items())]
    _csv_write(os.path.join(dirpath, "sunspots.csv"), SUNSPOT_COLS, sunspots)

def merge_horse(d, horse):
    old = d["horses"].get(horse["id"])
    if old:
        seen = {(r["date"], r["venue"], r["race"]) for r in horse.get("races", [])}
        for r in old.get("races", []):
            if (r["date"], r["venue"], r["race"]) not in seen:
                horse["races"].append(r)
        horse["races"].sort(key=lambda r: r["date"], reverse=True)
    d["horses"][horse["id"]] = horse

def merge_races(existing, new_races):
    by_key = {(r.get("date"), r.get("venue"), r.get("race_no")): r for r in existing}
    for r in new_races:
        by_key[(r.get("date"), r.get("venue"), r.get("race_no"))] = r
    return sorted(by_key.values(), key=lambda r: (r.get("date", ""), r.get("venue", ""), r.get("race_no") or 0))


# ---------------------------------------------------------------- weather (Open-Meteo)
# 無料の天気API（Open-Meteo、APIキー不要）で競馬場所在地の天気を取得する。
# 過去分はアーカイブAPI（実績天気）、直近〜今後の分は予報API
# （past_days で直近の実績も含む）を使う。取得に失敗しても例外を外へ
# 出さず、そのレースは天気なしで処理を続ける（収集全体を止めない）。
VENUE_COORDS = {
    "札幌": (43.0775, 141.3278), "函館": (41.7817, 140.6972),
    "福島": (37.7647, 140.4797), "新潟": (37.9483, 139.0986),
    "東京": (35.6639, 139.4833), "中山": (35.7244, 139.9611),
    "中京": (35.0728, 136.8683), "京都": (34.9064, 135.7231),
    "阪神": (34.7764, 135.3586), "小倉": (33.8458, 130.8750),
}

def weather_label(code):
    """Open-MeteoのWMO天気コード -> JRA式の天候表記（晴／曇／小雨／雨／雪）"""
    if code is None:
        return ""
    code = int(code)
    if code in (0, 1):
        return "晴"
    if code in (2, 3, 45, 48):
        return "曇"
    if code in (51, 53, 55, 56, 57, 61, 80):
        return "小雨"
    if code in (63, 65, 66, 67, 81, 82, 95, 96, 99):
        return "雨"
    if code in (71, 73, 75, 77, 85, 86):
        return "雪"
    return ""

def estimate_condition(surface, precip_7d):
    """直前7日間（当日含む）の降水量合計（mm）から馬場状態を推定する。
    芝は水が残りやすいため、ダートより低めの閾値にする。あくまで推定で、
    当日の公式発表と異なる場合は予想画面で手直しできる。"""
    if precip_7d is None:
        return ""
    th = (3.0, 12.0, 30.0) if surface == "ダート" else (2.0, 10.0, 25.0)
    if precip_7d < th[0]:
        return "良"
    if precip_7d < th[1]:
        return "稍重"
    if precip_7d < th[2]:
        return "重"
    return "不良"

class WeatherClient:
    """競馬場ごとの天気を日単位で引けるようにする（取得結果は実行内キャッシュ）。"""
    def __init__(self):
        self.cache = {}           # (venue, date_str) -> {"label": str, "precip": float|None}
        self.forecast_done = set()
        self.archive_ranges = {}  # venue -> [(start, end), ...] 取得済み範囲

    def _get_json(self, url):
        try:
            req = urllib.request.Request(
                url, headers={"User-Agent": "YosouShokunin/1.0 (personal use)"})
            with urllib.request.urlopen(req, timeout=20) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception:
            return None

    def _store(self, venue, payload):
        if not payload:
            return
        daily = payload.get("daily") or {}
        times = daily.get("time") or []
        codes = daily.get("weather_code") or daily.get("weathercode") or []
        precs = daily.get("precipitation_sum") or []
        for i, ds in enumerate(times):
            code = codes[i] if i < len(codes) else None
            prec = precs[i] if i < len(precs) else None
            self.cache[(venue, ds)] = {
                "label": weather_label(code),
                "precip": float(prec) if prec is not None else None,
            }

    def _fetch_forecast_window(self, venue):
        """予報APIで直近14日（実績）＋16日先（予報）をまとめて取る"""
        if venue in self.forecast_done:
            return
        self.forecast_done.add(venue)
        lat, lon = VENUE_COORDS[venue]
        url = ("https://api.open-meteo.com/v1/forecast?latitude=%s&longitude=%s"
               "&daily=weather_code,precipitation_sum&timezone=Asia%%2FTokyo"
               "&past_days=14&forecast_days=16" % (lat, lon))
        self._store(venue, self._get_json(url))

    def _fetch_archive(self, venue, start, end):
        lat, lon = VENUE_COORDS[venue]
        url = ("https://archive-api.open-meteo.com/v1/archive?latitude=%s&longitude=%s"
               "&start_date=%s&end_date=%s"
               "&daily=weather_code,precipitation_sum&timezone=Asia%%2FTokyo"
               % (lat, lon, start, end))
        self._store(venue, self._get_json(url))

    def day(self, venue, date_str):
        """その競馬場・その日の {"label","precip"}。取れない場合は None。"""
        if venue not in VENUE_COORDS or not date_str:
            return None
        key = (venue, date_str)
        if key not in self.cache:
            try:
                target = date.fromisoformat(date_str)
            except ValueError:
                return None
            if target >= date.today() - timedelta(days=14):
                self._fetch_forecast_window(venue)
            else:
                # 馬場推定には直前1週間も要るため、少し広めに取る
                start = (target - timedelta(days=7)).isoformat()
                done = self.archive_ranges.setdefault(venue, [])
                if not any(s <= date_str <= e for s, e in done):
                    self._fetch_archive(venue, start, date_str)
                    done.append((start, date_str))
        got = self.cache.get(key)
        if got is None or (got["label"] == "" and got["precip"] is None):
            return None
        return got

    def week_precip(self, venue, date_str):
        """レース当日を含む直前7日間の降水量合計（mm）。全日そろわなければ None。"""
        try:
            target = date.fromisoformat(date_str)
        except (ValueError, TypeError):
            return None
        total = 0.0
        for back in range(7):
            got = self.day(venue, (target - timedelta(days=back)).isoformat())
            if got is None or got["precip"] is None:
                return None
            total += got["precip"]
        return round(total, 1)

def attach_weather_upcoming(weather, races):
    """今後のレースに天気予報と馬場状態の推定を付ける（失敗しても続行）"""
    if weather is None:
        return
    for race in races:
        venue, ds = race.get("venue"), race.get("date")
        if not venue or not ds:
            continue
        try:
            got = weather.day(venue, ds)
            if got:
                if got["label"]:
                    race["weather"] = got["label"]
                if got["precip"] is not None:
                    race["precip_mm"] = got["precip"]
            week = weather.week_precip(venue, ds)
            if week is not None:
                race["precip_7d_mm"] = week
                est = estimate_condition(race.get("surface"), week)
                if est:
                    race["condition_est"] = est
        except Exception:
            continue

def attach_weather_result(weather, race):
    """終了済みレースに実績天気（降水量）を付ける。
    天候・馬場状態は結果ページの公式発表を優先し、天気は欠けている時だけ補う。"""
    if weather is None:
        return
    venue, ds = race.get("venue"), race.get("date")
    if not venue or not ds:
        return
    try:
        got = weather.day(venue, ds)
        if got:
            if got["precip"] is not None:
                race["precip_mm"] = got["precip"]
            if got["label"] and not race.get("weather"):
                race["weather"] = got["label"]
    except Exception:
        pass


# ---------------------------------------------------------------- sunspots (SILSO)
# ベルギー王立天文台SILSOの無料公開データ（日次黒点数）を取得する。
# 予想HTMLの「太陽活動」要素（占い枠）で使う。取得に失敗しても例外を
# 外へ出さず、その要素が無効になるだけで収集全体は止めない。
class SunspotClient:
    URL = "https://www.sidc.be/SILSO/INFO/sndtotcsv.php"
    def __init__(self):
        self.data = None  # {date_str: ssn}、失敗時は False

    def fetch_all(self):
        if self.data is not None:
            return self.data
        try:
            req = urllib.request.Request(
                self.URL, headers={"User-Agent": "YosouShokunin/1.0 (personal use)"})
            with urllib.request.urlopen(req, timeout=30) as r:
                text = r.read().decode("utf-8", errors="replace")
            out = {}
            for line in text.splitlines():
                parts = line.split(";")
                if len(parts) < 5:
                    continue
                try:
                    y, m, dd = int(parts[0]), int(parts[1]), int(parts[2])
                    ssn = int(float(parts[4]))
                except ValueError:
                    continue
                out[f"{y:04d}-{m:02d}-{dd:02d}"] = ssn
            self.data = out if out else False
        except Exception:
            self.data = False
        return self.data

def refresh_sunspots(d, client):
    """レース日の黒点数がデータに無ければSILSOから補う（失敗しても続行）。"""
    if client is None:
        return
    dates = set()
    for race in d.get("results", []):
        if race.get("date"):
            dates.add(race["date"])
    for race in d.get("upcoming", []):
        if race.get("date"):
            dates.add(race["date"])
    for h in d.get("horses", {}).values():
        for r in h.get("races", []):
            if r.get("date"):
                dates.add(r["date"])
    d.setdefault("sunspots", {})
    missing = [x for x in dates if x not in d["sunspots"]]
    if not missing:
        return
    all_data = client.fetch_all()
    if not all_data:
        print("※ 黒点数データ（SILSO）を取得できませんでした。"
              "太陽活動の要素は無効のまま、収集を続行します。")
        return
    for x in missing:
        if x in all_data:
            d["sunspots"][x] = all_data[x]

# ---------------------------------------------------------------- actions
def search(fetcher, name, method=0):
    cname = "pw02uliD1000" + str(method) + name
    html = fetcher.post("/JRADB/accessR.html", cname)
    return parse_search(html)

def collect_horse(fetcher, d, cname, depth, done, fallback_name=""):
    hid = (re.search(r"pw01dud[01]0(\d{10})", cname) or [None, cname])[1]
    if hid in done:
        return None
    done.add(hid)
    html = fetcher.post("/JRADB/accessU.html", cname)
    horse = parse_horse(html, cname)
    if not horse.get("name"):
        # 馬名の見出し形式が違う馬でも、成績・プロフィールが取れていれば捨てない
        if fallback_name and (horse.get("races") or horse.get("sire") or horse.get("trainer")):
            horse["name"] = fallback_name
            print(f"  ! 馬名見出しが読めないため出馬表の名前で保存: {fallback_name}")
        else:
            print(f"  ! 解析できませんでした: {fallback_name or cname}")
            return None
    merge_horse(d, horse)
    print(f"  収集: {horse['name']}（{len(horse.get('races', []))}走）")
    if depth > 0 and horse.get("sire_cname"):
        collect_horse(fetcher, d, horse["sire_cname"], depth - 1, done, horse.get("sire", ""))
    return horse

def collect_by_name(fetcher, d, name, depth, exact=True):
    results = search(fetcher, name, 0)
    if not results:
        print(f"  ! 見つかりません: {name}")
        return
    targets = [r for r in results if r["name"] == name] if exact else results
    if not targets:
        targets = results[:1]
        print(f"  （完全一致なし。候補 {len(results)}頭から {targets[0]['name']} を収集）")
    done = set()
    for t in targets:
        collect_horse(fetcher, d, t["cname"], depth, done, t.get("name", ""))

def collect_upcoming(fetcher, d, limit_races=None, with_results=False, weather=None):
    html = fetcher.post("/JRADB/accessD.html", "pw01dli00/F3")
    venues, _dates = parse_denma_list(html)
    print(f"開催: {len(venues)}件")
    if not venues:
        print("※ 今後のレースの出馬表はまだ掲載されていません。"
              "JRAの掲載は木曜16時頃（土日開催分・馬番号なし）、金曜10時頃（土曜分・馬番号あり）、"
              "土曜10時頃（日曜分・馬番号あり）が目安です。直近の結果はこの後で収集します。")
    all_races = []
    for v in venues:
        vh = fetcher.post("/JRADB/accessD.html", v["cname"])
        races = parse_venue_races(vh)
        print(f"  {v['label']}: {len(races)}レース")
        all_races.extend(races)
    if limit_races:
        all_races = all_races[:limit_races]
    detailed, results = [], []
    for r in all_races:
        rh = fetcher.post("/JRADB/accessD.html", r["cname"])
        detailed.append(parse_race_detail(rh, r))
        print(f"  出馬表: {r['date']} {r['venue']}{r['race_no']}R {r['name']}（{len(detailed[-1]['entries'])}頭）")
        if r.get("field") and len(detailed[-1]["entries"]) < r["field"]:
            print(f"    ! 出馬表の解析不足: {len(detailed[-1]['entries'])}/{r['field']}頭（不足分は結果側からも収集対象にします）")
        if with_results:
            # result cname: pw01dde1... -> pw01sde1... (checksum differs; try link in page)
            m = re.search(r'href="/JRADB/accessS\.html\?CNAME=(pw01sde1[^"]+)"', rh)
            if m:
                sh = fetcher.post("/JRADB/accessS.html", m.group(1))
                res = parse_result_detail(sh, r)
                if res.get("results"):
                    attach_weather_result(weather, res)
                    results.append(res)
                    print(f"    結果: 1着 {res['results'][0]['name']}")
    attach_weather_upcoming(weather, detailed)
    d["upcoming"] = merge_races(d["upcoming"], detailed)
    if results:
        d["results"] = merge_races(d["results"], results)
    return detailed

def _cname_date(cname):
    """cname末尾のYYYYMMDDから日付を取り出す（無ければ空文字）"""
    m = re.search(r"(\d{4})(\d{2})(\d{2})/[0-9A-Fa-f]+$", cname or "")
    if m:
        return f"{m.group(1)}-{m.group(2)}-{m.group(3)}"
    return ""

def parse_result_list(html):
    """レース結果トップ -> 開催（場・日）リンク一覧 [{label,cname,date}]"""
    venues = []
    pats = [
        r"doAction\('/JRADB/accessS\.html',\s*'(pw01s(?!de)[^']+)'\);\">(?:<i[^>]*></i>)*([^<]+)",
        r'href="/JRADB/accessS\.html\?CNAME=(pw01s(?!de)[^"]+)"[^>]*>(.*?)</a>',
    ]
    for pat in pats:
        for m in re.finditer(pat, html, re.S):
            cname, label = m.group(1), strip_tags(m.group(2))
            if all(v["cname"] != cname for v in venues):
                venues.append({"label": label, "cname": cname, "date": _cname_date(cname)})
    # 日付見出し（○月○日）が順に並ぶ形式では、見出しの出現位置で日付を割り当てる
    heads = [(m.start(), int(m.group(1)), int(m.group(2)))
             for m in re.finditer(r'<h3 class="sub_header">(\d+)月(\d+)日', html)]
    if heads and any(not v["date"] for v in venues):
        year = date.today().year
        pos = {}
        for pat in pats:
            for m in re.finditer(pat, html, re.S):
                pos.setdefault(m.group(1), m.start())
        for v in venues:
            if v["date"] or v["cname"] not in pos:
                continue
            cand = [h for h in heads if h[0] < pos[v["cname"]]]
            if cand:
                _p, mo, dy = cand[-1]
                y = year - 1 if mo > date.today().month + 1 else year
                v["date"] = f"{y}-{mo:02d}-{dy:02d}"
    # 「過去レース結果検索」リンク（pw01skl...）は開催ではないので除く
    venues = [v for v in venues if v["cname"].startswith("pw01srl")]
    return venues

def _result_has_detail(r):
    """結果詳細（着差・通過順位・推定上り等）まで入っているか。
    旧形式（/1）の結果には詳細項目のキー自体が無いため、これで判定できる。"""
    rows = r.get("results") or []
    return bool(rows) and "last3f" in rows[0] and "passing" in rows[0]

def _collect_result_venues(fetcher, d, venues, date_ok, save_fn=None, limit_races=None,
                           weather=None):
    """開催（場・日）リンク一覧から結果レースを収集してd["results"]へ蓄積する共通処理。
    date_ok(date_str) が真のレースだけを対象にする（日付不明は対象に含める）。"""
    # 結果詳細（着差・通過順位・上がり等）まで入っている結果だけを「収集済み」と
    # みなす（旧形式の結果は再取得する）。払戻金は Ver.20261208-14 から収集しない
    # ため、完了判定には使わない。
    complete = [r for r in d.get("results", []) if _result_has_detail(r)]
    have = {(r.get("date"), r.get("venue"), r.get("race_no")) for r in complete}
    venue_day_count = {}
    for r in complete:
        k = (r.get("date"), r.get("venue"))
        venue_day_count[k] = venue_day_count.get(k, 0) + 1
    added = []
    for v in venues:
        # その場・日で12レース分そろっていれば取得を省略（差分更新を速くする）
        vd = [(dt, vn) for (dt, vn), c in venue_day_count.items()
              if c >= 12 and dt == v.get("date") and vn and vn in v.get("label", "")]
        if vd:
            print(f"  収集済みのため省略: {v.get('date')} {v.get('label')}")
            continue
        vh = fetcher.post("/JRADB/accessS.html", v["cname"])
        races = parse_venue_races(vh)
        if not races:
            print(f"  ! レース一覧が読めませんでした: {v.get('label')}")
            continue
        races = [r for r in races if not r.get("date") or date_ok(r["date"])]
        if not races:
            continue
        print(f"  {races[0].get('date') or v.get('date')} {races[0].get('venue') or v.get('label')}: {len(races)}レース")
        for r in races:
            key = (r.get("date"), r.get("venue"), r.get("race_no"))
            if key in have:
                continue
            if limit_races and len(added) >= limit_races:
                break
            rh = fetcher.post("/JRADB/accessS.html", r["cname"])
            res = parse_result_detail(rh, r)
            if res.get("results"):
                attach_weather_result(weather, res)
                added.append(res)
                have.add((res.get("date"), res.get("venue"), res.get("race_no")))
                print(f"    結果: {res.get('date')} {res.get('venue')}{res.get('race_no')}R "
                      f"{res.get('name','')} 1着 {res['results'][0]['name']}")
                d["results"] = merge_races(d["results"], [res])
                if save_fn:
                    save_fn()  # 途中中断してもここまで残る
        if limit_races and len(added) >= limit_races:
            break
    return added

def collect_past_results(fetcher, d, weeks, save_fn=None, limit_races=None, weather=None):
    """過去weeks週分のレース結果をさかのぼって収集し、d["results"]へ蓄積する。
    レース結果トップ（払戻期間内の開催一覧）から開催をたどるため、
    一覧に載っていない古い開催は取得できない場合がある。"""
    cutoff = (date.today() - timedelta(days=weeks * 7)).isoformat()
    print(f"過去{weeks}週分の結果を収集します（{cutoff}以降）。"
          f"目安：結果だけなら1週分約4分、未収集馬の収集まで含めると初回は1週あたり数十分〜1時間以上かかる場合があります。")
    html = fetcher.post("/JRADB/accessS.html", "pw01sli00/AF")
    venues = parse_result_list(html)
    if not venues:
        print("! レース結果の一覧から開催リンクが見つかりませんでした。"
              "サイト構造が変わった可能性があります。データは変更していません。")
        return []
    targets = [v for v in venues if not v["date"] or v["date"] >= cutoff]
    skipped_old = len(venues) - len(targets)
    print(f"開催リンク: {len(venues)}件（対象{len(targets)}件、期間外{skipped_old}件）")
    if skipped_old and weeks * 7 > 60:
        print("※ 一覧に載るのは払戻期間内（約2か月）の開催までです。"
              "それより古い分は --past-month 年月指定で集めてください。")
    added = _collect_result_venues(fetcher, d, targets, lambda dt: dt >= cutoff,
                                   save_fn=save_fn, limit_races=limit_races,
                                   weather=weather)
    print(f"過去結果: {len(added)}レースを追加（結果は合計{len(d['results'])}件）")
    return added

def parse_links(html):
    """ページ内のJRADBリンクを [{path,cname,label}] で返す（doAction形式とhref形式）"""
    out = []
    pats = [
        r"doAction\('(/JRADB/access[A-Z]\.html)',\s*'([^']+)'\);\">(?:<i[^>]*></i>)*(.*?)</a>",
        r'href="(/JRADB/access[A-Z]\.html)\?CNAME=([^"]+)"[^>]*>(.*?)</a>',
    ]
    for pat in pats:
        for m in re.finditer(pat, html, re.S):
            cname = urllib.parse.unquote(m.group(2))
            if all(x["cname"] != cname for x in out):
                out.append({"path": m.group(1), "cname": cname, "label": strip_tags(m.group(3))})
    return out

def find_past_search_link(html):
    """レース結果トップから「過去レース結果検索」へのリンクを探す"""
    links = parse_links(html)
    for lk in links:
        if "過去" in lk["label"] and ("検索" in lk["label"] or "結果" in lk["label"]):
            return lk
    for lk in links:
        if "検索" in lk["label"] and "accessS" in lk["path"]:
            return lk
    return None

def _select_options(sel_html):
    return [(m.group(1), strip_tags(m.group(2)))
            for m in re.finditer(r'<option[^>]*value="([^"]*)"[^>]*>(.*?)</option>', sel_html, re.S)]

def build_month_query(html, year, month):
    """過去レース結果検索ページから、開催年月を指定するリクエストを作る。
    戻り値: (path, params_dict) または None（形式が特定できない場合）。
    フォームの年・月セレクト／入力欄を検出して値を入れる汎用方式で、
    サイト側の項目名が多少違っても追従できるようにしている。"""
    # フォームごとに、年・月らしい項目を探す
    forms = re.findall(r"<form\b[^>]*>(.*?)</form>", html, re.S | re.I) or [html]
    for form in forms:
        action_m = re.search(r'<form\b[^>]*action="([^"]+)"', html, re.I)
        path = action_m.group(1) if action_m else "/JRADB/accessS.html"
        if "access" not in path:
            path = "/JRADB/accessS.html"
        params = {}
        # hidden項目（cname等）はそのまま引き継ぐ
        for m in re.finditer(r'<input\b[^>]*type="hidden"[^>]*>', form, re.I):
            nm = re.search(r'name="([^"]+)"', m.group(0))
            vl = re.search(r'value="([^"]*)"', m.group(0))
            if nm:
                params[nm.group(1)] = vl.group(1) if vl else ""
        year_field = month_field = None
        for m in re.finditer(r'<select\b[^>]*name="([^"]+)"[^>]*>(.*?)</select>', form, re.S | re.I):
            name, opts = m.group(1), _select_options(m.group(2))
            vals = [v for v, _t in opts]
            texts = [t for _v, t in opts]
            if year_field is None and (str(year) in vals or any(t.startswith(str(year)) for t in texts)
                                       or re.search(r"year|nen", name, re.I)):
                # 対象年の選択肢がある場合だけ採用（無ければこのフォームでは指定不可）
                if str(year) in vals or any(t.startswith(str(year)) for t in texts):
                    year_field = (name, str(year) if str(year) in vals else
                                  next(v for v, t in opts if t.startswith(str(year))))
            elif month_field is None and (f"{month:02d}" in vals or str(month) in vals
                                          or any(t.rstrip("月") == str(month) for t in texts)
                                          or re.search(r"month|tuki|tsuki", name, re.I)):
                if f"{month:02d}" in vals:
                    month_field = (name, f"{month:02d}")
                elif str(month) in vals:
                    month_field = (name, str(month))
                elif any(t.rstrip("月") == str(month) for t in texts):
                    month_field = (name, next(v for v, t in opts if t.rstrip("月") == str(month)))
        if year_field and month_field:
            params[year_field[0]] = year_field[1]
            params[month_field[0]] = month_field[1]
            return path, params
        # 年月一体の入力欄（YYYYMM形式など）
        for m in re.finditer(r'<input\b[^>]*name="([^"]+)"[^>]*>', form, re.I):
            if re.search(r"ym|yearmonth|kaisa", m.group(1), re.I):
                params[m.group(1)] = f"{year}{month:02d}"
                return path, params
    # フォームが無い場合は、年月を含むcnameリンクの年月部分を置換する
    for lk in parse_links(html):
        m = re.search(r"(19|20)\d{2}(0[1-9]|1[0-2])", lk["cname"])
        if m and "accessS" in lk["path"]:
            cname = lk["cname"][:m.start()] + f"{year}{month:02d}" + lk["cname"][m.end():]
            return lk["path"], {"cname": cname}
    return None

def parse_month_spec(spec):
    """'2025-12' または '2025-10:2025-12' を [(year,month),...] に展開する"""
    def one(s):
        m = re.fullmatch(r"(\d{4})-(\d{1,2})", s.strip())
        if not m:
            raise ValueError(f"年月は YYYY-MM 形式で指定してください: {s}")
        y, mo = int(m.group(1)), int(m.group(2))
        if not 1 <= mo <= 12:
            raise ValueError(f"月は1〜12で指定してください: {s}")
        if (y, mo) < (1986, 1):
            raise ValueError("JRAのレース結果掲載は1986年以降です。1986-01以降を指定してください。")
        if (y, mo) > (date.today().year, date.today().month):
            raise ValueError("未来の年月は指定できません。")
        return y, mo
    if ":" in spec:
        a, b = spec.split(":", 1)
        y1, m1 = one(a); y2, m2 = one(b)
        if (y2, m2) < (y1, m1):
            raise ValueError("年月範囲は古い順に指定してください（例：2025-10:2025-12）。")
        out = []
        y, mo = y1, m1
        while (y, mo) <= (y2, m2):
            out.append((y, mo))
            mo += 1
            if mo > 12:
                y, mo = y + 1, 1
        if len(out) > 36:
            raise ValueError("一度に指定できるのは36か月までです（収集時間が非常に長くなります）。")
        return out
    return [one(spec)]

def collect_past_months(fetcher, d, months, save_fn=None, limit_races=None, weather=None):
    """年月指定で過去のレース結果を収集し、d["results"]へ蓄積する。
    レース結果トップの「過去レース結果検索」から開催年月を指定してたどる。
    JRAの掲載は1986年以降（2000年以前はデータが完全でない場合がある）。"""
    total_added = []
    for year, month in months:
        ym = f"{year}-{month:02d}"
        print(f"{year}年{month}月のレース結果を収集します。"
              f"目安：1か月分は約300レース・出走約3,600頭分で、結果だけなら約15〜20分、"
              f"未収集馬（親・先祖含む）の収集まで含めると初回は数時間かかる場合があります。")
        top = fetcher.post("/JRADB/accessS.html", "pw01sli00/AF")
        venues = [v for v in parse_result_list(top)
                  if v["date"].startswith(ym)]
        if not venues:
            # 払戻期間外の月は、過去レース結果検索で年月を指定する
            link = find_past_search_link(top)
            if not link:
                print("! 「過去レース結果検索」へのリンクが見つかりませんでした。"
                      "サイト構造が変わった可能性があります。データは変更していません。")
                continue
            search_html = fetcher.post(link["path"], link["cname"])
            query = build_month_query(search_html, year, month)
            if not query:
                print("! 過去レース結果検索の年月指定方法を特定できませんでした。"
                      "サイト構造が変わった可能性があります。データは変更していません。")
                continue
            path, params = query
            result_html = fetcher.post_params(path, params)
            venues = parse_result_list(result_html)
            # 検索結果が開催一覧でなくレース一覧の場合は、そのまま1開催として扱う
            if not venues and parse_venue_races(result_html):
                venues = [{"label": f"{year}年{month}月", "cname": params.get("cname", ""), "date": ""}]
                # 取得済みHTMLを再利用するため、疑似フェッチャで包む
                class _Once:
                    def __init__(self, html): self.html = html
                    def post(self, _p, _c): return self.html
                added = _collect_result_venues(
                    _Once(result_html), d,
                    [{"label": venues[0]["label"], "cname": "", "date": ""}],
                    lambda dt: dt.startswith(ym), save_fn=save_fn,
                    limit_races=(limit_races - len(total_added)) if limit_races else None,
                    weather=weather)
                total_added.extend(added)
                print(f"{year}年{month}月: {len(added)}レースを追加（結果は合計{len(d['results'])}件）")
                continue
        if not venues:
            print(f"! {year}年{month}月の開催が見つかりませんでした（開催が無い月か、検索結果の形式が変わった可能性があります）。")
            continue
        print(f"開催リンク: {len(venues)}件")
        added = _collect_result_venues(
            fetcher, d, venues, lambda dt: dt.startswith(ym),
            save_fn=save_fn,
            limit_races=(limit_races - len(total_added)) if limit_races else None,
            weather=weather)
        total_added.extend(added)
        print(f"{year}年{month}月: {len(added)}レースを追加（結果は合計{len(d['results'])}件）")
        if limit_races and len(total_added) >= limit_races:
            break
    return total_added

def missing_entries(d):
    """未収集の出場馬（出馬表＋結果の両方から拾う）"""
    out = {}
    for race in d.get("upcoming", []):
        for e in race.get("entries", []):
            if e["id"] not in d["horses"]:
                out[e["id"]] = e
    for race in d.get("results", []):
        for e in race.get("results", []):
            if e["id"] not in d["horses"] and e["id"] not in out:
                out[e["id"]] = e
    return list(out.values())

def main():
    ap = argparse.ArgumentParser(description="予想職人 〜競馬予想〜 データ収集（JRA無料公開ページから取得）")
    ap.add_argument("names", nargs="*", help="収集する馬名（全角カタカナ）")
    ap.add_argument("--list", help="馬名リストファイル（1行1頭）")
    ap.add_argument("--data", default="yosou-shokunin-data", help="データCSVフォルダ（既定 yosou-shokunin-data）。旧JSONファイルを指定した場合は読み込みだけ行い、保存はCSVフォルダ方式になる")
    ap.add_argument("--interval", type=float, default=3.0, help="取得間隔 秒（既定3、最小1）")
    ap.add_argument("--depth", type=int, default=2, help="父をたどる世代数（既定2＝父・祖父まで）")
    ap.add_argument("--upcoming", action="store_true", help="今後のレース（出馬表）を収集")
    ap.add_argument("--results", action="store_true", help="直近レース結果も収集（--upcomingと併用）")
    ap.add_argument("--limit-races", type=int, default=None, help="収集するレース数の上限")
    ap.add_argument("--missing", action="store_true", help="出馬表にある未収集馬を追加収集")
    ap.add_argument("--past-weeks", type=int, default=0,
                    help="過去N週分のレース結果をさかのぼって収集（例：--past-weeks 4）。"
                         "出走馬の未収集分もあわせて収集する。通常のワンクリック更新には含まれない")
    ap.add_argument("--past-month", action="append", default=[], metavar="YYYY-MM",
                    help="年月指定で過去のレース結果を収集（例：--past-month 2025-12、"
                         "範囲は --past-month 2025-10:2025-12、複数回指定も可）。"
                         "出走馬の未収集分もあわせて収集する。通常のワンクリック更新には含まれない")
    ap.add_argument("--past-results-only", action="store_true",
                    help="--past-weeks／--past-month と併用：結果だけ集めて馬の収集はしない（速い）")
    ap.add_argument("--update-all", action="store_true", help="最新情報＋今後のレース＋未収集馬をまとめて更新")
    ap.add_argument("--skip-fresh-days", type=int, default=0,
                    help="この日数以内に収集済みの馬はスキップ（再開・差分更新用）")
    ap.add_argument("--no-weather", action="store_true",
                    help="天気の自動取得（Open-Meteo）をしない")
    ap.add_argument("--no-sunspot", action="store_true",
                    help="黒点数の自動取得（SILSO）をしない")
    args = ap.parse_args()

    if args.interval < 1:
        print("取得間隔は1秒以上にしてください（サイト負荷配慮）。")
        return 2
    fetcher = Fetcher(args.interval)
    weather = None if args.no_weather else WeatherClient()
    sunspots_client = None if args.no_sunspot else SunspotClient()
    data_dir = args.data[:-5] if args.data.endswith(".json") else args.data
    legacy = args.data if args.data.endswith(".json") else None
    d = load_data(data_dir, legacy)
    refresh_sunspots(d, sunspots_client)
    names = list(args.names)
    if args.list:
        with open(args.list, encoding="utf-8") as f:
            names += [ln.strip() for ln in f if ln.strip() and not ln.startswith("#")]
    try:
        if args.update_all:
            args.upcoming = True; args.results = True; args.missing = True
        if args.upcoming:
            collect_upcoming(fetcher, d, args.limit_races, args.results, weather=weather)
            save_data(data_dir, d)
        if args.update_all:
            # 出馬表が未掲載の曜日（木曜朝など）でも直近結果を取り込むため、
            # 結果トップから直近2週分を独立に収集する（収集済み開催は省略される）
            print("直近のレース結果（2週分）を収集します。")
            collect_past_results(fetcher, d, 2,
                                 save_fn=lambda: save_data(data_dir, d),
                                 limit_races=args.limit_races, weather=weather)
            save_data(data_dir, d)
        if args.past_weeks:
            if not 1 <= args.past_weeks <= 52:
                print("--past-weeks は1〜52で指定してください。")
                return 2
            collect_past_results(fetcher, d, args.past_weeks,
                                 save_fn=lambda: save_data(data_dir, d),
                                 limit_races=args.limit_races, weather=weather)
            save_data(data_dir, d)
            if not args.past_results_only:
                args.missing = True  # 過去結果の出走馬も収集対象にする
        if args.past_month:
            months = []
            for spec in args.past_month:
                try:
                    months.extend(parse_month_spec(spec))
                except ValueError as e:
                    print(e)
                    return 2
            months = sorted(set(months))
            collect_past_months(fetcher, d, months,
                                save_fn=lambda: save_data(data_dir, d),
                                limit_races=args.limit_races, weather=weather)
            save_data(data_dir, d)
            if not args.past_results_only:
                args.missing = True  # 年月指定した過去結果の出走馬も収集対象にする
        for name in names:
            print(f"検索: {name}")
            collect_by_name(fetcher, d, name, args.depth)
            save_data(data_dir, d)  # 途中中断してもここまで残る
        if args.missing:
            miss = missing_entries(d)
            print(f"未収集馬: {len(miss)}頭")
            done = set()
            for e in miss:
                collect_horse(fetcher, d, e["cname"], args.depth, done, e.get("name", ""))
                save_data(data_dir, d)
            rest = missing_entries(d)
            if rest:
                print(f"未収集の残り: {len(rest)}頭（解析できなかった馬。再実行で再試行できます）")
            else:
                print("出場馬はすべて収集済みになりました。")
    except KeyboardInterrupt:
        print("\n中断しました。収集済み分は保存されています。再実行で続きから収集できます。")
        save_data(data_dir, d)
        return 130
    refresh_sunspots(d, sunspots_client)
    save_data(data_dir, d)
    print(f"完了: 馬{len(d['horses'])}頭 / 今後のレース{len(d['upcoming'])}件 / 結果{len(d['results'])}件 "
          f"（リクエスト{fetcher.count}回）→ {data_dir}（CSVフォルダ）")
    return 0

if __name__ == "__main__":
    sys.exit(main())
