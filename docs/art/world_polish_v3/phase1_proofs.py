"""Phase 1 zero-credit proofs (scratch, procedural, NOT integrated): (a) painted-feel river/lake water with depth, shallows and shoreline foam,
(b) enclosed forest rock pockets re-skinned as shaded undergrowth instead of cave-wall rock. Visual only: no collision, layout or walkability data is touched.
Run after build_cave/build_composition/build_production:  python3 phase1_proofs.py public/assets/   (WATER=0 / POCKETS=0 to skip)"""
import json,sys,os,numpy as np
from PIL import Image
from scipy import ndimage as ndi
P=sys.argv[1] if len(sys.argv)>1 else 'public/assets/'
art=json.load(open(P+'data/world_ph__art_layer_v2.json')); names=art['ground_class_names']
cls=np.array([[int(c) for c in r] for r in art['ground_class_per_cell']]); H,W=cls.shape; g=art['ground']
ter=Image.open(P+'world/placeholder/world_ph__terrain_atlas.png').convert('RGBA')
state={'next':(ter.height//68)*8,'tiles':[]}
def add_tiles(cells,canvas,x0,y0):
    pad=Image.new('RGBA',(canvas.width+8,canvas.height+8)); pad.paste(canvas,(4,4))
    for (cx,cy) in cells:
        idx=state['next']; state['next']+=1; px,py=(cx-x0)*64+4,(cy-y0)*64+4
        state['tiles'].append((idx,pad.crop((px-2,py-2,px+66,py+66)))); g[int(cy)][int(cx)]=int(idx)
rng=np.random.default_rng(23)
def sm(shape,sx,sy,mode='reflect'): n=ndi.gaussian_filter(rng.standard_normal(shape),(sy,sx),mode=mode); return n/n.std()
# ---------- (a) water
if os.environ.get('WATER','1')=='1':
    water=cls==names.index('water'); ys,xs=np.where(water); x0,x1,y0,y1=xs.min()-1,xs.max()+1,ys.min()-1,ys.max()+1
    sub=np.pad(water,1)[y0+1:y1+2,x0+1:x1+2]; m=np.kron(sub,np.ones((64,64),bool)); Hh,Ww=m.shape
    d=ndi.distance_transform_edt(np.pad(m,1))[1:-1,1:-1]
    low,mid,rip,rip2=sm((Hh,Ww),70,70),sm((Hh,Ww),20,20),sm((Hh,Ww),26,3),sm((Hh,Ww),12,2)
    deep=np.array([18,96,128.]); midc=np.array([26,128,156.]); shal=np.array([86,196,190.]); foam=np.array([226,246,240.])
    t=np.clip(d/190.0,0,1)[...,None]**1.1
    col=shal*(1-t)+deep*t
    col=col+ (low[...,None]*np.array([1,2.5,3.]))+(mid[...,None]*np.array([1.5,3,3.]))
    col=col*(1+0.025*low[...,None])
    hi=np.clip(rip-1.15,0,1.5)[...,None]*0.34; col=col*(1-hi)+np.array([170,232,238.])*hi       # light ripple streaks
    lo=np.clip(-rip2-1.3,0,1.5)[...,None]*0.28; col=col*(1-lo)+deep*0.8*lo                          # dark ripple troughs
    shore=np.clip((1-d/17.0)+0.42*mid,0,1)[...,None]**1.6*0.82; col=col*(1-shore)+foam*shore         # foam / wet edge
    sp=np.zeros((Hh,Ww)); k=rng.integers(0,[Hh,Ww],(int(m.sum()/5200),2)); sp[k[:,0],k[:,1]]=1; sp=ndi.maximum_filter(sp,2)*(d>20)
    col=np.where(sp[...,None]>0,col*0.35+np.array([235,250,250.])*0.65,col)
    img=Image.fromarray(np.clip(col,0,255).astype(np.uint8)).convert('RGBA')
    add_tiles([(int(x),int(y)) for y,x in zip(*np.where(water))],img,x0,y0); print('water cells',int(water.sum()))
# ---------- (b) enclosed rock pockets: periodic 8x8 tile set (keeps the terrain atlas small; a unique tile per cell blew the atlas to 12648 px high and failed to load)
if os.environ.get('POCKETS','1')=='1':
    rock=cls==names.index('rock'); lab,nl=ndi.label(rock); edge=set(lab[0,:])|set(lab[-1,:])|set(lab[:,0])|set(lab[:,-1])
    yy,xx=np.mgrid[0:H,0:W]; pocket=rock&(xx>=10)&(xx<=87)&(yy>=30)&(yy<=68); S=512; sh=(S,S)   # interior rock only; the cliff frame (x<10, x>87, y>=69) stays rock
    a1,a2,a3=sm(sh,40,40,'wrap'),sm(sh,9,9,'wrap'),sm(sh,2.2,2.2,'wrap')
    base=np.array([34,58,40.]); moss=np.array([58,92,48.]); soil=np.array([54,42,34.])
    mix=np.clip(0.5+0.28*a1+0.18*a2,0,1)[...,None]; col=base*(1-mix)+moss*mix
    soilm=np.clip(a2-0.9,0,1.2)[...,None]*0.5; col=col*(1-soilm)+soil*soilm; col=col*(1+0.07*a3[...,None])
    fl=rng.random(sh)<0.0016; fl=ndi.maximum_filter(fl,3,mode='wrap'); lit=np.array([150,98,48.]); col=np.where(fl[...,None],col*0.45+lit*0.55,col)
    tex=Image.fromarray(np.clip(col,0,255).astype(np.uint8)).convert('RGBA'); bigp=Image.new('RGBA',(S+4,S+4))
    for ox in (-S,0,S):
        for oy in (-S,0,S): bigp.paste(tex,(2+ox,2+oy))
    pbase=state['next']
    for jj in range(8):
        for ii in range(8):
            idx=state['next']; state['next']+=1; state['tiles'].append((idx,bigp.crop((ii*64,jj*64,ii*64+68,jj*64+68))))
    for y,x in zip(*np.where(pocket)): g[int(y)][int(x)]=int(pbase+(y%8)*8+(x%8))
    print('pocket cells',int(pocket.sum()))
n=state['next']; rows=(n+7)//8; new=Image.new('RGBA',(ter.width,rows*68),(0,0,0,0)); new.paste(ter,(0,0))
for idx,tile in state['tiles']: new.paste(tile,((idx%8)*68,(idx//8)*68))
new.save(P+'world/placeholder/world_ph__terrain_atlas.png'); json.dump(art,open(P+'data/world_ph__art_layer_v2.json','w'),separators=(',',':'))
# ---------- (c) paving grade: warm grey like the reference instead of orange-tan (hub + road tiles 16-23 only; alpha kept)
if os.environ.get('HUB','1')=='1':
    ter=Image.open(P+'world/placeholder/world_ph__terrain_atlas.png').convert('RGBA'); arr=np.asarray(ter).astype(float)
    for idx in range(16,24):
        c0,r0=(idx%8)*68,(idx//8)*68; t=arr[r0:r0+68,c0:c0+68,:3]; lum=(t@np.array([0.3,0.59,0.11]))[...,None]
        t=lum+(t-lum)*0.62; t=t*np.array([0.97,0.965,1.0])+np.array([2,0,4]); arr[r0:r0+68,c0:c0+68,:3]=np.clip(t,0,255)
    ter=Image.fromarray(arr.astype(np.uint8),'RGBA'); ter.save(P+'world/placeholder/world_ph__terrain_atlas.png')
# ---------- (d) scale/hierarchy pass: the plaza apron (x38-58, y55-61) keeps narrow species; broad canopies stay inside the forest (positions unchanged)
if os.environ.get('APRON','1')=='1':
    fr=art['props_atlas']['frames']; narrow=['pl_cypress','pl_poplar','pl_slender_young','pl_birch','pl_spruce_S']; broad=('pl_oak','pl_maple','pl_broadleaf','pl_blossom_pink_L','pl_blossom_pink_M','pl_blossom_teal','pl_willow','pl_pine','pl_spruce_L')
    r=np.random.default_rng(3); n=0
    for q in art['props']:
        if q.get('layer')=='sort' and 38*64<=q['x']<=58*64 and 55*64<=q['y']<=61*64 and q['id'].startswith(broad):
            q['id']=narrow[int(r.integers(0,len(narrow)))]; n+=1
    print('apron swaps',n)
json.dump(art,open(P+'data/world_ph__art_layer_v2.json','w'),separators=(',',':'))
print('terrain atlas',new.size,'new tiles',len(state['tiles']))
