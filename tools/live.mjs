// Live-backend capture (Playwright). The real Phaser client in Chromium (software WebGL) against a REAL server stack started with `node scripts/stack.mjs`.
// Usage: node tools/live.mjs OUT.png [WxH] [steps...]   steps: wait:ms | key:Name:ms | shot:name | sql:... | eval:js | click:testid
// Env: URL (default http://127.0.0.1:5199/), QUERY (default ?guest=1&fast=0), DB (postgres url for sql steps), STORE (file to keep the guest session between runs)
import { createRequire } from 'module';
import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const [out, size = '1920x1080', ...steps] = process.argv.slice(2); const [w, h] = size.split('x').map(Number);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: !!process.env.TOUCH, isMobile: !!process.env.TOUCH });
const p = await ctx.newPage(); const errs = [];
p.on('pageerror', e => errs.push('pageerror ' + String(e).slice(0, 200))); p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text().slice(0, 200)); });
await p.goto((process.env.URL ?? 'http://127.0.0.1:5199/') + (process.env.QUERY ?? '?guest=1&fast=0'));
await p.waitForFunction(() => window.__hiraya?.ctl, null, { timeout: 60000 }).catch(() => errs.push('world did not load'));
await p.waitForTimeout(2500);
let n = 0; const shot = async (name) => { const f = name ? out.replace(/\.png$/, `_${name}.png`) : out; await p.screenshot({ path: f }); n++; };
for (const s of steps) {
  const [k, ...r] = s.split(':'); const v = r.join(':');
  if (k === 'wait') await p.waitForTimeout(Number(v));
  else if (k === 'key') { const [key, ms] = v.split(':'); await p.keyboard.down(key); await p.waitForTimeout(Number(ms)); await p.keyboard.up(key); }
  else if (k === 'shot') await shot(v);
  else if (k === 'eval') console.log('eval:', JSON.stringify(await p.evaluate(v)));
  else if (k === 'click') await p.locator(`[data-testid="${v}"]`).first().click();
  else if (k === 'sql') execFileSync('psql', [process.env.DB, '-qc', v]);
}
if (!steps.some(s => s.startsWith('shot'))) await shot('');
if (errs.length) console.log('ERRORS', errs); else console.log('clean', n, 'shots');
await b.close();
