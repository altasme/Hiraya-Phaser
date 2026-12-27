// Battle formation layout (ART). Pure function, no Phaser: unit-testable at any resolution.
//
// Director requirement: a wide V on both teams (player left, enemy right). The front Beast is the apex, slightly forward (nearest the centre line);
// the mid and back Beasts are the two wings, spread behind it, one higher on screen (further away) and one lower (nearer the camera).
// Guarantees, checked by tests/unit/battle_layout.test.ts for every Beast combination at many resolutions:
//   * no overlap between any two visible sprites (real alpha bounds, not texture size),
//   * no overlap between a nameplate and any sprite or other nameplate,
//   * nothing leaves the stage rectangle, which ends where the card dock begins (the dock is never covered).
// If the stage is too small for the preferred size the whole formation shrinks (all Beasts by the same factor, so relative species sizes stay true).

export type RowName = 'front' | 'mid' | 'back';
export type SideName = 'player' | 'enemy';
export interface Rect { x: number; y: number; w: number; h: number }
/** What the layout needs to know about a Beast that may stand in a row: the VISIBLE (alpha) size of its battler art, in native pixels. */
export interface Bounds { w: number; h: number }
export interface Slot { side: SideName; row: RowName; scale: number; footX: number; footY: number; sprite: Rect; plate: Rect }
export interface LayoutInput {
  /** rows that really hold a Beast, per side. Empty rows do not need room (a 1v1 on a phone must not be laid out as 3v3). Omit = all three. */
  occupied?: Record<'player' | 'enemy', readonly RowName[]>;
  /** px kept free at the top of the stage for the round text and turn-order strip. */
  topReserve?: number;
  /** Stage = the screen above the dock. */
  width: number; stageHeight: number;
  /** Per side and row: the largest visible bounds of any Beast that can occupy that row (so a replacement always fits). */
  bounds: Record<SideName, Record<RowName, Bounds>>;
  /** Nameplate size at UI scale 1 (px), and the UI scale. */
  plate?: { w: number; h: number; scale: number };
  /** Stage y (px) of the far edge of the walkable ground in the backdrop (where grass starts). Every Beast's feet must stand below it, so none looks planted in the trees or floating over the horizon. Omit for no constraint. */
  groundTop?: number;
}
export interface LayoutResult { slots: Record<string, Slot>; scale: number; ok: boolean; plateScale?: number }
export const slotKey = (side: SideName, row: RowName): string => `${side}:${row}`;

const PERSPECTIVE: Record<RowName, number> = { mid: 0.93, front: 1.0, back: 1.07 };   // wing above = further away (smaller), wing below = nearer (larger)

/** Where the ground starts in the battle backdrops, as a fraction of the picture height (measured on battle_bg__hab_forest_v0: grass covers >50% of the row from 0.463). */
export const BACKDROP_HORIZON = 0.47;
export interface Backdrop { scale: number; x: number; y: number; horizonY: number }
/**
 * Fit the battle backdrop to the STAGE (the screen above the dock) and slide it so its horizon sits high in the stage (default 36%), which gives the formation a deep ground plane to stand on.
 * Returns the image scale, its centre, and the stage y of the horizon (feed it to layoutBattle as groundTop). The picture always covers the whole stage.
 */
export function fitBackdrop(i: { width: number; stageHeight: number; texW: number; texH: number; horizon?: number; horizonAt?: number }): Backdrop {
  const hz = i.horizon ?? BACKDROP_HORIZON, at = i.horizonAt ?? 0.36;
  const scale = Math.max(i.width / i.texW, i.stageHeight / i.texH), h = i.texH * scale;
  const top = Math.min(0, Math.max(i.stageHeight - h, at * i.stageHeight - hz * h));
  return { scale, x: i.width / 2, y: top + h / 2, horizonY: top + hz * h };
}

const inter = (a: Rect, b: Rect, gap: number): boolean => a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;

