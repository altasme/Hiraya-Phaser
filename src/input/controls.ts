// Input abstraction: keyboard, on-screen d-pad (touch) and gamepad-free pointer all produce ONE "held direction" the world scene polls. Nothing here talks to the server.
import Phaser from "phaser";
import { C, H } from "../ui/kit.ts";
import type { Facing } from "../art/world/buildWorld.ts";

export class Controls {
  private keys: Record<string, Phaser.Input.Keyboard.Key> = {}; private pad: Facing | "" = ""; private objs: Phaser.GameObjects.GameObject[] = [];
  constructor(private scene: Phaser.Scene, withPad: boolean) {
    const kb = scene.input.keyboard; if (kb) for (const [n, c] of Object.entries({ up: "UP", down: "DOWN", left: "LEFT", right: "RIGHT", w: "W", s: "S", a: "A", d: "D" })) this.keys[n] = kb.addKey(c, false);
    if (withPad) this.buildPad();
  }
  private buildPad(): void {
    const cx = 130, cy = H - 130, r = 54;
    const mk = (dx: number, dy: number, dir: Facing, glyph: string) => {
      const g = this.scene.add.graphics().setScrollFactor(0).setDepth(20000).setAlpha(0.55); g.fillStyle(C.panel2, 1).fillRoundedRect(cx + dx * r - r / 2 - 6, cy + dy * r - r / 2 - 6, r + 12, r + 12, 12).lineStyle(2, C.edge, 1).strokeRoundedRect(cx + dx * r - r / 2 - 6, cy + dy * r - r / 2 - 6, r + 12, r + 12, 12);
      const t = this.scene.add.text(cx + dx * r, cy + dy * r, glyph, { fontSize: "30px", color: C.text }).setOrigin(0.5).setScrollFactor(0).setDepth(20001);
      const z = this.scene.add.zone(cx + dx * r, cy + dy * r, r + 12, r + 12).setScrollFactor(0).setInteractive().setDepth(20002);
      z.on("pointerdown", () => { this.pad = dir; }); z.on("pointerup", () => { if (this.pad === dir) this.pad = ""; }); z.on("pointerout", () => { if (this.pad === dir) this.pad = ""; });
      this.objs.push(g, t, z);
    };
    this.scene.input.addPointer(2);
    mk(0, -1, "up", "▲"); mk(0, 1, "down", "▼"); mk(-1, 0, "left", "◀"); mk(1, 0, "right", "▶");
  }
  /** The direction held right now ("" = none). Pad wins over keys so a touch is never fought by a stuck key. */
  held(): Facing | "" {
    if (this.pad) return this.pad;
    const k = this.keys; const on = (n: string) => !!k[n]?.isDown;
    if (on("up") || on("w")) return "up"; if (on("down") || on("s")) return "down"; if (on("left") || on("a")) return "left"; if (on("right") || on("d")) return "right"; return "";
  }
  setHidden(h: boolean): void { this.objs.forEach((o) => (o as any).setVisible?.(!h)); if (h) this.pad = ""; }
  destroy(): void { this.objs.forEach((o) => o.destroy()); this.objs = []; Object.values(this.keys).forEach((k) => this.scene.input.keyboard?.removeKey(k)); }
}
export const isTouch = (): boolean => typeof window !== "undefined" && ("ontouchstart" in window || navigator.maxTouchPoints > 0);
