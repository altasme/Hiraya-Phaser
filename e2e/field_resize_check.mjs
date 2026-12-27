// Text fields survive window resizes (ENG): a phone keyboard opening/closing resizes the window and the UI rebuilds; typed text, focus and caret must stay. Sign-in, register and the Tamer name, default build and ?creator=test.
import { existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { startServer } from "../tools/serve.ts";
import { startStack } from "../tools/stack.ts";
const pw = createRequire(import.meta.url)("playwright"); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = []; const step = (n, ok, d = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  - " + d : ""}`); return ok; };
const until = async (p, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await p()) return true; } catch { /* busy */ } await sleep(150); } return false; };
const stack = await startStack({ guestRegistration: true, demoTaming: true, env: "demo" }); const PORT = 18096;
const server = await startServer({ port: PORT, dist: "dist-playtest", apiOrigin: stack.api, wsOrigin: stack.ws.replace(/^ws/, "http").replace(/\/ws$/, "") });
const chromePath = existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined;
const browser = await pw.chromium.launch({ ...(chromePath ? { executablePath: chromePath } : {}), args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const screen = (page) => page.evaluate(() => window.__hirayaUI?.screen?.());
const state = (page, ph) => page.evaluate((ph) => { const el = document.querySelector(`input[placeholder="${ph}"]`); return el ? { v: el.value, focus: document.activeElement === el, caret: el.selectionStart } : null; }, ph);
async function resizeCycle(page, ph, label) {
  await page.focus(`input[placeholder="${ph}"]`); const before = await state(page, ph);
  for (const h of [180, 360, 200, 360]) { await page.setViewportSize({ width: 820, height: h }); await sleep(500); }
  const a = await state(page, ph); step(`${label}: text, focus and caret survive keyboard-style resizes`, !!a && a.v === before.v && a.focus && a.caret === before.caret, JSON.stringify({ before, a }));
  await page.setViewportSize({ width: 600, height: 300 }); await sleep(500); await page.setViewportSize({ width: 820, height: 360 }); await sleep(500);
  const b = await state(page, ph); step(`${label}: and survive a width change too`, !!b && b.v === before.v, JSON.stringify(b));
}
for (const q of ["?creator=old", ""]) {
  const tag = q ? "old screen" : "new screen"; const ctx = await browser.newContext({ hasTouch: true, viewport: { width: 820, height: 360 } }); const page = await ctx.newPage(); const errs = [];
  page.on("pageerror", (e) => errs.push(String(e).slice(0, 160)));
  await page.goto(`http://127.0.0.1:${PORT}/${q ? q + "&" : "?"}guest=0`);
  step(`[${tag}] sign-in screen`, await until(async () => (await screen(page)) === "login", 90000));
  await page.fill('input[placeholder="Email"]', "someone@example.test"); await page.fill('input[placeholder="Password"]', "Passw0rd-test-1");
  await resizeCycle(page, "Email", `[${tag}] sign-in email`); { const p = await state(page, "Password"); step(`[${tag}] sign-in password kept`, p?.v === "Passw0rd-test-1", JSON.stringify(p)); }
  await page.evaluate(() => window.__hirayaUI.scene.show("register")); await until(async () => (await screen(page)) === "register");
  const carried = await state(page, "Email"); step(`[${tag}] register screen starts with empty fields (nothing leaks from sign-in)`, carried?.v === "", JSON.stringify(carried));
  const email = `fr-${tag.replace(" ", "")}-${Date.now()}@example.test`; await page.fill('input[placeholder="Email"]', email); await page.fill('input[placeholder="Password"]', "Passw0rd-test-1"); await page.fill('input[placeholder="Repeat password"]', "Passw0rd-test-1");
  await resizeCycle(page, "Repeat password", `[${tag}] register repeat-password`);
  { const e = await state(page, "Email"); step(`[${tag}] register email kept`, e?.v === email, JSON.stringify(e)); }
  await page.evaluate(() => { const o = window.__game.scene.getScene("UI"); const w = o.children.list.find((c) => c.name === "register"); return !!w; });
  const reg = await page.evaluate(() => { const find = (l) => { for (const o of l) { if (o.name === "register" && o.active) return o; if (o.list) { const r = find(o.list); if (r) return r; } } return null; }; const o = find(window.__game.scene.getScene("UI").children.list); const m = o.getWorldTransformMatrix(); return { x: m.tx, y: m.ty }; });
  await page.touchscreen.tap(reg.x, reg.y);
  step(`[${tag}] registering opens the Tamer creation screen`, await until(async () => (await screen(page)) === "creation", 45000));
  await sleep(800); const tn = `Fr${String(Date.now()).slice(-7)}`; await page.fill('input[placeholder="Tamer name"]', tn);
  await resizeCycle(page, "Tamer name", `[${tag}] Tamer name`);
  { const e = await state(page, "Tamer name"); step(`[${tag}] Tamer name still there before Create`, e?.v === tn, JSON.stringify(e)); }
  const cp = await page.evaluate(() => { const find = (l) => { for (const o of l) { if (o.name === "create-tamer" && o.active) return o; if (o.list) { const r = find(o.list); if (r) return r; } } return null; }; const o = find(window.__game.scene.getScene("UI").children.list); const m = o.getWorldTransformMatrix(); return { x: m.tx, y: m.ty }; });
  await page.touchscreen.tap(cp.x, cp.y);
  step(`[${tag}] Create with the kept name opens the starter choice`, await until(async () => (await screen(page)) === "starter", 45000));
  step(`[${tag}] no input is left on the page after leaving the screen`, (await page.evaluate(() => document.querySelectorAll("input").length)) === 0);
  step(`[${tag}] no page errors`, errs.length === 0, JSON.stringify(errs.slice(0, 2)));
  await ctx.close();
}
await browser.close(); await server.close?.(); await stack.stop?.();
console.log(results.every(Boolean) ? `ALL ${results.length} PASS` : `SOME FAILED (${results.filter((x) => !x).length} of ${results.length})`); process.exit(results.every(Boolean) ? 0 : 1);
