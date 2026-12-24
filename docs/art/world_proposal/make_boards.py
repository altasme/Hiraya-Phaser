from PIL import Image, ImageDraw, ImageFont
import json
S='/tmp/claude-0/s/831887272466/scratchpad/'; P=S+'pp/'; O=P+'docs/art/world_proposal/'
F=lambda n,b=False: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if b else ''),n)
BG=(24,20,14); FG=(245,236,210); GOLD=(244,211,107); DIM=(170,160,135)
def shot(d,n,box=None,size=None):
    im=Image.open(f'{S}{d}/w_1920x1080_{n}.png').convert('RGB')
    if box: im=im.crop(box)
    if size: im=im.resize(size)
    return im
def pal(im,k=6):
    q=im.convert('RGB').resize((200,120)).quantize(k,method=Image.MEDIANCUT).convert('RGB')
    cols=sorted(q.getcolors(),reverse=True); return [c for _,c in cols][:k]
def hexs(c): return '#%02X%02X%02X'%c
def text(d,xy,s,f,fill=FG,w=60,lh=None):
    import textwrap
    x,y=xy; lh=lh or f.size+5
    for para in s.split('\n'):
        for line in textwrap.wrap(para,w) or ['']:
            d.text((x,y),line,font=f,fill=fill); y+=lh
    return y
def swatches(d,x,y,cols,sz=64,label=None):
    if label: d.text((x,y-26),label,font=F(18,True),fill=GOLD)
    for i,c in enumerate(cols):
        d.rectangle([x+i*(sz+8),y,x+i*(sz+8)+sz,y+sz],fill=c,outline=(0,0,0)); d.text((x+i*(sz+8),y+sz+4),hexs(c),font=F(12),fill=DIM)
def sheet(title,sub,w=1920,h=1080):
    im=Image.new('RGB',(w,h),BG); d=ImageDraw.Draw(im); d.text((40,26),title,font=F(40,True),fill=GOLD); d.text((40,78),sub,font=F(20),fill=DIM); return im,d
