# Tamer Center room: collision redone from the painted art (ENG)

Director feedback (via QA): "a lot of things that can't be walked through even though it doesn't make sense", "must be able to access that computer-like thing", entrance visual bug, Tamer too small.

- `collision_over_art.jpg`: the NEW grid over the approved straight-counter background (ART 7a0d2e9 paint_v3), `bg.webp` (red = solid, green = door row, blue squares = interaction points, 64 px tiles, tile numbers on the edges).
- `collision_old_over_art.jpg`: the previous DES grid over the same art, for comparison.
- Solid now: outer walls and the upper wall band, the banner door, the reception counter (rows 0-9, straight rectangle so it also fits the future straight counter), the fountain, stairs foot, shop stall, the planter bench, notice board, crystal case, bookshelves, the kiosk (terminal), lounge sofas/table/chairs/plant pedestals, the entrance planters and lantern pedestals. Rugs, open floor and the lounge rug are walkable.
- The terminal now offers "Use computer" and opens the Beastiary (Close returns to the menu, where Formation is).
- Leaving: press down on the threshold tile (17,17); the Tamer never steps onto the door row.
- Tamer drawn 1.35x in the room only (2x walk sheet at 0.675, feet anchored; the run sheet exists only at 1x so it is scaled 1.35x).
- Generated from `src/world/tcroom.ts`; client-only, server positions untouched.

## Update (QA + Director approval)
- Background replaced by ART's straight-counter version (art/tamer-center-counter-rect-v3 7a0d2e9, `paint_v3/bg_painted_2304x1280_counter_rect_v3.png`), converted PNG to WebP q92 (the previous bg.webp was lossy WebP too). Only pixels in x862-1446, y466-641 differ from the previous art; no occluder touches that box (checked all 11), so none were re-cut.
- QA's two openings: row 8 x10-12 (floor in front of the banner door) and row 9 x6-7 (rug above the sofa back) are walkable.

## v4 (QA/Director: "walk behind objects", feet cut off, Tamer drawn over the bench)
- Collision = each object's base footprint only (`TC_BLOCKED`); the upper parts are walkable behind. Wall-mounted objects (bookcase at the wall, counter, fountain, shop) stay solid because there is no floor behind them.
- Occluders are ART's 33 transparent silhouettes (art/tamer-center-occluders-v2 @bd4eb4a, `t1_occluders.json` base_y) with ART's wedge-fixed background; none is a floor rectangle. (ENG's own first cut-outs were replaced by these.) Each is drawn at depth `base + 0.5`, the Tamer at its row centre: behind = row above the footprint, in front = row below.
- The door lintel occluder was removed (it covered the exit row and the Tamer's feet).
- Evidence: `behind_and_in_front_of_every_object.jpg` (real browser, 22 positions), `occluder_silhouettes_on_magenta.jpg`, `collision_v4_footprints_over_art.jpg`; regenerate with `node e2e/tc_occlusion_shots.mjs --out <dir>`.
