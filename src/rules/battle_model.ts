// Presentation model of a battle (parity with battle_event_player.gd). It NEVER decides anything: load(view) copies the server snapshot,
// apply(event) moves the display forward one event, sync(view) snaps back to the snapshot (the server is always right).
import type { BattleEvent, BattleResult, BattleView, LegalAction, RowName, Side } from "../net/protocol.ts";
import { ROWS } from "../net/protocol.ts";
import { nameOf, prettyId } from "./names";

export interface DUnit { side: Side; species: string; element: string; level: number; hp: number; maxHp: number; ap: number; maxAp: number; statuses: string[]; statusTurns: Record<string, number>; fainted: boolean; defending: boolean; cards: string[] }
export type DRows = Record<Side, Record<RowName, string>>;

export class BattleModel {
  units: Record<string, DUnit> = {};
  rows: DRows = { player: { front: "", mid: "", back: "" }, enemy: { front: "", mid: "", back: "" } };
  current = ""; round = 0; order: string[] = []; result: BattleResult | null = null; seq = 0; capsules = 0; kind = ""; battleId = ""; status: BattleView["status"] = "active";
  legal: LegalAction[] = [];

  load(view: BattleView): void {
    const st = view.state; this.units = {}; this.battleId = view.id; this.kind = st.kind; this.status = view.status; this.legal = view.legal;
    for (const [uid, u] of Object.entries(st.units)) {
      this.units[uid] = { side: u.side, species: u.speciesId, element: u.element, level: u.level, hp: u.hp, maxHp: u.maxHp, ap: u.ap, maxAp: u.maxAp,
        statuses: Object.keys(u.statuses), statusTurns: Object.fromEntries(Object.entries(u.statuses).map(([k, v]) => [k, v.remaining])), fainted: u.fainted, defending: u.defending, cards: [...u.cards] };
    }
    for (const side of ["player", "enemy"] as const) for (const r of ROWS) this.rows[side][r] = st.rows[side][r] ?? "";
    this.current = st.current ?? ""; this.round = st.round; this.order = [...st.order]; this.result = st.result ?? view.result; this.seq = st.seq; this.capsules = st.capsules ?? 0;
  }
  sync(view: BattleView): void { this.load(view); }
  unitName(uid: string): string { const u = this.units[uid]; return u ? `${nameOf(u.species)} (${u.side === "player" ? "yours" : "foe"})` : uid; }

  apply(e: BattleEvent): void {
    const U = (uid: string): DUnit => { const u = this.units[uid]; if (!u) throw new Error("event for unknown unit " + uid); return u; };
    switch (e.type) {
      case "round_start": this.round = e.round; this.order = [...e.order]; break;
      case "replacement": this.rows[e.side][e.row] = e.uid; break;
      case "turn_start": this.current = e.uid; if (this.units[e.uid]) this.units[e.uid]!.defending = false; break;
      case "ap_regen": U(e.uid).ap = e.ap; break;
      case "dot": case "damage": case "heal": U(e.uid).hp = e.hp; break;
      case "card_used": { const u = U(e.uid); u.ap = Math.max(0, u.ap - e.cost); break; }
      case "status_applied": { const u = U(e.uid); if (!u.statuses.includes(e.status)) u.statuses.push(e.status); u.statusTurns[e.status] = e.remaining; break; }
      case "status_expired": { const u = U(e.uid); u.statuses = u.statuses.filter((s) => s !== e.status); delete u.statusTurns[e.status]; break; }
      case "defend": U(e.uid).defending = true; break;
      case "switch": this.rows[U(e.out).side][e.row] = e.in; break;
      case "reposition": { const side = U(e.uid).side; this.rows[side][e.to] = e.uid; this.rows[side][e.from] = e.swappedWith ?? ""; break; }
      case "faint": { const u = U(e.uid); u.hp = 0; u.fainted = true; u.statuses = []; u.statusTurns = {}; for (const s of ["player", "enemy"] as const) for (const r of ROWS) if (this.rows[s][r] === e.uid) this.rows[s][r] = ""; break; }
      case "capture_attempt": this.capsules = Math.max(0, this.capsules - 1); break;
      case "battle_end": this.result = e.result; this.current = ""; break;
      default: break;
    }
  }

