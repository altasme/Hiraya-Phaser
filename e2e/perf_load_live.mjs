import { createRequire } from "node:module"; const pw = createRequire(import.meta.url)("playwright");
const U = process.argv[2]; if (!U) throw new Error("usage: node e2e/perf_load_live.mjs <link url with ?guest=0>");
const b = await pw.chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader","--enable-unsafe-swiftshader"] });
for (const pass of ["first load", "repeat load (same context)"]) {
  if (pass === "first load") globalThis.ctx = await b.newContext({ viewport: { width: 844, height: 390 } });
  const p = await ctx.newPage(); const reqs = [];
  p.on("response", async (r) => { const h = r.headers(); reqs.push({ u: r.url().replace(U.split("/?")[0], ""), s: r.status(), len: Number(h["content-length"] || 0), cc: h["cache-control"] || "", t: Date.now() }); });
  const cdp = await ctx.newCDPSession(p); await cdp.send("Network.enable"); let wire = 0, cached = 0, fin = 0; cdp.on("Network.loadingFinished", (e) => { wire += e.encodedDataLength; fin++; }); cdp.on("Network.requestServedFromCache", () => cached++);
  const t0 = Date.now(); await p.goto(U, { waitUntil: "load" });
  await p.waitForFunction(() => window.__game?.scene?.getScenes(true)?.some((s) => s.sys.settings.key === "UI"), null, { timeout: 60000 }).catch(() => {});
  const t1 = Date.now() - t0; await new Promise((r) => setTimeout(r, 1500));
  const s304 = reqs.filter((r) => r.s === 304).length, n = reqs.length, bytes = reqs.reduce((a, r) => a + r.len, 0);
  console.log(pass, "- on the wire:", Math.round(wire / 1048576 * 10) / 10, "MB, served from cache:", cached, "of", fin, "- to login screen:", t1, "ms; requests:", n, "(304 revalidations:", s304 + ");", "bytes counted:", Math.round(bytes / 1024), "KB");
  const big = [...reqs].sort((a, b) => b.len - a.len).slice(0, 5).map((r) => `${r.u.slice(0, 50)} ${Math.round(r.len / 1024)}KB`); if (pass === "first load") console.log("largest:", big.join(" | "));
  const noc = reqs.filter((r) => /no-cache/.test(r.cc)).length; console.log("responses with no-cache:", noc, "of", n);
  await p.close();
}
await b.close();
