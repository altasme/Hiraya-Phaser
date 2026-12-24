import { describe, expect, it } from "vitest";
import { ApiClient, parseResponse, type Transport } from "../../src/net/api";
import { makeCommand, RealtimeClient, type SocketLike, BACKOFF_MS, CLOSE_REPLACED } from "../../src/net/realtime";

describe("parseResponse", () => {
  it("2xx is ok with data; error bodies carry code, message and field; garbage and status 0 get generic codes", () => {
    expect(parseResponse(200, '{"a":1}')).toMatchObject({ ok: true, data: { a: 1 } });
    expect(parseResponse(400, '{"error":{"code":"invalid_email","message":"bad","field":"email"}}')).toMatchObject({ ok: false, code: "invalid_email", message: "bad", field: "email" });
    expect(parseResponse(502, "<html>")).toMatchObject({ ok: false, code: "http_502" });
    expect(parseResponse(0, "")).toMatchObject({ ok: false, code: "network" });
    expect(parseResponse(204, "")).toMatchObject({ ok: true, data: null });
  });
});

describe("ApiClient token handling", () => {
  it("sends the bearer token, refreshes once on 401, retries the call, and expires the session when refresh fails", async () => {
    const calls: string[] = []; let access = "A1";
    const tr: Transport = async (m, url, h) => {
      calls.push(`${m} ${url.replace("/api", "")} ${h["authorization"] ?? "-"}`);
      if (url.endsWith("/auth/refresh")) return { status: 200, text: '{"accessToken":"A2","refreshToken":"R2"}' };
      if (h["authorization"] === "Bearer A2") return { status: 200, text: '{"beasts":[]}' };
      return { status: 401, text: '{"error":{"code":"unauthorized","message":"x"}}' };
    };
    const api = new ApiClient("/api", tr); api.setTokens({ accessToken: access, refreshToken: "R1" });
    const r = await api.beasts(); expect(r.ok).toBe(true); expect(api.accessToken).toBe("A2");
    expect(calls).toEqual(["GET /beasts Bearer A1", "POST /auth/refresh -", "GET /beasts Bearer A2"]);
    let expired = 0; const api2 = new ApiClient("/api", async () => ({ status: 401, text: '{"error":{"code":"unauthorized","message":"x"}}' })); api2.setTokens({ accessToken: access, refreshToken: "R" }); api2.onSessionExpired = () => expired++;
    const r2 = await api2.beasts(); expect(r2.ok).toBe(false); expect(expired).toBeGreaterThan(0); expect(api2.refreshToken).toBe("");
  });
  it("the free starter claim sends the species only (never a price)", async () => {
    let body = ""; const api = new ApiClient("/api", async (_m, _u, _h, b) => { body = b ?? ""; return { status: 201, text: "{}" }; }); api.setTokens({ accessToken: "x" });
    await api.claimStarter("beast_ph_01"); expect(JSON.parse(body)).toEqual({ speciesId: "beast_ph_01" });
  });
});

class FakeSocket implements SocketLike {
  sent: string[] = []; readyState = 0; onopen: SocketLike["onopen"] = null; onmessage: SocketLike["onmessage"] = null; onclose: SocketLike["onclose"] = null; onerror: SocketLike["onerror"] = null;
  send(d: string) { this.sent.push(d); } close() { this.readyState = 3; }
  open() { this.readyState = 1; this.onopen?.({}); } say(m: object) { this.onmessage?.({ data: JSON.stringify(m) }); } drop(code = 1006) { this.readyState = 3; this.onclose?.({ code, reason: "" }); }
}
function rig() {
  const sockets: FakeSocket[] = []; const timers: Array<{ fn: () => void; ms: number }> = [];
  const rt = new RealtimeClient("ws://x/ws", () => "TOKEN", () => { const s = new FakeSocket(); sockets.push(s); return s; }, ((fn: () => void, ms: number) => { timers.push({ fn, ms }); return 0 as never; }) as never);
  return { rt, sockets, timers };
}
const cmd = { type: "card" as const, seq: 7, uid: "u1", cardId: "card_leaf_dart", target: "e1" };

