import Phaser from "phaser";
import { button, C, text, toast, W, H, type Button } from "../ui/kit.ts";
import { buildWorld, T, type Facing, type WorldView } from "../world/art.ts";
import { Controls, isTouch } from "../input/controls.ts";
import { sessionOf } from "./common.ts";
import { nameOf } from "../util/names.ts";
import { errorText } from "../util/errors.ts";
import { objectiveText } from "../util/objective.ts";
import { starterNotice } from "../util/names.ts";

const STEP_GAP_MS = 260, CENTER = { x: 45, y: 50 };
const DIRS: Record<Facing, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
type Snap = { regionId: string; x: number; y: number; serverTimeMs: number; npcs: any[]; pois: any[] };

/** The overworld. The server decides where the Tamer is: one step request per 260 ms, the next only after the server answered, nothing predicted (D-ENG). Interactions, encounters and
 *  battles are server events; this scene only draws them and opens the matching screen. */
export class WorldScene extends Phaser.Scene {
  private world!: WorldView; private controls!: Controls; private snap: Snap | null = null; private pos = { x: 48, y: 51 }; private stepping = false; private lastSend = 0; private pendingDir: Facing = "down";
  private overlay = ""; private waitingId = ""; private opened = new Set<string>(); private objective!: Phaser.GameObjects.Text; private status!: Phaser.GameObjects.Text; private banner!: Phaser.GameObjects.Text;
  private list: Phaser.GameObjects.GameObject[] = []; private resumeBtn!: Button; private offs: (() => void)[] = []; private objTimer = 0;
  constructor() { super("World"); }
  create(): void {
    const ses = sessionOf(this), rt = ses.rt; this.cameras.main.setBackgroundColor(0x1a2a1f); this.opened.clear(); this.overlay = ""; this.stepping = false;
    this.world = buildWorld(this); this.cameras.main.setBounds(0, 0, this.world.mapW, this.world.mapH); this.cameras.main.startFollow(this.world.tamer.sprite, true, 1, 1, 0, -40).setRoundPixels(true);
    this.controls = new Controls(this, isTouch() || ses.cfg.debug);
    this.objective = text(this, 12, 8, "", 20, C.text, { backgroundColor: "#0e1820cc", padding: { x: 10, y: 5 }, wordWrap: { width: 900 } }).setScrollFactor(0).setDepth(10000);
    this.status = text(this, 12, 46, "", 16, C.dim, { backgroundColor: "#0e182099", padding: { x: 8, y: 3 } }).setScrollFactor(0).setDepth(10000);
    this.banner = text(this, W / 2, 80, "", 22, "#ffd75e", { backgroundColor: "#000000bb", padding: { x: 14, y: 8 } }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(11000).setVisible(false);
    button(this, W - 190, 10, 170, 52, "Collection", () => this.open("Collection")).setScrollFactor(0).setDepth(10000);
    this.resumeBtn = button(this, W - 410, 10, 210, 52, "Resume encounter", () => { if (!this.overlay) rt.resume("resume"); }, true).setScrollFactor(0).setDepth(10000).setVisible(false);
    const on = <K extends Parameters<typeof rt.on>[0]>(k: K, f: Parameters<typeof rt.on<K>>[1]) => this.offs.push(rt.on(k, f));
    on("world_state", (m) => { this.snap = m as unknown as Snap; this.pos = { x: m["x"], y: m["y"] }; this.stepping = false; this.world.tamer.place(m["x"], m["y"]); this.afterWorld(); this.setStatus(`At (${m["x"]}, ${m["y"]}).`); });
    on("move_ok", (x, y) => { this.pos = { x, y }; this.stepping = false; this.world.tamer.stepTo(x, y, this.pendingDir, performance.now()); this.drawList(); this.setStatus(`At (${x}, ${y}).`); });
    on("move_reject", (reason, x, y) => { this.pos = { x, y }; this.stepping = false; this.world.tamer.place(x, y); this.setStatus(errorText(reason)); });
    on("server_error", (code, _m, ref) => { if (["step", "npc", "poi"].includes(ref)) { this.stepping = false; this.setStatus(errorText(code)); } if (ref === "resume" && code === "not_found") this.setStatus("There is no encounter waiting."); });
    on("encounter_started", (m) => this.onView(m["view"])); on("battle_state", (v) => this.onView(v)); on("battle_opened", (v) => this.onView(v));
    on("battle_none", () => { this.waitingId = ""; this.resumeBtn.setVisible(false); });
    on("state", (s) => { this.banner.setVisible(s !== "ready").setText(s === "ready" ? "" : "Connection lost. Reconnecting..."); });
    on("reconnected", () => { if (!this.overlay) { rt.worldResume(); rt.resume("resume"); } });
    const ge = this.game.events;
    const closed = (name: string, data: any) => this.onClosed(name, data), openReq = (n: string) => this.open(n), start = (id: string, events: any[], view: any, npcId: string) => { this.overlay = "Battle"; this.scene.launch("Battle", { battleId: id, events, view, npcId }); };
    ge.on("overlay:closed", closed); ge.on("overlay:open", openReq); ge.on("battle:start", start);
    this.events.once("shutdown", () => { this.offs.splice(0).forEach((o) => o()); ge.off("overlay:closed", closed); ge.off("overlay:open", openReq); ge.off("battle:start", start); this.controls.destroy(); this.world.destroy(); });
    void ses.connectRealtime().then(() => { rt.worldResume("world"); rt.resume("resume"); });
    const note = starterNotice(ses.pendingKit); if (note) { toast(this, note, 9000); ses.pendingKit = []; }
    (window as any).__hiraya = ses.cfg.debug ? { game: this.game, scene: this, session: ses, press: (label: string) => pressByLabel(label), pos: () => this.pos, snap: () => this.snap, overlay: () => this.overlay, setSpeed: (n: number) => { (this.scene.get("Battle") as any).speedScale = n; } } : undefined;
  }
  private setStatus(t: string): void { this.status.setText(t); }
  private open(name: string): void { if (this.overlay) return; this.overlay = name; this.controls.setHidden(true); this.scene.launch(name); }
  private onClosed(name: string, data: any): void {
    this.overlay = ""; this.controls.setHidden(false); const rt = sessionOf(this).rt; this.opened.clear();
    if (name === "PreBattle") { if (data?.failed) { this.waitingId = ""; this.setStatus(data.failed); } else if (data?.persisted) { this.waitingId = data.id; this.setStatus("The encounter is waiting. You can resume it."); } else this.setStatus("Cancelled."); }
    if (name === "Battle") { this.waitingId = ""; rt.worldResume("world"); }
    this.resumeBtn.setVisible(this.waitingId !== ""); this.refreshObjective(); this.drawList();
  }
  private onView(view: any): void {
    if (!view || this.overlay === "Battle") return; const rt = sessionOf(this).rt;
    if (view.status === "setup" && view.setup) {
      if (view.phase === "pending") { if (!this.opened.has(view.id)) { this.opened.add(view.id); rt.openBattle(view.id, "open"); } return; }
      if (this.overlay === "PreBattle") return; this.overlay = "PreBattle"; this.controls.setHidden(true); this.scene.launch("PreBattle", { view });
    } else if (view.status === "active" && !view.result) { this.overlay = "Battle"; this.controls.setHidden(true); this.scene.launch("Battle", { battleId: view.id, events: [], view, npcId: view.setup?.npcId ?? "" }); }
  }
  private afterWorld(): void { if (!this.snap) return; this.world.setNpcs(this.snap.npcs); this.world.setGateOpen(this.snap.npcs.some((n) => n.id === "npc_ph_04" && !n.available && n.reason === "done")); this.drawList(); this.refreshObjective(); }
  private refreshObjective(): void {
    const my = ++this.objTimer; void sessionOf(this).api.beasts().then((r) => { if (r.ok && my === this.objTimer && this.snap) this.objective.setText(objectiveText(r.data.beasts, this.snap.npcs, this.snap.pois)); });
  }
  private drawList(): void {
    this.list.splice(0).forEach((o) => o.destroy()); if (!this.snap) return; let y = H - 70; const rt = sessionOf(this).rt; const now = this.snap.serverTimeMs;
    const near = (o: { x: number; y: number }) => Math.abs(o.x - this.pos.x) <= 3 && Math.abs(o.y - this.pos.y) <= 3;
    const add = (label: string, avail: boolean, cb: () => void, why = "") => { const b = button(this, W - 400, y - (why ? 26 : 0), 380, why ? 78 : 52, `Interact: ${label}${why ? "\n" + why : ""}`, cb).setEnabled(avail).setScrollFactor(0).setDepth(10000); this.list.push(b); y -= (why ? 90 : 62); };
    if (Math.max(Math.abs(this.pos.x - CENTER.x), Math.abs(this.pos.y - CENTER.y)) <= 1) add("Tamer Center", true, () => this.open("TamerCenter"));
    for (const n of this.snap.npcs) if (near(n)) add(nameOf(n.id), n.available, () => { if (!this.overlay) rt.npcInteract(n.id, "npc"); }, n.available ? "" : errorText(n.reason ?? "npc_unavailable", { retryAtMs: n.retryAtMs, nowMs: now }));
    for (const p of this.snap.pois) if (near(p)) add(nameOf(p.id), p.available, () => { if (!this.overlay) rt.poiInteract(p.id, "poi"); }, p.available ? "" : errorText("poi_unavailable"));
  }
  override update(time: number): void {
    this.world.update(performance.now());
    if (this.overlay || !this.snap) return; const d = this.controls.held(); this.world.tamer.setHeld(d, performance.now());
    if (!d || this.stepping || !sessionOf(this).rt.isReady() || time - this.lastSend < STEP_GAP_MS) return;
    const [dx, dy] = DIRS[d]; this.stepping = true; this.lastSend = time; this.pendingDir = d; sessionOf(this).rt.moveStep(this.pos.x + dx, this.pos.y + dy, "step");
  }
}
function pressByLabel(label: string): boolean {
  void T; return (window as any).__registry?.(label) ?? false;
}
void toast;
