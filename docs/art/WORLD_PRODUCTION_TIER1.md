# Tier 1 items 1-7: production report (ART)
Branch `art/first-world-production` (from `art/first-world-polish-v2` @d806084). Authorisation: 7 credits + up to 2 retries, ceiling 9. **Asset production only: nothing integrated, no change to `WorldScene.ts`, layout, collision, props, NPCs or gameplay.** Renders are software-rendered scratch builds of the real Phaser game at 1920x1080 gameplay scale; no performance claim.

## Credit ledger (`world_production/polish_ledger.json`)
| sheet | job id | credits |
|---|---|---|
| plaza | `88b34ed7-c404-40ed-bfda-a806873bf45b` | 1 |
| medallion | `45c73873-c280-422f-8709-cad5d5289094` | 1 |
| fences | `2464484c-05f1-407a-bb2f-53e4d10d716b` | 1 |
| broadleaf | `bf99b6fb-eb79-425d-bf27-36b0077c4f4d` | 1 |
| blossom | `71c722e4-6526-4656-a4ac-b2f119d7e958` | 1 |
| conifers | `91985da1-abeb-4579-b8f2-e9500681ab74` | 1 |
| floor | `14d98b4a-4846-4de0-b3e8-e6dd9c461073` | 1 |

**Spent 7 of 9. Retries used 0 (2 retry credits unspent).** Every sheet was reviewed before the next was generated; all seven were accepted first time. Not touched: Tier 1 items 8-9, Tier 2/3, the 3 remaining cave credits. Programme totals: sample pack 8, cave batch 9 (3 unspent, not authorised elsewhere), this batch 7.

