// Real-browser check of the opt-in combo TEST rules ("Test P1 combos"): ?combo=test plays several cards per turn with End Turn; a plain link is unchanged. Run: npm run build:playtest && node e2e/combo_check.mjs
import { existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import pg from "pg";
import { startServer } from "../tools/serve.ts";
import { startStack } from "../tools/stack.ts";
const pw = createRequire(import.meta.url)("playwright"); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const outIdx = process.argv.indexOf("--out"); const OUT = outIdx > 0 ? process.argv[outIdx + 1] : "e2e/out_combo"; mkdirSync(OUT, { recursive: true });
const results = []; const step = (n, ok, d = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  - " + d : ""}`); return ok; };
const until = async (p, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await p()) return true; } catch { /* busy */ } await sleep(150); } return false; };
const stack = await startStack({ guestRegistration: true, demoTaming: true, env: "demo" }); const PORT = 18097;
const server = await startServer({ port: PORT, dist: "dist-playtest", apiOrigin: stack.api, wsOrigin: stack.ws.replace(/^ws/, "http").replace(/\/ws$/, "") });
const sql = async (q) => { const c = new pg.Client({ connectionString: stack.dbUrl }); await c.connect(); const r = await c.query(q); await c.end(); return r.rows; };
const chromePath = existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined;
const browser = await pw.chromium.launch({ ...(chromePath ? { executablePath: chromePath } : {}), args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 960, height: 540 } })).newPage(); const errs = []; const frames = [];
page.on("pageerror", (e) => errs.push(String(e).slice(0, 160))); page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 160)); });
page.on("websocket", (ws) => ws.on("framereceived", (f) => { try { frames.push(JSON.parse(String(f.payload))); } catch { /* */ } }));
const whereOn = (pg, name) => pg.evaluate((name) => { const g = window.__game; if (!g) return null; const find = (l) => { for (const o of l) { if (o.name === name && o.active && o.visible) return o; if (o.list) { const r = find(o.list); if (r) return r; } } return null; };
  for (const sc of g.scene.getScenes(true)) { const o = find(sc.children.list); if (o) return true; } return null; }, name);
const has = async (n) => (await whereOn(page, n)) !== null;

const whereXY = (pg, name) => pg.evaluate((name) => {
  const g = window.__game; if (!g) return null;
  const find = (list) => { for (const o of list) { if (o.name === name && o.active && o.visible) return o; if (o.list) { const r = find(o.list); if (r) return r; } } return null; };
  for (const sc of g.scene.getScenes(true)) { const o = find(sc.children.list); if (!o) continue; const m = o.getWorldTransformMatrix(); const cam = sc.cameras.main; const p = cam.matrix.transformPoint(m.tx - cam.scrollX, m.ty - cam.scrollY); return { x: p.x, y: p.y }; }
  return null; }, name);
