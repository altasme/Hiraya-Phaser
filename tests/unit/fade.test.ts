import { describe, expect, it } from "vitest";
import { fadeStep } from "../../src/world/fade";
const run = (ms: number, frame: number): number => { let a = 1; for (let t = 0; t < ms; t += frame) a = fadeStep(a, 0.3, frame); return a; };
describe("scenery fade is independent of the frame rate (CI canopy-fade flake)", () => {
  it("after 900 ms the covering scenery is below 0.45 at 60, 30, 15 and 5 frames per second", () => { for (const f of [16.7, 33, 66, 180]) expect(run(900, f), `frame ${f} ms`).toBeLessThan(0.45); });
  it("different frame rates agree within 0.05", () => { expect(Math.abs(run(900, 16.7) - run(900, 180))).toBeLessThan(0.05); });
  it("reaches the target exactly and never overshoots, and a long stall does not jump past it", () => { expect(run(5000, 16.7)).toBe(0.3); expect(fadeStep(1, 0.3, 5000)).toBeGreaterThanOrEqual(0.3); });
});
