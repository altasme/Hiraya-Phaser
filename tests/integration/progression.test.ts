// Capture, taming, EXP and levels, NPC Tamer battles, the Warden and the cave gate, harvesting and the economy, against the REAL server.
// The server decides every outcome; these tests read what it stored. Fixtures that a client cannot cause (a strong party, capsules, a level) are
// written to the database exactly as the server's own tests do and are marked FIXTURE.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { habitatAt } from "../../src/world/region";
import { Player, gameData, pickTarget, startRealStack, type Stack } from "./harness";
import { actionGroups } from "../../src/battle/model";
import { newIdemKey } from "../../src/net/api";
import type { BattleView, EncounterStart, LegalAction } from "../../src/net/protocol";

let stack: Stack;
beforeAll(async () => { stack = await startRealStack(); }, 90000);
afterAll(async () => { await stack?.stop(); });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** FIXTURE: a strong tamed Beast (level, full HP) so a fight against an NPC is decided by the server's rules, not by luck */
function strongBeast(p: Player, species: string, level: number): string {
  return stack.sql(`INSERT INTO beasts (account_id, species_id, state, level, hp, ap_max, obtained_via) VALUES ('${p.accountId}', '${species}', 'tamed', ${level}, 9999, 6, 'starter') RETURNING id`).split("\n")[0]!;
}
const bestCard = (legal: LegalAction[]): { action: LegalAction; choice?: string } | null => {
  const g = actionGroups(legal); const c = g.cards[0]; const pick = (a: LegalAction) => { const t = pickTarget(a); return t === undefined ? { action: a } : { action: a, choice: t }; };
  if (c) return pick(c); const b = legal.find((l) => l.type === "basic_attack"); return b ? pick(b) : null;
};
async function fightToEnd(p: Player, setup: BattleView, formation?: Record<string, string>, policy: (l: LegalAction[], v: BattleView) => { action: LegalAction; choice?: string } | null = (l) => bestCard(l), max = 200): Promise<BattleView> {
  let v = await p.confirm(setup, formation as never);
  for (let i = 0; i < max && v.status === "active"; i++) v = await p.act(v, (l) => policy(l, v));
  return v;
}
async function openEncounter(p: Player, enc: EncounterStart): Promise<BattleView> {
  const o = p.next<[BattleView]>("battleOpened"); p.rt.openBattle(enc.view.id, "open"); return (await o)[0];
}
async function forestEncounter(p: Player, x = 12, y = 30): Promise<EncounterStart> {
  // Only steps the server ACCEPTED count (a refused step, e.g. too fast under machine load, rolls no encounter): up to 150 accepted steps, at most 500 attempts.
  p.place(x, y); await p.world(); let cy = y; let ok = 0; let tries = 0; let lastRefusal = ""; const trail: string[] = [];
  while (ok < 150 && tries++ < 500) { await sleep(tries > 1 && lastRefusal ? 400 : 270); const ny = cy + (ok % 2 === 0 ? 1 : -1); const r = await p.step(x, ny); if (r.type === "encounter") return r.msg!; trail.push(`${r.type}@${r.x},${r.y}`); if (trail.length > 6) trail.shift(); if (r.type === "ok") { cy = ny; ok++; lastRefusal = ""; } else lastRefusal = `${r.type}:${r.reason ?? ""}`; }
  const d = await gameData(); throw new Error(`no encounter in ${ok} accepted steps (${tries} attempts, last refusal ${lastRefusal || "none"}); last steps ${trail.join(" ")}; habitat at last tile ${String(habitatAt(d.region, x, cy))}; stored position ${p.stack.sql(`SELECT pos_x || ',' || pos_y FROM tamers WHERE account_id = '${p.accountId}'`)}; encounter state ${p.stack.sql(`SELECT pity || \x27 pity, \x27 || steps_since_battle || \x27 quiet\x27 FROM tamer_world WHERE account_id = '${p.accountId}'`)}`);
}
async function npcFight(p: Player, npcId: string, near: { x: number; y: number }): Promise<BattleView> {
  p.place(near.x, near.y); await p.world(); const e = p.next<[EncounterStart]>("encounterStarted"); p.rt.npcInteract(npcId, "npc"); const enc = (await e)[0];
  expect(enc.source).toBe("npc"); const setup = await openEncounter(p, enc); return fightToEnd(p, setup);
}

