import Phaser from "phaser";
import { services } from "../services";
import { actionGroups, BattleModel, effectiveness, endText, isPlayerTurn } from "../battle/model";
import { makeCommand } from "../net/realtime";
import { ROWS, type BattleEvent, type BattleView, type LegalAction } from "../net/protocol";
import { button, h, openPanel } from "../ui/dom";
import { nameOf } from "../data/names";
import { errorText } from "../world/reasons";
import { matchup, str } from "../data/gamedata";
import type { BattleFlow } from "../battle/flow";
import { BattleArt } from "../art/BattleArt";
import { decorateActionBar } from "../art/theme";

interface Init { view: BattleView; flow: BattleFlow; beastsBefore: Map<string, number>; done: () => void }
const fast = new URLSearchParams(location.search).get("fast") === "1";

export class BattleScene extends Phaser.Scene {
  private m!: BattleModel; private init0!: Init; private art!: BattleArt; private hud!: HTMLElement; private logBtn!: HTMLElement; private targetIds: string[] | null = null; private log: string[] = []; private bar!: HTMLElement; private logEl!: HTMLElement;
  private playing = false; private pending: Array<{ ev: BattleEvent[]; view: BattleView }> = []; private offs: Array<() => void> = []; private target: ((uid: string) => void) | null = null; private hintShown = false; private lastView!: BattleView;
  constructor() { super("battle"); }
  init(d: Init): void { this.init0 = d; }

