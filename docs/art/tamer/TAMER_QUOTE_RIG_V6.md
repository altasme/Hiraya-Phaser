# Tamer first version on the approved rig: re-quote (ART, 2026-12-26) — PLAN ONLY, 0 credits spent, nothing generated
Walk gate PASSED (Director: "That should be all fine"): live v6 skeleton (96 px/cycle, longer legs) skinned with concept B, QA version `docs/art/tamer/walk_test_qa/` (copied unchanged from QA commit 4607740). This quote REPLACES the earlier ones (`TAMER_PRODUCTION_BREAKDOWN.md` sections 4, 5, 7, 8): concept-B short legs, walk C and the 72 px pace no longer apply. **No credit may be spent without a new Director approval typed in the ART session.**

## 1. What changed in the method (why it is cheaper)
- The rig stretches a painted piece along each bone and cut pieces are independent, so ONE painted image of a "set" can supply several slots when the pieces are cut apart: a **legs set** image gives a pants option (shorts/thigh piece) AND a shoes option (boot piece); a **top set** gives a top option. So pants and shoes mix freely without painting every pair.
- Pieces that do NOT need new painting: limb skin (arm, shin) and mittens are shared by all outfits; skin tone is a script recolour of the skin mask (0 credits, not yet tested on these pieces).
- Satchel is fixed and painted into each top (it does not swing; known limit).

## 2. Existing pieces (male, 5 credits already spent; `docs/art/tamer/male_walk_test/pieces/`)
| Piece | Reusable? | Why |
|---|---|---|
| Torso + tunic + satchel (F/S/B) | YES = male Top option 1 | painted, cut, working on the rig |
| Shorts + shin + boot (F/S/B) | YES = male Pants 1 and Shoes 1 | cut apart already |
| Arms + mittens (F/S/B) | YES, shared by both genders (tinted) | one drawing of a plain arm and brown mitten |
| Head (F/S/B) | NO for the options | eyes and hair are baked in; eyes must be a choice, hair must be swappable |
| Concept B female turnaround (`concept_turnaround_b/tamer_f_turn_b.png`) | reference only | no female pieces exist |
| Walk rig + cutter (`make_tamer_skinned_v6.py`, `make_tamer_walk_painted_v1.py`, `tamer_key_magenta.py`) | YES | needs a generalisation to layered slots (free, below) |

## 3. Painted images needed (per image: 3 views on one sheet, base image as reference so parts land aligned, keyed locally)
| Slot (slice = 2 options each) | Male | Female | Note |
|---|---|---|---|
| Head, bald, WITHOUT eyes (nose, mouth fixed) | 1 | 1 | skin-tinted |
| Eyes shape (front + side views only) | 2 | 2 | eye colour = tint of an iris mask (0 credits). Could pack 2 shapes in one image, untested; counted separately |
| Hair (neutral grey-leaning so colour tints work) | 2 | 2 | front fringe, back hair, ponytail for one female style |
| Top set | 1 new (+1 existing) | 2 | |
| Legs set (= pants + shoes options) | 1 new (+1 existing) | 2 | |
| Facial hair | 1 | n/a | |
| Arms and mittens | 0 (existing) | 0 (reuse, tinted) | |
| **Total new images** | **8** | **9** | **17** |

## 4. Credit quote (1 credit per 1024-1536 px image; observed 1 call = 1 credit; retries inside the cap)
- **SLICE (male + female, 2 options per slot, eyes as a choice): 17 images x about 1.5 tries = about 26 credits; HARD CAP 30.** Stop and report at once if the first 6 images do not cut cleanly (a cut test after the two heads and the first hair/top). Earlier quote with the old 1-image-per-option method: 36 / cap 42.
- **FULL SET (3 options per slot, 4 hair, 3 beards):** male 15 new + female 14 new = 29 images including the slice's 17; about 44 credits including retries, range 40 to 52; **hard cap 52**; extra after the slice about 18.
- Tints (skin 6, hair colour 6, eye colour 4, outfit colours) = 0 credits, but need a small free test; expect a fix pass.
- Not counted: the 3 credits left of the 8-credit walk test (they lapse unless the Director carries them over; use of them still needs his typed word).
- **Balance is unverified** (no balance endpoint): my estimate is about 109 left (114 before the walk test minus 5). The Director must read the real number in the dashboard before approving.

## 5. Free work before and alongside the credits (0 credits, ART)
1. Generalise the skinned rig to a layered appearance: back hair, body, shoes, pants, top, head, eyes, facial hair, front hair; per-slot cut lists; anchors for head, eyes, hair in F/S/B; bake one sheet per appearance with the approved walk (front/back still shoulders, 3 px arms, tiny bob).
2. Skin-tone, hair, eye recolour test on the existing male pieces (free proof that tinting works on painted pieces).
3. Female figure on the same rig (proportions of concept B female, same skeleton).
4. A flat-colour script version of every slot as a stand-in for ENG to wire the creator and bake while the painted parts are produced (this is the existing free paper-doll proof, branch `art/tamer-proof-layers`).

## 6. Order, each step approved before the next
1. Free work 5.1-5.3. 2. Credits: 2 bald heads, 2 hair images + 1 top and 1 legs set (female first, because no female pieces exist): cut test, cap 8; stop if poor. 3. Rest of the slice (up to cap 30). 4. Free: layered bake into the build; ENG wires appearance fields. 5. Director review on a phone; then the full set (cap 52). 6. NPC Tamers from the same parts later.

## 7. Risks (honest)
- Painted pieces are stretched, not repainted per bone: shin seams, no satchel swing, no hair secondary motion, small front/back swing. Accepted for the first version; fixes are free passes.
- Eye layer registration on the bald head and hair on the head rely on the "base as reference" alignment seen in 11 of 11 portrait parts and 5 of 5 walk pieces; not yet tested for eyes or hair layers.
- Female concept B pieces untested on this rig; hair and clothes are separate per gender as counted.
- Recolour by mask is unproven on painted pieces (shaded skin, outlines).
- Layered bake size and login-time cost belong to ENG/QA's memory cap plan; not measured.
- Not done: no generation, no recolour test, no female pieces, no layered rig, no Director review of this quote.
