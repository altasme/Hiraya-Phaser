import Phaser from "phaser";
import { button, C, text, W, H, type Button } from "./kit.ts";
import { nameOf } from "../util/names.ts";
import { lazyLoad } from "../scenes/common.ts";

/** Opaque full-screen backdrop + title + (optional) close button for the management screens (Collection, Formation, Tamer Center, pre-battle). */
export function openOverlay(s: Phaser.Scene, title: string, onClose?: () => void, closeLabel = "Close"): { close: Button | null; status: Phaser.GameObjects.Text } {
  s.add.rectangle(0, 0, W, H, C.bg, 1).setOrigin(0).setInteractive();
  text(s, 40, 22, title, 36, C.text, { fontStyle: "bold" });
  const close = onClose ? button(s, W - 190, 18, 150, 52, closeLabel, onClose) : null;
  const status = text(s, W / 2, H - 28, "", 20, C.dim).setOrigin(0.5);
  return { close, status };
}
/** Closes an overlay scene and tells the world scene (it listens on the game events). */
export function closeOverlay(s: Phaser.Scene, name: string, data?: unknown): void { s.game.events.emit("overlay:closed", name, data); s.scene.stop(); }
export const portraitKey = (id: string): string => `portrait_${id}`;
export const portraitFiles = (ids: string[]) => [...new Set(ids)].map((id) => ({ key: portraitKey(id), url: `assets/beasts/${id}/${id}__portrait.png` }));
export const loadPortraits = (s: Phaser.Scene, ids: string[]): Promise<void> => lazyLoad(s, portraitFiles(ids));
export const posName = (p: string): string => ({ front: "Front", mid: "Mid", back: "Back" } as Record<string, string>)[p] ?? p;
export const stateText = (st: string): string => ({ healthy: "Healthy", damaged: "Damaged", fainted: "Fainted", tamed: "Tamed", captured: "Captured – can't battle yet", recovering: "Recovering" } as Record<string, string>)[st] ?? "";
export const beastLine = (b: { speciesId: string; level: number; hp: number; maxHp: number }): string => `${nameOf(b.speciesId)}  L${b.level}  HP ${b.hp}/${b.maxHp}`;
export const clock = (sec: number): string => `${String(Math.floor(Math.max(sec, 0) / 60)).padStart(2, "0")}:${String(Math.max(sec, 0) % 60).padStart(2, "0")}`;
