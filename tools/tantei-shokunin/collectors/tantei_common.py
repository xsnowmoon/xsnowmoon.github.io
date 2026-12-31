import datetime
import json
import os
import subprocess
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
WORK = HERE / "work"
REGIONS = {'全国': [], '北海道': ['北海道'], '東北': ['青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県'], '関東': ['茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県'], '中部': ['新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県', '静岡県', '愛知県'], '近畿': ['三重県', '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県'], '中国': ['鳥取県', '島根県', '岡山県', '広島県', '山口県'], '四国': ['徳島県', '香川県', '愛媛県', '高知県'], '九州': ['福岡県', '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県'], '沖縄': ['沖縄県']}
REGION_CODES = {"all": "全国", "hokkaido": "北海道", "tohoku": "東北", "kanto": "関東", "chubu": "中部", "kinki": "近畿", "chugoku": "中国", "shikoku": "四国", "kyushu": "九州", "okinawa": "沖縄"}
PREF_LIST = ['北海道', '青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県', '茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県', '新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県', '静岡県', '愛知県', '三重県', '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県', '鳥取県', '島根県', '岡山県', '広島県', '山口県', '徳島県', '香川県', '愛媛県', '高知県', '福岡県', '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県']
GEOCODE_API = "https://msearch.gsi.go.jp/address-search/AddressSearch"
_cache = None


def region_prefs(region):
    name = REGION_CODES.get(region, region)
    if isinstance(name, str) and name.startswith("pref") and name[4:].isdigit():
        i = int(name[4:]) - 1
        if 0 <= i < len(PREF_LIST):
            name = PREF_LIST[i]
    if name in REGIONS:
        return name, REGIONS[name]
    return name, [name]


def pref_of(address, default=""):
    text = str(address or "")
    for pref in PREF_LIST:
        if text.startswith(pref) or pref in text[:12]:
            return pref
    return default


CACHE_NAME = "geocode-cache-v2.json"


def _read_cache_file():
    try:
        return json.loads((WORK / CACHE_NAME).read_text(encoding="utf-8"))
    except Exception:
        return {}


def _load_cache():
    global _cache
    if _cache is None:
        _cache = _read_cache_file()
    return _cache


def _atomic_write(path, text):
    """書きかけのファイルが残らないように、一時ファイルから置き換える。"""
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + "." + str(os.getpid()) + ".tmp")
    tmp.write_text(text, encoding="utf-8")
    for _ in range(20):
        try:
            os.replace(tmp, path)
            return
        except PermissionError:
            time.sleep(0.1)
    os.replace(tmp, path)


def _save_cache():
    merged = _read_cache_file()
    merged.update(_cache)
    try:
        _atomic_write(WORK / CACHE_NAME, json.dumps(merged, ensure_ascii=False))
    except OSError as exc:
        print("住所キャッシュを保存できません: " + str(exc), file=sys.stderr)


def geocode(query):
    query = str(query or "").strip()
    if not query:
        return None
    cache = _load_cache()
    if query in cache:
        value = cache[query]
        return tuple(value) if value else None
    try:
        url = GEOCODE_API + "?q=" + urllib.parse.quote(query)
        req = urllib.request.Request(url, headers={"User-Agent": "tantei-shokunin/1.0"})
        with urllib.request.urlopen(req, timeout=20) as res:
            data = json.loads(res.read().decode("utf-8"))
        result = None
        if data:
            lng, lat = data[0]["geometry"]["coordinates"]
            result = (float(lat), float(lng))
    except Exception as exc:
        # 通信エラーは記録しない（次回もう一度問い合わせる）
        print("住所変換に失敗: " + query + " (" + str(exc) + ")", file=sys.stderr)
        return None
    cache[query] = list(result) if result else None
    _save_cache()
    time.sleep(0.5)
    return result


def geocode_fallback(queries):
    for query in queries:
        if query:
            found = geocode(query)
            if found:
                return found
    return None


def run_original(script, args):
    path = HERE / "original" / script
    cmd = [sys.executable, str(path)] + [str(a) for a in args]
    print("実行: " + " ".join(cmd))
    proc = subprocess.run(cmd)
    print("収集プログラム終了コード: " + str(proc.returncode))
    return proc.returncode


_locks = []


