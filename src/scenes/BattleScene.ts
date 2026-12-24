import Phaser from "phaser";
import { button, C, hpBar, panel, text, W, H } from "../ui/kit.ts";
import { sessionOf, lazyLoad } from "./common.ts";
import { nameOf } from "../util/names.ts";
import { RealtimeClient } from "../net/realtime.ts";
import { endText, ROUND30_HINT, resultLines } from "../util/result.ts";
import { errorText } from "../util/errors.ts";

type Unit = { uid: string; side: "player" | "enemy"; speciesId: string; element: string; level: number; maxHp: number; hp: number; maxAp: number; ap: number; atk: number; def: number; spd: number; statuses: Record<string, { turns?: number } | number>; fainted: boolean; defending: boolean };
const ROW_SCALE: Record<string, number> = { front: 0.8, mid: 0.64, back: 0.52 };
const SLOT_X: Record<string, Record<string, number>> = { player: { front: 470, mid: 330, back: 190 }, enemy: { front: 810, mid: 950, back: 1090 } };
const GROUND_Y = 410, SPECIES = ["beast_ph_01", "beast_ph_02", "beast_ph_03", "beast_ph_04", "beast_ph_05", "beast_ph_06", "beast_ph_07", "beast_ph_08"];

/** The battle screen. The SERVER's view snapshot is the truth: units, HP, AP, statuses, whose turn, the legal actions. Events only drive the log and short animations; when a batch
 *  ends the display is replaced by the snapshot. The client never computes damage, order, capture odds or results (rules live in server/packages/core). */
