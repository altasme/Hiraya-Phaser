// QA bug 3: reload in the middle of a Tamer (NPC) battle; the resumed battle must still know who the opponent is, so the result screen can name them. Run: npm run build:playtest && node e2e/resume_name_check.mjs
import { createRequire } from "node:module"; import pg from "pg"; import { startStack } from "../tools/stack.ts"; import { startServer } from "../tools/serve.ts";
const pw = createRequire(import.meta.url)("playwright"); const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const results = []; const step = (n, ok, d = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  - " + d : ""}`); };
const stack = await startStack({ guestRegistration: true, demoTaming: true, env: "demo" }); const server = await startServer({ port: 18096, dist: "dist-playtest", apiOrigin: stack.api, wsOrigin: stack.ws.replace(/^ws/, "http").replace(/\/ws$/, "") });
const sql = async (q) => { const c = new pg.Client({ connectionString: stack.dbUrl }); await c.connect(); const r = await c.query(q); await c.end(); return r.rows; };
const b = await pw.chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = []; page.on("pageerror", (e) => errs.push(String(e).slice(0, 160)));
const url = "http://127.0.0.1:18096/?guest=1&fast=1&audio=off&hd=0"; const world = () => page.evaluate(() => !!window.__game?.scene.getScene("World")?.sprite).catch(() => false);
const until = async (f, ms = 60000) => { for (let t = 0; t < ms; t += 500) { if (await f().catch(() => false)) return true; await sleep(500); } return false; };
try {
  await page.goto(url); step("world loads", await until(world)); await sleep(2000);
  const npc = await page.evaluate(() => { const n = window.__hiraya.ctl.npcs.find((x) => x.id === "npc_ph_01"); return { x: n.x, y: n.y }; });
  const acct = (await sql(`select account_id id from tamers order by 1 limit 1`))[0].id; await sql(`update tamers set pos_x = ${npc.x}, pos_y = ${npc.y + 1} where account_id = '${acct}'`);
  await page.goto(url); await until(world); await sleep(2500);
  await page.evaluate(() => window.__hiraya.ctl.interactNpc("npc_ph_01"));
  step("the NPC battle is running", await until(async () => page.evaluate(() => window.__game.scene.isActive("Battle")), 60000));
  step("before the reload the opponent is known", await page.evaluate(() => window.__game.scene.getScene("World").encNpc === "npc_ph_01"));
  await sleep(1500); await page.goto(url); await until(world);
  step("after the reload the battle resumes", await until(async () => page.evaluate(() => window.__game.scene.isActive("Battle")), 90000));
  const enc = await page.evaluate(() => window.__game.scene.getScene("World").encNpc); step("the resumed battle still knows the opponent (npc_ph_01) so the result can name them", enc === "npc_ph_01", `encNpc=${enc}`);
  step("no page errors", errs.length === 0, errs.join(" | "));
} catch (e) { step("check ran", false, String(e).slice(0, 200)); } finally { await b.close(); await server.close?.(); await stack.stop?.(); }
console.log(`${results.filter(Boolean).length}/${results.length} steps passed`); process.exit(results.every(Boolean) ? 0 : 1);
