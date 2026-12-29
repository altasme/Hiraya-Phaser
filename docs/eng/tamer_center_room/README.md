# Tamer Center room: collision redone from the painted art (ENG)

Director feedback (via QA): "a lot of things that can't be walked through even though it doesn't make sense", "must be able to access that computer-like thing", entrance visual bug, Tamer too small.

- `collision_over_art.jpg`: the NEW grid over `bg.webp` (red = solid, green = door row, blue squares = interaction points, 64 px tiles, tile numbers on the edges).
- `collision_old_over_art.jpg`: the previous DES grid over the same art, for comparison.
- Solid now: outer walls and the upper wall band, the banner door, the reception counter (rows 0-9, straight rectangle so it also fits the future straight counter), the fountain, stairs foot, shop stall, the planter bench, notice board, crystal case, bookshelves, the kiosk (terminal), lounge sofas/table/chairs/plant pedestals, the entrance planters and lantern pedestals. Rugs, open floor and the lounge rug are walkable.
- The terminal now offers "Use computer" and opens the Beastiary (Close returns to the menu, where Formation is).
- Leaving: press down on the threshold tile (17,17); the Tamer never steps onto the door row.
- Tamer drawn 1.35x in the room only (2x walk sheet at 0.675, feet anchored; the run sheet exists only at 1x so it is scaled 1.35x).
- Generated from `src/world/tcroom.ts`; client-only, server positions untouched.
