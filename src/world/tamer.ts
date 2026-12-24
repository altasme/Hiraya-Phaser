// Tamer presentation (ART). Ports the accepted Godot behaviour (sheet v3, walk v5): the walk phase is distance travelled, not a clock; start pose, contact frame, stop pose, idle.
// Rules (who may walk where) are NOT here. The scene asks `requestStep`, which sends one step to the server; the Tamer only slides AFTER the server confirmed it (slideTo).
export type Dir = 'down' | 'up' | 'left' | 'right';
export const COLS = 16, ROW: Record<Dir, number> = { down: 0, up: 1, left: 2, right: 3 };
const IDLE_FRAMES = 6, IDLE_FPS = 6, WALK_FRAMES = 8, STOP_COLUMN = 14, START_COLUMN = 15;
const STEP_MS = 260, START_MS = 60, CONTACT_MS = 50, STOP_MS = 80, LINGER_MS = 180;
const GROUND_PX_PER_CYCLE: Record<Dir, number> = { down: 40, up: 40, left: 64, right: 64 };
export const FRAME = { w: 96, h: 144, pivotX: 48, pivotY: 128 };

export class Tamer {
  cx: number; cy: number;           // tile
  fx: number; fy: number;           // float tile position while sliding
  facing: Dir = 'down';
  private moving = false;
  private fromX = 0; private fromY = 0; private toX = 0; private toY = 0; private t0 = 0;
  private phase = 0; private wasWalking = false; private walkBegan = 0; private stoppedAt = -1e9; private slideEnd = -1e9;
  held: Dir | '' = '';

  /** `requestStep(dir)` returns true when a step request was sent (the server answers with move_ok -> slideTo, or move_reject -> teleport back). */
  constructor(x: number, y: number, private requestStep: (d: Dir) => boolean) { this.cx = this.fx = x; this.cy = this.fy = y; }

  teleport(x: number, y: number): void { this.cx = this.fx = x; this.cy = this.fy = y; this.moving = false; this.phase = 0; }

  /** The server confirmed a step to (x, y): slide there (a longer jump, e.g. a resume, snaps instead). */
  slideTo(x: number, y: number, now: number): void {
    if (Math.abs(x - this.cx) + Math.abs(y - this.cy) !== 1) { this.teleport(x, y); return; }
    this.moving = true; this.fromX = this.cx; this.fromY = this.cy; this.toX = x; this.toY = y; this.t0 = now;
  }
  get isMoving(): boolean { return this.moving; }

  update(now: number, dtMs: number): void {
    if (this.moving) {
      const p = Math.min(1, (now - this.t0) / STEP_MS);
      this.fx = this.fromX + (this.toX - this.fromX) * p;
      this.fy = this.fromY + (this.toY - this.fromY) * p;
      this.phase = (this.phase + (dtMs / STEP_MS) * 64 / GROUND_PX_PER_CYCLE[this.facing]) % 1;
      if (p >= 1) { this.moving = false; this.cx = this.toX; this.cy = this.toY; this.fx = this.cx; this.fy = this.cy; this.slideEnd = now; }
    }
    if (!this.moving && this.held) {
      const d = this.held;
      this.facing = d;
      this.requestStep(d);
    }
  }

  private contactFrame(): number { return (this.phase % 1) < 0.25 || (this.phase % 1) >= 0.75 ? 0 : 4; }

  /** Sheet frame index (row * 16 + column) for this instant. */
  frame(now: number): number {
    const walking = this.moving || (this.held !== '' && now - this.slideEnd <= LINGER_MS);
    if (walking && !this.wasWalking && this.phase === 0) this.walkBegan = now;
    if (this.wasWalking && !walking) this.stoppedAt = now;
    this.wasWalking = walking;
    let col: number;
    if (walking) {
      col = now - this.walkBegan < START_MS ? START_COLUMN : IDLE_FRAMES + (Math.floor(this.phase * WALK_FRAMES + 0.0001) % WALK_FRAMES);
    } else if (this.phase > 0 && now - this.stoppedAt < CONTACT_MS + STOP_MS) {
      col = now - this.stoppedAt < CONTACT_MS ? IDLE_FRAMES + this.contactFrame() : STOP_COLUMN;
    } else {
      this.phase = 0;
      col = Math.floor(now / 1000 * IDLE_FPS) % IDLE_FRAMES;
    }
    return ROW[this.facing] * COLS + col;
  }
}
