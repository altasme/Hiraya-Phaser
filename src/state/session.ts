// Who is signed in, and the one HttpClient/RealtimeClient pair every scene shares. The refresh token is kept in localStorage so a reload resumes the session
// (PROPOSED, same as the Godot client's file; the access token lives in memory only). Server decides everything: this holds the account/Tamer summary it sent.
import type { Config } from "../config.ts";
import type { GameData } from "../rules/gamedata.ts";
import { Api, type Account, type Tamer } from "../net/api.ts";
import { HttpClient } from "../net/http.ts";
import { RealtimeClient } from "../net/realtime.ts";

export type Next = "login" | "tamer_creation" | "ready";
export const KEY = "hiraya.refresh";
export interface Store { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }

export class Session {
  data!: GameData;
  http: HttpClient; api: Api; rt: RealtimeClient;
  account: Account | null = null; tamer: Tamer | null = null;
  pendingKit: { itemId: string; qty: number }[] = [];
  demoTaming = false;
  onSignedOut: (() => void) | null = null;
  onFatalRealtime: ((code: number) => void) | null = null;

  constructor(public cfg: Config, private store: Store = localStorage, rt?: RealtimeClient, http?: HttpClient) {
    this.http = http ?? new HttpClient(cfg.api);
    this.api = new Api(this.http);
    this.rt = rt ?? new RealtimeClient(cfg.ws, () => this.http.accessToken);
    this.http.onTokens = () => { if (this.http.refreshToken) this.store.setItem(KEY, this.http.refreshToken); else this.store.removeItem(KEY); };
    this.http.onSessionExpired = () => this.signedOut();
    this.rt.on("fatal", (c) => this.onFatalRealtime?.(c));
  }

  private signedOut(): void { this.account = null; this.tamer = null; this.rt.closeNow(); this.onSignedOut?.(); }

  /** Resumes a saved session. */
  async restore(): Promise<Next> {
    const saved = this.store.getItem(KEY);
    if (!saved) return "login";
    this.http.refreshToken = saved;
    if (!(await this.http.refresh())) return "login";
    return this.loadProfile();
  }
  async loadProfile(): Promise<Next> {
    const r = await this.api.me();
    if (!r.ok) return "login";
    this.account = r.data.account; this.tamer = r.data.tamer ?? null;
    return this.tamer ? "ready" : "tamer_creation";
  }
  async signIn(kind: "login" | "register", email: string, password: string, guest = false) {
    const r = kind === "login" ? await this.api.login(email, password) : await this.api.register(email, password, guest);
    return r;
  }
  async signOut(): Promise<void> {
    if (this.http.accessToken) await this.api.logout();
    this.http.clearTokens(); this.signedOut();
  }

  /** The prototype's login-free entry (director D-ENG-064): a throwaway guest account through the NORMAL public endpoints; the server sees an ordinary new player. */
  async guestEntry(): Promise<Next> {
    const tok = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("");
    const reg = await this.api.register(`guest-${tok(16)}@guest.hiraya.test`, tok(32), true);
    if (!reg.ok) return "login";
    this.http.setTokens(reg.data);
    for (let i = 0; i < 5; i++) {
      const made = await this.api.createTamer(`Demo${tok(5)}`, { body_type: "body_ph_01", skin_tone: "skin_ph_01", hair_style: "hair_ph_01", hair_color: "color_ph_01", outfit: "outfit_ph_01" });
      if (made.ok) break; if (i === 4) return "login";
    }
    const claim = await this.api.claimStarter("beast_ph_01");
    if (!claim.ok) return "login";
    this.pendingKit = claim.data.kit ?? [];
    return this.loadProfile();
  }

  /** Opens the realtime connection once; resolves when authenticated. */
  connectRealtime(): Promise<void> {
    if (this.rt.isReady()) return Promise.resolve();
    return new Promise((res) => { const off = this.rt.on("authenticated", () => { off(); res(); }); if (this.rt.state === "disconnected") this.rt.open(); });
  }
}
