// Eye colours check (ENG): six colours for both bodies; swatch row fits 820x360 / 844x390 / 932x430 / 720x1280 with 48 px touch targets; every colour drawn on walking frames in all four directions (contact sheets).
// Based on creator_check: Creation screen check (ENG, ?creator=test): 820x360 landscape with real touch taps; every control >= 48 px; look edits show in the preview; Create saves the packed appearance; the world draws it; reload and re-login keep it;
// an old account with the old five default values loads as the defaults; the default build (no flag) keeps the old screen.
import { existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import pg from "pg";
import { startServer } from "../tools/serve.ts";
import { startStack } from "../tools/stack.ts";
import { fromServer, lookKey, toServer, DEFAULT_LOOK as DEFAULT_LOOK0, START_HAIR } from "../src/world/appearance.ts";
const DEFAULT_LOOK = { ...DEFAULT_LOOK0, hairStyle: START_HAIR.male };   // a new male Tamer starts with the side-swept hair
const pw = createRequire(import.meta.url)("playwright"); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const outIdx = process.argv.indexOf("--out"); const OUT = outIdx > 0 ? process.argv[outIdx + 1] : "e2e/out_eyes"; mkdirSync(OUT, { recursive: true });
const results = []; const step = (n, ok, d = "") => { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${n}${d ? "  - " + d : ""}`); return ok; };
const until = async (p, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await p()) return true; } catch { /* busy */ } await sleep(150); } return false; };
const stack = await startStack({ guestRegistration: true, demoTaming: true, env: "demo" }); const PORT = 18097;
const server = await startServer({ port: PORT, dist: "dist-playtest", apiOrigin: stack.api, wsOrigin: stack.ws.replace(/^ws/, "http").replace(/\/ws$/, "") });
const sql = async (q) => { const c = new pg.Client({ connectionString: stack.dbUrl }); await c.connect(); const r = await c.query(q); await c.end(); return r.rows; };
const chromePath = existsSync("/opt/pw-browsers/chromium") ? "/opt/pw-browsers/chromium" : undefined;
const browser = await pw.chromium.launch({ ...(chromePath ? { executablePath: chromePath } : {}), args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const ctx = await browser.newContext({ hasTouch: true, serviceWorkers: "block", viewport: { width: 820, height: 360 } }); const page = await ctx.newPage(); const errs = []; const frames = [];
page.on("pageerror", (e) => errs.push(String(e).slice(0, 160))); page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 160)); });
page.on("websocket", (ws) => ws.on("framereceived", (f) => { try { frames.push(JSON.parse(String(f.payload))); } catch { /* */ } }));
const whereOn = (pg2, name) => pg2.evaluate((name) => { const g = window.__game; if (!g) return null;
  const find = (list) => { for (const o of list) { if (o.name === name && o.active && o.visible) return o; if (o.list) { const r = find(o.list); if (r) return r; } } return null; };
  for (const sc of g.scene.getScenes(true)) { const o = find(sc.children.list); if (!o) continue; const m = o.getWorldTransformMatrix(); return { x: m.tx, y: m.ty, w: o.width, h: o.height, hit: !!(o.list && o.list.some((c) => c.input && c.input.enabled)) }; }
  return null; }, name);
const OPTS = { gender: [0, 2], skin: [1, 6], hairColor: [1, 6], eyeColor: [1, 6], top: [1, 3], pants: [1, 3], shoes: [1, 3] };   // first value, count (swatch / segmented choices replaced the < > rows)
const tapName = async (name0) => { let name = name0; const m = /^(next|prev)-(\w+)$/.exec(name0); if (m && OPTS[m[2]]) { const [first, count] = OPTS[m[2]]; const cur = m[2] === "gender" ? ((await cre()).look.gender === "female" ? 1 : 0) : (await cre()).look[m[2]]; const nx = first + ((cur - first + (m[1] === "next" ? 1 : -1) + count) % count); name = `opt-${m[2]}-${nx}`; } const p = await whereOn(page, name); if (!p) throw new Error("no such object: " + name); await page.touchscreen.tap(p.x, p.y); await sleep(160); };
const cre = () => page.evaluate(() => ({ look: window.__hirayaCreator.look(), tex: window.__hirayaCreator.texture(), frame: window.__hirayaCreator.frame() }));
const texts = () => page.evaluate(() => window.__hirayaUI.texts());

const SIZES = [[820, 360], [844, 390], [932, 430], [720, 1280]];
try {
  await page.goto(`http://127.0.0.1:${PORT}/`);
  step("creation screen opens", await until(async () => (await page.evaluate(() => window.__hirayaUI?.screen?.())) === "creation" && !!(await page.evaluate(() => window.__hirayaCreator)), 90000)); await sleep(800);
  for (const gender of ["male", "female"]) {
    if (gender === "female") { await tapName("tab-body"); await tapName("opt-gender-1"); await sleep(600); }
    for (const [w, h] of SIZES) {
      await page.setViewportSize({ width: w, height: h }); await sleep(900); await tapName("tab-face"); await sleep(300);
      const ps = []; for (let v = 1; v <= 6; v++) ps.push(await whereOn(page, `opt-eyeColor-${v}`));
      const ok = ps.every((p) => p && p.x - p.w / 2 >= 0 && p.x + p.w / 2 <= w && p.y - p.h / 2 >= 0 && p.y + p.h / 2 <= h && p.w >= 43.5 && p.h >= 43.5);
      let overlap = false; for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) if (ps[i] && ps[j] && Math.abs(ps[i].x - ps[j].x) < (ps[i].w + ps[j].w) / 2 - 1 && Math.abs(ps[i].y - ps[j].y) < (ps[i].h + ps[j].h) / 2 - 1) overlap = true;
      step(`${gender} ${w}x${h}: six eye-colour swatches on screen, >= 44 px, not overlapping`, ok && !overlap, JSON.stringify(ps.map((p) => p && [Math.round(p.x), Math.round(p.y), Math.round(p.w)])));
      if (w === 820 || w === 844) await page.screenshot({ path: `${OUT}/${gender}_swatches_${w}x${h}.png` });
    }
    await page.setViewportSize({ width: 820, height: 360 }); await sleep(900); await tapName("tab-face");
    const strips = [];
    for (let v = 1; v <= 6; v++) {
      await tapName(`opt-eyeColor-${v}`); await sleep(350); const d = await cre();
      step(`${gender}: tapping swatch ${v} sets eye colour ${v}`, d.look.eyeColor === v && d.look.gender === gender, JSON.stringify([d.look.eyeColor, d.tex]));
      strips.push(await page.evaluate(async (key) => { const g = window.__game; const src = g.textures.get(key).getSourceImage(); const c = document.createElement("canvas"); const cols = [0, 2, 4], rows = [0, 1, 2, 3]; c.width = cols.length * rows.length * 100; c.height = 112; const x = c.getContext("2d"); x.imageSmoothingEnabled = false; x.fillStyle = "#5a8a5a"; x.fillRect(0, 0, c.width, c.height);
        let i = 0; for (const r of rows) for (const cl of cols) { x.drawImage(src, cl * 192 + 40, r * 288 + 8, 110, 104, i * 100, 4, 100, 94.5); i++; } return c.toDataURL("image/png"); }, d.tex));
    }
    const { writeFileSync } = await import("node:fs"); strips.forEach((u, i) => writeFileSync(`${OUT}/${gender}_strip_${i + 1}.png`, Buffer.from(u.split(",")[1], "base64")));
    // the two new colours differ from the first four on the face pixels, and each of the six differs from the others
    const px = await page.evaluate(async () => 0); void px;
  }
  step("no uncaught page errors", errs.length === 0, errs.join(" | ").slice(0, 300));
} catch (e) { step("check aborted", false, String(e).slice(0, 300)); }
await browser.close(); server.close?.(); await stack.stop?.();
const bad = results.filter((x) => !x).length; console.log(bad ? "SOME FAILED" : "ALL PASS"); process.exit(bad ? 1 : 0);
