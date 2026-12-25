// Recording of the real integrated playtest build (ENG): town walk, forest encounter, transition, battle, river, Glimmer Hollow. Run: npm run build:playtest && node e2e/record_demo.mjs [--out dir]; writes video.webm and numbered screenshots
import { existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import pg from "pg";
import { startServer } from "../tools/serve.ts";
import { startStack } from "../tools/stack.ts";
const pw = createRequire(import.meta.url)("playwright"); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const outIdx = process.argv.indexOf("--out"); const OUT = outIdx > 0 ? process.argv[outIdx + 1] : "e2e/out_demo"; mkdirSync(OUT, { recursive: true });
const results = []; const step = (n, ok, d = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  - " + d : ""}`); return ok; };
const until = async (p, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await p()) return true; } catch { /* busy */ } await sleep(150); } return false; };
const stack = await startStack({ guestRegistration: true, demoTaming: true, env: "demo" }); const PORT = 18098;
const server = await startServer({ port: PORT, dist: "dist-playtest", apiOrigin: stack.api, wsOrigin: stack.ws.replace(/^ws/, "http").replace(/\/ws$/, "") });
const sql = async (q) => { const c = new pg.Client({ connectionString: stack.dbUrl }); await c.connect(); const r = await c.query(q); await c.end(); return r.rows; };
const chromePath = existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined;
const browser = await pw.chromium.launch({ ...(chromePath ? { executablePath: chromePath } : {}), args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: OUT, size: { width: 1280, height: 720 } } }); const page = await ctx.newPage(); const errs = []; const frames = [];
page.on("pageerror", (e) => errs.push(String(e).slice(0, 160))); page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 160)); });
page.on("websocket", (ws) => ws.on("framereceived", (f) => { try { frames.push(JSON.parse(String(f.payload))); } catch { /* */ } }));
const whereOn = (pg, name) => pg.evaluate((name) => { const g = window.__game; if (!g) return null; const find = (l) => { for (const o of l) { if (o.name === name && o.active && o.visible) return o; if (o.list) { const r = find(o.list); if (r) return r; } } return null; };
  for (const sc of g.scene.getScenes(true)) { const o = find(sc.children.list); if (!o) continue; let root = o; while (root.parentContainer) root = root.parentContainer; const sf = root.scrollFactorX ?? 1; const m = o.getWorldTransformMatrix(); const cam = sc.cameras.main; const q = cam.matrix.transformPoint(m.tx - cam.scrollX * sf, m.ty - cam.scrollY * (root.scrollFactorY ?? 1)); return { x: q.x, y: q.y }; } return null; }, name);
const has = async (n) => (await whereOn(page, n)) !== null;
let shotN = 0; const shot = async (n) => page.screenshot({ path: `${OUT}/${String(++shotN).padStart(2, "0")}_${n}.png` });
const goTo = async (x, y) => { const acct = (await sql(`select account_id id from tamers order by 1 limit 1`))[0].id; await sql(`update tamers set pos_x = ${x}, pos_y = ${y} where account_id = '${acct}'`); const f = frames.length; await page.evaluate(() => window.__hiraya.services.rt.worldResume("w")); await until(() => frames.slice(f).some((m) => m.type === "world_state"), 20000); await sleep(1800); };
const hold = async (k, ms) => { await page.keyboard.down(k); await sleep(ms); await page.keyboard.up(k); };
try {
  await page.goto(`http://127.0.0.1:${PORT}/?guest=1&fast=1`);
  step("guest enters the world (playtest build)", await until(() => frames.some((m) => m.type === "world_state"), 90000)); await sleep(2500);
  await shot("town_spawn"); await hold("ArrowUp", 3000); await shot("town_walk_north"); await hold("ArrowLeft", 2500); await shot("town_walk_west"); await hold("ArrowRight", 2500);
  await sql(`update beasts set level = 8, hp = 200 where account_id = (select account_id from tamers order by 1 limit 1)`); await goTo(12, 30); await shot("forest"); const e0 = frames.length; let dir = "ArrowDown";
  for (let i = 0; i < 200 && !frames.slice(e0).some((m) => m.type === "encounter_start"); i++) { await hold(dir, 300); dir = dir === "ArrowDown" ? "ArrowUp" : "ArrowDown"; await sleep(30); }
  step("forest walk triggers an encounter", frames.slice(e0).some((m) => m.type === "encounter_start")); await sleep(120); await shot("transition_1"); await sleep(250); await shot("transition_2");
  step("battle opens without a formation screen", await until(() => page.evaluate(() => window.__game.scene.isActive("Battle")), 8000) && !(await has("fight")));
  await until(() => has("action-basic") || has("action-defend"), 15000); await sleep(800); await shot("battle");
  const click = async (n) => { const p = await whereOn(page, n); if (p && p !== true) await page.mouse.click(p.x, p.y); return !!p; };
  for (let i = 0; i < 120 && !(await has("continue")); i++) { if (await has("action-basic")) await click("action-basic"); await sleep(900); }
  await shot("battle_result"); await click("continue"); await sleep(1500);
  await goTo(70, 30); await shot("river"); await hold("ArrowRight", 2000); await shot("river_walk");
  await goTo(48, 8); await shot("glimmer_hollow"); await hold("ArrowDown", 1200); await shot("hollow_walk");
  step("no console or page errors", errs.length === 0, errs.slice(0, 2).join(" | "));
} catch (e) { step("recording aborted", false, String(e).slice(0, 300)); }
await ctx.close(); await browser.close(); server.close(); await stack.stop(); const bad = results.filter((x) => !x).length; console.log(`${results.length - bad}/${results.length} steps passed`); process.exit(bad ? 1 : 0);
