// Beast art selection (ART). One place decides which approved artwork set the client shows, and maps species ids to textures.
//   beasts_v2 = Batch 1 production art for the eight director-selected designs (D-ART-058; Scalewall "Siege Engine" pilot D-ART-057). DEFAULT.
//   beasts    = the earlier approved masters ("M1", D-ART-019). Kept for comparison and as a fallback: ?beasts=m1
// Species ids come from the server (beast_ph_01 .. beast_ph_08); the id alone picks the artwork, so a Beast can never be shown as another one.
import Phaser from 'phaser';

// Director ruling 2026-12-24: M1 is the only approved gameplay set; Batch 1 (v2) is NOT approved for production gameplay. ?beasts=v2 exists for ART's comparison captures only.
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
