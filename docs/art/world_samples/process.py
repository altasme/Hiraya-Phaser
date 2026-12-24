"""Sample pack processing (no credits): chroma-key the raw sheets, cut individual pieces, size them for the game (64 px tile), make the cave floor seamless."""
import numpy as np, json, glob
from PIL import Image
from scipy import ndimage as ndi
def key(path):
    im=np.asarray(Image.open(path).convert('RGB')).astype(float)/255; r,g,b=im[...,0],im[...,1],im[...,2]
    m=np.minimum(r,b)-g; a=1-np.clip((m-0.20)/0.35,0,1); a=np.where(a<0.04,0,a)
    M=np.array([1,0,1.0]); a3=np.maximum(a,0.05)[...,None]; c=np.clip((im-(1-a)[...,None]*M)/a3,0,1)
    edge=(a<0.98); mx=np.maximum(c[...,1],0); c2=c.copy()
    c2[...,0]=np.where(edge,np.minimum(c[...,0],mx+0.18*(c[...,0]-mx)),c[...,0]); c2[...,2]=np.where(edge,np.minimum(c[...,2],mx+0.18*(c[...,2]-mx)),c[...,2])
    return Image.fromarray((np.dstack([c2,a])*255).astype(np.uint8),'RGBA')
def pieces(im,min_area=2500,dil=5):
    A=np.asarray(im)[...,3]>8; lab,n=ndi.label(ndi.binary_dilation(A,iterations=dil)); out=[]
    for i,sl in enumerate(ndi.find_objects(lab)):
        m=(lab==i+1)&A
        if m.sum()<min_area: continue
        ys,xs=sl; arr=np.asarray(im).copy(); arr[~m,3]=0; p=Image.fromarray(arr,'RGBA').crop((xs.start,ys.start,xs.stop,ys.stop))
        bb=p.getbbox(); out.append((xs.start,ys.start,p.crop(bb)))
    return sorted(out,key=lambda t:(round(t[1]/260),t[0]))
raw={k:glob.glob(f'raw/{k}_*.png')[0] for k in ['tree_family','rock_formation','signpost','bench','crystal','vegetation','river_prop','cave_floor']}
# target in-game heights/widths (px at 64 px tile): (axis, size)
GAME={'tree_family':[('broad','h',224),('conifer','h',256),('slender','h',192)],
 'rock_formation':[('small_a','w',56),('hero','w',160),('small_b','w',64)],
 'signpost':[('single','h',96),('double','h',112)],
 'bench':[('plain','w',96),('cushion','w',96)],
 'crystal':[('blue','h',112),('teal','h',112),('violet','h',112)],
 'vegetation':[('fern_a','w',64),('fern_b','w',64),('bush_flowering','w',96),('moss','w',72),('flowers_blue','w',40),('flowers_orange','w',40),('flowers_white','w',40),('tuft_a','w',40),('tuft_b','w',40),('leaf_a','w',28),('leaf_b','w',28),('leaf_c','w',28),('leaf_d','w',28)],
 'river_prop':[('reeds_a','h',96),('reeds_b','h',72),('lily_pads','w',80),('stepping_stones','w',88),('driftwood','w',96)]}
man={'assets':[]}
for k,specs in GAME.items():
    ps=pieces(key(raw[k]),min_area=1200 if k=='vegetation' else 2500,dil=4 if k=='vegetation' else 6)
    print(k,len(ps),[p[2].size for p in ps])
    if k in ('tree_family','rock_formation','signpost','bench','crystal'): ps=sorted(ps,key=lambda t:t[0])   # single row, left to right
    if k=='river_prop': ps=sorted(ps,key=lambda t:(0 if t[1]<500 else 1,t[0]))   # reeds on top, then lily / stones / driftwood
    if k=='vegetation':   # reading order rows
        ps=sorted(ps,key=lambda t:(round((t[1]+t[2].height/2)/230),t[0]))
    for (name,ax,sz),(x,y,p) in zip(specs,ps):
        s=sz/(p.height if ax=='h' else p.width); g=p.resize((max(1,round(p.width*s)),max(1,round(p.height*s))),Image.LANCZOS)
        p.save(f'assets/wsp_{k}__{name}__native.png'); g.save(f'assets/wsp_{k}__{name}.png')
        man['assets'].append({'id':f'wsp_{k}__{name}','file':f'assets/wsp_{k}__{name}.png','game_size_px':list(g.size),'native_size_px':list(p.size),'anchor_px':[g.width//2,g.height-4]})
    if len(ps)!=len(specs): print('  WARNING piece count',len(ps),'expected',len(specs))
# cave floor: centre square, make seamless by half-offset cosine blend
f=Image.open(raw['cave_floor']).convert('RGB'); w,h=f.size; s=min(w,h); f=f.crop(((w-s)//2,0,(w-s)//2+s,s)).resize((512,512),Image.LANCZOS)
a=np.asarray(f).astype(float)
def seam(arr): return float(np.mean(np.abs(arr[:,0]-arr[:,-1]))+np.mean(np.abs(arr[0]-arr[-1])))
sh=np.roll(a,(256,256),(0,1)); x=np.linspace(0,1,512); wx=np.sin(np.pi*x)**2; mask=(wx[:,None]*wx[None,:])[...,None]   # 1 in centre of the ORIGINAL, 0 at edges
# blend original (good in centre) with shifted copy (good at the edges of the original after shift)
seamless=a*mask+sh*(1-mask); print('edge difference before/after',round(seam(a),2),round(seam(seamless),2))
t=Image.fromarray(seamless.clip(0,255).astype(np.uint8)); t.save('assets/wsp_cave_floor__tile512.png'); t.resize((64,64),Image.LANCZOS).save('assets/wsp_cave_floor__tile64.png')
man['assets'].append({'id':'wsp_cave_floor__tile','file':'assets/wsp_cave_floor__tile512.png','game_size_px':[64,64],'native_size_px':[512,512],'note':'seamless by half-offset blend (post-processing, no credit)'})
json.dump(man,open('manifest.json','w'),indent=1)
