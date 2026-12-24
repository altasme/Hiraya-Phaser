// Player-facing text for server reason codes: DES's approved wording, verbatim (documentation/design/vs1_first_session.md section 5, R-ENG-014/016, D-DES-045).
// Codes without approved text fall back to a neutral line and are never shown raw. Copied from the Godot client's table so both clients say the same thing.
import { nameOf } from "./names.ts";
export const ERROR_TEXT: Record<string, string> = {
  "formation_locked": "Positions can't be changed once the battle has started.",
  "beast_not_ready": "{A} can't be placed: it is fainted or resting.",
  "duplicate_beast": "A Beast can hold only one position.",
  "unknown_beast": "That Beast can't be used right now.",
  "no_active_beast": "Place at least one Beast in a position.",
  "reserve_too_large": "Your reserve holds up to 3 Beasts.",
  "party_too_large": "A party holds up to 6 Beasts.",
  "invalid_formation": "That formation can't be used. Check the positions.",
  "version_conflict": "Your formation was changed somewhere else. It has been reloaded.",
  "encounter_expired": "This encounter has ended.",
  "not_found": "That encounter isn't available any more.",
  "network": "Can't reach the server. Try again.",
  "blocked": "You can't go that way.",
  "occupied": "Someone is standing there.",
  "out_of_bounds": "That is the edge of the map.",
  "gated": "This way is closed for now.",
  "locked": "This Tamer isn't ready to battle you yet.",
  "done": "You have already beaten this Tamer.",
  "in_battle": "Finish your current battle first.",
  "too_far": "Move closer first.",
  "no_tamer": "Create your Tamer first.",
  "no_beasts": "You need a healthy, tamed Beast first.",
  "npc_unavailable": "This Tamer can't battle right now.",
  "poi_unavailable": "There is nothing to find here right now.",
  "unknown_npc": "That Tamer isn't here.",
  "unknown_poi": "There is nothing here.",
  "unknown_region": "This area isn't available. Try again later.",
  "battle_in_progress": "Finish your current battle or encounter first.",
  "battle_not_started": "Confirm your formation to start the battle.",
  "battle_over": "This battle has ended.",
  "not_your_turn": "It's not your turn.",
  "invalid_battle": "This battle can't be started. Try again.",
  "not_supported": "That isn't available in this test build.",
  "unknown_position": "That position can't be used."
};
export const FALLBACK_TEXT = "That did not work. Try again.";
export function remainingText(retryAtMs: number, nowMs: number): string {
  const m = Math.max(1, Math.ceil((retryAtMs - nowMs) / 60000)), h = Math.floor(m / 60), r = m % 60;
  return h > 0 && r > 0 ? `${h} h ${r} min` : h > 0 ? `${h} h` : `${r} min`;
}
export function errorText(code: string, o: { species?: string; kind?: string; retryAtMs?: number; nowMs?: number } = {}): string {
  if (code === "") return "";
  if (code === "cooldown") return o.retryAtMs != null && o.nowMs != null ? `This Tamer will battle you again in ${remainingText(o.retryAtMs, o.nowMs)}.` : "This Tamer will battle you again later.";
  if (code === "beast_not_ready" && !o.species) return "That Beast can't be placed: it is fainted or resting.";
  if (code === "encounter_expired" && o.kind === "wild") return "The Beast has moved on.";
  const t = ERROR_TEXT[code]; if (t === undefined) return FALLBACK_TEXT;
  return t.includes("{A}") ? (o.species ? t.replace("{A}", nameOf(o.species)) : FALLBACK_TEXT) : t;
}
