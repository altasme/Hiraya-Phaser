// Battlefield placement check (presentation only, dev server, SAMPLE roster, no server): every Beast stands ON the ground plane with a contact shadow under its feet,
// at every formation position and several screen sizes. Run: node e2e/placement.mjs  (exit 0 = pass). Screenshots: e2e/out/placement/
import { spawn } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url); const pw = require("playwright");
const OUT = "e2e/out/placement"; mkdirSync(OUT, { recursive: true });
const PORT = 5197; const srv = spawn("node", ["node_modules/vite/bin/vite.js", "--port", String(PORT), "--strictPort"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break; } catch { /* wait */ } await sleep(250); }
const browser = await pw.chromium.launch({ ...(existsSync("/opt/pw-browsers/chromium") ? { executablePath: "/opt/pw-browsers/chromium" } : {}), args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"] });
const ID = (n) => `beast_ph_0${n}`;
// Every species stands in every row (front, mid, back) on both sides across these rosters.
const ROSTERS = [[[1, 2, 3], [4, 5, 6]], [[3, 1, 2], [6, 4, 5]], [[2, 3, 1], [5, 6, 4]], [[7, 8, 1], [8, 7, 2]], [[8, 7, 4], [1, 3, 7]], [[5, 6, 7], [8, 2, 3]], [[4, 8, 6], [7, 5, 1]], [[1, 2, 8], [2, 1, 8]]];
const SIZES = [[1280, 720], [1920, 1080], [2400, 1080], [844, 390]];
let bad = 0; const fail = (m) => { bad++; console.log("FAIL ", m); };
const seen = new Set();
for (const [W, H] of SIZES) {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.goto(`http://127.0.0.1:${PORT}/?scene=battle&fast=1`); await sleep(2500);
  let n = 0;
  for (const [pl, en] of ROSTERS) {
    const r = await page.evaluate(async ([pl, en]) => {
      const g = window.__game, b = g.scene.getScene("Battle"); const rows = ["front", "mid", "back"];
      const u = (id, side, i, sp) => ({ id, side, row: rows[i], species: "beast_ph_0" + sp, name: "B" + sp, level: 5, element: "elem_flora", hp: 40, hpMax: 40, statuses: [] });
      const view = { ...b.view, units: [...pl.map((s, i) => u("p" + i, "player", i, s)), ...en.map((s, i) => u("e" + i, "enemy", i, s))] };
      g.scene.stop("Battle"); g.scene.start("Battle", { view, demo: null }); await new Promise((r) => setTimeout(r, 1200));
      const s = g.scene.getScene("Battle"), bg = s.bg;
      const ground = bg.y - bg.displayHeight / 2 + 0.475 * bg.displayHeight;   // where the grass starts, from the picture as actually drawn (0.475 of its height)
      const f = s.bgFill ?? bg;   // ART keeps a full-screen copy of the backdrop behind the stage-fitted one, so the translucent dock bar shows backdrop, not bare black
      const cover = { l: f.x - f.displayWidth / 2, r: f.x + f.displayWidth / 2, t: f.y - f.displayHeight / 2, b: f.y + f.displayHeight / 2, W: innerWidth, H: innerHeight, hasFill: !!s.bgFill, depthBelowStage: f.depth < bg.depth };
      return { cover, ground, units: [...s.units.values()].map((o) => ({ sp: o.view.species, side: o.view.side, row: o.view.row, footY: o.feet.y, imgBottom: o.root.y + o.img.y, shadowY: o.root.y + o.shadow.y, shadowW: o.shadow.displayWidth, shadowA: o.shadow.alpha, shadowVisible: o.shadow.visible, scale: o.img.scaleY })) };
    }, [pl.map(Number), en.map(Number)]);
    const tag = `${W}x${H} [${pl}]v[${en}]`;
    { const c = r.cover; if (c.l > 0.5 || c.t > 0.5 || c.r < c.W - 0.5 || c.b < c.H - 0.5) fail(`${tag}: the backdrop does not cover the whole screen (it must continue beneath the dock bar; bgFill=${r.cover.hasFill}): ${JSON.stringify(c)}`); }
    for (const o of r.units) {
      seen.add(o.sp + ":" + o.row);
      if (o.footY < r.ground - 0.5) fail(`${tag}: ${o.side} ${o.row} ${o.sp} feet at ${o.footY.toFixed(0)} are above the ground plane (${r.ground.toFixed(0)})`);
      if (Math.abs(o.imgBottom - o.footY) > 0.5) fail(`${tag}: ${o.sp} art bottom ${o.imgBottom.toFixed(1)} is not on its foot point ${o.footY.toFixed(1)}`);
      if (Math.abs(o.shadowY - o.footY) > 4 || !o.shadowVisible || o.shadowA < 0.3 || o.shadowW < 20) fail(`${tag}: ${o.sp} contact shadow missing or not under its feet`);
    }
    for (const side of ["player", "enemy"]) { const t = r.units.filter((o) => o.side === side).sort((a, b) => a.footY - b.footY); for (let i = 1; i < t.length; i++) if (t[i].footY > t[i - 1].footY && t[i].scale < t[i - 1].scale * 0.999) fail(`${tag}: ${side} a nearer (lower) Beast is drawn smaller than a farther one`); }
    if (n++ === 0 || (W === 1280 && n <= 4)) await page.screenshot({ path: `${OUT}/${W}x${H}_${n}.png` });
  }
  await page.close();
}
for (let sp = 1; sp <= 8; sp++) for (const row of ["front", "mid", "back"]) if (!seen.has(`beast_ph_0${sp}:${row}`)) fail(`coverage: beast_ph_0${sp} never stood in ${row}`);
console.log(bad ? `${bad} placement failure(s)` : "placement checks passed (all eight Beasts in front, mid and back, 4 screen sizes)");
await browser.close(); srv.kill(); process.exit(bad ? 1 : 0);
