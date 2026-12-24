import { describe, expect, it } from "vitest";
import { plainName, setNames, nameOf, stripPlaceholderPrefix } from "../../src/data/names";
describe("player-facing names never show PH_", () => {
  it("strips the prefix from names and sentences but never touches internal ids", () => {
    expect(stripPlaceholderPrefix("PH_Sprigdeer L4")).toBe("Sprigdeer L4"); expect(stripPlaceholderPrefix("Choose PH_Mudhorn")).toBe("Choose Mudhorn");
    expect(stripPlaceholderPrefix("PH_Cave Prospector wins this time.")).toBe("Cave Prospector wins this time.");
    expect(stripPlaceholderPrefix("beast_ph_01")).toBe("beast_ph_01"); expect(stripPlaceholderPrefix("region_ph_01 PH_ALLCAPS")).toBe("region_ph_01 ALLCAPS"); expect(plainName("PH_Hub")).toBe("Hub");
  });
  it("display names are cleaned when loaded, ids stay the keys", () => { setNames({ beast_ph_01: "PH_Sprigdeer", npc_ph_04: "PH_Gate Warden" }); expect(nameOf("beast_ph_01")).toBe("Sprigdeer"); expect(nameOf("npc_ph_04")).toBe("Gate Warden"); expect(nameOf("unknown_id")).toBe("unknown_id"); });
});
