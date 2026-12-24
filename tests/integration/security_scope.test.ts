// Security boundaries and the approved multiplayer scope, checked against the REAL server (no mocks).
//   * The server is the only authority: unauthenticated callers, other accounts and malformed/stale commands are refused.
//   * Approved scope today (GDD 2.2): server-authoritative single-player sessions. There is NO shared-world presence in the server, so none may appear in the client: this test pins that.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import WebSocket from "ws";
import pg from "pg";
import { Api } from "../../src/net/api.ts";
import { HttpClient } from "../../src/net/http.ts";
import { startStack, type Stack } from "../../tools/stack.ts";

let stack: Stack;
const APPEARANCE = { body_type: "body_ph_01", skin_tone: "skin_ph_01", hair_style: "hair_ph_01", hair_color: "color_ph_01", outfit: "outfit_ph_01" };
beforeAll(async () => { stack = await startStack(); }, 120000);
afterAll(async () => { await stack?.stop(); });
let n = 0; const uniq = () => `${Date.now()}${n++}`;
async function player(x = 12, y = 46): Promise<{ http: HttpClient; api: Api; email: string }> {
  const http = new HttpClient(stack.api), api = new Api(http), email = `s${uniq()}@example.test`; const reg: any = await api.register(email, "correct horse battery"); http.setTokens(reg.data);
  await api.createTamer(`Sx${uniq().slice(-9)}`, APPEARANCE); await api.claimStarter("beast_ph_01");
  const c = new pg.Client({ connectionString: stack.dbUrl }); await c.connect(); await c.query("update tamers set pos_x=$1,pos_y=$2 where account_id=(select id from accounts where email=$3)", [x, y, email]); await c.end();
  return { http, api, email };
}
interface Conn { ws: WebSocket; msgs: any[]; closed: Promise<number>; send(m: object): void; until(f: (m: any) => boolean, ms?: number): Promise<any> }
function connect(token: string | null): Promise<Conn> {
  return new Promise((res) => {
    const ws = new WebSocket(stack.ws), msgs: any[] = []; const waiters: { f: (m: any) => boolean; r: (m: any) => void }[] = [];
    const closed = new Promise<number>((r) => ws.on("close", (c) => r(c)));
    ws.on("message", (d) => { const m = JSON.parse(String(d)); msgs.push(m); for (const w of [...waiters]) if (w.f(m)) { waiters.splice(waiters.indexOf(w), 1); w.r(m); } });
    const c: Conn = { ws, msgs, closed, send: (m) => ws.send(JSON.stringify(m)), until: (f, ms = 8000) => new Promise((r, j) => { const hit = msgs.find(f); if (hit) return r(hit); waiters.push({ f, r }); setTimeout(() => j(new Error("timeout; got " + JSON.stringify(msgs.map((m) => m.type)))), ms); }) };
    ws.on("open", () => { if (token) { c.send({ type: "auth", token }); c.until((m) => m.type === "auth_ok").then(() => res(c)); } else res(c); });
  });
}

describe("authentication and session boundaries", () => {
  it("every REST route that needs a session refuses a missing or forged access token", async () => {
    for (const path of ["/me", "/beasts", "/formation", "/recovery", "/wallet"]) {
      expect((await fetch(stack.api + path)).status, path).toBe(401);
      expect((await fetch(stack.api + path, { headers: { Authorization: "Bearer not.a.token" } })).status, path).toBe(401);
    }
  });
  it("refresh tokens rotate: reusing an old one fails and revokes the session family", async () => {
    const http = new HttpClient(stack.api), api = new Api(http); const reg: any = await api.register(`r${uniq()}@example.test`, "correct horse battery"); const first = reg.data.refreshToken;
    const r1 = await fetch(stack.api + "/auth/refresh", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ refreshToken: first }) }); expect(r1.status).toBe(200); const second = (await r1.json()).refreshToken;
    const reuse = await fetch(stack.api + "/auth/refresh", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ refreshToken: first }) }); expect(reuse.status).toBe(401);
    const after = await fetch(stack.api + "/auth/refresh", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ refreshToken: second }) }); expect(after.status).toBe(401);
  });
  it("the realtime socket refuses a connection that does not authenticate first, and a bad token", async () => {
    const a = await connect(null); a.send({ type: "move_step", x: 1, y: 1 }); const code = await Promise.race([a.closed, new Promise<number>((r) => setTimeout(() => r(-1), 9000))]); expect([4003, 4001, 1008, 1002]).toContain(code);
    const b = await connect(null); b.send({ type: "auth", token: "garbage" }); expect(await Promise.race([b.closed, new Promise<number>((r) => setTimeout(() => r(-1), 9000))])).toBe(4003);
  }, 30000);
});

