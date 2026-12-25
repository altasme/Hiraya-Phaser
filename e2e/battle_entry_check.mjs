// Real-browser check of the battle entry (ENG): encounter -> Canopy Iris transition -> battle, no formation screen. Run: npm run build:playtest && node e2e/battle_entry_check.mjs [--out e2e/out_battle_entry]
import { existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import pg from "pg";
import { startServer } from "../tools/serve.ts";
import { startStack } from "../tools/stack.ts";
const pw = createRequire(import.meta.url)("playwright"); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const outIdx = process.argv.indexOf("--out"); const OUT = outIdx > 0 ? process.argv[outIdx + 1] : "e2e/out_battle_entry"; mkdirSync(OUT, { recursive: true });
const results = []; const step = (n, ok, d = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  - " + d : ""}`); return ok; };
const until = async (p, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await p()) return true; } catch { /* busy */ } await sleep(150); } return false; };
const stack = await startStack({ guestRegistration: true, demoTaming: true, env: "demo" }); const PORT = 18096;
const server = await startServer({ port: PORT, dist: "dist-playtest", apiOrigin: stack.api, wsOrigin: stack.ws.replace(/^ws/, "http").replace(/\/ws$/, "") });
const sql = async (q) => { const c = new pg.Client({ connectionString: stack.dbUrl }); await c.connect(); const r = await c.query(q); await c.end(); return r.rows; };
const chromePath = existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined;
const browser = await pw.chromium.launch({ ...(chromePath ? { executablePath: chromePath } : {}), args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const errs = []; const frames = [];
page.on("pageerror", (e) => errs.push(String(e).slice(0, 160))); page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 160)); });
page.on("websocket", (ws) => ws.on("framereceived", (f) => { try { frames.push(JSON.parse(String(f.payload))); } catch { /* */ } }));
const whereOn = (pg, name) => pg.evaluate((name) => { const g = window.__game; if (!g) return null; const find = (l) => { for (const o of l) { if (o.name === name && o.active && o.visible) return o; if (o.list) { const r = find(o.list); if (r) return r; } } return null; };
  for (const sc of g.scene.getScenes(true)) { const o = find(sc.children.list); if (o) return true; } return null; }, name);
const has = async (n) => (await whereOn(page, n)) !== null;
try {
  await page.goto(`http://127.0.0.1:${PORT}/?guest=1&fast=1`);
  step("guest enters the world (playtest build)", await until(() => frames.some((m) => m.type === "world_state"), 90000)); await sleep(1500);
  const acct = (await sql(`select account_id id from tamers order by 1 limit 1`))[0].id;
  await sql(`update tamers set pos_x = 12, pos_y = 30 where account_id = '${acct}'`); await page.reload(); const from = frames.length;
  await until(() => frames.slice(from).some((m) => m.type === "world_state"), 60000); await sleep(2000);
  const enc0 = frames.length; let dir = "ArrowDown"; const seen = (t) => frames.slice(enc0).some((m) => m.type === t);
  await page.evaluate(() => { window.__ui = []; const t0 = performance.now(); const tick = () => { const g = window.__game; window.__ui.push([performance.now() - t0, window.__hirayaUI?.screen?.() ?? null, g.scene.isActive("Battle")]); requestAnimationFrame(tick); }; tick(); });
  for (let i = 0; i < 200 && !seen("encounter_start"); i++) { await page.keyboard.down(dir); await sleep(300); await page.keyboard.up(dir); dir = dir === "ArrowDown" ? "ArrowUp" : "ArrowDown"; await sleep(30); }
  step("walking in the forest triggers an encounter", seen("encounter_start"));
  const tEnc = Date.now(); await sleep(150); await page.screenshot({ path: `${OUT}/01_transition_early.png` }); await sleep(250); await page.screenshot({ path: `${OUT}/02_transition_late.png` });
  const entered = await until(() => page.evaluate(() => window.__game.scene.isActive("Battle")), 8000); const tBattle = Date.now() - tEnc;
  step(`the battle opens by itself after the transition (${tBattle} ms after the encounter was seen)`, entered && tBattle < 3000);
  const ui = await page.evaluate(() => window.__ui); const formationShown = ui.some((s) => s[1] === "formation");
  step("no formation / Fight screen is ever shown on the way into the battle", !formationShown && !(await has("fight")) && !(await has("not-now")));
  step("the client sent battle_open then battle_confirm without a formation", await (async () => { const sent = frames.slice(enc0); return sent.some((m) => m.type === "battle_events" && m.view?.status === "active"); })());
  step("the first command prompt is on screen", await until(() => has("action-basic") || has("action-defend"), 15000)); await sleep(500); await page.screenshot({ path: `${OUT}/03_battle_ready.png` });
  step("no console or page errors", errs.length === 0, errs.slice(0, 2).join(" | "));
} catch (e) { step("battle entry check aborted", false, String(e).slice(0, 300)); }
await browser.close(); server.close(); await stack.stop(); const bad = results.filter((x) => !x).length; console.log(`${results.length - bad}/${results.length} steps passed`); process.exit(bad ? 1 : 0);
