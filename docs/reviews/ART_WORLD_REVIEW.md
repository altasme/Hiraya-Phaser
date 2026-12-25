# DES review of ART world proposals against the real region data
Repository https://github.com/altasme/Hiraya-Phaser · reviewer DES · client candidate `des/integration-on-main` · region data = pinned backend `6ad1fc1` (`region_ph_01`, 153 blocked rectangles) · reviewed ART branches: `art/cave-corrections` @0aa8428, `art/first-world-polish-plan` @1399fbd (its layer file `docs/art/world_composition/art_layer_proposed.json`).
**Method:** DES script (kept in this review, section 5) reads the proposed art layer and the region collision and checks every prop. **What this is NOT:** no in-game visual check of the integrated result (nothing is integrated), no Redmi 14C, no pixel comparison. Numbers are from the committed layer file only.
**Verdict:** NOT approved for integration yet: 1 blocking placement problem (signpost in a chokepoint) and 3 collision decisions (below). Everything else checked is acceptable.

## 1. Results (current candidate layer vs proposed layer)
| Check | Current (1,199 props) | Proposed (1,328 props: 879 sort, 449 flat decals) |
|---|---|---|
| Terrain class vs collision (every rock cell blocked, every walkable cell floor/road/bridge/hub/cave floor) | consistent | **identical grid**, so the cave rock texture on every rock cell (incl. outer rim and forest rock pockets) changes looks only, never collision |
| Solid-looking props (tree, rock, boulder, crystal, stalagmite, pillar, bench, sign, ring stone ...) anchored on a WALKABLE tile | 0 | **4**: `x_bench` (42,54), `x_bench` (51,54), `x_sign_double` (46,57), `x_sign_single` (83,41) |
| Sprites drawn from in front over an NPC, discovery point, Tamer Center door or spawn tile | 1 (tree at the Scout, (29,51)) | **0** |
| Non-gate sprites overlapping the Warden gate opening (x45-50, y24) from in front | 1 (rock at (51,24)) | 1 (`x_rock_tall` at (51,24), same tile; its sprite leans over the corridor edge x50) |
| Cave props (boulders, crystals, ring stones, mushrooms) on walkable tiles | n/a | 0 |
| Pillar proposal (39,13), (56,13), (44,24), (51,24) | n/a | all four tiles already blocked; corridors x40-55 (y12-20) and gate x45-50 stay clear |

## 2. Findings that need action
1. **BLOCKING: `x_sign_double` at (46,57) sits in a 2-tile-wide corridor (x45-46, y57).** If it is solid (a sign should be), it cuts the whole south part of the map off: **183 walkable tiles become unreachable** (SW forest strip, south road, SE beach). If it is not solid the player walks through a signpost. Resolution: ART moves it onto a blocked neighbour tile ((44,57) or (47,57) are blocked) or to the side of the corridor. DES will not add a collision rectangle there.
2. **Benches (42,54), (51,54) and `x_sign_single` (83,41)** are on walkable tiles with no connectivity effect (blocking each tile loses only that tile). DES options: (a) DES adds a 1x1 collision rectangle for each (a collision change: needs the Director per "no unapproved collision changes"), or (b) ART moves them to blocked tiles, or (c) they stay walk-through decor. **DES recommends (b); if ART keeps them, DES recommends (a) as a documented 3-rectangle change.** No change made.
3. **Gate corner rock:** `x_rock_tall` (51,24) overlaps the gate opening by its top. It is on a blocked tile and the same tile as today's rock, so this is not a regression, but it must be checked in game so it does not hide the gate doors.
4. **Counts do not match the plan:** the plan text says 2,110 prop entries incl. 911 shadow/cover decals; the committed layer file has 1,328 props with 449 flat decals. DES reviewed what is committed. If a different file holds the 2,110, it needs to be pushed before it can be reviewed.

## 3. Decorative vs solid (DES rule for integration)
- `layer: decal` (flat, under characters) is never solid; DES confirms none of the 449 decals is listed in the region collision and none needs a rectangle.
- Every `layer: sort` prop that looks solid must stand on an already blocked tile, or DES adds a rectangle first. After finding 1 and 2 are resolved, that holds for all 608 solid-looking sort props in the proposed layer.
- Soft props (tufts, moss, pebbles, flowers, bushes, mushrooms, reeds, lilies) may stand on walkable tiles and are walk-through by design.

