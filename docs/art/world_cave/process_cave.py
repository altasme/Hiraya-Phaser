"""Cave batch processing (no credits): key sheets, cut pieces, size to game scale, make floor/wall textures periodic (Moisan periodic+smooth decomposition, 512 px = 8x8 tiles)."""
import numpy as np, json, glob, os
from PIL import Image
from scipy import ndimage as ndi
import sys; sys.path.insert(0,'../world_samples')
def key(path):
    im=np.asarray(Image.open(path).convert('RGB')).astype(float)/255; r,g,b=im[...,0],im[...,1],im[...,2]
    m=np.minimum(r,b)-g; a=1-np.clip((m-0.20)/0.35,0,1); a=np.where(a<0.04,0,a)
    M=np.array([1,0,1.0]); a3=np.maximum(a,0.05)[...,None]; c=np.clip((im-(1-a)[...,None]*M)/a3,0,1)
    edge=(a<0.98); mx=np.maximum(c[...,1],0); c2=c.copy()
    c2[...,0]=np.where(edge,np.minimum(c[...,0],mx+0.18*(c[...,0]-mx)),c[...,0]); c2[...,2]=np.where(edge,np.minimum(c[...,2],mx+0.18*(c[...,2]-mx)),c[...,2])
    return Image.fromarray((np.dstack([c2,a])*255).astype(np.uint8),'RGBA')
def key_violet(path):
    # violet crystals are close to the magenta key colour: key by distance to (255,0,255) and flood from the border only, so crystal pixels are never keyed
    im=np.asarray(Image.open(path).convert('RGB')).astype(float); d=np.sqrt(((im-np.array([255,0,255.0]))**2).sum(-1))
    cand=d<120; lab,n=ndi.label(cand); border=set(np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]))-{0}; bg=np.isin(lab,list(border))
    near=ndi.binary_dilation(bg,iterations=3)&~bg; a=np.ones(d.shape); a[bg]=0; a[near]=np.clip((d[near]-70)/110,0,1)
    return Image.fromarray(np.dstack([im,a*255]).astype(np.uint8),'RGBA')
def pieces(im,min_area=4000,dil=6):
    A=np.asarray(im)[...,3]>8; lab,n=ndi.label(ndi.binary_dilation(A,iterations=dil)); out=[]
    for i,sl in enumerate(ndi.find_objects(lab)):
        m=(lab==i+1)&A
        if m.sum()<min_area: continue
        ys,xs=sl; arr=np.asarray(im).copy(); arr[~m,3]=0; p=Image.fromarray(arr,'RGBA').crop((xs.start,ys.start,xs.stop,ys.stop)); out.append((xs.start,ys.start,p.crop(p.getbbox())))
    return out
raw=lambda k:glob.glob(f'raw/{k}_*.png')[0]
os.makedirs('assets',exist_ok=True); man={'assets':[]}
def defringe(p):
    a=np.asarray(p).astype(float); al=a[...,3]/255; interior=ndi.binary_erosion(al>0.97,iterations=3).astype(float)
    num=np.stack([ndi.gaussian_filter(a[...,c]*interior,3.0) for c in range(3)],-1); den=ndi.gaussian_filter(interior,3.0)[...,None]
    fill=num/np.maximum(den,1e-4); zone=((al>0)&(interior==0))[...,None]&(den>1e-3)
    a[...,:3]=np.where(zone,fill,a[...,:3]); return Image.fromarray(a.clip(0,255).astype(np.uint8),'RGBA')
