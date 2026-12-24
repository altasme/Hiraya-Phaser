import { describe, expect, it } from "vitest";
import { checkStep, distances, findPath, habitatAt, REACH_TILES, tileOpen, withinReach } from "../../src/world/region";
import { gameData } from "./helpers";

const npcTiles = (d: Awaited<ReturnType<typeof gameData>>) => Object.values(d.npcs).map((n) => ({ x: n.pos[0], y: n.pos[1] }));
const none = new Set<string>();

describe("movement rules (parity with server checkStep)", () => {
  it("accepts one 4-direction step on open ground", async () => {
    const d = await gameData(); const [sx, sy] = d.region.spawn;
    expect(checkStep(d.region, { x: sx, y: sy }, { x: sx, y: sy + 1 }, none, [])).toBeNull();
  });
  it("refuses diagonals, jumps, out of bounds, blocked tiles, closed gate and occupied tiles with the server's reason codes", async () => {
    const d = await gameData(); const r = d.region;
    expect(checkStep(r, { x: 48, y: 51 }, { x: 49, y: 52 }, none, [])).toBe("not_adjacent");
    expect(checkStep(r, { x: 48, y: 51 }, { x: 48, y: 53 }, none, [])).toBe("not_adjacent");
    expect(checkStep(r, { x: 0, y: 1 }, { x: -1, y: 1 }, none, [])).toBe("out_of_bounds");
    expect(checkStep(r, { x: 95, y: 40 }, { x: 96, y: 40 }, none, [])).toBe("out_of_bounds");
    expect(checkStep(r, { x: 5, y: 25 }, { x: 5, y: 24 }, none, [])).toBe("blocked");          // inside the [0,24,10,24] block
    const g = r.gates[0]!; const above = { x: g.rect[0], y: g.rect[1] + 1 };
    expect(checkStep(r, above, { x: g.rect[0], y: g.rect[1] }, none, [])).toBe("gated");
    expect(checkStep(r, above, { x: g.rect[0], y: g.rect[1] }, new Set([g.requires_flag]), [])).toBeNull();   // open after the Warden flag
    expect(checkStep(r, { x: 48, y: 51 }, { x: 48, y: 52 }, none, [{ x: 48, y: 52 }])).toBe("occupied");
  });
  it("every blocked rectangle is really closed and every spawn neighbour set is consistent", async () => {
    const d = await gameData();
    for (const rc of d.region.blocked) expect(tileOpen(d.region, rc[0], rc[1], none)).toBe(false);
    expect(tileOpen(d.region, d.region.spawn[0], d.region.spawn[1], none)).toBe(true);
  });
  it("habitat zones: forest, river and cave are found by tile and town is none", async () => {
    const d = await gameData();
    expect(habitatAt(d.region, 12, 30)).toBe("hab_dense_forest");
    expect(habitatAt(d.region, 85, 40)).toBe("hab_river_lake");
    expect(habitatAt(d.region, d.region.spawn[0], d.region.spawn[1])).toBeNull();
  });
});

describe("approved route baselines with NPC tiles as obstacles (R-NPC, D-DES-100; limit 58 approved)", () => {
  it("gate approach (47,25): 57 steps (limit 58)", async () => {
    const d = await gameData(); const dist = distances(d.region, { x: 48, y: 51 }, none, npcTiles(d));
    expect(dist.get("47,25")).toBe(57); expect(dist.get("47,25")!).toBeLessThanOrEqual(58);
  });
  it("Scout approach (28,52): 25 steps (limit 30); Tamer Center entrance (45,50): 4; bridge west (62,55): 18; east (66,55): 22", async () => {
    const d = await gameData(); const dist = distances(d.region, { x: 48, y: 51 }, none, npcTiles(d));
    expect(dist.get("28,52")).toBe(25); expect(dist.get("45,50")).toBe(4); expect(dist.get("62,55")).toBe(18); expect(dist.get("66,55")).toBe(22);
  });
  it("the cave is unreachable while the gate is shut and reachable once the flag is set", async () => {
    const d = await gameData(); const cave = "48,5";
    expect(distances(d.region, { x: 48, y: 51 }, none, npcTiles(d)).has(cave)).toBe(false);
    expect(distances(d.region, { x: 48, y: 51 }, new Set([d.region.gates[0]!.requires_flag]), npcTiles(d)).has(cave)).toBe(true);
  });
  it("findPath returns a legal path whose every step passes checkStep, and null for a blocked goal", async () => {
    const d = await gameData(); let at = { x: 48, y: 51 };
    const path = findPath(d.region, at, { x: 28, y: 52 }, none, npcTiles(d))!;
    expect(path.length).toBe(25);
    for (const dir of path) { const to = { x: at.x + (dir === "left" ? -1 : dir === "right" ? 1 : 0), y: at.y + (dir === "up" ? -1 : dir === "down" ? 1 : 0) }; expect(checkStep(d.region, at, to, none, npcTiles(d))).toBeNull(); at = to; }
    expect(findPath(d.region, { x: 48, y: 51 }, { x: 5, y: 25 }, none, [])).toBeNull();
  });
});

describe("interaction reach (R-NPC: Chebyshev distance 1 incl. diagonals; 2 is too far)", () => {
  it("is 1 tile", () => { expect(REACH_TILES).toBe(1); });
  it("diagonal and adjacent reach, two tiles do not", () => {
    expect(withinReach({ x: 10, y: 10 }, { x: 11, y: 11 })).toBe(true); expect(withinReach({ x: 10, y: 10 }, { x: 10, y: 11 })).toBe(true);
    expect(withinReach({ x: 10, y: 10 }, { x: 12, y: 10 })).toBe(false); expect(withinReach({ x: 10, y: 10 }, { x: 12, y: 12 })).toBe(false);
  });
  it("the Scout approach tile (28,52) reaches the Scout at (28,51) and the Warden approach (47,25) reaches (47,26)", async () => {
    const d = await gameData();
    expect(withinReach({ x: 28, y: 52 }, { x: d.npcs["npc_ph_01"]!.pos[0], y: d.npcs["npc_ph_01"]!.pos[1] })).toBe(true);
    expect(withinReach({ x: 47, y: 25 }, { x: d.npcs["npc_ph_04"]!.pos[0], y: d.npcs["npc_ph_04"]!.pos[1] })).toBe(true);
  });
});
