import { describe, it, expect } from "vitest";
import { recipientBeast } from "../../src/ui/result_recipient";

const beasts = [{ id: "b1", speciesId: "beast_ph_01" }, { id: "b2", speciesId: "beast_ph_02" }];
describe("EXP recipients on the result screen (QA A1)", () => {
  it("finds the Beast when the unit has a ref", () => { expect(recipientBeast(beasts, { u1: { ref: "b2" } }, "u1")?.id).toBe("b2"); });
  it("finds the Beast when the player unit's uid IS the Beast id and ref is null/missing", () => {
    expect(recipientBeast(beasts, { b1: { ref: null } }, "b1")?.id).toBe("b1");
    expect(recipientBeast(beasts, {}, "b2")?.id).toBe("b2");
  });
  it("returns undefined for an unknown recipient", () => { expect(recipientBeast(beasts, {}, "zzz")).toBeUndefined(); });
});
