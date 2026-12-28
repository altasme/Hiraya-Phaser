// Tamer presentation (ART animation rules, ENG movement model). Continuous walking: the Tamer moves every frame at a constant speed along a short queue of tiles
// (the steps the controller sent and the server has not answered yet), so there is no stop between tiles while a direction is held. The walk phase is distance
// travelled (accepted Godot behaviour: start pose, contact frame, stop pose, idle). Rules (who may walk where) are NOT here: `requestStep` asks the controller, which
// predicts with the server's region data and sends the step; a server reject or resync calls `correct`/`teleport` and the Tamer eases back to the server's tile.
export type Dir = 'down' | 'up' | 'left' | 'right';
export const COLS = 16, ROW: Record<Dir, number> = { down: 0, up: 1, left: 2, right: 3 };
export const IDLE_FRAMES = 6, IDLE_FPS = 6, WALK_FRAMES = 8, STOP_COLUMN = 14, START_COLUMN = 15;
const START_MS = 60, CONTACT_MS = 50, STOP_MS = 80, LINGER_MS = 120;
/** The player sheet for everyone is the redrawn Tamer (QA frontback_proposal @a57158e, md5 9ea71bf4...), 96 ground pixels per cycle in all four directions.
 *  Rollback: the old v4 sheet stays in the repo; ?tamer=v4 loads it in the test build, and the default is changed in TAMER_SHEET below. */
export const TAMER_USE_V4: boolean = typeof location !== 'undefined' && new URLSearchParams(location.search).get('tamer') === 'v4';
/** DEFAULT walking (Director, QA b1a523c): "crisp" mode for the Walk buttons and keys: 2.0 tiles/s, movement and legs start on press, the Tamer finishes the tile it is on and stops there
 *  (never a second queued tile; a tap is exactly one tile), and the legs stop the same frame the body does (no stop/linger frames). Rollback: ?tamer=v4 loads the old v4 sheet AND the old continuous 3.6 tiles/s walking. */
export const TAMER_USE_TEST: boolean = !TAMER_USE_V4;
export const TAMER_SHEET = TAMER_USE_V4 ? 'world/placeholder/world_ph__tamer_sheet_v4.png' : 'world/placeholder/world_ph__tamer_sheet_redraw.png';
const PX = 96;   // ground pixels per cycle (two steps): 1.5 tiles in all four directions
export const FRAME = { w: 96, h: 144, pivotX: 48, pivotY: 128 };
/** Walking speed in tiles per second: under the server's 4 steps/second cap with margin. Not a rule; a rate change needs Director approval. */
export const TILES_PER_S = 3.6;
/** crisp mode (the default): the pace the Director chose from a video. */
export const TILES_PER_S_TEST = 2.0;
const EASE_BACK_FACTOR = 1.6, MAX_QUEUE = 2;   // one-tile mode queues one step at a time (a tap = exactly one tile)
export interface Tile { x: number; y: number }

export class Tamer {
  cx: number; cy: number;           // last tile reached
  fx: number; fy: number;           // float tile position along the tile path (what the server will agree with)
  rx: number; ry: number;           // DRAWN position: the path position (4-direction walking only: no diagonal smoothing; kept as separate fields for the camera and sprite)
  facing: Dir = 'down';
  /** Hold-to-run (Run button or Shift): walk at TILES_PER_S (3.6, under the server's 4/s cap) instead of the 2.0 crisp pace. Same cycle, ground distance matched, so no sliding. */
  running = false;
  held: Dir | '' = '';              // the one direction currently walked (4-direction only; with two keys the scene passes the most recently pressed)
  movedNow = false;
  private queue: Tile[] = []; private easing = false;
  /** Run v2 (ART): the run cycle is 128 ground px (the walk's is 96), so the run frames advance by distance / 128. */
  private runPhase = 0;
  private phase = 0; private wasWalking = false; private walkBegan = 0; private stoppedAt = -1e9; private lastMoveAt = -1e9;
  /** meters of progress this frame, for tests and the velocity-driven animation */
  speedTilesPerS = 0;
  /** render velocity in tiles per second this frame (read by the animation); (0,0) when standing */
  vx = 0; vy = 0;

  /** `requestStep(dir)` returns the tile the controller predicted and sent, or null when the step was refused or throttled. */
  constructor(x: number, y: number, private requestStep: (d: Dir) => Tile | null, private crisp: boolean = TAMER_USE_TEST) { this.cx = this.fx = this.rx = x; this.cy = this.fy = this.ry = y; }

