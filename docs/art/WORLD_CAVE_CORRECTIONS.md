# Cave corrections (ART)
Branch `art/cave-corrections` (on `art/cave-production`, merged with DES tip `60f9329`, which only added a DES audit doc over `4a8aca5`). **Assets, scripts and review renders only; nothing integrated.** No layout, collision, gameplay, `WorldScene.ts`, E5-E10, polish or battle-baseline change. Files: `docs/art/world_cave/`.

## Credits
Budget for corrections: 5 (of the 12 total). **Spent 2** (gate `dc5c6225-557b-41bf-aa32-2e3e65829e33`, boulders+mushrooms `12ad0586-98cd-44ed-8a44-6916ff2c0423`, 1 credit each, first try). **Cave batch total: 9 of 12; 3 credits unspent, nothing further generated.** Ledger: `cave_ledger.json`.

## The six corrections
1. **Violet magenta fringe:** fixed in processing (no credit). All sprites now get an edge colour rebuild from interior pixels; the violet crystals no longer show the pink rim (`process_cave.py: defringe`).
2. **Cave-to-forest rock transition:** the cave wall texture now covers **every rock cell on the map** (not only y<=29), so there is no change line; the forest border rock uses the same cave language. (This also changes the outer map rim; DES/ENG to confirm that is acceptable.)
3. **Ring depth:** the full ring stays a flat decal (walkable floor); the two **front standing stones** are separate sort-layer props (`cv_ring_stone_fl`, `cv_ring_stone_fr`) drawn at their foot line, so the player is covered correctly when standing behind them and draws over the dais when in front (`C1_corrected_ring_floor.png`, first row, player on the dais). Data and atlas only.
4. **Pillars:** not placed. Candidate convex wall corners computed (`pillar_candidates.json`); proposal of 4: **(39,13) and (56,13)** flanking the lower Hollow alcoves (full pillars), **(44,24) and (51,24)** at the gate corridor (broken pillars). All on tiles DES already blocks, so no collision change. See `C4_pillar_proposal.png`; needs DES approval.
5. **Gate, boulders, glow mushrooms (2 credits):** new painted stone gate with timber doors, closed and open (same landmark ids; image 448 px wide, bottom still at the old gate base, position/size are data); cave boulders (3 sizes, no moss) replace the grey mossy boulders north of y=28; painted glowing mushrooms (4 variants) replace the flat glow mushrooms.
6. **Floor deterministic:** composition is seeded (`default_rng(11)`) with no time or platform input. The build prints a SHA-256 of the terrain atlas; two consecutive builds gave the same hash (`607afe90a74ac92d...`). Continuous look unchanged.

## Review renders (real game, normal gameplay scale, current vs corrected)
`C1_corrected_ring_floor.png`, `C2_corrected_gate_rock_transition.png`, `C3_corrected_walls_crystals.png`, `C4_pillar_proposal.png`; frames in `captures2/`. Current = DES tip art unchanged; corrected = scratch build from `build_cave.py` (restored afterwards). Software-rendered; no performance claim.

## Remaining / for others
- **ENG:** terrain atlas still 544x4488 (floor needs 429 unique tiles); props atlas now 1024x1181. ENG to resolve and assess texture memory (Redmi 14C). If ENG wants the floor smaller I can regenerate it at a lower tile count.
- **DES:** collision footprints for new boulders, crystals, stalagmites; approve or change pillar positions; confirm the ring stones (decorative, no collision change) and the rock-everywhere change.
- Not done: integration; wider gate approach art (E5-E10 not authorised); no real-device test.
