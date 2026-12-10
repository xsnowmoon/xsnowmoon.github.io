#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""地図職人 〜大田原3D〜 PM2.5・花粉データ更新（Python標準ライブラリのみ）

Open-Meteo Air Quality API（無料・キー不要、CAMS大気質モデル）から大田原市内
5地点のPM2.5予測（3日分・1時間ごと）を取得し、data/airdata.js を作ります。
花粉（pollen）も同じAPIで試みますが、日本では値が提供されない場合があります。
その場合は「取得不可」として記録し、画面では季節の目安と公式リンク案内を表示します。

使い方: python update_air.py
制作: Snow Moon https://xsnowmoon.github.io/
"""
import datetime, json, os, urllib.parse, urllib.request

BASE = os.path.dirname(os.path.abspath(__file__))
UA = {'User-Agent': 'SnowMoon-Otawara3D/1.0'}
POINTS = [
    ('大田原市街地', 36.871, 140.015),
    ('黒羽地区', 36.862, 140.125),
    ('湯津上地区', 36.826, 140.108),
    ('東部・八溝山系', 36.855, 140.190),
    ('北部・蜂巣', 36.887, 140.097),
]

def main():
    points = []
    pollen_available = False
    for name, lat, lon in POINTS:
        q = urllib.parse.urlencode({
            'latitude': lat, 'longitude': lon,
            'hourly': 'pm2_5,pm10,grass_pollen,birch_pollen,alder_pollen,mugwort_pollen,ragweed_pollen',
            'forecast_days': 3, 'timezone': 'Asia/Tokyo'})
        url = 'https://air-quality-api.open-meteo.com/v1/air-quality?' + q
        req = urllib.request.Request(url, headers=UA)
        d = json.loads(urllib.request.urlopen(req, timeout=60).read().decode())
        h = d.get('hourly', {})
        pollen = {}
        for k in ('grass_pollen', 'birch_pollen', 'alder_pollen', 'mugwort_pollen', 'ragweed_pollen'):
            vals = [v for v in h.get(k, []) if v is not None]
            if vals:
                pollen_available = True
                pollen[k] = max(vals)
        pm = h.get('pm2_5', [])
        days = {}
        for t, v in zip(h.get('time', []), pm):
            if v is None:
                continue
            day = t[:10]
            days.setdefault(day, []).append(v)
        daily = [{'date': day, 'max': max(vs), 'avg': round(sum(vs) / len(vs), 1)}
                 for day, vs in sorted(days.items())]
        points.append({'name': name, 'lat': lat, 'lon': lon,
                       'times': h.get('time', []), 'pm25': pm,
                       'pm10': h.get('pm10', []), 'daily': daily, 'pollenMax': pollen})
        print(name, 'pm2.5 daily', daily, 'pollen', pollen)
    data = {
        'meta': {
            'fetchedAt': datetime.datetime.now().strftime('%Y-%m-%d %H:%M'),
            'source': 'Open-Meteo Air Quality API（CAMS大気質モデル予測）',
            'pollenAvailable': pollen_available,
            'note': 'PM2.5はモデル予測値で、実測値ではありません。環境基準は日平均35μg/m³以下です。'
                    '花粉は日本ではこのAPIで値が提供されないため、季節の目安と公式リンクで案内します。',
        },
        'points': points,
    }
    out = os.path.join(BASE, 'data', 'airdata.js')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, 'w', encoding='utf-8') as f:
        f.write('window.AIRDATA=')
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';')
    print('written', out, os.path.getsize(out), 'pollenAvailable', pollen_available)

if __name__ == '__main__':
    main()