const lastView = (fr) => { for (let i = fr.length - 1; i >= 0; i--) if (fr[i].view?.state) return fr[i].view; return null; };
async function toBattle(p, fr, q) {
  await p.goto(`http://127.0.0.1:${PORT}/?guest=1&fast=1${q}`);
  if (!await until(() => fr.some((m) => m.type === "world_state"), 90000)) return false; await sleep(1500);
  const acct = (await sql(`select account_id id from tamers order by created_at desc limit 1`))[0].id;
  await sql(`update tamers set pos_x = 12, pos_y = 30 where account_id = '${acct}'`); await sql(`update beasts set level = 12, test_leveled = true where account_id = '${acct}'`);   // level 12: four cards, so a combo is possible
  await p.reload(); const from = fr.length;
  await until(() => fr.slice(from).some((m) => m.type === "world_state"), 60000); await sleep(2000);
  let dir = "ArrowDown"; const seen = () => fr.slice(from).some((m) => m.type === "encounter_start");
  for (let i = 0; i < 200 && !seen(); i++) { await p.keyboard.down(dir); await sleep(300); await p.keyboard.up(dir); dir = dir === "ArrowDown" ? "ArrowUp" : "ArrowDown"; await sleep(30); }
  return await until(() => whereXY(p, "action-wait"), 30000);
}
try {
  // A: combo account
  const okA = await toBattle(page, frames, "&combo=test");
  step("combo account: the battle opens", okA);
  let v = lastView(frames);
  step("the server runs this battle by the combo rules (state.rules = combo_p1, AP cap 4)", v?.state?.rules === "combo_p1" && v.state.units[v.state.current].maxAp === 4, JSON.stringify({ rules: v?.state?.rules }));
  step("the screen says COMBO TEST", !!(await whereXY(page, "combo-tag")));
  await page.screenshot({ path: `${OUT}/01_combo_battle.png` });
  { // trading-card layout at several screen sizes, hands of 4-7 cards, a long name; cards must stay inside the screen and clear of the Beasts' feet (nameplates are above them)
    const sizes = [[960, 540], [844, 390], [800, 360], [667, 375], [1280, 720], [1920, 1080]], cases = [];
    for (const [W, H] of sizes) for (const n of [4, 7]) {
      await page.setViewportSize({ width: W, height: H }); await sleep(500);
      const r = await page.evaluate((n) => { const sc = window.__game.scene.getScene("Battle"); if (!sc.__hand0) sc.__hand0 = sc.view.hand; const base = sc.__hand0.slice(0, 4), hand = [];
        for (let i = 0; i < n; i++) { const c = { ...base[i % base.length], id: "x" + i }; if (i === 2) c.name = "Extraordinarily Long Card Name"; hand.push(c); }
        sc.view.hand = hand; sc.renderDock(); sc.renderActions();
        const cards = sc.cardObjs.map((o) => { const [w, h] = o.getData("size"); return { l: o.x - w / 2, r: o.x + w / 2, t: o.y - h / 2, b: o.y + h / 2 }; });
        const feet = [...sc.units.values()].map((u) => u.feet.y), W = sc.scale.width, H = sc.scale.height;
        return { inside: cards.every((c) => c.l >= 0 && c.r <= W && c.t >= 0 && c.b <= H + 1), top: Math.round(Math.min(...cards.map((c) => c.t))), maxFeet: Math.round(Math.max(...feet)), w: Math.round(cards[0].r - cards[0].l), h: Math.round(cards[0].b - cards[0].t) }; }, n);
      cases.push([W, H, n, r]); await page.screenshot({ path: `${OUT}/layout_${W}x${H}_${n}.png` });
    }
    step("trading cards stay on screen at 960x540, 844x390, 800x360, 667x375, 1280x720, 1920x1080 with 4 and 7 cards", cases.every((c) => c[3].inside), JSON.stringify(cases.map((c) => [c[0], c[2], c[3].w + "x" + c[3].h, "top " + c[3].top, "feet " + c[3].maxFeet])));
    await page.setViewportSize({ width: 960, height: 540 }); await page.evaluate(() => { const sc = window.__game.scene.getScene("Battle"); sc.view.hand = sc.__hand0; sc.renderDock(); }); await sleep(600);
  }
  { // approved painting on a Special: thumbnail on the card face, big picture in the hold panel, and the hold plays nothing
    const w0 = lastView(frames), sp = w0.legal.find((x) => x.type === "card" && x.cardId.startsWith("card_verdant")); const seqH = w0.state.seq;
    step("the level 12 Sprigdeer has its Special (Verdant Tempest) in hand", !!sp);
    if (sp) { await sleep(1200); const pp = await whereXY(page, "card-" + sp.cardId); await page.mouse.move(pp.x, pp.y); await page.mouse.down(); await sleep(700);
      const open = await page.evaluate(() => !!window.__game.scene.getScene("Battle").children.list.find((o) => o.name === "card-panel")); await page.screenshot({ path: `${OUT}/05_special_hold_panel_art.png` }); await page.mouse.up(); await sleep(300);
      step("holding the Special opens its panel with the painting, and nothing is played", open && lastView(frames).state.seq === seqH, JSON.stringify({ open }));
      const hasTex = await page.evaluate(() => window.__game.textures.exists("cardart_card_verdant_tempest")); step("the painting texture was loaded on demand", hasTex); }
  }
  const cards = () => { const w = lastView(frames); const cur = w.state.units[w.state.current]; return { w, cur, legal: w.legal.filter((a) => a.type === "card") }; };
  let { cur, legal } = cards(); const uid = cur.uid; const seq0 = lastView(frames).state.seq;
  step("before a card: Wait is offered and End Turn is not", (await whereXY(page, "action-wait")) !== null && (await whereXY(page, "action-end_turn")) === null);
  // the combo flow (Director): tap card 1, tap card 2, tap the target if one is needed, Confirm; nothing is sent before Confirm
  const cr = lastView(frames).cardRules ?? {}; const byCost = [...legal].sort((x, y) => (cr[x.cardId]?.cost ?? 9) - (cr[y.cardId]?.cost ?? 9));
  const first = byCost[0].cardId, second = byCost[1].cardId; const seqQ = lastView(frames).state.seq; const nQ = frames.length;
  const p1 = await whereXY(page, "card-" + first); await page.mouse.click(p1.x, p1.y); await sleep(500);
  const p2 = await whereXY(page, "card-" + second); await page.mouse.click(p2.x, p2.y); await sleep(500);
  step("two cards queued: the combo HUD shows the queued AP and Confirm / Cancel replace Wait", (await whereXY(page, "combo-hud")) !== null && (await whereXY(page, "action-confirm")) !== null && (await whereXY(page, "action-cancel")) !== null && (await whereXY(page, "action-wait")) === null);
  await page.screenshot({ path: `${OUT}/02a_queued.png` });
  const ring = await page.evaluate(() => { const out = []; const walk = (l) => { for (const o of l) { if (o.name?.startsWith("combo-target-")) out.push(o.name); if (o.list) walk(o.list); } }; for (const sc of window.__game.scene.getScenes(true)) walk(sc.children.list); return out; });
  if (ring.length > 1) { const q = await whereXY(page, ring[0]); await page.mouse.click(q.x, q.y); await sleep(400); }
  await page.screenshot({ path: `${OUT}/02b_target_chosen.png` });
  step("nothing was sent to the server before Confirm", lastView(frames).state.seq === seqQ && !frames.slice(nQ).some((m) => (m.events ?? []).length), `target rings: ${ring.length}`);
  { // target rings (a card that offers several foes): drawn on the foes, tapping one marks it, tapping again elsewhere moves the mark
    const r = await page.evaluate(() => new Promise((res) => { const sc = window.__game.scene.getScene("Battle"), foes = [...sc.units.values()].filter((u) => u.view.side === "enemy").map((u) => u.view.id); let picked = null; sc.setComboTargets(foes, null, (id) => { picked = id; });
      const o = sc.children.list.flatMap((c) => c.list ?? []).find((x) => x.name === "combo-target-" + foes[0]); if (!o) { res({ rings: 0 }); return; } o.emit("pointerup"); res({ rings: foes.length, picked, first: foes[0] }); }));
    step("target rings appear on the foes and a tap picks one", r.rings >= 1 && r.picked === r.first, JSON.stringify(r)); await page.evaluate(() => window.__game.scene.getScene("Battle").setComboTargets([], null, () => {}));
  }
  const pc = await whereXY(page, "action-confirm"); await page.mouse.click(pc.x, pc.y);
  step("Confirm sends both cards in order; the same Beast is still up", await until(() => { const w = lastView(frames); const u = w.state.units[uid]; return w.state.current === uid && (u.usedList ?? []).length === 2 && u.usedList[0] === first && u.usedList[1] === second; }, 25000), JSON.stringify(lastView(frames).state.units[uid].usedList));
  await sleep(1500); await page.screenshot({ path: `${OUT}/02_after_first_card.png` });
  step("End Turn replaces Wait after a card", (await whereXY(page, "action-end_turn")) !== null && (await whereXY(page, "action-wait")) === null);
  ({ cur, legal } = cards());
  step("the played cards cannot be played again this turn (not legal) and are marked used", !legal.some((a) => a.cardId === first || a.cardId === second) && (cur.usedList ?? []).includes(first) && (cur.usedList ?? []).includes(second));
  const seq1 = lastView(frames).state.seq; const p2e = await whereXY(page, "action-end_turn"); await page.mouse.click(p2e.x, p2e.y);
  step("End Turn ends the turn: the server logs an end_turn event, the enemy acts, and the Beast starts a fresh turn (no cards used)", await until(() => { const w = lastView(frames); return w.state.seq > seq1 && frames.some((m) => (m.events ?? []).some((e) => e.type === "end_turn")) && ((w.state.units[uid].usedList ?? []).length === 0); }, 20000));
  await sleep(2500); await page.screenshot({ path: `${OUT}/04_next_turn.png` });
  step("no console or page errors (combo account)", errs.length === 0, errs.slice(0, 2).join(" | "));
  // B: a plain link, new guest account: unchanged rules
  const ctxB = await browser.newContext({ viewport: { width: 960, height: 540 } }); const pb = await ctxB.newPage(); const fb = [];
  pb.on("websocket", (ws) => ws.on("framereceived", (f) => { try { fb.push(JSON.parse(String(f.payload))); } catch { /* */ } }));
  const okB = await toBattle(pb, fb, "");
  const vb = lastView(fb);
  step("plain link: battle opens with the normal rules (no rules flag, no End Turn, no COMBO TEST)", okB && vb?.state?.rules === undefined && vb.state.units[vb.state.current].maxAp > 4 && (await whereXY(pb, "combo-tag")) === null && (await whereXY(pb, "action-end_turn")) === null, JSON.stringify({ rules: vb?.state?.rules }));
  await pb.screenshot({ path: `${OUT}/03_plain_battle.png` });
} catch (e) { step("combo check aborted", false, String(e).slice(0, 300)); }
await browser.close(); server.close(); await stack.stop(); const bad = results.filter((x) => !x).length; console.log(`${results.length - bad}/${results.length} steps passed`); process.exit(bad ? 1 : 0);
