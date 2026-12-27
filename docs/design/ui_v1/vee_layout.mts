import { layoutBattle, fitBackdrop } from './wt/src/art/battle_layout.ts';
import { readFileSync } from 'node:fs';
const bb = JSON.parse(readFileSync(new URL('./wt/public/assets/beasts_approved/bbox.json', import.meta.url), 'utf8'));
const box = (i: number) => { const b = bb['beast_ph_0' + i].battler.alpha_bbox; return { w: b[2] - b[0], h: b[3] - b[1] }; };
// each row is sized by the Beast that really stands in it (the look the Director chose)
const bounds = { player: { front: box(1), mid: box(3), back: box(7) }, enemy: { front: box(2), mid: box(6), back: box(4) } };
const bd = fitBackdrop({ width: 844, stageHeight: 324, texW: 1536, texH: 1024 });
let best: any = null;
for (const S of [324, 328]) for (const top of [0, 34]) for (const gt of [bd.horizonY, undefined]) for (const pw of [96, 88, 80]) {
  const r = layoutBattle({ width: 844, stageHeight: S, bounds, plate: { w: pw, h: 28, scale: 1 }, topReserve: top, groundTop: gt });
  if (!r.ok) continue; const score = r.scale * Math.min(1, pw * r.plateScale! / 88);
  if (!best || score > best.score) best = { score, S, top, groundTop: gt ?? null, pw, ok: true, ps: r.plateScale, scale: r.scale, bd, slots: r.slots };
}
console.log(JSON.stringify(best));
