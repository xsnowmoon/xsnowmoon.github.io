import argparse, csv, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from tantei_common import *

def main():
    p=argparse.ArgumentParser(description="官報破産情報を収集します")
    p.add_argument("--region",default="all"); p.add_argument("--days",type=int,default=3); p.add_argument("--skip-collect",action="store_true")
    a=p.parse_args()
    work=WORK/"kanpo"; work.mkdir(parents=True,exist_ok=True)
    lock_category("kanpo")
    if not a.skip_collect and run_original("kanpo-hasan-collect.py",["--data",work,"--days",a.days]) != 0:
        return collect_failed("官報破産")
    src=work/"notices.jsonl"; items=[]
    if src.exists():
        for line in src.read_text(encoding="utf-8").splitlines():
            if not line.strip(): continue
            r=json.loads(line); addr=str(r.get("address") or "")
            coord=geocode(addr) if addr else None
            summary=" ".join(str(x) for x in [r.get("date"),r.get("category"),r.get("court"),r.get("case_no")] if x)
            items.append({"name":r.get("debtor") or "破産者","pref":pref_of(addr),"address":addr,"lat":coord[0] if coord else None,"lng":coord[1] if coord else None,"summary":summary,"date":r.get("date") or "","court":r.get("court") or ""})
    else:
        print("公告データがまだありません（OCR未抽出の可能性があります）: "+str(src),file=sys.stderr)
        return collect_failed("官報破産")
    write_payload("kanpo","官報破産",a.region,items); return 0
if __name__=="__main__": sys.exit(main())
