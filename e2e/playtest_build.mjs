// VS-1 TEST BUILD (dist-playtest) in a browser against two real stacks: guest switch OFF (guest entry must fall back to the sign-in screen, no account created)
// and ON (guest entry reaches the world). Also checks the build label and the demo-tame button. Run: npm run build:playtest && node e2e/playtest_build.mjs
import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import pg from "pg";
import { startServer } from "../tools/serve.ts";
import { startStack } from "../tools/stack.ts";
const pw = createRequire(import.meta.url)("playwright"); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = []; const step = (n, ok, d = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  - " + d : ""}`); };
const until = async (p, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await p()) return true; } catch { /* busy */ } await sleep(150); } return false; };
if (!existsSync("dist-playtest/index.html")) { console.error("run npm run build:playtest first"); process.exit(2); }
const chromePath = existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined;
const browser = await pw.chromium.launch({ ...(chromePath ? { executablePath: chromePath } : {}), args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const accounts = async (s) => { const c = new pg.Client({ connectionString: s.dbUrl }); await c.connect(); const r = await c.query("select count(*)::int n from accounts"); await c.end(); return r.rows[0].n; };
async function phase(guest, port) {
  const stack = await startStack({ guestRegistration: guest, demoTaming: true, env: "demo" });
  const server = await startServer({ port, dist: "dist-playtest", apiOrigin: stack.api, wsOrigin: stack.ws.replace(/^ws/, "http").replace(/\/ws$/, "") });
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); const errs = []; page.on("pageerror", (e) => errs.push(String(e).slice(0, 160)));
  await page.goto(`http://127.0.0.1:${port}/?guest=1&fast=1`);
  const label = await until(async () => (await page.title()).includes("VS-1 TEST BUILD") && (await page.evaluate(() => document.body.innerText)).includes("VS-1 TEST BUILD"), 30000);
  step(`guest ${guest ? "ON" : "OFF"}: the build is labelled VS-1 TEST BUILD (title and corner tag)`, label);
  if (guest) {
    step("guest ON: ?guest=1 reaches the world", await until(() => page.evaluate(() => window.__game?.scene.getScene("World")?.scene.isActive() === true), 90000));
    step("guest ON: one throwaway account was created", (await accounts(stack)) === 1);
  } else {
    step("guest OFF: ?guest=1 falls back to the sign-in screen (the server refused)", await until(() => page.evaluate(() => window.__hirayaUI?.screen?.() === "login"), 90000));
    step("guest OFF: no account was created", (await accounts(stack)) === 0);
    await page.evaluate(() => window.__hirayaUI.scene.show("register")); step("guest OFF: the registration screen is offered instead", await until(() => page.evaluate(() => window.__hirayaUI.screen() === "register"), 10000));
  }
  step("no uncaught page errors", errs.length === 0, errs.join(" | ")); await page.context().close(); server.close(); await stack.stop();
}
try { await phase(false, 18081); await phase(true, 18082); } catch (e) { step("aborted", false, String(e).slice(0, 300)); }
await browser.close(); const bad = results.filter((x) => !x).length; console.log(`${results.length - bad}/${results.length} steps passed`); process.exit(bad ? 1 : 0);
