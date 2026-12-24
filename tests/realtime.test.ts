import { describe, expect, it } from "vitest";
import { BACKOFF_MS, RealtimeClient, type SocketLike } from "../src/net/realtime.ts";

class FakeSocket implements SocketLike {
  sent: any[] = []; readyState = 0; onopen: any = null; onmessage: any = null; onclose: any = null; onerror: any = null;
  send(d: string) { this.sent.push(JSON.parse(d)); }
  close(code = 1000, reason = "") { this.readyState = 3; this.onclose?.({ code, reason }); }
  open() { this.readyState = 1; this.onopen?.(); }
  say(m: object) { this.onmessage?.({ data: JSON.stringify(m) }); }
  drop(code = 1006) { this.readyState = 3; this.onclose?.({ code, reason: "" }); }
}
function make() {
  const sockets: FakeSocket[] = []; const timers: { fn: () => void; ms: number }[] = [];
  const c = new RealtimeClient("ws://x", () => { const s = new FakeSocket(); sockets.push(s); return s; }, { setTimeout: ((fn: () => void, ms: number) => { timers.push({ fn, ms }); return timers.length as any; }) as any, clearTimeout: (() => undefined) as any });
  c.tokenProvider = () => "tok";
  return { c, sockets, timers };
}

describe("RealtimeClient", () => {
  it("authenticates with the access token on open and becomes ready on auth_ok", () => {
    const { c, sockets } = make(); c.open(); sockets[0]!.open();
    expect(sockets[0]!.sent[0]).toEqual({ type: "auth", token: "tok" }); expect(c.state).toBe("authenticating");
    sockets[0]!.say({ type: "auth_ok", accountId: "a" }); expect(c.isReady()).toBe(true);
  });
  it("reconnects with growing back-off and resends the unanswered command BYTE FOR BYTE (same seq) after auth_ok", () => {
    const { c, sockets, timers } = make(); let reconnected = 0; c.on("reconnected", () => reconnected++);
    c.open(); sockets[0]!.open(); sockets[0]!.say({ type: "auth_ok" });
    c.sendCommand("b1", { type: "defend", uid: "u", seq: 7 }, "r1");
    expect(sockets[0]!.sent.at(-1)).toEqual({ type: "battle_command", battleId: "b1", command: { type: "defend", uid: "u", seq: 7 }, ref: "r1" });
    sockets[0]!.drop(); expect(c.state).toBe("disconnected"); expect(timers.at(-1)!.ms).toBe(BACKOFF_MS[0]);
    timers.at(-1)!.fn(); sockets[1]!.open(); sockets[1]!.say({ type: "auth_ok" });
    expect(reconnected).toBe(1);
    expect(sockets[1]!.sent.at(-1)).toEqual({ type: "battle_command", battleId: "b1", command: { type: "defend", uid: "u", seq: 7 }, ref: "r1" });
    sockets[1]!.say({ type: "battle_events", battleId: "b1", events: [], view: {} }); expect(c.hasInFlight()).toBe(false);
    sockets[1]!.drop(); expect(timers.at(-1)!.ms).toBe(BACKOFF_MS[0]);   // the attempt counter reset on auth_ok
  });
  it("does not retry a command the server refused, and never reconnects after replaced/unauthorized closes", () => {
    const { c, sockets, timers } = make(); const fatal: number[] = []; c.on("fatal", (x) => fatal.push(x));
    c.open(); sockets[0]!.open(); sockets[0]!.say({ type: "auth_ok" });
    c.sendCommand("b1", { type: "defend", seq: 1 }, "r9"); sockets[0]!.say({ type: "error", ref: "r9", code: "stale_command", message: "" }); expect(c.hasInFlight()).toBe(false);
    const n = timers.length; sockets[0]!.drop(4001); expect(fatal).toEqual([4001]); expect(timers.length).toBe(n);
  });
  it("builds commands from legal actions and refuses when a needed choice is missing", () => {
    expect(RealtimeClient.makeCommand({ type: "card", cardId: "c", targets: ["a"] }, "u", 3)).toBeNull();
    expect(RealtimeClient.makeCommand({ type: "card", cardId: "c", targets: ["a"] }, "u", 3, "a")).toEqual({ type: "card", uid: "u", seq: 3, cardId: "c", target: "a" });
    expect(RealtimeClient.makeCommand({ type: "defend" }, "u", 4)).toEqual({ type: "defend", uid: "u", seq: 4 });
    expect(RealtimeClient.makeCommand({ type: "capsule" }, "u", 4, "w")).toEqual({ type: "capsule", uid: "u", seq: 4, target: "w" });
  });
});
