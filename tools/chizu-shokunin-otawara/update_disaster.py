#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""地図職人 〜大田原3D〜 災害データ更新スクリプト（Python標準ライブラリのみ）

大田原市分の災害情報を取得し、data/disasterdata.js を作り直します。
- 洪水浸水想定区域（想定最大規模／計画規模）：国土交通省ハザードマップポータルサイト
  （重ねるハザードマップ）配信タイル disaportaldata.gsi.go.jp
- 土砂災害警戒区域（急傾斜地の崩壊・土石流・地すべり）：同上
- 指定緊急避難場所・指定避難所：国土地理院「指定緊急避難場所・指定避難所データ」
  ダウンロードサイト hinanmap.gsi.go.jp（大田原市 09210_1.csv / 09210_2.csv）
- 地震被害想定シナリオ・過去災害・那須岳火山（模式図）：栃木県の公表資料等を
  まとめた「災害シミュレーション 栃木県版 Ver.20261207.1.00」（Snow Moon）から
  大田原市分を抽出した固定値（出典は各項目に明記）

取得済みの生データは data_raw/disaster に残り、再実行時は不足分だけ取得します。
最新に取り直したい場合は data_raw/disaster を削除してから実行してください。
各提供元の利用条件に従ってください。
使い方: python update_disaster.py [--interval 0.15]
制作: Snow Moon https://xsnowmoon.github.io/
"""
import argparse, base64, csv, io, json, math, os, struct, sys, time, urllib.request, zlib

BASE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(BASE, 'data_raw', 'disaster')
UA = {'User-Agent': 'SnowMoon-Otawara3D/1.0'}
BBOX = [139.91, 36.75, 140.28, 36.96]          # 大田原市を含む範囲（mapdata.js と同じ）
GW, GH = 1024, 722                              # 災害グリッド解像度（1セル約32m）

def download(url, path, interval=0):
    if os.path.exists(path) and os.path.getsize(path) > 0:
        return True
    os.makedirs(os.path.dirname(path), exist_ok=True)
    for _ in range(3):
        try:
            req = urllib.request.Request(url, headers=UA)
            d = urllib.request.urlopen(req, timeout=60).read()
            open(path, 'wb').write(d)
            time.sleep(interval)
            return True
        except Exception as e:
            if '404' in str(e):
                return False        # データの無いタイル
            print('取得失敗', url, e)
            time.sleep(3)
    return False

# ---------- PNG decode (stdlib) ----------
def read_png_rgba(path):
    d = open(path, 'rb').read()
    pos, idat, plte, trns = 8, b'', None, None
    w = h = bd = ct = None
    while pos < len(d):
        ln = struct.unpack('>I', d[pos:pos+4])[0]
        typ, data = d[pos+4:pos+8], d[pos+8:pos+8+ln]
        pos += 12 + ln
        if typ == b'IHDR':
            w, h, bd, ct = struct.unpack('>IIBB', data[:10])
        elif typ == b'PLTE':
            plte = data
        elif typ == b'tRNS':
            trns = data
        elif typ == b'IDAT':
            idat += data
    raw = zlib.decompress(idat)
    ch = {0: 1, 2: 3, 3: 1, 4: 2, 6: 4}[ct]
    stride = w * ch
    out = bytearray(); prev = bytearray(stride); i = 0
    for _y in range(h):
        f = raw[i]; i += 1
        line = bytearray(raw[i:i+stride]); i += stride
        for x in range(stride):
            a = line[x-ch] if x >= ch else 0
            b = prev[x]
            c = prev[x-ch] if x >= ch else 0
            if f == 1: line[x] = (line[x] + a) & 255
            elif f == 2: line[x] = (line[x] + b) & 255
            elif f == 3: line[x] = (line[x] + (a + b) // 2) & 255
            elif f == 4:
                p = a + b - c; pa, pb, pc = abs(p-a), abs(p-b), abs(p-c)
                pr = a if (pa <= pb and pa <= pc) else (b if pb <= pc else c)
                line[x] = (line[x] + pr) & 255
        out += line; prev = line
    px = []
    for i in range(0, len(out), ch):
        if ct == 6: px.append(tuple(out[i:i+4]))
        elif ct == 2: px.append(tuple(out[i:i+3]) + (255,))
        elif ct == 3:
            idx = out[i]
            px.append(tuple(plte[idx*3:idx*3+3]) + ((trns[idx] if trns and idx < len(trns) else 255),))
        else:
            px.append((out[i],) * 3 + (255,))
    return w, h, px

# ---------- hazard tiles ----------
FLOOD_COLORS = [           # 浸水深クラス 1..6（ハザードマップポータル凡例色）
    (247, 245, 169),       # 1: 0.5m未満
    (255, 216, 192),       # 2: 0.5〜3.0m
    (255, 183, 183),       # 3: 3.0〜5.0m
    (255, 145, 145),       # 4: 5.0〜10.0m
    (242, 133, 201),       # 5: 10.0〜20.0m
    (220, 122, 220),       # 6: 20.0m以上
]
DOSHA_LAYERS = [           # (タイル名, 警戒区域色, 特別警戒区域色, ビット警戒, ビット特別)
    ('05_kyukeishakeikaikuiki', (250, 230, 0), (250, 40, 0), 1, 2),      # 急傾斜地の崩壊
    ('05_dosekiryukeikaikuiki', (230, 200, 50), (165, 0, 33), 4, 8),     # 土石流
    ('05_jisuberikeikaikuiki', (255, 153, 0), None, 16, 32),             # 地すべり
]
Z = 13

def tile_xy(lon, lat, z=Z):
    n = 2 ** z
    return (int((lon + 180) / 360 * n),
            int((1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * n))

def fetch_tiles(layer, interval):
    x0, y0 = tile_xy(BBOX[0], BBOX[3])
    x1, y1 = tile_xy(BBOX[2], BBOX[1])
    got = 0
    for x in range(x0, x1 + 1):
        for y in range(y0, y1 + 1):
            p = os.path.join(RAW, layer, '%d_%d.png' % (x, y))
            if download('https://disaportaldata.gsi.go.jp/raster/%s/%d/%d/%d.png' % (layer, Z, x, y), p, interval):
                got += 1
    print(layer, 'tiles', got)
    return got

class TileSampler:
    def __init__(self, layer):
        self.layer = layer
        self.cache = {}
    def color_at(self, lon, lat):
        n = 2 ** Z
        wx = (lon + 180) / 360 * n * 256
        s = math.sin(math.radians(lat))
        wy = (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * n * 256
        tx, ty = int(wx // 256), int(wy // 256)
        key = (tx, ty)
        if key not in self.cache:
            p = os.path.join(RAW, self.layer, '%d_%d.png' % key)
            self.cache[key] = read_png_rgba(p) if os.path.exists(p) else None
        t = self.cache[key]
        if t is None:
            return None
        w, h, px = t
        return px[int(wy % 256) * w + int(wx % 256)]

def nearest_class(color, palette, max_dist=60):
    if color is None or color[3] < 128:
        return 0
    best, bd = 0, 1e9
    for i, c in enumerate(palette):
        d = (color[0]-c[0])**2 + (color[1]-c[1])**2 + (color[2]-c[2])**2
        if d < bd:
            bd, best = d, i + 1
    return best if bd <= max_dist * max_dist else 0

def build_grid(classify):
    grid = bytearray(GW * GH)
    for j in range(GH):
        lat = BBOX[3] - (BBOX[3] - BBOX[1]) * (j + 0.5) / GH
        for i in range(GW):
            lon = BBOX[0] + (BBOX[2] - BBOX[0]) * (i + 0.5) / GW
            grid[j * GW + i] = classify(lon, lat)
    return grid

def rle_b64(grid):
    out = bytearray()
    i = 0
    while i < len(grid):
        v = grid[i]; n = 1
        while i + n < len(grid) and grid[i + n] == v and n < 255:
            n += 1
        out += bytes((n, v)); i += n
    return base64.b64encode(bytes(out)).decode()

# ---------- shelters ----------
def fetch_shelters(interval):
    for suffix in ('09210_1', '09210_2'):
        download('https://hinanmap.gsi.go.jp/hinanjocp/defaultFtpData/csv/%s.csv' % suffix,
                 os.path.join(RAW, suffix + '.csv'), interval)
    download('https://hinanmap.gsi.go.jp/hinanjocp/defaultFtpData/publicHistoryCSV/publicHistoryListData.csv',
             os.path.join(RAW, 'publicHistoryListData.csv'), interval)

def build_shelters():
    updated = ''
    hist = os.path.join(RAW, 'publicHistoryListData.csv')
    if os.path.exists(hist):
        for line in open(hist, encoding='utf-8-sig', errors='replace'):
            if line.startswith('09210,'):
                parts = line.strip().split(',')
                if len(parts) > 3:
                    updated = parts[3]
    merged = {}
    type_cols = [('洪水', 1), ('崖崩れ、土石流及び地滑り', 2), ('地震', 4),
                 ('大規模な火事', 8), ('内水氾濫', 16), ('火山現象', 32),
                 ('高潮', 64), ('津波', 128)]
    p2 = os.path.join(RAW, '09210_2.csv')   # 指定緊急避難場所
    if os.path.exists(p2):
        for r in csv.DictReader(io.open(p2, encoding='utf-8-sig')):
            types = sum(bit for col, bit in type_cols if (r.get(col) or '').strip() == '1')
            key = (r['施設・場所名'], r['住所'])
            merged[key] = {'name': r['施設・場所名'], 'addr': r['住所'],
                           'lat': float(r['緯度']), 'lon': float(r['経度']),
                           'types': types, 'emergency': 1, 'shelter': 0,
                           'note': (r.get('備考') or '').strip()}
    # 同じ施設でも、緊急避難場所と避難所で名称の句読点や住所表記が
    # 異なる場合がある（例：大田原体育館、武道館／大田原体育館・武道館、
    # 片田集会所 片田572／片田630）。名称を正規化し、座標が100m以内なら
    # 同じ施設として統合する（重複ピン防止）。
    def norm_name(name):
        return ''.join(ch for ch in name if ch not in '、・ 　')
    def dist_m(a_lat, a_lon, b_lat, b_lon):
        return ((a_lat - b_lat) * 110540) ** 2 + ((a_lon - b_lon) * 89069) ** 2
    # 大田原市公式一覧（令和8年4月時点）の住所表記に合わせる
    addr_overrides = {
        '片田集会所': '栃木県大田原市片田630',
        '木佐美自治公民館': '栃木県大田原市木佐美278-2',
    }
    # 座標の裏取り修正（Ver.20261209-07）：国土地理院CSVの座標が実際の施設位置と
    # 食い違う2件を、住所地点・建物ポリゴン・地理院地図／航空写真で確認して修正。
    # 寒井本郷集会所：CSV座標は集落から約444m西の孤立建物。住所（寒井811-1）の
    #   地点は集落側で、周辺の番地（郵便局787-2、コンビニ1021）とも整合する。
    # 旧川西中学校：CSV座標は校庭南端の樹木帯。住所地点は校舎建物上。
    coord_overrides = {
        '寒井本郷集会所': (36.9127486, 140.1198853),
        '旧川西中学校': (36.8754528, 140.1150428),
    }
    # 名称の裏取り修正：黒羽向町1229は川西地区「奥沢自治公民館」であり、
    # 金田南「奥沢公民館（奥沢657-2）」とは別施設のため混同を避ける。
    name_overrides = {
        ('奥沢公民館', '栃木県大田原市黒羽向町1229'): '奥沢自治公民館',
    }
    p1 = os.path.join(RAW, '09210_1.csv')   # 指定避難所
    if os.path.exists(p1):
        for r in csv.DictReader(io.open(p1, encoding='utf-8-sig')):
            lat, lon = float(r['緯度']), float(r['経度'])
            hit = None
            for v in merged.values():
                if norm_name(v['name']) == norm_name(r['施設・場所名']) and \
                        dist_m(v['lat'], v['lon'], lat, lon) <= 100 ** 2:
                    hit = v
                    break
            if hit is not None:
                hit['shelter'] = 1
                if not hit['note']:
                    hit['note'] = (r.get('備考') or '').strip()
            else:
                key = (r['施設・場所名'], r['住所'])
                merged[key] = {'name': r['施設・場所名'], 'addr': r['住所'],
                               'lat': lat, 'lon': lon,
                               'types': 0, 'emergency': 0, 'shelter': 1,
                               'note': (r.get('備考') or '').strip()}
    for v in merged.values():
        if v['name'] in addr_overrides:
            v['addr'] = addr_overrides[v['name']]
        if v['name'] in coord_overrides:
            v['lat'], v['lon'] = coord_overrides[v['name']]
        key = (v['name'], v['addr'])
        if key in name_overrides:
            v['name'] = name_overrides[key]
    shelters = sorted(merged.values(), key=lambda s: s['name'])
    # 位置の自己点検：近接する同名施設が残っていないか警告する
    for i, a in enumerate(shelters):
        for b in shelters[i + 1:]:
            if norm_name(a['name']) == norm_name(b['name']) and \
                    dist_m(a['lat'], a['lon'], b['lat'], b['lon']) <= 100 ** 2:
                print('WARNING duplicate shelter pin:', a['name'], b['name'])
    print('shelters', len(shelters),
          'emergency', sum(s['emergency'] for s in shelters),
          'shelter', sum(s['shelter'] for s in shelters), 'updated', updated)
    return shelters, updated

# ---------- fixed scenario / event data (大田原市分) ----------
# 出典：栃木県「地震被害想定調査」（令和7・8年度）想定地震9シナリオの市町別建物被害
# （全壊・半壊棟数：液状化／揺れ／急傾斜地崩壊／合計）。災害シミュレーション栃木県版から抽出。
SCENARIOS = [
    {'name': '栃木県庁直下地震（M7.3）', 'm': 'M7.3', 'type': '直下型（県庁直下）',
     'liq': [19, 76], 'shake': [1, 122], 'slope': [0, 0], 'total': [20, 198]},
    {'name': '日本海溝・千島海溝周辺海溝型地震', 'm': 'Mw9.0', 'type': '海溝型',
     'liq': [27, 116], 'shake': [217, 2121], 'slope': [28, 64], 'total': [273, 2300]},
    {'name': '茨城県南部地震', 'm': 'M7.3', 'type': '直下型',
     'liq': [0, 0], 'shake': [0, 0], 'slope': [0, 0], 'total': [0, 0]},
    {'name': '関谷断層', 'm': 'M7.5', 'type': '活断層型',
     'liq': [21, 87], 'shake': [22, 683], 'slope': [3, 7], 'total': [47, 777]},
    {'name': '大久保断層', 'm': 'M7.0', 'type': '活断層型',
     'liq': [0, 0], 'shake': [0, 0], 'slope': [0, 0], 'total': [0, 0]},
    {'name': '内ノ籠断層', 'm': 'M6.8', 'type': '活断層型',
     'liq': [0, 0], 'shake': [0, 0], 'slope': [0, 0], 'total': [0, 0]},
    {'name': '片品川左岸断層', 'm': 'M6.8', 'type': '活断層型',
     'liq': [0, 0], 'shake': [0, 0], 'slope': [0, 0], 'total': [0, 0]},
    {'name': '白河西方断層帯', 'm': 'M7.0', 'type': '活断層型',
     'liq': [0, 0], 'shake': [0, 0], 'slope': [0, 0], 'total': [0, 0]},
    {'name': '深谷断層帯・綾瀬川断層（関東平野北西縁断層帯）', 'm': 'M7.9', 'type': '活断層型',
     'liq': [0, 0], 'shake': [0, 0], 'slope': [0, 1], 'total': [0, 0]},
]
EVENTS = {
    'eq2011': {'title': '2011年 東北地方太平洋沖地震（東日本大震災）', 'date': '2011年3月11日 14:46',
               'mag': 'Mw9.0', 'intensity': '6強',
               'note': '大田原市の最大震度は6強（湯津上）。気象庁の震度観測点の最大震度による。'},
    'ty2019': {'title': '2019年 令和元年東日本台風（台風第19号）', 'date': '2019年10月12日',
               'damage': [0, 0, 24],
               'note': '大田原市の被害：死者0人・全壊0棟・半壊等24棟（栃木県公表値の集計）。那珂川・箒川流域で浸水被害が発生した。'},
    'nasu': {'title': '那須岳 火山ハザード（模式図）', 'summit': [139.9628, 37.1172],
             'summitName': '茶臼岳山頂（1,915m）',
             'rings': [[0.5, '想定火口域（山頂から500m）'],
                       [1.5, '大きな噴石の到達範囲の目安（中規模の水蒸気噴火）'],
                       [4.0, '大きな噴石の到達範囲の目安（マグマ噴火）']],
             'note': '気象庁「那須岳の噴火警戒レベル判定基準」および那須岳火山防災マップ（平成26年）に基づく模式表示。公式のハザードマップそのものではない。大田原市域は山頂から約17km以上離れている。'},
}

def main():
    ap = argparse.ArgumentParser(description='大田原3D地図 災害データ更新')
    ap.add_argument('--interval', type=float, default=0.15, help='取得間隔（秒）')
    ap.add_argument('--skip-fetch', action='store_true', help='取得済み生データだけで再構築')
    args = ap.parse_args()
    interval = max(0.05, args.interval)
    if not args.skip_fetch:
        print('災害データを取得しています（不足分のみ）...')
        for layer in ('01_flood_l2_shinsuishin_data', '01_flood_l1_shinsuishin_newlegend_data'):
            fetch_tiles(layer, interval)
        for layer, _a, _b, _c, _d in DOSHA_LAYERS:
            fetch_tiles(layer, interval)
        fetch_shelters(interval)
    print('災害グリッドを構築しています...')
    flood_max = TileSampler('01_flood_l2_shinsuishin_data')
    flood_plan = TileSampler('01_flood_l1_shinsuishin_newlegend_data')
    g_max = build_grid(lambda lon, lat: nearest_class(flood_max.color_at(lon, lat), FLOOD_COLORS))
    g_plan = build_grid(lambda lon, lat: nearest_class(flood_plan.color_at(lon, lat), FLOOD_COLORS))
    samplers = [(TileSampler(layer), warn, special, bw, bs) for layer, warn, special, bw, bs in DOSHA_LAYERS]
    def dosha_class(lon, lat):
        v = 0
        for s, warn, special, bw, bs in samplers:
            c = s.color_at(lon, lat)
            if c is None or c[3] < 128:
                continue
            pal = [warn] + ([special] if special else [])
            k = nearest_class(c, pal, 70)
            if k == 1:
                v |= bw
            elif k == 2:
                v |= bs
        return v
    g_dosha = build_grid(dosha_class)
    for name, g in (('floodMax', g_max), ('floodPlan', g_plan), ('dosha', g_dosha)):
        nz = sum(1 for v in g if v)
        print(name, 'cells', nz, 'max', max(g))
    shelters, updated = build_shelters()
    data = {
        'meta': {
            'bbox': BBOX, 'w': GW, 'h': GH,
            'floodClasses': ['0.5m未満', '0.5〜3.0m', '3.0〜5.0m', '5.0〜10.0m', '10.0〜20.0m', '20.0m以上'],
            'shelterUpdated': updated,
            'sources': [
                '洪水浸水想定区域・土砂災害警戒区域：国土交通省ハザードマップポータルサイト（重ねるハザードマップ）配信データを加工して作成（取得日はREADME参照）',
                '指定緊急避難場所・指定避難所：国土地理院「指定緊急避難場所・指定避難所データ」を加工して作成',
                '地震被害想定：栃木県「地震被害想定調査」（令和7・8年度）',
                '過去災害：気象庁・栃木県公表値',
            ],
        },
        'floodMax': rle_b64(g_max),
        'floodPlan': rle_b64(g_plan),
        'dosha': rle_b64(g_dosha),
        'shelters': shelters,
        'scenarios': SCENARIOS,
        'events': EVENTS,
    }
    out = os.path.join(BASE, 'data', 'disasterdata.js')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, 'w', encoding='utf-8') as f:
        f.write('window.DISASTERDATA=')
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';')
    print('written', out, os.path.getsize(out))

if __name__ == '__main__':
    main()
