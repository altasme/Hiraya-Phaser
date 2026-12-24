import { describe, expect, it } from "vitest";
import { BattleModel } from "../../src/rules/battle_model";
import { BASIC_ATTACK_ID, toStageEvents, toStageView } from "../../src/art/battle/adapter";
import { setNames } from "../../src/rules/names";
import type { BattleView } from "../../src/net/protocol";
import { gameData } from "./helpers";

const unit = (uid: string, side: "player" | "enemy", sp: string, over: object = {}) => ({ uid, side, speciesId: sp, element: "elem_flora", level: 3, maxHp: 40, hp: 40, atk: 1, def: 1, spd: 1, maxAp: 6, ap: 4, cards: ["card_leaf_dart"], cooldowns: {}, statuses: {}, defending: false, fainted: false, ref: null, ...over });
const view = (): BattleView => ({
  id: "b1", kind: "wild", status: "active", phase: null, seq: 3, result: null, legal: [{ type: "card", cardId: "card_leaf_dart", targets: ["e1"] } as any, { type: "basic_attack", targets: ["e1"] } as any, { type: "defend" }, { type: "flee" }],
  state: { kind: "wild", seq: 3, round: 1, order: ["p1", "e1"], orderIndex: 0, current: "p1", capsules: 3, collectionFull: false, result: null, party: { player: ["p1", "p2"], enemy: ["e1"] },
    rows: { player: { front: "p1", mid: null, back: null }, enemy: { front: "e1", mid: null, back: null } }, units: { p1: unit("p1", "player", "beast_ph_01"), p2: unit("p2", "player", "beast_ph_03"), e1: unit("e1", "enemy", "beast_ph_02") } } as any,
} as any);

describe("battle adapter (server model -> ART stage)", () => {
  setNames({ beast_ph_01: "Sprigdeer", beast_ph_02: "Mudhorn", card_leaf_dart: "Leaf Dart" });
  it("shows only units on the field; the hand is the current Beast's cards plus Basic Attack, playable only when the server lists the action", async () => {
    const D = await gameData();
    const m = new BattleModel(); m.load(view()); const v = toStageView(m, D);
    expect(v.units.map((u) => u.id).sort()).toEqual(["e1", "p1"]);   // p2 is in reserve
    expect(v.units.find((u) => u.id === "p1")).toMatchObject({ side: "player", row: "front", name: "Sprigdeer", hp: 40, hpMax: 40, down: false });
    expect(v.hand.map((c) => [c.id, c.playable])).toEqual([["card_leaf_dart", true], [BASIC_ATTACK_ID, true]]);
    expect(v.ap).toBe(4); expect(v.apMax).toBe(6); expect(v.turn).toBe(1);
    const w = view(); w.legal = [{ type: "defend" }]; const m2 = new BattleModel(); m2.load(w); expect(toStageView(m2, D).hand.map((c) => c.playable)).toEqual([false]);
  });
  it("maps server events to presentation events without computing anything", async () => {
    const D = await gameData();
    const m = new BattleModel(); m.load(view());
    const ev = toStageEvents([
      { type: "round_start", round: 2, order: [] }, { type: "card_used", uid: "p1", cardId: "card_leaf_dart", cost: 2 },
      { type: "damage", uid: "e1", source: "p1", amount: 12, hp: 28, elementMod: 125, variance: 100, guarded: true, defending: false },
      { type: "status_applied", uid: "e1", status: "status_poison", remaining: 3 }, { type: "faint", uid: "e1" },
      { type: "capture_attempt", uid: "p1", target: "e1", chance: 50, roll: 10, success: true }, { type: "turn_start", uid: "p1" },
      { type: "battle_end", result: { outcome: "victory", rewards: null, captured: null } as any },
    ], m, D);
    expect(ev.map((e) => e.t)).toEqual(["banner", "card", "damage", "status", "down", "capture", "end"]);
    expect(ev[1]).toMatchObject({ actor: "p1", targets: ["e1"] }); expect(ev[2]).toMatchObject({ amount: 12, mod: 125, guarded: true }); expect(ev[6]).toMatchObject({ result: "victory" });
  });
  it("an outcome the stage has no ending for (draw, fled) produces no end event: the controller shows the result panel", async () => {
    const D = await gameData();
    const m = new BattleModel(); m.load(view());
    expect(toStageEvents([{ type: "battle_end", result: { outcome: "fled", rewards: null, captured: null } as any }], m, D)).toEqual([]);
  });
});
