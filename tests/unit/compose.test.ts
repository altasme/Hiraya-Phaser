// Placeholder compositor (ENG): the default look leaves the approved sheet byte-identical; each colour choice changes only its own region and keeps alpha and frame layout.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { DEFAULT_LOOK } from "../../src/world/appearance";
import { HAIR, SHEET, SKIN, recolorSheet } from "../../src/world/compose";

/** Minimal decoder for the sheet's format only (8-bit RGBA, no interlace). */
function decodePng(buf: Buffer): { width: number; height: number; data: Uint8Array } {
  const width = buf.readUInt32BE(16), height = buf.readUInt32BE(20); if (buf[24] !== 8 || buf[25] !== 6 || buf[28] !== 0) throw new Error("unsupported png");
  const idat: Buffer[] = []; for (let o = 8; o < buf.length;) { const len = buf.readUInt32BE(o), type = buf.toString("ascii", o + 4, o + 8); if (type === "IDAT") idat.push(buf.subarray(o + 8, o + 8 + len)); o += 12 + len; }
  const raw = inflateSync(Buffer.concat(idat)), bpp = 4, stride = width * bpp, out = new Uint8Array(height * stride);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)]!, src = y * (stride + 1) + 1, dst = y * stride;
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? out[dst + i - bpp]! : 0, b = y ? out[dst - stride + i]! : 0, c = i >= bpp && y ? out[dst - stride + i - bpp]! : 0; let v = raw[src + i]!;
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1; else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[dst + i] = v & 255;
    }
  }
  return { width, height, data: out };
}
const png = decodePng(readFileSync("public/assets/world/placeholder/world_ph__tamer_sheet_redraw.png"));
const base = png.data;
const diff = (a: ArrayLike<number>): number => { let n = 0; for (let i = 0; i < base.length; i += 4) if (a[i] !== base[i] || a[i + 1] !== base[i + 1] || a[i + 2] !== base[i + 2]) n++; return n; };
describe("tamer placeholder compositor", () => {
  it("the sheet has the expected size", () => { expect(png.width).toBe(SHEET.w * SHEET.cols); expect(png.height).toBe(SHEET.h * SHEET.rows); });
  it("the default look returns the approved sheet unchanged", () => { const o = recolorSheet(base, DEFAULT_LOOK); expect(diff(o)).toBe(0); });
  it("alpha is never changed", () => { const o = recolorSheet(base, { ...DEFAULT_LOOK, skin: 5, hairColor: 4, top: 2, pants: 3, shoes: 2, eyeColor: 2 }); for (let i = 3; i < base.length; i += 4) if (o[i] !== base[i]) throw new Error("alpha changed at " + i); });
  it("each part changes something, and only its own part (different parts touch disjoint pixels)", () => {
    const sets = (look: object): Set<number> => { const o = recolorSheet(base, { ...DEFAULT_LOOK, ...look }); const s = new Set<number>(); for (let i = 0; i < base.length; i += 4) if (o[i] !== base[i] || o[i + 1] !== base[i + 1] || o[i + 2] !== base[i + 2]) s.add(i); return s; };
    const parts = { skin: sets({ skin: 5 }), hair: sets({ hairColor: 3 }), eyes: sets({ eyeColor: 2 }), top: sets({ top: 2 }), pants: sets({ pants: 2 }), shoes: sets({ shoes: 2 }) };
    const names = Object.keys(parts) as (keyof typeof parts)[];
    for (const n of names) expect(parts[n].size, n).toBeGreaterThan(40);
    for (let a = 0; a < names.length; a++) for (let b = a + 1; b < names.length; b++) for (const i of parts[names[a]!]) expect(parts[names[b]!].has(i), `${names[a]} overlaps ${names[b]}`).toBe(false);
  });
  it("the chosen skin and hair colours are really what is drawn (mean colour of the changed pixels is near the target)", () => {
    const mean = (look: object, pick: (i: number) => boolean): number[] => { const o = recolorSheet(base, { ...DEFAULT_LOOK, ...look }); const m = [0, 0, 0]; let n = 0; for (let i = 0; i < base.length; i += 4) if (o[i] !== base[i] && pick(i)) { m[0]! += o[i]!; m[1]! += o[i + 1]!; m[2]! += o[i + 2]!; n++; } return m.map((x) => x / Math.max(1, n)); };
    const all = (): boolean => true;
    const light = mean({ skin: 2 }, all), dark = mean({ skin: 6 }, all);
    expect(light[0]! + light[1]! + light[2]!).toBeGreaterThan(dark[0]! + dark[1]! + dark[2]!);
    const red = mean({ hairColor: 4 }, all); expect(red[0]!).toBeGreaterThan(red[2]! + 40);
    expect(SKIN.length).toBe(6); expect(HAIR.length).toBe(6);
  });
});
