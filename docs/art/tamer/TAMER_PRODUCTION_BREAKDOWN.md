# Tamer production breakdown, step 2 slice (ART, 2026-12-26) — PLAN ONLY, nothing generated, 0 credits spent
Style: concept B (Director: "Approve concept B"), `docs/art/tamer/concept_turnaround_b/`. One character: the creator preview IS the walking sprite (no portrait art). Slice (docs/TAMER_PLAN.md step 2): male + female, 2 options per choice, walking in the build. Credits: 4 of 4 approved were spent; **no credit may be spent without a new Director approval typed in the ART session.**

## 1. Method: painted parts, posed by script ("puppet")
- **Painted (credits):** every visible part is painted ONCE per view (front / side / back) in concept B's style, on a fixed template so parts stack: the portrait test (c310ceb) proved that a part generated with the base image as the reference lands in place with no shifting (11 of 11 parts). Keyed locally from magenta (API returns no alpha).
- **Cut by script:** the three-view sheets are cut into rig pieces (head, torso, upper arm, lower arm + hand, upper leg, lower leg + boot, hair pieces, satchel) with a cut-list file. Occluded areas (the part of an arm behind the torso, of a leg under shorts) must exist in the painted base: ask for a clothed-over-base layered painting, i.e. the BASE body is painted with plain neutral underwear-colour shorts and a plain sleeveless top so limbs have complete shapes under clothes.
- **Drawn by script (0 credits):** the walk. The rig poses the cut pieces for all 64 frames (same grid as `world_ph__tamer_sheet_v4.png`), IK legs, arm swing, hair/ponytail/satchel spring secondary motion, ground shadow, tints, baking one sheet per appearance at login (QA plan section on memory/cap applies).
- Fallback if the cut quality is poor: the script-drawn rig (free, proven) re-skinned in concept B's flat palette; it will not match the painted look.

