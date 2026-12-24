import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseRegion, tileOpen, type RegionDef } from "../../src/world/region";

// Collision versus what is drawn, tile by tile (ART). Data: the region collision rectangles (DES) and the art layer's per-cell ground class and prop list (ART).
const read = (p: string): any => JSON.parse(readFileSync(`public/assets/${p}`, "utf8"));
const region: RegionDef = parseRegion(read("game/regions/region_ph_01.json"));
const art = read("data/world_ph__art_layer_v2.json") as { ground_class_names: string[]; ground_class_per_cell: string[]; props: Array<{ id: string; x: number; y: number }> };
const [W, H] = region.size;
const flags = new Set([region.gates[0]!.requires_flag]);
const walk = (x: number, y: number): boolean => tileOpen(region, x, y, flags);
const className = (x: number, y: number): string => art.ground_class_names[Number(art.ground_class_per_cell[y]![x])]!;

describe("collision matches the drawn ground", () => {
  it("the art grid covers the whole region", () => { expect(art.ground_class_per_cell.length).toBe(H); expect(art.ground_class_per_cell.every((r) => r.length === W)).toBe(true); });
  it("water and rock are never walkable", () => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (["water", "rock"].includes(className(x, y))) expect(walk(x, y), `${className(x, y)} at ${x},${y}`).toBe(false);
  });
  it("roads, bridges and cave floor are never blocked (a drawn path can always be walked)", () => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (["road", "bridge", "cave"].includes(className(x, y))) expect(walk(x, y), `${className(x, y)} at ${x},${y}`).toBe(true);
  });
  it("the region edge is a wall: every border tile is blocked", () => {
    for (let x = 0; x < W; x++) { expect(walk(x, 0)).toBe(false); expect(walk(x, H - 1)).toBe(false); }
    for (let y = 0; y < H; y++) { expect(walk(0, y)).toBe(false); expect(walk(W - 1, y)).toBe(false); }
  });
});

describe("solid props never stand on walkable tiles (the Tamer would walk through them)", () => {
  const SOLID = /^prop_(tree_|bush_|rock_|stalagmite_|crystal_|stump|log|lily)/;
  const tileOf = (p: { x: number; y: number }): [number, number] => [Math.floor(p.x / 64), Math.floor((p.y - 1) / 64)];
  it("every solid prop anchor is on a blocked tile", () => {
    const bad = art.props.filter((p) => SOLID.test(p.id) && walk(...tileOf(p))).map((p) => `${p.id}@${tileOf(p)}`);
    expect(bad).toEqual([]);
  });
});