  get isMoving(): boolean { return this.queue.length > 0; }
  get queued(): number { return this.queue.length; }
  teleport(x: number, y: number): void { this.cx = this.fx = this.rx = x; this.cy = this.fy = this.ry = y; this.vx = this.vy = 0; this.queue = []; this.easing = false; this.phase = 0; this.speedTilesPerS = 0; }
  enqueue(t: Tile): void { this.queue.push(t); }
  /** Drop the unanswered steps and stay where the Tamer is drawn (an encounter or a panel took over). */
  clearQueue(): void { this.queue = []; this.easing = false; }
  /** The server's position differs from the prediction: ease back to it (a big jump, for example a resume, snaps). */
  correct(x: number, y: number): void {
    if (Math.hypot(x - this.fx, y - this.fy) > 1.6) { this.teleport(x, y); return; }
    this.queue = [{ x, y }]; this.easing = true;
  }

  private pump(): void {
    if (this.queue.length >= (this.crisp ? 1 : MAX_QUEUE) || this.easing || !this.held) return;
    if (this.queue.length === 0) this.facing = this.held;   // turn in place against a wall
    const t = this.requestStep(this.held);
    if (t) this.queue.push(t);
  }

  update(now: number, dtMs: number): void {
    this.pump();
    const px0 = this.rx, py0 = this.ry;
    let budget = (this.crisp && !this.running ? TILES_PER_S_TEST : TILES_PER_S) * (dtMs / 1000) * (this.easing ? EASE_BACK_FACTOR : 1), moved = 0;
    if (!this.crisp && this.queue.length === 1 && !this.held && !this.easing) {                 // smooth stop: slow down over the last 0.4 tile
      const t = this.queue[0]!; budget *= Math.min(1, Math.max(0.45, Math.hypot(t.x - this.fx, t.y - this.fy) / 0.4));
    }
    while (budget > 1e-9) {
      if (!this.queue.length) { if (this.crisp && this.held && !this.easing) this.pump(); if (!this.queue.length) break; }   // one-tile mode: the next tile is requested the instant the last one is reached, so a held key does not stutter
      const t = this.queue[0]!, dx = t.x - this.fx, dy = t.y - this.fy, len = Math.hypot(dx, dy);
      if (len <= 1e-9) { this.cx = t.x; this.cy = t.y; this.queue.shift(); continue; }
      if (!this.easing) this.facing = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      const step = Math.min(budget, len);
      this.fx += (dx / len) * step; this.fy += (dy / len) * step; budget -= step; moved += step;
      if (step >= len - 1e-9) { this.fx = t.x; this.fy = t.y; this.cx = t.x; this.cy = t.y; this.queue.shift(); }
    }
    if (!this.queue.length) this.easing = false;
    this.rx = this.fx; this.ry = this.fy;   // drawn = path position: tile steps only, no diagonal
    const drawn = Math.hypot(this.rx - px0, this.ry - py0);
    this.phase = (this.phase + (drawn * 64) / PX) % 1; this.runPhase = (this.runPhase + (drawn * 64) / 128) % 1;
    this.speedTilesPerS = dtMs > 0 ? drawn / (dtMs / 1000) : 0;
    this.vx = dtMs > 0 ? (this.rx - px0) / (dtMs / 1000) : 0; this.vy = dtMs > 0 ? (this.ry - py0) / (dtMs / 1000) : 0;
    moved = drawn; this.movedNow = drawn > 1e-9;
    if (moved > 0) this.lastMoveAt = now;
  }

  /** Walk phase 0..1 (a footstep lands at 0 and 0.5) and whether the body moved this frame; read by the footstep sound. */
  get walkPhase(): number { return this.phase; }
  private contactFrame(): number { return (this.phase % 1) < 0.25 || (this.phase % 1) >= 0.75 ? 0 : 4; }

  /** Sheet frame index (row * 16 + column) for this instant. */
  frame(now: number): number {
    if (this.crisp) {   // legs follow the body exactly: walking only on frames that moved (plus a 50 ms bridge while a key is still held, so one throttled frame does not flash idle)
      const w = this.movedNow || (!!this.held && now - this.lastMoveAt <= 50);
      if (w && !this.wasWalking) this.walkBegan = now;
      this.wasWalking = w; let c: number;
      if (w) c = now - this.walkBegan < START_MS ? START_COLUMN : IDLE_FRAMES + (Math.floor((this.running ? this.runPhase : this.phase) * WALK_FRAMES + 0.0001) % WALK_FRAMES);
      else { this.phase = 0; this.runPhase = 0; c = Math.floor(now / 1000 * IDLE_FPS) % IDLE_FRAMES; }
      return ROW[this.facing] * COLS + c;
    }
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
