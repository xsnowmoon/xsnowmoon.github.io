import argparse, csv, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from tantei_common import *

def main():
    p=argparse.ArgumentParser(description="予想職人（競馬）を収集します")
    p.add_argument("--region",default="all"); p.add_argument("--limit-races",type=int,default=24); p.add_argument("--skip-collect",action="store_true")
    a=p.parse_args()
    work=WORK/"yosou-data"; work.mkdir(parents=True,exist_ok=True)
    lock_category("yosou")
    if not a.skip_collect and run_original("yosou-shokunin-collect.py",["--data",work,"--upcoming","--limit-races",a.limit_races]) != 0:
        return collect_failed("予想職人（競馬）")
    items=[]; groups={}
    for fname in ("upcoming.csv","results.csv"):
        src=work/fname
        if not src.exists(): continue
        with src.open(encoding="utf-8-sig",newline="") as f:
            for r in csv.DictReader(f):
                v=str(r.get("venue") or "").strip()
                if v: groups.setdefault(v,[]).append(r)
        if groups: break
    for v,rows in groups.items():
        first=rows[0]
        summary=str(first.get("date") or "")+" "+str(len(rows))+"レース "+str(first.get("name") or "")
        it=venue_item(v+"競馬場",summary.strip(),"yosou"); it["date"]=first.get("date") or ""; it["races"]=len(rows)
        items.append(it)
    if not items:
        print("収集結果がありません: "+str(work),file=sys.stderr)
        return collect_failed("予想職人（競馬）")
    write_payload("yosou","予想職人（競馬）",a.region,items); return 0
if __name__=="__main__": sys.exit(main())
