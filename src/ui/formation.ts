// Formation arrangement model (presentation only): which Beast stands in Front / Mid / Back and which wait in reserve. The SERVER validates and decides (duplicates,
// fainted Beasts, party size, locked formation, version conflicts); this class only edits a local copy until the player saves/confirms it.
export const POSITIONS = ["front", "mid", "back"] as const;
export type Pos = (typeof POSITIONS)[number];
export interface PartyBeast { id: string; speciesId: string; level: number; hp: number; maxHp?: number; ready?: boolean }
export class FormationModel {
  positions: Record<Pos, string | null>; reserve: string[]; highlighted = new Set<string>();
  constructor(public beasts: PartyBeast[], positions: Record<string, string | null>, reserve: string[], public version = 0) {
    this.positions = { front: positions["front"] ?? null, mid: positions["mid"] ?? null, back: positions["back"] ?? null }; this.reserve = [...reserve];
  }
  where(id: string): Pos | "reserve" | null { for (const p of POSITIONS) if (this.positions[p] === id) return p; return this.reserve.includes(id) ? "reserve" : null; }
  private remove(id: string): void { for (const p of POSITIONS) if (this.positions[p] === id) this.positions[p] = null; this.reserve = this.reserve.filter((r) => r !== id); }
  /** Puts `id` into a position (swapping with whoever is there) or into the reserve. */
  place(id: string, to: Pos | "reserve"): void {
    const from = this.where(id);
    if (to === "reserve") { this.remove(id); this.reserve.push(id); return; }
    const other = this.positions[to];
    this.remove(id); this.positions[to] = id;
    if (other && other !== id) { if (from && from !== "reserve") this.positions[from] = other; else if (this.reserve.length < 3) this.reserve.push(other); }
  }
  unplace(id: string): void { this.remove(id); }
  /** `{front,mid,back}` as the battle_confirm message wants it. */
  asCommand(): Record<Pos, string | null> { return { ...this.positions }; }
  unplaced(): PartyBeast[] { return this.beasts.filter((b) => this.where(b.id) === null); }
}
