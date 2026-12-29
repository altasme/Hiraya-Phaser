# Tamer Stage 2: hair styles, RAW generations
Director typed "approve tamer creation Stage 2, cap 5 credits".
Spent: 5 credits (5 images, credits_debited 1 each, no retry). Cap 5 reached: NO retry credit left; any retry needs a new typed approval.
Styles (list confirmed by DES as PROPOSED): 1 male short crop, 2 male messy side-swept, 3 female ponytail, 4 female bob, 5 unisex long loose (DES: must be selectable for both bodies).
Method: Stage 1 heads (`free_fix_v3/fixed_{male,female}_v6.png`, on flat magenta) as reference + one prompt per style (`generate_prompt_template.sh`); 1536x1024 untouched. Styles 1-2 on the male heads, 3-5 on the female heads (5 will need placing on the male heads too).

## Checked (by eye, `contact_sheet.png`)
All five read clearly in front, side and back and share the painted style; neutral brown-grey base.

## Weak / NOT done
- NOT cut out, NOT placed on the template, no gates run, no tint test, not in the game. This is the raw art only.
- Backgrounds of 3, 4, 5 are glow halos, not flat magenta (need keying like Stage 1).
- Heads were re-drawn by the model: style 5 narrowed the female face to a pointed chin in the front view; 3-5 may not match the Stage 1 head outline exactly. Hair must be isolated and re-fitted onto the accepted heads by hand placement.
- Style 4 fringe covers the whole forehead to the nose line. Style 3 ponytail is much longer than the approved female look and is a NEW design, not the approved one.
- Long/ponytail readability at tile size in the 4 walk directions is untested.
- Back-ear join cleanup carried over from Stage 1 is not done yet.

---
# Update: keyed and fitted (free work, 0 credits)
QA directives: (1) trim the bob fringe to the brow line, (2) prepare the Director's approved female ponytail as an option and show both. Done as below.
Files: `layers/*.png` (hair only, RGBA, 1536x1024, same 3-view layout as the v6 heads, thirds 0-512 front / 512-1024 side / 1024-1536 back), `layers/head_*_v6.png` (accepted heads), `fit_preview_v1.png` (hair on v6 heads), `tile_size_check.png` (about 0.16 scale then 3x nearest, tile-size readability by eye).
Method: hair keyed from the raw sheets by colour (skin and background removed), holes filled, magenta fringe removed. Hair was generated on top of the same head positions, so it overlays the v6 heads without any shift (checked by eye; no pixel metric run).
- 01 male short crop, 02 male messy side-swept: fit the male v6 head, read at tile size.
- 03 female ponytail (NEW design, generated) and 03b the Director's APPROVED ponytail (cut from `stage1_bald_heads/ref_female_head.png`; `_grey` recoloured to neutral grey for tinting, `_colour_ref` original red-brown for comparison). Show both.
- 04 bob: fringe trimmed to the brow line with a scalloped, outlined cut edge (front and side). 
- 05 unisex long loose: fits the female v6 head. On the male head the face opening is wrong (pointed chin shape from the female sheet), so NOT ready for male; see below.
## Weak / NOT done
- NOT placed on the 96x144 tamer template, no walk-frame composites, no image/placement/facing/eye/colour gates, no `?creator=test` game check, nothing wired.
- 05 on male does not work as is (pointed face opening). Needs either a regeneration on the male head (new typed approval, 1-2 credits) or a hand redraw.
- 03b approved ponytail: grey recolour is darker/flatter than the other styles; side-view ear was recoloured with the hair and shows pale (fix by restoring the skin ear); a few frayed edge pixels. The cut line between hair and the v6 head was made by colour, so a faint outline may be missing at the nape in back view.
- 04 trim edge is a procedural scallop, not painted; small stray fragments near the front ears.
- 03 new ponytail extends above the head box; tile cropping not checked.
- Tint test (recolour to the 6 hair colours) not run.

