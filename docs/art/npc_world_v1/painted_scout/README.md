# Trail Scout PAINTED pilot (Director-approved: "approve painted Scout test, cap 6 credits")
Credits spent: 3 of cap 6 (3 images, first try kept; 3 unused).
Method: input = the script draft Scout (v2) on the male Tamer base, 3x on a flat background (gen_input_ref/); one GameLabStudio image per view (gen_raw/); outputs register to the input within 1 px at 3x. Composite (scripts/scout_comp.py): painted pixels used for the hat zone (frame y<57), neckerchief and satchel/map-tube areas; everything else (face, body, legs, gloves) stays the original male Tamer pixels; painted colours were linearly matched to the base first.
Files: scout_painted_sheet.png (Tamer vs Scout front/side/back), frames/ (192x288 transparent), scout_painted_mock_phone(.png/_x2.png), scout_final_4x.png and scout_head8x.png (enlarged checks).
## Weak points / NOT done
- Standing poses only; no walk/idle/run. The painted pieces were drawn on a still; they would need a per-frame plan for animation.
- Hair below the brim is the base Tamer hair (black); a soft seam at frame y~57 under the brim (side view smudge, small ear fringes in back view).
- Hat is a little taller/narrower than the script draft; satchel buckle and map tube are generated pixels (not hand-checked at game scale); the map tube and neckerchief tail follow DES brief v2.
- Not tested in the game or browser; nothing wired in; the other three NPCs are not started. Needs Director approval before any use.
