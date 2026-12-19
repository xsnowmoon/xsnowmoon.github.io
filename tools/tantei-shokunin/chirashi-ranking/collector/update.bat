@echo off
chcp 932 >nul
cd /d %~dp0
echo 地域チラシ価格ランキング データ更新
echo チラシを収集して chirashi-data.json を作り直します。
echo ※Windowsでは同梱Pythonを使うため、Pythonのインストールは不要です。
echo ※価格抽出（OCR）用の tesseract と pdftoppm も同梱しているため、別途インストールは不要です。
echo ※途中で止めたい場合は Ctrl+C。完了したチェーン分は保存され、そのまま使えます。

rem Pythonを探す：同梱Python → py → python → python3 の順
set PY=
set PY_LABEL=
if exist "%~dp0..\..\python\python.exe" "%~dp0..\..\python\python.exe" -c "import sys, ssl, urllib.request" >nul 2>nul && set "PY=%~dp0..\..\python\python.exe" && set "PY_LABEL=同梱Python（インストール不要）"
if not defined PY if exist "%~dp0..\python\python.exe" "%~dp0..\python\python.exe" -c "import sys, ssl, urllib.request" >nul 2>nul && set "PY=%~dp0..\python\python.exe" && set "PY_LABEL=同梱Python（インストール不要）"
if not defined PY py -c "import sys, ssl, urllib.request" >nul 2>nul && set PY=py && set PY_LABEL=py
if not defined PY python -c "import sys, ssl, urllib.request" >nul 2>nul && set PY=python && set PY_LABEL=python
if not defined PY python3 -c "import sys, ssl, urllib.request" >nul 2>nul && set PY=python3 && set PY_LABEL=python3
if not defined PY goto nopython

echo %PY_LABEL% で収集を開始します。
"%PY%" chirashi-collect.py %*
if errorlevel 1 goto failed
echo.
echo 終了しました。chirashi-ranking.html を開いて確認してください。
pause
exit /b 0

:nopython
echo.
echo Pythonが見つかりませんでした。
echo 通常はZIPに同梱された python フォルダのPythonで動くため、インストールは不要です。
echo 次の点を確認してください。
echo   1. ZIPの中身をすべて展開し、ルートの python フォルダ（chirashi-ranking の2つ上）があるか
echo   2. python フォルダの中に python.exe があるか
echo 見つからない場合は、https://www.python.org/ からPythonをインストールし、
echo インストール画面の「Add python.exe to PATH」にチェックを入れてください。
pause
exit /b 1

:failed
echo.
echo 収集にエラーがありました。上のメッセージを確認してください。
pause
exit /b 1