describe("first wild encounter is the guided fight (approved onboarding values)", () => {
  it("the first forest encounter uses the approved guided species and level for the chosen starter, and the early band is level 2 to 3", async () => {
    const d = await gameData(); const ob = d.onboarding as { guided_fight: { level: number; by_starter: Record<string, string> }; early_band: { encounters: number; level_min: number; level_max: number } };
    const p = await new Player(stack).signUp("beast_ph_03"); await p.connect(); const enc = await forestEncounter(p);
    const first = enc.view.setup ? enc.view : enc.view; const en = (first.setup?.enemy ?? [])[0] ?? Object.values(first.state.units).find((u) => u.side === "enemy")!;
    expect(en.speciesId).toBe(ob.guided_fight.by_starter["beast_ph_03"]); expect(en.level).toBe(ob.guided_fight.level); expect(ob.early_band).toMatchObject({ encounters: 6, level_min: 2, level_max: 3 }); p.close();
  }, 90000);
});

describe("capture and taming (real server)", () => {
  it("a capsule throw is a server roll: the capture event carries the server's chance and roll; a caught Beast is stored untamed with a taming price; the demo switch tames it free and it can never be harvested", async () => {
    const p = await new Player(stack).signUp("beast_ph_01"); await p.connect(); p.giveItem("item_essence_capsule", 30);
    let capturedId = ""; let throws = 0;
    for (let round = 0; round < 30 && !capturedId; round++) {
      const enc = await forestEncounter(p, 12, 30 + (round % 3)); const setup = await openEncounter(p, enc);
      let v = await p.confirm(setup);
      for (let i = 0; i < 100 && v.status === "active"; i++) {
        const enemy = Object.values(v.state.units).find((u) => u.side === "enemy" && !u.fainted)!; const cap = v.legal.find((l) => l.type === "capsule") as Extract<LegalAction, { type: "capsule" }> | undefined;
        const weak = enemy.hp / enemy.maxHp <= 0.4;
        v = await p.act(v, (l) => (weak && cap ? { action: cap, choice: cap.targets[0]! } : bestCard(l)));
        const ev = p.events.filter((e) => e.type === "capture_attempt"); throws = ev.length;
      }
      if (v.result?.outcome === "captured") capturedId = v.result.captured!.uid;
      await sleep(300);
    }
    expect(throws).toBeGreaterThan(0); const att = p.events.find((e) => e.type === "capture_attempt")!;
    if (att.type === "capture_attempt") { expect(att.chance).toBeGreaterThanOrEqual(5); expect(att.chance).toBeLessThanOrEqual(95); expect(att.success).toBe(att.roll < att.chance); }
    expect(p.diverged).toBe(0); expect(capturedId, "no capture in 30 encounters").not.toBe("");
    const beasts = (await p.api.beasts()).data!.beasts; const cap = beasts.find((b) => b.state === "captured")!; expect(cap).toBeDefined(); expect(cap.tamingPriceCentavos).toBeGreaterThan(0); expect(cap.ready).toBe(false);          // captured is not battle-ready until tamed
    expect(stack.sql(`SELECT count(*) FROM battle_settlements WHERE account_id = '${p.accountId}' AND outcome = 'captured'`)).toBe("1");
    expect((await p.api.addToParty(cap.id)).ok).toBe(false);                                                                       // an untamed Beast cannot join the party
    const tamed = await p.api.demoTame(cap.id); expect(tamed.ok).toBe(true); expect(tamed.data!.beast).toMatchObject({ state: "tamed", ready: true });
    expect(tamed.data!.beast.obtainedVia).toBe("capture_demo"); expect((await p.api.addToParty(cap.id)).ok).toBe(true);
    const hv = await p.api.harvest(cap.id, newIdemKey(), 0); expect(hv.ok).toBe(false); expect(hv.code).toBe("demo_tamed_not_harvestable"); p.close();
  }, 240000);

  it("paid taming (payments flag on): the price is the server's rarity price; create, sandbox pay, fulfilled, Beast tamed and harvestable at a tier level; Beast Energy credited once; harvest replay changes nothing", async () => {
    const d = await gameData(); const noDemo = await startRealStack({ demoTaming: false });
    try {
      const p = await new Player(noDemo).signUp("beast_ph_01"); noDemo.sql("UPDATE feature_flags SET enabled = true WHERE key = 'payments_enabled'");
      const id = noDemo.sql(`INSERT INTO beasts (account_id, species_id, state, level, hp, ap_max, obtained_via) VALUES ('${p.accountId}', 'beast_ph_02', 'captured', 10, 60, 6, 'capture') RETURNING id`).split("\n")[0]!;
      const listed = (await p.api.beasts()).data!.beasts.find((b) => b.id === id)!; const price = listed.tamingPriceCentavos!; expect(price).toBeGreaterThan(0);
      const key = newIdemKey(); const buy = await p.api.createPurchase("sku_tame", id, key); expect(buy.ok, JSON.stringify([buy.status, buy.code, buy.message])).toBe(true);
      const pid = (buy.data as { purchase: { id: string; amountCentavos?: number } }).purchase.id; if ((buy.data as { purchase: { amountCentavos?: number } }).purchase.amountCentavos !== undefined) expect((buy.data as { purchase: { amountCentavos: number } }).purchase.amountCentavos).toBe(price);
      const again = await p.api.createPurchase("sku_tame", id, key); expect((again.data as { purchase: { id: string } }).purchase.id).toBe(pid);                        // same idempotency key: same purchase
      { const pay = await p.api.sandboxPay(pid); expect(pay.ok, JSON.stringify([pay.status, pay.code, pay.message])).toBe(true); }
      expect(((await p.api.purchase(pid)).data as { purchase: { status: string } }).purchase.status).toBe("fulfilled");
      const tamed = (await p.api.beasts()).data!.beasts.find((b) => b.id === id)!; expect(tamed.state).toBe("tamed"); expect(tamed.obtainedVia).toBe("capture");
      const pre = (await p.api.harvestPreview(id)).data as { preview: { eligible: boolean; tier: number; beMicro: number; permanent: boolean } }; expect(pre.preview).toMatchObject({ eligible: true, tier: 10, permanent: true }); expect(pre.preview.beMicro).toBeGreaterThan(0);
      expect(d.params["harvest_levels"]).toEqual([10, 30]);
      const wBefore = (await p.api.wallet()).data!.wallet.be.availableMicro; const k2 = newIdemKey();
      const bad = await p.api.harvest(id, newIdemKey(), pre.preview.beMicro + 1); expect(bad.ok).toBe(false);                                                         // the client must send the amount its screen showed
      const h = await p.api.harvest(id, k2, pre.preview.beMicro); expect(h.ok).toBe(true);
      const wAfter = (await p.api.wallet()).data!.wallet.be.availableMicro; expect(wAfter - wBefore).toBe(pre.preview.beMicro);
      const h2 = await p.api.harvest(id, k2, pre.preview.beMicro); expect((h2.data as { replayed: boolean }).replayed).toBe(true); expect((await p.api.wallet()).data!.wallet.be.availableMicro).toBe(wAfter);
      expect((await p.api.beasts()).data!.beasts.find((b) => b.id === id)).toBeUndefined();                                                                             // harvested Beasts leave the collection
    } finally { await noDemo.stop(); }
  }, 120000);
});

