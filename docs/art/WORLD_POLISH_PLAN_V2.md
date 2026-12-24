# First World Polish, revision 2: aligned to the reference town (ART)
Branch `art/first-world-polish-v2` (from `art/first-world-polish-plan` @1399fbd, which is DES `c4423e4` + `art/cave-corrections`). Supersedes the colour, plaza and budget parts of `WORLD_POLISH_PLAN.md`. **No credits spent, no new generation, nothing integrated, no gameplay, collision or layout change.** Evidence: `docs/art/world_polish_v2/` (real Phaser renders at 1920x1080 gameplay scale, software-rendered scratch builds; no performance claim). The reference image is stored in `world_polish_v2/reference/` and is the standing direction.

## 1. What changed from revision 1
| Issue you raised | Revision 2 (free means only) |
|---|---|
| Too yellow-green | Tree palettes rebuilt: deep forest green, dark pine, teal, moss; the lime palette and the warm global grade are gone. Terrain grass was already deeper and is unchanged. |
| No pink blossom | Pink blossom broad and slender trees (about 10% of forest, more near the plaza), as recolours of the approved silhouettes. |
| Three recoloured trees | 22 tree variants (3 silhouettes x 3 to 4 palettes x sizes, mirrored) plus 2 pine tones: more varied, but still only 3 silhouettes. Honest limit: real species need Tier 1 sheets 4 to 6. |
| Plaza not like the reference | Medallion, blue-awning market stall, notice board, cafe seating and fence are previewed in the real game using **crops of the reference as stand-ins** (clearly labelled, not production art), alongside the existing lamps with teal banners, benches and signpost. |
| Habitat consistency | Same shadow direction, outline weight and palette family across forest, river and Hollow; Hollow keeps its darker identity (teal veins, crystal glow); gold and teal accents at the gate are not yet developed. |

Boards (current vs revised): `P1` town, `P2` forest, `P3` river, `P4` Hollow, `P5` whole region; `R1_reference_vs_revised_plaza.jpg` (reference beside our plaza); asset sheets `S1..S4`; density `M1`; corridors and keep-outs `M2`; every prop `ASSET_INVENTORY.md` (stand-ins flagged).

Remaining weaknesses seen in the renders: (a) river water and banks are still the old flat tiles with straight edges; (b) the existing vector willows in the river area clash with the painted trees; (c) rock pockets in the southern forest read as dark holes; (d) the stand-ins have rectangular edges and bottom cuts (mockup quality only); (e) no stairs, retaining walls or waterfall exist yet.

## 2. Which reference features fit our map
| Reference feature | Fits current map? | Treatment |
|---|---|---|
| Tamer Center as anchor, lamps with teal banners, benches, signpost | Yes, already present | Keep; lamps and banners are the quality reference |
| Central medallion on the plaza | Yes (ground decal, non-solid) | Preview done; production decal in Tier 1 |
| Market stall, cafe seating, notice board, planters | Yes on the wide plaza flanks; **solid props on walkable tiles, so DES must add collision rectangles** | Previewed; place only where M2 shows open plaza and keep the building approach and routes clear |
| Pink blossom trees, mixed species, layered greens | Yes (props only) | Done with recolours; real species in Tier 1 |
| Fences | Yes along blocked boundaries and clearing edges (decorative) | Tier 1 modular set |
| Pink blossoms, flowers, ferns, ground cover | Yes | Reuse sample pack; extend in Tier 1 |
| Footbridge, lily pads, reeds, stepping stones | Yes, bridge and eel pool exist | Reuse; shoreline tiles Tier 1 |
| Waterfall | Only as a backdrop on blocked rock at the river's east rim (decorative, needs DES agreement); our river has no elevation | Tier 2 |
| Stairs and stone retaining walls on terraces | Decorative low walls along blocked edges only; **real terraces and stairs need elevation, a layout change** | Low walls Tier 1; terraces not proposed |
| Side buildings, shops, houses around the plaza | **Needs layout change** (forest where the reference has houses) | Not proposed; DES decision if wanted later |
| Crystal monument in the NW garden | Could be the Hollow ring's counterpart only with a layout change | Not proposed |

## 3. Revised production list (NOT authorised; proposal only)
Cost basis: observed 1 credit per sheet. **Retry allowance:** 1 retry per sheet, pooled, maximum 3 retries for the whole batch (all 17 sheets so far succeeded on the first try, so this is conservative). All sheets use the sample style references plus the reference town image as style anchor and keep the sample sprite pixel scale. Status: N = new, M = modified (from approved sample), R = reused.

