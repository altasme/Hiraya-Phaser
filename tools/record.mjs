// Record a browser video (Playwright, software WebGL). Usage: node tools/record.mjs OUT.webm "?query" WxH seconds [keys]
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [out, query = '', size = '1280x720', secs = '10', keys = ''] = process.argv.slice(2);
const [w, h] = size.split('x').map(Number);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: w, height: h }, recordVideo: { dir: '/tmp/claude-0/s/831887272466/scratchpad/vid', size: { width: w, height: h } } });
const p = await ctx.newPage();
await p.goto((process.env.URL ?? 'http://localhost:4173/') + query);
await p.waitForTimeout(2500);
for (const k of keys.split(',').filter(Boolean)) { const [key, ms] = k.split(':'); await p.keyboard.down(key); await p.waitForTimeout(Number(ms)); await p.keyboard.up(key); }
await p.waitForTimeout(Number(secs) * 1000);
const v = p.video(); await ctx.close(); await v.saveAs(out); await b.close();
