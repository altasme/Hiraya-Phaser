"""Scratch-build helper (not shipped): swaps the sample-pack sprites into COPIES of the placeholder atlases, same frame rectangles and anchors, so the real game renders them. Run, build, capture, then `git checkout public`."""
import json
from PIL import Image
A='docs/art/world_samples/assets/'; P='public/assets/'
atl=Image.open(P+'world/placeholder/world_ph__props_atlas.png').convert('RGBA'); fr=json.load(open(P+'data/world_ph__art_layer_v2.json'))['props_atlas']['frames']
def put(frame,src,pad=6):
    f=fr[frame]; im=Image.open(A+src).convert('RGBA'); s=min((f['w']-2)/im.width,(f['h']-pad)/im.height,1.6); im=im.resize((max(1,round(im.width*s)),max(1,round(im.height*s))),Image.LANCZOS)
    for y in range(f['y'],f['y']+f['h']):
        for x in range(f['x'],f['x']+f['w']): atl.putpixel((x,y),(0,0,0,0))
    ax,ay=f['anchor']; x=f['x']+round(ax-im.width/2); y=f['y']+min(f['h']-im.height,round(ay+6-im.height)); y=max(f['y'],y)
    atl.alpha_composite(im,(max(f['x'],x),y))
M={'prop_tree_a':'wsp_tree_family__broad.png','prop_tree_b':'wsp_tree_family__conifer.png','prop_tree_c':'wsp_tree_family__slender.png','prop_rock_b':'wsp_rock_formation__hero.png','prop_rock_a':'wsp_rock_formation__small_b.png','prop_rock_small':'wsp_rock_formation__small_a.png',
 'prop_bench':'wsp_bench__plain.png','prop_signpost':'wsp_signpost__single.png','prop_crystal_blue':'wsp_crystal__blue.png','prop_crystal_teal':'wsp_crystal__teal.png','prop_crystal_violet':'wsp_crystal__violet.png',
 'prop_bush_a':'wsp_vegetation__bush_flowering.png','prop_tuft':'wsp_vegetation__tuft_a.png','prop_flowers_blue':'wsp_vegetation__flowers_blue.png','prop_flowers_orange':'wsp_vegetation__flowers_orange.png','prop_flowers_white':'wsp_vegetation__flowers_white.png',
 'prop_leaves':'wsp_vegetation__leaf_a.png','prop_reeds_a':'wsp_river_prop__reeds_a.png','prop_reeds_b':'wsp_river_prop__reeds_b.png','prop_lily':'wsp_river_prop__lily_pads.png','prop_log':'wsp_river_prop__driftwood.png'}
for k,v in M.items(): put(k,v)
atl.save(P+'world/placeholder/world_ph__props_atlas.png')
ter=Image.open(P+'world/placeholder/world_ph__terrain_atlas.png').convert('RGBA'); t=Image.open(A+'wsp_cave_floor__tile64.png').convert('RGBA')
vars_=[t,t.transpose(Image.FLIP_LEFT_RIGHT),t.transpose(Image.FLIP_TOP_BOTTOM),t.rotate(180)]
for i,v in enumerate(vars_):
    idx=4+i; ter.paste(v,((idx%8)*68+2,(idx//8)*68+2))
ter.save(P+'world/placeholder/world_ph__terrain_atlas.png')
d=json.load(open('docs/art/world_proposal/world_ph__art_layer_v2__dressing_mockup.json')); d['props']=[p for p in d['props'] if p['id']!='prop_lantern_post']
json.dump(d,open(P+'data/world_ph__art_layer_v2.json','w'),separators=(',',':'))
print('ok',len(M))
