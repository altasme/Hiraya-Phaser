// @ts-nocheck (pixel-loop test reading the shipped layer files)
// Male side-swept hair (unit test, reads the shipped layer files; also writes e2e/out_hair2/*.png for a look)
// Male side-swept hair (hair style 2, ART 135b810): composes style 1 and style 2 from the shipped layer files for walk x1, walk x2 and run x1 and checks the files are drop-in: same sheet size, only the head differs, nothing below the torso line changes, every frame of every direction changed. Writes e2e/out_hair2/*.png for a look. Run: node e2e/hair2_check.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { decodePng } from "../../src/world/png";
import { composeSheet, SLOTS, type LayerSet, type Slot } from "../../src/world/compose";
const OUT = "e2e/out_hair2"; mkdirSync(OUT, { recursive: true });
const R = "public/assets/world/placeholder/"; const step = (n, ok, d = "") => { expect(ok, n + (d ? " - " + d : "")).toBe(true); };
const png = (w, h, rgba) => { const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; }); const crc = (b) => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4); Buffer.from(d).copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
  const raw = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]); };
const px = async (p) => (await decodePng(new Uint8Array(readFileSync(p)))).data;
const grey1 = (a) => { const o = new Uint8Array(a.length / 4); for (let p = 0; p < o.length; p++) o[p] = a[p * 4]; return o; };
describe("male hair style 2 (side-swept) layer files", () => { for (const [name, dir, sfx] of [["walk x1", "tamer_layers/", ""], ["walk x2", "tamer_layers/", "_x2"], ["run x1", "tamer_layers_run/", ""]]) it(name, async () => {
  const man = JSON.parse(readFileSync(`${R}${dir}male_manifest${sfx}.json`, "utf8")); const [W, H] = man.sheet, [fw, fh] = man.frame, cols = man.columns;
  const lay = (slot) => man.layers.find((l) => l.slot === slot).file;
  const rest1 = await px(R + dir + man.rest.file), rest2 = await px(R + dir + "hair2/" + man.rest.file);
  const g1 = {} as Record<Slot, Uint8Array>, g2 = {} as Record<Slot, Uint8Array>; for (const s of SLOTS) { const a = grey1(await px(R + dir + lay(s))); g1[s] = a; g2[s] = (s === "hair" || s === "skin") ? grey1(await px(R + dir + "hair2/" + lay(s))) : a; }
  const look = { gender: "male", skin: 1, hairStyle: 1, hairColor: 1, eyeStyle: 1, eyeColor: 1, facialHair: 0, top: 1, pants: 1, shoes: 1 };
  const a = composeSheet({ rest: rest1, grey: g1 } as LayerSet, man, look), b = composeSheet({ rest: rest2, grey: g2 } as LayerSet, man, { ...look, hairStyle: 2 });
  step(`${name}: style 2 files are the same size as style 1 (${W}x${H}, frame ${fw}x${fh})`, rest2.length === rest1.length && a.length === b.length);
  let below = 0, headChanged = 0, frames = 0, framesChanged = 0, minFrame = 1e9; const bandTop = Math.round(fh * 0.62);
  for (let f = 0; f < cols * (H / fh); f++) { const ox = (f % cols) * fw, oy = Math.floor(f / cols) * fh; let ch = 0;
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) { const i = ((oy + y) * W + ox + x) * 4; if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3]) { ch++; if (y >= bandTop) below++; } }
    frames++; if (ch > 0) framesChanged++; headChanged += ch; minFrame = Math.min(minFrame, ch); }
  step(`${name}: every one of the ${frames} frames shows the new hair (min changed px per frame ${minFrame})`, framesChanged === frames);
  step(`${name}: nothing below the torso line (row ${bandTop} of ${fh}) differs from style 1`, below === 0, `${below} px`);
  // a look strip: down/right/up/left x columns 0,6,9 for both styles, 3x
  const S = 3, cs = [0, 6, 9], outW = cs.length * 2 * fw * S, outH = 4 * fh * S, o = new Uint8ClampedArray(outW * outH * 4);
  for (let row = 0; row < 4; row++) cs.forEach((c, ci) => [a, b].forEach((sheet, si) => { for (let y = 0; y < fh * S; y++) for (let x = 0; x < fw * S; x++) { const sx = c * fw + Math.floor(x / S), sy = row * fh + Math.floor(y / S), i = (sy * W + sx) * 4, j = ((row * fh * S + y) * outW + (ci * 2 + si) * fw * S + x) * 4; const al = sheet[i + 3] / 255; o[j] = sheet[i] * al + 60 * (1 - al); o[j + 1] = sheet[i + 1] * al + 80 * (1 - al); o[j + 2] = sheet[i + 2] * al + 90 * (1 - al); o[j + 3] = 255; } }));
  writeFileSync(`${OUT}/${name.replace(" ", "_")}_style1_vs_style2.png`, png(outW, outH, o));
}); });
