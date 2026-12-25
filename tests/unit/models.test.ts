import { describe, expect, it } from "vitest";
import { FormationModel, type FBeast } from "../../src/collection/formation_model";
import { actionGroups, BattleModel, effectiveness, endText } from "../../src/battle/model";
import { errorText, remainingText } from "../../src/world/reasons";
import { inferProgress, objectiveKey } from "../../src/world/objective";
import { WorldController, STEP_GAP_MS } from "../../src/world/controller";
import { gameData } from "./helpers";
import { matchup, str } from "../../src/data/gamedata";
import type { BattleView, Beast, WorldSnapshot } from "../../src/net/protocol";

const B = (id: string, ready = true): FBeast => ({ id, speciesId: "beast_ph_01", level: 5, hp: ready ? 40 : 0, ready });
const party = ["a", "b", "c", "d"].map((i) => B(i)).concat(B("f", false));

describe("FormationModel (parity with formation_model.gd)", () => {
  it("create keeps only known Beasts, caps the reserve at 3 and never lists a positioned Beast twice", () => {
    const m = FormationModel.create(party, { front: "a", mid: "zzz", back: null }, ["a", "b", "c", "d", "b"], 3);
    expect(m.positions).toEqual({ front: "a", mid: "", back: "" }); expect(m.reserve).toEqual(["b", "c", "d"]); expect(m.version).toBe(3);
  });
  it("assign: swap inside the formation; reserve beast displaces the occupant to reserve; unready, unknown and bad positions refused", () => {
    const m = FormationModel.create(party, { front: "a", mid: "b", back: null }, ["c"]);
    expect(m.assign("b", "front")).toBe(""); expect(m.positions).toMatchObject({ front: "b", mid: "a" });
    expect(m.assign("c", "mid")).toBe(""); expect(m.positions.mid).toBe("c"); expect(m.reserve).toEqual(["a"]);
    expect(m.assign("f", "back")).toBe("beast_not_ready"); expect(m.assign("nope", "back")).toBe("unknown_beast"); expect(m.assign("a", "side")).toBe("unknown_position");
  });
  it("toReserve and remove keep at least one active Beast; reserve full is refused", () => {
    const m = FormationModel.create(party, { front: "a", mid: "b", back: null }, ["c", "d"]);
    expect(m.toReserve("b")).toBe(""); expect(m.toReserve("a")).toBe("no_active_beast"); expect(m.remove("a")).toBe("no_active_beast");
    const full = FormationModel.create(party, { front: "a", mid: "b", back: "c" }, ["d"]); full.reserve.push("x", "y"); expect(full.toReserve("a")).toBe("reserve_too_large");
  });
  it("payload and confirm formation contain only what the server accepts", () => {
    const m = FormationModel.create(party, { front: "a", mid: null, back: "c" }, ["d"]);
    expect(m.toPayload()).toEqual({ positions: { front: "a", mid: null, back: "c" }, reserve: ["d"] }); expect(m.toConfirmFormation()).toEqual({ front: "a", back: "c" });
    const c = m.clone(); c.assign("b", "mid"); expect(c.differsFrom(m)).toBe(true); expect(m.positions.mid).toBe("");
  });
});

