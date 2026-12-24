import Phaser from "phaser";
import { services } from "../services";
import { WorldController } from "../world/controller";
import { DIRS, findPath, habitatAt, inRect, type Dir } from "../world/region";
import { button, h, openPanel, toast, type Panel } from "../ui/dom";
import { openCollection, openFormation, openTamerCenter, openWallet } from "../ui/panels";
import { nameOf } from "../data/names";
import { objectiveKey } from "../world/objective";
import { str } from "../data/gamedata";
import { BattleFlow } from "../battle/flow";
import { errorText } from "../world/reasons";
import { FormationModel } from "../collection/formation_model";
import type { BattleView, WorldSnapshot } from "../net/protocol";

const T = 32;
const KEYS: Record<string, Dir> = { ArrowUp: "up", w: "up", ArrowDown: "down", s: "down", ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right" };

export class WorldScene extends Phaser.Scene {
  ctl!: WorldController; flow!: BattleFlow; private gfx!: Phaser.GameObjects.Graphics; private actors!: Phaser.GameObjects.Graphics; private labels: Phaser.GameObjects.Text[] = [];
  private status!: Phaser.GameObjects.Text; private objective!: Phaser.GameObjects.Text; private held: Dir[] = []; private route: Dir[] = []; private drawn = { x: 0, y: 0 };
  private menu!: HTMLElement; private nearby!: HTMLElement; private pad!: HTMLElement; private offs: Array<() => void> = []; private snapshot: WorldSnapshot | null = null; private beastsBefore = new Map<string, number>();
  private panelOpen = false; battleScene: Phaser.Scene | null = null;
  constructor() { super("world"); }

  create(): void {
    const s = services; const d = s.data;
    this.ctl = new WorldController(d.region, s.rt); this.ctl.onChange = () => this.refresh();
    this.drawTerrain(); this.actors = this.add.graphics().setDepth(5); this.gfx.setDepth(0);
    this.status = this.add.text(12, 8, "", { fontSize: "18px", color: "#e8edf0", backgroundColor: "#00000088" }).setScrollFactor(0).setDepth(20);
    this.objective = this.add.text(12, 36, "", { fontSize: "16px", color: "#ffe9a8", backgroundColor: "#00000088", wordWrap: { width: 800 } }).setScrollFactor(0).setDepth(20);
    this.cameras.main.setBounds(0, 0, d.region.size[0] * T, d.region.size[1] * T);
    this.buildDom();
    this.flow = new BattleFlow(s.rt, {
      onSetup: (v, src) => this.showConfirmation(v, src), onActive: (v) => this.startBattle(v), onEvents: () => {}, onEnded: () => {},
      onLeft: (persisted) => { this.ctl.locked = false; this.ctl.status = persisted ? "The encounter is waiting. You can resume it." : "Cancelled."; this.refresh(); }, onError: (c) => { this.ctl.status = errorText(c); this.refresh(); },
    });
    const rt = s.rt;
    this.offs.push(rt.on("worldState", (w) => { this.snapshot = w; this.ctl.onWorldState(w); this.snapTo(w.x, w.y); }), rt.on("moveOk", (x, y) => { this.ctl.onMoveOk(x, y); this.glideTo(x, y); }),
      rt.on("moveReject", (r, x, y) => { this.ctl.onMoveReject(r, x, y); this.route = []; this.snapTo(x, y); }), rt.on("serverError", (c, _m, ref) => { this.ctl.onError(c, ref); if (["step", "npc", "poi"].includes(ref)) this.route = []; }),
      rt.on("encounterStarted", (m) => { this.ctl.onEncounterAt((m as { x?: number }).x, (m as { y?: number }).y); this.ctl.locked = true; this.route = []; this.snapTo(this.ctl.x, this.ctl.y); }),
      rt.on("reconnected", () => { rt.worldResume("world"); rt.resume("resume"); }),
      rt.on("closed", (c) => { if (c === 4001) toast("Signed in elsewhere."); else this.ctl.status = "Connection lost. Reconnecting..."; this.refresh(); }));
    this.input.keyboard!.on("keydown", (e: KeyboardEvent) => { if (this.panelOpen) return; const dir = KEYS[e.key]; if (dir) { this.route = []; this.held = this.held.filter((k) => k !== dir); this.held.push(dir); } if (e.key === "e" || e.key === " ") this.interactFirst(); });
    this.input.keyboard!.on("keyup", (e: KeyboardEvent) => { const dir = KEYS[e.key]; if (dir) this.held = this.held.filter((k) => k !== dir); });
    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => { if (this.panelOpen || this.ctl.locked) return; const wx = p.worldX / T | 0, wy = p.worldY / T | 0; this.walkTo(wx, wy); });
    this.events.once("shutdown", () => { this.offs.forEach((o) => o()); this.flow.dispose(); this.menu.remove(); this.nearby.remove(); this.pad.remove(); });
    rt.worldResume("world"); rt.resume("resume");                       // position and NPC state, and a battle that is already running
    (window as unknown as { __hiraya?: unknown }).__hiraya = { scene: this, ctl: this.ctl, services: s };
  }

  private drawTerrain(): void {
    const d = services.data.region; const g = (this.gfx = this.add.graphics());
    g.fillStyle(0x3b4a3a, 1).fillRect(0, 0, d.size[0] * T, d.size[1] * T);
    const tint: Record<string, number> = { hab_dense_forest: 0x2f6b3a, hab_river_lake: 0x2f5b86, hab_cave: 0x4a4458 };
    for (const z of d.habitat_zones) for (const r of z.rects) g.fillStyle(tint[z.habitat] ?? 0x3b4a3a, 1).fillRect(r[0] * T, r[1] * T, r[2] * T, r[3] * T);
    for (const r of d.blocked) g.fillStyle(0x1a1f24, 1).fillRect(r[0] * T, r[1] * T, r[2] * T, r[3] * T);
    g.lineStyle(1, 0x000000, 0.12); for (let x = 0; x <= d.size[0]; x++) g.lineBetween(x * T, 0, x * T, d.size[1] * T); for (let y = 0; y <= d.size[1]; y++) g.lineBetween(0, y * T, d.size[0] * T, y * T);
  }
  private gateOpen(): boolean { const w = this.snapshot?.npcs.find((n) => n.id === "npc_ph_04"); return !!w && !w.available && w.reason === "done"; }
  private drawActors(): void {
    const g = this.actors; g.clear(); this.labels.forEach((l) => l.destroy()); this.labels = []; const r = services.data.region;
    for (const gt of r.gates) if (!this.gateOpen()) g.fillStyle(0xc9792b, 0.9).fillRect(gt.rect[0] * T, gt.rect[1] * T, gt.rect[2] * T, gt.rect[3] * T);
    for (const n of this.ctl.npcs) { g.fillStyle(n.available ? 0xe0a030 : 0x7a6a40, 1).fillRect(n.x * T + 4, n.y * T + 4, T - 8, T - 8); this.labels.push(this.add.text(n.x * T + 8, n.y * T + 6, "N", { fontSize: "18px", color: "#000" }).setDepth(6)); }
    for (const p of this.ctl.pois) { g.fillStyle(p.available ? 0x44c0e0 : 0x3a6a78, 1).fillTriangle(p.x * T + T / 2, p.y * T + 3, p.x * T + 4, p.y * T + T - 4, p.x * T + T - 4, p.y * T + T - 4); }
    g.fillStyle(0x66e07a, 1).fillCircle(this.drawn.x * T + T / 2, this.drawn.y * T + T / 2, T / 2 - 3);
  }
  private snapTo(x: number, y: number): void { this.drawn = { x, y }; this.cameras.main.centerOn(x * T + T / 2, y * T + T / 2); this.refresh(); }
  private glideTo(x: number, y: number): void { const from = { ...this.drawn }; this.tweens.addCounter({ from: 0, to: 1, duration: 120, onUpdate: (t) => { const v = t.getValue() ?? 0; this.drawn = { x: from.x + (x - from.x) * v, y: from.y + (y - from.y) * v }; this.cameras.main.centerOn(this.drawn.x * T + T / 2, this.drawn.y * T + T / 2); this.drawActors(); }, onComplete: () => { this.drawn = { x, y }; this.refresh(); } }); }

  walkTo(x: number, y: number): void {
    const flags = new Set<string>(this.gateOpen() ? [services.data.region.gates[0]!.requires_flag] : []);
    const p = findPath(services.data.region, { x: this.ctl.x, y: this.ctl.y }, { x, y }, flags, this.ctl.occupied()); if (!p) { this.ctl.status = errorText("blocked"); this.refresh(); return; } this.route = p;
  }
  override update(): void {
    if (this.panelOpen || this.ctl.locked) return;
    const dir = this.held.at(-1) ?? this.route[0]; if (!dir) return;
    const r = this.ctl.step(dir); if (r === "sent" && this.route.length && !this.held.length) this.route.shift(); else if (r !== "sent" && r !== "busy" && r !== "throttled" && this.route.length) this.route = [];
  }

  // ---- DOM: menu, nearby interactions, touch pad -----------------------------------------------------------------------------------------------------------
  private buildDom(): void {
    const ui = document.getElementById("ui")!; this.menu = h("div", { style: "position:absolute;top:8px;right:8px;display:flex;gap:6px;pointer-events:auto", "data-testid": "menu" });
    const withPanel = (f: (onClose: () => void) => Promise<void>) => (): void => { if (this.ctl.locked) return; this.panelOpen = true; void f(() => { this.panelOpen = false; }); };
    this.menu.append(button("Party", withPanel(openFormation), "", "menu-party"), button("Collection", withPanel(openCollection), "", "menu-collection"), button("Tamer Center", withPanel(openTamerCenter), "", "menu-center"), button("Wallet", withPanel(openWallet), "", "menu-wallet"));
    this.nearby = h("div", { style: "position:absolute;left:12px;bottom:12px;display:flex;flex-direction:column;gap:6px;pointer-events:auto", "data-testid": "nearby" });
    this.pad = h("div", { style: `position:absolute;right:12px;bottom:12px;display:${matchMedia("(pointer: coarse)").matches ? "grid" : "none"};grid-template-columns:repeat(3,56px);gap:4px;pointer-events:auto`, "data-testid": "pad" });
    const mk = (label: string, dir: Dir | null, col: number, row: number) => { const b = h("button", { style: `grid-column:${col};grid-row:${row};min-height:56px`, "data-testid": dir ? `pad-${dir}` : "" }, label); if (dir) { b.addEventListener("pointerdown", () => { this.route = []; this.held.push(dir); }); const up = () => { this.held = this.held.filter((k) => k !== dir); }; b.addEventListener("pointerup", up); b.addEventListener("pointerleave", up); } this.pad.append(b); };
    mk("▲", "up", 2, 1); mk("◀", "left", 1, 2); mk("▶", "right", 3, 2); mk("▼", "down", 2, 3); ui.append(this.menu, this.nearby, this.pad);
  }
  interactFirst(): void { const n = this.ctl.nearby(); const npc = n.npcs.find((x) => x.available); if (npc) { this.ctl.interactNpc(npc.id); return; } const poi = n.pois.find((x) => x.available); if (poi) this.ctl.interactPoi(poi.id); }
  private refresh(): void {
    this.status?.setText(`${this.ctl.status}${habitatAt(services.data.region, this.ctl.x, this.ctl.y) ? "  [" + nameOf(habitatAt(services.data.region, this.ctl.x, this.ctl.y)!).replace("hab_", "") + "]" : ""}`);
    const key = objectiveKey({ beasts: [], npcs: this.ctl.npcs, pois: this.ctl.pois }); this.objective?.setText(services.allowProposed ? str(services.data, key, true) : "");
    this.drawActors(); if (!this.nearby) return; this.nearby.replaceChildren(); const n = this.ctl.nearby();
    for (const o of n.npcs) { const b = button(`Talk: ${nameOf(o.id)}${o.available ? "" : "\n" + this.ctl.npcWhy(o)}`, () => { this.ctl.interactNpc(o.id); }, "", `npc-${o.id}`); b.toggleAttribute("disabled", !o.available); this.nearby.append(b); }
    for (const o of n.pois) { const b = button(`Investigate: ${nameOf(o.id)}${o.available ? "" : "\n" + errorText("poi_unavailable")}`, () => { this.ctl.interactPoi(o.id); }, "", `poi-${o.id}`); b.toggleAttribute("disabled", !o.available); this.nearby.append(b); }
    if (this.flow?.phase === "idle" && this.waiting) this.nearby.append(button("Resume the waiting encounter", () => { this.ctl.locked = true; services.rt.resume("resume"); }, "", "resume-encounter"));
  }
  waiting = false;

  // ---- encounter: pre-battle confirmation ---------------------------------------------------------------------------------------------------------------
  private async showConfirmation(v: BattleView, src: string): Promise<void> {
    this.ctl.locked = true; this.panelOpen = true; if (v.phase === "pending" && src !== "resume") { this.flow.open(); return; } if (v.phase === "pending") { this.flow.open(); return; }
    const s = v.setup!; const p = openPanel(s.npcId ? `Challenge: ${nameOf(s.npcId)}` : "A wild Beast appeared!", "confirm"); this.beastsBefore.clear();
    const fr = await services.api.formation(); const model = fr.ok ? FormationModel.create(fr.data!.formation.beasts, s.formation.positions, s.formation.reserve) : null;
    for (const b of (await services.api.beasts()).data?.beasts ?? []) this.beastsBefore.set(b.id, b.level);
    if (s.npcId === "npc_ph_04" && !localStorage.getItem("hiraya.hint.h10")) { const hint = str(services.data, "ui.hint.h10", false); if (hint) { p.body.append(h("div", { class: "card", "data-testid": "hint-h10" }, hint)); localStorage.setItem("hiraya.hint.h10", "1"); } }   // approved text only, once
    p.body.append(h("div", { class: "card", "data-testid": "enemy-side" }, h("b", {}, "Opponent"), ...s.enemy.map((e) => h("div", {}, `${nameOf(e.speciesId)} · Lv ${e.level}`))));
    const mine = h("div", { class: "card", "data-testid": "my-side" }, h("b", {}, "Your formation")); const redraw = () => { mine.replaceChildren(h("b", {}, "Your formation")); for (const pn of ["front", "mid", "back"] as const) { const id = model?.positions[pn] ?? s.formation.positions[pn] ?? ""; const b = id ? model?.beasts.get(id) : null; mine.append(h("div", {}, `${pn}: ${b ? `${nameOf(b.speciesId)} Lv ${b.level} HP ${b.hp}` : "empty"}`)); } for (const c of s.corrections) mine.append(h("div", { class: "muted" }, errorText("beast_not_ready", { speciesName: "A Beast" }).replace("A Beast", nameOf(c.was)))); }; redraw(); p.body.append(mine);
    let custom = false; const edit = button("Edit formation (this battle only)", () => {
      if (!model) return; custom = true; const box = h("div", { class: "card", "data-testid": "edit-box" }, h("b", {}, "Choose a Beast for each position"));
      for (const pn of ["front", "mid", "back"] as const) {
        const sel = h("select", { "data-testid": `sel-${pn}` }) as HTMLSelectElement; sel.append(h("option", { value: "" }, "(empty)"));
        for (const id of model.order) { const b = model.beasts.get(id)!; if (b.ready) sel.append(h("option", { value: id }, `${nameOf(b.speciesId)} Lv ${b.level}`)); }
        sel.value = model.positions[pn]; sel.addEventListener("change", () => { const cur = model.positions[pn]; if (sel.value === "") { if (model.activeCount() > 1) { model.remove(model.positions[pn]); model.positions[pn] = ""; } else { p.status.textContent = errorText("no_active_beast"); } } else { const e = model.assign(sel.value, pn); p.status.textContent = e ? errorText(e) : ""; } void cur; redraw(); for (const q of ["front", "mid", "back"] as const) { const o = box.querySelector(`[data-testid=sel-${q}]`) as HTMLSelectElement | null; if (o) o.value = model.positions[q]; } });
        box.append(h("label", { class: "row" }, pn, sel));
      }
      p.body.append(box);
    }, "", "edit-formation");
    const fight = button("Fight", () => { p.close(); this.panelOpen = false; this.flow.confirm(custom && model ? model.toConfirmFormation() : undefined); }, "primary", "fight");
    const later = button(v.setup?.npcId ? "Not now" : "Not now (the Beast will wait)", () => { p.close(); this.panelOpen = false; this.waiting = !s.npcId; this.flow.cancel(); }, "", "not-now");
    p.body.append(h("div", { class: "row", style: "width:100%" }, fight, edit, later));
  }

  // ---- battle ----------------------------------------------------------------------------------------------------------------------------------------------------
  private startBattle(v: BattleView): void {
    this.panelOpen = true; this.waiting = false; this.menu.style.display = "none"; this.nearby.style.display = "none"; this.pad.style.display = "none";
    this.scene.pause(); this.scene.launch("battle", { view: v, flow: this.flow, beastsBefore: this.beastsBefore, done: () => this.endBattle() });
  }
  private endBattle(): void {
    this.scene.stop("battle"); this.scene.resume(); this.panelOpen = false; this.ctl.locked = false; this.menu.style.display = "flex"; this.nearby.style.display = "flex"; this.pad.style.display = matchMedia("(pointer: coarse)").matches ? "grid" : "none";
    this.flow.phase = "idle"; this.flow.battleId = ""; services.rt.worldResume("world"); this.ctl.status = "Battle over.";
  }
}
export type { Panel };
export { DIRS, inRect };
