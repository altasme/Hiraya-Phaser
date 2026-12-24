import { readFileSync } from "node:fs";
import { loadGameData, type GameData } from "../../src/rules/gamedata";
export const dataFetcher = async (p: string): Promise<unknown> => JSON.parse(readFileSync(new URL(`../../public/data/${p}`, import.meta.url), "utf8"));
let cached: GameData | null = null;
export async function gameData(): Promise<GameData> { return (cached ??= await loadGameData(dataFetcher)); }