## What was produced (original generated art; no reference crops anywhere in the assets)
Style anchor for generation was the director's reference town (grid removed) for finish, palette and mood only; prompts forbade copying layout. Raw sheets in `world_production/raw/`, processed sprites in `assets/` (game size and `__native` files), `manifest.json`, review sheets `A1..A7`. Processing is deterministic (`process_polish.py`).
| id | game px (WxH) | anchor (x,y) | layer | class | collision treatment |
|---|---|---|---|---|---|
| `pl_stall_teal` | 200x157 | (100,153) | sort | solid | solid: DES must supply a footprint rectangle at the base (not authorised yet) |
| `pl_stall_orange` | 205x157 | (102,153) | sort | solid | solid: DES must supply a footprint rectangle at the base (not authorised yet) |
| `pl_notice_board` | 129x139 | (64,135) | sort | solid | solid: DES must supply a footprint rectangle at the base (not authorised yet) |
| `pl_cafe_cream` | 141x153 | (70,149) | sort | solid | solid: DES must supply a footprint rectangle at the base (not authorised yet) |
| `pl_planter_flowerbox` | 110x75 | (55,71) | sort | solid | solid: DES must supply a footprint rectangle at the base (not authorised yet) |
| `pl_planter_stone` | 75x94 | (37,90) | sort | solid | solid: DES must supply a footprint rectangle at the base (not authorised yet) |
| `pl_planter_crate` | 69x80 | (34,76) | sort | solid | solid: DES must supply a footprint rectangle at the base (not authorised yet) |
| `pl_cafe_teal` | 143x153 | (71,149) | sort | solid | solid: DES must supply a footprint rectangle at the base (not authorised yet) |
| `pl_medallion` | 278x161 | (139,80) | decal | decorative | decorative ground decal, non-solid, anchor centre |
| `pl_inlay_strip` | 192x42 | (96,21) | decal | decorative | decorative ground decal, non-solid, anchor centre |
| `pl_inlay_corner` | 98x72 | (49,36) | decal | decorative | decorative ground decal, non-solid, anchor centre |
| `pl_inlay_rosette` | 94x75 | (47,37) | decal | decorative | decorative ground decal, non-solid, anchor centre |
| `pl_inlay_cobble_edge` | 155x73 | (77,36) | decal | decorative | decorative ground decal, non-solid, anchor centre |
| `pl_fence_long` | 139x45 | (69,41) | sort | decorative | decorative modular piece, place only on already-blocked tiles; non-solid in itself |
| `pl_fence_short` | 83x43 | (41,39) | sort | decorative | decorative modular piece, place only on already-blocked tiles; non-solid in itself |
| `pl_fence_corner` | 88x59 | (44,55) | sort | decorative | decorative modular piece, place only on already-blocked tiles; non-solid in itself |
| `pl_fence_receding` | 37x73 | (18,69) | sort | decorative | decorative modular piece, place only on already-blocked tiles; non-solid in itself |
| `pl_wall_long` | 137x44 | (68,40) | sort | decorative | decorative modular piece, place only on already-blocked tiles; non-solid in itself |
| `pl_wall_short` | 77x40 | (38,36) | sort | decorative | decorative modular piece, place only on already-blocked tiles; non-solid in itself |
| `pl_wall_corner` | 85x52 | (42,48) | sort | decorative | decorative modular piece, place only on already-blocked tiles; non-solid in itself |
| `pl_wall_end` | 64x55 | (32,51) | sort | decorative | decorative modular piece, place only on already-blocked tiles; non-solid in itself |
| `pl_oak_round` | 254x248 | (127,244) | sort | solid | solid trunk: same footprint as existing trees (trunk tile) |
| `pl_oak_tall` | 203x287 | (101,283) | sort | solid | solid trunk: same footprint as existing trees (trunk tile) |
| `pl_oak_ancient` | 288x296 | (144,292) | sort | solid | solid trunk: same footprint as existing trees (trunk tile) |
| `pl_maple` | 308x241 | (154,237) | sort | solid | solid trunk: same footprint as existing trees (trunk tile) |
| `pl_oak_bluegreen` | 186x226 | (93,222) | sort | solid | solid trunk: same footprint as existing trees (trunk tile) |
| `pl_broadleaf_young` | 128x186 | (64,182) | sort | solid | solid trunk: same footprint as existing trees (trunk tile) |
| `pl_blossom_pink_L` | 305x280 | (152,276) | sort | solid | solid trunk: same footprint as existing trees (trunk tile) |
| `pl_blossom_pink_M` | 217x235 | (108,231) | sort | solid | solid trunk: same footprint as existing trees (trunk tile) |
| `pl_blossom_pink_S` | 145x201 | (72,197) | sort | solid | solid trunk: same footprint as existing trees (trunk tile) |
| `pl_blossom_teal` | 277x275 | (138,271) | sort | solid | solid trunk: same footprint as existing trees (trunk tile) |
| `pl_willow_L` | 302x291 | (151,287) | sort | solid | solid trunk: same footprint as existing trees (trunk tile) |
| `pl_willow_S` | 191x228 | (95,224) | sort | solid | solid trunk: same footprint as existing trees (trunk tile) |
| `pl_spruce_L` | 164x285 | (82,281) | sort | solid | solid trunk: same footprint as existing trees (trunk tile) |
| `pl_spruce_M` | 143x226 | (71,222) | sort | solid | solid trunk: same footprint as existing trees (trunk tile) |
| `pl_spruce_S` | 114x175 | (57,171) | sort | solid | solid trunk: same footprint as existing trees (trunk tile) |
| `pl_pine` | 175x243 | (87,239) | sort | solid | solid trunk: same footprint as existing trees (trunk tile) |
| `pl_cypress` | 67x250 | (33,246) | sort | solid | solid trunk: same footprint as existing trees (trunk tile) |
| `pl_birch` | 140x236 | (70,232) | sort | solid | solid trunk: same footprint as existing trees (trunk tile) |
| `pl_slender_young` | 109x190 | (54,186) | sort | solid | solid trunk: same footprint as existing trees (trunk tile) |
| `pl_poplar` | 73x250 | (36,246) | sort | solid | solid trunk: same footprint as existing trees (trunk tile) |
| `pl_fern_a` | 80x61 | (40,57) | decal | decorative | decorative ground cover, non-solid |
| `pl_fern_b` | 70x58 | (35,54) | decal | decorative | decorative ground cover, non-solid |
| `pl_fern_c` | 70x56 | (35,52) | decal | decorative | decorative ground cover, non-solid |
| `pl_flowers_white` | 68x44 | (34,40) | decal | decorative | decorative ground cover, non-solid |
| `pl_flowers_blue` | 66x46 | (33,42) | decal | decorative | decorative ground cover, non-solid |
| `pl_flowers_orange` | 64x48 | (32,44) | decal | decorative | decorative ground cover, non-solid |
| `pl_flowers_yellow` | 65x47 | (32,43) | decal | decorative | decorative ground cover, non-solid |
| `pl_log_long` | 110x45 | (55,41) | sort | solid | solid: like old logs/rocks, footprint on blocked tiles only |
| `pl_log_short` | 70x41 | (35,37) | sort | solid | solid: like old logs/rocks, footprint on blocked tiles only |
| `pl_stump_large` | 76x50 | (38,46) | sort | solid | solid: like old logs/rocks, footprint on blocked tiles only |
| `pl_stump_small` | 54x35 | (27,31) | sort | solid | solid: like old logs/rocks, footprint on blocked tiles only |
| `pl_rock_moss_L` | 81x54 | (40,50) | sort | solid | solid: like old logs/rocks, footprint on blocked tiles only |
| `pl_rock_moss_M` | 58x40 | (29,36) | sort | solid | solid: like old logs/rocks, footprint on blocked tiles only |
| `pl_rock_moss_S` | 45x28 | (22,24) | sort | solid | solid: like old logs/rocks, footprint on blocked tiles only |
| `pl_clover_a` | 63x37 | (31,33) | decal | decorative | decorative ground cover, non-solid |
| `pl_clover_b` | 61x33 | (30,29) | decal | decorative | decorative ground cover, non-solid |

