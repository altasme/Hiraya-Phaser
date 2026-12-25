// Tamer presentation (ART animation rules, ENG movement model). Continuous walking: the Tamer moves every frame at a constant speed along a short queue of tiles
// (the steps the controller sent and the server has not answered yet), so there is no stop between tiles while a direction is held. The walk phase is distance
// travelled (accepted Godot behaviour: start pose, contact frame, stop pose, idle). Rules (who may walk where) are NOT here: `requestStep` asks the controller, which
// predicts with the server's region data and sends the step; a server reject or resync calls `correct`/`teleport` and the Tamer eases back to the server's tile.
export type Dir = 'down' | 'up' | 'left' | 'right';
export const COLS = 16, ROW: Record<Dir, number> = { down: 0, up: 1, left: 2, right: 3 };
const IDLE_FRAMES = 6, IDLE_FPS = 6, WALK_FRAMES = 8, STOP_COLUMN = 14, START_COLUMN = 15;
const START_MS = 60, CONTACT_MS = 50, STOP_MS = 80, LINGER_MS = 120;
const GROUND_PX_PER_CYCLE: Record<Dir, number> = { down: 72, up: 72, left: 96, right: 96 };   // ART: longer stride, about 2.4 (horizontal) and 3.2 (vertical) cycles per second at 3.6 tiles/s instead of 3.6 and 5.8 (the old values made the legs spin)
export const FRAME = { w: 96, h: 144, pivotX: 48, pivotY: 128 };
/** Walking speed in tiles per second: under the server's 4 steps/second cap with margin. Not a rule; a rate change needs Director approval. */
export const TILES_PER_S = 3.6;
const EASE_BACK_FACTOR = 1.6, MAX_QUEUE = 2, DIAG_TAU_S = 0.11;
export interface Tile { x: number; y: number }

export class Tamer {
  cx: number; cy: number;           // last tile reached
  fx: number; fy: number;           // float tile position along the tile path (what the server will agree with)
  rx: number; ry: number;           // DRAWN position: the path position, low-pass filtered while two keys are held so a diagonal is drawn as a straight line, not a staircase
  facing: Dir = 'down';
  held: Dir | '' = ''; held2: Dir | '' = '';   // held2: second axis for diagonal input (alternating steps)
  private queue: Tile[] = []; private easing = false; private lastAxisFirst = false;
  private phase = 0; private wasWalking = false; private walkBegan = 0; private stoppedAt = -1e9; private lastMoveAt = -1e9;
  /** meters of progress this frame, for tests and the velocity-driven animation */
  speedTilesPerS = 0;
  /** render velocity in tiles per second this frame (read by the animation); (0,0) when standing */
  vx = 0; vy = 0; private tau = 0;

  /** `requestStep(dir)` returns the tile the controller predicted and sent, or null when the step was refused or throttled. */
  constructor(x: number, y: number, private requestStep: (d: Dir) => Tile | null) { this.cx = this.fx = this.rx = x; this.cy = this.fy = this.ry = y; }

  get isMoving(): boolean { return this.queue.length > 0; }
  get queued(): number { return this.queue.length; }
  teleport(x: number, y: number): void { this.cx = this.fx = this.rx = x; this.cy = this.fy = this.ry = y; this.vx = this.vy = 0; this.tau = 0; this.queue = []; this.easing = false; this.phase = 0; this.speedTilesPerS = 0; }
  enqueue(t: Tile): void { this.queue.push(t); }
  /** Drop the unanswered steps and stay where the Tamer is drawn (an encounter or a panel took over). */
  clearQueue(): void { this.queue = []; this.easing = false; }
  /** The server's position differs from the prediction: ease back to it (a big jump, for example a resume, snaps). */
  correct(x: number, y: number): void {
    if (Math.hypot(x - this.fx, y - this.fy) > 1.6) { this.teleport(x, y); return; }
    this.queue = [{ x, y }]; this.easing = true;
  }

  private pump(): void {
    if (this.queue.length >= MAX_QUEUE || this.easing || !this.held) return;
    const order: Dir[] = this.held2 ? (this.lastAxisFirst ? [this.held2, this.held] : [this.held, this.held2]) : [this.held];
    if (this.queue.length === 0) this.facing = this.held2 ? this.horizontal(order) : this.held;   // turn in place against a wall
    for (const d of order) {
      const t = this.requestStep(d);
      if (t) { this.queue.push(t); if (this.held2) this.lastAxisFirst = d === this.held; return; }
    }
  }
  private horizontal(order: Dir[]): Dir { return order.find((d) => d === 'left' || d === 'right') ?? order[0]!; }

  update(now: number, dtMs: number): void {
    this.pump();
    const px0 = this.rx, py0 = this.ry;
    let budget = TILES_PER_S * (dtMs / 1000) * (this.easing ? EASE_BACK_FACTOR : 1), moved = 0;
    if (this.queue.length === 1 && !this.held && !this.easing) {                 // smooth stop: slow down over the last 0.4 tile
      const t = this.queue[0]!; budget *= Math.min(1, Math.max(0.45, Math.hypot(t.x - this.fx, t.y - this.fy) / 0.4));
    }
    while (budget > 1e-9 && this.queue.length) {
      const t = this.queue[0]!, dx = t.x - this.fx, dy = t.y - this.fy, len = Math.hypot(dx, dy);
      if (len <= 1e-9) { this.cx = t.x; this.cy = t.y; this.queue.shift(); continue; }
      if (!this.held2 && !this.easing) this.facing = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      const step = Math.min(budget, len);
      this.fx += (dx / len) * step; this.fy += (dy / len) * step; budget -= step; moved += step;
      if (step >= len - 1e-9) { this.fx = t.x; this.fy = t.y; this.cx = t.x; this.cy = t.y; this.queue.shift(); }
    }
    if (!this.queue.length) this.easing = false;
    // drawn position: follows the path exactly for straight walking; with two keys held it is smoothed (time constant DIAG_TAU_S) so the alternating cardinal steps read as one straight diagonal walk.
    // The smoothing never leaves the corridor of the path by more than about half a tile and the server still decides every step.
    const want = this.held2 && this.queue.length ? DIAG_TAU_S : 0; this.tau += (want - this.tau) * Math.min(1, dtMs / 120);
    const a = this.tau > 0.004 ? 1 - Math.exp(-(dtMs / 1000) / this.tau) : 1;
    this.rx += (this.fx - this.rx) * a; this.ry += (this.fy - this.ry) * a;
    if (!this.queue.length && !this.held && Math.hypot(this.fx - this.rx, this.fy - this.ry) < 0.004) { this.rx = this.fx; this.ry = this.fy; }
    const drawn = Math.hypot(this.rx - px0, this.ry - py0);
    this.phase = (this.phase + (drawn * 64) / GROUND_PX_PER_CYCLE[this.facing]) % 1;
    this.speedTilesPerS = dtMs > 0 ? drawn / (dtMs / 1000) : 0;
    this.vx = dtMs > 0 ? (this.rx - px0) / (dtMs / 1000) : 0; this.vy = dtMs > 0 ? (this.ry - py0) / (dtMs / 1000) : 0;
    moved = drawn;
    if (moved > 0) this.lastMoveAt = now;
  }

  private contactFrame(): number { return (this.phase % 1) < 0.25 || (this.phase % 1) >= 0.75 ? 0 : 4; }

  /** Sheet frame index (row * 16 + column) for this instant. */
  frame(now: number): number {
    const walking = now - this.lastMoveAt <= (this.held ? LINGER_MS : 40);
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
