// Phones draw at 1x by default (Director: "Use standard graphics on phones"); ?hd=1 forces HD; tablets keep HD. Needs a build: npm run build:playtest
import { createRequire } from "node:module";
import { startServer } from "../tools/serve.ts";
const pw = createRequire(import.meta.url)("playwright");
const server = await startServer({ port: 18103, dist: "dist-playtest", apiOrigin: "http://127.0.0.1:1", wsOrigin: "http://127.0.0.1:1" });
const browser = await pw.chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
let ok = true; const check = async (name, vp, q, expect) => {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2, screen: vp }); const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:18103/?guest=0${q}`); await page.waitForFunction(() => window.__game?.canvas, null, { timeout: 60000 }); await new Promise((r) => setTimeout(r, 2500));
  const r = await page.evaluate(() => window.__game.canvas.width / window.__game.canvas.clientWidth); const pass = Math.abs(r - expect) < 0.05; ok = ok && pass; console.log(`${pass ? "PASS" : "FAIL"}  ${name}: render scale ${r.toFixed(2)}x (expected ${expect}x)`); await ctx.close();
};
await check("phone 844x390 default", { width: 844, height: 390 }, "", 1);
await check("phone 844x390 ?hd=1 forces HD", { width: 844, height: 390 }, "&hd=1", 2);
await check("tablet 1024x768 default keeps HD", { width: 1024, height: 768 }, "", 2);
await check("desktop 1280x720 default keeps HD", { width: 1280, height: 720 }, "", 2);
await browser.close(); server.close(); process.exit(ok ? 0 : 1);
