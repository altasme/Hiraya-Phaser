// WebSocket client (parity with client/src/net/realtime_client.gd). It keeps NO game state: after a drop the owner calls resume() and the server
// sends the stored snapshot. RETRY CONTRACT (D-ENG-041): the last battle command is kept exactly as sent (same battleId, payload and seq) until the
// server answers it, and after a reconnect that identical payload is resent once; the server applies it or returns the stored events.
import type { BattleEvent, BattleView, ClientMessage, Command, EncounterStart, RowName, ServerMessage, WorldSnapshot } from "./protocol";

export interface SocketLike { send(data: string): void; close(code?: number, reason?: string): void; onopen: ((ev: unknown) => void) | null; onmessage: ((ev: { data: unknown }) => void) | null; onclose: ((ev: { code: number; reason: string }) => void) | null; onerror: ((ev: unknown) => void) | null; readyState: number }
export type SocketFactory = (url: string) => SocketLike;
export const CLOSE_REPLACED = 4001, CLOSE_UNAUTHORIZED = 4003;
export const BACKOFF_MS = [1000, 2000, 4000, 8000, 15000];
export type ConnState = "disconnected" | "connecting" | "authenticating" | "ready";

export interface RealtimeEvents {
  authenticated: () => void; reconnected: () => void; closed: (code: number, reason: string) => void;
  battleState: (v: BattleView) => void; battleNone: () => void; battleEvents: (battleId: string, events: BattleEvent[], view: BattleView) => void;
  battleOpened: (v: BattleView) => void; battleCancelled: (battleId: string, persisted: boolean) => void;
  worldState: (s: WorldSnapshot) => void; moveOk: (x: number, y: number) => void; moveReject: (reason: string, x: number, y: number) => void;
  encounterStarted: (m: EncounterStart) => void; serverError: (code: string, message: string, ref: string) => void;
}
type Handlers = { [K in keyof RealtimeEvents]?: RealtimeEvents[K][] };

export class RealtimeClient {
  state: ConnState = "disconnected";
  autoReconnect = true;
  private socket: SocketLike | null = null;
  private intentionalClose = false; private attempt = 0; private reconnectPending = false;
  private inFlight: { battleId: string; command: Command; ref: string } | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private handlers: Handlers = {};
  constructor(public url: string, private tokenProvider: () => string, private factory: SocketFactory = (u) => new WebSocket(u) as unknown as SocketLike,
    private schedule: (fn: () => void, ms: number) => ReturnType<typeof setTimeout> = (fn, ms) => setTimeout(fn, ms)) {}

  on<K extends keyof RealtimeEvents>(k: K, f: RealtimeEvents[K]): () => void {
    (this.handlers[k] ??= [] as never).push(f as never);
    return () => { this.handlers[k] = (this.handlers[k] as unknown[]).filter((x) => x !== f) as never; };
  }
  private emit<K extends keyof RealtimeEvents>(k: K, ...a: Parameters<RealtimeEvents[K]>): void { for (const f of (this.handlers[k] ?? []) as ((...x: unknown[]) => void)[]) f(...a); }

  open(): void { this.intentionalClose = false; this.connectNow(); }
  closeNow(): void { this.intentionalClose = true; if (this.timer) clearTimeout(this.timer); this.socket?.close(1000, "bye"); }
  isReady(): boolean { return this.state === "ready"; }
  private connectNow(): void {
    const s = this.factory(this.url); this.socket = s; this.state = "connecting";
    s.onopen = () => { if (this.socket !== s) return; this.state = "authenticating"; this.sendRaw({ type: "auth", token: this.tokenProvider() }); };
    s.onmessage = (ev) => { if (this.socket === s) this.handleText(String(ev.data)); };
    s.onclose = (ev) => { if (this.socket === s) this.dropped(ev.code, ev.reason); };
    s.onerror = () => { /* followed by close */ };
  }
  private dropped(code: number, reason: string): void {
    this.state = "disconnected"; this.socket = null; this.emit("closed", code, reason);
    if (this.intentionalClose || !this.autoReconnect || code === CLOSE_REPLACED || code === CLOSE_UNAUTHORIZED) return;
    const wait = BACKOFF_MS[Math.min(this.attempt, BACKOFF_MS.length - 1)]!; this.attempt++; this.reconnectPending = true;
    this.timer = this.schedule(() => this.connectNow(), wait);
  }

