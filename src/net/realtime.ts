// WebSocket client for the realtime service (protocol: server/apps/realtime/src/protocol.ts). It keeps no game state: after a drop the owner calls resume() and the
// server sends the stored snapshot. RETRY CONTRACT (D-ENG-041, KI-ENG-045): the last battle command is kept EXACTLY as sent (same battleId, payload, seq) until the server
// answers it, and is resent once after a reconnect; it is never rebuilt and never given a new seq.
export type RtState = "disconnected" | "connecting" | "authenticating" | "ready";
export interface SocketLike { send(data: string): void; close(code?: number, reason?: string): void; onopen: (() => void) | null; onmessage: ((e: { data: unknown }) => void) | null; onclose: ((e: { code: number; reason: string }) => void) | null; onerror: (() => void) | null; readyState: number }
export type SocketFactory = (url: string) => SocketLike;
export type Msg = { type: string; ref?: string | null; [k: string]: any };
export interface RealtimeEvents {
  authenticated: () => void; reconnected: () => void; closed: (code: number, reason: string) => void; message: (m: Msg) => void;
  battle_state: (view: any) => void; battle_none: () => void; battle_events: (battleId: string, events: any[], view: any) => void; battle_opened: (view: any) => void;
  battle_cancelled: (battleId: string, persisted: boolean) => void; world_state: (m: Msg) => void; move_ok: (x: number, y: number) => void; move_reject: (reason: string, x: number, y: number) => void;
  encounter_started: (m: Msg) => void; server_error: (code: string, message: string, ref: string) => void; state: (s: RtState) => void; fatal: (code: number) => void;
}
export const CLOSE_REPLACED = 4001, CLOSE_UNAUTHORIZED = 4003;
export const BACKOFF_MS = [1000, 2000, 4000, 8000, 15000];

export class RealtimeClient {
  state: RtState = "disconnected";
  autoReconnect = true;
  tokenProvider: () => string = () => "";
  private socket: SocketLike | null = null;
  private intentionalClose = false;
  private attempt = 0;
  private reconnectPending = false;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private inFlight: { battleId: string; command: Record<string, unknown>; ref: string } | null = null;
  private handlers: { [K in keyof RealtimeEvents]?: RealtimeEvents[K][] } = {};

  constructor(public url: string, private factory: SocketFactory = (u) => new WebSocket(u) as unknown as SocketLike, private timers: { setTimeout: typeof setTimeout; clearTimeout: typeof clearTimeout } = { setTimeout: ((f: () => void, ms?: number) => globalThis.setTimeout(f, ms)) as typeof setTimeout, clearTimeout: ((h?: any) => globalThis.clearTimeout(h)) as typeof clearTimeout }) {}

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
  confirmBattle(battleId: string, formation?: Record<string, string | null>, ref = ""): void { this.send(formation ? { type: "battle_confirm", battleId, formation } : { type: "battle_confirm", battleId }, ref); }
  cancelBattle(battleId: string, ref = ""): void { this.send({ type: "battle_cancel", battleId }, ref); }
  sendCommand(battleId: string, command: Record<string, unknown>, ref = ""): void {
    this.inFlight = { battleId, command: structuredClone(command), ref };
    this.sendInFlight();
  }
  retryInFlight(): boolean { if (!this.inFlight) return false; this.sendInFlight(); return true; }
  private sendInFlight(): void { const f = this.inFlight!; this.send({ type: "battle_command", battleId: f.battleId, command: f.command }, f.ref); }

  /** Builds the command for a legal action the server listed. `choice` is the target uid, reserve uid or row name. Returns null when a needed choice is missing. */
  static makeCommand(action: { type: string; cardId?: string; targets?: unknown }, uid: string, seq: number, choice = ""): Record<string, unknown> | null {
    const c: Record<string, unknown> = { type: action.type, uid, seq };
    switch (action.type) {
      case "card": c["cardId"] = action.cardId; if (Array.isArray(action.targets)) { if (choice === "") return null; c["target"] = choice; } break;
      case "basic_attack": if (Array.isArray(action.targets)) { if (choice === "") return null; c["target"] = choice; } break;
      case "switch": if (choice === "") return null; c["reserveUid"] = choice; break;
      case "reposition": if (choice === "") return null; c["toRow"] = choice; break;
      case "capsule": if (choice === "") return null; c["target"] = choice; break;
    }
    return c;
  }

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
      case "battle_none": this.inFlight = null; this.emit("battle_none"); break;
      case "battle_state": this.emit("battle_state", m["view"]); break;
      case "battle_events":
        if (this.inFlight && String(m["battleId"]) === this.inFlight.battleId) this.inFlight = null;
        this.emit("battle_events", String(m["battleId"]), m["events"], m["view"]); break;
      case "world_state": this.emit("world_state", m); break;
      case "move_ok": this.emit("move_ok", Number(m["x"]), Number(m["y"])); break;
      case "move_reject": this.emit("move_reject", String(m["reason"] ?? ""), Number(m["x"]), Number(m["y"])); break;
      case "encounter_start": this.emit("encounter_started", m); break;
      case "battle_opened": this.emit("battle_opened", m["view"]); break;
      case "battle_cancelled": this.emit("battle_cancelled", String(m["battleId"]), Boolean(m["persisted"])); break;
      case "error":
        if (this.inFlight && ref !== "" && ref === this.inFlight.ref) this.inFlight = null;   // refused (stale, not your turn...): never retried
        this.emit("server_error", String(m["code"] ?? ""), String(m["message"] ?? ""), ref); break;
    }
  }
}