---
# Update 2 (QA fit review of b33db15, free work, 0 credits)
Preview now `fit_preview_v2.png` (rows: 01, 02, 03 new ponytail, 03b approved colour, 03b approved grey, 04 bob, 05 on female, 05 on male). Scripts in `scripts/`.
- (a) 03b approved ponytail: side and back re-fitted over the v6 dome (side scale 0.94 / up 42 px, back 0.94 / up 18 px, grid-searched for dome coverage >= 98.5 %), skull behind the ear filled with hair tone, ear/skin pixels removed from the hair layer, magenta fringe removed. Approved red-brown kept in `_colour_ref`; `_grey` is the tintable version. Front unchanged.
- (b) 04 bob: fringe re-cut as a smooth, slightly arched line at the brow with an outline taken from the hair's own edge colour (no scallops), sloped side cut, stray bits near ears removed. The v6 front ears are now visible (hair no longer covers them).
- (c) 03 new ponytail side: root notch filled (inpaint); a thin slot remains at the very top of the root.
- (d) 05: gaps behind the ears filled in the front view; new `hair_05_unisex_long_loose_male_fit.png` for the male head (front opening re-cut to an arched hairline over the male face, side scaled 1.07).
## Still weak / NOT done
- All by eye; no pixel gates, no 96x144 placement, no walk-frame check, no tint test, no game check.
- 03b back view: a small frayed lock below the right ear remains; grey is flatter than the other styles.
- 05: ear-gap fills are inpainted and look slightly messy at 4x; male front still has small skin patches at the temples and the opening is a hand cut, not painted.
- 04 and 05 outlines on cut edges are a flat colour, not painted line work.

