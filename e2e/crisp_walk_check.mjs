// Crisp walk check (ENG, ?tamer=test): 2.0 tiles/s, movement starts on press, stops at the next tile centre on release, a tap is one tile, legs idle the frame the body stops; keyboard AND touch d-pad (release, slide off, touch cancel). Run: npm run build:playtest && node e2e/onetile_check.mjs
import { existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import pg from "pg";
import { startServer } from "../tools/serve.ts";
import { startStack } from "../tools/stack.ts";
const pw = createRequire(import.meta.url)("playwright"); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const outIdx = process.argv.indexOf("--out"); const OUT = outIdx > 0 ? process.argv[outIdx + 1] : "e2e/out_walk"; mkdirSync(OUT, { recursive: true });
const results = []; const step = (n, ok, d = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  - " + d : ""}`); return ok; };
const until = async (p, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await p()) return true; } catch { /* busy */ } await sleep(150); } return false; };
const stack = await startStack({ guestRegistration: true, demoTaming: true, env: "demo" }); const PORT = 18099;
const server = await startServer({ port: PORT, dist: "dist-playtest", apiOrigin: stack.api, wsOrigin: stack.ws.replace(/^ws/, "http").replace(/\/ws$/, "") });
const sql = async (q) => { const c = new pg.Client({ connectionString: stack.dbUrl }); await c.connect(); const r = await c.query(q); await c.end(); return r.rows; };
const chromePath = existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined;
const browser = await pw.chromium.launch({ ...(chromePath ? { executablePath: chromePath } : {}), args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ hasTouch: true, viewport: { width: 1280, height: 720 }, recordVideo: { dir: OUT, size: { width: 1280, height: 720 } } }); const page = await ctx.newPage(); const errs = []; const frames = [];
page.on("pageerror", (e) => errs.push(String(e).slice(0, 160))); page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 160)); });
page.on("websocket", (ws) => ws.on("framereceived", (f) => { try { frames.push(JSON.parse(String(f.payload))); } catch { /* */ } }));
const LAT = Number(process.env.LATENCY_MS ?? 0);
await page.addInitScript((lat) => { if (!lat) return; const Orig = window.WebSocket; const D = lat / 2; window.WebSocket = class extends Orig { constructor(u, p) { super(u, p); const send = super.send.bind(this); this.send = (d) => { setTimeout(() => send(d), D); }; const al = this.addEventListener.bind(this); this.addEventListener = (t, h, o) => t === "message" ? al(t, (e) => setTimeout(() => h.call(this, e), D), o) : al(t, h, o); let om = null; Object.defineProperty(this, "onmessage", { get: () => om, set: (h) => { om = h; al("message", (e) => setTimeout(() => om && om.call(this, e), D)); } }); } }; }, LAT);
const goTo = async (x, y) => { const acct = (await sql(`select account_id id from tamers order by 1 limit 1`))[0].id; await sql(`update tamers set pos_x = ${x}, pos_y = ${y} where account_id = '${acct}'`); const f = frames.length; await page.evaluate(() => window.__hiraya.services.rt.worldResume("w")); await until(() => frames.slice(f).some((m) => m.type === "world_state"), 20000); await sleep(1500); };