export function layoutBattle(inp: LayoutInput): LayoutResult {
  // Very small screens: if the preferred nameplate size cannot fit, retry with smaller plates (never smaller than a legible 0.45).
  const base = inp.plate?.scale ?? Math.max(0.6, Math.min(1.1, inp.stageHeight / 700));
  for (const f of [1, 0.85, 0.72, 0.62]) { const r = layoutOnce(inp, Math.max(0.45, base * f)); if (r.ok) return { ...r, plateScale: Math.max(0.45, base * f) }; }
  // The top space for the turn strip is a nicety: give it up before giving up the layout.
  if (inp.topReserve) return layoutBattle({ ...inp, topReserve: 0 });
  // Last resort: a plain grid. Beasts may crowd each other, but they are never left unplaced (invisible) on a small screen.
  return fallback(inp);
}
function fallback(inp: LayoutInput): LayoutResult {
  const W = inp.width, S = inp.stageHeight, ps = 0.45, PW = (inp.plate?.w ?? 190) * ps, PH = (inp.plate?.h ?? 62) * ps, slots: Record<string, Slot> = {};
  let tallest = 1; for (const sd of ['player', 'enemy'] as const) for (const r of ['front', 'mid', 'back'] as const) tallest = Math.max(tallest, inp.bounds[sd][r].h);
  const s = Math.min(1, (S * 0.36) / tallest), at: Record<RowName, [number, number]> = { front: [0.38, 0.8], mid: [0.2, 0.55], back: [0.11, 0.96] };
  for (const side of ['player', 'enemy'] as const) for (const row of ['front', 'mid', 'back'] as const) {
    const b = inp.bounds[side][row], w = b.w * s, h = b.h * s, fx = side === 'player' ? W * at[row][0] : W * (1 - at[row][0]), fy = S * at[row][1];
    slots[slotKey(side, row)] = { side, row, scale: s, footX: fx, footY: fy, sprite: { x: fx - w / 2, y: fy - h, w, h }, plate: { x: fx - PW / 2, y: Math.max(4, fy - h - PH - 4), w: PW, h: PH } };
  }
  return { slots, scale: s, ok: false, plateScale: ps };
}
function layoutOnce(inp: LayoutInput, ps: number): LayoutResult {
  const W = inp.width, S = inp.stageHeight;
  const PW = (inp.plate?.w ?? 190) * ps, PH = (inp.plate?.h ?? 62) * ps;
  const m = Math.max(6, Math.round(W * 0.008)), top = Math.max(6, Math.round(S * 0.012), inp.topReserve ?? 0), bottom = Math.max(10, Math.round(S * 0.02));
  const gap = Math.max(4, Math.round(S * 0.008)), centreGap = Math.max(10, W * 0.02);
  let tallest = 1; for (const sd of ['player', 'enemy'] as const) for (const r of ['front', 'mid', 'back'] as const) tallest = Math.max(tallest, inp.bounds[sd][r].h);
  const sMax = Math.min(1.2, (S * 0.5) / tallest);

  const tryScale = (s: number): Record<string, Slot> | null => {
    for (const apexFoot of [0.8, 0.77, 0.74, 0.71, 0.68]) for (const dy of [0.26, 0.23, 0.2, 0.17, 0.14, 0.11, 0.08]) {
      const res: Record<string, Slot> = {};
      const placed: Rect[] = [];   // all sprite and plate rects placed so far (both sides), to test against
      let fail = false;
      for (const side of ['player', 'enemy'] as const) {
        const sideRects: Rect[] = [];
        const mk = (row: RowName, footX: number, footY: number): Slot => {
          const b = inp.bounds[side][row], k = s * PERSPECTIVE[row], w = b.w * k, h = b.h * k;
          const sprite: Rect = { x: footX - w / 2, y: footY - h, w, h };
          const plate: Rect = { x: footX - PW / 2, y: sprite.y - PH - gap, w: PW, h: PH };
          return { side, row, scale: k, footX, footY, sprite, plate };
        };
        // Work in the PLAYER frame (x grows toward the centre line); mirror for the enemy at the end.
        const zoneInner = W / 2 - centreGap;                // apex inner edge
        const apexB = inp.bounds[side].front, apexW = apexB.w * s * PERSPECTIVE.front;
        const apex = mk('front', zoneInner - apexW / 2, S * apexFoot);
        const wingRows: RowName[] = ['mid', 'back'];
        const wings = wingRows.map((row) => {
          const y = row === 'mid' ? S * apexFoot - S * dy : S * apexFoot + S * dy * 0.55;     // upper wing climbs more than the lower one drops (the stage has less room below)
          const wb = inp.bounds[side][row], ww = wb.w * s * PERSPECTIVE[row];
          // widest spread first: outer edge at the screen margin; then pull inward only as far as needed.
          return { row, y, ww, xOuter: m + ww / 2 };
        });
        const slots: Slot[] = [apex];
        const used = (q: Slot): boolean => !inp.occupied || inp.occupied[side].includes(q.row);
        for (const wg of wings) {
          let x = wg.xOuter; let slot = mk(wg.row, x, wg.y);
          const xInnerMax = apex.sprite.x - gap - wg.ww / 2;                 // not past the apex
          const others = (): Rect[] => [...slots.filter(used).flatMap((q) => [q.sprite, q.plate])];
          const bad = (q: Slot): boolean => used(q) && others().some((o) => inter(q.sprite, o, gap) || inter(q.plate, o, gap));
          while (bad(slot) && x < xInnerMax) { x += 4; slot = mk(wg.row, x, wg.y); }
          slots.push(slot);
        }
        for (const q of slots.filter(used)) { sideRects.push(q.sprite, q.plate); }
        // ground contact: every foot point is on the ground plane, below the horizon, with a little room so the contact shadow is on grass too
        if (inp.groundTop !== undefined) for (const q of slots.filter(used)) if (q.footY < inp.groundTop + Math.max(8, S * 0.04)) fail = true;
        // clipping against the stage
        for (const q of slots.filter(used)) if (q.sprite.x < m - 0.5 || q.sprite.x + q.sprite.w > W / 2 + 0.5 || q.sprite.y + q.sprite.h > S - bottom + 0.5 || q.plate.y < top - 0.5 || q.plate.x < m - 0.5 || q.plate.x + q.plate.w > W / 2 + 0.5) fail = true;
        // internal overlaps (final check, includes plate vs sprite of every other Beast)
        const live = slots.filter(used);
        for (let i = 0; i < live.length && !fail; i++) for (let j = 0; j < live.length; j++) {
          if (i === j) continue; const a = live[i]!, b = live[j]!;
          if (inter(a.sprite, b.sprite, gap) || inter(a.plate, b.sprite, gap) || (j > i && inter(a.plate, b.plate, gap))) { fail = true; break; }
        }
        if (fail) break;
        for (const q of slots) {
          const mirror = (r: Rect): Rect => (side === 'player' ? r : { x: W - (r.x + r.w), y: r.y, w: r.w, h: r.h });
          const out: Slot = { ...q, footX: side === 'player' ? q.footX : W - q.footX, sprite: mirror(q.sprite), plate: mirror(q.plate) };
          res[slotKey(side, q.row)] = out; placed.push(out.sprite, out.plate);
        }
      }
      if (!fail) return res;
    }
    return null;
  };

  for (let s = sMax; s > 0.12; s *= 0.97) { const r = tryScale(s); if (r) return { slots: r, scale: s, ok: true }; }
  return { slots: {}, scale: 0, ok: false };
}

/** Which slot (if any) is under a point, using the visible sprite rectangle. */
export function slotAt(l: LayoutResult, x: number, y: number): string | null {
  for (const [k, s] of Object.entries(l.slots)) if (x >= s.sprite.x && x <= s.sprite.x + s.sprite.w && y >= s.sprite.y && y <= s.sprite.y + s.sprite.h) return k;
  return null;
}
