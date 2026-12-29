// Binds ART's BattleScene to the server: snapshots and events in, commands out. The scene draws; the server decides.
// Rules for this file: it offers ONLY actions the server listed as legal, it never computes a result, and after every batch of events it snaps the display to the server's snapshot.
import type Phaser from "phaser";
import type { BattleScene } from "./BattleScene";
import type { BattleView, LegalAction } from "../net/protocol";
import { makeCommand } from "../net/realtime";
import { actionGroups, BattleModel, effectiveness } from "./model";
import { toPresentationEvents, toPresentationView } from "./adapter";
import type { CardView } from "./presentation";
import { services } from "../services";
import { nameOf } from "../data/names";
import { errorText } from "../world/reasons";
import { str } from "../data/gamedata";
import { canAdd, missingPick, needs, queueCost, resolveTarget, type CardOpt, type Needs } from "./combo_queue";

export class LiveBattle {
  private model = new BattleModel(); private view: BattleView; private offs: Array<() => void> = []; private playing = false; private queue: Array<() => Promise<void>> = []; private asking = false; private hint30 = false;
  // ---- combo queue (P1 combo battles): the player builds the turn first, then Confirm sends the cards one by one (the server runs each; nothing is spent before Confirm) ----
  private cq: string[] = []; private cqUid = ""; private cqSeq = -1; private picks = { enemy: null as string | null, ally: null as string | null }; private running = false; private errored = false;
  private get comboMode(): boolean { return this.view.state.rules === "combo_p1"; }
  private sideOf = (uid: string): "player" | "enemy" | undefined => this.view.state.units[uid]?.side;
  private opts(): CardOpt[] { const out: CardOpt[] = []; for (const a of this.view.legal) if (a.type === "card") out.push({ id: a.cardId, cost: this.view.cardRules?.[a.cardId]?.cost ?? services.data.cards[a.cardId]?.cost ?? 0, targets: a.targets as string[] | "auto" }); return out; }
  private queued(): CardOpt[] { const o = this.opts(); return this.cq.map((id) => o.find((x) => x.id === id)).filter((x): x is CardOpt => !!x); }
  private cqNeeds(): Needs { return needs(this.queued(), this.sideOf); }
  private effPicks(): { enemy: string | null; ally: string | null } { const n = this.cqNeeds(); return { enemy: this.picks.enemy && n.enemy?.includes(this.picks.enemy) ? this.picks.enemy : n.enemy?.length === 1 ? n.enemy[0]! : null, ally: this.picks.ally && n.ally?.includes(this.picks.ally) ? this.picks.ally : n.ally?.length === 1 ? n.ally[0]! : null }; }
  /** The queue belongs to one Beast's turn at one server state: anything else (a new turn, a reconnect) clears it. */
  private cqCheck(): void { if (this.running) return; const st = this.view.state; if (this.cq.length && (this.cqUid !== st.current || this.cqSeq !== st.seq)) this.cqClear(); }
  private cqClear(): void { this.cq = []; this.picks = { enemy: null, ally: null }; this.scene.setCombo(null); this.scene.setComboTargets([], null, () => undefined); }
  private cqShow(): void {
    const o = this.opts(), q = this.queued(), cur = this.view.state.current ? this.view.state.units[this.view.state.current] : undefined, ap = cur?.ap ?? 0;
    this.scene.setCombo({ order: this.cq, fit: o.filter((c) => canAdd(q, c, ap, this.sideOf)).map((c) => c.id), cost: queueCost(q), ap });
    const n = this.cqNeeds(), eff = this.effPicks(), mp = missingPick(n, eff);
    const side = mp ?? (n.enemy && n.enemy.length > 1 ? "enemy" : n.ally && n.ally.length > 1 ? "ally" : null);
    const cand = side === "enemy" ? n.enemy ?? [] : side === "ally" ? n.ally ?? [] : [];
    this.scene.setComboTargets(cand, side === "enemy" ? eff.enemy : side === "ally" ? eff.ally : null, (id) => { if (side === "enemy") this.picks.enemy = id; else this.picks.ally = id; this.cqShow(); this.offer(); });
  }
  private cqToggle(c: CardView): void {
    const o = this.opts(), card = o.find((x) => x.id === c.id); if (!card) return;
    const st = this.view.state; this.cqUid = st.current ?? ""; this.cqSeq = st.seq;
    if (this.cq.includes(c.id)) this.cq = this.cq.filter((x) => x !== c.id);
    else { const cur = st.current ? st.units[st.current] : undefined; if (!canAdd(this.queued(), card, cur?.ap ?? 0, this.sideOf)) return; this.cq.push(c.id); }
    if (this.cq.length === 0) { this.cqClear(); this.offer(); return; }
    this.cqShow(); this.offer();
  }
  /** Waits until the server has answered the last command and the screen has played it (or the server refused it). */
  private async settled(seq0: number): Promise<boolean> {
    for (let i = 0; i < 400; i++) { if (this.errored) return false; if (this.view.state.seq !== seq0 && !this.playing && this.queue.length === 0) return true; await new Promise((r) => setTimeout(r, 50)); }
    return false;
  }
  private async confirm(): Promise<void> {
    if (this.running || this.cq.length === 0) return;
    const n = this.cqNeeds(), eff = this.effPicks(); if (missingPick(n, eff)) { this.scene.setTicker("Tap a target first."); return; }
    const plan = [...this.cq], picks = { ...eff }; this.running = true; this.errored = false; this.scene.setActions([]); this.scene.lockCards();
    try {
      const uid = this.view.state.current;
      for (const id of plan) {
        if (this.view.status !== "active" || this.view.state.current !== uid) break;   // the turn or the battle is over: the rest of the plan is dropped
        const a = this.view.legal.find((x) => x.type === "card" && x.cardId === id); if (!a || a.type !== "card") { this.scene.setTicker("A card could not be played any more: the combo stopped."); break; }
        const opt: CardOpt = { id, cost: 0, targets: a.targets as string[] | "auto" }, t = resolveTarget(opt, picks, this.sideOf); if (!t) break;   // a fainted foe: the next valid one of the same side
        const seq0 = this.view.state.seq; this.send(a, t); if (!(await this.settled(seq0))) break;
      }
    } finally { this.running = false; this.cqClear(); this.offer(); }
  }
  /** every command this binding sent, for tests and evidence */
  sent: Array<{ type: string; seq: number }> = [];
  constructor(private scene: BattleScene, view: BattleView, private done: (view: BattleView) => void) {
    this.view = view; this.model.load(view);
    const rt = services.rt;
    scene.onCard = (c) => void this.card(c); scene.onAction = (id) => void this.action(id);
    scene.onEnd = () => this.done(this.view);
    this.offs.push(
      rt.on("battleEvents", (id, events, v) => { if (id !== view.id) return; this.enqueue(async () => { const before = this.model; const script = toPresentationEvents(events, v, before, services.data); this.model = new BattleModel(); this.model.load(v); this.view = v; await scene.play(script); if (v.status !== "ended") { scene.sync(toPresentationView(v, services.data)); this.offer(); this.round30(v); } }); }),
      rt.on("battleState", (v) => { if (v.id !== view.id || v.status !== "active") return; this.view = v; this.model.load(v); scene.sync(toPresentationView(v, services.data)); this.offer(); }),
      rt.on("reconnected", () => rt.resume("resume")),
      rt.on("serverError", (code) => {
        if (this.view.status !== "active") return;
        // the encounter is gone on the server (expired / not found): leave the battle and give the Tamer back, never loop on the same refused action
        if (code === "encounter_expired" || code === "not_found") { scene.game.events.emit("battle-abort", code); return; }
        this.errored = true; scene.setTicker(errorText(code)); this.offer();
      }),
    );
    scene.events.once("shutdown", () => { this.offs.forEach((o) => o()); this.offs = []; });
    scene.setView(toPresentationView(view, services.data)); this.offer();
  }
  private enqueue(f: () => Promise<void>): void { this.queue.push(f); void this.pump(); }
  private async pump(): Promise<void> { if (this.playing) return; this.playing = true; while (this.queue.length) await this.queue.shift()!(); this.playing = false; }
  private round30(v: BattleView): void { if (this.hint30 || v.state.kind !== "wild" || v.state.round < 30) return; this.hint30 = true; const t = str(services.data, "ui.hint.round30", services.allowProposed); if (t) this.scene.setTicker(t); }

