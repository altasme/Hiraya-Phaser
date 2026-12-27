// Builds (and caches) one Phaser texture per Tamer look from ART's layers, same 16x4 frames of 96x144 as 'tamer', so any code that draws 'tamer' can draw a look by key.
import Phaser from 'phaser';
import { TEST_TOOLS } from '../test_tools';
import { lookKey, sanitize, type Gender, type Look } from './appearance';
import { SHEET, SLOTS, composeSheet, type LayerSet, type Slot } from './compose';
import { decodePng } from './png';

/** ?creator=test: the new creation screen and the world drawing from the saved appearance. Default builds are unchanged. */
export const CREATOR_TEST: boolean = TEST_TOOLS && typeof location !== 'undefined' && new URLSearchParams(location.search).get('creator') === 'test';

const BASE = (import.meta.env.BASE_URL ?? '/') + 'assets/world/placeholder/tamer_layers/';
const sets = new Map<Gender, LayerSet>(), loading = new Map<Gender, Promise<void>>();
async function load(g: Gender): Promise<void> {
  const get = async (n: string): Promise<Uint8Array> => { const r = await fetch(`${BASE}${g}_${n}.png`); if (!r.ok) throw new Error(`tamer layer ${g}_${n}: HTTP ${r.status}`); return decodePng(new Uint8Array(await r.arrayBuffer())).then((x) => x.data); };
  const [rest, ...ls] = await Promise.all([get('rest'), ...SLOTS.map((s) => get('layer_' + s))]);
  const layers = {} as Record<Slot, Uint8Array>; SLOTS.forEach((s, i) => { layers[s] = ls[i]!; }); sets.set(g, { rest: rest!, layers });
}
/** Loads ART's layer files for both bodies once (about 1.6 MB, only when ?creator=test is on). Await it before drawing a look. */
export function preloadLayers(): Promise<void> {
  return Promise.all((['male', 'female'] as Gender[]).map((g) => { let p = loading.get(g); if (!p) { p = load(g); loading.set(g, p); p.catch(() => loading.delete(g)); } return p; })).then(() => undefined);
}
/** Texture key for this look. Needs preloadLayers() done; falls back to the plain 'tamer' texture if the layers are not there (never throws into a scene). */
export function ensureLookTexture(scene: Phaser.Scene, lookIn: Partial<Look>): string {
  const look = sanitize(lookIn), key = 'tamer_' + lookKey(look), tm = scene.textures, set = sets.get(look.gender);
  if (tm.exists(key)) return key;
  if (!set) return 'tamer';
  const W = SHEET.w * SHEET.cols, H = SHEET.h * SHEET.rows, px = composeSheet(set, look);
  const tex = tm.createCanvas(key, W, H)!, ctx = tex.getContext(); ctx.putImageData(new ImageData(px, W, H), 0, 0); tex.refresh();
  for (let i = 0; i < SHEET.cols * SHEET.rows; i++) tex.add(i, 0, (i % SHEET.cols) * SHEET.w, Math.floor(i / SHEET.cols) * SHEET.h, SHEET.w, SHEET.h);
  return key;
}
