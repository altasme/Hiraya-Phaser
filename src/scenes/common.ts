import Phaser from "phaser";
import type { Session } from "../state/session.ts";
import { C, text } from "../ui/kit.ts";

export const sessionOf = (s: Phaser.Scene): Session => s.game.registry.get("session") as Session;
export function go(s: Phaser.Scene, next: string, data?: object): void { s.scene.start(next, data); }

/** Where the account flow goes next (same states as the Godot Boot: login / tamer_creation / starter pick / world). */
export async function route(s: Phaser.Scene, next: "login" | "tamer_creation" | "ready"): Promise<void> {
  const ses = sessionOf(s);
  if (next === "login") return go(s, "Auth");
  if (next === "tamer_creation") return go(s, "Tamer");
  const b = await ses.api.beasts();
  if (b.ok && b.data.beasts.length === 0) return go(s, "Starter");
  if (b.ok) ses.demoTaming = Boolean((b.data as any).demoTaming);
  return go(s, "World");
}

/** Loads textures the scene needs now (battlers, portraits) and resolves when they are in the cache. Already-cached keys are skipped. */
export function lazyLoad(s: Phaser.Scene, files: { key: string; url: string }[]): Promise<void> {
  const need = files.filter((f) => !s.textures.exists(f.key));
  if (need.length === 0) return Promise.resolve();
  return new Promise((res) => { for (const f of need) s.load.image(f.key, f.url); s.load.once("complete", () => res()); s.load.once("loaderror", () => undefined); s.load.start(); });
}

export function title(s: Phaser.Scene, str: string, y = 48): Phaser.GameObjects.Text { return text(s, 640, y, str, 40, C.text, { fontStyle: "bold" }).setOrigin(0.5); }