describe("EXP, levels and cards (real server)", () => {
  it("expToNext follows the approved curve 20 + 6 x L squared at every level and the level cap is read from the data", async () => {
    const d = await gameData(); const ex = d.params["exp_to_next"] as unknown as { base: number; per_level_squared: number }; const p = await new Player(stack).signUp("beast_ph_01");
    for (const L of [1, 2, 5, 9, 14, 20]) { stack.sql(`UPDATE beasts SET level = ${L}, exp = 0 WHERE account_id = '${p.accountId}'`); expect((await p.api.beasts()).data!.beasts[0]!.expToNext).toBe(ex.base + ex.per_level_squared * L * L); }
  });
  it("cards unlock by level exactly as the species data says; equipping a locked card is refused; equipping an unlocked one is stored", async () => {
    const d = await gameData(); const sp = d.species["beast_ph_03"]!; const p = await new Player(stack).signUp("beast_ph_03");
    const unlockedAt = (lvl: number) => sp.cards.filter((c) => c.unlock_level <= lvl).map((c) => c.id).sort();
    for (const L of [1, 5, 12]) { stack.sql(`UPDATE beasts SET level = ${L} WHERE account_id = '${p.accountId}'`); expect([...(await p.api.beasts()).data!.beasts[0]!.unlockedCards].sort()).toEqual(unlockedAt(L)); }
    const b = (await p.api.beasts()).data!.beasts[0]!; stack.sql(`UPDATE beasts SET level = 1 WHERE id = '${b.id}'`);
    expect((await p.api.equipCards(b.id, ["card_fang_strike"])).ok).toBe(false); expect((await p.api.equipCards(b.id, ["card_venom_spit"])).ok).toBe(true); expect((await p.api.beasts()).data!.beasts[0]!.equippedCards).toEqual(["card_venom_spit"]);
  });
  it("a won wild fight gives the survivors EXP as the server computed it, and EXP past the threshold levels the Beast up", async () => {
    const p = await new Player(stack).signUp("beast_ph_01"); await p.connect(); const b0 = (await p.api.beasts()).data!.beasts[0]!;
    stack.sql(`UPDATE beasts SET exp = ${b0.expToNext - 1} WHERE id = '${b0.id}'`); let won: BattleView | null = null;
    for (let i = 0; i < 8 && !won; i++) { const enc = await forestEncounter(p, 12, 30); const setup = await openEncounter(p, enc); const end = await fightToEnd(p, setup); if (end.result!.outcome === "victory") won = end; else { stack.sql(`UPDATE beasts SET hp = 44 WHERE id = '${b0.id}'`); await sleep(300); } }
    expect(won, "no victory in 8 fights").not.toBeNull(); expect(won!.result!.rewards!.expEach).toBeGreaterThan(0); expect(won!.result!.rewards!.recipients).toContain(b0.id);
    const b1 = (await p.api.beasts()).data!.beasts[0]!; expect(b1.level).toBeGreaterThan(1); expect(b1.maxHp).toBeGreaterThan(b0.maxHp); p.close();
  }, 240000);
});

