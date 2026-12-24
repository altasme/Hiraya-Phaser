/** Scenery fade step, per unit of TIME: a quarter of the remaining gap per 16.7 ms (the old per-frame 0.25 at 60 fps), so the result does not depend on the frame rate. `dt` (ms) is capped so a stall does not jump. */
export function fadeStep(alpha: number, target: number, dt: number): number {
  if (Math.abs(alpha - target) <= 0.01) return target;
  const k = 1 - Math.pow(0.75, Math.min(Math.max(dt, 0), 100) / 16.7);
  return alpha + (target - alpha) * k;
}
