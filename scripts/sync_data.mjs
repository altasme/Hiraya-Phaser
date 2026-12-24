// Copies the approved game data (read-only) from the Hiraya Wildlands repository into public/data and records its commit.
// The client uses it for presentation and for prediction only (tile collision); the server stays the authority.
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { join } from "node:path";
const src = process.env.WILDLANDS_DIR ?? "/home/user/Hiraya-Wildlands";
const out = new URL("../public/data/", import.meta.url).pathname;
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
for (const d of ["regions", "habitats", "npcs", "pois", "beasts", "cards", "elements", "statuses", "items", "combat", "economy", "onboarding"]) cpSync(join(src, "data", d), join(out, d), { recursive: true });
mkdirSync(join(out, "text"), { recursive: true });
cpSync(join(src, "documentation/design/text/prototype_strings_v1.json"), join(out, "text/prototype_strings_v1.json"));
cpSync(join(src, "client/src/data/display_names.json"), join(out, "text/display_names.json"));
const index = {};
for (const d of readdirSync(out)) index[d] = readdirSync(join(out, d)).filter((f) => f.endsWith(".json")).sort();
writeFileSync(join(out, "index.json"), JSON.stringify({ source_commit: execSync("git rev-parse HEAD", { cwd: src }).toString().trim(), files: index }, null, 1));
console.log("synced", Object.values(index).flat().length, "files from", src);