## 2. Part list (per gender; slice = 2 options per choice)
Views: F front, S side (facing right, mirrored for left), B back. 1 painted image = one slot option in all 3 views on one sheet (3 views side by side, like concept B).
| Slot | Slice options | Painted images | Notes |
|---|---|---|---|
| Base body + head + face (skin tint) | 1 | 1 | eyes, brows, nose, mouth painted INTO the head (the plan's separate eyes/nose/mouth are creator-only choices: eye colour = tint of an iris mask, eye shape not in the slice); neutral under-layer clothes |
| Hair | 2 | 2 | split into pieces: back hair, front fringe, ponytail (female h1) as its own spring piece; hair colour = tint |
| Top | 2 | 2 | torso + 2 sleeves as pieces; strap/satchel excluded |
| Pants | 2 | 2 | 2 leg pieces + waist |
| Shoes | 2 | 2 | 2 boot pieces; one flat colour + darker sole |
| Facial hair (male only) | 1 | 1 | small piece on the head; beard is hidden in back view |
| Satchel / belt pouch | 1 (fixed, not a player choice) | 1 | own layer; strap simplified to a thin line painted into the torso |
| Per gender | | male 10, female 9 | = 19 images for the slice |
Not in the slice: eye shape, nose, mouth, ears, skin keep-pass (lips), more than 2 options, NPC variants.

## 3. Simplified details (what to change from concept B before painting parts)
Remove knee bandages and wristbands; hands = mittens (thumb only); boots = smooth rounded, one colour + dark sole; hair = 4-6 big chunks (male), ponytail as ONE leaf-shaped piece + tie (female); satchel = small rounded box, no buckle; strap = thin line; no loose cords; collar and cuffs as flat colour bands; keep outline weight constant; eyes large, one highlight each.

## 4. Re-tuned rig for the short legs (keeping the approved walk pace)
- Pace is code: 96 px of ground per cycle (`GROUND_PX_PER_CYCLE`) is unchanged; speed 3.6 tiles/s and ENG's queue/pump are untouched; only `frame()` constants and the sheet change (ART owns those).
- Proportions (frame stays 96x144, pivot 48,128): figure height about 104 px, head about 35 px tall (1/3), hip height 34 px (legs about 33 percent of the figure from sole line to hip; concept B legs are shorter, ~27 percent, so the sprite legs are drawn about 20 percent longer than concept B or the stride is cheated, see below), leg bones 20.5 + 20.5.
- **Constraint found (free calculation):** a foot offset of +-21 px from the hip (the approved side-view excursion for 96 px/cycle) needs hip height at least 34 px with leg bones totalling 41, which is the minimum; hip 25 px with 28 px of legs (true concept B legs) can only reach +-12.6 px. So with real concept B legs the drawn stride would be about 60 percent of the ground travel and the feet would visibly skate.
- Recommendation: hip 34, drawn side excursion +-18 (vs +-21 now); front/back planted-foot rule unchanged; accept a small skate; confirm in a FREE script test on a stand-in (flat colour chibi) before painted production. If the Director wants truly short legs, the walk cycle must be 25 percent faster (more steps per second at the same ground speed, i.e. about 72 px of ground per cycle): this changes the approved pace, so it is the Director's call, not mine.
- Secondary: hair, ponytail, satchel on damped springs (existing `springs()` code); arm swing re-posed from A-pose.
- Free test before any painted work: render the existing rig with the chibi proportions as flat shapes, GIF at game speed, QA/Director reviews pace.

## 4b. Production order
1. FREE: rig retune test GIF (4 directions, chibi proportions, flat colours). 2. Credits (needs approval): base body + 2 hair per gender (test of cut quality, ~7 images). 3. FREE: cut list + cutter + bake into the live sheet grid; one walking Tamer in the build (the ENG appearance fields land in parallel). 4. Credits: the remaining slot options. 5. ENG: creator preview uses the same baked sheet (idle frame at 4x).

## 5. Credit quote (1 credit per 1024-1536 px image; observed 1 call = 1 credit; retries are included in the cap)
- **Slice (19 images, ~1.5 tries per accepted image, plus a cut-quality retry buffer): estimate 29; HARD CAP 36** (stop at 36 whatever the state; stop and report if the cut test in step 2 fails before spending more than 8).
- **Full set (3-4 options per slot: hair 4, top 3, pants 3, shoes 3, facial hair 3 male, per gender: male 17, female 14 = 31 images; the slice's images count towards it):** about 47 credits including retries, remaining about 28 after the slice; range 45 to 60. Eye shape, nose and mouth variants are separate parts (the plan's portrait-only choices): +9 images per gender if they stay (about 27 more); recommend dropping them from the plan, since the head is 35 px in the world.
- Balance is unverified (no balance endpoint). Old estimate 153 unused on 12-22 minus ART spend since: 24 earlier + 11 portrait + 4 concept = 39, leaving about 114 by estimate. The Director must read the real balance in the dashboard before a spend this large.
- Colours (skin 6, hair 6, eye 4, clothes) are tints: 0 credits, but painted parts must be drawn in light neutral values so tint reads (ask for grey-leaning base colours for hair and skin pieces); expect a small fix pass.
- Alternative for the cheapest slice: script-drawn pieces in concept B's palette = 0 credits.

## 6. Risks (honest)
- The three views in concept B are not pixel-aligned (head size and ground line differ a few percent): parts must be generated on one fixed template per sheet, then registered by script. Not tested.
- AI-painted pieces may bake shadows or highlights that conflict when rotated by the rig; small rotations only (arm swing +-13 deg).
- Occluded parts (under clothing) may not be painted properly by the model; requires the neutral under-layer prompt, not tested.
- 64-frame alignment risk is removed (rig places pieces), the cut quality risk is not.
- Not done: no generation, no cutter, no rig change, no Director review of the breakdown.

## 7. UPDATE 2026-12-26 (Director via QA: "Keep eyes, drop nose and mouth") — re-quote, plan only, no spend
- Nose and mouth are painted into the base face (fixed). Eye SHAPE is a painted layer with options; eye COLOUR is a tint of an iris mask (0 credits). The base head is painted WITHOUT eyes so the eye layer sits on it; the eye layer is needed in front and side views only (none in back view). Parts in the table in section 2 change as follows: base face now includes nose and mouth; a new slot `eyes` is added.
- Correction of my section 2 count: it listed base, hair 2, top 2, pants 2, shoes 2, beard 1 (male), satchel 1 = 11 male and 10 female, not 10 and 9. The satchel is the same file for both genders, so the shared total is one image less than the sum.
- **Slice with eyes (2 eye shapes per gender):** male base 1 + eyes 2 + hair 2 + top 2 + pants 2 + shoes 2 + beard 1 = 12; female base 1 + eyes 2 + hair 2 + top 2 + pants 2 + shoes 2 = 11; satchel (shared) 1 = **24 painted images**. At about 1.5 tries per accepted image: estimate **36 credits; HARD CAP 42** (stop and report if the cut test fails after 8, as before). Previous quote without eyes: 29 / cap 36 (with the miscount above, about 31).
- **Full set with eyes (3 options per slot, 4 hair):** male base 1 + eyes 3 + hair 4 + top 3 + pants 3 + shoes 3 + beard 3 = 20; female base 1 + eyes 3 + hair 4 + top 3 + pants 3 + shoes 3 = 17; satchel 1 = **38 images, estimate about 57 credits (range 52 to 68)**, including the slice's images. Compared with the original plan (eye shape + nose + mouth variants, about 27 more images) dropping nose and mouth saves about 18 images (27 credits).
- Eye colour (4 tints), skin (6), hair colour (6), clothes colours: tints, 0 credits.
- Credits balance is still unverified (my estimate about 114 left); nothing is approved or spent; every call still needs the Director's approval typed in the ART session.
- The free rig test (branch `art/tamer-chibi-rig-test`, commit b13a298) is unchanged: the short-leg walk problem (A skate / B crouch / C faster pace) is still open and is the Director's decision; it affects the sprite parts (leg length) so decide before painting.

## 8. DECISION 2026-12-26 (Director via QA): walk = variant C
"C: faster legs": the NEW Tamer sprite uses 72 px of ground per cycle with the variant C pose (hip 34.5, leg bones 18.5 + 18.5, stance travel 32 px per half cycle, foot slide about 4 px = 11 percent). Ground speed (3.6 tiles/s) is unchanged, so the cycle runs 33 percent faster. Applies to the new Tamer only; the live v6 walk stays at 96 px/cycle until it is replaced. When the new sheet is wired, `GROUND_PX_PER_CYCLE` in `src/world/tamer.ts` and `src/art/tamer.ts` changes to 72 for that sheet (ENG owns the pump; ART owns the constants and `frame()`; this is a documented, reviewed change, not made yet). In the real art, try pants that soften the side-view knee bend. Section 7 quote (slice 24 images, about 36 credits, HARD CAP 42; full set 38 images, about 57) already includes eyes and stands. No generation, no spend.
