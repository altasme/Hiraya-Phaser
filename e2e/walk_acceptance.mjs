// Walking acceptance recording (ENG): W, A, S, D held, two keys (most recent wins), direction change, release, obstacle, latency. Run: npm run build:playtest && node e2e/walk_acceptance.mjs [--out dir] ; LATENCY_MS=300 adds that round-trip delay in the page (WebSocket both ways). Writes a video and metrics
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
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: OUT, size: { width: 1280, height: 720 } } }); const page = await ctx.newPage(); const errs = []; const frames = [];
page.on("pageerror", (e) => errs.push(String(e).slice(0, 160))); page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 160)); });
page.on("websocket", (ws) => ws.on("framereceived", (f) => { try { frames.push(JSON.parse(String(f.payload))); } catch { /* */ } }));
const LAT = Number(process.env.LATENCY_MS ?? 0);
await page.addInitScript((lat) => { if (!lat) return; const Orig = window.WebSocket; const D = lat / 2; window.WebSocket = class extends Orig { constructor(u, p) { super(u, p); const send = super.send.bind(this); this.send = (d) => { setTimeout(() => send(d), D); }; const al = this.addEventListener.bind(this); this.addEventListener = (t, h, o) => t === "message" ? al(t, (e) => setTimeout(() => h.call(this, e), D), o) : al(t, h, o); let om = null; Object.defineProperty(this, "onmessage", { get: () => om, set: (h) => { om = h; al("message", (e) => setTimeout(() => om && om.call(this, e), D)); } }); } }; }, LAT);
const goTo = async (x, y) => { const acct = (await sql(`select account_id id from tamers order by 1 limit 1`))[0].id; await sql(`update tamers set pos_x = ${x}, pos_y = ${y} where account_id = '${acct}'`); const f = frames.length; await page.evaluate(() => window.__hiraya.services.rt.worldResume("w")); await until(() => frames.slice(f).some((m) => m.type === "world_state"), 20000); await sleep(1500); };
const seg = (n) => page.evaluate((n) => { window.__seg = n; }, n);
const keys = async (list, ms) => { await page.evaluate(() => { window.__held = true; }); for (const k of list) await page.keyboard.down(k); await sleep(ms); await page.evaluate(() => { window.__held = false; }); for (const k of list.slice().reverse()) await page.keyboard.up(k); };
try {
  await page.goto(`http://127.0.0.1:${PORT}/?guest=1&fast=1`);
  step("guest enters the world", await until(() => frames.some((m) => m.type === "world_state"), 90000)); await sleep(2500);
  await page.evaluate(() => { const sc = window.__game.scene.getScene("World"); window.__samples = []; window.__seg = "idle"; const t0 = performance.now(); const tick = () => { const t = sc.tamer; window.__samples.push([performance.now() - t0, t.rx, t.ry, t.fx, t.fy, window.__seg, t.speedTilesPerS, !!window.__held]); requestAnimationFrame(tick); }; tick(); });
  await goTo(40, 55);
  await seg("D (right) held 3 s"); await keys(["d"], 3000); await sleep(600);
  await seg("A (left) held 3 s"); await keys(["a"], 3000); await sleep(600);
  await goTo(46, 67);
  await seg("W (up) held 2.2 s"); await keys(["w"], 2200); await sleep(600);
  await seg("S (down) held 2.2 s"); await keys(["s"], 2200); await sleep(600);
  await sql(`update beasts set hp = 0 where account_id = (select account_id from tamers order by 1 limit 1)`);   // nothing can fight: no encounter interrupts the cave walk
  await goTo(39, 14);
  await seg("two keys: D, then S added (S wins), S released (back to D)"); await page.evaluate(() => { window.__held = true; });
  await page.keyboard.down("d"); await sleep(1200); await page.keyboard.down("s"); await sleep(1200); await page.keyboard.up("s"); await sleep(1200); await page.keyboard.up("d"); await page.evaluate(() => { window.__held = false; }); await sleep(900);
  await seg("two keys: A, then W added (W wins), A released (W continues)"); await page.evaluate(() => { window.__held = true; });
  await page.keyboard.down("a"); await sleep(1000); await page.keyboard.down("w"); await sleep(1000); await page.keyboard.up("a"); await sleep(800); await page.keyboard.up("w"); await page.evaluate(() => { window.__held = false; }); await sleep(900);
  await goTo(40, 55);
  await seg("direction change D -> W -> A while walking"); await page.evaluate(() => { window.__held = true; }); await page.keyboard.down("d"); await sleep(900); await page.keyboard.up("d"); await page.keyboard.down("w"); await sleep(500); await page.keyboard.up("w"); await page.keyboard.down("a"); await sleep(900); await page.keyboard.up("a"); await page.evaluate(() => { window.__held = false; }); await sleep(800);
  await seg("release then idle"); await sleep(1200);
  await goTo(48, 50);
  await seg("walk into an obstacle (hold W) then slide around (hold D)"); await keys(["w"], 2500); await keys(["d"], 1500); await sleep(500);
  await seg("end");
  const S = await page.evaluate(() => { window.__samples.push(null); return window.__samples.filter(Boolean); });
  (await import("node:fs")).writeFileSync(`${OUT}/samples.json`, JSON.stringify(S)); const T = 1; const bySeg = new Map(); for (const s of S) { if (!bySeg.has(s[5])) bySeg.set(s[5], []); bySeg.get(s[5]).push(s); }
  const out = []; let totalRest = 0;
  for (const [name, a] of bySeg) {
    if (name === "idle" || name === "end" || name === "release then idle") continue;
    const h = a.filter((s) => s[7]); if (h.length < 8) { out.push({ name, note: "no samples" }); continue; }
    const t0 = h[0][0]; const win = h.filter((s) => s[0] - t0 > 450);                 // keys are down; ignore the first 450 ms (start-up and the first step round trip)
    let rest = 0, run0 = null; for (let i = 1; i < win.length; i++) { const still = Math.hypot(win[i][1] - win[i - 1][1], win[i][2] - win[i - 1][2]) <= 0.0005; if (still) { run0 ??= win[i - 1][0]; rest = Math.max(rest, win[i][0] - run0); } else run0 = null; }
    if (win.length < 3) { out.push({ name, note: "too short to analyse" }); continue; }
    const mv = win, inner = win;
    const dist = Math.hypot(inner.at(-1)[1] - inner[0][1], inner.at(-1)[2] - inner[0][2]), secs = (inner.at(-1)[0] - inner[0][0]) / 1000;
    let dev = 0; if (name.includes("diagonal")) { const [x0, y0] = [mv[0][1], mv[0][2]], [x1, y1] = [mv.at(-1)[1], mv.at(-1)[2]]; const L = Math.hypot(x1 - x0, y1 - y0) || 1; for (const s of mv) dev = Math.max(dev, Math.abs((x1 - x0) * (y0 - s[2]) - (x0 - s[1]) * (y1 - y0)) / L); }
    out.push({ name, speed: +(dist / Math.max(secs, 0.001)).toFixed(2), longestStillMs: Math.round(rest), tiles: +dist.toFixed(1), ...(name.includes("diagonal") ? { maxDeviationTiles: +dev.toFixed(2) } : {}) }); if (!name.includes("obstacle")) totalRest = Math.max(totalRest, rest);
  }
  for (const o of out) console.log("  " + JSON.stringify(o));
  step(`no pause between tiles in any held-key segment (the wall segment is excluded: standing against a wall is correct) (longest stretch of frames without drawn movement: ${Math.round(totalRest)} ms)`, totalRest < 150);
  step("straight segments walk at about 2.0 tiles/s", out.filter((o) => /^(D|A|W|S) /.test(o.name) && o.speed).every((o) => Math.abs(o.speed - 2.0) / 2.0 < 0.12), JSON.stringify(out.filter((o) => /^(D|A|W|S) /.test(o.name)).map((o) => o.speed)));
  let both = 0, moving = 0; for (let i = 1; i < S.length; i++) { const dx = Math.abs(S[i][1] - S[i - 1][1]), dy = Math.abs(S[i][2] - S[i - 1][2]); if (dx > 1 || dy > 1) continue;   /* a test teleport (goTo), not walking */ if (dx > 0.0005 || dy > 0.0005) moving++; const onC = (v) => Math.abs(v - Math.round(v)) < 1e-6; const corner = onC(S[i][1]) || onC(S[i][2]) || onC(S[i - 1][1]) || onC(S[i - 1][2]);   /* the frame that finishes one tile step and starts the next one turns the corner; that is not diagonal travel */ if (dx > 0.0005 && dy > 0.0005 && !corner) both++; }
  step(`4-direction only: no frame moves on both axes at once (${both} of ${moving} moving frames)`, both === 0);
  const acct = (await sql(`select account_id id from tamers order by 1 limit 1`))[0].id; const row = (await sql(`select pos_x, pos_y from tamers where account_id = '${acct}'`))[0]; const last = S.at(-1);
  step(`the server's tile equals the drawn tile at the end (server ${row.pos_x},${row.pos_y}; drawn ${Math.round(last[3])},${Math.round(last[4])})`, row.pos_x === Math.round(last[3]) && row.pos_y === Math.round(last[4]));
  const rej = frames.filter((m) => m.type === "move_reject" || m.type === "error" || m.code); console.log("  server rejects/errors during the run:", rej.length, JSON.stringify(rej.slice(0, 3)).slice(0, 300));
  step("no console or page errors", errs.length === 0, errs.slice(0, 2).join(" | "));
} catch (e) { step("walk acceptance aborted", false, String(e).slice(0, 300)); }
await ctx.close(); await browser.close(); server.close(); await stack.stop(); const bad = results.filter((x) => !x).length; console.log(`${results.length - bad}/${results.length} steps passed`); process.exit(bad ? 1 : 0);
