import occpoly as o, importlib, polys, os, json, sys
from PIL import Image
importlib.reload(polys)
os.makedirs('occ_out',exist_ok=True)
meta={}
SUBS={'lantern_bl_a':'planter_bl','lantern_br_a':'planter_br'}
ids=sys.argv[1:] or list(polys.P)
for k in ids:
    d=polys.P[k]
    sub=None
    if k in SUBS:
        sub=o.cut(polys.P[SUBS[k]]['polys'],polys.P[SUBS[k]].get('modes',()),green=polys.P[SUBS[k]].get('green',()),nofloor=polys.P[SUBS[k]].get('nofloor',False))
    m=o.cut(d['polys'],d.get('modes',()),green=d.get('green',()),nofloor=d.get('nofloor',False),subtract=sub,carve=d.get('carve',()),carve_ng=d.get('carve_ng',()))
    a,(x,y,w,h)=o.rgba(m)
    Image.fromarray(a).save(f'occ_out/{k}.png')
    meta[k]=dict(x=x,y=y,w=w,h=h,base_y=y+h)
old=json.load(open('occ_out/meta.json')) if os.path.exists('occ_out/meta.json') else {}
old.update(meta); json.dump(old,open('occ_out/meta.json','w'),indent=1)
