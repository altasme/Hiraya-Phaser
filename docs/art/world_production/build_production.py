"""Scratch preview: swaps the new Tier 1 production sprites into the proposed art layer (run after build_composition.py). Positions of existing props are unchanged.
PLAZA=1 also places the new plaza furnishings (solid props on walkable plaza tiles: mockup placement, needs DES collision rectangles). Repacks the props atlas with only the frames in use."""
import json, os, random, numpy as np
from PIL import Image
P='public/assets/'; M='docs/art/world_production/'
art=json.load(open(P+'data/world_ph__art_layer_v2.json')); atl=Image.open(P+'world/placeholder/world_ph__props_atlas.png').convert('RGBA'); fr=art['props_atlas']['frames']
man={a['id']:a for a in json.load(open(M+'manifest.json'))['assets']}
region=json.load(open(P+'game/regions/region_ph_01.json')); W,H=region['size']; blocked=np.zeros((H,W),bool)
for x,y,w,h in region['blocked']: blocked[y:y+h,x:x+w]=True
NEW={}
for k,a in man.items(): NEW[k]=Image.open(M+a['file'].replace('assets/','assets/')).convert('RGBA')
def nbk(tx,ty,r=3):
    c=sorted(((abs(x-tx)+2*abs(y-ty),x,y) for y in range(max(0,ty-r),min(H,ty+r+1)) for x in range(max(0,tx-r),min(W,tx+r+1)) if blocked[y,x])); return (c[0][1],c[0][2]) if c else (tx,ty)
def rr(p): return random.Random(p['x']*7919+p['y']*104729)
def pick_tree(p):
    i=p['id']; r=rr(p).random(); parts=i.split('_'); sp=parts[2]; pn=parts[3].rstrip('F'); sz=parts[4]
    if sp=='broad':
        if pn=='blossom': return 'pl_blossom_pink_L' if sz=='L' or r<0.35 else 'pl_blossom_pink_M'
        if pn=='teal': return 'pl_blossom_teal' if r<0.35 else 'pl_oak_bluegreen'
        if pn=='dark': return 'pl_oak_ancient' if (sz=='L' and r<0.22) else 'pl_oak_tall' if r<0.65 else 'pl_oak_round'
        return 'pl_oak_round' if r<0.4 else 'pl_maple' if r<0.65 else 'pl_oak_tall' if r<0.9 else 'pl_broadleaf_young'
    if sp=='conifer':
        if sz=='L': return 'pl_spruce_L' if r<0.7 else 'pl_pine'
        return 'pl_spruce_M' if r<0.6 else 'pl_spruce_S' if r<0.8 else 'pl_pine'
    if pn=='blossom': return 'pl_blossom_pink_S'
    if pn=='teal': return 'pl_cypress' if r<0.5 else 'pl_birch'
    return ['pl_birch','pl_slender_young','pl_poplar','pl_cypress'][int(r*4)%4] if sz!='S' else ('pl_slender_young' if r<0.5 else 'pl_birch')
props=[]; 
for p in art['props']:
    q=dict(p); i=p['id']
    if i.startswith('x_tree_'): q['id']=pick_tree(p)
    elif i=='prop_tree_willow': q['id']='pl_willow_L' if rr(p).random()<0.6 else 'pl_willow_S'
    elif i in('x_fern_a','x_fern_b'): q['id']=['pl_fern_a','pl_fern_b','pl_fern_c'][int(rr(p).random()*3)]
    elif i=='x_moss': q['id']='pl_clover_a' if rr(p).random()<0.5 else 'pl_clover_b'
    elif i in('x_rock_mid','x_rock_mid_f'): q['id']='pl_rock_moss_M'
    elif i in('x_rock_low','x_rock_low_f'): q['id']='pl_rock_moss_S'
    elif i=='x_driftwood_forest': q['id']='pl_log_long' if rr(p).random()<0.5 else 'pl_log_short'
    elif i=='x_flowers_white': q['id']='pl_flowers_white'
    elif i=='x_flowers_blue': q['id']='pl_flowers_blue'
    elif i=='x_flowers_orange': q['id']='pl_flowers_orange'
    elif i=='x_flowers_pink': q['id']='pl_flowers_yellow'     # no pink flower in the authorised set: yellow stands in
    props.append(q)