  /** A short log line for an event ("" for events with nothing to say). Text parity with BattleEventPlayer.describe. */
  describe(e: BattleEvent): string {
    const n = (uid: string) => this.unitName(uid);
    switch (e.type) {
      case "round_start": return `Round ${e.round}`;
      case "replacement": return `${n(e.uid)} steps in`;
      case "dot": return `${n(e.uid)} takes ${e.damage} from ${nameOf(e.status) === e.status ? prettyId(e.status) : nameOf(e.status)}`;
      case "turn_skipped": return `${n(e.uid)} is ${prettyId(e.status).toLowerCase()}: turn skipped`;
      case "card_used": return `${n(e.uid)} uses ${nameOf(e.cardId)}`;
      case "damage": return `${n(e.uid)} takes ${e.amount} damage`;
      case "heal": return `${n(e.uid)} recovers ${e.amount}`;
      case "status_applied": return `${n(e.uid)} gets ${prettyId(e.status)}`;
      case "status_expired": return `${prettyId(e.status)} wears off on ${n(e.uid)}`;
      case "defend": return `${n(e.uid)} defends until its next turn`;
      case "switch": return `${n(e.out)} is swapped for ${n(e.in)}`;
      case "reposition": return `${n(e.uid)} moves to the ${e.to} row`;
      case "faint": return `${n(e.uid)} faints`;
      case "capture_attempt": return `Capsule used: ${e.success ? "captured!" : "it broke free!"}`;
      case "flee_attempt": return e.success ? "You got away" : "You could not get away";
      case "battle_end": return endText(e.result);
      default: return "";
    }
  }
  /** Does the display match the snapshot on everything the server decides? */
  matches(view: BattleView): boolean {
    const o = new BattleModel(); o.load(view);
    for (const [uid, a] of Object.entries(this.units)) { const b = o.units[uid]; if (!b || a.hp !== b.hp || a.fainted !== b.fainted || a.ap !== b.ap) return false; }
    return JSON.stringify(this.rows) === JSON.stringify(o.rows) && this.current === o.current && this.round === o.round;
  }
}

export function endText(r: BattleResult): string {
  switch (r.outcome) { case "victory": return "Victory!"; case "defeat": return "Defeat..."; case "fled": return "You fled."; case "captured": return "Captured!"; case "draw": return "Stalemate."; }
  return "Battle over";
}
/** Element strength label shown on a damage line (the server's elementMod in percent: 125 strong, 80 resisted). */
export function effectiveness(mod: number): "strong" | "resisted" | "neutral" { return mod > 100 ? "strong" : mod < 100 ? "resisted" : "neutral"; }

/** The legal actions of the unit whose turn it is, grouped for the action bar. The server's list is the only truth: an action not listed is never offered. */
export function actionGroups(legal: LegalAction[]): { cards: Extract<LegalAction, { type: "card" }>[]; basic: Extract<LegalAction, { type: "basic_attack" }> | null; defend: boolean; flee: boolean; capsule: Extract<LegalAction, { type: "capsule" }> | null; switchTo: string[]; reposition: RowName[] } {
  const g = { cards: [] as Extract<LegalAction, { type: "card" }>[], basic: null as Extract<LegalAction, { type: "basic_attack" }> | null, defend: false, flee: false, capsule: null as Extract<LegalAction, { type: "capsule" }> | null, switchTo: [] as string[], reposition: [] as RowName[] };
  for (const a of legal) {
    if (a.type === "card") g.cards.push(a); else if (a.type === "basic_attack") g.basic = a; else if (a.type === "defend") g.defend = true; else if (a.type === "flee") g.flee = true;
    else if (a.type === "capsule") g.capsule = a; else if (a.type === "switch") g.switchTo = a.reserve; else if (a.type === "reposition") g.reposition = a.toRows;
  }
  return g;
}
export const isPlayerTurn = (m: BattleModel): boolean => m.status === "active" && m.current !== "" && m.units[m.current]?.side === "player" && m.legal.length > 0;
