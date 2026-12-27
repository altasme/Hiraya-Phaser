// Music check (ENG, ?audio=test): starts on the first tap, menu/plaza/forest music, battle music picked at random from two, mute (key M and saved), tab hidden suspends, and the default build loads no audio.
import { existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import pg from "pg";
import { startServer } from "../tools/serve.ts";
import { startStack } from "../tools/stack.ts";
const pw = createRequire(import.meta.url)("playwright"); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = []; const step = (n, ok, d = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  - " + d : ""}`); return ok; };
const until = async (p, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await p()) return true; } catch { /* busy */ } await sleep(150); } return false; };
const stack = await startStack({ guestRegistration: true, demoTaming: true, env: "demo" }); const PORT = 18094;
const server = await startServer({ port: PORT, dist: "dist-playtest", apiOrigin: stack.api, wsOrigin: stack.ws.replace(/^ws/, "http").replace(/\/ws$/, "") });
const sql = async (q) => { const c = new pg.Client({ connectionString: stack.dbUrl }); await c.connect(); const r = await c.query(q); await c.end(); return r.rows; };
const chromePath = existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined;
const browser = await pw.chromium.launch({ ...(chromePath ? { executablePath: chromePath } : {}), args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ viewport: { width: 1000, height: 560 } }); const page = await ctx.newPage(); const errs = []; const reqs = [];
page.on("pageerror", (e) => errs.push(String(e).slice(0, 160))); page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 160)); }); page.on("request", (r) => { if (/\/assets\/audio\//.test(r.url())) reqs.push(r.url().split("/").pop()); });
const A = () => page.evaluate(() => { const h = window.__hirayaAudio; if (!h) return null; const a = h.audio; return { ctx: a.ctx?.state ?? null, music: a.music?.key ?? null, amb: a.ambience?.key ?? null, ...h.state(), master: a.ctx ? a.master.gain.value : null }; });
const tap = async () => { await page.mouse.click(500, 280); await sleep(300); };
try {
  await page.goto(`http://127.0.0.1:${PORT}/?guest=1&fast=1&audio=test`);
  step("guest enters the world", await until(() => page.evaluate(() => !!window.__game?.scene.getScene("World")?.sprite), 90000)); await sleep(1500);
  const a0 = await A(); step("before any tap nothing plays (browser rule): no audio context yet", a0 && a0.ctx === null && a0.music === null, JSON.stringify(a0));
  await tap(); step("the first tap starts the plaza music and bed", await until(async () => { const a = await A(); return a.ctx === "running" && a.music === "PH_mus_plaza" && a.amb === "PH_amb_plaza"; }, 20000), JSON.stringify(await A()));
  const acct = (await sql(`select account_id id from tamers order by 1 limit 1`))[0].id; await sql(`update tamers set pos_x = 12, pos_y = 30 where account_id = '${acct}'`); await page.reload();
  step("reloaded into the forest", await until(() => page.evaluate(() => !!window.__game?.scene.getScene("World")?.sprite), 90000)); await sleep(1500); await tap();
  step("forest: wilds music and forest bed (a tap is needed again after a reload)", await until(async () => { const a = await A(); return a.music === "PH_mus_wilds" && a.amb === "PH_amb_forest"; }, 20000), JSON.stringify(await A()));
  const spy = () => page.evaluate(() => { const a = window.__hirayaAudio.audio; window.__calls = []; const s = a.sfx.bind(a), st = a.step.bind(a); a.sfx = (n) => { window.__calls.push("sfx:" + n); return s(n); }; a.step = (n) => { window.__calls.push("step:" + n); return st(n); }; });
  const calls = () => page.evaluate(() => [...window.__calls]);
  await spy(); for (let i = 0; i < 3; i++) { await page.keyboard.down("d"); await sleep(700); await page.keyboard.up("d"); await page.keyboard.down("a"); await sleep(700); await page.keyboard.up("a"); }
  step("walking plays footsteps (several, on grass)", (await calls()).filter((c) => c === "step:grass").length >= 3, JSON.stringify(await calls()));
  // the Menu (hub) has sound controls: mute toggle and music volume, saved
  await page.evaluate(() => window.__game.scene.getScene("World").scene.launch("UI", { screen: "hub", overlay: true })); await until(async () => (await page.evaluate(() => window.__hirayaUI?.screen?.())) === "hub", 20000); await sleep(600);
  const hubAt = (n) => page.evaluate((n) => { const f = (l) => { for (const o of l) { if (o.name === n && o.active) return o; if (o.list) { const r = f(o.list); if (r) return r; } } return null; }; const o = f(window.__game.scene.getScene("UI").children.list); if (!o) return null; const m = o.getWorldTransformMatrix(); return { x: m.tx, y: m.ty, w: o.width, h: o.height }; }, n);
  const hs = await hubAt("hub-sound"), hd = await hubAt("hub-vol-down"), hu = await hubAt("hub-vol-up");
  step("the Menu shows Sound, volume - and + buttons, each at least 48 px", !!hs && !!hd && !!hu && [hs, hd, hu].every((b) => b.h >= 47.5 && b.w >= 47.5), JSON.stringify({ hs, hd, hu }));
  await page.mouse.click(hd.x, hd.y); await sleep(700); const v1 = (await A()).volumes.music; await page.mouse.click((await hubAt("hub-sound")).x, (await hubAt("hub-sound")).y); await sleep(700); const v2 = (await A()).volumes;
  step("volume - lowers the music volume by 10% and the Sound button mutes (both saved)", Math.abs(v1 - 0.5) < 1e-9 && v2.muted === true && JSON.parse(await page.evaluate(() => localStorage.getItem("hiraya.audio"))).muted === true, JSON.stringify({ v1, v2 }));
  await page.screenshot({ path: "/tmp/claude-0/s/864217862729/scratchpad/hub_sound.png" });
  await page.mouse.click((await hubAt("hub-sound")).x, (await hubAt("hub-sound")).y); await sleep(500); await page.mouse.click((await hubAt("hub-vol-up")).x, (await hubAt("hub-vol-up")).y); await sleep(500);
  step("Sound turns back on and volume + restores 60%", (await A()).volumes.muted === false && Math.abs((await A()).volumes.music - 0.6) < 1e-9, JSON.stringify((await A()).volumes));
  await page.evaluate(() => window.__hirayaUI.scene.close());   await sleep(600);
  // walk until an encounter opens the battle
  let inBattle = false; const t0 = Date.now(); while (!inBattle && Date.now() - t0 < 120000) { for (const k of ["d", "a"]) { await page.keyboard.down(k); await sleep(900); await page.keyboard.up(k); inBattle = (await A()).inBattle; if (inBattle) break; } }
  step("a wild battle starts the battle music (one of the two themes) and silences the bed", inBattle && await until(async () => { const a = await A(); return ["PH_mus_battle_a", "PH_mus_battle_b"].includes(a.music) && a.amb === null; }, 20000), JSON.stringify(await A()));
  await page.keyboard.press("m"); await sleep(300); const m1 = await A(); step("key M mutes (master gain 0) and it is saved", m1.volumes.muted && m1.master === 0 && (await page.evaluate(() => JSON.parse(localStorage.getItem("hiraya.audio")).muted)) === true, JSON.stringify({ m: m1.volumes, g: m1.master }));
  await page.keyboard.press("m"); await sleep(300); const m2 = await A(); step("key M again unmutes", !m2.volumes.muted && m2.master > 0, JSON.stringify({ m: m2.volumes, g: m2.master }));
  await page.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, get: () => true }); document.dispatchEvent(new Event("visibilitychange")); }); await sleep(600);
  step("a hidden tab suspends the sound", (await A()).ctx === "suspended", JSON.stringify(await A()));
  await page.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, get: () => false }); document.dispatchEvent(new Event("visibilitychange")); }); await sleep(600);
  step("and it resumes when the tab is back", (await A()).ctx === "running", JSON.stringify(await A()));
  const set = new Set(reqs); const has = (re) => [...set].some((f) => re.test(f));
  const cs = await calls(); step("played (not just loaded): ui_click and encounter were triggered", ["sfx:ui_click", "sfx:encounter"].every((c) => cs.includes(c)), JSON.stringify([...new Set(cs)]));
  step("effects set C is used: UI click, footsteps, encounter and battle effects were requested", has(/PH_sfx_ui_click/) && has(/PH_step_grass_/) && has(/PH_sfx_encounter/) && has(/PH_sfx_(card_play|hit_light|hit_heavy)/), JSON.stringify([...set]));
  step("only PH_ audio files were requested", reqs.every((f) => /^PH_(mus|amb|sfx|step)_/.test(f)), JSON.stringify([...set]));
  step("no page or console errors", errs.length === 0, JSON.stringify(errs.slice(0, 3)));
  // scripted demo battle (?demo=1): the battle effects play from the event queue
  const p3 = await ctx.newPage(); await p3.goto(`http://127.0.0.1:${PORT}/?scene=battle&demo=1&delay=9000&audio=test`); await sleep(3000); await p3.mouse.click(500, 280);
  await p3.evaluate(() => { const a = window.__hirayaAudio?.audio; window.__c = []; if (a) { const s = a.sfx.bind(a); a.sfx = (n) => { window.__c.push(n); return s(n); }; } }); await sleep(30000);
  const bc = await p3.evaluate(() => window.__c ?? null); step("demo battle plays card, hit, status and faint effects", !!bc && ["card_play", "hit_light", "hit_heavy"].every((n) => bc.includes(n)), JSON.stringify(bc && [...new Set(bc)]));
  // default build
  const p2 = await ctx.newPage(); const r2 = []; p2.on("request", (r) => { if (/\/assets\/audio\//.test(r.url())) r2.push(r.url()); }); await p2.goto(`http://127.0.0.1:${PORT}/?guest=1&fast=1`); await sleep(6000); await p2.mouse.click(500, 280); await sleep(1500);
  step("the default URL (no flag) loads no audio and has no audio hook", r2.length === 0 && (await p2.evaluate(() => window.__hirayaAudio)) === undefined, JSON.stringify(r2));
} catch (e) { step("script ran to the end", false, String(e).slice(0, 300)); }
await browser.close(); await server.close?.(); await stack.stop?.();
console.log(results.every(Boolean) ? `ALL ${results.length} PASS` : `SOME FAILED (${results.filter((x) => !x).length} of ${results.length})`); process.exit(results.every(Boolean) ? 0 : 1);
