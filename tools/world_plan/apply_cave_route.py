#!/usr/bin/env python3
"""DES: add the cave-route rock clusters (existing cave frames only, no new art) to the art layer. Idempotent: refuses to run twice.
Rects (must equal the 3 added to region_ph_01.json `blocked`): [46,18,5,2] [41,14,7,2] [51,12,5,2]. Anchor = bottom-centre of the prop (y-sort point)."""
import json, sys
p = "public/assets/data/world_ph__art_layer_v2.json"
L = json.load(open(p)); T = L["tile_px"]
props = [v for v in L.values() if isinstance(v, list) and v and isinstance(v[0], dict) and "id" in v[0]][0]
fr = L["props_atlas"]["frames"]
for need in ("cv_boulder_L", "cv_boulder_M", "cv_stalagmite_cluster"): assert need in fr, need
MARK = {"id": "cv_boulder_L", "x": int(47.0 * T), "y": int(19.9 * T), "layer": "sort"}
if MARK in props: sys.exit("already applied")
def add(i, tx, ty): props.append({"id": i, "x": int(tx * T), "y": int(ty * T), "layer": "sort"})
for tx in (47.0, 48.6, 50.0): add("cv_boulder_L", tx, 19.9)          # [46,18,5,2]
add("cv_boulder_M", 48.0, 19.1)
for tx in (42.0, 43.8, 45.6, 47.2): add("cv_boulder_L", tx, 15.9)    # [41,14,7,2]
add("cv_stalagmite_cluster", 44.5, 15.2)
for tx in (52.0, 53.6, 55.0): add("cv_boulder_L", tx, 13.9)          # [51,12,5,2]
add("cv_boulder_M", 53.3, 13.1)
json.dump(L, open(p, "w"), separators=(",", ":"))
print("props now", len(props))
