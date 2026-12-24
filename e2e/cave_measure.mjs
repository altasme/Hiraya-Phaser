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
const clickAt = async (name, dx, dy) => { const p = await where(name); if (!p) throw new Error("no such object on screen: " + name); await page.mouse.click(p.x + dx, p.y + dy); };   // card rows are left-top anchored text: aim inside them
const click = async (name) => { const p = await where(name); if (!p) throw new Error("no such object on screen: " + name); await page.mouse.click(p.x, p.y); };
const uiTexts = () => page.evaluate(() => window.__hirayaUI?.texts?.() ?? []);
const battle = () => page.evaluate(() => { const b = window.__game.scene.getScene("Battle"); return b && b.scene.isActive() ? b.rendered() : null; });
const sameAsServer = async (view) => { const r = await battle(); if (!r) return false; const st2 = view.state; let ok = true; for (const side of ["player", "enemy"]) for (const row of ["front", "mid", "back"]) { const uid = st2.rows[side][row]; const u = uid && st2.units[uid]; const d = uid && r.units.find((x) => x.id === uid); if (u) { if (!d || d.side !== side || d.row !== row || d.hpText !== `${u.hp} / ${u.maxHp}` || !d.name.includes(`Lv ${u.level}`)) ok = false; } else if (r.units.some((x) => x.side === side && x.row === row)) ok = false; } return ok; };
// Every battle_events frame from the server is checked against the drawn battle once the animation has finished: the screen must show that exact state (unless a newer frame has already arrived).
const verify = { checks: 0, misses: [], newest: 0 }; let chain = Promise.resolve();
const queueVerify = (view) => { const n = ++verify.newest; chain = chain.then(async () => { if (view.status !== 'active') return; const ok = await until(async () => verify.newest !== n || await sameAsServer(view), 9000, 100); if (verify.newest !== n) return; verify.checks++; if (!ok) verify.misses.push(`round ${view.state.round} seq ${view.state.seq}`); }).catch(() => {}); };
const lastView = (from = 0) => { for (let i = frames.length - 1; i >= from; i--) { const m = frames[i]; if (m.view && m.view.state) return m.view; } return null; };
// ENG: cave atlas measurement. Texture memory (computed from the loaded images), load timing, renderer limits, and cave screenshots for a pixel comparison between atlas layouts.
const MODE = process.env.MODE ?? "mono";
try {
  const cdp = await ctx.newCDPSession(page); if (process.env.THROTTLE) await cdp.send("Emulation.setCPUThrottlingRate", { rate: Number(process.env.THROTTLE) });
  const t0 = Date.now(); await page.goto(`${BASE}/?guest=1&fast=1`);
  const okWorld = await until(async () => seen("world_state") && await page.evaluate(() => { const w = window.__game?.scene.getScene("World"); return !!w && w.scene.isActive() && !!w.marks; }), 120000, 100); const tWorld = Date.now() - t0;
  step(`${MODE}: world is up`, okWorld, `${tWorld} ms from navigation to World scene active`);
  const tex = await page.evaluate(() => { const g = window.__game; const out = []; for (const k of g.textures.getTextureKeys()) { const t = g.textures.get(k); const s = t.source[0]; if (s && s.width > 64) out.push({ k, w: s.width, h: s.height, mib: +(s.width * s.height * 4 / 1048576).toFixed(2) }); } out.sort((a, b) => b.mib - a.mib); const gl = g.renderer.gl; return { total: +out.reduce((a, b) => a + b.mib, 0).toFixed(1), maxTex: g.renderer.maxTextureSize, glMax: gl ? gl.getParameter(gl.MAX_TEXTURE_SIZE) : null, tallest: Math.max(...out.map((o) => o.h)), widest: Math.max(...out.map((o) => o.w)), terrain: out.filter((o) => /terrain/.test(o.k)), top: out.slice(0, 5) }; });
  console.log("TEX", MODE, JSON.stringify(tex));
  const lay = await page.evaluate(() => { const w = window.__game.scene.getScene("World"); const out = []; const walk = (l) => { for (const o of l) { if (o.type === "TilemapLayer") { const t = o.getTileAt(48, 15); const cnt = o.layer.data.flat().filter((x) => x && x.index >= 0).length; out.push({ ts: o.tileset.map((x) => x.name + ":" + x.image.key + ":" + x.total), depth: o.depth, tiles: cnt, at4815: t ? t.index : null, visible: o.visible, alpha: o.alpha, w: o.width, h: o.height }); } if (o.list) walk(o.list); } }; walk(w.children.list); return out; });
  console.log("LAYERS", MODE, JSON.stringify(lay));
  const teleport = async (x, y) => { stack.sql(`UPDATE tamers SET pos_x = ${x}, pos_y = ${y} WHERE account_id = '${accountId}'`); await page.evaluate(() => window.__hiraya.services.rt.worldResume("w")); await sleep(1500); };
  for (const [name, x, y] of [["gate", 48, 28], ["cave_mid", 48, 15], ["hollow", 48, 5], ["rim_w", 6, 12]]) { await teleport(x, y); await page.screenshot({ path: join(OUT, `${MODE}_${name}.png`) }); }
  step(`${MODE}: no console or page errors`, errors.filter((e) => !/favicon|WebGL|swiftshader|GPU|GL Driver/i.test(e)).length === 0, errors.slice(0, 3).join(" | "));
} catch (e) { step("check aborted", false, String(e).slice(0, 400)); }
finally { await browser.close(); preview.kill(); await stack.stop(); }
const failed = results.filter((r) => !r.ok).length; console.log(`${results.length - failed}/${results.length} steps passed`); process.exit(failed ? 1 : 0);
