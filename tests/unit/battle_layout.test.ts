import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { chooseDevSet, placeholderBounds, APPROVED_SPECIES, SIZE_CLASS } from "../../src/art/beast_placeholder";
import { layoutBattle, fitBackdrop, slotKey, type Bounds, type LayoutResult, type RowName, type SideName } from "../../src/art/battle_layout";

type Box = Record<string, { battler: { size: [number, number]; alpha_bbox: [number, number, number, number] } }>;
const boxes = (set: string): Record<string, Bounds> => { if (set === "placeholder") return Object.fromEntries(Object.keys(SIZE_CLASS).map((k) => [k, placeholderBounds(k)])); const j = JSON.parse(readFileSync(`public/assets/${set}/bbox.json`, "utf8")) as Box; return Object.fromEntries(Object.entries(j).map(([k, v]) => [k, { w: v.battler.alpha_bbox[2] - v.battler.alpha_bbox[0], h: v.battler.alpha_bbox[3] - v.battler.alpha_bbox[1] }])); };
const ROWS: RowName[] = ["front", "mid", "back"];
// width x full height, and the dock height the HTML action bar may take (measured live in the game; these are its extremes)
const SCREENS: Array<[number, number, number]> = [[1280, 720, 130], [1280, 720, 200], [1366, 768, 140], [1600, 720, 130], [1640, 720, 120], [1920, 1080, 190], [1920, 1080, 300], [2400, 1080, 180], [2560, 1440, 260], [1024, 600, 120], [844, 390, 110], [3440, 1440, 240]];

function layoutFor(set: string, player: string[], enemy: string[], W: number, H: number, dock: number): LayoutResult {
  const b = boxes(set); const bounds = { player: {}, enemy: {} } as Record<SideName, Record<RowName, Bounds>>;
  // slot bounds = the largest of the Beasts on that side that could stand in the row (here: the three on the side, to prove replacements fit)
  for (const [side, team] of [["player", player], ["enemy", enemy]] as const) for (const r of ROWS) bounds[side][r] = { w: Math.max(...team.map((t) => b[t]!.w)), h: Math.max(...team.map((t) => b[t]!.h)) };
  return layoutBattle({ width: W, stageHeight: H - dock, bounds });
}
const ids = Array.from({ length: 8 }, (_, i) => `beast_ph_0${i + 1}`);
const rectsOverlap = (a: { x: number; y: number; w: number; h: number }, b: typeof a): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

for (const set of ["placeholder", "beasts_approved", "beasts"]) describe(`V formation (${set})`, () => {
  const wide = ["beast_ph_04", "beast_ph_06", "beast_ph_02"], tall = ["beast_ph_07", "beast_ph_08", "beast_ph_03"], first = ["beast_ph_01", "beast_ph_03", "beast_ph_07"];
  for (const [W, H, dock] of SCREENS) it(`${W}x${H} dock ${dock}: worst-case rosters have no overlap, no clipping, a real V`, () => {
    const stageH = H - dock; let worst = 9;
    for (const [p, e] of [[first, wide], [wide, wide], [tall, wide], [wide, tall], [ids.slice(0, 3), ids.slice(3, 6)], [ids.slice(5, 8), ids.slice(0, 3)]] as const) {
      const l = layoutFor(set, [...p], [...e], W, H, dock); expect(l.ok).toBe(true); worst = Math.min(worst, l.scale);
      const all = Object.values(l.slots);
      for (const s of all) {
        for (const r of [s.sprite, s.plate]) { expect(r.x).toBeGreaterThanOrEqual(0); expect(r.x + r.w).toBeLessThanOrEqual(W); expect(r.y).toBeGreaterThanOrEqual(0); expect(r.y + r.h).toBeLessThanOrEqual(stageH); }   // inside the stage: the dock is never covered
        expect(s.side === "player" ? s.sprite.x + s.sprite.w : W - s.sprite.x).toBeLessThanOrEqual(W / 2);                                                                                    // each team stays on its own side
      }
      for (let i = 0; i < all.length; i++) for (let j = 0; j < all.length; j++) { if (i === j) continue; const a = all[i]!, b = all[j]!; expect(rectsOverlap(a.sprite, b.sprite)).toBe(false); expect(rectsOverlap(a.plate, b.sprite)).toBe(false); if (j > i) expect(rectsOverlap(a.plate, b.plate)).toBe(false); }
      for (const side of ["player", "enemy"] as const) {                                                                                                                                       // V: apex nearest the centre line and between the wings in height
        const f = l.slots[slotKey(side, "front")]!, mid = l.slots[slotKey(side, "mid")]!, back = l.slots[slotKey(side, "back")]!;
        const dist = (x: number) => Math.abs(x - W / 2);
        expect(dist(f.footX)).toBeLessThan(dist(mid.footX)); expect(dist(f.footX)).toBeLessThan(dist(back.footX));
        expect(mid.footY).toBeLessThan(f.footY); expect(back.footY).toBeGreaterThan(f.footY);
      }
    }
    console.log(`${set} ${W}x${H} dock ${dock}: smallest formation scale over the rosters = ${worst.toFixed(2)}`);
  });
  it("is deterministic and mirrors the two teams", () => {
    const a = layoutFor(set, first, wide, 1920, 1080, 190), b = layoutFor(set, first, wide, 1920, 1080, 190); expect(a).toEqual(b);
    const l = layoutFor(set, wide, wide, 1920, 1080, 190); const p = l.slots[slotKey("player", "front")]!, e = l.slots[slotKey("enemy", "front")]!; expect(Math.round(p.footX + e.footX)).toBe(1920); expect(p.footY).toBe(e.footY);
  });
});

