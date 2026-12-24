// Beast art selection (ART). One place decides which approved artwork set the client shows, and maps species ids to textures.
//   beasts    = the approved M1 masters (D-ART-019). The ONLY approved gameplay set. DEFAULT.
//   beasts_v2 = Batch 1 candidates. NOT APPROVED (director directive 2026-12-24). Comparison/QA only: ?beasts=v2
// Species ids come from the server (beast_ph_01 .. beast_ph_08); the id alone picks the artwork, so a Beast can never be shown as another one.
import Phaser from 'phaser';

export const BEAST_SET = new URLSearchParams(location.search).get('beasts') === 'v2' ? 'beasts_v2' : 'beasts';
export const SPECIES_IDS = Array.from({ length: 8 }, (_, i) => `beast_ph_0${i + 1}`);
export const beastKey = (species: string): string => `${species}_b`;
export const portraitUrl = (species: string): string => `assets/${BEAST_SET}/${species}/${species}__portrait.png`;
export const cardUrl = (species: string): string => `assets/${BEAST_SET}/${species}/${species}__card.png`;

interface BBox { battler: { size: [number, number]; alpha_bbox: [number, number, number, number] } }
let boxes: Record<string, BBox> = {};

export function loadBeasts(scene: Phaser.Scene): void {
  scene.load.json('beast_bbox', `assets/${BEAST_SET}/bbox.json`);
  for (const s of SPECIES_IDS) scene.load.image(beastKey(s), `assets/${BEAST_SET}/${s}/${s}__battler.png`);
}
export function readBeastBoxes(scene: Phaser.Scene): void { boxes = scene.cache.json.get('beast_bbox') as Record<string, BBox>; }

/** The VISIBLE part of a battler (alpha bounds), in native pixels. Layout uses this, not the texture size. */
export function beastBounds(species: string): { w: number; h: number; box: [number, number, number, number] } {
  const b = boxes[species]?.battler.alpha_bbox ?? [0, 0, 300, 300];
  return { w: b[2] - b[0], h: b[3] - b[1], box: b };
}
