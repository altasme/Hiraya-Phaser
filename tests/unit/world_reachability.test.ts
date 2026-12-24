import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { chebyshev, distances, habitatAt, parseRegion, tileOpen, type RegionDef } from "../../src/world/region";
import { nearTamerCenter, TAMER_CENTER_ENTRANCE } from "../../src/world/tamercenter";

// VS-1 world audit as a permanent test (ART): everything the player must reach can be reached on foot, in the right order,
// and the Tamer Center can be entered. Data: the shipped region/NPC/POI files (placeholder layout owned by DES).
const J = (p: string): any => JSON.parse(readFileSync(`public/assets/game/${p}`, "utf8"));
const region: RegionDef = parseRegion(J("regions/region_ph_01.json"));
const npcs = [1, 2, 3, 4].map((i) => J(`npcs/npc_ph_0${i}.json`)) as Array<{ id: string; pos: [number, number] }>;
const pois = [1, 2].map((i) => J(`pois/poi_ph_0${i}.json`)) as Array<{ id: string; pos: [number, number]; requires_flag?: string }>;
const GATE_FLAG = region.gates[0]!.requires_flag;
const occupied = npcs.map((n) => ({ x: n.pos[0], y: n.pos[1] }));
const walk = (flags: string[]): Map<string, number> => distances(region, { x: region.spawn[0], y: region.spawn[1] }, new Set(flags), occupied);
const reach = (d: Map<string, number>, p: [number, number], r = 1): number | null => {
  let best: number | null = null;
  for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) { const s = d.get(`${p[0] + dx},${p[1] + dy}`); if (s !== undefined && (best === null || s < best)) best = s; }
  return best;
};

describe("VS-1 region: reachability on foot", () => {
  it("the spawn tile is open", () => { expect(tileOpen(region, region.spawn[0], region.spawn[1], new Set())).toBe(true); });

  it("before the Warden is beaten: forest and river are fully reachable, the cave and the Glimmer Hollow are not", () => {
    const d = walk([]);
    for (const z of region.habitat_zones) {
      const open = z.rects.flatMap((r) => { const t: Array<[number, number]> = []; for (let y = r[1]; y < r[1] + r[3]; y++) for (let x = r[0]; x < r[0] + r[2]; x++) if (tileOpen(region, x, y, new Set())) t.push([x, y]); return t; });
      const reachable = open.filter(([x, y]) => d.has(`${x},${y}`)).length;
      if (z.habitat === "hab_cave") expect(reachable).toBe(0); else { expect(open.length).toBeGreaterThan(100); expect(reachable).toBe(open.length); }
    }
    const hollow = pois.find((p) => p.id === "poi_ph_02")!; expect(reach(d, hollow.pos)).toBeNull();
  });

  it("every NPC Tamer and the Eel Pool can be reached before the gate opens (NPC tiles block walking, so this also proves no NPC seals a corridor)", () => {
    const d = walk([]);
    for (const n of npcs) expect(reach(d, n.pos), n.id).not.toBeNull();
    expect(reach(d, pois.find((p) => p.id === "poi_ph_01")!.pos)).not.toBeNull();
  });

  it("after the Warden is beaten: the whole cave and the Glimmer Hollow are reachable", () => {
    const d = walk([GATE_FLAG]);
    const cave = region.habitat_zones.find((z) => z.habitat === "hab_cave")!;
    const open = cave.rects.flatMap((r) => { const t: Array<[number, number]> = []; for (let y = r[1]; y < r[1] + r[3]; y++) for (let x = r[0]; x < r[0] + r[2]; x++) if (tileOpen(region, x, y, new Set([GATE_FLAG]))) t.push([x, y]); return t; });
    expect(open.length).toBeGreaterThan(100); expect(open.every(([x, y]) => d.has(`${x},${y}`))).toBe(true);
    expect(reach(d, pois.find((p) => p.id === "poi_ph_02")!.pos)).not.toBeNull();
  });

  it("every placed NPC and POI stands on an open tile and inside the map", () => {
    for (const o of [...npcs, ...pois]) { expect(tileOpen(region, o.pos[0], o.pos[1], new Set([GATE_FLAG]))).toBe(true); }
  });

  it("habitat lookup: forest, river and cave tiles report their habitat; the hub reports none", () => {
    expect(habitatAt(region, 25, 30)).toBe("hab_dense_forest"); expect(habitatAt(region, 74, 30)).toBe("hab_river_lake"); expect(habitatAt(region, 48, 12)).toBe("hab_cave");
    expect(habitatAt(region, region.spawn[0], region.spawn[1])).toBeNull();
  });
});

describe("Tamer Center access from the world", () => {
  const d = walk([]);
  it("the entrance tile is open, reachable, and close to the spawn", () => {
    const e = TAMER_CENTER_ENTRANCE; expect(tileOpen(region, e.x, e.y, new Set())).toBe(true);
    const steps = d.get(`${e.x},${e.y}`); expect(steps).toBeDefined(); expect(steps!).toBeLessThanOrEqual(12);
  });
  it("is offered at and around the entrance and not from far away", () => {
    expect(nearTamerCenter(TAMER_CENTER_ENTRANCE)).toBe(true); expect(nearTamerCenter({ x: 47, y: 52 })).toBe(true);
    expect(nearTamerCenter({ x: 48, y: 51 })).toBe(false);   // the spawn tile is 3 tiles away: walk to the door
    expect(nearTamerCenter({ x: 25, y: 30 })).toBe(false); expect(chebyshev(TAMER_CENTER_ENTRANCE, { x: 45, y: 53 })).toBe(3);
  });
});