describe("NPC Tamer battles, the Warden and the cave gate (real server)", () => {
  it("the Trail Scout: a won fight settles once, marks the Scout done and starts the rematch rule; a second interaction is refused", async () => {
    const p = await new Player(stack).signUp("beast_ph_01"); await p.connect(); strongBeast(p, "beast_ph_02", 20); strongBeast(p, "beast_ph_03", 20); stack.sql(`UPDATE beasts SET level = 20, hp = 9999 WHERE account_id = '${p.accountId}'`);
    for (const s of [["front", 0], ["mid", 1], ["back", 2]] as const) void s;
    const end = await npcFight(p, "npc_ph_01", { x: 28, y: 52 }); expect(end.result!.outcome).toBe("victory"); expect(p.diverged).toBe(0);
    const w = await p.world(); const scout = w.npcs.find((n) => n.id === "npc_ph_01")!; expect(scout.available).toBe(false); expect(["done", "cooldown"]).toContain(scout.reason);
    const err = p.next<[string, string, string]>("serverError"); p.rt.npcInteract("npc_ph_01", "npc2"); expect(["done", "cooldown", "npc_unavailable"]).toContain((await err)[0]);
    expect(stack.sql(`SELECT count(*) FROM battle_settlements WHERE account_id = '${p.accountId}' AND outcome = 'victory'`)).toBe("1"); p.close();
  }, 180000);

  it("the Gate Warden: defeating them opens the cave gate and only then; before that the gate tile is refused; the Warden is done afterwards", async () => {
    const d = await gameData(); const g = d.region.gates[0]!; const p = await new Player(stack).signUp("beast_ph_01"); await p.connect();
    for (const sp of ["beast_ph_02", "beast_ph_03", "beast_ph_04"]) strongBeast(p, sp, 30); stack.sql(`UPDATE beasts SET level = 30, hp = 9999 WHERE account_id = '${p.accountId}'`);
    p.place(g.rect[0], g.rect[1] + 1); await p.world(); expect(await p.step(g.rect[0], g.rect[1])).toMatchObject({ type: "reject", reason: "gated" });
    const end = await npcFight(p, "npc_ph_04", { x: 47, y: 25 }); expect(end.result!.outcome).toBe("victory");
    const w = await p.world(); const warden = w.npcs.find((n) => n.id === "npc_ph_04")!; expect(warden.available).toBe(false); expect(warden.reason).toBe("done");
    p.place(g.rect[0], g.rect[1] + 1); await p.world(); await sleep(300); const open = await p.step(g.rect[0], g.rect[1]); expect(open.type).toBe("ok");                         // the gate is open now
    expect(stack.sql(`SELECT key FROM world_flags WHERE account_id = '${p.accountId}'`)).toBe(g.requires_flag); p.close();
  }, 240000);

  it("a defeat costs nothing but time: all Beasts faint, the battle ends in defeat, no EXP or reward, and the Beasts must recover before the next fight", async () => {
    const p = await new Player(stack).signUp("beast_ph_01"); await p.connect(); p.place(47, 25); await p.world();
    const e = p.next<[EncounterStart]>("encounterStarted"); p.rt.npcInteract("npc_ph_04", "npc"); const enc = (await e)[0]; const setup = await openEncounter(p, enc);
    let v = await p.confirm(setup); for (let i = 0; i < 100 && v.status === "active"; i++) v = await p.act(v, (l) => { const d = l.find((x) => x.type === "defend"); return d ? { action: d } : null; });
    expect(v.result!.outcome).toBe("defeat"); expect(v.result!.rewards).toBeNull(); const b = (await p.api.beasts()).data!.beasts[0]!; expect(b.hp).toBe(0); expect(b.ready).toBe(false);
    const w = await p.world(); expect(w.npcs.find((n) => n.id === "npc_ph_04")!.available).toBe(true);                       // the Warden can be challenged again
    expect(stack.sql(`SELECT count(*) FROM world_flags WHERE account_id = '${p.accountId}'`)).toBe("0"); p.close();
  }, 120000);
});

