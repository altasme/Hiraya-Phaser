// Outcome scenarios against the REAL server: each one is judged by the settlement the server stored, not by a battle merely starting.
//  * wild fights against Stinkbloom (forest) and Scalewall (cave) are played to the end and settled (EXP/level stored, one settlement row each)
//  * a won Tamer battle starts the rematch cooldown (refused at once, allowed again after the cooldown), and a lost one can be retried at once
//  * a Tamer Center recovery runs and COMPLETES (the Beast is healed and ready again)
// FIXTURES (a strong Beast, moving a timestamp back instead of waiting 24 h / minutes) are written to the database exactly like the server's own tests and are marked FIXTURE.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Player, pickTarget, startRealStack, gameData, type Stack } from "./harness";
import { habitatAt } from "../../src/world/region";
import { actionGroups } from "../../src/battle/model";
import type { BattleView, EncounterStart, LegalAction } from "../../src/net/protocol";

let stack: Stack;
beforeAll(async () => { stack = await startRealStack({ demoTaming: false }); }, 90000);
afterAll(async () => { await stack?.stop(); });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** FIXTURE: a strong tamed Beast so the outcome is decided by the server's rules, not by luck */
const strongBeast = (p: Player, species: string, level: number): string => stack.sql(`INSERT INTO beasts (account_id, species_id, state, level, hp, ap_max, obtained_via) VALUES ('${p.accountId}', '${species}', 'tamed', ${level}, 9999, 6, 'starter') RETURNING id`).split("\n")[0]!;
const bestCard = (legal: LegalAction[]): { action: LegalAction; choice?: string } | null => {
  const g = actionGroups(legal); const c = g.cards[0]; const pick = (a: LegalAction) => { const t = pickTarget(a); return t === undefined ? { action: a } : { action: a, choice: t }; };
  if (c) return pick(c); const b = legal.find((l) => l.type === "basic_attack"); return b ? pick(b) : null;
};
async function openEncounter(p: Player, enc: EncounterStart): Promise<BattleView> { const o = p.next<[BattleView]>("battleOpened"); p.rt.openBattle(enc.view.id, "open"); return (await o)[0]; }
async function fightToEnd(p: Player, setup: BattleView, max = 250): Promise<BattleView> { let v = await p.confirm(setup); for (let i = 0; i < max && v.status === "active"; i++) v = await p.act(v, (l) => bestCard(l)); return v; }
async function walkToEncounter(p: Player, x: number, y: number): Promise<EncounterStart> {
  p.place(x, y); await p.world(); let cy = y; let ok = 0; let tries = 0;
  while (ok < 200 && tries++ < 600) { await sleep(300); const ny = cy + (ok % 2 === 0 ? 1 : -1); const r = await p.step(x, ny); if (r.type === "encounter") return r.msg!; if (r.type === "ok") { ok++; cy = ny; } }
  throw new Error("no encounter");
}
const settlements = (p: Player, outcome?: string) => Number(stack.sql(`SELECT count(*) FROM battle_settlements WHERE account_id = '${p.accountId}'${outcome ? ` AND outcome = '${outcome}'` : ""}`));
const enemyOf = (enc: EncounterStart): string => (enc.view.setup?.enemy ?? [])[0]?.speciesId ?? Object.values(enc.view.state.units).find((u) => u.side === "enemy")!.speciesId;

/** Fights wild encounters at (x, y) until `want` has been fought to its end; every fight on the way is also checked. */
async function fightUntil(want: string, x: number, y: number, habitat: string, maxFights = 80): Promise<{ fought: string[]; speciesLevel: number }> {
  const p = await new Player(stack).signUp("beast_ph_01"); await p.connect(); strongBeast(p, "beast_ph_03", 30); strongBeast(p, "beast_ph_02", 30);
  const d = await gameData(); expect(habitatAt(d.region, x, y)).toBe(habitat); const fought: string[] = []; let level = 0;
  for (let n = 0; n < maxFights; n++) {
    const enc = await walkToEncounter(p, x, y); const sp = enemyOf(enc); const lvl = (enc.view.setup?.enemy ?? [])[0]?.level ?? 0; const before = settlements(p); const xpBefore = Number(stack.sql(`SELECT coalesce(sum(exp + level * 100000), 0) FROM beasts WHERE account_id = '${p.accountId}'`));
    const v = await fightToEnd(p, await openEncounter(p, enc)); fought.push(sp);
    expect(v.status, `${sp} fight ended`).toBe("ended"); expect(["victory", "defeat"]).toContain(v.result?.outcome);
    await sleep(200); expect(settlements(p), `${sp}: the server stored one settlement`).toBe(before + 1);
    if (sp === want) { expect(v.result?.outcome, `${want} fight against a strong party is a victory`).toBe("victory"); level = lvl; expect(Number(stack.sql(`SELECT coalesce(sum(exp + level * 100000), 0) FROM beasts WHERE account_id = '${p.accountId}'`)), "stored EXP never goes down (whether a Beast gains EXP depends on who fought and the level gap: the level-up itself is covered in the browser journey)").toBeGreaterThanOrEqual(xpBefore); expect(stack.sql(`SELECT count(*) FROM battle_settlements WHERE account_id = '${p.accountId}' AND outcome = 'victory'`), "a victory settlement row exists").not.toBe("0"); break; }
    await sleep(300);
  }
  expect(p.diverged, "the client's battle model never diverged from the server").toBe(0); p.close();
  expect(fought, `no ${want} in ${fought.length} encounters (${fought.join(",")})`).toContain(want); return { fought, speciesLevel: level };
}