---
# Update 3 (QA review of fit_preview_v2, free work, 0 credits)
Preview now `fit_preview_v3.png`. Scripts: `scripts/fix7.py` (nape + ear continuation), `scripts/pony2.py`.
- 03b approved ponytail BACK (colour_ref and grey): the tied-up hair now continues from the dome down to the nape with a soft wavy edge and outline (hair tone sampled from the dome, vertical streak texture); the frayed lock under the right ear was removed.
- 05 (female and male fit): ear patches replaced. Hair now continues straight down behind each ear from the curtain to the ear top (column continuation of the hair's own colours), so no skin slivers; the earlier inpaint was removed.
## Still weak
- Nape fill is a procedural continuation, not painted strands; a faint arc of the dome outline stays visible across it. 
- 05 ear continuation ends in a hard horizontal edge at the ear top; the male front opening is still a hand cut.
- Still by eye only: no pixel gates, no template placement, no tint test, no game check.

---
# Update 4: template placement, gates, tint test (free, 0 credits). Styles 01, 02, 03 (new), 03b (approved), 04.
Output: `template_placement/` (`male_placement_x2_idle.png`, `female_placement_x2_idle.png` = idle frame, 4 directions, row 1 old approved sheet, then each style; per-frame PNGs `*_idle_x2.png` 192x288; `placement_gates.json`; `tint_test_x2crops.png` + `tint_test.json`). Scripts `scripts/place.py`, `run_place.py`, `tint.py`.
Method: body = ENG x2 sheet idle frame (male, female_skirt) with the old head cut off above the chin row; new bald v6 head and hair placed with one scale and one anchor per direction (chin row and head centre from the old head: male 72/72/81/81, female 75/76/83/83; left row = mirrored right).
## Gate results (numbers in `placement_gates.json`)
- Placement: bald head chin row diff 0 px in all 8 (gender x direction); centre within 0.5 px. PASS.
- HEADROOM (finding): at the scale where the bald head is as tall as the old head (0.26) hair overflows the frame top: 02 by 4.4 px, 03 new ponytail by 23 px, 03b approved by 2.4 px (x2 px). Max scale for hair top >= row 2: 01 0.259, 04 0.259, 03b 0.245, 02 0.238, 03 new 0.19, 05 0.28. I used ONE scale 0.238 so 01, 02, 03b, 04 all fit: the heads are therefore about 8 percent smaller than the old approved head (head height 57 vs 62 x2 px, ear to ear 58 vs 64). That is a proportion change for QA/Director to accept or change (alternative: more headroom in the frame, which is an ENG sheet change). 03 new ponytail still clips its top in the front view (FAIL at this scale); its back-view ponytail hangs 15 px below the chin over the shoulders.
- Frame clipping at the sides: none. Hair below chin: 0 for 01, 02, 03b, 04 (03 new only: 15 px in back view, 4 px in side).
- Tint test: hair layers converted to a neutral grey layer (gain 1.5) and tinted with the 6 hair palette colours; mean colour of the hair pixels matches the target within 2.2 percent for every style, direction and colour; alpha unchanged. Visual: `tint_test_x2crops.png` (6 colours x 4 styles x front/back/side). Looks right; highlights are lighter on pale colours; the thin outline becomes a darker shade of the colour.
## NOT done
- Idle frame only. Not the 16-column walk sheet (heads do not bob in the old sheet, so one placement per direction should repeat across the frames, but I did not build or check it). 
- Not 96x144 (checked at x2 192x288; x1 is a 2x downsample, not rendered).
- No facing/eye/colour project gates, no `?creator=test` game check, no ENG wiring, eyes are absent (Stage 4).
- 05 long loose not placed (outside QA's pass list).
- The approved ponytail 03b nape and 05 ear ends are the two QA fails pending the Director decision.

---
# Update 5: REPAINT (Director typed "approve tamer hair repaint: 03b back and 05, cap 4 credits")
Spent: 2 credits (job A 03b, job B 05), cap 4, 2 unused, no retry. Ledger `repaint_raw/ledger.json`; raw outputs, reference images, prompt script and keying script in `repaint_raw/`.
- Job A: reference = my 03b fit on the v6 female heads (flat magenta); one sentence: repaint ONLY the back view so the hair covers the whole back of the head down to the nape. Back third keyed and pasted into `hair_03b_*_colour_ref.png` and `_grey.png` (front and side unchanged; the procedural versions are kept as `*_v3_proc_back.png`).
- Job B: reference = bald v6 MALE heads (to avoid the pointed face of the first 05); long loose centre-parted hair behind both ears, round face kept. Keyed by difference to the reference + colour; ONE layer now used for both genders: `layers/hair_05_unisex_long_loose.png` (the procedural ones are kept as `*_v3_proc*`).
- Re-ran placement and tint: `template_placement/` now includes 05 on both genders. Preview `fit_preview_repaint.png`.
## Results (by eye + numbers)
- 03b back: covers the dome and nape, ponytail falls down the middle. No procedural nape block. 
- 05: ears visible, hair tucked behind them, round face, no hard cut ends above the ears; no clipping in the frame; hair hangs 4-8 px (x2) below the chin row so it touches the collar line; headroom OK.
- Tint test on all five styles: mean hair colour within 4.6 percent of target (05 is the largest, pale colours).
## Weak / NOT done
- Idle frame only, x2 only, no walk sheet, no project gates, no game check, nothing wired. Head scale 0.238 decision still open.
- 05 on the female head: the raw was painted on the male head, so the hair ends about 14 px (v6) below her chin and the ear hole sits where the male ear is (looks right by eye, not measured).
- 03b: the raw back painter kept the front/side from my procedural fit, so the front/side are still the earlier fix, not repainted; the side view still has a thin ear/jaw seam.
- Keyed edges: small dark fringe pixels possible at 4x; the ear outline ring is doubled in 05 side view.

---
# Update 6: ONE-PIECE method (QA: Director rejected fit_preview_repaint; keep each painting's hair together with its OWN head/ears)
Free, 0 credits. Folder `onepiece/`, scripts `scripts/onepiece.py buildone.py magkey.py`. Each painting is cut once (head + hair as one RGBA, no pasting on another head); skin mask cut from the same image (`*_skin_mask.png`) for skin tint; hair = rest. Placed with the same x2 transform; 4x checks: `*_3views.png` (raw views) and `*_template_4x.png` (on ENG idle frames). Gates: `onepiece_gates.json`; `onepiece_template_4x_overview.png`.
## Which styles the method works for (checked at 4x, all 3 views)
- 01 male short crop: WORKS (ears, outline, no gaps).
- 02 male messy side-swept: WORKS with a magenta-background key (the dark-outline fill fails on its open side outline); front hair top touches the frame top (clipped_top flag, headroom 0 px at scale 0.238).
- 05 long loose (painted on the male head): WORKS, ears clean, no doubled ear, no gap, on male and on the female body (the head is the male v6 head painting; gender-neutral face).
- 04 bob: the painting is HAIR ONLY (face hole), so one-piece does not apply; it needs the v6 head underneath (earlier layer path, passed in QA earlier). Not changed.
- 03b approved ponytail: the front/side of my repaint raw (`rout_A`) carry my earlier procedural fit (square fringe notches, jaw/ear damage), so only its BACK is clean; the approved Stage 1 painting has a painted face (eyes) so it cannot be used as a bald head. NOT fixable free. 
- 05 first generation on the female head (`out5`): FAILS (front ears/hole), kept only as a record.
## Not done
Idle frame only, x2 only, no walk sheet, no project gates, no game check. 03b needs a repaint of front+side on bald v6 heads (1 retry inside the typed cap, 2 credits unused) or a decision to drop it. Colour tint of one-piece layers (skin mask vs hair) not yet re-run.

---
# Update 7: collar fix (QA: head floated above body, gap between chin and collar)
Free. Head/hair now placed so the chin row sits on the first collar/body row of the ENG idle frame (+1 px overlap; back view +3 px more because the back collar notch is lower). Offsets x2 px: male down/up/left/right 5/8/5/3, female 5/5/2/2. Applied to both paths: `onepiece/*` (rebuilt, `onepiece_template_4x_overview.png` shows back views) and `template_placement/*` (re-run, old v6-head+hair layers, incl. 04 on the v6 head).
## Still open
- 04 bob orange specks on the inner fringe edge NOT fixed (layer unchanged); 05 on female body uses the male head painting; approved female v6 head with 05 needs a hair-only painting (not available).
- Back view short hair (01) still shows a ~2 px skin notch between collar tips (body neck art).
- Idle x2 only, no walk sheet/gates/game check.

---
# Update 8: collar match to the in-game head (QA: side views only touched the collar at one point)
Free. Old head (row 1) has the collar rise behind the jaw and the jaw sits on/against it. Fix: (a) the collar pixels above the chin row (rows CH-10..CH, cream + 1 px outline) are kept from the old frame instead of being cut with the old head; (b) side views drop +1 px more than the front; (c) collar cream pixels are drawn back over skin-coloured pixels of the new head (down/left/right). `collar_compare_female_oldrow_vs_03b_vs_05_x2.png` = rows: old in-game head, 03b, 05, 2x of the x2 frame. Both paths re-rendered (template_placement, onepiece).
Not done: 04 specks, checked mainly female; male side compared less closely; front V collar slightly clipped next to long hair (05 front); idle x2 only.

---
# Update 9: white marks removed, 04 specks removed (QA on 4702893)
Cause: the collar keep picked up the old head's eye-white pixels (cream, rows above the chin). Fix: keep only cream components that continue below the chin row (the real collar), rows CH-10..CH, plus 1 px outline. GATE (`template_placement/collar_diff_gate.json`, printed by run_place.py): per frame, diff against the same frame WITHOUT the collar redraw: pixels changed above row CH-10 = 0 in all 2x(4 or 3 styles)x4 frames (total changed pixels 1308, all at the collar). 04: bright orange pixels (1500 px, 32 blobs) in `layers/hair_04_female_bob_trimmed.png` inpainted from the neighbouring hair, alpha unchanged (previous layer kept as `*_before_despeckle.png`). Check images: `collar_check_male_heads.png`, `collar_check_female_heads.png`.
Not done: 05 front still shows small collar bits beside long hair; 04 still hair-only on the v6 head; idle x2 only; one-piece template renders re-run with the same collar keep but only the placement path has the numeric gate.

---
# Update 10: head ON TOP of the unchanged collar (QA on 3d2d662)
- No more collar redraw over the new head. Body frame = ENG idle frame with the old head cut, but the real collar (cream components that continue below the chin row, rows CH-10..CH, + outline) is kept; the new head/hair is drawn ON TOP and moved down until the jaw covers the stub: chin row offset (x2 px) down 5, up 6, left/right 7 (chosen from a 5-step visual sweep, `scripts/` nv sweep not committed).
- Side views: the neck-stub skin and the black specks in the band behind the jaw (rows CH-10..CH+3) are recoloured with the new head's skin colour, so no pink sliver / specks / background notch behind the jaw (`zoom10x_01_left_collar.png`).
- Obsolete female 05 path REMOVED: `template_placement/female_hair_05_*` deleted, 05 no longer in the female placement list, `onepiece/05f_*` (first-gen female head, doubled ear) deleted. 05 on the female body now exists only as the one-piece `05_long_loose_on_male_head_FEMALE_BODY` (male head painting).
- Diff gate re-run: 0 pixels changed above row CH-10 (535 changed px, all collar/stub).
Weak / not verified: zoomed at 10x only on 01 left; others at 4x thumbnails (male 01/02/05, female 03b/04/05 one-piece); a tiny jagged skin pixel cluster at the far end of the male side collar tip; 05 chin gap under the chin (front/right) not zoom-measured after the move; idle x2 only; no walk sheet/gates/game check.

---
# Update 11: neck stub ERASED, 05 front moved down (QA on d345033)
Side views: the neck-stub pixels behind the jaw (rows CH-10..CH+3) are erased to transparent instead of recoloured (Director: neck removed); no skin shelf. 05 one-piece front moved down 2 px (x2) so the hair/chin touches the V collar, no background gap (`zoom8x_after_stub_erase_01L_02R_05front.png`: 01 left, 02 right, 05 front at 8x). Gate: 0 pixels changed above row CH-10 (389 changed px at collar/stub).
Weak: a few stray dark pixels remain behind the jaw next to the ear in 01 left at 8x; 8x zoom only on those three crops; other views at 4x; idle x2 only.

---
# Update 12: dots removed, notch closed, 04 on head+body (QA on c21881e)
Side views: isolated dark pixels (rows CH-14..CH+10, V<0.3, <=1 dark neighbour) replaced by the median of their neighbours; the background notch between the lowest head/hair pixel and the collar top (gap <=7 px per column) is filled by extending the head's interior colour down (outline pixels are not copied). 7x check `zoom7x_notch_01LR_02LR.png`. Gate: 10 pixels changed above row CH-10 (the removed dots), 491 changed total.
04 bob on the v6 head and the ENG body, all 4 directions: `check_04_on_head_body.png` (placement path).
Weak: a few single orange/dark pixels remain at the outer ends of the collar and short thin ticks behind the jaw; 04 is hair-only: in the side views its face cut reads as a hard vertical edge/wedge in front of the hair (painting designed with a front face hole); 04 front passes, back passes; idle x2 only; no game check.

---
# Update 13: notch fill REVERTED (QA on 49f7169)
The side-view notch fill made vertical stripes behind the jaw; reverted to the c21881e state (plain small notch between jaw/hair and collar top remains) and kept the dot removal. 7x check overwritten: `zoom7x_notch_01LR_02LR.png`. 04 side face wedge still open. Patching stopped; waiting for the Director's decision on styles.

---
# Update 14: v6-HEAD PLACEMENTS DISCARDED (Director via QA)
The on-body placements in `template_placement/`, `onepiece/*_template_4x.png`, `fit_preview*` and `collar_*` were built on the v6 bald heads. The Director's basis was always the live neckless male Tamer. These placements are DISCARDED and must not be shipped or integrated. Kept in the repo only as a record of the attempts.
New BASIS: `origin/recovery/vs1-integrated` 6695ec2, `public/assets/world/placeholder/tamer_layers/male_*_x2.png` composed with `male_manifest_x2.json` (rest + additive skin/eyes/hair/... layers, 192x288 frames, 16x4 sheet). Rules: head size, face, eyes, chin line, head position, collar and body exactly as live; only hair changes; pixel diff from the chin down = 0. Hair outline/shape is in `male_rest`, hair colour in the additive hair layer, so a new style needs rest + hair + skin edits inside the hair area.
Live head facts (x2, idle frame): hair layer rows 9..75 (down), 13..75 (up), 21..84 (left), 21..84 (right); rest alpha starts at row 8.
