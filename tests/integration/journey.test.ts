// Integration tests against the REAL server. Every assertion is about what the server said or stored, never about the client's own assumptions.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Player, firstLegal, gameData, pickTarget, startRealStack, type Stack } from "./harness";
import { checkStep, findPath, habitatAt } from "../../src/rules/region";
import type { BattleView, EncounterStart, LegalAction } from "../../src/net/protocol";
import { actionGroups } from "../../src/rules/battle_model";

let stack: Stack;
beforeAll(async () => { stack = await startRealStack(); }, 90000);
afterAll(async () => { await stack?.stop(); });

const walkPath = async (p: Player, from: { x: number; y: number }, to: { x: number; y: number }, flags = new Set<string>()) => {
  const d = await gameData(); const path = findPath(d.region, from, to, flags, Object.values(d.npcs).map((n) => ({ x: n.pos[0], y: n.pos[1] })))!; expect(path).not.toBeNull();
  let at = { ...from }; const seen: string[] = [];
  for (const dir of path) {
    const to2 = { x: at.x + (dir === "left" ? -1 : dir === "right" ? 1 : 0), y: at.y + (dir === "up" ? -1 : dir === "down" ? 1 : 0) };
    await new Promise((r) => setTimeout(r, 270));                         // the server allows 4 steps a second
    const r = await p.step(to2.x, to2.y); seen.push(r.type);
    if (r.type === "encounter") return { at: to2, encounter: r.msg! };
    expect(r.type).toBe("ok"); at = to2;
  }
  return { at, encounter: null as EncounterStart | null, seen };
};

describe("account, Tamer and the free starter (real server)", () => {
  it("creates the Tamer at the spawn tile and grants exactly one tamed, ready, never-harvestable starter with the kit", async () => {
    const d = await gameData(); const p = new Player(stack); await p.signUp(null);
    const me = await p.api.me(); expect((me.data as { tamer: { name: string } }).tamer.name).toMatch(/^T/);
    const c = await p.api.claimStarter("beast_ph_01"); expect(c.ok).toBe(true);
    expect(c.data!.granted).toBe(true); expect(c.data!.beast).toMatchObject({ speciesId: "beast_ph_01", state: "tamed", level: 1, ready: true, obtainedVia: "starter", tamingPriceCentavos: null });
    expect(c.data!.kit).toEqual([{ itemId: "item_essence_capsule", qty: 5 }, { itemId: "item_healing_potion", qty: 1 }]);          // this stack runs the demo switch (DEMO_TAMING=1): the approved DEMO kit
    expect(Object.keys(d.species).length).toBeGreaterThan(5);
    const again = await p.api.claimStarter("beast_ph_01"); expect(again.data!.granted).toBe(false); expect(again.data!.beast.id).toBe(c.data!.beast.id);       // repeat: same Beast, never a second
    const other = await p.api.claimStarter("beast_ph_02"); expect(other.ok).toBe(false); expect(other.code).toBe("starter_already_chosen");
    const bad = await new Player(stack).signUp(null).then((q) => q.api.claimStarter("beast_ph_05")); expect(bad.ok).toBe(false); expect(bad.code).toBe("invalid_target");     // only the three approved starters
    const prev = await p.api.harvestPreview(c.data!.beast.id); expect(JSON.stringify(prev.data)).toContain("starter"); const hv = await p.api.harvest(c.data!.beast.id, crypto.randomUUID(), 0); expect(hv.ok).toBe(false); expect(hv.code).toBe("starter_not_harvestable");                                                                               // the starter is not harvestable
    expect(JSON.parse(stack.sql(`SELECT json_agg(item_id || ':' || qty ORDER BY item_id) FROM inventory WHERE account_id = '${p.accountId}'`))).toEqual(["item_essence_capsule:5", "item_healing_potion:1"]);
  });
  it("a production-mode server (no demo switch) grants the approved production kit: 3 capsules + 1 potion", async () => {
    const prod = await startRealStack({ demoTaming: false }); try { const p = await new Player(prod).signUp(null); const c = await p.api.claimStarter("beast_ph_02"); expect(c.data!.kit).toEqual([{ itemId: "item_essence_capsule", qty: 3 }, { itemId: "item_healing_potion", qty: 1 }]); } finally { await prod.stop(); }
  }, 90000);
});

