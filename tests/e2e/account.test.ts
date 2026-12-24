import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { activeScenes, press, pressWhenReady, sql, startEnv, waitFor, type Env } from "./helpers.ts";
import type { Page } from "playwright";
import { mkdirSync } from "node:fs";

let env: Env; const SHOTS = "docs/evidence";
beforeAll(async () => { env = await startEnv(); mkdirSync(SHOTS, { recursive: true }); });
afterAll(async () => { await env?.close(); });
const open = async (page: Page) => { await page.goto(`${env.base}/?debug=1`); await page.waitForSelector("#em", { timeout: 30000 }); };
const fill = async (page: Page, email: string, pw: string) => { await page.fill("#em", email); await page.fill("#pw", pw); };
const scenes = (page: Page) => activeScenes(page);
const ready = (page: Page) => waitFor(page, () => (window as any).__game?.scene.isActive("World") && (window as any).__hiraya?.snap(), 45000);

describe("accounts through the browser UI (real backend)", () => {
  const email = `e2e-${Date.now()}@example.test`, password = "correct horse battery staple";
  it("register -> Tamer creation -> free starter choice -> world; reload resumes; sign out and log in again", async () => {
    const ctx = await env.browser.newContext({ viewport: { width: 1280, height: 720 } }); const page = await ctx.newPage(); const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e))); page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await open(page);
    await page.screenshot({ path: `${SHOTS}/auth_1280x720.png` });
    await page.click("#sw"); await fill(page, email, password); await page.click("#go");
    await page.waitForSelector("#nm", { timeout: 15000 });
    await page.fill("#nm", "ab"); await page.click("#go"); expect(await page.textContent("#err")).toContain("3-16");
    await page.fill("#nm", `Tamer${Date.now() % 100000}`); await page.click("#go");
    await waitFor(page, () => (window as any).__game.scene.isActive("Starter"), 20000);
    await page.waitForTimeout(600); await page.screenshot({ path: `${SHOTS}/starter_1280x720.png` });
    await pressWhenReady(page, "Pick PH_Mudhorn".replace("PH_", "")); await pressWhenReady(page, "Choose this Beast");
    await pressWhenReady(page, "Choose"); await pressWhenReady(page, "Done");
    await ready(page); expect(await scenes(page)).toContain("World");
    const rows = await sql(env, "select species_id, obtained_via from beasts"); expect(rows).toEqual([{ species_id: "beast_ph_02", obtained_via: "starter" }]);
    // a reload restores the session from the saved refresh token (no login form)
    await page.reload(); await ready(page); expect(await scenes(page)).toContain("World");
    // sign out via the Collection screen, then log in again with the same credentials
    await pressWhenReady(page, "Collection"); await pressWhenReady(page, "Sign out"); await page.waitForSelector("#em", { timeout: 15000 });
    await fill(page, email, "wrong password here"); await page.click("#go"); await waitFor(page, () => document.querySelector("#err")?.textContent?.includes("not right") ?? false, 15000);
    await fill(page, email, password); await page.click("#go"); await ready(page); expect(await scenes(page)).toContain("World");
    expect(errors.filter((e) => !/401/.test(e))).toEqual([]);
  }, 180000);

  it("logging in from a second browser replaces the first session (close 4001) and the first returns to the login screen", async () => {
    const c1 = await env.browser.newContext({ viewport: { width: 1280, height: 720 } }), p1 = await c1.newPage(); await open(p1); await fill(p1, email, password); await p1.click("#go"); await ready(p1);
    const c2 = await env.browser.newContext({ viewport: { width: 1280, height: 720 } }), p2 = await c2.newPage(); await open(p2); await fill(p2, email, password); await p2.click("#go"); await ready(p2);
    await p1.waitForSelector("#em", { timeout: 20000 }); expect(await p1.textContent("#err")).toContain("Signed in somewhere else");
    expect(await scenes(p2)).toContain("World");
  }, 120000);

  it("a dropped connection reconnects with backoff and the world resyncs from the server", async () => {
    const ctx = await env.browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage(); await open(page); await fill(page, email, password); await page.click("#go"); await ready(page);
    await page.evaluate(() => { const rt = (window as any).__hiraya.session.rt; (window as any).__reconnects = 0; (window as any).__states = []; rt.on("state", (s: string) => (window as any).__states.push(s)); rt.on("reconnected", () => { (window as any).__reconnects++; }); rt.socket.close(); });
    try { await waitFor(page, () => (window as any).__reconnects === 1, 30000); } catch (e) { console.log("STATES", await page.evaluate(() => (window as any).__states)); throw e; }
    expect(await page.evaluate(() => (window as any).__hiraya.session.rt.state)).toBe("ready"); expect(await press(page, "Collection")).toBe(true);
  }, 90000);
});
