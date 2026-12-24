// Release packaging: a deterministic tar.gz of dist/ (sorted names, fixed mtime/owner) plus SHA256SUMS and a RELEASE.json (commit, backend pin, asset manifest hash).
// Usage: node tools/package_release.ts [outDir]   (run `npm run build` first). Two builds of the same commit + same pinned backend give the same hashes (checked in docs/TESTING.md).
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
// Release gate (director directive 2026-12-24): rejected/unapproved Beast art and test tools must never ship.
import { existsSync } from "node:fs";
for (const d of ["dist/assets/beasts", "dist/assets/beasts_v2"]) if (existsSync(d)) { console.error(`release refused: ${d} is in the production build (rejected/unapproved Beast art)`); process.exit(1); }
for (const f of existsSync("dist/app") ? readdirSync("dist/app").filter((x) => x.endsWith(".js")) : []) { const s = readFileSync(`dist/app/${f}`, "utf8"); if (s.includes("Demo tame (test build)") || s.includes("Venom bite that applies Poison")) { console.error(`release refused: test tools / sample data found in dist/app/${f}`); process.exit(1); } }
const out = process.argv[2] ?? "release"; mkdirSync(out, { recursive: true });
const git = (...a: string[]) => { try { return execFileSync("git", a, { encoding: "utf8" }).trim(); } catch { return "unknown"; } };
const commit = git("rev-parse", "HEAD"), dirty = git("status", "--porcelain") !== "";
const sha = (p: string) => createHash("sha256").update(readFileSync(p)).digest("hex");
const files: string[] = []; (function walk(d: string): void { for (const e of readdirSync(d).sort()) { const p = join(d, e); statSync(p).isDirectory() ? walk(p) : files.push(relative("dist", p)); } })("dist");
const tar = join(out, `hiraya-phaser-${commit.slice(0, 12)}.tar.gz`);
execFileSync("tar", ["--sort=name", "--mtime=@0", "--owner=0", "--group=0", "--numeric-owner", "-C", "dist", "-cf", tar.replace(/\.gz$/, ""), ...files]); execFileSync("gzip", ["-n", "-9", "-f", tar.replace(/\.gz$/, "")]);
const lock = readFileSync("backend.lock", "utf8"); const assets = files.filter((f) => f.startsWith("assets/") || f.startsWith("data/")); const manifest = { count: assets.length, bytes: assets.reduce((n, f) => n + statSync(join("dist", f)).size, 0), sha256: createHash("sha256").update(assets.map((f) => `${f}:${sha(join("dist", f))}`).join("\n")).digest("hex") };
const rel = { commit, dirtyWorkingTree: dirty, backendLock: lock.trim().split("\n").filter((l) => !l.startsWith("#")), assetManifestFiles: manifest.count, assetManifestBytes: manifest.bytes, assetManifestSha256: manifest.sha256, tarballSha256: sha(tar), distFiles: files.length };
writeFileSync(join(out, "RELEASE.json"), JSON.stringify(rel, null, 2)); writeFileSync(join(out, "SHA256SUMS"), `${rel.tarballSha256}  ${tar.split("/").pop()}\n`);
console.log(JSON.stringify(rel, null, 2));
