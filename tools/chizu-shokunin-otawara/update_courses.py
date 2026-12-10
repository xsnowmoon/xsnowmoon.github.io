#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""地図職人 〜大田原3D〜 コースデータ生成
サイクリング／ドライブコースを公開情報から再現し data/coursedata.js を作る。
- やまなみ周遊80/90/66/102: 白河市公式ページがリンクする Google My Maps (KML) の実ルート
- その他: 公式・公開情報に載る経由地を Nominatim で位置特定し、OSRM で道路沿いに結んだ近似再現
出典は各コースに明記。確認できないコースは入れない。
"""
import json, math, os, re, time, urllib.parse, urllib.request

BASE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(BASE, 'data_raw', 'courses')
os.makedirs(RAW, exist_ok=True)
UA = {'User-Agent': 'SnowMoon-Otawara3D/1.0 (course data builder)'}

def fetch(url, path=None):
    if path and os.path.exists(path) and os.path.getsize(path) > 500:
        return open(path, 'rb').read()
    req = urllib.request.Request(url, headers=UA)
    data = urllib.request.urlopen(req, timeout=60).read()
    if path:
        open(path, 'wb').write(data)
    time.sleep(1.1)
    return data

def simplify(pts, tol_m=22):
    if len(pts) < 3:
        return pts
    kx = 88886.0; kz = 110540.0
    out = [pts[0]]
    for p in pts[1:-1]:
        q = out[-1]
        if math.hypot((p[0]-q[0])*kx, (p[1]-q[1])*kz) >= tol_m:
            out.append(p)
    out.append(pts[-1])
    return out

def parse_kml(data):
    text = data.decode('utf-8', 'replace')
    lines, spots = [], []
    for pm in re.findall(r'<Placemark>(.*?)</Placemark>', text, re.S):
        name = re.search(r'<name>(.*?)</name>', pm, re.S)
        name = re.sub(r'<[^>]+>', '', name.group(1)).strip() if name else ''
        for ls in re.findall(r'<LineString>(.*?)</LineString>', pm, re.S):
            m = re.search(r'<coordinates>(.*?)</coordinates>', ls, re.S)
            if not m:
                continue
            pts = []
            for tok in m.group(1).split():
                parts = tok.split(',')
                if len(parts) >= 2:
                    pts.append([round(float(parts[0]), 6), round(float(parts[1]), 6)])
            if len(pts) > 1:
                lines.append(pts)
        if '<Point>' in pm:
            m = re.search(r'<coordinates>(.*?)</coordinates>', pm, re.S)
            if m and name:
                parts = m.group(1).strip().split(',')
                if len(parts) >= 2:
                    spots.append({'name': name, 'lon': round(float(parts[0]), 6),
                                  'lat': round(float(parts[1]), 6)})
    # 最も長いラインを本ルートとする（区間分割されている場合は全て保持）
    return lines, spots

YAMANAMI = []  # 大田原のみ版では使わない

# 経由地（公開情報に明記された地点のみ）で近似再現するコース
WAYPOINT_COURSES = [
    dict(id='bike-kenpoku-otawara', type='bike',
         name='県北モデルルート 大田原区間（水遊園〜黒羽〜雲巌寺・近似再現）',
         official='栃木県 県北地域モデルルート（案）の大田原市内観光地を結ぶ区間',
         source='栃木県「県北地域モデルルート（案）」資料の観光地（なかがわ水遊園・黒羽城址公園・雲巌寺）',
         url='https://www.pref.tochigi.lg.jp/c09/jitensya/documents/1_04_shiryou1.pdf',
         profile='bike',
         waypoints=['なかがわ水遊園 大田原市', '黒羽城址公園 大田原市', '雲巌寺 大田原市']),
    dict(id='drive-otawara', type='drive',
         name='大田原ドライブ（市役所〜黒羽城址〜雲巌寺〜水遊園）',
         official='当アプリ作成の巡回コース（経由地は公開観光情報）',
         source='大田原市観光協会等の公開観光情報の観光地を結んだ巡回コース',
         url='https://www.ohtawara.info/',
         profile='driving',
         waypoints=['大田原市役所 大田原市', '黒羽城址公園 大田原市', '雲巌寺 大田原市',
                    'なかがわ水遊園 大田原市']),
    dict(id='tour-kurobane', type='tour',
         name='黒羽観光巡り（黒羽城址〜雲巌寺）',
         official='当アプリ作成の巡回コース（経由地は公開観光情報）',
         source='大田原市観光協会等の公開観光情報の観光地を結んだ巡回コース',
         url='https://www.ohtawara.info/',
         profile='driving',
         waypoints=['黒羽城址公園 大田原市', '芭蕉の館 大田原市', '雲巌寺 大田原市']),
    dict(id='walk-kurobane', type='walk',
         name='黒羽 芭蕉の道 散歩コース（大田原市）',
         official='当アプリ作成の散歩コース',
         source='芭蕉の道・黒羽城址公園周辺（大田原市観光情報）を結んだ散歩コース',
         url='https://www.ohtawara.info/',
         profile='foot',
         waypoints=['黒羽城址公園 大田原市', '芭蕉の館 大田原市', '黒羽城址公園 大田原市']),
    dict(id='walk-ryujo', type='walk',
         name='龍城公園 散歩コース（大田原市）',
         official='当アプリ作成の散歩コース',
         source='龍城公園（大田原市）周辺を結んだ散歩コース',
         url='https://www.ohtawara.info/',
         profile='foot',
         waypoints=['龍城公園 大田原市', '大田原市役所 大田原市', '龍城公園 大田原市']),
]

MANUAL_GEO = {  # Nominatimで引けない地点（公開情報の座標）
    '黒羽城址公園 大田原市': [140.121619, 36.869648],
}
def geocode(q):
    if q in MANUAL_GEO:
        return MANUAL_GEO[q]
    variants = [q, q.split(' ')[0] + ' 栃木県', q.split(' ')[0] + ' 福島県', q.rsplit(' ', 1)[0]]
    for v in variants:
        cache = os.path.join(RAW, 'geo_' + re.sub(r'[^\w]+', '_', v) + '.json')
        url = 'https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + urllib.parse.quote(v)
        try:
            arr = json.loads(fetch(url, cache))
        except Exception:
            arr = []
        if arr:
            lon, lat = float(arr[0]['lon']), float(arr[0]['lat'])
            if 139.4 <= lon <= 140.7 and 36.5 <= lat <= 37.5:
                return [round(lon, 6), round(lat, 6)]
    raise RuntimeError('geocode failed: ' + q)

def osrm(profile, pts, cid):
    cache = os.path.join(RAW, 'osrm_' + cid + '.json')
    coords = ';'.join(f'{p[0]},{p[1]}' for p in pts)
    url = f'https://router.project-osrm.org/route/v1/{profile}/{coords}?overview=full&geometries=geojson'
    obj = {}
    for attempt in range(4):
        try:
            obj = json.loads(fetch(url, cache))
            break
        except Exception as e:
            print('OSRM retry', cid, e)
            time.sleep(6)
    if obj.get('code') != 'Ok' or not obj.get('routes'):
        if profile != 'driving':
            return osrm('driving', pts, cid + '-drive')
        raise RuntimeError('OSRM failed: ' + cid + ' ' + str(obj.get('code')))
    line = [[round(x, 6), round(y, 6)] for x, y in obj['routes'][0]['geometry']['coordinates']]
    return line

def main():
    courses = []
    for cid, name, mid, official in YAMANAMI:
        url = f'https://www.google.com/maps/d/kml?mid={mid}&forcekml=1'
        data = fetch(url, os.path.join(RAW, cid + '.kml'))
        lines, spots = parse_kml(data)
        lines = [simplify(l) for l in lines if len(l) > 1]
        print(cid, 'lines', len(lines), 'points', sum(len(l) for l in lines), 'spots', len(spots))
        courses.append(dict(
            id=cid, type='bike', name=name, official=official,
            source='那須白河西郷サイクルツーリズム推進協議会（白河市公式ページ掲載ルート／Google My Maps実ルート）',
            url='https://www.city.shirakawa.fukushima.jp/page/page008798.html',
            exact=True, lines=lines, spots=spots[:40]))
    # 芭蕉句碑10か所巡り（座標はアプリ内BASHOデータ＝大田原市等の公開情報由来）
    appjs = open(os.path.join(BASE, 'js', 'app.js'), encoding='utf-8').read()
    basho = re.findall(r"\{name:'([^']+)',place:'([^']+)',lat:([0-9.]+),lon:([0-9.]+)", appjs)
    if len(basho) >= 10:
        pts = [[float(b[3]), float(b[2])] for b in basho[:10]]
        line = simplify(osrm('bike', pts, 'basho10'))
        spots = [{'name': b[0] + '（' + b[1] + '）', 'lon': float(b[3]), 'lat': float(b[2])} for b in basho[:10]]
        print('basho10 points', len(line))
        courses.append(dict(id='basho10', type='tour',
                            name='芭蕉句碑10か所巡り（大田原市・黒羽〜雲巌寺）',
                            official='句碑10か所を順に結ぶ巡回コース（当アプリ作成）',
                            source='大田原市内の芭蕉句碑10か所（アプリ収録データ）を道路沿いに結んだコース',
                            url='https://www.ohtawara.info/', exact=False,
                            lines=[line], spots=spots))
    for c in WAYPOINT_COURSES:
        pts = [geocode(q) for q in c['waypoints']]
        line = simplify(osrm(c['profile'], pts, c['id']))
        spots = [{'name': q.rsplit(' ', 1)[0], 'lon': p[0], 'lat': p[1]}
                 for q, p in zip(c['waypoints'], pts)]
        print(c['id'], 'points', len(line))
        courses.append(dict(id=c['id'], type=c['type'], name=c['name'],
                            official=c['official'], source=c['source'], url=c['url'],
                            exact=False, lines=[line], spots=spots))
    out = dict(meta=dict(generated=time.strftime('%Y-%m-%d'),
                         note='公開情報の経由地を道路沿いに結んだ近似再現です。'),
               courses=courses)
    path = os.path.join(BASE, 'data', 'coursedata.js')
    with open(path, 'w', encoding='utf-8') as f:
        f.write('window.COURSEDATA=')
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';\n')
    print('wrote', path, os.path.getsize(path), 'bytes,', len(courses), 'courses')

if __name__ == '__main__':
    main()
