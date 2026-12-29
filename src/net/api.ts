// REST client (parity with client/src/net/api_client.gd). Every call returns {ok,status,data,code,message,field}; tokens live here.
import type { ApiResult, Beast, FormationView, RecoveryCenter, RowName, Wallet } from "./protocol";
import { TEST_TOOLS } from "../test_tools";

export type Transport = (method: string, url: string, headers: Record<string, string>, body: string | null) => Promise<{ status: number; text: string }>;
export const fetchTransport: Transport = async (method, url, headers, body) => {
  try { const r = await fetch(url, { method, headers, body }); return { status: r.status, text: await r.text() }; } catch { return { status: 0, text: "" }; }
};

/** Status and body to a result. Pure, so it is tested without a network. */
export function parseResponse<T>(status: number, text: string): ApiResult<T> {
  const out: ApiResult<T> = { ok: false, status, data: null, code: "", message: "", field: "" };
  if (status === 0) { out.code = "network"; out.message = "Cannot reach the server."; return out; }
  let parsed: unknown = null;
  if (text !== "") { try { parsed = JSON.parse(text); } catch { parsed = null; } }
  if (status >= 200 && status < 300) { out.ok = true; out.data = parsed as T; return out; }
  const e = (parsed as { error?: { code?: string; message?: string; field?: string } } | null)?.error;
  if (e && typeof e === "object") { out.code = String(e.code ?? "error"); out.message = String(e.message ?? "Something went wrong."); out.field = String(e.field ?? ""); }
  else { out.code = `http_${status}`; out.message = `Unexpected server response (${status}).`; }
  return out;
}

/** Idempotency key: the server requires a UUID per attempt and the SAME key when retrying that attempt. */
export const newIdemKey = (): string => crypto.randomUUID();

export interface TokenPair { accessToken: string; refreshToken: string }

export class ApiClient {
  accessToken = ""; refreshToken = "";
  onTokens: (() => void) | null = null; onSessionExpired: (() => void) | null = null;
  constructor(public baseUrl = "/api", private transport: Transport = fetchTransport) {}

  private comboSent = false;
  setTokens(p: Partial<TokenPair>): void {
    this.accessToken = p.accessToken ?? ""; this.refreshToken = p.refreshToken ?? ""; this.onTokens?.();
    // Test build only ("Test P1 combos"): ?combo=test asks the server to play this account's NEW battles by the combo test rules; ?combo=off puts the account back on the normal rules. A link with no combo parameter never calls the server about it.
    if (!this.accessToken) this.comboSent = false;
    else if (TEST_TOOLS && !this.comboSent && typeof location !== "undefined") {
      const q = new URLSearchParams(location.search).get("combo");
      if (q === "test" || q === "off") { this.comboSent = true; void this.call("POST", "/test/combo", { enabled: q === "test" }, true); }
    }
  }
  clearTokens(): void { this.setTokens({}); }

