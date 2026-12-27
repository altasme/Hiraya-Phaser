// Run button (touch) check: phone viewport, d-pad held through the test hook, Run held with a real pointer. Walk 2.0 -> hold Run 3.6 -> release back to 2.0. No console errors.
import { existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import pg from "pg";
import { startServer } from "../tools/serve.ts";
import { startStack } from "../tools/stack.ts";
const pw = createRequire(import.meta.url)("playwright"); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const OUT = "e2e/out_run"; mkdirSync(OUT, { recursive: true });
const results = []; const step = (n, ok, d = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  - " + d : ""}`); };
const until = async (p, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await p()) return true; } catch { /* busy */ } await sleep(150); } return false; };
const stack = await startStack({ guestRegistration: true, demoTaming: true, env: "demo" }); const PORT = 18097;
const server = await startServer({ port: PORT, dist: "dist-playtest", apiOrigin: stack.api, wsOrigin: stack.ws.replace(/^ws/, "http").replace(/\/ws$/, "") });
const sql = async (q) => { const c = new pg.Client({ connectionString: stack.dbUrl }); await c.connect(); const r = await c.query(q); await c.end(); return r.rows; };
const browser = await pw.chromium.launch({ executablePath: existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined, args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true })).newPage(); const errs = []; const frames = [];
page.on("pageerror", (e) => errs.push(String(e).slice(0, 160))); page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 160)); });
page.on("websocket", (ws) => ws.on("framereceived", (f) => { try { frames.push(JSON.parse(String(f.payload))); } catch { /* */ } }));
try {
  await page.goto(`http://127.0.0.1:${PORT}/?guest=1&fast=1&audio=off`); await until(() => frames.some((m) => m.type === "world_state"), 90000); await sleep(1500);
  const acct = (await sql(`select account_id id from tamers order by 1 limit 1`))[0].id;
  await sql(`update tamers set pos_x = 37, pos_y = 55 where account_id = '${acct}'`); await page.reload(); const from = frames.length;
  await until(() => frames.slice(from).some((m) => m.type === "world_state"), 60000); await sleep(2500);
  const rb = await page.evaluate(() => { const sc = window.__game.scene.getScene("World"); const r = sc.hud.getByName("run"); const m = r.getWorldTransformMatrix(); const cam = sc.cameras.main; return { x: m.tx, y: m.ty, vis: r.visible, z: cam.zoom, hx: sc.hudRoot.x, hy: sc.hudRoot.y, hs: sc.hudRoot.scaleX }; });
  step("Run button exists and is visible on a phone viewport", rb.vis, JSON.stringify(rb));
  // the world matrix includes the HUD root's 1/zoom; the camera zoom (about the screen centre) then gives the real screen position
  const vw = 844, vh = 390, bx = (rb.x - vw / 2) * rb.z + vw / 2, by = (rb.y - vh / 2) * rb.z + vh / 2; await page.screenshot({ path: `${OUT}/run_btn.png` });
  await page.evaluate(() => { window.__t = []; const sc = window.__game.scene.getScene("World"); const tk = () => { window.__t.push([performance.now(), sc.tamer.rx]); requestAnimationFrame(tk); }; tk(); });
  const mark = () => page.evaluate(() => performance.now());
  await page.evaluate(() => window.__hiraya.hold("right")); await sleep(1200); const a0 = await mark(); await sleep(2000); const a1 = await mark();
  await page.mouse.move(bx, by); await page.mouse.down(); await sleep(1000); const b0 = await mark(); await sleep(2500); const b1 = await mark(); await page.mouse.up(); await sleep(800); const c0 = await mark(); await sleep(2000); const c1 = await mark();
  await page.evaluate(() => window.__hiraya.hold("")); await sleep(800);
  const T = await page.evaluate(() => window.__t); const spd = (t0, t1) => { const w = T.filter((s) => s[0] >= t0 && s[0] <= t1); return (w[w.length - 1][1] - w[0][1]) / ((w[w.length - 1][0] - w[0][0]) / 1000); };
  const w1 = spd(a0, a1), r1 = spd(b0, b1), w2 = spd(c0, c1);
  step(`d-pad alone walks at 2.0 tiles/s (measured ${w1.toFixed(2)})`, Math.abs(w1 - 2) / 2 < 0.12);
  step(`d-pad + Run held runs at 3.6 tiles/s (measured ${r1.toFixed(2)})`, Math.abs(r1 - 3.6) / 3.6 < 0.12);
  step(`after releasing Run it is back to 2.0 tiles/s (measured ${w2.toFixed(2)})`, Math.abs(w2 - 2) / 2 < 0.12);
  step("no console or page errors", errs.length === 0, errs.slice(0, 2).join(" | "));
} catch (e) { step("run button check aborted", false, String(e).slice(0, 300)); }
await browser.close(); server.close(); await stack.stop(); const bad = results.filter((x) => !x).length; console.log(`${results.length - bad}/${results.length} steps passed`); process.exit(bad ? 1 : 0);
