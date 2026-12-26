// Tamer presentation (ART). Ports the accepted Godot behaviour (sheet v3, walk v5): the walk phase is distance travelled, not a clock; start pose, contact frame, stop pose, idle.
// Rules (who may walk where) are NOT here: the scene asks a `canWalk` callback; the server stays authoritative in the real game.
export type Dir = 'down' | 'up' | 'left' | 'right';
export const COLS = 16, ROW: Record<Dir, number> = { down: 0, up: 1, left: 2, right: 3 };
const IDLE_FRAMES = 6, IDLE_FPS = 6, WALK_FRAMES = 8, STOP_COLUMN = 14, START_COLUMN = 15;
const START_MS = 60, CONTACT_MS = 50, STOP_MS = 80, LINGER_MS = 180;
const GROUND_PX_PER_CYCLE: Record<Dir, number> = { down: 96, up: 96, left: 96, right: 96 };   // TEST sheet v5 (male skinned on the live v6 rig: 96 px per cycle); v4 sheet was: one cycle (two steps) per 1.5 tiles in all four directions
export const FRAME = { w: 96, h: 144, pivotX: 48, pivotY: 128 };

/**
 * Tamer animation driven from OUTSIDE (ART): the position comes from the server-confirmed movement, this class only chooses the frame.
 * Same rules as the accepted Godot behaviour: walk phase = distance travelled (not a clock), start pose, contact frame, stop pose, idle.
 */
export class TamerAnim {
  facing: Dir = 'down';
  private px = NaN; private py = NaN; private lastMoveAt = -1e9;
  private phase = 0; private wasWalking = false; private walkBegan = 0; private stoppedAt = -1e9;

  update(now: number, _dtMs: number, x: number, y: number, held: boolean): void {
    if (Number.isNaN(this.px)) { this.px = x; this.py = y; }
    const dx = x - this.px, dy = y - this.py, dist = Math.hypot(dx, dy);
    if (dist > 1e-4) {
      if (dist < 1.5) {                                                         // a glide; larger jumps are teleports (spawn, resync) and do not animate
        if (Math.abs(dx) >= Math.abs(dy)) this.facing = dx > 0 ? 'right' : 'left'; else this.facing = dy > 0 ? 'down' : 'up';
        this.phase = (this.phase + (dist * 64) / GROUND_PX_PER_CYCLE[this.facing]) % 1;
        this.lastMoveAt = now;
      } else { this.phase = 0; }
      this.px = x; this.py = y;
    }
    this.held = held;
  }
  private held = false;
  private moving(now: number): boolean { return now - this.lastMoveAt < 90; }
  private contactFrame(): number { return (this.phase % 1) < 0.25 || (this.phase % 1) >= 0.75 ? 0 : 4; }

  /** Sheet frame index (row * 16 + column) for this instant. */
  frame(now: number): number {
    const walking = this.moving(now) || (this.held && now - this.lastMoveAt <= LINGER_MS);
    if (walking && !this.wasWalking) this.walkBegan = now;
    if (this.wasWalking && !walking) this.stoppedAt = now;
    this.wasWalking = walking;
    let col: number;
    if (walking) col = now - this.walkBegan < START_MS ? START_COLUMN : IDLE_FRAMES + (Math.floor(this.phase * WALK_FRAMES + 0.0001) % WALK_FRAMES);
    else if (this.phase > 0 && now - this.stoppedAt < CONTACT_MS + STOP_MS) col = now - this.stoppedAt < CONTACT_MS ? IDLE_FRAMES + this.contactFrame() : STOP_COLUMN;
    else { this.phase = 0; col = Math.floor((now / 1000) * IDLE_FPS) % IDLE_FRAMES; }
    return ROW[this.facing] * COLS + col;
  }
}