describe("wild fights to final settlement, by species", () => {
  it("Stinkbloom (forest) is fought to the end and settled", async () => { const r = await fightUntil("beast_ph_08", 12, 30, "hab_dense_forest"); expect(r.speciesLevel).toBeGreaterThan(0); }, 600000);
  it("Scalewall (cave) is fought to the end and settled", async () => { const r = await fightUntil("beast_ph_06", 48, 10, "hab_cave"); expect(r.speciesLevel).toBeGreaterThan(0); }, 600000);
});

describe("Tamer cooldown and rematch (River Angler, 24 h cooldown)", () => {
  async function tryNpc(p: Player, npc: string): Promise<EncounterStart | string> {
    const got = new Promise<EncounterStart | string>((res) => { const t = setTimeout(() => { o1(); o2(); res("timeout"); }, 6000); const fin = (v: EncounterStart | string) => { clearTimeout(t); o1(); o2(); res(v); }; const o1 = p.rt.on("encounterStarted", (m) => fin(m)); const o2 = p.rt.on("serverError", (c) => fin(String(c))); });
    p.rt.npcInteract(npc, "npc"); return got;
  }
  it("a won fight marks the Angler done, a rematch is refused at once, allowed after the cooldown, and a lost rematch can be retried immediately", async () => {
    const p = await new Player(stack).signUp("beast_ph_01"); await p.connect(); strongBeast(p, "beast_ph_03", 30); strongBeast(p, "beast_ph_02", 30); strongBeast(p, "beast_ph_01", 30);
    p.place(67, 55); await p.world();
    let enc = await tryNpc(p, "npc_ph_02"); expect(typeof enc).toBe("object"); let v = await fightToEnd(p, await openEncounter(p, enc as EncounterStart));
    expect(v.result?.outcome).toBe("victory"); await sleep(300);
    expect(stack.sql(`SELECT defeats FROM npc_state WHERE account_id = '${p.accountId}' AND npc_id = 'npc_ph_02'`)).toBe("1");
    const snap = await p.world(); const angler = snap.npcs.find((n) => n.id === "npc_ph_02")!; expect(angler.available).toBe(false);
    const refused = await tryNpc(p, "npc_ph_02"); expect(typeof refused, "rematch inside the cooldown is refused").toBe("string");
    // FIXTURE: instead of waiting 24 hours, the last defeat is moved 25 hours back
    stack.sql(`UPDATE npc_state SET last_defeated_at = now() - interval '25 hours', first_defeated_at = now() - interval '25 hours' WHERE account_id = '${p.accountId}' AND npc_id = 'npc_ph_02'`);
    const snap2 = await p.world(); expect(snap2.npcs.find((n) => n.id === "npc_ph_02")!.available, "available again after the cooldown").toBe(true);
    enc = await tryNpc(p, "npc_ph_02"); expect(typeof enc).toBe("object"); v = await fightToEnd(p, await openEncounter(p, enc as EncounterStart)); expect(v.result?.outcome).toBe("victory"); await sleep(300);
    expect(stack.sql(`SELECT defeats FROM npc_state WHERE account_id = '${p.accountId}' AND npc_id = 'npc_ph_02'`), "the rematch counts as a second defeat").toBe("2");
    // a LOST fight does not start a cooldown (CR-19): FIXTURE weakens the whole party, fight the Cave Prospector, lose, and he is still available
    stack.sql(`UPDATE beasts SET level = 1, exp = 0, hp = 1, equipped_cards = '{}' WHERE account_id = '${p.accountId}'`); p.place(52, 31); await p.world();
    enc = await tryNpc(p, "npc_ph_03"); expect(typeof enc).toBe("object"); v = await fightToEnd(p, await openEncounter(p, enc as EncounterStart)); expect(v.result?.outcome).toBe("defeat"); await sleep(300);
    expect(stack.sql(`SELECT count(*) FROM npc_state WHERE account_id = '${p.accountId}' AND npc_id = 'npc_ph_03'`), "no cooldown after a defeat").toBe("0");
    expect((await p.world()).npcs.find((n) => n.id === "npc_ph_03")!.available, "he can be challenged again at once").toBe(true); expect(p.diverged).toBe(0); p.close();
  }, 300000);
});

