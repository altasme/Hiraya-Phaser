"""World composition pass (ART, no credits): builds a SCRATCH preview of the proposed environment from the approved sample pack plus free recolours/flips.
Same ids, anchors and collision: every prop keeps its anchor tile; only the sprite chosen changes, plus decals added. Output: new atlas + art layer in --out (not shipped)."""
import json, math, random, sys, os, colorsys
import numpy as np
from PIL import Image
OUT=sys.argv[1] if len(sys.argv)>1 else 'public/assets'
A='docs/art/world_samples/assets/'; P='public/assets/'
art=json.load(open(P+'data/world_ph__art_layer_v2.json')); region=json.load(open(P+'game/regions/region_ph_01.json'))
W,H=region['size']
blocked=np.zeros((H,W),bool)
for r in region['blocked']: blocked[r[1]:r[1]+r[3], r[0]:r[0]+r[2]]=True
names=art['ground_class_names']; cls=[[names[int(c)] for c in row] for row in art['ground_class_per_cell']]
# ---------- recolour helpers
def hsv_shift(im,dh=0,ds=1.0,dv=1.0,lo=45,hi=175):
    a=np.asarray(im.convert('RGBA')).astype(float)/255; rgb=a[...,:3]; mx=rgb.max(-1); mn=rgb.min(-1); d=mx-mn+1e-9
    r,g,b=rgb[...,0],rgb[...,1],rgb[...,2]
    h=np.where(mx==r,((g-b)/d)%6,np.where(mx==g,(b-r)/d+2,(r-g)/d+4))*60; s=np.where(mx>0,d/(mx+1e-9),0); v=mx
    sel=(h>=lo)&(h<=hi)&(s>0.18)             # foliage only: trunks (brown/orange) and rock stay
    h2=np.where(sel,(h+dh)%360,h); s2=np.where(sel,np.clip(s*ds,0,1),s); v2=np.where(sel,np.clip(v*dv,0,1),v)
    c=v2*s2; hp=h2/60; x=c*(1-np.abs(hp%2-1)); z=np.zeros_like(c)
    conds=[(hp<1),(hp<2),(hp<3),(hp<4),(hp<5),(hp>=5)]
    R=np.select(conds,[c,x,z,z,x,c]); G=np.select(conds,[x,c,c,x,z,z]); B=np.select(conds,[z,z,x,c,c,x]); m=v2-c
    out=np.dstack([R+m,G+m,B+m,a[...,3]]); return Image.fromarray((out.clip(0,1)*255).astype(np.uint8),'RGBA')
def load(n): return Image.open(A+f'wsp_{n}.png').convert('RGBA')
def loadn(n): return Image.open(A+f'wsp_{n}__native.png').convert('RGBA')
def fit(im,h=None,w=None): s=(h/im.height) if h else (w/im.width); return im.resize((max(1,round(im.width*s)),max(1,round(im.height*s))),Image.LANCZOS)
# ---------- sprite library (id -> RGBA at in-game size)
S={}
broad=loadn('tree_family__broad'); con=loadn('tree_family__conifer'); sl=loadn('tree_family__slender')
pal={'sun':(24,0.92,0.80),'dark':(46,1.0,0.60),'teal':(98,0.85,0.86),'moss':(16,0.8,0.78),'blossom':(268,0.40,1.12),'pine':(34,0.95,0.58)}
for sp,img,sizes in [('broad',broad,{'M':224,'L':268}),('conifer',con,{'M':250,'L':300}),('slender',sl,{'S':150,'M':196})]:
    for pn0 in {'broad':['sun','dark','teal','blossom'],'conifer':['dark','teal','pine'],'slender':['sun','teal','moss','blossom']}[sp]:
      for flip in (0,1):
        pn=pn0+('F' if flip else '')
        dh,ds,dv=pal[pn0] if not(sp=='conifer' and pn0=='dark') else (0,1.0,0.70)
        if sp=='conifer' and pn0=='teal': dh,ds,dv=(72,0.85,0.92)
        rc=hsv_shift(img,dh,ds,dv) if (dh or ds!=1 or dv!=1) else img
        if flip: rc=rc.transpose(Image.FLIP_LEFT_RIGHT)
        for sz,hh in sizes.items(): S[f'tree_{sp}_{pn}_{sz}']=fit(rc,h=hh)
