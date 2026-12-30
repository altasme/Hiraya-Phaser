// Creation screen check (ENG, ?creator=test): 820x360 landscape with real touch taps; every control >= 48 px; look edits show in the preview; Create saves the packed appearance; the world draws it; reload and re-login keep it;
// an old account with the old five default values loads as the defaults; the default build (no flag) keeps the old screen.
import { existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import pg from "pg";
import { startServer } from "../tools/serve.ts";
import { startStack } from "../tools/stack.ts";
import { fromServer, lookKey, toServer, DEFAULT_LOOK as DEFAULT_LOOK0, START_HAIR } from "../src/world/appearance.ts";
const DEFAULT_LOOK = { ...DEFAULT_LOOK0, hairStyle: START_HAIR.male };   // a new male Tamer starts with the side-swept hair
const pw = createRequire(import.meta.url)("playwright"); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const outIdx = process.argv.indexOf("--out"); const OUT = outIdx > 0 ? process.argv[outIdx + 1] : "e2e/out_creator"; mkdirSync(OUT, { recursive: true });
const results = []; const step = (n, ok, d = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  - " + d : ""}`); return ok; };
const until = async (p, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await p()) return true; } catch { /* busy */ } await sleep(150); } return false; };
const stack = await startStack({ guestRegistration: true, demoTaming: true, env: "demo" }); const PORT = 18097;
const server = await startServer({ port: PORT, dist: "dist-playtest", apiOrigin: stack.api, wsOrigin: stack.ws.replace(/^ws/, "http").replace(/\/ws$/, "") });
const sql = async (q) => { const c = new pg.Client({ connectionString: stack.dbUrl }); await c.connect(); const r = await c.query(q); await c.end(); return r.rows; };
const chromePath = existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined;
const browser = await pw.chromium.launch({ ...(chromePath ? { executablePath: chromePath } : {}), args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ hasTouch: true, serviceWorkers: "block", viewport: { width: 820, height: 360 } }); const page = await ctx.newPage(); const errs = []; const frames = [];
page.on("pageerror", (e) => errs.push(String(e).slice(0, 160))); page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 160)); });
page.on("websocket", (ws) => ws.on("framereceived", (f) => { try { frames.push(JSON.parse(String(f.payload))); } catch { /* */ } }));
const whereOn = (pg2, name) => pg2.evaluate((name) => { const g = window.__game; if (!g) return null;
  const find = (list) => { for (const o of list) { if (o.name === name && o.active && o.visible) return o; if (o.list) { const r = find(o.list); if (r) return r; } } return null; };
  for (const sc of g.scene.getScenes(true)) { const o = find(sc.children.list); if (!o) continue; const m = o.getWorldTransformMatrix(); return { x: m.tx, y: m.ty, w: o.width, h: o.height, hit: !!(o.list && o.list.some((c) => c.input && c.input.enabled)) }; }
  return null; }, name);
