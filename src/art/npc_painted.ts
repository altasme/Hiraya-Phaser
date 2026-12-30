// Painted NPCs (Director approved the painted Trail Scout c7e1a4d and the River Angler, Cave Prospector and Gate Warden 7cf14f7, art/npc-world-concepts-v1). 192x288 frames = the male Tamer's 96x144 frame at 2x, pivot (96,256): the same scale and feet line as the Tamer.
// Standing pose only (front, side facing left, back); the right-facing view is the left one mirrored (the satchel swaps sides, a known limit). Other NPCs keep their placeholder art.
import Phaser from 'phaser';

export const PAINTED_NPC: Record<string, { base: string; pivot: [number, number]; size: [number, number] }> = {
  npc_scout: { base: 'world/npc/scout/scout_', pivot: [96, 256], size: [192, 288] },
  npc_angler: { base: 'world/npc/angler/angler_', pivot: [96, 256], size: [192, 288] },
  npc_prospector: { base: 'world/npc/prospector/prospector_', pivot: [96, 256], size: [192, 288] },
  npc_warden: { base: 'world/npc/warden/warden_', pivot: [96, 256], size: [192, 288] },
};
export const paintedNpcId = (key: string): string | null => (PAINTED_NPC[key] ? key : null);
const VIEWS = ['front', 'side', 'back'] as const;

/** Queues the painted views of every painted NPC: textures `<npc>` (front), `<npc>_side`, `<npc>_back`. */
export function loadPaintedNpcs(L: Phaser.Loader.LoaderPlugin, assets: string): void {
  for (const [id, p] of Object.entries(PAINTED_NPC)) for (const v of VIEWS) L.image(v === 'front' ? id : `${id}_${v}`, `${assets}${p.base}${v}_x2.png`);
}

/** A painted NPC standing on tile (tx, ty): half-size image (= Tamer scale), feet on the tile's feet line, a soft shadow under it, turns to face the Tamer within 3 tiles. */
export function placePaintedNpc(scene: Phaser.Scene, id: string, tx: number, ty: number, T: number): { update: (px: number, py: number) => void } {
  const p = PAINTED_NPC[id]!, x = (tx + 0.5) * T, y = (ty + 0.5) * T;
  const sh = scene.add.ellipse(x, y - 4, 46, 14, 0x000000, 0.28).setDepth(y - 0.5);
  const im = scene.add.image(x, y, id).setOrigin(p.pivot[0] / p.size[0], p.pivot[1] / p.size[1]).setScale(0.5).setDepth(y);
  let facing = 'front';
  return {
    update(px: number, py: number): void {
      const dx = px - x, dy = py - y, near = Math.abs(dx) < 3 * T && Math.abs(dy) < 3 * T;
      const f = !near ? 'front' : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'side_r' : 'side') : dy < 0 ? 'back' : 'front';
      if (f === facing) return; facing = f;
      im.setTexture(f === 'front' ? id : f === 'back' ? `${id}_back` : `${id}_side`).setFlipX(f === 'side_r');
    },
  };
}
