import Phaser from "phaser";
import { button, C, text } from "../ui/kit.ts";
import { clock, closeOverlay, openOverlay, stateText } from "../ui/overlay.ts";
import { sessionOf } from "./common.ts";
import { nameOf } from "../util/names.ts";
import { errorText } from "../util/errors.ts";

const POTION = "item_healing_potion";
/** Tamer Center (DES tamer_center_demo_spec TC-F1..F5): free recovery for damaged/fainted Beasts, the server's timers, Healing Potions. Beast Candy purchases stay unavailable (payments are off). */
export class TamerCenterScene extends Phaser.Scene {
  private ui: Phaser.GameObjects.GameObject[] = []; private center: any = null; private msg = ""; private tick = 0;
  constructor() { super("TamerCenter"); }
  async create(): Promise<void> {
    openOverlay(this, "Tamer Center", () => closeOverlay(this, "TamerCenter"));
    button(this, 1280 - 360, 18, 150, 52, "Party", () => { this.game.events.emit("overlay:open", "Formation"); closeOverlay(this, "TamerCenter"); });
    this.time.addEvent({ delay: 1000, loop: true, callback: () => this.onTick() });
    await this.fetchCenter();
  }
  private async fetchCenter(): Promise<void> {
    const r = await sessionOf(this).api.recoveryCenter(); if (!r.ok) { this.msg = r.code === "network" ? "Can't reach the game. Recovery keeps running." : "Something went wrong. Try again."; this.draw(); return; }
    this.center = (r.data as any).center; this.draw();
  }
  private onTick(): void {
    if (!this.center) return; let due = false;
    for (const b of this.center.beasts) if (b.state === "recovering" && b.secondsLeft != null) { b.secondsLeft -= 1; due = due || b.secondsLeft <= 0; }
    if (due) void this.fetchCenter(); else if (this.center.beasts.some((b: any) => b.state === "recovering")) this.draw();   // the server decides when recovery ends
  }
  private async act(p: Promise<{ ok: boolean; code?: string }>): Promise<void> {
    const r = await p; this.msg = r.ok ? "" : r.code === "in_battle" ? "Finish your battle first." : r.code === "network" ? "Can't reach the game. Recovery keeps running." : errorText(r.code ?? "");
    await this.fetchCenter();
  }
  private draw(): void {
    this.ui.splice(0).forEach((o) => o.destroy()); const ses = sessionOf(this); const c = this.center;
    if (!c) { this.ui.push(text(this, 640, 300, this.msg || "Loading...", 26, C.dim).setOrigin(0.5)); return; }
    const beasts: any[] = c.beasts, need = (b: any) => b.state === "damaged" || b.state === "fainted", any = beasts.some(need), rec = beasts.some((b) => b.state === "recovering");
    if (beasts.length === 0) this.ui.push(text(this, 40, 100, "You have no Beasts yet.", 24, C.dim));
    else if (!any && !rec) this.ui.push(text(this, 40, 100, "Your Beasts are all healthy.", 24, C.text));
    this.ui.push(button(this, 40, 140, 240, 56, "Recover all", () => void this.act(ses.api.startRecovery([], true)), true).setEnabled(any));
    if (this.msg) this.ui.push(text(this, 300, 154, this.msg, 22, "#ffd75e"));
    if (c.times) this.ui.push(text(this, 40, 214, `Recovery takes ${clock(c.times.damagedSeconds)} for a damaged Beast and ${clock(c.times.faintedSeconds)} for a fainted one.`, 18, C.dim));
    const potions = (c.items as any[]).find((i) => i.itemId === POTION)?.qty ?? 0;
    beasts.forEach((b, i) => {
      const y = 250 + i * 62; const st = b.state === "recovering" ? `Recovering ${clock(b.secondsLeft ?? 0)}` : stateText(b.state);
      this.ui.push(text(this, 40, y + 12, `${nameOf(b.speciesId)}  L${b.level}   HP ${b.hp} / ${b.maxHp}   ${st}`, 24));
      if (need(b)) {
        this.ui.push(button(this, 800, y, 180, 52, "Recover", () => void this.act(ses.api.startRecovery([b.beastId]))));
        if (potions > 0 && b.state === "damaged") this.ui.push(button(this, 996, y, 240, 52, "Use Healing Potion", () => void this.act(ses.api.useItem(b.beastId, POTION))));
      }
    });
    this.ui.push(text(this, 40, 640, `Healing Potions: ${potions}`, 20, C.dim), text(this, 40, 668, "Beast Candy: purchases are not available yet.", 18, C.dim));
    void this.tick;
  }
}
