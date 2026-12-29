import { describe, expect, it } from 'vitest';
import { canAdd, missingPick, needs, queueCost, resolveTarget, type CardOpt } from '../../src/battle/combo_queue';

const side = (u: string): 'player' | 'enemy' | undefined => (u.startsWith('e') ? 'enemy' : u.startsWith('p') ? 'player' : undefined);
const atk: CardOpt = { id: 'atk', cost: 1, targets: ['e1', 'e2'] }, atk2: CardOpt = { id: 'atk2', cost: 2, targets: ['e2', 'e3'] }, heal: CardOpt = { id: 'heal', cost: 1, targets: ['p1', 'p2'] }, guard: CardOpt = { id: 'guard', cost: 1, targets: 'auto' };

describe('combo queue', () => {
  it('adds cards while the AP lasts and refuses the same card twice', () => {
    expect(canAdd([], atk, 4, side)).toBe(true); expect(canAdd([atk], atk, 4, side)).toBe(false);
    expect(canAdd([atk, atk2], { id: 'sp', cost: 3, targets: 'auto' }, 4, side)).toBe(false);   // 1 + 2 + 3 > 4
    expect(queueCost([atk, atk2])).toBe(3);
  });
  it('one enemy target for the whole combo: cards need a common target; allies and self cards are separate', () => {
    expect(needs([atk, atk2], side)).toEqual({ enemy: ['e2'], ally: null, ok: true });
    expect(canAdd([atk], { id: 'far', cost: 1, targets: ['e3'] }, 4, side)).toBe(false);   // no common foe
    expect(needs([atk, heal, guard], side)).toEqual({ enemy: ['e1', 'e2'], ally: ['p1', 'p2'], ok: true });
  });
  it('Confirm needs a pick only when there is a real choice', () => {
    expect(missingPick(needs([atk], side), { enemy: null, ally: null })).toBe('enemy');
    expect(missingPick(needs([atk], side), { enemy: 'e2', ally: null })).toBeNull();
    expect(missingPick(needs([atk, atk2], side), { enemy: null, ally: null })).toBeNull();   // only e2 fits both: nothing to choose
    expect(missingPick(needs([guard], side), { enemy: null, ally: null })).toBeNull();
    expect(missingPick(needs([heal], side), { enemy: null, ally: null })).toBe('ally');
  });
  it('at run time the pick is used while valid; a fainted foe falls to the next valid enemy', () => {
    expect(resolveTarget(atk, { enemy: 'e2', ally: null }, side)).toBe('e2');
    expect(resolveTarget({ ...atk, targets: ['e1'] }, { enemy: 'e2', ally: null }, side)).toBe('e1');   // e2 fainted
    expect(resolveTarget(guard, { enemy: 'e2', ally: null }, side)).toBe('auto');
    expect(resolveTarget(heal, { enemy: 'e2', ally: 'p2' }, side)).toBe('p2');
  });
});