describe("RealtimeClient retry contract (D-ENG-041)", () => {
  it("authenticates first, then becomes ready on auth_ok", () => {
    const { rt, sockets } = rig(); rt.open(); sockets[0]!.open();
    expect(JSON.parse(sockets[0]!.sent[0]!)).toEqual({ type: "auth", token: "TOKEN" }); expect(rt.state).toBe("authenticating");
    sockets[0]!.say({ type: "auth_ok", accountId: "a" }); expect(rt.isReady()).toBe(true);
  });
  it("keeps the unanswered command, resends it byte for byte after a reconnect, and clears it once the server answers", () => {
    const { rt, sockets, timers } = rig(); rt.open(); sockets[0]!.open(); sockets[0]!.say({ type: "auth_ok", accountId: "a" });
    rt.sendCommand("b1", cmd, "cmd"); const first = sockets[0]!.sent.at(-1)!; expect(rt.hasInFlight()).toBe(true);
    sockets[0]!.drop(); expect(timers[0]!.ms).toBe(BACKOFF_MS[0]); timers[0]!.fn();
    sockets[1]!.open(); sockets[1]!.say({ type: "auth_ok", accountId: "a" });
    expect(sockets[1]!.sent.at(-1)).toBe(first);                                       // identical payload, same seq
    expect(JSON.parse(first).command.seq).toBe(7);
    sockets[1]!.say({ type: "battle_events", battleId: "b1", events: [], view: {} }); expect(rt.hasInFlight()).toBe(false);
  });
  it("a refused command (error with the same ref) is not retried; backoff grows; replaced and unauthorized closes are final", () => {
    const { rt, sockets, timers } = rig(); rt.open(); sockets[0]!.open(); sockets[0]!.say({ type: "auth_ok", accountId: "a" });
    rt.sendCommand("b1", cmd, "cmd"); sockets[0]!.say({ type: "error", ref: "cmd", code: "not_your_turn", message: "x" }); expect(rt.hasInFlight()).toBe(false);
    sockets[0]!.drop(); timers[0]!.fn(); sockets[1]!.drop(); expect(timers[1]!.ms).toBe(BACKOFF_MS[1]);
    timers[1]!.fn(); sockets[2]!.open(); sockets[2]!.say({ type: "auth_ok", accountId: "a" }); sockets[2]!.drop(CLOSE_REPLACED); expect(timers.length).toBe(2);   // no new retry scheduled
  });
  it("sends only the whitelisted commands and echoes the ref", () => {
    const { rt, sockets } = rig(); rt.open(); sockets[0]!.open(); sockets[0]!.say({ type: "auth_ok", accountId: "a" });
    rt.moveStep(3, 4, "step"); rt.npcInteract("npc_ph_01", "npc"); rt.confirmBattle("b1", { front: "x" }, "c"); rt.worldResume("w");
    const m = sockets[0]!.sent.slice(1).map((s) => JSON.parse(s));
    expect(m).toEqual([{ type: "move_step", x: 3, y: 4, ref: "step" }, { type: "npc_interact", npcId: "npc_ph_01", ref: "npc" }, { type: "battle_confirm", battleId: "b1", formation: { front: "x" }, ref: "c" }, { type: "world_resume", ref: "w" }]);
  });
});

describe("makeCommand builds only what the legal action allows", () => {
  it("needs a target for an explicit-target card, none for auto, a reserve for switch, a row for reposition", () => {
    expect(makeCommand({ type: "card", cardId: "c", targets: ["e1", "e2"] }, "u", 1)).toBeNull();
    expect(makeCommand({ type: "card", cardId: "c", targets: ["e1"] }, "u", 1, "e1")).toEqual({ type: "card", seq: 1, uid: "u", cardId: "c", target: "e1" });
    expect(makeCommand({ type: "card", cardId: "c", targets: "auto" }, "u", 2)).toEqual({ type: "card", seq: 2, uid: "u", cardId: "c" });
    expect(makeCommand({ type: "switch", reserve: ["r"] }, "u", 3)).toBeNull(); expect(makeCommand({ type: "switch", reserve: ["r"] }, "u", 3, "r")).toEqual({ type: "switch", seq: 3, uid: "u", reserveUid: "r" });
    expect(makeCommand({ type: "reposition", toRows: ["mid"] }, "u", 4, "mid")).toEqual({ type: "reposition", seq: 4, uid: "u", toRow: "mid" });
    expect(makeCommand({ type: "capsule", targets: ["e1"] }, "u", 5, "e1")).toEqual({ type: "capsule", seq: 5, uid: "u", target: "e1" });
    expect(makeCommand({ type: "defend" }, "u", 6)).toEqual({ type: "defend", seq: 6, uid: "u" }); expect(makeCommand({ type: "flee" }, "u", 7)).toEqual({ type: "flee", seq: 7, uid: "u" });
  });
});

describe("ApiClient refresh is single-flight (integration finding I-1)", () => {
  it("three concurrent 401s cause exactly ONE /auth/refresh; every call retries with the new token", async () => {
    const calls: string[] = []; let refreshed = 0;
    const transport = async (_m: string, url: string, headers: Record<string, string>) => {
      calls.push(url.replace(/^.*\/\/[^/]+/, "")); await new Promise((r) => setTimeout(r, 5));
      if (url.endsWith("/auth/refresh")) { refreshed++; return { status: 200, text: JSON.stringify({ accessToken: "new", refreshToken: "r2" }) }; }
      return headers["authorization"] === "Bearer new" ? { status: 200, text: "{}" } : { status: 401, text: "{}" };
    };
    const api = new ApiClient("/api", transport as never); api.setTokens({ accessToken: "old", refreshToken: "r1" });
    const rs = await Promise.all([api.me(), api.beasts(), api.wallet()]);
    expect(rs.every((r) => r.ok)).toBe(true); expect(refreshed).toBe(1); expect(api.refreshToken).toBe("r2");
  });
});
