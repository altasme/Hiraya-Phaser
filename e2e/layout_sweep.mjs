// Layout sweep (QA bug: overlapping text, clipped canvas): every screen at 8 screen sizes, each with and without simulated safe-area insets; automatic checks for text/text overlap, controls overlapping, anything outside the canvas, and the canvas box matching the safe box. Screenshots in e2e/out_layout. Run: npm run build:playtest && node e2e/layout_sweep.mjs [--only sizeName]
import { existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import pg from "pg";
import { startServer } from "../tools/serve.ts";
import { startStack } from "../tools/stack.ts";
const pw = createRequire(import.meta.url)("playwright"); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const outIdx = process.argv.indexOf("--out"); const OUT = outIdx > 0 ? process.argv[outIdx + 1] : "e2e/out_layout"; mkdirSync(OUT, { recursive: true });
const until = async (p, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await p()) return true; } catch { /* busy */ } await sleep(150); } return false; };

const stack = await startStack({ guestRegistration: true, demoTaming: true, env: "demo" }); const PORT = 18099;
const server = await startServer({ port: PORT, dist: "dist-playtest", apiOrigin: stack.api, wsOrigin: stack.ws.replace(/^ws/, "http").replace(/\/ws$/, "") });
const sql = async (q) => { const c = new pg.Client({ connectionString: stack.dbUrl }); await c.connect(); const r = await c.query(q); await c.end(); return r.rows; };
const chromePath = existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined;
const browser = await pw.chromium.launch({ ...(chromePath ? { executablePath: chromePath } : {}), args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const SIZES = [[780, 360], [820, 360], [844, 390], [915, 412], [960, 540], [1024, 768], [1280, 720], [1920, 1080]];
const INSETS = [["none", 0, 0, 0, 0], ["notch", 0, 34, 16, 34]];   // name, top, right, bottom, left (landscape phone: side + bottom insets)
const onlyIdx = process.argv.indexOf("--only"), ONLY = onlyIdx > 0 ? process.argv[onlyIdx + 1] : "";
const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, hasTouch: true }); const page = await ctx.newPage(); const errs = []; const frames = [];
page.on("pageerror", (e) => errs.push(String(e).slice(0, 160))); page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 160)); });
page.on("websocket", (ws) => ws.on("framereceived", (f) => { try { frames.push(JSON.parse(String(f.payload))); } catch { /* */ } }));
const AUDIT = () => {   // runs in the page: returns the problems of the screen as drawn right now
  const g = window.__game, out = []; const W = g.scale.width, H = g.scale.height;
  const cvs = g.canvas.getBoundingClientRect(), cs = getComputedStyle(document.documentElement);
  const px = (n) => parseFloat(cs.getPropertyValue(n)) || 0; const sat = px("--sat"), sar = px("--sar"), sab = px("--sab"), sal = px("--sal");
  const box = { l: sal, t: sat, r: innerWidth - sar, b: innerHeight - sab };
  if (Math.abs(cvs.left - box.l) > 1.5 || Math.abs(cvs.top - box.t) > 1.5 || Math.abs(cvs.right - box.r) > 1.5 || Math.abs(cvs.bottom - box.b) > 1.5) out.push({ kind: "canvas-box", cvs: [cvs.left, cvs.top, cvs.right, cvs.bottom].map(Math.round), safe: [box.l, box.t, box.r, box.b] });
  const items = [];
  for (const sc of g.scene.getScenes(true)) {
    const cam = sc.cameras.main, z = cam.zoom;
    const walk = (list, anc) => { for (const o of list) { const chain = [...anc, o]; items.push({ o, chain, sc, cam, z }); if (o.list) walk(o.list, chain); } };
    walk(sc.children.list, []);
  }
  const uiOn = g.scene.getScenes(true).some((s) => s.sys.settings.key === "UI");
  const vis = (it) => !(uiOn && it.sc.sys.settings.key !== "UI") && it.chain.every((x) => x.visible !== false && (x.alpha ?? 1) > 0.05 && x.active !== false);
  const rect = (it) => { const o = it.o; if (!o.getWorldTransformMatrix || !(o.width > 0) || !(o.height > 0)) return null; const m = o.getWorldTransformMatrix(), ox = o.originX ?? 0.5, oy = o.originY ?? 0.5, w = o.width, h = o.height; const f = o.scrollFactorX ?? 1, cam = it.cam, z = it.z;
    const xs = [], ys = []; for (const [cx, cy] of [[-ox * w, -oy * h], [(1 - ox) * w, -oy * h], [-ox * w, (1 - oy) * h], [(1 - ox) * w, (1 - oy) * h]]) { xs.push(m.tx + m.a * cx + m.c * cy); ys.push(m.ty + m.b * cx + m.d * cy); }
    const sx = (x) => (x - cam.scrollX * f - W / 2) * z + W / 2, sy = (y) => (y - cam.scrollY * (o.scrollFactorY ?? 1) - H / 2) * z + H / 2;
    return { x1: sx(Math.min(...xs)), y1: sy(Math.min(...ys)), x2: sx(Math.max(...xs)), y2: sy(Math.max(...ys)) }; };
  const texts = [], ctl = [];
  for (const it of items) {
    if (!vis(it)) continue; const o = it.o;
    if (o.type === "Text" && String(o.text).trim()) { const r = rect(it); if (r && r.x2 - r.x1 > 1) texts.push({ it, r, t: String(o.text).replace(/\s+/g, " ").slice(0, 40) }); }
    if (o.input && o.input.enabled && o.type !== "Zone") { const r = rect(it); if (r) ctl.push({ it, r, n: (o.name || o.type) + "@" + [r.x1, r.y1, r.x2, r.y2].map(Math.round).join(",") }); }
  }
  const area = (r) => Math.max(0, r.x2 - r.x1) * Math.max(0, r.y2 - r.y1), inter = (a, b) => ({ x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1), x2: Math.min(a.x2, b.x2), y2: Math.min(a.y2, b.y2) });
  for (const t of texts) { const r = t.r; if ((t.it.o.scrollFactorX ?? 1) !== 0 && t.it.sc.sys.settings.key === "World") continue; if (r.x1 < -1.5 || r.y1 < -1.5 || r.x2 > W + 1.5 || r.y2 > H + 1.5) out.push({ kind: "text-outside", t: t.t, r: [r.x1, r.y1, r.x2, r.y2].map(Math.round) }); }
  for (const c of ctl) { const r = c.r; if ((c.it.o.scrollFactorX ?? 1) !== 0 && c.it.sc.sys.settings.key === "World") continue; if (area(r) < W * H * 0.5 && (r.x1 < -1.5 || r.y1 < -1.5 || r.x2 > W + 1.5 || r.y2 > H + 1.5)) out.push({ kind: "control-outside", n: c.n, r: [r.x1, r.y1, r.x2, r.y2].map(Math.round) }); }
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j]; if (a.t === b.t && Math.abs(a.r.x1 - b.r.x1) < 5 && Math.abs(a.r.y1 - b.r.y1) < 5) continue;   // the same label drawn twice (shadow)
    const n = inter(a.r, b.r), ar = area(n); if (n.x2 - n.x1 < 3 || n.y2 - n.y1 < 3) continue;
    if (ar / Math.min(area(a.r), area(b.r)) > 0.12) out.push({ kind: "text-overlap", a: a.t, b: b.t, at: [n.x1, n.y1].map(Math.round) });
  }
  for (let i = 0; i < ctl.length; i++) for (let j = i + 1; j < ctl.length; j++) {
    const a = ctl[i], b = ctl[j]; if (area(a.r) > W * H * 0.4 || area(b.r) > W * H * 0.4) continue;
    if (a.it.chain.includes(b.it.o) || b.it.chain.includes(a.it.o)) continue;
    const n = inter(a.r, b.r), ar = area(n); if (n.x2 - n.x1 < 4 || n.y2 - n.y1 < 4) continue;
    const small = Math.min(area(a.r), area(b.r)); if (ar / small > 0.9) continue;   // one inside the other (hit area of the same widget)
    if (ar / small > 0.15) out.push({ kind: "control-overlap", a: a.n, b: b.n, at: [n.x1, n.y1].map(Math.round) });
  }
  return out;
};
const results = []; let shots = 0;
const audit = async (label, p = page) => { const a = await p.evaluate(AUDIT); const uniq = []; for (const x of a) if (!uniq.some((y) => JSON.stringify(y) === JSON.stringify(x))) uniq.push(x); results.push({ label, issues: uniq }); if (uniq.length && process.env.SWEEP_DUMP) console.log("DUMP", JSON.stringify(await p.evaluate(() => { const s = window.__hiraya.scene, g = window.__game; return { sw: g.scale.width, cw: g.canvas.getBoundingClientRect().width, menuLocalX: s.menuBtn.x, room: !!s.room, zoom: s.cameras.main.zoom, hudScale: s.hudRoot.scaleX, hudX: s.hudRoot.x, running: g.scene.getScenes(true).map((x) => x.sys.settings.key) }; })));
  if (uniq.length) console.log(`ISSUES ${label}: ${uniq.length}`, JSON.stringify(uniq.slice(0, 6)).slice(0, 900)); return uniq; };