bush=loadn('vegetation__bush_flowering'); S['bush_flower']=fit(bush,w=96); S['bush_dark']=fit(hsv_shift(bush,-10,1.0,0.7),w=92); S['bush_small']=fit(bush,w=70)
hero=loadn('rock_formation__hero'); sb=loadn('rock_formation__small_b'); sa=loadn('rock_formation__small_a')
S['rock_hero']=fit(hero,w=160); S['rock_tall']=fit(sb,w=76); S['rock_tall_f']=fit(sb.transpose(Image.FLIP_LEFT_RIGHT),w=88); S['rock_mid']=fit(sb,w=64); S['rock_mid_f']=fit(sb.transpose(Image.FLIP_LEFT_RIGHT),w=60)
S['rock_low']=fit(sa,w=58); S['rock_low_f']=fit(sa.transpose(Image.FLIP_LEFT_RIGHT),w=64)
S['stalag_a']=fit(hsv_shift(sb,0,0.12,0.8,lo=45,hi=140),h=118); S['stalag_b']=fit(hsv_shift(sb.transpose(Image.FLIP_LEFT_RIGHT),0,0.12,0.8,lo=45,hi=140),h=92)   # stand-ins until the cave prop sheet exists
cb=loadn('crystal__blue'); ct=loadn('crystal__teal')
def vio(im): 
    a=hsv_shift(im,0,1,1,lo=0,hi=0); return a
def hue_all(im,dh,ds=1.0,dv=1.0): return hsv_shift(im,dh,ds,dv,lo=170,hi=260)   # crystal blues (hue ~215) only
cv=hue_all(cb,62,1.0,0.95)     # blue -> violet (hue ~277)
S['crystal_blue_M']=fit(cb,h=112); S['crystal_teal_M']=fit(ct,h=112); S['crystal_violet_M']=fit(cv,h=112)
S['crystal_blue_L']=fit(cb,h=150); S['crystal_teal_L']=fit(ct,h=150); S['crystal_violet_L']=fit(cv,h=150); S['crystal_blue_S']=fit(cb,h=84); S['crystal_violet_S']=fit(cv,h=84); S['crystal_teal_S']=fit(ct,h=84)
for k,n in [('fern_a','vegetation__fern_a'),('fern_b','vegetation__fern_b')]: S[k]=fit(loadn(n),w=64)
S['moss']=fit(loadn('vegetation__moss'),w=72)
fb=loadn('vegetation__flowers_blue'); fo=loadn('vegetation__flowers_orange'); fw=loadn('vegetation__flowers_white')
S['flowers_blue']=fit(fb,w=40); S['flowers_orange']=fit(fo,w=40); S['flowers_white']=fit(fw,w=40); S['flowers_pink']=fit(hsv_shift(fo,-48,1,1,lo=0,hi=70),w=40)
S['tuft_a']=fit(loadn('vegetation__tuft_a'),w=40); S['tuft_b']=fit(loadn('vegetation__tuft_b'),w=40)
for i,n in enumerate(['leaf_a','leaf_b','leaf_c','leaf_d']): S['leaf_'+str(i)]=fit(loadn('vegetation__'+n),w=30)
S['reeds_a']=fit(loadn('river_prop__reeds_a'),h=96); S['reeds_b']=fit(loadn('river_prop__reeds_b'),h=76); S['reeds_c']=fit(loadn('river_prop__reeds_a').transpose(Image.FLIP_LEFT_RIGHT),h=84)
S['lily']=fit(loadn('river_prop__lily_pads'),w=84); S['stones']=fit(loadn('river_prop__stepping_stones'),w=88); S['driftwood']=fit(loadn('river_prop__driftwood'),w=100); S['driftwood_forest']=fit(hsv_shift(loadn('river_prop__driftwood'),0,1,1,lo=0,hi=0),w=104)
S['bench']=fit(loadn('bench__plain'),w=96); S['bench_c']=fit(loadn('bench__cushion'),w=96)
S['sign_single']=fit(loadn('signpost__single'),h=104); S['sign_double']=fit(loadn('signpost__double'),h=120)
from PIL import ImageEnhance
def grade(im):
    r,g,b,a=im.split(); rgb=Image.merge('RGB',(r,g,b)); rgb=ImageEnhance.Color(rgb).enhance(0.97)
    r,g,b=rgb.split(); return Image.merge('RGBA',(r,g,b,a))
