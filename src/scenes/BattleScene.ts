import Phaser from "phaser";
import { button, C, panel, registry, text, W, H, type Button, type Pressable } from "../ui/kit.ts";
import { sessionOf } from "./common.ts";
import { nameOf } from "../util/names.ts";
import { makeCommand } from "../net/realtime.ts";
import { endText, ROUND30_HINT, resultLines } from "../util/result.ts";
import { errorText } from "../util/errors.ts";
import { BattleModel } from "../rules/battle_model.ts";
import type { BattleEvent, BattleView, LegalAction } from "../net/protocol.ts";
import { BASIC_ATTACK_ID, toStageEvents, toStageView } from "../art/battle/adapter.ts";
import type { BattleStage } from "../art/battle/BattleStage.ts";
import type { CardView } from "../art/battle/view.ts";

type Batch = { id: string; events: BattleEvent[]; view: BattleView };

/** The battle CONTROLLER (ENG shell). Composition: DES's BattleModel (display state from the server snapshot + events) -> ART's BattleStage (renderer, scene "BattleStage" underneath) through
 *  the pure adapter in src/art/battle/adapter.ts. The server's snapshot is the truth: after every batch the display snaps to it. This scene owns only the log, the non-card actions
 *  (defend, capsule, switch, flee), target choice, the command round-trip and the result panel. The client never computes damage, order, capture odds or results. */
export class BattleScene extends Phaser.Scene {
  private model = new BattleModel(); private view!: BattleView; private battleId = ""; private npcId = ""; private queue: Batch[] = []; private busy = false; private sending = false; private gen = 0;
  private act: Phaser.GameObjects.GameObject[] = []; private cardPress: Pressable[] = []; private logLines: string[] = []; private logText!: Phaser.GameObjects.Text; private statusText!: Phaser.GameObjects.Text;
  private infoText!: Phaser.GameObjects.Text; private before: any[] = []; private offs: (() => void)[] = []; private hint30 = false; private stage!: BattleStage; private ended = false;
  /** debug hook (E2E): 0 skips the presentation (snapshot only), n > 0 scales animation time */
  speedScale = 1;
  constructor() { super("Battle"); }
  init(d: { battleId: string; events: BattleEvent[]; view: BattleView; npcId?: string }): void {
    this.npcId = d.npcId ?? ""; this.battleId = d.battleId; this.view = d.view; this.queue = []; this.logLines = []; this.hint30 = false; this.busy = false; this.sending = false; this.gen++; this.ended = false; this.act = []; this.cardPress = [];
  }
  async create(): Promise<void> {
    const ses = sessionOf(this), rt = ses.rt;
    this.model = new BattleModel(); this.model.load(this.view);
    this.scene.launch("BattleStage", { view: toStageView(this.model, ses.data) }); this.scene.bringToTop();
    this.stage = this.scene.get("BattleStage") as BattleStage; await this.waitStage();
    this.stage.onCard = (c) => this.pickCard(c);
    this.statusText = text(this, 24, 12, "", 24, C.text, { backgroundColor: "#0e182099", padding: { x: 10, y: 4 } }).setDepth(10);
    this.infoText = text(this, W - 24, 12, "", 20, C.text, { backgroundColor: "#0e182099", padding: { x: 10, y: 4 } }).setOrigin(1, 0).setDepth(10);
    panel(this, 16, 52, 470, 134, 0x0e1820, 0.7).setDepth(9); this.logText = text(this, 26, 58, "", 17, C.text, { wordWrap: { width: 450 }, lineSpacing: 2 }).setDepth(10);
    const b = await ses.api.beasts(); this.before = b.ok ? b.data.beasts : [];
    this.offs.push(
      rt.on("battleEvents", (id, events, view) => { if (id !== this.battleId) return; this.sending = false; this.queue.push({ id, events, view }); void this.pump(); }),
      rt.on("battleState", (view) => { if (view.id !== this.battleId) return; this.gen++; this.queue = []; this.busy = false; this.sending = false; this.view = view; this.model.sync(view); this.resync(); this.after(); }),
      rt.on("serverError", (code, _m, ref) => { if (ref !== "cmd") return; this.busy = false; this.sending = false; this.setStatus(errorText(code)); rt.resume("resume"); }),
      rt.on("reconnected", () => rt.resume("resume")),
    );
    this.events.once("shutdown", () => { this.offs.splice(0).forEach((o) => o()); this.clearCardPress(); this.scene.stop("BattleStage"); });
    this.resync(); this.after();
  }
  private waitStage(): Promise<void> { return new Promise((res) => { const poll = () => (this.stage?.ready ? res() : void this.time.delayedCall(30, poll)); poll(); }); }

  // ---- model -> stage ----
  private resync(): void { this.stage.setView(toStageView(this.model, sessionOf(this).data)); this.stage.onCard = (c) => this.pickCard(c); this.registerCards(); this.updateInfo(); }
  private updateInfo(): void { const st = this.view?.state; if (st) this.infoText.setText(`Round ${st.round} · Capsules: ${this.model.capsules}`); }
  private registerCards(): void {
    this.clearCardPress(); const hand = toStageView(this.model, sessionOf(this).data).hand;
    for (const c of hand) { const p: Pressable = { caption: c.name, press: () => { if (c.playable) this.pickCard(c); }, enabled: () => c.playable && !this.busy && !this.sending, shown: () => this.scene.isActive() }; registry.add(p); this.cardPress.push(p); }
  }
  private clearCardPress(): void { for (const p of this.cardPress) registry.delete(p); this.cardPress = []; }

