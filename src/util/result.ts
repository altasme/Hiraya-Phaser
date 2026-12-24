// The post-battle lines (DES prototype_strings_v1 ui.result.*, PROPOSED). Shows only what the server decided (result + GET /beasts before/after). Never computes EXP, levels or rewards.
import { nameOf } from "./names.ts";
export const T_FLED = "You got away safely. No EXP earned.", T_DRAW = "The fight was a stalemate. %s slipped away.", T_LOSS = "All your Beasts have fainted.", T_LOSS_HINT = "Visit the Tamer Center to recover them. It is free.", T_GATE = "The Cave Gate is open.", WARDEN = "npc_ph_04";
export const ROUND30_HINT = "This fight is dragging on. You can flee, or switch your Beasts.";
interface B { id: string; speciesId: string; level: number; unlockedCards: string[] }
export interface BattleResult { outcome: string; rewards?: { expEach: number; recipients: string[] } | null; captured?: { speciesId: string; level: number } | null }
export function resultLines(result: BattleResult, kind: string, npcId: string, before: B[], after: B[], foeName = ""): string[] {
  const out: string[] = [], byId = new Map(after.map((b) => [b.id, b])), npc = npcId ? nameOf(npcId) : "the Tamer";
  switch (result.outcome) {
    case "victory": {
      let first = kind !== "npc"; if (kind === "npc") out.push(`You defeated ${npc}!`);
      const rec = result.rewards?.recipients ?? [];
      if (rec.length) for (const uid of rec) { const b = byId.get(uid); out.push(`${first ? "Victory! " : ""}${b ? nameOf(b.speciesId) : "Your Beast"} gained ${result.rewards!.expEach} EXP.`); first = false; }
      else if (first) out.push("Victory!");
      if (kind === "npc" && npcId === WARDEN) out.push(T_GATE); break;
    }
    case "captured": { const c = result.captured ? nameOf(result.captured.speciesId) : "the Beast"; out.push(`Captured ${c}!`, `${c} must be tamed before it can join a battle.`); break; }
    case "fled": out.push(T_FLED); break;
    case "draw": out.push(T_DRAW.replace("%s", foeName || "The wild Beast")); break;
    case "defeat": out.push(kind === "npc" ? `${npc} wins this time. Train and try again.` : T_LOSS, T_LOSS_HINT); break;
  }
  const prev = new Map(before.map((b) => [b.id, b]));
  for (const b of after) { const p = prev.get(b.id); if (!p) continue; if (b.level > p.level) out.push(`${nameOf(b.speciesId)} reached Level ${b.level}.`); for (const c of b.unlockedCards) if (!p.unlockedCards.includes(c)) out.push(`${nameOf(b.speciesId)} learned ${nameOf(c)}.`); }
  return out;
}
export const endText = (r: { outcome: string }): string => ({ victory: "Victory!", defeat: "Defeat...", fled: "You fled.", draw: "Stalemate.", captured: "Captured!" } as Record<string, string>)[r.outcome] ?? "Battle over";
