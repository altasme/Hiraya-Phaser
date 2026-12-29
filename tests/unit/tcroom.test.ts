import { describe, expect, it } from 'vitest';
import { TC_ENTRANCE, TC_POINTS, TC_SIZE, tcIsDoor, tcPointNear, tcWalkable } from '../../src/world/tcroom';

describe('Tamer Center room grid (DES interior_v2)', () => {
  it('the entrance and every standing tile of an interaction point are walkable', () => {
    expect(tcWalkable(TC_ENTRANCE.x, TC_ENTRANCE.y)).toBe(true);
    for (const p of TC_POINTS) expect(tcWalkable(p.x, p.y), p.id).toBe(true);
  });
  it('walls and the outside of the room are solid; the door tiles are the way out', () => {
    expect(tcWalkable(0, 5)).toBe(false); expect(tcWalkable(-1, 5)).toBe(false); expect(tcWalkable(TC_SIZE.w, 5)).toBe(false);
    expect(tcIsDoor(17, 19)).toBe(true); expect(tcWalkable(17, 19)).toBe(true); expect(tcIsDoor(17, 17)).toBe(false);
  });
  it('the entrance connects to the doors and to reception by walking', () => {
    const seen = new Set<string>(), q: Array<[number, number]> = [[TC_ENTRANCE.x, TC_ENTRANCE.y]]; seen.add(`${TC_ENTRANCE.x},${TC_ENTRANCE.y}`);
    while (q.length) { const [x, y] = q.shift()!; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const nx = x + dx, ny = y + dy, k = `${nx},${ny}`; if (!seen.has(k) && tcWalkable(nx, ny)) { seen.add(k); q.push([nx, ny]); } } }
    expect(seen.has('17,19')).toBe(true);
    for (const id of ['reception', 'healing_fountain']) { const p = TC_POINTS.find((o) => o.id === id)!; expect(seen.has(`${p.x},${p.y}`), id).toBe(true); }
  });
  it('recovery is only at reception and the fountain; points are found within reach 1', () => {
    expect(TC_POINTS.filter((p) => p.kind === 'recover').map((p) => p.id).sort()).toEqual(['healing_fountain', 'reception']);
    expect(tcPointNear(18, 11)?.id).toBe('reception'); expect(tcPointNear(17, 17)).toBeNull();
  });
});
