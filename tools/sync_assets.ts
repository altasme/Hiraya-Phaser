// Copies the art and the client data the browser build needs from the pinned backend checkout (.backend/) into public/ (gitignored: the art is owned by ART in the
// Hiraya Wildlands repository and is never edited here). Writes public/asset_manifest.json (file list, sizes, SHA-256) so a build is reproducible and auditable.
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, ".backend"), out = join(root, "public");
const GAME_DATA_DIRS = ["regions", "habitats", "npcs", "pois", "beasts", "cards", "elements", "statuses", "items", "combat", "economy", "onboarding"];
const COPY: [string, string][] = [
  ["client/assets/world/placeholder", "assets/world/placeholder"], ["client/assets/world/town", "assets/world/town"],
  ["client/assets/beasts", "assets/beasts"], ["client/assets/brand", "assets/brand"], ["client/assets/vfx/textures", "assets/vfx"], ["client/assets/fonts", "assets/fonts"],
  ["client/assets/environments", "assets/environments"],
  ["client/data", "data/world"], ["client/src/data/card_fx.json", "data/client/card_fx.json"],
  // approved game data in the layout the rules code (DES, src/rules/gamedata.ts) loads: /data/<dir>/<id>.json plus index.json (presentation and prediction only)
  ...GAME_DATA_DIRS.map((d): [string, string] => [`data/${d}`, `data/${d}`]),
  ["documentation/design/text/prototype_strings_v1.json", "data/text/prototype_strings_v1.json"], ["client/src/data/display_names.json", "data/text/display_names.json"],
];
rmSync(join(out, "assets"), { recursive: true, force: true }); rmSync(join(out, "data"), { recursive: true, force: true });
for (const [from, to] of COPY) {
  mkdirSync(dirname(join(out, to)), { recursive: true });
  cpSync(join(src, from), join(out, to), { recursive: true, filter: (p) => !p.endsWith(".import") && !p.endsWith(".uid") && !/__mask_|__parts|_pipeline|_candidates/.test(p) });
}
// ART-owned deliverables that are NOT in the Godot repo (the baked Town v2 ground, decal/hidden-prop overrides) are tracked in this repo under art/
mkdirSync(join(out, "assets/world/town/baked"), { recursive: true }); cpSync(join(root, "art/baked"), join(out, "assets/world/town/baked"), { recursive: true });
{ // index.json lists the files of every game-data directory (the loader reads it) and records the pinned backend commit
  const idx: Record<string, string[]> = {};
  for (const d of [...GAME_DATA_DIRS, "text"]) idx[d] = readdirSync(join(out, "data", d)).filter((f) => f.endsWith(".json")).sort();
  writeFileSync(join(out, "data/index.json"), JSON.stringify({ source_commit: readFileSync(join(root, "backend.lock"), "utf8").match(/commit=(\w+)/)![1], files: idx }, null, 1));
}
const files: { path: string; bytes: number; sha256: string }[] = [];
(function walk(d: string): void { for (const e of readdirSync(d)) { const p = join(d, e); if (statSync(p).isDirectory()) walk(p); else if (e !== "asset_manifest.json") files.push({ path: relative(out, p), bytes: statSync(p).size, sha256: createHash("sha256").update(readFileSync(p)).digest("hex") }); } })(out);
writeFileSync(join(out, "asset_manifest.json"), JSON.stringify({ backend: readFileSync(join(root, "backend.lock"), "utf8").match(/commit=(\w+)/)![1], count: files.length, bytes: files.reduce((a, f) => a + f.bytes, 0), files }, null, 1));
console.log(`public/: ${files.length} files, ${(files.reduce((a, f) => a + f.bytes, 0) / 1e6).toFixed(1)} MB`);
