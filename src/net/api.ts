// Typed wrappers over the server's REST contract (server/apps/api). Same endpoints the Godot client used.
import { HttpClient, type ApiResult } from "./http.ts";

export interface Account { id: string; email?: string; [k: string]: unknown }
export interface Tamer { name: string; appearance?: Record<string, string>; regionId?: string; x?: number; y?: number; [k: string]: unknown }
export interface Me { account: Account; tamer: Tamer | null }
export interface BeastView {
  id: string; speciesId: string; state: "captured" | "tamed" | string; level: number; exp: number; hp: number; maxHp: number; ready: boolean; nickname?: string | null;
  equippedCards: string[]; unlockedCards: string[]; obtainedVia: string; recovering: boolean; rarity: string; element: string; atk: number; def: number; spd: number; apMax: number; expToNext: number;
}
export interface Appearance { body_type: string; skin_tone: string; hair_style: string; hair_color: string; outfit: string }
export interface FormationView { positions: { front?: string | null; mid?: string | null; back?: string | null }; reserve: string[]; version: number; saved?: boolean; locked?: boolean; corrections?: { position: string }[]; beasts: { id: string; speciesId: string; level: number; hp: number; ready?: boolean }[] }

export class Api {
  constructor(public http: HttpClient) {}
  // auth
  register(email: string, password: string, guest = false): Promise<ApiResult> { return this.http.call("POST", "/auth/register", guest ? { email, password, guest: true } : { email, password }, false); }
  login(email: string, password: string): Promise<ApiResult> { return this.http.call("POST", "/auth/login", { email, password }, false); }
  logout(): Promise<ApiResult> { return this.http.call("POST", "/auth/logout"); }
  me(): Promise<ApiResult<Me>> { return this.http.call("GET", "/me"); }
  // tamer and starters
  nameAvailable(name: string): Promise<ApiResult<{ available: boolean }>> { return this.http.call("GET", `/tamer/name-available?name=${encodeURIComponent(name)}`); }
  createTamer(name: string, appearance: Appearance): Promise<ApiResult> { return this.http.call("POST", "/tamer", { name, appearance }); }
  starters(): Promise<ApiResult> { return this.http.call("GET", "/starters"); }
  claimStarter(speciesId: string): Promise<ApiResult> { return this.http.call("POST", "/starters/claim", { speciesId }); }
  // collection
  beasts(): Promise<ApiResult<{ beasts: BeastView[]; demoTaming?: boolean }>> { return this.http.call("GET", "/beasts"); }
  demoTame(id: string): Promise<ApiResult> { return this.http.call("POST", `/beasts/${id}/demo-tame`); }
  equipCards(id: string, cards: string[]): Promise<ApiResult> { return this.http.call("PUT", `/beasts/${id}/cards`, { cards }); }
  useItem(beastId: string, itemId: string): Promise<ApiResult> { return this.http.call("POST", `/beasts/${beastId}/use-item`, { itemId }); }
  // formation and party
  formation(): Promise<ApiResult<{ formation: FormationView }>> { return this.http.call("GET", "/formation"); }
  saveFormation(positions: FormationView["positions"], reserve: string[], expectedVersion: number): Promise<ApiResult> { return this.http.call("PUT", "/formation", { positions, reserve, expectedVersion }); }
  addToParty(beastId: string): Promise<ApiResult> { return this.http.call("POST", "/formation/add", { beastId }); }
  // recovery and items
  recoveryCenter(): Promise<ApiResult> { return this.http.call("GET", "/recovery"); }
  startRecovery(beastIds: string[], all = false): Promise<ApiResult> { return this.http.call("POST", "/recovery/start", all ? { all: true } : { beastIds }); }
  buyHealingPotion(idemKey: string): Promise<ApiResult> { return this.http.call("POST", "/items/healing-potion/buy", { idemKey }); }
  // economy (read-only here: payments, harvest and withdrawals stay behind server feature flags, which the client does not control)
  wallet(): Promise<ApiResult> { return this.http.call("GET", "/wallet"); }
  harvestPreview(beastId: string): Promise<ApiResult> { return this.http.call("GET", `/beasts/${beastId}/harvest-preview`); }
}
