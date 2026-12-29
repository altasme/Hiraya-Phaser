// Server battle view/events -> ART's presentation types (BattleView/BattleEvent in presentation.ts). PURE: no Phaser, no network.
// It copies what the server said; it never computes damage, targets, hit chance or capture odds. Rows, HP, AP, statuses, legal cards and the turn
// come from the snapshot; the animation script is derived from the server's event list.
import type { BattleEvent as SEvent, BattleView as SView, LegalAction, RowName } from "../net/protocol";
import type { BattleEvent as PEvent, BattleView as PView, CardView, Row, StatusId, UnitView } from "./presentation";
import type { GameData } from "../data/gamedata";
import { nameOf } from "../data/names";
import { BattleModel } from "./model";

const STATUS_IDS: ReadonlySet<string> = new Set(["status_guard", "status_empower", "status_poison", "status_burn", "status_slow", "status_stun"]);
export const asStatus = (s: string): StatusId | null => (STATUS_IDS.has(s) ? (s as StatusId) : null);
const MODS = (m: number): 125 | 100 | 80 => (m > 100 ? 125 : m < 100 ? 80 : 100);
export const FOREST_BACKGROUND = "bg_forest";          // the only approved battle backdrop (ART report limitation 2)

/** Units of the snapshot, in row order, as the presentation draws them. Fainted units are kept (shown knocked down) only while they still stand in a row. */
export function unitsOf(view: SView, d: GameData): UnitView[] {
  const st = view.state; const out: UnitView[] = [];
  for (const side of ["player", "enemy"] as const) {
    for (const row of ["front", "mid", "back"] as RowName[]) {
      const uid = st.rows[side][row]; if (!uid) continue; const u = st.units[uid]; if (!u) continue;
      out.push({ id: uid, side, row: row as Row, species: u.speciesId, name: nameOf(u.speciesId), level: u.level, element: u.element, hp: u.hp, hpMax: u.maxHp,
        statuses: Object.entries(u.statuses).flatMap(([k, v]) => { const s = asStatus(k); return s ? [{ id: s, turns: v.remaining }] : []; }), defend: u.defending, down: u.fainted });
    }
  }
  void d; return out;
}

/** Cards the unit whose turn it is can use: exactly the server's legal list. A card the server did not list is shown dimmed (not playable), never hidden or invented. */
const cap = (s: string): string => s.replace(/^./, (x) => x.toUpperCase());
import { CARD_ART } from "./card_art";
export function handOf(view: SView, d: GameData): CardView[] {
  const st = view.state; const cur = st.current ? st.units[st.current] : undefined; if (!cur || cur.side !== "player") return [];
  const legal = new Map<string, LegalAction>(); for (const a of view.legal) if (a.type === "card") legal.set(a.cardId, a);
  const rules = view.cardRules, usedNow = cur.usedList ?? [];
  return cur.cards.map((id) => { const c = d.cards[id]; const cost = rules?.[id]?.cost ?? c?.cost ?? 0; return { id, name: nameOf(id), element: c?.element ?? "none", category: c?.category ?? "elemental", cost, type: cap(c?.type ?? c?.category ?? "elemental"), cd: cur.cooldowns?.[id] ?? 0, desc: c?.description ?? "", words: c?.effect_words ?? [], cooldown: rules?.[id]?.cooldown ?? c?.cooldown ?? 0, used: usedNow.includes(id), species: cur.speciesId, ...(CARD_ART.has(id) ? { art: id } : {}), short: !!view.state.rules && !legal.has(id) && !usedNow.includes(id) && (cur.cooldowns?.[id] ?? 0) <= 0 && cur.ap < cost, elementLabel: cap(String(c?.element ?? "none").replace(/^elem_/, "")), playable: legal.has(id) }; });
}

