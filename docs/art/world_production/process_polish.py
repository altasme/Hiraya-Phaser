"""Process the 7 authorised Tier 1 sheets into game-ready sprites. Deterministic (no RNG). Run from this folder."""
import numpy as np, json, glob, os
from PIL import Image
from scipy import ndimage as ndi
def key(path):   # magenta key (same as cave batch)
    im=np.asarray(Image.open(path).convert('RGB')).astype(float)/255; r,g,b=im[...,0],im[...,1],im[...,2]
    m=np.minimum(r,b)-g; a=1-np.clip((m-0.20)/0.35,0,1); a=np.where(a<0.04,0,a)
    M=np.array([1,0,1.0]); a3=np.maximum(a,0.05)[...,None]; c=np.clip((im-(1-a)[...,None]*M)/a3,0,1)
    edge=(a<0.98); mx=np.maximum(c[...,1],0); c2=c.copy()
    c2[...,0]=np.where(edge,np.minimum(c[...,0],mx+0.18*(c[...,0]-mx)),c[...,0]); c2[...,2]=np.where(edge,np.minimum(c[...,2],mx+0.18*(c[...,2]-mx)),c[...,2])
    return Image.fromarray((np.dstack([c2,a])*255).astype(np.uint8),'RGBA')
def key_white(path):   # white sheet: flood from the border through near-white / low-saturation pixels only, so inner highlights survive; shadow becomes a soft dark alpha
    im=np.asarray(Image.open(path).convert('RGB')).astype(float)/255; mx=im.max(-1); mn=im.min(-1); sat=(mx-mn)/np.maximum(mx,1e-4)
    cand=((sat<0.20)&(mn>0.55))|((mn>0.965)&(sat<0.05)); lab,n=ndi.label(cand); border=set(np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]))-{0}; bg=np.isin(lab,list(border))
    a=np.ones(mx.shape); sh=np.clip((0.975-mn)*5.0,0,1)*0.55; a[bg]=sh[bg]; holes=(mn>0.965)&(sat<0.05)&ndi.binary_dilation(bg,iterations=1)==False; holes=(mn>0.965)&(sat<0.05); hl,hn=ndi.label(holes); big=np.isin(hl,[i for i in range(1,hn+1) if (hl==i).sum()>=25]); a[big]=0; rgb_hole=big
    rgb=im.copy(); rgb[bg]=np.array([0.17,0.13,0.26]); rgb[big]=np.array([0.17,0.13,0.26])
    near=ndi.binary_dilation(bg,iterations=2)&~bg; a[near]=np.clip(a[near],0,1)   # edge pixels keep colour; defringe rebuilds them
    return Image.fromarray((np.dstack([rgb,a])*255).astype(np.uint8),'RGBA')
def pieces(im,min_area=4000,dil=6):
    A=np.asarray(im)[...,3]>8; lab,n=ndi.label(ndi.binary_dilation(A,iterations=dil)); out=[]
    for i,sl in enumerate(ndi.find_objects(lab)):
        m=(lab==i+1)&A
        if m.sum()<min_area: continue
        ys,xs=sl; arr=np.asarray(im).copy(); arr[~m,3]=0; p=Image.fromarray(arr,'RGBA').crop((xs.start,ys.start,xs.stop,ys.stop)); bb=p.getbbox(); out.append((xs.start+bb[0],ys.start+bb[1],p.crop(bb)))
    return out
def defringe(p):
    a=np.asarray(p).astype(float); al=a[...,3]/255; interior=ndi.binary_erosion(al>0.97,iterations=3).astype(float)
    num=np.stack([ndi.gaussian_filter(a[...,c]*interior,3.0) for c in range(3)],-1); den=ndi.gaussian_filter(interior,3.0)[...,None]
    fill=num/np.maximum(den,1e-4); zone=((al>0)&(interior==0))[...,None]&(den>1e-3)
    a[...,:3]=np.where(zone,fill,a[...,:3]); return Image.fromarray(a.clip(0,255).astype(np.uint8),'RGBA')
raw=lambda k:glob.glob(f'raw/{k}_*.png')[0]
os.makedirs('assets',exist_ok=True); man={'assets':[]}
def rows(ps,bands):   # bands: list of y upper bounds (centre y); returns sorted by (band,x)
    def band(p): cy=p[1]+p[2].height/2; return next(i for i,b in enumerate(bands+[1e9]) if cy<b)
    return sorted(ps,key=lambda p:(band(p),p[0]))
