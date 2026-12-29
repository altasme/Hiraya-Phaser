# Tamer Center occluders v2: transparent silhouettes (FREE, 0 credits)
Replaces the rectangle cuts of T0/T1 (those included floor, so the Tamer's feet were sliced).
- `occluders/*.png`: 33 free-standing objects cut from the background with counter v3 (`bg_painted_2304x1280_v3_fixed.png` = paint_v3 background + small wedge fix). RGBA, object pixels only; floor/shadow floor removed. Each file is placed at (x,y) of the 2304x1280 background.
- `t1_occluders.json`: id, file, x, y, w, h, base_y. Rule: draw the occluder over the Tamer when the Tamer's feet y < base_y. base_y is the object's ground line (bottom of its silhouette) except: lantern pedestals a (1050), sofa_back (658), lounge_table (760), wall-hugging plants/boxes (bottom of their box), stairs rail (487).
- `contrast_*.png`: every cut over magenta, green and dark. `walk_behind_test/wb_*.png`: a Tamer frame at ~1.35x behind (left) and in front of (right) planters, table, crystal case, bench planter, stall, notice board, fountain, right plant.
- Method: hand-traced coarse polygons per object (`scripts/polys.py`), floor/shadow/rug pixels connected to the polygon edge removed, foliage kept by colour mask (`scripts/occpoly.py`, `runall.py`).
Objects: plants (left wall, back left/right, counter left/right, stairs, right upper, right wall), bookshelf UL and LL, kiosk, fountain, banner stand, stall + hanging lantern, stairs rail (right), bench planter, right lantern pedestal, notice board, lounge planters x3, sofa back/left/right, lounge table, crystal case, bottom planters x2, lantern pedestals x4.
## Weak points / NOT done
- Hand-traced: 1-3 px of floor or wall fringe remains on some cuts (pots of counter plants and right-wall plant are rectangular at the base; small wall bits near the stall left edge, lantern_pedestal_r top, fountain top corners); the wall-hugging plants have rectangular wooden boxes.
- Stairs: only the right rail and its newel posts are cut, with some stair pixels visible between the balusters; left stair rail not cut. Window planters and wall plants against the window wall, the counter, door frame/lintel are NOT cut (not walkable behind; counter needs collision).
- Lantern pedestals a (bl/br) are cut without the part hidden behind the planters (planter cut covers it); base_y chosen by eye.
- Sofa: rug inside the U is floor (not cut); the sofa is split into back/left/right pieces.
- Not tested in the game: static renders with one Tamer frame only; not browser/device tested; no collision rects created. DES/ENG to confirm base_y per object and collision.