  /** Offer exactly the server's legal actions for the unit whose turn it is (or nothing). */
  offer(): void {
    const st = this.view.state; const cur = st.current ? st.units[st.current] : undefined; const mine = this.view.status === "active" && cur?.side === "player" && this.view.legal.length > 0;
    this.cqCheck();
    if (!mine) { this.scene.setActions([]); return; }
    this.cqCheck();
    const g = actionGroups(this.view.legal); const a: Array<{ id: string; label: string; kind?: "primary" | "secondary" | "danger" }> = [];
    if (this.comboMode && this.cq.length > 0) { const ok = !missingPick(this.cqNeeds(), this.effPicks()); a.push({ id: "confirm", label: ok ? `Confirm (${this.cq.length})` : "Pick a target", kind: "primary" }, { id: "cancel", label: "Cancel" }); this.scene.setActions(a); return; }
    if (g.endTurn) a.push({ id: "end_turn", label: "End Turn", kind: "primary" });   // combo test battles: after a card the same slot ends the turn
    if (g.wait) a.push({ id: "wait", label: "Wait" });   // D-DES-097: Wait replaces Basic Attack and Defend
    if (g.capsule) a.push({ id: "capsule", label: `Capsule (${st.capsules})` });
    if (g.switchTo.length) a.push({ id: "switch", label: "Switch" }); if (g.reposition.length) a.push({ id: "move", label: "Move" });
    if (g.flee) a.push({ id: "flee", label: "Flee", kind: "danger" });
    this.scene.setActions(a);
  }
  private legal<T extends LegalAction["type"]>(type: T): Extract<LegalAction, { type: T }> | undefined { return this.view.legal.find((x) => x.type === type) as Extract<LegalAction, { type: T }> | undefined; }
  private send(a: LegalAction, choice = ""): void {
    const uid = this.view.state.current; if (!uid) return; const cmd = makeCommand(a, uid, this.view.state.seq, choice); if (!cmd) return;
    this.sent.push({ type: cmd.type, seq: cmd.seq }); this.scene.setActions([]); this.scene.lockCards(); services.rt.sendCommand(this.view.id, cmd, "cmd");
  }
  private async choose(targets: string[] | "auto", prompt: string, cardId?: string): Promise<string | "auto" | null> { if (targets === "auto") return "auto"; if (targets.length === 1) return targets[0]!; return this.scene.pickTarget(targets, prompt, this.marks(targets, cardId)); }
  /** Strong / Resisted per candidate for a damaging card (the server's own attack table, shown BEFORE the pick; D-DES-097). */
  private marks(targets: string[], cardId?: string): Record<string, "strong" | "resisted" | "neutral"> {
    const c = cardId ? services.data.cards[cardId] : undefined; const out: Record<string, "strong" | "resisted" | "neutral"> = {};
    if (!c || c.element === "none" || !(c.effect_words?.[0] ?? "").startsWith("Hits")) return out;
    for (const t of targets) { const u = this.view.state.units[t]; if (!u || u.side === "player") continue; const mod = services.data.attackTable.matrix[c.element]?.[u.element]; if (mod !== undefined) out[t] = effectiveness(mod); }
    return out;
  }
  async card(c: CardView): Promise<void> {
    if (this.running) return;
    if (this.comboMode) { if (this.asking) return; this.cqToggle(c); return; }
    if (this.asking) return; const a = this.view.legal.find((x) => x.type === "card" && x.cardId === c.id); if (!a || a.type !== "card") return;
    this.asking = true; try { const t = await this.choose(a.targets, "Choose a target", a.cardId); if (t) { if (t !== "auto" && Array.isArray(a.targets)) { const mk = this.marks(a.targets, a.cardId)[t]; if (mk) this.scene.badgeCard(c.id, mk); } this.send(a, t === "auto" ? "" : t); } else this.offer(); } finally { this.asking = false; }
  }
  async action(id: string): Promise<void> {
    if (id === "confirm") { void this.confirm(); return; }
    if (id === "cancel") { this.cqClear(); this.offer(); return; }
    if (this.asking) return; this.asking = true;
    try {
      if (id === "wait") { const a = this.legal("wait"); if (a) this.send(a); }
      else if (id === "end_turn") { const a = this.legal("end_turn"); if (a) this.send(a); }
      else if (id === "flee") { const a = this.legal("flee"); if (a) this.send(a); }
      else if (id === "capsule") { const a = this.legal("capsule"); if (!a) return; const t = await this.choose(a.targets, "Throw at which Beast?"); if (t && t !== "auto") this.send(a, t); else this.offer(); }
      else if (id === "switch") { const a = this.legal("switch"); if (!a) return; const t = await this.scene.pickOption(a.reserve.map((r) => ({ id: r, label: `${nameOf(this.view.state.units[r]?.speciesId ?? "")} (${this.view.state.units[r]?.hp ?? 0} HP)` })), "Swap in which Beast?"); if (t) this.send(a, t); else this.offer(); }
      else if (id === "move") { const a = this.legal("reposition"); if (!a) return; const t = await this.scene.pickOption(a.toRows.map((r) => ({ id: r, label: `Move to the ${r} row` })), "Move to which row?"); if (t) this.send(a, t); else this.offer(); }
    } finally { this.asking = false; }
  }
}
export type { Phaser };