def emit(name,p,s,layer,solid,note,anchor='bottom'):
    p=defringe(p); g=p.resize((max(1,round(p.width*s)),max(1,round(p.height*s))),Image.LANCZOS)
    p.save(f'assets/pl_{name}__native.png'); g.save(f'assets/pl_{name}.png')
    ax=[g.width//2,g.height//2] if anchor=='center' else [g.width//2,g.height-4]
    man['assets'].append({'id':'pl_'+name,'file':f'assets/pl_{name}.png','game_size_px':list(g.size),'native_size_px':list(p.size),'anchor_px':ax,'layer':layer,'solid':solid,'note':note})
def sheet(sheetkey,keyfn,names,s,bands,layer,solid_of,note_of,min_area=4000,anchor='bottom',cap=None):
    ps=rows(pieces(keyfn(raw(sheetkey)),min_area=min_area),bands); print(sheetkey,len(ps),'pieces for',len(names),'names')
    assert len(ps)==len(names),(sheetkey,len(ps))
    for n,(x,y,p) in zip(names,ps):
        sc=s if not cap or n not in cap else cap[n]/p.height
        emit(n,p,sc,layer(n) if callable(layer) else layer,solid_of(n),note_of(n),anchor if not n.startswith(('medallion','inlay')) else 'center')
# 1 plaza (row1: stall teal, stall orange, notice board; row2: cafe cream, planter flowers, planter shrub, planter herbs, cafe teal)
sheet('plaza',key,['stall_teal','stall_orange','notice_board','cafe_cream','planter_flowerbox','planter_stone','planter_crate','cafe_teal'],0.43,[512],'sort',lambda n:True,
      lambda n:'solid: DES must supply a footprint rectangle at the base (not authorised yet)')
# 2 medallion (row1: medallion; row2: strip, corner, rosette, cobble edge)
sheet('medallion',key,['medallion','inlay_strip','inlay_corner','inlay_rosette','inlay_cobble_edge'],0.42,[512],'decal',lambda n:False,lambda n:'decorative ground decal, non-solid, anchor centre',min_area=3000)
# 3 fences (row1 wood: long, short, corner, receding; row2 stone: long, short, corner, end)
sheet('fences',key,['fence_long','fence_short','fence_corner','fence_receding','wall_long','wall_short','wall_corner','wall_end'],0.28,[512],'sort',lambda n:False,
      lambda n:'decorative modular piece, place only on already-blocked tiles; non-solid in itself')
# 4 broadleaf (row1: round oak, tall oak, ancient mossy; row2: maple, blue-green oak, young)
sheet('broadleaf',key,['oak_round','oak_tall','oak_ancient','maple','oak_bluegreen','broadleaf_young'],0.56,[512],'sort',lambda n:True,lambda n:'solid trunk: same footprint as existing trees (trunk tile)')
# 5 blossom (row1: pink L, M, S; row2: teal blossom, willow L, willow S)
sheet('blossom',key_white,['blossom_pink_L','blossom_pink_M','blossom_pink_S','blossom_teal','willow_L','willow_S'],0.6,[512],'sort',lambda n:True,lambda n:'solid trunk: same footprint as existing trees (trunk tile)')
# 6 conifers (row1: spruce L, M, S, pine; row2: cypress, birch, young slender, poplar)
sheet('conifers',key,['spruce_L','spruce_M','spruce_S','pine','cypress','birch','slender_young','poplar'],0.62,[512],'sort',lambda n:True,lambda n:'solid trunk: same footprint as existing trees (trunk tile)',cap={'birch':236,'slender_young':190,'cypress':250,'poplar':250})
# 7 floor (ferns 3, flowers 4, logs 2, stumps 2, rocks 3, clover 2)
sheet('floor',key,['fern_a','fern_b','fern_c','flowers_white','flowers_blue','flowers_orange','flowers_yellow','log_long','log_short','stump_large','stump_small','rock_moss_L','rock_moss_M','rock_moss_S','clover_a','clover_b'],0.25,[290,520,760],
      lambda n:'sort' if n.startswith(('log','stump','rock')) else 'decal',lambda n:n.startswith(('log','stump','rock')),
      lambda n:'solid: like old logs/rocks, footprint on blocked tiles only' if n.startswith(('log','stump','rock')) else 'decorative ground cover, non-solid',min_area=3000)
json.dump(man,open('manifest.json','w'),indent=1); print(len(man['assets']),'assets')
