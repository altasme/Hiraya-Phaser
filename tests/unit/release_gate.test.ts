import { afterAll, describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkDist } from "../../tools/release_gate.ts";

const roots: string[] = [];
function dist(files: Record<string, string>): string { const d = mkdtempSync(join(tmpdir(), "gate-")); roots.push(d); for (const [p, c] of Object.entries(files)) { mkdirSync(join(d, p, ".."), { recursive: true }); writeFileSync(join(d, p), c); } return d; }
afterAll(() => roots.forEach((r) => rmSync(r, { recursive: true, force: true })));

describe("release gate", () => {
  const clean = { "index.html": "<html></html>", "app/index-a.js": "console.log('game')", "assets/placeholder/x.png": "x" };
  it("passes a clean production build", () => { expect(checkDist(dist(clean))).toEqual([]); });
  it("rejects M1 and Batch 1 Beast art, in either folder", () => {
    expect(checkDist(dist({ ...clean, "assets/beasts/beast_ph_01/beast_ph_01__battler.png": "x" })).join("\n")).toMatch(/assets\/beasts\//);
    expect(checkDist(dist({ ...clean, "assets/beasts_v2/beast_ph_01/beast_ph_01__card.png": "x" })).join("\n")).toMatch(/assets\/beasts_v2\//);
  });
  it("rejects Beast art that was moved to another folder", () => { expect(checkDist(dist({ ...clean, "assets/x/beasts/beast_ph_02/beast_ph_02__portrait.png": "x" })).join("\n")).toMatch(/outside the allowed set/); });
  it("rejects the sample-battle route and its sample data", () => {
    expect(checkDist(dist({ ...clean, "app/index-a.js": 'if(new URLSearchParams(location.search).get("scene")==="battle"){}' })).join("\n")).toMatch(/sample-battle route/);
    expect(checkDist(dist({ ...clean, "app/index-a.js": 'desc:"Venom bite that applies Poison."' })).join("\n")).toMatch(/sample battle data/);
  });
  it("rejects the demo-taming call and button", () => {
    const bad = checkDist(dist({ ...clean, "app/index-a.js": 'fetch(`/beasts/${id}/demo-tame`);label="Demo tame (test build)"' })).join("\n"); expect(bad).toMatch(/\/demo-tame/); expect(bad).toMatch(/button label/);
  });
  it("rejects the VS-1 test-build label (a test build must never be mistaken for, or shipped as, production)", () => {
    expect(checkDist(dist({ ...clean, "app/index-a.js": 'document.title="Hiraya Wildlands - VS-1 TEST BUILD"' })).join("\n")).toMatch(/test-build label/);
  });
  it("refuses a directory that is not a build", () => { expect(checkDist(dist({ "a.txt": "x" }))[0]).toMatch(/not a build output/); });
});
