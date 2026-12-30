// The painted NPCs in the world (Scout, Angler, Prospector, Warden): textures, Tamer scale and feet line, depth, facing, dialogue; screenshots at phone size. Run: node e2e/npc_painted_check.mjs --out <dir>
import { existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import pg from "pg";
import { startServer } from "../tools/serve.ts";
import { startStack } from "../tools/stack.ts";
import { tcWalkable, tcIsDoor } from "../src/world/tcroom.ts";
const pw = createRequire(import.meta.url)("playwright"); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const outIdx = process.argv.indexOf("--out"); const OUT = outIdx > 0 ? process.argv[outIdx + 1] : "e2e/out_tcroom"; mkdirSync(OUT, { recursive: true });
const results = []; const step = (n, ok, d = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  - " + d : ""}`); return ok; };
const until = async (p, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await p()) return true; } catch { /* busy */ } await sleep(150); } return false; };
const stack = await startStack({ guestRegistration: true, demoTaming: true, env: "demo" }); const PORT = 18098;
const server = await startServer({ port: PORT, dist: "dist-playtest", apiOrigin: stack.api, wsOrigin: stack.ws.replace(/^ws/, "http").replace(/\/ws$/, "") });
const sql = async (q) => { const c = new pg.Client({ connectionString: stack.dbUrl }); await c.connect(); const r = await c.query(q); await c.end(); return r.rows; };
const chromePath = existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined;
const browser = await pw.chromium.launch({ ...(chromePath ? { executablePath: chromePath } : {}), args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 844, height: 390 } })).newPage(); const errs = []; const frames = [];
page.on("pageerror", (e) => errs.push(String(e).slice(0, 160))); page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 160)); });
page.on("websocket", (ws) => ws.on("framereceived", (f) => { try { frames.push(JSON.parse(String(f.payload))); } catch { /* */ } }));
const whereOn = (pg, name) => pg.evaluate((name) => { const g = window.__game; if (!g) return null; const find = (l) => { for (const o of l) { if (o.name === name && o.active && o.visible) return o; if (o.list) { const r = find(o.list); if (r) return r; } } return null; };
  for (const sc of g.scene.getScenes(true)) { const o = find(sc.children.list); if (o) return true; } return null; }, name);

const whereXY = (pg, name) => pg.evaluate((name) => {
  const g = window.__game; if (!g) return null;
  const find = (list) => { for (const o of list) { if (o.name === name && o.active && o.visible) return o; if (o.list) { const r = find(o.list); if (r) return r; } } return null; };
  for (const sc of g.scene.getScenes(true)) { const o = find(sc.children.list); if (!o) continue; const m = o.getWorldTransformMatrix(); const cam = sc.cameras.main; const p = cam.matrix.transformPoint(m.tx - cam.scrollX, m.ty - cam.scrollY); return { x: p.x, y: p.y }; }
  return null; }, name);
