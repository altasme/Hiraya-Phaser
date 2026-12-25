# First-World Environment Polish: Revised Master Plan (ART, reset directive 2026-12-25)

Plan only. **No credits spent, nothing generated, nothing integrated** by this deliverable. Branch `art/first-world-master-plan` (from `art/first-world-production` @af3d95e). All renders are real Phaser captures at 1920x1080 gameplay scale from scratch builds (software-rendered: no performance claim).

**Disclosure on the reset.** The directive says to stop tree production. Tier 1 items 1-7 (7 credits, authorised earlier today, report `WORLD_PRODUCTION_TIER1.md`) were generated *before* this reset, including six broadleaf, pink/teal blossom, willow and conifer/slender species. I am treating those as the whole tree library. **No further tree sheets or recolours are proposed anywhere in this plan.** Programme credits: sample 8, cave 9 (3 unspent, cave-only), Tier 1 7 of 9 (2 retries unspent). The two unspent retry credits and the three cave credits are not used by anything below without fresh approval.

## 1. Assessment against the reference town
| Reference feature | Current game (with Tier 1 sprites) | Gap |
|---|---|---|
| Deep varied greens, pink blossom accent | Achieved in the forest by the Tier 1 species; lit sides of oaks still lime | small |
| Warm grey stone, detailed paving, medallion | Paving was orange-tan; medallion and inlays now exist as sprites | moderate (grade fixed in Phase 1 proof) |
| Buildings, stalls, cafe, notice board, lamps, banners | One building; stalls/cafe/board produced but not placed or collision-approved | needs DES rectangles |
| Bridges, waterfall, river edges, layered terrain | Flat 4-variant water, hard tile-edge shore, no waterfall, no terraces | **largest gap** |
| Fences, retaining walls, stairs | Walls/fences produced (decorative); stairs and terraces not possible without layout change | layout-bound |
| Rich composition without clutter | Plaza apron crowded by large canopies; two large paved areas completely empty | composition |
| Lived-in atmosphere | Plaza furnishings only in mockups; Hollow dark and sparse by design | moderate |

## 2. Visual audit (boards B1-B4 in `world_polish_v3/`, P1-P5 and R1 in `world_production/`)
- **Tamer Center and plaza:** centrepiece is now convincing with produced furnishings (mockup placement), but large oaks/blossoms on the south apron cover roughly a third of the plaza view and the entrance corridor. Hierarchy problem, not a tree-count problem.
- **River and lake:** 283 water cells use four repeated tile variants, so water is flat with visible tile repetition; shoreline is a hard jagged tile edge; no foam, depth, bridge detail or waterfall.
- **Forest:** 1,103 interior rock cells reuse the cave-wall texture, which reads as dark purple-grey holes beside the paths (confirmed in `c_forest_south`). Rest of the forest is now acceptable.
- **Warden court / gate:** a 20x8-tile court holds 6 props (reference-town paved areas are furnished); the SE cobble yard is 135 tiles with 4 props. Both read as unfinished.
- **Glimmer Hollow:** corrected cave is the baseline and reads as mysterious; ring and gate are readable. Only the gate court outside it is deficient (above).

## 3. Prioritised deficiencies
1. Water and shoreline (flat, repeating, no depth). 2. Forest rock pockets read as holes. 3. Plaza apron scale hierarchy. 4. Warden court and SE yard empty. 5. Paving colour vs reference. 6. Plaza furnishings unplaced (collision-gated). 7. No waterfall or bridge presentation. 8. Terraces, stairs, side buildings (layout-bound, out of VS-1).