export function toPresentationView(view: SView, d: GameData): PView {
  const st = view.state; const cur = st.current ? st.units[st.current] : undefined; const mine = cur && cur.side === "player" ? cur : undefined;
  return { ...(view.state.rules ? { combo: true } : {}), units: unitsOf(view, d), hand: handOf(view, d), ap: mine?.ap ?? 0, apMax: mine?.maxAp ?? 0, turn: st.round, background: FOREST_BACKGROUND,
    ...(st.current ? { current: st.current } : {}), order: [...st.order], ...(st.kind === "npc" ? {} : { capsules: st.capsules }) };   // QA: NPC battles never allow capture, so no "Capsules 0" counter there
}

/** The animation script for one batch of server events. `before` is the model BEFORE the batch (used only for names in log lines). */
export function toPresentationEvents(events: SEvent[], view: SView, before: BattleModel, d: GameData): PEvent[] {
  const out: PEvent[] = []; const m = new BattleModel(); m.load(view); Object.assign(m.units, before.units);
  const unit = (uid: string) => view.state.units[uid];
  for (let i = 0; i < events.length; i++) {
    const e = events[i]!;
    switch (e.type) {
      case "card_used": {
        const c = d.cards[e.cardId]; const actor = unit(e.uid); if (!actor) break;
        const targets: string[] = [];
        for (let j = i + 1; j < events.length; j++) { const n = events[j]!; if (n.type === "damage" || n.type === "heal" || n.type === "status_applied") { if (!targets.includes(n.uid)) targets.push(n.uid); } else if (n.type !== "faint" && n.type !== "defend") break; }
        out.push({ t: "card", actor: e.uid, card: e.cardId, targets, element: c?.element ?? "none", category: c?.category ?? "standard" });
        break;
      }
      case "damage": out.push({ t: "damage", target: e.uid, amount: e.amount, mod: MODS(e.elementMod), guarded: e.guarded, hp: e.hp }); break;
      case "dot": out.push({ t: "damage", target: e.uid, amount: e.damage, mod: 100, hp: e.hp }); out.push({ t: "log", text: m.describe(e) }); break;
      case "heal": if (e.amount <= 0) break; out.push({ t: "heal", target: e.uid, amount: e.amount, hp: e.hp }); break;
      case "status_applied": { const s = asStatus(e.status); if (s) out.push({ t: "status", target: e.uid, status: s, applied: true }); break; }
      case "status_expired": { const s = asStatus(e.status); if (s) out.push({ t: "status", target: e.uid, status: s, applied: false }); break; }
      case "defend": out.push({ t: "defend", actor: e.uid }); break;
      case "faint": out.push({ t: "down", target: e.uid }); break;
      case "capture_attempt": out.push({ t: "capture", target: e.target, shakes: e.success ? 3 : e.roll % 3, success: e.success }); out.push({ t: "log", text: `Capsule: ${e.chance}% chance` }); break;
      case "turn_skipped": case "switch": case "reposition": case "replacement": case "flee_attempt": { const text = m.describe(e); if (text) out.push({ t: "log", text }); break; }
      case "round_start": out.push({ t: "log", text: `Round ${e.round}` }); break;
      case "battle_end": out.push({ t: "end", result: e.result.outcome }); break;
      default: break;
    }
  }
  return out;
}

/** Everything the screen draws that the server decides, flattened for comparison (used by tests and the browser hook). */
export interface Drawn { units: Array<{ id: string; side: string; row: string; species: string; level: number; hp: number; hpMax: number; down: boolean; statuses: string[]; defend: boolean }>; hand: Array<{ id: string; playable: boolean }>; ap: number; apMax: number; round: number; capsules: number }
export function drawnFromPresentation(v: PView): Drawn {
  return { units: v.units.map((u) => ({ id: u.id, side: u.side, row: u.row, species: u.species, level: u.level, hp: u.hp, hpMax: u.hpMax, down: !!u.down, statuses: u.statuses.map((s) => s.id).sort(), defend: !!u.defend })).sort((a, b) => a.id.localeCompare(b.id)),
    hand: v.hand.map((c) => ({ id: c.id, playable: c.playable })), ap: v.ap, apMax: v.apMax, round: v.turn, capsules: v.capsules ?? 0 };
}
