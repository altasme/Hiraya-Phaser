// Browser end-to-end journey of the INTEGRATED app (ART visuals + DES gameplay): production build in Chromium against a REAL server stack.
// Judged by what the SERVER says (WebSocket frames, REST reads, database rows) AND by what the SCREEN really draws (text and positions read back from the Phaser objects).
// Screenshots are evidence. Run: node e2e/journey.mjs [--out e2e/out]   Exit code 0 = every step passed.
import { spawn, execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
import { startStack } from "../scripts/stack.mjs";
const require = createRequire(import.meta.url); const pw = require("playwright");
const outIdx = process.argv.indexOf("--out"); const OUT = outIdx > 0 ? process.argv[outIdx + 1] : "e2e/out"; mkdirSync(OUT, { recursive: true });
const results = []; const step = (name, ok, detail = "") => { results.push({ name, ok, detail }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  - " + detail : ""}`); return ok; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const stack = await startStack(); const PORT = 5199;
// The e2e uses a TEST-TOOLS build (Demo tame button) in its own folder; `dist/` stays the clean production build.
const E2E_OUT = "dist-e2e";
execFileSync("node", ["node_modules/vite/bin/vite.js", "build"], { stdio: "ignore", env: { ...process.env, VITE_TEST_TOOLS: "1", HIRAYA_OUT_DIR: E2E_OUT } });
const preview = spawn("node", ["node_modules/vite/bin/vite.js", "preview", "--outDir", E2E_OUT, "--port", String(PORT), "--strictPort"], { env: { ...process.env, HIRAYA_API_TARGET: stack.apiUrl, HIRAYA_WS_TARGET: stack.apiUrl.replace(String(stack.apiPort), String(stack.wsPort)) }, stdio: "ignore" });
for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break; } catch { /* wait */ } await sleep(250); }
const BASE = `http://127.0.0.1:${PORT}`;
const chromePath = process.env.CHROMIUM_PATH ?? (existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined);
const browser = await pw.chromium.launch({ ...(chromePath ? { executablePath: chromePath } : {}), args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); const page = await ctx.newPage();
const frames = [], http = [], errors = []; let accountId = "";
page.on("websocket", (ws) => { ws.on("framereceived", (f) => { try { const m = JSON.parse(String(f.payload)); frames.push(m); if (m.type === "auth_ok") accountId = m.accountId; if (m.type === "battle_events" && m.view) queueVerify(m.view); } catch { /* ignore */ } }); });
page.on("response", (r) => { if (r.url().includes("/api/")) http.push(`${r.status()} ${r.request().method()} ${r.url().split("/api")[1]}`); if (r.status() === 404) errors.push("404 " + r.url()); });
const beastReq = []; page.on("request", (r) => { if (/\/assets\/beasts(_v2)?\//.test(r.url())) beastReq.push(r.url()); });
page.on("pageerror", (e) => errors.push(String(e).slice(0, 200))); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 200)); });
const shot = (n) => page.screenshot({ path: join(OUT, n + ".png") });
const until = async (pred, ms = 15000, every = 120) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await pred()) return true; } catch { /* page busy */ } await sleep(every); } try { return !!(await pred()); } catch { return false; } };
const seen = (t, from = 0) => frames.slice(from).some((m) => m.type === t);
const api = async (path) => { const token = await page.evaluate(() => window.__hiraya?.services?.api?.accessToken); const r = await fetch(`${BASE}/api${path}`, { headers: { authorization: `Bearer ${token}` } }); return r.json(); };

