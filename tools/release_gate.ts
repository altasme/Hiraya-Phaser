// Release gate: rejects a production build (dist/) that contains (1) rejected or unapproved Beast artwork, (2) the sample-data Battle route, (3) the demo-taming UI/call.
// Director decisions: M1 images are rejected (2026-12-24); Batch 1 is approved and ships as assets/beasts_approved (2026-12-25), the old beasts_v2 folder must not ship; sample routes and demo-tame must not reach production.
// Usage: node tools/release_gate.ts [dist]   Exit 1 lists every violation. Used by `npm run gate`, tools/package_release.ts and CI.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

export const REJECTED_ART_DIRS = ["assets/beasts", "assets/beasts_v2"];
/** [rule, regex over the built JS/HTML text]. Strings come from src/battle/demo.ts (sample hand), src/scenes/BootScene.ts (route) and src/net/api.ts + UIScene.ts (demo tame). */
export const FORBIDDEN_TEXT: Array<[string, RegExp]> = [
  ["sample-battle route (?scene=battle)", /get\(\s*["']scene["']\s*\)\s*={2,3}\s*["']battle["']/],
  ["sample battle data (DEMO_VIEW hand text)", /Venom bite that applies Poison\./],
  ["demo-taming API call (/demo-tame)", /\/demo-tame/],
  ["set-level test tool (/test-level, D-DES-097)", /\/test-level/],
  ["combo test rules (/test/combo, COMBO TEST)", /\/test\/combo|COMBO TEST/],
  ["set-level test tool label", /Set level \(test\)/],
  ["demo-taming button label", /Demo tame/],
  ["test-build label (VS-1 TEST BUILD)", /VS-1 TEST BUILD/],
];
function walk(d: string, out: string[] = []): string[] { for (const e of readdirSync(d)) { const p = join(d, e); statSync(p).isDirectory() ? walk(p, out) : out.push(p); } return out; }

export function checkDist(dist: string): string[] {
  const bad: string[] = [];
  if (!existsSync(join(dist, "index.html"))) return [`${dist}/index.html missing: not a build output`];
  for (const d of REJECTED_ART_DIRS) if (existsSync(join(dist, d))) bad.push(`rejected/unapproved Beast art present: ${d}/ (${walk(join(dist, d)).length} files)`);
  for (const f of walk(dist)) {
    const rel = relative(dist, f).split("\\").join("/");
    if (/(^|\/)beasts(_v2)?\/[^/]+\/[^/]+__(battler|portrait|card)\./.test(rel) && !REJECTED_ART_DIRS.some((d) => rel.startsWith(d + "/"))) bad.push(`Beast art outside the allowed set: ${rel}`);
    if (/\.(js|mjs|html)$/.test(rel)) { const txt = readFileSync(f, "utf8"); for (const [rule, re] of FORBIDDEN_TEXT) if (re.test(txt)) bad.push(`${rule} in ${rel}`); }
  }
  return bad;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dist = process.argv[2] ?? "dist"; const bad = checkDist(dist);
  if (bad.length) { console.error(`RELEASE GATE FAILED (${bad.length}):`); for (const b of bad) console.error("  - " + b); process.exit(1); }
  console.log(`release gate passed for ${dist}`);
}
