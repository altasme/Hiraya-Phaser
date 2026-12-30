// The painted Trail Scout in the world (npc_ph_01 only): texture, Tamer scale and feet line, depth, turns to face the Tamer, dialogue portrait; screenshots at phone size. Run: node e2e/npc_scout_check.mjs --out <dir>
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
const page = await (await browser.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = []; const frames = [];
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
try {
  await page.goto(`http://127.0.0.1:${PORT}/?guest=1&fast=1`);
  step("guest enters the world", await until(() => frames.some((m) => m.type === "world_state"), 90000)); await sleep(1500);
  const acct = (await sql(`select account_id id from tamers order by created_at desc limit 1`))[0].id;
  await sql(`update tamers set pos_x = 30, pos_y = 51 where account_id = '${acct}'`); await page.reload();
  const from = frames.length; await until(() => frames.slice(from).some((m) => m.type === "world_state"), 60000); await sleep(3000);
  const info = () => sc(() => { const s = window.__hiraya.scene, g = window.__game; const tex = (k) => { const t = s.textures.exists(k) ? s.textures.get(k).getSourceImage() : null; return t ? [t.width, t.height] : null; };
    const sc0 = s.children.list.find((o) => o.texture && /^npc_scout/.test(o.texture.key) && o.type === "Image");
    const others = ["angler", "prospector", "warden"].map((n) => tex("npc_" + n));
    return { front: tex("npc_scout"), side: tex("npc_scout_side"), back: tex("npc_scout_back"), others, npc: sc0 ? { key: sc0.texture.key, flip: sc0.flipX, x: sc0.x, y: sc0.y, dh: sc0.displayHeight, depth: sc0.depth, scale: sc0.scaleX } : null, tamer: { x: s.sprite.x, y: s.sprite.y, dh: s.sprite.displayHeight, depth: s.sprite.depth, tx: s.tamer.cx, ty: s.tamer.cy } }; });
  const a = await info(); console.log(JSON.stringify(a));
  step("painted views loaded (192x288) for front, side and back; the other NPCs keep their 96x128 placeholders", JSON.stringify(a.front) === "[192,288]" && JSON.stringify(a.side) === "[192,288]" && JSON.stringify(a.back) === "[192,288]" && a.others.every((x) => JSON.stringify(x) === "[96,128]"), JSON.stringify([a.front, a.others]));
  step("the Scout is drawn at the Tamer's scale (same displayed frame height) and on the tile's feet line", !!a.npc && Math.abs(a.npc.dh - a.tamer.dh) < 0.5 && Math.abs(a.npc.y - (51.5 * 64)) < 0.5, JSON.stringify([a.npc, a.tamer.dh]));
  step("depth sorting: the Scout sorts by its feet line like the Tamer", !!a.npc && Math.abs(a.npc.depth - a.npc.y) < 0.5);
  step("the Scout faces the Tamer (Tamer 2 tiles to the right: side view mirrored)", a.npc?.key === "npc_scout_side" && a.npc.flip === true, JSON.stringify(a.npc));
  await page.screenshot({ path: `${OUT}/01_scout_world_844x390.png` });
  await sql(`update tamers set pos_x = 28, pos_y = 53 where account_id = '${acct}'`); await page.reload(); const f2 = frames.length; await until(() => frames.slice(f2).some((m) => m.type === "world_state"), 60000); await sleep(3000);
  const b = await info(); step("Tamer below the Scout: the Scout shows its front", b.npc?.key === "npc_scout", JSON.stringify(b.npc));
  await page.screenshot({ path: `${OUT}/02_scout_front.png` });
  await sql(`update tamers set pos_x = 28, pos_y = 49 where account_id = '${acct}'`); await page.reload(); const f3 = frames.length; await until(() => frames.slice(f3).some((m) => m.type === "world_state"), 60000); await sleep(3000);
  const c = await info(); step("Tamer above the Scout: the Scout shows its back", c.npc?.key === "npc_scout_back", JSON.stringify(c.npc));
  await page.screenshot({ path: `${OUT}/03_scout_back.png` });
  await sql(`update tamers set pos_x = 28, pos_y = 52 where account_id = '${acct}'`); await page.reload(); const f4 = frames.length; await until(() => frames.slice(f4).some((m) => m.type === "world_state"), 60000); await sleep(3000);
  await page.keyboard.press("e"); await sleep(1500);
  const dlg = await sc(() => !!window.__hirayaUI && window.__hirayaUI.texts().some((x) => /Battle/.test(x)));
  step("talking to the Scout opens the dialogue (Battle / Not now)", dlg);
  await page.screenshot({ path: `${OUT}/04_scout_dialogue.png` });
  step("no page errors", errs.length === 0, errs.join(" | ").slice(0, 200));
} catch (e) { step("script", false, String(e).slice(0, 300)); }
await browser.close(); server.close(); await stack.stop();
console.log(results.every(Boolean) ? "ALL PASS" : "SOME FAILED"); process.exit(results.every(Boolean) ? 0 : 1);
