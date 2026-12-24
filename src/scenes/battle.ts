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

interface Init { view: BattleView; flow: BattleFlow; beastsBefore: Map<string, number>; done: () => void }
const W = 1280, H = 720;
const fast = new URLSearchParams(location.search).get("fast") === "1";

export class BattleScene extends Phaser.Scene {
  private m!: BattleModel; private init0!: Init; private g!: Phaser.GameObjects.Graphics; private texts: Phaser.GameObjects.Text[] = []; private log: string[] = []; private bar!: HTMLElement; private logEl!: HTMLElement;
  private playing = false; private pending: Array<{ ev: BattleEvent[]; view: BattleView }> = []; private offs: Array<() => void> = []; private target: ((uid: string) => void) | null = null; private hintShown = false; private lastView!: BattleView;
  constructor() { super("battle"); }
  init(d: Init): void { this.init0 = d; }

  create(): void {
    const { view, flow } = this.init0; this.m = flow.model; this.m.load(view); this.lastView = view; this.g = this.add.graphics();
    this.add.rectangle(W / 2, H / 2, W, H, 0x182028).setDepth(-1);
    this.bar = h("div", { style: "position:absolute;left:0;right:0;bottom:0;padding:8px;background:#141a20;display:flex;gap:8px;flex-wrap:wrap;pointer-events:auto;justify-content:center", "data-testid": "action-bar" });
    this.logEl = h("div", { style: "position:absolute;left:8px;top:8px;width:300px;max-height:34%;overflow:hidden;font-size:13px;color:#cfd8de;pointer-events:none;background:#00000066;padding:6px", "data-testid": "battle-log" });
    document.getElementById("ui")!.append(this.bar, this.logEl);
    this.offs.push(services.rt.on("battleEvents", (id, ev, v) => { if (id === view.id) { this.pending.push({ ev, view: v }); void this.drain(); } }), services.rt.on("battleState", (v) => { if (v.id === view.id && v.status === "active") { this.m.sync(v); this.lastView = v; this.draw(); this.renderBar(); } }),
      services.rt.on("reconnected", () => services.rt.resume("resume")), services.rt.on("serverError", (c) => { this.say(errorText(c)); this.renderBar(); }));
    this.events.once("shutdown", () => { this.offs.forEach((o) => o()); this.bar.remove(); this.logEl.remove(); });
    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => { if (!this.target) return; const uid = this.unitAt(p.x, p.y); if (uid && this.m.units[uid]?.side === "enemy") this.target(uid); });
    this.draw(); this.renderBar(); this.say(`Round ${this.m.round}`);
    (window as unknown as { __hirayaBattle?: unknown }).__hirayaBattle = { scene: this, model: this.m };
  }
  private say(t: string): void { if (!t) return; this.log.push(t); this.log = this.log.slice(-9); this.logEl.replaceChildren(...this.log.map((l) => h("div", {}, l))); }
  private slotPos(side: "player" | "enemy", row: number): { x: number; y: number } { const col = side === "player" ? 330 - row * 70 : 950 + row * 70; return { x: col, y: 250 + row * 110 }; }
  private unitAt(px: number, py: number): string | null { for (const side of ["player", "enemy"] as const) for (const [i, r] of ROWS.entries()) { const uid = this.m.rows[side][r]; if (!uid) continue; const p = this.slotPos(side, i); if (Math.abs(px - p.x) < 90 && Math.abs(py - p.y) < 50) return uid; } return null; }

  private draw(): void {
    this.g.clear(); this.texts.forEach((t) => t.destroy()); this.texts = [];
    const t = (x: number, y: number, s: string, size = 16, color = "#e8edf0") => this.texts.push(this.add.text(x, y, s, { fontSize: `${size}px`, color, align: "center" }).setOrigin(0.5));
    t(W / 2, 22, `Round ${this.m.round}  ·  Capsules ${this.m.capsules}${this.m.kind === "wild" ? "  ·  Wild" : this.m.kind === "npc" ? "  ·  Tamer battle" : ""}`, 20);
    for (const side of ["player", "enemy"] as const) for (const [i, r] of ROWS.entries()) {
      const uid = this.m.rows[side][r]; const p = this.slotPos(side, i); this.g.lineStyle(1, 0x3a4852, 1).strokeRect(p.x - 90, p.y - 50, 180, 100); if (!uid) continue; const u = this.m.units[uid]!;
      const active = this.m.current === uid; this.g.fillStyle(side === "player" ? 0x2b4a38 : 0x4a2f2f, 1).fillRect(p.x - 88, p.y - 48, 176, 96); if (active) this.g.lineStyle(3, 0xffe27a, 1).strokeRect(p.x - 90, p.y - 50, 180, 100);
      t(p.x, p.y - 34, `${nameOf(u.species)} Lv ${u.level}`, 15); const pc = u.maxHp ? u.hp / u.maxHp : 0; this.g.fillStyle(0x0c1014, 1).fillRect(p.x - 80, p.y - 20, 160, 10); this.g.fillStyle(pc > 0.5 ? 0x5aa56f : pc > 0.25 ? 0xd7b13a : 0xd75a3a, 1).fillRect(p.x - 80, p.y - 20, 160 * pc, 10);
      t(p.x, p.y - 2, `HP ${u.hp}/${u.maxHp}`, 13); if (side === "player") t(p.x, p.y + 14, `AP ${u.ap}/${u.maxAp}`, 13, "#9fd0ff"); t(p.x, p.y + 32, [...u.statuses.map((s) => `${s.replace("status_", "")}${u.statusTurns[s] ? ":" + u.statusTurns[s] : ""}`), u.defending ? "guard" : ""].filter(Boolean).join(" "), 12, "#ffcf8a");
      if (this.target && side === "enemy") this.g.lineStyle(2, 0xff6a6a, 1).strokeRect(p.x - 92, p.y - 52, 184, 104);
    }
  }

  // ---- event playback: moves the display forward one event at a time, then snaps to the server snapshot ---------------------------------------------------------
  private async drain(): Promise<void> {
    if (this.playing) return; this.playing = true; this.bar.replaceChildren();
    while (this.pending.length) {
      const { ev, view } = this.pending.shift()!;
      for (const e of ev) { this.m.apply(e); const line = this.m.describe(e); if (line) this.say(this.annotate(e, line)); this.draw(); if (!fast) await new Promise((r) => setTimeout(r, e.type === "damage" || e.type === "faint" ? 450 : 200)); }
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
    this.bar.replaceChildren(); this.target = null; if (this.m.status === "ended" || !isPlayerTurn(this.m)) { this.bar.append(h("span", { class: "muted" }, this.m.result ? "" : "Waiting for the other side...")); return; }
    const uid = this.m.current; const u = this.m.units[uid]!; const g = actionGroups(this.m.legal); const d = services.data; const seq = this.lastView.state.seq;
    this.bar.append(h("span", { class: "muted", style: "align-self:center" }, `${nameOf(u.species)} · AP ${u.ap}`));
    const send = (a: LegalAction, choice = "") => { const c = makeCommand(a, uid, seq, choice); if (!c) return; this.bar.replaceChildren(h("span", { class: "muted" }, "...")); services.rt.sendCommand(this.lastView.id, c, "cmd"); };
    const pickTarget = (a: LegalAction & { targets: string[] | "auto" }) => { if (a.targets === "auto") { send(a); return; } if (a.targets.length === 1) { send(a, a.targets[0]!); return; } this.say("Choose a target."); this.bar.replaceChildren(...a.targets.map((tid) => button(`${nameOf(this.m.units[tid]!.species)} (${this.m.units[tid]!.hp} HP)`, () => send(a, tid), "", `target-${tid}`)), button("Back", () => this.renderBar())); this.target = (tid) => { if (a.targets !== "auto" && a.targets.includes(tid)) send(a, tid); }; this.draw(); };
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
