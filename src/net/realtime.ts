// WebSocket client for the realtime service (protocol: server/apps/realtime/src/protocol.ts). It keeps no game state: after a drop the owner calls resume() and the
// server sends the stored snapshot. RETRY CONTRACT (D-ENG-041, KI-ENG-045): the last battle command is kept EXACTLY as sent (same battleId, payload, seq) until the server
// answers it, and is resent once after a reconnect; it is never rebuilt and never given a new seq.
import type { BattleEvent, BattleView, Command, EncounterStart, LegalAction, RowName, WorldSnapshot } from "./protocol.ts";
export type RtState = "disconnected" | "connecting" | "authenticating" | "ready";
export interface SocketLike { send(data: string): void; close(code?: number, reason?: string): void; onopen: (() => void) | null; onmessage: ((e: { data: unknown }) => void) | null; onclose: ((e: { code: number; reason: string }) => void) | null; onerror: (() => void) | null; readyState: number }
export type SocketFactory = (url: string) => SocketLike;
export type Msg = { type: string; ref?: string | null; [k: string]: any };
export interface RealtimeEvents {
  authenticated: () => void; reconnected: () => void; closed: (code: number, reason: string) => void; message: (m: Msg) => void; state: (s: RtState) => void; fatal: (code: number) => void;
  battleState: (v: BattleView) => void; battleNone: () => void; battleEvents: (battleId: string, events: BattleEvent[], view: BattleView) => void;
  battleOpened: (v: BattleView) => void; battleCancelled: (battleId: string, persisted: boolean) => void;
  worldState: (s: WorldSnapshot) => void; moveOk: (x: number, y: number) => void; moveReject: (reason: string, x: number, y: number) => void;
  encounterStarted: (m: EncounterStart) => void; serverError: (code: string, message: string, ref: string) => void;
}
export const CLOSE_REPLACED = 4001, CLOSE_UNAUTHORIZED = 4003;
export const BACKOFF_MS = [1000, 2000, 4000, 8000, 15000];

type Timers = { setTimeout: typeof setTimeout; clearTimeout: typeof clearTimeout };
/** Browsers throw "Illegal invocation" when a detached setTimeout is called as a method, so the defaults are wrappers (found by the browser E2E). */
const defaultTimers: Timers = { setTimeout: ((f: () => void, ms?: number) => globalThis.setTimeout(f, ms)) as typeof setTimeout, clearTimeout: ((h: Parameters<typeof clearTimeout>[0]) => globalThis.clearTimeout(h)) as typeof clearTimeout };

export class RealtimeClient {
  private timers: Timers;
  state: RtState = "disconnected";
  autoReconnect = true;
  tokenProvider: () => string;
  private socket: SocketLike | null = null;
  private intentionalClose = false;
  private attempt = 0;
  private reconnectPending = false;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private inFlight: { battleId: string; command: Command; ref: string } | null = null;
  private handlers: { [K in keyof RealtimeEvents]?: RealtimeEvents[K][] } = {};

  constructor(public url: string, tokenProvider: () => string, private factory: SocketFactory = (u) => new WebSocket(u) as unknown as SocketLike, timers: Timers | ((fn: () => void, ms: number) => ReturnType<typeof setTimeout>) = defaultTimers) { this.tokenProvider = tokenProvider; this.timers = typeof timers === "function" ? { setTimeout: ((f: () => void, ms?: number) => timers(f, ms ?? 0)) as typeof setTimeout, clearTimeout: (() => undefined) as typeof clearTimeout } : timers; }

