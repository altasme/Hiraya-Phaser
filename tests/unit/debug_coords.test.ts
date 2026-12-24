import { describe, expect, it, vi } from "vitest";
import { positionText, coordsVisible } from "../../src/world/debug";
describe("coordinate text never leaks to players", () => {
  it("is hidden unless the page is in dev mode or opened with ?debug", () => {
    expect(import.meta.env.DEV).toBeTruthy();   // vitest runs in dev mode: the debug aid is available to developers
    expect(coordsVisible()).toBe(true); expect(positionText(48, 51)).toBe("At (48, 51).");
    vi.stubEnv("DEV", false); vi.stubGlobal("location", { search: "" });
    expect(coordsVisible()).toBe(false); expect(positionText(48, 51)).toBe("");
    vi.stubGlobal("location", { search: "?debug=1" }); expect(positionText(1, 2)).toBe("At (1, 2).");
    vi.unstubAllEnvs(); vi.unstubAllGlobals();
  });
});
