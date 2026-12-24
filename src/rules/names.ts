// ONE names module for the app (ENG util/names): display names from the game data, ids never shown. Re-exported here for the rules code (DES).
export { setNames, nameOf, clean } from "../util/names.ts";
export type Names = Record<string, string>;
export function prettyId(id: string): string { return id.replace(/^(beast|card|npc|poi|item|status)_/, "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()); }
