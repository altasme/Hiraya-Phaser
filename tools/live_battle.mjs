// Live battle capture: real client + real server. Builds a 3-Beast party by DB fixture (documented, test only), challenges an NPC Tamer through the real UI, plays real turns and captures the formation at several window sizes.
// Env: DB (postgres url of the running stack), NPC (default npc_ph_03), OUT (dir, default docs/art/captures/integration), SIZES (default 1280x720,1920x1080,...)
import { createRequire } from 'module';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const DB = process.env.DB, OUT = process.env.OUT ?? 'docs/art/captures/integration', NPC = process.env.NPC ?? 'npc_ph_03', TAG = process.env.TAG ?? '';
const SIZES = (process.env.SIZES ?? '1280x720,1640x720,1920x1080,2400x1080,844x390').split(',').map(s => s.split('x').map(Number));
mkdirSync(OUT, { recursive: true });
const psql = (q) => execFileSync('psql', [DB, '-Atqc', q]).toString().trim();
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 } }); const p = await ctx.newPage(); const errs = [];
p.on('pageerror', e => errs.push('pageerror ' + String(e).slice(0, 200))); p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text().slice(0, 200)); });
await p.goto((process.env.URL ?? 'http://127.0.0.1:5199/') + '?guest=1' + (process.env.EXTRA ?? ''));
await p.waitForFunction(() => window.__hiraya?.ctl, null, { timeout: 60000 }); await p.waitForTimeout(1500);
const acct = psql(`SELECT account_id FROM tamers ORDER BY created_at DESC LIMIT 1`);
const starter = psql(`SELECT id FROM beasts WHERE account_id='${acct}' LIMIT 1`);
const species = (process.env.PARTY ?? 'beast_ph_07,beast_ph_08').split(',');
const ids = [starter];
for (const sp of species) ids.push(psql(`INSERT INTO beasts (account_id, species_id, state, level, hp, ap_max, obtained_via) VALUES ('${acct}','${sp}','tamed',8,9999,6,'test_fixture') RETURNING id`).split('\n')[0]);
psql(`UPDATE beasts SET level=8, hp=9999 WHERE id='${starter}'`);
psql(`UPDATE formations SET positions='${JSON.stringify({ front: ids[0], mid: ids[1], back: ids[2] })}'::jsonb, reserve='[]'::jsonb, version=version+1 WHERE account_id='${acct}'`);
const npc = JSON.parse(execFileSync('cat', [`public/data/npcs/${NPC}.json`]).toString()); const [nx, ny] = npc.pos;
psql(`UPDATE tamers SET pos_x=${nx}, pos_y=${ny + 1} WHERE account_id='${acct}'`).toString();
await p.evaluate(() => window.__hiraya.services.rt.worldResume('w')); await p.waitForTimeout(1200);
await p.screenshot({ path: `${OUT}/${TAG}world_before_challenge.png` });
await p.locator(`[data-testid="npc-${NPC}"]`).first().click({ timeout: 8000 }).catch(() => errs.push('no npc button'));
await p.locator('[data-testid="fight"]').waitFor({ timeout: 15000 }).catch(() => errs.push('no confirm panel'));
await p.screenshot({ path: `${OUT}/${TAG}confirm_panel.png` });
await p.locator('[data-testid="fight"]').click(); await p.waitForTimeout(2500);
const shots = [];
for (const [w, h] of SIZES) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(1200); const f = `${OUT}/${TAG}formation_${w}x${h}.png`; await p.screenshot({ path: f }); shots.push(f); }
await p.setViewportSize({ width: 1920, height: 1080 }); await p.waitForTimeout(800);
// layout facts straight from the renderer, for the report
const facts = await p.evaluate(() => { const s = window.__hirayaBattle.scene; const d = s.art.debug(); return { scale: d.layout.scale, ok: d.layout.ok, stageH: d.stageH, slots: Object.fromEntries(Object.entries(d.layout.slots).map(([k, v]) => [k, { sprite: v.sprite, plate: v.plate }])) }; });
console.log(JSON.stringify({ facts: { scale: facts.scale, ok: facts.ok, stageH: facts.stageH } }));
// play real turns: first card, first target, wait for animation; capture mid-sequence frames
let turn = 0;
for (let i = 0; i < 80 && turn < 6; i++) {
  if (await p.locator('[data-testid="battle-result"]').count()) break;
  const cards = p.locator('[data-testid^="card-"]'); if (await cards.count()) {
    await cards.nth(turn % Math.min(2, await cards.count())).click(); await p.waitForTimeout(150);
    const tg = p.locator('[data-testid^="target-"]'); if (await tg.count()) await tg.first().click();
    for (const ms of [350, 500, 600]) { await p.waitForTimeout(ms); await p.screenshot({ path: `${OUT}/${TAG}turn${turn}_${ms}.png` }); }
    turn++;
  } else await p.waitForTimeout(500);
}
console.log(errs.length ? JSON.stringify({ ERRORS: errs }) : 'clean', shots.length, 'formation shots');
await b.close();
