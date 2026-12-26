# Tamer MALE WALK TEST, painted to concept B, walk variant C (ART, 2026-12-26) — 5 of 8 approved credits spent (5 calls, 0 retries; 3 left)
Director (typed in the ART session): up to 8 credits, ONE male Tamer, ONE outfit, walking with walk C, no other parts until he approves the walk. Ledger: `ledger.json` (5 calls, 1 credit each, 1536x1024). Prompts: `p1.txt` .. `p5.txt`. Key never printed.

## What was made
1. `source_sheets/tamer_m_walk_01_base.png` rig-friendly turnaround (front / true side / back, same ground line); 2-5 detached piece sheets generated with image 1 as the reference: head+hair (02), tunic torso with satchel (03), both arms (04), both legs (05). Keyed locally from magenta (`tools/art/tamer_key_magenta.py`) into `pieces/k_*.png`.
2. `tools/art/make_tamer_walk_painted_v1.py` cuts the pieces (connected components; the front/back shorts that join the legs are split at the gap), scales them with ONE global factor (0.094), and poses them: rigid legs swing about the hip like a compass gait (hip bob follows the stance leg), arms swing opposite to the legs, torso/head follow the hip. Output grid = the live sheet layout (16 columns x 4 rows of 96x144, idle 0-5, walk 6-13, stop 14, start 15; rows down, up, left, right = mirrored; pivot 48,128).
3. Walk C numbers: stance travel 32 px per half cycle, leg length 32.2 px, lift 5 px; GIFs at 39 ms per frame (72 px per cycle at 230 px/s).
Deliverables: `tamer_m_painted_sheet.png` (the sheet), `tamer_m_painted_walk_4dir.gif`, `tamer_m_painted_walk_side_front_3x.gif`, `contact.png`.

## Checks against QA's pass criteria (honest)
- Sole row: lowest opaque row is 127 (126 in two side frames) in all 64 frames (measured).
- Feet planted as well as the live walk: by construction the stance foot travels 32 px per half cycle against 36 px of ground (slide 4 px, 11 percent, same as the variant-C test; the live v6 walk is ~12 percent). Not measured from the pixels (the two feet alternate), so this is a design number, not a measurement.
- Arms swing opposite to the legs: yes in the side view (near arm swings with the far leg, about +-22 degrees); front/back arms only shorten/lengthen and tilt a few degrees, which is a weak read.
- Neck / hips / knees gaps and overlaps: no gaps seen at the neck or hips at 2x-3x; there are no knees (rigid chibi legs); the front/back shorts show a visible split between the two legs at the top (the cut) in some frames; the side-view torso is narrower than the head.
- Side view reads as walking, not crouching: yes at 2x-3x in my judgement (long strides, upright torso); this is MY reading, QA and the Director must judge.
## NOT done
- NOT wired into the game build: the sheet is not loaded by the game and `GROUND_PX_PER_CYCLE` is still 96 in the live code (needs the 72 value for this sheet only, ENG owns the pump); "walking in the test build" is therefore NOT delivered yet, only the sheet and GIFs.
- Front and back walks are weak (legs lift and squash, arms barely swing); no secondary motion on hair or satchel; stop/start frames are plain standing; no eyes blink; one outfit, no options, no female; GIFs are browser GIFs not a game recording; no SwiftShader/GPU or device test; not reviewed by QA or the Director.
- Concept B detail is reduced by the 0.094 scale (96x144 frame): faces read, small details vanish.

## REVISION 2 (QA review of ab39f31: front/back arms failed; 0 credits, script only; 5 of 8 credits still the total spent)
- Arms: each painted arm is rotated to hang vertical (the painting has an A-pose tilt), shoulders tucked under the tunic edge (5 percent inset), NO length scaling. Swing opposite the same-side leg: the forward arm rises 3.4 px, tilts in 9 degrees and passes IN FRONT of the tunic (front view; behind in the back view), the back arm drops 1.6 px and tucks behind.
- Shorts split closed: a pelvis block (top 27 percent of the original joined shorts) is drawn over the two leg pieces.
- Side torso widened by 14 percent: concept-B base tunic width side/front = 146/172 = 0.85, my torso piece was 171/230 = 0.74.
- Still weak: the swing in front/back is small (3 px), the hands overlap the shorts edge, legs still squash a little; not Director-reviewed.

## REVISION 3 (QA/Director: front/back walk "weird": rigid boots lifted straight up, arms slid; 0 credits, script only; total still 5 of 8)
Front/back rebuilt after the live v6 front/back walk: the planted foot stays on row 128 (sole row 127 in all frames, measured); in stance the heel rises over the last part of the step (heel-off), the swing foot travels from the rear (higher by 6.5 px, smaller by 7 percent, leg shortened and drawn behind) to the front (lowest, larger, drawn in front), pass frames have the feet together with the swing foot lifted; draw order and size flip in the back view. Arms: the arm opposite the stepping foot comes toward the camera (hand lower by about 3 px, 9 percent larger, drawn over the tunic), the other goes back (hand higher, smaller, tucked behind the torso). Hip bob 4.3 px (twice per cycle, from the compass gait) and a 1.8 px side-to-side weight shift. Side view unchanged.
HONEST LIMITS of the puppet method here: legs are rigid single pieces, so the knee cannot bend: depth is faked with height, size and squash, so the rear leg is a shortened copy of the same drawing (the shorts squash with it); the v6 mannequin has real knee articulation and still looks smoother. No repainted front/back leg art was made (3 credits remain if the Director wants separate stepping-leg drawings, for example a front view with the foot toward the camera).