  create(): void {
    const { view, flow } = this.init0; this.m = flow.model; this.m.load(view); this.lastView = view;
    this.art = new BattleArt(this, () => this.dockHeight());
    this.bar = h("div", { class: "action-bar", "data-testid": "action-bar" });
    this.logEl = h("div", { class: "battle-log", "data-testid": "battle-log" });                   // ART: the log is hidden until the player opens it, so it never covers the stage
    this.hud = h("div", { class: "battle-hud", "data-testid": "battle-hud" });
    this.logBtn = h("button", { class: "log-toggle", type: "button", "data-testid": "log-toggle" }, "Log"); this.logBtn.addEventListener("click", () => this.logEl.classList.toggle("show"));
    document.getElementById("ui")!.append(this.bar, this.logEl, this.hud, this.logBtn); this.sizeBar(); decorateActionBar(this.bar);
    this.offs.push(services.rt.on("battleEvents", (id, ev, v) => { if (id === view.id) { this.pending.push({ ev, view: v }); void this.drain(); } }), services.rt.on("battleState", (v) => { if (v.id === view.id && v.status === "active") { this.m.sync(v); this.lastView = v; this.draw(); this.renderBar(); } }),
      services.rt.on("reconnected", () => services.rt.resume("resume")), services.rt.on("serverError", (c) => { this.say(errorText(c)); this.renderBar(); }));
    this.scale.on("resize", this.onResize); document.getElementById("ui")!.classList.add("in-battle");
    this.events.once("shutdown", () => { this.offs.forEach((o) => o()); this.scale.off("resize", this.onResize); this.art.destroy(); document.getElementById("ui")!.classList.remove("in-battle"); this.bar.remove(); this.logEl.remove(); this.hud.remove(); this.logBtn.remove(); });
    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => { if (!this.target) return; const uid = this.art.unitAt(p.x, p.y); if (uid && this.m.units[uid]?.side === "enemy") this.target(uid); });
    this.art.load(this.m); this.draw(); this.renderBar(); this.say(`Round ${this.m.round}`);
    (window as unknown as { __hirayaBattle?: unknown }).__hirayaBattle = { scene: this, model: this.m };
  }
  private say(t: string): void { if (!t) return; this.log.push(t); this.log = this.log.slice(-9); this.logEl.replaceChildren(...this.log.map((l) => h("div", {}, l))); }
  /** Height reserved for the action dock (a share of the screen), so the stage above it can be laid out without ever being covered. */
  private dockHeight(): number { return Math.round(Phaser.Math.Clamp(this.scale.height * 0.21, this.scale.height < 460 ? 92 : 112, 230)); }
  private sizeBar(): void { this.bar.style.height = `${this.dockHeight()}px`; }
  private onResize = (): void => { this.sizeBar(); this.draw(); };
  private draw(): void {
    this.art.sync(this.m);
    this.art.setTargetable(this.target && this.targetIds ? this.targetIds : null);
    this.hud.textContent = `Round ${this.m.round}  ·  Capsules ${this.m.capsules}${this.m.kind === "wild" ? "  ·  Wild Beast" : this.m.kind === "npc" ? "  ·  Tamer battle" : ""}`;
  }

  // ---- event playback: moves the display forward one event at a time, then snaps to the server snapshot ---------------------------------------------------------
  private async drain(): Promise<void> {
    if (this.playing) return; this.playing = true; this.bar.replaceChildren();
    while (this.pending.length) {
      const { ev, view } = this.pending.shift()!;
      for (const e of ev) { this.m.apply(e); const line = this.m.describe(e); if (line) this.say(this.annotate(e, line)); if (fast) this.draw(); else await this.art.animate(e); }
      this.m.sync(view); this.lastView = view; this.draw();
    }
    this.playing = false;
    if (this.lastView.status === "ended") { void this.finish(this.lastView); return; }
    this.hintRound30(); this.renderBar();
  }
  private annotate(e: BattleEvent, line: string): string {
    if (e.type === "damage") { const k = effectiveness(e.elementMod); return line + (k === "strong" ? " (strong!)" : k === "resisted" ? " (resisted)" : "") + (e.defending ? " (defending)" : "") + (e.guarded ? " (guarded)" : ""); }
    if (e.type === "capture_attempt") return `${line} (${e.chance}% chance)`; return line;
  }
  private hintRound30(): void { if (this.hintShown || this.m.kind !== "wild" || this.m.round < 30) return; this.hintShown = true; const t = str(services.data, "ui.hint.round30", services.allowProposed); if (t) this.say(t); }

  // ---- action bar: only what the server listed as legal -----------------------------------------------------------------------------------------------------------------------------
  private renderBar(): void {
    this.bar.replaceChildren(); this.target = null; this.targetIds = null; this.art.setTargetable(null); if (this.m.status === "ended" || !isPlayerTurn(this.m)) { this.bar.append(h("span", { class: "muted" }, this.m.result ? "" : "Waiting for the other side...")); return; }
    const uid = this.m.current; const u = this.m.units[uid]!; const g = actionGroups(this.m.legal); const d = services.data; const seq = this.lastView.state.seq;
    this.bar.append(h("span", { class: "muted", style: "align-self:center" }, `${nameOf(u.species)} · AP ${u.ap}`));
    const send = (a: LegalAction, choice = "") => { const c = makeCommand(a, uid, seq, choice); if (!c) return; this.bar.replaceChildren(h("span", { class: "muted" }, "...")); services.rt.sendCommand(this.lastView.id, c, "cmd"); };
    const pickTarget = (a: LegalAction & { targets: string[] | "auto" }) => { if (a.targets === "auto") { send(a); return; } if (a.targets.length === 1) { send(a, a.targets[0]!); return; } this.say("Choose a target."); this.bar.replaceChildren(...a.targets.map((tid) => button(`${nameOf(this.m.units[tid]!.species)} (${this.m.units[tid]!.hp} HP)`, () => send(a, tid), "", `target-${tid}`)), button("Back", () => this.renderBar())); this.target = (tid) => { if (a.targets !== "auto" && a.targets.includes(tid)) send(a, tid); }; this.targetIds = a.targets; this.draw(); };
    for (const c of g.cards) { const cd = d.cards[c.cardId]; const foe = Object.values(this.m.units).find((x) => x.side === "enemy" && !x.fainted); const mu = cd && foe ? matchup(d, cd.element, foe.element) : 100; const eff = mu > 100 ? " ▲" : mu < 100 ? " ▼" : ""; this.bar.append(button(`${nameOf(c.cardId)} (${cd?.cost ?? "?"} AP)${eff}`, () => pickTarget(c), "primary", `card-${c.cardId}`)); }
    if (g.basic) { const b = g.basic; this.bar.append(button("Basic Attack", () => pickTarget(b), "", "basic-attack")); }
    if (g.defend) this.bar.append(button("Defend", () => send({ type: "defend" }), "", "defend"));
    if (g.capsule) { const c = g.capsule; this.bar.append(button(`Use Capsule (${this.m.capsules})`, () => { if (c.targets.length === 1) send(c, c.targets[0]!); else { this.bar.replaceChildren(...c.targets.map((tid) => button(nameOf(this.m.units[tid]!.species), () => send(c, tid), "", `capsule-${tid}`)), button("Back", () => this.renderBar())); } }, "", "capsule")); }
    if (g.switchTo.length) { const sw = g.switchTo; this.bar.append(button("Switch", () => this.bar.replaceChildren(...sw.map((rid) => button(`${nameOf(this.m.units[rid]!.species)} (${this.m.units[rid]!.hp} HP)`, () => send({ type: "switch", reserve: sw }, rid), "", `switch-${rid}`)), button("Back", () => this.renderBar())), "", "switch")); }
    if (g.reposition.length) { const rp = g.reposition; this.bar.append(button("Move", () => this.bar.replaceChildren(...rp.map((row) => button(row, () => send({ type: "reposition", toRows: rp }, row), "", `move-${row}`)), button("Back", () => this.renderBar())), "", "move")); }
    if (g.flee) this.bar.append(button("Flee", () => send({ type: "flee" }), "danger", "flee"));
  }

  // ---- result -----------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  private async finish(v: BattleView): Promise<void> {
    const r = v.result!; this.bar.replaceChildren(); const p = openPanel(endText(r), "battle-result"); const lines: string[] = [];
    const beasts = (await services.api.beasts()).data?.beasts ?? [];
    if (r.rewards && r.rewards.expEach > 0) { for (const id of r.rewards.recipients) { const b = beasts.find((x) => x.id === id) ?? beasts.find((x) => x.id === v.state.units[id]?.ref); if (b) lines.push(`${nameOf(b.speciesId)} gained ${r.rewards.expEach} EXP.`); } }
    for (const b of beasts) { const was = this.init0.beastsBefore.get(b.id); if (was !== undefined && b.level > was) lines.push(`${nameOf(b.speciesId)} reached Level ${b.level}.`); }
    if (r.outcome === "captured" && r.captured) lines.push(`Captured ${nameOf(r.captured.speciesId)}! It must be tamed before it can join a battle.`);
    if (r.outcome === "fled") lines.push("You got away safely. No EXP earned.");
    if (r.outcome === "draw") lines.push("The fight was a stalemate. No EXP earned.");
    if (r.outcome === "defeat") lines.push("All your Beasts have fainted. Fainted Beasts recover at the Tamer Center. It is free.");
    if (r.outcome === "victory" && this.m.kind === "npc") lines.push("You won the Tamer battle.");
    p.body.append(h("div", { "data-testid": "result-lines" }, ...lines.map((l) => h("div", {}, l))), button("Continue", () => { p.close(); this.init0.done(); }, "primary", "continue"));
  }
}
