// Typed wrappers over the server's REST contract (server/apps/api). ONE client for the whole app (ENG): the endpoint list merges what the ENG shell and the DES gameplay
// code needed. Payment-related calls (createPurchase, sandboxPay, harvest) exist for the flagged sandbox panels only; the server refuses them while its flags are off.
import { HttpClient, parseResponse, type ApiResult, type TokenPair, type Transport } from "./http.ts";
export { parseResponse, type Transport };
import type { Beast, FormationView, RecoveryCenter, RowName, Wallet } from "./protocol.ts";

export type { Beast, FormationView, RecoveryCenter, Wallet };
export type BeastView = Beast;
export interface Account { id: string; email?: string; [k: string]: unknown }
export interface Tamer { name: string; appearance?: Record<string, string>; regionId?: string; x?: number; y?: number; [k: string]: unknown }
export interface Me { account: Account; tamer: Tamer | null }
export interface Appearance { body_type: string; skin_tone: string; hair_style: string; hair_color: string; outfit: string }
export interface StarterOption { speciesId: string; rarity: string; element: string; maxHp: number; apMax: number; priceCentavos: number }
export interface KitItem { itemId: string; qty: number }
/** Idempotency key: the server requires a UUID per attempt and the SAME key when retrying that attempt. */
export const newIdemKey = (): string => crypto.randomUUID();

export class Api {
  readonly http: HttpClient;
  /** `new Api(httpClient)` in the app; `new Api("/api", transport?)` in tests. */
  constructor(http: HttpClient | string, transport?: Transport) { this.http = typeof http === "string" ? new HttpClient(http, transport) : http; }
  get accessToken(): string { return this.http.accessToken; }
  get refreshToken(): string { return this.http.refreshToken; }
  setTokens(p: Partial<TokenPair>): void { this.http.setTokens({ accessToken: p.accessToken ?? "", refreshToken: p.refreshToken ?? "" }); }
  clearTokens(): void { this.http.clearTokens(); }
  set onSessionExpired(f: (() => void) | null) { this.http.onSessionExpired = f; }
  set onTokens(f: (() => void) | null) { this.http.onTokens = f; }
  // auth
  /** Registering or logging in stores the token pair (one place for every caller). */
  async register(email: string, password: string, guest = false): Promise<ApiResult<TokenPair & { accountId?: string }>> {
    const r = await this.http.call<TokenPair & { accountId?: string }>("POST", "/auth/register", guest ? { email, password, guest: true } : { email, password }, false);
    if (r.ok) this.http.setTokens(r.data); return r;
  }
  async login(email: string, password: string): Promise<ApiResult<TokenPair>> {
    const r = await this.http.call<TokenPair>("POST", "/auth/login", { email, password }, false);
    if (r.ok) this.http.setTokens(r.data); return r;
  }
  async logout(): Promise<ApiResult> { const r = await this.http.call("POST", "/auth/logout"); this.http.clearTokens(); return r; }
  me(): Promise<ApiResult<Me>> { return this.http.call("GET", "/me"); }
  // tamer and starters
  nameAvailable(name: string): Promise<ApiResult<{ available: boolean }>> { return this.http.call("GET", `/tamer/name-available?name=${encodeURIComponent(name)}`); }
  createTamer(name: string, appearance: Appearance | Record<string, string>): Promise<ApiResult> { return this.http.call("POST", "/tamer", { name, appearance }); }
  starters(): Promise<ApiResult<{ starters: StarterOption[] }>> { return this.http.call("GET", "/starters"); }
  /** The FREE starter: one per account, tamed, battle-ready, never harvestable. Sends the species only. */
  claimStarter(speciesId: string): Promise<ApiResult<{ beast: Beast; granted: boolean; kit?: KitItem[] }>> { return this.http.call("POST", "/starters/claim", { speciesId }); }
  // collection
  beasts(): Promise<ApiResult<{ beasts: Beast[]; demoTaming?: boolean }>> { return this.http.call("GET", "/beasts"); }
  /** Demo-only taming (server switch DEMO_TAMING, never in production). */
  demoTame(id: string): Promise<ApiResult<{ beast: Beast }>> { return this.http.call("POST", `/beasts/${id}/demo-tame`); }
  equipCards(id: string, cards: string[]): Promise<ApiResult> { return this.http.call("PUT", `/beasts/${id}/cards`, { cards }); }
  useItem(beastId: string, itemId: string): Promise<ApiResult> { return this.http.call("POST", `/beasts/${beastId}/use-item`, { itemId }); }
  // formation and party
  formation(): Promise<ApiResult<{ formation: FormationView }>> { return this.http.call("GET", "/formation"); }
  saveFormation(positions: Record<RowName, string | null> | FormationView["positions"], reserve: string[], expectedVersion: number): Promise<ApiResult> { return this.http.call("PUT", "/formation", { positions, reserve, expectedVersion }); }
  addToParty(beastId: string): Promise<ApiResult<{ formation: unknown; added: boolean }>> { return this.http.call("POST", "/formation/add", { beastId }); }
  // recovery and items
  recoveryCenter(): Promise<ApiResult<{ center: RecoveryCenter }>> { return this.http.call("GET", "/recovery"); }
  startRecovery(beastIds: string[], all = false): Promise<ApiResult> { return this.http.call("POST", "/recovery/start", all ? { all: true } : { beastIds }); }
  buyHealingPotion(idemKey: string): Promise<ApiResult> { return this.http.call("POST", "/items/healing-potion/buy", { idemKey }); }
  // economy: server feature flags decide; the client only asks
  wallet(): Promise<ApiResult<{ wallet: Wallet }>> { return this.http.call("GET", "/wallet"); }
  harvestPreview(beastId: string): Promise<ApiResult> { return this.http.call("GET", `/beasts/${beastId}/harvest-preview`); }
  harvest(id: string, idemKey: string, expectedBeMicro: number): Promise<ApiResult> { return this.http.call("POST", `/beasts/${id}/harvest`, { idemKey, expectedBeMicro, confirm: true }); }
  createPurchase(skuId: string, targetId: string, idemKey: string): Promise<ApiResult> { return this.http.call("POST", "/purchases", { skuId, targetId, idemKey }); }
  /** Test builds only: the sandbox provider's 'paid' confirmation for your own purchase (404 on any server without the sandbox). */
  sandboxPay(purchaseId: string): Promise<ApiResult> { return this.http.call("POST", "/sandbox/pay", { purchaseId }); }
  purchase(id: string): Promise<ApiResult> { return this.http.call("GET", `/purchases/${id}`); }
}

/** Name used by the DES gameplay tests. */
export const ApiClient = Api;
