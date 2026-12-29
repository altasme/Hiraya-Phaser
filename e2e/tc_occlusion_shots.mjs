// Screenshots of the Tamer BEHIND and IN FRONT of every object in the Tamer Center room (occluder check). Run: node e2e/tc_occlusion_shots.mjs --out <dir>
import { existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import pg from "pg";
import { startServer } from "../tools/serve.ts";
import { startStack } from "../tools/stack.ts";
import { tcWalkable, tcIsDoor } from "../src/world/tcroom.ts";
const pw = createRequire(import.meta.url)("playwright"); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const outIdx = process.argv.indexOf("--out"); const OUT = outIdx > 0 ? process.argv[outIdx + 1] : "e2e/out_tcroom"; mkdirSync(OUT, { recursive: true });
const results = []; const step = (n, ok, d = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  - " + d : ""}`); return ok; };
const until = async (p, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await p()) return true; } catch { /* busy */ } await sleep(150); } return false; };
const stack = await startStack({ guestRegistration: true, demoTaming: true, env: "demo" }); const PORT = 18098;
const server = await startServer({ port: PORT, dist: "dist-playtest", apiOrigin: stack.api, wsOrigin: stack.ws.replace(/^ws/, "http").replace(/\/ws$/, "") });
const sql = async (q) => { const c = new pg.Client({ connectionString: stack.dbUrl }); await c.connect(); const r = await c.query(q); await c.end(); return r.rows; };
const chromePath = existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined;
const browser = await pw.chromium.launch({ ...(chromePath ? { executablePath: chromePath } : {}), args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const errs = []; const frames = [];
page.on("pageerror", (e) => errs.push(String(e).slice(0, 160))); page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 160)); });
page.on("websocket", (ws) => ws.on("framereceived", (f) => { try { frames.push(JSON.parse(String(f.payload))); } catch { /* */ } }));
const whereOn = (pg, name) => pg.evaluate((name) => { const g = window.__game; if (!g) return null; const find = (l) => { for (const o of l) { if (o.name === name && o.active && o.visible) return o; if (o.list) { const r = find(o.list); if (r) return r; } } return null; };
  for (const sc of g.scene.getScenes(true)) { const o = find(sc.children.list); if (o) return true; } return null; }, name);

const whereXY = (pg, name) => pg.evaluate((name) => {
  const g = window.__game; if (!g) return null;
  const find = (list) => { for (const o of list) { if (o.name === name && o.active && o.visible) return o; if (o.list) { const r = find(o.list); if (r) return r; } } return null; };
  for (const sc of g.scene.getScenes(true)) { const o = find(sc.children.list); if (!o) continue; const m = o.getWorldTransformMatrix(); const cam = sc.cameras.main; const p = cam.matrix.transformPoint(m.tx - cam.scrollX, m.ty - cam.scrollY); return { x: p.x, y: p.y }; }
  return null; }, name);
const sc = (fn, ...a) => page.evaluate(`(${fn.toString()})(...${JSON.stringify(a)})`);
const st = () => sc(() => { const s = window.__hiraya.scene; return { room: !!s.room, ox: s.room?.ox ?? 0, busy: s.room?.busy ?? null, cx: s.tamer.cx, cy: s.tamer.cy, panel: s.panelOpen, bx: s.cameras.main.getBounds().x }; });
const press = async (key) => { await page.keyboard.down(key); await sleep(40); await page.keyboard.up(key); const t0 = Date.now(); while (Date.now() - t0 < 3000) { await sleep(60); if (!(await sc(() => window.__hiraya.scene.tamer.isMoving))) break; } await sleep(60); };   // a tap = exactly one tile

const SPOTS = [["plant_wall_l","front",1,10],["plant_lounge","behind",4,8],["plant_lounge","behind2",5,8],["planter_lounge_r","behind",8,11],["planter_lounge_r","front",8,13],["planter_lounge_l","behind",1,11],["planter_lounge_l","front",1,13],["bookcase_l","behind",2,14],["crystal_case","behind",6,14],["crystal_case","front",6,16],["pedestal_bl","behind",12,14],["pedestal_bl","front",12,16],["planter_bl","behind",11,16],["lantern_bl","behind",13,16],["pedestal_br","behind",24,14],["pedestal_br","front",24,16],["planter_br","behind",24,16],["lantern_br","behind",22,16],["planter_bench","behind",29,10],["planter_bench","front",29,12],["notice_board","behind",30,13],["notice_board","front",30,16]];
try {
  await page.goto(`http://127.0.0.1:${PORT}/?guest=1&fast=1`);
  step("guest enters the world", await until(() => frames.some((m) => m.type === "world_state"), 90000)); await sleep(1500);
  const acct = (await sql(`select account_id id from tamers order by created_at desc limit 1`))[0].id;
  await sql(`update tamers set pos_x = 45, pos_y = 52 where account_id = '${acct}'`); await page.reload();
  const from = frames.length; await until(() => frames.slice(from).some((m) => m.type === "world_state"), 60000); await sleep(2500);
  await page.keyboard.press("e");
  step("the room opens", await until(async () => { const s = await st(); return s.room && s.busy === false; }, 20000)); await sleep(800);
  for (const [id, kind, x, y] of SPOTS) {
    step(`${id}/${kind}: tile ${x},${y} is walkable`, tcWalkable(x, y));
    await sc((x, y) => { const s = window.__hiraya.scene; s.tamer.teleport(s.room.ox + x, y); }, x, y); await sleep(900);
    const p = await sc(() => { const s = window.__hiraya.scene, c = s.cameras.main; return { x: (s.sprite.x - c.worldView.x) * c.zoom, y: (s.sprite.y - c.worldView.y) * c.zoom, z: c.zoom }; });
    const W = 300, H = 300, cx = Math.max(0, Math.min(960 - W, Math.round(p.x - W / 2))), cy = Math.max(0, Math.min(540 - H, Math.round(p.y - H * 0.62)));
    await page.screenshot({ path: `${OUT}/${id}__${kind}.png`, clip: { x: cx, y: cy, width: W, height: H } });
  }
  step("no page errors", errs.length === 0, errs.join(" | ").slice(0, 200));
} catch (e) { step("script", false, String(e).slice(0, 300)); }
await browser.close(); server.close(); await stack.stop();
console.log(results.every(Boolean) ? "ALL PASS" : "SOME FAILED"); process.exit(results.every(Boolean) ? 0 : 1);
