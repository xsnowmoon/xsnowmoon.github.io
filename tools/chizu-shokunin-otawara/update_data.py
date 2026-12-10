#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""地図職人 〜大田原3D〜 データ更新スクリプト（Python標準ライブラリのみ）
国土地理院タイル・OpenStreetMap・国土交通省位置参照情報から最新データを取得し、
data/mapdata.js を作り直します。取得済みの生データは data_raw に残り、
再実行時は不足分だけ取得します。各提供元の利用条件に従ってください。
使い方: python update_data.py [--interval 0.25] [--skip-fetch]
制作: Snow Moon https://xsnowmoon.github.io/
"""
import argparse, os, sys, time, urllib.request, urllib.parse, zipfile
BASE=os.path.dirname(os.path.abspath(__file__))
RAW=os.path.join(BASE,'data_raw')
UA={'User-Agent':'SnowMoon-Otawara3D/1.0'}
def download(url,path,interval=0):
    if os.path.exists(path) and os.path.getsize(path)>0: return False
    os.makedirs(os.path.dirname(path),exist_ok=True)
    for a in range(3):
        try:
            req=urllib.request.Request(url,headers=UA)
            d=urllib.request.urlopen(req,timeout=200).read()
            open(path,'wb').write(d); time.sleep(interval); return True
        except Exception as e:
            print('取得失敗',url,e); time.sleep(5)
    return False
def fetch_all(interval):
    print('データを取得しています（不足分のみ）...')
    download('https://nominatim.openstreetmap.org/search?q=%E5%A4%A7%E7%94%B0%E5%8E%9F%E5%B8%82&format=json&polygon_geojson=1&limit=1',os.path.join(RAW,'nominatim.json'))
    for name,url in [('addr_block.zip','https://nlftp.mlit.go.jp/isj/dls/data/19.0a/09210-19.0a.zip'),
                     ('addr_town.zip','https://nlftp.mlit.go.jp/isj/dls/data/19.0b/09210-19.0b.zip')]:
        p=os.path.join(RAW,name); download(url,p)
        if os.path.exists(p):
            with zipfile.ZipFile(p) as z:
                for m in z.namelist():
                    if m.endswith('.csv'):
                        open(os.path.join(RAW,os.path.basename(m)),'wb').write(z.read(m))
    # OSM (Overpass): 4 quadrants + east strip, 5s between queries
    boxes=[(36.73,139.90,36.875,140.035),(36.73,140.035,36.875,140.17),
           (36.875,139.90,37.02,140.035),(36.875,140.035,37.02,140.17),
           (36.75,140.17,36.96,140.27)]
    for i,(a,b,c,d) in enumerate(boxes):
        bbox=f"{a},{b},{c},{d}"
        q=f'[out:json][timeout:180];(way["building"]({bbox});way["highway"]({bbox});way["waterway"]({bbox});way["natural"="water"]({bbox});node["place"]({bbox});node["addr:housenumber"]({bbox}););out geom;'
        path=os.path.join(RAW,'osm',f'q{i}.json')
        if os.path.exists(path) and os.path.getsize(path)>1000: continue
        os.makedirs(os.path.dirname(path),exist_ok=True)
        for attempt in range(4):
            try:
                req=urllib.request.Request('https://overpass-api.de/api/interpreter',data=urllib.parse.urlencode({'data':q}).encode(),headers=UA)
                data=urllib.request.urlopen(req,timeout=200).read(); open(path,'wb').write(data); print('OSM',i,len(data)); break
            except Exception as e: print('OSM取得失敗',i,e); time.sleep(15)
        time.sleep(5)
    import math, json as _json
    def tile(lon,lat,z):
        n=2**z; return int((lon+180)/360*n),int((1-math.log(math.tan(math.radians(lat))+1/math.cos(math.radians(lat)))/math.pi)/2*n)
    # DEM z14
    x0,y0=tile(139.91,36.96,14); x1,y1=tile(140.28,36.75,14)
    for x in range(x0,x1+1):
        for y in range(y0,y1+1):
            download(f'https://cyberjapandata.gsi.go.jp/xyz/dem_png/14/{x}/{y}.png',os.path.join(RAW,'dem14',f'{x}_{y}.png'),interval)
    # GSI vector tiles z15 intersecting city boundary
    nom=_json.load(open(os.path.join(RAW,'nominatim.json')))[0]; ring=nom['geojson']['coordinates'][0]
    def inside(lon,lat):
        c=False
        for i in range(len(ring)-1):
            ax,ay=ring[i];bx,by=ring[i+1]
            if (ay>lat)!=(by>lat):
                if ax+(lat-ay)*(bx-ax)/(by-ay)>lon:c=not c
        return c
    Z=15;N=2**Z
    def tile_lonlat(x,y):
        return x/N*360-180, math.degrees(math.atan(math.sinh(math.pi*(1-2*y/N))))
    x0,y0=tile(139.9216,36.9484,15); x1,y1=tile(140.2674,36.7684,15)
    for x in range(x0,x1+1):
        for y in range(y0,y1+1):
            hit=any(inside(*tile_lonlat(x+fx,y+fy)) for fx in (0.1,0.3,0.5,0.7,0.9) for fy in (0.1,0.3,0.5,0.7,0.9))
            if hit:
                download(f'https://cyberjapandata.gsi.go.jp/xyz/experimental_bvmap/15/{x}/{y}.pbf',os.path.join(RAW,'bv15',f'{x}_{y}.pbf'),interval)
    print('取得完了。地図データを構築します...')
# ---- MVT (vector tile) building parser ----
def _varint(b,i):
    r=0;s=0
    while True:
        x=b[i];i+=1;r|=(x&127)<<s
        if not x&128:return r,i
        s+=7
def _fields(b):
    i=0
    while i<len(b):
        k,i=_varint(b,i);fn=k>>3;wt=k&7
        if wt==0:v,i=_varint(b,i);yield fn,v
        elif wt==2:l,i=_varint(b,i);v=b[i:i+l];i+=l;yield fn,v
        elif wt==5:yield fn,b[i:i+4];i+=4
        elif wt==1:yield fn,b[i:i+8];i+=8
        else:raise ValueError(wt)
def _zig(v):return (v>>1)^-(v&1)
def _parse_geom(b):
    vals=[];i=0
    while i<len(b):v,i=_varint(b,i);vals.append(v)
    rings=[];x=y=0;i=0;cur=None
    while i<len(vals):
        cmd=vals[i]&7;cnt=vals[i]>>3;i+=1
        if cmd==1:
            for _ in range(cnt):
                x+=_zig(vals[i]);y+=_zig(vals[i+1]);i+=2
                if cur:rings.append(cur)
                cur=[(x,y)]
        elif cmd==2:
            for _ in range(cnt):
                x+=_zig(vals[i]);y+=_zig(vals[i+1]);i+=2;cur.append((x,y))
        elif cmd==7:
            if cur:rings.append(cur);cur=None
    if cur:rings.append(cur)
    return rings
def _buildings_in_tile(path):
    import math
    tx,ty=[int(s) for s in os.path.basename(path)[:-4].split('_')]
    d=open(path,'rb').read();out=[]
    for fn,layer in _fields(d):
        if fn!=3:continue
        name='';feats=[];extent=4096
        for lf,lv in _fields(layer):
            if lf==1:name=lv.decode()
            elif lf==2:feats.append(lv)
            elif lf==5:extent=lv
        if name!='building':continue
        for f in feats:
            geom=None
            for ff,fv in _fields(f):
                if ff==4:geom=fv
            if geom is None:continue
            for ring in _parse_geom(geom):
                if len(ring)<3:continue
                pts=[]
                for px,py in ring:
                    lon=(tx+px/extent)/2**15*360-180
                    lat=math.degrees(math.atan(math.sinh(math.pi*(1-2*(ty+py/extent)/2**15))))
                    pts.append((lon,lat))
                out.append(pts)
    return out
def load_bv():
    import glob as _glob
    seen=set();out=[];raw=0
    for fn in sorted(_glob.glob(os.path.join(RAW,'bv15','*.pbf'))):
        for pts in _buildings_in_tile(fn):
            raw+=1
            if pts[0]==pts[-1]:pts=pts[:-1]
            if len(pts)<3:continue
            clon=sum(p[0] for p in pts)/len(pts);clat=sum(p[1] for p in pts)/len(pts)
            kx=89000;kz=110540;area=0
            for i in range(len(pts)):
                x1,y1=pts[i][0]*kx,pts[i][1]*kz;x2,y2=pts[(i+1)%len(pts)][0]*kx,pts[(i+1)%len(pts)][1]*kz
                area+=x1*y2-x2*y1
            area=abs(area)/2
            if area<12 or area>30000:continue
            key=(round(clon*50000),round(clat*50000),round(area/5))
            if key in seen:continue
            seen.add(key);out.append((pts,clon,clat,area))
    out.sort(key=lambda t:-t[3]);grid={};kept=[]
    for pts,clon,clat,area in out:
        x,z=clon*89000,clat*110540;dup=False
        for gx in range(int(x//6)-1,int(x//6)+2):
            for gz in range(int(z//6)-1,int(z//6)+2):
                for px,pz,pa in grid.get((gx,gz),[]):
                    if (px-x)**2+(pz-z)**2<36 and area<pa*1.6:dup=True;break
                if dup:break
            if dup:break
        if dup:continue
        grid.setdefault((int(x//6),int(z//6)),[]).append((x,z,area));kept.append((pts,clon,clat,area))
    print('建物リング',raw,'重複除去後',len(kept))
    return kept
# ---- PNG decoder (stdlib) for DEM tiles ----
def read_png_rgb(path):
    import struct,zlib
    d=open(path,'rb').read();pos=8;idat=b'';w=h=None;ctype=None;bitd=None
    while pos<len(d):
        ln=struct.unpack('>I',d[pos:pos+4])[0];typ=d[pos+4:pos+8];chunk=d[pos+8:pos+8+ln];pos+=12+ln
        if typ==b'IHDR':w,h,bitd,ctype=struct.unpack('>IIBB',chunk[:10])
        elif typ==b'IDAT':idat+=chunk
        elif typ==b'IEND':break
    raw=zlib.decompress(idat);bpp=3 if ctype==2 else 4
    stride=w*bpp;out=bytearray(h*stride);prev=bytearray(stride);p=0
    for y in range(h):
        f=raw[p];p+=1;line=bytearray(raw[p:p+stride]);p+=stride
        if f==1:
            for i in range(bpp,stride):line[i]=(line[i]+line[i-bpp])&255
        elif f==2:
            for i in range(stride):line[i]=(line[i]+prev[i])&255
        elif f==3:
            for i in range(stride):
                a=line[i-bpp] if i>=bpp else 0;line[i]=(line[i]+((a+prev[i])>>1))&255
        elif f==4:
            for i in range(stride):
                a=line[i-bpp] if i>=bpp else 0;b=prev[i];c=prev[i-bpp] if i>=bpp else 0
                pa=abs(b-c);pb=abs(a-c);pc=abs(a+b-2*c)
                pr=a if (pa<=pb and pa<=pc) else (b if pb<=pc else c)
                line[i]=(line[i]+pr)&255
        out[y*stride:(y+1)*stride]=line;prev=line
    return w,h,bpp,bytes(out)
ap=argparse.ArgumentParser(description='大田原3D地図データ更新')
ap.add_argument('--interval',type=float,default=0.25,help='タイル取得間隔（秒、既定0.25）')
ap.add_argument('--skip-fetch',action='store_true',help='取得を省略し構築のみ')
args=ap.parse_args()
if not args.skip_fetch: fetch_all(max(0.05,args.interval))
import json, glob, math, csv, base64, struct, collections, os, zlib
LON0,LAT0,LON1,LAT1=139.91,36.75,140.28,36.96
LONC,LATC=140.0945,36.8584
KX=math.cos(math.radians(LATC))*111320.0; KZ=110540.0
def XZ(lon,lat): return (round((lon-LONC)*KX), round(-(lat-LATC)*KZ))
# boundary
nom=json.load(open(os.path.join(RAW,'nominatim.json')))[0]
ring=nom['geojson']['coordinates'][0]
# point in polygon (lonlat), bbox prefilter segments naive ok? 6475 edges x 70k =453M too slow.
# Build edge grid index
from collections import defaultdict
cell=0.01; egrid=defaultdict(list)
edges=[(ring[i],ring[i+1]) for i in range(len(ring)-1)]
for idx,(a,b) in enumerate(edges):
    for gy in range(int(min(a[1],b[1])/cell),int(max(a[1],b[1])/cell)+1):
        egrid[gy].append(idx)
def inside(lon,lat):
    if lon<139.9216 or lon>140.2674 or lat<36.7684 or lat>36.9484: return False
    c=False
    for idx in egrid.get(int(lat/cell),[]):
        (x1,y1),(x2,y2)=edges[idx]
        if (y1>lat)!=(y2>lat):
            xi=x1+(lat-y1)*(x2-x1)/(y2-y1)
            if xi>lon: c=not c
    return c
# address points
blocks=[]
with open(os.path.join(RAW,'09210_2020.csv'),encoding='shift_jis') as f:
    for r in csv.DictReader(f):
        try: blocks.append((float(r['経度']),float(r['緯度']),r['大字・丁目名']+(r['小字・通称名'] or '')+r['街区符号・地番']))
        except: pass
towns=[]
with open(os.path.join(RAW,'09210_2025.csv'),encoding='shift_jis') as f:
    for r in csv.DictReader(f):
        towns.append((float(r['経度']),float(r['緯度']),r['大字町丁目名']))
print('blocks',len(blocks),'towns',len(towns))
# grid hash for nearest
def make_grid(pts,cellm=200):
    g=defaultdict(list)
    for lon,lat,name in pts:
        x,z=XZ(lon,lat); g[(x//cellm,z//cellm)].append((x,z,name))
    return g,cellm
bgrid,bc=make_grid(blocks); tgrid,tc=make_grid(towns,1000)
def nearest(grid,cellm,x,z,maxr):
    best=None;bd=1e18
    R=int(maxr//cellm)+1
    for gx in range(x//cellm-R,x//cellm+R+1):
        for gz in range(z//cellm-R,z//cellm+R+1):
            for px,pz,name in grid.get((gx,gz),[]):
                d=(px-x)**2+(pz-z)**2
                if d<bd: bd=d;best=name
    return best,math.sqrt(bd) if best else 99999
# OSM
els={}
for fn in glob.glob(os.path.join(RAW,'osm','*.json')):
    d=json.load(open(fn))
    for e in d['elements']: els[(e['type'],e['id'])]=e
print('osm elements',len(els))
buildings=[];roads=[];rivers=[];waters=[];places=[]
road_w={'motorway':14,'trunk':12,'primary':10,'secondary':8,'tertiary':7,'unclassified':5,'residential':5,'living_street':4,'service':3,'track':3,'path':2,'footway':2,'cycleway':2,'pedestrian':4,'steps':2}
stats=collections.Counter()
for e in els.values():
    t=e.get('tags',{}); geom=e.get('geometry')
    if 'place' in t and 'name' in t and e['type']=='node':
        if inside(e['lon'],e['lat']): places.append([*XZ(e['lon'],e['lat']),t['name'],t['place']])
        continue
    if not geom or len(geom)<2: continue
    pts=[(p['lon'],p['lat']) for p in geom]
    clon=sum(p[0] for p in pts)/len(pts); clat=sum(p[1] for p in pts)/len(pts)
    if 'building' in t:
        if not inside(clon,clat): continue
        if pts[0]==pts[-1]: pts=pts[:-1]
        if len(pts)<3: continue
        flat=[]
        for lon,lat in pts: flat+=list(XZ(lon,lat))
        cx,cz=XZ(clon,clat)
        # area approx
        area=0
        for i in range(len(pts)):
            x1,z1=flat[2*i],flat[2*i+1]; x2,z2=flat[2*((i+1)%len(pts))],flat[2*((i+1)%len(pts))+1]
            area+=x1*z2-x2*z1
        area=abs(area)/2
        h=None
        try: h=float(t.get('height','').split()[0])
        except: pass
        if not h:
            try: h=float(t['building:levels'])*3.2
            except:
                bt=t['building']
                h={'apartments':12,'school':11,'hospital':14,'industrial':8,'warehouse':7,'retail':6,'commercial':8,'office':12,'house':6,'detached':6,'residential':6,'shed':3,'garage':3,'barn':5,'greenhouse':4,'roof':3}.get(bt,6)
                if area>2000: h=max(h,9)
                if area>6000: h=max(h,12)
        addr,d=nearest(bgrid,bc,cx,cz,150)
        if d<=150: address='大田原市'+addr; stats['addr_block']+=1
        else:
            tn,td=nearest(tgrid,tc,cx,cz,3000); address='大田原市'+(tn or ''); stats['addr_town']+=1
        buildings.append([flat,round(h,1),address,t.get('name','')])
    elif 'highway' in t:
        if not (inside(clon,clat) or any(inside(lon,lat) for lon,lat in pts[::max(1,len(pts)//5)])): continue
        flat=[]
        for lon,lat in pts: flat+=list(XZ(lon,lat))
        name=t.get('name') or t.get('ref') or ''
        roads.append([flat,road_w.get(t['highway'],4),name,t['highway']])
    elif 'waterway' in t:
        if not (inside(clon,clat) or any(inside(lon,lat) for lon,lat in pts[::max(1,len(pts)//5)])): continue
        flat=[]
        for lon,lat in pts: flat+=list(XZ(lon,lat))
        w={'river':26,'stream':7,'canal':10,'drain':4,'ditch':3}.get(t['waterway'],6)
        rivers.append([flat,w,t.get('name','')])
    elif t.get('natural')=='water':
        if not inside(clon,clat): continue
        if pts[0]==pts[-1]: pts=pts[:-1]
        if len(pts)<3: continue
        flat=[]
        for lon,lat in pts: flat+=list(XZ(lon,lat))
        waters.append([flat,t.get('name','')])

# --- GSI vector-tile buildings (primary; OSM coverage in city is sparse) ---
osm_named=[]
for b in buildings:
    if b[3]:
        flat=b[0]; osm_named.append((sum(flat[0::2])/(len(flat)/2),sum(flat[1::2])/(len(flat)/2),b[3],b[1]))
new_buildings=[]; stats2=collections.Counter(); new_centers=[]
for pts,clon,clat,area in load_bv():
    if not inside(clon,clat): continue
    flat=[]
    for lon,lat in pts: flat+=list(XZ(lon,lat))
    cx,cz=XZ(clon,clat)
    h=6 if area<90 else 7 if area<220 else 8 if area<700 else 10 if area<2500 else 12
    addr,d=nearest(bgrid,bc,cx,cz,150)
    if d<=150: address='大田原市'+addr; stats2['addr_block']+=1
    else:
        tn,td=nearest(tgrid,tc,cx,cz,3000); address='大田原市'+(tn or ''); stats2['addr_town']+=1
    new_buildings.append([flat,h,address,'']); new_centers.append((cx,cz))
# OSMの建物名は、20m以内で最も近い1棟だけに付ける
# （以前は20m以内の建物すべてに同じ名前が付いて重複表示になっていた）
ngrid={}
for i,(x,z) in enumerate(new_centers): ngrid.setdefault((x//30,z//30),[]).append(i)
for x,z,name,h in osm_named:
    best=None; bd=400
    for gx in range(int(x//30)-1,int(x//30)+2):
        for gz in range(int(z//30)-1,int(z//30)+2):
            for i in ngrid.get((gx,gz),[]):
                d=(new_centers[i][0]-x)**2+(new_centers[i][1]-z)**2
                if d<bd: bd=d; best=i
    if best is not None and not new_buildings[best][3]:
        new_buildings[best][3]=name
        new_buildings[best][1]=max(new_buildings[best][1],h)
print('GSI buildings in city',len(new_buildings),stats2,'named',sum(1 for b in new_buildings if b[3]))
buildings=new_buildings; stats=stats2

print('buildings',len(buildings),'roads',len(roads),'rivers',len(rivers),'waters',len(waters),'places',len(places),stats)
# labels dedupe
def make_labels(items,name_i,cellm):
    seen={};out=[]
    for it in items:
        name=it[name_i]
        if not name: continue
        flat=it[0]; mi=(len(flat)//4)*2; x,z=flat[mi],flat[mi+1]
        key=(name,x//cellm,z//cellm)
        if key in seen: continue
        seen[key]=1; out.append([x,z,name])
    return out
road_labels=make_labels(roads,2,900)
river_labels=make_labels(rivers,2,1200)
# districts: towns + places dedupe
districts=[];seen=set()
for lon,lat,name in towns:
    if name in seen: continue
    seen.add(name); districts.append([*XZ(lon,lat),name,'town'])
for x,z,name,pl in places:
    if name in seen: continue
    seen.add(name); districts.append([x,z,name,pl])
print('labels road',len(road_labels),'river',len(river_labels),'district',len(districts))
# terrain from DEM tiles (stdlib PNG decode)
Z=14; N=2**Z
def world_px(lon,lat):
    x=(lon+180)/360*N*256
    s=math.sin(math.radians(lat)); y=(0.5-math.log((1+s)/(1-s))/(4*math.pi))*N*256
    return x,y
tile_cache={}
def elev_at(lon,lat):
    wx,wy=world_px(lon,lat); tx,ty=int(wx//256),int(wy//256)
    key=(tx,ty)
    if key not in tile_cache:
        fn=os.path.join(RAW,'dem14',f'{tx}_{ty}.png')
        tile_cache[key]=read_png_rgb(fn) if os.path.exists(fn) else None
    t=tile_cache[key]
    if t is None: return 0
    w,h,bpp,data=t; px,py=int(wx%256),int(wy%256); o=(py*w+px)*bpp
    r,g,b=data[o],data[o+1],data[o+2]; v=r*65536+g*256+b
    if v==8388608: return 0
    if v>8388608: v-=16777216
    return v*0.01
W,H=1024,640; grid=[]
for j in range(H):
    lat=LAT1-(LAT1-LAT0)*j/(H-1)
    for i in range(W):
        lon=LON0+(LON1-LON0)*i/(W-1)
        grid.append(int(round(elev_at(lon,lat)*2)))
import struct as _struct
grid_bytes=_struct.pack('<%dh'%len(grid),*grid)
grid_min=min(grid)/2; grid_max=max(grid)/2
print('elev min/max m',grid_min,grid_max)
# boundary simplified
bnd=[]
for lon,lat in ring[::4]: bnd+=list(XZ(lon,lat))
data={
 'meta':{'city':'栃木県大田原市','bbox':[LON0,LAT0,LON1,LAT1],'center':[LONC,LATC],'kx':KX,'kz':KZ,
         'counts':{'buildings':len(buildings),'roads':len(roads),'rivers':len(rivers),'waters':len(waters),'districts':len(districts),'roadLabels':len(road_labels),'riverLabels':len(river_labels),'addrBlock':stats['addr_block'],'addrTown':stats['addr_town']},
         'elevMin':float(grid_min),'elevMax':float(grid_max)},
 'terrain':{'w':W,'h':H,'scale':0.5,'b64':base64.b64encode(grid_bytes).decode()},
 'boundary':bnd,'buildings':buildings,'roads':roads,'rivers':rivers,'waters':waters,
 'roadLabels':road_labels,'riverLabels':river_labels,'districts':districts}
out=os.path.join(BASE,'data','mapdata.js'); os.makedirs(os.path.dirname(out),exist_ok=True)
with open(out,'w',encoding='utf-8') as f:
    f.write('window.MAPDATA='); json.dump(data,f,ensure_ascii=False,separators=(',',':')); f.write(';')
print('written',out,os.path.getsize(out))

# 災害データ（洪水・土砂災害・避難場所等）も更新する
try:
    import update_disaster
    print('災害データを更新します...')
    import sys as _sys
    _argv = _sys.argv
    _sys.argv = [_argv[0], '--interval', str(max(0.05, args.interval))]
    try:
        update_disaster.main()
    finally:
        _sys.argv = _argv
except Exception as _e:
    print('災害データの更新に失敗しました（地図データは更新済み）:', _e)
