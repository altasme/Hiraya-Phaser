// PWA check (ENG, test build only): manifest, icons, install-only service worker that caches nothing, Chromium installability, phone-size launch. Run: npm run build:playtest && node e2e/pwa_check.mjs
import { existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import pg from "pg";
import { startServer } from "../tools/serve.ts";
import { startStack } from "../tools/stack.ts";
const pw = createRequire(import.meta.url)("playwright"); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const outIdx = process.argv.indexOf("--out"); const OUT = outIdx > 0 ? process.argv[outIdx + 1] : "e2e/out_pwa"; mkdirSync(OUT, { recursive: true });
const results = []; const step = (n, ok, d = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  - " + d : ""}`); return ok; };
const until = async (p, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await p()) return true; } catch { /* busy */ } await sleep(150); } return false; };
const stack = await startStack({ guestRegistration: true, demoTaming: true, env: "demo" }); const PORT = 18102;
const server = await startServer({ port: PORT, dist: "dist-playtest", apiOrigin: stack.api, wsOrigin: stack.ws.replace(/^ws/, "http").replace(/\/ws$/, "") });
const sql = async (q) => { const c = new pg.Client({ connectionString: stack.dbUrl }); await c.connect(); const r = await c.query(q); await c.end(); return r.rows; };
const chromePath = existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined;
const browser = await pw.chromium.launch({ ...(chromePath ? { executablePath: chromePath } : {}), args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const errs = []; const frames = [];
page.on("pageerror", (e) => errs.push(String(e).slice(0, 160))); page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 160)); });
page.on("websocket", (ws) => ws.on("framereceived", (f) => { try { frames.push(JSON.parse(String(f.payload))); } catch { /* */ } }));
try {
  await page.goto(`http://127.0.0.1:${PORT}/`); await sleep(5000);
  const m = await (await page.request.get(`http://127.0.0.1:${PORT}/manifest.json`)).json();
  step("manifest: name, landscape, fullscreen, theme colour, start url", !!m.name && m.orientation === "landscape" && m.display === "fullscreen" && !!m.theme_color && m.start_url === "/", JSON.stringify({ d: m.display, o: m.orientation, t: m.theme_color }));
  const icons = []; for (const ic of m.icons) { const r = await page.request.get(`http://127.0.0.1:${PORT}${ic.src}`); icons.push(`${ic.sizes}/${ic.purpose}=${r.status()}`); }
  step("manifest icons 192, 512 and maskable are served", m.icons.length === 3 && icons.every((x) => x.endsWith("=200")) && m.icons.some((i) => i.purpose === "maskable"), icons.join(" "));
  step("apple-touch-icon and iOS standalone meta are in the page", await page.evaluate(() => !!document.querySelector('link[rel=apple-touch-icon]') && document.querySelector('meta[name=apple-mobile-web-app-capable]')?.content === "yes" && !!document.querySelector('link[rel=manifest]')));
  const ready = await page.evaluate(async () => { const r = await navigator.serviceWorker.ready; return r.active?.scriptURL ?? null; });
  step("service worker is active", !!ready && ready.endsWith("/sw.js"), String(ready));
  await page.reload(); await sleep(3000);
  step("service worker controls the page", await page.evaluate(() => !!navigator.serviceWorker.controller));
  step("service worker holds no cache (never serves stale app code)", (await page.evaluate(async () => (await caches.keys()).length)) === 0);
  const swSrc = await (await page.request.get(`http://127.0.0.1:${PORT}/sw.js`)).text();
  step("service worker source does not use the Cache API", !/caches\.(open|match|add)|cache\.put/.test(swSrc.replace(/\/\/.*$/gm, "").replace(/for \(const k of await caches\.keys\(\)\) await caches\.delete\(k\);/, "")));
  // installability is not reported for private (incognito-like) contexts, so use a persistent profile
  const { mkdtempSync } = await import("node:fs"); const { tmpdir } = await import("node:os"); const { chromium } = await import("playwright");
  const pctx = await chromium.launchPersistentContext(mkdtempSync(`${tmpdir()}/pwa-`), { executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"], viewport: { width: 844, height: 390 } });
  const ipage = await pctx.newPage(); await ipage.goto(`http://127.0.0.1:${PORT}/`); await ipage.evaluate(() => navigator.serviceWorker.ready); await sleep(3000);
  const cdp = await pctx.newCDPSession(ipage); const inst = await cdp.send("Page.getInstallabilityErrors");
  step("Chromium reports no installability errors", inst.installabilityErrors.length === 0, JSON.stringify(inst.installabilityErrors)); await pctx.close();
  const html = await (await page.request.get(`http://127.0.0.1:${PORT}/`, { headers: {} })).headers();
  step("index.html is revalidated, not cached long", !/max-age=\d{3,}/.test(html["cache-control"] ?? "") , html["cache-control"] ?? "");
  const ph = await (await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })).newPage(); await ph.goto(`http://127.0.0.1:${PORT}/`); await sleep(9000);
  step("phone-size (844x390) plain launch skips sign-in: Tamer creation shown", (await ph.evaluate(() => window.__hirayaUI?.screen?.() ?? null)) === "creation"); await ph.screenshot({ path: `${OUT}/01_phone_launch.png` });
  step("no console or page errors", errs.length === 0, errs.slice(0, 2).join(" | "));
} catch (e) { step("pwa check aborted", false, String(e).slice(0, 300)); }
await browser.close(); server.close(); await stack.stop(); const bad = results.filter((x) => !x).length; console.log(`${results.length - bad}/${results.length} steps passed`); process.exit(bad ? 1 : 0);
