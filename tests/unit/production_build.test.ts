// Production build rules (director directive 2026-12-24). Needs `npm run build` first (same precondition as serve.test.ts).
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const DIST = "dist";
const jsFiles = (): string[] => ["app", "assets"].flatMap((d) => existsSync(join(DIST, d)) ? readdirSync(join(DIST, d)).filter((f) => f.endsWith(".js")).map((f) => join(DIST, d, f)) : []);
describe("production build contents", () => {
  it("dist exists (run `npm run build` first)", () => { expect(existsSync(join(DIST, "index.html"))).toBe(true); });
  it("the rejected M1 images and the unapproved Batch 1 images are not in dist", () => {
    expect(existsSync(join(DIST, "assets", "beasts"))).toBe(false); expect(existsSync(join(DIST, "assets", "beasts_v2"))).toBe(false);
    const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
    expect(walk(DIST).filter((f) => /__(battler|portrait|card)\.png/.test(f))).toEqual([]);
  });
  it("no sample-data battle (demo route) is reachable in the production bundle", () => {
    const js = jsFiles().map((f) => readFileSync(f, "utf8")).join("\n"); expect(js.length).toBeGreaterThan(1000);
    expect(js).not.toContain("Venom bite that applies Poison"); expect(js).not.toContain("Flora attack on the priority target");
  });
  it("the Demo tame button and its test tools are not in the production bundle", () => {
    const js = jsFiles().map((f) => readFileSync(f, "utf8")).join("\n"); expect(js).not.toContain("Demo tame (test build)");
  });
});
