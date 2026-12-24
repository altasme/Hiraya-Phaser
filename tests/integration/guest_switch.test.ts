// S-2 (backend guest-registration switch) and the starter rule, checked against the REAL server as the Phaser client meets it.
//   * switch OFF (the production-like default): /auth/config says so, a guest registration is refused with 403 and creates no account, normal registration works.
//   * switch ON (isolated test environment only): a guest registration works.
//   * a starter Beast can never be harvested, whatever the taming switches say.
import { afterAll, describe, expect, it } from "vitest";
import pg from "pg";
import { ApiClient, newIdemKey } from "../../src/net/api.ts";
import { startStack, type Stack } from "../../tools/stack.ts";

const APPEARANCE = { body_type: "body_ph_01", skin_tone: "skin_ph_01", hair_style: "hair_ph_01", hair_color: "color_ph_01", outfit: "outfit_ph_01" };
const stacks: Stack[] = []; afterAll(async () => { for (const s of stacks) await s.stop(); });
const post = (s: Stack, path: string, body: object) => fetch(s.api + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
const count = async (s: Stack, where: string): Promise<number> => { const c = new pg.Client({ connectionString: s.dbUrl }); await c.connect(); const r = await c.query(`select count(*)::int n from accounts where ${where}`); await c.end(); return r.rows[0].n; };

describe("guest registration switch (S-2)", () => {
  it("OFF: config says off, a guest registration is refused (403, no account created), email registration still works, and a starter cannot be harvested", async () => {
    const s = await startStack({ guestRegistration: false, demoTaming: false }); stacks.push(s);
    const cfg = await (await fetch(s.api + "/auth/config")).json(); expect(cfg).toEqual({ guestRegistration: false });
    const g = await post(s, "/auth/register", { guest: true, email: `guest-${Date.now()}@guest.hiraya.test`, password: "correct horse battery staple" }); expect(g.status).toBe(403); expect(((await g.json()) as any).error.code).toBe("guest_registration_disabled");
    expect(await count(s, "true")).toBe(0);
    const api = new ApiClient(s.api); const reg: any = await api.register(`p${Date.now()}@example.test`, "correct horse battery"); expect(reg.ok).toBe(true); api.setTokens(reg.data);
    expect((await api.createTamer(`Gs${String(Date.now()).slice(-9)}`, APPEARANCE)).ok).toBe(true);
    const claim: any = await api.claimStarter("beast_ph_01"); expect(claim.ok).toBe(true);
    const mine = (await api.beasts()).data!.beasts; expect(mine).toHaveLength(1); expect(mine[0]!.obtainedVia).toBe("starter");
    const hv = await api.harvest(mine[0]!.id, newIdemKey(), 0); expect(hv.ok).toBe(false); expect(String(hv.code)).toMatch(/starter|not_harvestable/);
    expect((await api.beasts()).data!.beasts[0]!.state).toBe("tamed");
  }, 180000);
  it("ON (isolated test environment): config says on and a guest registration is accepted", async () => {
    const s = await startStack({ guestRegistration: true }); stacks.push(s);
    expect(await (await fetch(s.api + "/auth/config")).json()).toEqual({ guestRegistration: true });
    const g = await post(s, "/auth/register", { guest: true, email: `guest-${Date.now()}@guest.hiraya.test`, password: "correct horse battery staple" }); expect(g.status).toBe(201); expect(await count(s, "email like '%@guest.hiraya.test'")).toBe(1);
  }, 180000);
});
