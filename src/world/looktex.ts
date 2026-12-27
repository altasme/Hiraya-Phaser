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
const BASE = (import.meta.env.BASE_URL ?? '/') + 'assets/world/placeholder/tamer_layers/';
interface Loaded { man: Manifest; set: LayerSet }
const loaded = new Map<string, Loaded>(), loading = new Map<string, Promise<void>>();
const idOf = (g: Gender, s: Scale): string => `${g}@${s}`;
async function load(g: Gender, s: Scale): Promise<void> {
  const sfx = s === 2 ? '_x2' : '', man = await (await fetch(`${BASE}${g}_manifest${sfx}.json`)).json() as Manifest;
  const px = async (file: string): Promise<Uint8Array> => { const r = await fetch(BASE + file); if (!r.ok) throw new Error(`tamer layer ${file}: HTTP ${r.status}`); return (await decodePng(new Uint8Array(await r.arrayBuffer()))).data; };
  const [rest, ...ls] = await Promise.all([px(man.rest.file), ...SLOTS.map((slot) => px(man.layers.find((l) => l.slot === slot)!.file))]);
  const grey = {} as Record<Slot, Uint8Array>;
  SLOTS.forEach((slot, i) => { const a = ls[i]!, one = new Uint8Array(a.length / 4); for (let p = 0; p < one.length; p++) one[p] = a[p * 4]!; grey[slot] = one; });   // the layers are neutral grey: one byte per pixel is enough
  loaded.set(idOf(g, s), { man, set: { rest: rest!, grey } });
}
/** Loads ART's files for one body at one scale, once. Await it before drawing that look. The 2x set is about 3 MB per body in memory, so it is loaded only for the creation screen. */
export function preloadLayers(g: Gender, s: Scale = 1): Promise<void> {
  const id = idOf(g, s); let p = loading.get(id);
  if (!p) { p = load(g, s); loading.set(id, p); p.catch(() => loading.delete(id)); }
  return p;
}
export const manifestOf = (g: Gender, s: Scale = 1): Manifest | undefined => loaded.get(idOf(g, s))?.man;
/** Texture key for this look ('tamer_<look>' at 1x, 'tamer2_<look>' at 2x). Needs preloadLayers(gender, scale) done; otherwise returns the plain 'tamer' texture (never throws into a scene). */
export function ensureLookTexture(scene: Phaser.Scene, lookIn: Partial<Look>, scale: Scale = 1): string {
  const look = sanitize(lookIn), key = (scale === 2 ? 'tamer2_' : 'tamer_') + lookKey(look), tm = scene.textures, ld = loaded.get(idOf(look.gender, scale));
  if (tm.exists(key)) return key;
  if (!ld) return 'tamer';
  const [W, H] = ld.man.sheet, [fw, fh] = ld.man.frame, cols = ld.man.columns, px = composeSheet(ld.set, ld.man, look);
  const tex = tm.createCanvas(key, W, H)!, ctx = tex.getContext(); ctx.putImageData(new ImageData(px, W, H), 0, 0); tex.refresh();
  for (let i = 0; i < cols * (H / fh); i++) tex.add(i, 0, (i % cols) * fw, Math.floor(i / cols) * fh, fw, fh);
  return key;
}
