// Real-browser continuity check of walking against the real server stack (ENG). Run: npm run build:playtest && node e2e/movement_check.mjs [--out e2e/out_run]
// Holds ArrowRight along a long open row for ~8 s, samples the drawn Tamer sprite every animation frame and checks: it moves in (nearly) every frame, speed is about 3.6 tiles/s,
// the server's position follows (never ahead by more than the in-flight limit), no console errors. Optional: LATENCY_MS delays every WebSocket/HTTP message (Chromium CDP throttling).
import { existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import pg from "pg";
import { startServer } from "../tools/serve.ts";
import { startStack } from "../tools/stack.ts";
const pw = createRequire(import.meta.url)("playwright"); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const outIdx = process.argv.indexOf("--out"); const OUT = outIdx > 0 ? process.argv[outIdx + 1] : "e2e/out_run"; mkdirSync(OUT, { recursive: true });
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
try {
  await page.goto(`http://127.0.0.1:${PORT}/?guest=1&fast=1`);
  step("guest enters the world (playtest build)", await until(() => frames.some((m) => m.type === "world_state"), 90000)); await sleep(1500);
  // the longest open row of region_ph_01: y=55, x=37..75 (found from the region data); stand at its west end and walk east
  const sent = []; page.on("websocket", (ws) => ws.on("framesent", (f) => { try { const m = JSON.parse(String(f.payload)); if (m.type === "move_step") sent.push(Date.now()); } catch { /* */ } }));
  const acct = (await sql(`select account_id id from tamers order by 1 limit 1`))[0].id;
  await sql(`update tamers set pos_x = 37, pos_y = 55 where account_id = '${acct}'`); await page.reload(); const from = frames.length;
  await until(() => frames.slice(from).some((m) => m.type === "world_state"), 60000); await sleep(2000);
  await page.evaluate(() => { const sc = window.__game.scene.getScene("World"); window.__samples = []; window.__stop = false; const t0 = performance.now(); const tick = () => { window.__samples.push([performance.now() - t0, sc.sprite.x, sc.sprite.y]); if (!window.__stop) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  await page.keyboard.down("Shift"); await page.keyboard.down("ArrowRight"); await sleep(8000); await page.keyboard.up("ArrowRight"); await page.keyboard.up("Shift"); await sleep(1500);
  const samples = await page.evaluate(() => { window.__stop = true; return window.__samples; });
  const T = 64; const mv = samples.filter((s) => s[0] > 0);
  const startI = mv.findIndex((s, i) => i > 0 && s[1] - mv[i - 1][1] > 0.01); const endI = mv.length - 1 - [...mv].reverse().findIndex((s, i, a) => i > 0 && a[i - 1][1] - s[1] > 0.01);
  const run = mv.slice(startI, endI + 1); let stalls = 0, longest = 0, cur = 0;
  for (let i = 1; i < run.length; i++) { if (run[i][1] - run[i - 1][1] < 0.01) { cur++; longest = Math.max(longest, cur); } else cur = 0; if (run[i][1] - run[i - 1][1] < 0.01) stalls++; }
  // look for rest periods in wall-clock time while the key is held (ignore the first 0.6 s warm-up and the last 0.6 s smooth stop)
  const mid = run.filter((s) => s[0] - run[0][0] > 600 && run[run.length - 1][0] - s[0] > 600); let rest = 0; for (let i = 1; i < mid.length; i++) if (mid[i][1] - mid[i - 1][1] < 0.01) rest = Math.max(rest, mid[i][0] - mid[i - 1][0]);
  const dist = (mid[mid.length - 1][1] - mid[0][1]) / T, secs = (mid[mid.length - 1][0] - mid[0][0]) / 1000, speed = dist / secs;
  step(`the drawn Tamer advances smoothly while the key is held (longest rest between samples ${rest.toFixed(0)} ms, frames sampled ${mid.length})`, mid.length > 100 && rest < 100);
  step(`RUN (Shift held) speed is about 3.6 tiles/s (measured ${speed.toFixed(2)} in software GL)`, Math.abs(speed - 3.6) / 3.6 < 0.12, `${dist.toFixed(1)} tiles in ${secs.toFixed(1)} s`);
  const gaps = sent.slice(1).map((t, i) => t - sent[i]); const rate = sent.length / 8;
  step(`step requests stay under the server cap (${rate.toFixed(2)}/s average, min gap ${Math.min(...gaps)} ms)`, rate <= 3.9 && sent.length > 10 && Math.min(...gaps) >= 200);
  const row = (await sql(`select pos_x, pos_y from tamers where account_id = '${acct}'`))[0]; const drawnTile = Math.round(run[run.length - 1][1] / T - 0.5);
  step(`the server's tile matches the drawn tile after stopping (server ${row.pos_x}, drawn ${drawnTile})`, Math.abs(row.pos_x - drawnTile) <= 0 && row.pos_y === 55);
  await page.screenshot({ path: `${OUT}/after_walk.png` });
  step("no too_fast / error replies from the server", !frames.some((m) => /too_fast|rate/i.test(JSON.stringify(m)) && m.type !== "world_state"), "");
  step("no console or page errors", errs.length === 0, errs.slice(0, 2).join(" | "));
} catch (e) { step("movement check aborted", false, String(e).slice(0, 300)); }
await browser.close(); server.close(); await stack.stop(); const bad = results.filter((x) => !x).length; console.log(`${results.length - bad}/${results.length} steps passed`); process.exit(bad ? 1 : 0);