# ---------- palettes
hub=shot('dr_before','1_hub'); forest=shot('dr_before','3_forest_clearing'); river=shot('dr_before','4_eel_pool',(0,0,1000,1080)); cave=shot('dr_before','6_hollow')
tcr=Image.open(S+'tc_wide/tc.png').convert('RGB').crop((540,0,2000,560))
pals={'Tamer Center (painted reference)':pal(tcr,7),'Plaza / path':pal(hub,6),'Forest':pal(forest,6),'River and Lake':pal(river,6),'Cave / Glimmer Hollow':pal(cave,6)}
json.dump({k:[hexs(c) for c in v] for k,v in pals.items()},open(O+'palette_extracted.json','w'),indent=1)
# ---------- board 1: direction
im,d=sheet('World Art Direction Board — Hiraya Wildlands VS-1','Evidence-based: palettes are measured from the real build (software-rendered captures); nothing here is new art. PLACEHOLDER (PH_) names stay until DES renames.')
t=tcr.copy(); t.thumbnail((900,330)); im.paste(t,(40,130)); d.text((40,470),'RETAIN: painted Tamer Center + lamps + banners (the style anchor). Capture: real build, 2560x1200.',font=F(18,True),fill=GOLD)
ff=forest.copy(); ff.thumbnail((500,300)); im.paste(ff,(960,130)); rr=river.copy(); rr.thumbnail((400,300)); im.paste(rr,(1470,130))
d.text((960,440),'Placeholder forest: flat vector trees, not the painted look',font=F(16),fill=DIM); d.text((1470,440),'Placeholder river bank',font=F(16),fill=DIM)
y=520
for i,(k,v) in enumerate(pals.items()): swatches(d,40+(i%3)*620,y+(i//3)*150+26,v,sz=58 if len(v)>6 else 64,label=k)
rules=[('Warm anchor, cool habitats','Tamer Center and plazas stay warm (amber/cream/teal accents). Forest = living greens with warm yellow highlights; River = teal-blue + sand + reed green; Cave = violet-grey with ONE cool glow accent family (blue/teal/violet crystals). Every habitat shares the warm light and the teal banner accent so it reads as one world.'),
('Light and shadow','One light: upper-left, warm. Soft contact shadow under every standing object (already in the props; keep the same dark-green-grey, ~35% opacity ellipse). Cave uses the same direction with a cool fill from the glows.'),
('Edge and material','Painted look with a thin darker same-hue edge, no pure black outline; texture detail only at ground level, objects smooth with 2–3 tone shading. This is the Tamer Center treatment and is the target for every prop.'),
('Scale','Player 96x128 px (feet anchor 48,122). Standing objects are read against the player: lamp 112 (≈ 0.9 player), benches/signs 56–96, tree 224 (1.75x), Tamer Center 538. Detail density: 1 hero object per ~8x6 tiles on open ground, never on the path itself.'),
('Contrast','Ground is mid-value and desaturated, objects carry the saturation. Paths are the lightest value in each habitat so the route reads at a glance, also at 844x390.')]
y=830
for h,tx in rules[:5]:
    pass
x=40; y=840
for i,(h,tx) in enumerate(rules):
    col=i%3; row=i//3; xx=40+col*620; yy=840+row*120
    d.text((xx,yy),h,font=F(17,True),fill=GOLD); text(d,(xx,yy+24),tx,F(13),w=78,lh=16)
im.save(O+'01_world_art_direction_board.png')
# ---------- concept boards
def board(fn,title,sub,imgs,keep,improve,add):
    im,d=sheet(title,sub)
    x=40
    for cap,(dd,n,box) in imgs:
        s=shot(dd,n,box); s.thumbnail((900,520)); im.paste(s,(x,130)); d.text((x,130+s.height+6),cap,font=F(16,True),fill=GOLD); x+=940
    cols=[('RETAIN',keep),('IMPROVE / REPLACE (needs approval)',improve),('ADD (existing assets now, new art after approval)',add)]
    for i,(h,items) in enumerate(cols):
        xx=40+i*640; d.text((xx,720),h,font=F(18,True),fill=GOLD); yy=752
        for it in items: yy=text(d,(xx,yy),'• '+it,F(14),w=66,lh=18)+4
    im.save(O+fn)
CROP=(0,90,1920,990)
board('02a_concept_board_forest.png','Environment Concept Board — Dense Forest','Left: current build. Right: same spot dressed ONLY with props that already exist in the atlas (stump, flowers, mushrooms, rock, leaves, signpost).',
 [('Current (path edge)',('dr_before','2_forest_path',None)),('Dressed mockup (clearing)',('dr_after','3_forest_clearing',None))],
 ['Cobble path (reads clearly), grass texture, flower/tuft/mushroom decals, 3 tree palettes, fireflies and leaf ambience, canopy fade.'],
 ['Tree family: a/b/c are ONE silhouette in three recolours (round double crown). Need 3 distinct silhouettes: tall conifer-like, broad low canopy, slender young tree, plus the willow kept for river.','Ground-contact: trees stand on flat grass with no root/undergrowth skirt; add root and fern skirts.','Props are flat vector next to a painted building: repaint in the Tamer Center treatment (same ids/anchors, drop-in).'],
 ['Clearing marker: stump ring + logs around each encounter clearing (existing).','Forest trail signpost at the plaza exit (existing).','Fallen-log and root set, fern and moss clusters (new art).'])
board('02b_concept_board_river.png','Environment Concept Board — River and Lake / Eel Pool','Left: current Eel Pool bank. Right: reeds, willows, rocks, signpost and fence from the existing atlas.',
 [('Current',('dr_before','4_eel_pool',CROP)),('Dressed mockup',('dr_after','4_eel_pool',CROP))],
 ['Animated water, sand bank, lily pads, reed props, Eel Pool decal, footbridge.'],
 ['Sand patch is a hard-edged flat slab: needs a wet-sand to grass transition (overlay set, painted).','Reeds and lilies are the only water vegetation: add water-edge stones, driftwood, cattails in clumps, floating leaves.','The eel pool image is a flat disc: needs depth and ripple ring.'],
 ['Reed clumps (x3 sizes), willows on the bank, small rock, fence along the sand drop (existing).','Bank dressing set and dock/stepping-stone prop (new art).'])
board('02c_concept_board_cave.png','Environment Concept Board — Cave and Glimmer Hollow','Left: current cave gate area and hollow. Right: lantern posts, supply camp and crystal ring from existing assets.',
 [('Gate plaza and Prospector camp (dressed)',('dr_after','5_cave_gate',CROP)),('Glimmer Hollow dressed',('dr_after','6_hollow',CROP))],
 ['Violet cave floor, crystal and stalagmite sets, glow mushrooms, the gate and the hollow ring art, mote ambience.'],
 ['Cave floor is one repeating flat tile across a very large room: needs 3–4 floor variants plus vein/crack overlays, and wall-base shading where floor meets the rock mass.','Cave walls: one rock tile makes up ~60% of the whole map (see audit overview). Needs a taller wall face with a lit top edge so it reads as walls, not void.','Lamps should be the approved painted town lamp (dt_lamp_graded), not the flat placeholder.'],
 ['Approved painted lamp at the gate, supply barrels/crates for the Prospector camp (existing).','Crystal ring and glow-mushroom drift around the Hollow (existing).','Cave pillars, hanging crystal clusters, glow veins in the floor (new art).'])
board('02d_concept_board_tamer_center.png','Environment Concept Board — Tamer Center Surroundings','Left: current plaza. Right: benches, planters, signpost, crates and fence from existing assets next to the painted building.',
 [('Current plaza',('dr_before','1_hub',CROP)),('Dressed mockup',('dr_after','1_hub',CROP))],
 ['The painted Tamer Center (style anchor), its banners and approved lamps, paver ground, plaza edge scatter decals.'],
 ['The plaza is a single paver plane with no zoning: add a darker paver border/inlay around the entrance and a worn path line to each exit.','Existing placeholder bench/planter/signpost are flat vector and visibly cheaper than the building: repaint to match (drop-in).'],
 ['Benches, planters, signpost, crates/barrels, fence (existing, 7 atlas props currently used 0 times).','Banner posts at the three exits, notice board, fountain or tree planter as a plaza centre (new art).'])
# ---------- asset sheet
fr=json.load(open(P+'public/assets/data/world_ph__art_layer_v2.json'))
use={}
for p in fr['props']: use[p['id']]=use.get(p['id'],0)+1
atl=Image.open(P+'public/assets/world/placeholder/world_ph__props_atlas.png').convert('RGBA')
im,d=sheet('Asset Sheet — existing prop library (37 props) and proposed additions','Cells show the real atlas sprites. Green = exists but is used 0 times in the map (can be placed now). Gold outline = proposed new art (not produced; needs approval and a credit decision).',1920,1800)
x=40; y=130; rowh=0
for k,f in fr['props_atlas']['frames'].items():
    spr=atl.crop((f['x'],f['y'],f['x']+f['w'],f['y']+f['h']))
    cw=max(f['w']+16,150); 
    if x+cw>1880: x=40; y+=rowh+70; rowh=0
    unused=use.get(k,0)==0
    d.rectangle([x,y,x+cw,y+f['h']+50],outline=(90,200,110) if unused else (80,70,55),width=2 if unused else 1)
    cell=Image.new('RGBA',(f['w'],f['h']),(60,56,48,255)); cell.alpha_composite(spr); im.paste(cell.convert('RGB'),(x+(cw-f['w'])//2,y+4))
    d.text((x+4,y+f['h']+8),k.replace('prop_',''),font=F(13,True),fill=(150,235,160) if unused else FG); d.text((x+4,y+f['h']+26),f"{f['w']}x{f['h']}  used {use.get(k,0)}",font=F(12),fill=DIM)
    x+=cw+10; rowh=max(rowh,f['h']+50)
y+=rowh+40; d.text((40,y),'PROPOSED NEW (not produced)',font=F(22,True),fill=GOLD); y+=40
new=[('tree_conifer',192,256),('tree_broad',224,192),('tree_young',128,192),('fern_cluster',64,48),('root_skirt',96,40),('driftwood',96,48),('stepping_stones',128,48),('cave_pillar',128,192),('crystal_hanging',96,96),('notice_board',96,96),('fountain',192,160),('banner_post',48,128)]
x=40; rowh=0
for n,w,h in new:
    cw=max(w,130)
    if x+cw>1880: x=40; y+=rowh+60; rowh=0
    d.rectangle([x,y,x+cw,y+h+40],outline=GOLD,width=1)
    d.text((x+6,y+h//2-8),f'{w}x{h}',font=F(14),fill=GOLD); d.text((x+6,y+h+14),n,font=F(12,True),fill=FG); x+=cw+14; rowh=max(rowh,h+40)
im.save(O+'03_asset_sheet.png')
# ---------- scale chart
im,d=sheet('Scale Reference (actual sprite sizes, same pixel scale)','Player feet anchor (48,122). All values are real files from the build.',1920,760)
pl=Image.open(P+'public/assets/world/placeholder/world_ph__npc_player.png').convert('RGBA')
x=40; base=700
for name,spr in [('player 96x128',pl)]+[(k.replace('prop_','')+f" {fr['props_atlas']['frames'][k]['w']}x{fr['props_atlas']['frames'][k]['h']}",atl.crop((f['x'],f['y'],f['x']+f['w'],f['y']+f['h']))) for k,f in [(k,fr['props_atlas']['frames'][k]) for k in ['prop_bench','prop_signpost','prop_lantern_post','prop_bush_a','prop_rock_b','prop_crystal_blue','prop_stalagmite_a','prop_tree_a','prop_tree_willow']]]:
    cell=Image.new('RGBA',spr.size,(60,56,48,255)); cell.alpha_composite(spr); im.paste(cell.convert('RGB'),(x,base-spr.height)); d.text((x,base+6),name,font=F(13),fill=FG); x+=spr.width+30
tcs=tcr.copy(); tcs=tcs.resize((tcs.width*560//tcs.height,560)); im.paste(tcs,(1920-tcs.width-20,base-560)); d.text((1920-tcs.width-20,base+6),'Tamer Center 1523x538 (scaled)',font=F(13),fill=FG)
im.save(O+'04_scale_reference.png')
# ---------- mockups
for fn,(n,cap) in {'05a_mockup_hub.png':('1_hub','Tamer Center exterior'),'05b_mockup_forest_path.png':('2_forest_path','Forest path'),'05c_mockup_forest_clearing.png':('3_forest_clearing','Forest clearing / encounter area'),'05d_mockup_eel_pool.png':('4_eel_pool','Riverbank and Eel Pool'),'05e_mockup_cave_gate.png':('5_cave_gate','Cave entrance (Warden gate)'),'05f_mockup_glimmer_hollow.png':('6_hollow','Glimmer Hollow')}.items():
    im,d=sheet('World Dressing Mockup — '+cap,'Real game, 1920x1080. Left: current. Right: existing atlas props placed per the proposal (tools: dressing_mockup.json). No new art.')
    for j,dd in enumerate(['dr_before','dr_after']):
        s=shot(dd,n,CROP if False else (0,90,1920,990)); s=s.resize((920,518)); im.paste(s,(40+j*940,150)); d.text((40+j*940,150+518+8),['Current','Proposal (existing props)'][j],font=F(18,True),fill=GOLD)
    im.crop((0,0,1920,760)).save(O+fn)
print('ok')
