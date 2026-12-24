// The one-line objective strip (ui.objective.*, PROPOSED text, PT-01): derived ONLY from what the server reports (Beasts, NPC and discovery-point
// availability). It keeps no progress of its own. Order = the first line whose trigger holds.
import type { Beast, WorldNpc, WorldPoi } from "../net/protocol";
export interface ObjectiveInput { beasts: Beast[]; npcs: WorldNpc[]; pois: WorldPoi[]; wildWins?: number; guidedWon?: boolean; riverReached?: boolean }
const done = (list: Array<{ id: string; available: boolean; reason?: string }>, id: string) => { const o = list.find((x) => x.id === id); return !!o && !o.available && o.reason === "done"; };
/** Wild-win progress is not reported by the server, so it is inferred from what the server DOES report: Beast EXP/levels (a win happened), a captured Beast, and finished Tamers/points. */
export function inferProgress(beasts: Beast[], npcs: WorldNpc[], pois: WorldPoi[]): { wildWins: number; guidedWon: boolean } {
  const anyDone = [...npcs, ...pois].some((x) => !x.available && x.reason === "done");
  const grew = beasts.some((b) => b.exp > 0 || b.level > 1); const captured = beasts.some((b) => b.obtainedVia === "capture" || b.state === "captured");
  return { wildWins: anyDone || captured ? 3 : grew ? 1 : 0, guidedWon: anyDone || captured || grew };
}
export function objectiveKey(i: ObjectiveInput): string {
  // The last two milestones override the early chain (a finished Warden means the early steps are behind the player whatever the Beast list says).
  if (done(i.pois, "poi_ph_02")) return "ui.objective.done";
  if (done(i.npcs, "npc_ph_04")) return "ui.objective.gate_open";
  const wins = i.wildWins ?? 0;
  if (!i.guidedWon && wins === 0) return "ui.objective.start";
  const ready = i.beasts.filter((b) => b.ready).length;
  const captured = i.beasts.some((b) => b.obtainedVia === "capture" || b.state === "captured");
  if (wins < 3) return "ui.objective.win_battles";
  if (!captured) return "ui.objective.capture";
  if (ready < 3) return "ui.objective.party";
  if (!done(i.npcs, "npc_ph_01")) return "ui.objective.scout";
  if (!i.riverReached) return "ui.objective.river";
  if (!done(i.pois, "poi_ph_01")) return "ui.objective.eel_pool";
  if (!done(i.npcs, "npc_ph_04")) return "ui.objective.warden";
  if (!done(i.pois, "poi_ph_02")) return "ui.objective.gate_open";
  return "ui.objective.done";
}
