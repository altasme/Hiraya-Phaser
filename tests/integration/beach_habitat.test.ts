// South-east beach (DES data fix 2e3a2de, rect [73,60,15,8]): the SERVER rules and the CLIENT agree it is River and Lake, and nothing else on the map changed habitat.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { habitatAt as serverHabitatAt } from "../../.backend/server/packages/core/src/encounter/rules.ts";
import { habitatAt as clientHabitatAt, parseRegion } from "../../src/world/region";

const BEACH: [number, number, number, number] = [73, 60, 15, 8];
const serverRegion = JSON.parse(readFileSync(".backend/data/regions/region_ph_01.json", "utf8"));
const clientFile = readFileSync("public/data/regions/region_ph_01.json", "utf8");
const clientRegion = parseRegion(JSON.parse(clientFile));
const inBeach = (x: number, y: number): boolean => x >= BEACH[0] && x < BEACH[0] + BEACH[2] && y >= BEACH[1] && y < BEACH[1] + BEACH[3];
const [W, H] = serverRegion.size as [number, number];

describe("south-east beach is River and Lake on both sides", () => {
  it("the client's region data is byte-identical to the pinned server's", () => { expect(clientFile).toBe(readFileSync(".backend/data/regions/region_ph_01.json", "utf8")); });
  it("server and client name the same habitat for EVERY tile of the map", () => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) expect(clientHabitatAt(clientRegion, x, y), `${x},${y}`).toBe(serverHabitatAt(serverRegion, x, y));
  });
  it("all 120 beach tiles are River and Lake, open ground, for the server and the client", () => {
    const blocked = (x: number, y: number): boolean => serverRegion.blocked.some((r: number[]) => x >= r[0]! && x < r[0]! + r[2]! && y >= r[1]! && y < r[1]! + r[3]!);
    let n = 0;
    for (let y = BEACH[1]; y < BEACH[1] + BEACH[3]; y++) for (let x = BEACH[0]; x < BEACH[0] + BEACH[2]; x++) { n++; expect(serverHabitatAt(serverRegion, x, y)).toBe("hab_river_lake"); expect(clientHabitatAt(clientRegion, x, y)).toBe("hab_river_lake"); expect(blocked(x, y), `${x},${y} blocked`).toBe(false); }
    expect(n).toBe(120);
  });
  it("no other tile changed habitat: without the beach rect the map is the same everywhere else", () => {
    const without = { ...serverRegion, habitat_zones: serverRegion.habitat_zones.map((z: { habitat: string; rects: number[][] }) => z.habitat === "hab_river_lake" ? { ...z, rects: z.rects.filter((r) => !(r[0] === BEACH[0] && r[1] === BEACH[1] && r[2] === BEACH[2] && r[3] === BEACH[3])) } : z) };
    expect(serverRegion.habitat_zones.find((z: { habitat: string }) => z.habitat === "hab_river_lake").rects.length).toBe(without.habitat_zones.find((z: { habitat: string }) => z.habitat === "hab_river_lake").rects.length + 1);
    let changed = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = serverHabitatAt(without, x, y), b = serverHabitatAt(serverRegion, x, y); if (a !== b) { changed++; expect(inBeach(x, y), `${x},${y}`).toBe(true); expect(a).toBeNull(); } }
    expect(changed).toBe(120);
  });
});
