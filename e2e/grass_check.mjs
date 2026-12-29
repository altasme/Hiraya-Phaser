// Real-browser check of the tall grass and reeds (ENG), full-zone cover (DES v2 layouts): tiles near NPCs/discovery points stay bare, front grass NEVER overlaps a prop that is behind its row (Director rule; measured on EVERY tile),
// the check can fail (probe strips at real trunks), only tiles near the camera are built (phone memory), no collision change, ?grass=0 turns it off. Run: npm run build:playtest && node e2e/grass_check.mjs [--out dir]
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import pg from "pg";
import { startServer } from "../tools/serve.ts";
import { startStack } from "../tools/stack.ts";
const pw = createRequire(import.meta.url)("playwright"); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const outIdx = process.argv.indexOf("--out"); const OUT = outIdx > 0 ? process.argv[outIdx + 1] : "e2e/out_grass"; mkdirSync(OUT, { recursive: true });
const results = []; const step = (n, ok, d = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  - " + d : ""}`); return ok; };
const stack = await startStack({ guestRegistration: true, demoTaming: true, env: "demo" }); const PORT = 18097;
const server = await startServer({ port: PORT, dist: "dist-playtest", apiOrigin: stack.api, wsOrigin: stack.ws.replace(/^ws/, "http").replace(/\/ws$/, "") });
const sql = async (q) => { const c = new pg.Client({ connectionString: stack.dbUrl }); await c.connect(); const r = await c.query(q); await c.end(); return r.rows; };
const browser = await pw.chromium.launch({ ...(existsSync("/opt/pw-browsers/chromium") ? { executablePath: "/opt/pw-browsers/chromium" } : {}), args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = []; page.on("pageerror", (e) => errs.push(String(e).slice(0, 200)));
const base = `http://127.0.0.1:${PORT}/?guest=1&fast=1&audio=off`;
const worldReady = async () => { for (let i = 0; i < 120; i++) { if (await page.evaluate(() => !!window.__game?.scene.getScene("World")?.sprite).catch(() => false)) return true; await sleep(500); } return false; };
const at = async (acct, x, y, url = base) => { await sql(`update tamers set pos_x = ${x}, pos_y = ${y} where account_id = '${acct}'`); await page.goto(url); await worldReady(); await sleep(9000); };
try {
  await page.goto(base); step("world loads", await worldReady());
  const acct = (await sql(`select account_id id from tamers order by 1 limit 1`))[0].id;
  const gl = JSON.parse(readFileSync("docs/design/grass_patches_v2.json", "utf8")), rl = JSON.parse(readFileSync("docs/design/reed_patches_v2.json", "utf8"));
  const gTotal = gl.patches.reduce((s, p) => s + p.tiles.length, 0), rTotal = rl.patches.reduce((s, p) => s + p.tiles.length, 0);
  await at(acct, 14, 57);
  const g = await page.evaluate(async () => { await window.__grass.loadAll(); return { n: window.__grass.count(), resident: window.__grass.resident(), baked: window.__grass.baked(), chk: window.__grass.check() }; });
  step("grass covers the forest zone (minus bare tiles near NPCs/discovery points)", g.n > gTotal * 0.85 && g.n <= gTotal, `${g.n} of ${gTotal}`);
  step("only tiles near the camera are built (not the whole zone)", g.resident > 0 && g.resident < g.n * 0.6, `${g.resident} resident, ${g.baked} baked, of ${g.n}`);
  step("front grass overlaps no prop behind its row, on EVERY forest tile", g.chk.overlapPixels === 0 && g.chk.preOverlapPixels > 0, JSON.stringify(g.chk));
  { // Director: when the Tamer steps onto a tile only THAT clump moves; the neighbours stay at rest
    const r = await page.evaluate(async () => { const gs = window.__grass, keys = new Set(gs.liveKeys()); let pick = null; const NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [2, 0]];
      for (const k of keys) { const [x, y] = k.split(",").map(Number); if (NB.every(([dx, dy]) => keys.has((x + dx) + "," + (y + dy)))) { pick = { x, y }; break; } }
      if (!pick) return { pick: null };
      gs.reset(); gs.enter(pick.x - 1, pick.y); await new Promise((res) => setTimeout(res, 1200)); gs.enter(pick.x, pick.y); await new Promise((res) => setTimeout(res, 60));
      return { pick, here: gs.frameAt(pick.x, pick.y), others: NB.map(([dx, dy]) => gs.frameAt(pick.x + dx, pick.y + dy)) }; });
    step("stepping onto a grass tile moves only that clump; every neighbour within 2 tiles stays at rest", r.pick !== null && r.here !== "0" && r.others.every((f) => f === "0"), JSON.stringify(r)); }
  const probes = await page.evaluate(() => { const sc = window.__hiraya.scene, T = 64, out = []; for (const im of sc.canopy) { if (out.length >= 12) break; if (im.depth > 1500 && im.depth < 4400 && im.x < 1400 && im.displayHeight > 90) out.push(window.__grass.probe(Math.floor(im.x / T), Math.floor(im.depth / T) + 1)); } return out; });
  step("probe strips at real trunks: grass would overlap before the bake and never after", probes.length > 0 && probes.every((p) => p.post === 0) && probes.some((p) => p.pre > 0), JSON.stringify(probes.slice(0, 4)));
  const bare = await page.evaluate(() => { const c = window.__hiraya.ctl, out = []; for (const o of [...c.npcs, ...c.pois]) for (const f of [window.__grass, window.__reeds]) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (f.has(o.x + dx, o.y + dy)) out.push([o.id, o.x + dx, o.y + dy]); return out; });
  step("no grass or reed tile within reach of any NPC or discovery point", bare.length === 0, JSON.stringify(bare.slice(0, 4)));
  await page.screenshot({ path: `${OUT}/01_forest.png` });
  const pos = (await sql(`select pos_x x, pos_y y from tamers where account_id = '${acct}'`))[0]; step("server position untouched (no collision change)", pos.x === 14 && pos.y === 57);
  const [rx, ry] = rl.patches[0].tiles[40];
  await at(acct, rx, ry);
  const r = await page.evaluate(async () => { await window.__reeds.loadAll(); return { n: window.__reeds.count(), resident: window.__reeds.resident(), gres: window.__grass.resident(), chk: window.__reeds.check() }; });
  step("reeds cover the river zone", r.n > rTotal * 0.85 && r.n <= rTotal, `${r.n} of ${rTotal}`);
  step("grass tiles are released when the Tamer is far away", r.gres === 0, `${r.gres} grass resident`);
  step("reeds overlap no prop behind their row, on EVERY river tile", r.chk.overlapPixels === 0 && r.chk.preOverlapPixels > 0, JSON.stringify(r.chk));
  await page.screenshot({ path: `${OUT}/02_river.png` });
  await at(acct, 14, 57, base.replace("?", "?grass=0&"));
  step("?grass=0 turns both off", await page.evaluate(() => !window.__grass && !window.__reeds));
  await at(acct, 14, 57, base.replace("?", "?grasscalm=1&"));
  step("low-fps guard: with ?grasscalm=1 the sway stops (every resident tile stays on frame 0) and the grass is still there", await page.evaluate(async () => { await new Promise((r) => setTimeout(r, 1500)); const g = window.__grass; const sc = window.__game.scene.getScene("World"); const imgs = sc.children.list.filter((o) => o.texture && /^grass_/.test(o.texture.key) && o.frame); return !!g && g.calm() && g.resident() > 0 && imgs.length > 0 && imgs.every((o) => o.frame.name === "0"); }));
  step("no page errors", errs.length === 0, errs.join(" | "));
} finally { await browser.close(); await server.close?.(); await stack.stop?.(); }
console.log(`${results.filter(Boolean).length}/${results.length} steps passed`); process.exit(results.every(Boolean) ? 0 : 1);