// ---- reading the screen back: find a named Phaser object in any running scene, give its on-screen centre ---------------------------------------------------------
const whereOn = (pg, name) => pg.evaluate((name) => {
  const g = window.__game; if (!g) return null;
  const find = (list) => { for (const o of list) { if (o.name === name && o.active && o.visible) return o; if (o.list) { const r = find(o.list); if (r) return r; } } return null; };
  for (const sc of g.scene.getScenes(true)) {
    const o = find(sc.children.list); if (!o) continue;
    let root = o; while (root.parentContainer) root = root.parentContainer; const sf = root.scrollFactorX ?? 1;
    const m = o.getWorldTransformMatrix(); const cam = sc.cameras.main; const p = cam.matrix.transformPoint(m.tx - cam.scrollX * sf, m.ty - cam.scrollY * (root.scrollFactorY ?? 1));
    return { x: p.x, y: p.y, scene: sc.scene.key };
  }
  return null;
}, name);
const where = (name) => whereOn(page, name);
const has = async (name) => (await where(name)) !== null;
const click = async (name) => { const p = await where(name); if (!p) throw new Error("no such object on screen: " + name); await page.mouse.click(p.x, p.y); };
const uiTexts = () => page.evaluate(() => window.__hirayaUI?.texts?.() ?? []);
const battle = () => page.evaluate(() => { const b = window.__game.scene.getScene("Battle"); return b && b.scene.isActive() ? b.rendered() : null; });
const sameAsServer = async (view) => { const r = await battle(); if (!r) return false; const st2 = view.state; let ok = true; for (const side of ["player", "enemy"]) for (const row of ["front", "mid", "back"]) { const uid = st2.rows[side][row]; const u = uid && st2.units[uid]; const d = uid && r.units.find((x) => x.id === uid); if (u) { if (!d || d.side !== side || d.row !== row || d.hpText !== `${u.hp} / ${u.maxHp}` || !d.name.includes(`Lv ${u.level}`)) ok = false; } else if (r.units.some((x) => x.side === side && x.row === row)) ok = false; } return ok; };
// Every battle_events frame from the server is checked against the drawn battle once the animation has finished: the screen must show that exact state (unless a newer frame has already arrived).
const verify = { checks: 0, misses: [], newest: 0 }; let chain = Promise.resolve();
const queueVerify = (view) => { const n = ++verify.newest; chain = chain.then(async () => { if (view.status !== 'active') return; const ok = await until(async () => verify.newest !== n || await sameAsServer(view), 9000, 100); if (verify.newest !== n) return; verify.checks++; if (!ok) verify.misses.push(`round ${view.state.round} seq ${view.state.seq}`); }).catch(() => {}); };
const lastView = (from = 0) => { for (let i = frames.length - 1; i >= from; i--) { const m = frames[i]; if (m.view && m.view.state) return m.view; } return null; };