**Tier 1: essential, visible improvement (9 credits, up to 3 retries)**
| # | Asset (habitat) | Purpose, priority | In-game size (px) | Status | Cr | Depends on | Solid or decor, anchor, collision |
|---|---|---|---|---|---|---|---|
| 1 | Plaza set A: market stalls x2, cafe table with umbrella x2, notice board, planters x3 (plaza) | Reference's most visible town feature; P1 | stall 200x150, cafe 130x150, board 100x120, planter 64x64 | N | 1 | DES placement | Solid; bottom-centre; footprint rectangle at base, DES adds |
| 2 | Medallion decal and paving inlays, path-edge and cobble-to-grass transition tiles (plaza) | Plaza identity; P1 | medallion 280x180; tiles 64 | N | 1 | ENG atlas page | Decor (ground); centre; none |
| 3 | Fences, low stone walls, wall corners, steps (decor only) (plaza, forest edge) | Reference's structure and framing; P2 | segments 128x64 | N | 1 | DES on blocked edges | Decor on blocked tiles only; bottom-left; none |
| 4 | Broadleaf species: round oak, tall oak, mossy ancient (forest) | Removes silhouette repetition; P1 | 224 to 300 tall | N | 1 | none | Solid trunk; bottom-centre; existing tree footprints |
| 5 | Blossom, teal blossom, willow set (plaza, forest, river) | Pink identity, replaces vector willows; P1 | 220 to 300 tall | N (willow replaces placeholder) | 1 | none | Solid trunk; same as above |
| 6 | Conifer and slender set: spruce, cypress, birch, young trees (forest) | Silhouette variety, layering; P2 | 150 to 300 tall | N | 1 | none | Solid trunk; same |
| 7 | Forest floor set: ferns, clover, flower drifts, logs, stumps, mossy rocks (forest) | Ground richness, replaces dark rock pockets; P2 | 40 to 160 | N/M | 1 | none | Mostly decor; logs and stumps solid like old props |
| 8 | River shoreline tiles: banks, wet sand, pebbles, inner and outer corners (river) | Fixes straight banks; P1 | tiles 64 (index range for ENG) | N | 1 | ENG tile index plan, DES unchanged collision | Decor ground; no collision change |
| 9 | River water: still and flowing tiles, foam and shore overlays (river, lake) | Fixes visible tile grid in water; P2 | tiles 64 | N | 1 | same as 8 | Decor ground |

**Tier 2: major improvements (6 credits)**: waterfall and cliff backdrop on the east rim plus a second bridge treatment (1, layout-neutral, DES agreement needed); Eel Pool landmark and stepping bridge (1); Hollow pillars, stalagmites, glow moss (1; may use the 3 unspent cave credits only if designated); forest clearing set pieces: fairy ring, hollow log, shrine (1); cave-mouth forest-to-rock transition with roots and moss (1); plaza banners, flags and signage variants (1).
**Tier 3: optional (4 credits)**: leaf and petal particle sprites, fireflies and butterflies, seasonal decor, extra signs.
**Totals:** Tier 1 = 9 (+ up to 3 retries = 12 maximum); Tier 2 = 6; Tier 3 = 4. **Recommended first authorisation: Tier 1 items 1 to 7 (7 credits, +2 retries) for the biggest visible improvement; river tiles (8, 9) next because they need ENG's tile index plan first.** Reuse: all approved sample and cave sprites, lamps, banners, benches, signposts, footbridge, eel pool stay; the stand-in crops are never shipped.

## 4. Technical requirements and reviews (unchanged coordination)
- **ENG:** revised proposal props atlas is 1024x3766 including mirrored and extra tree variants (to be reduced: mirrored variants can be done with `flipX` in data instead of atlas copies, which ENG should decide); terrain atlas 544x4488 (cave unique floor tiles). Both need splitting to pages of 2048x2048 or less; ENG owns the split, memory and Redmi 14C measurement. No claim from software rendering. Builds stay deterministic (terrain atlas hash `607afe90a74ac92d...`).
- **DES:** review `M2_corridors_keepouts.png`; stall, cafe, notice board and any solid prop need rectangles only where on walkable tiles; ground shadows and ground cover are decals (non-solid); prop positions of existing trees and rocks are unchanged; Hollow pillar positions (39,13), (56,13), (44,24), (51,24) already reviewed by DES.
- **Depth:** solid props sort by foot y; ground items on the decal layer; canopy fade unchanged. No `WorldScene.ts` change.

## 5. Phased roadmap
1. Director reviews this revision and authorises batches. 2. DES and ENG review (collision, keep-outs, atlas split). 3. Generate authorised Tier 1 sheets, review each in the real game before processing. 4. Integration on an ART branch, DES placement approval, ENG texture approval, automated checks. 5. Real-device check on the Redmi 14C. 6. Tier 2 on separate approval.

## 6. Not done
No credits spent; no new artwork; stand-ins are mockups; nothing integrated; no layout, collision or gameplay change; no real-device or performance test; river tiles, plaza architecture, real tree species, stairs, retaining walls and waterfall do not exist yet; remaining vector placeholders listed in the inventory; boards are software renders.

## 7. Update after DES review (`des/integration-on-main` @f587747, `docs/reviews/ART_WORLD_REVIEW.md`)
- DES checked a different layer file than the one in the plan. The layer behind these boards is now pushed: `docs/art/world_polish_v2/art_layer_proposed.json` (2,090 props: 885 sort, 1,205 decal; the earlier 2,110/911 figures were from revision 1).
- DES blocking finding fixed: `x_sign_double` moved from the 2-tile corridor tile (46,57) to blocked tile (47,57). Benches and the east signpost moved onto already-blocked tiles: bench (42,56), bench (50,54), `x_sign_single` (31,50), and the east signpost onto the nearest blocked tile (search radius 7). Rule now in `build_composition.py`: solid plaza props snap to the nearest blocked tile.
- DES checker (`docs/reviews/art_layer_check.py`) on the new layer: 2 solid-looking sort props on walkable tiles, both `cv_ring_stone_fl/fr` (decorative ring stones, DES already judged acceptable if non-solid); sprites over key tiles from in front: 0; gate corridor and all key tiles remain reachable (lost 0 tiles). The boulder at the gate edge (51,24) is now `cv_boulder_L`; the in-game gate capture shows the doors and the Warden unobstructed.
- Stand-in sprites (stall, cafe, notice board, medallion) are **not** in `art_layer_proposed.json` (they are mockup-only, built with `STANDINS=1`); real versions would need DES rectangles.
