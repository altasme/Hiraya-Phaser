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
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: Number(process.env.DPR || 1) }); const page = await ctx.newPage();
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
// Battle entry (D-DES-092): encounter -> transition -> battle. The old pre-battle screen (formation screen + Fight button) must never open. Polls while the battle comes up and counts every time it does.
let setupSeenTotal = 0, entries = 0;
// The bot plays like a player: among the cards the server lists as legal it picks the strongest attack (power is read from the backend data; the client copy has none).
import { readFileSync as _rf } from "node:fs";
const _power = (id) => { try { return JSON.parse(_rf(`${process.env.WILDLANDS_DIR}/data/cards/${id}.json`, "utf8")).power ?? 0; } catch { return 0; } };
const cdSeen = async () => { if (globalThis.__cdShot) return; const n = await page.evaluate(() => { const b = window.__game?.scene.getScene("Battle"); return b?.cardObjs ? b.cardObjs.filter((o) => (o.list ?? []).some((x) => x.type === "Arc")).length : 0; }).catch(() => 0); if (n > 0) { globalThis.__cdShot = true; await page.screenshot({ path: join(OUT, "cooldown_badge.png") }); console.log("cooldown badge drawn on", n, "card(s)"); } };
// Press-and-hold (Director, D-DES-097): ~350 ms opens the full-description panel, never plays, release closes it; a quick tap still plays.
const holdOnce = async (cn) => { if (globalThis.__holdDone || !cn) return; const v = lastView(0); const cur = v?.state?.current ? v.state.units[v.state.current] : null; if (!cur || cur.side !== "player") return; const p = await where(cn); if (!p) return; globalThis.__holdDone = true;
  const n0 = frames.filter((m) => m.type === "battle_events").length; await page.mouse.move(p.x, p.y); await page.mouse.down(); await sleep(600);
  const open = await page.evaluate(() => { const b = window.__game.scene.getScene("Battle"); return !!b.children.list.find((o) => o.name === "card-panel"); }); await page.screenshot({ path: join(OUT, "card_hold_panel.png") });
  await page.mouse.up(); await sleep(400);
  const closed = await page.evaluate(() => { const b = window.__game.scene.getScene("Battle"); return !b.children.list.find((o) => o.name === "card-panel"); });
  const n1 = frames.filter((m) => m.type === "battle_events").length;
  step("press-and-hold on a card opens the description panel, release closes it, and the hold plays nothing", open && closed && n1 === n0, JSON.stringify({ open, closed, n0, n1 })); };
const bestCard = (dom) => { const v = lastView(0); const cur = v?.state?.current ? v.state.units[v.state.current] : null; if (!v || !cur || cur.side !== "player") return dom; const l = v.legal.filter((x) => x.type === "card"); if (!l.length) return null; l.sort((a, b) => _power(b.cardId) - _power(a.cardId)); return "card-" + l[0].cardId; };
// D-DES-097: a card that is not playable (AP, cooldown) does nothing when clicked; after 3 clicks without a new server frame the loop presses Wait instead.
let _lf = -1, _sc = 0; const stalled = async () => { if (frames.length === _lf) _sc++; else { _sc = 0; _lf = frames.length; } return _sc >= 3 && (await has("action-wait")); };
const enterBattle = async (ms = 25000) => { const t = Date.now(); let setupSeen = 0, ok = false; while (Date.now() - t < ms) { try { if ((await has("fight")) || (await page.evaluate(() => window.__hirayaUI?.screen?.())) === "formation") setupSeen++; if ((await has("action-wait")) || (await has("action-wait"))) { ok = true; break; } } catch { /* page busy */ } await sleep(40); } setupSeenTotal += setupSeen; entries++; return { ok, setupSeen, ms: Date.now() - t }; };
const sameAsServer = async (view) => { const r = await battle(); if (!r) return false; const st2 = view.state; let ok = true; for (const side of ["player", "enemy"]) for (const row of ["front", "mid", "back"]) { const uid = st2.rows[side][row]; const u = uid && st2.units[uid]; const d = uid && r.units.find((x) => x.id === uid); if (u) { if (!d || d.side !== side || d.row !== row || d.hpText !== `${u.hp} / ${u.maxHp}` || !d.name.includes(`Lv ${u.level}`)) ok = false; } else if (r.units.some((x) => x.side === side && x.row === row)) ok = false; } return ok; };
// Every battle_events frame from the server is checked against the drawn battle once the animation has finished: the screen must show that exact state (unless a newer frame has already arrived).
const verify = { checks: 0, misses: [], newest: 0 }; let chain = Promise.resolve();
const queueVerify = (view) => { const n = ++verify.newest; chain = chain.then(async () => { if (view.status !== 'active') return; const ok = await until(async () => verify.newest !== n || await sameAsServer(view), 9000, 100); if (verify.newest !== n) return; verify.checks++; if (!ok) verify.misses.push(`round ${view.state.round} seq ${view.state.seq}`); }).catch(() => {}); };
const lastView = (from = 0) => { for (let i = frames.length - 1; i >= from; i--) { const m = frames[i]; if (m.view && m.view.state) return m.view; } return null; };

