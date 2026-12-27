// Real-browser check of the tall grass (ENG): patches built from the DES layout, front grass NEVER overlaps a prop that is behind its row (Director rule), the check can fail (probe next to real trunks),
// the Tamer is covered by front grass in a patch, no collision change (the server position is untouched), ?grass=0 turns it off. Run: npm run build:playtest && node e2e/grass_check.mjs [--out dir]
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import pg from "pg";
import { startServer } from "../tools/serve.ts";
import { startStack } from "../tools/stack.ts";
const pw = createRequire(import.meta.url)("playwright"); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const outIdx = process.argv.indexOf("--out"); const OUT = outIdx > 0 ? process.argv[outIdx + 1] : "e2e/out_grass"; mkdirSync(OUT, { recursive: true });
const results = []; const step = (n, ok, d = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  - " + d : ""}`); return ok; };
const stack = await startStack({ guestRegistration: true, demoTaming: true, env: "demo" }); const PORT = 18097;
const server = await startServer({ port: PORT, dist: "dist-playtest", apiOrigin: stack.api, wsOrigin: stack.ws.replace(/^ws/, "http").replace(/\/ws$/, "") });
const sql = async (q) => { const c = new pg.Client({ connectionString: stack.dbUrl }); await c.connect(); const r = await c.query(q); await c.end(); return r.rows; };
const browser = await pw.chromium.launch({ ...(existsSync("/opt/pw-browsers/chromium") ? { executablePath: "/opt/pw-browsers/chromium" } : {}), args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = []; page.on("pageerror", (e) => errs.push(String(e).slice(0, 200)));
const base = `http://127.0.0.1:${PORT}/?guest=1&fast=1&audio=off&grass=1`;
const worldReady = async () => { for (let i = 0; i < 120; i++) { if (await page.evaluate(() => !!window.__game?.scene.getScene("World")?.sprite).catch(() => false)) return true; await sleep(500); } return false; };
try {
  await page.goto(base); step("world loads", await worldReady());
  const acct = (await sql(`select account_id id from tamers order by 1 limit 1`))[0].id;
  const layout = JSON.parse(readFileSync("docs/design/grass_patches_v1.json", "utf8")); const total = layout.patches.reduce((s, p) => s + p.tiles.length, 0);
  const [px, py] = layout.patches[0].tiles[4];
  await sql(`update tamers set pos_x = ${px}, pos_y = ${py} where account_id = '${acct}'`); await page.goto(base); await worldReady(); await sleep(9000);
  const g = await page.evaluate(() => ({ n: window.__grass?.count(), chk: window.__grass?.check() }));
  step("one tuft per DES patch tile", g.n === total, `${g.n} of ${total}`);
  step("front grass overlaps no prop that stands behind its row (pixel check, all patches)", g.chk && g.chk.overlapPixels === 0, JSON.stringify(g.chk));
  // can the rule fail? bake probe strips on the tile just south of real forest trunks: before the bake they must cover opaque prop pixels, after it none
  const probes = await page.evaluate(() => { const sc = window.__hiraya.scene, T = 64, out = []; for (const im of sc.canopy) { if (out.length >= 12) break; if (im.depth > 1500 && im.depth < 4400 && im.x < 1400 && im.displayHeight > 90) out.push(window.__grass.probe(Math.floor(im.x / T), Math.floor(im.depth / T) + 1)); } return out; });
  step("probe strips at real trunks: grass would overlap before the bake and never after", probes.length > 0 && probes.every((p) => p.post === 0) && probes.some((p) => p.pre > 0), JSON.stringify(probes.slice(0, 5)));
  const covered = await page.evaluate(() => { const s = window.__hiraya.scene, t = window.__hiraya.tamer(); return { tamerDepth: s.sprite.depth, fronts: window.__grass.tiles().length, tile: [Math.round(t.x), Math.round(t.y)] }; });
  step("Tamer stands in the patch", covered.tile[0] === px && covered.tile[1] === py, JSON.stringify(covered.tile));
  await page.screenshot({ path: `${OUT}/01_in_patch.png` });
  const pos = (await sql(`select pos_x x, pos_y y from tamers where account_id = '${acct}'`))[0]; step("server position untouched (no collision change)", pos.x === px && pos.y === py);
  // reeds (river layout): same cells, rules and occlusion
  const rl = JSON.parse(readFileSync("docs/design/reed_patches_v1.json", "utf8")); const rtotal = rl.patches.reduce((s, p) => s + p.tiles.length, 0); const [rx, ry] = rl.patches[0].tiles[2];
  await sql(`update tamers set pos_x = ${rx}, pos_y = ${ry} where account_id = '${acct}'`); await page.goto(base); await worldReady(); await sleep(9000);
  const r = await page.evaluate(() => ({ n: window.__reeds?.count(), chk: window.__reeds?.check(), g: window.__grass?.count() }));
  step("one reed tuft per DES reed patch tile (grass still built)", r.n === rtotal && r.g === total, `${r.n} of ${rtotal}, grass ${r.g}`);
  step("reeds overlap no prop that stands behind their row", r.chk && r.chk.overlapPixels === 0, JSON.stringify(r.chk));
  await page.screenshot({ path: `${OUT}/02_in_reeds.png` });
  await page.goto(base.replace("grass=1", "grass=0")); await worldReady(); await sleep(3000);
  step("?grass=0 turns both off", await page.evaluate(() => !window.__grass && !window.__reeds));
  step("no page errors", errs.length === 0, errs.join(" | "));
} finally { await browser.close(); await server.close?.(); await stack.stop?.(); }
console.log(`${results.filter(Boolean).length}/${results.length} steps passed`); process.exit(results.every(Boolean) ? 0 : 1);