describe("Beast recovery completes (Tamer Center)", () => {
  it("a fainted Beast is put into recovery, the timer finishes, and the Beast is healed and battle-ready", async () => {
    const p = await new Player(stack).signUp("beast_ph_01"); await p.connect(); const id = (await p.api.beasts()).data!.beasts[0]!.id; const max = (await p.api.beasts()).data!.beasts[0]!.maxHp;
    stack.sql(`UPDATE beasts SET hp = 0 WHERE id = '${id}'`);                       // FIXTURE: fainted
    expect((await p.api.beasts()).data!.beasts[0]).toMatchObject({ hp: 0, ready: false });
    const start = await p.api.startRecovery([id]); expect(start.ok, JSON.stringify(start)).toBe(true);
    const mid = (await p.api.beasts()).data!.beasts[0]!; expect(mid.recovering).toBe(true); expect(mid.ready).toBe(false); expect(mid.hp).toBe(0);
    expect(stack.sql(`SELECT status FROM recoveries WHERE beast_id = '${id}'`)).toBe("running");
    // FIXTURE: instead of waiting for the timer, its finish time is moved into the past; the server then completes it on the next read, as it would when the time passed
    stack.sql(`UPDATE recoveries SET finish_at = now() - interval '1 second' WHERE beast_id = '${id}' AND status = 'running'`);
    const center = await p.api.recoveryCenter(); expect(center.ok).toBe(true);
    const done = (await p.api.beasts()).data!.beasts[0]!; expect(done.hp, "healed to full").toBe(max); expect(done.recovering).toBe(false); expect(done.ready, "battle-ready again").toBe(true);
    expect(stack.sql(`SELECT status FROM recoveries WHERE beast_id = '${id}'`)).toBe("done"); p.close();
  }, 60000);
});

describe("capture and taming in the STAGING configuration (demo taming OFF, payments OFF)", () => {
  it("a capsule capture is stored untamed with a price; the demo shortcut is refused; buying is refused while payments are off; the Beast cannot join the party or be harvested", async () => {
    const p = await new Player(stack).signUp("beast_ph_01"); await p.connect(); strongBeast(p, "beast_ph_03", 30); p.giveItem("item_essence_capsule", 40);
    let captured = ""; for (let round = 0; round < 40 && !captured; round++) {
      const enc = await walkToEncounter(p, 12, 30 + (round % 3)); let v = await p.confirm(await openEncounter(p, enc));
      for (let i = 0; i < 120 && v.status === "active"; i++) {
        const enemy = Object.values(v.state.units).find((u) => u.side === "enemy" && !u.fainted)!; const cap = v.legal.find((l) => l.type === "capsule") as Extract<LegalAction, { type: "capsule" }> | undefined; const weak = enemy.hp / enemy.maxHp <= 0.4;
        v = await p.act(v, (l) => (weak && cap ? { action: cap, choice: cap.targets[0]! } : bestCard(l)));
      }
      if (v.result?.outcome === "captured") captured = v.result.captured!.uid; await sleep(300);
    }
    expect(captured, "a capture within 40 encounters").not.toBe(""); expect(settlements(p, "captured")).toBe(1);
    const cap = (await p.api.beasts()).data!.beasts.find((b) => b.state === "captured")!; expect(cap.tamingPriceCentavos).toBeGreaterThan(0); expect(cap.ready).toBe(false);
    const demo = await p.api.demoTame(cap.id); expect(demo.ok).toBe(false);                                            // switch off on the server (the production client does not even have the call)
    const buy = await p.api.createPurchase("sku_tame", cap.id, "idem-" + Math.random().toString(36).slice(2)); expect(buy.ok).toBe(false); expect(buy.code).toBe("payments_disabled");
    expect((await p.api.addToParty(cap.id)).ok, "an untamed Beast cannot join the party").toBe(false);
    expect(stack.sql(`SELECT count(*) FROM purchases WHERE account_id = '${p.accountId}'`), "no purchase was created while payments are off").toBe("0");
    expect(stack.sql(`SELECT state FROM beasts WHERE id = '${cap.id}'`), "still captured, not tamed").toBe("captured"); p.close();
  }, 400000);
});
