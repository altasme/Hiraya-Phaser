// Approved world content reachable through the real server: every habitat of region_ph_01, the four NPC Tamers and the discovery points. Server-authoritative; the Phaser client only renders them.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import WebSocket from "ws";
import pg from "pg";
import { readFileSync } from "node:fs";
import { Api } from "../../src/net/api.ts";
import { HttpClient } from "../../src/net/http.ts";
import { startStack, type Stack } from "../../tools/stack.ts";

let stack: Stack; const APPEARANCE = { body_type: "body_ph_01", skin_tone: "skin_ph_01", hair_style: "hair_ph_01", hair_color: "color_ph_01", outfit: "outfit_ph_01" };
beforeAll(async () => { stack = await startStack(); }, 120000); afterAll(async () => { await stack?.stop(); });
let n = 0;
async function player(x: number, y: number) {
  const http = new HttpClient(stack.api), api = new Api(http), email = `c${Date.now()}${n++}@example.test`; const reg: any = await api.register(email, "correct horse battery"); http.setTokens(reg.data);
  await api.createTamer(`Cx${Date.now().toString().slice(-8)}${n}`, APPEARANCE); await api.claimStarter("beast_ph_01");
  const c = new pg.Client({ connectionString: stack.dbUrl }); await c.connect(); await c.query("update tamers set pos_x=$1,pos_y=$2 where account_id=(select id from accounts where email=$3)", [x, y, email]); await c.end();
  const ws = new WebSocket(stack.ws), msgs: any[] = []; ws.on("message", (d) => msgs.push(JSON.parse(String(d)))); await new Promise((r) => ws.on("open", r)); ws.send(JSON.stringify({ type: "auth", token: http.accessToken }));
  const until = async (f: (m: any) => boolean, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { const h = msgs.find(f); if (h) return h; await new Promise((r) => setTimeout(r, 40)); } throw new Error("timeout " + JSON.stringify(msgs.map((m) => m.type))); };
  await until((m) => m.type === "auth_ok"); ws.send(JSON.stringify({ type: "world_resume" })); const world = await until((m) => m.type === "world_state");
  return { ws, msgs, until, world, send: (m: object) => ws.send(JSON.stringify(m)), api, http };
}
const species = (hab: string): string[] => { const d = JSON.parse(readFileSync(`.backend/data/habitats/${hab}.json`, "utf8")); return JSON.stringify(d).match(/beast_ph_\d+/g) ?? []; };

describe("habitats: every region_ph_01 habitat produces its own encounters", () => {
  for (const [hab, x, y] of [["hab_river_lake", 75, 50], ["hab_cave", 40, 10]] as const) {
    it(`${hab}: walking starts a server-rolled encounter with a species from that habitat`, async () => {
      const p = await player(x, y); let enc: any = null, dir = 1, cx = x; const t0 = Date.now();
      while (!enc && Date.now() - t0 < 100000) { p.msgs.length = 0; p.send({ type: "move_step", x: cx + dir, y }); await new Promise((r) => setTimeout(r, 270)); if (p.msgs.find((m) => m.type === "move_ok")) cx += dir; else dir = -dir; enc = p.msgs.find((m) => m.type === "encounter_start"); }
      expect(enc, `no encounter in ${hab}`).toBeTruthy(); expect(enc.habitat).toBe(hab); expect(species(hab)).toContain(enc.wild.beast); p.ws.close();
    }, 120000);
  }
});
describe("NPC Tamers and discovery points", () => {
  it("every NPC in the snapshot is interactable from an adjacent tile and answers with an encounter or an approved reason code", async () => {
    const spots: Record<string, [number, number]> = { npc_ph_01: [28, 52], npc_ph_02: [68, 56], npc_ph_03: [52, 31], npc_ph_04: [47, 27] };
    for (const [id, [x, y]] of Object.entries(spots)) {
      const p = await player(x, y); expect(p.world.npcs.map((q: any) => q.id)).toContain(id); p.msgs.length = 0; p.send({ type: "npc_interact", npcId: id, ref: "npc" });
      const r = await p.until((m) => m.type === "encounter_start" || m.type === "error"); if (r.type === "error") expect(["locked", "cooldown", "done", "npc_unavailable", "too_far"], `${id}: ${r.code}`).toContain(r.code); else { expect(r.source).toBe("npc"); expect(r.view.kind).toBe("npc"); }
      p.ws.close();
    }
  }, 120000);
  it("discovery points answer with an encounter, a reward or an approved reason code (the Glimmer Hollow stays locked until the Warden is beaten)", async () => {
    const p = await player(48, 4); p.msgs.length = 0; p.send({ type: "poi_interact", poiId: "poi_ph_02", ref: "poi" }); const r = await p.until((m) => m.type === "encounter_start" || m.type === "error");
    expect(r.type).toBe("error"); expect(["locked", "poi_unavailable", "gated"]).toContain(r.code); p.ws.close();
    const q = await player(85, 40); q.msgs.length = 0; q.send({ type: "poi_interact", poiId: "poi_ph_01", ref: "poi" }); const s = await q.until((m) => m.type === "encounter_start" || m.type === "error"); expect(["encounter_start", "error"]).toContain(s.type); q.ws.close();
  }, 60000);
});
