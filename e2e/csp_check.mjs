// Serves the PRODUCTION build through tools/serve.ts (the only place the Content-Security-Policy is applied), runs guest entry against a real stack and fails on any
// CSP violation, console error or page error, and checks the response headers. Run `npm run build` first. Exit code 0 = pass.
import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import { startStack } from "../scripts/stack.mjs";
import { startServer } from "../tools/serve.ts";
const pw = createRequire(import.meta.url)("playwright");
const stack = await startStack(); const PORT = 5198;
const server = await startServer({ port: PORT, dist: "dist", apiOrigin: stack.apiUrl, wsOrigin: stack.apiUrl.replace(/:\d+$/, "") + ":" + stack.wsPort });
const chromePath = process.env.CHROMIUM_PATH ?? (existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined);
const browser = await pw.chromium.launch({ ...(chromePath ? { executablePath: chromePath } : {}), args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
const problems = [], frames = [];
await page.addInitScript(() => { window.__csp = []; document.addEventListener("securitypolicyviolation", (e) => window.__csp.push(`${e.violatedDirective} ${e.blockedURI}`)); });
page.on("pageerror", (e) => problems.push("pageerror " + String(e).slice(0, 160))); page.on("console", (m) => { if (m.type() === "error") problems.push("console " + m.text().slice(0, 200)); });
page.on("websocket", (ws) => ws.on("framereceived", (f) => { try { frames.push(JSON.parse(String(f.payload)).type); } catch { /* ignore */ } }));
let ok = true; const check = (name, pass, d = "") => { console.log(`${pass ? "PASS" : "FAIL"}  ${name}${d ? "  - " + d : ""}`); if (!pass) ok = false; };
try {
  const r = await page.goto(`http://127.0.0.1:${PORT}/?guest=1&fast=1`); const h = r.headers();
  check("index.html carries a Content-Security-Policy", !!h["content-security-policy"], h["content-security-policy"] ?? "missing");
  check("script-src is 'self' only (no unsafe-inline/eval)", /script-src 'self'(;|$)/.test(h["content-security-policy"] ?? ""));
  for (let i = 0; i < 80 && !frames.includes("world_state"); i++) await new Promise((x) => setTimeout(x, 250));
  check("guest entry reaches the world through the CSP-protected server (auth_ok + world_state over /ws)", frames.includes("auth_ok") && frames.includes("world_state"), frames.slice(0, 4).join(","));
  await new Promise((x) => setTimeout(x, 2000));
  const viol = await page.evaluate(() => window.__csp); check("no CSP violations in the browser", viol.length === 0, viol.join(" | "));
  check("no page or console errors", problems.length === 0, problems.join(" | "));
} finally { await browser.close(); await new Promise((r) => server.close(r)); await stack.stop(); }
process.exit(ok ? 0 : 1);
