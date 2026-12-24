// Release packaging: a deterministic tar.gz of dist/ (sorted names, fixed mtime/owner) plus SHA256SUMS and a RELEASE.json (commit, backend pin, asset manifest hash).
// Usage: node tools/package_release.ts [outDir]   (run `npm run build` first). Two builds of the same commit + same pinned backend give the same hashes (checked in docs/TESTING.md).
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { checkDist } from "./release_gate.ts";
const gate = checkDist("dist"); if (gate.length) { console.error("RELEASE GATE FAILED, not packaging:\n  - " + gate.join("\n  - ")); process.exit(1); }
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