const sc = (fn, ...a) => page.evaluate(`(${fn.toString()})(...${JSON.stringify(a)})`);
const st = () => sc(() => { const s = window.__hiraya.scene; return { room: !!s.room, ox: s.room?.ox ?? 0, busy: s.room?.busy ?? null, cx: s.tamer.cx, cy: s.tamer.cy, panel: s.panelOpen, bx: s.cameras.main.getBounds().x }; });
const press = async (key) => { await page.keyboard.down(key); await sleep(40); await page.keyboard.up(key); const t0 = Date.now(); while (Date.now() - t0 < 3000) { await sleep(60); if (!(await sc(() => window.__hiraya.scene.tamer.isMoving))) break; } await sleep(60); };   // a tap = exactly one tile
const NPCS = [["scout", 28, 51], ["angler", 68, 55], ["prospector", 52, 30], ["warden", 47, 26]];
const settle = async (x, y, acct) => { await sql(`update tamers set pos_x = ${x}, pos_y = ${y} where account_id = '${acct}'`); await page.reload(); const f = frames.length; await until(() => frames.slice(f).some((m) => m.type === "world_state"), 60000); await sleep(3000); };
try {
  await page.goto(`http://127.0.0.1:${PORT}/?guest=1&fast=1`);
  step("guest enters the world", await until(() => frames.some((m) => m.type === "world_state"), 90000)); await sleep(1500);
  const acct = (await sql(`select account_id id from tamers order by created_at desc limit 1`))[0].id;
  const info = (name) => sc((name) => { const s = window.__hiraya.scene; const tex = (k) => { const t = s.textures.exists(k) ? s.textures.get(k).getSourceImage() : null; return t ? [t.width, t.height] : null; };
    const o = s.children.list.find((o) => o.type === "Image" && o.texture && new RegExp("^npc_" + name).test(o.texture.key));
    return { tex: [tex("npc_" + name), tex("npc_" + name + "_side"), tex("npc_" + name + "_back")], npc: o ? { key: o.texture.key, flip: o.flipX, y: o.y, dh: o.displayHeight, depth: o.depth } : null, tamerDh: s.sprite.displayHeight }; }, name);
  for (const [name, x, y] of NPCS) {
    await settle(x + 2, y, acct); const a = await info(name);
    step(`${name}: painted front/side/back loaded (192x288)`, a.tex.every((t) => JSON.stringify(t) === "[192,288]"), JSON.stringify(a.tex));
    step(`${name}: Tamer scale, feet line and depth`, !!a.npc && Math.abs(a.npc.dh - a.tamerDh) < 0.5 && Math.abs(a.npc.y - (y + 0.5) * 64) < 0.5 && Math.abs(a.npc.depth - a.npc.y) < 0.5, JSON.stringify([a.npc, a.tamerDh]));
    step(`${name}: faces the Tamer on its right (mirrored side view)`, a.npc?.key === `npc_${name}_side` && a.npc.flip === true, JSON.stringify(a.npc));
    await page.screenshot({ path: `${OUT}/${name}_1_world_right.png` });
    await settle(x, y + 2, acct); const b = await info(name); step(`${name}: front view when the Tamer is below`, b.npc?.key === `npc_${name}`, JSON.stringify(b.npc));
    await page.screenshot({ path: `${OUT}/${name}_2_world_front.png` });
    await settle(x, y + 1, acct); const isOpen = () => sc(() => !!window.__hirayaUI && window.__hirayaUI.texts().some((t) => /Battle/.test(t)));
    let opened = false; for (let i = 0; i < 4 && !opened; i++) { await page.keyboard.press("e"); opened = await until(isOpen, 3000); }   // the key press can land while the world is still settling after the reload
    step(`${name}: talking opens the dialogue`, opened);
    const bb = await sc((name) => { const g = window.__game; const find = (l, out = []) => { for (const o of l) { if (o.type === "Image" && o.texture && o.texture.key === "npc_" + name && o.visible && o.scaleX > 0.55) out.push(o); if (o.list) find(o.list, out); } return out; }; for (const s of g.scene.getScenes(true)) { const im = find(s.children.list)[0]; if (im) { const b = im.getBounds(); return { top: b.top, bottom: b.bottom, h: g.scale.height }; } } return null; }, name);
    console.log(name, "portrait bounds", JSON.stringify(bb)); step(`${name}: dialogue portrait is fully on screen (nothing cut at the bottom)`, !!bb && bb.bottom <= bb.h - 2 && bb.top >= 0, JSON.stringify(bb));
    await page.screenshot({ path: `${OUT}/${name}_3_dialogue.png` });
    await page.keyboard.press("Escape"); await sleep(400);
  }
  step("no page errors", errs.length === 0, errs.join(" | ").slice(0, 200));
} catch (e) { step("script", false, String(e).slice(0, 300)); }
await browser.close(); server.close(); await stack.stop();
console.log(results.every(Boolean) ? "ALL PASS" : "SOME FAILED"); process.exit(results.every(Boolean) ? 0 : 1);
