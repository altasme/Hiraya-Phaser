// QA 2026-12-27: on phones every Beast stayed at (0,0), invisible, because layoutBattle returned no slots (it also made room for empty rows). Every pairing must get real slots.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { layoutBattle } from '../../src/art/battle_layout';

const bb = JSON.parse(readFileSync(new URL('../../public/assets/beasts_approved/bbox.json', import.meta.url), 'utf8'));
const box = (i: number) => { const b = bb[`beast_ph_0${i}`].battler.alpha_bbox; return { w: b[2] - b[0], h: b[3] - b[1] }; };

describe('battle layout on phones', () => {
  for (const [W, H] of [[844, 390], [740, 340], [932, 430]] as const) {
    it(`places every 1v1 pairing at ${W}x${H}`, () => {
      const stageHeight = H - Math.round(Math.min(300, Math.max(120, H * 0.4)));
      for (let a = 1; a <= 8; a++) for (let e = 1; e <= 8; e++) {
        const p = box(a), f = box(e);
        const r = layoutBattle({ width: W, stageHeight, bounds: { player: { front: p, mid: p, back: p }, enemy: { front: f, mid: f, back: f } }, occupied: { player: ['front'], enemy: ['front'] } });
        expect(r.ok, `${a}v${e}`).toBe(true);
        expect(Object.keys(r.slots)).toHaveLength(6);
      }
    });
  }
});
