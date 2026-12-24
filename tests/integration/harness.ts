// Integration harness: a REAL server stack (scripts/stack.mjs: Postgres + API + realtime from the Hiraya Wildlands server code) and the REAL client
// network classes (ApiClient, RealtimeClient over a real WebSocket). Nothing about server behaviour is mocked. Database writes are used ONLY for test
// fixtures that the client cannot cause (placing a Tamer, adding capsules, switching a feature flag), exactly as the server's own tests do.
import { execFileSync } from "node:child_process";
import { startStack } from "../../tools/stack.ts";
import { Api, ApiClient } from "../../src/net/api";
import { RealtimeClient } from "../../src/net/realtime";
import { BattleModel } from "../../src/rules/battle_model";
import { makeCommand } from "../../src/net/realtime";
import type { BattleEvent, BattleView, EncounterStart, LegalAction } from "../../src/net/protocol";
import { gameData } from "../unit/helpers";

export interface Stack { apiUrl: string; wsUrl: string; sql(q: string): string; stop(): Promise<void> }
/** DES gameplay suite: the real stack in HIRAYA_ENV=test with the SANDBOX payment provider switched on (a throwaway database, never a real provider), as DES wrote the suite. */
export async function startRealStack(opts: { demoTaming?: boolean } = {}): Promise<Stack> {
  const s = await startStack({ ...opts, env: "test", sandboxPayments: true });
  return { apiUrl: s.api, wsUrl: s.ws, sql: (q: string) => execFileSync("psql", [s.dbUrl, "-Atqc", q]).toString().trim(), stop: s.stop };
}
export const APPEARANCE = { body_type: "body_ph_01", skin_tone: "skin_ph_01", hair_style: "hair_ph_01", hair_color: "color_ph_01", outfit: "outfit_ph_01" };
let n = 0; const uniq = () => `${Date.now().toString(36)}${(n++).toString(36)}`;

export class Player {
  api: Api; rt!: RealtimeClient; accountId = ""; inbox: Array<{ type: string; [k: string]: unknown }> = []; events: BattleEvent[] = []; model = new BattleModel(); seq = 0; diverged = 0; batches = 0;
  constructor(public stack: Stack) { this.api = new ApiClient(stack.apiUrl); }
  async signUp(starter: string | null = "beast_ph_01"): Promise<this> {
    const r = await this.api.register(`g-${uniq()}@guest.hiraya.test`, `pw-${uniq()}-correct-horse`, true); if (!r.ok) throw new Error("register " + r.code);
    this.accountId = String((r.data as { accountId?: string }).accountId);
    const t = await this.api.createTamer(`T${uniq()}`.slice(0, 14), APPEARANCE); if (!t.ok) throw new Error("tamer " + t.code + " " + t.message);
    if (starter) { const c = await this.api.claimStarter(starter); if (!c.ok) throw new Error("starter " + c.code); }
    return this;
  }
  connect(): Promise<void> {
    this.rt = new RealtimeClient(this.stack.wsUrl, () => this.api.accessToken);
    this.rt.autoReconnect = false;
    for (const k of ["battleState", "battleNone", "battleOpened", "battleCancelled", "worldState", "moveOk", "moveReject", "encounterStarted", "serverError", "battleEvents"] as const) {
      this.rt.on(k, ((...a: unknown[]) => { this.inbox.push({ type: k, args: a } as never); }) as never);
    }
    this.rt.on("battleEvents", (_id, ev, view) => { this.events.push(...ev); this.batches++; if (!this.applyView(ev, view)) this.diverged++; });
    return new Promise((res, rej) => { this.rt.on("authenticated", () => res()); this.rt.on("closed", (c, r) => rej(new Error(`closed ${c} ${r}`))); this.rt.open(); });
  }
  applyView(ev: BattleEvent[], view: BattleView): boolean {
    if (this.model.battleId !== view.id || this.model.status === "setup") this.model.load(view);
    else { for (const e of ev) this.model.apply(e); }
    const ok = this.model.matches(view); this.model.sync(view); return ok;
  }
  /** waits for the next message of a kind (from now), or throws */
  next<T = unknown[]>(kind: string, ms = 8000): Promise<T> {
    return new Promise((res, rej) => {
      const t = setTimeout(() => { off(); rej(new Error(`timeout waiting for ${kind}`)); }, ms);
      const map: Record<string, string> = { moveOk: "moveOk", moveReject: "moveReject", worldState: "worldState", encounterStarted: "encounterStarted", battleEvents: "battleEvents", battleOpened: "battleOpened", battleState: "battleState", battleNone: "battleNone", serverError: "serverError", battleCancelled: "battleCancelled" };
      const off = this.rt.on(map[kind] as "moveOk", ((...a: unknown[]) => { clearTimeout(t); off(); res(a as T); }) as never);
    });
  }
  /** one server-confirmed step; resolves with what the server said */
  async step(x: number, y: number): Promise<{ type: "ok" | "reject" | "encounter" | "error"; reason?: string; x?: number; y?: number; msg?: EncounterStart }> {
    const got = new Promise<{ type: "ok" | "reject" | "encounter" | "error"; reason?: string; x?: number; y?: number; msg?: EncounterStart }>((res, rej) => {
      const t = setTimeout(() => { offs.forEach((f) => f()); rej(new Error("step timeout")); }, 8000);
      const offs: Array<() => void> = [
        this.rt.on("moveOk", (xx, yy) => fin({ type: "ok", x: xx, y: yy } as never)), this.rt.on("moveReject", (r, xx, yy) => fin({ type: "reject", reason: r, x: xx, y: yy } as never)),
        this.rt.on("encounterStarted", (m) => fin({ type: "encounter", msg: m } as never)), this.rt.on("serverError", (c) => fin({ type: "error", reason: c } as never)),
      ];
      const fin = (v: never) => { clearTimeout(t); offs.forEach((f) => f()); res(v); };
    });
    this.rt.moveStep(x, y, "step"); return got;
  }
  async world() { const p = this.next<[import("../../src/net/protocol").WorldSnapshot]>("worldState"); this.rt.worldResume("w"); return (await p)[0]; }
  place(x: number, y: number): void { this.stack.sql(`UPDATE tamers SET pos_x = ${x}, pos_y = ${y} WHERE account_id = '${this.accountId}'`); }
  giveItem(item: string, qty: number): void { this.stack.sql(`INSERT INTO inventory (account_id, item_id, qty) VALUES ('${this.accountId}', '${item}', ${qty}) ON CONFLICT (account_id, item_id) DO UPDATE SET qty = EXCLUDED.qty`); }
  close(): void { this.rt?.closeNow(); }