  // --- sending: the client sends commands only -------------------------------------------------------------------
  private sendRaw(m: ClientMessage): void { if (this.socket && this.socket.readyState === 1) this.socket.send(JSON.stringify(m)); }
  private ref<T extends ClientMessage>(m: T, ref?: string): T { return ref ? { ...m, ref } : m; }
  resume(ref?: string): void { this.sendRaw(this.ref({ type: "battle_resume" }, ref)); }
  worldResume(ref?: string): void { this.sendRaw(this.ref({ type: "world_resume" }, ref)); }
  moveStep(x: number, y: number, ref?: string): void { this.sendRaw(this.ref({ type: "move_step", x, y }, ref)); }
  npcInteract(npcId: string, ref?: string): void { this.sendRaw(this.ref({ type: "npc_interact", npcId }, ref)); }
  poiInteract(poiId: string, ref?: string): void { this.sendRaw(this.ref({ type: "poi_interact", poiId }, ref)); }
  openBattle(battleId: string, ref?: string): void { this.sendRaw(this.ref({ type: "battle_open", battleId }, ref)); }
  confirmBattle(battleId: string, formation?: Partial<Record<RowName, string | null>>, ref?: string): void {
    this.sendRaw(this.ref(formation && Object.keys(formation).length > 0 ? { type: "battle_confirm", battleId, formation } : { type: "battle_confirm", battleId }, ref));
  }
  cancelBattle(battleId: string, ref?: string): void { this.sendRaw(this.ref({ type: "battle_cancel", battleId }, ref)); }
  sendCommand(battleId: string, command: Command, ref = ""): void { this.inFlight = { battleId, command: structuredClone(command), ref }; this.sendInFlight(); }
  hasInFlight(): boolean { return this.inFlight !== null; }
  retryInFlight(): boolean { if (!this.inFlight) return false; this.sendInFlight(); return true; }
  private sendInFlight(): void { const f = this.inFlight; if (f) this.sendRaw(this.ref({ type: "battle_command", battleId: f.battleId, command: f.command }, f.ref)); }

  // --- receiving ---------------------------------------------------------------------------------------------------
  /** One text frame from the server. Public so tests can feed frames without a socket. */
  handleText(text: string): void {
    let m: ServerMessage;
    try { m = JSON.parse(text) as ServerMessage; } catch { return; }
    if (!m || typeof (m as { type?: unknown }).type !== "string") return;
    const ref = (m as { ref?: string | null }).ref ?? "";
    switch (m.type) {
      case "auth_ok": this.state = "ready"; this.attempt = 0; this.emit("authenticated");
        if (this.reconnectPending) { this.reconnectPending = false; this.emit("reconnected"); this.retryInFlight(); } break;
      case "battle_none": this.inFlight = null; this.emit("battleNone"); break;
      case "battle_state": this.emit("battleState", m.view); break;
      case "battle_events": if (this.inFlight && this.inFlight.battleId === m.battleId) this.inFlight = null; this.emit("battleEvents", m.battleId, m.events, m.view); break;
      case "battle_opened": this.emit("battleOpened", m.view); break;
      case "battle_cancelled": this.emit("battleCancelled", m.battleId, !!m.persisted); break;
      case "world_state": this.emit("worldState", m); break;
      case "move_ok": this.emit("moveOk", m.x, m.y); break;
      case "move_reject": this.emit("moveReject", m.reason, m.x, m.y); break;
      case "encounter_start": this.emit("encounterStarted", m); break;
      case "error": if (this.inFlight && ref !== "" && ref === this.inFlight.ref) this.inFlight = null; this.emit("serverError", m.code, m.message, ref); break;
    }
  }
}

/** The command for a legal action the server listed (parity with RealtimeClient.make_command). `choice` = target uid, reserve uid or row. Null when a needed choice is missing. */
export function makeCommand(action: import("./protocol").LegalAction, uid: string, seq: number, choice = ""): Command | null {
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
