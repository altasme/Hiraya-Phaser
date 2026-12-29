// Real-browser check of the walkable Tamer Center room (?tcroom=1, client-only): enter from the town door, walls, reception opens the recovery screen, decor, leave by the door, server position untouched; the plain link keeps the old Enter screen. Run: npm run build:playtest && node e2e/tc_room_check.mjs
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
const KEY = { "1,0": "ArrowRight", "-1,0": "ArrowLeft", "0,1": "ArrowDown", "0,-1": "ArrowUp" };
const goTo = async (tx, ty) => {   // shortest walkable path on DES' grid, walked by real key taps
  const s0 = await st(); const sx = s0.cx - s0.ox, sy = s0.cy; const prev = new Map([[`${sx},${sy}`, null]]), q = [[sx, sy]];
  while (q.length) { const [x, y] = q.shift(); if (x === tx && y === ty) break; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = `${nx},${ny}`; if (!prev.has(k) && tcWalkable(nx, ny) && !tcIsDoor(nx, ny)) { prev.set(k, [x, y]); q.push([nx, ny]); } } }
  const path = []; let c = [tx, ty]; while (c && prev.has(`${c[0]},${c[1]}`)) { path.unshift(c); c = prev.get(`${c[0]},${c[1]}`); }
  for (let i = 1; i < path.length; i++) await press(KEY[`${path[i][0] - path[i - 1][0]},${path[i][1] - path[i - 1][1]}`]);
  const s1 = await st(); return s1.cx - s1.ox === tx && s1.cy === ty;
};
try {
  await page.goto(`http://127.0.0.1:${PORT}/?guest=1&fast=1`);
  step("guest enters the world", await until(() => frames.some((m) => m.type === "world_state"), 90000)); await sleep(1500);
  const acct = (await sql(`select account_id id from tamers order by created_at desc limit 1`))[0].id;
  await sql(`update tamers set pos_x = 45, pos_y = 52 where account_id = '${acct}'`); await page.reload();
  const from = frames.length; await until(() => frames.slice(from).some((m) => m.type === "world_state"), 60000); await sleep(2500);
  const pos0 = (await sql(`select pos_x x, pos_y y from tamers where account_id = '${acct}'`))[0];
  step("the Enter button is offered next to the Tamer Center door", await until(() => whereOn(page, "tamer-center"), 15000));
  await page.keyboard.press("e");
  step("pressing E at the door opens the painted room (no recovery screen)", await until(async () => { const s = await st(); return s.room && s.busy === false; }, 20000) && !(await st()).panel);
  const s0 = await st(); step("the Tamer stands at the room entrance (17,17) and the camera is clamped to the room", s0.cx - s0.ox === 17 && s0.cy === 17 && s0.bx === s0.ox * 64, JSON.stringify(s0)); await sleep(500);
  await page.screenshot({ path: `${OUT}/01_room_entrance.png` });
  for (let i = 0; i < 20; i++) await press("ArrowLeft"); const sl = await st();
  step("walking left stops at a solid tile (not through the wall)", sl.cx - sl.ox >= 1 && sl.cx - sl.ox < 17 && tcWalkable(sl.cx - sl.ox, sl.cy) && !tcWalkable(sl.cx - sl.ox - 1, sl.cy), JSON.stringify(sl));
  step("the Tamer walks to the counter (18,10), the tile in front of reception", await goTo(18, 10));
  for (let i = 0; i < 3; i++) await press("ArrowUp"); const sw = await st(); step("the straight reception counter (row 9) is solid: cannot walk through it, but the Tamer stands right at it", sw.cy === 10);
  { const sz = await sc(() => { const s = window.__hiraya.scene; return { sx: s.sprite.scaleX, tex: s.sprite.texture.key, h: s.sprite.displayHeight }; }); step("the Tamer is drawn 1.35x larger in the room (2x sheet at 0.675, or the 1x sheet at 1.35)", (Math.abs(sz.sx - 0.675) < 0.01 && /^tamer2_/.test(sz.tex)) || Math.abs(sz.sx - 1.35) < 0.01, JSON.stringify(sz)); }
  step("a Recover button appears at reception", !!(await whereOn(page, "tc-point-reception"))); await page.screenshot({ path: `${OUT}/02_reception.png` });
  await page.keyboard.press("e");
  step("E at reception opens the existing recovery screen (Tamer Center)", await until(async () => (await st()).panel, 8000)); await sleep(1500); await page.screenshot({ path: `${OUT}/03_recovery_screen.png` });
  await sc(() => { const s = window.__hiraya.scene; s.scene.stop("UI"); s.panelOpen = false; }); await sleep(500);
  step("the healing fountain stand tile (26,9) is reachable and offers Recover", (await goTo(26, 9)) && !!(await whereOn(page, "tc-point-healing_fountain"))); await page.screenshot({ path: `${OUT}/04_fountain.png` });
  const atCase = await goTo(6, 16); await page.keyboard.press("e"); await sleep(700); await page.screenshot({ path: `${OUT}/04b_crystal_case.png` });
  step("a decor point (crystal case) is reachable and says a line, no recovery screen", atCase && !(await st()).panel);
  await goTo(13, 16); await sleep(400); await page.screenshot({ path: `${OUT}/04c_beside_plant.png` });
  { const atTerm = await goTo(8, 9); step("the computer (kiosk) is reachable and offers 'Use computer'", atTerm && !!(await whereOn(page, "tc-point-terminal")));
    await page.keyboard.press("e"); step("E at the computer opens the Beastiary", await until(async () => (await st()).panel && (await sc(() => window.__hiraya.scene.scene.get("UI").screenName)) === "collection", 8000)); await sleep(1200); await page.screenshot({ path: `${OUT}/04d_computer_beastiary.png` });
    step("closing the Beastiary from the computer returns to the menu (Formation is one tap away)", await (async () => { await sc(() => { const u = window.__hiraya.scene.scene.get("UI"); u.back(); }); return until(async () => (await sc(() => window.__hiraya.scene.scene.get("UI").screenName)) === "hub", 5000); })());
    await sc(() => { const s = window.__hiraya.scene; s.scene.stop("UI"); s.panelOpen = false; }); await sleep(500); }
  await goTo(17, 17); const maxCy = []; const poll = setInterval(() => { st().then((s) => { if (s.room) maxCy.push(s.cy); }).catch(() => {}); }, 40); await press("ArrowDown");
  step("pressing down on the threshold (17,17) leaves the room back to the town", await until(async () => !(await st()).room, 8000)); clearInterval(poll);
  step("the Tamer never steps onto the door row (no drawing over the lintel and doors)", Math.max(...maxCy) <= 17, JSON.stringify([...new Set(maxCy)]));
  step("outside again the Tamer is drawn at normal size", (await sc(() => window.__hiraya.scene.sprite.scaleX)) === 1);
  const t2 = await sc(() => { const s = window.__hiraya.scene, c = window.__hiraya.ctl; return { tx: s.tamer.cx, ty: s.tamer.cy, sx: c.x, sy: c.y, nb: s.cameras.main.getBounds().x }; });
  step("outside again: the Tamer is on the town door tile the server has, camera bounds are the town's", t2.tx === t2.sx && t2.ty === t2.sy && t2.nb === 0, JSON.stringify(t2)); await sleep(500); await page.screenshot({ path: `${OUT}/05_back_in_town.png` });
  const pos1 = (await sql(`select pos_x x, pos_y y from tamers where account_id = '${acct}'`))[0];
  step("the server position did not change while in the room", pos1.x === pos0.x && pos1.y === pos0.y, JSON.stringify([pos0, pos1]));
  step("no console or page errors", errs.length === 0, JSON.stringify(errs.slice(0, 3)));
  { // phone size 844x390 with touch: the on-screen pad works inside the room and nothing overlaps
    const ph = await (await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true })).newPage(); const ff = [];
    ph.on("websocket", (ws) => ws.on("framereceived", (f) => { try { ff.push(JSON.parse(String(f.payload))); } catch { /* */ } }));
    await ph.goto(`http://127.0.0.1:${PORT}/?guest=1&fast=1`); await until(() => ff.some((m) => m.type === "world_state"), 90000); await sleep(1500);
    const a3 = (await sql(`select account_id id from tamers order by created_at desc limit 1`))[0].id; await sql(`update tamers set pos_x = 45, pos_y = 52 where account_id = '${a3}'`); await ph.reload();
    await until(() => ph.evaluate(() => !!window.__hiraya?.scene?.tamer), 60000); await sleep(2500);
    await ph.evaluate(() => window.__hiraya.scene.interactFirst()); await until(() => ph.evaluate(() => { const r = window.__hiraya.scene.room; return !!r && r.busy === false; }), 20000); await sleep(600);
    const before = await ph.evaluate(() => { const s = window.__hiraya.scene; return { x: s.tamer.cx, y: s.tamer.cy }; });
    await ph.evaluate(() => window.__hiraya.hold("up")); await sleep(1300); await ph.evaluate(() => window.__hiraya.hold("")); await sleep(500);
    const after = await ph.evaluate(() => { const s = window.__hiraya.scene; return { x: s.tamer.cx, y: s.tamer.cy }; });
    step("phone 844x390: holding the pad's up direction walks the Tamer inside the room", after.y < before.y, JSON.stringify([before, after]));
    await ph.screenshot({ path: `${OUT}/06_phone_844x390.png` });
  }
  const pb = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const fb = [];
  pb.on("websocket", (ws) => ws.on("framereceived", (f) => { try { fb.push(JSON.parse(String(f.payload))); } catch { /* */ } }));
  await pb.goto(`http://127.0.0.1:${PORT}/?guest=1&fast=1&tcroom=0`); await until(() => fb.some((m) => m.type === "world_state"), 90000); await sleep(1500);
  const acct2 = (await sql(`select account_id id from tamers order by created_at desc limit 1`))[0].id; await sql(`update tamers set pos_x = 45, pos_y = 52 where account_id = '${acct2}'`); await pb.reload(); await until(() => pb.evaluate(() => !!window.__hiraya?.scene?.tamer), 60000); await sleep(2500);
  await pb.keyboard.press("e"); await sleep(1500);
  const plain = await pb.evaluate(() => ({ room: !!window.__hiraya.scene.room, panel: window.__hiraya.scene.panelOpen }));
  step("rollback link (?tcroom=0): E at the door opens the old recovery screen, no room", !plain.room && plain.panel, JSON.stringify(plain));
} catch (e) { step("tc room check aborted", false, String(e).slice(0, 300)); await page.screenshot({ path: `${OUT}/zz_fail.png` }).catch(() => {}); }
await browser.close(); server.close(); await stack.stop(); const bad = results.filter((x) => !x).length; console.log(`${results.length - bad}/${results.length} steps passed`); process.exit(bad ? 1 : 0);
