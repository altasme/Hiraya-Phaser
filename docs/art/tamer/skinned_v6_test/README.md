# Skinned v6 rig test (ART, 2026-12-26, 0 credits)
Director: "use the old model as the skeleton and add a skin to it". `tools/art/make_tamer_skinned_v6.py` runs the LIVE v6 rig (`tools/art/make_tamer_walk_v6.py`, imported and executed UNCHANGED: joints, 2-bone knees, elbows, timing, 96 px/cycle, 4 directions, sole row) and replaces every mannequin part it draws with a concept-B painted piece stretched along the same bone: head, tunic+satchel, shorts+bare shin+boot per leg (hip-knee-ankle chain), sleeve-less upper arm, forearm, mitten. Pieces come from the existing keyed walk-test sheets (`../male_walk_test/pieces`), so 0 credits.
Files: `tamer_m_skinned_v6_sheet.png` (16x4, same layout as the live sheet), `skinned_vs_live_4dir.gif` (left four = skinned down/up/left/right, right four = live v6 mannequin), `contact_skinned_top_live_bottom.png`.
Honest limits: skin textures are stretched, not repainted per bone, so the shin shows a pale strip with a faint seam, the tunic does not follow the shoulder tilt, the satchel is part of the torso picture (does not swing), the head is the v6 head position (not bobbing separately), hair has no secondary motion, front/back arms are the straightened side-arm painting (no front-view arm art). Sheet is not yet judged by the Director. Not tested on a device.

## Revision 2 (QA fixes, 0 credits, rig motion untouched)
1. Head scaled 0.093 to 0.086 and lowered 1 px: top opaque row is now 3 (front) to 5 (side/back) in every frame (was 0).
2. Boot is drawn at the ankle with 3 px overlap and rotates with the shin in proportion to how high the foot is lifted (planted boots stay flat on row 127; sole rows are 126 or 127 in all 64 frames).
3. One limb per bone: the shin uses only the interior of the painted skin piece (no cut edges), so the pale strip and seam are gone; faint outline ticks remain on a few frames.
4. Shorts are per thigh, shortened (max 13.5 px, 62 percent of the thigh) instead of the whole thigh.
5. Mittens 9 to 11 px tall.
Still weak: the satchel does not swing, no hair motion, front/back arms reuse the side-arm painting, rotated boots on the trailing leg look a little big.

## Revision 3 (Director: front/back arms unnatural; side view FROZEN; 0 credits)
v6's front/back arm path folded the forward hand up to the chest (punch/wave) and barely moved the other arm, so it is NOT copied. Front/back arms are now relaxed: nearly straight elbow, shoulders fixed under the tunic, both hands stay at hip/thigh level. Same sine and phase as the legs (arm opposite the same-side leg). Forward hand rises AMP px and moves slightly inward; rear hand drops 0.6 x AMP and tucks slightly toward the torso; elbow moves 45 percent of the hand. Option SUBTLE `arms_subtle/` AMP=2 px; option MEDIUM `arms_medium/` AMP=3 px. Each folder: full sheet (side rows byte-identical to rev 2, verified by pixel diff) and a front/back GIF (left pair = new down/up, right pair = rev 2). Generator: `AMP=2|3` env var (AMP=0 keeps the rev 2 v6 arms). Legs unchanged. Not Director-judged.

## Revision 4 (QA fix, Director: "shoulders are moving"; 0 credits)
Front/back only: in `build_skinned`, for view != left, P = dict(P, sway=0, sh_tilt=0, hip_tilt=0, bob=0, hip_y=PY-HI) so shoulders, hips and torso are fixed; the head, legs and arms still move. Side rows byte-identical (pixel diff, both options). Both arm options regenerated with the same fix (GIF now compares new left pair vs rev 3 right pair). Sole rows 126/127, head top row 3 in all frames.
