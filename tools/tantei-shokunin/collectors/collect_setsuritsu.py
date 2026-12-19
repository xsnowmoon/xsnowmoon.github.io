import argparse
import json
from pathlib import Path

CATEGORY = "setsuritsu"
LABEL = "会社の設立・移転・解散"
REGIONS = {'全国': [], '北海道': ['北海道'], '東北': ['青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県'], '関東': ['茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県'], '中部': ['新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県', '静岡県', '愛知県'], '近畿': ['三重県', '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県'], '中国': ['鳥取県', '島根県', '岡山県', '広島県', '山口県'], '四国': ['徳島県', '香川県', '愛媛県', '高知県'], '九州': ['福岡県', '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県'], '沖縄': ['沖縄県']}
SAMPLE_ITEMS = [('サンプル設立会社A', '栃木県', '栃木県宇都宮市（サンプル）', 36.555, 139.883, '会社設立サンプル'), ('サンプル移転会社B', '東京都', '東京都港区（サンプル）', 35.658, 139.751, '会社移転サンプル'), ('サンプル解散会社C', '福岡県', '福岡県福岡市（サンプル）', 33.59, 130.402, '会社解散サンプル')]

REGION_CODES = {"all": "全国", "hokkaido": "北海道", "tohoku": "東北", "kanto": "関東", "chubu": "中部", "kinki": "近畿", "chugoku": "中国", "shikoku": "四国", "kyushu": "九州", "okinawa": "沖縄"}
PREF_LIST = ['北海道', '青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県', '茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県', '新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県', '静岡県', '愛知県', '三重県', '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県', '鳥取県', '島根県', '岡山県', '広島県', '山口県', '徳島県', '香川県', '愛媛県', '高知県', '福岡県', '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県']

def collect(region):
    if region in REGION_CODES:
        region = REGION_CODES[region]
    elif region.startswith("pref") and region[4:].isdigit():
        i = int(region[4:]) - 1
        if 0 <= i < len(PREF_LIST):
            region = PREF_LIST[i]
    prefs = REGIONS.get(region)
    if prefs is None:
        prefs = [region]
    items = [dict(zip(("name", "pref", "address", "lat", "lng", "summary"), row)) for row in SAMPLE_ITEMS]
    if prefs:
        items = [it for it in items if it["pref"] in prefs]
    return items


def main():
    parser = argparse.ArgumentParser(description=LABEL + "の情報を収集します")
    parser.add_argument("--region", default="全国", help="地域名または都道府県名")
    args = parser.parse_args()
    items = collect(args.region)
    out = Path(__file__).resolve().parent.parent / "data" / (CATEGORY + ".json")
    out.parent.mkdir(parents=True, exist_ok=True)
    payload = {"category": CATEGORY, "region": args.region, "items": items}
    out.write_text(json.dumps(payload, ensure_ascii=False, indent=1), encoding="utf-8")
    js_out = out.with_suffix(".js")
    js_out.write_text("window.__tanteiCollected=window.__tanteiCollected||{};window.__tanteiCollected[" + json.dumps(CATEGORY) + "]=" + json.dumps(payload, ensure_ascii=False) + ";\n", encoding="utf-8")
    print(LABEL + ": " + str(len(items)) + "件を " + str(out) + " に書き出しました")


if __name__ == "__main__":
    main()