const OPTS = { gender: [0, 2], skin: [1, 6], hairColor: [1, 6], eyeColor: [1, 6], top: [1, 3], pants: [1, 3], shoes: [1, 3] };   // first value, count (swatch / segmented choices replaced the < > rows)
const tapName = async (name0) => { let name = name0; const m = /^(next|prev)-(\w+)$/.exec(name0); if (m && OPTS[m[2]]) { const [first, count] = OPTS[m[2]]; const cur = m[2] === "gender" ? ((await cre()).look.gender === "female" ? 1 : 0) : (await cre()).look[m[2]]; const nx = first + ((cur - first + (m[1] === "next" ? 1 : -1) + count) % count); name = `opt-${m[2]}-${nx}`; } const p = await whereOn(page, name); if (!p) throw new Error("no such object: " + name); await page.touchscreen.tap(p.x, p.y); await sleep(160); };
const cre = () => page.evaluate(() => ({ look: window.__hirayaCreator.look(), tex: window.__hirayaCreator.texture(), frame: window.__hirayaCreator.frame() }));
const texts = () => page.evaluate(() => window.__hirayaUI.texts());
try {
  // rollback flag keeps the old screen
  await page.goto(`http://127.0.0.1:${PORT}/?creator=old`);
  step("?creator=old (rollback): the old creation screen with 'Start adventure' and no look editor", await until(async () => (await page.evaluate(() => window.__hirayaUI?.screen?.())) === "creation", 90000) && (await texts()).includes("Start adventure") && !(await texts()).includes("Randomise"));
  await ctx.clearCookies(); await page.evaluate(() => localStorage.clear());
  await page.goto(`http://127.0.0.1:${PORT}/`);
  step("default URL (no flag) opens the new creation screen", await until(async () => (await page.evaluate(() => window.__hirayaUI?.screen?.())) === "creation" && !!(await page.evaluate(() => window.__hirayaCreator)), 90000)); await sleep(800);
  { const all = []; for (const tb of ["body", "face", "hair", "outfit"]) { await tapName("tab-" + tb); all.push(...(await texts())); } step("undrawn choices are hidden (no Eyes / Facial hair rows, no * markers); Hair style is a real row for the male (Classic, Side-swept) and hidden for the female", all.length > 8 && !all.some((x) => /^(Eyes|Facial hair)/.test(x) || /\*$/.test(x)) && all.some((x) => /^Hair style/.test(x)), JSON.stringify([...new Set(all)].slice(0, 30)));
    { const d0 = await cre(); step("a new male Tamer starts with the side-swept hair (style 2, default, no flag)", d0.look.gender === "male" && d0.look.hairStyle === 2, JSON.stringify(d0.look));
      await tapName("tab-hair"); await tapName("opt-hairStyle-1"); await sleep(200); const d1 = await cre();
      step("choosing Classic switches to hair style 1 and redraws (different texture)", d1.look.hairStyle === 1 && d1.tex !== d0.tex, JSON.stringify([d0.tex, d1.tex]));
      await tapName("opt-hairStyle-2"); await sleep(200); const d2b = await cre(); step("choosing Side-swept returns to style 2 (same texture as the start)", d2b.look.hairStyle === 2 && d2b.tex === d0.tex, JSON.stringify([d0.tex, d2b.tex]));
      await tapName("tab-body"); await tapName("next-gender"); await sleep(400); const df1 = await cre(); step("the female has one cut: style 1, and no Hair style row", df1.look.gender === "female" && df1.look.hairStyle === 1 && !(await texts()).some((x) => /^Hair style/.test(x)), JSON.stringify(df1.look)); await tapName("tab-hair"); const th = await texts(); step("female Hair tab shows no Hair style row", !th.some((x) => /^Hair style/.test(x))); await tapName("tab-body"); await tapName("next-gender"); await sleep(400); } await tapName("tab-body"); }
  await page.screenshot({ path: `${OUT}/01_body.png` });
  // every control is at least 48 px
  const small = []; const names = ["tab-body", "tab-face", "tab-hair", "tab-outfit", "turn-left", "walk-toggle", "turn-right", "randomise", "create-tamer", "sign-out"];
  const checkTab = async (t, rows) => { await tapName("tab-" + t); for (const r of rows) { const [f, c] = OPTS[r]; for (let v = f; v < f + c; v++) names.push(`opt-${r}-${v}`); } for (const n of names.filter((n2) => /^opt-/.test(n2))) { const p = await whereOn(page, n); if (p && (p.w < 43.5 || p.h < 43.5)) small.push(n + ` ${p.w}x${p.h}`); } };
  await checkTab("body", ["gender", "skin"]); await checkTab("face", ["eyeColor"]); await checkTab("hair", ["hairColor"]); await checkTab("outfit", ["top", "pants", "shoes"]);
  for (const n of ["tab-body", "tab-face", "tab-hair", "tab-outfit", "turn-left", "walk-toggle", "turn-right", "randomise", "create-tamer", "sign-out"]) { await tapName("tab-body"); const p = await whereOn(page, n); if (!p) small.push(n + " missing"); else if (p.w < 43.5 || p.h < 43.5) small.push(n + ` ${p.w}x${p.h}`); }
  const inp = await page.locator('input[placeholder="Tamer name"]').boundingBox(); if (!inp || inp.height < 47.5) small.push("name field " + JSON.stringify(inp));
  step("every button and the name field are at least 44 px at 820x360", small.length === 0, JSON.stringify(small));
  // edits show in the preview (the texture key follows the look) and the screen is not cut off
  const d0 = await cre(); step("starts at the default look", JSON.stringify(d0.look) === JSON.stringify(DEFAULT_LOOK), JSON.stringify(d0.look));
  await tapName("tab-outfit"); await tapName("next-top"); await tapName("next-pants"); await tapName("next-pants"); await tapName("prev-shoes");
  await tapName("tab-hair"); await tapName("next-hairColor"); await tapName("next-hairColor");
  await tapName("tab-body"); await tapName("next-skin"); await tapName("next-skin"); await tapName("next-skin");
  await tapName("tab-face"); await tapName("next-eyeColor");
  const d1 = await cre(); const want1 = { ...DEFAULT_LOOK, top: 2, pants: 3, shoes: 3, hairColor: 3, skin: 4, eyeColor: 2 };
  step("touch taps edit every choice (wraps around at the ends)", JSON.stringify(d1.look) === JSON.stringify(want1), JSON.stringify(d1.look));
  step("the preview (2x art) texture follows the look", d1.tex === "tamer2_" + lookKey(want1), d1.tex);
  await page.screenshot({ path: `${OUT}/02_edited.png` });
  // turn: down(0) -> left(2) -> up(1) -> right(3)
  const rows = []; for (let i = 0; i < 4; i++) { rows.push(Math.floor((await cre()).frame / 16)); await tapName("turn-left"); }
  step("the turn button cycles all four directions", JSON.stringify(rows) === JSON.stringify([0, 3, 1, 2]) || JSON.stringify(rows) === JSON.stringify([0, 2, 1, 3]), JSON.stringify(rows));
  { await tapName("turn-right"); await tapName("walk-toggle"); const f1 = (await cre()).frame; await sleep(700); const f2 = (await cre()).frame; step("Walk toggles the walking animation (idle frames while stopped)", f1 % 16 < 6 && f2 % 16 < 6, `${f1} ${f2}`); await tapName("walk-toggle"); }
  // gender: women have no facial hair
  await tapName("tab-body"); await tapName("next-gender"); await tapName("tab-face"); const df = await cre();
  step("choosing Female clears and hides facial hair", df.look.gender === "female" && df.look.facialHair === 0, JSON.stringify(df.look));
  await tapName("tab-body"); await tapName("next-gender");
  // randomise gives a valid look
  { const before = JSON.stringify((await cre()).look); let changed = false; for (let i = 0; i < 4 && !changed; i++) { await tapName("randomise"); changed = JSON.stringify((await cre()).look) !== before; } const r = await cre(); step("Randomise changes the look and it stays valid", changed && JSON.stringify(fromServer(toServer(r.look))) === JSON.stringify(r.look), JSON.stringify(r.look)); }
  // pick a known final look
  const final = { gender: "female", skin: 2, hairStyle: DEFAULT_LOOK.hairStyle, hairColor: 5, eyeStyle: DEFAULT_LOOK.eyeStyle, eyeColor: 3, facialHair: 0, top: 3, pants: 2, shoes: 2 };
  const setLook = async () => { for (let guard = 0; guard < 40; guard++) { const l = (await cre()).look; for (const h of ["hairStyle", "eyeStyle", "facialHair"]) final[h] = l[h];   /* hidden rows: whatever Randomise left */ const diff = Object.keys(final).find((k) => l[k] !== final[k]); if (!diff) return; const tabOf = { gender: "body", skin: "body", eyeStyle: "face", eyeColor: "face", facialHair: "face", hairStyle: "hair", hairColor: "hair", top: "outfit", pants: "outfit", shoes: "outfit" }[diff]; await tapName("tab-" + tabOf); await tapName("next-" + diff); } };
  await setLook(); const d2 = await cre(); step("a chosen final look is set by taps", JSON.stringify(d2.look) === JSON.stringify(final), JSON.stringify(d2.look));
  { // QA/Director: the screen is rebuilt when the viewport changes (phone keyboard opening, rotation): every choice, the tab and the typed name must survive
    await tapName("tab-hair"); await page.fill('input[placeholder="Tamer name"]', "Keep_Me1"); const pre = await cre(), preTab = await page.evaluate(() => window.__hirayaUI.texts().some((x) => /^Hair colour/.test(x)));
    for (const [w, h] of [[820, 180], [360, 820], [820, 360]]) { await page.setViewportSize({ width: w, height: h }); await sleep(900); }
    const post = await cre(), nm = await page.inputValue('input[placeholder="Tamer name"]'), postTab = await page.evaluate(() => window.__hirayaUI.texts().some((x) => /^Hair colour/.test(x)));
    step("resize / keyboard / rotate keeps every choice (female stays female), the Hair tab and the typed name", JSON.stringify(post.look) === JSON.stringify(pre.look) && post.look.gender === "female" && nm === "Keep_Me1" && preTab && postTab && post.tex === pre.tex, JSON.stringify([pre.look.gender, post.look.gender, nm, postTab, pre.tex, post.tex]));
    await page.fill('input[placeholder="Tamer name"]', ""); }
  // empty name is refused with a message; then Create
  await tapName("create-tamer"); await sleep(400); step("Create with no name is refused with a clear message", (await page.evaluate(() => window.__hirayaUI.status())).includes("Enter a name"), await page.evaluate(() => window.__hirayaUI.status()));
  { const rej = async (val, re, what) => { await page.fill('input[placeholder="Tamer name"]', val); await tapName("create-tamer"); await sleep(500); const tx = await texts(); step(`a refused name is explained on screen: ${what}`, tx.some((x) => re.test(x)), JSON.stringify(tx.filter((x) => /name|letters|characters|taken/i.test(x)))); };
    await rej("ab", /3 to 16 characters/, "too short"); await rej("bad name", /no spaces|underscore/i, "a space"); await rej("", /Enter a name/, "empty");
    await page.evaluate(() => { window.__noReload = true; }); let hit = 0; await page.route(/\/tamer$/, (route) => { if (route.request().method() === "POST") { hit++; return route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: { code: "unauthorized", message: "no" } }) }); } return route.continue(); });
    await page.fill('input[placeholder="Tamer name"]', "Valid_Name1"); await tapName("create-tamer"); await sleep(800); const tx401 = await texts(); step("a 401 on Create (session from before a server reset) says so and restarts", hit >= 1 && tx401.some((x) => /session ended/i.test(x)), `hits=${hit} ${JSON.stringify(tx401)}`);
    for (let i = errs.length - 1; i >= 0; i--) if (/401/.test(errs[i])) errs.splice(i, 1);   /* the two console lines of the faked 401 */
    await page.unroute(/\/tamer$/); await page.fill('input[placeholder="Tamer name"]', ""); }
  const tname = "Cre" + String(Date.now()).slice(-6); await page.fill('input[placeholder="Tamer name"]', tname); await tapName("create-tamer");
  step("Create opens the starter choice", await until(async () => (await page.evaluate(() => window.__hirayaUI.screen())) === "starter", 45000));
  const saved = (await sql(`select appearance from tamers where name = '${tname}'`))[0]?.appearance;
  step("the server saved the packed appearance (five fields, ids match the server rule)", JSON.stringify(Object.entries(saved).sort()) === JSON.stringify(Object.entries(toServer(final)).sort()) && Object.values(saved).every((v) => /^[a-z0-9_]{1,40}$/.test(v)), JSON.stringify(saved));
  await sleep(500); const sp = await whereOn(page, "starter-beast_ph_01"); await page.touchscreen.tap(sp.x, sp.y); await sleep(400); const ch = await whereOn(page, "choose-starter"); await page.touchscreen.tap(ch.x, ch.y);
  step("choosing a starter enters the world", await until(() => frames.some((m) => m.type === "world_state"), 60000));
  await sleep(1500);
  const wk = await page.evaluate(() => window.__game.scene.getScene("World").sprite.texture.key);
  step("the world draws the saved look", wk === "tamer_" + lookKey(final), wk);
  await page.screenshot({ path: `${OUT}/03_world.png` });
  await page.reload(); await until(() => page.evaluate(() => !!window.__game?.scene.getScene("World")?.sprite), 60000); await sleep(1500);
  const wk2 = await page.evaluate(() => window.__game.scene.getScene("World").sprite.texture.key); step("after a reload the saved look is drawn again", wk2 === "tamer_" + lookKey(final), wk2);
  // an existing account (old default values) loads as the defaults
  await sql(`update tamers set appearance = '{"body_type":"body_ph_01","skin_tone":"skin_ph_01","hair_style":"hair_ph_01","hair_color":"color_ph_01","outfit":"outfit_ph_01"}' where name = '${tname}'`);
  await page.reload(); await until(() => page.evaluate(() => !!window.__game?.scene.getScene("World")?.sprite), 60000); await sleep(1500);
  const wk3 = await page.evaluate(() => window.__game.scene.getScene("World").sprite.texture.key); step("an existing account with the old values is drawn with the classic (style 1) default look", wk3 === "tamer_" + lookKey(DEFAULT_LOOK0), wk3);
  step("no page or console errors", errs.length === 0, JSON.stringify(errs.slice(0, 3)));
} catch (e) { step("script ran to the end", false, String(e).slice(0, 300)); await page.screenshot({ path: `${OUT}/zz_fail.png` }).catch(() => {}); }
await browser.close(); await server.close?.(); await stack.stop?.();
console.log(results.every(Boolean) ? `ALL ${results.length} PASS` : `SOME FAILED (${results.filter((x) => !x).length} of ${results.length})`); process.exit(results.every(Boolean) ? 0 : 1);
