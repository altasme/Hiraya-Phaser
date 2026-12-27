// Real-stack check (ENG): a saved position INSIDE the Glimmer Hollow cave-route rocks (new blocked rects) is moved by the server to a standable tile when the world loads (KI-ENG-072), and the client draws the Tamer there.
// Run: npm run build:playtest && node e2e/relocation_check.mjs
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import pg from "pg";
import { startServer } from "../tools/serve.ts";
import { startStack } from "../tools/stack.ts";
const pw = createRequire(import.meta.url)("playwright"); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = []; const step = (n, ok, d = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  - " + d : ""}`); return ok; };
const region = JSON.parse(readFileSync("public/data/regions/region_ph_01.json", "utf8").replace(/\/\/.*$/gm, "")); const blocked = (x, y) => (region.blocked ?? []).some(([rx, ry, rw, rh]) => x >= rx && x < rx + rw && y >= ry && y < ry + rh);
const stack = await startStack({ guestRegistration: true, demoTaming: true, env: "demo" }); const PORT = 18095;
const server = await startServer({ port: PORT, dist: "dist-playtest", apiOrigin: stack.api, wsOrigin: stack.ws.replace(/^ws/, "http").replace(/\/ws$/, "") });
const sql = async (q) => { const c = new pg.Client({ connectionString: stack.dbUrl }); await c.connect(); const r = await c.query(q); await c.end(); return r.rows; };
const browser = await pw.chromium.launch({ ...(existsSync("/opt/pw-browsers/chromium") ? { executablePath: "/opt/pw-browsers/chromium" } : {}), args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = []; page.on("pageerror", (e) => errs.push(String(e).slice(0, 200)));
const base = `http://127.0.0.1:${PORT}/?guest=1&fast=1&audio=off`; const ready = async () => { for (let i = 0; i < 120; i++) { if (await page.evaluate(() => !!window.__game?.scene.getScene("World")?.sprite).catch(() => false)) return true; await sleep(500); } return false; };
try {
  await page.goto(base); step("world loads", await ready());
  const acct = (await sql(`select account_id id from tamers order by 1 limit 1`))[0].id;
  for (const [x, y] of [[48, 18], [44, 14], [53, 12]]) {
    step(`tile ${x},${y} is blocked in the client's region copy`, blocked(x, y));
    await sql(`update tamers set pos_x = ${x}, pos_y = ${y} where account_id = '${acct}'`); await page.goto(base); await ready(); await sleep(2500);
    const p = (await sql(`select pos_x x, pos_y y from tamers where account_id = '${acct}'`))[0], c = await page.evaluate(() => window.__hiraya.tamer());
    step(`saved ${x},${y} -> relocated to a standable tile`, !blocked(p.x, p.y) && (p.x !== x || p.y !== y), `now ${p.x},${p.y}`);
    step("client draws the Tamer on the relocated tile", Math.round(c.x) === p.x && Math.round(c.y) === p.y, `${c.x.toFixed(1)},${c.y.toFixed(1)}`);
  }
  step("no page errors", errs.length === 0, errs.join(" | "));
} finally { await browser.close(); await server.close?.(); await stack.stop?.(); }
console.log(`${results.filter(Boolean).length}/${results.length} steps passed`); process.exit(results.every(Boolean) ? 0 : 1);