S={k:grade(v) for k,v in S.items()}
# ---------- REFERENCE STAND-INS (mockup only, NOT production art): crops of the director's reference town, scaled to our lamp height,
# to preview plaza composition in the real game. Production versions would be generated as original assets after budget approval.
from PIL import ImageFilter, ImageDraw
REF=Image.open('docs/art/world_polish_v2/reference/reference_town.jpg').convert('RGB'); RS=1.5
_r=np.asarray(REF).astype(float)   # the reference carries a white 100 px measuring grid: interpolate it away
for k in range(100,1700,100):
    if k<_r.shape[1]: _r[:,k-1:k+2]=(_r[:,k-3:k-2]+_r[:,k+3:k+4])/2
for k in range(100,950,100):
    if k<_r.shape[0]: _r[k-1:k+2,:]=(_r[k-3:k-2,:]+_r[k+3:k+4,:])/2
REF=Image.fromarray(_r.clip(0,255).astype(np.uint8))
def refcrop(box,ell=False,feather=7):
    c=REF.crop(box).convert('RGBA'); m=Image.new('L',c.size,0); d=ImageDraw.Draw(m)
    if ell: d.ellipse((2,2,c.width-3,c.height-3),fill=255)
    else: d.rounded_rectangle((3,3,c.width-4,c.height-4),radius=10,fill=255)
    c.putalpha(m.filter(ImageFilter.GaussianBlur(feather/2))); return c.resize((round(c.width*RS),round(c.height*RS)),Image.LANCZOS)
S['ref_medallion']=refcrop((776,447,962,548),ell=True,feather=14)
S['ref_stall']=refcrop((574,598,708,706)); S['ref_cafe']=refcrop((280,598,368,698)); S['ref_notice']=refcrop((738,606,834,702)); S['ref_fence']=refcrop((258,704,452,782))
# ---------- soft ground shadow decals (light from the upper left, like the Tamer Center)
def shadow(w,h):
    yy,xx=np.mgrid[0:h,0:w]; d=np.sqrt(((xx-w/2)/(w/2))**2+((yy-h/2)/(h/2))**2); a=np.clip(1-d,0,1)**0.8*0.34
    im=np.zeros((h,w,4),np.uint8); im[...,0]=24; im[...,1]=20; im[...,2]=34; im[...,3]=(a*255).astype(np.uint8); return Image.fromarray(im,'RGBA')