const view = (over: Partial<BattleView["state"]> = {}): BattleView => ({
  id: "b1", kind: "wild", status: "active", phase: null, seq: 3, legal: [{ type: "defend" }, { type: "flee" }], result: null,
  state: { kind: "wild", seq: 3, round: 1, order: ["p1", "e1"], orderIndex: 0, current: "p1", capsules: 3, collectionFull: false, result: null, party: { player: ["p1"], enemy: ["e1"] },
    rows: { player: { front: "p1", mid: null, back: null }, enemy: { front: "e1", mid: null, back: null } },
    units: {
      p1: { uid: "p1", side: "player", speciesId: "beast_ph_01", element: "elem_flora", level: 3, maxHp: 40, hp: 40, atk: 1, def: 1, spd: 1, maxAp: 6, ap: 4, cards: [], cooldowns: {}, statuses: {}, defending: false, fainted: false, ref: "r" },
      e1: { uid: "e1", side: "enemy", speciesId: "beast_ph_02", element: "elem_terra", level: 3, maxHp: 30, hp: 30, atk: 1, def: 1, spd: 1, maxAp: 6, ap: 4, cards: [], cooldowns: {}, statuses: {}, defending: false, fainted: false, ref: null } },
    ...over },
});
describe("BattleModel (parity with battle_event_player.gd)", () => {
  it("applies events and matches the server snapshot afterwards; sync snaps to the snapshot", () => {
    const m = new BattleModel(); m.load(view());
    m.apply({ type: "card_used", uid: "p1", cardId: "card_leaf_dart", cost: 2 }); m.apply({ type: "damage", uid: "e1", source: "p1", amount: 12, hp: 18, elementMod: 125, variance: 100, guarded: false, defending: false });
    m.apply({ type: "status_applied", uid: "e1", status: "status_poison", remaining: 3 });
    expect(m.units["p1"]!.ap).toBe(2); expect(m.units["e1"]!.hp).toBe(18); expect(m.units["e1"]!.statusTurns["status_poison"]).toBe(3);
    const snap = view(); snap.state.units["p1"]!.ap = 2; snap.state.units["e1"]!.hp = 18; expect(m.matches(snap)).toBe(true);
    snap.state.units["e1"]!.hp = 17; expect(m.matches(snap)).toBe(false); m.sync(snap); expect(m.units["e1"]!.hp).toBe(17);
  });
  it("faint empties the row and clears statuses; capture attempt always uses a capsule; battle_end stores the result", () => {
    const m = new BattleModel(); m.load(view());
    m.apply({ type: "faint", uid: "e1" }); expect(m.rows.enemy.front).toBe(""); expect(m.units["e1"]!.fainted).toBe(true);
    m.apply({ type: "capture_attempt", uid: "p1", target: "e1", chance: 50, roll: 80, success: false }); expect(m.capsules).toBe(2);
    m.apply({ type: "battle_end", result: { outcome: "draw", rewards: null, captured: null } }); expect(m.result?.outcome).toBe("draw"); expect(m.current).toBe("");
  });
  it("describe gives the approved wording and end texts include the 40-round stalemate", () => {
    const m = new BattleModel(); m.load(view());
    expect(m.describe({ type: "round_start", round: 2, order: [] })).toBe("Round 2");
    expect(m.describe({ type: "damage", uid: "e1", source: "p1", amount: 9, hp: 1, elementMod: 100, variance: 100, guarded: false, defending: false })).toBe("PH_Sprigdeer".length ? "beast_ph_02 (foe) takes 9 damage" : "");
    expect(m.describe({ type: "capture_attempt", uid: "p1", target: "e1", chance: 1, roll: 1, success: true })).toBe("Capsule used: captured!");
    expect(["victory", "defeat", "fled", "captured", "draw"].map((o) => endText({ outcome: o as never, rewards: null, captured: null }))).toEqual(["Victory!", "Defeat...", "You fled.", "Captured!", "Stalemate."]);
  });
  it("effectiveness labels the server's elementMod; action groups come only from the legal list", () => {
    expect([effectiveness(125), effectiveness(80), effectiveness(100)]).toEqual(["strong", "resisted", "neutral"]);
    const g = actionGroups([{ type: "card", cardId: "c", targets: "auto" }, { type: "basic_attack", targets: ["e1"] }, { type: "defend" }, { type: "capsule", targets: ["e1"] }, { type: "switch", reserve: ["r"] }]);
    expect(g.cards.length).toBe(1); expect(g.basic?.targets).toEqual(["e1"]); expect(g.defend).toBe(true); expect(g.flee).toBe(false); expect(g.capsule?.targets).toEqual(["e1"]); expect(g.switchTo).toEqual(["r"]);
  });
});

describe("approved reason text", () => {
  it("uses DES's wording verbatim, the cooldown time, the wild variant and the neutral fallback", () => {
    expect(errorText("blocked")).toBe("You can't go that way."); expect(errorText("too_far")).toBe("Move closer first."); expect(errorText("gated")).toBe("This way is closed for now.");
    expect(errorText("cooldown", { retryAtMs: 2 * 3600e3 + 5 * 60e3, nowMs: 0 })).toBe("This Tamer will battle you again in 2 h 5 min."); expect(errorText("cooldown")).toBe("This Tamer will battle you again later.");
    expect(errorText("encounter_expired", { kind: "wild" })).toBe("The Beast has moved on."); expect(errorText("not_adjacent")).toBe("That did not work. Try again.");
    expect(errorText("beast_not_ready", { speciesName: "Sprigdeer" })).toBe("Sprigdeer can't be placed: it is fainted or resting."); expect(remainingText(30_000, 0)).toBe("1 min");
  });
});

