// Layout regression (presentation only, SAMPLE data, no server): the battle card dock at many screen sizes.
// Checks: every text sits inside its card, texts on a card do not overlap each other, cards do not overlap each other or the action buttons, nothing is below the screen,
// and the world HUD is inside the screen. Run: node e2e/layout.mjs   (exit 0 = pass)
import { spawn, execFileSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url); const pw = require("playwright");
const OUT = "e2e/out/layout"; mkdirSync(OUT, { recursive: true });
execFileSync("node", ["node_modules/vite/bin/vite.js", "build"], { stdio: "ignore" });
const PORT = 5198; const srv = spawn("node", ["node_modules/vite/bin/vite.js", "preview", "--port", String(PORT), "--strictPort"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break; } catch { /* wait */ } await sleep(250); }
const browser = await pw.chromium.launch({ ...(existsSync("/opt/pw-browsers/chromium") ? { executablePath: "/opt/pw-browsers/chromium" } : {}), args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const SIZES = [[1280, 720], [1366, 768], [1640, 720], [1920, 1080], [2400, 1080], [844, 390], [932, 430], [720, 1280]];
const inside = (b, r, tol = 1) => b[0] >= r[0] - tol && b[1] >= r[1] - tol && b[2] <= r[2] + tol && b[3] <= r[3] + tol;
const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
let bad = 0; const fail = (m) => { bad++; console.log("FAIL ", m); };
for (const [W, H] of SIZES) {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.goto(`http://127.0.0.1:${PORT}/?scene=battle&fast=1`); await sleep(2500);
  const a = await page.evaluate(() => window.__game.scene.getScene("Battle").dockAudit());
  await page.screenshot({ path: `${OUT}/battle_${W}x${H}.png` });
  const tag = `${W}x${H}`; if (!a.cards.length) { fail(`${tag}: no cards drawn`); await page.close(); continue; }
  for (const c of a.cards) {
    for (const t of c.texts) { if (!inside(t.b, c.rect, 2)) fail(`${tag}: "${t.t}" leaves card ${c.id} (${t.b} vs ${c.rect})`); if (t.b[3] > a.screen[1]) fail(`${tag}: "${t.t}" below the screen`); }
    const ts = c.texts.filter((t) => t.t.trim()); for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) if (hit(ts[i].b, ts[j].b)) fail(`${tag}: "${ts[i].t}" overlaps "${ts[j].t}" on ${c.id}`);
    if (c.rect[1] < a.stageBottom) fail(`${tag}: card ${c.id} covers the stage`); if (c.rect[3] > a.screen[1] || c.rect[2] > a.screen[0] || c.rect[0] < 0) fail(`${tag}: card ${c.id} is off screen`);
  }
  for (let i = 0; i < a.cards.length; i++) { for (let j = i + 1; j < a.cards.length; j++) if (hit(a.cards[i].rect, a.cards[j].rect)) fail(`${tag}: cards overlap`); for (const b of a.actions) if (hit(a.cards[i].rect, b)) fail(`${tag}: card ${a.cards[i].id} overlaps an action button`); }
  console.log(`${bad ? "..." : "ok "}  ${tag}: ${a.cards.length} cards, ${a.actions.length} buttons, smallest card ${Math.min(...a.cards.map((c) => c.rect[2] - c.rect[0]))}px wide`);
  await page.close();
}
await browser.close(); srv.kill(); console.log(bad ? `${bad} problems` : "layout checks passed"); process.exit(bad ? 1 : 0);
