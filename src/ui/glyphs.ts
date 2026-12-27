// Element glyphs drawn in code (no image credits; QA UI plan: element is never shown by colour alone). Shapes on a 12 x 12 grid, white, drawn with Phaser Graphics.
import Phaser from 'phaser';
import { UI_TEST } from './flag';
import { elementGlyph, hasElementIcon } from './icons';
type Pt = [number, number];
const SHAPES: Record<string, Pt[][]> = {
  elem_flora: [[[2, 10], [2, 6], [4, 3], [7, 2], [10, 2], [10, 5], [8, 8], [5, 10]]],
  elem_venom: [[[6, 1], [9, 5], [10, 8], [8, 10.5], [4, 10.5], [2, 8], [3, 5]]],
  elem_aqua: [[[1, 7], [3, 4.5], [6, 6.5], [8.5, 4.5], [11, 6.5], [11, 10], [1, 10]]],
  elem_terra: [[[1, 10], [4, 3], [7, 6.5], [9, 4], [11, 10]]],
  elem_mecha: [[[6, 1], [11, 4], [11, 8], [6, 11], [1, 8], [1, 4]]],
  elem_pyro: [[[6, 1], [9, 4.5], [10, 8], [8, 10.5], [4, 10.5], [2, 8], [3.5, 6], [5, 7], [5, 4]]],
  elem_volt: [[[7, 1], [2.5, 7], [5.5, 7], [4.5, 11], [9.5, 5], [6.5, 5]]],
  elem_aero: [[[1, 3.5], [8, 3.5], [8, 5], [1, 5]], [[1, 7], [10, 7], [10, 8.5], [1, 8.5]]],
  elem_cryo: [[[6, 1], [7, 5], [11, 6], [7, 7], [6, 11], [5, 7], [1, 6], [5, 5]]],
  elem_umbra: [[[8, 1], [5, 2.5], [3, 5], [3, 8], [5, 10.5], [8, 11], [6, 9], [5.5, 6], [6.5, 3]]],
  elem_lux: [[[6, 1], [7.3, 4.7], [11, 6], [7.3, 7.3], [6, 11], [4.7, 7.3], [1, 6], [4.7, 4.7]]],
  elem_arcane: [[[6, 1], [10.5, 6], [6, 11], [1.5, 6]]],
  none: [[[6, 1], [7.3, 4.7], [11, 6], [7.3, 7.3], [6, 11], [4.7, 7.3], [1, 6], [4.7, 4.7]]],
};
/** A white element glyph centred at (x, y), `size` px wide. */
export function glyph(scene: Phaser.Scene, element: string, x: number, y: number, size: number, color = 0xffffff): Phaser.GameObjects.GameObject {
  if (UI_TEST && hasElementIcon(element)) return elementGlyph(scene, element, x, y, size * 1.25).setTint(color);   // ART HUD rev 2 glyphs (src/ui/icons.ts); ?ui=old keeps the polygons
  const g = scene.add.graphics(), k = size / 12, shapes = SHAPES[element] ?? SHAPES['none']!;
  g.fillStyle(color, 1).lineStyle(Math.max(1, size * 0.1), color, 1);
  for (const poly of shapes) { const pts = poly.map(([px, py]) => new Phaser.Math.Vector2(x + (px - 6) * k, y + (py - 6) * k)); g.fillPoints(pts, true); g.strokePoints(pts, true); }
  return g;
}
