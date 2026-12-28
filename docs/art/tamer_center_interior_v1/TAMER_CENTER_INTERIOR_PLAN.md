# Tamer Center interior: game-art plan (ART). Source: docs/design/tamer_center/interior_concept.webp (becc4d4), Director: "must be walkable by tamers".
Free work done in this commit: scale/grid analysis, a test composite with OUR Tamer inside at game scale, a PROPOSED block/occluder overlay, this costed plan. **No credits spent. No collision data is created here** (overlay = proposal for DESIGN and the Director; standing rule: no new collision rectangles without Director approval).

## 1. Scale and grid (measured)
- Concept 1672x941. The floor tile in the concept is about 46 px; the world tile is 64 px; concept characters are 92-108 px tall (about 95 without margins) and our Tamer is 124 px (96x144 frame, pivot 48,128, drawn 1:1). Scale **1.378** (= 2304/1672) makes the concept's floor tile = 63.4 px ~ 1 tile and its NPCs 127-131 px = our Tamer (see `size_compare_our_tamer_vs_concept_npcs.png`).
- Proposed room canvas **2304 x 1280 = 36 x 20 tiles** (the scaled concept is 2304x1297; the bottom 17 px are dark margin). Entrance doors at tiles x15-20, y18-19 (exit trigger). Floor footprint is stepped at the two bottom corners and the left/right edges (black corners are outside the room).
- `tc_test_composite_game_scale.png` (our male Tamer standing on the central rug, concept scaled x1.378, the concept's grey-haired player painted out crudely) and `tc_test_composite_grid64.png` (same + 64 px grid with tile numbers). Test only: the background is the concept, not final art.
- `tc_proposed_blocks_occluders_overlay.png`: red = PROPOSED blocking (walls, counters, shelves, planters, fountain, stairs, benches, board, vitrine, lanterns, big plants), yellow = PROPOSED interaction/exit rows. Boxes are eyeballed from the concept, +-0.5 tile. DESIGN owns the real grid; tell me their grid and I align art to it.
- Open question for DESIGN/Director: the stairs at the top right and the door with an arrow sign (tiles 31-33, y1-2): walkable transition to an upper floor, or scenery? Planned as scenery (blocked) unless told otherwise.

## 2. Layers the game needs
1. **BG (clean)**: floor, walls, windows, rugs, banners, wall lamps, furniture bases, counters; NO characters; 2304x1280. Tamers walk on it.
2. **OCCLUDERS** (drawn over the Tamer when it is north of their base line): tall plants (left wall 1, back-wall 2, right 2, bottom big planters 2), lantern plinths (4), plus anything the Tamer can walk behind (door lintel/frames at the exit, awning edge if the shop stall front is walkable). Counters, shelves, board, fountain are blocked, so they do not need occluding. Each piece = a transparent PNG cut from the painted BG with a base-line y (so ENG sorts by y). Cut by mask from the BG art: free once the BG exists.
3. **NPCs** as separate sprites in our Tamer style, 96x144-class frames: receptionist (seated, behind desk, static + blink), shopkeeper (seated, static), cap attendant (standing by the kiosk), healer attendant (standing by the fountain), lounge visitor (seated on the sofa), crystal-case viewer (standing, back view), notice-board reader (standing, back view). = 7 NPCs (the 8th figure is the player).

## 3. Ways to get the art (recommendation: B, gated by the Director)
- **A. Concept-derived, 0 credits.** Upscale the concept x1.378, remove the 8 figures by scripted patching, cut occluders by mask. Fast and exactly the concept, but soft (upscaled pixel-art look vs our painted town), and seated/behind-counter figures leave holes that need painting (sofa seat, desk chair, shop stool). Good as a blockout in the game now.
- **B. Painted sections (credits).** Provider re-paints the room in 4 sections (2x2 of 1152x640 world px, generated at 1536x1024 with the matching concept crop as reference, characters excluded) = **4 images expected 4, cap 8** (retry = one sentence naming the miss, then stop). Occluders then cut by mask (free). Risk: section seams and style drift between sections; mitigated by a 64 px overlap blended by script, and the concept crop as reference.
- **C. NPCs (credits).** One image per NPC head set in our Tamer style (front/side/back on one sheet, one NPC per image, concept figure as reference, parts-only rule from the Tamer guide), uniforms/caps/aprons as FREE scripted recolours on our Tamer body; idle only (stand: 6-frame breathing scripted, seated: static + blink). 7 NPCs = **7 images expected 7, cap 14**.
- Free in every path: grid/collision proposal, occluder masks, scaled composites, NPC body/uniform scripts, test composites inside the game (`?creator=test`-style hidden test scene, ENG decides).
## 4. Costed stages (each needs a NEW typed approval in the ART session; nothing is spent now)
| Stage | What | Expected | Cap |
|---|---|---|---|
| T0 | Blockout BG from the concept (path A), occluder masks, NPC placeholders; QA/ENG can walk it | 0 | 0 |
| T1 | Painted BG, 4 sections | 4 | 8 |
| T2 | NPC head/turnaround sheets, 7 | 7 | 14 |
| T3 | Seat/desk fill-ins if scripted patching of T0 is not enough (only if T1 is skipped) | 3 | 6 |
Total expected 11 (T1+T2), hard cap 22; T0 free. Current credit use this stretch: 6 (unrelated work), balance not readable from the API (unverified estimate about 103 before Stage 1 of the Tamer creator, which has 2 of its cap 4 left unused).
## 5. NOT done / honest limits
Boxes and tile numbers are eyeballed; no collision data, no map, no game test; the composite is a static render, not the running game; Tamer-in-room scale judged by eye and by the measured heights above; figure removal in the composite is crude (a flat patch). The painted style gap between the concept (pixel-art) and the painted town is a risk for path A.
## 6. Next (needs answers)
DESIGN: confirm 36x20 grid and the stairs/door question. Director: path A blockout now (free) and B+C stages with caps.
