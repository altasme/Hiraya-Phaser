# Painted male hairstyle test: top-knot (Director typed: "approve one male hairstyle test, cap 6 credits")
Credits spent: 3 of 6 (one image per view, no retries). 3 unused. v2 composite is FREE from the same raw images (0 new credits).
Method v2 (after QA fail on 0f8ec2f): the painted outputs register to the live head within 0.5 px (eye centroids), so the painted head is taken whole: hair, ears, head edge, fringe and brows from the painted image; the live face interior (front: x74-118,y>=50; side: x<=89,y>=50) and everything below the collar line stay live. Knot lowered/flattened (rows above the crown squashed, head not shrunk) so it sits inside the frame (top y>=3). Back: hair stretched down to the collar so no neck shows, wedge pixels filled with hair; ears attached. Side: nape hair stretched/rounded down to the collar, neck filled behind the ear, no background through the gap. Hair recoloured to the live hair tone by a luminance ramp.
Checked at 8-9x per view; enclosed see-through pixels in the head zone: none (1-pixel isolated alpha regions elsewhere are between limbs).
Files: male_topknot_test_sheet.png, frames/ (192x288 x2 idle frames), gen_raw/, gen_ref/, scripts/ (tk2.py extended frame + bun squash, tk3.py composite).
Weak points: colour-keyed recolour, not a tintable grey layer; the face edge is a hard rectangle seam between painted and live pixels (front x74/118, side x89), only skin-on-skin so near invisible but not blended; side-view brow is the painted brow, front brows painted too (not the live ones); hair bottom on the side is a rounded cut; idle frame only (no walk/run, no head-bob alignment); not loaded in game; no colour variants; female not done.

## v3 cleanups (QA on aa2886f, free)
Front: cord wisp left of the knot removed; the knot is now one symmetric lump (right half mirrored over the left, light patch gone). Side: dotted ear/jaw outline pixels replaced by local skin colour, stray pixels above the collar under the nape hair removed, chin/collar seam softened with a small blur. Back unchanged. Script: scripts/tk4.py.

## v4 side view (QA on 6a4eaff, free)
Side view rebuilt: the LIVE head (ear with full lower outline, jaw, nape, collar) is kept pixel-for-pixel; only the hair above and in front of the ear is replaced with the painted top-knot hair. Enclosed see-through holes in the head zone filled, flat knot-top stub rounded, stray ticks removed (head zone only). Body below y=80 is identical to live (0 pixel diffs). Front/back unchanged from v3. Scripts: scripts/tk5.py, scripts/tk5_post.py.

## v5 side view (QA on 8ae4ef7, free, no repaint needed)
Second ghost ear outline above the real ear replaced with hair; fringe lower-left corner rebuilt as a curve down to the brow (flat square block and skin gap above the brow removed); speckles in the fringe cleaned. Live ear/jaw/nape untouched. Script: scripts/tk6.py. No credits used (3 of 6 spent, 3 unused).

## v6 side view = 4th credit (QA: stop patching, repaint)
Credits: 4 of 6 spent for this test (3 first pass + 1 side repaint, 2 unused). Side repaint ref = the v5 side composite on flat green; output registers to live within ~0.3 frame px (phase correlation). The painted head (hair, face, ear, jaw) replaces the live head above y=84 as ONE painting (no pasted rectangles, no recolour), nape pixels the painting left open are taken from live, a 1px dark outline is added on the exterior edge to match the sprite, collar and body below y=84 are live (identical). Enclosed see-through holes in head zone: none. Front/back unchanged from v3. Script scripts/tk7.py, raw gen_raw/tk2_out_side.png.
Weak points: painted eye/ear differ slightly from the live ones (same family); idle only; not tintable; not in game.

## v7 free touch-up (QA on c45dcf4)
Side hair shade matched to front/back (measured mean hair colour side vs front/back; G +3, B +4 on hair pixels); side brow weight taken from the live brow pixels where darker. 0 credits.

## v8 (QA/Director: "you can do better") - ONE image with front, side and back together = credit 5 of 6 (1 unused)
Ref: the live side-swept Tamer, 3 views in a row on flat green. Prompt: repaint only the hair as one top-knot haircut across views, strand clumps and highlights flowing into a small tie, same volume, one fringe design. Output registers to each live view within ~1 px (phase correlation per view, shifts applied). Composite: the painted head replaces the live head above the collar line (front y<76, side y<84, back y<74) as one painting per view; the knot (painted tuft + tie) extends above the frame, so rows above the crown are compressed ~0.63-0.74x to fit (top at y=3). Back: lower hair/ears/collar blended to the live pixels (y56-66) so no neck shows. Side: nape pixels the painting left open taken from live. 1px dark outline added on the head exterior edge. Scripts: tk9/tk10/tk11. Weak points: faces/eyes/ears now painted (very close to live, not identical); knot is a flattened tuft; side tuft strands are ragged by design; idle only; not tintable; not in game.

## v9 (QA: Director said "No" to v8 side) - FREE, 0 credits (5 of 6 spent, 1 unused, not used)
New approach: the LIVE side-swept head is kept pixel-for-pixel in all three views (face, fringe, ears, nape, outline). Only a small tied knot is added at the crown: knot pixels from v8, shade-matched to the live hair mean colour, no squash (native small size), bottom 2 rows sit inside the live hair, plus 3 thin strand lines in a warm hair highlight fanning from the tie into the live hair. Pixel diff vs live: front 202 px (x86-108,y3-20), side 189 px (x87-109,y11-27), back 219 px (x86-109,y5-22); nothing else changes. Script scripts/tk12.py (reads v8 frames - re-run only from the v8 frames in git history).
Weak points: the knot is a small tuft stuck to the crown (tied-up volume not reduced), strand lines are faint 1px lines, idle only, not tintable, not in game; side knot sits at the dome peak, not at the back crown.

## v10 (QA on 02a33cf) - FREE, 0 credits (5 of 6 spent, last unused)
Removed the three 1px strand lines. Knot re-seated: a dark tie band (2 rows) with a thin highlight above it now sits at the knot base on the live crown in all three views, so the side no longer reads as a loose tuft. Pixel diff vs live: front 182 px (x86-108,y3-13), side 168 px (x87-109,y11-20), back 198 px (x86-109,y5-15); nothing else changes. Script scripts/tk12.py reads the v8 frames from git d431fd9 (frames/ dir at that commit).
Weak points: still a small tuft on top of unchanged volume, idle only, not tintable, not in game.