  private async pump(): Promise<void> {
    if (this.busy) return; const item = this.queue.shift(); if (!item) return; if (item.id !== this.battleId) return void this.pump();
    this.busy = true; const gen = this.gen; this.clearActions(); this.setStatus("...");
    const d = sessionOf(this).data;
    const stageEvents = toStageEvents(item.events, this.model, d);
    for (const e of item.events) { const t = this.model.describe(e); if (t) this.addLog(t); this.model.apply(e); }
    if (this.speedScale > 0) { this.stage.tweens.timeScale = 1 / this.speedScale; this.stage.time.timeScale = 1 / this.speedScale; await this.stage.play(stageEvents); }
    if (gen !== this.gen) return;
    this.view = item.view; this.model.sync(item.view);
    if (item.view.status !== "ended" && !item.view.result) this.resync(); else this.updateInfo();
    this.busy = this.queue.length > 0; if (!this.busy) this.after(); else void this.pump();
  }

  // ---- actions ----
  private setStatus(t: string): void { this.statusText.setText(t); }
  private addLog(t: string): void { this.logLines.push(t); this.logLines = this.logLines.slice(-5); this.logText.setText(this.logLines.join("\n")); }
  private clearActions(): void { this.act.splice(0).forEach((o) => o.destroy()); }
  private after(): void {
    this.clearActions(); if (!this.view || this.ended) return;
    if (this.view.result) { this.ended = true; return void this.showResult(this.view.result); }
    const cur = this.model.current, u = this.model.units[cur]; if (!cur || !u || u.side !== "player") { this.setStatus("Waiting..."); return; }
    this.setStatus(`${this.model.unitName(cur)}: choose an action`);
    const legal = this.model.legal; let left = 0, right = 0;
    const place = (side: "l" | "r", label: string, cb: () => void, primary = false): void => {
      const i = side === "l" ? left++ : right++; const x = side === "l" ? 24 : W - 24 - 190, y = H - 96 + i * 50 - (legal.length > 4 ? 0 : 0);
      this.act.push(button(this, x, y, 190, 44, label, cb, primary).setDepth(600));
    };
    for (const a of legal) {
      switch (a.type) {
        case "defend": place("l", "Defend", () => this.choose(a)); break;
        case "switch": place("l", "Switch...", () => this.choose(a)); break;
        case "capsule": place("r", `Use Capsule (${this.model.capsules})`, () => this.choose(a), true); break;
        case "flee": place("r", "Flee", () => this.choose(a)); if (this.view.state.round >= 30 && !this.hint30) { this.hint30 = true; this.addLog(ROUND30_HINT); } break;
        default: break;   // cards and basic attack are the stage's card dock; reposition: positions are locked once combat begins (D-DES-035)
      }
    }
  }
  private pickCard(c: CardView): void {
    if (this.busy || this.sending || !c.playable) return;
    const a = c.id === BASIC_ATTACK_ID ? this.model.legal.find((x) => x.type === "basic_attack") : this.model.legal.find((x) => x.type === "card" && x.cardId === c.id);
    if (a) this.choose(a);
  }
  private options(a: LegalAction): string[] { if (a.type === "switch") return a.reserve; if (a.type === "reposition") return a.toRows; return "targets" in a && Array.isArray(a.targets) ? a.targets : []; }
  private choose(a: LegalAction): void {
    if (this.busy || this.sending) return; const o = this.options(a);
    if (o.length === 0) return this.send(a, ""); if (o.length === 1 && a.type !== "switch") return this.send(a, o[0]!);
    this.clearActions(); this.setStatus(a.type === "switch" ? "Choose a Beast to swap in:" : "Choose a target:");
    const bx = W / 2 - (Math.min(o.length, 3) * 250) / 2;
    o.forEach((x, i) => this.act.push(button(this, bx + (i % 3) * 250, 380 + Math.floor(i / 3) * 52, 236, 46, this.model.units[x] ? this.model.unitName(x) : x, () => this.send(a, x)).setDepth(700)));
    this.act.push(button(this, bx, 380 + Math.ceil(o.length / 3) * 52, 236, 46, "Back", () => this.after()).setDepth(700));
  }
  private send(a: LegalAction, choice: string): void {
    const cmd = makeCommand(a, this.model.current, this.view.state.seq, choice); if (!cmd) return;
    this.sending = true; this.clearActions(); this.setStatus("Sending..."); sessionOf(this).rt.sendCommand(this.battleId, cmd, "cmd");
  }

  // ---- end ----
  private async showResult(result: NonNullable<BattleView["result"]>): Promise<void> {
    this.setStatus(endText(result)); const ses = sessionOf(this), setup = this.view.setup ?? ({} as Partial<NonNullable<BattleView["setup"]>>); const a = await ses.api.beasts();
    const foe = Object.values(this.model.units).find((u) => u.side === "enemy"); const kind = this.view.kind ?? "wild", npcId = this.npcId || setup.npcId || "";
    const lines = resultLines(result as any, kind, npcId, this.before, a.ok ? a.data.beasts : [], foe ? nameOf(foe.species) : "");
    this.clearActions(); this.add.rectangle(0, 0, W, H, 0x000000, 0.6).setOrigin(0).setDepth(2000).setInteractive();
    panel(this, W / 2 - 360, 170, 720, 80 + lines.length * 40 + 90, C.panel).setDepth(2001);
    lines.forEach((l, i) => text(this, W / 2 - 330, 200 + i * 40, l, 24, C.text, { wordWrap: { width: 660 } }).setDepth(2002));
    button(this, W / 2 - 120, 200 + lines.length * 40 + 24, 240, 56, "Continue", () => { this.game.events.emit("overlay:closed", "Battle", { result, kind, npcId }); this.scene.stop(); }, true).setDepth(2002);
  }
}
void ({} as Button);
