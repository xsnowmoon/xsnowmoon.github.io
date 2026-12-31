import argparse, csv, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from tantei_common import *

def main():
    p=argparse.ArgumentParser(description="予想競艇を収集します")
    p.add_argument("--region",default="all"); p.add_argument("--limit-races",type=int,default=24); p.add_argument("--days",type=int,default=2); p.add_argument("--skip-collect",action="store_true")
    a=p.parse_args()
    work=WORK/"kyotei"; work.mkdir(parents=True,exist_ok=True)
    data=work/"data.json"
    lock_category("kyotei")
    if not a.skip_collect and run_original("yosou-kyoutei-collect.py",["--data",data,"--upcoming","--days",a.days,"--limit-races",a.limit_races]) != 0:
        return collect_failed("予想競艇")
    items=[]
    if data.exists():
        d=json.loads(data.read_text(encoding="utf-8"))
        groups={}
        for r in d.get("upcoming",[])+d.get("results",[]):
            v=str(r.get("venue") or "").strip()
            if v: groups.setdefault(v,[]).append(r)
        for v,rows in groups.items():
            rows.sort(key=lambda r:(str(r.get("date") or ""),r.get("race_no") or 0))
            first=rows[0]
            summary=str(first.get("date") or "")+" "+str(len(rows))+"レース "+str(first.get("title") or first.get("name") or "")
            it=venue_item(v,summary.strip(),"kyotei"); it["date"]=first.get("date") or ""; it["races"]=len(rows)
            items.append(it)
    else:
        print("収集結果がありません: "+str(data),file=sys.stderr)
        return collect_failed("予想競艇")
    write_payload("kyotei","予想競艇",a.region,items); return 0
if __name__=="__main__": sys.exit(main())