describe("discovery points (real server)", () => {
  it("the Eel Pool starts the approved wild fight (Sparkeel L7, capture allowed) and is marked used when won; a point out of reach answers too_far", async () => {
    const p = await new Player(stack).signUp("beast_ph_01"); await p.connect(); strongBeast(p, "beast_ph_02", 25); stack.sql(`UPDATE beasts SET level = 25, hp = 9999 WHERE account_id = '${p.accountId}'`);
    p.place(80, 40); await p.world(); const err = p.next<[string]>("serverError"); p.rt.poiInteract("poi_ph_01", "poi"); expect((await err)[0]).toBe("too_far");
    p.place(85, 40); await p.world(); const e = p.next<[EncounterStart]>("encounterStarted"); p.rt.poiInteract("poi_ph_01", "poi"); const enc = (await e)[0]; expect(enc.source).toBe("poi");
    const setup = await openEncounter(p, enc); expect(setup.setup!.enemy[0]).toMatchObject({ speciesId: "beast_ph_05", level: 7 }); const end = await fightToEnd(p, setup);
    if (end.result!.outcome === "victory" || end.result!.outcome === "captured") { const w = await p.world(); expect(w.pois.find((x) => x.id === "poi_ph_01")!.available).toBe(false); } p.close();
  }, 180000);
});

