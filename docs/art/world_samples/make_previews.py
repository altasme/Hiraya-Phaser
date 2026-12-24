from PIL import Image, ImageDraw, ImageFont
import json, glob
S='/tmp/claude-0/s/831887272466/scratchpad/'; W='docs/art/world_samples/'; A=W+'assets/'; O='docs/art/world_samples/previews/'
import os; os.makedirs(O,exist_ok=True)
F=lambda n,b=False: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'%('-Bold' if b else ''),n)
BG=(24,20,14); FG=(245,236,210); GOLD=(244,211,107); DIM=(170,160,135)
def sheet(t,sub,w=1920,h=1080):
    im=Image.new('RGB',(w,h),BG); d=ImageDraw.Draw(im); d.text((40,24),t,font=F(36,True),fill=GOLD); d.text((40,72),sub,font=F(18),fill=DIM); return im,d
def rgba(p): return Image.open(p).convert('RGBA')
def paste(im,spr,x,y):  # x,y = bottom-centre anchor
    im.paste(spr,(int(x-spr.width/2),int(y-spr.height)),spr)
atl=rgba('public/assets/world/placeholder/world_ph__props_atlas.png'); fr=json.load(open('public/assets/data/world_ph__art_layer_v2.json'))['props_atlas']['frames']
def old(k): f=fr['prop_'+k]; return atl.crop((f['x'],f['y'],f['x']+f['w'],f['y']+f['h']))
man=json.load(open(W+'manifest.json'))['assets']; byid={a['id']:a for a in man}
def new(n): return rgba(A+f'wsp_{n}.png')
# 07: lineup beside the Tamer Center at the building's native scale (1 tile = 100 px native; game sprites are 64 px/tile -> x1.5625)
ref=rgba(W+'raw/style_ref_tamer_center.png'); 
ref_k=Image.open(S+'tc_wide/tc.png') # unused
im,d=sheet('Sample pack beside the painted Tamer Center','Same pixel scale: the building at its painted size, every sample at its in-game size (x1.56 = native/64 px tile). Flat magenta removed.',1920,820)
k=100/64
tc=Image.open('public/assets/world/town/town_tamer_center__base_graded.png').convert('RGBA'); tc=tc.resize((int(tc.width*0.62),int(tc.height*0.62)))
ground=620; im.paste(tc,(40,ground-tc.height),tc)
x=40+tc.width+70
lineup=['tree_family__broad','tree_family__conifer','tree_family__slender','rock_formation__hero','signpost__double','bench__plain','crystal__teal','vegetation__bush_flowering','river_prop__reeds_a']
for n in lineup:
    s=new(n); s=s.resize((int(s.width*k*0.62),int(s.height*k*0.62)),Image.LANCZOS)
    if x+s.width>1900: break
    paste(im,s,x+s.width/2,ground); x+=s.width+26
d.line([30,ground,1890,ground],fill=(90,80,60),width=2)
im.crop((0,0,1920,700)).save(O+'07_beside_tamer_center.png')
# 08: before/after pairs
im,d=sheet('Placeholder (left) vs sample (right), same in-game scale, x2','Existing atlas sprite vs new sample, bottom-aligned.',1920,1080)
pairs=[('tree_a','tree_family__broad'),('tree_b','tree_family__conifer'),('tree_c','tree_family__slender'),('rock_b','rock_formation__hero'),('signpost','signpost__single'),('bench','bench__plain'),('crystal_blue','crystal__blue'),('bush_a','vegetation__bush_flowering'),('reeds_a','river_prop__reeds_a'),('lily','river_prop__lily_pads'),('flowers_blue','vegetation__flowers_blue'),('tuft','vegetation__tuft_a')]
cw=470; 
for i,(o,n) in enumerate(pairs):
    cx=40+(i%4)*cw; cy=130+(i//4)*310; so=old(o); sn=new(n); sc=2 if so.height<=140 else 1.2
    so=so.resize((int(so.width*sc),int(so.height*sc))); sn=sn.resize((int(sn.width*sc),int(sn.height*sc)),Image.LANCZOS)
    base=cy+270; paste(im,so,cx+90,base); paste(im,sn,cx+300,base); d.text((cx,base+4),o.replace('_',' ')+' -> '+n.split('__')[1],font=F(13),fill=DIM)
im.save(O+'08_before_after_by_asset.png')
# 09: collection
im,d=sheet('Environmental asset collection (8 jobs, 8 credits)','Processed sample pack at in-game size x1.6 on a neutral paver tone; cave floor tile shown tiled 4x4.',1920,1080)
im.paste(Image.new('RGB',(1840,520),(150,128,96)),(40,120))
x=60; yb=300
rows=[['tree_family__broad','tree_family__conifer','tree_family__slender','rock_formation__small_a','rock_formation__hero','rock_formation__small_b','signpost__single','signpost__double','bench__plain','bench__cushion'],
 ['crystal__blue','crystal__teal','crystal__violet','vegetation__fern_a','vegetation__fern_b','vegetation__bush_flowering','vegetation__moss','vegetation__flowers_blue','vegetation__flowers_orange','vegetation__flowers_white','vegetation__tuft_a','vegetation__tuft_b','river_prop__reeds_a','river_prop__reeds_b','river_prop__lily_pads','river_prop__stepping_stones','river_prop__driftwood']]
for ri,row in enumerate(rows):
    x=60; yb=330 if ri==0 else 600
    for n in row:
        s=new(n); s=s.resize((int(s.width*1.0),int(s.height*1.0)),Image.LANCZOS); paste(im,s,x+s.width/2,yb); x+=s.width+16
tile=Image.open(A+'wsp_cave_floor__tile64.png').convert('RGB'); big=Image.new('RGB',(256*2,256*2))
t2=tile
big=Image.new('RGB',(256,256))
for i in range(4):
    for j in range(4): big.paste(t2,(i*64,j*64))
im.paste(big,(40+10,670)); d.text((60,640),'cave floor tile (seamless), tiled 4x4 at game scale (64 px)',font=F(14,True),fill=GOLD)
im.crop((0,0,1920,1180 if False else 1080)).save(O+'09_asset_collection.png')
# 10 in-world before/after grid (real game renders)
im,d=sheet('In-world preview: current (left) vs sample pack (right)','Scratch build: same ids, frames and anchors; benches/signposts placed per the dressing mockup; no layout, collision or engine change. Software-rendered.',1920,1520)
for i,(n,cap) in enumerate([('1_hub','Tamer Center plaza'),('3_forest_clearing','Forest clearing'),('4_eel_pool','River bank / Eel Pool'),('6_hollow','Glimmer Hollow (cave floor, crystals)')]):
    for j,dd in enumerate([S+'dr_before/',S+'sp_after/']):
        p=dd+f'w_1920x1080_{n}.png'
        if not os.path.exists(p): continue
        s=Image.open(p).convert('RGB').resize((920,518)); im.paste(s,(40+j*940,110+i*350)); 
    d.text((46,114+i*350),cap,font=F(15,True),fill=(255,255,255),stroke_width=3,stroke_fill=(0,0,0))
im=im.crop((0,0,1920,1520)); im.save(O+'10_inworld_before_after.png')
# full-res hub with new assets beside the building
Image.open(S+'sp_after/w_1920x1080_1_hub.png').convert('RGB').save(O+'11_inworld_hub_full.png')
print('ok')
