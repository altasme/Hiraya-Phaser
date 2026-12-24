// Browser capture (Playwright, software WebGL). Usage: node tools/shot.mjs OUT.png "?at=45,53" [WxH] [waitMs] [hold:dir:ms]
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [out, query = '', size = '1920x1080', wait = '2500'] = process.argv.slice(2);
const [w, h] = size.split('x').map(Number);
const url = process.env.URL ?? 'http://localhost:4173/';
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: !!process.env.TOUCH })).newPage();
const logs = [];
p.on('console', m => { if (['error', 'warning'].includes(m.type())) logs.push(m.type() + ': ' + m.text()); });
p.on('pageerror', e => logs.push('pageerror: ' + e.message));
await p.goto(url + query);
await p.waitForTimeout(Number(wait));
if (process.env.EVAL) { await p.evaluate(process.env.EVAL); await p.waitForTimeout(Number(process.env.EVAL_WAIT ?? 800)); }
await p.screenshot({ path: out });
if (logs.length) console.log(logs.slice(0, 8).join('\n'));
await b.close();
