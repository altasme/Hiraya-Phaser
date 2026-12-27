// Sign-in skip check (ENG, test build only): plain URL enters as a throwaway guest and still shows Tamer creation then starter selection; a reload resumes the same account; ?guest=0 shows the sign-in screen. Run: npm run build:playtest && node e2e/skip_signin_check.mjs
import { existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import pg from "pg";
import { startServer } from "../tools/serve.ts";
import { startStack } from "../tools/stack.ts";
const pw = createRequire(import.meta.url)("playwright"); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const outIdx = process.argv.indexOf("--out"); const OUT = outIdx > 0 ? process.argv[outIdx + 1] : "e2e/out_skip"; mkdirSync(OUT, { recursive: true });
const results = []; const step = (n, ok, d = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  - " + d : ""}`); return ok; };
const until = async (p, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await p()) return true; } catch { /* busy */ } await sleep(150); } return false; };
const stack = await startStack({ guestRegistration: true, demoTaming: true, env: "demo" }); const PORT = 18101;
const server = await startServer({ port: PORT, dist: "dist-playtest", apiOrigin: stack.api, wsOrigin: stack.ws.replace(/^ws/, "http").replace(/\/ws$/, "") });
const sql = async (q) => { const c = new pg.Client({ connectionString: stack.dbUrl }); await c.connect(); const r = await c.query(q); await c.end(); return r.rows; };
const chromePath = existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined;
const browser = await pw.chromium.launch({ ...(chromePath ? { executablePath: chromePath } : {}), args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const errs = []; const frames = [];
page.on("pageerror", (e) => errs.push(String(e).slice(0, 160))); page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 160)); });
page.on("websocket", (ws) => ws.on("framereceived", (f) => { try { frames.push(JSON.parse(String(f.payload))); } catch { /* */ } }));
const accounts = async () => Number((await sql(`select count(*) c from accounts`))[0].c);
const screen = () => page.evaluate(() => window.__hirayaUI?.screen?.() ?? null);
try {
  await page.goto(`http://127.0.0.1:${PORT}/`);
  step("plain URL: no sign-in screen; Tamer creation is shown", await until(async () => (await screen()) === "creation", 60000), `screen=${await screen()}`);
  step("a throwaway guest account was created", (await accounts()) === 1);
  await page.screenshot({ path: `${OUT}/01_creation.png` });
  const before = await accounts(); await page.reload(); await sleep(6000);
  step("reload resumes the saved session (no new guest)", (await accounts()) === before && (await screen()) !== "login", `accounts ${before} -> ${await accounts()}, screen=${await screen()}`);
  const p2 = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); await p2.goto(`http://127.0.0.1:${PORT}/?guest=0`);
  step("?guest=0 shows the sign-in screen", await until(async () => (await p2.evaluate(() => window.__hirayaUI?.screen?.() ?? null)) === "login", 30000)); await p2.screenshot({ path: `${OUT}/02_login.png` });
  step("?guest=0 did not create an account", (await accounts()) === before);
  {   // server restarting: no sign-in form, a retry message, then the normal entry
    const p3 = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: "block" })).newPage(); let down = true;   // (serviceWorkers blocked: page.route does not see requests handled by a service worker)
    await p3.route("**/api/auth/config", (r) => (down ? r.fulfill({ status: 503, body: "{}" }) : r.continue()).catch(() => undefined));
    await p3.goto(`http://127.0.0.1:${PORT}/`);
    const bootText = () => p3.evaluate(() => window.__game.scene.getScene("Boot").children.list.filter((c) => c.text).map((c) => c.text).join(" | "));
    await until(async () => /Server restarting/.test(await bootText()), 40000); const txt = await bootText();
    step("server down: shows 'Server restarting, retrying...' and NOT the sign-in screen", /Server restarting, retrying/.test(txt) && (await p3.evaluate(() => window.__hirayaUI?.screen?.() ?? null)) !== "login", txt.slice(0, 80));
    const acc0 = await accounts(); step("server down: no account is created meanwhile", acc0 === before);
    down = false; step("server back: the retry continues into Tamer creation by itself", await until(async () => (await p3.evaluate(() => window.__hirayaUI?.screen?.() ?? null)) === "creation", 30000));
  }
  step("no console or page errors", errs.length === 0, errs.slice(0, 2).join(" | "));
} catch (e) { step("skip sign-in check aborted", false, String(e).slice(0, 300)); }
await browser.close(); server.close(); await stack.stop(); const bad = results.filter((x) => !x).length; console.log(`${results.length - bad}/${results.length} steps passed`); process.exit(bad ? 1 : 0);
