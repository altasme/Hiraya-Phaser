// Combo planning for the P1 combo battles (Director: "Select 1 > Select 2 > Point at enemy targetable (if any) > confirm attack"). Pure and unit-tested; it decides NOTHING about rules:
// it only keeps a local queue of cards the server listed as legal, checks that the queue still fits the AP and the target choices, and says what the player still has to pick.
// The server runs every card (one command each) and stays the authority; the queue is only what the player intends to send.
export type Side = 'player' | 'enemy';
/** A card the server lists as legal right now: its AP cost (from the battle's card rules) and the targets it offers ('auto' = no pick needed). */
export interface CardOpt { id: string; cost: number; targets: string[] | 'auto' }
export interface Needs { enemy: string[] | null; ally: string[] | null; ok: boolean }

/** The side a targeted card aims at: the side of its candidates (cards are single-sided: foes or allies). */
export const sideOfCard = (c: CardOpt, sideOf: (uid: string) => Side | undefined): Side | null => (c.targets === 'auto' || c.targets.length === 0 ? null : sideOf(c.targets[0]!) ?? null);

/** What the queue needs picked: for each side, the candidates every queued card of that side can hit (the intersection); ok = no side's list is empty. */
export function needs(queue: CardOpt[], sideOf: (uid: string) => Side | undefined): Needs {
  const out: Needs = { enemy: null, ally: null, ok: true };
  for (const c of queue) {
    const s = sideOfCard(c, sideOf); if (!s || c.targets === 'auto') continue;
    const key = s === 'enemy' ? 'enemy' : 'ally', cur = out[key], list = c.targets as string[];
    out[key] = cur ? cur.filter((t) => list.includes(t)) : [...list];
    if (out[key]!.length === 0) out.ok = false;
  }
  return out;
}
export const queueCost = (queue: CardOpt[]): number => queue.reduce((s, c) => s + c.cost, 0);
/** May this card join the queue? It must not be queued already, fit the remaining AP, and leave every side with at least one common target. */
export function canAdd(queue: CardOpt[], card: CardOpt, ap: number, sideOf: (uid: string) => Side | undefined): boolean {
  if (queue.some((q) => q.id === card.id)) return false;
  if (queueCost(queue) + card.cost > ap) return false;
  return needs([...queue, card], sideOf).ok;
}
/** The target to send for a card at run time: the player's pick for that side when the server still offers it, else the first still-valid candidate of that side (a fainted foe: the next valid one). */
export function resolveTarget(card: CardOpt, picks: { enemy: string | null; ally: string | null }, sideOf: (uid: string) => Side | undefined): string | 'auto' | null {
  if (card.targets === 'auto') return 'auto';
  const s = sideOfCard(card, sideOf); if (!s) return card.targets[0] ?? null;
  const pick = s === 'enemy' ? picks.enemy : picks.ally;
  if (pick && card.targets.includes(pick)) return pick;
  return card.targets.find((t) => sideOf(t) === s) ?? card.targets[0] ?? null;
}
/** Does the queue still need a target pick the player has not made? (Confirm stays disabled until it is made.) */
export function missingPick(n: Needs, picks: { enemy: string | null; ally: string | null }): 'enemy' | 'ally' | null {
  if (n.enemy && n.enemy.length > 0 && !(picks.enemy && n.enemy.includes(picks.enemy))) return n.enemy.length === 1 ? null : 'enemy';
  if (n.ally && n.ally.length > 0 && !(picks.ally && n.ally.includes(picks.ally))) return n.ally.length === 1 ? null : 'ally';
  return null;
}
