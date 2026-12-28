#!/usr/bin/env python3
"""DES: Tamer Center interior grid v2, 36 x 20 tiles of 64 px (2304 x 1280 px), on ART's measured scale (concept x1.378, art/tamer-center-interior-v1 452b61d).
Object rects named by ART are used as given; the rest are DES's conversion of the concept (x1.378), +-1 tile: ART aligns the final art. Run from the repo root; writes docs/design/tamer_center/interior_v2.json."""
import json
from collections import deque
W, H = 36, 20
SOLID = [
    ([0, 0, 36, 1], "north wall"), ([0, 0, 1, 20], "west wall"), ([35, 0, 1, 20], "east wall"),
    ([0, 0, 13, 6], "west window wall"), ([4, 6, 6, 1], "window planter row"), ([10, 0, 3, 9], "wooden banner panel"),
    ([13, 0, 11, 11], "reception counter and back alcove [ART x13-23, y8-10 counter]"),
    ([24, 0, 12, 2], "east window wall"), ([24, 2, 3, 4], "east window wall, planter"),
    ([24, 6, 5, 3], "healing fountain [ART]"), ([27, 2, 6, 7], "staircase [ART x27-32, y2-8]"), ([31, 1, 3, 2], "upper door with arrow sign (scenery, blocked)"),
    ([30, 5, 6, 6], "shop counter and shelves [ART x30-35, y8-11, talk row 11]"), ([33, 2, 2, 3], "plant, upper right"),
    ([26, 11, 4, 1], "planter bench"), ([8, 7, 2, 3], "info terminal"), ([1, 7, 3, 3], "bookshelf, west"),
    ([3, 10, 6, 4], "lounge sofas and table [ART x3-8, y10-13]"), ([1, 11, 1, 3], "plant, west"), ([9, 11, 1, 1], "plant by the lounge"),
    ([4, 14, 6, 2], "crystal display case [ART x4-9, y14-16]"), ([1, 14, 3, 3], "bookshelf, south-west"),
    ([10, 15, 3, 2], "planter and lamp, left of the doors"), ([14, 16, 1, 1], "lamp"), ([22, 16, 1, 1], "lamp"), ([23, 15, 3, 2], "planter and lamp, right of the doors"),
    ([28, 13, 6, 3], "notice board and map [ART x28-33, y13-16]"), ([34, 12, 1, 5], "tall plants, east wall"),
    ([0, 18, 15, 2], "south wall left of the doors"), ([21, 18, 15, 2], "south wall right of the doors"),
]
ENTRANCE = (17, 17)
DOOR = [[x, y] for y in (18, 19) for x in range(15, 21)]     # ART: exit doors tiles x15-20, y18-19; stepping into row 18 leaves
POINTS = [
    ("reception", (18, 11), "Reception: Recover Beasts (free, real time), return point after defeat", "EXISTING: the Tamer Center screen (recovery, ENG-017)"),
    ("healing_fountain", (26, 9), "Healing fountain (ART talk row y9)", "NEW object: recommend it opens the same recovery screen, or decor"),
    ("shop", (32, 11), "Shop counter (ART talk row y11)", "EXISTING if the Tamer Center screen has the shop (Essence Capsule, Healing Potion): to verify with ENG"),
    ("terminal", (9, 10), "Info terminal", "NEW: recommend decor, or open the Collection screen"),
    ("crystal_case", (6, 16), "Crystal display case (ART view row y16)", "NEW: decor plus a flavour line"),
    ("notice_board", (30, 16), "Notice board and world map (ART read row y16)", "EXISTING if mapped to the quests screen; the map is decor"),
    ("lounge", (9, 13), "Lounge seating", "NEW: decor plus a seated NPC line"),
    ("stairs", (24, 12), "Stairs: scenery only", "NEW and OUT OF SCOPE: blocked decor; no interaction in the build"),
]
NPCS = [("npc_tc_reception", (18, 8), "Receptionist behind the counter (unreachable side)"), ("npc_tc_shopkeeper", (33, 7), "Shopkeeper behind the shop counter (unreachable side)"),
        ("npc_tc_loungers", (4, 11), "Seated lounge visitor (inside the lounge block)"), ("npc_tc_guide", (10, 9), "Cap attendant by the terminal"),
        ("npc_tc_healer", (24, 10), "Healing attendant beside the fountain"), ("npc_tc_curator", (10, 14), "Tamer at the crystal case"), ("npc_tc_reader", (31, 17), "Tamer reading the notice board")]
g = [[0] * W for _ in range(H)]
for (x, y, w, h), _ in SOLID:
    for j in range(y, y + h):
        for i in range(x, x + w):
            if 0 <= i < W and 0 <= j < H: g[j][i] = 1
for x, y in DOOR: g[y][x] = 0
_pre = set(); _q = deque([ENTRANCE]); _pre.add(ENTRANCE)
while _q:
    x, y = _q.popleft()
    for n in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
        if 0 <= n[0] < W and 0 <= n[1] < H and not g[n[1]][n[0]] and n not in _pre: _pre.add(n); _q.append(n)
FILLED = sorted((x, y) for y in range(H) for x in range(W) if not g[y][x] and (x, y) not in _pre)
for x, y in FILLED: g[y][x] = 1      # dead pockets (enclosed floor behind furniture) become solid: no unreachable floor
npc_tiles = {t for _, t, _ in NPCS if g[t[1]][t[0]] == 0}
def reach(blockers):
    seen = {ENTRANCE}; q = deque([ENTRANCE])
    while q:
        x, y = q.popleft()
        for n in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= n[0] < W and 0 <= n[1] < H and not g[n[1]][n[0]] and n not in seen and n not in blockers: seen.add(n); q.append(n)
    return seen
free = {(x, y) for y in range(H) for x in range(W) if not g[y][x]}
r_all = reach(set()); r_npc = reach(npc_tiles)
report = {"size": [W, H], "dead_pockets_filled_tiles": len(FILLED), "tile_px": 64, "walkable": len(free), "reachable_from_entrance": len(r_all), "unreachable_walkable": sorted(free - r_all),
          "reachable_with_npcs_blocking": len(r_npc), "points": {k: {"tile": list(t), "walkable": t in free, "reachable": t in r_npc} for k, t, _, _ in POINTS},
          "npc_on_walkable_tile_blocks_movement": sorted(map(list, npc_tiles))}
rows = []
for y in range(H):
    rows.append("".join("E" if (x, y) == ENTRANCE else ("N" if (x, y) in npc_tiles else ("P" if any((x, y) == p[1] for p in POINTS) else ("#" if g[y][x] else "."))) for x in range(W)))
json.dump({"note": "DRAFT v1 (DES). 1 = solid. Concept: interior_concept.webp. See TAMER_CENTER_INTERIOR_SPEC.md (v2 section)", "size": [W, H], "tile_px": 64, "blocked_rects": [r for r, _ in SOLID], "door_tiles": DOOR, "entrance": list(ENTRANCE),
           "points": [{"id": k, "stand": list(t), "label": l, "maps_to": m} for k, t, l, m in POINTS], "npcs": [{"id": k, "tile": list(t), "role": r} for k, t, r in NPCS]},
          open("docs/design/tamer_center/interior_v2.json", "w"), indent=1)
print("\n".join(rows)); print(json.dumps(report))
