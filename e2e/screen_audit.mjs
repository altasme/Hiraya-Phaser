// Screen audit (ENG): opens every menu screen at phone and desktop sizes, saves a screenshot, and lists text smaller than 11 px on screen and overlapping text/buttons. Run: npm run build:playtest && S=<outdir> node e2e/screen_audit.mjs
import { createRequire } from "node:module"; import { mkdirSync } from "node:fs"; import { startStack } from "../tools/stack.ts"; import { startServer } from "../tools/serve.ts";
const pw = createRequire(import.meta.url)("playwright"); const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const O = (process.env.OUT || "e2e/out_audit") + "/"; mkdirSync(O, { recursive: true });
const stack = await startStack({ guestRegistration: true, demoTaming: true, env: "demo" }); const server = await startServer({ port: 18097, dist: "dist-playtest", apiOrigin: stack.api, wsOrigin: stack.ws.replace(/^ws/, "http").replace(/\/ws$/, "") });
const b = await pw.chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const screens = (process.env.SCREENS || "hub,collection,formation,tamercenter,wallet,quest,harvest").split(","); let total = 0;
const SIZES = (process.env.SIZES || "844x390,1280x720").split(",").map((s) => s.split("x").map(Number)); const TOUCH = process.env.TOUCH === "1";   // SIZES=1180x820 TOUCH=1 emulates a tablet
for (const [vw, vh] of SIZES) {
  const page = await (await b.newContext({ viewport: { width: vw, height: vh }, hasTouch: TOUCH })).newPage(); const errs = []; page.on("pageerror", (e) => errs.push(String(e).slice(0, 160)));
  await page.goto("http://127.0.0.1:18097/?guest=1&fast=1&audio=off&hd=0");
  for (let i = 0; i < 120 && !(await page.evaluate(() => !!window.__game?.scene.getScene("World")?.sprite).catch(() => false)); i++) await sleep(500); await sleep(2500);
  for (const s of screens) {
    await page.evaluate(() => { const g = window.__game; if (g.scene.isActive("UI")) { g.scene.stop("UI"); g.events.emit("ui-closed"); } }); await sleep(300);
    await page.evaluate((s) => window.__game.scene.getScene("World").openUi(s), s); await sleep(1800); await page.screenshot({ path: `${O}${s}_${vw}.png` });
    const r = await page.evaluate(() => { const ui = window.__game.scene.getScene("UI"), cv = document.querySelector("canvas").getBoundingClientRect(), gw = window.__game.scale.width, sc = cv.width / gw; const out = { small: [], overlap: [] }; const items = [];
      const walk = (o) => { if (o.list) o.list.forEach(walk); if (o.type === "Text" && o.visible && o.text && o.text.trim()) { const px = parseFloat(o.style.fontSize) * sc * (o.scale || 1); const bb = o.getBounds(); items.push({ t: o.text.replace(/\n/g, " ").slice(0, 28), px: Math.round(px * 10) / 10, x0: bb.x, y0: bb.y, x1: bb.right, y1: bb.bottom }); if (px < 11) out.small.push(`${Math.round(px * 10) / 10}px "${o.text.replace(/\n/g, " ").slice(0, 28)}"`); } };
      ui.children.list.forEach(walk);
      for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) { const a = items[i], c = items[j]; const ox = Math.min(a.x1, c.x1) - Math.max(a.x0, c.x0), oy = Math.min(a.y1, c.y1) - Math.max(a.y0, c.y0); if (ox > 3 && oy > 3) out.overlap.push(`"${a.t}" x "${c.t}"`); }
      return out; });
    total += r.small.length + r.overlap.length; console.log(`${vw}x${vh} ${s}: small=${r.small.length} overlap=${r.overlap.length}`); if (r.small.length) console.log("   small: " + [...new Set(r.small)].slice(0, 8).join("; ")); if (r.overlap.length) console.log("   overlap: " + r.overlap.slice(0, 6).join("; "));
  }
  console.log("errors", JSON.stringify(errs)); await page.context().close();
}
await b.close(); await server.close?.(); await stack.stop?.(); console.log("issues total", total); process.exit(0);
