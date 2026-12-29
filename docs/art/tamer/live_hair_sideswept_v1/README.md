# Live Tamer: side-swept hair, first look (idle frames only)
BASIS: `origin/recovery/vs1-integrated` 6695ec2, `public/assets/world/placeholder/tamer_layers/male_*_x2.png` + `male_manifest_x2.json` (composed with `tools/art/tamer_layers_compose.py:compose_eng`). Nothing from the v6 heads is used.
Credits: 1 spent of cap 2 (Director typed "approve tamer hair on live Tamer: side-swept, cap 2 credits"), no retry. Ledger `raw/ledger.json`. Reference = the live head views ONLY (`raw/reference_live_heads.png`, composed live frames rendered at 4.2x on magenta); raw result `raw/sideswept_raw.png`.
## Method (free post-processing, `scripts/lv2.py`, `lv3.py`)
Model output registered to the reference (shift under 0.25 frame px, ignored), downsampled to frame scale (96x96 head crop of the 192x288 frame). Pixels that equal the live frame outside the old hair zone are kept untouched. Inside the hair zone (old hair layer + the old outline ring in rest): new hair mass -> additive grey hair layer (same grey convention/gain as live), hair outline and thin interior dark details -> rest layer, exposed forehead -> skin layer inpainted from live skin, background -> alpha 0. Eyes layer and a 2 px zone around the eyes are never touched. Rows below the chin row (72 down/up, 81 sides) are never touched. Left = exact mirror of right (live left == flip(live right), verified 0 px diff).
## Files
`layers/male_rest_x2.png`, `male_hair_ph_01_x2.png`, `male_skin_ph_01_x2.png` = drop-in replacements for the live files (other layers and manifest unchanged). EDITED ONLY IN THE IDLE COLUMNS 0-5. `before_after_idle.png` (live vs new, down/up/left/right, 3x, composed with default tints), `pixel_diff_report.json`.
## Pixel diff (composed live vs new, default tints, all 16 columns x 4 rows)
- Below the chin row: 0 changed pixels in every frame (down/up/left/right, all 16 columns). Outside the head box (cols 48..144, rows<96): 0.
- Walk/start/stop columns 6-15: 0 changed (UNCHANGED = still the old hair).
- Changed pixels in idle col 0 (all inside hair zone): down 2515, up 3361, left 2870, right 2870.
- New hair top row (x2): down 11 (live 8), up 10 (live 10), sides 19 (live 19): never taller than live.
## NOT done / weak
- IDLE FRAMES ONLY. Walk (6-13), stop (14), start (15) still show the old hair; the live head differs per walk frame (hair sways, head bobs), so they need per-frame transforms: not done.
- Idle cols 1,2 of left/right differ from col 0 by 27 px in live (tiny head motion); they received the col-0 hair, face pixels there stay live.
- Not loaded in the game, no human or device test, not Director-reviewed. Looked at 3-4x on the composed frames only.
- Side/front hair outline edge is slightly softer than the live hand-pixelled outline; a thin dark wedge at the right temple in the side view (fringe edge).
- Only male; female not done; other styles not started.

## Update 2 (QA on 31811fc: black temple wedge, jagged black dots, light specks)
Changes (free, 0 credits): (a) outline is now rebuilt as a smooth 1 px ring in the live outline colour (35,16,12; edges touching the face use a softer 66,36,26) instead of taking the model's anti-aliased dark pixels; (b) light highlights inside the fringe are hair, not skin (hair threshold raised, holes inside the silhouette filled); (c) the darkest hair mass is floored to the live hair's darkest grey (62), so the temple shadow is dark brown not black. Compare `compare_live_vs_new_5x.png` (live | new, 5x) and `before_after_idle.png` (3x). Pixel diff re-run: below chin 0, outside head box 0, walk columns 0, new top rows 11/10/19 (live 8/10/19).
Remaining: a very small dark notch (a few px) at the temple end of the fringe in both side views; hair outline still slightly softer than the live hand-pixelled one; still idle columns only.

