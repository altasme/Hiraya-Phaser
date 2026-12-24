// Pre-compresses text assets in dist/ (brotli + gzip) so any static host or tools/serve.ts can send them without CPU cost. PNG/fonts already compress poorly and are skipped except .ttf/.json.
import { brotliCompressSync, constants, gzipSync } from "node:zlib";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
const dist = process.argv[2] ?? "dist"; let n = 0, raw = 0, br = 0;
(function walk(d: string): void { for (const e of readdirSync(d)) { const p = join(d, e); if (statSync(p).isDirectory()) { walk(p); continue; }
  if (![".js", ".css", ".json", ".html", ".ttf", ".svg"].includes(extname(p))) continue; const b = readFileSync(p); if (b.length < 512) continue;
  const z = brotliCompressSync(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_SIZE_HINT]: b.length } }); writeFileSync(p + ".br", z); writeFileSync(p + ".gz", gzipSync(b, { level: 9 })); n++; raw += b.length; br += z.length; } })(dist);
console.log(`compressed ${n} files: ${(raw / 1e6).toFixed(2)} MB -> ${(br / 1e6).toFixed(2)} MB (brotli)`);
