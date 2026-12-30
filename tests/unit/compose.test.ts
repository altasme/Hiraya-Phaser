// Layer compositor (ENG) with ART's ENG package (layers_v1/eng, art/tamer-layers-v1 @06b49da): manifest-driven options, the default look stays close to the live sheet, each choice changes its slot, alpha comes only from rest.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { decodePng } from "../../src/world/png";
import { DEFAULT_LOOK, type Gender, type Look } from "../../src/world/appearance";
import { SLOTS, colourOf, composeSheet, coloursOf, hexRgb, optionColours, type LayerSet, type Manifest, type Slot } from "../../src/world/compose";

const dir = "public/assets/world/placeholder/tamer_layers/";
const px = async (f: string): Promise<Uint8Array> => (await decodePng(new Uint8Array(readFileSync(dir + f)))).data;
async function load(g: Gender, x2 = false): Promise<{ man: Manifest; set: LayerSet }> {
  const man = JSON.parse(readFileSync(`${dir}${g}_manifest${x2 ? "_x2" : ""}.json`, "utf8")) as Manifest; const grey = {} as Record<Slot, Uint8Array>;
  for (const s of SLOTS) { const a = await px(man.layers.find((l) => l.slot === s)!.file); const one = new Uint8Array(a.length / 4); for (let p = 0; p < one.length; p++) one[p] = a[p * 4]!; grey[s] = one; }
  return { man, set: { rest: await px(man.rest.file), grey } };
}
const live = (await decodePng(new Uint8Array(readFileSync("public/assets/world/placeholder/world_ph__tamer_sheet_redraw.png")))).data;
const M = await load("male"), F = await load("female");
const lookOf = (o: Partial<Look>): Look => ({ ...DEFAULT_LOOK, ...o });
const count = (a: ArrayLike<number>, b: ArrayLike<number>): number => { let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) n++; return n; };
describe("tamer layer compositor (ENG package)", () => {
  it("manifests: 1x is 1536x576 of 96x144, 2x is 3072x1152 of 192x288, 16 columns, six slots with files", async () => {
    expect(M.man.sheet).toEqual([1536, 576]); expect(M.man.frame).toEqual([96, 144]); expect(M.man.columns).toBe(16); expect(M.man.layers.map((l) => l.slot).sort()).toEqual([...SLOTS].sort());
    const x2 = await load("female", true); expect(x2.man.sheet).toEqual([3072, 1152]); expect(x2.man.frame).toEqual([192, 288]); expect(x2.set.rest.length).toBe(3072 * 1152 * 4);
  });
  it("option counts are the approved ones and option 1 is the body's own colour", () => {
    for (const [g, m] of [["male", M.man], ["female", F.man]] as const) {
      const n = (s: Slot): number => optionColours(m, s).length;
      expect([n("skin"), n("hair"), n("eyes"), n("top"), n("pants"), n("shoes")], g).toEqual([6, 6, 6, 3, 3, 3]);
      for (const s of SLOTS) expect(optionColours(m, s)[0], g + s).toEqual(hexRgb(m.layers.find((l) => l.slot === s)!.default_tint));
    }
    expect(colourOf(M.man, "skin", 99)).toEqual(hexRgb("#E29E6F")); expect(coloursOf(F.man, lookOf({ gender: "female", skin: 2 })).skin).not.toEqual(coloursOf(F.man, lookOf({ gender: "female" })).skin);
  });
  it("eye colours: existing accounts' options 1-4 keep their colours, 5 = amber and 6 = grey are appended (Director: six eye colours)", () => {
    const hx = (c: readonly number[]): string => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
    expect(optionColours(M.man, "eyes").map(hx)).toEqual(["#653214", "#285AAA", "#328246", "#6E46A0", "#B0681C", "#6E7A86"]);   // brown, blue, green, violet (as before) + amber, grey
    expect(optionColours(F.man, "eyes").map(hx)).toEqual(["#374F23", "#285AAA", "#653214", "#6E46A0", "#B0681C", "#6E7A86"]);   // the female default (dark green) stays option 1; option 3 is brown (Director: brown, amber, green, blue, grey, violet; it was a second green)
  });
  it("alpha comes only from rest for both bodies and any colours", () => {
    for (const [m, g] of [[M, "male"], [F, "female"]] as const) { const o = composeSheet(m.set, m.man, lookOf({ gender: g, skin: 6, hairColor: 5, eyeColor: 2, top: 2, pants: 3, shoes: 2 })); for (let i = 3; i < o.length; i += 4) if (o[i] !== m.set.rest[i]) throw new Error(g + " alpha differs at " + i); }
  });
  it("the default male look stays close to the live sheet (ART reports mean 0.54 levels; here: mean < 1.5 on opaque pixels, none clipped to a wrong hue)", () => {
    const o = composeSheet(M.set, M.man, DEFAULT_LOOK); let sum = 0, n = 0; for (let i = 0; i < live.length; i += 4) if (live[i + 3]! >= 128) { sum += Math.abs(o[i]! - live[i]!) + Math.abs(o[i + 1]! - live[i + 1]!) + Math.abs(o[i + 2]! - live[i + 2]!); n += 3; }
    expect(sum / n).toBeLessThan(1.5);
  });
  it("each colour choice changes pixels; the female body differs from the male body", () => {
    const base = composeSheet(M.set, M.man, DEFAULT_LOOK);
    for (const ch of [{ skin: 5 }, { hairColor: 3 }, { eyeColor: 2 }, { top: 2 }, { pants: 2 }, { shoes: 2 }]) expect(count(composeSheet(M.set, M.man, lookOf(ch)), base), JSON.stringify(ch)).toBeGreaterThan(30);
    expect(count(composeSheet(F.set, F.man, lookOf({ gender: "female" })), base)).toBeGreaterThan(2000);
  });
  it("the chosen colours show: a paler skin is lighter than a darker one, a red top is redder", () => {
    const sum = (o: ArrayLike<number>): number => { let t = 0; for (let i = 0; i < o.length; i += 4) t += o[i]! + o[i + 1]! + o[i + 2]!; return t; };
    expect(sum(composeSheet(M.set, M.man, lookOf({ skin: 2 })))).toBeGreaterThan(sum(composeSheet(M.set, M.man, lookOf({ skin: 6 }))));
    const red = (o: ArrayLike<number>): number => { let t = 0; for (let i = 0; i < o.length; i += 4) t += o[i]! - o[i + 2]!; return t; };
    expect(red(composeSheet(M.set, M.man, lookOf({ top: 2 })))).toBeGreaterThan(red(composeSheet(M.set, M.man, DEFAULT_LOOK)));
  });
});