export class BattleScene extends Phaser.Scene {
  private view: any; private battleId = ""; private units: Record<string, Unit> = {}; private rows: any; private gone = new Set<string>(); private queue: { id: string; events: any[]; view: any }[] = [];
  private busy = false; private sending = false; private gen = 0; private dyn: Phaser.GameObjects.GameObject[] = []; private act: Phaser.GameObjects.GameObject[] = []; private logLines: string[] = []; private logText!: Phaser.GameObjects.Text;
  private statusText!: Phaser.GameObjects.Text; private orderText!: Phaser.GameObjects.Text; private before: any[] = []; private offs: (() => void)[] = []; private hint30 = false; private current = ""; private inspectText!: Phaser.GameObjects.Text;
  speedScale = 1;
  constructor() { super("Battle"); }
  private npcId = "";
  init(d: { battleId: string; events: any[]; view: any; npcId?: string }): void { this.npcId = d.npcId ?? ""; this.battleId = d.battleId; this.view = d.view; this.queue = [{ id: d.battleId, events: d.events, view: d.view }]; this.logLines = []; this.gone.clear(); this.hint30 = false; this.busy = false; this.gen = 0; }
  async create(): Promise<void> {
    const ses = sessionOf(this), rt = ses.rt;
    this.add.rectangle(0, 0, W, H, 0x20262c).setOrigin(0);
    await lazyLoad(this, [{ key: "battle_bg", url: "assets/environments/battle_bg__hab_forest_v0.png" }, ...SPECIES.map((s) => ({ key: `battler_${s}`, url: `assets/beasts/${s}/${s}__battler.png` }))]);
    if (this.textures.exists("battle_bg")) this.add.image(W / 2, H / 2, "battle_bg").setDisplaySize(W, H);
    this.statusText = text(this, 24, 14, "", 26, C.text, { backgroundColor: "#0e182099", padding: { x: 10, y: 4 } }); this.orderText = text(this, W - 24, 14, "", 20, C.text, { backgroundColor: "#0e182099", padding: { x: 10, y: 4 } }).setOrigin(1, 0);
    panel(this, 16, 494, 560, 108, 0x0e1820, 0.85); this.logText = text(this, 28, 498, "", 18, C.text, { wordWrap: { width: 536 }, lineSpacing: 0 });
    this.inspectText = text(this, 600, 498, "Tap a Beast to inspect it.", 18, C.dim, { wordWrap: { width: 660 } });
    const b = await ses.api.beasts(); this.before = b.ok ? b.data.beasts : [];
    this.offs.push(
      rt.on("battle_events", (id, events, view) => { this.sending = false; this.queue.push({ id, events, view }); void this.pump(); }),
      rt.on("battle_state", (view) => { if (view.id !== this.battleId) return; this.gen++; this.queue = []; this.busy = false; this.sending = false; this.view = view; this.sync(view); this.refresh(); this.after(); }),
      rt.on("server_error", (code, _m, ref) => { if (ref !== "cmd") return; this.busy = false; this.sending = false; this.setStatus(errorText(code)); rt.resume("resume"); }),
      rt.on("reconnected", () => rt.resume("resume")),
    );
    this.events.once("shutdown", () => this.offs.splice(0).forEach((o) => o()));
    this.sync(this.view); this.refresh(); void this.pump();
  }
  // ---- model ----
  private sync(view: any): void { this.units = JSON.parse(JSON.stringify(view.state.units)); this.rows = JSON.parse(JSON.stringify(view.state.rows)); this.current = view.state.current ?? ""; }
  private name(uid: string): string { const u = this.units[uid]; return u ? `${nameOf(u.speciesId)} (${u.side === "player" ? "yours" : "foe"})` : uid; }
  private describe(e: any): { t: string; hold: number } {
    const n = (u: string) => this.name(u);
    switch (e.type) {
      case "round_start": return { t: `Round ${e.round}`, hold: 0.5 }; case "replacement": return { t: `${n(e.uid)} steps in`, hold: 0.35 };
      case "dot": return { t: `${n(e.uid)} takes ${e.damage} from ${nameOf(e.status)}`, hold: 0.35 }; case "turn_skipped": return { t: `${n(e.uid)} is ${nameOf(e.status).toLowerCase()}: turn skipped`, hold: 0.35 };
      case "card_used": return { t: `${n(e.uid)} uses ${nameOf(e.cardId)}`, hold: 0.35 }; case "damage": return { t: `${n(e.uid)} takes ${e.amount} damage`, hold: 0.6 };
      case "heal": return { t: `${n(e.uid)} recovers ${e.amount}`, hold: 0.35 }; case "status_applied": return { t: `${n(e.uid)} gets ${nameOf(e.status)}`, hold: 0.35 };
      case "status_expired": return { t: `${nameOf(e.status)} wears off on ${n(e.uid)}`, hold: 0.35 }; case "defend": return { t: `${n(e.uid)} defends until its next turn`, hold: 0.35 };
      case "switch": return { t: `${n(e.out)} is swapped for ${n(e.in)}`, hold: 0.35 }; case "reposition": return { t: `${n(e.uid)} moves to the ${e.to} row`, hold: 0.35 };
      case "faint": return { t: `${n(e.uid)} faints`, hold: 0.8 }; case "capture_attempt": return { t: `Capsule used: ${e.success ? "captured!" : "it broke free!"}`, hold: 0.8 };
      case "flee_attempt": return { t: e.success ? "You got away" : "You could not get away", hold: 0.35 }; case "battle_end": return { t: endText(e.result ?? {}), hold: 0.8 };
    }
    return { t: "", hold: 0 };
  }
  private apply(e: any): void {
    const u = e.uid ? this.units[e.uid] : undefined;
    switch (e.type) {
      case "damage": if (u) u.hp = Math.max(0, u.hp - e.amount); this.flash(e.uid, 0xff6666); break;
      case "dot": if (u) u.hp = Math.max(0, u.hp - e.damage); this.flash(e.uid, 0xb06fd0); break;
      case "heal": if (u) u.hp = Math.min(u.maxHp, u.hp + e.amount); this.flash(e.uid, 0x6fcf7f); break;
      case "faint": if (u) { u.hp = 0; u.fainted = true; } break; case "ap_regen": if (u) u.ap = e.ap; break; case "turn_start": this.current = e.uid; break;
      case "capture_attempt": if (e.success) for (const k of Object.keys(this.units)) if (this.units[k]!.side === "enemy") this.gone.add(k); break;
    }
  }
  private sprites = new Map<string, Phaser.GameObjects.Image>();
  private flash(uid: string, color: number): void { const s = this.sprites.get(uid); if (!s) return; s.setTint(color); this.time.delayedCall(180, () => s.clearTint()); this.tweens.add({ targets: s, x: s.x + (this.units[uid]?.side === "player" ? -8 : 8), yoyo: true, duration: 70 }); }
  private async pump(): Promise<void> {
    if (this.busy) return; const item = this.queue.shift(); if (!item) return; if (item.id !== this.battleId) return void this.pump();
    this.busy = true; const gen = this.gen; this.clearActions(); this.setStatus("...");
    for (const e of item.events) {
      const d = this.describe(e); if (d.t) this.addLog(d.t);
      this.apply(e); this.refresh(); if (d.t === "" && e.type !== "turn_start") continue;
      if (this.speedScale > 0 && d.hold > 0) await new Promise((r) => this.time.delayedCall(Math.min(d.hold, 0.45) * 1000 * this.speedScale, () => r(null))); if (gen !== this.gen) return;
    }
    this.view = item.view; this.sync(item.view); this.refresh(); this.busy = this.queue.length > 0; if (!this.busy) this.after(); else void this.pump();
  }
  // ---- drawing ----
  private refresh(): void {
    this.dyn.splice(0).forEach((o) => o.destroy()); this.sprites.clear(); const add = <T extends Phaser.GameObjects.GameObject>(o: T): T => { this.dyn.push(o); return o; };
    for (const side of ["enemy", "player"] as const) for (const row of ["back", "mid", "front"]) {
      const uid = this.rows?.[side]?.[row] as string | null; if (!uid || this.gone.has(uid)) continue; const u = this.units[uid]; if (!u || !u.speciesId) continue;
      const x = SLOT_X[side]![row]!, sc = ROW_SCALE[row]!, key = `battler_${u.speciesId}`;
      if (this.textures.exists(key)) {
        const im = add(this.add.image(x, GROUND_Y, key).setOrigin(0.5, 1).setFlipX(side === "enemy" ? false : true)); im.setScale((300 * sc) / im.height).setDepth(GROUND_Y + sc); if (u.fainted) im.setAlpha(0.35).setAngle(side === "player" ? -80 : 80);
        im.setInteractive(); im.on("pointerup", () => this.inspect(uid)); this.sprites.set(uid, im);
      }
      const lw = 190, lx = x - lw / 2, ly = GROUND_Y + 8 + (row === "front" ? 0 : row === "mid" ? 20 : 40) * 0;
      add(this.add.rectangle(lx - 4, ly - 2, lw + 8, 64, 0x0e1820, 0.82).setOrigin(0).setDepth(900));
      const nm = add(text(this, lx, ly, `${nameOf(u.speciesId)} L${u.level}`, 16, uid === this.current ? "#ffd75e" : C.text).setDepth(901));
      const hb = add(hpBar(this, lx, ly + 22, lw, 12, u.hp, u.maxHp).setDepth(901));
      const st = Object.keys(u.statuses ?? {}).map((s) => nameOf(s)).join(", ");
      add(text(this, lx, ly + 38, `HP ${u.hp}/${u.maxHp}${u.side === "player" ? `  AP ${u.ap}` : ""}${st ? "  " + st : ""}${u.defending ? "  🛡" : ""}`, 13, C.dim).setDepth(901)); void nm; void hb;
    }
    const st = this.view?.state; if (st) { this.orderText.setText(`Round ${st.round} · Order: ${(st.order as string[]).map((u) => nameOf(this.units[u]?.speciesId ?? "")).join(" › ")}`); if (st.capsules != null) add(text(this, W - 24, 44, `Capsules: ${st.capsules}`, 20, C.text, { backgroundColor: "#0e182099", padding: { x: 8, y: 3 } }).setOrigin(1, 0).setDepth(950)); }
  }
  private inspect(uid: string): void {
    const u = this.units[uid]; if (!u) return; const st = Object.entries(u.statuses ?? {}).map(([k, v]) => `${nameOf(k)}${typeof v === "object" && v?.turns ? ` (${v.turns})` : ""}`).join(", ");
    this.inspectText.setText(`${nameOf(u.speciesId)} L${u.level} · ${nameOf(u.element)}\nHP ${u.hp}/${u.maxHp}  AP ${u.ap}/${u.maxAp}\nATK ${u.atk}  DEF ${u.def}  SPD ${u.spd}\nStatus: ${st || "none"}`);
  }
  private setStatus(t: string): void { this.statusText.setText(t); }
  private addLog(t: string): void { this.logLines.push(t); this.logLines = this.logLines.slice(-4); this.logText.setText(this.logLines.join("\n")); }
  private clearActions(): void { this.act.splice(0).forEach((o) => o.destroy()); }
  private after(): void {
    this.clearActions(); if (!this.view) return;
    if (this.view.result) return void this.showResult(this.view.result);
    const cur = this.current, u = this.units[cur]; if (!cur || !u || u.side !== "player") { this.setStatus("Waiting..."); return; }
    this.setStatus(`Round ${this.view.state.round} - ${this.name(cur)}: choose an action`);
    const legal = this.view.legal as any[]; let i = 0; const col = (n: number) => 16 + (n % 3) * 250, row = (n: number) => 612 + Math.floor(n / 3) * 52;
    for (const a of legal) {
      let label = ""; switch (a.type) {
        case "basic_attack": label = "Basic Attack"; break; case "card": label = nameOf(a.cardId); break; case "defend": label = "Defend"; break; case "switch": label = "Switch..."; break;
        case "capsule": label = `Use Capsule (${this.view.state.capsules})`; break; case "flee": label = "Flee"; if (this.view.state.round >= 30 && !this.hint30) { this.hint30 = true; this.addLog(ROUND30_HINT); } break; default: continue;   // reposition: positions are locked once combat begins (D-DES-035)
      }
      this.act.push(button(this, col(i), row(i), 236, 46, label, () => this.choose(a), a.type === "capsule")); i++;
    }
  }
  private options(a: any): string[] { if (a.type === "switch") return a.reserve; if (a.type === "reposition") return a.toRows; return Array.isArray(a.targets) ? a.targets : []; }
  private choose(a: any): void {
    if (this.busy || this.sending) return; const o = this.options(a);
    if (o.length === 0) return this.send(a, ""); if (o.length === 1 && a.type !== "switch") return this.send(a, o[0]!);
    this.clearActions(); this.setStatus("Choose:"); o.forEach((x, i) => this.act.push(button(this, 16 + (i % 3) * 250, 612 + Math.floor(i / 3) * 52, 236, 46, this.units[x] ? this.name(x) : x, () => this.send(a, x))));
    this.act.push(button(this, 16 + (o.length % 3) * 250, 612 + Math.floor(o.length / 3) * 52, 236, 46, "Back", () => this.after()));
  }
  private send(a: any, choice: string): void {
    const cmd = RealtimeClient.makeCommand(a, this.current, this.view.state.seq, choice); if (!cmd) return;
    this.sending = true; this.clearActions(); this.setStatus("Sending..."); sessionOf(this).rt.sendCommand(this.battleId, cmd, "cmd");
  }
  // ---- end ----
  private async showResult(result: any): Promise<void> {
    this.setStatus(endText(result)); const ses = sessionOf(this), setup = this.view.setup ?? {}; const a = await ses.api.beasts();
    const foe = Object.values(this.units).find((u) => u.side === "enemy"); const kind = this.view.kind ?? "wild", npcId = this.npcId || setup.npcId || "";
    const lines = resultLines(result, kind, npcId, this.before, a.ok ? a.data.beasts : [], foe ? nameOf(foe.speciesId) : "");
    this.clearActions(); this.add.rectangle(0, 0, W, H, 0x000000, 0.6).setOrigin(0).setDepth(2000).setInteractive();
    panel(this, W / 2 - 360, 170, 720, 80 + lines.length * 40 + 90, C.panel).setDepth(2001);
    lines.forEach((l, i) => text(this, W / 2 - 330, 200 + i * 40, l, 24, C.text, { wordWrap: { width: 660 } }).setDepth(2002));
    button(this, W / 2 - 120, 200 + lines.length * 40 + 24, 240, 56, "Continue", () => { this.game.events.emit("overlay:closed", "Battle", { result, kind, npcId }); this.scene.stop(); }, true).setDepth(2002);
  }
}
