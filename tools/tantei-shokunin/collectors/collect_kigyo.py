import argparse, csv, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from tantei_common import *

import os, io, urllib.request, zipfile
def main():
    p=argparse.ArgumentParser(description="企業情報を収集・変換します")
    p.add_argument("--region",default="all"); p.add_argument("--days",type=int,default=30); p.add_argument("--limit",type=int,default=20); p.add_argument("--skip-collect",action="store_true")
    a=p.parse_args()
    work=WORK/"kigyo-data"; work.mkdir(parents=True,exist_ok=True)
    lock_category("kigyo")
    collect_ok=True
    if not a.skip_collect:
        rc=run_original("kigyo-shokunin-collect.py",["--data-dir",work,"--days",a.days,"--limit",a.limit])
        collect_ok = rc==0
        if rc!=0: print("企業情報の収集に失敗しました。EDINET APIキー（環境変数 EDINET_API_KEY、または collectors/original/config.txt）を確認してください",file=sys.stderr)
    csv_path=WORK/"kigyo-map.csv"
    if collect_ok and (work/"xbrl").is_dir() and any((work/"xbrl").glob("*.zip")):
        collect_ok = run_original("kigyo-shokunin-convert.py",["--data-dir",work,"--preset","map","--geocode","--output",csv_path])==0
    items=[]
    if collect_ok and csv_path.exists():
        with csv_path.open(encoding="utf-8-sig",newline="") as f:
            for r in csv.DictReader(f):
                addr=str(r.get("本店所在地") or "")
                try: lat=float(r["緯度"]); lng=float(r["経度"])
                except Exception:
                    c=geocode(addr); lat,lng=(c if c else (None,None))
                summary=" ".join(x for x in [str(r.get("業種") or ""),("売上高 "+str(r.get("売上高"))) if r.get("売上高") else ""] if x)
                items.append({"name":r.get("会社名"),"pref":pref_of(addr),"address":addr,"lat":lat,"lng":lng,"summary":summary or "企業情報","industry":r.get("業種") or "","sales":r.get("売上高") or ""})
                fac=str(r.get("主要設備所在地") or "")
                for line in [s.strip() for s in fac.replace("；","\n").replace(";","\n").splitlines() if s.strip()]:
                    c=geocode(line)
                    items.append({"name":str(r.get("会社名") or "")+"（設備）","pref":pref_of(line),"address":line,"lat":c[0] if c else None,"lng":c[1] if c else None,"summary":"主要設備所在地","industry":r.get("業種") or ""})
    else:
        print("変換済みCSVがありません。先に収集（EDINET APIキーが必要）を行ってください",file=sys.stderr)

    if not items:
        print("EDINETコード一覧（APIキー不要の公開データ）から会社所在地を取得します")
        try:
            zpath=WORK/"Edinetcode.zip"
            if not zpath.exists():
                req=urllib.request.Request("https://disclosure2dl.edinet-fsa.go.jp/searchdocument/codelist/Edinetcode.zip",headers={"User-Agent":"tantei-shokunin/1.0"})
                zpath.write_bytes(urllib.request.urlopen(req,timeout=60).read())
            z=zipfile.ZipFile(zpath); raw=z.read(z.namelist()[0]).decode("cp932",errors="replace")
            rows=list(csv.DictReader(io.StringIO("\n".join(raw.splitlines()[1:]))))
            name,prefs=region_prefs(a.region); attempts=0
            for r in rows:
                if len(items)>=max(a.limit,1) or attempts>=300: break
                addr=str(r.get("所在地") or "").strip(); comp=str(r.get("提出者名") or "").strip()
                if not addr or not comp: continue
                attempts+=1
                found=geocode_full(addr)
                if not found: continue
                lat,lng,title=found; pref=pref_of(title) or pref_of(addr)
                if prefs and pref not in prefs: continue
                items.append({"name":comp,"pref":pref,"address":title or addr,"lat":lat,"lng":lng,"summary":str(r.get("提出者業種") or "企業情報"),"industry":r.get("提出者業種") or ""})
        except Exception as exc:
            print("EDINETコード一覧の取得に失敗しました: "+str(exc),file=sys.stderr)
            return collect_failed("企業情報")
    write_payload("kigyo","企業情報",a.region,items); return 0
if __name__=="__main__": sys.exit(main())
