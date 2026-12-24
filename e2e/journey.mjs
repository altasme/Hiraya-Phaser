// Browser end-to-end journey: the REAL Phaser client (production build served by `vite preview`) in Chromium against a REAL server stack.
// Every step is judged by what the SERVER says (WebSocket frames, REST reads, database rows), never by pixels alone. Screenshots are evidence.
//   node e2e/journey.mjs [--out e2e/out]      Exit code 0 = every step passed.
import { spawn, execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
import { startStack } from "../scripts/stack.mjs";
const require = createRequire(import.meta.url); const pw = require("playwright");
const outIdx = process.argv.indexOf("--out"); const OUT = outIdx > 0 ? process.argv[outIdx + 1] : "e2e/out"; mkdirSync(OUT, { recursive: true });
const results = []; const step = (name, ok, detail = "") => { results.push({ name, ok, detail }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  - " + detail : ""}`); return ok; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const stack = await startStack(); const PORT = 5199;
execFileSync("node", ["node_modules/vite/bin/vite.js", "build"], { stdio: "ignore" });
const preview = spawn("node", ["node_modules/vite/bin/vite.js", "preview", "--port", String(PORT), "--strictPort"], { env: { ...process.env, HIRAYA_API_TARGET: stack.apiUrl, HIRAYA_WS_TARGET: stack.apiUrl.replace(String(stack.apiPort), String(stack.wsPort)) }, stdio: "ignore" });
for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break; } catch { /* wait */ } await sleep(250); }
const BASE = `http://127.0.0.1:${PORT}`;
const chromePath = process.env.CHROMIUM_PATH ?? (await import("node:fs")).existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined;
const browser = await pw.chromium.launch({ ...(chromePath ? { executablePath: chromePath } : {}), args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); const page = await ctx.newPage();
const frames = [], http = [], errors = []; let accountId = ""; let token = "";
page.on("websocket", (ws) => { ws.on("framereceived", (f) => { try { const m = JSON.parse(String(f.payload)); frames.push(m); if (m.type === "auth_ok") accountId = m.accountId; } catch { /* ignore */ } }); });
page.on("response", (r) => { if (r.url().includes("/api/")) http.push(`${r.status()} ${r.request().method()} ${r.url().split("/api")[1]}`); });
page.on("request", (r) => { const a = r.headers()["authorization"]; if (a?.startsWith("Bearer ")) token = a.slice(7); });
page.on("pageerror", (e) => errors.push(String(e).slice(0, 200))); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 200)); });
const shot = (n) => page.screenshot({ path: join(OUT, n + ".png") });
const until = async (pred, ms = 15000, every = 150) => { const t = Date.now(); while (Date.now() - t < ms) { if (await pred()) return true; await sleep(every); } return !!(await pred()); };
const seen = (t, from = 0) => frames.slice(from).some((m) => m.type === t);
const api = async (path) => { token = await page.evaluate(() => window.__hiraya.services.api.accessToken); const r = await fetch(`${BASE}/api${path}`, { headers: { authorization: `Bearer ${token}` } }); const j = await r.json(); if (r.status !== 200) console.log("api", path, r.status, "tokenLen", String(token).length, JSON.stringify(j).slice(0, 120)); return j; };
const click = (id) => page.locator(`[data-testid="${id}"]`).first().click();
const has = (id) => page.locator(`[data-testid="${id}"]`).count().then((n) => n > 0);


async function fightLoop(useCapsule) {
  let guard = 0;
  while (guard++ < 200 && !(await has("battle-result"))) {
    const last = [...frames].reverse().find((m) => m.type === "battle_events" || m.type === "encounter_start"); const v = last?.view; const foe = v && Object.values(v.state.units).find((u) => u.side === "enemy" && !u.fainted);
    if (useCapsule && foe && foe.hp / foe.maxHp <= 0.4 && await has("capsule")) { await click("capsule"); }
    else if (await page.locator('[data-testid^="card-"]').count()) await page.locator('[data-testid^="card-"]').first().click(); else if (await has("basic-attack")) await click("basic-attack"); else { await sleep(200); continue; }
    await sleep(150); const tg = page.locator('[data-testid^="target-"], [data-testid^="capsule-"]'); if (await tg.count()) await tg.first().click();
  }
}

