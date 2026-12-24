# Replacement Beast artwork: proposal for director approval (ART)

**Status: PROPOSAL ONLY. No image generated, no credit spent, nothing added to the game.** Nothing below is approved. Waiting for the director's visual and credit approval.
Context: M1 images rejected; Batch 1 not approved; all eight species show the neutral placeholder (`docs/art/BEAST_PLACEHOLDER_POLICY.md`).

## 1. What "concept previews" means here (honest scope)
Making new concept previews means generating images, which costs credits, and you said not to spend yet. So the previews attached are the **eight existing director-selected concepts** (decisions D-ART-052/053/054/058; already paid for; sources in the Godot repo `documentation/art/concepts/beast_direction/phase2/selected/`). They are *candidates for the visual direction*, not final art. They are not the rejected M1 images. If you want fresh previews for any species instead, section 5 gives the cost.
Contact sheet: `previews/all_eight_existing_selected_concepts.jpg`; one file per Beast in `previews/`.

## 2. Visual direction per species
Common to all: painted three-quarter side view facing right (the game mirrors enemies), light from upper left, element read as an **accent** on a readable body (colour, material, VFX hook), charming expressive face (appeal from expression and posture, not oversized eyes), no copy of any existing creature-collection franchise, no text or runes. Species notes are from DES's briefs (`documentation/design/beast_briefs/`).

| Species | Element / size | Body plan and silhouette | Real-world inspiration | Colour and material direction | Must not look like | Existing preview |
|---|---|---|---|---|---|---|
| beast_ph_01 PH_Sprigdeer (starter) | Flora / S | arched back, long thin legs, leaf-fan crest and tail | Balabac mouse-deer | warm brown body; greens and wood tones on crest and tail only | bulb/flower on a reptile; big-eyed cartoon fawn; heart/leaf tail mascot | `beast_ph_01_existing_selected_concept.jpg` (leaf-crest deer) |
| beast_ph_02 PH_Mudhorn (starter) | Terra / M | low wide block, heavy shoulder hump, short V horns | Tamaraw (young, friendly) | clay, umber, pebble grey; moss and stones on shoulders; earth from texture, no crystals | rock golem; bull with nose ring/flaming mane | `beast_ph_02_...` (mossy-stone-hump buffalo) |
| beast_ph_03 PH_Hoodfang (starter) | Venom / M | reared S-curve, flared hood, tapering coil | Philippine cobra | sickly green and deep purple at hood edge and mouth; droplets | cute purple snake; skull on the hood; any mascot snake; anything coded to a real culture | `beast_ph_03_...` (cobra, patterned hood) |
| beast_ph_04 PH_Sailback | Aqua / S | tall dorsal sail, long tail, low crouch | sailfin lizard | teal/deep-blue sail with wet sheen, droplet trail | water-dragon starter; seahorse; blue fire-lizard; frilled-lizard mascot | `beast_ph_04_...` (striped teal sail lizard) |
| beast_ph_05 PH_Sparkeel | Volt / M | open arc ring, long dorsal ridge, small head | giant mottled eel | cold white-blue arcs with pale gold, thin crackle on the ridge | yellow rodent; bolt-tailed mascot; glowing sphere | `beast_ph_05_...` (dark eel with arcs) |
| beast_ph_06 PH_Scalewall | Mecha / M | domed back, small head, long heavy tail | pangolin (riveted plates) | steel grey, bronze rivets, orange as mechanical accent only (D-ART-043); sparks on hit | ball/armadillo mascot; humanoid robot; single glowing visor; tank | `beast_ph_06_...` (siege-engine mech: **needs your decision, see below**) |
| beast_ph_07 PH_Glimmerbat | Arcane / L | wide spread wings, crystal crest, hooked thumbs | cave fruit bat | indigo and violet, cool cyan glints, star motes | demon/vampire bat; red-eyed horror; big-ear mascot; copied crystal creature | `beast_ph_07_...` (crystal-winged bat) |
| beast_ph_08 PH_Stinkbloom | Flora / L | giant five-lobed bloom, thick stalk neck, short root legs | Rafflesia | red/maroon petals with cream spots, green vines; foul-smell hint as faint green haze, no skull | grinning man-eater; cartoon flower face; bulb dinosaur | `beast_ph_08_...` (spotted orange bloom on root legs) |