describe("40-round wild stalemate (server rule D-DES-087/091, shown by the client)", () => {
  const defendOnly = (l: LegalAction[]): { action: LegalAction } | null => { const d = l.find((x) => x.type === "defend"); return d ? { action: d } : null; };
  it("a wild fight nobody wins ends in a draw after round 40: no EXP, no reward, HP kept, one draw settlement, capsules not refunded, the discovery point is not used up", async () => {
    // The enemy is random (species/level from the POI table) and the player's Beast has only its real maximum HP (a stored 9999 is clamped), so a defend-only L30 starter CAN be worn down by a strong
    // wild Beast before round 40: that is a legitimate DEFEAT, not a server fault (diagnosed 2026-12-24: Sparkeel L7 vs 84 HP, defeat at round 40, settlement "defeat", stored HP 0, no divergence).
    // The rule under test is "a fight nobody wins ends in a draw at round 40", so: each attempt uses a fresh account; a defeat is checked to be a REAL wipe and recorded; the first draw is fully asserted.
    const notes: string[] = [];
    for (let attempt = 1; attempt <= 8; attempt++) {
      const p = await new Player(stack).signUp("beast_ph_01"); await p.connect(); stack.sql(`UPDATE beasts SET level = 30, hp = 9999 WHERE account_id = '${p.accountId}'`); p.giveItem("item_essence_capsule", 7);
      p.place(85, 40); await p.world(); const e = p.next<[EncounterStart]>("encounterStarted"); p.rt.poiInteract("poi_ph_01", "poi"); const enc = (await e)[0];
      const setup = await openEncounter(p, enc); let v = await p.confirm(setup); let n = 0;
      while (v.status === "active" && n < 60) { v = await p.act(v, (l) => defendOnly(l)); n++; }
      const diag = () => { try { return JSON.stringify({ round: v.state.round, commands: n, result: v.result, enemy: enc.view?.setup?.enemy, units: Object.values(v.state.units).map((u) => ({ side: u.side, species: u.speciesId, level: u.level, hp: u.hp, maxHp: u.maxHp, fainted: u.fainted, statuses: Object.keys(u.statuses) })),
        settlement: stack.sql(`SELECT outcome FROM battle_settlements WHERE account_id = '${p.accountId}'`), storedBeastHp: stack.sql(`SELECT hp FROM beasts WHERE account_id = '${p.accountId}'`), diverged: p.diverged }); } catch (e) { return "diag failed: " + String(e).slice(0, 200); } };
      if (v.result!.outcome !== "draw") {
        const allDown = Object.values(v.state.units).filter((u) => u.side === "player").every((u) => u.fainted);
        expect(v.result!.outcome, "STALEMATE DIAGNOSTIC (not draw, not a defeat) " + diag()).toBe("defeat"); expect(allDown, "defeat without a wipe " + diag()).toBe(true);
        expect(stack.sql(`SELECT outcome FROM battle_settlements WHERE account_id = '${p.accountId}'`)).toBe("defeat"); expect(p.diverged).toBe(0);
        // Only the PROVEN stun-lock case may retry (ENG + DES analysis 2026-12-24): the approved Eel Pool fight is Sparkeel L7, whose Shock Coil stuns a defend-only Beast (it cannot defend) until the 84 max HP is gone one or two rounds before the cap.
        // Anything else (another enemy, or a defeat well before round 36) is a real regression and fails here instead of being retried.
        expect(enc.view?.setup?.enemy?.[0], "unexpected enemy in a non-draw " + diag()).toMatchObject({ speciesId: "beast_ph_05", level: 7 }); expect(v.state.round, "defeat far before the round cap " + diag()).toBeGreaterThanOrEqual(36);
        console.warn(`[stalemate test] attempt ${attempt}: stun-lock defeat at round ${v.state.round} (known case, retrying on a fresh account): ${diag()}`);
        notes.push(`attempt ${attempt}: legitimate defeat at round ${v.state.round} vs ${JSON.stringify(enc.view?.setup?.enemy)}`); p.close(); continue;
      }
      expect(v.state.round).toBeGreaterThanOrEqual(40); expect(v.state.round).toBeLessThanOrEqual(41); expect(v.result!.rewards).toBeNull(); expect(v.result!.captured).toBeNull();
      expect(stack.sql(`SELECT outcome FROM battle_settlements WHERE account_id = '${p.accountId}'`)).toBe("draw"); expect(stack.sql(`SELECT qty FROM inventory WHERE account_id = '${p.accountId}' AND item_id = 'item_essence_capsule'`)).toBe("7");
      expect((await p.api.beasts()).data!.beasts[0]!.exp).toBe(0); expect(p.diverged).toBe(0);
      const w = await p.world(); expect(w.pois.find((x) => x.id === "poi_ph_01")!.available).toBe(true); p.close(); return;
    }
    throw new Error("no draw in 8 attempts: " + notes.join(" | "));
  }, 240000);
  it("a Tamer battle never draws: the Scout fight runs past round 40 and never ends as a draw", async () => {
    const p = await new Player(stack).signUp("beast_ph_01"); await p.connect(); stack.sql(`UPDATE beasts SET level = 30, hp = 9999 WHERE account_id = '${p.accountId}'`);
    p.place(28, 52); await p.world(); const e = p.next<[EncounterStart]>("encounterStarted"); p.rt.npcInteract("npc_ph_01", "npc"); const enc = (await e)[0]; const setup = await openEncounter(p, enc);
    let v = await p.confirm(setup); let n = 0; while (v.status === "active" && n < 44) { v = await p.act(v, (l) => defendOnly(l)); n++; }
    expect(v.state.round).toBeGreaterThan(40); expect(v.result?.outcome ?? "active").not.toBe("draw"); p.close();   // it ran past round 40 and, if it ended at all, not as a draw
  }, 240000);
});