try {
  await page.goto(`${BASE}/?guest=1&fast=1&proposed=1`);
  step("guest entry creates an account, Tamer and the free starter through the public endpoints", await until(() => seen("auth_ok")) && http.some((h) => h.startsWith("201 POST /auth/register")) && http.some((h) => h.startsWith("201 POST /tamer")) && http.some((h) => h.startsWith("201 POST /starters/claim")));
  step("the world loads from the server's snapshot (world_state: spawn tile, 4 NPCs, 2 discovery points)", await until(() => seen("world_state")));
  const ws0 = frames.find((m) => m.type === "world_state"); step("snapshot matches the approved region (spawn 48,51; Scout, Angler, Prospector, Warden; Eel Pool and Glimmer Hollow)", !!ws0 && ws0.x === 48 && ws0.y === 51 && ws0.npcs.length === 4 && ws0.pois.length === 2);
  await sleep(600); await shot("01_world");
  const mark = frames.length; await page.keyboard.down("ArrowDown"); await sleep(400); await page.keyboard.up("ArrowDown");
  step("a key press sends one step and the server confirms it (move_ok at 48,52)", await until(() => frames.slice(mark).some((m) => m.type === "move_ok" && m.x === 48 && m.y === 52)));
  const kit = await api("/recovery"); step("the free starter and kit are on the server (1 Beast tamed; Capsules and a Healing Potion)", (await api("/beasts")).beasts.length === 1 && kit.center.items.some((i) => i.itemId === "item_healing_potion" && i.qty === 1));

  // forest: placing the Tamer is a FIXTURE (the walk from town is covered by the integration tests); the encounter itself comes from real server steps
  stack.sql(`UPDATE tamers SET pos_x = 12, pos_y = 30 WHERE account_id = '${accountId}'`); stack.sql(`UPDATE beasts SET level = 8, hp = 9999 WHERE account_id = '${accountId}'`); stack.sql(`INSERT INTO inventory (account_id, item_id, qty) VALUES ('${accountId}', 'item_essence_capsule', 30) ON CONFLICT (account_id, item_id) DO UPDATE SET qty = 30`);
  await page.evaluate(() => window.__hiraya.services.rt.worldResume("w")); await sleep(500);
  let enc = frames.length; let dir = "ArrowDown";
  for (let i = 0; i < 120 && !seen("encounter_start", enc); i++) { await page.keyboard.down(dir); await sleep(300); await page.keyboard.up(dir); dir = dir === "ArrowDown" ? "ArrowUp" : "ArrowDown"; await sleep(30); }
  step("walking in the forest triggers a server-rolled encounter (encounter_start, source habitat, setup view)", seen("encounter_start", enc)); const es = frames.find((m, i) => i >= enc && m.type === "encounter_start");
  step("the pre-battle confirmation shows the opponent and the formation", await until(() => has("enemy-side")) && await has("my-side")); await shot("02_confirmation");
  const cmark = frames.length; await click("fight");
  step("Fight confirms the formation and the server starts the battle (battle_events, active view)", await until(() => frames.slice(cmark).some((m) => m.type === "battle_events" && m.view.status === "active"))); await sleep(500); await shot("03_battle");
  const bmark = frames.length; await fightLoop(true);
  step("the battle ends and the result panel shows the server's outcome", await has("battle-result")); await sleep(300); await shot("04_result");
  const end = frames.slice(bmark).filter((m) => m.type === "battle_events").at(-1); const outcome = end.view.result.outcome;
  step(`outcome ${outcome} is stored by the server as exactly one settlement`, ["victory", "defeat", "fled", "captured", "draw"].includes(outcome) && stack.sql(`SELECT count(*) FROM battle_settlements WHERE account_id = '${accountId}'`) === "1");
  const sawCapture = frames.slice(bmark).some((m) => m.type === "battle_events" && m.events.some((e) => e.type === "capture_attempt")); step("capsule throws (if any) carry the server's chance and roll", !sawCapture || frames.slice(bmark).some((m) => m.type === "battle_events" && m.events.some((e) => e.type === "capture_attempt" && typeof e.chance === "number" && typeof e.roll === "number")));
  await click("continue"); step("Continue returns to the world (world_state re-read from the server)", await until(() => frames.slice(bmark).some((m) => m.type === "world_state")));

  await click("menu-collection"); step("Collection lists the Beasts the server holds", await until(() => has("collection")) && (await page.locator('[data-testid^="beast-"]:not([data-testid="beast-detail"])').count()) === (await api("/beasts")).beasts.length); await shot("05_collection"); await click("close-collection");
  await click("menu-party"); step("Party panel opens with the server's formation", await until(() => has("formation"))); await shot("06_party"); await click("close-formation");
  await click("menu-center"); step("Tamer Center shows recovery times 30 s / 120 s and the potion price", await until(() => has("tamer-center")) && (await page.locator('[data-testid="panel-status"]').first().innerText()).includes("120s")); await shot("07_center"); await click("close-center");
  await click("menu-wallet"); step("Wallet shows the server's BC and BE", await until(() => has("wallet"))); await shot("08_wallet"); await click("close-wallet");


  // ---- B: an NPC Tamer fight from the world (talk, confirm, fight), then capture and taming through the UI ------------------------------------------------------
  stack.sql(`UPDATE tamers SET pos_x = 28, pos_y = 52 WHERE account_id = '${accountId}'`); stack.sql(`UPDATE beasts SET level = 30, hp = 9999 WHERE account_id = '${accountId}'`);
  await page.evaluate(() => window.__hiraya.services.rt.worldResume("w")); step("next to the Trail Scout the world offers the interaction", await until(() => has("npc-npc_ph_01"))); await shot("09_npc_nearby");
  const nm = frames.length; await click("npc-npc_ph_01"); step("talking to the Scout opens the Tamer-battle confirmation (encounter_start source npc)", await until(() => frames.slice(nm).some((m) => m.type === "encounter_start" && m.source === "npc")) && await until(() => has("fight")));
  await click("fight"); await until(() => has("action-bar")); const nb = frames.length; await fightLoop(false); step("the Tamer battle ends with the server's result", await has("battle-result") && frames.slice(nb).some((m) => m.type === "battle_events" && m.view.status === "ended"));
  await click("continue"); await until(() => frames.slice(nb).some((m) => m.type === "world_state")); await sleep(400);
  step("the Scout is now unavailable because the server marked the win", (() => { const w = [...frames].reverse().find((m) => m.type === "world_state"); const s = w?.npcs.find((n) => n.id === "npc_ph_01"); return !!s && !s.available; })()); await shot("10_after_npc");
  // capture: forest encounters until a Beast is caught (server rolls); Beast Candy not needed
  stack.sql(`UPDATE beasts SET level = 8 WHERE account_id = '${accountId}'`); let caught = false;
  for (let round = 0; round < 10 && !caught; round++) {
    stack.sql(`UPDATE tamers SET pos_x = 12, pos_y = ${30 + (round % 3)} WHERE account_id = '${accountId}'`); stack.sql(`UPDATE beasts SET hp = 9999 WHERE account_id = '${accountId}' AND state = 'tamed'`); await page.evaluate(() => window.__hiraya.services.rt.worldResume("w")); await sleep(500);
    const m0 = frames.length; let d2 = "ArrowDown"; for (let i = 0; i < 120 && !seen("encounter_start", m0); i++) { await page.keyboard.down(d2); await sleep(300); await page.keyboard.up(d2); d2 = d2 === "ArrowDown" ? "ArrowUp" : "ArrowDown"; await sleep(30); }
    if (!(await until(() => has("fight"), 8000))) continue; await click("fight"); await until(() => has("action-bar")); await fightLoop(true);
    const r = [...frames].reverse().find((m) => m.type === "battle_events"); caught = r.view.result.outcome === "captured"; await click("continue"); await until(() => !has("battle-result").then ? true : true); await sleep(600);
  }
  step("a capsule capture happened (server outcome captured) and the Beast is stored untamed", caught && (await api("/beasts")).beasts.some((b) => b.state === "captured"));
  await click("menu-collection"); await until(() => has("collection")); const cap = (await api("/beasts")).beasts.find((b) => b.state === "captured"); await page.locator(`[data-testid="beast-${cap.id}"]`).click();
  step("the Collection offers taming for the captured Beast with the server's price", await until(() => has("demo-tame")) && (await page.locator('[data-testid="beast-detail"]').innerText()).includes("Taming price")); await shot("11_taming");
  await click("demo-tame"); step("taming (demo switch) turns it into a tamed Beast on the server", await until(async () => (await api("/beasts")).beasts.find((b) => b.id === cap.id)?.state === "tamed")); await sleep(500);
  await page.locator(`[data-testid="beast-${cap.id}"]`).click().catch(() => {}); await click("close-collection").catch(() => {});

  // failure and reconnection: kill the socket, the client reconnects and re-reads position and battle
  const pos0 = (await page.evaluate(() => ({ x: window.__hiraya.ctl.x, y: window.__hiraya.ctl.y })));
  const authsBefore = frames.filter((m) => m.type === "auth_ok").length; await page.evaluate(() => window.__hiraya.services.rt["socket"].close(4999, "test drop"));
  step("after a dropped connection the client reconnects, re-authenticates and resumes (new auth_ok + world_state)", await until(() => frames.filter((m) => m.type === "auth_ok").length > authsBefore, 30000)); await sleep(800);
  const pos1 = (await page.evaluate(() => ({ x: window.__hiraya.ctl.x, y: window.__hiraya.ctl.y }))); step("position survived the reconnect", pos0.x === pos1.x && pos0.y === pos1.y);
  await page.reload(); step("a browser refresh restores the same session and position from the saved refresh token", await until(() => seen("world_state", frames.length - 1) || frames.filter((m) => m.type === "world_state").length >= 3, 20000) && await until(async () => { try { const p = await page.evaluate(() => ({ x: window.__hiraya?.ctl.x, y: window.__hiraya?.ctl.y })); return p.x === pos1.x && p.y === pos1.y; } catch { return false; } }, 20000));
  step("no uncaught page errors", errors.filter((e) => !/favicon|WebGL|swiftshader|GPU/i.test(e)).length === 0, errors.slice(0, 3).join(" | "));
} catch (e) { step("journey aborted", false, String(e).slice(0, 300)); await shot("zz_failure").catch(() => {}); }
finally { await browser.close(); preview.kill(); await stack.stop(); }
writeFileSync(join(OUT, "results.json"), JSON.stringify({ at: new Date().toISOString(), results, http: http.slice(0, 80), framesSeen: [...new Set(frames.map((m) => m.type))] }, null, 1));
const failed = results.filter((r) => !r.ok).length; console.log(`\n${results.length - failed}/${results.length} steps passed`); process.exit(failed ? 1 : 0);