  on<K extends keyof RealtimeEvents>(ev: K, fn: RealtimeEvents[K]): () => void {
    (this.handlers[ev] ??= [] as any).push(fn as any);
    return () => { const a = this.handlers[ev] as any[]; const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); };
  }
  private emit<K extends keyof RealtimeEvents>(ev: K, ...args: Parameters<RealtimeEvents[K]>): void { for (const f of [...((this.handlers[ev] as any[]) ?? [])]) f(...args); }
  private setState(s: RtState): void { if (this.state !== s) { this.state = s; this.emit("state", s); } }

  open(): void { this.intentionalClose = false; this.connectNow(); }
  closeNow(): void { this.intentionalClose = true; if (this.timer) { this.timers.clearTimeout(this.timer); this.timer = null; } this.socket?.close(1000, "bye"); if (!this.socket) this.setState("disconnected"); }
  isReady(): boolean { return this.state === "ready"; }
  hasInFlight(): boolean { return this.inFlight !== null; }

  private connectNow(): void {
    this.setState("connecting");
    let s: SocketLike;
    try { s = this.factory(this.url); } catch { this.dropped(1006, "connect failed"); return; }
    this.socket = s;
    s.onopen = () => { if (this.socket !== s) return; this.setState("authenticating"); this.sendRaw({ type: "auth", token: this.tokenProvider() }); };
    s.onmessage = (e) => { if (this.socket === s) this.handleText(String(e.data)); };
    s.onclose = (e) => { if (this.socket === s) this.dropped(e.code, e.reason); };
    s.onerror = () => { /* a close event follows; nothing to do */ };
  }

  private dropped(code: number, reason: string): void {
    this.socket = null;
    this.setState("disconnected");
    this.emit("closed", code, reason);
    if (this.intentionalClose || !this.autoReconnect) return;
    if (code === CLOSE_REPLACED || code === CLOSE_UNAUTHORIZED) { this.emit("fatal", code); return; }   // another tab took the session, or the token is bad: final
    const wait = BACKOFF_MS[Math.min(this.attempt, BACKOFF_MS.length - 1)]!;
    this.attempt++;
    this.reconnectPending = true;
    this.timer = this.timers.setTimeout(() => { this.timer = null; this.connectNow(); }, wait);
  }

  // sending
  private sendRaw(m: Msg): boolean { if (this.socket && this.socket.readyState === 1) { this.socket.send(JSON.stringify(m)); return true; } return false; }
  private send(m: Msg, ref = ""): void { if (ref !== "") m.ref = ref; this.sendRaw(m); }
  resume(ref = ""): void { this.send({ type: "battle_resume" }, ref); }
  worldResume(ref = ""): void { this.send({ type: "world_resume" }, ref); }
  moveStep(x: number, y: number, ref = ""): void { this.send({ type: "move_step", x, y }, ref); }
  npcInteract(npcId: string, ref = ""): void { this.send({ type: "npc_interact", npcId }, ref); }
  poiInteract(poiId: string, ref = ""): void { this.send({ type: "poi_interact", poiId }, ref); }
  openBattle(battleId: string, ref = ""): void { this.send({ type: "battle_open", battleId }, ref); }
  confirmBattle(battleId: string, formation?: Partial<Record<RowName, string | null>>, ref = ""): void { this.send(formation ? { type: "battle_confirm", battleId, formation } : { type: "battle_confirm", battleId }, ref); }
  cancelBattle(battleId: string, ref = ""): void { this.send({ type: "battle_cancel", battleId }, ref); }
  sendCommand(battleId: string, command: Command, ref = ""): void {
    this.inFlight = { battleId, command: structuredClone(command), ref };
    this.sendInFlight();
  }
  retryInFlight(): boolean { if (!this.inFlight) return false; this.sendInFlight(); return true; }
  private sendInFlight(): void { const f = this.inFlight!; this.send({ type: "battle_command", battleId: f.battleId, command: f.command }, f.ref); }

  /** Dispatches one text frame. Public so tests can feed frames without a socket. */
  handleText(text: string): void {
    let m: Msg;
    try { m = JSON.parse(text); } catch { return; }
    if (!m || typeof m !== "object" || typeof m.type !== "string") return;
    const ref = m.ref != null ? String(m.ref) : "";
    this.emit("message", m);
    switch (m.type) {
      case "auth_ok":
        this.setState("ready"); this.attempt = 0; this.emit("authenticated");
        if (this.reconnectPending) { this.reconnectPending = false; this.emit("reconnected"); this.retryInFlight(); }
        break;
      case "battle_none": this.inFlight = null; this.emit("battleNone"); break;
      case "battle_state": this.emit("battleState", m["view"] as BattleView); break;
      case "battle_events":
        if (this.inFlight && String(m["battleId"]) === this.inFlight.battleId) this.inFlight = null;
        this.emit("battleEvents", String(m["battleId"]), m["events"] as BattleEvent[], m["view"] as BattleView); break;
      case "world_state": this.emit("worldState", m as unknown as WorldSnapshot); break;
      case "move_ok": this.emit("moveOk", Number(m["x"]), Number(m["y"])); break;
      case "move_reject": this.emit("moveReject", String(m["reason"] ?? ""), Number(m["x"]), Number(m["y"])); break;
      case "encounter_start": this.emit("encounterStarted", m as unknown as EncounterStart); break;
      case "battle_opened": this.emit("battleOpened", m["view"] as BattleView); break;
      case "battle_cancelled": this.emit("battleCancelled", String(m["battleId"]), Boolean(m["persisted"])); break;
      case "error":
        if (this.inFlight && ref !== "" && ref === this.inFlight.ref) this.inFlight = null;   // refused (stale, not your turn...): never retried
        this.emit("serverError", String(m["code"] ?? ""), String(m["message"] ?? ""), ref); break;
    }
  }
}

/** The command for a legal action the server listed. `choice` = target uid, reserve uid or row name. Null when a needed choice is missing. */
export function makeCommand(action: LegalAction, uid: string, seq: number, choice = ""): Command | null {
  switch (action.type) {
    case "card": if (Array.isArray(action.targets)) { return choice ? { type: "card", seq, uid, cardId: action.cardId, target: choice } : null; } return { type: "card", seq, uid, cardId: action.cardId };
    case "basic_attack": if (Array.isArray(action.targets)) { return choice ? { type: "basic_attack", seq, uid, target: choice } : null; } return { type: "basic_attack", seq, uid };
    case "defend": return { type: "defend", seq, uid };
    case "flee": return { type: "flee", seq, uid };
    case "switch": return choice ? { type: "switch", seq, uid, reserveUid: choice } : null;
    case "reposition": return choice ? { type: "reposition", seq, uid, toRow: choice as RowName } : null;
    case "capsule": return choice ? { type: "capsule", seq, uid, target: choice } : null;
  }
}
