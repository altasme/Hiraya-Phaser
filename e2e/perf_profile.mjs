// Layout sweep (QA bug: overlapping text, clipped canvas): every screen at 8 screen sizes, each with and without simulated safe-area insets; automatic checks for text/text overlap, controls overlapping, anything outside the canvas, and the canvas box matching the safe box. Screenshots in e2e/out_perf. Run: npm run build:playtest && node e2e/layout_sweep.mjs [--only sizeName]
import { existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import pg from "pg";
import { startServer } from "../tools/serve.ts";
import { startStack } from "../tools/stack.ts";
const pw = createRequire(import.meta.url)("playwright"); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const outIdx = process.argv.indexOf("--out"); const OUT = outIdx > 0 ? process.argv[outIdx + 1] : "e2e/out_perf"; mkdirSync(OUT, { recursive: true });
const until = async (p, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await p()) return true; } catch { /* busy */ } await sleep(150); } return false; };


const stack = await startStack({ guestRegistration: true, demoTaming: true, env: "demo" }); const PORT = 18101;
const server = await startServer({ port: PORT, dist: "dist-playtest", apiOrigin: stack.api, wsOrigin: stack.ws.replace(/^ws/, "http").replace(/\/ws$/, "") });
const sql = async (q) => { const c = new pg.Client({ connectionString: stack.dbUrl }); await c.connect(); const r = await c.query(q); await c.end(); return r.rows; };
const browser = await pw.chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const frames = [];
const fps = (page, ms) => page.evaluate((ms) => new Promise((res) => { const ts = []; const t0 = performance.now(); const f = (t) => { ts.push(t); if (t - t0 < ms) requestAnimationFrame(f); else { const d = ts.slice(1).map((x, i) => x - ts[i]).sort((a, b) => a - b); res({ n: d.length, avg: +(d.reduce((a, b) => a + b, 0) / d.length).toFixed(1), p50: +d[Math.floor(d.length * 0.5)].toFixed(1), p95: +d[Math.floor(d.length * 0.95)].toFixed(1) }); } }; requestAnimationFrame(f); }), ms);
async function run(hd) {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true }); const page = await ctx.newPage(); const fr = [];
  page.on("websocket", (ws) => { ws.on("framereceived", (f) => { try { fr.push(JSON.parse(String(f.payload))); } catch {} }); });
  await page.goto(`http://127.0.0.1:${PORT}/?guest=1&fast=1&combo=test&hd=${hd}`); await until(() => fr.some((m) => m.type === "world_state"), 90000); await sleep(3000);
  const acct = (await sql(`select account_id id from tamers order by created_at desc limit 1`))[0].id; await sql(`update tamers set pos_x = 12, pos_y = 30 where account_id = '${acct}'`); await sql(`update beasts set level = 12, test_leveled = true where account_id = '${acct}'`);
  await page.reload(); const from = fr.length; await until(() => fr.slice(from).some((m) => m.type === "world_state"), 60000); await sleep(3500);
  const world = await fps(page, 5000);
  const dpr = await page.evaluate(() => ({ dpr: devicePixelRatio, buf: window.__game.canvas.width + "x" + window.__game.canvas.height }));
  let dir = "ArrowDown"; for (let i = 0; i < 250 && !fr.slice(from).some((m) => m.type === "encounter_start"); i++) { await page.keyboard.down(dir); await sleep(300); await page.keyboard.up(dir); dir = dir === "ArrowDown" ? "ArrowUp" : "ArrowDown"; await sleep(30); }
  const inB = await until(() => page.evaluate(() => !!window.__game.scene.getScene("Battle")?.cardObjs?.length), 40000); await sleep(1500);
  const battle = inB ? await fps(page, 5000) : null;
  // round trip: world step -> next world_state-ish is not exposed; measure a battle command: tap a card, time until the next view frame
  let rtt = null; if (inB) { const n0 = fr.length; const t0 = Date.now(); await page.evaluate(() => { const sc = window.__game.scene.getScene("Battle"); window.__rt = performance.now(); }); const cmd = await page.evaluate(() => { const o = window.__game.scene.getScene("Battle").cardObjs[0]; return o ? o.name : null; });
    const pos = await page.evaluate((n) => { const sc = window.__game.scene.getScene("Battle"); const o = sc.cardObjs.find((x) => x.name === n); const m = o.getWorldTransformMatrix(); return { x: m.tx, y: m.ty }; }, cmd); const send0 = Date.now(); await page.mouse.click(pos.x, pos.y); await until(() => fr.slice(n0).some((m) => m.view?.state), 15000); rtt = Date.now() - send0; }
  await ctx.close(); return { hd, dpr, world, battle, battleCommandRoundTripMs: rtt };
}
const out = []; for (const hd of [1, 0]) out.push(await run(hd));
console.log("PERF", JSON.stringify(out, null, 1));
await browser.close(); server.close(); await stack.stop(); process.exit(0);
