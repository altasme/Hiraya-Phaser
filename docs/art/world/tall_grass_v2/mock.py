import sys, importlib.util, json
from PIL import Image
sys.path.insert(0,'/tmp/claude-0/s/831887272466/scratchpad')
RW='/tmp/claude-0/s/831887272466/scratchpad/rw/'
import os; os.chdir(RW)
spec=importlib.util.spec_from_file_location('rs','/tmp/claude-0/s/831887272466/scratchpad/render_static.py')
src=open('/tmp/claude-0/s/831887272466/scratchpad/render_static.py').read().split("a=sys.argv")[0]
ns={}; exec(src,ns)
X0,Y0,X1,Y1=11,30,33,40
ns['render'](X0,Y0,X1,Y1,'/tmp/claude-0/s/831887272466/scratchpad/tg/ground.png',True)
G=Image.open('/tmp/claude-0/s/831887272466/scratchpad/tg/ground.png').convert('RGBA')
TG='/tmp/claude-0/s/831887272466/scratchpad/tg/out/'
def cells(v,frame):
    out={}
    for l in ('back','front'):
        s=Image.open(f'{TG}world_decal__tallgrass_v{v}_{l}.png'); out[l]=s.crop((frame*64,0,frame*64+64,148))
    return out
sh=Image.open(RW+'public/assets/world/placeholder/world_ph__tamer_sheet_redraw.png').convert('RGBA'); T=sh.crop((0,0,96,144))
def scene(patch,tx,ty,frame,name):
    im=G.copy(); C=[cells((x+y)%2,frame) for x,y in [(0,0)]]
    def put(layer,x,y):
        v=(x*3+y*5)%2; e='_edge_w' if x==xs[0] else ('_edge_e' if x==xs[-1] else '')
        s=Image.open(f'{TG}world_decal__tallgrass_v{v}{e}_{layer}.png'); c=s.crop((frame*64,0,frame*64+64,148)); im.alpha_composite(c,((x-X0)*64,(y-Y0)*64-84))
    xs,ys=patch
    for y in ys:
        for x in xs: put('back',x,y)
    for y in ys:
        if y<ty:
            for x in xs: put('front',x,y)
    im.alpha_composite(T,((tx-X0)*64+32-48,(ty-Y0)*64+32-128))
    for y in ys:
        if y>=ty:
            for x in xs: put('front',x,y)
    im.save(name)
P=(range(15,20),range(32,36))
for n,(tx,ty) in {'inside':(17,33),'edge_south':(17,36),'edge_west':(13,34)}.items():
    scene(P,tx,ty,1,f'/tmp/claude-0/s/831887272466/scratchpad/tg/mock_{n}_full.png')
# phone crop 844x390 @2x at 40px/tile => world crop 1350x624 at scale 1.25
for n,cx,cy in (('inside',17,33),('edge_south',17,36),('edge_west',14,34)):
    im=Image.open(f'/tmp/claude-0/s/831887272466/scratchpad/tg/mock_{n}_full.png')
    px=(cx-X0)*64+32; py=(cy-Y0)*64+32
    x0=int(min(max(px-675,0),im.width-1350)); y0=int(min(max(py-312,0),im.height-624))
    im.crop((x0,y0,x0+1350,y0+624)).resize((1688,780),Image.LANCZOS).convert('RGB').save(f'/tmp/claude-0/s/831887272466/scratchpad/tg/phone_{n}.jpg',quality=90)
