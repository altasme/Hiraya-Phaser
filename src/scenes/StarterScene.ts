import Phaser from "phaser";
import { button, C, panel, text, W } from "../ui/kit.ts";
import { go, sessionOf, title } from "./common.ts";
import { nameOf, starterNotice } from "../util/names.ts";
import { lazyLoad } from "./common.ts";

interface StarterInfo { speciesId: string; element: string; maxHp: number; apMax: number }
/** "Choose your first Beast": the free starter (director 2026-12-22). One pick, a confirmation, then POST /starters/claim; the server grants it once (a retry returns the same Beast). */
export class StarterScene extends Phaser.Scene {
  private starters: StarterInfo[] = []; private selected = ""; private busy = false; private ui: Phaser.GameObjects.GameObject[] = [];
  constructor() { super("Starter"); }
  async create(): Promise<void> {
    this.cameras.main.setBackgroundColor(C.bg); title(this, "Choose your first Beast");
    const msg = text(this, W / 2, 360, "Loading...", 24, C.dim).setOrigin(0.5);
    const r = await sessionOf(this).api.starters();
    if (!r.ok) { msg.setText(r.code === "network" ? "Can't reach the game." : r.message); button(this, W / 2 - 120, 420, 240, 56, "Try again", () => this.scene.restart()); return; }
    this.starters = r.data.starters; msg.destroy();
    await lazyLoad(this, this.starters.map((s) => ({ key: `portrait_${s.speciesId}`, url: `assets/beasts/${s.speciesId}/${s.speciesId}__portrait.png` })));
    this.pick();
  }
  private clear(): void { this.ui.forEach((o) => o.destroy()); this.ui = []; }
  private pick(): void {
    this.clear(); const n = this.starters.length, cw = 330, gap = 40, x0 = (W - (n * cw + (n - 1) * gap)) / 2;
    text(this, W / 2, 110, "You can't change the choice later.", 20, C.dim).setOrigin(0.5);
    this.starters.forEach((s, i) => {
      const x = x0 + i * (cw + gap), sel = s.speciesId === this.selected;
      const p = panel(this, x, 150, cw, 400, sel ? C.panel2 : C.panel);
      if (sel) p.lineStyle(4, C.accent, 1).strokeRoundedRect(0, 0, cw, 400, 14);
      const img = this.add.image(x + cw / 2, 290, `portrait_${s.speciesId}`); img.setScale(220 / Math.max(img.width, img.height));
      const t1 = text(this, x + cw / 2, 430, nameOf(s.speciesId), 28, C.text, { fontStyle: "bold" }).setOrigin(0.5);
      const t2 = text(this, x + cw / 2, 470, `${nameOf(s.element)} · HP ${s.maxHp} · AP ${s.apMax}`, 20, C.dim).setOrigin(0.5);
      const hit = this.add.zone(x, 150, cw, 400).setOrigin(0).setInteractive(); hit.on("pointerup", () => { this.selected = s.speciesId; this.pick(); });
      this.ui.push(p, img, t1, t2, hit);
      this.ui.push(button(this, x + 40, 500, cw - 80, 40, sel ? "Selected" : `Pick ${nameOf(s.speciesId)}`, () => { this.selected = s.speciesId; this.pick(); }));
    });
    this.ui.push(button(this, W / 2 - 160, 600, 320, 60, "Choose this Beast", () => this.confirm(), true).setEnabled(this.selected !== ""));
  }
  private confirm(): void {
    this.clear();
    this.ui.push(text(this, W / 2, 250, `Choose ${nameOf(this.selected)} as your first Beast?`, 34).setOrigin(0.5), text(this, W / 2, 310, "Your first Beast is free.", 24, C.dim).setOrigin(0.5), text(this, W / 2, 350, "You can't change the choice later.", 24, C.dim).setOrigin(0.5));
    this.ui.push(button(this, W / 2 - 280, 450, 260, 60, "Choose", () => void this.claim(), true), button(this, W / 2 + 20, 450, 260, 60, "Cancel", () => this.pick()));
  }
  private async claim(): Promise<void> {
    if (this.busy) return; this.busy = true; const ses = sessionOf(this);
    const r = await ses.api.claimStarter(this.selected); this.busy = false;
    if (!r.ok) { this.pick(); const m = r.code === "starter_already_chosen" || r.code === "starter_already_purchased" ? "You already have your first Beast." : r.code === "network" ? "Can't reach the game." : r.message; this.ui.push(text(this, W / 2, 570, m, 22, "#ff9b9b").setOrigin(0.5)); return; }
    ses.pendingKit = r.data.kit ?? []; this.clear();
    this.ui.push(text(this, W / 2, 260, `${nameOf(this.selected)} is tamed!`, 40).setOrigin(0.5), text(this, W / 2, 320, "It is ready for battle.", 24, C.dim).setOrigin(0.5));
    const note = starterNotice(ses.pendingKit); if (note) this.ui.push(text(this, W / 2, 400, note, 22, C.text, { align: "center", wordWrap: { width: 800 } }).setOrigin(0.5));
    this.ui.push(button(this, W / 2 - 130, 500, 260, 60, "Done", () => { go(this, "World"); }, true));
  }
}
