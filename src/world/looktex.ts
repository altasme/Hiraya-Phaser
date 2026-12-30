// Builds (and caches) one Phaser texture per Tamer look from ART's layer package (compose.ts), same 16x4 frame grid as 'tamer', so code that draws 'tamer' can draw a look by key.
// scale 1 = 96x144 frames (the world), scale 2 = 192x288 frames (the creation screen's large view).
import Phaser from 'phaser';
import { TEST_TOOLS } from '../test_tools';
import { lookKey, sanitize, type Gender, type Look } from './appearance';
import { SLOTS, composeSheet, type LayerSet, type Manifest, type Slot } from './compose';
import { decodePng } from './png';

/** ?creator=test: the new creation screen and the world drawing from the saved appearance. Default builds are unchanged. */
export const CREATOR_TEST: boolean = TEST_TOOLS && typeof location !== 'undefined' && new URLSearchParams(location.search).get('creator') !== 'old';   // DEFAULT ON in the test build (Director: apply to all testers); ?creator=old = the old creation screen and sheet

export type Scale = 1 | 2;
const ROOT = (import.meta.env.BASE_URL ?? '/') + 'assets/world/placeholder/';
const BASE = ROOT + 'tamer_layers/', BASE_RUN = ROOT + 'tamer_layers_run/';   // run v2 (ART be3edcd): the same layers with the 8 run frames in columns 6-13; columns 0-5, 14 and 15 are identical to the walk sheet
/** Cache version of the layer files: bump it whenever ART's layers change under the same file names (female fix, ART art/tamer-female-fix-v1 49f4ee0). */
const LAYERS_V = 'eyes6a4af87';
/** `alt`: the male side-swept hair (hair style 2, ART 135b810): its own rest, hair and skin layers; every other layer is shared with style 1. */
interface Loaded { man: Manifest; set: LayerSet; alt?: { rest: Uint8Array; hair: Uint8Array; skin: Uint8Array } }
const loaded = new Map<string, Loaded>(), loading = new Map<string, Promise<void>>();
export type Variant = 'walk' | 'run';
const idOf = (g: Gender, s: Scale, v: Variant = 'walk'): string => `${g}@${s}${v === 'run' ? 'run' : ''}`;
async function load(g: Gender, s: Scale, v: Variant): Promise<void> {
  const base = v === 'run' ? BASE_RUN : BASE, sfx = s === 2 ? '_x2' : '', man = await (await fetch(`${base}${g}_manifest${sfx}.json?v=${LAYERS_V}`)).json() as Manifest;
  const px = async (file: string): Promise<Uint8Array> => { const r = await fetch(`${base}${file}?v=${LAYERS_V}`); if (!r.ok) throw new Error(`tamer layer ${file}: HTTP ${r.status}`); return (await decodePng(new Uint8Array(await r.arrayBuffer()))).data; };
  const [rest, ...ls] = await Promise.all([px(man.rest.file), ...SLOTS.map((slot) => px(man.layers.find((l) => l.slot === slot)!.file))]);
  const grey = {} as Record<Slot, Uint8Array>;
  SLOTS.forEach((slot, i) => { const a = ls[i]!, one = new Uint8Array(a.length / 4); for (let p = 0; p < one.length; p++) one[p] = a[p * 4]!; grey[slot] = one; });   // the layers are neutral grey: one byte per pixel is enough
  let alt: Loaded['alt'];
  if (g === 'male') {   // style 2 is optional: if its files are missing the style falls back to style 1
    try {
      const hf = man.layers.find((l) => l.slot === 'hair')!.file, sf = man.layers.find((l) => l.slot === 'skin')!.file;
      const [ar, ah, as] = await Promise.all([px('hair2/' + man.rest.file), px('hair2/' + hf), px('hair2/' + sf)]);
      const g1 = (a: Uint8Array): Uint8Array => { const one = new Uint8Array(a.length / 4); for (let p = 0; p < one.length; p++) one[p] = a[p * 4]!; return one; };
      alt = { rest: ar!, hair: g1(ah!), skin: g1(as!) };
    } catch { alt = undefined; }
  }
  loaded.set(idOf(g, s, v), { man, set: { rest: rest!, grey }, alt });
}
/** Loads ART's files for one body at one scale, once. Await it before drawing that look. The 2x set is about 3 MB per body in memory, so it is loaded only for the creation screen. */
export function preloadLayers(g: Gender, s: Scale = 1, v: Variant = 'walk'): Promise<void> {
  const id = idOf(g, s, v); let p = loading.get(id);
  if (!p) { p = load(g, s, v); loading.set(id, p); p.catch(() => loading.delete(id)); }
  return p;
}
export const manifestOf = (g: Gender, s: Scale = 1): Manifest | undefined => loaded.get(idOf(g, s))?.man;
/** Texture key for this look ('tamer_<look>' at 1x, 'tamer2_<look>' at 2x). Needs preloadLayers(gender, scale) done; otherwise returns the plain 'tamer' texture (never throws into a scene). */
export function ensureLookTexture(scene: Phaser.Scene, lookIn: Partial<Look>, scale: Scale = 1, v: Variant = 'walk'): string {
  const look = sanitize(lookIn), key = (scale === 2 ? 'tamer2_' : v === 'run' ? 'tamerrun_' : 'tamer_') + lookKey(look), tm = scene.textures, ld = loaded.get(idOf(look.gender, scale, v));
  if (tm.exists(key)) return key;
  if (!ld) return 'tamer';
  const [W, H] = ld.man.sheet, [fw, fh] = ld.man.frame, cols = ld.man.columns, px = composeSheet(look.gender === 'male' && look.hairStyle === 2 && ld.alt ? { rest: ld.alt.rest, grey: { ...ld.set.grey, hair: ld.alt.hair, skin: ld.alt.skin } } : ld.set, ld.man, look);
  const tex = tm.createCanvas(key, W, H)!, ctx = tex.getContext(); ctx.putImageData(new ImageData(px, W, H), 0, 0); tex.refresh();
  for (let i = 0; i < cols * (H / fh); i++) tex.add(i, 0, (i % cols) * fw, Math.floor(i / cols) * fh, fw, fh);
  return key;
}