const sample = () => page.evaluate(() => { const sc = window.__game.scene.getScene("World"); window.__s = []; const t0 = performance.now(); const f = () => { const t = sc.tamer; window.__s.push([performance.now() - t0, t.rx, t.ry, sc.sprite.frame.name ?? sc.sprite.frame.index ?? 0, performance.timeOrigin + performance.now()]); if (window.__sOn) requestAnimationFrame(f); }; window.__sOn = true; requestAnimationFrame(f); window.__t0 = t0; window.__ev = {}; for (const n of ["keydown", "keyup"]) window.addEventListener(n, (e) => { window.__ev[n] = performance.now() - t0; }, true); });
const stopSample = () => page.evaluate(() => { window.__sOn = false; return { s: window.__s, ev: window.__ev }; });
const tile = () => page.evaluate(() => { const t = window.__game.scene.getScene("World").tamer; return [t.cx, t.cy]; });
const pos = () => page.evaluate(() => { const t = window.__game.scene.getScene("World").tamer; return [t.rx, t.ry]; });
const idleFrame = (name) => { const n = Number(name); return n % 16 < 6; };
const analyse = (r, label) => { const { s, ev } = r; const down = ev.keydown ?? ev.touch, up = ev.keyup ?? ev.touchend; const base = s[0]; let start = null, stop = null, legsIdleAt = null;
  for (let i = 1; i < s.length; i++) { const moved = Math.hypot(s[i][1] - s[i - 1][1], s[i][2] - s[i - 1][2]) > 1e-9; if (start === null && down !== undefined && s[i][0] >= down && moved) start = s[i][0] - down; if (up !== undefined && s[i][0] >= up && !moved && stop === null && start !== null) { stop = s[i][0] - up; legsIdleAt = idleFrame(s[i][3]) ? 0 : null; if (legsIdleAt === null) { for (let j = i; j < s.length; j++) if (idleFrame(s[j][3])) { legsIdleAt = s[j][0] - s[i][0]; break; } } } }
  console.log(`   ${label}: press->start ${start === null ? "n/a" : start.toFixed(0) + " ms"}, release->stop ${stop === null ? "n/a" : stop.toFixed(0) + " ms"}, legs idle ${legsIdleAt === null ? "n/a" : legsIdleAt.toFixed(0) + " ms after the body stopped"}`); return { start, stop, legsIdleAt }; };
