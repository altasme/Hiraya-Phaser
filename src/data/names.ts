// Player-facing names (data/text/display_names.json: generated from the game data; ids are never shown to players).
export type Names = Record<string, string>;
let names: Names = {};
export function setNames(n: Names): void { names = n; }
export function nameOf(id: string): string { return names[id] ?? id; }
/** Player-facing form of a name: the internal placeholder prefix `PH_` is never shown to players. */
export const plainName = (s: string): string => s.replace(/^PH_/, '');
export function prettyId(id: string): string { return id.replace(/^(beast|card|npc|poi|item|status)_/, "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()); }