  /** Confirms the pre-battle setup and returns the active view */
  async confirm(setup: BattleView, formation?: Parameters<RealtimeClient["confirmBattle"]>[1]): Promise<BattleView> {
    const p = this.next<[string, BattleEvent[], BattleView]>("battleEvents"); this.rt.confirmBattle(setup.id, formation, "confirm"); const [, ev, view] = await p;
    this.model.load(view); void ev; return view;
  }
  /** Sends one command built from a legal action the server listed, waits for the answer */
  async act(view: BattleView, pick: (legal: LegalAction[], model: BattleModel) => { action: LegalAction; choice?: string } | null): Promise<BattleView> {
    const uid = view.state.current!; const choice = pick(view.legal, this.model); if (!choice) throw new Error("no action chosen");
    const cmd = makeCommand(choice.action, uid, view.state.seq, choice.choice ?? ""); if (!cmd) throw new Error("incomplete command");
    const p = this.next<[string, BattleEvent[], BattleView]>("battleEvents"); const er = this.next<[string, string]>("serverError", 8000).then((e) => { throw new Error(`server refused ${JSON.stringify(cmd)}: ${e[0]} ${e[1]}`); }, () => null); this.rt.sendCommand(view.id, cmd, "cmd"); const [, ev, nv] = await Promise.race([p, er as Promise<never>]);
    void ev; await new Promise((r) => setTimeout(r, 40));        // the gateway closes a connection that sends more than 30 messages a second (a human is far slower)
    return nv;
  }
}
export const firstLegal = (types: string[]) => (legal: LegalAction[]) => { for (const t of types) { const a = legal.find((l) => l.type === t); if (a) return { action: a, choice: pickTarget(a) }; } return null; };
export function pickTarget(a: LegalAction): string | undefined { if ("targets" in a && Array.isArray(a.targets)) return a.targets[0]; if (a.type === "switch") return a.reserve[0]; if (a.type === "reposition") return a.toRows[0]; return undefined; }
export { gameData };
