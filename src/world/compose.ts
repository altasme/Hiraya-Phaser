// Tamer look -> drawn sheet (ENG, TAMER_PLAN section 4). PLACEHOLDER compositor until ART's layer files arrive: it recolours the approved walking sheet by region
// (skin, hair, eye colour in the front view, top, pants, shoes) so the colour choices show everywhere the Tamer is drawn, in all 64 frames, with the same frame layout.
// NOT drawn yet (needs ART layers, the manifest below is where they plug in): gender body, hair style, eye style, facial hair. Pure pixel code, no Phaser, so it is unit-testable.
import { sanitize, type Look } from './appearance';

export const SHEET = { w: 96, h: 144, cols: 16, rows: 4 } as const;
type RGB = readonly [number, number, number];
/** PH_ colour tables. Index = option number - 1. Base (option 1) of skin/hair/top/pants/shoes/eyes is the approved sheet's own colour, so the default look is unchanged. */
export const SKIN: RGB[] = [[226, 158, 111], [247, 215, 184], [240, 190, 140], [190, 130, 90], [150, 98, 66], [100, 64, 44]];
export const HAIR: RGB[] = [[96, 59, 39], [30, 24, 22], [200, 160, 80], [160, 60, 36], [170, 170, 176], [70, 90, 170]];
export const EYES: RGB[] = [[160, 90, 50], [60, 110, 190], [70, 140, 80], [120, 120, 126]];
export const TOP: RGB[] = [[41, 98, 112], [150, 50, 50], [70, 120, 60]];
export const PANTS: RGB[] = [[113, 82, 54], [50, 62, 100], [100, 100, 106]];
export const SHOES: RGB[] = [[65, 38, 29], [28, 28, 32], [200, 196, 184]];
/** Reference brightness of each region in the base sheet; shading is kept by scaling the target colour by value / reference. */
const REF = { skin: 0.9, hair: 0.36, eye: 0.42, top: 0.44, pants: 0.44, shoes: 0.25 } as const;

function hsv(r: number, g: number, b: number): [number, number, number] {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0;
  if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
  return [h, mx ? d / mx : 0, mx / 255];
}
type Region = 'skin' | 'hair' | 'eye' | 'top' | 'pants' | 'shoes' | null;
/** Which part of the Tamer a base-sheet pixel belongs to, from its colour and its row inside the frame. Outlines (very dark) and the belt/strap/collar are left alone. */
export function regionOf(r: number, g: number, b: number, x: number, y: number, frontFace: boolean): Region {
  const [h, s, v] = hsv(r, g, b);
  if (v < 0.2) return null;                                                   // outlines
  if (h >= 180 && h <= 205 && s > 0.45) return 'top';
  if (h >= 14 && h <= 31 && s >= 0.3) {
    if (v >= 0.68 && y < 122) return 'skin';
    if (frontFace && y >= 26 && y <= 31 && ((x >= 38 && x <= 43) || (x >= 50 && x <= 55)) && v < 0.6 && s > 0.5) return 'eye';   // the two irises of the front view
    if (y <= 36 && v < 0.55) return 'hair';
    if (y >= 106) return 'shoes';
    if (h >= 25 && v >= 0.33 && v < 0.6 && y >= 72 && y <= 104) return 'pants';
  }
  return null;
}
/** Returns a recoloured copy of an RGBA sheet (SHEET.w*cols by SHEET.h*rows). Row 0 is the front view, which is the only one with visible eyes. */
export function recolorSheet(base: ArrayLike<number>, lookIn: Partial<Look>): Uint8ClampedArray<ArrayBuffer> {
  const look = sanitize(lookIn), W = SHEET.w * SHEET.cols, H = SHEET.h * SHEET.rows, out = new Uint8ClampedArray(W * H * 4);
  const target: Record<Exclude<Region, null>, RGB> = { skin: SKIN[look.skin - 1]!, hair: HAIR[look.hairColor - 1]!, eye: EYES[look.eyeColor - 1]!, top: TOP[look.top - 1]!, pants: PANTS[look.pants - 1]!, shoes: SHOES[look.shoes - 1]! };
  const on: Record<Exclude<Region, null>, boolean> = { skin: look.skin !== 1, hair: look.hairColor !== 1, eye: look.eyeColor !== 1, top: look.top !== 1, pants: look.pants !== 1, shoes: look.shoes !== 1 };   // option 1 = the sheet's own colour: keep its pixels exactly
  const unchanged = !Object.values(on).some(Boolean);
  for (let py = 0; py < H; py++) {
    const fy = py % SHEET.h, row = Math.floor(py / SHEET.h);
    for (let px = 0; px < W; px++) {
      const i = (py * W + px) * 4, r = base[i]!, g = base[i + 1]!, b = base[i + 2]!, a = base[i + 3]!;
      out[i] = r; out[i + 1] = g; out[i + 2] = b; out[i + 3] = a;
      if (unchanged || a === 0) continue;
      const reg = regionOf(r, g, b, px % SHEET.w, fy, row === 0);
      if (!reg || !on[reg]) continue;
      const k = hsv(r, g, b)[2] / REF[reg], t = target[reg];
      out[i] = Math.round(t[0] * k); out[i + 1] = Math.round(t[1] * k); out[i + 2] = Math.round(t[2] * k);
    }
  }
  return out;
}
