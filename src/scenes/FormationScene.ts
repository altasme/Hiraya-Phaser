import Phaser from "phaser";
import { button, C, text, W } from "../ui/kit.ts";
import { FormationModel } from "../ui/formation.ts";
import { drawFormation } from "../ui/formationView.ts";
import { closeOverlay, openOverlay } from "../ui/overlay.ts";
import { sessionOf } from "./common.ts";
import { errorText } from "../util/errors.ts";

/** Out-of-battle formation editor: the DEFAULT formation. Save = PUT /formation with the version the server gave us (a conflict reloads it). */
export class FormationScene extends Phaser.Scene {
  private teardown: (() => void) | null = null;
  constructor() { super("Formation"); }
  async create(): Promise<void> {
    const ui = openOverlay(this, "Formation", () => closeOverlay(this, "Formation"));
    text(this, 40, 70, "Positions cannot change once the battle starts.", 20, C.dim);
    await this.loadData(ui.status);
  }
  private async loadData(status: Phaser.GameObjects.Text, note = ""): Promise<void> {
    this.teardown?.(); const ses = sessionOf(this);
    status.setText(note || "Loading...");
    const r = await ses.api.formation();
    if (!r.ok) { status.setText(errorText(r.code)); return; }
    const f = r.data.formation; const m = new FormationModel(f.beasts as any, f.positions, f.reserve, f.version);
    for (const c of (f.corrections ?? []) as { position: string }[]) m.highlighted.add(c.position);
    let dirty = false; status.setText(note);
    this.teardown = drawFormation(this, m, 40, 120, !f.locked, () => { dirty = true; status.setText(""); });
    if (f.locked) { status.setText("Positions can't be changed once the battle has started."); return; }
    const save = button(this, W / 2 - 110, 560, 220, 60, "Save", async () => {
      save.setEnabled(false); const res = await ses.api.saveFormation(m.positions, m.reserve, m.version); save.setEnabled(true);
      if (res.ok) { dirty = false; status.setText("Saved."); await this.loadData(status, "Saved."); return; }
      const beast = m.beasts.find((b) => b.id === (res as any).field)?.speciesId;
      if (res.code === "version_conflict") { await this.loadData(status, errorText("version_conflict")); return; }
      status.setText(errorText(res.code, { species: beast }));
    }, true);
    void dirty;
  }
}
