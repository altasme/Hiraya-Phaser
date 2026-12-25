// World session logic without Phaser: holds ONLY what the server last said (position, NPCs, POIs), and turns input into the next request.
// Continuous walking (ENG): steps are pipelined. Up to MAX_IN_FLIGHT predicted steps are sent before the server answered; the server checks them in order against ITS position,
// so the server stays the only authority. A reject, a resync or an encounter drops every unanswered step and the position falls back to the server's.
import { chebyshev, checkStep, DIRS, type Dir, type RegionDef, withinReach } from "./region";
import type { RealtimeClient } from "../net/realtime";
import type { WorldNpc, WorldPoi, WorldSnapshot } from "../net/protocol";
import { errorText } from "./reasons";
import { positionText } from './debug';

export const STEP_GAP_MS = 200;            // minimum spacing of two requests (burst guard; the server bucket holds 4). The sustained rate is the walking speed, 3.6 steps/s (src/world/tamer.ts), under the 4/s cap
export const MAX_IN_FLIGHT = 4;            // unanswered steps allowed at once = the server's burst_steps; at 3.6 steps/s this covers a round trip of about 1 s
export const GATE_FLAG = "flag_ph_warden_defeated";

export interface WorldView { x: number; y: number; npcs: WorldNpc[]; pois: WorldPoi[]; serverTimeMs: number; status: string; stepping: boolean }

export class WorldController {
  x = 0; y = 0; npcs: WorldNpc[] = []; pois: WorldPoi[] = []; serverTimeMs = 0; status = "";
  /** steps sent and not yet answered, oldest first (their target tiles) */
  inflight: Array<{ x: number; y: number }> = [];
  get stepping(): boolean { return this.inflight.length > 0; }
  /** where the Tamer will stand when every unanswered step succeeds */
  predicted(): { x: number; y: number } { return this.inflight.length ? this.inflight[this.inflight.length - 1]! : { x: this.x, y: this.y }; }
  locked = false;                                  // true while a confirmation, battle or panel owns the screen
  private lastSendMs = -1e9; flags = new Set<string>();
  /** every request the controller made, for tests and evidence (type + payload) */
  sent: Array<{ type: string; x?: number; y?: number; id?: string }> = [];
  onChange: () => void = () => {};
  constructor(private region: RegionDef, private rt: Pick<RealtimeClient, "moveStep" | "npcInteract" | "poiInteract" | "worldResume">, private now: () => number = () => Date.now()) {}

  /** The gate flag is known from the server's own snapshot: Warden NPC reported unavailable with reason "done" means the flag is set. */
  private syncFlags(): void {
    const warden = this.npcs.find((n) => n.id === "npc_ph_04");
    if (warden && !warden.available && warden.reason === "done") this.flags.add(GATE_FLAG); else this.flags.delete(GATE_FLAG);
  }
  gateOpen(): boolean { return this.flags.has(GATE_FLAG); }
  onWorldState(s: WorldSnapshot): void { this.x = s.x; this.y = s.y; this.npcs = s.npcs; this.pois = s.pois; this.serverTimeMs = s.serverTimeMs; this.inflight = []; this.syncFlags(); this.status = positionText(this.x, this.y); this.onChange(); }
  onMoveOk(x: number, y: number): void { this.x = x; this.y = y; this.inflight.shift(); this.status = positionText(x, y); this.onChange(); }
  onMoveReject(reason: string, x: number, y: number): void { this.x = x; this.y = y; this.inflight = []; this.status = errorText(reason); this.onChange(); }   // snap back to the server's position
  onError(code: string, ref: string): void { if (["step", "npc", "poi"].includes(ref)) { this.inflight = []; this.status = errorText(code); this.onChange(); } }
  /** an encounter started on a step: the server moved the Tamer to (x, y) first */
  onEncounterAt(x?: number, y?: number): void { if (x !== undefined && y !== undefined) { this.x = x; this.y = y; } this.inflight = []; this.onChange(); }

  occupied(): { x: number; y: number }[] { return this.npcs.map((n) => ({ x: n.x, y: n.y })); }

  /** One step in `dir`. Returns "sent", or the reason it was not sent (predicted refusal or throttled). */
  step(dir: Dir): "sent" | "busy" | "locked" | "throttled" | "blocked" | "gated" | "occupied" | "out_of_bounds" {
    if (this.locked) return "locked";
    if (this.inflight.length >= MAX_IN_FLIGHT) return "busy";
    if (this.now() - this.lastSendMs < STEP_GAP_MS) return "throttled";
    const from = this.predicted(); const [dx, dy] = DIRS[dir]; const to = { x: from.x + dx, y: from.y + dy };
    const why = checkStep(this.region, from, to, this.flags, this.occupied());
    if (why !== null) { this.status = errorText(why); this.onChange(); return why === "not_adjacent" ? "blocked" : why; }   // a refusal the server would certainly give: not sent
    this.inflight.push(to); this.lastSendMs = this.now();
    this.sent.push({ type: "move_step", x: to.x, y: to.y }); this.rt.moveStep(to.x, to.y, "step");
    return "sent";
  }

  /** NPCs and POIs within interaction reach (Chebyshev <= 1). */
  nearby(): { npcs: WorldNpc[]; pois: WorldPoi[] } {
    const me = { x: this.x, y: this.y };
    return { npcs: this.npcs.filter((n) => withinReach(me, n)), pois: this.pois.filter((p) => withinReach(me, p)) };
  }
  interactNpc(id: string): boolean { if (this.locked) return false; this.sent.push({ type: "npc_interact", id }); this.rt.npcInteract(id, "npc"); return true; }
  interactPoi(id: string): boolean { if (this.locked) return false; this.sent.push({ type: "poi_interact", id }); this.rt.poiInteract(id, "poi"); return true; }
  /** the unavailable reason text for an NPC (cooldown carries the server's retry time) */
  npcWhy(n: WorldNpc): string { return n.available ? "" : errorText(n.reason ?? "npc_unavailable", { ...(n.retryAtMs !== undefined ? { retryAtMs: n.retryAtMs } : {}), nowMs: this.serverTimeMs }); }
  distanceTo(o: { x: number; y: number }): number { return chebyshev({ x: this.x, y: this.y }, o); }
}
