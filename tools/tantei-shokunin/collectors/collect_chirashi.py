import argparse, csv, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from tantei_common import *

def main():
    p=argparse.ArgumentParser(description="チラシ価格を収集します")
    p.add_argument("--region",default="all"); p.add_argument("--skip-collect",action="store_true",help="収集せず既存結果を変換だけする")
    a=p.parse_args()
    name,prefs=region_prefs(a.region)
    if prefs and "栃木県" not in prefs:
        print("チラシ価格の収集対象は栃木県（大田原市・那須塩原市・那須町）のみです。対象地域外のため0件です")
        write_payload("chirashi","チラシ価格",a.region,[]); return 0
    if not a.skip_collect: run_original("chirashi-collect.py",["--quick"])
    src=HERE/"chirashi-data.json"
    if not src.exists(): print("収集結果がありません: "+str(src),file=sys.stderr); return 1
    d=json.loads(src.read_text(encoding="utf-8"))
    items=[]
    for st in d.get("stores",[]):
        offers=[i for i in d.get("items",[]) if st.get("id") in (i.get("store_ids") or [])]
        offers.sort(key=lambda i:i.get("price") or 10**9)
        flyers=[f for f in d.get("flyers",[]) if st.get("id") in (f.get("store_ids") or [])]
        addr="栃木県"+str(st.get("city") or "")
        coord=geocode_fallback([addr+str(st.get("name") or ""),addr])
        summary=" / ".join(str(o.get("product"))+" "+str(o.get("price"))+"円" for o in offers[:3])
        if not summary: summary="チラシ"+str(len(flyers))+"件（価格項目なし）"
        it={"name":st.get("name"),"pref":"栃木県","address":addr,"lat":coord[0] if coord else None,"lng":coord[1] if coord else None,"summary":summary,"chain":st.get("chain"),"category":st.get("category")}
        if offers: it["product"]=offers[0].get("product"); it["price"]=offers[0].get("price")
        items.append(it)
    write_payload("chirashi","チラシ価格",a.region,items); return 0
if __name__=="__main__": sys.exit(main())
