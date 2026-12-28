// Every wait uses the approved loading screen (#boot), including the waits after sign-in / Create / starter. Delays /api/auth/me so the wait is visible.
import { createRequire } from "node:module"; import { startStack } from "../tools/stack.ts"; import { startServer } from "../tools/serve.ts";
const pw = createRequire(import.meta.url)("playwright"); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const stack = await startStack({ guestRegistration: true, demoTaming: true, env: "demo" }); const server = await startServer({ port: 18097, dist: "dist-playtest", apiOrigin: stack.api, wsOrigin: stack.ws.replace(/^ws/, "http").replace(/\/ws$/, "") });
const b = await pw.chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: "block" })).newPage();
let ok = 0, bad = 0; const step = (n, c, d = "") => { c ? ok++ : bad++; console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : " " + d)); };
await page.goto("http://127.0.0.1:18097/?guest=1&fast=1&audio=off&hd=0"); for (let i = 0; i < 120 && !(await page.evaluate(() => !!window.__game?.scene.getScene("World")?.sprite).catch(() => false)); i++) await sleep(500); await sleep(2500);
step("the loading screen is hidden in the world", await page.evaluate(() => { const e = document.getElementById("boot"); return !!e && e.classList.contains("gone") && getComputedStyle(e).visibility === "hidden"; }));
await page.route(/\/me$/, async (r) => { await sleep(2500); await r.continue(); });
await page.evaluate(() => window.__game.events.emit("ui-done", "register"));
await sleep(900);
const st = await page.evaluate(() => { const e = document.getElementById("boot"); return { shown: !!e && !e.classList.contains("gone") && getComputedStyle(e).visibility === "visible", msg: document.getElementById("boot-msg")?.textContent, bg: getComputedStyle(e).backgroundImage.includes("loading_keyart") }; });
step("during the wait the approved loading screen (key art + bar + message) is shown", st.shown && st.bg && /Wildlands/.test(st.msg ?? ""), JSON.stringify(st));
await page.screenshot({ path: process.env.S + "/ui/loading_wait_844.png" });
await sleep(6000);
step("it goes away again once the game is ready", await page.evaluate(() => document.getElementById("boot").classList.contains("gone")));
console.log(`${ok}/${ok + bad} passed`); await b.close(); await server.close?.(); await stack.stop?.(); process.exit(bad ? 1 : 0);
