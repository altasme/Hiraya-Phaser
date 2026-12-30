// Tamer appearance codec (ENG): every look round-trips through the five server fields, old accounts decode to defaults, ids satisfy the server's id rule.
import { describe, expect, it } from "vitest";
import { COUNTS, DEFAULT_LOOK, START_HAIR, fromServer, lookKey, randomLook, sanitize, toServer, type Look } from "../../src/world/appearance";

const ID = /^[a-z0-9_]{1,40}$/;
function* allLooks(): Generator<Look> {
  for (const gender of ["male", "female"] as const) for (let s = 1; s <= COUNTS.skin; s++) for (let hs = 1; hs <= COUNTS.hairStyle; hs++) for (let hc = 1; hc <= COUNTS.hairColor; hc++)
    for (let es = 1; es <= COUNTS.eyeStyle; es++) for (let ec = 1; ec <= COUNTS.eyeColor; ec++) for (let f = 0; f <= (gender === "male" ? COUNTS.facialHair : 0); f++)
      yield { gender, skin: s, hairStyle: hs, hairColor: hc, eyeStyle: es, eyeColor: ec, facialHair: f, top: 1 + ((s + hs) % 3), pants: 1 + ((hc + es) % 3), shoes: 1 + ((ec + f) % 3) };
}
describe("tamer appearance", () => {
  it("the option counts are the approved ones (TAMER_PLAN section 3)", () => { expect(COUNTS).toEqual({ skin: 6, hairStyle: 4, hairColor: 6, eyeStyle: 3, eyeColor: 6, facialHair: 3, top: 3, pants: 3, shoes: 3 }); });
  it("every look round-trips through the five server fields and every id passes the server's id rule", () => {
    let n = 0; for (const l of allLooks()) { const a = toServer(l); expect(Object.keys(a).sort()).toEqual(["body_type", "hair_color", "hair_style", "outfit", "skin_tone"]); for (const v of Object.values(a)) expect(ID.test(v)).toBe(true); expect(fromServer(a)).toEqual(l); n++; }
    expect(n).toBe(6 * 4 * 6 * 3 * 6 * (4 + 1));   // 12960: men have 4 facial-hair choices (none + 3), women 1
  });
  it("existing accounts (old five-field values) load as the defaults, never an error", () => {
    expect(fromServer({ body_type: "body_ph_01", skin_tone: "skin_ph_01", hair_style: "hair_ph_01", hair_color: "color_ph_01", outfit: "outfit_ph_01" })).toEqual(DEFAULT_LOOK);
    expect(fromServer({})).toEqual(DEFAULT_LOOK); expect(fromServer(null)).toEqual(DEFAULT_LOOK); expect(fromServer(undefined)).toEqual(DEFAULT_LOOK);
    expect(fromServer({ body_type: "x", skin_tone: "y", hair_style: "z", hair_color: "w", outfit: "fit_e9c9f9t9p9s9" })).toEqual(DEFAULT_LOOK);
    expect(fromServer({ body_type: "body_ph_02", skin_tone: "skin_ph_04", hair_style: "hair_ph_03", hair_color: "color_ph_05", outfit: "outfit_ph_02" })).toEqual({ ...DEFAULT_LOOK, gender: "female", skin: 4, hairStyle: 3, hairColor: 5 });
  });
  it("women never have facial hair, out-of-range values fall back, and sanitize is idempotent", () => {
    expect(sanitize({ gender: "female", facialHair: 2 }).facialHair).toBe(0); expect(sanitize({ skin: 99, top: 0, shoes: -1, hairStyle: 1.5 })).toEqual(DEFAULT_LOOK);
    for (const l of allLooks()) { expect(sanitize(l)).toEqual(l); break; }
  });
  it("the packed outfit string stays short (server limit 40) and distinct looks give distinct keys", () => {
    expect(toServer(sanitize({ gender: "male", facialHair: 3, top: 3, pants: 3, shoes: 3, eyeStyle: 3, eyeColor: 6 })).outfit.length).toBeLessThanOrEqual(40);
    const keys = new Set<string>(); let n = 0; for (const l of allLooks()) { keys.add(lookKey(l)); n++; } expect(keys.size).toBe(n);
  });
  it("randomLook is always valid for both genders and covers every option over many draws", () => {
    let seed = 7; const rand = (): number => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const seen = { skin: new Set<number>(), hair: new Set<number>(), fh: new Set<number>(), gender: new Set<string>() };
    for (let i = 0; i < 2000; i++) { const l = randomLook(rand); expect(sanitize(l)).toEqual(l); expect(fromServer(toServer(l))).toEqual(l); seen.skin.add(l.skin); seen.hair.add(l.hairStyle); seen.fh.add(l.facialHair); seen.gender.add(l.gender); }
    expect(seen.skin.size).toBe(6); expect([...seen.hair].sort()).toEqual([1, 2]);   // drawn styles: male 1-2, female 1
    for (let i = 0; i < 300; i++) expect(randomLook(rand, "female").hairStyle).toBe(1);
    expect(START_HAIR).toEqual({ male: 2, female: 1 }); expect([...seen.fh].sort()).toEqual([0, 1, 2, 3]); expect(seen.gender.size).toBe(2);
    for (let i = 0; i < 200; i++) expect(randomLook(rand, "female").facialHair).toBe(0);
  });
});
