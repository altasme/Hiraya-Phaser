// Application services shared by scenes and panels: the API client, the realtime client, the game data and the saved session.
// No game state lives here beyond what the server last said (Beasts and wallet are re-read from the server when a panel opens).
import { ApiClient } from "./net/api";
import { RealtimeClient } from "./net/realtime";
import { browserFetcher, loadGameData, type GameData } from "./data/gamedata";
import { WorldController } from "./world/controller";
import { BattleFlow } from "./battle/flow";

const REFRESH_KEY = "hiraya.refresh";
const EMAIL_DOMAIN = "guest.hiraya.test";
const rnd = (n: number): string => { const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, (b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join(""); };
export const APPEARANCE = { body_type: "body_ph_01", skin_tone: "skin_ph_01", hair_style: "hair_ph_02", hair_color: "color_ph_01", outfit: "outfit_ph_01" };

export class Services {
  api = new ApiClient(`${location.origin}/api`);
  rt!: RealtimeClient; data!: GameData;
  /** PROPOSED strings (objective strip, hints) are shown only when the page asks for them (?proposed=1): approval boundary, D-DES rules. */
  allowProposed = new URLSearchParams(location.search).get("proposed") === "1";
  guestMode = new URLSearchParams(location.search).get("guest") !== "0";
  kit: Array<{ itemId: string; qty: number }> = [];
  /** ?creator=test only: this Tamer's saved look, drawn in the world (undefined = the default sheet). */
  myLook?: import('./world/appearance').Look;
  /** World session and battle flow live as long as the connection; scenes only attach their hooks. */
  ctl!: WorldController; flow!: BattleFlow;

  async init(): Promise<void> {
    this.data = await loadGameData(browserFetcher);
    this.api.onTokens = () => { if (this.api.refreshToken) localStorage.setItem(REFRESH_KEY, this.api.refreshToken); else localStorage.removeItem(REFRESH_KEY); };
    const proto = location.protocol === "https:" ? "wss" : "ws";
    this.rt = new RealtimeClient(`${proto}://${location.host}/ws`, () => this.api.accessToken);
    this.ctl = new WorldController(this.data.region, this.rt);
    const rt = this.rt, ctl = this.ctl;
    rt.on("worldState", (w) => ctl.onWorldState(w)); rt.on("moveOk", (x, y) => ctl.onMoveOk(x, y)); rt.on("moveReject", (r, x, y) => ctl.onMoveReject(r, x, y));
    rt.on("serverError", (c, _m, ref) => ctl.onError(c, ref));
    rt.on("encounterStarted", (m) => { ctl.onEncounterAt((m as { x?: number }).x, (m as { y?: number }).y); ctl.locked = true; });
    const none = (): void => {};
    this.flow = new BattleFlow(rt, { onSetup: none, onActive: none, onEvents: none, onEnded: none, onLeft: none, onError: none });
  }
  /** a saved session, or "" */
  async restore(): Promise<boolean> { const saved = localStorage.getItem(REFRESH_KEY); if (!saved) return false; this.api.refreshToken = saved; return this.api.refresh(); }
  /** Login-free browser entry: a throwaway guest account through the NORMAL public endpoints (register, Tamer, free starter). */
  async guestEntry(starter: string): Promise<"ready" | "login"> {
    const reg = await this.api.register(`guest-${rnd(16)}@${EMAIL_DOMAIN}`, rnd(32), true); if (!reg.ok) return "login";
    for (let i = 0; i < 5; i++) { const t = await this.api.createTamer(`Demo${rnd(5)}`, APPEARANCE); if (t.ok) break; if (i === 4) return "login"; }
    const c = await this.api.claimStarter(starter); if (c.ok && c.data?.kit) this.kit = c.data.kit; return c.ok ? "ready" : "login";
  }
  /** Sign-in skipped (SKIP_SIGN_IN test build): register a throwaway guest only. The caller continues with the normal flow, so the player still names the Tamer and picks a starter. */
  async guestSignIn(): Promise<boolean> { const reg = await this.api.register(`guest-${rnd(16)}@${EMAIL_DOMAIN}`, rnd(32), true); return reg.ok; }
  /** Connects, then waits for the server's world snapshot so the first scene starts from the server's position. */
  async connectRealtime(): Promise<void> {
    await new Promise<void>((res, rej) => { const off = this.rt.on("authenticated", () => { off(); res(); }); const off2 = this.rt.on("closed", (c, r) => { off2(); rej(new Error(`closed ${c} ${r}`)); }); this.rt.open(); });
    const world = new Promise<void>((res) => { const off = this.rt.on("worldState", () => { off(); res(); }); });
    this.rt.worldResume("world"); await world;
  }
}
export const services = new Services();