def emit(name,x,p,ax,sz,note=''):
    p=defringe(p)
    s=sz/(p.height if ax=='h' else p.width); g=p.resize((max(1,round(p.width*s)),max(1,round(p.height*s))),Image.LANCZOS)
    p.save(f'assets/cave_{name}__native.png'); g.save(f'assets/cave_{name}.png')
    man['assets'].append({'id':'cave_'+name,'file':f'assets/cave_{name}.png','game_size_px':list(g.size),'native_size_px':list(p.size),'anchor_px':[g.width//2,g.height-4],'note':note})
# props: top row 3 stalagmites, bottom row 2 pillars
ps=pieces(key(raw('props'))); top=sorted([p for p in ps if p[1]<400],key=lambda t:t[0]); bot=sorted([p for p in ps if p[1]>=400],key=lambda t:t[0]); print('props',len(top),len(bot))
for (n,ax,sz),(x,y,p) in zip([('stalagmite_tall','h',150),('stalagmite_mid','h',116),('stalagmite_cluster','h',92)],top): emit(n,x,p,ax,sz)
for (n,ax,sz),(x,y,p) in zip([('pillar_full','h',168),('pillar_broken','h',124)],bot): emit(n,x,p,ax,sz)
# crystals: one sheet per colour, 4 pieces left to right: small, medium, large, wall-embedded
for c in ('blue','teal','violet'):
    ps=sorted(pieces(key_violet(raw('crystal_'+c)) if c=='violet' else key(raw('crystal_'+c))),key=lambda t:t[0]); print('crystal',c,len(ps))
    for (n,ax,sz),(x,y,p) in zip([('S','h',88),('M','h',117),('L','h',152),('wall','h',122)],ps): emit(f'crystal_{c}_{n}',x,p,ax,sz,'native, grows out of rock' )
# ring: two variants, left dormant, right awakened
ps=sorted(pieces(key(raw('ring')),min_area=20000),key=lambda t:t[0]); print('ring',len(ps))
for n,(x,y,p) in zip(['ring_dormant','ring_awakened'],ps): emit(n,x,p,'w',300)
# gate (closed left, open right), boulders (top row) and mushrooms (bottom row)
ps=sorted(pieces(key(raw('gate')),min_area=60000),key=lambda t:t[0]); print('gate',len(ps))
for n,(x,y,p) in zip(['gate_closed','gate_open'],ps): emit(n,x,p,'w',448)
ps=pieces(key(raw('boulders'))); top=sorted([p for p in ps if p[1]<520],key=lambda t:t[0]); bot=sorted([p for p in ps if p[1]>=520],key=lambda t:t[0]); print('boulders',len(top),len(bot))
for (n,ax,sz),(x,y,p) in zip([('boulder_L','w',132),('boulder_M','w',98),('boulder_S','w',68)],top): emit(n,x,p,ax,sz)
for (n,ax,sz),(x,y,p) in zip([('mushroom_L','w',64),('mushroom_M1','w',52),('mushroom_M2','w',52),('mushroom_pair','w',40)],bot): emit(n,x,p,ax,sz)
# floor / wall periodic textures
def periodic(u):
    u=u.astype(float); H,W,C=u.shape; out=np.zeros_like(u)
    q=np.arange(W)[None,:]; r=np.arange(H)[:,None]; den=2*np.cos(2*np.pi*q/W)+2*np.cos(2*np.pi*r/H)-4; den[0,0]=1
    for c in range(C):
        ch=u[...,c]; v=np.zeros_like(ch); d1=ch[-1,:]-ch[0,:]; v[0,:]+=d1; v[-1,:]-=d1; d2=ch[:,-1]-ch[:,0]; v[:,0]+=d2; v[:,-1]-=d2
        f=np.fft.fft2(v)/den; f[0,0]=0; s=np.real(np.fft.ifft2(f)); out[...,c]=ch-s
    return out
old=np.asarray(Image.open('../../../public/assets/world/placeholder/world_ph__terrain_atlas.png').convert('RGB')).astype(float)
def oldmean(i): return old[(i//8)*68+2:(i//8)*68+66,(i%8)*68+2:(i%8)*68+66].mean()
for k,target in (('floor',0.78*np.mean([oldmean(i) for i in (4,5,6,7)])),('wall',0.74*np.mean([oldmean(i) for i in (28,29,30,31)]))):
    im=Image.open(raw(k)).convert('RGB').resize((512,512),Image.LANCZOS); a=np.asarray(im).astype(float)
    def seam(x): return float(np.mean(np.abs(x[:,0]-x[:,-1]))+np.mean(np.abs(x[0]-x[-1])))
    p=periodic(a); m=p.mean(); 
    if k=='floor': p=p*(target/m) if m>target else p
    else: p=p*(target/m)
    p=p.clip(0,255).astype(np.uint8); print(k,'mean',round(a.mean(),1),'->',round(p.mean(),1),'old',round(target,1),'edge diff',round(seam(a),2),'->',round(seam(p.astype(float)),2))
    Image.fromarray(p).save(f'assets/cave_{k}_periodic512.png')
    man['assets'].append({'id':f'cave_{k}_periodic512','file':f'assets/cave_{k}_periodic512.png','game_size_px':[512,512],'note':'periodic over 8x8 tiles; tile idx = base+(y%8)*8+(x%8)'})
json.dump(man,open('manifest.json','w'),indent=1)