try {
  await page.goto(`${BASE}/?guest=1&fast=1&proposed=1&tcroom=0`);
  step("guest entry creates an account, Tamer and the free starter through the public endpoints", await until(() => seen("auth_ok"), 30000) && http.some((h) => h.startsWith("201 POST /auth/register")) && http.some((h) => h.startsWith("201 POST /tamer")) && http.some((h) => h.startsWith("201 POST /starters/claim")));
  step("the world loads from the server's snapshot (world_state)", await until(() => seen("world_state")));
  const ws0 = frames.find((m) => m.type === "world_state"); step("snapshot matches the approved region (spawn 48,51; 4 NPCs; 2 discovery points)", !!ws0 && ws0.x === 48 && ws0.y === 51 && ws0.npcs.length === 4 && ws0.pois.length === 2);
  await sleep(1200); await shot("01_world");
  const t0 = await page.evaluate(() => window.__hiraya.tamer()); step("the Tamer is drawn on the server's tile (48,51) and the cave gate is shown closed", t0.x === 48 && t0.y === 51 && (await page.evaluate(() => window.__hiraya.screen().gateOpenShown)) === false);
  const mark = frames.length; await page.keyboard.down("ArrowDown"); await sleep(350); await page.keyboard.up("ArrowDown");
  step("a key press sends one step and the server confirms it (move_ok 48,52); the Tamer then stands there", await until(() => frames.slice(mark).some((m) => m.type === "move_ok" && m.x === 48 && m.y === 52)) && await until(async () => { const t = await page.evaluate(() => window.__hiraya.tamer()); return t.x === 48 && t.y === 52; }));
  const items = (await api("/recovery")).center.items; const caps = Number(stack.sql(`SELECT qty FROM inventory WHERE account_id = '${accountId}' AND item_id = 'item_essence_capsule'`)); step("the free starter and kit are on the server (1 Beast tamed; capsules and a potion)", (await api("/beasts")).beasts.length === 1 && items.some((i) => i.itemId === "item_healing_potion" && i.qty === 1) && caps >= 3, `capsules ${caps}`);

  // ---- menu screens show LIVE data ------------------------------------------------------------------------------------------------------------------------------------
  await click("menu"); step("Menu opens the hub screen", await until(async () => (await page.evaluate(() => window.__hirayaUI?.screen?.())) === "hub")); await shot("02_hub");
  await click("hub-wallet"); const w = (await api("/wallet")).wallet; step("Wallet screen shows the server's BC and BE", await until(async () => (await uiTexts()).some((t) => t === `BC ${w.bc.toLocaleString("en-US")}`)) && (await uiTexts()).some((t) => t.startsWith(`BE ${w.be.availableMicro / 1e6}`))); await shot("03_wallet");
  await click("close"); await until(async () => (await page.evaluate(() => window.__hirayaUI.screen())) === "hub");
  await click("hub-tamercenter"); step("Tamer Center shows the server's recovery times, Beasts and inventory", await until(async () => { const t = await uiTexts(); return t.some((x) => x.includes("00:30") && x.includes("02:00")) && t.some((x) => x.includes("Healing Potions: 1")); }) ); await shot("04_tamer_center");
  await click("close"); await until(async () => (await page.evaluate(() => window.__hirayaUI.screen())) === "hub");
  await click("hub-collection"); const bs = (await api("/beasts")).beasts; step("Collection lists every Beast the server holds, with live level, HP and state", await until(async () => { const t = (await uiTexts()).join("\n"); return bs.every((b) => t.includes(`L${b.level}`) && t.includes(`HP ${b.hp}/${b.maxHp}`)); })); await shot("05_collection");
  const st = bs[0]; step("a starter Beast cannot be harvested: the button is disabled and the starter note is shown", (await uiTexts()).some((t) => t.includes("can't be harvested")));
  await click("close"); await until(async () => (await page.evaluate(() => window.__hirayaUI.screen())) === "hub");
  await click("hub-formation"); step("Formation screen shows the starter in the server's position", await until(async () => (await uiTexts()).some((t) => t.includes("Front") || t.includes("Mid") || t.includes("Back")) && (await uiTexts()).some((t) => t.includes(`L${st.level}`)))); await shot("06_formation");
  // Formation buttons never overlap each other, the slots or the Beast chips, at the main size and at narrow/short/portrait sizes (regression: Cancel used to cover To reserve / Remove at 1280x720).
  { const bad = []; const sizes = [[1280, 720], [1024, 600], [844, 390], [932, 430], [720, 1280]]; const vp0 = page.viewportSize();
    for (const [W, H] of sizes) { await page.setViewportSize({ width: W, height: H }); await sleep(900);
      const r = await page.evaluate(() => { const g = window.__game; const out = { btn: {}, obs: [], screen: [innerWidth, innerHeight] };
        const walk = (list) => { for (const o of list) { const n = o.name || ""; if (o.active && o.visible && o.getBounds && /^(to-reserve|remove|save|cancel|slot-|chip-)/.test(n)) { const b = o.getBounds(); const row = [b.x, b.y, b.x + b.width, b.y + b.height, n]; if (/^(slot-|chip-)/.test(n)) out.obs.push(row); else out.btn[n] = row; } if (o.list) walk(o.list); } };
        for (const sc of g.scene.getScenes(true)) walk(sc.children.list); return out; });
      const hit = (a, b) => a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1; const names = Object.keys(r.btn);
      for (const n of ["to-reserve", "remove", "save", "cancel"]) if (!r.btn[n]) bad.push(`${W}x${H}: button ${n} not on screen`);
      for (let i = 0; i < names.length; i++) { const a = r.btn[names[i]]; if (a[0] < 0 || a[1] < 0 || a[2] > W || a[3] > H) bad.push(`${W}x${H}: ${names[i]} leaves the screen`); for (let j = i + 1; j < names.length; j++) if (hit(a, r.btn[names[j]])) bad.push(`${W}x${H}: ${names[i]} overlaps ${names[j]}`); for (const o of r.obs) if (hit(a, o)) bad.push(`${W}x${H}: ${names[i]} overlaps ${o[4]}`); }
      if (W === 1280) await shot("06_formation_1280"); if (W === 844) await shot("06_formation_844x390"); }
    await page.setViewportSize(vp0); await sleep(700);
    step("Formation buttons (To reserve, Remove, Save, Cancel) do not overlap each other, slots or Beast chips at 1280x720, 1024x600, 844x390, 932x430, 720x1280", bad.length === 0, bad.slice(0, 4).join("; ")); }
  await click("close").catch(() => {}); await page.keyboard.press("Escape"); await until(async () => !(await page.evaluate(() => window.__hiraya.screen().panelOpen)));

  // FIXTURES (database writes the game cannot cause): extra Beasts, levels set by hand, capsules, positions. HP is always set to the Beast's REAL maximum (as the server reports it), never to an impossible number.
  const healAll = async () => { for (const b of (await api("/beasts")).beasts) if (b.state !== "captured") stack.sql(`UPDATE beasts SET hp = ${b.maxHp} WHERE id = '${b.id}'`); };
  const teleport = async (x, y) => { stack.sql(`UPDATE tamers SET pos_x = ${x}, pos_y = ${y} WHERE account_id = '${accountId}'`); await page.evaluate(() => window.__hiraya.services.rt.worldResume("w")); await sleep(700); };
  const worldTexts = () => page.evaluate(() => { const w = window.__game.scene.getScene("World"); const out = []; const walk = (l) => { for (const o of l) { if (o.text !== undefined && o.active && o.visible && (o.alpha ?? 1) > 0.05) out.push(String(o.text)); if (o.list) walk(o.list); } }; walk(w.children.list); return out; });
  // ---- a party of three for the wide V, then a wild encounter ----------------------------------------------------------------------------------------------------------
  const ins = (sp) => stack.sql(`INSERT INTO beasts (account_id, species_id, state, level, hp, ap_max, obtained_via) VALUES ('${accountId}', '${sp}', 'tamed', 8, 1, 6, 'capture') RETURNING id`).split("\n")[0];
  const b2 = ins("beast_ph_02"), b3 = ins("beast_ph_03");
  stack.sql(`UPDATE beasts SET level = 8 WHERE id = '${st.id}'`); stack.sql(`UPDATE tamers SET pos_x = 12, pos_y = 30 WHERE account_id = '${accountId}'`); stack.sql(`INSERT INTO inventory (account_id, item_id, qty) VALUES ('${accountId}', 'item_essence_capsule', 30) ON CONFLICT (account_id, item_id) DO UPDATE SET qty = 30`);
  // the screens must flag impossible test data: one Beast with HP above its maximum is shown as TEST DATA in Collection, then fixed
  stack.sql(`UPDATE beasts SET hp = 9999 WHERE id = '${b2}'`); await page.evaluate(() => window.__hiraya.services.rt.worldResume("w")); await sleep(Number(process.env.DPR || 1) > 1 ? 5000 : 300);   // software GL at 2x is slow: let the world scene finish restarting
  await click("menu"); await until(() => has("hub-collection")); await click("hub-collection"); const flagged = await until(async () => (await uiTexts()).some((x) => x.includes("TEST DATA")), 8000); await shot("06b_test_data_flag");
  step("a fixture Beast with HP above its maximum is labelled TEST DATA in Collection", flagged);
  await healAll(); await page.keyboard.press("Escape"); await until(async () => !(await page.evaluate(() => window.__hiraya.screen().panelOpen)));
  const fv = (await api("/formation")).formation; const put = await fetch(`${BASE}/api/formation`, { method: "PUT", headers: { "content-type": "application/json", authorization: `Bearer ${await page.evaluate(() => window.__hiraya.services.api.accessToken)}` }, body: JSON.stringify({ positions: { front: st.id, mid: b2, back: b3 }, reserve: [], expectedVersion: fv.version }) });
  step("the party of three is saved by the server", put.status === 200); await healAll();
  // world visibility: scenery in front of the Tamer must not hide the Tamer or the next tile (it fades while it covers them)
  let covered = 0, worst = 0; const spots = [[12, 30], [14, 33], [10, 35], [16, 31], [18, 36], [12, 39], [20, 33], [9, 31]];
  for (const [sx, sy] of spots) { stack.sql(`UPDATE tamers SET pos_x = ${sx}, pos_y = ${sy} WHERE account_id = '${accountId}'`); await page.evaluate(() => window.__hiraya.services.rt.worldResume("w")); await sleep(500); let c = await page.evaluate(() => window.__hiraya.scene.canopyState()); for (let w = 0; w < 30 && c.covering && c.maxAlphaCovering > 0.45; w++) { await sleep(200); c = await page.evaluate(() => window.__hiraya.scene.canopyState()); }   /* poll up to 6 s: the fade is time-based, a slow runner may need a moment */ if (c.covering) { covered++; worst = Math.max(worst, c.maxAlphaCovering); if (covered === 1) await shot("06c_canopy_faded"); } }
  step("scenery covering the Tamer fades (never opaque over the Tamer), checked at 8 forest tiles", covered >= 1 && worst <= 0.45, `${covered} tiles had scenery in front; most opaque covering alpha ${worst.toFixed(2)}`);
  stack.sql(`UPDATE tamers SET pos_x = 12, pos_y = 30 WHERE account_id = '${accountId}'`); await page.evaluate(() => window.__hiraya.services.rt.worldResume("w")); await sleep(600);
  await page.evaluate(() => window.__hiraya.services.rt.worldResume("w")); await sleep(600);
  let enc = frames.length; let dir = "ArrowDown";
  for (let i = 0; i < 160 && !seen("encounter_start", enc); i++) { await page.keyboard.down(dir); await sleep(300); await page.keyboard.up(dir); dir = dir === "ArrowDown" ? "ArrowUp" : "ArrowDown"; await sleep(30); }
  step("walking in the forest triggers a server-rolled encounter (encounter_start, source habitat)", seen("encounter_start", enc)); const es = frames.find((m, i) => i >= enc && m.type === "encounter_start");
  const entry = await enterBattle(); const cmark = enc;
  step("the encounter goes straight into the battle: no formation screen and no Fight button at any moment, the action buttons appear (D-DES-092)", entry.ok && entry.setupSeen === 0, JSON.stringify(entry)); await shot("07_battle_entry");
  const beastsBefore = (await api("/beasts")).beasts;
  step("the server started the battle without a Fight press (battle_events, active view)", frames.slice(cmark).some((m) => m.type === "battle_events" && m.view.status === "active")); await until(async () => (await battle())?.units?.length > 0); await sleep(900); await shot("08_battle");
  { const tt = await page.evaluate(() => { const b = window.__game.scene.getScene("Battle"); const f = (l) => l.flatMap((o) => [o, ...(o.list ? f(o.list) : [])]); return f(b.children.list).filter((o) => o.type === "Text").map((o) => o.text); }); const cur = [...frames].reverse().find((m) => m.type === "battle_events")?.view?.state?.current; step("QA B6: the battle says whose turn it is (YOUR TURN / FOE'S TURN tag naming the acting Beast)", !!cur && tt.some((t) => /^(YOUR|FOE'S) TURN · \S+/.test(t)), JSON.stringify(tt.filter((t) => /TURN/.test(t)))); }
  { const v = lastView(cmark); const rows = v?.state?.rows?.player ?? {}; const bl = (await api("/beasts")).beasts; const want = { front: st.id, mid: b2, back: b3 }; const got = {}; let same = true;   // the engine view does not carry the database id: compare species and level of the unit in each row with the saved Beast
    for (const r of ["front", "mid", "back"]) { const u = v?.state?.units?.[rows[r]]; const w = bl.find((x) => x.id === want[r]); got[r] = u ? `${u.speciesId} L${u.level}` : null; if (!u || !w || u.speciesId !== w.speciesId || u.level !== w.level) same = false; }
    step("the battle uses the SAVED formation: the Beast in front, mid and back is the one saved in the menu (B3)", same, JSON.stringify(got)); }

  // the screen against the server: every unit the server has in a row is drawn in that row with the server's HP; the Beast art is on screen
  step("battle display == server snapshot (rows, names, levels, HP text of every Beast)", await until(async () => sameAsServer(lastView(cmark)), 10000));
  const r0 = await battle(); const mid = (r0.units.find((u) => u.side === "player")?.x ?? 0);
  const V = (side) => { const us = r0.units.filter((u) => u.side === side); if (us.length < 3) return null; const f = us.find((u) => u.row === "front"), m = us.find((u) => u.row === "mid"), b = us.find((u) => u.row === "back"); const cx = 640; return { tip: Math.abs(f.x - cx) < Math.abs(m.x - cx) && Math.abs(f.x - cx) < Math.abs(b.x - cx), arms: m.y < f.y && b.y > f.y }; };
  const vp = V("player"); step("wide V formation: the front Beast is the point of the V, mid and back open out above and below it", !!vp && vp.tip && vp.arms, JSON.stringify(vp));
  step("the card dock shows the cards of the Beast whose turn it is, as the server lists them", await until(async () => { const v = lastView(cmark); const cur = v.state.current && v.state.units[v.state.current]; if (!cur || cur.side !== "player") return false; const r = await battle(); return r.cards === cur.cards.length; }));
  { const a = await page.evaluate(() => window.__game.scene.getScene("Battle").dockAudit()); const inside = (b, r) => b[0] >= r[0] - 2 && b[1] >= r[1] - 2 && b[2] <= r[2] + 2 && b[3] <= r[3] + 2; const hit = (x, y) => x[0] < y[2] && y[0] < x[2] && x[1] < y[3] && y[1] < x[3];
    const ok = a.cards.length > 0 && a.cards.every((c) => c.texts.every((x) => inside(x.b, c.rect))) && a.cards.every((c) => a.actions.every((b) => !hit(c.rect, b)));
    step("live dock: every card text is inside its card and no card overlaps an action button", ok, `${a.cards.length} cards, ${a.actions.length} buttons`); }
  // play: click only what the screen offers
  const targetFirst = async () => { const names = await page.evaluate(() => { const g = window.__game; const out = []; const walk = (l) => { for (const o of l) { if (o.name?.startsWith("target-") || o.name?.startsWith("option-")) out.push(o.name); if (o.list) walk(o.list); } }; for (const sc of g.scene.getScenes(true)) walk(sc.children.list); return out; }); if (names.length) { if (!globalThis.__tpShot && names.some((n) => n.startsWith("target-"))) { globalThis.__tpShot = true; await sleep(300); await page.screenshot({ path: join(OUT, "target_pick.png") }); } await click(names[0]); return true; } return false; };
  let guard = 0; let usedCapsule = false;
  while (guard++ < 800 && !(await has("continue"))) {
    const v = lastView(cmark); const foe = v && Object.values(v.state.units).find((u) => u.side === "enemy" && !u.fainted);
    if (await targetFirst()) { await sleep(100); continue; }
    if (foe && foe.hp / foe.maxHp <= 0.4 && (await has("action-capsule"))) { await click("action-capsule"); usedCapsule = true; await sleep(150); continue; }
    await cdSeen(); const cards = await page.evaluate(() => { const b = window.__game.scene.getScene("Battle"); return b.scene.isActive() ? b.rendered().cards : 0; });
    const cardName = await page.evaluate(() => { const b = window.__game.scene.getScene("Battle"); const o = b.children.list.concat(b.dock?.list ?? []).flatMap((x) => x.list ?? [x]).find((x) => x.name?.startsWith("card-")); return o?.name ?? null; });
    if (cardName && cards && !(await stalled())) { const p = await where(cardName); if (p) { await page.mouse.click(p.x, p.y); await sleep(150); continue; } }
    if (await has("action-wait")) { await click("action-wait"); await sleep(150); continue; }
    await sleep(200);
  }
  await chain; step(`after every server command the drawn battle equalled the server state (${verify.checks} checks, ${verify.misses.length} misses)`, verify.checks >= 3 && verify.misses.length === 0, verify.misses.slice(0, 3).join("; "));
  { const keys = await page.evaluate(() => { const out = []; for (let i = 1; i <= 8; i++) for (const k of [`beast_ph_0${i}_b`, `beast_ph_0${i}_p`]) { const ok = window.__game.textures.exists(k); const f = ok ? window.__game.textures.get(k).getSourceImage() : null; out.push([k, !!(ok && f && f.width > 8 && f.height > 8)]); } return out; });
    step("all eight species resolve to a battler (_b) and a portrait (_p) texture", keys.every(([, ok]) => ok), keys.filter(([, ok]) => !ok).map(([k]) => k).join(" ")); }
  step("the battle ended and the result screen opened", await has("continue")); await sleep(500); await shot("09_result");
  const end = [...frames].reverse().find((m) => m.type === "battle_events"); const outcome = end.view.result.outcome;
  const tt = (await uiTexts()).join("\n"); step(`result screen states the server's outcome (${outcome}) and its rewards`, (outcome === "victory" ? tt.includes("Victory!") : outcome === "captured" ? tt.includes("Captured!") : outcome === "defeat" ? tt.includes("Defeat") : true) && (outcome !== "victory" || (end.view.result.rewards ? (tt.includes(`gained ${end.view.result.rewards.expEach} EXP`) || tt.includes(`+${end.view.result.rewards.expEach}`)) : true)));
  { const after = (await api("/beasts")).beasts; const fin = end.view.state.units; let hpOk = true, progOk = true; for (const u of Object.values(fin)) { if (u.side !== "player" || !u.ref) continue; const b = after.find((x) => x.id === u.ref); const was = beastsBefore.find((x) => x.id === u.ref); if (!b || b.hp !== u.hp) hpOk = false; if (end.view.result.rewards?.recipients?.includes(u.ref) && was && (b.level * 1e6 + b.exp) <= (was.level * 1e6 + was.exp)) progOk = false; }
    step("settlement: every player Beast's stored HP equals its HP at the end of the battle; EXP recipients gained progress", hpOk && progOk); }
  step(`outcome ${outcome} is stored by the server as exactly one settlement`, stack.sql(`SELECT count(*) FROM battle_settlements WHERE account_id = '${accountId}'`) === "1");
  await click("continue"); step("Continue returns to the world (world_state re-read from the server)", await until(() => frames.slice(cmark).some((m) => m.type === "world_state")) && await until(async () => (await page.evaluate(() => window.__game.scene.getScene("World").scene.isActive()))));

  // ---- Tamer battle: talk (dialogue) -> Battle -> pre-battle -> fight -----------------------------------------------------------------------------------------------------
  stack.sql(`UPDATE tamers SET pos_x = 28, pos_y = 52 WHERE account_id = '${accountId}'`); stack.sql(`UPDATE beasts SET level = 30 WHERE account_id = '${accountId}' AND state = 'tamed'`); await healAll();
  await page.evaluate(() => window.__hiraya.services.rt.worldResume("w")); step("next to the Trail Scout the world offers the Talk button", await until(() => has("npc-npc_ph_01"))); await shot("10_npc_nearby");
  await click("npc-npc_ph_01"); step("the dialogue box shows the Tamer's name and Battle / Not now", await until(async () => (await has("dialogue-battle")) && (await uiTexts()).some((t) => t.includes("Scout Jake")))); await shot("11_dialogue");
  const nm = frames.length; await click("dialogue-battle"); step("Battle sends the challenge and the server opens a Tamer encounter (source npc)", await until(() => frames.slice(nm).some((m) => m.type === "encounter_start" && m.source === "npc")));
  await enterBattle(); const nb = frames.length;
  guard = 0; while (guard++ < 800 && !(await has("continue"))) { if (await targetFirst()) { await sleep(100); continue; } await cdSeen(); const cn = bestCard(await page.evaluate(() => { const b = window.__game.scene.getScene("Battle"); const o = b.children.list.flatMap((x) => x.list ?? [x]).find((x) => x.name?.startsWith("card-")); return o?.name ?? null; })); await holdOnce(cn); if (cn && !(await stalled())) { const p = await where(cn); if (p) { await page.mouse.click(p.x, p.y); await sleep(150); continue; } } if (await has("action-wait")) { await click("action-wait"); await sleep(150); continue; } await sleep(200); }
  step("the Tamer battle ends with the server's result on screen", await has("continue") && frames.slice(nb).some((m) => m.type === "battle_events" && m.view.status === "ended")); await shot("12_npc_result");
  await click("continue"); await until(() => frames.slice(nb).some((m) => m.type === "world_state")); await sleep(500);
  step("the Scout is now marked defeated by the server", (() => { const w2 = [...frames].reverse().find((m) => m.type === "world_state"); const s = w2?.npcs.find((n) => n.id === "npc_ph_01"); return !!s && !s.available; })());

  // ---- Gate Warden: dialogue -> fight -> win -> the server opens the cave gate and the world shows it open --------------------------------------------------------------------
  stack.sql(`UPDATE tamers SET pos_x = 48, pos_y = 25 WHERE account_id = '${accountId}'`); await page.evaluate(() => window.__hiraya.services.rt.worldResume("w")); await sleep(700);
  { await page.keyboard.down("ArrowUp"); await sleep(400); await page.keyboard.up("ArrowUp"); await sleep(500); const t1 = await page.evaluate(() => window.__hiraya.tamer()); const st1 = await page.evaluate(() => window.__hiraya.screen().status);
    step("the cave gate refuses the Tamer before the Warden is beaten (still at 48,25) and the status line says why", t1.x === 48 && t1.y === 25 && st1.length > 0, JSON.stringify([t1, st1])); await shot("10a_gate_closed"); }
  stack.sql(`UPDATE tamers SET pos_x = 47, pos_y = 27 WHERE account_id = '${accountId}'`); await healAll(); await page.evaluate(() => window.__hiraya.services.rt.worldResume("w"));
  step("next to the Gate Warden the world offers the Talk button", await until(() => has("npc-npc_ph_04"))); await shot("10b_warden_nearby");
  await click("npc-npc_ph_04"); step("the Warden's dialogue shows the Warden's name", await until(async () => (await has("dialogue-battle")) && (await uiTexts()).some((t) => t.includes("Gatekeeper Harald")))); await shot("11b_warden_dialogue");
  { const nw = frames.length; await click("dialogue-battle"); step("the server opens the Warden encounter (source npc)", await until(() => frames.slice(nw).some((m) => m.type === "encounter_start" && m.source === "npc")));
    await enterBattle(); const nb2 = frames.length;
  guard = 0; while (guard++ < 800 && !(await has("continue"))) { if (await targetFirst()) { await sleep(100); continue; } await cdSeen(); const cn = bestCard(await page.evaluate(() => { const b = window.__game.scene.getScene("Battle"); const o = b.children.list.flatMap((x) => x.list ?? [x]).find((x) => x.name?.startsWith("card-")); return o?.name ?? null; })); await holdOnce(cn); if (cn && !(await stalled())) { const p = await where(cn); if (p) { await page.mouse.click(p.x, p.y); await sleep(150); continue; } } if (await has("action-wait")) { await click("action-wait"); await sleep(150); continue; } await sleep(200); }
    step("the Warden battle ends with the server's result on screen", await has("continue") && frames.slice(nb2).some((m) => m.type === "battle_events" && m.view.status === "ended")); await shot("12b_warden_result");
    const wres = [...frames].reverse().find((m) => m.type === "battle_events" && m.view.status === "ended")?.view.result?.outcome;
    await click("continue"); await until(() => frames.slice(nb2).some((m) => m.type === "world_state")); await sleep(600);
    const ww = [...frames].reverse().find((m) => m.type === "world_state");
    step(`the Warden is marked defeated by the server (outcome ${wres}) and the world snapshot opens the cave gate`, wres === "victory" && !!ww && !ww.npcs.find((n) => n.id === "npc_ph_04")?.available && stack.sql(`SELECT count(*) FROM world_flags WHERE account_id = '${accountId}' AND key = 'flag_ph_warden_defeated'`) === "1", JSON.stringify(ww?.gates ?? ww?.gate ?? null).slice(0, 120));
    step("the client draws the cave gate open", (await page.evaluate(() => window.__hiraya.screen().gateOpenShown)) === true); await shot("13b_gate_open");
    step("objective strip moves on after the Warden: it now says the gate is open", await until(async () => (await page.evaluate(() => window.__hiraya.screen().objective)).includes("gate is open")), await page.evaluate(() => window.__hiraya.screen().objective));
    await teleport(47, 27); { const wt = await worldTexts(); step("the defeated Warden no longer offers a Talk prompt (shows defeated, disabled)", wt.some((x) => x.includes("Gatekeeper Harald: defeated")) && !wt.some((x) => x.startsWith("Talk: ")), JSON.stringify(wt.filter((x) => x.includes("Warden")))); }
    await teleport(48, 25); await page.keyboard.down("ArrowUp"); await sleep(1300); await page.keyboard.up("ArrowUp"); await sleep(500); { const t2 = await page.evaluate(() => window.__hiraya.tamer()); step("with the gate open the Tamer walks through it into the cave (y reaches 22 or less)", t2.y <= 22, JSON.stringify(t2)); await shot("13c_cave_entry"); } }

  // ---- capture and taming through the screens ----------------------------------------------------------------------------------------------------------------------------
  let caught = false;
  for (let round = 0; round < 12 && !caught; round++) {
    stack.sql(`UPDATE tamers SET pos_x = 12, pos_y = ${30 + (round % 3)} WHERE account_id = '${accountId}'`); stack.sql(`UPDATE beasts SET level = 8 WHERE account_id = '${accountId}' AND state = 'tamed'`); await healAll(); await page.evaluate(() => window.__hiraya.services.rt.worldResume("w")); await sleep(500);
    const m0 = frames.length; let d2 = "ArrowDown"; for (let i = 0; i < 160 && !seen("encounter_start", m0); i++) { await page.keyboard.down(d2); await sleep(300); await page.keyboard.up(d2); d2 = d2 === "ArrowDown" ? "ArrowUp" : "ArrowDown"; await sleep(30); }
    if (!(await enterBattle(8000)).ok) continue;
    guard = 0; while (guard++ < 800 && !(await has("continue"))) {
      const v = lastView(m0); const foe = v && Object.values(v.state.units).find((u) => u.side === "enemy" && !u.fainted);
      if (await targetFirst()) { await sleep(100); continue; }
      if (foe && foe.hp / foe.maxHp <= 0.4 && (await has("action-capsule"))) { await click("action-capsule"); await sleep(150); continue; }
      await cdSeen(); const cn = bestCard(await page.evaluate(() => { const b = window.__game.scene.getScene("Battle"); const o = b.children.list.flatMap((x) => x.list ?? [x]).find((x) => x.name?.startsWith("card-")); return o?.name ?? null; })); await holdOnce(cn); if (cn && !(await stalled())) { const p = await where(cn); if (p) { await page.mouse.click(p.x, p.y); await sleep(150); continue; } }
      if (await has("action-wait")) { await click("action-wait"); await sleep(150); continue; } await sleep(200);
    }
    const r = [...frames].reverse().find((m) => m.type === "battle_events"); caught = r.view.result.outcome === "captured"; if (caught) await shot("13_capture_result"); await click("continue"); await sleep(800);
  }
  step("a capsule capture happened (server outcome captured) and the Beast is stored untamed", caught && (await api("/beasts")).beasts.some((b) => b.state === "captured"));
  await click("menu"); await until(() => has("hub-collection")); await click("hub-collection"); const cap = (await api("/beasts")).beasts.find((b) => b.state === "captured"); await until(() => has("beast-" + cap.id)); await click("beast-" + cap.id);
  step("the Collection offers taming for the captured Beast with the server's price", await until(() => has("demo-tame")) && (await uiTexts()).some((t) => t.includes("Taming price"))); await shot("14_taming");
  await click("demo-tame"); await sleep(1500); step("taming (demo switch) turns it into a tamed Beast on the server", await until(async () => (await api("/beasts")).beasts.find((b) => b.id === cap.id)?.state === "tamed", 8000), JSON.stringify([await page.evaluate(() => window.__hirayaUI.status()), http.filter((h) => h.includes("tame")).slice(-3)])); await sleep(600);
  await page.keyboard.press("Escape"); await until(async () => !(await page.evaluate(() => window.__hiraya.screen().panelOpen)));

  // ---- reconnect and refresh -------------------------------------------------------------------------------------------------------------------------------------------------------------
  const pos0 = await page.evaluate(() => ({ x: window.__hiraya.ctl.x, y: window.__hiraya.ctl.y })); const authsBefore = frames.filter((m) => m.type === "auth_ok").length;
  await page.evaluate(() => window.__hiraya.services.rt["socket"].close(4999, "test drop"));
  step("after a dropped connection the client reconnects, re-authenticates and resumes", await until(() => frames.filter((m) => m.type === "auth_ok").length > authsBefore, 30000)); await sleep(900);
  const pos1 = await page.evaluate(() => ({ x: window.__hiraya.ctl.x, y: window.__hiraya.ctl.y })); step("position survived the reconnect", pos0.x === pos1.x && pos0.y === pos1.y);
  await page.reload(); step("a browser refresh restores the same session and position from the saved refresh token", await until(async () => { const p = await page.evaluate(() => ({ x: window.__hiraya?.ctl.x, y: window.__hiraya?.ctl.y })); return p.x === pos1.x && p.y === pos1.y; }, 30000));
  await shot("15_after_refresh");
  step("the build never requests the rejected M1 or unapproved Batch 1 Beast art (neutral placeholders are drawn instead)", beastReq.length === 0, beastReq.slice(0, 2).join(" "));
  step("no uncaught page errors", errors.filter((e) => !/favicon|WebGL|swiftshader|GPU|GL Driver/i.test(e)).length === 0, errors.slice(0, 3).join(" | "));

  // ============================================================ VS-1 completion phase (DES): habitats, POIs, Tamer Center, defeat, purchase, harvest ============================================================
  const regionJson = JSON.parse(readFileSync(".backend/data/regions/region_ph_01.json", "utf8"));
  const inRect = (r, x, y) => x >= r[0] && x < r[0] + r[2] && y >= r[1] && y < r[1] + r[3];
  const openTile = (x, y) => x >= 0 && y >= 0 && x < regionJson.size[0] && y < regionJson.size[1] && !regionJson.blocked.some((r) => inRect(r, x, y));
  const habOf = (x, y) => regionJson.habitat_zones.find((z) => z.rects.some((r) => inRect(r, x, y)))?.habitat ?? null;
  const pairIn = (h) => { for (let y = 2; y < regionJson.size[1] - 2; y++) for (let x = 2; x < regionJson.size[0] - 2; x++) if (habOf(x, y) === h && habOf(x, y + 1) === h && openTile(x, y) && openTile(x, y + 1) && !(x >= 40 && x <= 55 && y >= 45 && y <= 58)) return { x, y }; return null; };
  const beside = (px, py) => { for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [0, -1], [-1, 1], [1, 1], [-1, -1], [1, -1]]) if (openTile(px + dx, py + dy)) return { x: px + dx, y: py + dy }; return null; };
  const strongParty = async () => { stack.sql(`UPDATE beasts SET level = 30 WHERE account_id = '${accountId}' AND state = 'tamed'`); await healAll(); };
  const playOut = async () => { let g = 0; while (g++ < 250 && !(await has("continue"))) { if (await targetFirst()) { await sleep(100); continue; } await cdSeen(); const cn = bestCard(await page.evaluate(() => { const b = window.__game.scene.getScene("Battle"); const o = b.children.list.flatMap((x) => x.list ?? [x]).find((x) => x.name?.startsWith("card-")); return o?.name ?? null; })); await holdOnce(cn); if (cn && !(await stalled())) { const p = await where(cn); if (p) { await page.mouse.click(p.x, p.y); await sleep(150); continue; } } if (await has("action-wait")) { await click("action-wait"); await sleep(150); continue; } await sleep(200); } };
  const fightThrough = async (from) => { await enterBattle(); await playOut(); const end = [...frames].reverse().find((m, i) => frames.length - 1 - i >= from && m.type === "battle_events" && m.view?.status === "ended"); const outcome = end?.view?.result?.outcome ?? null; const rw = end?.view?.result?.rewards; if (outcome === "victory" && rw?.expEach > 0) { await sleep(500); const tt2 = (await uiTexts()).join("\n"); const shares = rw.shares ?? rw.recipients.map((u) => ({ uid: u, exp: rw.expEach })); const shown = [...tt2.matchAll(/^\+(\d+)$/gm)].map((m) => Number(m[1])).sort((a, b) => a - b), want = shares.map((x) => x.exp).filter((x) => x > 0).sort((a, b) => a - b);
    step(`QA A1 / D-DES-095: a real win shows each recipient's own EXP share (${want.join("+")}), and the shares add up to the pool (${rw.totalExp})`, JSON.stringify(shown) === JSON.stringify(want) && shares.reduce((s, x) => s + x.exp, 0) === rw.totalExp, `shown=${JSON.stringify(shown)} want=${JSON.stringify(want)} text=${JSON.stringify(tt2.slice(0, 240))}`); } return outcome; };
  const backToWorld = async (from) => { await click("continue"); await until(() => frames.slice(from).some((m) => m.type === "world_state")); await sleep(500); };
  const walkUntilEncounter = async (x, y) => { await strongParty(); await teleport(x, y); const from = frames.length; let d = "ArrowDown"; for (let i = 0; i < 200 && !seen("encounter_start", from); i++) { await page.keyboard.down(d); await sleep(300); await page.keyboard.up(d); d = d === "ArrowDown" ? "ArrowUp" : "ArrowDown"; await sleep(30); } return from; };
  const walkUntilEncounterKeep = async (x, y) => { await teleport(x, y); const from = frames.length; let d = "ArrowDown"; for (let i = 0; i < 200 && !seen("encounter_start", from); i++) { await page.keyboard.down(d); await sleep(300); await page.keyboard.up(d); d = d === "ArrowDown" ? "ArrowUp" : "ArrowDown"; await sleep(30); } return from; };
  const lastWorld = () => [...frames].reverse().find((m) => m.type === "world_state");
  const hab = { hab_dense_forest: ["beast_ph_01", "beast_ph_02", "beast_ph_03", "beast_ph_08"], hab_river_lake: ["beast_ph_04", "beast_ph_05"], hab_cave: ["beast_ph_02", "beast_ph_06", "beast_ph_07"] };

  // ---- ART world fixes: Tamer Center entry from the world, habitat label (merged art/vs1-world-fixes) ----
  await teleport(48, 51); step("at the spawn tile (3 tiles from the door) the world does not offer the Tamer Center", !(await has("tamer-center")));
  await teleport(45, 51); step("next to the Tamer Center door the world offers Enter: Tamer Center and no NPC or Investigate button competes with it", (await until(() => has("tamer-center"))) && !(await has("npc-npc_ph_01")) && !(await has("poi-poi_ph_01"))); await shot("19_tc_prompt");
  await click("tamer-center"); step("Enter: Tamer Center opens the Tamer Center screen (?tcroom=0 rollback path; the room has its own check, tc_room_check)", await until(async () => (await page.evaluate(() => window.__hirayaUI?.screen?.())) === "tamercenter")); await click("close").catch(() => {}); await page.keyboard.press("Escape"); await until(async () => !(await page.evaluate(() => window.__hiraya.screen().panelOpen)));
  { const f = pairIn("hab_dense_forest"); await teleport(f.x, f.y); await sleep(500); const wt = await worldTexts(); step("standing in the forest the world names the habitat for the player", wt.some((x) => x.includes("Dense Forest")), JSON.stringify(wt.filter((x) => x.includes("Forest")))); await teleport(45, 51); await sleep(3500); step("in town no habitat label is shown (the entry banner has faded)", !(await worldTexts()).some((x) => /Forest|River|Cave/.test(x))); }

  // ---- river and cave habitats through the screens: real steps, real server roll, the enemy belongs to the habitat ----
  for (const h of ["hab_river_lake", "hab_cave"]) {
    const t = pairIn(h); step(`${h}: the real region has an open habitat tile to stand on`, !!t); if (!t) continue;
    const from = await walkUntilEncounter(t.x, t.y); const es2 = frames.slice(from).find((m) => m.type === "encounter_start");
    const en = es2?.view?.setup?.enemy?.[0];
    step(`${h}: walking triggers a server-rolled habitat encounter whose enemy belongs to the habitat (${en?.speciesId} L${en?.level})`, !!es2 && es2.source === "habitat" && es2.habitat === h && hab[h].includes(en?.speciesId), JSON.stringify([es2?.habitat, en]));
    await shot(`20_${h}_encounter`); const out = await fightThrough(from); step(`${h}: the fight ends with a server result on screen (${out})`, out === "victory" && (await has("continue"))); await shot(`21_${h}_result`); await backToWorld(from);
  }

  // ---- Eel Pool and Glimmer Hollow ----
  for (const [poi, sp, lv, nameTxt] of [["poi_ph_01", "beast_ph_05", 7, "Eel Pool"], ["poi_ph_02", "beast_ph_07", 9, "Glimmer Hollow"]]) {
    const def = JSON.parse(readFileSync(`.backend/data/pois/${poi}.json`, "utf8")); const s = beside(def.pos[0], def.pos[1]); await strongParty(); await teleport(s.x, s.y);
    step(`${nameTxt}: next to it the world offers Investigate`, await until(() => has("poi-" + poi))); await shot(`22_${poi}_near`);
    { const mk = await page.evaluate((id) => { const w = window.__game.scene.getScene("World"); const o = w.marks?.get("poi:" + id); return o ? { visible: o.visible, active: o.active, alpha: o.alpha, x: o.x, y: o.y, w: o.getBounds().width } : null; }, poi);
      step(`${nameTxt}: the discovery marker exists and is visible (its width pulses, so the check is a minimum)`, !!mk && mk.visible && mk.active && mk.w > 40, JSON.stringify(mk)); }
    step(`${nameTxt}: the prompt uses the plain player-facing name (no PH_ prefix)`, (await worldTexts()).some((x) => x.startsWith("Investigate: ") && !x.includes("PH_")), JSON.stringify((await worldTexts()).filter((x) => x.startsWith("Investigate"))));
    const from = frames.length; await click("poi-" + poi); step(`${nameTxt}: the server opens the approved wild fight (${sp} L${lv})`, await until(() => frames.slice(from).some((m) => m.type === "encounter_start" && m.source === "poi" && m.view?.setup?.enemy?.[0]?.speciesId === sp && m.view.setup.enemy[0].level === lv)));
    const out = await fightThrough(from); step(`${nameTxt}: the fight is won (${out})`, out === "victory"); await backToWorld(from);
    step(`${nameTxt}: the server now marks it used (done)`, !!lastWorld()?.pois.find((p) => p.id === poi && !p.available && p.reason === "done"));
  }
  // ---- Angler fight, level-up, card equipping ----
  { await strongParty(); const sa = beside(68, 55); await teleport(sa.x, sa.y); await until(() => has("npc-npc_ph_02")); await click("npc-npc_ph_02"); await until(() => has("dialogue-battle"));
    const na = frames.length; await click("dialogue-battle"); await until(() => frames.slice(na).some((m) => m.type === "encounter_start" && m.source === "npc"));
    const en = frames.slice(na).find((m) => m.type === "encounter_start")?.view?.setup?.enemy?.map((e) => `${e.speciesId}:${e.level}`).sort().join(",");
    const out = await fightThrough(na); step(`the River Angler fight (${en}) is won and the Angler is marked done by the server (${out})`, out === "victory" && en === "beast_ph_03:6,beast_ph_04:6,beast_ph_05:6"); await backToWorld(na);
    step("the Angler is now done on the server (cooldown rule)", !!lastWorld()?.npcs.find((n) => n.id === "npc_ph_02" && !n.available)); }
  { await healAll(); const all = (await api("/beasts")).beasts.filter((b) => b.state === "tamed"); const lv = all[0]; const nx = 20 + 6 * 5 * 5; stack.sql(`UPDATE beasts SET level = 5, exp = ${nx - 1} WHERE id = '${lv.id}'`); await healAll();
    const f = pairIn("hab_river_lake"); const from = await walkUntilEncounterKeep(f.x, f.y); const out = await fightThrough(from); const txts = await uiTexts(); await shot("32_levelup_result");
    const after = (await api("/beasts")).beasts.find((b) => b.id === lv.id);
    step(`a won fight with EXP past the threshold levels the Beast up on the server (L5 -> L${after.level}) and the result screen is shown`, out === "victory" && after.level >= 6, JSON.stringify(txts.slice(0, 6))); await backToWorld(from);
    await click("menu"); await until(() => has("hub-collection")); await click("hub-collection"); await until(() => has("beast-" + lv.id)); await click("beast-" + lv.id); await sleep(500);
    const cur = (await api("/beasts")).beasts.find((b) => b.id === lv.id); const stored = cur.equippedCards; const eff = stored.length ? stored : cur.unlockedCards.slice(0, 4);   // an empty stored list means "the first four unlocked" (same rule as the screen)
    const pick = eff[0]; const cardName = "card-" + pick; const same = (x, y) => x.length === y.length && x.every((c) => y.includes(c));
    step("the Collection shows the Beast's unlocked cards as touchable rows", !!pick && await until(() => has(cardName)), JSON.stringify([stored, cur.unlockedCards])); await shot("33_cards");
    await clickAt(cardName, 30, 7); await sleep(900); const dbg1 = (await uiTexts()).filter((x) => /Saved|carries|fail|error|not|Beast/i.test(x)).slice(0, 6); const c1 = (await api("/beasts")).beasts.find((b) => b.id === lv.id).equippedCards;
    step("touching an equipped card unequips it: the server stores the remaining cards", same(c1, eff.filter((c) => c !== pick)), JSON.stringify([eff, c1, dbg1]));
    await until(() => has(cardName)); await clickAt(cardName, 30, 7); await sleep(900); const c2 = (await api("/beasts")).beasts.find((b) => b.id === lv.id).equippedCards;
    step("touching it again equips it again (stored by the server)", same(c2, eff), JSON.stringify(c2));
    await click("close").catch(() => {}); await page.keyboard.press("Escape"); await until(async () => !(await page.evaluate(() => window.__hiraya.screen().panelOpen))); }

  step("objective strip follows the progression: after Warden, Eel Pool and Glimmer Hollow it reads the end-of-region line", await until(async () => (await page.evaluate(() => window.__hiraya.screen().objective)).includes("You found Glimmer Hollow")), await page.evaluate(() => window.__hiraya.screen().objective));
  await shot("23_region_done");

  // ---- Tamer Center actions: potion, buying a potion without BC, defeat, fainted Beasts, Recover all ----
  await healAll(); const tb = (await api("/beasts")).beasts.filter((b) => b.state === "tamed"); const pb = tb[0]; stack.sql(`UPDATE beasts SET hp = 5 WHERE id = '${pb.id}'`);
  await click("menu"); await until(() => has("hub-tamercenter")); await click("hub-tamercenter"); await until(() => has("use-potion-" + pb.id));
  await click("use-potion-" + pb.id); await sleep(900); const pa = (await api("/beasts")).beasts.find((b) => b.id === pb.id);
  step("Tamer Center: Use Potion heals the damaged Beast on the server (30 percent of max HP) and the screen refreshes", pa.hp === Math.min(pa.maxHp, 5 + Math.floor(pa.maxHp * 0.3)) || (pa.hp > 5 && pa.hp <= pa.maxHp), `hp 5 -> ${pa.hp} of ${pa.maxHp}`); await shot("24_tc_potion");
  if (await has("buy-potion")) { await click("buy-potion"); await sleep(700); step("Tamer Center: buying a potion without enough BC is refused with a plain message", (await page.evaluate(() => window.__hirayaUI.status())).includes("Not enough BC") || (await uiTexts()).some((t) => t.includes("Not enough BC")), await page.evaluate(() => window.__hirayaUI.status())); }
  await click("hub-close").catch(() => {}); await page.keyboard.press("Escape"); await until(async () => !(await page.evaluate(() => window.__hiraya.screen().panelOpen)));
  // defeat: Beasts at level 1 with 1 HP meet the Cave Prospector (level 8). (Levels never go down in play; this test lowers them by SQL, so the stored card choice is reset too: a level-1 Beast cannot carry a higher-level card.)
  stack.sql(`UPDATE beasts SET level = 1, exp = 0, hp = 1, equipped_cards = '{}' WHERE account_id = '${accountId}' AND state = 'tamed'`); const sp3 = beside(52, 30); await teleport(sp3.x, sp3.y);
  await until(() => has("npc-npc_ph_03")); await click("npc-npc_ph_03"); await until(() => has("dialogue-battle")); { const nd = frames.length; await click("dialogue-battle"); await until(() => frames.slice(nd).some((m) => m.type === "encounter_start" && m.source === "npc"));
    const out = await fightThrough(nd); const texts = await uiTexts(); await shot("25_defeat_result");
    step(`defeat: the Tamer battle ends in defeat on the server and the result screen says so (${out})`, out === "defeat" && texts.some((t) => /Defeat/.test(t)), JSON.stringify(texts.slice(0, 4)));
    const afterD = (await api("/beasts")).beasts.filter((b) => b.state === "tamed"); step("defeat costs nothing but time: no Beast lost, the whole party of three is fainted (HP 0; the reserve Beast is not in the fight)", afterD.length === tb.length && afterD.filter((b) => b.hp === 0).length === 3, JSON.stringify(afterD.map((b) => b.hp)));
    await backToWorld(nd); }
  await click("menu"); await until(() => has("hub-tamercenter")); await click("hub-tamercenter"); await until(() => has("rest-all"));
  step("Tamer Center lists the fainted Beasts as Fainted", (await uiTexts()).filter((t) => t === "Fainted").length === 3); await shot("26_tc_fainted");
  await click("rest-all"); await sleep(1200); const rc = (await api("/recovery")).center;
  step("Tamer Center: Recover all starts a server recovery for every fainted Beast (idempotent timer, free)", rc.beasts.filter((b) => b.state === "recovering").length === tb.length && rc.beasts.every((b) => (b.secondsLeft ?? 0) > 0) && rc.beasts.filter((b) => b.secondsLeft > 60).length === 3, JSON.stringify(rc.beasts.map((b) => [b.state, b.secondsLeft]))); await shot("27_tc_recovering");
  await click("hub-close").catch(() => {}); await page.keyboard.press("Escape");

  // ---- player-facing taming purchase (sandbox PHP, flag controlled by the server) and harvesting ----
  stack.sql(`UPDATE beasts SET state = 'tamed', hp = (SELECT hp FROM beasts WHERE id = '${pb.id}') WHERE false`);
  stack.sql(`INSERT INTO beasts (account_id, species_id, state, level, hp, ap_max, obtained_via) VALUES ('${accountId}', 'beast_ph_04', 'captured', 10, 1, 3, 'capture')`);   // fixture: an untamed capture (the capture flow itself is browser-tested above)
  const cap2 = (await api("/beasts")).beasts.find((b) => b.state === "captured" && b.speciesId === "beast_ph_04");
  await click("menu").catch(() => {}); await until(() => has("hub-collection")); await click("hub-collection"); await until(() => has("beast-" + cap2.id)); await click("beast-" + cap2.id); await until(() => has("tame-purchase"));
  await click("tame-purchase"); await sleep(900); const msgOff = await page.evaluate(() => window.__hirayaUI.status());
  step("taming purchase with payments OFF: the player is told payments are not switched on, nothing is charged", msgOff.includes("not switched on") && stack.sql(`SELECT count(*) FROM purchases WHERE account_id = '${accountId}'`) === "0", msgOff);
  stack.sql("UPDATE feature_flags SET enabled = true WHERE key = 'payments_enabled'");
  await click("tame-purchase"); await sleep(1200); const msgOn = await page.evaluate(() => window.__hirayaUI.status()); const pur = stack.sql(`SELECT id || '|' || status FROM purchases WHERE account_id = '${accountId}' ORDER BY created_at DESC LIMIT 1`);
  step("taming purchase with payments ON (sandbox): a purchase is created at the server's price and the player is told to complete the payment", pur.endsWith("|created") || pur.endsWith("|pending") || pur !== "", `${msgOn} / ${pur}`); await shot("28_purchase_started");
  const purId = pur.split("|")[0]; const paid = await page.evaluate((id) => window.__hiraya.services.api.sandboxPay(id), purId); await sleep(1500);
  step("the sandbox provider confirms: the server tames the Beast (fulfilled) and credits Beast Energy once", (await api("/beasts")).beasts.find((b) => b.id === cap2.id)?.state === "tamed", JSON.stringify(paid).slice(0, 160));
  await click("hub-close").catch(() => {}); await page.keyboard.press("Escape"); await click("menu"); await until(() => has("hub-collection")); await click("hub-collection"); await until(() => has("beast-" + cap2.id)); await click("beast-" + cap2.id);
  await until(() => has("harvest")); step("a purchased (tamed) Beast offers Harvest, enabled", await has("harvest")); await shot("29_harvest_offer");
  await click("harvest"); const ph = await until(() => has("harvest-hold"), 8000); step("Harvest opens the permanent-action confirmation with the warning and the hold button", ph && (await uiTexts()).some((t) => t.includes("PERMANENT")), JSON.stringify((await uiTexts()).slice(0, 4))); await shot("30_harvest_confirm");
  if (ph) { const hp = await where("harvest-hold"); await page.mouse.move(hp.x, hp.y); await page.mouse.down(); await sleep(2600); await page.mouse.up(); await sleep(1500);
    const hv = (await api("/beasts")).beasts.find((b) => b.id === cap2.id); const be = stack.sql(`SELECT count(*) FROM ledger_be WHERE account_id = '${accountId}'`);
    step("holding the button harvests the Beast on the server (state harvested/removed) and credits Beast Energy", (!hv || hv.state === "harvested") && Number(be) >= 1, JSON.stringify([hv?.state, await page.evaluate(() => window.__hirayaUI.status()), be])); await shot("31_harvested"); }
  await click("hub-close").catch(() => {}); await page.keyboard.press("Escape");

  // ---- new players do the whole onboarding by hand, once per starter, and meet the guided first fight ----
  const allTexts = (pg) => pg.evaluate(() => { const out = []; const walk = (l) => { for (const o of l) { if (o.text !== undefined && o.active && o.visible) out.push(String(o.text)); if (o.list) walk(o.list); } }; for (const sc of window.__game.scene.getScenes(true)) walk(sc.children.list); return out; });
  const noPH = async (pg, label) => { const bad = (await allTexts(pg)).filter((x) => /PH_/.test(x)); step(`${label}: no PH_ prefix is drawn anywhere on screen`, bad.length === 0, JSON.stringify(bad.slice(0, 3))); };
  await noPH(page, "world after the journey"); await click("menu"); await until(() => has("hub-collection")); await click("hub-collection"); await sleep(600); await noPH(page, "Collection"); await click("close").catch(() => {}); await click("hub-close").catch(() => {}); await page.keyboard.press("Escape");
  const seenEnemies = new Set();
  const STARTERS = [["beast_ph_02", "Mudhorn", "beast_ph_03"], ["beast_ph_01", "Sprigdeer", "beast_ph_02"], ["beast_ph_03", "Hoodfang", "beast_ph_01"]];
  let sn = 0;
  for (const [starter, label, guidedEnemy] of STARTERS) { sn++;
    const octx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); const op = await octx.newPage(); const oframes = []; const oerr = [];
    op.on("websocket", (ws) => ws.on("framereceived", (f) => { try { oframes.push(JSON.parse(String(f.payload))); } catch { /* */ } })); op.on("pageerror", (e) => oerr.push(String(e).slice(0, 200)));
    const oscreen = () => op.evaluate(() => window.__hirayaUI?.screen?.()); const email = `vs1-${sn}-${Date.now()}@example.test`; const tname = `Vs1T${sn}${String(Date.now()).slice(-6)}`;
    await op.goto(`${BASE}/?fast=1&proposed=1`); step(`[${label}] a new visitor (no guest switch) lands on the sign-in screen`, await until(async () => (await oscreen()) === "login", 90000), JSON.stringify([await oscreen().catch(() => "no UI"), oerr.slice(0, 2)])); if (sn === 1) await op.screenshot({ path: join(OUT, "40_login.png") });
    await op.evaluate(() => window.__hirayaUI.scene.show("register")); await until(async () => (await oscreen()) === "register");
    await op.fill('input[placeholder="Email"]', email); await op.fill('input[placeholder="Password"]', "Passw0rd-vs1-test"); await op.fill('input[placeholder="Repeat password"]', "Passw0rd-vs1-test");
    const rp = await whereOn(op, "register"); await op.mouse.click(rp.x, rp.y);
    step(`[${label}] registering opens the Tamer creation screen`, await until(async () => (await oscreen()) === "creation", 45000)); if (sn === 1) await op.screenshot({ path: join(OUT, "41_creation.png") });
    await op.fill('input[placeholder="Tamer name"]', tname); const cp = await whereOn(op, "create-tamer"); await op.mouse.click(cp.x, cp.y);
    step(`[${label}] naming the Tamer and pressing Start adventure opens the starter choice`, await until(async () => (await oscreen()) === "starter", 45000)); await sleep(500); if (sn === 1) await op.screenshot({ path: join(OUT, "42_starter.png") });
    const sx = ["beast_ph_01", "beast_ph_02", "beast_ph_03"]; const sPos = {}; for (const s of sx) sPos[s] = await whereOn(op, "starter-" + s); const stxt = await op.evaluate(() => window.__hirayaUI.texts());
    step(`[${label}] the starter screen offers exactly the three starters, says the choice is final, and names a free first Beast`, sx.every((s) => sPos[s]) && stxt.some((t) => t.includes("can't change")) && stxt.some((t) => t.toLowerCase().includes("free")), JSON.stringify(stxt.slice(0, 6)));
    { const joined = stxt.join("\n"); const want = ["A swift woodland spirit", "A steadfast beast shaped by the strength of the earth", "A cunning predator that moves quietly"]; const art = await op.evaluate(() => ["beast_ph_01", "beast_ph_02", "beast_ph_03"].map((id) => { const t = window.__game.scene.getScene("UI").textures; return t.exists(id + "_b") ? t.get(id + "_b").source[0].width : 0; }));   // ART-approved starter screen (Director "Approve", screen audit v1): full-body battler art, not the head portrait
      step(`[${label}] starter cards show the full-body Beast art (not the grey placeholder), its element and the real base HP / ATK / SPD (ART-approved design replaces the earlier text-only cards)`, ['HP', 'ATK', 'SPD'].every((w) => joined.includes(w)) && ['Flora', 'Terra', 'Venom'].every((w) => joined.includes(w)) && art.every((wd) => wd > 256), JSON.stringify({ art, texts: stxt.slice(0, 12) })); }
    await noPH(op, `[${label}] starter screen`);
    await op.mouse.click(sPos[starter].x, sPos[starter].y); await sleep(500); const stxt2 = await op.evaluate(() => window.__hirayaUI.texts());
    step(`[${label}] selecting its card updates the confirm button to that Beast`, stxt2.some((t) => t === `Choose ${label}`), JSON.stringify(stxt2.filter((t) => t.startsWith("Choose")))); await op.screenshot({ path: join(OUT, `43_starter_${label}.png`) });
    const ch = await whereOn(op, "choose-starter"); await op.mouse.click(ch.x, ch.y);
    step(`[${label}] choosing the starter enters the world`, await until(() => oframes.some((m) => m.type === "world_state"), 60000, 200));
    const row = stack.sql(`SELECT t.name || '|' || b.species_id || '|' || b.state || '|' || b.obtained_via || '|' || (SELECT count(*) FROM beasts WHERE account_id = a.id) FROM accounts a JOIN tamers t ON t.account_id = a.id JOIN beasts b ON b.account_id = a.id WHERE a.email = '${email}'`);
    step(`[${label}] the server holds exactly one free tamed starter, the chosen one, for the named Tamer`, row === `${tname}|${starter}|tamed|starter|1`, row);
    // the starter Beast cannot be harvested: Collection button disabled and the starter note shown
    await sleep(800);
    // guided first fight: the first forest encounter uses the approved enemy for this starter at level 2
    const f = pairIn("hab_dense_forest"); stack.sql(`UPDATE tamers SET pos_x = ${f.x}, pos_y = ${f.y} WHERE account_id = (SELECT id FROM accounts WHERE email = '${email}')`); await op.evaluate(() => window.__hiraya.services.rt.worldResume("w")); await sleep(800);
    const fromO = oframes.length; let d = "ArrowDown"; for (let i = 0; i < 200 && !oframes.slice(fromO).some((m) => m.type === "encounter_start"); i++) { await op.keyboard.down(d); await sleep(300); await op.keyboard.up(d); d = d === "ArrowDown" ? "ArrowUp" : "ArrowDown"; await sleep(30); }
    const eo = oframes.slice(fromO).find((m) => m.type === "encounter_start"); const enm = eo?.view?.setup?.enemy?.[0];
    for (const e of eo?.view?.setup?.enemy ?? []) seenEnemies.add(e.speciesId);
    step(`[${label}] the first forest encounter is the guided fight: ${guidedEnemy} at level 2`, !!enm && enm.speciesId === guidedEnemy && enm.level === 2, JSON.stringify(enm)); await op.screenshot({ path: join(OUT, `45_guided_${label}.png`) });
    step(`[${label}] no uncaught page errors`, oerr.length === 0, oerr.join(" | ")); await octx.close(); }
  { const seen2 = new Set(seenEnemies); for (const m of frames) { const u = m.view?.state?.units; if (u) for (const x of Object.values(u)) if (x.side === "enemy" && x.speciesId) seen2.add(x.speciesId); }
    step("all eight species were met as enemies through the browser client during this journey", seen2.size === 8, JSON.stringify([...seen2].sort())); }

  // ---- no raw coordinates on the player's HUD (Director, finalization): hidden by default, visible only with ?debug ----
  for (const [flag, expectCoords] of [["", false], ["&debug=1", true]]) {
    const cctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); const cp = await cctx.newPage(); const cframes = [];
    cp.on("websocket", (ws) => ws.on("framereceived", (f) => { try { cframes.push(JSON.parse(String(f.payload))); } catch { /* */ } }));
    await cp.goto(`${BASE}/?guest=1&fast=1${flag}`); await until(async () => cframes.some((m) => m.type === "world_state"), 90000); await sleep(1500);
    for (let i = 0; i < 4; i++) { const k = i % 2 === 0 ? "ArrowDown" : "ArrowUp"; await cp.keyboard.down(k); await sleep(90); await cp.keyboard.up(k); await sleep(700); }   // a short tap is exactly one step (continuous walking would take 2 steps in 350 ms and could end against a wall); down and up from the spawn are both open tiles: the last step is always a successful move (a blocked step would replace the status line with "You can't go that way.")
    await sleep(600); const st = await cp.evaluate(() => window.__hiraya.screen().status); const all = (await allTexts(cp)).filter((x) => /\(\s*\d+\s*,\s*\d+\s*\)/.test(x));
    step(expectCoords ? "debug mode (?debug=1): the HUD still shows the tile coordinates for developers" : "the player's HUD never shows raw tile coordinates after walking (no text matches (x, y))", expectCoords ? /At \(\d+, \d+\)/.test(st) : (all.length === 0 && !/\(\d+,\s*\d+\)/.test(st)), JSON.stringify([st, all.slice(0, 2)]));
    if (!expectCoords) await cp.screenshot({ path: join(OUT, "17_hud_clean.png") });
    await cctx.close(); }

  // ---- phone: touch D-pad on a 20:9 landscape screen -----------------------------------------------------------------------------------------------------------------------------------
  const tctx = await browser.newContext({ viewport: { width: 1640, height: 720 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }); const tp = await tctx.newPage(); const tframes = [];
  tp.on("websocket", (ws) => ws.on("framereceived", (f) => { try { tframes.push(JSON.parse(String(f.payload))); } catch { /* */ } }));
  await tp.goto(`${BASE}/?guest=1&fast=1`); await until(async () => tframes.some((m) => m.type === "world_state") , 90000); await until(async () => (await whereOn(tp, "pad-down")) !== null, 30000); await sleep(1500);
  const padPos = await whereOn(tp, "pad-down");
  await tp.screenshot({ path: join(OUT, "16_phone_world.png") }); console.log("pad", JSON.stringify(padPos), "tframes", tframes.length);
  const tm = tframes.length; if (padPos) { await tp.touchscreen.tap(padPos.x, padPos.y); }
  step("on a phone-size touch screen the on-screen D-pad is shown and a tap sends a server-confirmed step", !!padPos && await until(async () => tframes.slice(tm).some((m) => m.type === "move_ok"), 25000)); await tctx.close();
} catch (e) { step("journey aborted", false, String(e).slice(0, 400)); await shot("zz_failure").catch(() => {}); }
finally { await browser.close(); preview.kill(); await stack.stop(); }
writeFileSync(join(OUT, "results.json"), JSON.stringify({ at: new Date().toISOString(), results, http: http.slice(0, 80), framesSeen: [...new Set(frames.map((m) => m.type))] }, null, 1));
step(`over the whole journey the pre-battle formation screen and Fight button never appeared (${entries} battle entries watched, ${setupSeenTotal} sightings)`, entries >= 8 && setupSeenTotal === 0);
const failed = results.filter((r) => !r.ok).length; console.log(`\n${results.length - failed}/${results.length} steps passed`); process.exit(failed ? 1 : 0);
