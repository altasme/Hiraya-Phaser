// Small UI toolkit over Phaser game objects: buttons, panels, labels, toast. Design space is 1280x720 (the scale manager fits it to any screen); touch targets are >= 48 px.
// Every button registers itself in `registry` so browser tests and accessibility tooling can find and press it by label (window.__hiraya.press("Label")).
import Phaser from "phaser";

export const W = 1280, H = 720;
export const C = { bg: 0x14202a, panel: 0x1f2f3b, panel2: 0x2a3f4f, edge: 0x4c6a7e, accent: 0x7fd18b, accentDark: 0x3f8f55, warn: 0xe0a458, bad: 0xd66a6a, text: "#f2f6f8", dim: "#9fb4c2", hp: 0x6fcf7f, hpLow: 0xe0a458, hpCrit: 0xd66a6a, ap: 0x6fa8dc } as const;
export const FONT = "system-ui, 'Segoe UI', Roboto, 'Noto Sans', sans-serif";

export interface Pressable { caption: string; press(): void; enabled(): boolean; shown(): boolean }
export const registry = new Set<Pressable>();

export function text(s: Phaser.Scene, x: number, y: number, str: string, size = 22, color: string = C.text, o: Phaser.Types.GameObjects.Text.TextStyle = {}): Phaser.GameObjects.Text {
  return s.add.text(x, y, str, { fontFamily: FONT, fontSize: `${size}px`, color, ...o });
}

export function panel(s: Phaser.Scene, x: number, y: number, w: number, h: number, fill: number = C.panel, alpha = 0.96, radius = 14): Phaser.GameObjects.Graphics {
  const g = s.add.graphics({ x, y }); g.fillStyle(fill, alpha).fillRoundedRect(0, 0, w, h, radius).lineStyle(2, C.edge, 1).strokeRoundedRect(0, 0, w, h, radius); return g;
}

export class Button extends Phaser.GameObjects.Container implements Pressable {
  private bg: Phaser.GameObjects.Graphics; private txt: Phaser.GameObjects.Text; private isOn = true; private cb: () => void;
  caption: string; override w: number; h: number; primary: boolean;
  constructor(scene: Phaser.Scene, x: number, y: number, w: number, h: number, label: string, cb: () => void, primary = false) {
    super(scene, x, y); this.caption = label; this.w = w; this.h = h; this.cb = cb; this.primary = primary;
    this.bg = scene.add.graphics(); this.txt = text(scene, w / 2, h / 2, label, Math.min(24, Math.floor(h * 0.42)), C.text, { align: "center", wordWrap: { width: w - 16 } }).setOrigin(0.5);
    this.add([this.bg, this.txt]); this.setSize(w, h); this.draw(false);
    this.setInteractive(new Phaser.Geom.Rectangle(0, 0, w, h), Phaser.Geom.Rectangle.Contains);
    this.on("pointerover", () => this.isOn && this.draw(true)); this.on("pointerout", () => this.draw(false));
    this.on("pointerup", () => { if (this.isOn) this.press(); });
    scene.add.existing(this); registry.add(this);
    this.once(Phaser.GameObjects.Events.DESTROY, () => registry.delete(this));
  }
  private draw(hover: boolean): void {
    const base = !this.isOn ? 0x2a3640 : this.primary ? (hover ? C.accent : C.accentDark) : (hover ? C.edge : C.panel2);
    this.bg.clear().fillStyle(base, 1).fillRoundedRect(0, 0, this.w, this.h, 10).lineStyle(2, this.isOn ? C.edge : 0x3a4852, 1).strokeRoundedRect(0, 0, this.w, this.h, 10);
    this.txt.setColor(this.isOn ? C.text : "#6f8190");
  }
  setLabel(l: string): this { this.caption = l; this.txt.setText(l); return this; }
  setEnabled(e: boolean): this { this.isOn = e; this.draw(false); return this; }
  enabled(): boolean { return this.isOn; }
  shown(): boolean { return this.active && this.visible && this.scene.scene.isActive(); }
  press(): void { if (this.isOn) this.cb(); }
}

export function button(s: Phaser.Scene, x: number, y: number, w: number, h: number, label: string, cb: () => void, primary = false): Button { return new Button(s, x, y, w, h, label, cb, primary); }

/** A transient message at the bottom centre (clear of the Tamer, the painted sign and the objective line). */
export function toast(s: Phaser.Scene, msg: string, ms = 3200): void {
  const t = text(s, W / 2, H - 88, msg, 22, C.text, { backgroundColor: "#0e1820", padding: { x: 18, y: 10 }, align: "center", wordWrap: { width: 720 } }).setOrigin(0.5, 1).setDepth(10000).setScrollFactor(0);
  s.time.delayedCall(ms, () => t.destroy());
}

/** Wraps a Phaser DOM form element: inputs are real HTML (mobile keyboards, password managers, accessibility). */
export function domForm(s: Phaser.Scene, x: number, y: number, html: string, width = 420): Phaser.GameObjects.DOMElement {
  const el = s.add.dom(x, y).createFromHTML(`<div class="hform" style="width:${width}px;font-family:${FONT};color:#f2f6f8">${html}</div>`);
  return el;
}

export function hpColor(hp: number, max: number): number { const p = max > 0 ? hp / max : 0; return p <= 0.25 ? C.hpCrit : p <= 0.5 ? C.hpLow : C.hp; }
export function hpBar(s: Phaser.Scene, x: number, y: number, w: number, h: number, hp: number, max: number): Phaser.GameObjects.Graphics {
  const g = s.add.graphics({ x, y }); g.fillStyle(0x0b1218, 1).fillRoundedRect(0, 0, w, h, 4); const f = max > 0 ? Math.max(0, Math.min(1, hp / max)) : 0;
  if (f > 0) g.fillStyle(hpColor(hp, max), 1).fillRoundedRect(1, 1, Math.max(2, (w - 2) * f), h - 2, 3); return g;
}