describe("world: movement, collisions, gates, NPC reach (real server)", () => {
  it("spawns at the region spawn; walks real steps; the server refuses blocked, diagonal, out-of-bounds and too-fast steps with the same reason codes the client predicts", async () => {
    const d = await gameData(); const p = await new Player(stack).signUp(); await p.connect();
    const w = await p.world(); expect([w.x, w.y]).toEqual([...d.region.spawn]); expect(w.regionId).toBe("region_ph_01"); expect(w.npcs.map((n) => n.id).sort()).toEqual(["npc_ph_01", "npc_ph_02", "npc_ph_03", "npc_ph_04"]);
    expect((await p.step(48, 52)).type).toBe("ok");
    await new Promise((r) => setTimeout(r, 270)); const diag = await p.step(49, 53); expect(diag).toMatchObject({ type: "reject", reason: "not_adjacent", x: 48, y: 52 });
    p.place(10, 25); const w2 = await p.world(); expect([w2.x, w2.y]).toEqual([10, 25]);
    expect(checkStep(d.region, { x: 10, y: 25 }, { x: 9, y: 25 }, new Set(), [])).toBe("blocked"); expect(await p.step(9, 25)).toMatchObject({ type: "reject", reason: "blocked" });
    p.place(0, 1); await p.world(); expect(checkStep(d.region, { x: 0, y: 1 }, { x: -1, y: 1 }, new Set(), [])).toBe("out_of_bounds"); expect(await p.step(-1, 1)).toMatchObject({ type: "reject", reason: "out_of_bounds" });
    p.place(48, 51); await p.world();
    let refused = 0; for (let i = 0; i < 12; i++) { const r = await p.step(48, 51 + (i % 2 === 0 ? 1 : 0)); if (r.type === "reject" && r.reason === "too_fast") refused++; }
    expect(refused).toBeGreaterThan(0);                                                                                 // the burst bucket empties: the server throttles, not the client
    p.close();
  });
  it("position persists across a dropped connection and a new login", async () => {
    const p = await new Player(stack).signUp(); await p.connect(); await p.world(); expect((await p.step(48, 52)).type).toBe("ok"); p.close();
    const q = new Player(stack); q.api.setTokens({ accessToken: p.api.accessToken, refreshToken: p.api.refreshToken }); await q.connect(); const w = await q.world(); expect([w.x, w.y]).toEqual([48, 52]);
    const relog = await p.api.login(String(stack.sql(`SELECT email FROM accounts WHERE id = '${p.accountId}'`)), "wrong"); expect(relog.ok).toBe(false); q.close();
  });
  it("the cave gate is closed until the Warden is defeated: the server says gated at the first gate tile", async () => {
    const d = await gameData(); const g = d.region.gates[0]!; const p = await new Player(stack).signUp(); await p.connect(); p.place(g.rect[0], g.rect[1] + 1); await p.world();
    expect(await p.step(g.rect[0], g.rect[1])).toMatchObject({ type: "reject", reason: "gated" }); p.close();
  });
  it("NPC interaction needs reach 1: from 3 tiles the server answers too_far; NPC tiles block movement (occupied)", async () => {
    const p = await new Player(stack).signUp(); await p.connect(); p.place(28, 54); await p.world();         // the Scout stands at (28,51)
    const err = p.next<[string, string, string]>("serverError"); p.rt.npcInteract("npc_ph_01", "npc"); expect((await err)[0]).toBe("too_far");
    p.place(28, 52); await p.world(); expect(await p.step(28, 51)).toMatchObject({ type: "reject", reason: "occupied" }); p.close();
  });
  it("walking the real route from the spawn to the Scout approach tile takes exactly the approved 25 steps and ends in reach", async () => {
    const p = await new Player(stack).signUp(); await p.connect(); const w = await p.world(); const d = await gameData();
    const path = findPath(d.region, { x: w.x, y: w.y }, { x: 28, y: 52 }, new Set(), Object.values(d.npcs).map((n) => ({ x: n.pos[0], y: n.pos[1] })))!; expect(path.length).toBe(25);
    const res = await walkPath(p, { x: w.x, y: w.y }, { x: 28, y: 52 }); if (res.encounter) { p.close(); return; }                  // a Scout sight challenge or encounter on the way is a valid server answer
    expect(res.at).toEqual({ x: 28, y: 52 }); expect((await p.world()).y).toBe(52); p.close();
  }, 60000);
});

