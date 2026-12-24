import Phaser from "phaser";
import { button, C, panel, text, W } from "../ui/kit.ts";
import { closeOverlay, loadPortraits, openOverlay, portraitKey, stateText } from "../ui/overlay.ts";
import { sessionOf } from "./common.ts";
import { nameOf } from "../util/names.ts";
import type { BeastView } from "../net/api.ts";

/** "Your Beasts": every Beast the server lists, with its details; demo taming (only while the SERVER's demo switch is on) and "Add to party". Cards are shown read-only (parity with the Godot client). */
export class CollectionScene extends Phaser.Scene {
  private beasts: BeastView[] = []; private demo = false; private sel = ""; private page = 0; private ui: Phaser.GameObjects.GameObject[] = []; private status!: Phaser.GameObjects.Text;
  constructor() { super("Collection"); }
  async create(): Promise<void> {
    this.status = openOverlay(this, "Your Beasts", () => closeOverlay(this, "Collection")).status;
    button(this, W - 360, 18, 150, 52, "Sign out", () => void sessionOf(this).signOut());
    await this.reload();
  }
  private async reload(msg = ""): Promise<void> {
    this.status.setText("Loading your Beasts...");
    const r = await sessionOf(this).api.beasts();
    if (!r.ok) { this.status.setText(r.code === "network" ? "Can't reach the game. Check your connection." : "Something went wrong. Try again."); return; }
    this.beasts = r.data.beasts; this.demo = Boolean(r.data.demoTaming);
    if (!this.beasts.find((b) => b.id === this.sel)) this.sel = this.beasts[0]?.id ?? "";
    await loadPortraits(this, this.beasts.map((b) => b.speciesId)); this.status.setText(msg); this.draw();
  }
  private draw(): void {
    this.ui.splice(0).forEach((o) => o.destroy());
    if (this.beasts.length === 0) { this.ui.push(text(this, 640, 300, "You have no Beasts yet.", 28, C.dim).setOrigin(0.5)); return; }
    const per = 6, pages = Math.ceil(this.beasts.length / per); this.page = Math.min(this.page, pages - 1);
    this.beasts.slice(this.page * per, this.page * per + per).forEach((b, i) => {
      const y = 90 + i * 84; this.ui.push(button(this, 40, y, 420, 74, `${nameOf(b.speciesId)}  L${b.level}   ${stateText(b.state)}`, () => { this.sel = b.id; this.draw(); }, b.id === this.sel));
    });
    if (pages > 1) { this.ui.push(button(this, 40, 600, 120, 48, "◀ Prev", () => { this.page = Math.max(0, this.page - 1); this.draw(); }).setEnabled(this.page > 0), button(this, 340, 600, 120, 48, "Next ▶", () => { this.page++; this.draw(); }).setEnabled(this.page < pages - 1), text(this, 250, 624, `${this.page + 1}/${pages}`, 20, C.dim).setOrigin(0.5)); }
    const b = this.beasts.find((x) => x.id === this.sel); if (!b) { this.ui.push(text(this, 700, 300, "Choose a Beast to see its details.", 24, C.dim)); return; }
    this.ui.push(panel(this, 500, 90, 740, 520));
    const img = this.add.image(680, 280, portraitKey(b.speciesId)); img.setScale(300 / Math.max(img.width, img.height)); this.ui.push(img);
    const L = (y: number, s: string, size = 22, col: string = C.text) => this.ui.push(text(this, 860, y, s, size, col));
    L(110, nameOf(b.speciesId), 34); L(160, `${nameOf(b.element)} · ${b.rarity}`, 22, C.dim); L(200, `Level ${b.level}   EXP ${b.exp}/${b.exp + b.expToNext}`);
    L(240, `HP ${b.hp}/${b.maxHp}   AP ${b.apMax}`); L(280, `ATK ${b.atk}   DEF ${b.def}   SPD ${b.spd}`); L(320, stateText(b.state) + (b.recovering ? " (recovering)" : ""), 22, b.state === "captured" ? "#ffd75e" : C.text);
    L(370, `Cards: ${b.equippedCards.length} equipped, ${b.unlockedCards.length} unlocked`, 20, C.dim);
    b.unlockedCards.forEach((c, i) => L(402 + i * 28, `• ${nameOf(c)}${b.equippedCards.includes(c) ? " (equipped)" : ""}`, 20));
    if (b.obtainedVia === "starter") this.ui.push(text(this, 520, 520, "Starter Beast: it can never be harvested.", 18, C.dim));
    if (b.state === "captured" && this.demo) {
      this.ui.push(text(this, 520, 548, "Demo only: no payment, no reward.", 18, C.dim), button(this, 520, 566, 220, 40, "Tame (demo)", async () => {
        const r = await sessionOf(this).api.demoTame(b.id); await this.reload(r.ok ? `${nameOf(b.speciesId)} is tamed.` : "Demo taming is not available.");
      }, true));
    } else if (b.state === "tamed") {
      this.ui.push(button(this, 520, 566, 220, 40, "Add to party", async () => {
        const r = await sessionOf(this).api.addToParty(b.id);
        const t: Record<string, string> = { already_in_party: "Already in your party.", party_too_large: "Your party is full.", beast_not_ready: "This Beast cannot join the party yet.", formation_locked: "Finish your battle first." };
        await this.reload(r.ok ? "Added to your party." : (t[r.code] ?? "Something went wrong. Try again."));
      }));
    }
  }
}
