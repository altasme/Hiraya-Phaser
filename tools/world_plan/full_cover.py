#!/usr/bin/env python3
"""DES: full-zone cover: every walkable (gate open) tile of the forest zone gets tall grass, every walkable tile of the river zone gets reeds. No collision change. Usage: full_cover.py REGION.json OUT_DIR"""
import json, sys
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from check_region import grid
from patches import KEY, paths_from, dilate
r = json.load(open(sys.argv[1])); g = grid(r); W, H = r["size"]
walk = lambda x, y: 0 <= x < W and 0 <= y < H and not g[y][x]
keys = set(KEY.values()); route = paths_from(g, KEY["spawn"], keys)
for zone, pre, name in (("hab_dense_forest", "gp", "grass_patches_v2.json"), ("hab_river_lake", "rp", "reed_patches_v2.json"), ("hab_cave", "mp", "mist_patches_v1.json")):
    tiles = {(x, y) for z in r["habitat_zones"] if z["habitat"] == zone for rx, ry, rw, rh in z["rects"] for y in range(ry, ry + rh) for x in range(rx, rx + rw) if walk(x, y)}
    left = set(tiles); comps = []
    while left:
        s = left.pop(); c = [s]; st = [s]
        while st:
            x, y = st.pop()
            for n in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
                if n in left: left.discard(n); c.append(n); st.append(n)
        comps.append(sorted(c))
    comps.sort(key=lambda c: -len(c))
    json.dump({"note": "DES full-zone cover (Director: fill all encounter areas; cave = low mist, town = clear). Non-solid, no collision change.", "zone": zone, "patches": [{"id": f"{pre}_{i+1:02d}", "tiles": [list(t) for t in c]} for i, c in enumerate(comps)]}, open(f"{sys.argv[2]}/{name}", "w"))
    onroute = tiles & route; onkey = tiles & dilate(keys, 0)
    print(zone, "tiles", len(tiles), "components", len(comps), [len(c) for c in comps][:8], "on spawn->key routes", len(onroute), "on key tiles", sorted(onkey))