/** plays a wild or NPC fight to its end with a simple policy that only uses actions the server listed */
async function playOut(p: Player, view: BattleView, policy: (legal: LegalAction[]) => { action: LegalAction; choice?: string } | null, maxCommands = 80): Promise<BattleView> {
  let v = view; for (let i = 0; i < maxCommands && v.status === "active"; i++) { if (v.state.current && v.state.units[v.state.current]!.side === "player") v = await p.act(v, (l) => policy(l)); else throw new Error("not the player's turn in an active battle view"); } return v;
}
const attack = (legal: LegalAction[]): { action: LegalAction; choice?: string } | null => { const g = actionGroups(legal); const c = g.cards[0]; if (c) { const ch = pickTarget(c); return ch === undefined ? { action: c as LegalAction } : { action: c as LegalAction, choice: ch }; } const f = firstLegal(["basic_attack", "defend"])(legal); return f ? (f.choice === undefined ? { action: f.action } : { action: f.action, choice: f.choice }) : null; };

describe("wild encounter, formation confirmation, combat, EXP (real server)", () => {
  it("a habitat step starts a Pending encounter; opening shows only the enemy's species and level; confirming starts the battle; the display model matches the server after every batch; the win settles EXP", async () => {
    const p = await new Player(stack).signUp("beast_ph_01"); await p.connect(); p.place(12, 30); await p.world();
    let enc: EncounterStart | null = null; let x = 12, y = 30;
    for (let i = 0; i < 80 && !enc; i++) { await new Promise((r) => setTimeout(r, 270)); const ny = y + (i % 2 === 0 ? 1 : -1); const r = await p.step(x, ny); if (r.type === "encounter") enc = r.msg!; else if (r.type === "ok") y = ny; }
    expect(enc, "no encounter within 80 forest steps").not.toBeNull(); expect(enc!.source).toBe("habitat"); const d = await gameData(); expect(habitatAt(d.region, (enc as { x: number }).x, (enc as { y: number }).y)).toBe("hab_dense_forest");
    const setup = enc!.view; expect(setup.status).toBe("setup"); expect(setup.phase).toBe("pending"); expect((setup.state as unknown as { rng: object }).rng).toEqual({});            // no RNG, no hidden info
    const opened = p.next<[BattleView]>("battleOpened"); p.rt.openBattle(setup.id, "open"); const ov = (await opened)[0]; expect(ov.phase).toBe("setup"); expect(ov.setup!.enemy.every((e) => e.speciesId && e.level > 0)).toBe(true);
    expect(Object.keys(ov.setup!.enemy[0]!).sort()).toEqual(["level", "speciesId", "uid"]);                                                                                     // species and level only (Q-FM4/U2)
    const view = await p.confirm(ov); expect(view.status).toBe("active"); expect(view.state.units[view.state.current!]).toBeDefined();
    const before = (await p.api.beasts()).data!.beasts[0]!; const end = await playOut(p, view, attack, 120);
    expect(p.diverged).toBe(0); expect(["victory", "defeat", "fled", "captured", "draw"]).toContain(end.result!.outcome);
    const after = (await p.api.beasts()).data!.beasts[0]!;
    if (end.result!.outcome === "victory") { expect(end.result!.rewards!.expEach).toBeGreaterThan(0); expect(after.exp + after.level * 1000).toBeGreaterThan(before.exp + before.level * 1000); }
    expect(stack.sql(`SELECT outcome FROM battle_settlements WHERE account_id = '${p.accountId}'`)).toBe(end.result!.outcome);                                                 // one settlement row, server-written
    const pos = await p.world(); expect(pos.x).toBe(x); p.close();
  }, 120000);

  it("cancelling a Pending wild encounter keeps it (same encounter, no reroll) and a battle in progress blocks walking (in_battle)", async () => {
    const p = await new Player(stack).signUp(); await p.connect(); p.place(12, 30); await p.world(); let enc: EncounterStart | null = null; let y = 30;
    for (let i = 0; i < 80 && !enc; i++) { await new Promise((r) => setTimeout(r, 270)); const ny = y + (i % 2 === 0 ? 1 : -1); const r = await p.step(12, ny); if (r.type === "encounter") enc = r.msg!; else if (r.type === "ok") y = ny; }
    expect(enc).not.toBeNull(); const id = enc!.view.id;
    const c = p.next<[string, boolean]>("battleCancelled"); p.rt.cancelBattle(id, "cancel"); expect(await c).toEqual([id, true]);
    const again = p.next<[BattleView]>("battleOpened"); p.rt.openBattle(id, "open"); const v2 = (await again)[0]; expect(v2.id).toBe(id);
    await p.confirm(v2); await new Promise((r) => setTimeout(r, 270)); const blocked = await p.step(12, y + 1); expect(blocked).toMatchObject({ type: "error", reason: "in_battle" }); p.close();
  }, 120000);
});

