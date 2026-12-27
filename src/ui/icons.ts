// ART HUD rev 2 icons (art/hud-proposal-v1 @8065c56): vector glyph paths drawn once into small canvas textures (synchronous, no image files, no credits), then used as plain Images.
// Placeholder vector art until the painted set exists. Paths are 24x24, stroke 2.4, white; element glyphs sit on a coloured disc so the element is never colour alone.
import Phaser from 'phaser';
import { ELEMENT_ICONS, UI_ICONS, type IconPath } from './icons_data';

const TEX = 96;   // texture px for a 24-unit glyph: sharp up to ~48 px at 2x
function paint(ctx: CanvasRenderingContext2D, paths: IconPath[], color: string, lineW: number): void {
  const k = TEX / 24;
  for (const [d, mode, tf] of paths) {
    ctx.save(); ctx.scale(k, k);
    const m = tf && /rotate\(\s*(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s*\)/.exec(tf);
    if (m) { ctx.translate(+m[2]!, +m[3]!); ctx.rotate((+m[1]! * Math.PI) / 180); ctx.translate(-+m[2]!, -+m[3]!); }
    const p = new Path2D(d);
    ctx.lineWidth = lineW; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = color; ctx.fillStyle = color;
    if (mode === 'f') ctx.fill(p);
    ctx.stroke(p); ctx.restore();
  }
}
function texture(scene: Phaser.Scene, key: string, paths: IconPath[]): string {
  const tk = `ico_${key}`;
  if (!scene.textures.exists(tk)) {
    const t = scene.textures.createCanvas(tk, TEX, TEX); if (t) { paint(t.getContext(), paths, '#ffffff', 2.4); t.refresh(); }
  }
  return tk;
}
const elemName = (e: string): string => { const n = e.replace(/^elem_/, ''); return n.charAt(0).toUpperCase() + n.slice(1); };
export const hasElementIcon = (e: string): boolean => !!ELEMENT_ICONS[elemName(e)];
/** A white UI glyph (menu, talk, run, quest, flee, tame, end, bag, beasts, map, up, down, ap) centred at x, y, `size` px square. Tint with setTint. */
export function uiIcon(scene: Phaser.Scene, id: string, x: number, y: number, size: number): Phaser.GameObjects.Image {
  const paths = UI_ICONS[id] ?? UI_ICONS['menu']!;
  return scene.add.image(x, y, texture(scene, 'ui_' + id, paths)).setDisplaySize(size, size);
}
/** An element glyph on its coloured disc (ART colours), centred at x, y, `size` px across. Returned as one container. */
export function elementDisc(scene: Phaser.Scene, element: string, x: number, y: number, size: number): Phaser.GameObjects.Container {
  const e = ELEMENT_ICONS[elemName(element)] ?? ELEMENT_ICONS['Arcane']!, col = Phaser.Display.Color.HexStringToColor(e.c).color;
  const disc = scene.add.circle(0, 0, size / 2, col, 1).setStrokeStyle(Math.max(1, size * 0.08), 0x0a1c20, 1);
  const img = scene.add.image(0, 0, texture(scene, 'el_' + elemName(element), e.p)).setDisplaySize(size * 0.72, size * 0.72);
  return scene.add.container(x, y, [disc, img]);
}
/** The same glyph on its disc, as a plain white glyph only (for places that draw their own disc). */
export function elementGlyph(scene: Phaser.Scene, element: string, x: number, y: number, size: number): Phaser.GameObjects.Image {
  const e = ELEMENT_ICONS[elemName(element)] ?? ELEMENT_ICONS['Arcane']!;
  return scene.add.image(x, y, texture(scene, 'el_' + elemName(element), e.p)).setDisplaySize(size, size);
}
/** Put a UI glyph left of a kit button's label (the button is a container: [background, label, ...]). The glyph takes the label colour and the pair stays centred. */
export function iconify(scene: Phaser.Scene, btn: Phaser.GameObjects.Container, iconId: string, h: number): void {
  const label = btn.list.find((o): o is Phaser.GameObjects.Text => o instanceof Phaser.GameObjects.Text); if (!label) return;
  const s = Math.round(h * 0.5), gap = Math.round(h * 0.14), shift = (s + gap) / 2, col = Phaser.Display.Color.HexStringToColor(String(label.style.color)).color;
  label.x += shift; btn.addAt(uiIcon(scene, iconId, label.x - label.width / 2 - gap - s / 2, 0, s).setTint(col), 2);
}
