// Player-facing names (data/text/display_names.json: generated from the game data; ids are never shown to players).
export type Names = Record<string, string>;
let names: Names = {};
export function setNames(n: Names): void { names = Object.fromEntries(Object.entries(n).map(([k, v]) => [k, v.replace(/^PH_/, '')])); }
export function nameOf(id: string): string { return names[id] ?? id; }
/** Player-facing form of a name: the internal placeholder prefix `PH_` is never shown to players. */
export const plainName = (s: string): string => s.replace(/^PH_/, '');
export function prettyId(id: string): string { return id.replace(/^(beast|card|npc|poi|item|status)_/, "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()); }

/** Removes the internal placeholder prefix `PH_` from any text that is drawn for the player (ids such as beast_ph_01 are lower case and untouched). */
export const stripPlaceholderPrefix = (s: string): string => s.replace(/\bPH_(?=[A-Z])/g, '');
