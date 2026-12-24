"""Cave-only scratch build for the in-game review (run from repo root; restore with `git checkout -- public`).
Data/atlas changes only: new floor+wall tile rows appended to the terrain atlas (tilemap reads any index), cave props swapped for the native assets at the SAME anchors, ring landmark image replaced (same 320x256).
No WorldScene/collision/layout change."""
import json, random, numpy as np
from scipy import ndimage as ndi
from PIL import Image
P='public/assets/'; A='docs/art/world_cave/assets/'
art=json.load(open(P+'data/world_ph__art_layer_v2.json')); region=json.load(open(P+'game/regions/region_ph_01.json'))
W,H=region['size']; blocked=np.zeros((H,W),bool)
for r in region['blocked']: blocked[r[1]:r[1]+r[3], r[0]:r[0]+r[2]]=True
names=art['ground_class_names']; cls=[[names[int(c)] for c in row] for row in art['ground_class_per_cell']]
# --- terrain atlas: UNIQUE floor tiles for every cave cell (continuous non-repeating floor, no tile steps), periodic 8x8 wall set for rock cells y<=29
cave_cells=[(x,y) for y in range(H) for x in range(W) if cls[y][x]=='cave']; xs=[c[0] for c in cave_cells]; ys=[c[1] for c in cave_cells]
x0,x1,y0,y1=min(xs)-1,max(xs)+1,min(ys)-1,max(ys)+1; bw,bh=x1-x0+1,y1-y0+1
src=np.asarray(Image.open(A+'cave_floor_periodic512.png').convert('RGB')).astype(float); mean=src.mean((0,1)); src=mean+(src-mean)*0.88   # calmer than the raw texture
rng=np.random.default_rng(11); CW,CH=bw*64,bh*64; acc=np.zeros((CH,CW,3)); sw2=np.zeros((CH,CW,1)); PS=256
win1=np.sin(np.pi*(np.arange(PS)+0.5)/PS)**2; win=(win1[:,None]*win1[None,:])[...,None]
big=np.tile(src,(2,2,1))
for py in range(-PS//2,CH,PS//2):
    for px in range(-PS//2,CW,PS//2):
        ox,oy=rng.integers(0,512,2); patch=big[oy:oy+PS,ox:ox+PS]-mean
        xa,ya=max(px,0),max(py,0); xb,yb=min(px+PS,CW),min(py+PS,CH)
        if xb<=xa or yb<=ya: continue
        w=win[ya-py:yb-py,xa-px:xb-px]; acc[ya:yb,xa:xb]+=w*patch[ya-py:yb-py,xa-px:xb-px]; sw2[ya:yb,xa:xb]+=w*w
canvas=mean+acc/np.sqrt(np.maximum(sw2,1e-6))
# smooth lighting: bright pool around the ring, darker toward the gate corridor, soft noise (continuous, per pixel)
yy,xx=np.mgrid[0:CH,0:CW]; wx=(xx/64.0)+x0; wy=(yy/64.0)+y0
d=np.hypot(wx-48.5,(wy-4.5)*1.1); light=np.clip(1.0-0.035*np.maximum(d-2.5,0),0.68,1.0)
nz=ndi.gaussian_filter(rng.standard_normal((CH//32+2,CW//32+2)),2.0); nz=ndi.zoom(nz,32,order=3)[:CH,:CW]; nz=nz/np.abs(nz).max()
light=(light*(1+0.10*nz))[...,None]; canvas=(canvas*light).clip(0,255)
cv_img=Image.fromarray(canvas.astype(np.uint8)).convert('RGBA'); cv_img.save('docs/art/world_cave/assets/cave_floor_composed.png')
nfloor=len(cave_cells); fbase=32; wbase=fbase+((nfloor+7)//8)*8; rows=(wbase+64)//8
ter=Image.open(P+'world/placeholder/world_ph__terrain_atlas.png').convert('RGBA'); new=Image.new('RGBA',(ter.width,rows*68),(0,0,0,0)); new.paste(ter,(0,0))
pad=Image.new('RGBA',(CW+8,CH+8)); pad.paste(cv_img,(4,4))
for k,(cx,cy) in enumerate(cave_cells):
    idx=fbase+k; col,row=idx%8,idx//8; px,py=(cx-x0)*64+4,(cy-y0)*64+4
    new.paste(pad.crop((px-2,py-2,px+66,py+66)),(col*68,row*68))
wtex=Image.open(A+'cave_wall_periodic512.png').convert('RGBA'); bigw=Image.new('RGBA',(516,516))
for ox in (-512,0,512):
    for oy in (-512,0,512): bigw.paste(wtex,(2+ox,2+oy))
for j in range(8):
    for i in range(8):
        idx=wbase+j*8+i; col,row=idx%8,idx//8; new.paste(bigw.crop((i*64,j*64,i*64+68,j*64+68)),(col*68,row*68))
new.save(P+'world/placeholder/world_ph__terrain_atlas.png')
g=art['ground']
for k,(cx,cy) in enumerate(cave_cells): g[cy][cx]=fbase+k
for y in range(min(H,30)):
    for x in range(W):
        if cls[y][x]=='rock': g[y][x]=wbase+(y%8)*8+(x%8)
# --- props atlas
old=Image.open(P+'world/placeholder/world_ph__props_atlas.png').convert('RGBA'); frames=dict(art['props_atlas']['frames'])
names2=['stalagmite_tall','stalagmite_mid','stalagmite_cluster','pillar_full','pillar_broken']+[f'crystal_{c}_{s}' for c in ('blue','teal','violet') for s in ('S','M','L','wall')]
atl=Image.new('RGBA',(1024,1100),(0,0,0,0)); atl.paste(old,(0,0)); x=0;y=700;rh=0
for n in names2:
    for flip in ((False,True) if n.endswith('wall') else (False,)):
        im=Image.open(A+f'cave_{n}.png').convert('RGBA'); im=im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im
        if x+im.width+2>1024: x=0;y+=rh+3;rh=0
        atl.alpha_composite(im,(x,y)); frames['cv_'+n+('_f' if flip else '')]={'x':x,'y':y,'w':im.width,'h':im.height,'anchor':[im.width//2,im.height-6]}; x+=im.width+3; rh=max(rh,im.height)
atl=atl.crop((0,0,1024,y+rh+3)); atl.save(P+'world/placeholder/world_ph__props_atlas.png'); art['props_atlas']['frames']=frames
rnd=random.Random(5); walk=~blocked
def right_open(tx,ty): return tx+1<W and walk[ty,tx+1]
def left_open(tx,ty): return tx>0 and walk[ty,tx-1]
cnt={}
for p in art['props']:
    tx,ty=p['x']//64,(p['y']-1)//64; pid=p['id']
    if pid=='prop_stalagmite_a': p['id']='cv_stalagmite_tall'
    elif pid=='prop_stalagmite_c': p['id']='cv_stalagmite_mid'
    elif pid=='prop_stalagmite_b': p['id']='cv_stalagmite_cluster'
    elif pid.startswith('prop_crystal_'):
        c=pid.split('_')[-1]
        if right_open(tx,ty) and not left_open(tx,ty): p['id']=f'cv_crystal_{c}_wall'
        elif left_open(tx,ty) and not right_open(tx,ty): p['id']=f'cv_crystal_{c}_wall_f'
        else: p['id']=f'cv_crystal_{c}_'+rnd.choice('SMML')
    cnt[p['id']]=cnt.get(p['id'],0)+1
# supplemental crystal clusters on the blocked rim of the Hollow, colour-banded; small ground clusters near the ring are decorative (DES decides collision)
dist=lambda tx,ty: min([max(abs(tx-a),abs(ty-b)) for a in range(max(0,tx-1),min(W,tx+2)) for b in range(max(0,ty-1),min(H,ty+2)) if walk[b,a]] or [9])
rr=random.Random(21); last=[]
for (tx,ty) in sorted([(x,y) for y in range(1,17) for x in range(36,62) if blocked[y,x] and cls[y][x] in ('rock','cave') and dist(x,y)==1],key=lambda t:(t[1],t[0])):
    if any(abs(tx-a)+abs(ty-b)<3 for a,b in last) or rr.random()>0.6: continue
    c='blue' if tx<46 else 'violet' if tx>52 else 'teal'
    if rr.random()<0.3: c=rr.choice(['blue','teal','violet'])
    kind=('wall_f' if left_open(tx,ty) and not right_open(tx,ty) else 'wall' if right_open(tx,ty) and not left_open(tx,ty) else rr.choice('SMML'))
    art['props'].append({'id':f'cv_crystal_{c}_{kind}','x':tx*64+32,'y':ty*64+58,'layer':'sort'}); last.append((tx,ty)); cnt[f'cv_crystal_{c}_{kind}']=cnt.get(f'cv_crystal_{c}_{kind}',0)+1
json.dump(art,open(P+'data/world_ph__art_layer_v2.json','w'),separators=(',',':'))
# --- ring landmark (same 320x256 canvas)
ring=Image.open(A+'cave_ring_awakened.png').convert('RGBA'); can=Image.new('RGBA',(320,256),(0,0,0,0)); can.alpha_composite(ring,((320-ring.width)//2,(256-ring.height)//2+4)); can.save(P+'world/placeholder/world_ph__glimmer_hollow.png')
print({k:v for k,v in cnt.items() if k.startswith('cv_')}, 'atlas',atl.size,new.size)