def add(i,tx,ty,layer,dx=0,dy=0): props.append({'id':i,'x':tx*64+32+dx,'y':ty*64+58+dy,'layer':layer})
# forest-floor extras on already-blocked forest tiles that touch a walkable tile: stumps and logs
cand=[(x,y) for y in range(24,62) for x in range(26,38) if blocked[y,x] and not blocked[y+1,x] ]
rg=random.Random(5)
for (x,y) in rg.sample(cand,min(6,len(cand))): add(rg.choice(['pl_stump_large','pl_stump_small','pl_log_short']),x,y,'sort')
# fences and low walls on already-blocked tiles along the plaza edge (decorative)
edge=[(x,y) for y in range(44,59) for x in range(36,59) if blocked[y,x] and (not blocked[y+1,x] or not blocked[y,x-1] or not blocked[y,x+1]) and abs(x-46)>3]
for (x,y) in rg.sample(edge,min(8,len(edge))): add(rg.choice(['pl_fence_long','pl_wall_long','pl_fence_short','pl_wall_short']),x,y,'sort')
if os.environ.get('PLAZA'):
    add('pl_medallion',46,52,'decal'); add('pl_inlay_rosette',42,50,'decal'); add('pl_inlay_rosette',50,50,'decal')
    add('pl_stall_teal',40,52,'sort'); add('pl_stall_orange',53,52,'sort'); add('pl_notice_board',37,51,'sort'); add('pl_cafe_cream',38,54,'sort'); add('pl_cafe_teal',36,53,'sort')
    for t in [(43,51),(49,51)]: add('pl_planter_flowerbox',*t,'sort')
# keep NPCs, spawn, door and discovery points visible: a tree sprite that would cover a key tile from in front is swapped for a narrow one
KEY={'Scout':(28,51),'Angler':(68,55),'Prospector':(52,30),'Warden':(47,26),'EelPool':(86,40),'Hollow':(48,3),'TCdoor':(45,50),'spawn':(48,51)}
def dims(i):
    if i in NEW: return NEW[i].size,man[i]['anchor_px']
    f=fr[i]; return (f['w'],f['h']),f['anchor']
def covers(i,p):
    (w,h),(ax,ay)=dims(i); x0=p['x']-ax; y0=p['y']-ay
    return any(x0<=tx*64+32<=x0+w and y0<=ty*64+32<=y0+h and p['y']>ty*64+32 for tx,ty in KEY.values())
swaps=[]
for q in props:
    if q['id'].startswith('pl_') and q.get('layer')=='sort' and q['id'].split('_')[1] in('oak','maple','broadleaf','blossom','willow','spruce','pine','cypress','birch','slender','poplar') and covers(q['id'],q):
        old=q['id']
        for alt in ('pl_slender_young','pl_poplar','pl_cypress'):
            if not covers(alt,q): q['id']=alt; break
        else: q['id']='pl_rock_moss_S'
        swaps.append((old,q['id'],q['x']//64,q['y']//64))
print('key-tile swaps:',swaps)
# repack the props atlas with only used frames
used=sorted({p['id'] for p in props}); newfr={}; sprites={}
for i in used:
    if i in NEW: sprites[i]=NEW[i]; newfr[i]={'anchor':man[i]['anchor_px']}
    else:
        f=fr[i]; sprites[i]=atl.crop((f['x'],f['y'],f['x']+f['w'],f['y']+f['h'])); newfr[i]={'anchor':f['anchor']}
order=sorted(sprites,key=lambda k:-sprites[k].height); x=0;y=0;rh=0;pos={}
for k in order:
    w,h=sprites[k].size
    if x+w+2>1024: x=0;y+=rh+2;rh=0
    pos[k]=(x,y); x+=w+2; rh=max(rh,h)
out=Image.new('RGBA',(1024,y+rh+2),(0,0,0,0))
for k,(x,y) in pos.items():
    out.alpha_composite(sprites[k],(x,y)); newfr[k].update({'x':x,'y':y,'w':sprites[k].width,'h':sprites[k].height})
art['props']=props; art['props_atlas']['frames']=newfr
json.dump(art,open(P+'data/world_ph__art_layer_v2.json','w'),separators=(',',':')); out.save(P+'world/placeholder/world_ph__props_atlas.png',optimize=True)
print('production layer: props',len(props),'frames',len(newfr),'atlas',out.size)
