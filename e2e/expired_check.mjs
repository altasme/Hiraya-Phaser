// Forces encounter_expired during the battle transition and while an encounter is pending; the Tamer must be free to move afterwards and no raw code may be shown.
import { createRequire } from "node:module"; import { startStack } from "../tools/stack.ts"; import { startServer } from "../tools/serve.ts";
const pw = createRequire(import.meta.url)("playwright"); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const stack = await startStack({ guestRegistration: true, demoTaming: true, env: "demo" }); const server = await startServer({ port: 18095, dist: "dist-playtest", apiOrigin: stack.api, wsOrigin: stack.ws.replace(/^ws/, "http").replace(/\/ws$/, "") });
const b = await pw.chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await b.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: "block" })).newPage();
let ok = 0, bad = 0; const step = (n, c, d = "") => { c ? ok++ : bad++; console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + d)); };
await page.goto("http://127.0.0.1:18095/?guest=1&fast=1&audio=off&hd=0"); for (let i = 0; i < 120 && !(await page.evaluate(() => !!window.__game?.scene.getScene("World")?.sprite).catch(() => false)); i++) await sleep(500); await sleep(2500);
for (const mode of ["pending", "transition"]) {
  const r = await page.evaluate((mode) => { const h = window.__hiraya, s = h.services, w = h.scene; s.flow.phase = "pending"; s.flow.battleId = "ghost"; s.ctl.locked = true; w.panelOpen = true;
    if (mode === "transition") w.tr = { cancel() {} }; s.flow.hooks.onError("encounter_expired"); return { phase: s.flow.phase, locked: s.ctl.locked, panel: w.panelOpen, status: s.ctl.status, tr: !!w.tr }; }, mode);
  step(mode + ": phase idle, unlocked, panel closed, no transition", r.phase === "idle" && !r.locked && !r.panel && !r.tr, JSON.stringify(r));
  step(mode + ": skipped silently (no status text, no raw code)", r.status === "", r.status);
  const wt = await page.evaluate(() => { const h = window.__hiraya; h.services.flow.hooks.onLeft(true); return h.scene.waiting; }); step(mode + ": a persisted cancel does not raise the Resume button", wt === false, String(wt));
  const x0 = await page.evaluate(() => window.__hiraya.services.ctl.x); await page.evaluate(() => window.__hiraya.hold("right")); await sleep(900); await page.evaluate(() => window.__hiraya.hold("")); const x1 = await page.evaluate(() => window.__hiraya.services.ctl.x);
  step(mode + ": the Tamer can move again", x1 !== x0, x0 + "->" + x1);
}
{ const r = await page.evaluate(async () => { const h = window.__hiraya, w = h.scene; h.services.ctl.locked = true; w.panelOpen = true; h.services.flow.phase = "active"; w.scene.sleep(); await new Promise((r) => setTimeout(r, 300)); window.__game.events.emit("battle-abort", "encounter_expired"); await new Promise((r) => setTimeout(r, 600)); return { awake: !w.scene.isSleeping(), active: w.scene.isActive(), locked: h.services.ctl.locked, panel: w.panelOpen, phase: h.services.flow.phase, status: h.services.ctl.status }; });
  step("live battle abort: World awake, unlocked, idle, back in the world", r.awake && r.active && !r.locked && !r.panel && r.phase === "idle", JSON.stringify(r)); }
{ const r = await page.evaluate(async () => { const h = window.__hiraya, rt = h.services.rt, calls = []; const r0 = rt.resume.bind(rt), c0 = rt.cancelBattle.bind(rt); rt.resume = (...a) => { calls.push("resume"); }; rt.cancelBattle = (...a) => { calls.push("cancel"); };
    h.services.flow.phase = "idle"; h.scene.panelOpen = false; rt.emit("serverError", "in_battle", "x", "step"); const afterErr = { status: h.services.ctl.status, calls: [...calls] };
    rt.emit("battleState", { id: "ghost", status: "setup", kind: "wild", state: {}, setup: {} }); await new Promise((r) => setTimeout(r, 100));
    const out = { afterErr, calls, panel: h.scene.panelOpen, locked: h.services.ctl.locked }; rt.resume = r0; rt.cancelBattle = c0; h.services.flow.phase = "idle"; return out; });
  step("a step refused with in_battle and no local battle: no text, silent resume then cancel, no panel", r.afterErr.status === "" && r.calls[0] === "resume" && r.calls.includes("cancel") && !r.panel && !r.locked, JSON.stringify(r)); }
console.log(`${ok}/${ok + bad} passed`); await b.close(); await server.close?.(); await stack.stop?.(); process.exit(bad ? 1 : 0);
