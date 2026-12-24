// Pure presentation logic ported from the Godot client; expected values are the ones the Godot unit tests pin (D-ENG-073, DES strings).
import { describe, expect, it } from "vitest";
import { errorText, remainingText, FALLBACK_TEXT } from "../src/util/errors.ts";
import { nameOf, setNames, starterNotice } from "../src/util/names.ts";
import { objectiveKey, objectiveText } from "../src/util/objective.ts";
import { resultLines } from "../src/util/result.ts";
import { FormationModel } from "../src/ui/formation.ts";
import { readConfig } from "../src/config.ts";
import { RealtimeClient } from "../src/net/realtime.ts";

setNames({ beast_ph_01: "PH_Sprigdeer", beast_ph_02: "PH_Mudhorn", item_essence_capsule: "Essence Capsule", item_healing_potion: "Healing Potion", card_leaf_dart: "Leaf Dart" });
describe("names and notices", () => {
  it("strips the PH_ marker and never shows raw ids", () => { expect(nameOf("beast_ph_01")).toBe("Sprigdeer"); expect(nameOf("status_poison")).toBe("Poison"); expect(nameOf("elem_flora")).toBe("Flora"); });
  it("builds the one-time starter notice from the server's kit", () => {
    expect(starterNotice([{ itemId: "item_essence_capsule", qty: 5 }, { itemId: "item_healing_potion", qty: 1 }])).toBe("Your starter Beast is ready. Starter kit: 5 Essence Capsules and 1 Healing Potion.");
    expect(starterNotice([{ itemId: "item_essence_capsule", qty: 3 }, { itemId: "item_healing_potion", qty: 1 }])).toContain("3 Essence Capsules"); expect(starterNotice([])).toBe("");
  });
});
describe("approved reason-code texts", () => {
  it("uses DES wording; unknown codes get the neutral fallback; cooldown shows the server's retry time", () => {
    expect(errorText("occupied")).toBe("Someone is standing there."); expect(errorText("nope_code")).toBe(FALLBACK_TEXT); expect(errorText("beast_not_ready", { species: "beast_ph_01" })).toBe("Sprigdeer can't be placed: it is fainted or resting.");
    expect(errorText("encounter_expired", { kind: "wild" })).toBe("The Beast has moved on."); expect(errorText("cooldown", { retryAtMs: 7_500_000, nowMs: 0 })).toBe("This Tamer will battle you again in 2 h 5 min."); expect(errorText("cooldown")).toBe("This Tamer will battle you again later.");
    expect(remainingText(40 * 60000, 0)).toBe("40 min"); expect(remainingText(1, 0)).toBe("1 min");
  });
});
describe("objective line", () => {
  const b = (level: number, state = "tamed") => ({ state, level });
  it("follows the same ladder as the Godot client", () => {
    expect(objectiveKey([b(1)], [], [])).toBe("start"); expect(objectiveKey([b(1), b(1)], [], [])).toBe("capture"); expect(objectiveKey([b(1), b(1, "captured")], [], [])).toBe("tame");
    expect(objectiveKey([b(8), b(8), b(8)], [], [])).toBe("scout"); expect(objectiveKey([b(8), b(8), b(8)], [{ id: "npc_ph_01", available: false, reason: "done" }], [])).toBe("warden");
    expect(objectiveKey([b(8), b(8), b(8)], [{ id: "npc_ph_04", available: false, reason: "done" }], [])).toBe("gate_open"); expect(objectiveKey([], [], [{ id: "poi_ph_02", available: false, reason: "done" }])).toBe("done");
    expect(objectiveKey([b(3), b(3), b(3)], [], [])).toBe("win_battles"); expect(objectiveText([b(1)], [], [])).toContain("forest");
  });
});
describe("result lines", () => {
  const before = [{ id: "a", speciesId: "beast_ph_01", level: 1, unlockedCards: [] as string[] }], after = [{ id: "a", speciesId: "beast_ph_01", level: 2, unlockedCards: ["card_leaf_dart"] }];
  it("wild victory, level-up and learned card come from the server's data only", () => { expect(resultLines({ outcome: "victory", rewards: { expEach: 40, recipients: ["a"] } }, "wild", "", before, after)).toEqual(["Victory! Sprigdeer gained 40 EXP.", "Sprigdeer reached Level 2.", "Sprigdeer learned Leaf Dart."]); });
  it("draw (40-round wild cap), fled, captured, defeat and the Warden gate line", () => {
    expect(resultLines({ outcome: "draw" }, "wild", "", [], [], "Mudhorn")).toEqual(["The fight was a stalemate. Mudhorn slipped away."]); expect(resultLines({ outcome: "fled" }, "wild", "", [], [])[0]).toBe("You got away safely. No EXP earned.");
    expect(resultLines({ outcome: "captured", captured: { speciesId: "beast_ph_02", level: 2 } }, "wild", "", [], [])).toEqual(["Captured Mudhorn!", "Mudhorn must be tamed before it can join a battle."]);
    expect(resultLines({ outcome: "defeat" }, "wild", "", [], [])).toEqual(["All your Beasts have fainted.", "Visit the Tamer Center to recover them. It is free."]);
    expect(resultLines({ outcome: "victory", rewards: { expEach: 1, recipients: [] } }, "npc", "npc_ph_04", [], [])).toEqual(["You defeated Npc Ph 04!".replace("Npc Ph 04", nameOf("npc_ph_04")), "The Cave Gate is open."]);
  });
});
describe("formation model", () => {
  const beasts = ["a", "b", "c", "d"].map((id) => ({ id, speciesId: "beast_ph_01", level: 1, hp: 10 }));
  it("places, swaps and moves Beasts; a Beast holds one position only", () => {
    const m = new FormationModel(beasts, { front: "a" }, []); m.place("b", "mid"); expect(m.asCommand()).toEqual({ front: "a", mid: "b", back: null }); m.place("b", "front"); expect(m.positions).toMatchObject({ front: "b", mid: "a" });
    m.place("c", "reserve"); expect(m.reserve).toEqual(["c"]); m.place("c", "back"); expect(m.reserve).toEqual([]); expect(m.where("c")).toBe("back"); expect(m.unplaced().map((x) => x.id)).toEqual(["d"]);
  });
});
describe("configuration", () => {
  it("defaults to same-origin /api and /ws, overridable by page config and query string; guest entry is opt-in", () => {
    const loc = (s: string) => ({ search: s, origin: "https://play.example", protocol: "https:", host: "play.example" }) as Location;
    expect(readConfig(loc(""), {})).toEqual({ api: "https://play.example/api", ws: "wss://play.example/ws", guest: false, debug: false });
    expect(readConfig(loc("?guest=1&debug=1"), {})).toMatchObject({ guest: true, debug: true }); expect(readConfig(loc(""), { HIRAYA_CONFIG: { api: "https://a.example/", ws: "wss://w.example/ws", guest: true } })).toMatchObject({ api: "https://a.example", ws: "wss://w.example/ws", guest: true });
  });
});
describe("battle command shapes", () => {
  it("builds commands only for what the server listed, and needs a choice where the server listed several", () => {
    expect(RealtimeClient.makeCommand({ type: "defend" }, "u", 3)).toEqual({ type: "defend", uid: "u", seq: 3 }); expect(RealtimeClient.makeCommand({ type: "basic_attack", targets: ["x", "y"] }, "u", 3)).toBeNull();
    expect(RealtimeClient.makeCommand({ type: "basic_attack", targets: ["x", "y"] }, "u", 3, "y")).toEqual({ type: "basic_attack", uid: "u", seq: 3, target: "y" }); expect(RealtimeClient.makeCommand({ type: "capsule", targets: ["w"] }, "u", 1, "w")).toMatchObject({ type: "capsule", target: "w" });
  });
});
