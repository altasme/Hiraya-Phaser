// Production build rules (director directive 2026-12-24). Builds the PRODUCTION bundle itself into `dist-test/` (no TEST_TOOLS), so it needs no earlier `npm run build`
// and passes in CI whatever the step order. Uses ENG's release gate (tools/release_gate.ts) plus DES's own string checks.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { checkDist } from "../../tools/release_gate.ts";

const DIST = "dist-test";
const jsFiles = (): string[] => ["app", "assets"].flatMap((d) => existsSync(join(DIST, d)) ? readdirSync(join(DIST, d)).filter((f) => f.endsWith(".js")).map((f) => join(DIST, d, f)) : []);
beforeAll(() => { rmSync(DIST, { recursive: true, force: true }); execFileSync("node", ["node_modules/vite/bin/vite.js", "build", "--logLevel", "error"], { stdio: "pipe", env: { ...process.env, NODE_ENV: "production", HIRAYA_OUT_DIR: DIST, VITE_TEST_TOOLS: "" } }); }, 180000);
afterAll(() => { rmSync(DIST, { recursive: true, force: true }); });
describe("production build contents", () => {
  it("builds, and ENG's release gate finds no violation", () => { expect(existsSync(join(DIST, "index.html"))).toBe(true); expect(checkDist(DIST)).toEqual([]); });
  it("the rejected M1 images and the old beasts_v2 folder are not in the build; only the approved Batch 1 is, 8 species x battler/portrait/card", () => {
    expect(existsSync(join(DIST, "assets", "beasts"))).toBe(false); expect(existsSync(join(DIST, "assets", "beasts_v2"))).toBe(false);
    const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
    const art = walk(DIST).filter((f) => /__(battler|portrait|card)\.png$/.test(f)); expect(art.length).toBe(24);
    for (const f of art) expect(f.split("\\").join("/")).toContain("/assets/beasts_approved/");
  });
  it("no sample-data battle and no Demo tame button/call in the production bundle", () => {
    const js = jsFiles().map((f) => readFileSync(f, "utf8")).join("\n"); expect(js.length).toBeGreaterThan(1000);
    for (const s of ["Venom bite that applies Poison", "Flora attack on the priority target", "Demo tame (test build)", "/demo-tame"]) expect(js, s).not.toContain(s);
  });
});
