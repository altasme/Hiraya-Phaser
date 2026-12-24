// Presentation model for battle (ART). The real battle state and events come from the server through ENG's adapter; this file only fixes the shape the scene renders.
// Nothing here decides combat: damage, targets, hit chance and capture odds arrive as numbers.
export type Side = 'player' | 'enemy';
export type Row = 'front' | 'mid' | 'back';
export type StatusId = 'status_guard' | 'status_empower' | 'status_poison' | 'status_burn' | 'status_slow' | 'status_stun';
export interface UnitView { id: string; side: Side; row: Row; species: string; name: string; level: number; element: string; hp: number; hpMax: number; statuses: { id: StatusId; turns: number }[]; defend?: boolean; down?: boolean }
export interface CardView { id: string; name: string; element: string; category: string; cost: number; power: number; desc: string; playable: boolean }
export interface BattleView { units: UnitView[]; hand: CardView[]; ap: number; apMax: number; turn: number; background: string; banner?: string; /** unit whose turn it is */ current?: string; capsules?: number }
export type BattleEvent =
  | { t: 'banner'; text: string }
  | { t: 'card'; actor: string; card: string; targets: string[]; element: string; category: string }
  | { t: 'damage'; target: string; amount: number; mod: 125 | 100 | 80; crit?: boolean; guarded?: boolean; /** exact HP after the hit, from the server */ hp?: number }
  | { t: 'heal'; target: string; amount: number; hp?: number }
  | { t: 'status'; target: string; status: StatusId; applied: boolean }
  | { t: 'defend'; actor: string }
  | { t: 'down'; target: string }
  | { t: 'capture'; target: string; shakes: number; success: boolean }
  | { t: 'log'; text: string }
  | { t: 'end'; result: 'victory' | 'defeat' | 'captured' | 'fled' | 'draw' };
export const ACCENT: Record<string, number> = {
  elem_pyro: 0xe4572e, elem_aqua: 0x2fa3b8, elem_terra: 0x9a6b3f, elem_volt: 0x8fc8ff, elem_aero: 0xbfe3e8, elem_cryo: 0xa8d8f0,
  elem_umbra: 0x4a2a5e, elem_lux: 0xf6dc8a, elem_arcane: 0x6a4fd0, elem_venom: 0x8bc34a, elem_flora: 0x5fa83a, elem_mecha: 0x8e98a3, none: 0xf3e7cf,
};
export const STATUS_STYLE: Record<StatusId, { label: string; color: number; shape: string }> = {
  status_guard: { label: 'Guard', color: 0xf3d98a, shape: 'shield' }, status_empower: { label: 'Empower', color: 0xf6a85a, shape: 'chevrons' },
  status_poison: { label: 'Poison', color: 0x9ad24a, shape: 'drop' }, status_burn: { label: 'Burn', color: 0xe4572e, shape: 'flame' },
  status_slow: { label: 'Slow', color: 0x7fb4d8, shape: 'down' }, status_stun: { label: 'Stun', color: 0xf0e070, shape: 'star' },
};
/** Battler art: where each Beast touches the ground as a share of image width (ART battler_anchor_spec, from the Godot client). */
export const GROUND_X: Record<string, number> = { beast_ph_01: 0.63, beast_ph_02: 0.52, beast_ph_03: 0.57, beast_ph_04: 0.68, beast_ph_05: 0.70, beast_ph_06: 0.66, beast_ph_07: 0.60, beast_ph_08: 0.40 };
export const ROW_SCALE: Record<Row, number> = { front: 0.8, mid: 0.64, back: 0.52 };
/** Slot positions for one side (mirrored for the other). `col` = distance from the screen centre as a share of the width, `ground` = where the feet stand as a share of the stage height.
 *  WIDE V (director-approved formation): the front Beast is the point of the V nearest the centre line; the mid and back Beasts open out behind it, one on the upper arm and one on the lower arm. DEFAULT numbers; ART owns the final values. */
export const LAYOUT = { col: { front: 0.13, mid: 0.36, back: 0.33 }, ground: { front: 0.90, mid: 0.76, back: 1.0 } };
export const EFFECT_MARK: Record<number, string> = { 125: 'Strong +25%', 80: 'Resisted -20%', 100: '' };
