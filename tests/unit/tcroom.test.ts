import { describe, expect, it } from 'vitest';
import { TC_ENTRANCE, TC_OCCLUDERS, TC_POINTS, TC_SIZE, tcIsDoor, tcLeavesDown, tcPointNear, tcWalkable } from '../../src/world/tcroom';

describe('Tamer Center room grid (DES interior_v2)', () => {
  it('the entrance and every standing tile of an interaction point are walkable', () => {
    expect(tcWalkable(TC_ENTRANCE.x, TC_ENTRANCE.y)).toBe(true);
    for (const p of TC_POINTS) { let ok = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (tcWalkable(p.x + dx, p.y + dy) && tcPointNear(p.x + dx, p.y + dy)?.id === p.id) ok = true; expect(ok, p.id + ' has a standing tile within reach').toBe(true); }   // objects (counter, terminal, cases) are solid: the Tamer stands beside them
  });
  it('every occluder (ART t1_occluders_v2) sits on a solid footprint row (its base line) and is a silhouette, not a floor rectangle', () => { for (const o of TC_OCCLUDERS) { const row = Math.floor((o.base - 12) / 64); let solid = 0; for (let x = Math.floor(o.x / 64); x <= Math.floor((o.x + o.w - 1) / 64); x++) if (!tcWalkable(x, row) || !tcWalkable(x, row - 1)) solid++; expect(solid, o.id + ' has no solid footprint tile at its base row').toBeGreaterThan(0); } });
  it('walls and the outside of the room are solid; the door tiles are the way out', () => {
    expect(tcWalkable(0, 5)).toBe(false); expect(tcWalkable(-1, 5)).toBe(false); expect(tcWalkable(TC_SIZE.w, 5)).toBe(false);
    expect(tcIsDoor(17, 18)).toBe(true); expect(tcIsDoor(17, 17)).toBe(false); expect(tcLeavesDown(17, 17)).toBe(true); expect(tcLeavesDown(14, 17)).toBe(false); expect(tcWalkable(17, 17)).toBe(true); expect(tcWalkable(14, 17)).toBe(false);
    for (const [x, y] of [[18, 9], [8, 7], [26, 6], [32, 8], [6, 15], [30, 15], [29, 11], [12, 15], [24, 15]] as const) expect(tcWalkable(x, y), `solid object tile ${x},${y}`).toBe(false);   // counter, kiosk, fountain, shop, case, board, planter bench, pedestals: only the base footprint is solid
    for (const [x, y] of [[6, 14], [30, 14], [29, 10], [30, 13], [11, 16], [24, 16], [12, 14]] as const) expect(tcWalkable(x, y), `behind/in front of an object, walkable ${x},${y}`).toBe(true);   // the Tamer walks behind the upper part of objects (the silhouette occluder draws over it)
    for (const [x, y] of [[18, 12], [16, 10], [24, 10], [5, 12], [10, 8], [11, 8], [12, 8], [6, 9], [7, 9], [18, 16]] as const) expect(tcWalkable(x, y), `open floor/rug tile ${x},${y}`).toBe(true);   // incl. QA's two openings: floor in front of the banner door (row 8, x10-12) and the rug above the sofa back (row 9, x6-7)
  });
  it('the entrance connects to the doors and to reception by walking', () => {
    const seen = new Set<string>(), q: Array<[number, number]> = [[TC_ENTRANCE.x, TC_ENTRANCE.y]]; seen.add(`${TC_ENTRANCE.x},${TC_ENTRANCE.y}`);
    while (q.length) { const [x, y] = q.shift()!; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const nx = x + dx, ny = y + dy, k = `${nx},${ny}`; if (!seen.has(k) && tcWalkable(nx, ny)) { seen.add(k); q.push([nx, ny]); } } }
    expect(seen.has('17,17')).toBe(true);
    for (const p of TC_POINTS) { let ok = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (seen.has(`${p.x + dx},${p.y + dy}`) && tcPointNear(p.x + dx, p.y + dy)?.id === p.id) ok = true; expect(ok, p.id + ' reachable').toBe(true); }
  });
  it('recovery is only at reception and the fountain; points are found within reach 1', () => {
    expect(TC_POINTS.filter((p) => p.kind === 'recover').map((p) => p.id).sort()).toEqual(['healing_fountain', 'reception']);
    expect(tcPointNear(18, 10)?.id).toBe('reception'); expect(TC_POINTS.filter((p) => p.kind === 'computer').map((p) => p.id)).toEqual(['terminal']); expect(tcPointNear(17, 17)).toBeNull();
  });
});