## Update 3 (QA on cff0c8d: pure-black pixels)
Cause: pixels with alpha>0 where rest=0, hair grey=0, skin=0 composed to pure black. Fix: every composed pixel with max RGB<12 and alpha>128 that was not black in live is set in rest to the outline colour (35,16,12). Gate (max RGB<12, alpha>128, head rows, idle col 0), live vs new: down 7/7, up 1/0, left 4/4, right 4/4 (before fix new was 20/21/46/46). Below-chin diff still 0.

## Update 4 (QA on 5eccd1b: faint smile, stair-stepped outline, side smudge)
(1) Smile: cause = the live hair layer also holds the mouth pixels, so they counted as old hair and were repainted. Fix: skin-layer pixels below the eye rows (front/sides) are face and never touched; mouth region diff vs live now 1 px (was ~8). (2) Outline: hair mask smoothed (gaussian 1.0, threshold 0.5) before the 1 px outline ring is built; still pixel-stepped, softer than before but not equal to live's hand edge. (3) Side smudge: face pixels at/below the brow line (eyes top - 4) are never touched; the smudge is much reduced, a few dark specks remain at the fringe/brow edge. Gates unchanged: pure-black px 7/0/4/4 (live 7/1/4/4), below chin diff 0.

## Update 5: all columns (idle, walk, stop, start) + run sheet; light specks, softer edge
Director typed "Keep this style"; QA ordered free work. Layers: `walk_x2_all_columns/` (drop-in for `tamer_layers/male_*_x2`, all 16 cols x 4 rows) and `run_x1_all_columns/` (drop-in for `tamer_layers_run/male_*`, 96x144 frames). Hair/skin/rest edited; eyes/top/pants/shoes/manifest unchanged.
Method (`scripts/prop.py`): per frame, the head's translation vs col 0 is measured from the skin+eyes layers (`shifts.py`: integer search +-10 px; walk/run bob is dy 0..+4, run sides dx +-4). The col-0 new head patch (rest/hair/skin + silhouette) is shifted by that amount and written over the old-hair zone of that frame; zone = old hair layer + its outline ring + low-alpha stray pixels; face (skin layer below eye rows), eyes +2 px and the brow line are never touched; rows below the chin row (72 front/back, 81 sides at x2; half at x1) are never touched. Run sheet uses the x2 patch downscaled 2x (area).
Also: front-fringe light specks recoloured to hair; a 1 px semi-transparent (alpha 70) outer edge pixel added for a softer silhouette; faint old-hair alpha wisps removed.
GATES (all 16 cols x 4 rows, composed live vs new): below-chin diff 0 (walk x2: 0, run x1: 0); changes outside the head box above the chin: 0; frames where pure-black px (max RGB<12, alpha>128) exceed live: none; old hair showing: none seen (no old-hair pixel kept in the zone).
Visual: `walk_live_vs_new.gif`, `run_live_vs_new.gif` (front, right, back, left; live | new pairs), `walk_look.png`, `run_look.png`.
NOT DONE / weak: hair is rigid (shifts with the head; the live hair sways per frame, new hair does not); occasional single light dots near the fringe/brow edge on some run frames; tiny dark stub at the nape on some right-walk frames; x1 non-run walk sheet (`tamer_layers/male_*.png`, 96x144) not produced; not loaded in the game, not browser/device-tested; GIFs were looked at, not stepped frame by frame at 8x for all 256 frames.

## Update 6 (QA on 368530f: ghost outline of the old hair, front specks)
Cause: the old outline lived in male_rest as isolated/faint opaque pixels outside the new silhouette; my gate only checked the hair layer. Fix (`scripts/ghost.py`): every connected component (8-conn, alpha>=1) of the rest alpha that lies entirely at/above the chin row is removed (164 px in walk x2, 20 px in run x1; applied to all columns, idle included). Gate now: components above the chin row detached from the body = 0 in all 64 walk x2 frames (run x1 likewise). Front-fringe light specks: `scripts/speck.py` recolours isolated light pixels surrounded by dark hair (154 px walk, 132 px run). Other gates unchanged: below-chin diff 0, outside-head-box 0, pure-black <= live.
Weak: rigid hair; walk/run GIFs and strips viewed, not every frame at 8x.
