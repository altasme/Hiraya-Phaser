import os, random, json
from PIL import Image
import numpy as np
RW='/tmp/claude-0/s/831887272466/scratchpad/rw/'; SP='/tmp/claude-0/s/831887272466/scratchpad/'; TG=SP+'tg/'
os.chdir(RW)
ns={}; exec(open(SP+'render_static.py').read().split("a=sys.argv")[0],ns)
X0,Y0,X1,Y1=37,1,60,13
_all=ns['d']['props']; ns['d']['props']=[p for p in _all if p['layer']=='decal']
ns['render'](X0,Y0,X1,Y1,TG+'cave.png',True)
ns['d']['props']=_all
G=Image.open(TG+'cave.png').convert('RGBA')
a=np.asarray(G); print('transparent frac',(a[...,3]<250).mean())
fill=G.crop((64*2,64*0,64*2+64*4,64*0+64*3))
bg=Image.new('RGBA',G.size,(0,0,0,0))
for y in range(0,G.height,fill.height):
    for x in range(0,G.width,fill.width): bg.paste(fill,(x,y))
bg.alpha_composite(G); G=bg
d=ns['d']; R=json.load(open('public/data/regions/region_ph_01.json'))
bl=set()
for x,y,w,h in R['blocked']:
    for j in range(y,y+h):
        for i in range(x,x+w): bl.add((i,j))
rng=random.Random(5)
def L(name): return Image.open(f'{TG}mossout/world_decal__moss2_{name}.png')
def put(im,x,y,anchor='tl'): G.alpha_composite(im,(int(x-(X0*64)),int(y-(Y0*64))))
# 1) moss out of rock bases: below each stalagmite/crystal prop (flat decal under props)
props=[p for p in d['props'] if p['layer']=='sort' and ('stalag' in p['id'] or 'crystal' in p['id']) and X0<=p['x']//64<X1 and Y0<=p['y']//64<Y1]
n1=0
for p in props:
    if rng.random()<0.75:
        e=L(f'edge_{rng.randrange(5)}'); e=e.resize((int(e.width*rng.uniform(1.3,1.8)),int(e.height*rng.uniform(1.5,2.0)))); 
        if rng.random()<0.5: e=e.transpose(Image.FLIP_LEFT_RIGHT)
        put(e,p['x']-e.width/2,p['y']-6); n1+=1
# 2) along walls: walkable tiles next to blocked ones
ws=[]
for y in range(Y0,Y1):
    for x in range(X0,X1):
        if (x,y) in bl: continue
        if (x-1,y) in bl: ws.append((x,y,'W'))
        if (x+1,y) in bl: ws.append((x,y,'E'))
        if (x,y-1) in bl: ws.append((x,y,'N'))
rng.shuffle(ws); used=[]; n2=0
for x,y,s in ws:
    if any(abs(x-u)+abs(y-v)<3 for u,v in used): continue
    used.append((x,y)); e=L(f'edge_{rng.randrange(5)}'); e=e.resize((int(e.width*1.6),int(e.height*1.9)))
    if s=='N': put(e,x*64+32-e.width/2,y*64-2)
    elif s=='W': e=e.rotate(90,expand=True); put(e,x*64-2,y*64+32-e.height/2)
    else: e=e.rotate(-90,expand=True); put(e,(x+1)*64-e.width+2,y*64+32-e.height/2)
    n2+=1
# redraw props over decals
items=[p for p in d['props'] if X0<=p['x']//64<X1 and Y0<=p['y']//64<Y1+2 and p['layer']!='decal' and 'ring_stone' not in p['id']]; print('props',len(items))
pa=d['props_atlas']; P=ns['P']
for p in sorted(items,key=lambda p:p['y']):
    f=pa['frames'].get(p['id'])
    if not f: continue
    px=p['x']-f['anchor'][0]-X0*64; py=p['y']-f['anchor'][1]-Y0*64
    tmp=Image.new('RGBA',(G.width+800,G.height+800)); tmp.alpha_composite(P.crop((f['x'],f['y'],f['x']+f['w'],f['y']+f['h'])),(int(px)+400,int(py)+400))
    G.alpha_composite(tmp.crop((400,400,400+G.width,400+G.height)))
sh=Image.open(RW+'public/assets/world/placeholder/world_ph__tamer_sheet_redraw.png').convert('RGBA'); T=sh.crop((0,0,96,144))
import sys
tx,ty=(int(sys.argv[1]),int(sys.argv[2]))
G.alpha_composite(T,((tx-X0)*64+32-48,(ty-Y0)*64+32-128))
print(n1,n2)
px=(tx-X0)*64+32; py=(ty-Y0)*64+32; x0=int(min(max(px-675,0),G.width-1350)); y0=int(min(max(py-312,0),G.height-624))
G.crop((x0,y0,x0+1350,y0+624)).resize((1688,780),Image.LANCZOS).convert('RGB').save(TG+'phone_cave_moss2_'+sys.argv[3]+'.jpg',quality=90)
G.convert('RGB').save(TG+'cave_full_moss2.jpg',quality=88)
