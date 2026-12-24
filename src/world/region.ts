// Region data (data/regions/*.json) and the movement rules the client may PREDICT. The server stays the authority: the client uses this only to avoid
// sending a step the server is certain to refuse, and to draw. A step is never shown as taken before move_ok.
export type Rect = readonly [number, number, number, number];
export interface HabitatZone { habitat: string; rects: Rect[] }
export interface Gate { id: string; rect: Rect; requires_flag: string }
export interface RegionDef {
  id: string; name: string; size: readonly [number, number]; spawn: readonly [number, number];
  habitat_zones: HabitatZone[]; blocked: Rect[]; gates: Gate[]; movement: { max_steps_per_second: number; burst_steps: number };
  [k: string]: unknown;
}
export type StepRejection = "out_of_bounds" | "not_adjacent" | "blocked" | "gated" | "occupied";
export const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] } as const;
export type Dir = keyof typeof DIRS;
export const REACH_TILES = 1;          // R-NPC (D-DES-100): interact from Chebyshev distance <= 1; 2 is too_far

export const inRect = (r: Rect, x: number, y: number): boolean => x >= r[0] && y >= r[1] && x < r[0] + r[2] && y < r[1] + r[3];

export function parseRegion(raw: unknown): RegionDef {
  const r = raw as RegionDef;
  if (!r || typeof r.id !== "string" || !Array.isArray(r.size) || !Array.isArray(r.blocked) || !Array.isArray(r.gates) || !r.movement) throw new Error("not a region");
  return r;
}

/** parity with core checkStep (server/packages/core/src/encounter/rules.ts). Returns null when the step is legal. */
export function checkStep(region: RegionDef, from: { x: number; y: number }, to: { x: number; y: number }, flags: ReadonlySet<string>, occupied: readonly { x: number; y: number }[]): StepRejection | null {
  if (!Number.isInteger(to.x) || !Number.isInteger(to.y) || to.x < 0 || to.y < 0 || to.x >= region.size[0] || to.y >= region.size[1]) return "out_of_bounds";
  if (Math.abs(to.x - from.x) + Math.abs(to.y - from.y) !== 1) return "not_adjacent";
  if (region.blocked.some((r) => inRect(r, to.x, to.y))) return "blocked";
  if (region.gates.some((g) => !flags.has(g.requires_flag) && inRect(g.rect, to.x, to.y))) return "gated";
  if (occupied.some((o) => o.x === to.x && o.y === to.y)) return "occupied";
  return null;
}

export function habitatAt(region: RegionDef, x: number, y: number): string | null {
  for (const z of region.habitat_zones) if (z.rects.some((r) => inRect(r, x, y))) return z.habitat;
  return null;
}

/** Chebyshev distance: diagonals count as 1 (R-NPC). */
export const chebyshev = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
export const withinReach = (a: { x: number; y: number }, b: { x: number; y: number }): boolean => chebyshev(a, b) <= REACH_TILES;

/** Terrain test for one tile (bounds, blocked, closed gate, occupied), without the adjacency rule. */
export function tileOpen(region: RegionDef, x: number, y: number, flags: ReadonlySet<string>, occupied: readonly { x: number; y: number }[] = []): boolean {
  if (x < 0 || y < 0 || x >= region.size[0] || y >= region.size[1]) return false;
  if (region.blocked.some((r) => inRect(r, x, y))) return false;
  if (region.gates.some((g) => !flags.has(g.requires_flag) && inRect(g.rect, x, y))) return false;
  return !occupied.some((o) => o.x === x && o.y === y);
}

/** Breadth-first steps from `from` over legal tiles (NPC tiles are obstacles, R-NPC). Used by the tap-to-walk path and by the parity tests. */
export function distances(region: RegionDef, from: { x: number; y: number }, flags: ReadonlySet<string>, occupied: readonly { x: number; y: number }[] = []): Map<string, number> {
  const d = new Map<string, number>(); const key = (x: number, y: number) => `${x},${y}`;
  if (!tileOpen(region, from.x, from.y, flags, occupied)) return d;
  d.set(key(from.x, from.y), 0); const q: Array<[number, number]> = [[from.x, from.y]];
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i]!; const base = d.get(key(x, y))!;
    for (const [dx, dy] of Object.values(DIRS)) {
      const nx = x + dx, ny = y + dy;
      if (d.has(key(nx, ny)) || checkStep(region, { x, y }, { x: nx, y: ny }, flags, occupied) !== null) continue;
      d.set(key(nx, ny), base + 1); q.push([nx, ny]);
    }
  }
  return d;
}

/** Shortest legal path as directions, or null. Walking it is still one server-confirmed step at a time. */
export function findPath(region: RegionDef, from: { x: number; y: number }, to: { x: number; y: number }, flags: ReadonlySet<string>, occupied: readonly { x: number; y: number }[] = []): Dir[] | null {
  const key = (x: number, y: number) => `${x},${y}`; const prev = new Map<string, { k: string; dir: Dir }>(); const seen = new Set([key(from.x, from.y)]); const q = [{ x: from.x, y: from.y }];
  for (let i = 0; i < q.length; i++) {
    const c = q[i]!; if (c.x === to.x && c.y === to.y) break;
    for (const dir of Object.keys(DIRS) as Dir[]) {
      const [dx, dy] = DIRS[dir]; const n = { x: c.x + dx, y: c.y + dy }; const k = key(n.x, n.y);
      if (seen.has(k) || checkStep(region, c, n, flags, occupied) !== null) continue;
      seen.add(k); prev.set(k, { k: key(c.x, c.y), dir }); q.push(n);
    }
  }
  if (!seen.has(key(to.x, to.y))) return null;
  const out: Dir[] = []; let k = key(to.x, to.y);
  while (k !== key(from.x, from.y)) { const p = prev.get(k)!; out.unshift(p.dir); k = p.k; }
  return out;
}
