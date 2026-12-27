import os, random, json, sys
from PIL import Image, ImageFilter
import numpy as np
from scipy import ndimage as ndi
RW='/tmp/claude-0/s/831887272466/scratchpad/rw/'; SP='/tmp/claude-0/s/831887272466/scratchpad/'; TG=SP+'tg/'
os.chdir(RW)
ns={}; exec(open(SP+'render_static.py').read().split("a=sys.argv")[0],ns)
X0,Y0,X1,Y1=37,1,60,13
_all=ns['d']['props']; ns['d']['props']=[p for p in _all if p['layer']=='decal']
ns['render'](X0,Y0,X1,Y1,TG+'cave.png',True)
ns['d']['props']=_all
G=Image.open(TG+'cave.png').convert('RGBA'); A0=np.asarray(G)[...,3]
fill=G.crop((128,0,128+256,192)); bg=Image.new('RGBA',G.size,(0,0,0,0))
for y in range(0,G.height,fill.height):
    for x in range(0,G.width,fill.width): bg.paste(fill,(x,y))
bg.alpha_composite(G); G=bg
d=ns['d']; R=json.load(open('public/data/regions/region_ph_01.json'))
bl=set()
for x,y,w,h in R['blocked']:
    for j in range(y,y+h):
        for i in range(x,x+w): bl.add((i,j))
