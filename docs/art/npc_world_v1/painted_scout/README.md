# Trail Scout PAINTED pilot (v2 composite cleanup, no new generations) (Director-approved: "approve painted Scout test, cap 6 credits")
Credits spent: 3 of cap 6 (3 images, first try kept; 3 unused).
Method: input = the script draft Scout (v2) on the male Tamer base, 3x on a flat background (gen_input_ref/); one GameLabStudio image per view (gen_raw/); outputs register to the input within 1 px at 3x. Composite (scripts/scout_comp.py): painted pixels used for the hat zone (frame y<57), neckerchief and satchel/map-tube areas; everything else (face, body, legs, gloves) stays the original male Tamer pixels; painted colours were linearly matched to the base first.
Cleanup v2 (free, 0 credits, QA notes): back view nape now uses the base Tamer hair over the scarf (no straight cut, stray fringe removed); hat zone is now alpha-aware and follows the painted hat (no smeared band under the brim, ragged hat-back removed); front strap and satchel use one painted region (no rectangular step); side map-tube top re-capped by hand (flat cap + outline).
Files: scout_painted_sheet.png (Tamer vs Scout front/side/back), frames/ (192x288 transparent), scout_painted_mock_live_844x390.png (+_x2): the Scout and the male Tamer at the live phone scale (zoom ~0.56, measured from the live 844x390 capture) on the live phone capture phone_scout_marker.jpg of recovery/vs1-integrated, placeholder figures inpainted out; scout_final_4x.png (enlarged check).
## Weak points / NOT done
- Standing poses only; no walk/idle/run. The painted pieces were drawn on a still; they would need a per-frame plan for animation.
- Hair below the brim is the base Tamer hair (black). Side map-tube cap and a few ear-edge pixels were fixed by hand; the ear edges in the back view are still slightly pale.
- The mock backdrop is the live phone capture from recovery/vs1-integrated; I do not know whether newer town art exists on a later branch. The '!' marker was removed by the inpaint.
- Hat is a little taller/narrower than the script draft; satchel buckle and map tube are generated pixels (not hand-checked at game scale); the map tube and neckerchief tail follow DES brief v2.
- Not tested in the game or browser; nothing wired in; the other three NPCs are not started. Needs Director approval before any use.


## Cleanup v3 (free, 0 credits, QA note on 6f3864c)
- Hair in side and back frames is now the Tamer's own hair layer (locks, brown-black outline), not a straight mask: side hair follows the sloped brim edge; back nape is a rounded curve with outline over the scarf, old flat outline row removed.
- Front: strap and scarf are taken from the painted layer only where they are strap/scarf pixels, so the tunic left of the strap is the base tunic (lighter/darker wedge removed).
- Checked on the exported frames at 8-10x nearest, plus a 2.2x contrast boost on the front tunic. Weak points: back-view hair strands are script-drawn lines; ear edges slightly pale; not tested in game.

## Cleanup v4 (free, 0 credits, QA note on a7846c0)
- Back-view hair strands removed. Back hair is now the Tamer back-hair layer itself (its painted locks and highlights), remapped by luminance to a dark ramp. Side view unchanged.
