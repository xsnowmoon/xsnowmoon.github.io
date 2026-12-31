"""防犯カメラ設置場所（公開範囲）の収集スクリプト（雛形）。

collect() に実際の収集先への接続を実装してください。
戻り値は dict のリストです（name, pref, address, lat, lng, summary）。
None のままなら何も書き出さず、既存の data ファイルは変更しません。
"""
import argparse
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from tantei_common import *

CATEGORY = "camera"
LABEL = "防犯カメラ設置場所（公開範囲）"


def collect(prefs):
    return None


def main():
    parser = argparse.ArgumentParser(description=LABEL + "の情報を収集します")
    parser.add_argument("--region", default="all", help="地域コード、地域名または都道府県名")
    args = parser.parse_args()
    lock_category(CATEGORY)
    items = collect(region_prefs(args.region)[1])
    if items is None:
        print(LABEL + ": 収集先は準備中です（データは変更していません）")
        return 0
    write_payload(CATEGORY, LABEL, args.region, items)
    return 0


if __name__ == "__main__":
    sys.exit(main())
