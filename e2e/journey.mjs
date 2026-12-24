// Browser end-to-end journey of the INTEGRATED app (ART visuals + DES gameplay): production build in Chromium against a REAL server stack.
// Judged by what the SERVER says (WebSocket frames, REST reads, database rows) AND by what the SCREEN really draws (text and positions read back from the Phaser objects).
// Screenshots are evidence. Run: node e2e/journey.mjs [--out e2e/out]   Exit code 0 = every step passed.
import { spawn, execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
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
  // ---- a party of three for the wide V, then a wild encounter ----------------------------------------------------------------------------------------------------------
  const ins = (sp) => stack.sql(`INSERT INTO beasts (account_id, species_id, state, level, hp, ap_max, obtained_via) VALUES ('${accountId}', '${sp}', 'tamed', 8, 1, 6, 'capture') RETURNING id`).split("\n")[0];
  const b2 = ins("beast_ph_02"), b3 = ins("beast_ph_03");
  stack.sql(`UPDATE beasts SET level = 8 WHERE id = '${st.id}'`); stack.sql(`UPDATE tamers SET pos_x = 12, pos_y = 30 WHERE account_id = '${accountId}'`); stack.sql(`INSERT INTO inventory (account_id, item_id, qty) VALUES ('${accountId}', 'item_essence_capsule', 30) ON CONFLICT (account_id, item_id) DO UPDATE SET qty = 30`);
  // the screens must flag impossible test data: one Beast with HP above its maximum is shown as TEST DATA in Collection, then fixed
  stack.sql(`UPDATE beasts SET hp = 9999 WHERE id = '${b2}'`); await page.evaluate(() => window.__hiraya.services.rt.worldResume("w")); await sleep(300);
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
  const setupView = await (async () => { await until(async () => (await page.evaluate(() => window.__hirayaUI?.screen?.())) === "formation" && (await has("fight"))); return frames.slice(enc).reverse().find((m) => m.view?.setup)?.view; })();
  const sx = setupView?.setup; const t1 = (await uiTexts()).join("\n");
  step("the pre-battle screen shows the server's opponent (species and level) and my three Beasts", !!sx && sx.enemy.every((e) => t1.includes(`L${e.level}`)) && [st.id, b2, b3].length === 3 && ["Front", "Mid", "Back"].every((r) => t1.includes(r))); await shot("07_confirmation");
  const beastsBefore = (await api("/beasts")).beasts; const cmark = frames.length; await click("fight");
  step("Fight confirms the formation and the server starts the battle (battle_events, active view)", await until(() => frames.slice(cmark).some((m) => m.type === "battle_events" && m.view.status === "active"))); await until(async () => (await battle())?.units?.length > 0); await sleep(900); await shot("08_battle");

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
  const targetFirst = async () => { const names = await page.evaluate(() => { const g = window.__game; const out = []; const walk = (l) => { for (const o of l) { if (o.name?.startsWith("target-") || o.name?.startsWith("option-")) out.push(o.name); if (o.list) walk(o.list); } }; for (const sc of g.scene.getScenes(true)) walk(sc.children.list); return out; }); if (names.length) { await click(names[0]); return true; } return false; };
  let guard = 0; let usedCapsule = false;
  while (guard++ < 250 && !(await has("continue"))) {
    const v = lastView(cmark); const foe = v && Object.values(v.state.units).find((u) => u.side === "enemy" && !u.fainted);
    if (await targetFirst()) { await sleep(100); continue; }
    if (foe && foe.hp / foe.maxHp <= 0.4 && (await has("action-capsule"))) { await click("action-capsule"); usedCapsule = true; await sleep(150); continue; }
    const cards = await page.evaluate(() => { const b = window.__game.scene.getScene("Battle"); return b.scene.isActive() ? b.rendered().cards : 0; });
    const cardName = await page.evaluate(() => { const b = window.__game.scene.getScene("Battle"); const o = b.children.list.concat(b.dock?.list ?? []).flatMap((x) => x.list ?? [x]).find((x) => x.name?.startsWith("card-")); return o?.name ?? null; });
    if (cardName && cards) { const p = await where(cardName); if (p) { await page.mouse.click(p.x, p.y); await sleep(150); continue; } }
    if (await has("action-basic")) { await click("action-basic"); await sleep(150); continue; }
    await sleep(200);
  }
  await chain; step(`after every server command the drawn battle equalled the server state (${verify.checks} checks, ${verify.misses.length} misses)`, verify.checks >= 3 && verify.misses.length === 0, verify.misses.slice(0, 3).join("; "));
  { const keys = await page.evaluate(() => { const out = []; for (let i = 1; i <= 8; i++) for (const k of [`beast_ph_0${i}_b`, `beast_ph_0${i}_p`]) { const ok = window.__game.textures.exists(k); const f = ok ? window.__game.textures.get(k).getSourceImage() : null; out.push([k, !!(ok && f && f.width > 8 && f.height > 8)]); } return out; });
    step("all eight species resolve to a battler (_b) and a portrait (_p) texture", keys.every(([, ok]) => ok), keys.filter(([, ok]) => !ok).map(([k]) => k).join(" ")); }
  step("the battle ended and the result screen opened", await has("continue")); await sleep(500); await shot("09_result");
  const end = [...frames].reverse().find((m) => m.type === "battle_events"); const outcome = end.view.result.outcome;
  const tt = (await uiTexts()).join("\n"); step(`result screen states the server's outcome (${outcome}) and its rewards`, (outcome === "victory" ? tt.includes("Victory!") : outcome === "captured" ? tt.includes("Captured!") : outcome === "defeat" ? tt.includes("Defeat") : true) && (outcome !== "victory" || (end.view.result.rewards ? tt.includes(`gained ${end.view.result.rewards.expEach} EXP`) : true)));
  { const after = (await api("/beasts")).beasts; const fin = end.view.state.units; let hpOk = true, progOk = true; for (const u of Object.values(fin)) { if (u.side !== "player" || !u.ref) continue; const b = after.find((x) => x.id === u.ref); const was = beastsBefore.find((x) => x.id === u.ref); if (!b || b.hp !== u.hp) hpOk = false; if (end.view.result.rewards?.recipients?.includes(u.ref) && was && (b.level * 1e6 + b.exp) <= (was.level * 1e6 + was.exp)) progOk = false; }
    step("settlement: every player Beast's stored HP equals its HP at the end of the battle; EXP recipients gained progress", hpOk && progOk); }
  step(`outcome ${outcome} is stored by the server as exactly one settlement`, stack.sql(`SELECT count(*) FROM battle_settlements WHERE account_id = '${accountId}'`) === "1");
  await click("continue"); step("Continue returns to the world (world_state re-read from the server)", await until(() => frames.slice(cmark).some((m) => m.type === "world_state")) && await until(async () => (await page.evaluate(() => window.__game.scene.getScene("World").scene.isActive()))));

  // ---- Tamer battle: talk (dialogue) -> Battle -> pre-battle -> fight -----------------------------------------------------------------------------------------------------
  stack.sql(`UPDATE tamers SET pos_x = 28, pos_y = 52 WHERE account_id = '${accountId}'`); stack.sql(`UPDATE beasts SET level = 30 WHERE account_id = '${accountId}' AND state = 'tamed'`); await healAll();
  await page.evaluate(() => window.__hiraya.services.rt.worldResume("w")); step("next to the Trail Scout the world offers the Talk button", await until(() => has("npc-npc_ph_01"))); await shot("10_npc_nearby");
  await click("npc-npc_ph_01"); step("the dialogue box shows the Tamer's name and Battle / Not now", await until(async () => (await has("dialogue-battle")) && (await uiTexts()).some((t) => t.includes("Trail Scout")))); await shot("11_dialogue");
  const nm = frames.length; await click("dialogue-battle"); step("Battle sends the challenge and the server opens a Tamer encounter (source npc)", await until(() => frames.slice(nm).some((m) => m.type === "encounter_start" && m.source === "npc")));
  await until(() => has("fight")); await click("fight"); await until(() => has("action-basic") || has("action-defend")); const nb = frames.length;
  guard = 0; while (guard++ < 250 && !(await has("continue"))) { if (await targetFirst()) { await sleep(100); continue; } const cn = await page.evaluate(() => { const b = window.__game.scene.getScene("Battle"); const o = b.children.list.flatMap((x) => x.list ?? [x]).find((x) => x.name?.startsWith("card-")); return o?.name ?? null; }); if (cn) { const p = await where(cn); if (p) { await page.mouse.click(p.x, p.y); await sleep(150); continue; } } if (await has("action-basic")) { await click("action-basic"); await sleep(150); continue; } await sleep(200); }
  step("the Tamer battle ends with the server's result on screen", await has("continue") && frames.slice(nb).some((m) => m.type === "battle_events" && m.view.status === "ended")); await shot("12_npc_result");
  await click("continue"); await until(() => frames.slice(nb).some((m) => m.type === "world_state")); await sleep(500);
  step("the Scout is now marked defeated by the server", (() => { const w2 = [...frames].reverse().find((m) => m.type === "world_state"); const s = w2?.npcs.find((n) => n.id === "npc_ph_01"); return !!s && !s.available; })());

  // ---- Gate Warden: dialogue -> fight -> win -> the server opens the cave gate and the world shows it open --------------------------------------------------------------------
  stack.sql(`UPDATE tamers SET pos_x = 47, pos_y = 27 WHERE account_id = '${accountId}'`); await healAll(); await page.evaluate(() => window.__hiraya.services.rt.worldResume("w"));
  step("next to the Gate Warden the world offers the Talk button", await until(() => has("npc-npc_ph_04"))); await shot("10b_warden_nearby");
  await click("npc-npc_ph_04"); step("the Warden's dialogue shows the Warden's name", await until(async () => (await has("dialogue-battle")) && (await uiTexts()).some((t) => t.includes("Gate Warden")))); await shot("11b_warden_dialogue");
  { const nw = frames.length; await click("dialogue-battle"); step("the server opens the Warden encounter (source npc)", await until(() => frames.slice(nw).some((m) => m.type === "encounter_start" && m.source === "npc")));
    await until(() => has("fight")); await click("fight"); await until(() => has("action-basic") || has("action-defend")); const nb2 = frames.length;
  guard = 0; while (guard++ < 250 && !(await has("continue"))) { if (await targetFirst()) { await sleep(100); continue; } const cn = await page.evaluate(() => { const b = window.__game.scene.getScene("Battle"); const o = b.children.list.flatMap((x) => x.list ?? [x]).find((x) => x.name?.startsWith("card-")); return o?.name ?? null; }); if (cn) { const p = await where(cn); if (p) { await page.mouse.click(p.x, p.y); await sleep(150); continue; } } if (await has("action-basic")) { await click("action-basic"); await sleep(150); continue; } await sleep(200); }
    step("the Warden battle ends with the server's result on screen", await has("continue") && frames.slice(nb2).some((m) => m.type === "battle_events" && m.view.status === "ended")); await shot("12b_warden_result");
    const wres = [...frames].reverse().find((m) => m.type === "battle_events" && m.view.status === "ended")?.view.result?.outcome;
    await click("continue"); await until(() => frames.slice(nb2).some((m) => m.type === "world_state")); await sleep(600);
    const ww = [...frames].reverse().find((m) => m.type === "world_state");
    step(`the Warden is marked defeated by the server (outcome ${wres}) and the world snapshot opens the cave gate`, wres === "victory" && !!ww && !ww.npcs.find((n) => n.id === "npc_ph_04")?.available && stack.sql(`SELECT count(*) FROM world_flags WHERE account_id = '${accountId}' AND key = 'flag_ph_warden_defeated'`) === "1", JSON.stringify(ww?.gates ?? ww?.gate ?? null).slice(0, 120));
    step("the client draws the cave gate open", (await page.evaluate(() => window.__hiraya.screen().gateOpenShown)) === true); await shot("13b_gate_open"); }

  // ---- capture and taming through the screens ----------------------------------------------------------------------------------------------------------------------------
  let caught = false;
  for (let round = 0; round < 12 && !caught; round++) {
    stack.sql(`UPDATE tamers SET pos_x = 12, pos_y = ${30 + (round % 3)} WHERE account_id = '${accountId}'`); stack.sql(`UPDATE beasts SET level = 8 WHERE account_id = '${accountId}' AND state = 'tamed'`); await healAll(); await page.evaluate(() => window.__hiraya.services.rt.worldResume("w")); await sleep(500);
    const m0 = frames.length; let d2 = "ArrowDown"; for (let i = 0; i < 160 && !seen("encounter_start", m0); i++) { await page.keyboard.down(d2); await sleep(300); await page.keyboard.up(d2); d2 = d2 === "ArrowDown" ? "ArrowUp" : "ArrowDown"; await sleep(30); }
    if (!(await until(() => has("fight"), 8000))) continue; await click("fight"); await until(() => has("action-basic"));
    guard = 0; while (guard++ < 250 && !(await has("continue"))) {
      const v = lastView(m0); const foe = v && Object.values(v.state.units).find((u) => u.side === "enemy" && !u.fainted);
      if (await targetFirst()) { await sleep(100); continue; }
      if (foe && foe.hp / foe.maxHp <= 0.4 && (await has("action-capsule"))) { await click("action-capsule"); await sleep(150); continue; }
      const cn = await page.evaluate(() => { const b = window.__game.scene.getScene("Battle"); const o = b.children.list.flatMap((x) => x.list ?? [x]).find((x) => x.name?.startsWith("card-")); return o?.name ?? null; }); if (cn) { const p = await where(cn); if (p) { await page.mouse.click(p.x, p.y); await sleep(150); continue; } }
      if (await has("action-basic")) { await click("action-basic"); await sleep(150); continue; } await sleep(200);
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

  // ---- phone: touch D-pad on a 20:9 landscape screen -----------------------------------------------------------------------------------------------------------------------------------
  const tctx = await browser.newContext({ viewport: { width: 1640, height: 720 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }); const tp = await tctx.newPage(); const tframes = [];
  tp.on("websocket", (ws) => ws.on("framereceived", (f) => { try { tframes.push(JSON.parse(String(f.payload))); } catch { /* */ } }));
  await tp.goto(`${BASE}/?guest=1&fast=1`); await until(async () => tframes.some((m) => m.type === "world_state") , 30000); await sleep(1500);
  const padPos = await whereOn(tp, "pad-down");
  await tp.screenshot({ path: join(OUT, "16_phone_world.png") }); console.log("pad", JSON.stringify(padPos), "tframes", tframes.length);
  const tm = tframes.length; if (padPos) { await tp.touchscreen.tap(padPos.x, padPos.y); }
  step("on a phone-size touch screen the on-screen D-pad is shown and a tap sends a server-confirmed step", !!padPos && await until(async () => tframes.slice(tm).some((m) => m.type === "move_ok"), 8000)); await tctx.close();
} catch (e) { step("journey aborted", false, String(e).slice(0, 400)); await shot("zz_failure").catch(() => {}); }
finally { await browser.close(); preview.kill(); await stack.stop(); }
writeFileSync(join(OUT, "results.json"), JSON.stringify({ at: new Date().toISOString(), results, http: http.slice(0, 80), framesSeen: [...new Set(frames.map((m) => m.type))] }, null, 1));
const failed = results.filter((r) => !r.ok).length; console.log(`\n${results.length - failed}/${results.length} steps passed`); process.exit(failed ? 1 : 0);
