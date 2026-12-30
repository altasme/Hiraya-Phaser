// Shared Beast presentation for the menu screens (ART screen audit v1, rule 5): a Beast is ALWAYS shown as its full-body battler art on an element-tinted glow, never as a cropped head. Real data only.
import Phaser from 'phaser';
import { beastBounds, beastKey } from '../art/beasts';
import { elementGlyph } from './icons';
import { FONT, SANS } from './kit';

/** The full-body battler, fitted into maxW x maxH and centred on (cx, cy) by its VISIBLE bounds (not the padded texture). Falls back to the head portrait if the battler texture is missing. */
/** Species whose `<id>_p` portrait is already queued by some scene: the texture manager is shared, so a second scene loading the same key while the first load is in flight fails with "Texture key already in use" (intermittent journey page error). */
export const PORTRAITS_REQUESTED = new Set<string>();
export function bodyArt(scene: Phaser.Scene, species: string, cx: number, cy: number, maxW: number, maxH: number): Phaser.GameObjects.Image {
  const key = beastKey(species);
  if (!scene.textures.exists(key)) { const im = scene.add.image(cx, cy, species + '_p'); im.setScale(Math.min(maxW / im.width, maxH / im.height)); return im; }
  const im = scene.add.image(0, 0, key), bb = beastBounds(species), [x0, y0, x1, y1] = bb.box, s = Math.min(maxW / bb.w, maxH / bb.h);
  return im.setScale(s).setPosition(cx - ((x0 + x1) / 2 - im.width / 2) * s, cy - ((y0 + y1) / 2 - im.height / 2) * s);
}

/** A soft element-coloured glow behind the art. */
export function glow(scene: Phaser.Scene, x: number, y: number, w: number, h: number, color: number, strength = 0.3): Phaser.GameObjects.Ellipse[] {
  return [0.35, 0.65, 1].map((f, i) => scene.add.ellipse(x, y, w * f, h * f, color, strength * (0.35 + i * 0.25)));
}

/** Element chip: colour pill with the shape icon and the word (never colour alone). */
export function elementChip(scene: Phaser.Scene, x: number, y: number, element: string, label: string, color: number, k: number): Phaser.GameObjects.Container {
  const t = scene.add.text(0, 0, label, { fontFamily: FONT, fontSize: Math.max(12, Math.round(13 * k)) + 'px', fontStyle: 'bold', color: '#0e2327' }).setOrigin(0, 0.5);
  const hgt = Math.max(22, 24 * k), ic = hgt - 6, w = ic + t.width + 22 * k * 0.6 + 8;
  const g = scene.add.graphics(); g.fillStyle(color, 1).fillRoundedRect(-w / 2, -hgt / 2, w, hgt, hgt / 2); g.lineStyle(2, 0x0e2327, 0.7).strokeRoundedRect(-w / 2, -hgt / 2, w, hgt, hgt / 2);
  const gl = elementGlyph(scene, element, -w / 2 + 6 + ic / 2, 0, ic); t.setPosition(-w / 2 + 10 + ic, 0);
  return scene.add.container(x, y, [g, gl, t]);
}

/** Labelled stat bar: label left, bar, real value right. `ratio` is the value over the highest value of that stat among the species. */
export function statBar(scene: Phaser.Scene, x: number, y: number, w: number, label: string, value: number, ratio: number, color: number, k: number, valueW = 28 * k + 6): Phaser.GameObjects.GameObject[] {
  const fs = Math.max(12, Math.round(13 * k)) + 'px', lw = 34 * k + 6, vw = valueW, bw = w - lw - vw - 8, bh = Math.max(7, 8 * k);
  const l = scene.add.text(x, y, label, { fontFamily: SANS, fontSize: fs, color: '#a9c4c4', fontStyle: 'bold' }).setOrigin(0, 0.5);
  const back = scene.add.rectangle(x + lw, y, bw, bh, 0x0b1c20, 1).setOrigin(0, 0.5), fill = scene.add.rectangle(x + lw, y, Math.max(3, bw * Math.min(1, ratio)), bh, color, 1).setOrigin(0, 0.5);
  const v = scene.add.text(x + w, y, String(value), { fontFamily: FONT, fontSize: fs, fontStyle: 'bold', color: '#f6f0dc' }).setOrigin(1, 0.5);
  return [l, back, fill, v];
}
