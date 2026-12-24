// Browser load/perf probe (Playwright). Software WebGL: numbers show LOAD behaviour (bytes, requests), NOT GPU frame time.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [query = '', size = '1920x1080'] = process.argv.slice(2);
const [w, h] = size.split('x').map(Number);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
let bytes = 0, n = 0; const big = [];
p.on('response', async r => { try { const len = (await r.body()).length; bytes += len; n++; big.push([len, r.url().replace(/.*\/assets\//, '')]); } catch {} });
const t0 = Date.now();
await p.goto((process.env.URL ?? 'http://localhost:4173/') + query);
await p.waitForFunction(() => !!window.__hiraya || document.querySelector('canvas'), null, { timeout: 60000 });
await p.waitForTimeout(4000);
const frames = await p.evaluate(() => new Promise(res => { let c = 0; const t = performance.now(); const f = () => { c++; if (performance.now() - t < 3000) requestAnimationFrame(f); else res(c / 3); }; f(); }));
const heap = await p.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null);
big.sort((a, b) => b[0] - a[0]);
console.log(JSON.stringify({ query, requests: n, megabytes: +(bytes / 1048576).toFixed(2), loadAndSettleMs: Date.now() - t0 - 4000 - 3000, jsHeapMB: heap, softwareRenderFps: +frames.toFixed(1), largest: big.slice(0, 6).map(x => `${(x[0] / 1024).toFixed(0)}KB ${x[1]}`) }, null, 1));
await b.close();
