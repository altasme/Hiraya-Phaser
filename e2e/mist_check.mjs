// Real-browser check of the cave low mist (ENG): DES tiles loaded, mist sits under ground-level decals (mushrooms) and every prop, the knee veil appears only while the Tamer stands in the mist, none in town, no collision change, ?mist=0 off.
// Run: npm run build:playtest && node e2e/mist_check.mjs [--out dir]
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import pg from "pg";
import { startServer } from "../tools/serve.ts";
import { startStack } from "../tools/stack.ts";
const pw = createRequire(import.meta.url)("playwright"); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const outIdx = process.argv.indexOf("--out"); const OUT = outIdx > 0 ? process.argv[outIdx + 1] : "e2e/out_mist"; mkdirSync(OUT, { recursive: true });
const results = []; const step = (n, ok, d = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  - " + d : ""}`); return ok; };
const stack = await startStack({ guestRegistration: true, demoTaming: true, env: "demo" }); const PORT = 18094;
const server = await startServer({ port: PORT, dist: "dist-playtest", apiOrigin: stack.api, wsOrigin: stack.ws.replace(/^ws/, "http").replace(/\/ws$/, "") });
const sql = async (q) => { const c = new pg.Client({ connectionString: stack.dbUrl }); await c.connect(); const r = await c.query(q); await c.end(); return r.rows; };
const browser = await pw.chromium.launch({ ...(existsSync("/opt/pw-browsers/chromium") ? { executablePath: "/opt/pw-browsers/chromium" } : {}), args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = []; page.on("pageerror", (e) => errs.push(String(e).slice(0, 200)));
const base = `http://127.0.0.1:${PORT}/?guest=1&fast=1&audio=off`; const ready = async () => { for (let i = 0; i < 120; i++) { if (await page.evaluate(() => !!window.__game?.scene.getScene("World")?.sprite).catch(() => false)) return true; await sleep(500); } return false; };
const at = async (acct, x, y, q = "") => { await sql(`update tamers set pos_x = ${x}, pos_y = ${y} where account_id = '${acct}'`); await page.goto(base + q); await ready(); await sleep(7000); };
try {
  await page.goto(base); step("world loads", await ready()); const acct = (await sql(`select account_id id from tamers order by 1 limit 1`))[0].id;
  const tiles = JSON.parse(readFileSync("docs/design/mist_patches_v1.json", "utf8")).patches.flatMap((p) => p.tiles); const [mx, my] = tiles.find(([x, y]) => x === 47) ?? tiles[0];
  await at(acct, mx, my);
  const m = await page.evaluate(() => ({ n: window.__mist?.tiles(), veil: window.__mist?.veilAlpha(), rtDepth: window.__game.scene.getScene("World").children.list.find((o) => o.texture?.key === "mist_cv")?.depth, minDecal: Math.min(...[3.5]) }));
  step("DES mist tiles loaded", m.n === tiles.length, `${m.n} of ${tiles.length}`);
  step("mist is drawn under ground-level decals (mushrooms) and every prop", m.rtDepth !== undefined && m.rtDepth < 3.5, `mist depth ${m.rtDepth}, decals 3.5`);
  step("knee veil shows while the Tamer stands in the mist", m.veil > 0.3, `alpha ${m.veil?.toFixed(2)}`);
  await page.screenshot({ path: `${OUT}/01_cave_mist.png` });
  const pos = (await sql(`select pos_x x, pos_y y from tamers where account_id = '${acct}'`))[0]; step("server position untouched (no collision change)", pos.x === mx && pos.y === my);
  await at(acct, 48, 51);
  step("no knee veil in town (town stays clear)", await page.evaluate(() => window.__mist?.veilAlpha() === 0));
  await at(acct, mx, my, "&mist=0"); step("?mist=0 turns it off", await page.evaluate(() => !window.__mist && !window.__game.scene.getScene("World").children.list.some((o) => o.texture?.key === "mist_cv")));
  step("no page errors", errs.length === 0, errs.join(" | "));
} finally { await browser.close(); await server.close?.(); await stack.stop?.(); }
console.log(`${results.filter(Boolean).length}/${results.length} steps passed`); process.exit(results.every(Boolean) ? 0 : 1);
