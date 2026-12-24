// Copies the art and the client data the browser build needs from the pinned backend checkout (.backend/) into public/ (gitignored: the art is owned by ART in the
// Hiraya Wildlands repository and is never edited here). Writes public/asset_manifest.json (file list, sizes, SHA-256) so a build is reproducible and auditable.
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, ".backend"), out = join(root, "public");
const COPY: [string, string][] = [
  ["client/assets/world/placeholder", "assets/world/placeholder"], ["client/assets/world/town", "assets/world/town"],
  ["client/assets/beasts", "assets/beasts"], ["client/assets/brand", "assets/brand"], ["client/assets/vfx/textures", "assets/vfx"], ["client/assets/fonts", "assets/fonts"],
  ["client/assets/environments", "assets/environments"],
  ["client/data", "data/world"], ["client/src/data", "data/client"], ["documentation/design/text/prototype_strings_v1.json", "data/strings.json"],
  ["data/regions/region_ph_01.json", "data/region_ph_01.json"], ["data/npcs", "data/npcs"], ["data/pois", "data/pois"],
];
rmSync(join(out, "assets"), { recursive: true, force: true }); rmSync(join(out, "data"), { recursive: true, force: true });
for (const [from, to] of COPY) {
  mkdirSync(dirname(join(out, to)), { recursive: true });
  cpSync(join(src, from), join(out, to), { recursive: true, filter: (p) => !p.endsWith(".import") && !p.endsWith(".uid") && !/__mask_|__parts|_pipeline|_candidates/.test(p) });
}
const files: { path: string; bytes: number; sha256: string }[] = [];
(function walk(d: string): void { for (const e of readdirSync(d)) { const p = join(d, e); if (statSync(p).isDirectory()) walk(p); else if (e !== "asset_manifest.json") files.push({ path: relative(out, p), bytes: statSync(p).size, sha256: createHash("sha256").update(readFileSync(p)).digest("hex") }); } })(out);
writeFileSync(join(out, "asset_manifest.json"), JSON.stringify({ backend: readFileSync(join(root, "backend.lock"), "utf8").match(/commit=(\w+)/)![1], count: files.length, bytes: files.reduce((a, f) => a + f.bytes, 0), files }, null, 1));
console.log(`public/: ${files.length} files, ${(files.reduce((a, f) => a + f.bytes, 0) / 1e6).toFixed(1)} MB`);
