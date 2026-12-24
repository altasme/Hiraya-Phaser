// Performance measurement against the REAL backend and the production build (reference server, brotli). Writes docs/measurements/perf.json.
// Chromium here renders with SwiftShader (software GL) in a container: frame rates are a LOWER BOUND for real GPUs; load/transfer figures are real.
import { chromium, type Page } from "playwright";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { startStack } from "./stack.ts";
import { startServer } from "./serve.ts";

const stack = await startStack(); const port = 30000 + Math.floor(Math.random() * 20000);
const server = await startServer({ port, dist: "dist", apiOrigin: stack.api, wsOrigin: stack.ws.replace(/^ws/, "http").replace(/\/ws$/, "") });
const exe = process.env["PW_CHROMIUM"] ?? (existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined);
const browser = await chromium.launch({ args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"], executablePath: exe });
const base = `http://127.0.0.1:${port}`; const out: Record<string, unknown> = { at: new Date().toISOString(), renderer: "chromium + SwiftShader (software GL)" };

async function fps(page: Page, ms: number): Promise<{ avg: number; p5: number; worstFrameMs: number }> {
  return page.evaluate((dur) => new Promise((res) => { const d: number[] = []; let last = performance.now(); const end = last + dur; const f = (t: number) => { d.push(t - last); last = t; if (t < end) requestAnimationFrame(f); else { const s = [...d].sort((a, b) => a - b); const avg = 1000 / (d.reduce((a, b) => a + b, 0) / d.length); res({ avg: +avg.toFixed(1), p5: +(1000 / s[Math.floor(s.length * 0.95)]!).toFixed(1), worstFrameMs: +s.at(-1)!.toFixed(1) }); } }; requestAnimationFrame(f); }), ms);
}
async function load(profile: "unthrottled" | "4g" | "3g", warm: boolean, ctxStore?: { ctx?: Awaited<ReturnType<typeof browser.newContext>> }) {
  const ctx = ctxStore?.ctx ?? (await browser.newContext({ viewport: { width: 1280, height: 720 } })); if (ctxStore) ctxStore.ctx = ctx;
  const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page); await cdp.send("Network.enable");
  if (profile !== "unthrottled") await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: profile === "4g" ? 40 : 300, downloadThroughput: profile === "4g" ? (9 * 1024 * 1024) / 8 : (1.6 * 1024 * 1024) / 8, uploadThroughput: profile === "4g" ? (9 * 1024 * 1024) / 8 : (750 * 1024) / 8 });
  let bytes = 0, reqs = 0, cached = 0; cdp.on("Network.loadingFinished", (e) => { bytes += e.encodedDataLength; reqs++; }); cdp.on("Network.requestServedFromCache", () => { cached++; });
  const t0 = Date.now(); await page.goto(`${base}/?guest=1&debug=1`);
  await page.waitForFunction(() => (window as any).__game?.scene.isActive("World") && (window as any).__hiraya?.snap(), undefined, { timeout: 180000 }); const toWorld = Date.now() - t0;
  const nav = await page.evaluate(() => { const n = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming; return { domContentLoaded: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd) }; });
  return { page, ctx, r: { profile, warm, msToInteractiveWorld: toWorld, ...nav, transferredKB: Math.round(bytes / 1024), requests: reqs, servedFromCache: cached } };
}
const runs: unknown[] = [];
for (const p of ["unthrottled", "4g", "3g"] as const) { const r = await load(p, false); runs.push(r.r); await r.ctx.close(); }
const store: { ctx?: Awaited<ReturnType<typeof browser.newContext>> } = {}; const cold = await load("4g", false, store); runs.push(cold.r); await cold.page.close();
const warm = await load("4g", true, store); runs.push(warm.r); out["loads"] = runs;
await new Promise((r) => setTimeout(r, 2500)); out["worldFps"] = await fps(warm.page, 5000);
out["heapMB"] = await warm.page.evaluate(() => +(((performance as any).memory?.usedJSHeapSize ?? 0) / 1048576).toFixed(1));
out["gpuTextures"] = await warm.page.evaluate(() => { const g = (window as any).__game; return Object.keys(g.textures.list).length; });
mkdirSync("docs/measurements", { recursive: true }); writeFileSync("docs/measurements/perf.json", JSON.stringify(out, null, 2)); console.log(JSON.stringify(out, null, 2));
await browser.close(); server.close(); await stack.stop(); process.exit(0);