const tap = async (k, ms) => { await page.keyboard.down(k); await sleep(ms); await page.keyboard.up(k); await sleep(1100); };
try {
  await page.goto(`http://127.0.0.1:${PORT}/?guest=1&fast=1&tamer=test`);
  step("guest enters the world", await until(() => frames.some((m) => m.type === "world_state"), 90000)); await sleep(2500);
  const used = await page.evaluate(() => performance.getEntriesByType("resource").map((r) => r.name).filter((n) => /tamer_sheet/.test(n)).map((n) => n.split("/").pop()));
  step("?tamer=test uses the default sheet (no separate test sheet)", used.length >= 1 && used.every((n) => n === "world_ph__tamer_sheet_redraw.png"), JSON.stringify(used));
  await goTo(40, 55);
  for (const ms of [60, 120, 200, 300, 400]) { const a = await tile(); await tap("d", ms); const b = await tile(); step(`a ${ms} ms tap (D) moves exactly one tile`, b[0] - a[0] === 1 && b[1] === a[1], `${a} -> ${b}`); }
  { const a = await tile(); await tap("a", 80); const b = await tile(); step("a tap (A) moves exactly one tile left", a[0] - b[0] === 1 && b[1] === a[1], `${a} -> ${b}`); }
  // keyboard timings
  await sample(); await sleep(300); await page.keyboard.down("d"); await sleep(1300); await page.keyboard.up("d"); await sleep(1000); const kb = analyse(await stopSample(), "keyboard D hold 1.3 s");
  step("keyboard: movement starts within 120 ms of the press", kb.start !== null && kb.start <= 120, `${kb.start?.toFixed(0)} ms`);
  step("keyboard: after release the body stops within one tile time (<= 560 ms: one tile at 2.0 tiles/s is 500 ms plus a frame) and the legs are idle within one frame", kb.stop !== null && kb.stop <= 560 && kb.legsIdleAt !== null && kb.legsIdleAt <= 40, `stop ${kb.stop?.toFixed(0)} ms, legs ${kb.legsIdleAt?.toFixed(0)} ms`);
  { const a = await tile(); await page.keyboard.down("d"); await sleep(1700); await page.keyboard.up("d"); await sleep(1100); const b = await tile(); step("holding D for 1.7 s walks about 3 to 4 tiles at 2.0 tiles/s and stops on a tile", b[0] - a[0] >= 3 && b[0] - a[0] <= 4 && b[1] === a[1], `${a} -> ${b}`); }
  await goTo(40, 55);
  // touch d-pad
  const where = (name) => page.evaluate((name) => { const g = window.__game; const find = (list) => { for (const o of list) { if (o.name === name && o.active && o.visible) return o; if (o.list) { const r = find(o.list); if (r) return r; } } return null; }; for (const sc of g.scene.getScenes(true)) { const o = find(sc.children.list); if (!o) continue; let root = o; while (root.parentContainer) root = root.parentContainer; const sf = root.scrollFactorX ?? 1; const m = o.getWorldTransformMatrix(); const cam = sc.cameras.main; const p = cam.matrix.transformPoint(m.tx - cam.scrollX * sf, m.ty - cam.scrollY * (root.scrollFactorY ?? 1)); const cv = document.querySelector("canvas").getBoundingClientRect(); const k = cv.width / g.scale.gameSize.width; return { x: cv.left + p.x * k, y: cv.top + p.y * k, w: 64 * k }; } return null; }, name);
  const cdp = await ctx.newCDPSession(page); const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" || type === "touchCancel" ? [] : [{ x, y, id: 1 }] });
  const pad = await where("pad-right"); step("the touch d-pad is shown", pad !== null, JSON.stringify(pad));
  if (pad) {
    await sample(); await page.evaluate(() => { for (const [n, k] of [["touchstart", "touch"], ["touchend", "touchend"]]) window.addEventListener(n, () => { window.__ev[k] = performance.now() - window.__t0; }, true); });
    await sleep(300); const a0 = await tile(); await touch("touchStart", pad.x, pad.y); await sleep(1300); await touch("touchEnd"); await sleep(1100); const a1 = await tile();
    const tr = await stopSample(); step("touch: a press-and-hold walks and the release stops on a tile", a1[0] - a0[0] >= 2 && a1[0] - a0[0] <= 4 && a1[1] === a0[1], `${a0} -> ${a1}`);
    // timing from the sample stream relative to the press (page-side performance.now at the sample start is s[0][0]=0)
    await goTo(40, 55); await sleep(500);
    const b0 = await tile(); await touch("touchStart", pad.x, pad.y); await sleep(1300); await touch("touchMove", pad.x + pad.w * 1.6, pad.y); await sleep(1100); const b1 = await tile();
    step("touch: sliding the finger off the button stops the walk at the next tile", b1[0] - b0[0] >= 2 && b1[0] - b0[0] <= 4, `${b0} -> ${b1}`);
    await touch("touchEnd"); await sleep(400);
    const c0 = await tile(); await touch("touchStart", pad.x, pad.y); await sleep(1300); await touch("touchCancel"); await sleep(1100); const c1 = await tile();
    step("touch: a cancelled touch stops the walk at the next tile", c1[0] - c0[0] >= 2 && c1[0] - c0[0] <= 4, `${c0} -> ${c1}`);
    await sleep(1500); const c2 = await tile(); step("touch: it stays stopped (no stuck walking)", c2[0] === c1[0] && c2[1] === c1[1], `${c1} -> ${c2}`);
    const d0 = await tile(); await touch("touchStart", pad.x, pad.y); await sleep(40); await touch("touchEnd"); await sleep(1100); const d1 = await tile(); step("touch: a very short tap moves exactly one tile", d1[0] - d0[0] === 1, `${d0} -> ${d1}`);
    // blur/hidden while holding
    const e0 = await tile(); await touch("touchStart", pad.x, pad.y); await sleep(500); await page.evaluate(() => window.__game.events.emit("blur")); await sleep(1500); const e1 = await tile(); await touch("touchEnd"); await sleep(300);
    step("losing focus while a finger is down stops the walk", e1[0] - e0[0] <= 2 && (await (async () => { await sleep(700); const e2 = await tile(); return e2[0] === e1[0]; })()), `${e0} -> ${e1}`);
    const tm = analyse(tr, "touch d-pad hold 1.3 s"); step("touch: movement starts within 120 ms of the press and stops within one tile time of the release, legs idle within one frame", tm.start !== null && tm.start <= 120 && tm.stop !== null && tm.stop <= 560 && tm.legsIdleAt !== null && tm.legsIdleAt <= 40, `start ${tm.start?.toFixed(0)}, stop ${tm.stop?.toFixed(0)}, legs ${tm.legsIdleAt?.toFixed(0)} ms`);
  }
  const real = errs.filter((e) => !/Ignored attempt to cancel a touchcancel/.test(e));   // a browser notice caused by the test injecting a non-cancelable touchcancel
  step("no page errors", real.length === 0, real.slice(0, 2).join(" | "));
} finally { await browser.close(); server.close(); await stack.stop(); }
const ok = results.every(Boolean); console.log(ok ? `ALL ${results.length} PASS` : "SOME FAILED"); process.exit(ok ? 0 : 1);