describe("the client is not trusted: the server validates every command", () => {
  it("refuses teleports, bursts of steps, another account's battle, foreign units and stale sequence numbers", async () => {
    const A = await player(), B = await player(60, 60); const ca = await connect(A.http.accessToken), cb = await connect(B.http.accessToken);
    ca.send({ type: "world_resume" }); const w = await ca.until((m) => m.type === "world_state");
    // teleport 15 tiles
    ca.send({ type: "move_step", x: w.x + 15, y: w.y, ref: "t" }); expect((await ca.until((m) => m.type === "move_reject" || m.type === "error")).type).not.toBe("move_ok");
    // burst: 12 adjacent-step requests in one tick; the server allows at most ~4 steps per second
    ca.msgs.length = 0; for (let i = 0; i < 12; i++) ca.send({ type: "move_step", x: w.x + (i % 2 === 0 ? -1 : 0), y: w.y, ref: "b" + i }); await new Promise((r) => setTimeout(r, 1500));
    const oks = ca.msgs.filter((m) => m.type === "move_ok").length, rejects = ca.msgs.filter((m) => m.type === "move_reject" || m.type === "error").length; expect(oks).toBeLessThanOrEqual(5); expect(oks + rejects).toBeGreaterThanOrEqual(8);
    // get A into an encounter (walk the forest) so there is a battle id to attack
    let enc: any = null; const t0 = Date.now(); let dir = -1; ca.send({ type: "world_resume" }); const w2 = await ca.until((m) => m.type === "world_state" && m !== w); let x = w2.x;
    while (!enc && Date.now() - t0 < 90000) { ca.msgs.length = 0; ca.send({ type: "move_step", x: x + dir, y: w2.y, ref: "s" }); await new Promise((r) => setTimeout(r, 300)); if (ca.msgs.find((m) => m.type === "move_ok")) x += dir; else dir = -dir; enc = ca.msgs.find((m) => m.type === "encounter_start"); }
    expect(enc, "no encounter within 90 s").toBeTruthy(); const id = enc.battleId;
    // B (a different account) cannot open, confirm, cancel or command A's battle
    for (const m of [{ type: "battle_open", battleId: id }, { type: "battle_confirm", battleId: id }, { type: "battle_cancel", battleId: id }, { type: "battle_command", battleId: id, command: { type: "defend", uid: "x", seq: 0 } }]) { cb.msgs.length = 0; cb.send({ ...m, ref: "x" }); const r = await cb.until((q) => q.type === "error" || q.type === "battle_state" || q.type === "battle_opened" || q.type === "battle_events", 4000); expect(r.type, JSON.stringify(m)).toBe("error"); }
    // A: commands before confirmation, with a foreign unit uid, or a stale seq are refused and change nothing
    ca.msgs.length = 0; ca.send({ type: "battle_open", battleId: id }); await new Promise((r) => setTimeout(r, 800)); ca.send({ type: "battle_confirm", battleId: id }); const started = await ca.until((m) => m.type === "battle_events"); const view = started.view; const mine = Object.values<any>(view.state.units).find((u) => u.side === "player")!;
    ca.msgs.length = 0; ca.send({ type: "battle_command", battleId: id, ref: "c1", command: { type: "basic_attack", uid: "wild_1", seq: view.state.seq, target: "wild_1" } }); const r1 = await ca.until((m) => m.type === "error" || m.type === "battle_events"); expect(r1.type).toBe("error");
    ca.msgs.length = 0; ca.send({ type: "battle_command", battleId: id, ref: "c2", command: { type: "basic_attack", uid: mine.uid, seq: view.state.seq + 7, target: "wild_1" } }); expect((await ca.until((m) => m.type === "error")).code).toBe("stale_command");
    ca.msgs.length = 0; ca.send({ type: "battle_command", battleId: id, ref: "c3", command: { type: "basic_attack", uid: mine.uid, seq: view.state.seq, target: "nobody" } }); const r3 = await ca.until((m) => m.type === "error" || m.type === "battle_events"); expect(r3.type === "error" || !JSON.stringify(r3.events).includes("nobody")).toBe(true);   // an unknown target is refused, or the server resolves its own legal target; it never acts on the invented id
    ca.ws.close(); cb.ws.close();
  }, 180000);
});

describe("approved multiplayer scope: server-authoritative sessions, no shared-world presence", () => {
  it("two simultaneous players are isolated: neither sees the other, and the snapshot carries no other player's data", async () => {
    const A = await player(48, 51), B = await player(49, 51); const ca = await connect(A.http.accessToken), cb = await connect(B.http.accessToken);
    ca.send({ type: "world_resume" }); cb.send({ type: "world_resume" }); const wa = await ca.until((m) => m.type === "world_state"), wb = await cb.until((m) => m.type === "world_state");
    expect(Object.keys(wa).sort()).toEqual(Object.keys(wb).sort()); expect(JSON.stringify(wa)).not.toMatch(/Sx\d|tamerName|players|others|presence/); expect(wa.x).not.toBe(wb.x);
    cb.msgs.length = 0; ca.send({ type: "move_step", x: wa.x - 1, y: wa.y, ref: "iso" }); await ca.until((m) => m.type === "move_ok"); await new Promise((r) => setTimeout(r, 600));
    expect(cb.msgs.filter((m) => m.type !== "ping")).toEqual([]);   // B receives nothing about A's movement: the server has no presence channel today
    ca.ws.close(); cb.ws.close();
  }, 60000);
  it("a second connection for the same account replaces the first (close 4001): one live session per account", async () => {
    const A = await player(48, 51); const c1 = await connect(A.http.accessToken); const c2 = await connect(A.http.accessToken);
    expect(await Promise.race([c1.closed, new Promise<number>((r) => setTimeout(() => r(-1), 8000))])).toBe(4001); c2.ws.close();
  }, 30000);
});
