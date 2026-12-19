#!/bin/bash
cd "$(dirname "$0")"
echo "地域チラシ価格ランキング データ更新"
echo "チラシを収集して chirashi-data.json を作り直します。"
echo "※Macではシステムの python3 を使用します。"
echo "※Macでは価格抽出（OCR）に別途 tesseract と pdftoppm が必要です（同梱ツールはWindows用）。無い場合はチラシ情報のみ更新されます。"
echo "※途中で止めたい場合は Ctrl+C。完了したチェーン分は保存され、そのまま使えます。"
python3 chirashi-collect.py
echo ""
echo "終了しました。chirashi-ranking.html を開いて確認してください。"
read -p "Enterキーで終了します"