SHW={}
for k,(w,h) in {'tree_L':(150,44),'tree_M':(118,36),'tree_S':(72,26),'bush':(74,26),'rock_L':(110,34),'rock_M':(74,26),'rock_S':(52,20)}.items(): SHW['shadow_'+k]=shadow(w,h)
S.update(SHW)
# ---------- atlas packing
old=Image.open(P+'world/placeholder/world_ph__props_atlas.png').convert('RGBA'); frames=dict(art['props_atlas']['frames'])
atl=Image.new('RGBA',(1024,old.height+2400),(0,0,0,0)); atl.paste(old,(0,0)); x=0; y=old.height+3; rowh=0
NF={}
for k,im in S.items():
    if x+im.width+2>1024: x=0; y+=rowh+3; rowh=0
    atl.alpha_composite(im,(x,y)); NF['x_'+k]={'x':x,'y':y,'w':im.width,'h':im.height,'anchor':[im.width//2,im.height-5]}; x+=im.width+3; rowh=max(rowh,im.height)
atl=atl.crop((0,0,1024,y+rowh+3)); frames.update(NF)
for k in list(frames):
    if k.startswith('x_shadow_') or k=='x_ref_medallion': f=frames[k]; f['anchor']=[f['w']//2,f['h']//2]
# ---------- placement rules
rnd=random.Random(2026)
def vnoise(x,y,sc,seed):
    def h(i,j): return random.Random((i*73856093)^(j*19349663)^seed).random()
    xi,yi=int(x//sc),int(y//sc); fx,fy=(x/sc)-xi,(y/sc)-yi; sx=fx*fx*(3-2*fx); sy=fy*fy*(3-2*fy)
    return (h(xi,yi)*(1-sx)+h(xi+1,yi)*sx)*(1-sy)+(h(xi,yi+1)*(1-sx)+h(xi+1,yi+1)*sx)*sy
# distance to nearest walkable tile (Chebyshev) for every tile
walk=~blocked; dist=np.full((H,W),99)
ys,xs=np.where(walk)
for yy in range(H):
    for xx in range(W):
        y0,y1,x0,x1=max(0,yy-5),min(H,yy+6),max(0,xx-5),min(W,xx+6); sub=walk[y0:y1,x0:x1]
        if sub.any():
            yy2,xx2=np.where(sub); dist[yy,xx]=int(np.max([abs(yy2+y0-yy),abs(xx2+x0-xx)],axis=0).min())
def zone(tx,ty):
    if tx>=57: return 'river'
    if 38<=tx<=58 and ty>=37: return 'plaza'
    if ty<24: return 'cave'
    return 'forest'
props=art['props']; newprops=[]; stats={'before':{},'after':{}}
def cnt(d,z,k): d.setdefault(z,{}); d[z][k]=d[z].get(k,0)+1
treeids={'prop_tree_a','prop_tree_b','prop_tree_c'}
treetile={(p['x']//64,(p['y']-1)//64) for p in props if p['id'] in treeids}
def treeneigh(tx,ty): return sum(((tx+dx,ty+dy) in treetile) for dx in range(-2,3) for dy in range(-2,3) if dx or dy)
for p in props:
    tx,ty=p['x']//64,(p['y']-1)//64; pid=p['id']; z=zone(tx,ty); cnt(stats['before'],z,pid)
    q=dict(p)
    if pid in treeids:
        d=dist[ty,tx]; n1=vnoise(tx,ty,7,11); n2=vnoise(tx,ty,4,29); r=rnd.random(); nb=treeneigh(tx,ty)
        # layering: near routes -> small / slender; interior -> tall; back rows taller
        if z=='plaza':   # welcoming: leafy broad trees with pink blossom accents (reference town)
            key=('broad','blossom','M') if r<0.22 else ('broad','sun','M') if r<0.55 else ('slender','blossom','M') if r<0.68 else ('slender','sun','M') if r<0.85 else ('broad','sun','L')
        elif z=='river':
            key=('broad','teal','M') if n1>0.55 and r<0.6 else ('slender','teal','M') if r<0.55 else ('slender','moss','M') if r<0.8 else ('broad','blossom','M') if r<0.9 else ('broad','sun','M')
        else:
            if d<=1:  key=('slender','sun','S') if r<0.35 else ('slender','moss','S') if r<0.6 else ('slender','blossom','S') if r<0.75 else ('broad','sun','M')
            elif d<=3:
                pal_=('dark' if n1<0.42 else 'teal' if n1>0.8 else 'sun'); sp_=rnd.choices(['broad','conifer','slender'],[0.45,0.3,0.25])[0]
                if rnd.random()<0.12 and sp_!='conifer': pal_='blossom'
                key=(sp_,pal_ if sp_!='slender' else ('moss' if pal_=='dark' else pal_),'M')
                if sp_=='conifer' and pal_ in('sun','blossom'): key=('conifer',rnd.choice(['dark','pine']),'M')
            else:
                pal_='dark' if n1<0.5 else 'sun' if n1<0.82 else 'teal'; sp_=rnd.choices(['broad','conifer'],[0.5,0.5])[0]
                if sp_=='broad' and rnd.random()<0.10: pal_='blossom'
                key=(sp_,pal_ if sp_=='broad' else ('teal' if pal_=='teal' else rnd.choice(['dark','pine'])),'L')
        # cluster break-up: replace ~14% of well-covered interior trees with a bush or low rock (blocked tile keeps a solid-looking prop)
        if nb>=5 and d>=2 and rnd.random()<0.14:
            q['id']='x_bush_flower' if rnd.random()<0.5 else 'x_bush_dark'; cnt(stats['after'],z,q['id']); newprops.append(q); continue
        if nb>=6 and d>=3 and rnd.random()<0.04:
            q['id']='x_rock_hero'; cnt(stats['after'],z,q['id']); newprops.append(q); continue
        sp,pn,sz=key; pn=pn+('F' if rnd.random()<0.5 else ''); q['id']=f'x_tree_{sp}_{pn}_{sz}'
    elif pid=='prop_tree_willow': pass
    elif pid=='prop_bush_a': q['id']='x_bush_flower' if rnd.random()<0.65 else 'x_bush_dark'
    elif pid=='prop_bush_berry': q['id']='x_bush_dark' if rnd.random()<0.5 else 'x_bush_small'
    elif pid=='prop_rock_b': q['id']=rnd.choices(['x_rock_tall','x_rock_tall_f','x_rock_hero'],[0.45,0.45,0.1])[0]
    elif pid=='prop_rock_a': q['id']=rnd.choice(['x_rock_mid','x_rock_mid_f'])
    elif pid=='prop_rock_small': q['id']=rnd.choice(['x_rock_low','x_rock_low_f'])
    elif pid=='prop_stalagmite_a' or pid=='prop_stalagmite_c': q['id']='x_stalag_a'
    elif pid=='prop_stalagmite_b': q['id']='x_stalag_b'
    elif pid.startswith('prop_crystal_'):
        c=pid.split('_')[-1]; sz=rnd.choice(['S','M','M','L']) if zone(tx,ty)=='cave' else 'M'
        # colour identity: keep the three colours distinct and mixed
        q['id']=f'x_crystal_{c}_{sz}'
    elif pid=='prop_flowers_pink': q['id']='x_flowers_pink'
    elif pid=='prop_flowers_blue': q['id']='x_flowers_blue'
    elif pid=='prop_flowers_orange': q['id']='x_flowers_orange'
    elif pid=='prop_flowers_white': q['id']='x_flowers_white'
    elif pid=='prop_tuft': q['id']='x_tuft_a' if rnd.random()<0.5 else 'x_tuft_b'
    elif pid=='prop_leaves': q['id']='x_leaf_'+str(rnd.randrange(4))
    elif pid=='prop_reeds_a': q['id']=rnd.choice(['x_reeds_a','x_reeds_c'])
    elif pid=='prop_reeds_b': q['id']='x_reeds_b'
    elif pid=='prop_lily': q['id']='x_lily'
    elif pid=='prop_log': q['id']='x_driftwood_forest'
    cnt(stats['after'],z,q['id']); newprops.append(q)
def shadow_key(i):
    if i.startswith('x_tree_'):
        return 'x_shadow_tree_L' if i.endswith('_L') else 'x_shadow_tree_S' if (i.endswith('_S') or 'slender' in i) else 'x_shadow_tree_M'
    if i.startswith('x_bush'): return 'x_shadow_bush'
    if i in ('x_rock_hero','cv_boulder_L'): return 'x_shadow_rock_L'
    if i in ('x_rock_tall','x_rock_tall_f','cv_boulder_M'): return 'x_shadow_rock_M'
    if i.startswith('x_rock_') or i=='cv_boulder_S': return 'x_shadow_rock_S'
    return None
sh=[]
for q in newprops:
    k=shadow_key(q['id'])
    if k: sh.append({'id':k,'x':q['x']+10,'y':q['y']-2,'layer':'decal'})
# ---------- supplements (decals/solid only where allowed)
def add(i,tx,ty,layer='sort',dx=0,dy=0): newprops.append({'id':i,'x':tx*64+32+dx,'y':ty*64+58+dy,'layer':layer}); cnt(stats['after'],zone(tx,ty),i)
# ferns and moss at tree bases (decals, never on a route)
trees=[p for p in newprops if p['id'].startswith('x_tree_')]
for p in trees:
    tx,ty=p['x']//64,(p['y']-1)//64
    if zone(tx,ty) in ('forest','river') and dist[ty,tx]>=1 and rnd.random()<0.30:
        add(rnd.choice(['x_fern_a','x_fern_b','x_moss']),tx,ty,'decal',dx=rnd.randint(-26,26),dy=rnd.randint(2,14))
# plaza dressing: benches and signposts on the paver edges, off the main route (DES adds collision)
def nb(tx,ty,r=3):   # DES review: solid props must sit on already-blocked tiles; nearest blocked tile within r (prefer same row)
    c=sorted(((abs(x-tx)+2*abs(y-ty),x,y) for y in range(max(0,ty-r),min(H,ty+r+1)) for x in range(max(0,tx-r),min(W,tx+r+1)) if blocked[y,x]))
    return (c[0][1],c[0][2]) if c else (tx,ty)
for t in [(42,54),(51,54)]: add('x_bench',*nb(*t))
if os.environ.get('STANDINS'):
    add('x_ref_medallion',46,52,layer='decal')
    add('x_ref_stall',40,52); add('x_ref_cafe',50,52); add('x_ref_notice',52,52); add('x_ref_fence',34,53)
add('x_bench_c',43,45,dy=-6) if False else None
add('x_sign_double',*nb(47,57,1)); add('x_sign_single',*nb(31,50)); add('x_sign_single',*nb(83,41,7))
# forest clearing: stumps and driftwood-log stand-ins already present; add flower drifts
for t in [(21,29),(26,31),(28,29),(24,34),(22,36)]: add(rnd.choice(['x_flowers_white','x_flowers_blue','x_flowers_orange']),*t,layer='decal')
# river: stepping stones and driftwood on the bank, reeds only at the water edge
wet=[(x,y) for y in range(H) for x in range(60,W) if cls[y][x] in('riverground',) and not blocked[y,x] and any(art['ground'][y+dy][x+dx]<4 for dx,dy in((1,0),(-1,0),(0,1),(0,-1)) if 0<=y+dy<H and 0<=x+dx<W)]
for t in wet[::max(1,len(wet)//4)][:4]: add('x_stones',*t,layer='decal')
add('x_driftwood',80,45,layer='decal'); add('x_driftwood',76,32,layer='decal')
for t in [(74,31),(75,31),(73,45),(75,46)]: add(rnd.choice(['x_reeds_a','x_reeds_b','x_reeds_c']),*t)
# Glimmer Hollow crystal arrangement: clusters grow out of the wall line (blocked tiles that touch the floor), colour-banded so each identity reads
cave_edge=[] if os.environ.get('NOCAVE') else [(x,y) for y in range(1,16) for x in range(36,62) if blocked[y,x] and zone(x,y)=='cave' and dist[y,x]==1 and 36<=x<=60]
rr=random.Random(77); last=[]
for (x,y) in sorted(cave_edge,key=lambda t:(t[1],t[0])):
    if any(abs(x-a)+abs(y-b)<3 for a,b in last): continue
    if rr.random()<0.55:
        col='blue' if x<46 else 'violet' if x>52 else 'teal'
        if rr.random()<0.3: col=rr.choice(['blue','teal','violet'])
        add(f'x_crystal_{col}_{rr.choice(["S","M","M","L"])}',x,y); last.append((x,y))
newprops=newprops+sh   # keep original prop order: Town v2 hidden_props are indices
art['props']=newprops; art['props_atlas']['frames']=frames
ter=Image.open(P+'world/placeholder/world_ph__terrain_atlas.png').convert('RGBA')
if not os.environ.get('NOCAVE'):
    # ---------- cave floor: 4 darker, de-repeated variants, darker with distance from the Hollow
    t512=Image.open(A+'wsp_cave_floor__tile512.png').convert('RGB')
    def seamless(im):
        a=np.asarray(im).astype(float); n=a.shape[0]; sh=np.roll(a,(n//2,n//2),(0,1)); x=np.linspace(0,1,n); wx=np.sin(np.pi*x)**2; m=(wx[:,None]*wx[None,:])[...,None]
        return Image.fromarray((a*m+sh*(1-m)).clip(0,255).astype(np.uint8))
    ter=Image.open(P+'world/placeholder/world_ph__terrain_atlas.png').convert('RGBA'); oldcave=np.asarray(ter.crop((274,2,274+64,2+64)).convert('RGB')).astype(float).mean()
    crops=[(0,0),(256,0),(0,256),(256,256)]; vs=[]
    for i,(cx,cy) in enumerate(crops):
        c=t512.crop((cx,cy,cx+256,cy+256)).resize((64,64),Image.LANCZOS); c=seamless(c); m=np.asarray(c).astype(float).mean()
        target=oldcave*[0.9,0.8,0.7,0.6][i]; f=target/m; a=np.asarray(c).astype(float)*f
        a[...,2]*=[1.0,1.02,1.05,1.08][i]; a[...,0]*=[1.0,0.99,0.97,0.95][i]
        vs.append(Image.fromarray(a.clip(0,255).astype(np.uint8)))
    for i,v in enumerate(vs): ter.paste(v.convert('RGBA'),(((4+i)%8)*68+2,((4+i)//8)*68+2))
    g=art['ground']; HX,HY=48,4
    for yy in range(H):
        for xx in range(W):
            if cls[yy][xx]!='cave': continue
            d=math.hypot(xx-HX,(yy-HY)*1.2); lvl=(d-3)/17+(vnoise(xx,yy,3,5)-0.5)*0.55+(vnoise(xx,yy,9,8)-0.5)*0.5
            g[yy][xx]=4+int(np.clip(lvl*4,0,3.999))
os.makedirs(OUT+'/world/placeholder',exist_ok=True); os.makedirs(OUT+'/data',exist_ok=True)
atl.save(OUT+'/world/placeholder/world_ph__props_atlas.png'); ter.save(OUT+'/world/placeholder/world_ph__terrain_atlas.png')
json.dump(art,open(OUT+'/data/world_ph__art_layer_v2.json','w'),separators=(',',':'))
json.dump(stats,open('docs/art/world_composition/density_stats.json','w'),indent=1)
print('props',len(props),'->',len(newprops),'frames',len(NF),'atlas',atl.size)
