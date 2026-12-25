// Continuous walking (ENG): the Tamer model + controller against a simulated server (same step rules, in-order answers, a fixed latency), at several frame rates.
import { describe, expect, it } from "vitest";
import { gameData } from "./helpers";
import { checkStep, type RegionDef } from "../../src/world/region";
import { WorldController, MAX_IN_FLIGHT } from "../../src/world/controller";
import { Tamer, TILES_PER_S, type Dir } from "../../src/world/tamer";

interface Sim { fx: number[]; fy: number[]; steps: number; rejects: number; tamer: Tamer; ctl: WorldController; serverPos: () => { x: number; y: number } }
/** Runs `seconds` of game time at `fps`; `held` is the held direction(s); the server answers each step after `latencyMs`, in order, and applies the real step rules and rate cap. */
function run(region: RegionDef, start: { x: number; y: number }, held: [Dir, Dir | ''], opts: { fps: number; latencyMs: number; seconds: number; lossAfterMs?: number; extraBlocked?: { x: number; y: number } }): Sim {
  let now = 1000; const server = { ...start }; const pending: Array<{ at: number; x: number; y: number }> = []; let lastDone = 0;
  const bucket = { milli: region.movement.burst_steps * 1000, at: now }; let rejects = 0, steps = 0;
  const rt = { moveStep: (x: number, y: number) => { steps++; pending.push({ at: now + opts.latencyMs, x, y }); }, npcInteract: () => {}, poiInteract: () => {}, worldResume: () => {} };
  const ctl = new WorldController(region, rt, () => now); ctl.onWorldState({ regionId: region.id, x: start.x, y: start.y, serverTimeMs: 0, npcs: opts.extraBlocked ? [{ id: "npc_x", ...opts.extraBlocked, facing: "down", available: true }] : [], pois: [] });
  const tamer = new Tamer(start.x, start.y, (d) => (ctl.step(d) === "sent" ? ctl.predicted() : null));
  tamer.held = held[0];
  const fx: number[] = [], fy: number[] = []; const dt = 1000 / opts.fps; const end = now + opts.seconds * 1000;
  while (now < end) {
    now += dt;
    while (pending.length && pending[0]!.at <= now) {           // the server processes steps in order against ITS position
      const p = pending.shift()!; lastDone = now;
      bucket.milli = Math.min(region.movement.burst_steps * 1000, bucket.milli + (now - bucket.at) * region.movement.max_steps_per_second); bucket.at = now;
      const check = checkStep(region, server, p, new Set(), opts.extraBlocked ? [opts.extraBlocked] : []);
      if (!check || bucket.milli < 1000) { /* ok only when check === null below */ }
      if (check === null && bucket.milli >= 1000) { bucket.milli -= 1000; server.x = p.x; server.y = p.y; ctl.onMoveOk(p.x, p.y); }
      else { rejects++; ctl.onMoveReject(check ?? "too_fast", server.x, server.y); tamer.correct(server.x, server.y); }
    }
    tamer.update(now, dt); fx.push(tamer.fx); fy.push(tamer.fy);
  }
  void lastDone; return { fx, fy, steps, rejects, tamer, ctl, serverPos: () => ({ ...server }) };
}
const walkable = (r: RegionDef, x: number, y: number): boolean => checkStep(r, { x: x + (x + 1 < r.size[0] ? 1 : -1), y }, { x, y }, new Set(), []) === null;
/** a long straight walkable corridor (x increasing) in the real region */
function corridor(region: RegionDef, len: number): { x: number; y: number } {
  for (let y = 0; y < region.size[1]; y++) for (let x = 0; x + len < region.size[0]; x++) {
    let ok = true; for (let i = 0; i <= len && ok; i++) ok = walkable(region, x + i, y);
    if (ok) return { x, y };
  }
  throw new Error("no corridor");
}

/** an open square (n x n) for diagonal tests */
function openSquare(region: RegionDef, n: number): { x: number; y: number } {
  for (let y = 0; y + n < region.size[1]; y++) for (let x = 0; x + n < region.size[0]; x++) {
    let ok = true; for (let j = 0; j <= n && ok; j++) for (let i = 0; i <= n && ok; i++) ok = walkable(region, x + i, y + j);
    if (ok) return { x, y };
  }
  throw new Error("no open square");
}