## In-game evidence (current game vs production sprites swapped into the proposed layer)
- `R1_reference_vs_production.jpg`: reference town beside plaza, forest path and river bank renders.
- `P1..P5` boards (town, forest, river, Hollow, whole region), each current (left) vs production (right).
- `ASSET_INVENTORY.md` (every prop id, source, counts now vs proposed), `M1_density_maps.png`, `M2_corridors_keepouts.png`.
- Proposed data: `proposed/art_layer_production_proposed.json` + `proposed/props_atlas_production.png` (**no plaza solids**, ready for DES check) . The mockup renders add plaza furnishings (stalls, cafe sets, notice board, planters, medallion, rosettes) with `PLAZA=1`; those are solid props on walkable tiles and need DES-defined rectangles before they could ever be solid.
- Build: `build_production.py` (run after `build_composition.py`): swaps new trees and ground props onto the existing prop positions (positions unchanged), places 6 forest stumps/logs and 8 fence/wall pieces only on already-blocked tiles, and swaps any tree that would cover the Scout, Angler, spawn, door or discovery points for a narrow one (3 swaps).

## Checks run
DES `art_layer_check.py` on the no-plaza production layer: props 2104 (899 sort, 1205 decal), solid-looking sort props on walkable tiles 2 (the decorative ring stones only), sprites covering NPC/door/spawn/discovery tiles from in front **0**, reachable tiles lost if every solid prop were solid **0**. The gate corner boulder `cv_boulder_L` (51,24) is unchanged from the DES-reviewed layer.

## Technical notes for ENG
Props atlas with only used frames: **1024x1766** (the polish-v2 proposal was 1024x3766); no mirrored atlas copies are needed (no `flipX` data required for these sprites). Terrain atlas unchanged (544x4488, cave floor), still needs the split. Largest new sprites: 305x280 blossom, 302x291 willow, 175x243 pine. No river tile work was done (items 8-9 not authorised).

## Honest limitations
1. Oak and conifer canopies still carry yellow-green highlights on their lit side (painted light), so the world is deeper green than before but not free of lime; a global grade was deliberately not applied.
2. Fence, wall, stump and log placements are procedural proposals on blocked tiles, not hand-composed; walls and fences are decorative in the proposal and need DES review.
3. The plaza arrangement is mockup placement; stairs, retaining-wall terraces, waterfall, side buildings and the crystal monument are not in this batch.
4. River water and shore tiles are still the old tiles (items 8-9); the river render shows the new willows and blossom only.
5. The medallion emblem is a three-leaf sprout in teal and gold, similar to but not identical to the reference's emblem.
6. No flowers in the authorised set are pink; the pink flower decal now uses the yellow flowers.
7. Not reviewed or accepted by DES, ENG or the Director; no real-device or performance test.

## Next
DES: placement, keep-outs, collision rectangles for plaza furnishings. ENG: atlas organisation, texture memory, Redmi 14C. Director: review of the assets before any integration.
