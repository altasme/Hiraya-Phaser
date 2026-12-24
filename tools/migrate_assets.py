#!/usr/bin/env python3
"""Copy runtime art and data from the Godot repo (read only) into public/assets (ART, H-ART-P01).
Usage: tools/migrate_assets.py /path/to/Hiraya-Wildlands
Godot-only files are not copied: *.import, *.uid, .godot, *.tscn rigs, _candidates (unapproved candidates), _pipeline (build scripts/placeholder kit sources).
PNGs are copied byte for byte (already losslessly optimised in the Godot repo, pixel-identical). Writes public/assets/INVENTORY.json."""
import json, os, shutil, sys, hashlib
src = sys.argv[1]
dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets')
skip_dirs = {'_candidates', '_pipeline'}
inv = []
def cp(rel_from, rel_to, kind):
    s = os.path.join(src, rel_from); d = os.path.join(dst, rel_to)
    os.makedirs(os.path.dirname(d), exist_ok=True); shutil.copyfile(s, d)
    inv.append({'from': rel_from, 'to': 'assets/' + rel_to, 'bytes': os.path.getsize(d), 'kind': kind, 'sha1': hashlib.sha1(open(d, 'rb').read()).hexdigest()[:12]})
base = os.path.join(src, 'client', 'assets')
for root, dirs, files in os.walk(base):
    dirs[:] = [d for d in dirs if d not in skip_dirs]
    for f in sorted(files):
        if f.endswith(('.import', '.uid')) or f == '_licenses.md' and False: continue
        rel = os.path.relpath(os.path.join(root, f), base)
        kind = rel.split(os.sep)[0]
        cp(os.path.join('client', 'assets', rel), rel, kind)
for f in ['world_ph__art_layer_v2.json', 'town_test_map.json', 'town_test_cover.json', 'town_road_autotile_index.json']:
    cp(os.path.join('client', 'data', f), 'data/' + f, 'client-data')
for f in ['card_fx.json', 'display_names.json']:
    cp(os.path.join('client', 'src', 'data', f), 'game/' + f, 'game-data')
for sub in ['beasts', 'cards', 'elements', 'habitats', 'items', 'npcs', 'pois', 'regions', 'statuses', 'combat', 'onboarding']:
    d = os.path.join(src, 'data', sub)
    if not os.path.isdir(d): continue
    for root, _, files in os.walk(d):
        for f in sorted(files):
            if f.endswith('.json'):
                rel = os.path.relpath(os.path.join(root, f), os.path.join(src, 'data'))
                cp(os.path.join('data', rel), 'game/' + rel, 'game-data')
json.dump(inv, open(os.path.join(dst, 'INVENTORY.json'), 'w'), indent=1)
tot = {}
for i in inv: tot[i['kind']] = tot.get(i['kind'], 0) + i['bytes']
print(len(inv), 'files', sum(tot.values()), 'bytes', tot)
