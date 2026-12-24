import Phaser from "phaser";
import { button, C, text, W } from "../ui/kit.ts";
import { FormationModel } from "../ui/formation.ts";
import { drawFormation } from "../ui/formationView.ts";
import { closeOverlay, openOverlay, posName } from "../ui/overlay.ts";
import { sessionOf } from "./common.ts";
import { nameOf } from "../util/names.ts";
import { errorText } from "../util/errors.ts";

/** Pre-battle confirmation (DES formation_setup.md section 2): your formation, the enemy preview, the server's correction note, Fight / Edit formation / Not now.
 *  Fight = battle_confirm (the SERVER validates, locks and starts the battle); Not now = battle_cancel (a wild encounter stays Pending, nothing is rerolled). */
export class PreBattleScene extends Phaser.Scene {
  private view: any; private model!: FormationModel; private start!: string; private editing = false; private teardown: (() => void) | null = null; private ui: Phaser.GameObjects.GameObject[] = [];
  private status!: Phaser.GameObjects.Text; private busy = false; private offs: (() => void)[] = []; private done = false;
  constructor() { super("PreBattle"); }
  init(d: { view: any }): void { this.view = d.view; this.busy = false; this.done = false; this.editing = false; }
  async create(): Promise<void> {
    const ses = sessionOf(this), rt = ses.rt;
    this.status = openOverlay(this, "Your formation").status;
    this.offs.push(
      rt.on("battle_events", (id: string, events: unknown[], view: unknown) => { if (id !== this.view.id || this.done) return; this.done = true; this.game.events.emit("battle:start", id, events, view, this.view.setup?.npcId ?? ""); this.scene.stop(); }),
      rt.on("battle_cancelled", (id: string, persisted: boolean) => { if (id === this.view.id && !this.done) { this.done = true; closeOverlay(this, "PreBattle", { persisted, id }); } }),
      rt.on("server_error", (code: string, _m: string, ref: string) => {
        if (!["open", "confirm", "cancel"].includes(ref)) return; this.busy = false;
        if (code === "encounter_expired" || code === "not_found") { this.done = true; closeOverlay(this, "PreBattle", { failed: errorText(code, { kind: this.view.kind }) }); } else this.status.setText(errorText(code));
      }),
    );
    this.events.once("shutdown", () => this.offs.splice(0).forEach((o) => o()));
    const r = await ses.api.formation(); if (!r.ok) { this.status.setText(errorText(r.code)); return; }
    const f = this.view.setup.formation as { positions: Record<string, string | null>; reserve: string[] }; const ids = [...Object.values(f.positions).filter(Boolean), ...f.reserve] as string[];
    const party = (r.data.formation.beasts as any[]).filter((b) => ids.includes(b.id)).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    this.model = new FormationModel(party, f.positions, f.reserve); this.start = JSON.stringify(this.model.asCommand()) + this.model.reserve.join();
    for (const c of (this.view.setup.corrections ?? []) as { position: string }[]) this.model.highlighted.add(c.position);
    this.draw();
  }
  private note(): string {
    const cs = (this.view.setup.corrections ?? []) as { was: string; now?: string | null }[]; if (!cs.length) return "";
    const sp = (id: string) => nameOf(this.model.beasts.find((b) => b.id === id)?.speciesId ?? "a Beast");
    return `Your formation was adjusted: ${cs.map((c) => `${sp(c.was)} is unavailable${c.now ? `, ${sp(c.now)} took its place` : ""}`).join("; ")}.`;
  }
  private draw(): void {
    this.ui.splice(0).forEach((o) => o.destroy()); this.teardown?.();
    const enemy = this.view.setup.enemy as { speciesId: string; level: number }[];
    this.ui.push(text(this, 40, 70, "Positions cannot change once the battle starts.", 20, C.dim));
    this.teardown = drawFormation(this, this.model, 40, 120, this.editing, () => undefined);
    this.ui.push(text(this, 40, 440, `Against: ${enemy.map((e) => `${nameOf(e.speciesId)} L${e.level}`).join(", ")}`, 26));
    const n = this.note(); if (n) this.ui.push(text(this, 40, 482, n, 20, "#ffd75e", { wordWrap: { width: 1100 } }));
    const y = 600;
    this.ui.push(
      button(this, 40, y, 240, 64, "Not now", () => { if (this.busy) return; this.busy = true; sessionOf(this).rt.cancelBattle(this.view.id, "cancel"); }),
      button(this, 300, y, 280, 64, this.editing ? "Done editing" : "Edit formation", () => { this.editing = !this.editing; this.draw(); }),
      button(this, W - 320, y, 280, 64, "Fight", () => {
        if (this.busy) return; this.busy = true; this.status.setText("Starting...");
        const changed = JSON.stringify(this.model.asCommand()) + this.model.reserve.join() !== this.start;
        sessionOf(this).rt.confirmBattle(this.view.id, changed ? this.model.asCommand() : undefined, "confirm");
      }, true),
    );
    if (this.view.kind === "wild") this.ui.push(text(this, 40, y + 70, "The Beast will still be here.", 18, C.dim));
    void posName;
  }
}
