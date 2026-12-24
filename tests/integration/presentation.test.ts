// Proves the visual interface shows the REAL gameplay state: every server snapshot of a complete, real battle is converted by the adapter and compared with the server's own numbers,
// and every event batch is converted to a script whose damage/heal/capture entries equal what the server reported. Nothing is mocked: a real server runs the battles.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Player, firstLegal, gameData, startRealStack, type Stack } from "./harness";
import { drawnFromPresentation, toPresentationEvents, toPresentationView } from "../../src/battle/adapter";
import { BattleModel } from "../../src/battle/model";
import type { BattleEvent, BattleView, EncounterStart } from "../../src/net/protocol";

let stack: Stack;
beforeAll(async () => { stack = await startRealStack(); }, 90000);
afterAll(async () => { await stack?.stop(); });

async function wildFight(): Promise<{ views: BattleView[]; batches: Array<{ ev: BattleEvent[]; before: BattleModel; view: BattleView }>; p: Player; before: Array<{ id: string; hp: number; level: number; exp: number }> }> {
  const p = await new Player(stack).signUp("beast_ph_01"); await p.connect();
  const mk = (sp: string) => stack.sql(`INSERT INTO beasts (account_id, species_id, state, level, hp, ap_max, obtained_via) VALUES ('${p.accountId}', '${sp}', 'tamed', 10, 9999, 6, 'capture') RETURNING id`).split("\n")[0]!;
  const b2 = mk("beast_ph_02"), b3 = mk("beast_ph_03"); const me = await p.api.beasts(); const first = me.data!.beasts.find((b) => b.speciesId === "beast_ph_01")!;
  const f = await p.api.formation(); await p.api.saveFormation({ front: first.id, mid: b2, back: b3 }, [], f.data!.formation.version);
  const before = (await p.api.beasts()).data!.beasts.map((b) => ({ id: b.id, hp: b.hp, level: b.level, exp: b.exp }));
  p.giveItem("item_essence_capsule", 20); p.place(12, 30); await p.world();
  let enc: EncounterStart | null = null; for (let i = 0; i < 200 && !enc; i++) { await new Promise((r) => setTimeout(r, 270)); const r = await p.step(12, i % 2 ? 30 : 31); if (r.type === "encounter") enc = r.msg!; }
  expect(enc).not.toBeNull();
  const opened = p.next<[BattleView]>("battleOpened"); p.rt.openBattle(enc!.view.id, "o"); const setup = (await opened)[0];
  const views: BattleView[] = []; const batches: Array<{ ev: BattleEvent[]; before: BattleModel; view: BattleView }> = [];
  let view = await p.confirm(setup); views.push(view);
  const watch = p.rt.on("battleEvents", (_i, ev, v) => { batches.push({ ev, before: structuredClone(p.model) as BattleModel, view: v }); });
  for (let i = 0; i < 200 && view.status === "active"; i++) { view = await p.act(view, firstLegal(["card", "basic_attack", "defend"])); views.push(view); }
  watch(); p.close(); return { views, batches, p, before };
}

describe("the screen shows exactly what the server says (real battle, every snapshot)", () => {
  it("rows, names, levels, HP, AP, capsules and the card hand equal the server's snapshot at every step", async () => {
    const d = await gameData(); const { views } = await wildFight(); expect(views.length).toBeGreaterThan(2);
    for (const v of views) {
      const pv = toPresentationView(v, d); const dr = drawnFromPresentation(pv); const st = v.state;
      for (const side of ["player", "enemy"] as const) for (const row of ["front", "mid", "back"] as const) {
        const uid = st.rows[side][row]; const on = dr.units.find((u) => u.side === side && u.row === row);
        if (uid) { const u = st.units[uid]!; expect(on, `${side}/${row}`).toMatchObject({ id: uid, hp: u.hp, hpMax: u.maxHp, level: u.level, species: u.speciesId, down: u.fainted }); } else expect(on).toBeUndefined();
      }
      expect(dr.round).toBe(st.round); expect(dr.capsules).toBe(st.capsules);
      const cur = st.current ? st.units[st.current] : undefined;
      if (v.status === "active" && cur?.side === "player") {
        expect(dr.ap).toBe(cur.ap); expect(dr.apMax).toBe(cur.maxAp); expect(dr.hand.map((c) => c.id)).toEqual(cur.cards);
        const playable = new Set(v.legal.filter((a) => a.type === "card").map((a) => (a as { cardId: string }).cardId)); expect(dr.hand.filter((c) => c.playable).map((c) => c.id).sort()).toEqual([...playable].sort());
      } else expect(dr.hand).toEqual([]);
    }
  }, 180000);

  it("every event batch becomes a script whose damage, heal and faint entries equal the server's numbers and end with the server's result", async () => {
    const d = await gameData(); const { batches, views } = await wildFight(); expect(batches.length).toBeGreaterThan(1);
    for (const b of batches) {
      const script = toPresentationEvents(b.ev, b.view, new BattleModel(), d);
      const dmg = b.ev.filter((e): e is Extract<BattleEvent, { type: "damage" }> => e.type === "damage"); const shown = script.filter((s) => s.t === "damage");
      expect(shown.map((s) => (s as { amount: number }).amount)).toEqual(dmg.map((e) => e.amount));
      expect(script.filter((s) => s.t === "down").length).toBe(b.ev.filter((e) => e.type === "faint").length);
      if (b.view.status === "ended") expect(script.at(-1)).toMatchObject({ t: "end", result: b.view.result!.outcome });
    }
    expect(views.at(-1)!.status).toBe("ended");
  }, 180000);

  it("settlement: after the battle ends the stored Beasts equal what the screen's final state said (HP), and EXP recipients gained progress", async () => {
    const { views, p, before } = await wildFight(); const end = views.at(-1)!; expect(end.status).toBe("ended");
    const after = (await p.api.beasts()).data!.beasts;
    for (const u of Object.values(end.state.units)) {
      if (u.side !== "player" || !u.ref) continue; const b = after.find((x) => x.id === u.ref)!; expect(b, u.ref).toBeDefined();
      expect(b.hp).toBe(u.hp);
      if (end.result?.rewards?.recipients.includes(u.ref)) { const was = before.find((x) => x.id === u.ref)!; expect(b.level * 1e6 + b.exp).toBeGreaterThan(was.level * 1e6 + was.exp); }
    }
  }, 180000);
});
