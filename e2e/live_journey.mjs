// ENG: DES staging_journey.mjs pointed at a DEPLOYED URL. Env: LIVE_URL (https origin), LIVE_DB (Postgres URL of the staging database, readable from this machine). Browser traffic goes through HTTPS_PROXY when set, certificate errors ignored (container proxy). Not for CI.
// Journey against the STAGING CONFIGURATION: the production client (dist/, no test tools) served by tools/serve.ts, a real backend stack with guest registration OFF and demo taming OFF.
// A new player does it by hand: register, create the Tamer, choose a starter, walk, meet a wild Beast, fight it to the server's result, reload and come back.
// It does NOT cover capture/taming (no demo switch in staging; the purchase path needs payments), card-by-card effects, or the NPC chain: those run in e2e/journey.mjs on the test build.
// Run: npm run build && node e2e/staging_journey.mjs [--out e2e/out_staging]
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
import pg from "pg";
const pw = createRequire(import.meta.url)("playwright"); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const outIdx = process.argv.indexOf("--out"); const OUT = outIdx > 0 ? process.argv[outIdx + 1] : "e2e/out_staging"; mkdirSync(OUT, { recursive: true });
const results = []; const step = (n, ok, d = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  - " + d : ""}`); return ok; };
const until = async (p, ms = 30000, every = 150) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await p()) return true; } catch { /* busy */ } await sleep(every); } try { return !!(await p()); } catch { return false; } };
const BASE = process.env.LIVE_URL;   // the DEPLOYED Cloudflare URL; the game server database is on this machine, so fixtures/assertions read it directly
const DB = process.env.LIVE_DB;
const sql = async (q) => { const c = new pg.Client({ connectionString: DB }); await c.connect(); const r = await c.query(q); await c.end(); return r.rows; };
const chromePath = existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined;
const browser = await pw.chromium.launch({ proxy: { server: process.env.HTTPS_PROXY }, ...(chromePath ? { executablePath: chromePath } : {}), args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 720 } }); const page = await ctx.newPage(); const frames = [], errs = [];
page.on("websocket", (ws) => ws.on("framereceived", (f) => { try { frames.push(JSON.parse(String(f.payload))); } catch { /* */ } })); page.on("pageerror", (e) => errs.push(String(e).slice(0, 200))); page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 200)); });
const whereOn = (pg, name) => pg.evaluate((name) => { const g = window.__game; if (!g) return null; const find = (l) => { for (const o of l) { if (o.name === name && o.active && o.visible) return o; if (o.list) { const r = find(o.list); if (r) return r; } } return null; };
  for (const sc of g.scene.getScenes(true)) { const o = find(sc.children.list); if (!o) continue; let root = o; while (root.parentContainer) root = root.parentContainer; const sf = root.scrollFactorX ?? 1; const m = o.getWorldTransformMatrix(); const cam = sc.cameras.main; const p = cam.matrix.transformPoint(m.tx - cam.scrollX * sf, m.ty - cam.scrollY * (root.scrollFactorY ?? 1)); return { x: p.x, y: p.y }; } return null; }, name);
