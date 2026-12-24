import Phaser from "phaser";
import { button, C, panel, text } from "./kit.ts";
import { nameOf } from "../util/names.ts";
import { FormationModel, POSITIONS } from "./formation.ts";
import { posName } from "./overlay.ts";

/** Draws the three position slots, the reserve and the unplaced Beasts; tap a Beast, then a slot. `editable=false` shows the arrangement only. Returns a function that tears it down. */
export function drawFormation(s: Phaser.Scene, m: FormationModel, x: number, y: number, editable: boolean, onChange: () => void): () => void {
  const objs: Phaser.GameObjects.GameObject[] = []; let selected = "";
  const add = <T extends Phaser.GameObjects.GameObject>(o: T): T => { objs.push(o); return o; };
  const byId = new Map(m.beasts.map((b) => [b.id, b]));
  const render = () => {
    objs.splice(0).forEach((o) => o.destroy());
    const cw = 250, ch = 120, gap = 20;
    const card = (id: string | null, cx: number, cy: number, label: string) => {
      const b = id ? byId.get(id) : undefined, sel = id !== null && id === selected, hl = id !== null && m.highlighted.has(label.toLowerCase());
      const p = add(panel(s, cx, cy, cw, ch, sel ? C.panel2 : C.panel)); if (sel) p.lineStyle(4, C.accent, 1).strokeRoundedRect(0, 0, cw, ch, 14);
      add(text(s, cx + 12, cy + 8, label, 18, hl ? "#ffd75e" : C.dim));
      add(text(s, cx + 12, cy + 38, b ? nameOf(b.speciesId) : "Empty", 26, b ? C.text : C.dim, { fontStyle: b ? "bold" : "normal" }));
      if (b) add(text(s, cx + 12, cy + 76, `L${b.level}  HP ${b.hp}${b.maxHp ? "/" + b.maxHp : ""}`, 20, C.dim));
      if (editable) { const z = add(s.add.zone(cx, cy, cw, ch).setOrigin(0).setInteractive()); z.on("pointerup", () => tap(id, label)); }
    };
    const tap = (id: string | null, label: string) => {
      const slot = label.toLowerCase();
      if (selected && (slot === "front" || slot === "mid" || slot === "back")) { m.place(selected, slot as "front"); selected = ""; onChange(); render(); return; }
      if (selected && slot.startsWith("reserve")) { m.place(selected, "reserve"); selected = ""; onChange(); render(); return; }
      selected = id && id !== selected ? id : ""; render();
    };
    POSITIONS.forEach((p, i) => card(m.positions[p], x + i * (cw + gap), y, posName(p)));
    for (let i = 0; i < 3; i++) card(m.reserve[i] ?? null, x + i * (cw + gap), y + ch + 40, `Reserve ${i + 1}`);
    add(text(s, x, y + ch + 12, "Reserve", 20, C.dim));
    const rest = m.unplaced();
    if (editable) {
      add(text(s, x + 3 * (cw + gap) + 10, y, rest.length ? "Not placed:" : "", 20, C.dim));
      rest.forEach((b, i) => { const bt = add(button(s, x + 3 * (cw + gap) + 10, y + 34 + i * 54, 230, 48, nameOf(b.speciesId), () => { selected = selected === b.id ? "" : b.id; render(); }, selected === b.id)); void bt; });
      if (selected) {
        add(text(s, x, y + 2 * ch + 70, "Tap a position to place the selected Beast.", 20, C.dim));
        add(button(s, x + 520, y + 2 * ch + 60, 220, 48, "Remove from formation", () => { m.unplace(selected); selected = ""; onChange(); render(); }));
      }
    }
  };
  render();
  return () => objs.splice(0).forEach((o) => o.destroy());
}
