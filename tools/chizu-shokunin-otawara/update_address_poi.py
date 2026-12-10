#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""地図職人 〜大田原3D〜 住所・施設名データ更新（Python標準ライブラリのみ）

- 国土交通省「位置参照情報」街区レベル（24.0a・2025年）／大字町丁目レベル（19.0b）から
  建物ごとに最も近い街区代表点を付け、番地までの住所を data/mapdata.js に書き戻します。
  住所は最寄り代表点からの推定で、実際の住居表示・地番と異なる場合があります。
- OpenStreetMap（Overpass API）から企業・お店・公共施設等の名前付き地点を取得し、
  data/poidata.js を作ります。施設名は、その施設を含む建物（無ければ中心が30m以内の
  最も近い1棟）だけに付けます。周囲の建物すべてに同じ名前を付けることはしません。
  既に同じ名前が多数の建物に付いている場合も、施設ごとに最も近い1棟だけ残して直します。

使い方: python update_address_poi.py [--interval 5] [--skip-fetch]
制作: Snow Moon https://xsnowmoon.github.io/
"""
import argparse, csv, io, json, math, os, time, urllib.parse, urllib.request, zipfile
from collections import defaultdict

BASE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(BASE, 'data_raw', 'address_poi')
UA = {'User-Agent': 'SnowMoon-Otawara3D/1.0'}
LONC, LATC = 140.0945, 36.8584
KX, KZ = 89069.40147608118, 110540.0

def XZ(lon, lat):
    return ((lon - LONC) * KX, -(lat - LATC) * KZ)

def download(url, path):
    if os.path.exists(path) and os.path.getsize(path) > 0:
        return True
    os.makedirs(os.path.dirname(path), exist_ok=True)
    try:
        req = urllib.request.Request(url, headers=UA)
        d = urllib.request.urlopen(req, timeout=120).read()
        open(path, 'wb').write(d)
        return True
    except Exception as e:
        print('取得失敗', url, e)
        return False

def read_zip_csv(path):
    with zipfile.ZipFile(path) as z:
        for n in z.namelist():
            if n.endswith('.csv'):
                return list(csv.DictReader(io.StringIO(z.read(n).decode('shift_jis', errors='replace'))))
    return []

def make_grid(pts, cell=200):
    g = defaultdict(list)
    for x, z, v in pts:
        g[(int(x // cell), int(z // cell))].append((x, z, v))
    return g, cell

def nearest(grid, cell, x, z, maxr):
    best, bd = None, 1e18
    R = int(maxr // cell) + 1
    cx, cz = int(x // cell), int(z // cell)
    for gx in range(cx - R, cx + R + 1):
        for gz in range(cz - R, cz + R + 1):
            for px, pz, v in grid.get((gx, gz), []):
                d = (px - x) ** 2 + (pz - z) ** 2
                if d < bd:
                    bd, best = d, v
    return best, math.sqrt(bd) if best is not None else 1e18

POI_KINDS = [
    ('amenity', {'school': '学校', 'hospital': '病院', 'clinic': '医院・診療所', 'pharmacy': '薬局',
                 'post_office': '郵便局', 'police': '警察', 'fire_station': '消防署',
                 'townhall': '市役所・公共施設', 'library': '図書館', 'bank': '銀行',
                 'restaurant': '飲食店', 'cafe': 'カフェ', 'fast_food': '飲食店',
                 'fuel': 'ガソリンスタンド', 'place_of_worship': '神社・寺院',
                 'community_centre': '公民館・集会施設', 'kindergarten': '幼稚園・保育園',
                 'university': '大学', 'college': '専門学校等', 'dentist': '歯科',
                 'doctors': '医院', 'veterinary': '動物病院', 'parking': '駐車場',
                 'bus_station': 'バスターミナル', 'marketplace': '市場', 'theatre': '劇場・ホール',
                 'cinema': '映画館', 'arts_centre': '文化施設', 'social_facility': '福祉施設',
                 'nursing_home': '介護施設', 'childcare': '保育施設'}),
    ('shop', None), ('office', None), ('tourism', None), ('leisure', None),
    ('healthcare', None), ('railway', {'station': '駅', 'halt': '駅'}),
    ('public_transport', {'station': '駅・交通施設'}),
    ('building', {'school': '学校', 'hospital': '病院', 'church': '教会', 'temple': '寺院',
                  'shrine': '神社', 'train_station': '駅', 'public': '公共施設',
                  'commercial': '商業施設', 'industrial': '工場・事業所', 'retail': '店舗',
                  'office': '事務所', 'hotel': '宿泊施設', 'kindergarten': '幼稚園・保育園',
                  'university': '大学', 'college': '専門学校等', 'fire_station': '消防署',
                  'government': '公共施設'}),
]
SHOP_JA = {'convenience': 'コンビニ', 'supermarket': 'スーパー', 'department_store': '百貨店',
           'bakery': 'パン店', 'clothes': '衣料品店', 'electronics': '家電店', 'car': '自動車販売',
           'car_repair': '自動車整備', 'hairdresser': '美容室', 'beauty': '美容関連',
           'books': '書店', 'florist': '花店', 'gift': 'ギフト店', 'jewelry': '宝飾店',
           'optician': '眼鏡店', 'sports': 'スポーツ店', 'toys': '玩具店', 'furniture': '家具店',
           'hardware': '金物・ホームセンター', 'doityourself': 'ホームセンター',
           'chemist': 'ドラッグストア', 'kiosk': '売店', 'mall': 'ショッピングモール',
           'general': '商店', 'variety_store': '雑貨店', 'stationery': '文具店',
           'alcohol': '酒類販売', 'butcher': '精肉店', 'seafood': '鮮魚店',
           'greengrocer': '青果店', 'confectionery': '菓子店', 'mobile_phone': '携帯電話店',
           'bicycle': '自転車店', 'motorcycle': 'バイク店', 'pet': 'ペット店',
           'shoes': '靴店', 'bag': '鞄店', 'watches': '時計店', 'copyshop': '印刷・コピー',
           'dry_cleaning': 'クリーニング', 'laundry': 'コインランドリー', 'travel_agency': '旅行会社',
           'estate_agent': '不動産', 'insurance': '保険', 'funeral_directors': '葬儀社'}
OFFICE_JA = {'company': '企業・事務所', 'government': '公共機関', 'ngo': '団体',
             'association': '団体・組合', 'lawyer': '法律事務所', 'accountant': '会計事務所',
             'estate_agent': '不動産', 'insurance': '保険', 'travel_agent': '旅行会社',
             'architect': '建築設計', 'it': 'IT企業', 'research': '研究機関',
             'educational_institution': '教育機関', 'religion': '宗教団体',
             'political_party': '政党事務所', 'newspaper': '新聞社', 'telecommunication': '通信会社',
             'energy_supplier': 'エネルギー会社', 'financial': '金融機関', 'tax_advisor': '税理士事務所'}
TOURISM_JA = {'hotel': '宿泊施設', 'guest_house': '宿泊施設', 'hostel': '宿泊施設',
              'museum': '博物館・資料館', 'attraction': '観光施設', 'viewpoint': '展望地',
              'zoo': '動物園', 'theme_park': 'テーマパーク', 'gallery': '美術館・ギャラリー',
              'information': '観光案内所', 'camp_site': 'キャンプ場', 'picnic_site': 'ピクニック場'}
LEISURE_JA = {'park': '公園', 'sports_centre': 'スポーツ施設', 'stadium': '競技場',
              'pitch': '運動場', 'golf_course': 'ゴルフ場', 'fitness_centre': 'フィットネス',
              'swimming_pool': 'プール', 'playground': '遊び場', 'garden': '庭園',
              'nature_reserve': '自然保護区', 'marina': 'マリーナ', 'bowling_alley': 'ボウリング場'}

def poi_kind(tags):
    for key, table in POI_KINDS:
        v = tags.get(key)
        if not v:
            continue
        if key == 'shop':
            return SHOP_JA.get(v, '店舗')
        if key == 'office':
            return OFFICE_JA.get(v, '企業・事務所')
        if key == 'tourism':
            return TOURISM_JA.get(v, '観光施設')
        if key == 'leisure':
            return LEISURE_JA.get(v, 'レジャー施設')
        if key == 'healthcare':
            return '医療機関'
        if table and v in table:
            return table[v]
    return None

def fetch_poi(interval):
    path = os.path.join(RAW, 'osm_poi.json')
    if os.path.exists(path) and os.path.getsize(path) > 1000:
        return path
    bbox = '36.75,139.91,36.96,140.28'
    parts = []
    for key, _t in POI_KINDS:
        parts.append('nwr["%s"]["name"](%s);' % (key, bbox))
    q = '[out:json][timeout:180];(' + ''.join(parts) + ');out center tags;'
    os.makedirs(RAW, exist_ok=True)
    for attempt in range(4):
        try:
            req = urllib.request.Request('https://overpass-api.de/api/interpreter',
                                         data=urllib.parse.urlencode({'data': q}).encode(), headers=UA)
            data = urllib.request.urlopen(req, timeout=240).read()
            open(path, 'wb').write(data)
            print('OSM POI', len(data))
            time.sleep(interval)
            return path
        except Exception as e:
            print('OSM POI取得失敗', e)
            time.sleep(15)
    return None

def main():
    ap = argparse.ArgumentParser(description='大田原3D地図 住所・施設名更新')
    ap.add_argument('--interval', type=float, default=5)
    ap.add_argument('--skip-fetch', action='store_true')
    args = ap.parse_args()
    if not args.skip_fetch:
        download('https://nlftp.mlit.go.jp/isj/dls/data/24.0a/09210-24.0a.zip',
                 os.path.join(RAW, '09210-24.0a.zip'))
        download('https://nlftp.mlit.go.jp/isj/dls/data/19.0b/09210-19.0b.zip',
                 os.path.join(RAW, '09210-19.0b.zip'))
        fetch_poi(args.interval)
    # ---- addresses ----
    blocks = []
    for r in read_zip_csv(os.path.join(RAW, '09210-24.0a.zip')):
        try:
            lon, lat = float(r['経度']), float(r['緯度'])
        except Exception:
            continue
        name = r['大字・丁目名'] + (r['小字・通称名'] or '')
        ban = (r['街区符号・地番'] or '').strip()
        if ban:
            name += ban + ('番地' if (r.get('住居表示フラグ') or '0').strip() == '0' else '')
        x, z = XZ(lon, lat)
        blocks.append((x, z, name))
    towns = []
    for r in read_zip_csv(os.path.join(RAW, '09210-19.0b.zip')):
        try:
            x, z = XZ(float(r['経度']), float(r['緯度']))
            towns.append((x, z, r['大字町丁目名']))
        except Exception:
            pass
    print('blocks', len(blocks), 'towns', len(towns))
    bgrid, bc = make_grid(blocks)
    tgrid, tc = make_grid(towns, 1000)
    map_path = os.path.join(BASE, 'data', 'mapdata.js')
    s = open(map_path, encoding='utf-8').read()
    data = json.loads(s[len('window.MAPDATA='):].rstrip().rstrip(';'))
    stats = {'block': 0, 'town': 0}
    dists = []
    for b in data['buildings']:
        flat = b[0]
        n = len(flat) // 2
        cx = sum(flat[i * 2] for i in range(n)) / n
        cz = sum(flat[i * 2 + 1] for i in range(n)) / n
        addr, d = nearest(bgrid, bc, cx, cz, 350)
        if addr is not None and d <= 350:
            b[2] = '大田原市' + addr
            stats['block'] += 1
            dists.append(d)
        else:
            tn, _td = nearest(tgrid, tc, cx, cz, 3000)
            b[2] = '大田原市' + (tn or '')
            stats['town'] += 1
    dists.sort()
    print('address stats', stats, 'median dist m',
          round(dists[len(dists) // 2], 1) if dists else None)
    # ---- POI ----
    pois = []
    poi_path = os.path.join(RAW, 'osm_poi.json')
    if os.path.exists(poi_path):
        osm = json.load(open(poi_path, encoding='utf-8'))
        seen = set()
        for el in osm.get('elements', []):
            tags = el.get('tags', {})
            name = (tags.get('name') or '').strip()
            kind = poi_kind(tags)
            if not name or not kind:
                continue
            lat = el.get('lat') or (el.get('center') or {}).get('lat')
            lon = el.get('lon') or (el.get('center') or {}).get('lon')
            if lat is None or lon is None:
                continue
            key = (name, round(lat, 4), round(lon, 4))
            if key in seen:
                continue
            seen.add(key)
            x, z = XZ(lon, lat)
            pois.append({'name': name, 'kind': kind, 'lon': lon, 'lat': lat,
                         'x': round(x), 'z': round(z)})
    pois.sort(key=lambda p: p['name'])
    print('pois', len(pois))
    # 施設名は「1施設＝1棟」だけに付ける。
    # 以前は施設から50m以内の建物すべてに同じ名前を付けていたため、
    # 周囲の家々に同じ施設名が繰り返し表示されるバグになっていた。
    buildings = data['buildings']
    centers = []
    areas = []
    for b in buildings:
        flat = b[0]
        n = len(flat) // 2
        centers.append((sum(flat[0::2]) / n, sum(flat[1::2]) / n))
        a = 0.0
        for i in range(n):
            x1, z1 = flat[i * 2], flat[i * 2 + 1]
            x2, z2 = flat[((i + 1) % n) * 2], flat[((i + 1) % n) * 2 + 1]
            a += x1 * z2 - x2 * z1
        areas.append(abs(a) / 2)

    def contains(flat, x, z):
        inside = False
        n = len(flat) // 2
        for i in range(n):
            x1, z1 = flat[i * 2], flat[i * 2 + 1]
            x2, z2 = flat[((i + 1) % n) * 2], flat[((i + 1) % n) * 2 + 1]
            if (z1 > z) != (z2 > z) and x < (x2 - x1) * (z - z1) / (z2 - z1) + x1:
                inside = not inside
        return inside

    bgrid2, bc2 = make_grid([(c[0], c[1], i) for i, c in enumerate(centers)], 100)

    def target_building(x, z, max_dist=30):
        """施設地点を含む建物。無ければ中心がmax_dist以内の最も近い建物。無ければNone。"""
        cand = []
        cx, cz = int(x // bc2), int(z // bc2)
        for gx in range(cx - 1, cx + 2):
            for gz in range(cz - 1, cz + 2):
                for px, pz, i in bgrid2.get((gx, gz), []):
                    cand.append((math.hypot(px - x, pz - z), i))
        cand.sort()
        for _d, i in cand[:12]:
            if contains(buildings[i][0], x, z):
                return i
        if cand and cand[0][0] <= max_dist:
            return cand[0][1]
        return None

    # 同じ名前の建物が施設の近く（100m以内）に既にある場合は追加しない
    named_near = defaultdict(list)
    for i, b in enumerate(buildings):
        if b[3]:
            named_near[b[3]].append(i)
    named = 0
    for p in pois:
        if any(math.hypot(centers[i][0] - p['x'], centers[i][1] - p['z']) <= 100
               for i in named_near.get(p['name'], [])):
            continue
        i = target_building(p['x'], p['z'])
        if i is not None and not buildings[i][3]:
            buildings[i][3] = p['name']
            named_near[p['name']].append(i)
            named += 1
    print('buildings named from POI (one per facility)', named)
    # 既存データの重複名を掃除する：同じ名前の建物は、施設地点ごとに
    # 最も近い1棟だけ残し、他は名前を消す（同名チェーン店は店舗ごとに1棟）。
    # 対応する施設地点が無い名前は、最も大きい建物1棟だけ残す。
    by_name = defaultdict(list)
    for i, b in enumerate(buildings):
        if b[3]:
            by_name[b[3]].append(i)
    poi_by_name = defaultdict(list)
    for p in pois:
        poi_by_name[p['name']].append(p)
    removed = 0
    for name, idxs in by_name.items():
        if len(idxs) < 2:
            continue
        keep = set()
        for p in poi_by_name.get(name, []):
            best = min(idxs, key=lambda i: (centers[i][0] - p['x']) ** 2
                       + (centers[i][1] - p['z']) ** 2)
            if math.hypot(centers[best][0] - p['x'],
                          centers[best][1] - p['z']) <= 100:
                keep.add(best)
        if not keep:
            keep = {max(idxs, key=lambda i: areas[i])}
        for i in idxs:
            if i not in keep:
                buildings[i][3] = ''
                removed += 1
    print('duplicate building names removed', removed,
          'named buildings', sum(1 for b in buildings if b[3]))
    data['meta']['counts']['addrBlock'] = stats['block']
    data['meta']['counts']['addrTown'] = stats['town']
    data['meta']['addrSource'] = '国土交通省 位置参照情報 街区レベル24.0a（2025年）最寄り代表点（350m以内）'
    with open(map_path, 'w', encoding='utf-8') as f:
        f.write('window.MAPDATA=')
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';')
    print('written', map_path, os.path.getsize(map_path))
    out = os.path.join(BASE, 'data', 'poidata.js')
    with open(out, 'w', encoding='utf-8') as f:
        f.write('window.POIDATA=')
        json.dump({'meta': {'source': '© OpenStreetMap contributors（ODbL）', 'count': len(pois)},
                   'pois': pois}, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';')
    print('written', out, os.path.getsize(out))

if __name__ == '__main__':
    main()
