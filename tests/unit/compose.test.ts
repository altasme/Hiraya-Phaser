// Layer compositor (ENG) with ART's layers v1: the default male look reproduces the live sheet exactly; every colour choice changes its own slot; alpha and frame layout never change.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { decodePng } from "../../src/world/png";
import { DEFAULT_LOOK, type Gender, type Look } from "../../src/world/appearance";
import { DEFAULTS, SHEET, SLOTS, colourOf, composeSheet, coloursOf, swatches, type LayerSet, type Slot } from "../../src/world/compose";

const dir = "public/assets/world/placeholder/tamer_layers/";
const read = async (g: string, n: string): Promise<Uint8Array> => (await decodePng(new Uint8Array(readFileSync(`${dir}${g}_${n}.png`)))).data;
async function setOf(g: Gender): Promise<LayerSet> { const layers = {} as Record<Slot, Uint8Array>; for (const s of SLOTS) layers[s] = await read(g, "layer_" + s); return { rest: await read(g, "rest"), layers }; }
const live = (await decodePng(new Uint8Array(readFileSync("public/assets/world/placeholder/world_ph__tamer_sheet_redraw.png")))).data;
const male = await setOf("male"), female = await setOf("female");
const count = (a: ArrayLike<number>, b: ArrayLike<number>): number => { let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) n++; return n; };
const lookOf = (o: Partial<Look>): Look => ({ ...DEFAULT_LOOK, ...o });
describe("tamer layer compositor", () => {
  it("every layer file has the sheet size", async () => { expect(male.rest.length).toBe(SHEET.w * SHEET.cols * SHEET.h * SHEET.rows * 4); for (const s of SLOTS) { expect(male.layers[s].length).toBe(male.rest.length); expect(female.layers[s].length).toBe(male.rest.length); } });
  it("the default male look is byte-identical to the live walk sheet (colours AND alpha)", () => { const o = composeSheet(male, DEFAULT_LOOK); expect(count(o, live)).toBe(0); for (let i = 3; i < live.length; i += 4) if (o[i] !== live[i]) throw new Error("alpha differs at " + i); });
  it("option 1 of every slot is the body's own colour (so the default look is the live sheet)", () => {
    for (const g of ["male", "female"] as Gender[]) for (const s of ["skin", "hair", "eyes", "top", "pants", "shoes"] as Slot[]) expect(colourOf(s, 1, g)).toEqual(DEFAULTS[g][s]);
    expect(colourOf("skin", 4, "male")).toEqual([196, 130, 90]); expect(swatches("skin", "female").length).toBe(6); expect(swatches("hair", "female")[0]).toEqual(DEFAULTS.female.hair);
  });
  it("alpha comes only from rest, for both bodies and any colours", () => {
    for (const g of ["male", "female"] as const) { const set = g === "male" ? male : female; const o = composeSheet(set, lookOf({ gender: g, skin: 6, hairColor: 5, eyeColor: 2, top: 2, pants: 3, shoes: 2 })); for (let i = 3; i < o.length; i += 4) if (o[i] !== set.rest[i]) throw new Error(g + " alpha differs at " + i); }
  });
  it("each colour choice changes pixels, and the female body differs from the male body", () => {
    const base = composeSheet(male, DEFAULT_LOOK);
    for (const ch of [{ skin: 5 }, { hairColor: 3 }, { eyeColor: 2 }, { top: 2 }, { pants: 2 }, { shoes: 2 }]) expect(count(composeSheet(male, lookOf(ch)), base), JSON.stringify(ch)).toBeGreaterThan(30);
    expect(count(composeSheet(female, lookOf({ gender: "female" })), base)).toBeGreaterThan(2000);
  });
  it("the chosen colours show: lighter skin is lighter, red top is redder", () => {
    const sum = (o: ArrayLike<number>): number => { let t = 0; for (let i = 0; i < o.length; i += 4) t += o[i]! + o[i + 1]! + o[i + 2]!; return t; };
    expect(sum(composeSheet(male, lookOf({ skin: 2 })))).toBeGreaterThan(sum(composeSheet(male, lookOf({ skin: 6 }))));
    const red = (o: ArrayLike<number>): number => { let t = 0; for (let i = 0; i < o.length; i += 4) t += o[i]! - o[i + 2]!; return t; };
    expect(red(composeSheet(male, lookOf({ top: 2 })))).toBeGreaterThan(red(composeSheet(male, DEFAULT_LOOK)));
    expect(coloursOf(lookOf({ gender: "female", hairColor: 2 })).hair).toEqual([44, 38, 40]);
  });
});
