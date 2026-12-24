// Real backend, no mocks: the pinned server (API + realtime + Postgres) driven through the Phaser client's own network layer.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import WebSocket from "ws";
import { Api } from "../../src/net/api.ts";
import { HttpClient } from "../../src/net/http.ts";
import { RealtimeClient, type SocketLike } from "../../src/net/realtime.ts";
import { startStack, type Stack } from "../../tools/stack.ts";

let stack: Stack;
const mk = () => { const http = new HttpClient(stack.api); return { http, api: new Api(http) }; };
const APPEARANCE = { body_type: "body_ph_01", skin_tone: "skin_ph_01", hair_style: "hair_ph_01", hair_color: "color_ph_01", outfit: "outfit_ph_01" };
beforeAll(async () => { stack = await startStack(); }, 120000);
afterAll(async () => { await stack?.stop(); });

describe("accounts, sessions and persistence through the Phaser client", () => {
  it("registers, creates a Tamer, claims a starter, and everything persists across a fresh login", async () => {
    const email = `p${Date.now()}@example.test`, { http, api } = mk();
    const reg = await api.register(email, "correct horse battery"); expect(reg.ok, JSON.stringify(reg)).toBe(true);
    http.setTokens((reg as any).data);
    expect((await api.me() as any).data.tamer).toBeNull();
    expect((await api.nameAvailable("Pha" + Date.now() % 100000) as any).data.available).toBe(true);
    const created = await api.createTamer("Pha" + (Date.now() % 100000), APPEARANCE); expect(created.ok, JSON.stringify(created)).toBe(true);
    const starters = await api.starters(); expect(starters.ok).toBe(true);
    const claim = await api.claimStarter("beast_ph_01"); expect(claim.ok, JSON.stringify(claim)).toBe(true);
    const beasts = await api.beasts(); expect((beasts as any).data.beasts).toHaveLength(1);
    // a different client instance (a new browser) logs in and sees the same server state
    const other = mk(); const li = await other.api.login(email, "correct horse battery"); other.http.setTokens((li as any).data);
    expect((await other.api.beasts() as any).data.beasts[0].speciesId).toBe("beast_ph_01");
    expect((await other.api.me() as any).data.tamer.name).toBeTruthy();
  });
  it("refuses bad credentials with the server's error code and refreshes an expired session transparently", async () => {
    const { http, api } = mk();
    expect(await api.login("nobody@example.test", "wrongpassword1")).toMatchObject({ ok: false });
    const reg = await api.register(`q${Date.now()}@example.test`, "correct horse battery"); http.setTokens((reg as any).data);
    http.accessToken = "garbage";                                             // expired/invalid access token: the client must refresh once and retry
    expect((await api.me()).ok).toBe(true);
  });
});

describe("realtime over a real WebSocket", () => {
  it("authenticates, resumes the world, and recovers after the connection is cut", async () => {
    const { http, api } = mk(); const reg = await api.register(`w${Date.now()}@example.test`, "correct horse battery"); http.setTokens((reg as any).data);
    await api.createTamer("Wsx" + (Date.now() % 100000), APPEARANCE); await api.claimStarter("beast_ph_02");
    const rt = new RealtimeClient(stack.ws, (u) => new WebSocket(u) as unknown as SocketLike); rt.tokenProvider = () => http.accessToken;
    const states: any[] = []; rt.on("world_state", (m) => states.push(m));
    let reconnected = 0; rt.on("reconnected", () => reconnected++);
    const ready = new Promise<void>((r) => rt.on("authenticated", () => r()));
    rt.open(); await ready; rt.worldResume("w1");
    await vi_waitFor(() => states.length >= 1);
    expect(states[0]).toMatchObject({ regionId: "region_ph_01" }); expect(typeof states[0].x).toBe("number");
    // cut the socket from the client side without telling the client it was intentional: it must reconnect and resync from the server
    (rt as any).socket.terminate();
    await vi_waitFor(() => reconnected === 1, 8000);
    rt.worldResume("w2"); await vi_waitFor(() => states.length >= 2);
    expect(states[1]).toMatchObject({ x: states[0].x, y: states[0].y });
    rt.closeNow();
  });
  it("rejects a client that sends a move to a non-adjacent tile (server validates movement; the client is not trusted)", async () => {
    const { http, api } = mk(); const reg = await api.register(`m${Date.now()}@example.test`, "correct horse battery"); http.setTokens((reg as any).data);
    await api.createTamer("Mvx" + (Date.now() % 100000), APPEARANCE); await api.claimStarter("beast_ph_03");
    const rt = new RealtimeClient(stack.ws, (u) => new WebSocket(u) as unknown as SocketLike); rt.tokenProvider = () => http.accessToken;
    const ws: any[] = []; rt.on("world_state", (m) => ws.push(m)); const rej: any[] = []; rt.on("move_reject", (r, x, y) => rej.push({ r, x, y }));
    const ready = new Promise<void>((r) => rt.on("authenticated", () => r())); rt.open(); await ready; rt.worldResume();
    await vi_waitFor(() => ws.length >= 1);
    rt.moveStep(ws[0].x + 15, ws[0].y);
    await vi_waitFor(() => rej.length >= 1); expect(rej[0]).toMatchObject({ x: ws[0].x, y: ws[0].y });
    rt.closeNow();
  });
});

async function vi_waitFor(fn: () => boolean, ms = 5000): Promise<void> { const end = Date.now() + ms; while (Date.now() < end) { if (fn()) return; await new Promise((r) => setTimeout(r, 50)); } throw new Error("timed out"); }
