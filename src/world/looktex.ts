// Builds (and caches) one Phaser texture per Tamer look from the approved sheet, same 16x4 frames of 96x144 as 'tamer', so any code that draws 'tamer' can draw a look by key.
import Phaser from 'phaser';
import { TEST_TOOLS } from '../test_tools';
import { lookKey, sanitize, type Look } from './appearance';
import { SHEET, recolorSheet } from './compose';

/** ?creator=test: the new creation screen and the world drawing from the saved appearance. Default builds are unchanged. */
export const CREATOR_TEST: boolean = TEST_TOOLS && typeof location !== 'undefined' && new URLSearchParams(location.search).get('creator') === 'test';

/** Texture key for this look ('tamer' itself for the default look, so nothing else changes). Creates the texture on first use. */
export function ensureLookTexture(scene: Phaser.Scene, lookIn: Partial<Look>): string {
  const look = sanitize(lookIn), key = 'tamer_' + lookKey(look), tm = scene.textures;
  if (tm.exists(key)) return key;
  const src = tm.get('tamer').getSourceImage() as HTMLImageElement | HTMLCanvasElement, W = SHEET.w * SHEET.cols, H = SHEET.h * SHEET.rows;
  const rd = document.createElement('canvas'); rd.width = W; rd.height = H; const rx = rd.getContext('2d', { willReadFrequently: true })!; rx.drawImage(src, 0, 0);
  const px = recolorSheet(rx.getImageData(0, 0, W, H).data, look);
  const tex = tm.createCanvas(key, W, H)!, ctx = tex.getContext(); ctx.putImageData(new ImageData(px, W, H), 0, 0); tex.refresh();
  for (let i = 0; i < SHEET.cols * SHEET.rows; i++) tex.add(i, 0, (i % SHEET.cols) * SHEET.w, Math.floor(i / SHEET.cols) * SHEET.h, SHEET.w, SHEET.h);
  return key;
}
