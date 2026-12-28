# Tamer Center interior T1: painted background (Director typed "Approve T1 only"; cap 8, expected 4). Spent: 4 credits (4 images, credits_debited 1 each), no retry.
Method: 4 overlapping sections of the concept (900x600 crops: tl, tr, bl, br) sent as references with a prompt to repaint the same layout and remove every person. Provider returned 1536x1024 sections (`sections/gen_*.png`, untouched outputs). Scaled to the 1.378 game scale, aligned by template matching on the overlaps (scale 1.00, offsets within 0-10 px, match scores 0.92-0.96), feather-blended, cropped to 2304x1280.
## Files
- `bg_painted_2304x1280.png`: clean background, 36x20 tiles x 64 px, origin top-left, no characters (receptionist alcove, sofa, shop stool are empty). Replaces `t0_blockout/bg_blockout_2304x1280.png` (same grid, same coordinates).
- `occluders/*.png` + `t1_layout.json`: same rects/ids/base_y as T0, re-cut from the painted BG (rect cuts, PROPOSED +-1 tile).
- `t1_test_tamer_walk_behind.png` / `t1_test_walk_behind_crop.png`: static render with our Tamer at game scale (front of the room, and beside plants/lanterns with occluders drawn over).
## Checked
Visual check of all 4 sections, the full stitch and a seam crop: faithful to the concept, no people, no visible seams, sign reads TAMER CENTER, no doubled objects. Exit doors, rug, counter, fountain, shop, board, crystal case, lounge land on the DES v2 positions by eye (+-1 tile).
## NOT done / weak
- Not tested in the game; static renders only. Not checked pixel-exact against DES interior_v2.json (by eye only): paint is generative, objects can be 0.5-1 tile off the concept; collision must follow this art.
- Occluder rects are rect cuts (same pixels as the BG), proposed, +-1 tile.
- Painted style differs slightly from the concept in fine detail (e.g. different bookshelf contents, crystal glow); it is the new reference for the room.
- No NPC sprites (T2 not approved). Seated figures' spots are empty.
- Nothing wired in Phaser. Tile-grid overlay for DES not yet made (can do free).
