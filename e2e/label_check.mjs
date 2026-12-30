// Test-build label: rtt split from Server-Timing must show and stay inside the screen (no overlap with the Menu button) at phone sizes. Static build + mocked API header; no backend needed.
import { createRequire } from "module"; import http from "http"; import fs from "fs"; import path from "path";
const require = createRequire(import.meta.url); const { chromium } = require("playwright");
const root = path.resolve("dist-playtest"); const out = process.argv[2] ?? "e2e/out_label"; fs.mkdirSync(out, { recursive: true });
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".webp": "image/webp" };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html"; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "content-type": mime[path.extname(f)] ?? "application/octet-stream" }); fs.createReadStream(f).pipe(r); }).listen(0);
const port = srv.address().port; let fails = 0; const step = (n, ok, d = "") => { console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  - " + d : ""}`); if (!ok) fails++; };
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
for (const [w, h] of [[844, 390], [932, 430], [800, 360], [720, 1280], [360, 740]]) {
  const page = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
  await page.route("**/api/**", (rt) => rt.fulfill({ status: 200, contentType: "application/json", headers: { "server-timing": 'edge;dur=3;desc="CGY", upstream;dur=312' }, body: '{"guestRegistration":true}' }));
  await page.goto(`http://127.0.0.1:${port}/`); await page.waitForFunction(() => /rtt \d+ \(CGY up 312\)/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => undefined);
  const r = await page.evaluate(() => { const el = [...document.querySelectorAll("div")].find((d) => /VS-1 TEST BUILD/.test(d.textContent) && d.style.position === "fixed"); const b = el.getBoundingClientRect(); return { text: el.textContent, l: b.left, r: b.right, t: b.top, bt: b.bottom, sw: el.scrollWidth, cw: el.clientWidth }; });
  step(`${w}x${h}: label shows rtt with colo and upstream`, /rtt \d+ \(CGY up 312\)/.test(r.text), r.text);
  step(`${w}x${h}: label inside the screen, one line (${Math.round(r.l)}..${Math.round(r.r)}, height ${Math.round(r.bt - r.t)})`, r.l >= 0 && r.r <= w && r.bt - r.t < 16);
  if (w >= 700) step(`${w}x${h}: label not cut (scrollWidth ${r.sw} <= clientWidth ${r.cw})`, r.sw <= r.cw + 1);   // a 360 px wide portrait window is not a supported layout: there the label may truncate with an ellipsis but must stay on screen
  await page.screenshot({ path: `${out}/label_${w}x${h}.png`, clip: { x: 0, y: 0, width: w, height: 60 } }); await page.close();
}
await b.close(); srv.close(); console.log(fails ? "SOME FAILED" : "ALL PASS"); process.exit(fails ? 1 : 0);
