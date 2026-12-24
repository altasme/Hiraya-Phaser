/// <reference types="vite/client" />
// Beast art selection (ART). One place decides which artwork the client shows, and maps species ids to textures.
// POLICY (director directive 2026-12-24, see beast_placeholder.ts): no Beast artwork is approved. The default and every production build show a
// neutral placeholder per species. The rejected M1 set and the unapproved Batch 1 set are reachable ONLY in `vite dev` with ?beasts=m1 / ?beasts=v2,
// and their folders are removed from dist/ by the build (vite.config.ts). Source files are untouched.
import Phaser from 'phaser';
import { APPROVED_SPECIES, chooseDevSet, placeholderBounds, placeholderPortraitUrl, SIZE_CLASS, type DevSet } from './beast_placeholder';

export const DEV_SET: DevSet | null = chooseDevSet(!!import.meta.env.DEV, new URLSearchParams(location.search).get('beasts'));
if (DEV_SET) console.warn(`[ART] DEV-ONLY Beast set "${DEV_SET}" is active: rejected/unapproved artwork. Never ship.`);
export const SPECIES_IDS = Array.from({ length: 8 }, (_, i) => `beast_ph_0${i + 1}`);
export const beastKey = (species: string): string => `${species}_b`;

/** Which folder holds the artwork for this species, or null when it has none (placeholder). */
function setOf(species: string): string | null { return DEV_SET ?? (APPROVED_SPECIES.has(species) ? 'beasts_approved' : null); }
export const hasArt = (species: string): boolean => setOf(species) !== null;
export const portraitUrl = (species: string): string => { const s = setOf(species); return s ? `assets/${s}/${species}/${species}__portrait.png` : placeholderPortraitUrl(); };
export const cardUrl = (species: string): string => { const s = setOf(species); return s ? `assets/${s}/${species}/${species}__card.png` : placeholderPortraitUrl(); };

interface BBox { battler: { size: [number, number]; alpha_bbox: [number, number, number, number] } }
let boxes: Record<string, BBox> = {};
const M = 8;   // transparent margin, same as the real battlers

export function loadBeasts(scene: Phaser.Scene): void {
  const sets = new Set(SPECIES_IDS.map(setOf).filter((s): s is string => !!s));
  for (const set of sets) scene.load.json(`beast_bbox_${set}`, `assets/${set}/bbox.json`);
  for (const s of SPECIES_IDS) { const set = setOf(s); if (set) scene.load.image(beastKey(s), `assets/${set}/${s}/${s}__battler.png`); }
}

export function readBeastBoxes(scene: Phaser.Scene): void {
  boxes = {};
  for (const s of SPECIES_IDS) {
    const set = setOf(s);
    if (set) { const j = scene.cache.json.get(`beast_bbox_${set}`) as Record<string, BBox> | undefined; if (j?.[s]) boxes[s] = j[s]!; }
    else makePlaceholder(scene, s);
  }
}

/** Neutral silhouette for a Beast with no approved artwork: a plain grey body and head with a "?". Size follows the species' size class. */
function makePlaceholder(scene: Phaser.Scene, species: string): void {
  const key = beastKey(species); if (scene.textures.exists(key)) return;
  const { w, h } = placeholderBounds(species); const tex = scene.textures.createCanvas(key, w + 2 * M, h + 2 * M)!; const g = tex.getContext();
  g.translate(M, M);
  const body = g.createRadialGradient(w * 0.5, h * 0.55, 10, w * 0.5, h * 0.6, w * 0.6); body.addColorStop(0, '#7a8590'); body.addColorStop(1, '#3d464f');
  g.fillStyle = body; g.strokeStyle = '#20262c'; g.lineWidth = 6;
  g.beginPath(); g.ellipse(w * 0.5, h * 0.66, w * 0.46, h * 0.30, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(w * 0.5, h * 0.27, w * 0.24, h * 0.22, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = '#d5dbe0'; g.font = `700 ${Math.round(h * 0.3)}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', w * 0.5, h * 0.3);
  tex.refresh();
  boxes[species] = { battler: { size: [w + 2 * M, h + 2 * M], alpha_bbox: [M, M, M + w, M + h] } };
}

/** The VISIBLE part of a battler (alpha bounds), in native pixels. Layout uses this, not the texture size. */
export function beastBounds(species: string): { w: number; h: number; box: [number, number, number, number] } {
  const b = boxes[species]?.battler.alpha_bbox ?? [M, M, M + placeholderBounds(species).w, M + placeholderBounds(species).h];
  return { w: b[2] - b[0], h: b[3] - b[1], box: b };
}
export { SIZE_CLASS };
