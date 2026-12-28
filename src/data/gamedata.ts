// Static game data copied from the approved data/ directory (scripts/sync_data.mjs). Presentation and previews only: damage, capture, EXP and
// every other outcome is computed by the server.
import { setNames } from "./names";
export interface CardData { id: string; name: string; category: string; cost: number; element: string; target: string; type?: string; effect_words?: string[]; cooldown?: number; description?: string }
export interface SpeciesData { id: string; name: string; element: string; rarity: string; base: { hp: number; atk: number; def: number; spd: number }; max_ap: number; starter?: boolean; cards: { id: string; unlock_level: number }[]; capture: { base_percent: number }; habitats: string[] }
export interface ItemData { id: string; name: string; kind: string; description?: string; shop_price_bc?: number; heal_percent?: number }
export interface NpcData { id: string; name: string; pos: [number, number]; facing: string; roster: { beast: string; level: number; slot: string }[]; ai_profile: string; challenges_on_sight: boolean }
export interface PoiData { id: string; name: string; pos: [number, number]; outcome: { kind: string; beast?: string; level?: number } }
export interface HabitatData { id: string; name?: string; base_chance_percent: number; [k: string]: unknown }
export interface GameData {
  region: import("../world/region").RegionDef; cards: Record<string, CardData>; species: Record<string, SpeciesData>; items: Record<string, ItemData>;
  npcs: Record<string, NpcData>; pois: Record<string, PoiData>; habitats: Record<string, HabitatData>; attackTable: { matrix: Record<string, Record<string, number>>; modifiers: { strong: number; resisted: number; neutral: number } };
  strings: Record<string, { text: string; status: string }>; params: Record<string, number | number[]>; onboarding: Record<string, unknown>;
}
export type Fetcher = (path: string) => Promise<unknown>;
export const browserFetcher: Fetcher = async (path) => { const r = await fetch(`/data/${path}`); if (!r.ok) throw new Error(`data ${path}: ${r.status}`); return r.json(); };

export async function loadGameData(get: Fetcher): Promise<GameData> {
  const idx = (await get("index.json")) as { files: Record<string, string[]> };
  const many = async <T extends { id: string }>(dir: string): Promise<Record<string, T>> => { const out: Record<string, T> = {}; for (const f of idx.files[dir] ?? []) { const j = (await get(`${dir}/${f}`)) as T; if (j && typeof j.id === "string") out[j.id] = j; } return out; };
  const regions = await many<import("../world/region").RegionDef>("regions");
  const strings = ((await get("text/prototype_strings_v1.json")) as { strings: Array<{ key: string; text: string; status: string }> }).strings;
  const names = ((await get("text/display_names.json")) as { names: Record<string, string> }).names; setNames(names);
  return {
    region: regions["region_ph_01"]!, cards: await many<CardData>("cards"), species: await many<SpeciesData>("beasts"), items: await many<ItemData>("items"),
    npcs: await many<NpcData>("npcs"), pois: await many<PoiData>("pois"), habitats: await many<HabitatData>("habitats"),
    attackTable: (await get("elements/attack_table.json")) as GameData["attackTable"], strings: Object.fromEntries(strings.map((s) => [s.key, { text: s.text, status: s.status }])),
    params: (await get("combat/params.json")) as GameData["params"], onboarding: (await get("onboarding/onboarding_vs1.json")) as Record<string, unknown>,
  };
}
/** Element matchup in percent for an attacker element against a defender element (display only; the server applies it). Element "none" is always neutral (GDD 7.5). */
export function matchup(d: GameData, atk: string, def: string): number { if (atk === "none" || atk === "elem_none") return 100; return d.attackTable.matrix[atk]?.[def] ?? 100; }
/** A string by key. PROPOSED strings are returned only when `allowProposed`; approved ones always. Never shows a key. */
export function str(d: GameData, key: string, allowProposed: boolean, vars: Record<string, string | number> = {}): string {
  const s = d.strings[key]; if (!s || (s.status !== "APPROVED" && !allowProposed)) return "";
  return s.text.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`)).replace(/\bPH_(?=[A-Z])/g, "");
}
