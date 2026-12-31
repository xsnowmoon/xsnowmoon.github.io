import argparse, csv, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from tantei_common import *

def main():
    p=argparse.ArgumentParser(description="お悔やみ情報を収集します")
    p.add_argument("--region",default="all"); p.add_argument("--max-pages",type=int,default=3); p.add_argument("--skip-collect",action="store_true")
    a=p.parse_args(); name,prefs=region_prefs(a.region)
    if prefs and "栃木県" not in prefs:
        print("お悔やみの収集対象は栃木県のみです。対象地域外のため0件です")
        write_payload("okuyami","お悔やみ",a.region,[]); return 0
    lock_category("okuyami")
    if not a.skip_collect and run_original("okuyami-shokunin-collect.py",["--max-pages",a.max_pages]) != 0:
        return collect_failed("お悔やみ")
    src=HERE/"original"/"data"/"okuyami-data.json"
    if not src.exists(): print("収集結果がありません: "+str(src),file=sys.stderr); return 1
    d=json.loads(src.read_text(encoding="utf-8")); items=[]
    for r in d.get("records",[]):
        venue=str(r.get("venue") or "").strip(); muni=str(r.get("municipality") or "")
        addr="栃木県"+muni
        coord=geocode_fallback([addr+venue,addr,"栃木県"])
        summary=" ".join(x for x in [str(r.get("funeral_label") or ""),str(r.get("funeral_text") or r.get("funeral_at") or ""),venue] if x)
        items.append({"name":venue or (muni+"（斎場未定）"),"pref":"栃木県","address":addr,"lat":coord[0] if coord else None,"lng":coord[1] if coord else None,"summary":summary or "お悔やみ情報","date":r.get("funeral_at") or r.get("death_date") or "","municipality":muni})
    write_payload("okuyami","お悔やみ",a.region,items); return 0
if __name__=="__main__": sys.exit(main())