  async register(email: string, password: string, guest = false) {
    const r = await this.call<TokenPair>("POST", "/auth/register", guest ? { email, password, guest: true } : { email, password }, false);
    if (r.ok && r.data) this.setTokens(r.data);
    return r;
  }
  async login(email: string, password: string) {
    const r = await this.call<TokenPair>("POST", "/auth/login", { email, password }, false);
    if (r.ok && r.data) this.setTokens(r.data);
    return r;
  }
  async logout() { const r = await this.call("POST", "/auth/logout", null, true); this.clearTokens(); return r; }
  me() { return this.call<{ account?: unknown; tamer?: { name: string } | null; [k: string]: unknown }>("GET", "/me", null, true); }
  nameAvailable(name: string) { return this.call<{ available: boolean }>("GET", "/tamer/name-available?name=" + encodeURIComponent(name), null, true); }
  createTamer(name: string, appearance: Record<string, string>) { return this.call("POST", "/tamer", { name, appearance }, true); }
  starters() { return this.call<{ starters: Array<{ speciesId: string; rarity: string; element: string; maxHp: number; apMax: number; priceCentavos: number }> }>("GET", "/starters", null, true); }
  /** The FREE starter: one per account, tamed, battle-ready, never harvestable. Sends the species only. */
  claimStarter(speciesId: string) { return this.call<{ beast: Beast; granted: boolean; kit?: Array<{ itemId: string; qty: number }> }>("POST", "/starters/claim", { speciesId }, true); }
  beasts() { return this.call<{ beasts: Beast[] }>("GET", "/beasts", null, true); }
  harvestPreview(id: string) { return this.call("GET", `/beasts/${id}/harvest-preview`, null, true); }
  harvest(id: string, idemKey: string, expectedBeMicro: number) { return this.call("POST", `/beasts/${id}/harvest`, { idemKey, expectedBeMicro, confirm: true }, true); }
  formation() { return this.call<{ formation: FormationView }>("GET", "/formation", null, true); }
  saveFormation(positions: Record<RowName, string | null>, reserve: string[], expectedVersion: number) { return this.call("PUT", "/formation", { positions, reserve, expectedVersion }, true); }
  addToParty(beastId: string) { return this.call<{ formation: unknown; added: boolean }>("POST", "/formation/add", { beastId }, true); }
  wallet() { return this.call<{ wallet: Wallet }>("GET", "/wallet", null, true); }
  recoveryCenter() { return this.call<{ center: RecoveryCenter }>("GET", "/recovery", null, true); }
  startRecovery(beastIds: string[], all = false) { return this.call("POST", "/recovery/start", all ? { all: true } : { beastIds }, true); }
  buyHealingPotion(idemKey: string) { return this.call("POST", "/items/healing-potion/buy", { idemKey }, true); }
  useItem(beastId: string, itemId: string) { return this.call("POST", `/beasts/${beastId}/use-item`, { itemId }, true); }
  equipCards(beastId: string, cards: string[]) { return this.call("PUT", `/beasts/${beastId}/cards`, { cards }, true); }
  /** Demo-only taming (server switch DEMO_TAMING, never in production): tames a captured Beast without a purchase; it can never be harvested. */
  /** Test tools only (dev server, e2e build, vitest). In the production build TEST_TOOLS is false, so this call and its URL are removed from the bundle (tools/release_gate.ts). */
  demoTame(beastId: string) { if (!TEST_TOOLS) return Promise.resolve({ ok: false as const, status: 0, data: null, code: "demo_taming_disabled", message: "not available in this build", field: "" } as ApiResult<{ beast: Beast }>); return this.call<{ beast: Beast }>("POST", `/beasts/${beastId}/demo-tame`, null, true); }
  /** Set-level test tool (D-DES-097; server switch TEST_TOOLS, never in production): sets a Beast's level and marks it test_leveled for good (never harvestable). Removed from the production bundle (release gate). */
  testLevel(beastId: string, level: number) { if (!TEST_TOOLS) return Promise.resolve({ ok: false as const, status: 0, data: null, code: "test_tools_disabled", message: "not available in this build", field: "" } as ApiResult<{ beast: Beast }>); return this.call<{ beast: Beast }>("POST", `/beasts/${beastId}/test-level`, { level }, true); }
  createPurchase(skuId: string, targetId: string, idemKey: string) { return this.call("POST", "/purchases", { skuId, targetId, idemKey }, true); }
  /** Test builds only: plays the sandbox provider's 'paid' confirmation for your own purchase (404 on any server without the sandbox). */
  sandboxPay(purchaseId: string) { return this.call("POST", "/sandbox/pay", { purchaseId }, true); }
  purchase(id: string) { return this.call("GET", `/purchases/${id}`, null, true); }

  /** SINGLE-FLIGHT: the server rotates the refresh token on every use and revokes the session when an old one is replayed, so concurrent 401s MUST share one refresh call (integration finding I-1). */
  private inflight: Promise<boolean> | null = null;
  refresh(): Promise<boolean> { return (this.inflight ??= this.doRefresh().finally(() => { this.inflight = null; })); }
  private async doRefresh(): Promise<boolean> {
    if (!this.refreshToken) return false;
    const r = await this.call<TokenPair>("POST", "/auth/refresh", { refreshToken: this.refreshToken }, false);
    if (r.ok && r.data) { this.setTokens(r.data); return true; }
    if (r.status === 401) { this.clearTokens(); this.onSessionExpired?.(); }
    return false;
  }

  async call<T = unknown>(method: string, path: string, body: unknown, auth: boolean): Promise<ApiResult<T>> {
    const used = this.accessToken;
    let r = await this.send<T>(method, path, body, auth);
    if (auth && r.status === 401 && this.refreshToken) {
      // another request may already have refreshed while this one was in flight: retry with the new token instead of rotating again
      if ((this.accessToken && this.accessToken !== used) || await this.refresh()) r = await this.send<T>(method, path, body, auth);
      else this.onSessionExpired?.();
    }
    return r;
  }
  private async send<T>(method: string, path: string, body: unknown, auth: boolean): Promise<ApiResult<T>> {
    const headers: Record<string, string> = { accept: "application/json" };
    let payload: string | null = null;
    if (body !== null) { headers["content-type"] = "application/json"; payload = JSON.stringify(body); }
    if (auth && this.accessToken) headers["authorization"] = "Bearer " + this.accessToken;
    const raw = await this.transport(method, this.baseUrl + path, headers, payload);
    return parseResponse<T>(raw.status, raw.text);
  }
}