**Decision for you on Scalewall:** the existing selected concept is the steampunk siege-engine mech (D-ART-057 "Candidate A + Face 2"). The rejected M1 Scalewall was the tortoise-like one. Please say which direction you want, because it changes the credits (a tortoise direction needs new concepts).
Also noted for review: the selected Sparkeel concept is a dark eel, not the "open arc ring" in the brief, and the selected Hoodfang/Sailback concepts have not been checked against the 64 px silhouette test yet.

## 3. Shared art style and quality standards (acceptance gates)
1. **Style lock:** all eight rendered in one pass-family with the approved reference (`beast_style_ref_v2`) and the Town v2 painted style (soft painterly shading, clean outline-free edges, warm light from upper left). No per-Beast style drift: judged on one contact sheet.
2. **Size contract (asset spec §3.0):** static battler, RGBA, facing right, visible height at 1080p: **S 360 px (01, 04), M 420 px (02, 03, 05, 06), L 480 px (07, 08)**, 8 px transparent margin, no painted shadow (the game draws it). Portrait 512x512 and card 512x720 with 4 px transparent edge.
3. **Readability:** passes the 64 px solid-black silhouette test and element colour read at 64 px.
4. **Technical:** `validate:assets` 0 errors, clean alpha (no halo, no stray pixels, one connected component), no baked text.
5. **In-game check:** all eight in the wide-V formation at 1280x720, 1366x768, 1640x720, 1920x1080, 2400x1080, 844x390 with no overlap or clipping, verified by screenshots; and portraits in every UI panel.
6. **Originality review** against each "must not resemble" line, recorded per Beast.
7. **Approval:** the director approves each Beast; only then is its id added to `APPROVED_SPECIES` (no Beast ships without that).

## 4. Production sequence (proposed; gates need your approval)
0. **Gate 0 (you):** approve a direction per species (keep the existing selected concept, or request new concepts) and the credit path.
1. **Pilot:** Sprigdeer (starter, S, simplest read) end to end: final battler, portrait, card, in-game V check. Report credits actually spent. Gate 1.
2. **Starters:** Mudhorn, Hoodfang (the three starters are what every new player sees). Gate 2.
3. **Forest and river:** Stinkbloom, Sailback, Sparkeel. Gate 3.
4. **Cave:** Glimmerbat, Scalewall (the two with the most design risk). Gate 4.
5. After each Beast is approved: add to `APPROVED_SPECIES`, ship through the integration branch. Spend is reported per image as it happens; ART stops at the stated maximum and reports.

## 5. Credit estimate (GameLabStudio Pro; estimates, not quotes)
Measured basis: **1 credit per generated image** (job records show `credits_debited: 1`); roughly $0.08 per credit (earlier estimate). Phase 2 direction work used 4 generations per Beast (three variants plus one expression pass). Cut-out, scaling to contract size, portrait, card, validation and in-game checks are procedural (0 credits, as for Batch 1). Re-roll counts are an assumption.

| Path | What it is | per Beast (first / expected / max) | all eight |
|---|---|---|---|
| **A. Reuse existing selected concepts** | produce the final battler/portrait/card from the already-selected concepts, no new generation (this is how the unapproved Batch 1 was made: 0 credits) | 0 / 0 / 0 | **0** |
| **A+. Reuse + polish** | A, plus up to 1 to 2 generated refinement images where the contract view needs it (e.g. a clean side pose) | 1 / 2 / 3 | 8 / 16 / 24 |
| **B. New concept round** | 4 new concept images + 1 final refinement, then procedural finishing | 5 / 8 / 12 | **40 / 64 / 96** (about $3.20 / $5.12 / $7.68) |
| **Scalewall tortoise redo** (only if you choose that direction) | extra concept images beyond B | +3 / +5 / +8 | included above only if chosen |
Balance on the ART ledger: **153** (last recorded; the dashboard may differ, so ART will confirm the real balance before any spend). Even path B at the maximum (96) fits the ledger.

**Recommendation:** Path A+ with the pilot gate: lowest spend, keeps the director-selected designs, and tests the pipeline on one Beast before the rest. Choose B for any species you reject at Gate 0.

## 6. Decisions needed from you
1. Per species: keep the existing selected concept, or request new concepts (and which).
2. Scalewall: siege-engine mech (existing) or tortoise-like (new).
3. Credit path (A, A+, B or mixed) and a cap; ART will not generate before approval.
