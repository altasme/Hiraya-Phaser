// DES: battle entry with a saved formation that cannot battle (D-DES-092 / B5). Run: npm run build:playtest && node e2e/battle_entry_invalid.mjs [--out e2e/out_battle_entry_invalid_invalid]
import { existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import pg from "pg";
import { startServer } from "../tools/serve.ts";
import { startStack } from "../tools/stack.ts";
const pw = createRequire(import.meta.url)("playwright"); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const outIdx = process.argv.indexOf("--out"); const OUT = outIdx > 0 ? process.argv[outIdx + 1] : "e2e/out_battle_entry_invalid"; mkdirSync(OUT, { recursive: true });
const results = []; const step = (n, ok, d = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  - " + d : ""}`); return ok; };
const until = async (p, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await p()) return true; } catch { /* busy */ } await sleep(150); } return false; };
const stack = await startStack({ guestRegistration: true, demoTaming: true, env: "demo" }); const PORT = 18097;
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
  const bs = await sql(`select id, state, hp from beasts where account_id = '${acct}'`); console.log("beasts before:", JSON.stringify(bs));
  await sql(`update tamers set pos_x = 12, pos_y = 30 where account_id = '${acct}'`);
  await sql(`update beasts set hp = 0 where account_id = '${acct}'`);   // FIXTURE: the saved formation now holds a fainted Beast
  await page.reload(); const from = frames.length; await until(() => frames.slice(from).some((m) => m.type === "world_state"), 60000); await sleep(2000);
  const enc0 = frames.length; let dir = "ArrowDown"; const seen = (t) => frames.slice(enc0).some((m) => m.type === t);
  await page.evaluate(() => { window.__ui = []; const t0 = performance.now(); const tick = () => { const g = window.__game; window.__ui.push([performance.now() - t0, window.__hirayaUI?.screen?.() ?? null, g.scene.isActive("Battle")]); requestAnimationFrame(tick); }; tick(); });
  for (let i = 0; i < 200 && !seen("encounter_start"); i++) { await page.keyboard.down(dir); await sleep(300); await page.keyboard.up(dir); dir = dir === "ArrowDown" ? "ArrowUp" : "ArrowDown"; await sleep(30); }
  const gotEnc = seen("encounter_start"); console.log("encounter_start received:", gotEnc, "| server errors:", JSON.stringify(frames.slice(enc0).filter((m) => m.type === "error" || m.code).map((m) => m.code ?? m.message).slice(0, 5)));
  await sleep(4000); await page.screenshot({ path: `${OUT}/01_after_encounter.png` });
  const ui = await page.evaluate(() => window.__ui); const everBattle = ui.some((s) => s[2]);
  console.log("screens seen:", JSON.stringify([...new Set(ui.map((s) => s[1]))]), "| battle scene ever active:", everBattle);
  const texts = await page.evaluate(() => { const g = window.__game; const out = []; const walk = (l) => { for (const o of l) { if (typeof o.text === "string" && o.visible !== false && o.text) out.push(o.text); if (o.list) walk(o.list); } }; for (const sc of g.scene.getScenes(true)) walk(sc.children.list); return out; });
  console.log("visible texts:", JSON.stringify(texts.slice(0, 14)));
  step("no battle starts with a Beast that cannot fight", !everBattle);
  step("the player is not stuck in a transition: the world scene is active", await page.evaluate(() => window.__game.scene.isActive("World")));
  step("a plain message tells the player what to do (rest / formation)", texts.some((t) => /can.t battle|needs rest|Tamer Center|Party menu|recover/i.test(t)), JSON.stringify(texts.slice(0, 6)));
  const p0 = (await sql(`select pos_x x, pos_y y from tamers where account_id = '${acct}'`))[0];
  step("no console or page errors", errs.length === 0, errs.slice(0, 2).join(" | "));
  console.log("tamer tile:", JSON.stringify(p0));
} catch (e) { step("invalid-formation check aborted", false, String(e).slice(0, 300)); }
await browser.close(); server.close(); await stack.stop(); const bad = results.filter((x) => !x).length; console.log(`${results.length - bad}/${results.length} steps passed`); process.exit(bad ? 1 : 0);
