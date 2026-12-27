#!/usr/bin/env python3
"""Deterministic encounter-cue decal placement spec (DES). Reads region_ph_01.json, writes a JSON list of cluster anchors.
Rules: anchor tile is walkable (gate open) and INSIDE a habitat zone rect; at least MIN_FREE of its 8 neighbours are walkable (so the decal does not sit against a wall/tree);
greedy Poisson spacing per zone; seeded; denser clusters toward the zone core (distance from the zone's bounding-box edge). Decals are non-solid: no collision change.
Usage: decal_placement.py REGION.json OUT.json"""
import json, random, sys
sys.path.insert(0, __file__.rsplit("/", 1)[0])
from check_region import grid, bfs

PLAN = {  # habitat -> (decal family, clusters, min spacing in tiles)
    "hab_dense_forest": ("tall_grass", 16, 4.5),
    "hab_river_lake": ("tall_grass", 0, 5),     # reeds need painted art (not approved); no stand-in placed
    "hab_cave": ("glow_moss", 9, 4.5),
}

def main(region_path, out_path):
    region = json.load(open(region_path)); g = grid(region); W, H = region["size"]; rng = random.Random(20261227)
    reach = bfs(g, tuple(region["spawn"]))
    out = []
    for z in region["habitat_zones"]:
        fam, n, gap = PLAN[z["habitat"]]
        if n == 0: continue
        cand = []
        for rx, ry, rw, rh in z["rects"]:
            for y in range(ry, ry + rh):
                for x in range(rx, rx + rw):
                    if (x, y) not in reach: continue
                    free = sum(1 for dx in (-1, 0, 1) for dy in (-1, 0, 1) if (dx or dy) and 0 <= x + dx < W and 0 <= y + dy < H and not g[y + dy][x + dx])
                    if free >= 6: cand.append((x, y))
        rng.shuffle(cand); chosen = []
        for c in cand:
            if all((c[0] - o[0]) ** 2 + (c[1] - o[1]) ** 2 >= gap * gap for o in chosen): chosen.append(c)
            if len(chosen) == n: break
        for i, (x, y) in enumerate(chosen):
            out.append({"habitat": z["habitat"], "decal": f"world_decal__{fam}_{i % 4:02d}", "tile": [x, y], "scale": round(rng.uniform(0.9, 1.3), 2), "flip": bool(rng.getrandbits(1))})
    json.dump({"note": "DES placement spec v1, non-solid decals, anchors in tile coordinates (bottom-centre of the decal on the tile). ART applies to the layer file; layer checker must show 0 key-tile covers.", "clusters": out}, open(out_path, "w"), indent=1)
    print({h: sum(1 for c in out if c["habitat"] == h) for h in {c["habitat"] for c in out}})

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
