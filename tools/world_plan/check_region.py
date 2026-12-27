#!/usr/bin/env python3
"""World-layout checker (DES). Applies an optional edit set to region_ph_01.json IN MEMORY and reports:
  - walkable tile count and connected components (4-neighbour, as the server's checkStep),
  - tiles lost / gained versus the current region,
  - shortest step distance from spawn to the nearest walkable tile of each habitat zone,
  - Cave Gate approach (gate rect treated as closed, then open),
  - walkable tiles that an edit newly blocks (players saved there must be relocated).
Usage: check_region.py REGION.json [EDITS.json]
EDITS.json: {"add_blocked": [[x,y,w,h],...], "remove_blocked": [[x,y,w,h],...]}  (remove = exact rect match)
Never writes any file. Exit 1 if the result has more than one component or a zone is unreachable."""
import json, sys
from collections import deque

def grid(region, edits=None):
    W, H = region["size"]; blocked = [list(b) for b in region["blocked"]]
    if edits:
        for r in edits.get("remove_blocked", []):
            if r not in blocked: raise SystemExit(f"remove_blocked rect not found: {r}")
            blocked.remove(r)
        blocked += edits.get("add_blocked", [])
    g = [[False] * W for _ in range(H)]
    for x, y, w, h in blocked:
        for yy in range(y, min(H, y + h)):
            for xx in range(x, min(W, x + w)): g[yy][xx] = True
    return g

def bfs(g, start, extra_block=()):
    H, W = len(g), len(g[0]); dist = {start: 0}; q = deque([start])
    while q:
        x, y = q.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < W and 0 <= ny < H and not g[ny][nx] and (nx, ny) not in extra_block and (nx, ny) not in dist:
                dist[(nx, ny)] = dist[(x, y)] + 1; q.append((nx, ny))
    return dist

def report(region, edits=None):
    g = grid(region, edits); base = grid(region); W, H = region["size"]; spawn = tuple(region["spawn"])
    gate = set((x, y) for gx, gy, gw, gh in [gt["rect"] for gt in region["gates"]] for y in range(gy, gy + gh) for x in range(gx, gx + gw))
    walk = {(x, y) for y in range(H) for x in range(W) if not g[y][x]}
    closed = bfs(g, spawn, gate); opened = bfs(g, spawn)
    out = {"walkable": len(walk), "reachable_gate_closed": len(closed), "reachable_gate_open": len(opened)}
    out["unreachable_walkable_gate_open"] = sorted(walk - set(opened))[:20]
    out["newly_blocked_walkable_tiles"] = sorted({(x, y) for y in range(H) for x in range(W) if g[y][x] and not base[y][x]})[:200]
    out["newly_walkable_tiles"] = sum(1 for y in range(H) for x in range(W) if base[y][x] and not g[y][x])
    zones = {}
    for z in region["habitat_zones"]:
        tiles = [(x, y) for rx, ry, rw, rh in z["rects"] for y in range(ry, ry + rh) for x in range(rx, rx + rw) if (x, y) in closed]
        zones[z["habitat"]] = {"reachable_zone_tiles": len(tiles), "nearest_steps_from_spawn": min((closed[t] for t in tiles), default=None)}
    out["zones"] = zones
    return out

if __name__ == "__main__":
    region = json.load(open(sys.argv[1])); edits = json.load(open(sys.argv[2])) if len(sys.argv) > 2 else None
    res = report(region, edits); print(json.dumps(res, indent=1))
    bad = bool(res["unreachable_walkable_gate_open"]) or any(v["nearest_steps_from_spawn"] is None for k, v in res["zones"].items() if k != "hab_cave")
    sys.exit(1 if bad else 0)