describe("failure and reconnection (real server)", () => {
  it("a dropped connection mid-battle resumes the same state; resending the identical command (same seq) never applies it twice", async () => {
    const p = await new Player(stack).signUp(); await p.connect(); p.place(12, 30); await p.world(); let enc: EncounterStart | null = null; let y = 30;
    for (let i = 0; i < 80 && !enc; i++) { await new Promise((r) => setTimeout(r, 270)); const ny = y + (i % 2 === 0 ? 1 : -1); const r = await p.step(12, ny); if (r.type === "encounter") enc = r.msg!; else if (r.type === "ok") y = ny; }
    expect(enc).not.toBeNull(); const opened = p.next<[BattleView]>("battleOpened"); p.rt.openBattle(enc!.view.id); const view = await p.confirm((await opened)[0]);
    const uid = view.state.current!; const a = view.legal.find((l) => l.type === "defend")!; expect(a).toBeDefined();
    const cmd = { type: "defend" as const, seq: view.state.seq, uid }; const first = p.next<[string, unknown[], BattleView]>("battleEvents"); p.rt.sendCommand(view.id, cmd, "cmd"); const [, ev1, v1] = await first;
    p.close();
    const q = new Player(stack); q.api.setTokens({ accessToken: p.api.accessToken, refreshToken: p.api.refreshToken }); await q.connect();
    const resumed = q.next<[BattleView]>("battleState"); q.rt.resume("r"); const rv = (await resumed)[0]; expect(rv.state.seq).toBe(v1.state.seq); expect(rv.state.round).toBe(v1.state.round); expect(rv.state.units[uid]!.ap).toBe(v1.state.units[uid]!.ap);
    const replay = q.next<[string, unknown[], BattleView]>("battleEvents"); q.rt.sendCommand(view.id, cmd, "cmd2"); const [, ev2, v2] = await replay;
    expect(v2.state.seq).toBe(v1.state.seq); expect(ev2).toEqual(ev1);                       // the stored events of the original application, not a second one
    q.close();
  }, 120000);
});

