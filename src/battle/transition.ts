// Battle entry transition "Canopy Iris" (DES brief docs/specs/BATTLE_ENTRY_AND_FORMATION_MENU.md section 3): procedural, no art assets, no credits.
// Leaf shapes in the habitat's colours close in from the screen edges to a circle around the Tamer (always the screen centre: the camera follows the Tamer), then the screen is black until
// the battle scene opens (it fades in over 300 ms). Wild encounter: 0.1 s shake + "!" mark, 0.4 s iris. NPC challenge: 0.4 s banner, then the same iris. Reduce motion: a 0.3 s fade, no shake.
// Never flashes: only one smooth monotone close. A tap or key skips the animation (the black cover is reached at once); the battle itself never waits for the player.
import Phaser from 'phaser';
import { FONTS } from '../ui/tokens';

export interface TransitionOptions { kind: 'wild' | 'npc'; habitat: string | null; banner?: string; reduceMotion?: boolean }
export interface Transition {
  /** resolves when the screen is fully covered (the battle scene may start behind it) */
  covered: Promise<void>;
  /** jump to the covered state now */
  skip(): void;
  /** the battle was refused: open the iris again and clean up */
  cancel(): void;
  /** remove everything (call right after the next scene took over) */
  dispose(): void;
}

const DEPTH = 400000, PETALS = 14;
/** leaf colours per habitat (dark, light); unknown habitats get the forest colours */
export function leafColours(habitat: string | null): [number, number] {
  const h = habitat ?? '';
  if (h.includes('river') || h.includes('lake')) return [0x1c7f8a, 0x86dcd8];      // teal ripples
  if (h.includes('hollow') || h.includes('cave')) return [0x5b3fb5, 0xb9a0f2];     // violet crystal shards
  return [0x2b6f35, 0x78c45f];                                                    // forest leaves
}
export const reducedMotion = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Timings in ms (exported for tests): wild = 100 + 400 close (+ 300 open in the battle scene) = 0.8 s; npc = 400 banner + 400 close (+ 300) = 1.1 s; reduce motion = one 300 ms fade. */
export const timings = (o: Pick<TransitionOptions, 'kind' | 'reduceMotion'>): { pre: number; close: number } => (o.reduceMotion ?? reducedMotion()) ? { pre: 0, close: 300 } : { pre: o.kind === 'npc' ? 400 : 100, close: 400 };

export function playBattleTransition(scene: Phaser.Scene, o: TransitionOptions): Transition {
  // the world camera is zoomed: scroll-factor-0 objects are scaled around the screen centre, so size everything by 1 / zoom to cover the real screen
  const cam = scene.cameras.main, s = 1 / cam.zoom, W = cam.width * s, H = cam.height * s, cx = cam.width / 2, cy = cam.height / 2, maxR = Math.hypot(W, H) / 2 + 80 * s;
  const reduce = o.reduceMotion ?? reducedMotion(); const [dark, light] = leafColours(o.habitat); const { pre, close } = timings({ kind: o.kind, reduceMotion: reduce });
  const veil = scene.add.rectangle(cx - W / 2, cy - H / 2, W, H, 0x06110b, reduce ? 0 : 1).setOrigin(0).setScrollFactor(0).setDepth(DEPTH);
  const leaves = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH + 1);
  const hole = scene.make.graphics({}, false).setScrollFactor(0);
  if (!reduce) { const mask = hole.createGeometryMask(); mask.setInvertAlpha(true); veil.setMask(mask); }
  const extras: Phaser.GameObjects.GameObject[] = [];
  let r = maxR, alpha = 0, done = false, closing: Phaser.Tweens.Tween | null = null, startTimer: Phaser.Time.TimerEvent | null = null; let resolveCovered = (): void => {};
  const covered = new Promise<void>((res) => { resolveCovered = res; });
  const draw = (): void => {
    if (reduce) { veil.setAlpha(alpha); return; }
    hole.clear(); hole.fillStyle(0xffffff, 1); hole.fillCircle(cx, cy, Math.max(r, 0.01));
    leaves.clear();
    if (r > 1 && r < maxR - 10) {
      for (let i = 0; i < PETALS; i++) {                                    // static petals on the rim: no rotation, no spiral
        const a = (i / PETALS) * Math.PI * 2, len = 90 * s, wid = 34 * s, mid = r + len * 0.25, pts: Phaser.Math.Vector2[] = [];
        for (let k = 0; k < 14; k++) { const t = (k / 14) * Math.PI * 2, u = Math.cos(t) * len * 0.5, v = Math.sin(t) * wid * 0.5 * (1 - 0.35 * Math.cos(t)); pts.push(new Phaser.Math.Vector2(cx + Math.cos(a) * (mid + u) - Math.sin(a) * v, cy + Math.sin(a) * (mid + u) + Math.cos(a) * v)); }
        leaves.fillStyle(i % 2 ? light : dark, 0.96); leaves.fillPoints(pts, true); leaves.lineStyle(2 * s, 0x0b1a10, 0.7); leaves.strokePoints(pts, true);
      }
    }
  };
  const finish = (): void => { r = 0; alpha = 1; draw(); done = true; resolveCovered(); };
  const begin = (): void => {
    if (closing || done) return; startTimer?.remove(); startTimer = null; extras.forEach((e) => e.destroy()); extras.length = 0;
    closing = scene.tweens.addCounter({ from: 0, to: 1, duration: close, ease: 'Sine.easeIn', onUpdate: (t) => { const v = t.getValue() ?? 0; r = maxR * (1 - v); alpha = v; draw(); }, onComplete: finish });
  };
  draw();
  if (!reduce) {
    if (o.kind === 'wild') {
      cam.shake(100, 0.004);
      extras.push(scene.add.text(cx, cy - 96 * s, '!', { fontFamily: FONTS.display, fontSize: `${Math.round(H * 0.11)}px`, color: '#fff3c4', stroke: '#2a1a05', strokeThickness: 6 * s }).setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH + 2));
    } else if (o.banner) {
      const t = scene.add.text(cx, cy - H * 0.22, o.banner, { fontFamily: FONTS.display, fontSize: `${Math.round(H * 0.06)}px`, color: '#fff3c4', stroke: '#2a1a05', strokeThickness: 5 * s, align: 'center', wordWrap: { width: W * 0.8 } }).setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH + 2).setAlpha(0);
      scene.tweens.add({ targets: t, alpha: 1, duration: 140 }); extras.push(t);
    }
  }
  startTimer = scene.time.delayedCall(pre, begin);
  const skip = (): void => { if (done) return; if (!closing) begin(); closing?.setTimeScale(8); };
  scene.input.on('pointerdown', skip); scene.input.keyboard?.on('keydown', skip);
  let disposed = false;
  const dispose = (): void => {
    if (disposed) return; disposed = true; startTimer?.remove(); closing?.stop();
    scene.input.off('pointerdown', skip); scene.input.keyboard?.off('keydown', skip);
    extras.forEach((e) => e.destroy()); veil.clearMask(true); veil.destroy(); leaves.destroy(); hole.destroy(); resolveCovered();
  };
  const cancel = (): void => {
    if (disposed) return; startTimer?.remove(); closing?.stop(); closing = null; extras.forEach((e) => e.destroy()); extras.length = 0;
    const from = r, a0 = alpha;
    scene.tweens.addCounter({ from: 0, to: 1, duration: 250, onUpdate: (t) => { const v = t.getValue() ?? 0; r = from + (maxR - from) * v; alpha = a0 * (1 - v); draw(); }, onComplete: dispose });
  };
  return { covered, skip, cancel, dispose };
}
