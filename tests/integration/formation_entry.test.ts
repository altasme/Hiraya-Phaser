// DES (D-DES-092 / B5): what the REAL server does when the saved formation cannot battle, at the moment the client confirms WITHOUT a formation (the new battle entry).
// FIXTURES (marked) write Beast HP and the formation row directly in the database; the normal formation endpoint refuses invalid formations.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Player, startRealStack, type Stack } from "./harness";
import type { BattleView, EncounterStart } from "../../src/net/protocol";

let stack: Stack;
beforeAll(async () => { stack = await startRealStack({ demoTaming: false }); }, 90000);
afterAll(async () => { await stack?.stop(); });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const beast = (p: Player, species: string, level: number): string => stack.sql(`INSERT INTO beasts (account_id, species_id, state, level, hp, ap_max, obtained_via) VALUES ('${p.accountId}', '${species}', 'tamed', ${level}, 9999, 6, 'starter') RETURNING id`).split("\n")[0]!;
async function walkToEncounter(p: Player, x: number, y: number): Promise<EncounterStart | null> {
  p.place(x, y); await p.world(); let cy = y; let ok = 0; let tries = 0;
  while (ok < 120 && tries++ < 300) { await sleep(300); const ny = cy + (ok % 2 === 0 ? 1 : -1); const r = await p.step(x, ny); if (r.type === "encounter") return r.msg!; if (r.type === "ok") { ok++; cy = ny; } }
  return null;
}
/** the client's new entry: open, then confirm with NO formation; resolves with the battle view or the server's error */
async function enter(p: Player, enc: EncounterStart): Promise<{ view?: BattleView; error?: string }> {
  const opened = p.next<[BattleView]>("battleOpened"); p.rt.openBattle(enc.view.id, "open"); await opened;
  return await new Promise((res) => { const off: Array<() => void> = []; const fin = (r: { view?: BattleView; error?: string }) => { off.forEach((f) => f()); res(r); };
    off.push(p.rt.on("battleEvents", (_id, _ev, view) => fin({ view })), p.rt.on("serverError", (c) => fin({ error: String(c) })));
    p.rt.confirmBattle(enc.view.id, undefined, "confirm"); setTimeout(() => fin({ error: "timeout" }), 8000); });
}
const saveFormation = (p: Player, front: string, mid: string, back: string) => stack.sql(`INSERT INTO formations (account_id, positions, reserve) VALUES ('${p.accountId}', '${JSON.stringify({ front, mid, back })}'::jsonb, '[]'::jsonb) ON CONFLICT (account_id) DO UPDATE SET positions = excluded.positions, version = formations.version + 1`);

describe("battle entry with a saved formation that cannot battle (real server)", () => {
  it("a healthy saved formation: confirm with no formation starts the battle with the saved positions", async () => {
    const p = await new Player(stack).signUp("beast_ph_01"); await p.connect(); const a = stack.sql(`SELECT id FROM beasts WHERE account_id = '${p.accountId}' LIMIT 1`).split("\n")[0]!; const b = beast(p, "beast_ph_03", 20), c = beast(p, "beast_ph_02", 20);
    saveFormation(p, b, c, a);
    const enc = await walkToEncounter(p, 12, 30); expect(enc, "an encounter started").not.toBeNull();
    const r = await enter(p, enc!); expect(r.error, "no error").toBeUndefined(); expect(r.view?.status).toBe("active");
    const rows = r.view!.state.rows.player; const sp = (row: "front" | "mid" | "back") => r.view!.state.units[rows[row]!]!.speciesId;
    expect([sp("front"), sp("mid"), sp("back")]).toEqual(["beast_ph_03", "beast_ph_02", "beast_ph_01"]);
  }, 120000);
  it("the saved FRONT Beast is fainted but the party still has others (FIXTURE hp=0): observe what the server does", async () => {
    const p = await new Player(stack).signUp("beast_ph_01"); await p.connect(); const a = stack.sql(`SELECT id FROM beasts WHERE account_id = '${p.accountId}' LIMIT 1`).split("\n")[0]!; const b = beast(p, "beast_ph_03", 20), c = beast(p, "beast_ph_02", 20);
    saveFormation(p, b, c, a); stack.sql(`UPDATE beasts SET hp = 0 WHERE id = '${b}'`);   // FIXTURE: the saved front Beast is fainted
    const enc = await walkToEncounter(p, 12, 30); console.log("one fainted: encounter started =", enc !== null);
    if (!enc) return;
    const r = await enter(p, enc); console.log("one fainted: confirm without formation ->", JSON.stringify({ error: r.error, status: r.view?.status, rows: r.view ? Object.fromEntries(Object.entries(r.view.state.rows.player).map(([k, uid]) => [k, uid ? `${r.view!.state.units[uid]?.speciesId} hp${r.view!.state.units[uid]?.hp}` : null])) : null }));
    // Observed (pinned backend 6ad1fc1): no refusal. The battle starts ACTIVE, the fainted Beast's position is vacated (CR-15.1), the others stay where they were saved.
    expect(r.error).toBeUndefined(); expect(r.view?.status).toBe("active"); const rows = r.view!.state.rows.player; expect(rows.front ?? null, "the fainted front Beast is not on the field").toBeNull();
    expect(r.view!.state.units[rows.mid!]!.speciesId).toBe("beast_ph_02"); expect(r.view!.state.units[rows.back!]!.speciesId).toBe("beast_ph_01");
  }, 120000);
  it("the saved formation names a Beast that does not exist (FIXTURE): observed: the server does not refuse, it starts an active battle", async () => {
    const p = await new Player(stack).signUp("beast_ph_01"); await p.connect(); const a = stack.sql(`SELECT id FROM beasts WHERE account_id = '${p.accountId}' LIMIT 1`).split("\n")[0]!; const c = beast(p, "beast_ph_02", 20);
    saveFormation(p, "00000000-0000-4000-8000-000000000000", c, a);   // FIXTURE: a row the normal endpoint would never accept
    const enc = await walkToEncounter(p, 12, 30); expect(enc, "an encounter started").not.toBeNull();
    const r = await enter(p, enc!); const rows: Record<string, string | null> = (r.view?.state.rows.player ?? {}) as Record<string, string | null>;
    console.log("unknown Beast rows:", JSON.stringify(Object.fromEntries(Object.entries(rows).map(([k, uid]) => [k, uid ? r.view!.state.units[uid]?.speciesId : null]))));
    // Observed (pinned backend 6ad1fc1): the unknown id is simply not placed; the battle is playable and nothing is silently broken. `invalid_formation` is therefore not reachable from a stale saved formation in these cases.
    expect(r.error).toBeUndefined(); expect(r.view?.status).toBe("active"); expect(r.view!.state.units[rows["front"] ?? ""] ?? null, "no Beast is invented in the unknown slot").toBeNull();
  }, 120000);
  it("every Beast fainted (FIXTURE): observe whether an encounter starts at all", async () => {
    const p = await new Player(stack).signUp("beast_ph_01"); await p.connect(); stack.sql(`UPDATE beasts SET hp = 0 WHERE account_id = '${p.accountId}'`);
    const enc = await walkToEncounter(p, 12, 30); console.log("all fainted: encounter started =", enc !== null);
    expect(enc, "the server does not start a fight with no Beast able to battle").toBeNull();
  }, 120000);
});
