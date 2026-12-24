import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { activeScenes, newGuest, press, pressWhenReady, sql, startEnv, waitFor, type Env } from "./helpers.ts";
import type { Page } from "playwright";
import { mkdirSync } from "node:fs";

let env: Env; const SHOTS = "docs/evidence";
const H = (page: Page) => page.evaluate(() => (window as any).__hiraya.overlay() as string);
beforeAll(async () => { env = await startEnv(); mkdirSync(SHOTS, { recursive: true }); });
afterAll(async () => { await env?.close(); });

/** Walks left/right in the forest until the server starts an encounter (its own RNG decides when). */
async function findEncounter(page: Page): Promise<void> {
  let dir = "ArrowLeft"; const t0 = Date.now();
  while (Date.now() - t0 < 120000 && (await H(page)) !== "PreBattle") { await page.keyboard.down(dir); await page.waitForTimeout(300); await page.keyboard.up(dir); dir = dir === "ArrowLeft" ? "ArrowRight" : "ArrowLeft"; }
  if ((await H(page)) !== "PreBattle") await page.screenshot({ path: `${SHOTS}/FAILED_no_encounter.png` });
  expect(await H(page)).toBe("PreBattle");
}
async function teleportToForest(page: Page): Promise<void> {
  await sql(env, "update tamers set pos_x=12, pos_y=46 where id=(select id from tamers order by created_at desc limit 1)");
  await page.reload(); await waitFor(page, () => (window as any).__hiraya && (window as any).__hiraya.snap(), 45000); expect((await page.evaluate(() => (window as any).__hiraya.pos())).x).toBe(12);
}
/** Plays a battle to the end with `choose` picking a button label each turn. Returns the lines of the result panel's outcome via the status text. */
async function playBattle(page: Page, choose: string[]): Promise<void> {
  await page.evaluate(() => (window as any).__hiraya.setSpeed(0)); const t1 = Date.now(); let ended = false;
  while (Date.now() - t1 < 150000) {
    if (await press(page, "Continue")) { ended = true; break; }
    let pressed = false; for (const l of choose) if (await press(page, l)) { pressed = true; break; }
    await page.waitForTimeout(pressed ? 120 : 150);
  }
  if (!ended) await page.screenshot({ path: `${SHOTS}/FAILED_battle_not_ended.png` }); expect(ended).toBe(true);
  await waitFor(page, () => (window as any).__hiraya.overlay() === "", 30000);
}

describe("browser journey against the real backend", () => {
  it("guest entry creates an account, a Tamer and the free starter, and the world loads", async () => {
    const { page, errors } = await newGuest(env);
    expect(await activeScenes(page)).toContain("World");
    expect(await page.evaluate(() => (window as any).__hiraya.pos())).toEqual({ x: 48, y: 51 });
    expect((await sql(env, "select species_id, state from beasts")).length).toBe(1);
    await page.waitForTimeout(800); await page.screenshot({ path: `${SHOTS}/world_desktop_1280x720.png` });
    expect(errors).toEqual([]);
  });

  it("walks one server-validated step at a time and the position persists", async () => {
    const { page } = await newGuest(env);
    await page.keyboard.down("ArrowRight"); await page.waitForTimeout(1200); await page.keyboard.up("ArrowRight");
    const pos = await page.evaluate(() => (window as any).__hiraya.pos()); expect(pos.x).toBeGreaterThan(48); expect(pos.x).toBeLessThanOrEqual(48 + 6);   // <= 4 steps/s: never faster than the server allows
    const [row] = await sql(env, "select pos_x from tamers order by created_at desc limit 1"); expect(row.pos_x).toBe(pos.x);
  });

  it("an encounter opens the pre-battle screen, Fight starts the battle, and the battle ends in a server result", async () => {
    const { page, errors } = await newGuest(env); await teleportToForest(page); await findEncounter(page);
    await page.waitForTimeout(500); await page.screenshot({ path: `${SHOTS}/prebattle_1280x720.png` });
    await pressWhenReady(page, "Fight"); await waitFor(page, () => (window as any).__hiraya.overlay() === "Battle"); await pressWhenReady(page, "Basic Attack"); await page.screenshot({ path: `${SHOTS}/battle_1280x720.png` });
    await playBattle(page, ["Basic Attack"]);
    expect(await activeScenes(page)).toContain("World"); expect(errors).toEqual([]);
  }, 300000);
});
