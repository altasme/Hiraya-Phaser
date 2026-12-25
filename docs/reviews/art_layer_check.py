# DES check of an ART art-layer file against the region collision. Usage: python3 docs/reviews/art_layer_check.py <art_layer.json> [...]  (run from the repo root)
import json,sys,collections,re
from collections import deque
R=json.load(open('public/data/regions/region_ph_01.json')); W,H=R['size']
bl=[[0]*W for _ in range(H)]
for x,y,w,h in R['blocked']:
    for j in range(y,y+h):
        for i in range(x,x+w):
            if 0<=i<W and 0<=j<H: bl[j][i]=1
gate=R['gates'][0]['rect']
SOLID=re.compile(r'(tree|rock|boulder|crystal|stalag|pillar|trunk|log|stump|statue|fountain|stall|building|wall|fence|barrel|crate|lamp|bench|sign|cv_ring_stone|cv_gate)',re.I)
SOFT=re.compile(r'(tuft|moss|pebble|flower|clover|fern|shadow|cover|decal|mushroom|bush|grass|reed|lily|leaf)',re.I)
npcs={'Scout':(28,51),'Angler':(68,55),'Prospector':(52,30),'Warden':(47,26)}; pois={'EelPool':(86,40),'Hollow':(48,3)}; key={**npcs,**pois,'TCdoor':(45,50),'spawn':(48,51)}
def run(path,label):
    j=json.load(open(path)); fr=j['props_atlas']['frames']; props=j['props']
    sort=[p for p in props if p.get('layer')=='sort']; dec=[p for p in props if p.get('layer')=='decal']
    # a sort prop counts as solid unless it is clearly soft: names that look solid always win (pl_rock_moss is a rock), and an unknown name (e.g. pl_birch) is treated as solid so a new family can never slip through
    solid=[p for p in sort if SOLID.search(p['id']) or not SOFT.search(p['id'])]
    onwalk=[p for p in solid if not bl[min(H-1,int(p['y']//64))][min(W-1,int(p['x']//64))]]
    print(f'== {label}: props {len(props)} (sort {len(sort)}, decal {len(dec)}); solid-looking sort props {len(solid)}; on a WALKABLE tile {len(onwalk)}')
    c=collections.Counter(p['id'] for p in onwalk); print('   by id:',dict(c.most_common(12)))
    # keep-outs: sprite drawn over a key tile centre, in front of it
    hid=[]
    for p in sort:
        f=fr.get(p['id']); 
        if not f: continue
        ax,ay=f['anchor']; x0=p['x']-ax; y0=p['y']-ay
        for k,(tx,ty) in key.items():
            cx,cy=tx*64+32,ty*64+32
            if x0<=cx<=x0+f['w'] and y0<=cy<=y0+f['h'] and p['y']>cy: hid.append((k,p['id'],int(p['x']//64),int(p['y']//64)))
    print('   sprites drawn over a key tile centre (NPC/POI/door/spawn) from in front:',len(hid)); print('  ',hid[:12])
    gate_hid=[]
    for p in sort:
        f=fr.get(p['id']); 
        if not f: continue
        ax,ay=f['anchor']; x0=p['x']-ax; y0=p['y']-ay
        gx,gy,gw,gh=gate
        if p['y']>gy*64 and x0<(gx+gw)*64 and x0+f['w']>gx*64 and y0<(gy+gh)*64 and y0+f['h']>gy*64 and not p['id'].startswith('cv_gate'): gate_hid.append((p['id'],int(p['x']//64),int(p['y']//64)))
    print('   non-gate sprites overlapping the gate opening from in front:',len(gate_hid), gate_hid[:8])
    # reachability if walkable tiles holding a solid prop anchor were blocked
    bb=[r[:] for r in bl]
    for p in onwalk: bb[int(p['y']//64)][int(p['x']//64)]=1
    def reach(grid):
        seen={(48,51)}; q=deque([(48,51)])
        while q:
            i,j=q.popleft()
            for di,dj in((1,0),(-1,0),(0,1),(0,-1)):
                a,b=i+di,j+dj
                if 0<=a<W and 0<=b<H and not grid[b][a] and (a,b) not in seen and not(gate[0]<=a<gate[0]+gate[2] and gate[1]<=b<gate[1]+gate[3]): seen.add((a,b)); q.append((a,b))
        return seen
    s0=reach(bl); s1=reach(bb); lost=len(s0)-len(s1)
    print(f'   reachable tiles before gate: {len(s0)} -> {len(s1)} if every solid-looking prop on a walkable tile were solid (lost {lost})')
    for k,(tx,ty) in key.items():
        if (tx,ty) in s0 or k in('Warden',): pass
    unr=[k for k,(tx,ty) in key.items() if (tx,ty) in s0 and (tx,ty) not in s1]; print('   key tiles that become unreachable:',unr)
    # narrow corridors: walkable tiles with solid anchors adjacent to the 4 main routes are listed by region
    return onwalk
for path in sys.argv[1:]:
    run(path, path)
