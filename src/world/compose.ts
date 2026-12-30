// Tamer look -> drawn sheet (ENG, TAMER_PLAN section 4), driven by ART's ENG package (art/tamer-layers-v1 @06b49da, docs/art/tamer/layers_v1/README.md "ENG PACKAGE"):
//   out.rgb = clamp(rest.rgb + sum over layers of (grey / 255 * gain * tint.rgb)), out.a = rest.a      layers are additive and order independent, composed ONCE per look.
// Everything about a body (file names, default tints, gains, palettes, frame size) comes from its manifest, so ART's later files (style 02.., painted layers) drop in by changing the manifest.
// NOT drawn yet (needs painted layers): hair style, eye style, facial hair. Pure pixel code, no Phaser, unit-testable.
import { sanitize, type Gender, type Look } from './appearance';

export type Slot = 'skin' | 'top' | 'pants' | 'shoes' | 'hair' | 'eyes';
export const SLOTS: readonly Slot[] = ['skin', 'top', 'pants', 'shoes', 'hair', 'eyes'];
export type RGB = readonly [number, number, number];
export interface ManifestLayer { slot: Slot; id: string; file: string; default_tint: string; gain: number; palette: string }
export interface Manifest { gender: Gender; frame: [number, number]; sheet: [number, number]; columns: number; scale: number; rest: { file: string }; layers: ManifestLayer[]; palettes: Record<string, string[]> }
export interface LayerSet { rest: ArrayLike<number>; grey: Record<Slot, ArrayLike<number>> }   // rest = RGBA; grey = one byte per pixel (the layers' R channel)

export const hexRgb = (c: string): RGB => { const s = c.replace('#', ''); return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)]; };
const dist = (a: RGB, b: RGB): number => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
const layerOf = (man: Manifest, slot: Slot): ManifestLayer => { const l = man.layers.find((x) => x.slot === slot); if (!l) throw new Error(`manifest has no ${slot} layer`); return l; };

/** The colours of a slot, option n (1-based) = entry n-1. Option 1 is always the body's own current colour (the manifest's default_tint), so the default look and every existing account keep today's colours;
 *  the rest are ART's palette with the entry nearest to the default dropped, so the option counts stay the approved ones (skin 6, hair 6, eyes 6, top/pants/shoes 3). */
export function optionColours(man: Manifest, slot: Slot): RGB[] {
  const l = layerOf(man, slot), def = hexRgb(l.default_tint), pal = (man.palettes[l.palette] ?? []).map(hexRgb);
  let drop = 0; pal.forEach((c, i) => { if (dist(c, def) < dist(pal[drop]!, def)) drop = i; });
  return [def, ...pal.filter((_, i) => i !== drop)];
}
export const colourOf = (man: Manifest, slot: Slot, n: number): RGB => optionColours(man, slot)[n - 1] ?? hexRgb(layerOf(man, slot).default_tint);
/** The six colours a look asks for. */
export function coloursOf(man: Manifest, lookIn: Partial<Look>): Record<Slot, RGB> {
  const l = sanitize(lookIn);
  return { skin: colourOf(man, 'skin', l.skin), top: colourOf(man, 'top', l.top), pants: colourOf(man, 'pants', l.pants), shoes: colourOf(man, 'shoes', l.shoes), hair: colourOf(man, 'hair', l.hairColor), eyes: colourOf(man, 'eyes', l.eyeColor) };
}

/** Composites one body's layers with the colours of a look into an RGBA sheet of the manifest's size. */
export function composeSheet(set: LayerSet, man: Manifest, lookIn: Partial<Look>): Uint8ClampedArray<ArrayBuffer> {
  const want = coloursOf(man, lookIn), n = man.sheet[0] * man.sheet[1], acc = new Float32Array(n * 3), out = new Uint8ClampedArray(n * 4);   // float accumulation: no per-layer rounding or clamping
  for (const slot of SLOTS) {
    const L = layerOf(man, slot), g = set.grey[slot], k = L.gain / 255, t = want[slot], kr = k * t[0], kg = k * t[1], kb = k * t[2];
    for (let p = 0, j = 0; p < n; p++, j += 3) { const v = g[p]!; if (v) { acc[j] += v * kr; acc[j + 1] += v * kg; acc[j + 2] += v * kb; } }
  }
  for (let p = 0, i = 0, j = 0; p < n; p++, i += 4, j += 3) { out[i] = set.rest[i]! + acc[j]!; out[i + 1] = set.rest[i + 1]! + acc[j + 1]!; out[i + 2] = set.rest[i + 2]! + acc[j + 2]!; out[i + 3] = set.rest[i + 3]!; }   // Uint8ClampedArray clamps and rounds, as in ART's reference
  return out;
}
