// Player-facing names (data/text/display_names.json: generated from the game data; ids are never shown to players).
export type Names = Record<string, string>;
let names: Names = {};
export function setNames(n: Names): void { names = n; }
export function nameOf(id: string): string { return names[id] ?? id; }
export function prettyId(id: string): string { return id.replace(/^(beast|card|npc|poi|item|status)_/, "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()); }