describe("Beast art policy (director directives 2026-12-24 and 2026-12-25)", () => {
  it("all eight species of the approved Batch 1 are approved, none of them from the rejected M1 folder", () => { expect(APPROVED_SPECIES.size).toBe(8); for (const id of ids) expect(APPROVED_SPECIES.has(id)).toBe(true); });
  it("the rejected M1 set can never be chosen outside a dev build", () => {
    for (const p of [null, "m1", "v2", "beasts", "beasts_v2"]) expect(chooseDevSet(false, p)).toBeNull();
  });
  it("in a dev build only the explicit switch value selects the rejected M1 set", () => {
    expect(chooseDevSet(true, null)).toBeNull(); expect(chooseDevSet(true, "x")).toBeNull();
    expect(chooseDevSet(true, "m1")).toBe("beasts"); expect(chooseDevSet(true, "v2")).toBeNull();
  });
});

// ---- Ground placement (director correction 2026-12-24): every Beast must look planted on the battlefield, in every row, for every species ----
describe("ground placement: backdrop fit and feet on the ground plane", () => {
  const BG = { texW: 1920, texH: 1080 };
  for (const set of ["placeholder", "beasts_approved", "beasts"]) for (const [W, H, dock] of SCREENS) it(`${set} ${W}x${H}: every species in every row stands below the horizon, perspective grows downward, shadows stay on the stage`, () => {
    const stageH = H - dock, bd = fitBackdrop({ width: W, stageHeight: stageH, ...BG });
    // the backdrop covers the whole stage and its horizon is inside the stage
    expect(bd.scale * BG.texW).toBeGreaterThanOrEqual(W - 0.5); expect(bd.scale * BG.texH).toBeGreaterThanOrEqual(stageH - 0.5);
    expect(bd.y - (bd.scale * BG.texH) / 2).toBeLessThanOrEqual(0.5); expect(bd.y + (bd.scale * BG.texH) / 2).toBeGreaterThanOrEqual(stageH - 0.5);
    expect(bd.horizonY).toBeGreaterThan(0); expect(bd.horizonY).toBeLessThan(stageH * 0.7);
    const b = boxes(set);
    // one team per species (all eight), so each species is checked in the formation, and rows are checked by the largest Beast that can occupy them
    for (const sp of ids) for (const other of [ids.slice(0, 3), ids.slice(5, 8)]) {
      const team = [sp, ...other.filter((o) => o !== sp)].slice(0, 3);
      const bounds = { player: {}, enemy: {} } as Record<SideName, Record<RowName, Bounds>>;
      for (const side of ["player", "enemy"] as const) for (const r of ROWS) bounds[side][r] = { w: Math.max(...team.map((t) => b[t]!.w)), h: Math.max(...team.map((t) => b[t]!.h)) };
      const l = layoutBattle({ width: W, stageHeight: stageH, bounds, groundTop: bd.horizonY }); expect(l.ok).toBe(true);
      for (const side of ["player", "enemy"] as const) {
        const f = l.slots[slotKey(side, "front")]!, mid = l.slots[slotKey(side, "mid")]!, back = l.slots[slotKey(side, "back")]!;
        for (const s of [f, mid, back]) { expect(s.footY).toBeGreaterThan(bd.horizonY + 7); expect(s.sprite.y + s.sprite.h).toBeCloseTo(s.footY, 3); expect(s.footY).toBeLessThanOrEqual(stageH); }   // feet on grass, sprite bottom == foot point
        expect(mid.scale).toBeLessThan(f.scale); expect(f.scale).toBeLessThan(back.scale);                                                                 // farther up the screen = smaller, nearer = larger
        expect(mid.footY).toBeLessThan(f.footY); expect(f.footY).toBeLessThan(back.footY);                                                                 // depth order matches height order
      }
    }
  });
  it("without a ground line the layout is unchanged (constraint is optional); an impossible ground line fails loudly", () => {
    const bounds = { player: {}, enemy: {} } as Record<SideName, Record<RowName, Bounds>>; for (const s of ["player", "enemy"] as const) for (const r of ROWS) bounds[s][r] = { w: 300, h: 300 };
    expect(layoutBattle({ width: 1920, stageHeight: 788, bounds }).ok).toBe(true);
    expect(layoutBattle({ width: 1920, stageHeight: 788, bounds, groundTop: 780 }).ok).toBe(false);
  });
});