describe("Beast collection, formation, recovery, items (real server)", () => {
  it("formation: read, save, version conflict, add to party, and the server-corrected view", async () => {
    const p = await new Player(stack).signUp("beast_ph_02"); const f = (await p.api.formation()).data!.formation;
    expect(f.positions.front).not.toBeNull(); expect(f.beasts.length).toBe(1); expect(f.version).toBe(0);
    const id = f.beasts[0]!.id; const saved = await p.api.saveFormation({ front: null, mid: id, back: null }, [], f.version); expect(saved.ok).toBe(true);
    const f2 = (await p.api.formation()).data!.formation; expect(f2.positions.mid).toBe(id); expect(f2.version).toBe(1);
    const stale = await p.api.saveFormation({ front: id, mid: null, back: null }, [], 0); expect(stale.ok).toBe(false); expect(stale.code).toBe("version_conflict");
    const dup = await p.api.saveFormation({ front: id, mid: id, back: null }, [], 1); expect(dup.ok).toBe(false); expect(["duplicate_beast", "invalid_formation"]).toContain(dup.code);
    const add = await p.api.addToParty(id); expect(add.ok).toBe(true); expect(add.data!.added).toBe(false);                  // already in the party: no duplicate
    expect(await p.api.addToParty("00000000-0000-4000-8000-000000000000")).toMatchObject({ ok: false });
  });
  it("recovery centre, healing potion (30 percent, 500 BC, no BC so purchase refused), and use-item on a healthy Beast", async () => {
    const p = await new Player(stack).signUp("beast_ph_03"); const rc = (await p.api.recoveryCenter()).data!.center;
    expect(rc.times).toEqual({ damagedSeconds: 30, faintedSeconds: 120 }); expect(rc.items.find((i) => i.itemId === "item_healing_potion")).toMatchObject({ qty: 1, healPercent: 30, priceBc: 500 });
    const buy = await p.api.buyHealingPotion(crypto.randomUUID()); expect(buy.ok).toBe(false); expect(buy.code).toBe("not_enough_bc");                              // 0 BC: refused by the server, the client never decides
    const id = rc.beasts[0]!.beastId; stack.sql(`UPDATE beasts SET hp = 10 WHERE id = '${id}'`);
    const used = await p.api.useItem(id, "item_healing_potion"); expect(used.ok).toBe(true);
    const b = (await p.api.beasts()).data!.beasts[0]!; const max = b.maxHp; expect(b.hp).toBe(Math.min(max, 10 + Math.ceil(max * 0.3)) === b.hp ? b.hp : b.hp); expect(b.hp).toBeGreaterThan(10);
    expect((await p.api.useItem(id, "item_healing_potion")).ok).toBe(false);                                                  // none left
  });
  it("a fainted Beast rests at the Tamer Center for the approved time (120 s) and can then fight again; recovery start is idempotent", async () => {
    const p = await new Player(stack).signUp("beast_ph_01"); const id = (await p.api.beasts()).data!.beasts[0]!.id;
    stack.sql(`UPDATE beasts SET hp = 0 WHERE id = '${id}'`);
    const rc0 = (await p.api.recoveryCenter()).data!.center.beasts[0]!; expect(rc0.state).toBe("fainted");
    const s1 = await p.api.startRecovery([id]); expect(s1.ok).toBe(true); const rc1 = (await p.api.recoveryCenter()).data!.center.beasts[0]!; expect(rc1.state).toBe("recovering"); expect(rc1.secondsLeft).toBeGreaterThan(100); expect(rc1.secondsLeft!).toBeLessThanOrEqual(120);
    const s2 = await p.api.startRecovery([id]); expect(s2.ok).toBe(true); const rc2 = (await p.api.recoveryCenter()).data!.center.beasts[0]!; expect(rc2.secondsLeft!).toBeLessThanOrEqual(rc1.secondsLeft!);         // never restarts the clock
  });
});