describe("data and approval boundary", () => {
  it("element matchups match the approved table (125 / 80 / 100) and none is neutral", async () => {
    const d = await gameData(); expect(d.attackTable.modifiers).toEqual({ strong: 125, resisted: 80, neutral: 100 });
    for (const a of Object.keys(d.attackTable.matrix)) for (const b of Object.keys(d.attackTable.matrix[a]!)) expect([80, 100, 125]).toContain(matchup(d, a, b));
    expect(matchup(d, "none", "elem_pyro")).toBe(100);
  });
  it("PROPOSED text is hidden unless allowed; APPROVED text always shows; a missing key shows nothing", async () => {
    const d = await gameData();
    expect(str(d, "ui.hint.h10", false)).toContain("Level 7"); expect(str(d, "ui.hint.h1", false)).toBe(""); expect(str(d, "ui.hint.h1", true)).toContain("Welcome"); expect(str(d, "no.such.key", true)).toBe("");
    expect(str(d, "ui.result.capture", true, { beast_name: "Mudhorn" })).toBe("Captured Mudhorn!");
  });
  it("the shipped params keep the approved values (round cap 40, party 6, card slots, level cap)", async () => {
    const d = await gameData(); expect(d.params["wild_round_cap"]).toBe(40); expect(d.params["party_size"]).toBe(6); expect(d.params["harvest_levels"]).toEqual([10, 30]);
  });
  it("the Warden roster is the approved L7 three-Beast team and starters stay the three approved species", async () => {
    const d = await gameData(); const w = d.npcs["npc_ph_04"]!;
    expect(w.roster.map((r) => [r.beast, r.level, r.slot])).toEqual([["beast_ph_03", 7, "front"], ["beast_ph_06", 7, "mid"], ["beast_ph_04", 7, "back"]]);
    expect(Object.values(d.species).filter((s) => s.starter).map((s) => s.id).sort()).toEqual(["beast_ph_01", "beast_ph_02", "beast_ph_03"]);
  });
});

describe("objective strip derives from server state only", () => {
  it("moves past the early steps once the Warden is done (the strip never says go to the forest after the gate opened)", () => {
    const warden = { id: "npc_ph_04", x: 0, y: 0, facing: "up", available: false, reason: "done" };
    expect(objectiveKey({ beasts: [], npcs: [warden], pois: [] })).toBe("ui.objective.gate_open");
    expect(objectiveKey({ beasts: [], npcs: [warden], pois: [{ id: "poi_ph_02", x: 0, y: 0, available: false, reason: "done" }] })).toBe("ui.objective.done");
  });
  it("infers progress from what the server reports", () => {
    expect(inferProgress([], [], [])).toEqual({ wildWins: 0, guidedWon: false });
  });
  const beast = (o: Partial<Beast>): Beast => ({ id: "x", speciesId: "s", state: "tamed", level: 1, exp: 0, hp: 1, maxHp: 1, nickname: null, obtainedVia: "starter", equippedCards: [], unlockedCards: [], expToNext: 1, tamingPriceCentavos: null, name: "", element: "", rarity: "", atk: 1, def: 1, spd: 1, apMax: 6, recovering: false, ready: true, ...o });
  it("walks the approved order", () => {
    const base = { beasts: [beast({})], npcs: [], pois: [] };
    expect(objectiveKey(base)).toBe("ui.objective.start"); expect(objectiveKey({ ...base, wildWins: 1 })).toBe("ui.objective.win_battles");
    expect(objectiveKey({ ...base, wildWins: 3 })).toBe("ui.objective.capture");
    const full = { beasts: [beast({ obtainedVia: "capture" }), beast({}), beast({})], npcs: [{ id: "npc_ph_01", x: 0, y: 0, facing: "down", available: false, reason: "done" }], pois: [], wildWins: 3 };
    expect(objectiveKey(full)).toBe("ui.objective.river");
    expect(objectiveKey({ ...full, riverReached: true, pois: [{ id: "poi_ph_01", x: 0, y: 0, available: false, reason: "done" }], npcs: [...full.npcs, { id: "npc_ph_04", x: 0, y: 0, facing: "up", available: false, reason: "done" }] })).toBe("ui.objective.gate_open");
  });
});