def lock_category(category):
    """同じ項目の収集が同時に走った場合は、順番待ちにする（終了すると自動で解除）。"""
    WORK.mkdir(parents=True, exist_ok=True)
    handle = open(WORK / (category + ".lock"), "a+")
    waiting = False
    while True:
        try:
            if os.name == "nt":
                import msvcrt
                handle.seek(0)
                msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl
                fcntl.flock(handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
            break
        except OSError:
            if not waiting:
                print("同じ項目の収集が実行中です。終了を待っています…")
                waiting = True
            time.sleep(1)
    _locks.append(handle)


def collect_failed(label):
    print(label + ": 収集に失敗したため、データは更新していません（前回のデータを残しました）", file=sys.stderr)
    return 1


def write_payload(category, label, region, items):
    name, prefs = region_prefs(region)
    if prefs:
        items = [it for it in items if not it.get("pref") or it["pref"] in prefs]
    out = ROOT / "data" / (category + ".json")
    if not items:
        print(label + ": " + name + "の収集結果が0件のため、" + str(out.name) + " は更新していません")
        return items
    now = datetime.datetime.now().strftime("%Y-%m-%d %H:%M")
    for it in items:
        it.setdefault("collected_at", now)
    merged = list(items)
    if prefs:
        # 地域を指定した収集では、ほかの地域の前回収集分を残す
        try:
            old = json.loads(out.read_text(encoding="utf-8"))
        except Exception:
            old = {}
        if old.get("collected_at"):
            seen = {(it.get("name"), it.get("address")) for it in items}
            merged = [it for it in old.get("items", [])
                      if it.get("pref") not in prefs
                      and (it.get("name"), it.get("address")) not in seen] + merged
    no_coord = sum(1 for it in items if it.get("lat") is None or it.get("lng") is None)
    payload = {"category": category, "region": region, "collected_at": now, "items": merged}
    _atomic_write(out, json.dumps(payload, ensure_ascii=False, indent=1))
    _atomic_write(out.with_suffix(".js"),
                  "window.__tanteiCollected=window.__tanteiCollected||{};"
                  "window.__tanteiCollected[" + json.dumps(category) + "]="
                  + json.dumps(payload, ensure_ascii=False) + ";\n")
    print(label + ": 今回" + str(len(items)) + "件（座標なし" + str(no_coord)
          + "件）、合計" + str(len(merged)) + "件を " + str(out) + " に書き出しました")
    return items


VENUES = {
    # オートレース場
    "川口": ("埼玉県", "埼玉県川口市青木5-21-1"), "伊勢崎": ("群馬県", "群馬県伊勢崎市宮子町3074"),
    "浜松": ("静岡県", "静岡県浜松市中央区和合町936-19"), "山陽": ("山口県", "山口県山陽小野田市大字埴生字干拓"),
    "飯塚": ("福岡県", "福岡県飯塚市鯰田147"),
    # 競艇場
    "桐生": ("群馬県", "群馬県みどり市笠懸町阿左美2887"), "戸田": ("埼玉県", "埼玉県戸田市戸田公園8-22"),
    "江戸川": ("東京都", "東京都江戸川区東小松川3-1-1"), "平和島": ("東京都", "東京都大田区平和島1-1-1"),
    "多摩川": ("東京都", "東京都府中市是政4-11"), "浜名湖": ("静岡県", "静岡県湖西市新居町中之郷3727-7"),
    "蒲郡": ("愛知県", "愛知県蒲郡市竹谷町太田新田1-1"), "常滑": ("愛知県", "愛知県常滑市新開町4-111"),
    "津": ("三重県", "三重県津市藤方637"), "三国": ("福井県", "福井県坂井市三国町池上80-1"),
    "びわこ": ("滋賀県", "滋賀県大津市茶が崎1-1"), "住之江": ("大阪府", "大阪府大阪市住之江区泉1-1-124"),
    "尼崎": ("兵庫県", "兵庫県尼崎市水明町199-1"), "鳴門": ("徳島県", "徳島県鳴門市撫養町大桑島字濘岩浜48-1"),
    "丸亀": ("香川県", "香川県丸亀市富士見町4-1-1"), "児島": ("岡山県", "岡山県倉敷市児島元浜町6-3"),
    "宮島": ("広島県", "広島県廿日市市宮島口1-15-60"), "徳山": ("山口県", "山口県周南市栗屋1033"),
    "下関": ("山口県", "山口県下関市長府松小田東町1-1"), "若松": ("福岡県", "福岡県北九州市若松区赤岩町13-45"),
    "芦屋": ("福岡県", "福岡県遠賀郡芦屋町大字芦屋3540"), "福岡": ("福岡県", "福岡県福岡市中央区那の津1-7-5"),
    "唐津": ("佐賀県", "佐賀県唐津市原1116"), "大村": ("長崎県", "長崎県大村市玖島1-15-1"),
    # 競馬場（JRA）
    "札幌": ("北海道", "北海道札幌市中央区北16条西16-1-1"), "函館": ("北海道", "北海道函館市駒場町12-2"),
    "福島": ("福島県", "福島県福島市松浪町9-23"), "新潟": ("新潟県", "新潟県新潟市北区笹山349"),
    "東京": ("東京都", "東京都府中市日吉町1-1"), "中山": ("千葉県", "千葉県船橋市古作1-1-1"),
    "中京": ("愛知県", "愛知県豊明市間米町敷田1225"), "京都": ("京都府", "京都府京都市伏見区葭島渡場島町32"),
    "阪神": ("兵庫県", "兵庫県宝塚市駒の町1-1"), "小倉": ("福岡県", "福岡県北九州市小倉南区北方4-5-1"),
}
KEIRIN_VENUES = {
    "函館": ("北海道", "北海道函館市金堀町10-8"), "青森": ("青森県", "青森県青森市大字富田字塩越4-1"),
    "いわき平": ("福島県", "福島県いわき市平谷川瀬字北作1"), "弥彦": ("新潟県", "新潟県西蒲原郡弥彦村弥彦2621"),
    "前橋": ("群馬県", "群馬県前橋市岩神町1-2-1"), "取手": ("茨城県", "茨城県取手市白山6-2-8"),
    "宇都宮": ("栃木県", "栃木県宇都宮市東戸祭1-2-7"), "大宮": ("埼玉県", "埼玉県さいたま市大宮区高鼻町4-1-1"),
    "西武園": ("埼玉県", "埼玉県所沢市荒幡1215"), "京王閣": ("東京都", "東京都調布市多摩川4-31-1"),
    "立川": ("東京都", "東京都立川市曙町3-32-5"), "松戸": ("千葉県", "千葉県松戸市岩瀬477-1"),
    "千葉": ("千葉県", "千葉県千葉市中央区都町938"), "川崎": ("神奈川県", "神奈川県川崎市川崎区富士見2-1-6"),
    "平塚": ("神奈川県", "神奈川県平塚市久領堤5-1"), "小田原": ("神奈川県", "神奈川県小田原市城山3-1-1"),
    "伊東": ("静岡県", "静岡県伊東市岡1280"), "静岡": ("静岡県", "静岡県静岡市駿河区小鹿2-9-1"),
    "名古屋": ("愛知県", "愛知県名古屋市中村区中村町字高畑68"), "岐阜": ("岐阜県", "岐阜県岐阜市東栄町5-16-1"),
    "大垣": ("岐阜県", "岐阜県大垣市早苗町1-1"), "豊橋": ("愛知県", "愛知県豊橋市東小田原町141"),
    "富山": ("富山県", "富山県富山市岩瀬池田町394-1"), "松阪": ("三重県", "三重県松阪市春日町3-1"),
    "四日市": ("三重県", "三重県四日市市羽津甲5163"), "福井": ("福井県", "福井県福井市明里町2-65"),
    "奈良": ("奈良県", "奈良県奈良市秋篠町98"), "向日町": ("京都府", "京都府向日市寺戸町西ノ段5"),
    "和歌山": ("和歌山県", "和歌山県和歌山市松島179"), "岸和田": ("大阪府", "大阪府岸和田市春木若松町22-38"),
    "玉野": ("岡山県", "岡山県玉野市築港5-18-1"), "広島": ("広島県", "広島県広島市南区宇品海岸3-6-40"),
    "防府": ("山口県", "山口県防府市国分寺町8-2"), "高松": ("香川県", "香川県高松市福岡町1-4-1"),
    "小松島": ("徳島県", "徳島県小松島市小松島町字外開10"), "高知": ("高知県", "高知県高知市大原町45"),
    "松山": ("愛媛県", "愛媛県松山市市坪西町797-1"), "小倉": ("福岡県", "福岡県北九州市小倉北区三萩野3-1-1"),
    "久留米": ("福岡県", "福岡県久留米市野中町2-9"), "武雄": ("佐賀県", "佐賀県武雄市武雄町大字昭和805"),
    "佐世保": ("長崎県", "長崎県佐世保市平瀬町9-2"), "別府": ("大分県", "大分県別府市亀川東町1-36"),
    "熊本": ("熊本県", "熊本県熊本市中央区水前寺5-23-1"),
}


def venue_item(venue, summary, kind):
    table = KEIRIN_VENUES if kind == "keirin" else VENUES
    name = str(venue or "").strip()
    key = name
    for suffix in ("オートレース場", "競艇場", "競輪場", "競馬場", "ボートレース"):
        key = key.replace(suffix, "")
    pref, address = table.get(key, ("", ""))
    coord = geocode_fallback([address, name]) if address else geocode(name)
    return {"name": name, "pref": pref or pref_of(address), "address": address,
            "lat": coord[0] if coord else None, "lng": coord[1] if coord else None,
            "summary": summary}


def geocode_full(query):
    query = str(query or "").strip()
    if not query:
        return None
    try:
        url = GEOCODE_API + "?q=" + urllib.parse.quote(query)
        req = urllib.request.Request(url, headers={"User-Agent": "tantei-shokunin/1.0"})
        with urllib.request.urlopen(req, timeout=20) as res:
            data = json.loads(res.read().decode("utf-8"))
        if data:
            lng, lat = data[0]["geometry"]["coordinates"]
            title = data[0].get("properties", {}).get("title", "")
            time.sleep(0.5)
            return float(lat), float(lng), title
    except Exception as exc:
        print("住所変換に失敗: " + query + " (" + str(exc) + ")", file=sys.stderr)
    return None
