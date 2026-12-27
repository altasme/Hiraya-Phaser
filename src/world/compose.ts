// Tamer look -> drawn sheet (ENG, TAMER_PLAN section 4), using ART's recolourable layers (art/tamer-layers-v1 @ea6d756, docs/art/tamer/layers_v1/README.md):
//   rgb = rest + sum over slots of layer_slot * new_colour / default_colour, clamped, alpha = rest.alpha.   Same 16x4 frames of 96x144 as the live sheet; male and female have their own set.
// Male at the default colours reproduces the live walk_natural sheet exactly (tested). NOT drawn yet (needs painted layers, see ART's quote): hair style, eye style, facial hair.
// Pure pixel code, no Phaser, unit-testable.
import { sanitize, type Gender, type Look } from './appearance';

export const SHEET = { w: 96, h: 144, cols: 16, rows: 4 } as const;
export type Slot = 'skin' | 'top' | 'pants' | 'shoes' | 'hair' | 'eyes';
export const SLOTS: readonly Slot[] = ['skin', 'top', 'pants', 'shoes', 'hair', 'eyes'];
export type RGB = readonly [number, number, number];
/** ART's default colour per slot (layers.json). */
export const DEFAULTS: Record<Gender, Record<Slot, RGB>> = {
  male: { skin: [226, 158, 111], top: [41, 98, 112], pants: [158, 124, 84], shoes: [96, 57, 41], hair: [81, 49, 35], eyes: [101, 50, 20] },
  female: { skin: [237, 158, 101], top: [41, 98, 112], pants: [158, 124, 84], shoes: [96, 57, 41], hair: [120, 53, 26], eyes: [53, 77, 34] },
};
/** ART's palettes (tools/art/tamer_layers_compose.py); null = the body's own default colour. Option number n (1-based) is entry n-1. */
const PAL: Record<Slot, (RGB | null)[]> = {
  skin: [null, [244, 206, 172], [238, 188, 146], [196, 130, 90], [150, 98, 64], [104, 68, 46]],   // option 1 = the body's own skin (ART's s3 for the male), so the default look is the live sheet; then ART's s1, s2, s4, s5, s6
  hair: [null, [44, 38, 40], [128, 56, 34], [190, 92, 40], [214, 176, 96], [150, 150, 156]],
  eyes: [null, [40, 90, 170], [50, 130, 70], [110, 70, 160]],
  top: [null, [168, 62, 54], [60, 120, 70]],
  pants: [null, [62, 70, 96], [70, 70, 76]],
  shoes: [null, [52, 58, 74], [150, 110, 70]],
};
/** The colour of option n (1-based) for a slot and body. */
export const colourOf = (slot: Slot, n: number, g: Gender): RGB => PAL[slot][n - 1] ?? DEFAULTS[g][slot];
/** All colours of a slot for one body, for swatches. */
export const swatches = (slot: Slot, g: Gender): RGB[] => PAL[slot].map((c) => c ?? DEFAULTS[g][slot]);
/** The six colours a look asks for. */
export function coloursOf(lookIn: Partial<Look>): Record<Slot, RGB> {
  const l = sanitize(lookIn), g = l.gender;
  return { skin: colourOf('skin', l.skin, g), top: colourOf('top', l.top, g), pants: colourOf('pants', l.pants, g), shoes: colourOf('shoes', l.shoes, g), hair: colourOf('hair', l.hairColor, g), eyes: colourOf('eyes', l.eyeColor, g) };
}
export interface LayerSet { rest: ArrayLike<number>; layers: Record<Slot, ArrayLike<number>> }

/** Composites one body's layers with the colours of a look into an RGBA sheet (SHEET.w*cols by SHEET.h*rows). */
export function composeSheet(set: LayerSet, lookIn: Partial<Look>): Uint8ClampedArray<ArrayBuffer> {
  const look = sanitize(lookIn), want = coloursOf(look), def = DEFAULTS[look.gender], n = SHEET.w * SHEET.cols * SHEET.h * SHEET.rows, out = new Uint8ClampedArray(n * 4);
  const k: Record<Slot, [number, number, number]> = {} as never; for (const s of SLOTS) k[s] = [want[s][0] / def[s][0], want[s][1] / def[s][1], want[s][2] / def[s][2]];
  for (let i = 0; i < n * 4; i += 4) {
    let r = set.rest[i]!, g = set.rest[i + 1]!, b = set.rest[i + 2]!;
    for (const s of SLOTS) { const L = set.layers[s], kk = k[s]; r += L[i]! * kk[0]; g += L[i + 1]! * kk[1]; b += L[i + 2]! * kk[2]; }
    out[i] = Math.floor(Math.min(255, r)); out[i + 1] = Math.floor(Math.min(255, g)); out[i + 2] = Math.floor(Math.min(255, b)); out[i + 3] = set.rest[i + 3]!;
  }
  return out;
}