describe("WorldController (server-confirmed movement)", () => {
  const snap = (x: number, y: number, extra: Partial<WorldSnapshot> = {}): WorldSnapshot => ({ regionId: "region_ph_01", x, y, serverTimeMs: 1000, npcs: [], pois: [], ...extra });
  async function rig(at = { x: 48, y: 51 }) {
    const d = await gameData(); const calls: string[] = []; let t = 0;
    const rt = { moveStep: (x: number, y: number) => calls.push(`step ${x},${y}`), npcInteract: (id: string) => calls.push(`npc ${id}`), poiInteract: (id: string) => calls.push(`poi ${id}`), worldResume: () => calls.push("resume") };
    const c = new WorldController(d.region, rt, () => t); c.onWorldState(snap(at.x, at.y)); return { c, calls, tick: (ms: number) => (t += ms) };
  }
  it("pipelines steps (never moves the confirmed position before move_ok), keeps the step gap, caps unanswered steps", async () => {
    const { c, calls, tick } = await rig({ x: 48, y: 50 }); tick(1000);
    expect(c.step("down")).toBe("sent"); expect(c.y).toBe(50); expect(c.step("down")).toBe("throttled");
    tick(STEP_GAP_MS); expect(c.step("down")).toBe("sent"); expect(c.predicted()).toEqual({ x: 48, y: 52 }); expect(c.y).toBe(50);
    tick(STEP_GAP_MS); expect(c.step("down")).toBe("sent"); tick(STEP_GAP_MS); expect(c.step("down")).toBe("sent"); tick(STEP_GAP_MS); expect(c.step("down")).toBe("busy");
    c.onMoveOk(48, 51); expect(c.y).toBe(51); expect(c.inflight.length).toBe(3); expect(c.step("down")).toBe("sent");
    expect(calls).toEqual(["step 48,51", "step 48,52", "step 48,53", "step 48,54", "step 48,55"]);
  });
  it("does not send a step the server would certainly refuse (blocked, edge, NPC tile) and shows the approved text", async () => {
    const { c, calls, tick } = await rig({ x: 10, y: 25 }); tick(1000);
    expect(c.step("left")).toBe("blocked"); expect(c.status).toBe("You can't go that way."); expect(calls).toEqual([]);
    const rr = await rig({ x: 28, y: 52 }); rr.c.onWorldState(snap(28, 52, { npcs: [{ id: "npc_ph_01", x: 28, y: 51, facing: "down", available: true }] })); rr.tick(1000);
    expect(rr.c.step("up")).toBe("occupied"); expect(rr.c.status).toBe("Someone is standing there."); expect(rr.calls).toEqual([]);
  });
  it("snaps back to the server's tile on move_reject and shows the reason", async () => {
    const { c, tick } = await rig(); tick(1000); c.step("up"); c.onMoveReject("too_fast", 48, 51); expect([c.x, c.y]).toEqual([48, 51]); expect(c.stepping).toBe(false); expect(c.status).toBe("That did not work. Try again.");
  });
  it("is locked during a battle or panel; interaction is limited to Chebyshev reach 1 for the nearby list", async () => {
    const { c, calls, tick } = await rig({ x: 28, y: 52 }); c.onWorldState(snap(28, 52, { npcs: [{ id: "npc_ph_01", x: 28, y: 51, facing: "down", available: true }, { id: "npc_ph_02", x: 68, y: 55, facing: "down", available: true }] })); tick(1000);
    expect(c.nearby().npcs.map((n) => n.id)).toEqual(["npc_ph_01"]); c.locked = true; expect(c.step("down")).toBe("locked"); expect(c.interactNpc("npc_ph_01")).toBe(false); expect(calls).toEqual([]);
    c.locked = false; expect(c.interactNpc("npc_ph_01")).toBe(true); expect(calls).toEqual(["npc npc_ph_01"]);
  });
  it("derives the open gate only from the Warden's server state", async () => {
    const { c, tick } = await rig({ x: 48, y: 25 }); tick(1000);
    expect(c.step("up")).toBe("gated");
    c.onWorldState(snap(48, 25, { npcs: [{ id: "npc_ph_04", x: 47, y: 26, facing: "up", available: false, reason: "done" }] })); tick(1000); expect(c.step("up")).toBe("sent");
  });
});

import { isTestData } from "../../src/collection/anomaly";
describe("test-data guard (Collection / Formation screens)", () => {
  it("flags only an impossible HP above the maximum", () => {
    expect(isTestData({ hp: 9999, maxHp: 114 })).toBe(true);
    expect(isTestData({ hp: 114, maxHp: 114 })).toBe(false); expect(isTestData({ hp: 0, maxHp: 114 })).toBe(false); expect(isTestData({ hp: 60, maxHp: 114 })).toBe(false);
  });
});
