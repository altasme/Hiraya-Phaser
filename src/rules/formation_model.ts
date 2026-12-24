// Editable formation (parity with client/src/battle/formation_model.gd): three positions + up to three reserve Beasts. It only arranges what the
// server sent; the server enforces every rule again. Nothing is sent until the screen asks.
import type { Beast, RowName } from "../net/protocol.ts";
export const POSITIONS: readonly RowName[] = ["front", "mid", "back"];
export const RESERVE_MAX = 3;
export interface FBeast { id: string; speciesId: string; level: number; hp: number; ready: boolean }

export class FormationModel {
  beasts = new Map<string, FBeast>(); order: string[] = [];
  positions: Record<RowName, string> = { front: "", mid: "", back: "" }; reserve: string[] = []; version = 0; highlighted: Partial<Record<RowName, boolean>> = {};
  static create(party: FBeast[], pos: Partial<Record<RowName, string | null>>, res: string[], version = 0): FormationModel {
    const m = new FormationModel();
    for (const b of party) { m.beasts.set(b.id, b); m.order.push(b.id); }
    for (const p of POSITIONS) { const v = pos[p]; m.positions[p] = v && m.beasts.has(v) ? v : ""; }
    for (const r of res) if (m.beasts.has(r) && m.reserve.length < RESERVE_MAX && !m.reserve.includes(r) && !Object.values(m.positions).includes(r)) m.reserve.push(r);
    m.version = version; return m;
  }
  isReady(id: string): boolean { return this.beasts.get(id)?.ready === true; }
  where(id: string): RowName | "reserve" | "" { for (const p of POSITIONS) if (this.positions[p] === id) return p; return this.reserve.includes(id) ? "reserve" : ""; }
  activeCount(): number { return POSITIONS.filter((p) => this.positions[p] !== "").length; }
  unassigned(): string[] { return this.order.filter((id) => this.where(id) === ""); }
  /** "" on success or a reason code. A fainted or resting Beast can be listed but never placed. */
  assign(id: string, position: string): string {
    if (!(POSITIONS as readonly string[]).includes(position)) return "unknown_position";
    const pos = position as RowName;
    if (!this.beasts.has(id)) return "unknown_beast";
    if (!this.isReady(id)) return "beast_not_ready";
    const from = this.where(id); if (from === pos) return "";
    const occupant = this.positions[pos];
    if (from !== "" && from !== "reserve") this.positions[from] = occupant;
    else if (from === "reserve") { this.reserve = this.reserve.filter((r) => r !== id); if (occupant !== "") this.reserve.push(occupant); }
    else if (occupant !== "" && this.reserve.length < RESERVE_MAX) this.reserve.push(occupant);
    this.positions[pos] = id; return "";
  }
  toReserve(id: string): string {
    const from = this.where(id); if (from === "" || from === "reserve") return "";
    if (this.activeCount() <= 1) return "no_active_beast";
    if (this.reserve.length >= RESERVE_MAX) return "reserve_too_large";
    this.positions[from] = ""; this.reserve.push(id); return "";
  }
  remove(id: string): string {
    const from = this.where(id);
    if (from !== "" && from !== "reserve") { if (this.activeCount() <= 1) return "no_active_beast"; this.positions[from] = ""; }
    this.reserve = this.reserve.filter((r) => r !== id); return "";
  }
  toPayload(): { positions: Record<RowName, string | null>; reserve: string[] } {
    return { positions: { front: this.positions.front || null, mid: this.positions.mid || null, back: this.positions.back || null }, reserve: [...this.reserve] };
  }
  toConfirmFormation(): Partial<Record<RowName, string>> { const o: Partial<Record<RowName, string>> = {}; for (const p of POSITIONS) if (this.positions[p] !== "") o[p] = this.positions[p]; return o; }
  differsFrom(o: FormationModel): boolean { return JSON.stringify(this.positions) !== JSON.stringify(o.positions) || JSON.stringify(this.reserve) !== JSON.stringify(o.reserve); }
  clone(): FormationModel { const m = new FormationModel(); m.beasts = this.beasts; m.order = [...this.order]; m.positions = { ...this.positions }; m.reserve = [...this.reserve]; m.version = this.version; m.highlighted = { ...this.highlighted }; return m; }
}
export const beastReady = (b: Beast): boolean => b.ready;
