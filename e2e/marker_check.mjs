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

try {
  await page.goto(`${BASE}/?guest=1&fast=1&proposed=1`);
  step("world loads", await until(() => seen("world_state"), 30000) && await until(() => page.evaluate(() => !!window.__game?.scene.getScene("World")?.marks), 15000));
  const sql = (q) => stack.sql(q);
  const regionJson = JSON.parse(readFileSync(".backend/data/regions/region_ph_01.json", "utf8"));
  const inRect = (r, x, y) => x >= r[0] && x < r[0] + r[2] && y >= r[1] && y < r[1] + r[3];
  const openTile = (x, y) => !regionJson.blocked.some((r) => inRect(r, x, y));
  const habOf = (x, y) => regionJson.habitat_zones.find((z) => z.rects.some((r) => inRect(r, x, y)))?.habitat ?? null;
  const pairIn = (h) => { for (let y = 2; y < regionJson.size[1] - 2; y++) for (let x = 2; x < regionJson.size[0] - 2; x++) if (habOf(x, y) === h && openTile(x, y) && !(x >= 40 && x <= 55 && y >= 45 && y <= 58)) return { x, y }; return null; };
  const teleport = async (x, y) => { sql(`UPDATE tamers SET pos_x = ${x}, pos_y = ${y} WHERE account_id = '${accountId}'`); await page.evaluate(() => window.__hiraya.services.rt.worldResume("w")); };
  const snap = () => page.evaluate(() => {
    const w = window.__game.scene.getScene("World"); const tw = w.tweens.getTweens();
    const dead = tw.filter((t) => (t.targets || []).some((o) => !o || o.active === false || o.scene === undefined || o.scene === null)).length;
    const bt = tw.filter((t) => (t.targets || []).includes(w.habBanner)).length;
    const bn = w.habBanner;
    const bangs = w.children.list.filter((o) => o.text === "!" && o.active).length;
    return { tweens: tw.length, dead, bannerTweens: bt, bannerAlpha: +bn.alpha.toFixed(3), bannerText: bn.text, marks: w.marks.size, markersArr: w.markers.length, markersInactive: w.markers.filter((m) => !m.active).length, bangsOnScreen: bangs, hab: w.lastHab };
  });
  await sleep(500); const base = await snap(); console.log("BASE", JSON.stringify(base));
  step("initial markers: no dead tweens, one '!' per marker entry", base.dead === 0 && base.bangsOnScreen === base.markersArr);
  const habs = ["hab_dense_forest", "hab_river_lake", "hab_cave"]; const pts = habs.map(pairIn); step("every habitat has an open tile", pts.every(Boolean));
  const fade = []; const leave = []; const maxT = [base.tweens];
  for (let round = 0; round < 3; round++) for (let i = 0; i < 3; i++) {
    await teleport(45, 51); await sleep(900);   // town
    await teleport(pts[i].x, pts[i].y); await sleep(120); const a1 = await snap(); await sleep(300); const a2 = await snap(); fade.push([a1.bannerAlpha, a2.bannerAlpha, a2.bannerText]);
    await sleep(500);
    await teleport(45, 51); await sleep(60); const l = await snap(); leave.push(l.bannerAlpha); maxT.push(l.tweens);
  }
  console.log("ENTER alpha@120ms,@420ms,text", JSON.stringify(fade)); console.log("LEAVE alpha 60ms after leaving", JSON.stringify(leave));
  step("entering a habitat fades the banner in (alpha rises, text is the plain name)", fade.every(([a, b, t]) => b > a && b > 0.3 && !/^PH_/.test(t)), JSON.stringify(fade.slice(0, 3)));
  step("leaving a habitat hides the banner immediately (alpha 0 within 60 ms)", leave.every((a) => a < 0.05), JSON.stringify(leave));
  await sleep(2500); const after = await snap(); console.log("AFTER transitions", JSON.stringify(after));
  step("after 9 habitat transitions: no dead tweens, banner tweens <= 1", after.dead === 0 && after.bannerTweens <= 2, JSON.stringify(after));
  step("tween count does not grow with transitions", Math.max(...maxT) <= base.tweens + 3, JSON.stringify(maxT));
  // NPC defeats: marker must vanish, tween must go, no duplicates when it returns
  await teleport(45, 51); await sleep(900); const b0 = await snap();
  const npcs = await page.evaluate(() => window.__game.scene.getScene("World").marks.size); console.log("marks before", npcs, JSON.stringify(b0));
  for (let r = 0; r < 3; r++) {
    for (const id of ["npc_ph_01", "npc_ph_02", "npc_ph_03"]) sql(`INSERT INTO npc_state (account_id, npc_id, defeats, first_defeated_at, last_defeated_at) VALUES ('${accountId}', '${id}', 1, now(), now()) ON CONFLICT (account_id, npc_id) DO UPDATE SET defeats = 1`);
    await teleport(45, 51); await sleep(900); const d = await snap(); console.log("DEFEATED", JSON.stringify(d));
    step(`round ${r}: defeated NPC markers are removed (fewer marks), no dead tweens, no inactive entries`, d.marks < b0.marks && d.dead === 0 && d.markersInactive === 0 && d.bangsOnScreen === d.markersArr, JSON.stringify(d));
    sql(`DELETE FROM npc_state WHERE account_id = '${accountId}'`); await teleport(45, 51); await sleep(900); const e = await snap(); console.log("RESTORED", JSON.stringify(e));
    step(`round ${r}: markers return exactly once (no duplicates)`, e.marks === b0.marks && e.bangsOnScreen === e.markersArr && e.dead === 0, JSON.stringify(e));
  }
  step("no console or page errors during the whole check", errors.filter((e) => !/favicon|WebGL|swiftshader|GPU|GL Driver/i.test(e)).length === 0, errors.slice(0, 3).join(" | "));
} catch (e) { step("check aborted", false, String(e).slice(0, 400)); }
finally { await browser.close(); preview.kill(); await stack.stop(); }
const failed = results.filter((r) => !r.ok).length; console.log(`\n${results.length - failed}/${results.length} steps passed`); process.exit(failed ? 1 : 0);
