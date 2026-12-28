#!/usr/bin/env python3
"""DES: draft walkable grid of the Tamer Center interior from docs/design/tamer_center/interior_concept.webp (1672x941).
Grid 26 x 15 tiles of 64 px (1664 x 960 px; the concept is ~64.3 px per tile). DRAFT: ART must align the final tile art; the checker proves the logic.
Writes docs/design/tamer_center/interior_v1.json and prints an ASCII map + reachability from the entrance. Run from the repo root."""
import json
from collections import deque
W, H = 26, 15
# solid rectangles [x, y, w, h] (tile coords), with the concept object each one stands for
SOLID = [
    ([0, 0, 26, 1], "north wall"), ([0, 1, 7, 3], "west window wall"), ([17, 1, 3, 2], "east window wall"),
    ([0, 3, 1, 12], "west wall"), ([25, 0, 1, 4], "east wall (upper)"),
    ([1, 3, 2, 2], "big plant, window wall"), ([3, 4, 4, 1], "window planter row"),
    ([7, 0, 2, 6], "wooden banner panel"),
    ([9, 0, 8, 7], "reception counter and back alcove"),
    ([18, 4, 2, 3], "healing fountain and pedestal"), ([17, 3, 3, 1], "wall above the fountain"), ([17, 4, 1, 2], "nook beside the fountain (filled)"),
    ([20, 0, 5, 3], "stair landing and door (upper right)"), ([20, 3, 3, 3], "staircase"), ([24, 2, 1, 2], "plant, upper right"), ([23, 3, 1, 1], "gap between landing and shop (filled)"), ([19, 2, 1, 2], "pot by the window"),
    ([22, 4, 4, 5], "shop counter and shelves"),
    ([19, 8, 3, 1], "planter bench"),
    ([25, 9, 1, 3], "tall plant, east wall"), ([25, 4, 1, 5], "east wall (shop side)"),
    ([6, 5, 1, 2], "info terminal"),
    ([1, 5, 2, 2], "bookshelf, west"),
    ([2, 8, 4, 2], "lounge sofas and table"), ([6, 8, 1, 1], "plant by the lounge"), ([1, 8, 1, 2], "plant, west"),
    ([3, 10, 3, 2], "crystal display case"), ([1, 10, 2, 2], "bookshelf, south-west"),
    ([8, 11, 2, 2], "planter and lamp, left of the door"), ([10, 12, 1, 1], "lamp"),
    ([15, 12, 1, 1], "lamp"), ([16, 11, 3, 2], "planter and lamp, right of the door"),
    ([20, 10, 4, 2], "notice board and map"),
    ([0, 13, 11, 2], "south wall (left of door)"), ([15, 13, 11, 2], "south wall (right of door)"), ([11, 14, 4, 1], "door threshold row (exit trigger is row 13)"),
]
ENTRANCE = (12, 13)                 # the Tamer arrives here from the town door; stepping (11..14, 13) south or pressing Interact at the door leaves
DOOR = [[11, 13], [12, 13], [13, 13], [14, 13]]
# interaction points: standing tile -> what it is; "maps_to": existing feature, or NEW (needs the Director)
POINTS = [
    ("reception", (12, 7), "Reception: Recover Beasts (free, real time), return point after defeat", "EXISTING: the Tamer Center screen (recovery, ENG-017, tamer_center_demo_spec.md)"),
    ("healing_fountain", (18, 7), "Healing fountain", "NEW as an object: recommended to open the same recovery screen (no new rule) or be decor"),
    ("shop", (23, 9), "Shop counter", "EXISTING if the Tamer Center screen has the shop (Essence Capsule, Healing Potion 500 BC): to verify with ENG; payments stay behind flags"),
    ("terminal", (6, 7), "Info terminal", "NEW: no terminal feature exists; recommended decor or open the Collection screen (existing)"),
    ("crystal_case", (4, 12), "Crystal display case", "NEW: decor with a flavour line; no mechanic"),
    ("notice_board", (21, 12), "Notice board and world map", "EXISTING if mapped to the quest/objectives screen; the map is decor; to confirm"),
    ("lounge", (6, 9), "Lounge seating", "NEW: decor + a seated NPC line; no rest mechanic"),
    ("stairs", (21, 6), "Stairs to a second floor", "NEW and OUT OF SCOPE: no upper floor exists; blocked, decor only"),
]
NPCS = [  # standing tiles: either inside a blocked rect (behind counters, cannot be walked into) or on a free tile that is solid for movement
    ("npc_tc_reception", (12, 5), "Receptionist, behind the counter, talks via the reception point"),
    ("npc_tc_healer", (17, 6), "Healing attendant beside the fountain (free tile, NPC blocks it)"),
    ("npc_tc_shopkeeper", (23, 6), "Shopkeeper behind the shop counter"),
    ("npc_tc_guide", (7, 6), "Guide beside the terminal (free tile, NPC blocks it)"),
    ("npc_tc_loungers", (2, 8), "Seated Tamer on the sofa (inside the lounge block)"),
    ("npc_tc_curator", (6, 11), "Tamer looking at the crystal case"),
    ("npc_tc_reader", (22, 12), "Tamer reading the notice board (free tile, NPC blocks it)"),
]

g = [[0] * W for _ in range(H)]
for (x, y, w, h), _ in SOLID:
    for j in range(y, y + h):
        for i in range(x, x + w):
            if 0 <= i < W and 0 <= j < H: g[j][i] = 1
for x, y in DOOR: g[y][x] = 0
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
report = {"size": [W, H], "tile_px": 64, "walkable": len(free), "reachable_from_entrance": len(r_all), "unreachable_walkable": sorted(free - r_all),
          "reachable_with_npcs_blocking": len(r_npc), "points": {k: {"tile": list(t), "walkable": t in free, "reachable": t in r_npc} for k, t, _, _ in POINTS},
          "npc_on_walkable_tile_blocks_movement": sorted(map(list, npc_tiles))}
rows = []
for y in range(H):
    rows.append("".join("E" if (x, y) == ENTRANCE else ("N" if (x, y) in npc_tiles else ("P" if any((x, y) == p[1] for p in POINTS) else ("#" if g[y][x] else "."))) for x in range(W)))
json.dump({"note": "DRAFT v1 (DES). 1 = solid. Concept: interior_concept.webp. See TAMER_CENTER_INTERIOR_SPEC.md", "size": [W, H], "tile_px": 64, "blocked_rects": [r for r, _ in SOLID], "door_tiles": DOOR, "entrance": list(ENTRANCE),
           "points": [{"id": k, "stand": list(t), "label": l, "maps_to": m} for k, t, l, m in POINTS], "npcs": [{"id": k, "tile": list(t), "role": r} for k, t, r in NPCS]},
          open("docs/design/tamer_center/interior_v1.json", "w"), indent=1)
print("\n".join(rows)); print(json.dumps(report))
