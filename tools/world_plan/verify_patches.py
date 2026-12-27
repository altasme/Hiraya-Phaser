#!/usr/bin/env python3
"""DES: verify a patches JSON against the region. Usage: verify_patches.py REGION.json PATCHES.json. Exit 1 on any violation."""
import json, sys
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from check_region import grid
from patches import KEY, paths_from, dilate

region = json.load(open(sys.argv[1])); doc = json.load(open(sys.argv[2])); g = grid(region); W, H = region["size"]
walk = lambda x, y: 0 <= x < W and 0 <= y < H and not g[y][x]
zone = {(x, y) for z in region["habitat_zones"] if z["habitat"] == doc["zone"] for rx, ry, rw, rh in z["rects"] for y in range(ry, ry + rh) for x in range(rx, rx + rw)}
keys = set(KEY.values()); protect = dilate(paths_from(g, KEY["spawn"], keys), 1) | dilate(keys, 1)
bad = []; all_tiles = {}
for p in doc["patches"]:
    t = [tuple(c) for c in p["tiles"]]; ts = set(t)
    for c in t:
        if not walk(*c): bad.append((p["id"], c, "not walkable"))
        if c not in zone: bad.append((p["id"], c, "outside zone"))
        if c in protect: bad.append((p["id"], c, "on/next to a key tile or main route"))
        if not all(walk(c[0] + dx, c[1] + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1)): bad.append((p["id"], c, "no 1-tile margin"))
        if c in all_tiles: bad.append((p["id"], c, "overlaps " + all_tiles[c]))
        all_tiles[c] = p["id"]
    seen = {t[0]}; stack = [t[0]]
    while stack:
        x, y = stack.pop()
        for n in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if n in ts and n not in seen: seen.add(n); stack.append(n)
    if seen != ts: bad.append((p["id"], None, "not 4-connected"))
for c, pid in all_tiles.items():
    for dx in range(-2, 3):
        for dy in range(-2, 3):
            o = all_tiles.get((c[0] + dx, c[1] + dy))
            if o and o != pid: bad.append((pid, c, f"within 2 tiles of {o}"))
print({"patches": len(doc["patches"]), "tiles": len(all_tiles), "sizes": [len(p["tiles"]) for p in doc["patches"]], "violations": len(bad)}); [print(b) for b in bad[:10]]
sys.exit(1 if bad else 0)
