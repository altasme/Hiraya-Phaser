import { layoutBattle, fitBackdrop } from './wt/src/art/battle_layout.ts';
import { readFileSync } from 'node:fs';
const bb = JSON.parse(readFileSync(new URL('./wt/public/assets/beasts_approved/bbox.json', import.meta.url), 'utf8'));
const box = (i: number) => { const b = bb['beast_ph_0' + i].battler.alpha_bbox; return { w: b[2] - b[0], h: b[3] - b[1] }; };
// exactly as BattleScene does it: every row uses the largest Beast of its team
const team = (ids: number[]) => { const m = { w: Math.max(...ids.map(i => box(i).w)), h: Math.max(...ids.map(i => box(i).h)) }; return { front: m, mid: m, back: m }; };
const bounds = { player: team([1, 3, 7]), enemy: team([2, 6, 4]) };
const bd = fitBackdrop({ width: 844, stageHeight: 324, texW: 1536, texH: 1024 });
let best: any = null;
for (const S of [324, 328]) for (const top of [0, 34]) for (const gt of [bd.horizonY, undefined]) for (const pw of [96, 88, 80]) {
  const r = layoutBattle({ width: 844, stageHeight: S, bounds, plate: { w: pw, h: 28, scale: 1 }, topReserve: top, groundTop: gt });
  if (!r.ok) continue; const sl: any = r.slots; const depth = Math.min(sl['player:front'].footY - sl['player:mid'].footY, sl['enemy:front'].footY - sl['enemy:mid'].footY) / S; const score = depth * 10 + r.scale * Math.min(1, pw * r.plateScale! / 88);
  if (!best || score > best.score) best = { score, S, top, groundTop: gt ?? null, pw, ok: true, ps: r.plateScale, scale: r.scale, bd, slots: r.slots };
}
console.log(JSON.stringify(best));
