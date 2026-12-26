# Chibi rig test (ART, 2026-12-26) — FREE, flat colour, procedural, 0 credits, no API call
Asked by QA: hip 34, +-18 excursion, approved pace 96 px/cycle, 4 directions, concept-B proportions. Generator: `tools/art/make_tamer_chibi_rig_test.py` (derived from the free proof rig). Flat stand-ins (not art, not concept B's look): head ~1/3 of the figure (head 36 px, figure ~100 px), big eyes and brows, short arms, one male and one female. Env knobs: `BONE` (leg bone length), `S` (side stance travel per half cycle), `MS` (GIF ms per frame), `TAG`.

## Three variants (GIFs 4 directions, 8-frame walk loop, game-speed timing)
| Variant | Leg bones | Stance travel/half cycle | Ground per cycle | Foot slide vs ground per half cycle | Look |
|---|---|---|---|---|---|
| A_straight_skate | 16+16 | 22 px (+-11) | 96 (approved) | 26 px (54 percent) | straight short legs, tiny steps, feet visibly SKATE |
| B_bent_pace96 | 18.5+18.5 | 32 px (+-16) | 96 (approved) | 16 px (33 percent) | bigger steps but knees poke forward, reads as a crouched walk |
| C_bent_pace72 | 18.5+18.5 | 32 px (+-16) | **72 (pace changed)** | 4 px (11 percent, same as the approved v6 walk's ~12 percent) | same pose as B at a 25 percent faster cycle (GIF 39 ms/frame) |
(The approved v6 walk: stance 42 vs 48 per half cycle, 6 px slide, about 12 percent.)

## Findings (honest)
- The asked combination (hip 34, +-18, 96 px/cycle) is NOT achievable cleanly with concept B's short legs: either the legs are bent (B reads as crouching or sitting in the side view, more so with the bigger bob) or the feet skate (A). Neither matches the approved walk's quality.
- Only C keeps foot contact like the approved walk, but it changes the approved pace to 72 px per cycle (more steps for the same ground speed). That is the Director's call; the Director said he loves the pace, so I did NOT adopt it.
- Cheap mitigations not yet tried: longer legs by about 20 percent (cuts into the chibi look), bigger torso bob, pants that hide the knee bend, a bounce-style "hop" walk common to chibi characters (this changes the pace feel), or a hybrid B with half the slide. Front and back views read acceptably in all variants; the side view is the problem.
- NOT done: not in the game; flat stand-ins only; not Director-reviewed; no painted parts; foot contact only checked by eye and the numbers above.
