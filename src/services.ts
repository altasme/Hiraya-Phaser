// Application services shared by scenes and panels: the API client, the realtime client, the game data and the saved session.
// No game state lives here beyond what the server last said (Beasts and wallet are re-read from the server when a panel opens).
import { ApiClient } from "./net/api";
import { RealtimeClient } from "./net/realtime";
import { browserFetcher, loadGameData, type GameData } from "./data/gamedata";

const REFRESH_KEY = "hiraya.refresh";
const EMAIL_DOMAIN = "guest.hiraya.test";
const rnd = (n: number): string => { const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, (b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join(""); };
export const APPEARANCE = { body_type: "body_ph_01", skin_tone: "skin_ph_01", hair_style: "hair_ph_01", hair_color: "color_ph_01", outfit: "outfit_ph_01" };

export class Services {
  api = new ApiClient(`${location.origin}/api`);
  rt!: RealtimeClient; data!: GameData;
  /** PROPOSED strings (objective strip, hints) are shown only when the page asks for them (?proposed=1): approval boundary, D-DES rules. */
  allowProposed = new URLSearchParams(location.search).get("proposed") === "1";
  guestMode = new URLSearchParams(location.search).get("guest") !== "0";
  kit: Array<{ itemId: string; qty: number }> = [];

  async init(): Promise<void> {
    this.data = await loadGameData(browserFetcher);
    this.api.onTokens = () => { if (this.api.refreshToken) localStorage.setItem(REFRESH_KEY, this.api.refreshToken); else localStorage.removeItem(REFRESH_KEY); };
    const proto = location.protocol === "https:" ? "wss" : "ws";
    this.rt = new RealtimeClient(`${proto}://${location.host}/ws`, () => this.api.accessToken);
  }
  /** a saved session, or "" */
  async restore(): Promise<boolean> { const saved = localStorage.getItem(REFRESH_KEY); if (!saved) return false; this.api.refreshToken = saved; return this.api.refresh(); }
  /** Login-free browser entry: a throwaway guest account through the NORMAL public endpoints (register, Tamer, free starter). */
  async guestEntry(starter: string): Promise<"ready" | "login"> {
    const reg = await this.api.register(`guest-${rnd(16)}@${EMAIL_DOMAIN}`, rnd(32), true); if (!reg.ok) return "login";
    for (let i = 0; i < 5; i++) { const t = await this.api.createTamer(`Demo${rnd(5)}`, APPEARANCE); if (t.ok) break; if (i === 4) return "login"; }
    const c = await this.api.claimStarter(starter); if (c.ok && c.data?.kit) this.kit = c.data.kit; return c.ok ? "ready" : "login";
  }
  connectRealtime(): Promise<void> {
    return new Promise((res, rej) => { const off = this.rt.on("authenticated", () => { off(); res(); }); const off2 = this.rt.on("closed", (c, r) => { off2(); rej(new Error(`closed ${c} ${r}`)); }); this.rt.open(); });
  }
}
export const services = new Services();
