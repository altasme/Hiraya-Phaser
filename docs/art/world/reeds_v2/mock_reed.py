import os, random
from PIL import Image
RW='/tmp/claude-0/s/831887272466/scratchpad/rw/'; SP='/tmp/claude-0/s/831887272466/scratchpad/'; TG=SP+'tg/'
os.chdir(RW)
ns={}; exec(open(SP+'render_static.py').read().split("a=sys.argv")[0],ns)
X0,Y0,X1,Y1=56,26,80,37
_all=ns['d']['props']
ns['d']['props']=[p for p in _all if p['layer']=='decal']
ns['render'](X0,Y0,X1,Y1,TG+'ground.png',True)
ns['d']['props']=[p for p in _all if p['layer']!='decal']
_cell=ns['cell']; ns['cell']=lambda *a,**k: Image.new('RGBA',(64,64))
ns['render'](X0,Y0,X1,Y1,TG+'propsonly.png',True)
ns['cell']=_cell
ns['d']['props']=_all
PR=Image.open(TG+'propsonly.png').convert('RGBA')
G=Image.open(TG+'ground.png').convert('RGBA')
# fill transparent holes (unrendered baked ground) with plain forest grass so the mockup has no black holes
base=Image.new('RGBA',G.size); gd=ns['d']; atl=ns['G']; rng=random.Random(3)
for y in range(Y1-Y0):
    for x in range(X1-X0): base.paste(ns['cell'](atl,gd['ground'][Y0+y][X0+x] if gd['ground'][Y0+y][X0+x]<64 else 8,8),(x*64,y*64))
under=Image.new('RGBA',G.size,(0,0,0,0))
# grass colour sampled from an open-grass area of the render
import numpy as np
a=np.asarray(G); holes=a[...,3]<250
fill=Image.new('RGBA',G.size,(0,0,0,0))
grass=G.crop((64*0,64*1,64*3,64*3))   # open ground block top-left
for y in range(0,G.height,grass.height):
    for x in range(0,G.width,grass.width): fill.paste(grass,(x,y))
out=fill.copy(); out.alpha_composite(G); G=out
def cellimg(v,m,layer,frame):
    s=Image.open(f'{TG}outr2/world_decal__reeds3_v{v}_m{m:02d}_{layer}.png'); return s.crop((frame*64,0,frame*64+64,204))
sh=Image.open(RW+'public/assets/world/placeholder/world_ph__tamer_sheet_redraw.png').convert('RGBA'); T=sh.crop((0,0,96,144))
PATCH={29:range(63,67),30:range(62,67),31:range(62,67),32:range(63,67),33:range(64,67)}
tiles={(x,y) for y,xs in PATCH.items() for x in xs}
def mask(x,y): return (0 if (x,y-1) in tiles else 1)|(0 if (x+1,y) in tiles else 2)|(0 if (x,y+1) in tiles else 4)|(0 if (x-1,y) in tiles else 8)
def scene(tx,ty,frame,name):
    im=G.copy()
    def put(layer,x,y):
        c=cellimg(y%2,mask(x,y),layer,frame); im.alpha_composite(c,((x-X0)*64,(y-Y0)*64-140))
    ys=sorted(PATCH)
    for y in ys:
        for x in sorted(PATCH[y]): put('back',x,y)
    for y in ys:
        if y<ty:
            for x in sorted(PATCH[y]): put('front',x,y)
    im.alpha_composite(T,((tx-X0)*64+32-48,(ty-Y0)*64+32-128))
    for y in ys:
        if y>=ty:
            for x in sorted(PATCH[y]): put('front',x,y)
    im.alpha_composite(PR)   # RULE (Director): grass is always UNDER trees/bushes/props
    im.save(name)
for n,(tx,ty,cx,cy) in {'inside':(65,31,67,31),'edge':(66,34,66,32),'corner':(62,31,64,31)}.items():
    scene(tx,ty,1,TG+f'r3b_{n}_full.png'); im=Image.open(TG+f'r3b_{n}_full.png')
    px=(cx-X0)*64+32; py=(cy-Y0)*64+32; x0=int(min(max(px-675,0),im.width-1350)); y0=int(min(max(py-312,0),im.height-624))
    im.crop((x0,y0,x0+1350,y0+624)).resize((1688,780),Image.LANCZOS).convert('RGB').save(TG+f'phone_reeds2_{n}.jpg',quality=90)