## 4. Phase 1: existing assets, zero credits
Proofs built and rendered (`world_polish_v3/phase1_proofs.py`, procedural, deterministic; visual data only, no collision, layout or position change):
| Item | Proof result | Notes |
|---|---|---|
| P1-a Water repaint: depth gradient, shallows, ripples, shoreline foam, no tile repetition (283 unique tiles) | Clear improvement (B1) | Centre of large pools still blotchy; needs a calmer final pass. Shore edge stays jagged until Phase 2 edge decals decision |
| P1-b Forest pockets re-skinned as shaded mossy undergrowth (8x8 periodic set, 64 tiles) | Holes gone (B2) | **Readability risk:** pocket cells are blocked but now look like floor; DES must confirm they still read as impassable (props/thicket ring) |
| P1-c Paving grade toward warm grey (hub/road tiles only) | Mild, correct direction (B3) | Cobbles remain slightly warm; can go further |
| P1-d Plaza apron hierarchy: 13 broad canopies swapped to narrow species at unchanged positions | Plaza and entrance open up (B3) | Rule: landmark specimens (ancient oak, large blossom) live in the forest interior, narrow species line paths and the apron |
| P1-e Integrate Tier 1 species/ground props at existing positions (layer already DES-accepted for review: 0 key-tile covers, 0 lost tiles) | Built | Needs Director approval |
| P1-f Dress Warden court and SE yard from existing assets only: approved lamp posts, produced fences/walls, planters, benches, ferns, flowers, rocks (all non-solid or on blocked/edge tiles) | **Not yet mocked** | Next step after approval; DES to confirm positions |
| P1-g Place plaza furnishings (stalls, cafe, notice board, planters, medallion) | Mockup only | Medallion and inlays are non-solid decals and can go first; stalls/cafe/board wait for DES rectangles + Director approval |

## 5. Genuinely necessary new assets (Phase 2, proposal only)
Existing assets cannot supply these. Estimates are per 1536x1024 sheet, 1 credit each.
| # | Deficiency | Visual solution | Why existing cannot solve it | New assets | Credits (+retry) |
|---|---|---|---|---|---|
| E1 | No waterfall; river head ends flat | Waterfall head with mist and foam placed on blocked river-head/rock cells (decorative, no layout change) | Nothing in any library resembles falling water | waterfall L, waterfall S, mist/foam decals, 2 wet rock outcrops | 1 (+1) |
| E2 | Hard shoreline | Bank-edge overlay set: reed bank, mud bank, rock bank, foam edge (decals on already-water/bank cells) | Procedural water has no bank edge that matches painted props | 12-16 edge decals | 1 (+1) |
| E3 | Plaza lacks HIRAYA identity pieces | Entry arch (non-solid frame variant), teal-and-gold banners on poles, lamp-post variants, barrels/crates/bike small props | Only one approved lamp exists; no banners or arch | ~14 items | 1 (+1) |
**Phase 2 total: 3 credits + up to 3 retries = hard ceiling 6.** Gate: Director approves the Phase 1 proofs first; E2 may be dropped if the final water pass looks sufficient.
Atlas: E1-E3 add about 1024x700 to the props atlas (current 1024x1766 used-frames atlas; 2048 page plan unchanged). No tile atlas growth.

## 6. Phase 3: optional polish (not VS-1 essential, not requested for approval now)
Stair/terrace fronts (only if DES supports a level-transition layout; layout change), Hollow gate-court dressing (arch, brazier, banners; could use 1 of the 3 cave credits only with approval), pink flower decal set. **Up to 2 credits + 2 retries = ceiling 4.**

## 7. Technical dependencies
- **ENG (blocking for Phase 1 integration):** terrain atlas. Cave corrections already made it 544x4488. Phase 1 proofs bring it to 544x7480 (283 water + 64 pocket tiles + 8 recoloured). **A first version with a unique tile per pocket cell reached 544x12648 and the ground failed to load completely (black) in the software renderer**, so this is a real limit: ENG must define a page split (<=2048 per page recommended) or I move water to a few repeated 8x8-style sets or a single baked overlay. Redmi 14C texture limits unverified. Props atlas 1024x1766 without mirrored copies (no flipX data needed).
- **DES:** (1) confirm pocket cells (x10-87, y30-68 rock) still read as blocked; (2) approve footprints/rectangles for stalls, cafe sets, notice board, planters (Director approval required); (3) confirm apron and court dressing positions; (4) re-run the art-layer checker on every layer revision. Ring stones stay non-solid.
- **Director:** approve Phase 1 scope and the Phase 2 proposal before any generation or integration. No WorldScene.ts, layout, route or collision changes are involved in Phase 1.

## 8. Credit summary
| Phase | Base | Retry allowance | Ceiling | Status |
|---|---|---|---|---|
| Phase 1 | 0 | 0 | 0 | proofs done, awaiting approval |
| Phase 2 | 3 | 3 | 6 | proposal; **not authorised** |
| Phase 3 | 2 | 2 | 4 | optional; **not authorised** |
| Already unspent | cave 3, Tier 1 retries 2 | | | not used |

## 9. Not done
No integration; no Phase 1 court dressing mock; no final water polish; no device or performance test; no DES/ENG/Director review of these proofs; terraces, stairs, side buildings, bridge restyle and waterfall are unstarted; the proofs are procedural scratch builds, not production art.