const where = (n) => whereOn(page, n); const has = async (n) => (await where(n)) !== null; const click = async (n) => { const p = await where(n); if (!p) throw new Error("no such object on screen: " + n); await page.mouse.click(p.x, p.y); };
const screen = () => page.evaluate(() => window.__hirayaUI?.screen?.()); const texts = () => page.evaluate(() => { const out = []; const walk = (l) => { for (const o of l) { if (o.text !== undefined && o.active && o.visible && o.alpha > 0.05) out.push(String(o.text)); if (o.list) walk(o.list); } }; for (const sc of window.__game.scene.getScenes(true)) walk(sc.children.list); return out; });
const email = `staging-${Date.now()}@example.test`; const tname = `Stg${String(Date.now()).slice(-7)}`;
try {
  await page.goto(`${BASE}/?fast=1`);
  step("the staging client opens on the sign-in screen (no guest entry, no test tools)", await until(async () => (await screen()) === "login", 90000));
  const title = await page.title(); const body = await page.evaluate(() => document.body.innerText); step("the page is the production client: no 'TEST BUILD' title or corner tag", !/TEST BUILD/i.test(title + body), title);
  const n0 = (await sql("select count(*)::int n from accounts"))[0].n; await page.goto(`${BASE}/?guest=1&fast=1`); const gl = await until(async () => (await screen()) === "login", 90000); await sleep(2500); step("guest entry is refused: ?guest=1 still shows sign-in and no account is created", gl && (await screen()) === "login" && (await sql("select count(*)::int n from accounts"))[0].n === n0); errs.length = 0;   // the refused guest request logs one expected 403 in the browser console
  await page.evaluate(() => window.__hirayaUI.scene.show("register")); await until(async () => (await screen()) === "register");
  await page.fill('input[placeholder="Email"]', email); await page.fill('input[placeholder="Password"]', "Passw0rd-staging-test"); await page.fill('input[placeholder="Repeat password"]', "Passw0rd-staging-test"); await click("register");
  step("registering opens Tamer creation", await until(async () => (await screen()) === "creation", 45000)); await page.fill('input[placeholder="Tamer name"]', tname); await click("create-tamer");
  step("naming the Tamer opens the starter choice", await until(async () => (await screen()) === "starter", 45000)); await sleep(500);
  await click("starter-beast_ph_01"); await sleep(400); await click("choose-starter");
  step("choosing Sprigdeer enters the world", await until(() => frames.some((m) => m.type === "world_state"), 60000)); await sleep(1500);
  const row = (await sql(`select t.name, b.species_id, b.state, b.obtained_via, (select count(*)::int from beasts where account_id = a.id) n from accounts a join tamers t on t.account_id = a.id join beasts b on b.account_id = a.id where a.email = '${email}'`))[0];
  step("the server holds one free tamed starter for the new Tamer", row?.species_id === "beast_ph_01" && row.state === "tamed" && row.obtained_via === "starter" && row.n === 1, JSON.stringify(row));
  step("no demo-tame object exists anywhere in the staging client", !(await has("demo-tame")));
  await page.screenshot({ path: join(OUT, "01_world.png") });
  for (let i = 0; i < 3; i++) { await page.keyboard.down("ArrowRight"); await sleep(350); await page.keyboard.up("ArrowRight"); await sleep(250); }
  const wt = (await texts()).filter((x) => /PH_|\(\s*\d+\s*,\s*\d+\s*\)/.test(x)); step("no PH_ prefix and no raw coordinates on screen after walking", wt.length === 0, JSON.stringify(wt));
  // wild fight by hand: walk in the forest until the server rolls an encounter; the fight is played with the real buttons
  const acct = (await sql(`select id from accounts where email = '${email}'`))[0].id;
  await sql(`update tamers set pos_x = 20, pos_y = 30 where account_id = '${acct}'`); await page.reload(); await until(() => frames.some((m) => m.type === "world_state"), 60000); await sleep(1500);
  const from = frames.length; let d = "ArrowDown"; for (let i = 0; i < 250 && !frames.slice(from).some((m) => m.type === "encounter_start"); i++) { await page.keyboard.down(d); await sleep(300); await page.keyboard.up(d); d = d === "ArrowDown" ? "ArrowUp" : "ArrowDown"; await sleep(30); }
  const es = frames.slice(from).find((m) => m.type === "encounter_start"); step("walking in the forest triggers a server-rolled wild encounter", !!es && es.source === "habitat", JSON.stringify(es?.habitat));
  await until(() => has("fight"), 30000); await page.screenshot({ path: join(OUT, "02_prefight.png") }); await click("fight"); await until(async () => (await has("action-basic")) || (await has("action-defend")), 30000);
  for (let g = 0; g < 300 && !(await has("continue")); g++) {
    const names = await page.evaluate(() => { const out = []; const walk = (l) => { for (const o of l) { if ((o.name?.startsWith("target-") || o.name?.startsWith("option-")) && o.active && o.visible) out.push(o.name); if (o.list) walk(o.list); } }; for (const sc of window.__game.scene.getScenes(true)) walk(sc.children.list); return out; });
    if (names.length) { await click(names[0]); await sleep(100); continue; }
    const cn = await page.evaluate(() => { const b = window.__game.scene.getScene("Battle"); const o = b.children.list.flatMap((x) => x.list ?? [x]).find((x) => x.name?.startsWith("card-")); return o?.name ?? null; });
    if (cn) { const p = await where(cn); if (p) { await page.mouse.click(p.x, p.y); await sleep(150); continue; } }
    if (await has("action-basic")) { await click("action-basic"); await sleep(150); continue; } await sleep(200);
  }
  const end = [...frames].reverse().find((m) => m.type === "battle_events" && m.view?.status === "ended"); const outcome = end?.view?.result?.outcome;
  step(`the wild fight ends with a server result shown on screen (${outcome})`, !!outcome && (await has("continue"))); await page.screenshot({ path: join(OUT, "03_result.png") });
  const rc = (await texts()).filter((x) => /PH_/.test(x)); step("no PH_ prefix on the battle result screen", rc.length === 0); await click("continue"); await until(() => frames.some((m, i) => i > from && m.type === "world_state"), 30000); await sleep(800);
  // persistence: reload the page, the session and progress come back
  const before = (await sql(`select level, exp, hp from beasts where account_id = '${acct}'`))[0]; await page.reload(); step("reloading the page returns the signed-in player to the world (session persisted)", await until(async () => (await screen()) !== "login" && frames.filter((m) => m.type === "world_state").length > 1, 60000));
  const after = (await sql(`select level, exp, hp from beasts where account_id = '${acct}'`))[0]; step("the Beast's level, EXP and HP are unchanged by the reload (server state)", JSON.stringify(before) === JSON.stringify(after), JSON.stringify([before, after]));
  step("no uncaught page or console errors", errs.length === 0, errs.slice(0, 3).join(" | "));
} catch (e) { step("journey aborted", false, String(e).slice(0, 300)); await page.screenshot({ path: join(OUT, "zz_failure.png") }).catch(() => {}); }
await browser.close(); const bad = results.filter((x) => !x).length; console.log(`${results.length - bad}/${results.length} steps passed`); process.exit(bad ? 1 : 0);