# props-only layer (everything that is not a flat decal)
items=[p for p in d['props'] if X0<=p['x']//64<X1 and Y0<=p['y']//64<Y1+2 and p['layer']!='decal' and 'ring_stone' not in p['id']]
pa=d['props_atlas']; P=ns['P']; PL=Image.new('RGBA',G.size,(0,0,0,0))
for p in sorted(items,key=lambda p:p['y']):
    f=pa['frames'].get(p['id'])
    if not f: continue
    px=p['x']-f['anchor'][0]-X0*64; py=p['y']-f['anchor'][1]-Y0*64
    tmp=Image.new('RGBA',(G.width+800,G.height+800)); tmp.alpha_composite(P.crop((f['x'],f['y'],f['x']+f['w'],f['y']+f['h'])),(int(px)+400,int(py)+400))
    PL.alpha_composite(tmp.crop((400,400,400+G.width,400+G.height)))
tx,ty=int(sys.argv[1]),int(sys.argv[2])
sh=Image.open(RW+'public/assets/world/placeholder/world_ph__tamer_sheet_redraw.png').convert('RGBA'); T=sh.crop((0,0,96,144))
# ---- mist: seamless horizontally tileable fractal noise strip (cool blue-grey), scrolls in x ----
TW,TH=1024,640
def tile_noise(seed):
    r=np.random.RandomState(seed); acc=np.zeros((TH,TW))
    for o,(sx,sy,w) in enumerate([(128,80,1.0),(64,40,.6),(32,20,.35)]):
        n=r.rand(TH//sy,TW//sx); n=np.tile(n,(1,1)); z=np.kron(n,np.ones((sy,sx)))[:TH,:TW]
        z=ndi.gaussian_filter(z,(sy*.45,sx*.45),mode=('nearest','wrap')); acc+=w*(z-z.mean())/z.std()
    acc=(acc-acc.min())/(acc.max()-acc.min()); return acc
N=tile_noise(3)
def mist_layer(t, knee=34):
    """RGBA full-map layer for phase t in [0,1): scroll one full period over the loop. Mist lives in walkable tiles, rises from each tile bottom up to ~knee px, soft top."""
    W,H=G.size; sc=np.zeros((H,W),np.float32)
    off=int(t*TW)
    xs=(np.arange(W)+off)%TW
    for j in range(Y0,Y1):
        for i in range(X0,X1):
            if (i,j) in bl: continue
    # walkable mask at pixel level, blurred a little so mist fades at wall edges
    m=np.zeros((H//64+1,W//64+1),np.float32)
    for j in range(Y0,Y1):
        for i in range(X0,X1):
            if (i,j) not in bl and A0[(j-Y0)*64:(j-Y0+1)*64,(i-X0)*64:(i-X0+1)*64].mean()>240: m[j-Y0,i-X0]=1
    mk=np.kron(m,np.ones((64,64)))[:H,:W]; mk=ndi.gaussian_filter(mk,30)
    yy=np.arange(H)[:,None]; rowy=(yy%64)  # position inside tile
    # height profile: per pixel, density from noise; band from tile bottom upward
    nrow=(np.arange(H)[:,None]+int(12*np.sin(2*np.pi*t)))%TH
    dens=N[nrow, xs[None,:]]
    a=(0.34+0.66*np.clip((dens-0.30)*2.0,0,1)**1.1)*mk*0.95
    # knee veil: mist banked around the Tamer's legs (lower 34 px of his sprite) so the effect reads at knee height
    kx=(tx-X0)*64+32; ky=(ty-Y0)*64+32; Y,X=np.ogrid[:H,:W]
    veil=np.exp(-(((X-kx)/58.0)**2+((Y-(ky-20))/30.0)**2))*(0.6+0.2*np.sin(2*np.pi*t+X/40.0))
    a=np.maximum(a,(veil*np.clip(dens*1.6,0.5,1)).astype(np.float32))
    return a.astype(np.float32)
def frame(t):
    base=G.copy(); base.alpha_composite(PL)
    # Tamer stands in the mist: draw Tamer, then mist, with mist knocked out where props are
    base.alpha_composite(T,((tx-X0)*64+32-48,(ty-Y0)*64+32-128))
    a=mist_layer(t)
    pa_=np.asarray(PL)[...,3].astype(np.float32)/255.
    pa_=ndi.maximum_filter(pa_,size=5); pa_=ndi.gaussian_filter(pa_,2)
    a=a*(1-np.clip(pa_*1.6,0,1))
    col=np.zeros(a.shape+(4,),np.uint8); col[...,0]=150; col[...,1]=172; col[...,2]=196; col[...,3]=(a*200).astype(np.uint8)
    # faint cool glow: slightly brighter, teal core where density is highest
    col[...,1]=np.clip(col[...,1]+a*14,0,255); col[...,2]=np.clip(col[...,2]+a*10,0,255)
    base.alpha_composite(Image.fromarray(col,'RGBA')); return base
px=(tx-X0)*64+32; py=(ty-Y0)*64+32; x0=int(min(max(px-675,0),G.width-1350)); y0=int(min(max(py-312,0),G.height-624))
def phone(im): return im.crop((x0,y0,x0+1350,y0+624)).resize((1688,780),Image.LANCZOS).convert('RGB')
fr=[phone(frame(k/4)) for k in range(4)]
base=G.copy(); base.alpha_composite(PL); base.alpha_composite(T,((tx-X0)*64+32-48,(ty-Y0)*64+32-128)); phone(base).save(TG+'phone_cave_nomist.jpg',quality=90)
fr[0].save(TG+'phone_cave_mist_f0.jpg',quality=90); fr[2].save(TG+'phone_cave_mist_f2.jpg',quality=90)
fr[0].resize((844,390)).save(TG+'cave_mist_anim.gif',save_all=True,append_images=[f.resize((844,390)) for f in fr[1:]],duration=250,loop=0)
# close crop at the Tamer's knees (3x)
cx=int((px-x0)*1688/1350); cy=int((py-y0)*780/624)
fr[0].crop((cx-170,cy-130,cx+170,cy+40)).resize((1020,510),Image.LANCZOS).save(TG+'close_cave_mist_knee.jpg',quality=92)
print('ok',tx,ty,(tx,ty) in bl)

tex=np.zeros((TH,TW,4),np.uint8); tex[...,0]=150; tex[...,1]=172; tex[...,2]=196; tex[...,3]=((0.34+0.66*np.clip((N-0.30)*2.0,0,1)**1.1)*255*0.95).astype(np.uint8)
Image.fromarray(tex,'RGBA').save(TG+'cave_mist_strip.png')
