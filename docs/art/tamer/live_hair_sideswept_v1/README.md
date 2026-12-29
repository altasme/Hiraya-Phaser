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
