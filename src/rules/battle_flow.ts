// Pre-battle confirmation and battle flow logic (no rendering): what the screens ask the server and how they react. Presentation only.
import type { RealtimeClient } from "../net/realtime.ts";
import type { BattleEvent, BattleView, EncounterStart } from "../net/protocol.ts";
import { BattleModel } from "./battle_model";

export type FlowPhase = "idle" | "pending" | "setup" | "active" | "ended";
export interface FlowHooks { onSetup(view: BattleView, source: EncounterStart["source"] | "resume"): void; onActive(view: BattleView): void; onEvents(events: BattleEvent[], view: BattleView): void; onEnded(view: BattleView): void; onLeft(persisted: boolean): void; onError(code: string): void }

/** Drives the encounter from the server's messages. It sends only open / confirm / cancel / commands and keeps the display model in step. */
export class BattleFlow {
  phase: FlowPhase = "idle"; model = new BattleModel(); battleId = ""; source: EncounterStart["source"] | "resume" = "resume"; lastKind = "";
  private offs: Array<() => void> = [];
  constructor(private rt: RealtimeClient, private hooks: FlowHooks) {
    const on = rt.on.bind(rt);
    this.offs.push(
      on("encounterStarted", (m) => { this.begin(m.view, m.source); }),
      on("battleOpened", (v) => { this.phase = "setup"; this.battleId = v.id; this.hooks.onSetup(v, this.source); }),
      on("battleState", (v) => { if (v.status === "active") { this.begin(v, "resume"); this.activate(v); } else if (v.status === "setup") this.begin(v, "resume"); }),
      on("battleEvents", (id, ev, v) => { if (id !== this.battleId && this.battleId !== "") return; this.battleId = id; if (this.phase !== "active" && v.status === "active") this.activate(v); this.hooks.onEvents(ev, v); if (v.status === "ended") { this.phase = "ended"; this.hooks.onEnded(v); } }),
      on("battleCancelled", (_id, persisted) => { this.phase = "idle"; this.battleId = ""; this.hooks.onLeft(persisted); }),
      on("serverError", (code) => { if (this.phase !== "idle") this.hooks.onError(code); }),
    );
  }
  dispose(): void { for (const o of this.offs) o(); this.offs = []; }
  private begin(v: BattleView, src: EncounterStart["source"] | "resume"): void { this.battleId = v.id; this.source = src; this.lastKind = v.kind; if (v.status === "setup") { this.phase = "pending"; this.hooks.onSetup(v, src); } }
  private activate(v: BattleView): void { this.phase = "active"; this.model.load(v); this.hooks.onActive(v); }
  /** shows the confirmation for a Pending encounter (same encounter every time) */
  open(): void { this.rt.openBattle(this.battleId, "open"); }
  confirm(formation?: Parameters<RealtimeClient["confirmBattle"]>[1]): void { this.rt.confirmBattle(this.battleId, formation, "confirm"); }
  cancel(): void { this.rt.cancelBattle(this.battleId, "cancel"); }
}
