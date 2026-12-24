// Adapter: DES battle display model (server snapshot + server events) -> ART battle view-model and presentation events. PURE (no Phaser, no network): it only reshapes what the
// server already decided, so it is unit-tested (tests/unit/adapter.test.ts). Nothing here computes damage, order, capture odds or results.
import type { BattleEvent as ServerEvent, LegalAction, RowName } from "../../net/protocol.ts";
import type { BattleModel } from "../../rules/battle_model.ts";
import type { GameData } from "../../rules/gamedata.ts";
import { nameOf } from "../../rules/names.ts";
import { ROWS } from "../../net/protocol.ts";
import { STATUS_STYLE, type BattleEvent as StageEvent, type BattleView as StageView, type CardView, type Row, type StatusId, type UnitView } from "./view.ts";

export const BASIC_ATTACK_ID = "basic_attack";   // the server's basic_attack action has no card id; the stage shows it as a card
const knownStatus = (s: string): s is StatusId => s in STATUS_STYLE;

function rowOf(m: BattleModel, uid: string): Row | null {
  for (const side of ["player", "enemy"] as const) for (const r of ROWS) if (m.rows[side][r] === uid) return r as Row;
  return null;
}

/** The units on the field, the current player Beast's hand (its equipped cards; playable = the server listed it as legal) and its AP. */
export function toStageView(m: BattleModel, d: GameData): StageView {
  const units: UnitView[] = [];
  for (const [uid, u] of Object.entries(m.units)) {
    const row = rowOf(m, uid); if (!row) continue;           // reserve, fainted or replaced: not on the field
    units.push({ id: uid, side: u.side, row, species: u.species, name: nameOf(u.species), level: u.level, element: u.element, hp: u.hp, hpMax: u.maxHp,
      statuses: u.statuses.filter(knownStatus).map((id) => ({ id, turns: u.statusTurns[id] ?? 0 })), defend: u.defending, down: u.fainted });
  }
  const cur = m.units[m.current]; const mine = cur && cur.side === "player" ? cur : null;
  const legalCards = new Set(m.legal.filter((a): a is Extract<LegalAction, { type: "card" }> => a.type === "card").map((a) => a.cardId));
  const hand: CardView[] = [];
  if (mine) {
    for (const id of mine.cards) { const c = d.cards[id]; hand.push({ id, name: nameOf(id), element: c?.element ?? "none", category: c?.category ?? "elemental", cost: c?.cost ?? 0, power: c?.power ?? 0, desc: c?.description ?? "", playable: legalCards.has(id) }); }
    if (m.legal.some((a) => a.type === "basic_attack")) { const c = d.cards["card_basic_attack"]; hand.push({ id: BASIC_ATTACK_ID, name: "Basic Attack", element: "none", category: "standard", cost: 0, power: c?.power ?? 0, desc: c?.description ?? "A plain strike.", playable: true }); }
  }
  const apUnit = mine ?? Object.values(m.units).find((u) => u.side === "player" && !u.fainted);
  return { units, hand, ap: apUnit?.ap ?? 0, apMax: apUnit?.maxAp ?? 0, turn: m.round, background: "bg_forest" };
}

const mod = (v: number): 125 | 100 | 80 => (v > 100 ? 125 : v < 100 ? 80 : 100);
/** Presentation events for one server batch. `m` is the model BEFORE the batch is applied (it supplies sides, elements and names). Targets of a card are the units its effects hit (look-ahead). */
export function toStageEvents(events: ServerEvent[], m: BattleModel, d: GameData): StageEvent[] {
  const out: StageEvent[] = [];
  const side = (uid: string) => m.units[uid]?.side;
  events.forEach((e, i) => {
    switch (e.type) {
      case "round_start": out.push({ t: "banner", text: `Round ${e.round}` }); break;
      case "card_used": {
        const c = d.cards[e.cardId]; const targets: string[] = [];
        for (const n of events.slice(i + 1)) { if (n.type === "card_used" || n.type === "turn_start" || n.type === "round_start") break; if ((n.type === "damage" && n.source === e.uid) || ((n.type === "heal" || n.type === "status_applied") && !targets.includes(n.uid))) { const id = n.type === "damage" ? n.uid : n.uid; if (!targets.includes(id)) targets.push(id); } }
        out.push({ t: "card", actor: e.uid, card: e.cardId, targets, element: c?.element ?? m.units[e.uid]?.element ?? "none", category: c?.category ?? "elemental" }); break;
      }
      case "damage": out.push({ t: "damage", target: e.uid, amount: e.amount, mod: mod(e.elementMod), guarded: e.guarded }); break;
      case "dot": out.push({ t: "damage", target: e.uid, amount: e.damage, mod: 100 }); break;
      case "heal": out.push({ t: "heal", target: e.uid, amount: e.amount }); break;
      case "status_applied": if (knownStatus(e.status)) out.push({ t: "status", target: e.uid, status: e.status, applied: true }); break;
      case "status_expired": if (knownStatus(e.status)) out.push({ t: "status", target: e.uid, status: e.status, applied: false }); break;
      case "defend": out.push({ t: "defend", actor: e.uid }); break;
      case "faint": out.push({ t: "down", target: e.uid }); break;
      case "capture_attempt": out.push({ t: "capture", target: e.target, shakes: e.success ? 3 : 1 + (e.roll % 2), success: e.success }); break;   // shake count is presentation only
      case "flee_attempt": out.push({ t: "banner", text: e.success ? "You got away" : "You could not get away" }); break;
      case "turn_skipped": out.push({ t: "banner", text: m.describe(e) }); break;
      case "battle_end": if (e.result.outcome === "victory" || e.result.outcome === "defeat" || e.result.outcome === "captured") out.push({ t: "end", result: e.result.outcome }); break;
      default: break;   // turn_start, ap_regen, replacement, switch, reposition: the snapshot that follows the batch shows them
    }
  });
  void side;
  return out;
}
export type { RowName };