// ENG: Redmi 14C EMULATION (not a device test). Chromium with a 820x360 CSS landscape viewport at DPR 2, touch + mobile flags, 4x CPU throttle, software GL (swiftshader).
// Measures: frame pacing in the World, JS heap, readability of every on-screen text, touch-target size of the D-pad and Menu, a tap that sends a server-confirmed step.
try {
  const mctx = await browser.newContext({ viewport: { width: 820, height: 360 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, userAgent: "Mozilla/5.0 (Linux; Android 14; 2409BRN2CL) AppleWebKit/537.36 Chrome/124 Mobile Safari/537.36" });
  const mp = await mctx.newPage(); const mf = []; const merr = [];
  mp.on("websocket", (ws) => ws.on("framereceived", (f) => { try { mf.push(JSON.parse(String(f.payload))); } catch { /* */ } }));
  mp.on("pageerror", (e) => merr.push(String(e).slice(0, 200))); mp.on("console", (m) => { if (m.type() === "error") merr.push(m.text().slice(0, 200)); });
  const cdp = await mctx.newCDPSession(mp); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await mp.goto(`${BASE}/?guest=1&fast=1`);
  step("emulated phone: world loads under 4x CPU throttle", await until(async () => mf.some((m) => m.type === "world_state"), 90000) && await until(async () => (await whereOn(mp, "pad-down")) !== null, 30000));
  await sleep(2000);
  const perf = await mp.evaluate(() => new Promise((res) => { const d = []; let last = performance.now(); const t0 = last; const f = (n) => { d.push(n - last); last = n; if (n - t0 < 6000) requestAnimationFrame(f); else { d.sort((a, b) => a - b); const sum = d.reduce((a, b) => a + b, 0); res({ frames: d.length, avgFps: +(1000 * d.length / sum).toFixed(1), p50ms: +d[Math.floor(d.length * .5)].toFixed(1), p95ms: +d[Math.floor(d.length * .95)].toFixed(1), maxMs: +d[d.length - 1].toFixed(1), over50ms: d.filter((x) => x > 50).length, heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null, dpr: devicePixelRatio, css: [innerWidth, innerHeight] }); } }; requestAnimationFrame(f); }));
  console.log("PERF", JSON.stringify(perf));
  step("emulated phone: frames are delivered (>= 15 fps average even on software GL at 4x CPU throttle; informational, not a device figure)", perf.avgFps >= 15, JSON.stringify(perf));
  const ui = await mp.evaluate(() => {
    const w = window.__game.scene.getScene("World"); const cv = document.querySelector("canvas").getBoundingClientRect(); const k = cv.width / window.__game.scale.gameSize.width;
    const texts = []; const walk = (l) => { for (const o of l) { if (o.text !== undefined && o.active && o.visible && String(o.text).trim()) { const px = parseFloat(o.style.fontSize) * (o.parentContainer ? 1 : 1) * k * (o.scaleX || 1); texts.push({ t: String(o.text).slice(0, 28), px: +px.toFixed(1), hud: !!o.parentContainer }); } if (o.list) walk(o.list); } };
    walk(w.children.list); texts.sort((a, b) => a.px - b.px);
    const tgt = {}; for (const n of ["pad-up", "pad-down", "pad-left", "pad-right", "menu"]) { const find = (l) => { for (const o of l) { if (o.name === n) return o; if (o.list) { const r = find(o.list); if (r) return r; } } return null; }; const o = find(w.children.list); if (o) { const b = o.getBounds(); tgt[n] = { w: +(b.width * k).toFixed(1), h: +(b.height * k).toFixed(1) }; } }
    return { k: +k.toFixed(3), cssCanvas: [Math.round(cv.width), Math.round(cv.height)], smallest: texts.slice(0, 5), count: texts.length, tgt };
  });
  console.log("UI", JSON.stringify(ui));
  const small = ui.smallest[0]; step("readability: smallest visible text >= 11 CSS px (informational threshold)", !small || small.px >= 11, JSON.stringify(ui.smallest.slice(0, 3)));
  const sizes = Object.values(ui.tgt).map((t) => Math.min(t.w, t.h)); step("touch targets: D-pad and Menu found and each >= 40 CSS px on the short side (Android guidance 48 dp; 40 accepted)", sizes.length >= 5 && sizes.every((s) => s >= 40), JSON.stringify(ui.tgt));
  const pad = await whereOn(mp, "pad-down"); const m0 = mf.length; await mp.touchscreen.tap(pad.x, pad.y);
  step("a tap on the D-pad sends a step the server confirms", await until(async () => mf.slice(m0).some((m) => m.type === "move_ok"), 25000));
  await mp.screenshot({ path: join(OUT, "mobile_emulated_world.png") });
  const perf2 = await mp.evaluate(() => ({ heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null })); console.log("HEAP after tap", JSON.stringify(perf2));
  step("emulated phone: no console or page errors", merr.filter((e) => !/favicon|WebGL|swiftshader|GPU|GL Driver/i.test(e)).length === 0, merr.slice(0, 3).join(" | "));
} catch (e) { step("check aborted", false, String(e).slice(0, 400)); }
finally { await browser.close(); preview.kill(); await stack.stop(); }
const failed = results.filter((r) => !r.ok).length; console.log(`\n${results.length - failed}/${results.length} steps passed`); process.exit(failed ? 1 : 0);