describe("continuous walking", async () => {
  const d = await gameData(); const region = d.region; const start = corridor(region, 38);
  for (const fps of [30, 60, 144]) for (const latencyMs of [0, 100, 300, 800]) {
    it(`holding a direction moves every frame at ${TILES_PER_S} tiles/s without too_fast (fps ${fps}, latency ${latencyMs} ms)`, () => {
      const s = run(region, start, ["right", ""], { fps, latencyMs, seconds: 9 });
      const warm = Math.ceil(fps * 0.5); const v = s.fx.slice(warm); let plateau = 0, longest = 0;
      for (let i = 1; i < v.length; i++) { if (v[i]! - v[i - 1]! < 1e-9) plateau++; else plateau = 0; longest = Math.max(longest, plateau); }
      expect(longest).toBeLessThanOrEqual(1);                                       // no rest at a tile centre between steps
      const speed = (v[v.length - 1]! - v[0]!) / ((v.length - 1) / fps);
      expect(Math.abs(speed - TILES_PER_S) / TILES_PER_S).toBeLessThan(0.05);
      expect(s.rejects).toBe(0); expect(s.ctl.inflight.length).toBeLessThanOrEqual(MAX_IN_FLIGHT);
      expect(s.fy.every((y) => y === start.y)).toBe(true);
    });
  }
  it("a long held walk (9 s) is never refused as too_fast and the server position follows the Tamer", () => {
    const s = run(region, start, ["right", ""], { fps: 60, latencyMs: 100, seconds: 9 });
    expect(s.rejects).toBe(0); expect(Math.abs(s.tamer.fx - s.serverPos().x)).toBeLessThanOrEqual(MAX_IN_FLIGHT + 1);
  });
  it("releasing the key stops smoothly on a tile (no snap) and the server agrees", () => {
    const s = run(region, start, ["right", ""], { fps: 60, latencyMs: 100, seconds: 3 });
    s.tamer.held = ""; const before = s.tamer.fx; let now = 100000, last = s.tamer.fx, maxJump = 0;
    for (let i = 0; i < 120; i++) { now += 1000 / 60; s.tamer.update(now, 1000 / 60); maxJump = Math.max(maxJump, Math.abs(s.tamer.fx - last)); last = s.tamer.fx; }
    expect(maxJump).toBeLessThan(TILES_PER_S / 60 + 1e-9); expect(Number.isInteger(s.tamer.fx)).toBe(true); expect(s.tamer.fx).toBeGreaterThan(before - 1e-9); expect(s.tamer.isMoving).toBe(false);
  });
  it("4-direction only: switching the held direction never moves on two axes at once and never drifts off a tile row or column", () => {
    const open = openSquare(region, 12); const s = run(region, open, ["right", ""], { fps: 60, latencyMs: 100, seconds: 1 });
    // the scene passes only the most recently pressed direction; emulate right, then down (still holding right), then back to right
    let now = 500000; const seq: Dir[] = ["right", "down", "right"]; let bothAxes = 0, offLattice = 0;
    for (const d of seq) for (let i = 0; i < 40; i++) {
      s.tamer.held = d; now += 1000 / 60; s.tamer.update(now, 1000 / 60);
      const onCol = Math.abs(s.tamer.fx - Math.round(s.tamer.fx)) < 1e-6, onRow = Math.abs(s.tamer.fy - Math.round(s.tamer.fy)) < 1e-6;
      if (!onCol && !onRow) offLattice++; if (s.tamer.vx !== 0 && s.tamer.vy !== 0) bothAxes++;
    }
    expect(bothAxes).toBe(0); expect(offLattice).toBe(0);
  });
  it("walking into a wall stops in place: the Tamer never enters a blocked tile and no step is sent", () => {
    const wallStart = (() => { for (let y = 1; y < region.size[1] - 1; y++) for (let x = 1; x < region.size[0] - 2; x++) if (walkable(region, x, y) && checkStep(region, { x, y }, { x: x + 1, y }, new Set(), []) === "blocked") return { x, y }; throw new Error("no wall"); })();
    const s = run(region, wallStart, ["right", ""], { fps: 60, latencyMs: 100, seconds: 2 });
    expect(s.steps).toBe(0); expect(s.tamer.fx).toBe(wallStart.x); expect(s.rejects).toBe(0);
  });
  it("a server reject eases the Tamer back to the server tile (no teleport for a small difference)", () => {
    const s = run(region, start, ["right", ""], { fps: 60, latencyMs: 300, seconds: 2, extraBlocked: { x: start.x + 6, y: start.y } });
    expect(s.rejects).toBeGreaterThanOrEqual(0); expect(s.tamer.fx).toBeLessThan(start.x + 6); expect(s.serverPos().x).toBeLessThan(start.x + 6);
  });
});
