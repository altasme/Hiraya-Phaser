// World session logic without Phaser: holds ONLY what the server last said (position, NPCs, POIs), and turns input into the next request.
// Parity with world_scene.gd: one request per STEP_GAP_MS, the next only after the server answered the last; nothing is shown as moved before move_ok.
import { chebyshev, checkStep, DIRS, type Dir, type RegionDef, withinReach } from "./region";
import type { RealtimeClient } from "../net/realtime";
import type { WorldNpc, WorldPoi, WorldSnapshot } from "../net/protocol";
import { errorText } from "./reasons";
import { positionText } from './debug';

export const STEP_GAP_MS = 260;            // >= 1000 / max_steps_per_second (4) plus margin, so a held key is never refused as too_fast
export const GATE_FLAG = "flag_ph_warden_defeated";

export interface WorldView { x: number; y: number; npcs: WorldNpc[]; pois: WorldPoi[]; serverTimeMs: number; status: string; stepping: boolean }

export class WorldController {
  x = 0; y = 0; npcs: WorldNpc[] = []; pois: WorldPoi[] = []; serverTimeMs = 0; status = ""; stepping = false;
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
  onWorldState(s: WorldSnapshot): void { this.x = s.x; this.y = s.y; this.npcs = s.npcs; this.pois = s.pois; this.serverTimeMs = s.serverTimeMs; this.stepping = false; this.syncFlags(); this.status = positionText(this.x, this.y); this.onChange(); }
  onMoveOk(x: number, y: number): void { this.x = x; this.y = y; this.stepping = false; this.status = positionText(x, y); this.onChange(); }
  onMoveReject(reason: string, x: number, y: number): void { this.x = x; this.y = y; this.stepping = false; this.status = errorText(reason); this.onChange(); }   // snap back to the server's position
  onError(code: string, ref: string): void { if (["step", "npc", "poi"].includes(ref)) { this.stepping = false; this.status = errorText(code); this.onChange(); } }
  /** an encounter started on a step: the server moved the Tamer to (x, y) first */
  onEncounterAt(x?: number, y?: number): void { if (x !== undefined && y !== undefined) { this.x = x; this.y = y; } this.stepping = false; this.onChange(); }

  occupied(): { x: number; y: number }[] { return this.npcs.map((n) => ({ x: n.x, y: n.y })); }

  /** One step in `dir`. Returns "sent", or the reason it was not sent (predicted refusal or throttled). */
  step(dir: Dir): "sent" | "busy" | "locked" | "throttled" | "blocked" | "gated" | "occupied" | "out_of_bounds" {
    if (this.stepping) return "busy";
    if (this.locked) return "locked";
    if (this.now() - this.lastSendMs < STEP_GAP_MS) return "throttled";
    const [dx, dy] = DIRS[dir]; const to = { x: this.x + dx, y: this.y + dy };
    const why = checkStep(this.region, { x: this.x, y: this.y }, to, this.flags, this.occupied());
    if (why !== null) { this.status = errorText(why); this.onChange(); return why === "not_adjacent" ? "blocked" : why; }   // a refusal the server would certainly give: not sent
    this.stepping = true; this.lastSendMs = this.now();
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