## 4. Not verified (open)
Visual check in the running game at gameplay scale (nothing integrated); that no tall prop hides an NPC prompt or marker once ART's markers draw on top (markers are drawn above props by ART's world pass, DES saw that in the journey for the current layer only); the 16 extra crystal clusters on rim tiles (not in the committed layer); forest-to-cave transition look; ENG texture review and Redmi 14C.

## 5. Reproduce
`git fetch origin art/first-world-polish-plan`, extract `docs/art/world_composition/art_layer_proposed.json`, then run DES's checker (committed as `docs/reviews/art_layer_check.py`) from the repository root:
`python3 docs/reviews/art_layer_check.py public/assets/data/world_ph__art_layer_v2.json /path/to/art_layer_proposed.json`

## 6. Re-review of ART polish v2 (`art/first-world-polish-v2` @d806084f, layer `docs/art/world_polish_v2/art_layer_proposed.json`, 2,090 props: 885 sort, 1,205 flat decals)
DES re-ran `art_layer_check.py` itself (not taken from ART's report):
- Finding 1 (signpost chokepoint) **fixed**: `x_sign_double` is on blocked tile (47,57). Benches now on blocked (42,56) and (50,54); signs on blocked (31,50) and (88,41). Blocking every solid-looking prop on a walkable tile would lose **0** reachable tiles; no key tile becomes unreachable.
- No sprite is drawn from in front over an NPC, discovery point, Tamer Center door or spawn tile (0).
- Gate corner: `cv_boulder_L` at blocked tile (51,24) overlaps the gate opening edge from in front (1 sprite). Position is acceptable; ART reports an in-game capture showing the doors and the Warden clear; DES has NOT seen that capture or verified it in game.
- **Two solid-looking props remain on walkable tiles:** the Hollow ring front stones `cv_ring_stone_fl` (47,4) and `cv_ring_stone_fr` (49,4), either side of the approach tile (48,4) to the discovery point (48,3). Blocking them would not cut any route (lost 0). As non-solid props the Tamer walks through two standing stones. DES position: acceptable for VS-1 as decoration, no collision added. **If the Director wants them solid, that is two 1x1 collision rectangles (a collision change that needs approval).**
- Plaza stalls, cafe seating and notice board (rev-2 plan section 2) are NOT in the committed layer; they would be solid props on walkable plaza tiles and need collision rectangles (Director approval) plus a keep-out check against the Tamer Center approach. Not reviewed.
- Status: **placement of the committed v2 layer is acceptable to DES for integration review.** Still required before integration: in-game visual verification, ENG atlas and memory review, Redmi 14C check, Director approval of any collision change.

## 7. Director decision (2026-12-25)
The Hollow ring front stones `cv_ring_stone_fl` (47,4) and `cv_ring_stone_fr` (49,4) **stay non-solid; no collision rectangles are authorized.** The corrected placements (`x_sign_double` (47,57), benches (42,56) and (50,54), signs (31,50) and (88,41), all on blocked tiles) must be preserved; the corridor obstruction at (46,57) must not return. Any later layer is re-checked with `art_layer_check.py` against the committed file before DES review.

## 8. ART Tier 1 production proposal (`art/first-world-production` @af3d95e, layer `docs/art/world_production/proposed/art_layer_production_proposed.json`, 2,104 props: 899 sort, 1,205 flat decals)
**Checker correction (DES finding):** the first version of `art_layer_check.py` decided "solid" from a list of name words, so ART's new `pl_*` families (birch, oak, spruce, cypress, maple, blossom, willow, mossy rocks, walls, fences, stumps, logs) were silently skipped (it reported only 177 solid-looking props). The checker now treats every sort-layer prop as solid unless its name is clearly soft, and a name that looks solid always wins (`pl_rock_moss` is a rock). Earlier layers were re-checked with the corrected checker: current candidate 678 solid-looking sort props, 0 on walkable tiles; polish v2 678, 2 on walkable tiles; verdicts in sections 1 to 7 are unchanged.
Result on the production layer with the corrected checker (DES-run on the committed file): 679 solid-looking sort props; **2 on walkable tiles, only the Hollow ring front stones (47,4) and (49,4), which the Director ruled non-solid**; 0 sprites drawn over an NPC, discovery point, Tamer Center door or spawn tile; blocking every solid-looking prop on a walkable tile would lose 0 reachable tiles; no key tile becomes unreachable. The gate corner prop is `cv_boulder_L` on blocked (51,24) (same note as section 6). No plaza stall, cafe, table, notice board or planter id is in the layer (ART lists them as mockup placement only), so there is nothing for DES to review for those and **no collision is added**; any solid plaza prop needs Director-approved rectangles first.
Placement is acceptable to DES for integration review. Not verified: in-game appearance, ENG atlas and memory (props atlas 1024x1766, terrain 544x4488), Redmi 14C, whether the new tree families look right at gameplay scale.

## 9. ART integration bundle `art/vs1-integration-bundle` @0b7cb93c0986240f05b70163dc9ad0ccac60870e (base b0b342b), DES placement and collision verification
DES-run on the committed files:
- Layer `public/assets/data/world_ph__art_layer_v2.json`: 2,104 props, **identical (id, x, y, layer, all 2,104) to the Tier 1 layer reviewed in section 8**. Checker: 679 solid-looking sort props; only `cv_ring_stone_fl/fr` on walkable tiles (non-solid by Director ruling); 0 sprites over NPC/POI/door/spawn tiles; 0 reachable tiles lost (1,777); no key tile cut off.
- `public/data/regions/region_ph_01.json` byte-identical to the candidate: **no collision or region data changed**. Source changes are limited to the terrain atlas paging (`PreloadScene.ts`, `WorldArt.ts`, `WorldScene.ts`, `BootScene.ts`; pages of 28 rows so no texture is taller than 2048 px).
- Clean clone, backend 6ad1fc1: tsc clean, build and release gate pass, unit 156/156, browser journey 131/131 (one run). dist is 28 MB.
- **Placement and collision: approved by DES for integration.** NOT done: runtime captures at gameplay scale reviewed by DES, ENG texture/memory approval, Redmi 14C, Director approval of the look. Not merged into `des/integration-on-main`. Plaza stalls/cafe/notice board remain absent (need Director-approved rectangles).

## 10. Plaza furnishing rectangles (ART proposal `docs/art/integration_bundle/PLAZA_FOOTPRINT_PROPOSAL.md` on `art/vs1-integration-bundle` @266cee8e5fc9e2f8ad26d11d749d7f25c3f1a718): DES reachability check
Seven rectangles: notice board [37,51,2,1], teal stall [39,52,3,1], orange stall [52,52,3,1], cream cafe [38,54,2,1], teal cafe [36,53,2,1], two flower boxes [43,51,2,1] and [49,51,2,1]. DES-run flood fill from the spawn with the real region data and the closed gate:
- Reachable tiles before the gate: 1,777 now; 1,764 with the rectangles. The 13 tiles lost are exactly the 13 tiles the rectangles block: **no other tile is cut off**; no new dead end disconnects anything.
- Spawn (48,51), Tamer Center door (45,50) and its approach tile (45,51), Scout, Angler, Prospector, Warden front, Eel Pool and Hollow stay reachable and uncovered. The door approach keeps (45,51) and (46,51) open; the flower box at x43-44 only closes the west side. Spawn keeps (47,51) and (48,52) open.
- DES verdict: **the rectangles are acceptable for reachability.** They are a collision change (13 newly blocked tiles on walkable plaza tiles) and are **NOT applied**: this needs the Director's approval. If approved, the rectangles are added to `region_ph_01.json` in the backend data (server authority; new backend pin) and the client copy, with a re-run of the checker and tests. Not verified: how the props look in game, or whether footprints match the sprite bases (ART to confirm with captures).

## 11. Integration bundle with approved Beasts: `art/vs1-integration-bundle` @5bc29d5f2382868e4e3f757728125430695e204f
DES-run (clean clone, backend 6ad1fc1): layer unchanged (2,104 props, 0 key-tile covers, 0 reachable tiles lost, only ring stones walkable); battle files `battle_layout.ts` and `battle_style.ts` byte-identical to the frozen `7b18c81`; tsc clean, unit 156/156, build and gate pass, journey 131/131. Test edits in `battle_layout.test.ts` are renames (`beasts_v2` to `beasts_approved`) and the policy assertions (8 approved, M1 still dev-only); coverage is not reduced. The Beast approval is ART-reported (D-DES-093), awaiting the Director's confirmation to DES. Not verified: per-species runtime captures in battle, collection, detail, cards and capture; the journey does not check that real Beast art is visible. Not merged.
