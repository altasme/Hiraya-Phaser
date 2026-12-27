#!/usr/bin/env python3
"""ART: apply DES docs/design/decal_placement_v1.json to the art layer (non-solid decals only, no collision/region change).
Bakes each cluster's scale/flip into its own atlas frame (the layer schema has no scale field), appends the frames to world_ph__props_atlas.png, adds layer:'decal' props.
Run from the repo root: python3 tools/art/apply_decals.py <decal_dir> [base_scale_grass] [base_scale_moss]"""
import json, sys, os
from PIL import Image
D = sys.argv[1]; BG = float(sys.argv[2]) if len(sys.argv) > 2 else 0.55; BM = float(sys.argv[3]) if len(sys.argv) > 3 else 0.75
LAY = 'public/assets/data/world_ph__art_layer_v2.json'; ATL = 'public/assets/world/placeholder/world_ph__props_atlas.png'
lay = json.load(open(LAY)); atl = Image.open(ATL).convert('RGBA'); fr = lay['props_atlas']['frames']
spec = json.load(open('docs/design/decal_placement_v1.json'))['clusters']
lay['props'] = [p for p in lay['props'] if not p['id'].startswith('wd_')]; [fr.pop(k) for k in [k for k in fr if k.startswith('wd_')]]    # idempotent
frames = []
for i, c in enumerate(spec):
    im = Image.open(f"{D}/{c['decal']}.png").convert('RGBA'); s = (BG if 'grass' in c['decal'] else BM) * c['scale']
    im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    if c['flip']: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    frames.append((f"wd_{c['decal'].replace('world_decal__', '')}_{i:02d}", im, c))
y0 = atl.height + 4; x = 0; rowh = 0; placed = []
for fid, im, c in frames:
    if x + im.width > atl.width: x = 0; y0 += rowh + 4; rowh = 0
    placed.append((fid, im, x, y0, c)); x += im.width + 4; rowh = max(rowh, im.height)
H = y0 + rowh + 4; out = Image.new('RGBA', (atl.width, H), (0, 0, 0, 0)); out.alpha_composite(atl)
for fid, im, x, y, c in placed:
    out.alpha_composite(im, (x, y)); fr[fid] = {'anchor': [im.width // 2, im.height - 6], 'x': x, 'y': y, 'w': im.width, 'h': im.height}
    tx, ty = c['tile']; lay['props'].append({'id': fid, 'x': tx * 64 + 32, 'y': ty * 64 + 56, 'layer': 'decal'})
out.save(ATL); json.dump(lay, open(LAY, 'w'), separators=(',', ':'))
print('frames added', len(placed), 'atlas', atl.size, '->', out.size)