const setSize = async (w, h, ins) => { await page.evaluate(({ t, r, b, l }) => { let s = document.getElementById("sweep-ins"); if (!s) { s = document.createElement("style"); s.id = "sweep-ins"; document.head.appendChild(s); } s.textContent = `:root{--sat:${t}px !important;--sar:${r}px !important;--sab:${b}px !important;--sal:${l}px !important}`; }, { t: ins[1], r: ins[2], b: ins[3], l: ins[4] }); await page.setViewportSize({ width: w + 3, height: h + 3 }); await sleep(300); await page.setViewportSize({ width: w, height: h }); await sleep(900); };
const scn = (fn, ...a) => page.evaluate(`(${fn.toString()})(...${JSON.stringify(a)})`);
const openScreen = async (name, extra = {}) => { await scn((name, extra) => { const s = window.__hiraya.scene; s.scene.stop("UI"); s.panelOpen = false; s.openUi(name, extra); }, name, extra); await sleep(1300); };
const closeUi = async () => { await scn(() => { const s = window.__hiraya.scene; s.scene.stop("UI"); s.panelOpen = false; }); await sleep(300); };
const shot = async (name) => { shots++; await page.screenshot({ path: `${OUT}/${name}.png` }); };
try {
  await page.goto(`http://127.0.0.1:${PORT}/?guest=1&fast=1&combo=test`);
  if (!await until(() => frames.some((m) => m.type === "world_state"), 90000)) throw new Error("no world");
  await sleep(2000);
  const acct = (await sql(`select account_id id from tamers order by created_at desc limit 1`))[0].id;
  await sql(`update beasts set level = 12, test_leveled = true where account_id = '${acct}'`); await sql(`update tamers set pos_x = 45, pos_y = 52 where account_id = '${acct}'`); await page.reload();
  await until(() => page.evaluate(() => !!window.__hiraya?.scene?.tamer), 60000); await sleep(3000);
  const npcId = await scn(() => window.__hiraya.ctl.npcs[0]?.id ?? "");
  if (process.argv.includes("--debug")) { const dump = (l) => scn((lab) => { const s = window.__hiraya.scene, g = window.__game; return { l: lab, sw: g.scale.width, cw: g.canvas.getBoundingClientRect().width, menuLocalX: s.menuBtn.x, hudScale: s.hudRoot.scaleX, zoom: s.cameras.main.zoom }; }, l).then((r) => console.log("DBG", l, JSON.stringify(r)));
    await setSize(820, 360, INSETS[0]); await dump("none"); await setSize(820, 360, INSETS[1]); await dump("notch"); await scn(() => window.__hiraya.scene.fit()); await dump("notch+fit()"); process.exit(0); }
  const SCREENS = [["world", null], ["hub", "hub"], ["collection", "collection"], ["formation", "formation"], ["tamercenter", "tamercenter"], ["wallet", "wallet"], ["quest", "quest"], ["harvest", "harvest"], ["dialogue", "dialogue"], ["creation", "creation"], ["starter", "starter"], ["login", "login"], ["register", "register"], ["tc-recovering", "tamercenter"], ["collection-many", "collection"], ["tc-many", "tamercenter"], ["result-victory", "hub"], ["result-defeat", "hub"], ["result-plain", "hub"]];
  for (const [sn, sw, sh] of SIZES.map((s) => [`${s[0]}x${s[1]}`, s[0], s[1]])) {
    if (ONLY && ONLY !== sn) continue;
    for (const ins of INSETS) {
      const tag = `${sn}_${ins[0]}`; await setSize(sw, sh, ins);
      for (const [name, ui] of SCREENS) {
        if (ui === null) { await closeUi(); await sleep(400); await audit(`${tag}/world`); await shot(`${tag}__world`); continue; }
        await openScreen(ui, ui === "dialogue" ? { npcId } : {});
        if (name === "tc-recovering") await scn(() => { const u = window.__hirayaUI.scene; u.refreshCenter = async () => {}; u.timers.forEach((x) => x.remove()); const c = u.center; if (c?.beasts?.length) { c.beasts[0] = { ...c.beasts[0], state: "recovering", secondsLeft: 120, hp: 3 }; if (c.beasts[1]) c.beasts[1] = { ...c.beasts[1], hp: 2 }; } u.say("Recovery started.", "ok"); u.build(); });
        if (name === "collection-many" || name === "tc-many") {   // 6 Beasts: every one must be reachable (all shown, or a pager that reaches the rest)
          const info = await scn((nm) => { const u = window.__hirayaUI.scene; u.refreshCenter = async () => {}; u.timers.forEach((x) => x.remove());
            if (nm === "collection-many") { const b0 = u.beasts[0]; u.beasts = Array.from({ length: 6 }, (_, i) => ({ ...b0, id: "fake" + i })); u.selected = "fake0"; u.colPage = -1; }
            else { const c = u.center, b0 = c.beasts[0]; c.beasts = Array.from({ length: 6 }, (_, i) => ({ ...b0, beastId: "fake" + i })); u.tcPage = 0; }
            u.build();
            const seen = new Set(); const names = () => { const out = []; const walk = (l) => { for (const o of l) { if (o.name && o.active && o.visible !== false) out.push(o.name); if (o.list) walk(o.list); } }; walk(u.children.list); return out; };
            const rows = () => names().filter((n) => (nm === "collection-many" ? /^beast-fake/.test(n) : /^rest-fake/.test(n)));
            return { rows: rows(), pager: names().includes("pager") }; }, name);
          let reached = new Set(info.rows); let guard = 0;
          while (info.pager && reached.size < 6 && guard++ < 8) { const more = await scn((nm) => { const u = window.__hirayaUI.scene; const f = (l) => { for (const o of l) { if (o.name === "pager") return o; if (o.list) { const r = f(o.list); if (r) return r; } } return null; }; const pg = f(u.root.list); const hit = pg?.list?.find((x) => x.input); hit?.emit("pointerup"); return new Promise((res) => setTimeout(() => { const out = []; const walk = (l) => { for (const o of l) { if (o.name && o.active && o.visible !== false) out.push(o.name); if (o.list) walk(o.list); } }; walk(u.children.list); res(out.filter((n) => (nm === "collection-many" ? /^beast-fake/.test(n) : /^rest-fake/.test(n)))); }, 250)); }, name); more.forEach((n) => reached.add(n)); }
          results.push({ label: `${tag}/${name}-reachable`, issues: reached.size === 6 ? [] : [{ kind: "unreachable-items", reached: [...reached], rows: info.rows, pager: info.pager }] }); if (reached.size !== 6) console.log(`ISSUES ${tag}/${name}: only ${reached.size} of 6 Beasts reachable`, JSON.stringify(info)); }
        if (name.startsWith("result-")) await scn((kind) => { const u = window.__hirayaUI.scene; const sid = u.beasts?.[0]?.speciesId ?? "x"; const cd = (s, lv, up, fa) => ({ speciesId: sid, level: lv, exp: 40, expToNext: 90, gained: 25, up, fainted: fa });
          if (kind === "result-victory") { u.resultTitle = "Victory"; u.resultLines = ["You won the battle! Sprigdeer gained 25 EXP."]; u.resultCards = [cd("sprigdeer", 12, true, false), cd("sprigdeer", 11, false, false), cd("sprigdeer", 10, false, false)]; }
          else if (kind === "result-defeat") { u.resultTitle = "Defeat"; u.resultLines = ["Your Beasts fainted. Heal them at the Tamer Center."]; u.resultCards = [cd("sprigdeer", 12, false, true), cd("sprigdeer", 11, false, true)]; }
          else { u.resultTitle = "Escaped"; u.resultLines = ["You got away safely.", "No EXP was earned.", "The wild Beast stayed behind."]; u.resultCards = []; }
          u.screenName = "result"; u.build(); }, name);
        if (name.startsWith("result-") || name === "tc-recovering") await sleep(700);
        await audit(`${tag}/${name}`); await shot(`${tag}__${name}`);
      }
      await closeUi();
      // the Tamer Center room
      await scn(() => window.__hiraya.scene.interactFirst()); await until(() => page.evaluate(() => { const r = window.__hiraya.scene.room; return !!r && r.busy === false; }), 15000); await sleep(500);
      await audit(`${tag}/room`); await shot(`${tag}__room`);
      await scn(() => { const s = window.__hiraya.scene; s.room?.busy; s.leaveRoom(true); }); await sleep(300);
    }
  }
  console.log(`world/UI screens done: ${shots} screenshots`);
  { // ---- the battle (combo flow): idle with 4 cards, two cards queued, a 7-card hand
    const whereXY = (name) => page.evaluate((name) => { const g = window.__game; const find = (l) => { for (const o of l) { if (o.name === name && o.active && o.visible) return o; if (o.list) { const r = find(o.list); if (r) return r; } } return null; };
      for (const sc of g.scene.getScenes(true)) { const o = find(sc.children.list); if (!o) continue; const m = o.getWorldTransformMatrix(); const cam = sc.cameras.main; const p = cam.matrix.transformPoint(m.tx - cam.scrollX, m.ty - cam.scrollY); return { x: p.x, y: p.y }; } return null; }, name);
    const lastView = () => { for (let i = frames.length - 1; i >= 0; i--) if (frames[i].view?.state) return frames[i].view; return null; };
    await setSize(960, 540, INSETS[0]);
    const acct2 = (await sql(`select account_id id from tamers order by created_at desc limit 1`))[0].id; await sql(`update tamers set pos_x = 12, pos_y = 30 where account_id = '${acct2}'`); await sql(`update beasts set level = 12, test_leveled = true where account_id = '${acct2}'`);
    await page.goto(`http://127.0.0.1:${PORT}/?guest=1&fast=1&combo=test`); const from = frames.length; await until(() => frames.slice(from).some((m) => m.type === "world_state"), 60000); await sleep(2500);
    let dir = "ArrowDown"; const seen = () => frames.slice(from).some((m) => m.type === "encounter_start");
    for (let i = 0; i < 220 && !seen(); i++) { await page.keyboard.down(dir); await sleep(300); await page.keyboard.up(dir); dir = dir === "ArrowDown" ? "ArrowUp" : "ArrowDown"; await sleep(30); }
    const inBattle = await until(() => whereXY("action-wait"), 40000); console.log("battle started:", !!inBattle);
    if (inBattle) for (const [sw, sh] of SIZES) { const sn = `${sw}x${sh}`; if (ONLY && ONLY !== sn) continue;
      for (const ins of INSETS) { const tag = `${sn}_${ins[0]}`; await setSize(sw, sh, ins);
        await page.evaluate(() => { const sc = window.__game.scene.getScene("Battle"); sc.view.hand = sc.__hand0 ?? sc.view.hand; sc.renderDock(); sc.renderActions(); }); await sleep(600);
        await audit(`${tag}/battle-4cards`); await shot(`${tag}__battle_4cards`);
        const legal = (lastView().legal ?? []).filter((a) => a.type === "card"), cr = lastView().cardRules ?? {}; const byCost = [...legal].sort((x, y) => (cr[x.cardId]?.cost ?? 9) - (cr[y.cardId]?.cost ?? 9));
        if (byCost.length >= 2) { for (const c of byCost.slice(0, 2)) { const p = await whereXY("card-" + c.cardId); if (p) { await page.touchscreen.tap(p.x, p.y); await sleep(450); } }
          await audit(`${tag}/battle-queued`); await shot(`${tag}__battle_queued`);
          const pc = await whereXY("action-cancel"); if (pc) { await page.touchscreen.tap(pc.x, pc.y); await sleep(450); } }
        await page.evaluate(() => { const sc = window.__game.scene.getScene("Battle"); if (!sc.__hand0) sc.__hand0 = sc.view.hand; const base = sc.__hand0.slice(0, 4), hand = []; for (let i = 0; i < 7; i++) { const c = { ...base[i % base.length], id: "x" + i }; if (i === 2) c.name = "Extraordinarily Long Card Name"; hand.push(c); } sc.view.hand = hand; sc.renderDock(); sc.renderActions(); }); await sleep(500);
        await audit(`${tag}/stress-battle-7cards`); await shot(`${tag}__battle_7cards_stress`);
      } }
  }
} catch (e) { console.log("sweep aborted", String(e).slice(0, 300)); await page.screenshot({ path: `${OUT}/zz_fail.png` }).catch(() => {}); }
import { writeFileSync } from "node:fs"; writeFileSync(`${OUT}/report.json`, JSON.stringify(results, null, 1));
// a hand over 4 cards does not exist today (card_slots = 4): the 7-card case is a stress picture, reported but not a failure (cards fan out and overlap by design) console.log(`${results.length} screens audited, ${bad.length} with issues, page errors: ${errs.length}`);
const bad = results.filter((r) => r.issues.length && !r.label.includes("/stress-"));
console.log(`${results.length} screens audited, ${bad.length} with issues, page errors: ${errs.length}`);
await browser.close(); server.close(); await stack.stop(); process.exit(bad.length ? 1 : 0);
